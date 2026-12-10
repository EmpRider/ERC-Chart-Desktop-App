import assert from "node:assert/strict";
import test from "node:test";
import { evaluateIntent } from "../dist/index.js";
import { tradingContractVersion } from "@erc-chart/contracts";

const intent = {
  contractVersion: tradingContractVersion,
  intentId: "intent-1",
  strategyId: "strat-a",
  instrumentId: "Z-CRY/IDX",
  type: "market",
  side: "buy",
  quantity: 10,
  price: 5.0,
  generatedAtMs: 1000,
};

function ctx(overrides = {}) {
  return {
    nowMs: 1000,
    positions: [],
    dayLoss: 0,
    drawdown: 0,
    ordersInWindow: 0,
    referencePrice: 5.0,
    ...overrides,
  };
}

test("default-deny: no limits and no switches => approved", () => {
  const d = evaluateIntent(intent, [], [], ctx());
  assert.equal(d.decision, "approved");
  assert.deepStrictEqual(d.reasons, []);
});

test("default-deny: global kill-switch denies any intent", () => {
  const d = evaluateIntent(
    intent,
    [],
    [{ scope: "global", target: "*", active: true, reason: "emergency" }],
    ctx(),
  );
  assert.equal(d.decision, "denied");
  assert.match(d.reasons[0], /kill-switch active/);
});

test("default-deny: per-strategy switch only denies that strategy", () => {
  const allow = evaluateIntent(
    intent,
    [],
    [{ scope: "strategy", target: "strat-b", active: true }],
    ctx(),
  );
  assert.equal(allow.decision, "approved");
  const deny = evaluateIntent(
    intent,
    [],
    [{ scope: "strategy", target: "strat-a", active: true }],
    ctx(),
  );
  assert.equal(deny.decision, "denied");
});

test("stake notional limit enforcement", () => {
  const over = evaluateIntent(
    { ...intent, quantity: 100 },
    [{ kind: "stake", maxNotional: 50, currency: "USD" }],
    [],
    ctx(),
  );
  assert.equal(over.decision, "denied");
  assert.match(over.reasons[0], /stake/);
  const under = evaluateIntent(
    intent,
    [{ kind: "stake", maxNotional: 100, currency: "USD" }],
    [],
    ctx(),
  );
  assert.equal(under.decision, "approved");
});

test("exposure limit enforcement", () => {
  const pos = [
    { ...intent, instrumentId: "Z-CRY/IDX", quantity: 10 },
    { ...intent, instrumentId: "OTHER", quantity: 5 },
  ];
  const over = evaluateIntent(
    intent,
    [{ kind: "exposure", maxNotional: 40, perInstrument: "Z-CRY/IDX" }],
    [],
    ctx({ positions: pos }),
  );
  assert.equal(over.decision, "denied");
});

test("positions count limit", () => {
  const pos = [
    { ...intent, instrumentId: "A" },
    { ...intent, instrumentId: "B" },
  ];
  const over = evaluateIntent(
    intent,
    [{ kind: "positions", max: 1 }],
    [],
    ctx({ positions: pos }),
  );
  assert.equal(over.decision, "denied");
  const under = evaluateIntent(
    intent,
    [{ kind: "positions", max: 3 }],
    [],
    ctx({ positions: pos }),
  );
  assert.equal(under.decision, "approved");
});

test("daily-loss and drawdown limits", () => {
  const dl = evaluateIntent(
    intent,
    [{ kind: "daily-loss", maxLoss: 100 }],
    [],
    ctx({ dayLoss: 150 }),
  );
  assert.equal(dl.decision, "denied");
  const dd = evaluateIntent(
    intent,
    [{ kind: "drawdown", maxDrawdown: 200 }],
    [],
    ctx({ drawdown: 300 }),
  );
  assert.equal(dd.decision, "denied");
});

test("rate limit enforcement", () => {
  const over = evaluateIntent(
    intent,
    [{ kind: "rate", maxOrders: 5, windowMs: 60_000 }],
    [],
    ctx({ ordersInWindow: 6 }),
  );
  assert.equal(over.decision, "denied");
  const under = evaluateIntent(
    intent,
    [{ kind: "rate", maxOrders: 5, windowMs: 60_000 }],
    [],
    ctx({ ordersInWindow: 4 }),
  );
  assert.equal(under.decision, "approved");
});

test("stake limit requires reference price", () => {
  const noPrice = { ...intent, price: undefined };
  const d = evaluateIntent(
    noPrice,
    [{ kind: "stake", maxNotional: 100, currency: "USD" }],
    [],
    ctx({ referencePrice: undefined }),
  );
  assert.equal(d.decision, "denied");
});
