import assert from "node:assert/strict";
import test from "node:test";
import {
  createReplayClock,
  runBacktest,
  runBacktestFromEvents,
  roundTripBacktestResult,
} from "../dist/index.js";

function candle(openTimeMs, open, close, volume = 10) {
  return Object.freeze({
    instrumentId: "BTCUSD",
    timeframeId: "1m",
    openTimeMs,
    open,
    high: Math.max(open, close) + 1,
    low: Math.min(open, close) - 1,
    close,
    volume,
  });
}

// Deterministic fixture: alternating up/down trend.
function fixtureCandles() {
  return [
    candle(0, 100, 110),
    candle(60_000, 110, 105),
    candle(120_000, 105, 120),
    candle(180_000, 120, 115),
    candle(240_000, 115, 130),
    candle(300_000, 130, 125),
  ];
}

const momentumSignal = (candle, index, history) => {
  const previous = history[index - 1];
  if (previous === undefined) return "neutral";
  if (candle.close > previous.close) return "long";
  if (candle.close < previous.close) return "short";
  return "neutral";
};

function baseConfig() {
  return {
    sessionId: "bt-1",
    instrumentId: "BTCUSD",
    timeframeId: "1m",
    timeframeSeconds: 60,
    candles: fixtureCandles(),
    signal: momentumSignal,
    initialCapital: 1000,
    quantity: 1,
    feeRate: 0.001,
    slippageRate: 0.0005,
  };
}

test("backtest is deterministic on identical fixture and config", () => {
  const first = runBacktest(baseConfig());
  const second = runBacktest(baseConfig());
  assert.equal(JSON.stringify(first), JSON.stringify(second));
  assert.ok(first.trades.length > 0);
  assert.equal(first.finalEquity, second.finalEquity);
});

test("backtest accounting: finalEquity equals capital plus total realized pnl", () => {
  const result = runBacktest(baseConfig());
  const realized = result.trades.reduce(
    (sum, trade) => sum + (trade.realizedPnl ?? 0),
    0,
  );
  assert.ok(Math.abs(result.totalPnl - realized) < 1e-9);
  assert.ok(Math.abs(result.finalEquity - (1000 + realized)) < 1e-9);
  const fees = result.trades.reduce(
    (sum, trade) => sum + trade.entry.fee + (trade.exit?.fee ?? 0),
    0,
  );
  assert.ok(Math.abs(result.totalFees - fees) < 1e-9);
});

test("backtest hedge control allows simultaneous long and short", () => {
  const noHedge = runBacktest({ ...baseConfig(), hedge: false });
  const hedged = runBacktest({ ...baseConfig(), hedge: true });
  const long = hedged.trades.find((trade) => trade.side === "long");
  const short = hedged.trades.find((trade) => trade.side === "short");
  assert.ok(long?.exit);
  assert.ok(short?.exit);
  assert.ok(long.entry.atMs < short.exit.atMs);
  assert.ok(short.entry.atMs < long.exit.atMs);
  assert.ok(noHedge.trades.length > hedged.trades.length);
});

test("backtest flat-candle skip control records skip reasons", () => {
  const candles = [
    candle(0, 100, 110),
    candle(60_000, 110, 110, 0),
    candle(120_000, 110, 120),
  ];
  const result = runBacktest({
    ...baseConfig(),
    candles,
    skipFlatCandles: true,
  });
  assert.ok(result.skips.some((skip) => skip.reason === "flat-candle"));
  assert.ok(
    result.skips
      .filter((skip) => skip.reason === "flat-candle")
      .every((skip) => skip.candleOpenTimeMs === 60_000),
  );
});

test("backtest session bounds skip outside-session candles", () => {
  const result = runBacktest({
    ...baseConfig(),
    sessionStartMs: 120_000,
    sessionEndMs: 300_000,
  });
  assert.ok(result.skips.some((skip) => skip.reason === "outside-session"));
  assert.ok(result.trades.every((trade) => trade.entry.atMs >= 120_000));
});

test("backtest calc-timeframe aggregation changes evaluation granularity", () => {
  const base = runBacktest(baseConfig());
  const aggregated = runBacktest({
    ...baseConfig(),
    calcTimeframeSeconds: 180,
  });
  assert.ok(aggregated.trades.length <= base.trades.length);
});

test("replay-driven backtest matches direct candle backtest byte-for-byte", () => {
  const clock = createReplayClock({
    sessionId: "bt-1",
    instrumentId: "BTCUSD",
    timeframeId: "1m",
    timeframeSeconds: 60,
    candles: fixtureCandles(),
    now: () => 0,
  });
  const events = [];
  clock.onEvent((event) => events.push(event));
  clock.step(6);
  const direct = runBacktest(baseConfig());
  const fromEvents = runBacktestFromEvents(events, baseConfig());
  assert.equal(JSON.stringify(fromEvents), JSON.stringify(direct));
});

test("backtest JSON export round-trips losslessly", () => {
  const result = runBacktest(baseConfig());
  const restored = roundTripBacktestResult(result);
  assert.equal(JSON.stringify(restored), JSON.stringify(result));
  assert.equal(restored.finalEquity, result.finalEquity);
  assert.equal(restored.trades.length, result.trades.length);
});
