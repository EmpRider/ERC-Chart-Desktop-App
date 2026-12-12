import type {
  Candle,
  InstrumentId,
  Tick,
  TimeframeId,
} from "@erc-chart/contracts";

export type ReplayState = "idle" | "playing" | "paused" | "stopped";
export type ReplayEventKind =
  "candle" | "tick" | "clock-tick" | "state-change" | "ended";

export interface ReplayTick {
  readonly timestampMs: number;
  readonly price: number;
}

export interface ReplayEvent {
  readonly kind: ReplayEventKind;
  readonly sequence: number;
  readonly atMs: number;
  readonly cursor: number;
  readonly speed: number;
  readonly candle?: Candle;
  readonly tick?: ReplayTick;
}

export interface ReplayConfig {
  readonly sessionId: string;
  readonly instrumentId: InstrumentId;
  readonly timeframeId: TimeframeId;
  readonly timeframeSeconds: number;
  readonly candles: readonly Candle[];
  readonly ticks?: readonly Tick[];
  readonly speed?: number;
  readonly loop?: boolean;
  readonly startCursor?: number;
  readonly now?: () => number;
}

export interface ReplayStatus {
  readonly sessionId: string;
  readonly state: ReplayState;
  readonly cursor: number;
  readonly speed: number;
  readonly loop: boolean;
  readonly totalEvents: number;
  readonly endedAtMs?: number;
}

type TimelineEntry =
  | { readonly kind: "candle"; readonly atMs: number; readonly candle: Candle }
  | { readonly kind: "tick"; readonly atMs: number; readonly tick: ReplayTick };

const kindRank = { tick: 0, candle: 1 } as const;

function requireString(value: unknown, name: string): string {
  if (typeof value !== "string" || value.trim() !== value || value.length === 0)
    throw new RangeError(`${name} must be a non-empty trimmed string.`);
  return value;
}

function requirePositiveInteger(value: unknown, name: string): number {
  if (!Number.isSafeInteger(value) || (value as number) <= 0)
    throw new RangeError(`${name} must be a positive safe integer.`);
  return value as number;
}

function requireSpeed(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0)
    throw new RangeError("speed must be a positive finite number.");
  return value;
}

function validateCandle(
  candle: Candle,
  instrumentId: string,
  timeframeId: string,
): void {
  if (
    candle.instrumentId !== instrumentId ||
    candle.timeframeId !== timeframeId
  )
    throw new RangeError(
      "Candle identity does not match replay configuration.",
    );
  if (!Number.isSafeInteger(candle.openTimeMs) || candle.openTimeMs < 0)
    throw new RangeError(
      "Candle openTimeMs must be a non-negative safe integer.",
    );
  for (const value of [candle.open, candle.high, candle.low, candle.close]) {
    if (!Number.isFinite(value))
      throw new RangeError("Candle prices must be finite.");
  }
  if (candle.high < candle.low)
    throw new RangeError("Candle high must be greater than or equal to low.");
}

function validateTick(tick: Tick, instrumentId: string): ReplayTick {
  if (tick.instrumentId !== instrumentId)
    throw new RangeError("Tick identity does not match replay configuration.");
  if (!Number.isSafeInteger(tick.timestampMs) || tick.timestampMs < 0)
    throw new RangeError(
      "Tick timestampMs must be a non-negative safe integer.",
    );
  if (!Number.isFinite(tick.price))
    throw new RangeError("Tick price must be finite.");
  return Object.freeze({ timestampMs: tick.timestampMs, price: tick.price });
}

function buildTimeline(
  candles: readonly Candle[],
  ticks: readonly Tick[],
  instrumentId: string,
  timeframeId: string,
): readonly TimelineEntry[] {
  const entries: TimelineEntry[] = [];
  for (const candle of candles) {
    validateCandle(candle, instrumentId, timeframeId);
    entries.push({ kind: "candle", atMs: candle.openTimeMs, candle });
  }
  for (const tick of ticks) {
    const normalized = validateTick(tick, instrumentId);
    entries.push({
      kind: "tick",
      atMs: normalized.timestampMs,
      tick: normalized,
    });
  }
  entries.sort((left, right) => {
    if (left.atMs !== right.atMs) return left.atMs - right.atMs;
    return kindRank[left.kind] - kindRank[right.kind];
  });
  return Object.freeze(entries);
}

