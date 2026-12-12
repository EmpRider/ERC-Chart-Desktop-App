import assert from "node:assert/strict";
import test from "node:test";
import {
  tradingContractVersion,
  isTradeIntent,
  isOrder,
  isFill,
  isPosition,
  isBalanceEvent,
  isSettlement,
  isTradeIntentDecision,
  isOrderStatus,
  validateOrderTransition,
} from "../dist/index.js";

const iid = "BTCUSD";

const intent = {
  contractVersion: tradingContractVersion,
  intentId: "intent-1",
  strategyId: "strategy-1",
  instrumentId: iid,
  type: "limit",
  side: "buy",
  quantity: 1,
  price: 100,
  timeInForce: "gtc",
  generatedAtMs: 1_800_000_000_000,
};

const order = {
  contractVersion: tradingContractVersion,
  orderId: "order-1",
  intentId: "intent-1",
  instrumentId: iid,
  side: "buy",
  type: "limit",
  status: "new",
  quantity: 2,
  filledQuantity: 0.5,
  remainingQuantity: 1.5,
  price: 100,
  createdAtMs: 1_800_000_000_000,
  updatedAtMs: 1_800_000_000_100,
};

test("accepts a well-formed versioned trade intent", () => {
  assert.equal(isTradeIntent(intent), true);
  assert.equal(isTradeIntent({ ...intent, contractVersion: 2 }), false);
  assert.equal(isTradeIntent({ ...intent, quantity: 0 }), false);
  assert.equal(isTradeIntent({ ...intent, side: "hold" }), false);
  assert.equal(
    isTradeIntent({ ...intent, price: undefined, type: "limit" }),
    false,
  );
  assert.equal(
    isTradeIntent({ ...intent, type: "market", price: undefined }),
    true,
  );
});

test("accepts order only when fill quantities reconcile", () => {
  assert.equal(isOrder(order), true);
  assert.equal(isOrder({ ...order, remainingQuantity: 99 }), false);
  assert.equal(isOrder({ ...order, filledQuantity: 5 }), false);
  assert.equal(isOrder({ ...order, updatedAtMs: 1 }), false);
});

test("accepts fill, position, balance event, settlement, decision", () => {
  assert.equal(
    isFill({
      contractVersion: tradingContractVersion,
      fillId: "fill-1",
      orderId: "order-1",
      instrumentId: iid,
      side: "buy",
      quantity: 1,
      price: 100,
      executedAtMs: 1_800_000_000_000,
      liquidity: "taker",
      fee: 0.1,
      feeCurrency: "USD",
    }),
    true,
  );
  assert.equal(isFill({ fillId: "x", contractVersion: 1 }), false);

  assert.equal(
    isPosition({
      contractVersion: tradingContractVersion,
      positionId: "pos-1",
      instrumentId: iid,
      side: "flat",
      quantity: 0,
      updatedAtMs: 1_800_000_000_000,
    }),
    true,
  );

  assert.equal(
    isBalanceEvent({
      contractVersion: tradingContractVersion,
      eventId: "bal-1",
      accountId: "acct-1",
      currency: "USD",
      delta: -1.5,
      availableAfter: 998.5,
      occurredAtMs: 1_800_000_000_000,
    }),
    true,
  );
  assert.equal(
    isBalanceEvent({
      contractVersion: tradingContractVersion,
      eventId: "bal-1",
      accountId: "acct-1",
      currency: "US",
      delta: 1,
      occurredAtMs: 1,
    }),
    false,
  );

  assert.equal(
    isSettlement({
      contractVersion: tradingContractVersion,
      settlementId: "set-1",
      instrumentId: iid,
      side: "sell",
      quantity: 1,
      price: 101,
      settledAtMs: 1_800_000_000_000,
    }),
    true,
  );

  assert.equal(
    isTradeIntentDecision({
      contractVersion: tradingContractVersion,
      intentId: "intent-1",
      decision: "denied",
      reasons: ["max-position-exceeded"],
      decidedAtMs: 1_800_000_000_000,
    }),
    true,
  );
  assert.equal(
    isTradeIntentDecision({
      contractVersion: tradingContractVersion,
      intentId: "intent-1",
      decision: "denied",
      reasons: [],
      decidedAtMs: 1,
    }),
    true,
  );
});

test("types are frozen-interface level immutable (readonly compile contract)", () => {
  // Runtime shallow immutability check the domain relies on: objects we hand out
  // are plain frozen data; the readonly types are enforced at compile time.
  const frozen = Object.freeze({ ...intent });
  assert.equal(Object.isFrozen(frozen), true);
  assert.equal(isTradeIntent(frozen), true);
  assert.throws(() => {
    // @ts-expect-error readonly intent fields cannot be reassigned
    frozen.quantity = 10;
  }, TypeError);
});

test("order lifecycle rejects invalid transitions and accepts idempotent duplicates", () => {
  assert.equal(isOrderStatus("reconciliation-needed"), true);
  assert.equal(isOrderStatus("bogus"), false);

  // idempotent duplicate
  assert.deepEqual(validateOrderTransition("new", "new"), {
    accepted: true,
    reason: "idempotent duplicate report",
    nextStatus: "new",
  });

  // valid advance
  assert.equal(
    validateOrderTransition("new", "partially-filled").accepted,
    true,
  );
  assert.equal(
    validateOrderTransition("partially-filled", "filled").accepted,
    true,
  );

  // invalid regressions rejected (late reports)
  assert.equal(
    validateOrderTransition("filled", "partially-filled").accepted,
    false,
  );
  assert.equal(validateOrderTransition("canceled", "new").accepted, false);

  // reconciliation escape hatch from unknown
  assert.equal(validateOrderTransition("unknown", "new").accepted, true);
  assert.equal(
    validateOrderTransition("reconciliation-needed", "new").accepted,
    true,
  );
});
