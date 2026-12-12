import assert from "node:assert/strict";
import test from "node:test";

import { ta } from "../dist/index.js";

import { readFileSync } from "node:fs";
const fixture = JSON.parse(
  readFileSync(new URL("./fixtures/ta-golden.json", import.meta.url), "utf8"),
);
const dataset = fixture.dataset;
const closes = dataset.map((c) => c.close);

const TOL = 1e-9;
const closeEnough = (actual, expected) => {
  if (typeof actual === "boolean" || typeof expected === "boolean")
    return actual === expected;
  // JSON has no NaN: golden fixtures store warm-up gaps as null.
  const expectedValue = expected === null ? Number.NaN : expected;
  if (Number.isNaN(actual) && Number.isNaN(expectedValue)) return true;
  if (!Number.isFinite(actual) || !Number.isFinite(expectedValue)) return false;
  return Math.abs(actual - expectedValue) <= TOL;
};

const compare = (label, actual, expected) => {
  assert.equal(actual.length, expected.length, `${label}: length`);
  let mismatches = 0;
  for (let index = 0; index < actual.length; index += 1) {
    if (!closeEnough(actual[index], expected[index])) {
      mismatches += 1;
      if (mismatches <= 3) {
        console.error(
          `${label}[${index}]: actual=${actual[index]} expected=${expected[index]}`,
        );
      }
    }
  }
  assert.equal(mismatches, 0, `${label}: ${mismatches} mismatch(es)`);
};

test("golden: SMA warm-up and steady state", () => {
  const actual = ta.movingAverage(closes, "sma", 14);
  compare("sma", actual, fixture.sma);
  assert.ok(actual.slice(0, 13).every((v) => Number.isNaN(v)));
});

test("golden: EMA seed then steady state", () => {
  const actual = ta.movingAverage(closes, "ema", 14);
  compare("ema", actual, fixture.ema);
  assert.ok(actual.slice(0, 13).every((v) => Number.isNaN(v)));
  assert.ok(Number.isFinite(actual.at(-1)));
});

test("golden: RMA", () => {
  const actual = ta.rma(closes, 14);
  compare("rma", actual, fixture.rma);
  assert.ok(actual.slice(0, 13).every((v) => Number.isNaN(v)));
});

test("golden: ATR batch", () => {
  const actual = ta.atr(dataset, 14);
  compare("atr", actual, fixture.atr);
});

test("golden: RSI", () => {
  const actual = ta.rsi(closes, 14);
  compare("rsi", actual, fixture.rsi);
});

test("golden: highest / lowest", () => {
  compare("highest", ta.highest(closes, 14), fixture.highest);
  compare("lowest", ta.lowest(closes, 14), fixture.lowest);
});

test("golden: sum", () => {
  compare("sum", ta.sum(closes, 14), fixture.sum);
});

test("golden: stdev", () => {
  compare("stdev", ta.stdev(closes, 14), fixture.stdev);
});

test("golden: linreg", () => {
  compare("linreg", ta.linreg(closes, 14), fixture.linreg);
});

test("golden: normalize", () => {
  compare("normalize", ta.normalize(closes, 14), fixture.normalize);
});

test("golden: trueRange", () => {
  compare("trueRange", ta.trueRange(dataset), fixture.trueRange);
});

test("golden: crossover", () => {
  const actual = ta.crossover(closes, ta.movingAverage(closes, "ema", 14));
  compare("crossover", actual, fixture.crossover);
});

test("golden: MACD", () => {
  const actual = ta.macd(closes, 12, 26, 9);
  for (const [key, expectedKey] of [
    ["macd", "macd"],
    ["signal", "signal"],
    ["histogram", "histogram"],
  ]) {
    compare(`macd.${key}`, actual[key], fixture.macd[expectedKey]);
  }
});

test("golden: Bollinger Bands", () => {
  const actual = ta.bollingerBands(closes, 20, 2);
  for (const [key, expectedKey] of [
    ["basis", "basis"],
    ["upper", "upper"],
    ["lower", "lower"],
  ]) {
    compare(`bb.${key}`, actual[key], fixture.bb[expectedKey]);
  }
});

test("golden: Stochastic", () => {
  const actual = ta.stoch(dataset, 14, 3);
  compare("stoch.k", actual.k, fixture.stoch.k);
  compare("stoch.d", actual.d, fixture.stoch.d);
});

test("golden: DMI / ADX", () => {
  const actual = ta.adx(dataset, 14);
  compare("adx.plusDI", actual.plusDI, fixture.adx.plusDI);
  compare("adx.minusDI", actual.minusDI, fixture.adx.minusDI);
  compare("adx.adx", actual.adx, fixture.adx.adx);
});

test("golden: source selector", () => {
  compare("source close", ta.source(dataset, "close"), fixture.sourceClose);
  compare("source hl2", ta.source(dataset, "hl2"), fixture.sourceHl2);
});