export function createReplayClock(config: ReplayConfig): ReplayClock {
  const sessionId = requireString(config.sessionId, "sessionId");
  const instrumentId = requireString(config.instrumentId, "instrumentId");
  const timeframeId = requireString(config.timeframeId, "timeframeId");
  const timeframeSeconds = requirePositiveInteger(
    config.timeframeSeconds,
    "timeframeSeconds",
  );
  void timeframeSeconds;
  let speed = config.speed === undefined ? 1 : requireSpeed(config.speed);
  const loop = config.loop === true;
  const now = config.now ?? (() => Date.now());
  const timeline = buildTimeline(
    config.candles,
    config.ticks ?? [],
    instrumentId,
    timeframeId,
  );
  const totalEvents = timeline.length;
  let cursor = config.startCursor === undefined ? 0 : config.startCursor;
  let state: ReplayState = "idle";
  let endedAtMs: number | undefined;
  let sequence = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<(event: ReplayEvent) => void>();

  if (!Number.isSafeInteger(cursor) || cursor < 0 || cursor > totalEvents)
    throw new RangeError("startCursor is out of range.");

  function emit(kind: ReplayEventKind, entry?: TimelineEntry): void {
    const event: ReplayEvent = Object.freeze({
      kind,
      sequence,
      atMs: now(),
      cursor,
      speed,
      ...(entry === undefined
        ? {}
        : entry.kind === "candle"
          ? { candle: entry.candle }
          : { tick: entry.tick }),
    });
    sequence += 1;
    for (const listener of [...listeners]) listener(event);
  }

  function advanceOne(): boolean {
    if (totalEvents === 0 || state === "stopped") return false;
    const entry = timeline[cursor];
    if (entry === undefined) return false;
    emit(entry.kind, entry);
    cursor += 1;
    if (cursor >= totalEvents) {
      if (loop) {
        cursor = 0;
      } else {
        state = "stopped";
        endedAtMs = now();
        emit("ended");
      }
    }
    return true;
  }

  function scheduleNext(): void {
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(
      () => {
        timer = undefined;
        if (state !== "playing") return;
        if (advanceOne() && state === "playing") scheduleNext();
      },
      Math.max(0, Math.floor(1000 / speed)),
    );
  }

  function start(): void {
    if (state === "playing") return;
    if (state === "stopped" && !loop) return;
    state = "playing";
    emit("state-change");
    scheduleNext();
  }

  function pause(): void {
    if (state === "paused" || state === "stopped") return;
    state = "paused";
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    emit("state-change");
  }

  function stop(): void {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    state = "stopped";
    cursor = 0;
    endedAtMs = undefined;
    emit("state-change");
  }

  function step(count = 1): number {
    if (!Number.isSafeInteger(count) || count < 1)
      throw new RangeError("step count must be a positive integer.");
    if (state === "stopped") return 0;
    if (state === "playing") pause();
    let advanced = 0;
    for (let index = 0; index < count; index += 1) {
      if (!advanceOne()) break;
      advanced += 1;
    }
    return advanced;
  }

  function seek(next: number): void {
    if (!Number.isSafeInteger(next) || next < 0 || next > totalEvents)
      throw new RangeError("Replay seek cursor is out of range.");
    cursor = next;
    if (state === "stopped") {
      state = "paused";
      endedAtMs = undefined;
    }
    emit("state-change");
  }

  function setSpeed(value: number): void {
    const next = requireSpeed(value);
    if (next === speed) return;
    speed = next;
    if (state === "playing") scheduleNext();
  }

  function status(): ReplayStatus {
    return Object.freeze({
      sessionId,
      state,
      cursor,
      speed,
      loop,
      totalEvents,
      ...(endedAtMs === undefined ? {} : { endedAtMs }),
    });
  }

  function onEvent(listener: (event: ReplayEvent) => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  function dispose(): void {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    listeners.clear();
  }

  function createApi(): ReplayClock {
    return Object.freeze({
      status,
      start,
      pause,
      stop,
      step,
      seek,
      setSpeed,
      onEvent,
      dispose,
    });
  }
  return createApi();
}

export interface ReplayClock {
  readonly status: () => ReplayStatus;
  readonly start: () => void;
  readonly pause: () => void;
  readonly stop: () => void;
  readonly step: (count?: number) => number;
  readonly seek: (cursor: number) => void;
  readonly setSpeed: (speed: number) => void;
  readonly onEvent: (listener: (event: ReplayEvent) => void) => () => void;
  readonly dispose: () => void;
}
