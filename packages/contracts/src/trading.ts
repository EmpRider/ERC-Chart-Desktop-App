import type { ContractVersion } from "./versions.js";
import type { InstrumentId } from "./identifiers.js";

export type TradeIntentVersion = ContractVersion;
export type OrderVersion = ContractVersion;
export type FillVersion = ContractVersion;
export type PositionVersion = ContractVersion;
export type BalanceEventVersion = ContractVersion;
export type SettlementVersion = ContractVersion;
export type TradeIntentDecisionVersion = ContractVersion;

export const tradingContractVersion: ContractVersion =
  1 as unknown as ContractVersion;

/** Strategy domain: trader's desired market action. Never touches a broker. */
export type Side = "buy" | "sell";

export type TradeIntentType = "market" | "limit" | "stop" | "stop-limit";

export interface TradeIntent {
  readonly contractVersion: TradeIntentVersion;
  readonly intentId: string;
  readonly strategyId: string;
  readonly instrumentId: InstrumentId;
  readonly type: TradeIntentType;
  readonly side: Side;
  readonly quantity: number;
  readonly price?: number; // required for limit / stop-limit
  readonly stopPrice?: number; // required for stop / stop-limit
  readonly timeInForce?: "gtc" | "ioc" | "fok" | "day";
  readonly expiresAtMs?: number;
  readonly clientOrderId?: string;
  readonly generatedAtMs: number;
}

export type OrderStatus =
  | "unknown"
  | "reconciliation-needed"
  | "pending-new"
  | "new"
  | "partially-filled"
  | "filled"
  | "canceled"
  | "rejected"
  | "expired"
  | "replaced";

export interface Order {
  readonly contractVersion: OrderVersion;
  readonly orderId: string;
  readonly intentId?: string;
  readonly instrumentId: InstrumentId;
  readonly side: Side;
  readonly type: TradeIntentType;
  readonly status: OrderStatus;
  readonly quantity: number;
  readonly filledQuantity: number;
  readonly remainingQuantity: number;
  readonly price?: number;
  readonly stopPrice?: number;
  readonly averageFillPrice?: number;
  readonly timeInForce?: "gtc" | "ioc" | "fok" | "day";
  readonly clientOrderId?: string;
  readonly createdAtMs: number;
  readonly updatedAtMs: number;
}

export interface Fill {
  readonly contractVersion: FillVersion;
  readonly fillId: string;
  readonly orderId: string;
  readonly instrumentId: InstrumentId;
  readonly side: Side;
  readonly quantity: number;
  readonly price: number;
  readonly executedAtMs: number;
  readonly liquidity?: "maker" | "taker";
  readonly fee?: number;
  readonly feeCurrency?: string;
}

export interface Position {
  readonly contractVersion: PositionVersion;
  readonly positionId: string;
  readonly instrumentId: InstrumentId;
  readonly side: Side | "flat";
  readonly quantity: number;
  readonly averagePrice?: number;
  readonly unrealizedPnl?: number;
  readonly realizedPnl?: number;
  readonly updatedAtMs: number;
}

export interface BalanceEvent {
  readonly contractVersion: BalanceEventVersion;
  readonly eventId: string;
  readonly accountId: string;
  readonly currency: string;
  readonly delta: number;
  readonly availableAfter?: number;
  readonly totalAfter?: number;
  readonly reason?: string;
  readonly occurredAtMs: number;
}

export interface Settlement {
  readonly contractVersion: SettlementVersion;
  readonly settlementId: string;
  readonly instrumentId: InstrumentId;
  readonly side: Side;
  readonly quantity: number;
  readonly price: number;
  readonly settledAtMs: number;
  readonly realizationPnl?: number;
}

export interface TradeIntentDecision {
  readonly contractVersion: TradeIntentDecisionVersion;
  readonly intentId: string;
  readonly decision: "approved" | "denied";
  readonly reasons: readonly string[];
  readonly maxQuantity?: number;
  readonly decidedAtMs: number;
}

/* ============================ type guards ============================ */

