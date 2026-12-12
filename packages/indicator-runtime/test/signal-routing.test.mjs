import assert from "node:assert/strict";
import test from "node:test";
import {
  SignalRouter,
  toSignalPublication,
  redactSignalSources,
  signalContractVersion,
} from "../dist/signal-routing.js";

const context = {
  indicatorId: "erc.indicator.sma-cross",
  instrumentId: "TEST",
  timeframeId: "1m",
};

const signal = (id, finalized = true, occurredAtMs = 100_000) => ({
  signalContractVersion,
  id,
  indicatorId: context.indicatorId,
  instrumentId: context.instrumentId,
  timeframeId: context.timeframeId,
  occurredAtMs,
  direction: "long",
  finalized,
});

test("router rejects invalid publications and closed router", () => {
  const router = new SignalRouter();
  assert.equal(router.publish("nope").accepted, false);
  assert.equal(
    router.publish({ ...signal("bad"), direction: "up" }).accepted,
    false,
  );
  router.close();
  assert.equal(router.publish(signal("closed")).accepted, false);
});

test("publishes once per consumer; duplicate id suppressed per consumer", async () => {
  const router = new SignalRouter({ maxDeliveryAttempts: 1 });
  const delivered = [];
  router.subscribe("c1", (s) => delivered.push(s.id), { batchMax: 0 });
  router.subscribe("c2", (signal) => void signal);

  router.publish(signal("a"));
  router.publish(signal("a"));
  router.publish(signal("a", false));
  await router.whenIdle();

  assert.equal(delivered.length, 1);
  assert.equal(delivered[0], "a");
  const c1 = router.consumerSnapshots().find((s) => s.consumerId === "c1");
  assert.equal(c1.pending, 0);
  assert.equal(c1.delivered, 1);
});

test("late and out-of-order signals are delivered as published", async () => {
  const router = new SignalRouter({ maxDeliveryAttempts: 1 });
  const delivered = [];
  router.subscribe("c1", (s) => delivered.push(s));
  router.publish(signal("late", true, 1));
  router.publish(signal("out-of-order", true, 3));
  router.publish(signal("early", true, 2));
  await router.whenIdle();

  assert.equal(delivered.length, 3);
  assert.deepEqual(
    delivered.map((s) => s.id),
    ["late", "out-of-order", "early"],
  );
});

test("one failing consumer does not stall others (consumer isolation)", async () => {
  const router = new SignalRouter({ maxDeliveryAttempts: 1 });
  const ok = [];
  router.subscribe("fail", () => {
    throw new Error("boom");
  });
  router.subscribe("ok", (s) => ok.push(s.id));

  router.publish(signal("s1"));
  router.publish(signal("s2"));
  await router.whenIdle();

  const snapshots = Object.fromEntries(
    router.consumerSnapshots().map((s) => [s.consumerId, s]),
  );
  assert.equal(snapshots.fail.deadLettered, 2);
  assert.equal(snapshots.ok.delivered, 2);
});

test("slow consumer never blocks delivery to other consumers", async () => {
  const router = new SignalRouter({ maxDeliveryAttempts: 1 });
  const fast = [];
  const slowStart = [];
  router.subscribe("slow", async () => {
    slowStart.push("x");
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
  router.subscribe("fast", (s) => fast.push(s.id));

  router.publish(signal("a"));
  router.publish(signal("b"));
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.deepEqual(fast, ["a", "b"]);
  await router.whenIdle();
  assert.equal(slowStart.length, 2);
});

test("bounded retry then dead-letter (queue not unbounded)", async () => {
  const router = new SignalRouter({ maxDeliveryAttempts: 2, retryBaseMs: 5 });
  router.subscribe("fail", () => {
    throw new Error("always fails");
  });
  router.publish(signal("x"));
  await router.whenIdle();

  const snapshots = Object.fromEntries(
    router.consumerSnapshots().map((s) => [s.consumerId, s]),
  );
  assert.equal(snapshots.fail.pending, 0);
  assert.equal(snapshots.fail.failed, 2);
  assert.equal(snapshots.fail.deadLettered, 1);
  const audit = router.auditHistory();
  assert.equal(audit[0].outcome, "dead-lettered");
  assert.equal(audit[0].attempts, 2);
});

test("finalizedOnly filters provisional signals", async () => {
  const router = new SignalRouter({ maxDeliveryAttempts: 1 });
  const delivered = [];
  router.subscribe("c1", (s) => delivered.push(s), { finalizedOnly: true });

  router.publish(signal("prov", false));
  router.publish(signal("fin", true));
  await router.whenIdle();

  assert.deepEqual(
    delivered.map((s) => s.id),
    ["fin"],
  );
});

test("consumer restart preserves isolation; pending dropped on unsubscribe", async () => {
  const router = new SignalRouter({ maxDeliveryAttempts: 1 });
  const delivered = [];
  router.subscribe("c1", (s) => delivered.push(s.id));
  router.publish(signal("a"));
  await router.whenIdle();
  router.unsubscribe("c1");
  router.publish(signal("b"));
  router.subscribe("c1", (s) => delivered.push(s.id));
  router.publish(signal("c"));
  await router.whenIdle();

  assert.deepEqual(delivered, ["a", "c"]);
});

test("audit retention bound enforced", async () => {
  const router = new SignalRouter({
    auditRetention: 3,
    maxDeliveryAttempts: 1,
  });
  router.subscribe("c1", (signal) => void signal);
  for (const id of ["a", "b", "c", "d"]) router.publish(signal(id));
  await router.whenIdle();
  assert.equal(router.auditHistory().length, 3);
  assert.deepEqual(
    router.auditHistory().map((e) => e.signalId),
    ["d", "c", "b"],
  );
});

test("source identity fields are redacted for diagnostics", () => {
  const sources = redactSignalSources([
    {
      providerProfileId: "sk_live_abcdef1234567890",
      instrumentId: "instr_secret_xyz",
      timeframeId: "1m",
      activeTimeframeId: "1m",
      openTimeMs: 0,
      generation: 1,
      revision: 1,
      provenance: { kind: "market", candleType: "standard" },
    },
  ]);
  assert.match(sources[0].providerProfileId, /^•+7890$/);
  assert.match(sources[0].instrumentId, /^•+._xyz$/);
});

test("toSignalPublication enriches runtime signal identity", () => {
  const runtime = {
    id: "rt-1",
    occurredAtMs: 5,
    direction: "short",
    finalized: true,
    confidence: 0.9,
    sources: [],
  };
  const publication = toSignalPublication(runtime, context);
  assert.equal(publication.signalContractVersion, signalContractVersion);
  assert.equal(publication.indicatorId, context.indicatorId);
  assert.equal(publication.instrumentId, context.instrumentId);
  assert.equal(publication.timeframeId, context.timeframeId);
  assert.equal(publication.confidence, 0.9);
});
