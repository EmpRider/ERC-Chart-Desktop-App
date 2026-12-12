import type { Candle, InstrumentId, TimeframeId } from "@erc-chart/contracts";
import type { ReplayEvent } from "./replay.js";

export type TradeSide = "long" | "short";
export type SkipReason =
  | "flat-candle"
  | "outside-session"
  | "insufficient-bars"
  | "max-positions"
  | "neutral-signal";

export interface Fill {
  readonly price: number;
  readonly atMs: number;
  readonly fee: number;
  readonly slippage: number;
}

export interface Trade {
  readonly id: string;
  readonly side: TradeSide;
  readonly entry: Fill;
  readonly exit?: Fill;
  readonly quantity: number;
  readonly realizedPnl?: number;
  readonly durationMs?: number;
}

export interface SkipRecord {
  readonly candleOpenTimeMs: number;
  readonly reason: SkipReason;
}

export interface EquityPoint {
  readonly atMs: number;
  readonly equity: number;
  readonly drawdown: number;
}

export type SignalFn = (
  candle: Candle,
  index: number,
  history: readonly Candle[],
) => TradeSide | "neutral";

export interface BacktestConfig {
  readonly sessionId: string;
  readonly instrumentId: InstrumentId;
  readonly timeframeId: TimeframeId;
  readonly timeframeSeconds: number;
  readonly candles: readonly Candle[];
  readonly signal: SignalFn;
  readonly initialCapital: number;
  readonly quantity?: number;
  readonly feeRate?: number;
  readonly slippageRate?: number;
  readonly hedge?: boolean;
  readonly calcTimeframeSeconds?: number;
  readonly skipFlatCandles?: boolean;
  readonly sessionStartMs?: number;
  readonly sessionEndMs?: number;
}

export interface BacktestResult {
  readonly sessionId: string;
  readonly trades: readonly Trade[];
  readonly skips: readonly SkipRecord[];
  readonly equityCurve: readonly EquityPoint[];
  readonly finalEquity: number;
  readonly totalPnl: number;
  readonly totalFees: number;
  readonly winCount: number;
  readonly lossCount: number;
  readonly winRate: number;
  readonly profitFactor: number;
  readonly maxDrawdown: number;
}

function requireString(value: unknown, name: string): string {
  if (typeof value !== "string" || value.length === 0)
    throw new RangeError(`${name} must be a non-empty string.`);
  return value;
}

function requirePositive(value: unknown, name: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0)
    throw new RangeError(`${name} must be a positive finite number.`);
  return value;
}

function requireNonNegative(value: unknown, name: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0)
    throw new RangeError(`${name} must be a non-negative finite number.`);
  return value;
}

function isFlatCandle(candle: Candle): boolean {
  return candle.high === candle.low || (candle.volume ?? 0) === 0;
}

function aggregateTimeframe(
  candles: readonly Candle[],
  seconds: number,
): readonly Candle[] {
  const buckets = new Map<number, Candle>();
  for (const candle of candles) {
    const openTimeMs =
      Math.floor(candle.openTimeMs / (seconds * 1000)) * (seconds * 1000);
    const current = buckets.get(openTimeMs);
    if (current === undefined) {
      buckets.set(openTimeMs, candle);
      continue;
    }
    buckets.set(openTimeMs, {
      ...current,
      high: Math.max(current.high, candle.high),
      low: Math.min(current.low, candle.low),
      close: candle.close,
      volume: (current.volume ?? 0) + (candle.volume ?? 0),
    });
  }
  return Object.freeze(
    [...buckets.values()].sort(
      (left, right) => left.openTimeMs - right.openTimeMs,
    ),
  );
}