function isFinitePositive(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function isFiniteNonNegative(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isSafeNonNegative(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export function isSide(value: unknown): value is Side {
  return value === "buy" || value === "sell";
}

export function isTradeIntentType(value: unknown): value is TradeIntentType {
  return (
    value === "market" ||
    value === "limit" ||
    value === "stop" ||
    value === "stop-limit"
  );
}

export type TimeInForce = "gtc" | "ioc" | "fok" | "day";

export function isTimeInForce(value: unknown): value is TimeInForce {
  return (
    value === "gtc" || value === "ioc" || value === "fok" || value === "day"
  );
}

export function isOrderStatus(value: unknown): value is OrderStatus {
  return (
    value === "unknown" ||
    value === "reconciliation-needed" ||
    value === "pending-new" ||
    value === "new" ||
    value === "partially-filled" ||
    value === "filled" ||
    value === "canceled" ||
    value === "rejected" ||
    value === "expired" ||
    value === "replaced"
  );
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isTradeIntent(value: unknown): value is TradeIntent {
  if (
    !isRecord(value) ||
    value.contractVersion !== tradingContractVersion ||
    typeof value.intentId !== "string" ||
    value.intentId.length === 0 ||
    typeof value.strategyId !== "string" ||
    value.strategyId.length === 0 ||
    typeof value.instrumentId !== "string" ||
    value.instrumentId.length === 0 ||
    !isTradeIntentType(value.type) ||
    !isSide(value.side) ||
    !isFinitePositive(value.quantity) ||
    (value.price !== undefined && !isFinitePositive(value.price)) ||
    (value.stopPrice !== undefined && !isFinitePositive(value.stopPrice)) ||
    (value.timeInForce !== undefined && !isTimeInForce(value.timeInForce)) ||
    (value.expiresAtMs !== undefined &&
      !isSafeNonNegative(value.expiresAtMs)) ||
    (value.clientOrderId !== undefined &&
      (typeof value.clientOrderId !== "string" ||
        value.clientOrderId.length === 0)) ||
    !isSafeNonNegative(value.generatedAtMs)
  ) {
    return false;
  }
  if (
    (value.type === "limit" || value.type === "stop-limit") &&
    value.price === undefined
  ) {
    return false;
  }
  if (
    (value.type === "stop" || value.type === "stop-limit") &&
    value.stopPrice === undefined
  ) {
    return false;
  }
  return true;
}

export function isOrder(value: unknown): value is Order {
  if (
    !isRecord(value) ||
    value.contractVersion !== tradingContractVersion ||
    typeof value.orderId !== "string" ||
    value.orderId.length === 0 ||
    (value.intentId !== undefined &&
      (typeof value.intentId !== "string" || value.intentId.length === 0)) ||
    typeof value.instrumentId !== "string" ||
    value.instrumentId.length === 0 ||
    !isTradeIntentType(value.type) ||
    !isSide(value.side) ||
    !isOrderStatus(value.status) ||
    !isFinitePositive(value.quantity) ||
    !isFiniteNonNegative(value.filledQuantity) ||
    !isFiniteNonNegative(value.remainingQuantity) ||
    value.filledQuantity > value.quantity ||
    value.remainingQuantity !== value.quantity - value.filledQuantity ||
    (value.price !== undefined && !isFinitePositive(value.price)) ||
    (value.stopPrice !== undefined && !isFinitePositive(value.stopPrice)) ||
    (value.averageFillPrice !== undefined &&
      !isFiniteNonNegative(value.averageFillPrice)) ||
    (value.timeInForce !== undefined && !isTimeInForce(value.timeInForce)) ||
    (value.clientOrderId !== undefined &&
      (typeof value.clientOrderId !== "string" ||
        value.clientOrderId.length === 0)) ||
    !isSafeNonNegative(value.createdAtMs) ||
    !isSafeNonNegative(value.updatedAtMs) ||
    value.updatedAtMs < value.createdAtMs
  ) {
    return false;
  }
  return true;
}

export function isFill(value: unknown): value is Fill {
  if (
    !isRecord(value) ||
    value.contractVersion !== tradingContractVersion ||
    typeof value.fillId !== "string" ||
    value.fillId.length === 0 ||
    typeof value.orderId !== "string" ||
    value.orderId.length === 0 ||
    typeof value.instrumentId !== "string" ||
    value.instrumentId.length === 0 ||
    !isSide(value.side) ||
    !isFinitePositive(value.quantity) ||
    !isFinitePositive(value.price) ||
    !isSafeNonNegative(value.executedAtMs) ||
    (value.liquidity !== undefined &&
      value.liquidity !== "maker" &&
      value.liquidity !== "taker") ||
    (value.fee !== undefined && !isFiniteNonNegative(value.fee)) ||
    (value.feeCurrency !== undefined &&
      (typeof value.feeCurrency !== "string" || value.feeCurrency.length !== 3))
  ) {
    return false;
  }
  return true;
}

export function isPosition(value: unknown): value is Position {
  if (
    !isRecord(value) ||
    value.contractVersion !== tradingContractVersion ||
    typeof value.positionId !== "string" ||
    value.positionId.length === 0 ||
    typeof value.instrumentId !== "string" ||
    value.instrumentId.length === 0 ||
    (value.side !== "buy" && value.side !== "sell" && value.side !== "flat") ||
    !isFiniteNonNegative(value.quantity) ||
    (value.averagePrice !== undefined &&
      !isFiniteNonNegative(value.averagePrice)) ||
    (value.unrealizedPnl !== undefined &&
      !isFiniteNonNegative(value.unrealizedPnl)) ||
    (value.realizedPnl !== undefined &&
      !isFiniteNonNegative(value.realizedPnl)) ||
    !isSafeNonNegative(value.updatedAtMs)
  ) {
    return false;
  }
  return true;
}

export function isBalanceEvent(value: unknown): value is BalanceEvent {
  if (
    !isRecord(value) ||
    value.contractVersion !== tradingContractVersion ||
    typeof value.eventId !== "string" ||
    value.eventId.length === 0 ||
    typeof value.accountId !== "string" ||
    value.accountId.length === 0 ||
    typeof value.currency !== "string" ||
    value.currency.length !== 3 ||
    typeof value.delta !== "number" ||
    !Number.isFinite(value.delta) ||
    (value.availableAfter !== undefined &&
      !isFiniteNonNegative(value.availableAfter)) ||
    (value.totalAfter !== undefined &&
      !isFiniteNonNegative(value.totalAfter)) ||
    (value.reason !== undefined &&
      (typeof value.reason !== "string" || value.reason.length === 0)) ||
    !isSafeNonNegative(value.occurredAtMs)
  ) {
    return false;
  }
  return true;
}

export function isSettlement(value: unknown): value is Settlement {
  if (
    !isRecord(value) ||
    value.contractVersion !== tradingContractVersion ||
    typeof value.settlementId !== "string" ||
    value.settlementId.length === 0 ||
    typeof value.instrumentId !== "string" ||
    value.instrumentId.length === 0 ||
    !isSide(value.side) ||
    !isFinitePositive(value.quantity) ||
    !isFinitePositive(value.price) ||
    !isSafeNonNegative(value.settledAtMs) ||
    (value.realizationPnl !== undefined &&
      !isFiniteNonNegative(value.realizationPnl))
  ) {
    return false;
  }
  return true;
}

export function isTradeIntentDecision(
  value: unknown,
): value is TradeIntentDecision {
  if (
    !isRecord(value) ||
    value.contractVersion !== tradingContractVersion ||
    typeof value.intentId !== "string" ||
    value.intentId.length === 0 ||
    (value.decision !== "approved" && value.decision !== "denied") ||
    !Array.isArray(value.reasons) ||
    value.reasons.some(
      (item: unknown) => typeof item !== "string" || item.length === 0,
    ) ||
    (value.maxQuantity !== undefined && !isFinitePositive(value.maxQuantity)) ||
    !isSafeNonNegative(value.decidedAtMs)
  ) {
    return false;
  }
  return true;
}

/* ============================ lifecycle ============================ */

const unconditional: Record<OrderStatus, readonly OrderStatus[]> = {
  unknown: ["reconciliation-needed", "pending-new", "new"],
  "reconciliation-needed": ["pending-new", "new"],
  "pending-new": [],
  new: [],
  "partially-filled": [],
  filled: [],
  canceled: [],
  rejected: [],
  expired: [],
  replaced: [],
};

const gated: Record<OrderStatus, readonly OrderStatus[]> = {
  unknown: [],
  "reconciliation-needed": [],
  "pending-new": ["new", "rejected", "canceled", "unknown"],
  new: [
    "partially-filled",
    "filled",
    "canceled",
    "rejected",
    "expired",
    "unknown",
  ],
  "partially-filled": [
    "partially-filled",
    "filled",
    "canceled",
    "rejected",
    "expired",
    "unknown",
  ],
  filled: ["canceled", "unknown"],
  canceled: ["unknown"],
  rejected: ["unknown"],
  expired: ["unknown"],
  replaced: [
    "new",
    "partially-filled",
    "filled",
    "canceled",
    "rejected",
    "expired",
    "unknown",
  ],
};

export interface OrderLifecycleResult {
  readonly accepted: boolean;
  readonly reason?: string;
  readonly nextStatus?: OrderStatus;
}

export function validateOrderTransition(
  current: OrderStatus,
  reported: OrderStatus,
): OrderLifecycleResult {
  if (current === reported) {
    return {
      accepted: true,
      reason: "idempotent duplicate report",
      nextStatus: current,
    };
  }
  const allowed = [...unconditional[current], ...gated[current]];
  if (!allowed.includes(reported)) {
    return {
      accepted: false,
      reason: `invalid transition ${current} -> ${reported}`,
    };
  }
  return { accepted: true, nextStatus: reported };
}
