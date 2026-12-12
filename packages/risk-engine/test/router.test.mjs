import assert from "node:assert/strict";
import test from "node:test";
import {
  evaluateIntent,
  KillSwitchEngine,
  ExecutionRouter,
} from "../dist/index.js";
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
    ...overrides,
  };
}

test("kill-switch persists across restart (restart-safe)", async () => {
  const store = {
    switches: [],
    read: () => Promise.resolve([...store.switches]),
    write: (s) => {
      store.switches = [...s];
      return Promise.resolve();
    },
  };
  const eng1 = new KillSwitchEngine(store);
  await eng1.activate("strategy", "strat-a", "risk breach");
  assert.equal(await eng1.isActive("strategy", "strat-a"), true);

  const eng2 = new KillSwitchEngine(store);
  assert.equal(await eng2.isActive("strategy", "strat-a"), true);
  await eng2.deactivate("strategy", "strat-a");
  assert.equal(await eng2.isActive("strategy", "strat-a"), false);
});

test("router blocks when no adapter registered (CTP-006)", async () => {
  const router = new ExecutionRouter({
    rateWindowMs: 60_000,
    maxOrdersPerWindow: 5,
  });
  const decision = evaluateIntent(intent, [], [], ctx());
  const r = await router.route(intent, decision);
  assert.equal(r.kind, "blocked");
  assert.match(r.reason, /CTP-006/);
});

test("router rejects denied risk decision", async () => {
  const router = new ExecutionRouter({
    rateWindowMs: 60_000,
    maxOrdersPerWindow: 5,
  });
  const bad = evaluateIntent(
    intent,
    [{ kind: "stake", maxNotional: 1, currency: "USD" }],
    [],
    ctx(),
  );
  const r = await router.route(intent, bad);
  assert.equal(r.kind, "blocked");
});

test("router places order through adapter once", async () => {
  let calls = 0;
  const adapter = {
    providerId: "test",
    place: async () => {
      calls++;
      return { status: "new" };
    },
    cancel: async () => ({ status: "canceled" }),
  };
  const router = new ExecutionRouter({
    rateWindowMs: 60_000,
    maxOrdersPerWindow: 5,
  });
  router.registerAdapter(adapter);
  const decision = evaluateIntent(intent, [], [], ctx());
  const r = await router.route(intent, decision);
  assert.equal(r.kind, "placed");
  assert.equal(calls, 1);
  assert.equal(r.order.status, "new");
});

test("router rejects uncertain outcomes, never retries", async () => {
  const adapter = {
    providerId: "test",
    place: async () => {
      throw new Error("network blip");
    },
    cancel: async () => ({ status: "canceled" }),
  };
  const router = new ExecutionRouter({
    rateWindowMs: 60_000,
    maxOrdersPerWindow: 5,
  });
  router.registerAdapter(adapter);
  const decision = evaluateIntent(intent, [], [], ctx());
  const r = await router.route(intent, decision);
  assert.equal(r.kind, "rejected");
  assert.match(r.reason, /not retried/);
});

test("router enforces rate budget", async () => {
  const adapter = {
    providerId: "test",
    place: async () => ({ status: "new" }),
    cancel: async () => ({ status: "canceled" }),
  };
  const router = new ExecutionRouter({
    rateWindowMs: 60_000,
    maxOrdersPerWindow: 1,
  });
  router.registerAdapter(adapter);
  const decision = evaluateIntent(intent, [], [], ctx());
  const first = await router.route(intent, decision);
  assert.equal(first.kind, "placed");
  const second = await router.route(
    { ...intent, intentId: "intent-2" },
    decision,
  );
  assert.equal(second.kind, "blocked");
});

test("duplicate suppression via clientOrderId", async () => {
  const adapter = {
    providerId: "test",
    place: async () => ({ status: "new" }),
    cancel: async () => ({ status: "canceled" }),
  };
  const router = new ExecutionRouter({
    rateWindowMs: 60_000,
    maxOrdersPerWindow: 5,
  });
  router.registerAdapter(adapter);
  const coidIntent = { ...intent, clientOrderId: "coid-1" };
  const decision = evaluateIntent(coidIntent, [], [], ctx());
  const first = await router.route(coidIntent, decision);
  assert.equal(first.kind, "placed");
  const dup = await router.route(coidIntent, decision);
  assert.equal(dup.kind, "placed");
  assert.equal(dup.order.orderId, first.order.orderId);
});