export function runBacktest(config: BacktestConfig): BacktestResult {
  const sessionId = requireString(config.sessionId, "sessionId");
  const initialCapital = requirePositive(
    config.initialCapital,
    "initialCapital",
  );
  const quantity =
    config.quantity === undefined
      ? 1
      : requirePositive(config.quantity, "quantity");
  const feeRate =
    config.feeRate === undefined
      ? 0
      : requireNonNegative(config.feeRate, "feeRate");
  const slippageRate =
    config.slippageRate === undefined
      ? 0
      : requireNonNegative(config.slippageRate, "slippageRate");
  const hedge = config.hedge === true;
  const skipFlat = config.skipFlatCandles === true;
  if (typeof config.signal !== "function")
    throw new RangeError("signal must be a function.");
  const calcSeconds = config.calcTimeframeSeconds;

  const candles = [...config.candles].sort(
    (left, right) => left.openTimeMs - right.openTimeMs,
  );
  const evaluation =
    calcSeconds === undefined
      ? candles
      : aggregateTimeframe(
          candles,
          requirePositive(calcSeconds, "calcTimeframeSeconds"),
        );

  const trades: Trade[] = [];
  const skips: SkipRecord[] = [];
  const equityCurve: EquityPoint[] = [];
  const open: { id: string; side: TradeSide; entry: Fill }[] = [];
  let equity = initialCapital;
  let peak = initialCapital;
  let maxDrawdown = 0;
  let totalFees = 0;
  let counter = 0;

  const recordEquity = (atMs: number): void => {
    if (equity > peak) peak = equity;
    const drawdown = peak - equity;
    maxDrawdown = Math.max(maxDrawdown, drawdown);
    equityCurve.push(Object.freeze({ atMs, equity, drawdown }));
  };

  const close = (
    position: { id: string; side: TradeSide; entry: Fill },
    price: number,
    atMs: number,
  ): void => {
    const fee = price * quantity * feeRate;
    const slippage = price * quantity * slippageRate;
    totalFees += fee;
    const gross =
      position.side === "long"
        ? (price - position.entry.price) * quantity
        : (position.entry.price - price) * quantity;
    const exitPnl = gross - fee - slippage;
    const realized = exitPnl - position.entry.fee - position.entry.slippage;
    equity += exitPnl;
    const exit: Fill = { price, atMs, fee, slippage };
    const index = trades.findIndex(({ id }) => id === position.id);
    const existing = trades[index];
    if (existing !== undefined) {
      trades[index] = Object.freeze({
        ...existing,
        exit,
        realizedPnl: realized,
        durationMs: atMs - existing.entry.atMs,
      });
    }
    recordEquity(atMs);
  };

  for (let index = 0; index < evaluation.length; index += 1) {
    const candle = evaluation[index];
    if (candle === undefined) continue;
    if (
      config.sessionStartMs !== undefined &&
      candle.openTimeMs < config.sessionStartMs
    ) {
      skips.push(
        Object.freeze({
          candleOpenTimeMs: candle.openTimeMs,
          reason: "outside-session",
        }),
      );
      continue;
    }
    if (
      config.sessionEndMs !== undefined &&
      candle.openTimeMs >= config.sessionEndMs
    ) {
      skips.push(
        Object.freeze({
          candleOpenTimeMs: candle.openTimeMs,
          reason: "outside-session",
        }),
      );
      continue;
    }
    if (skipFlat && isFlatCandle(candle)) {
      skips.push(
        Object.freeze({
          candleOpenTimeMs: candle.openTimeMs,
          reason: "flat-candle",
        }),
      );
      continue;
    }
    const signal = config.signal(candle, index, evaluation.slice(0, index + 1));
    if (signal === "neutral") {
      skips.push(
        Object.freeze({
          candleOpenTimeMs: candle.openTimeMs,
          reason: "neutral-signal",
        }),
      );
      continue;
    }
    if (open.some((position) => position.side === signal)) {
      skips.push(
        Object.freeze({
          candleOpenTimeMs: candle.openTimeMs,
          reason: "max-positions",
        }),
      );
      continue;
    }
    if (!hedge) {
      const existing = open.shift();
      if (existing !== undefined) {
        if (existing.side === signal) {
          open.unshift(existing);
          skips.push(
            Object.freeze({
              candleOpenTimeMs: candle.openTimeMs,
              reason: "max-positions",
            }),
          );
          continue;
        }
        close(existing, candle.close, candle.openTimeMs);
      }
    }
    const fee = candle.close * quantity * feeRate;
    const slippage = candle.close * quantity * slippageRate;
    totalFees += fee;
    equity -= fee + slippage;
    counter += 1;
    const entry: Fill = {
      price: candle.close,
      atMs: candle.openTimeMs,
      fee,
      slippage,
    };
    const trade: Trade = Object.freeze({
      id: `trade-${counter}`,
      side: signal,
      entry,
      quantity,
    });
    trades.push(trade);
    open.push({ id: trade.id, side: signal, entry });
    recordEquity(candle.openTimeMs);
  }

  const last = evaluation[evaluation.length - 1];
  for (const position of open) {
    close(
      position,
      last?.close ?? position.entry.price,
      last?.openTimeMs ?? position.entry.atMs,
    );
  }

  const realized = trades.map(({ realizedPnl }) => realizedPnl ?? 0);
  const winCount = realized.filter((value) => value > 0).length;
  const lossCount = realized.filter((value) => value < 0).length;
  const grossProfit = realized
    .filter((value) => value > 0)
    .reduce((sum, value) => sum + value, 0);
  const grossLoss = Math.abs(
    realized
      .filter((value) => value < 0)
      .reduce((sum, value) => sum + value, 0),
  );

  return Object.freeze({
    sessionId,
    trades: Object.freeze(trades),
    skips: Object.freeze(skips),
    equityCurve: Object.freeze(equityCurve),
    finalEquity: equity,
    totalPnl: equity - initialCapital,
    totalFees,
    winCount,
    lossCount,
    winRate: trades.length === 0 ? 0 : winCount / trades.length,
    profitFactor:
      grossLoss === 0
        ? grossProfit === 0
          ? 1
          : Infinity
        : grossProfit / grossLoss,
    maxDrawdown,
  });
}

/** Deterministic replay-driven backtest: identical event streams produce identical results. */
export function runBacktestFromEvents(
  events: readonly ReplayEvent[],
  config: Omit<BacktestConfig, "candles">,
): BacktestResult {
  const candles = events.flatMap((event) =>
    event.candle === undefined ? [] : [event.candle],
  );
  return runBacktest({ ...config, candles });
}
