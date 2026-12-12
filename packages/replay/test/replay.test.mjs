import assert from "node:assert/strict";
import test from "node:test";
import { createReplayClock } from "../dist/index.js";

function candle(openTimeMs, open, close, volume) {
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

function makeCandles(count) {
  const candles = [];
  for (let index = 0; index < count; index += 1) {
    candles.push(candle(index * 60_000, 100 + index, 101 + index, index + 1));
  }
  return candles;
}

test("replay clock emits deterministic byte-stable event ordering", () => {
  let tickCounter = 0;
  const now = () => {
    tickCounter += 1;
    return 1_000_000 + tickCounter;
  };
  const collect = () => {
    const clock = createReplayClock({
      sessionId: "s1",
      instrumentId: "BTCUSD",
      timeframeId: "1m",
      timeframeSeconds: 60,
      candles: makeCandles(5),
      now,
    });
    const events = [];
    clock.onEvent((event) => events.push(event));
    assert.equal(clock.step(5), 5);
    return events.map((event) =>
      JSON.stringify({
        kind: event.kind,
        sequence: event.sequence,
        cursor: event.cursor,
        candle: event.candle,
      }),
    );
  };
  const first = collect();
  const second = collect();
  assert.deepEqual(first, second);
  assert.equal(first.length, 6);
  assert.equal(JSON.parse(first[0]).kind, "candle");
  assert.equal(JSON.parse(first.at(-1)).kind, "ended");
});

test("replay clock pause/step/seek/speed control", () => {
  const clock = createReplayClock({
    sessionId: "s2",
    instrumentId: "BTCUSD",
    timeframeId: "1m",
    timeframeSeconds: 60,
    candles: makeCandles(4),
    now: () => 0,
  });
  assert.equal(clock.status().state, "idle");
  assert.equal(clock.step(2), 2);
  assert.equal(clock.status().cursor, 2);
  clock.seek(0);
  assert.equal(clock.status().cursor, 0);
  clock.setSpeed(10);
  assert.equal(clock.status().speed, 10);
  clock.pause();
  assert.equal(clock.status().state, "paused");
  clock.stop();
  assert.equal(clock.status().cursor, 0);
});

test("replay clock rejects invalid input at boundary", () => {
  assert.throws(
    () =>
      createReplayClock({
        sessionId: "",
        instrumentId: "BTCUSD",
        timeframeId: "1m",
        timeframeSeconds: 60,
        candles: [],
      }),
    RangeError,
  );
  assert.throws(
    () =>
      createReplayClock({
        sessionId: "s",
        instrumentId: "BTCUSD",
        timeframeId: "1m",
        timeframeSeconds: 0,
        candles: [],
      }),
    RangeError,
  );
  const clock = createReplayClock({
    sessionId: "s",
    instrumentId: "BTCUSD",
    timeframeId: "1m",
    timeframeSeconds: 60,
    candles: makeCandles(2),
    now: () => 0,
  });
  assert.throws(() => clock.seek(99), RangeError);
  assert.throws(() => clock.step(0), RangeError);
});

test("replay clock ends and reports ended state", () => {
  const clock = createReplayClock({
    sessionId: "s3",
    instrumentId: "BTCUSD",
    timeframeId: "1m",
    timeframeSeconds: 60,
    candles: makeCandles(2),
    now: () => 0,
  });
  const events = [];
  clock.onEvent((event) => events.push(event.kind));
  assert.equal(clock.step(2), 2);
  assert.equal(clock.status().state, "stopped");
  assert.ok(events.includes("ended"));
  assert.equal(clock.step(1), 0);
});
