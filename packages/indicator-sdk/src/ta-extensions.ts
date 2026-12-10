import type { Candle } from "@erc-chart/contracts";
import type { NumericTaKernel, TaUpdatePhase } from "./ta.js";
import {
  createDmiKernel,
  createHighestKernel,
  createLowestKernel,
  createMovingAverageKernel,
  trueRange,
} from "./ta.js";
import { priceValue } from "./series.js";
import { RollingWindow } from "./ta.js";

export interface MacdPoint {
  readonly macd: number;
  readonly signal: number;
  readonly histogram: number;
}

export interface MacdSeries {
  readonly macd: number[];
  readonly signal: number[];
  readonly histogram: number[];
}

export interface BollingerBandsPoint {
  readonly basis: number;
  readonly upper: number;
  readonly lower: number;
}

export interface BollingerBandsSeries {
  readonly basis: number[];
  readonly upper: number[];
  readonly lower: number[];
}

export interface StochPoint {
  readonly k: number;
  readonly d: number;
}

export interface StochSeries {
  readonly k: number[];
  readonly d: number[];
}

export type PriceSource =
  "close" | "open" | "high" | "low" | "hl2" | "hlc3" | "ohlc4";

function sourceValue(candle: Candle, source: PriceSource): number {
  switch (source) {
    case "hl2":
      return (candle.high + candle.low) / 2;
    case "hlc3":
      return (candle.high + candle.low + candle.close) / 3;
    case "ohlc4":
      return (candle.open + candle.high + candle.low + candle.close) / 4;
    default:
      return priceValue(candle, source);
  }
}

function windowFull(ready: boolean, count: number, capacity: number): boolean {
  return ready && Math.min(count + 1, capacity) === capacity;
}

/** Rolling sum over a fixed window. NaN until the window is full. */
class SumKernel implements NumericTaKernel {
  readonly #window: RollingWindow;

  constructor(readonly period: number) {
    this.#window = new RollingWindow(period);
  }

  update(value: number, phase: TaUpdatePhase): number {
    const candidate = this.#window.candidate(value);
    const result =
      windowFull(true, this.#window.count, this.#window.capacity) &&
      candidate.invalid === 0
        ? candidate.sum
        : Number.NaN;
    if (phase === "finalized") this.#window.commit(value);
    return result;
  }
}

/** Population standard deviation over a fixed window. NaN until the window is full. */
class StdevKernel implements NumericTaKernel {
  readonly #period: number;
  readonly #window: RollingWindow;
  #sumSq = 0;

  constructor(period: number) {
    this.#period = Math.max(1, Math.floor(period));
    this.#window = new RollingWindow(this.#period);
  }

  update(value: number, phase: TaUpdatePhase): number {
    const candidate = this.#window.candidate(value);
    const ready =
      windowFull(true, this.#window.count, this.#window.capacity) &&
      candidate.invalid === 0;
    let sumSq = this.#sumSq;
    if (this.#window.count === this.#window.capacity) {
      const expired = this.#window.oldest();
      if (Number.isFinite(expired)) sumSq -= expired * expired;
    }
    if (Number.isFinite(value)) sumSq += value * value;
    const result = ready
      ? Math.sqrt(
          Math.max(
            sumSq / this.#period - (candidate.sum / this.#period) ** 2,
            0,
          ),
        )
      : Number.NaN;
    if (phase === "finalized") {
      this.#window.commit(value);
      this.#sumSq = sumSq;
    }
    return result;
  }
}

/** Linear regression value at the newest bar over a fixed window. NaN until full. */
class LinregKernel implements NumericTaKernel {
  readonly #period: number;
  readonly #window: RollingWindow;

  constructor(period: number) {
    this.#period = Math.max(1, Math.floor(period));
    this.#window = new RollingWindow(this.#period);
  }

  update(value: number, phase: TaUpdatePhase): number {
    const candidate = this.#window.candidate(value);
    const ready =
      windowFull(true, this.#window.count, this.#window.capacity) &&
      candidate.invalid === 0;
    let result = Number.NaN;
    if (ready) {
      const n = this.#period;
      let sumX = 0;
      let sumY = 0;
      let sumXY = 0;
      let sumX2 = 0;
      let bad = false;
      for (let index = 0; index < n; index += 1) {
        const y = this.#window.at(index);
        if (!Number.isFinite(y)) {
          bad = true;
          break;
        }
        const x = n - 1 - index;
        sumX += x;
        sumY += y;
        sumXY += x * y;
        sumX2 += x * x;
      }
      if (!bad) {
        const denominator = n * sumX2 - sumX * sumX;
        const slope =
          denominator === 0 ? 0 : (n * sumXY - sumX * sumY) / denominator;
        const intercept = (sumY - slope * sumX) / n;
        result = intercept + slope * (n - 1);
      }
    }
    if (phase === "finalized") this.#window.commit(value);
    return result;
  }
}

/** Min-max normalization of the current value within the window to [0, 1]. */
class NormalizeKernel implements NumericTaKernel {
  readonly #period: number;
  readonly #window: RollingWindow;

