import type {
  IndicatorRuntimeSignal,
  IndicatorRuntimeSignalSource,
} from "@erc-chart/contracts";

export const signalContractVersion = 1 as const;

/** Versioned publication shape. Producer-attributed, provider-neutral. */
export interface SignalPublication {
  readonly signalContractVersion: typeof signalContractVersion;
  readonly id: string;
  readonly indicatorId: string;
  readonly instrumentId: string;
  readonly timeframeId: string;
  readonly occurredAtMs: number;
  readonly direction: "long" | "neutral" | "short";
  readonly confidence?: number;
  readonly finalized: boolean;
  readonly sources?: readonly IndicatorRuntimeSignalSource[];
}

export function isSignalPublication(
  value: unknown,
): value is SignalPublication {
  if (!isRecord(value)) return false;
  return (
    value.signalContractVersion === signalContractVersion &&
    isText(value.id) &&
    isText(value.indicatorId) &&
    isText(value.instrumentId) &&
    isText(value.timeframeId, 64) &&
    isSafeTime(value.occurredAtMs) &&
    isDirection(value.direction) &&
    typeof value.finalized === "boolean" &&
    (value.confidence === undefined ||
      (isFiniteNumber(value.confidence) &&
        value.confidence >= 0 &&
        value.confidence <= 1)) &&
    (value.sources === undefined ||
      (Array.isArray(value.sources) &&
        value.sources.length <= 32 &&
        value.sources.every(isSignalSource)))
  );
}

export interface SignalSubscriptionOptions {
  /** Deliver finalized signals only (ADR-017 default actionable). */
  readonly finalizedOnly?: boolean;
  /** Minimum gap between deliveries to this consumer. */
  readonly cooldownMs?: number;
  /** Max batch size; 0 delivers one at a time. */
  readonly batchMax?: number;
}

export interface SignalRouterOptions {
  /** Audit history entries retained (default 1_000). */
  readonly auditRetention?: number;
  /** Pending queue cap per consumer (default 32). */
  readonly maxPendingPerConsumer?: number;
  /** Delivery attempts before dead-letter (default 3). */
  readonly maxDeliveryAttempts?: number;
  /** Base retry backoff in ms (default 50). */
  readonly retryBaseMs?: number;
}

export interface SignalAuditEntry {
  readonly signalId: string;
  readonly consumerId: string;
  readonly outcome: "delivered" | "dead-lettered" | "dropped";
  readonly attempts: number;
  readonly atMs: number;
}

export interface SignalConsumerSnapshot {
  readonly consumerId: string;
  readonly pending: number;
  readonly delivered: number;
  readonly failed: number;
  readonly deadLettered: number;
}

export type SignalHandler = (signal: SignalPublication) => void | Promise<void>;

interface Consumer {
  readonly id: string;
  handler: SignalHandler;
  finalizedOnly: boolean;
  cooldownMs: number;
  batchMax: number;
  queue: SignalPublication[];
  running: boolean;
  lastDeliveredAtMs: number;
  delivered: number;
  failed: number;
  deadLettered: number;
}

const DEFAULTS = {
  auditRetention: 1_000,
  maxPendingPerConsumer: 32,
  maxDeliveryAttempts: 3,
  retryBaseMs: 50,
};

/**
 * Bounded, per-consumer isolated signal router.
 *
 * Each consumer owns a queue and a serial delivery loop, so a failing or slow
 * consumer cannot block publication or other consumers. Failures retry with
 * exponential backoff, then dead-letter. Queues are capped (backpressure),
 * audit retention is configurable, and duplicates are suppressed per consumer.
 */
export class SignalRouter {
  private readonly options: Required<SignalRouterOptions>;
  private readonly consumers = new Map<string, Consumer>();
  private readonly audit: SignalAuditEntry[] = [];
  private readonly delivered = new Map<string, Set<string>>();
  private closed = false;

  constructor(options: SignalRouterOptions = {}) {
    this.options = { ...DEFAULTS, ...options };
  }

  publish(signal: unknown): {
    readonly accepted: boolean;
    readonly reason?: string;
  } {
    if (this.closed) return { accepted: false, reason: "router closed" };
    if (!isSignalPublication(signal))
      return { accepted: false, reason: "invalid signal publication" };
    for (const consumer of this.consumers.values()) {
      if (consumer.finalizedOnly && !signal.finalized) continue;
      // Idempotency: at most one delivery per (consumer, signal id).
      if (this.delivered.get(signal.id)?.has(consumer.id)) continue;
      if (consumer.queue.some((queued) => queued.id === signal.id)) continue;
      if (consumer.queue.length >= this.options.maxPendingPerConsumer) {
        consumer.deadLettered += 1;
        this.record(signal.id, consumer.id, "dropped", 0);
        continue;
      }
      consumer.queue.push(signal);
      void this.drain(consumer);
    }
    return { accepted: true };
  }

  subscribe(
    consumerId: string,
    handler: SignalHandler,
    options: SignalSubscriptionOptions = {},
  ): void {
    if (!isText(consumerId, 128))
      throw new TypeError("consumerId must be non-empty text (<=128).");
    if (typeof handler !== "function")
      throw new TypeError("handler must be a function.");
    const existing = this.consumers.get(consumerId);
    if (existing !== undefined) {
      existing.handler = handler;
      existing.finalizedOnly = options.finalizedOnly ?? false;
      existing.cooldownMs = Math.max(0, options.cooldownMs ?? 0);
      existing.batchMax = Math.max(0, options.batchMax ?? 0);
      return;
    }
    this.consumers.set(consumerId, {
      id: consumerId,
      handler,
      finalizedOnly: options.finalizedOnly ?? false,
      cooldownMs: Math.max(0, options.cooldownMs ?? 0),
      batchMax: Math.max(0, options.batchMax ?? 0),
      queue: [],
      running: false,
      lastDeliveredAtMs: 0,
      delivered: 0,
      failed: 0,
      deadLettered: 0,
    });
  }

