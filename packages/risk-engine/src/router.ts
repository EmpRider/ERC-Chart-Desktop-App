import type {
  Order,
  OrderStatus,
  TradeIntent,
  TradeIntentDecision,
} from "@erc-chart/contracts";
import { validateOrderTransition } from "@erc-chart/contracts";

// CTP-006: live automated execution is EXCLUDED unless written provider authorization
// and independent legal/compliance review explicitly permit it. Until an execution
// adapter is registered here, every route attempt is blocked. Never enable live trading.
export interface ExecutionAdapter {
  readonly providerId: string;
  readonly place: (
    order: Order,
  ) => Promise<{ readonly status: OrderStatus; readonly reason?: string }>;
  readonly cancel: (
    orderId: string,
  ) => Promise<{ readonly status: OrderStatus }>;
}

export type RouteResult =
  | { readonly kind: "placed"; readonly order: Order }
  | {
      readonly kind: "rejected";
      readonly reason: string;
      readonly order: Order;
    }
  | { readonly kind: "blocked"; readonly reason: string };

export interface RouterConfig {
  readonly rateWindowMs: number;
  readonly maxOrdersPerWindow: number;
}

const TERMINAL: readonly OrderStatus[] = [
  "filled",
  "canceled",
  "rejected",
  "expired",
];

export class ExecutionRouter {
  private readonly orders = new Map<string, Order>();
  private readonly byClientId = new Map<string, string>();
  private recentTimestamps: number[] = [];
  private adapter: ExecutionAdapter | null = null;
  private seq = 0;

  private readonly config: RouterConfig;
  constructor(config: RouterConfig) {
    this.config = config;
  }

  registerAdapter(adapter: ExecutionAdapter): void {
    this.adapter = adapter;
  }

  async route(
    intent: TradeIntent,
    decision: TradeIntentDecision,
    nowMs: number = Date.now(),
  ): Promise<RouteResult> {
    if (decision.decision !== "approved") {
      return {
        kind: "blocked",
        reason: `risk denied: ${decision.reasons.join("; ") || "intent denied"}`,
      };
    }

    // CTP-006 explicit blocker: no authorized broker adapter registered.
    if (this.adapter === null) {
      return {
        kind: "blocked",
        reason:
          "CTP-006: no authorized execution broker adapter registered; live execution is excluded",
      };
    }

    // Duplicate suppression via stable client-order/idempotency ID.
    if (intent.clientOrderId !== undefined) {
      const existingId = this.byClientId.get(intent.clientOrderId);
      if (existingId !== undefined) {
        const existing = this.orders.get(existingId);
        if (existing) return { kind: "placed", order: existing };
      }
    }

    // Rate budget per window.
    this.recentTimestamps = this.recentTimestamps.filter(
      (t) => nowMs - t <= this.config.rateWindowMs,
    );
    if (this.recentTimestamps.length >= this.config.maxOrdersPerWindow) {
      return { kind: "blocked", reason: "order rate budget exceeded" };
    }

    const orderId = `ord-${nowMs}-${this.seq++}`;
    const order: Order = {
      contractVersion: intent.contractVersion,
      orderId,
      intentId: intent.intentId,
      instrumentId: intent.instrumentId,
      side: intent.side,
      type: intent.type,
      status: "pending-new",
      quantity: intent.quantity,
      filledQuantity: 0,
      remainingQuantity: intent.quantity,
      ...(intent.price !== undefined ? { price: intent.price } : {}),
      ...(intent.stopPrice !== undefined
        ? { stopPrice: intent.stopPrice }
        : {}),
      ...(intent.timeInForce !== undefined
        ? { timeInForce: intent.timeInForce }
        : {}),
      ...(intent.clientOrderId !== undefined
        ? { clientOrderId: intent.clientOrderId }
        : {}),
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
    };

    this.orders.set(orderId, order);
    if (intent.clientOrderId !== undefined)
      this.byClientId.set(intent.clientOrderId, orderId);
    this.recentTimestamps.push(nowMs);

    // Single attempt; uncertain outcomes are rejected, never blindly retried.
    try {
      const ack = await this.adapter.place(order);
      const next = validateOrderTransition(order.status, ack.status);
      const settled: Order = {
        ...order,
        status: next.accepted ? ack.status : "rejected",
        updatedAtMs: Date.now(),
      };
      this.orders.set(orderId, settled);
      if (settled.status === "rejected") {
        return {
          kind: "rejected",
          reason: ack.reason ?? "rejected",
          order: settled,
        };
      }
      return { kind: "placed", order: settled };
    } catch (error) {
      const settled: Order = {
        ...order,
        status: "rejected",
        updatedAtMs: Date.now(),
      };
      this.orders.set(orderId, settled);
      return {
        kind: "rejected",
        reason: `uncertain outcome, not retried: ${String(error)}`,
        order: settled,
      };
    }
  }

  get(orderId: string): Order | undefined {
    return this.orders.get(orderId);
  }

  reconcile(orders: readonly Order[]): readonly Order[] {
    return orders.filter((o) => !TERMINAL.includes(o.status));
  }
}