  constructor(period: number) {
    this.#period = Math.max(1, Math.floor(period));
    this.#window = new RollingWindow(this.#period);
  }

  update(value: number, phase: TaUpdatePhase): number {
    const candidate = this.#window.candidate(value);
    const ready =
      windowFull(true, this.#window.count, this.#window.capacity) &&
      candidate.invalid === 0;
    let result = Number.NaN;
    if (ready) {
      let lowest = Number.POSITIVE_INFINITY;
      let highest = Number.NEGATIVE_INFINITY;
      let bad = false;
      for (let index = 0; index < this.#period; index += 1) {
        const y = this.#window.at(index);
        if (!Number.isFinite(y)) {
          bad = true;
          break;
        }
        lowest = Math.min(lowest, y);
        highest = Math.max(highest, y);
      }
      if (!bad) {
        const span = highest - lowest;
        result = span === 0 ? 0.5 : (value - lowest) / span;
      }
    }
    if (phase === "finalized") this.#window.commit(value);
    return result;
  }
}

class MacdKernel {
  readonly #fast: NumericTaKernel;
  readonly #slow: NumericTaKernel;
  readonly #signal: NumericTaKernel;

  constructor(fast: number, slow: number, signal: number) {
    this.#fast = createMovingAverageKernel("ema", fast);
    this.#slow = createMovingAverageKernel("ema", slow);
    this.#signal = createMovingAverageKernel("ema", signal);
  }

  update(value: number, phase: TaUpdatePhase): MacdPoint {
    const fast = this.#fast.update(value, phase);
    const slow = this.#slow.update(value, phase);
    const macd =
      Number.isFinite(fast) && Number.isFinite(slow) ? fast - slow : Number.NaN;
    const signal = this.#signal.update(macd, phase);
    const histogram =
      Number.isFinite(macd) && Number.isFinite(signal)
        ? macd - signal
        : Number.NaN;
    return {
      macd: Number.isFinite(macd) ? macd : Number.NaN,
      signal,
      histogram,
    };
  }
}

class BollingerBandsKernel {
  readonly #sma: NumericTaKernel;
  readonly #stdev: StdevKernel;
  readonly #mult: number;

  constructor(period: number, mult: number) {
    this.#sma = createMovingAverageKernel("sma", period);
    this.#stdev = new StdevKernel(period);
    this.#mult = mult;
  }

  update(value: number, phase: TaUpdatePhase): BollingerBandsPoint {
    const basis = this.#sma.update(value, phase);
    const deviation = this.#stdev.update(value, phase);
    const finite = Number.isFinite(basis) && Number.isFinite(deviation);
    return {
      basis: Number.isFinite(basis) ? basis : Number.NaN,
      upper: finite ? basis + this.#mult * deviation : Number.NaN,
      lower: finite ? basis - this.#mult * deviation : Number.NaN,
    };
  }
}

class StochKernel {
  readonly #period: number;
  readonly #smooth: number;
  readonly #high: NumericTaKernel;
  readonly #low: NumericTaKernel;
  readonly #dSma: NumericTaKernel;

  constructor(period: number, smooth: number) {
    this.#period = Math.max(1, Math.floor(period));
    this.#smooth = Math.max(1, Math.floor(smooth));
    this.#high = createHighestKernel(this.#period);
    this.#low = createLowestKernel(this.#period);
    this.#dSma = createMovingAverageKernel("sma", this.#smooth);
  }

