import type {
  Position,
  TradeIntent,
  TradeIntentDecision,
} from "@erc-chart/contracts";

export type RiskLimit =
  | {
      readonly kind: "stake";
      readonly maxNotional: number;
      readonly currency: string;
    }
  | {
      readonly kind: "exposure";
      readonly maxNotional: number;
      readonly perInstrument?: string;
    }
  | {
      readonly kind: "positions";
      readonly max: number;
      readonly perInstrument?: string;
    }
  | { readonly kind: "daily-loss"; readonly maxLoss: number }
  | { readonly kind: "drawdown"; readonly maxDrawdown: number }
  | {
      readonly kind: "rate";
      readonly maxOrders: number;
      readonly windowMs: number;
    };

export interface KillSwitchState {
  readonly scope: "global" | "strategy";
  readonly target: string; // "*" for global
  readonly active: boolean;
  readonly reason?: string;
  readonly armedAtMs?: number;
}

export interface EvalContext {
  readonly nowMs: number;
  readonly positions: readonly Position[];
  readonly dayLoss: number; // positive = loss
  readonly drawdown: number; // positive = drawdown from peak
  readonly ordersInWindow: number;
  readonly referencePrice?: number; // used to price market intents without a price
}

export function evaluateIntent(
  intent: TradeIntent,
  limits: readonly RiskLimit[],
  switches: readonly KillSwitchState[],
  ctx: EvalContext,
): TradeIntentDecision {
  const reasons: string[] = [];
  const deny = (reason: string): TradeIntentDecision => {
    reasons.push(reason);
    return {
      contractVersion: intent.contractVersion,
      intentId: intent.intentId,
      decision: "denied",
      reasons,
      decidedAtMs: ctx.nowMs,
    };
  };

  // Default-deny: kill switches first (global or matching strategy).
  for (const sw of switches) {
    if (sw.active && (sw.target === "*" || sw.target === intent.strategyId)) {
      return deny(`kill-switch active: ${sw.scope}:${sw.target}`);
    }
  }

  const price = intent.price ?? ctx.referencePrice;
  if (
    price === undefined &&
    limits.some((l) => l.kind === "stake" || l.kind === "exposure")
  ) {
    return deny("reference price required to evaluate notional limits");
  }
  const notional = price === undefined ? 0 : intent.quantity * price;

  for (const limit of limits) {
    switch (limit.kind) {
      case "stake":
        if (notional > limit.maxNotional) {
          return deny(
            `stake limit exceeded: ${notional} > ${limit.maxNotional} ${limit.currency}`,
          );
        }
        break;
      case "exposure": {
        const used = ctx.positions
          .filter(
            (p) =>
              !limit.perInstrument || p.instrumentId === limit.perInstrument,
          )
          .reduce((acc, p) => acc + p.quantity * (p.averagePrice ?? 0), 0);
        if (used + notional > limit.maxNotional) {
          return deny(
            `exposure limit exceeded: ${used + notional} > ${limit.maxNotional}`,
          );
        }
        break;
      }
      case "positions": {
        const count = ctx.positions.filter(
          (p) => !limit.perInstrument || p.instrumentId === limit.perInstrument,
        ).length;
        if (count >= limit.max) {
          return deny(`position count limit reached: ${count} >= ${limit.max}`);
        }
        break;
      }
      case "daily-loss":
        if (ctx.dayLoss >= limit.maxLoss) {
          return deny(
            `daily loss limit reached: ${ctx.dayLoss} >= ${limit.maxLoss}`,
          );
        }
        break;
      case "drawdown":
        if (ctx.drawdown >= limit.maxDrawdown) {
          return deny(
            `drawdown limit reached: ${ctx.drawdown} >= ${limit.maxDrawdown}`,
          );
        }
        break;
      case "rate":
        if (ctx.ordersInWindow >= limit.maxOrders) {
          return deny(
            `order rate limit reached: ${ctx.ordersInWindow} >= ${limit.maxOrders}`,
          );
        }
        break;
      default:
        throw new Error(
          `unknown limit kind: ${(limit as { kind: string }).kind}`,
        );
    }
  }

  return {
    contractVersion: intent.contractVersion,
    intentId: intent.intentId,
    decision: "approved",
    reasons,
    decidedAtMs: ctx.nowMs,
  };
}
