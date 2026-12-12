# Requirements Traceability Matrix — ECDD-281–287

Date: 2026-12-10
Baseline: `release-rorqual-v1` @ `8b4ee06` (v1.1.4), `main` @ `d9274f5`
Sources: live Jira (erc-chart.atlassian.net, project ECDD), repository source reads,
`docs/architecture/v1/COMPLETE-TRADING-PLATFORM-BACKLOG.md`,
`docs/architecture/v1/ARCHITECTURE-DECISIONS.md`,
`docs/architecture/v1/IMPLEMENTATION-BACKLOG.md`.

Status vocabulary: `IMPLEMENTED` / `PARTIAL` / `MISSING` / `BLOCKED` / `DEFERRED`.

| Req | Source | Jira | Code evidence | Tests | Status |
| --- | ------ | ---- | ------------- | ----- | ------ |
| Release version contract `1.1.4` | CTP-002, CTP-013 | ECDD-285 | `package.json:3`, `package-lock.json` root, `README.md`, `docs/development/MONOREPO.md`, `tools/packaging/publish-release.mjs`, `tools/packaging/packaging-contract.test.mjs:25` | `test:integration` (313 pass), `version:check` | IMPLEMENTED |
| Security advisories remediated | CTP-010–012 | ECDD-286 | `package.json` devDeps: electron 44.12.2, electron-builder 26.18.0, eslint 10.16.0; overrides tar 8.1.7; cross-spawn 8.0.0 | `audit:ci` exit 0 (0 high/critical); CI Governance pass PR #243 | IMPLEMENTED |
| Trading domain contracts (Order, Fill, Position, TradeIntent, Payout, Settlement) | CTP-040–043 | ECDD-281 | none in `packages/contracts/src`; storage migrations have no account/order/position/ledger tables (`packages/storage/src/index.ts:24-159`) | none | MISSING (blocked on CTP-004/006 broker capability) |
| Deterministic replay engine + backtest simulation | CTP-050–059 | ECDD-282 | none in repo; only reference-project paths in `.signal-inventory.tsv` (excluded by ADR-001) | none | MISSING (needs product decision on binary vs conventional fill model) |
| Risk engine, kill switches, execution router | CTP-080–095 | ECDD-283 | no `RiskEngine`/`ExecutionRouter`; `ProviderCapabilities` market-data only; no portfolio/ledger tables | none | MISSING + BLOCKED (CTP-006: Binomo execution excluded without written authorization + legal/compliance review) |
| TA parity: 36 functions | CTP-074–079 | ECDD-284 | `packages/indicator-sdk/src/ta.ts` — 28/36 present; 8 missing: `macd, bb, stoch, linreg, stdev, sum, source, normalize`; `tr` batch-only; 22 incremental kernels | `packages/indicator-sdk/test/ta.test.mjs` smoke-only; no golden fixtures | PARTIAL |
| TA parity: 21 plugin indicators | CTP-076 | ECDD-284 | only `atr-rope-utbot` ported (`packages/indicator-examples/src/atr-rope-utbot.ts`); 20 missing; `index.ts` is `export {}` | `atr-rope-utbot.test.mjs` only | PARTIAL |
| SignalCandidate publication/routing | CTP-130–132 | ECDD-287 | type-only `SignalCandidate` at `packages/indicator-sdk/src/internal/runtime-contracts.ts:17`, produced in `indicator.ts:237,378`; no publication/subscription/routing/retry/persistence | none | PARTIAL (ADR-012 defers runtime) |

## Exit criteria evidence per status

- IMPLEMENTED rows: command outputs recorded in PR #243 body and `release-rorqual-progress` memory.
- MISSING rows: absence proven by repo-wide grep + full contract/storage reads (Explore agents, session 2026-12-10).
- BLOCKED rows: external dependency named (CTP-006 written authorization / legal review; CTP-004 broker capability matrix).
- PARTIAL rows: exact file:line of what exists and the enumerated remainder.

## Not silently waived

Release gates still open and recorded in `README.md`: unsigned installer (production
signing gated), automatic updates disabled, performance acceptance unmeasured.
These remain open release decisions, not claimed complete.