  update(
    close: number,
    high: number,
    low: number,
    phase: TaUpdatePhase,
  ): StochPoint {
    const highest = this.#high.update(high, phase);
    const lowest = this.#low.update(low, phase);
    let k = Number.NaN;
    if (
      Number.isFinite(close) &&
      Number.isFinite(highest) &&
      Number.isFinite(lowest)
    ) {
      const span = highest - lowest;
      k = span === 0 ? 50 : ((close - lowest) / span) * 100;
    }
    const d = this.#dSma.update(k, phase);
    return { k: Number.isFinite(k) ? k : Number.NaN, d };
  }
}

export {
  BollingerBandsKernel,
  LinregKernel,
  MacdKernel,
  NormalizeKernel,
  StdevKernel,
  StochKernel,
  SumKernel,
};

export function createSumKernel(period: number): NumericTaKernel {
  return new SumKernel(period);
}

export function createStdevKernel(period: number): NumericTaKernel {
  return new StdevKernel(period);
}

export function createLinregKernel(period: number): NumericTaKernel {
  return new LinregKernel(period);
}

export function createNormalizeKernel(period: number): NumericTaKernel {
  return new NormalizeKernel(period);
}

export function createMacdKernel(
  fast: number,
  slow: number,
  signal: number,
): MacdKernel {
  return new MacdKernel(fast, slow, signal);
}

export function createBollingerBandsKernel(
  period: number,
  mult: number,
): BollingerBandsKernel {
  return new BollingerBandsKernel(period, mult);
}

export function createStochKernel(period: number, smooth: number): StochKernel {
  return new StochKernel(period, smooth);
}

export function sum(values: readonly number[], period: number): number[] {
  const kernel = new SumKernel(period);
  return values.map((value) => kernel.update(value, "finalized"));
}

export function stdev(values: readonly number[], period: number): number[] {
  const kernel = new StdevKernel(period);
  return values.map((value) => kernel.update(value, "finalized"));
}

export function linreg(values: readonly number[], period: number): number[] {
  const kernel = new LinregKernel(period);
  return values.map((value) => kernel.update(value, "finalized"));
}

export function normalize(values: readonly number[], period: number): number[] {
  const kernel = new NormalizeKernel(period);
  return values.map((value) => kernel.update(value, "finalized"));
}

export function source(
  candles: readonly Candle[],
  source: PriceSource = "close",
): number[] {
  return candles.map((candle) => sourceValue(candle, source));
}

export function macd(
  values: readonly number[],
  fast = 12,
  slow = 26,
  signal = 9,
): MacdSeries {
  const kernel = new MacdKernel(fast, slow, signal);
  const macd = [] as number[];
  const signalLine = [] as number[];
  const histogram = [] as number[];
  for (const value of values) {
    const point = kernel.update(value, "finalized");
    macd.push(point.macd);
    signalLine.push(point.signal);
    histogram.push(point.histogram);
  }
  return { macd, signal: signalLine, histogram };
}

export function bollingerBands(
  values: readonly number[],
  period = 20,
  mult = 2,
): BollingerBandsSeries {
  const kernel = new BollingerBandsKernel(period, mult);
  const basis = [] as number[];
  const upper = [] as number[];
  const lower = [] as number[];
  for (const value of values) {
    const point = kernel.update(value, "finalized");
    basis.push(point.basis);
    upper.push(point.upper);
    lower.push(point.lower);
  }
  return { basis, upper, lower };
}

export function stoch(
  candles: readonly Candle[],
  period = 14,
  smooth = 3,
): StochSeries {
  const kernel = new StochKernel(period, smooth);
  const k = [] as number[];
  const d = [] as number[];
  for (const candle of candles) {
    const point = kernel.update(
      candle.close,
      candle.high,
      candle.low,
      "finalized",
    );
    k.push(point.k);
    d.push(point.d);
  }
  return { k, d };
}

export function rma(values: readonly number[], period: number): number[] {
  const kernel = createMovingAverageKernel("rma", period);
  return values.map((value) => kernel.update(value, "finalized"));
}

export function adx(
  candles: readonly Candle[],
  period = 14,
): { plusDI: number[]; minusDI: number[]; adx: number[] } {
  const kernel = createDmiKernel(period);
  const plusDI = [] as number[];
  const minusDI = [] as number[];
  const adxLine = [] as number[];
  for (const candle of candles) {
    const point = kernel.update(candle, "finalized");
    plusDI.push(point.plusDI);
    minusDI.push(point.minusDI);
    adxLine.push(point.adx);
  }
  return { plusDI, minusDI, adx: adxLine };
}

export function tr(candles: readonly Candle[]): number[] {
  return trueRange(candles);
}

export function normalizeCandles(
  candles: readonly Candle[],
  period = 14,
): number[] {
  const closes = source(candles, "close");
  return normalize(closes, period);
}