  unsubscribe(consumerId: string): void {
    const consumer = this.consumers.get(consumerId);
    if (consumer === undefined) return;
    consumer.queue = [];
    this.consumers.delete(consumerId);
  }

  consumerSnapshots(): readonly SignalConsumerSnapshot[] {
    return [...this.consumers.values()].map((consumer) => ({
      consumerId: consumer.id,
      pending: consumer.queue.length,
      delivered: consumer.delivered,
      failed: consumer.failed,
      deadLettered: consumer.deadLettered,
    }));
  }

  /** Audit history, newest first, bounded by auditRetention. */
  auditHistory(): readonly SignalAuditEntry[] {
    return [...this.audit].reverse();
  }

  /** Resolve once all consumer queues have drained (test/diagnostic helper). */
  async whenIdle(): Promise<void> {
    while (
      [...this.consumers.values()].some((c) => c.running || c.queue.length > 0)
    )
      await new Promise((resolve) => setTimeout(resolve, 1));
  }

  close(): void {
    this.closed = true;
    for (const consumer of this.consumers.values()) consumer.queue = [];
    this.consumers.clear();
    this.audit.length = 0;
    this.delivered.clear();
  }

  private async drain(consumer: Consumer): Promise<void> {
    if (consumer.running) return;
    consumer.running = true;
    try {
      while (consumer.queue.length > 0 && !this.closed) {
        const signal = consumer.queue[0];
        if (signal === undefined) break;
        const wait =
          consumer.lastDeliveredAtMs + consumer.cooldownMs - Date.now();
        if (wait > 0) await delay(wait);
        let attempts = 0;
        for (;;) {
          attempts += 1;
          try {
            await consumer.handler(signal);
            consumer.lastDeliveredAtMs = Date.now();
            consumer.delivered += 1;
            this.markDelivered(signal.id, consumer.id);
            consumer.queue.shift();
            this.record(signal.id, consumer.id, "delivered", attempts);
            break;
          } catch {
            consumer.failed += 1;
            if (attempts >= this.options.maxDeliveryAttempts) {
              consumer.deadLettered += 1;
              consumer.queue.shift();
              this.record(signal.id, consumer.id, "dead-lettered", attempts);
              break;
            }
            await delay(this.options.retryBaseMs * 2 ** (attempts - 1));
          }
        }
        if (consumer.batchMax > 0) await delay(0);
      }
    } finally {
      consumer.running = false;
    }
  }

  private markDelivered(signalId: string, consumerId: string): void {
    const set = this.delivered.get(signalId);
    if (set === undefined) this.delivered.set(signalId, new Set([consumerId]));
    else set.add(consumerId);
  }

  private record(
    signalId: string,
    consumerId: string,
    outcome: SignalAuditEntry["outcome"],
    attempts: number,
  ): void {
    this.audit.push({
      signalId,
      consumerId,
      outcome,
      attempts,
      atMs: Date.now(),
    });
    while (this.audit.length > this.options.auditRetention) this.audit.shift();
  }
}

/** Converts a runtime snapshot signal into a publication, enriching identity. */
export function toSignalPublication(
  signal: IndicatorRuntimeSignal,
  identity: {
    readonly indicatorId: string;
    readonly instrumentId: string;
    readonly timeframeId: string;
  },
): SignalPublication {
  return {
    signalContractVersion,
    id: signal.id,
    indicatorId: identity.indicatorId,
    instrumentId: identity.instrumentId,
    timeframeId: identity.timeframeId,
    occurredAtMs: signal.occurredAtMs,
    direction: signal.direction,
    ...(signal.confidence === undefined
      ? {}
      : { confidence: signal.confidence }),
    finalized: signal.finalized,
    ...(signal.sources === undefined ? {} : { sources: signal.sources }),
  };
}

/** Redacts credential-like identity fields before logging/audit export. */
export function redactSignalSources(
  sources: readonly IndicatorRuntimeSignalSource[] | undefined,
): readonly IndicatorRuntimeSignalSource[] | undefined {
  if (sources === undefined) return undefined;
  return sources.map((source) => ({
    ...source,
    ...(source.providerProfileId === undefined
      ? {}
      : { providerProfileId: redact(source.providerProfileId) }),
    ...(source.instrumentId === undefined
      ? {}
      : { instrumentId: redact(source.instrumentId) }),
  }));
}

function redact(value: string): string {
  return value.length <= 4 ? "••••" : `••••${value.slice(-4)}`;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isSafeTime(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) >= 0;
}

function isText(value: unknown, maximum = 256): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= maximum &&
    value.trim() === value
  );
}

function isDirection(value: unknown): value is SignalPublication["direction"] {
  return value === "long" || value === "neutral" || value === "short";
}

function isSignalSource(value: unknown): value is IndicatorRuntimeSignalSource {
  if (!isRecord(value)) return false;
  const provenance = value.provenance;
  return (
    (value.providerProfileId === undefined ||
      isText(value.providerProfileId)) &&
    (value.instrumentId === undefined || isText(value.instrumentId)) &&
    isText(value.timeframeId, 64) &&
    isText(value.activeTimeframeId, 64) &&
    isSafeTime(value.openTimeMs) &&
    isSafeTime(value.generation) &&
    isSafeTime(value.revision) &&
    isRecord(provenance) &&
    ((provenance.kind === "market" && provenance.candleType === "standard") ||
      (provenance.kind === "synthetic" &&
        provenance.candleType === "heikin-ashi"))
  );
}
