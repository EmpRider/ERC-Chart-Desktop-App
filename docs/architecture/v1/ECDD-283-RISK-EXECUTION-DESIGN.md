# ECDD-283 Risk Engine, Kill Switches & Execution Router — Design Record

Status: PARTIAL (safe independent components only). CTP-006 blocker documented.

## CTP-006 Blocker (explicit)

No authorized execution broker adapter exists. Binomo automated execution remains
EXCLUDED unless current written provider authorization and independent
legal/compliance review explicitly permit it (REFERENCE-FEATURE-CATALOG L383-388;
CTP-006). Signal's browser WebSocket interception / DOM / cookie executor is NOT
an official broker API and is excluded per ADR-001. Therefore `ExecutionRouter`
ships with NO adapter registered; every `route()` call returns `blocked` with a
CTP-006 reason. No live trading is enabled.

## Safe independent components shipped

- `packages/risk-engine` — `evaluateIntent` (default-deny pre-trade risk engine),
  `KillSwitchEngine` (restart-safe via external store), `ExecutionRouter`
  (order-state machine with ack/fill/cancel/reject, duplicate suppression,
  rate budget, no blind retry, reconciliation helper).
- Shared contract types imported from `@erc-chart/contracts` (ECDD-281
  `TradeIntent`, `Order`, `Fill`, `Position`, `TradeIntentDecision`,
  `validateOrderTransition`).

## Invariants

1. Strategy emits intent only; every live order passes Risk Engine + Router.
2. Risk evaluation is default-deny: kill switches checked first; any limit
   exceeded denies.
3. Money treated as numbers from the trading contract (not authoritative ledger);
   decimal-safe ledger deferred to ECDD-281 settlement/balance work.
4. No blind retry on uncertain outcomes — rejected and recorded.
5. Reconciliation via stable client-order/idempotency IDs.
6. Kill switches restart-safe: state lives in injectable store, not process memory.

## Deferred (blocked / out of scope)

- Live broker adapter registration (CTP-006).
- SQLite risk/position/ledger tables (depends on ECDD-281 account/balance schema).
- Portfolio/balance ledger, operator confirmation UI, connection health monitor,
  audit-reason persistence, order rate-budget persistence.

## Tests

- `packages/risk-engine/test/risk.test.mjs` — 9 tests (default-deny, kill switches,
  stake/exposure/positions/daily-loss/drawdown/rate limits, reference-price gate).
- `packages/risk-engine/test/router.test.mjs` — 7 tests (restart-safe kill switch,
  CTP-006 block, denied decision, single placement, no-retry, rate budget,
  duplicate suppression).
- `packages/contracts/test/trading.test.mjs` — 5 tests (ECDD-281).
