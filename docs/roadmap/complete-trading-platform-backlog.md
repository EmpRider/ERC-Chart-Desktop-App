# ERC-Chart Complete Trading Platform — Program Backlog

| Metadata      | Value                                                      |
| ------------- | ---------------------------------------------------------- |
| Version       | 1.0 draft                                                  |
| Baseline date | 2026-12-08                                                 |
| Target        | Complete Trading Platform (user-selected scope C)          |
| Ordering      | Dependency and release-risk order, not a calendar estimate |

## 1. Purpose and relationship to the MVP backlog

This is the program backlog for evolving ERC-Chart from its existing charting,
market-data and indicator foundation into a complete, broker-independent
trading platform. It supplements `IMPLEMENTATION-BACKLOG.md`; it does not
rewrite or invalidate the completed/current MVP work recorded there.

The existing Electron + TypeScript architecture remains the target. The plan
does not introduce NautilusTrader, a Python sidecar, a second chart engine, or
a second canonical candle/indicator engine. New responsibilities are added as
bounded TypeScript workspaces and isolated runtime processes where required.

This is a prioritized backlog, not authorization to implement every item in
one unreviewed change. Architecture and contract decisions require reviewed
ADRs and the appropriate approval gates. The orchestration prompt supplied
alongside this backlog may execute independent, already-authorized work in one
coordinated run, but must stop at material product, broker, policy, or security
decisions that need the user's decision.

## 2. Verified baseline and constraints

### ERC-Chart baseline (2026-12-08)

- Existing workspaces include `contracts`, `data-service`, `provider-runtime`,
  `provider-sdk`, `indicator-runtime`, `indicator-sdk`, `renderer`, `storage`,
  `electron-main`, `preload` and `apps/desktop`.
- Existing strengths include canonical candle/tick processing, historical
  caching, revisions, timeframe derivation, provider process supervision,
  credential/network brokering, sandboxed renderer, klinecharts integration,
  indicator workers and a TypeScript indicator SDK.
- The provider SDK is a market-data contract today; it does not define order
  submission, cancellation, fills, accounts, positions or reconciliation.
- Trading-domain capabilities not yet evidenced in ERC-Chart include a
  strategy runtime, deterministic replay/backtesting, paper broker, execution
  router, risk engine, order lifecycle, portfolio and financial event ledger.
- Audit baseline recorded 309/313 integration tests passing; four packaging
  tests failed because the root manifest is 1.1.4 while packaging tests still
  expect 1.1.3. README and MONOREPO documentation still identify 1.1.2.
- `format:check`, `lint` and workspace-boundary checks passed in that audit.
  Typecheck, the complete unit suite and the full performance suite were not
  rerun in that read-only audit.
- A direct npm audit reported 27 vulnerability entries (1 critical, 2 high,
  21 moderate, 3 low). Key installed versions observed were Electron 44.0.0,
  cross-spawn 7.0.6 and tar 7.5.22. The normal `audit:ci` wrapper did not run
  successfully under the local npm 11.19.0 toolchain; the repository pins
  Node 26.8.1 and npm 12.0.2.
- Plugin import services currently select Developer trust mode with no trusted
  publisher keys. Provider Utility Process isolation is not an OS-enforced
  Windows sandbox.
- The CodeGraph index was subsequently checked: 320 files, 4,666 nodes,
  15,734 edges, no pending changes, current extraction version and no reindex
  recommendation. Local `.claude-flow/` initialization artifacts were also
  present at this baseline; those files alone do not establish that a Claude
  Code MCP plugin/server is configured or available.

### Signal reference project baseline (read-only inspection)

> This is a historical inventory snapshot, not current Signal HEAD or an implementation migration plan. Follow [the mandatory pre-implementation alignment guardrails](../governance/pre-implementation-alignment-guardrails.md) and refresh the inventory at the exact Signal commit before new work.

The VS Code multi-root workspace includes `D:\Trading\binomo\Signal` alongside
ERC-Chart. Signal is a separate legacy JavaScript userscript/chart platform.
The inspected Signal checkout was on `master` at `c239064`, six commits behind
`origin/master`, with an untracked `.codegraph` directory. Do not update, reset,
stash, rebase, clean or edit that checkout as part of this program without
separate authorization.

Signal is a complete feature reference, not just a source of backtesting
algorithms. The source/docs inventory includes:

- the original chart UI and interaction tools, a CandleDataStore/CandleAccessor,
  chart layout/renderer, timeframe controls and status/tooltip UI;
- 8 built-in indicators (RSI, MACD, Bollinger Bands, Moving Average, MA
  Crossover, ATR, ADX and Stochastic) and 21 separately packaged indicator
  plugins listed below;
- 36 public TA functions, incremental kernels, a Pine-like indicator authoring
  API, stateful series, MTF `security()` access, signal registration and plot
  primitives;
- `ExecutionSession` modes (`LIVE`, `REPLAY`, `BACKTEST`) and cursor-based
  time alignment, plus confirmed/rolling `MTFResolver` policies;
- signal collection, filtering, de-duplication, diagnostics, binary-options
  outcome evaluation, hedge mode and worker/bridge backtesting;
- candle replay, chart replay controls, highlighted signals/trades and result
  navigation;
- original, loss-martingale, win-martingale and combined win/loss stake
  simulation, live stake progression/reconstruction and trade grouping;
- trade result monitoring, history/P&L views, optimizer grid/matrix/staged
  search, seed/profile import/export and HTML/JSON reporting;
- IndexedDB chart/settings persistence, indicator settings, write queuing and
  performance monitoring.

The Signal source catalog contains these 21 plugin indicators:

`adx-di-profile`, `arma`, `atr-rope-arma-flat-only`, `atr-rope-arma`,
`atr-rope-mtf`, `atr-rope-utbot-v2`, `atr-rope-utbot`, `atr-rope`,
`choppiness-index`, `dual-atr-rope`, `forecast-oscillator`, `mtf-ema`,
`next-1m-candle-dual-ma`, `next-1m-candle`,
`rolling-adx-poc-migration-engine`, `rolling-adx-poc-trail`,
`rsi-footprint-profile`, `smart-trend-predictor`, `tsra-rsi`, `utbot`, and
`zero-lag-macd`.

The four Pine reference files are `ADX-DI Profile.pine`, `ATR Rope.pine`,
`Autonomous Recursive Moving Average.pine` and `RSI Footprint Profile.pine`.
They are behavioural references from which ERC-native Indicator SDK requirements and fixtures may be derived. Reimplement approved behaviour in the current SDK; do not port Pine source or add a Pine interpreter or second runtime.

The Signal TA exports are `ema`, `sma`, `rsi`, `rma`, `smma`, `arma`, `a2rma`,
`dema`, `tema`, `zlema`, `hma`, `wma`, `kama`, `t3`, `vidya`, `mcginley`, `jma`,
`lsma`, `tma`, `swma`, `alma`, `macd`, `bb`, `atr`, `tr`, `adx`, `stoch`,
`linreg`, `stdev`, `highest`, `lowest`, `sum`, `crossover`, `crossunder`,
`source` and `normalize`.

ERC already has the eight common built-in indicator definitions, a typed
Indicator SDK, incremental kernels for the moving-average family, ATR, DMI,
RSI, highest/lowest and crossovers, plus typed line/hline/histogram/band/fill/
shape/line-segment/box/text plot declarations. The work is a domain-requirement and behavioural-coverage exercise: identify required semantics, compare them with current ERC behaviour, and add sanitized golden fixtures. Implement missing or improved semantics independently through ERC contracts. Do not reuse or port Signal implementations, classes, APIs, or runtime for compatibility.

Signal also contains a legacy browser trade executor based on browser WebSocket
interception, DOM selectors, browser cookies and undocumented platform
endpoints. **Do not port or adapt that executor into ERC-Chart.** It is not an
official broker execution API. Previously reviewed Binomo terms prohibit
automated bot/AI trading; therefore Binomo automated execution is excluded
unless the user supplies current, explicit written authorization from the
provider and legal/compliance review accepts it. The same restriction applies
to attempts to disguise or route around that policy.

### Non-negotiable architecture constraints

1. Keep ERC-Chart Data Service as the single owner of canonical market data,
   candle revisions, aggregation and market-data subscriptions.
2. Keep the existing klinecharts renderer and Indicator Runtime/SDK. Do not
   transplant Signal's chart engine, UI, CandleDataStore, TA engine or browser
   runtime into ERC-Chart.
3. Use Signal only as read-only evidence to derive approved requirements and
   deterministic parity fixtures. Reimplement required domain logic through
   ERC-native contracts; do not copy/port Signal source or preserve its APIs.
4. Strategy logic emits a typed trade intent; it never calls a broker directly.
   Every live order must pass the central Risk Engine and Execution Router.
5. Use official, documented broker APIs and only providers whose terms permit
   the intended automated use. Provider capability discovery must distinguish
   market data from order execution.
6. Model fixed-expiry/binary contracts separately from conventional spot or
   derivative orders. Do not force different products into one inaccurate
   `BUY`/`SELL` abstraction.
7. Use decimal-safe or integer-minor-unit money representations. JavaScript
   floating-point `number` must not be the authoritative financial ledger.
8. Never retry an uncertain order submission blindly. Reconcile broker state
   using stable client-order/idempotency identifiers before deciding whether
   another submission is safe.
9. Keep local secrets in the existing credential boundary. No credentials,
   session cookies, account IDs or personal financial records in prompts,
   reports, logs, tests, fixtures or agent memory.
10. Native Windows is the supported development target. Do not introduce WSL,
    a VM, Python sidecar or platform-specific native plugin runtime without an
    approved ADR.

## 3. Priority and state conventions

- **P0 — release/security blocker:** must be resolved before trading-core
  implementation or release promotion.
- **P1 — core capability prerequisite:** required to deliver a safe and
  credible complete trading platform.
- **P2 — post-core capability/hardening:** required before broad production
  rollout or for later product expansion.

Initial state for all tasks is `PROPOSED`. The implementation team must record
real states in the project's accepted delivery ledger; this document is the
planned scope, not evidence that an item has started or passed.

## 4. Program epics and backlog items

### Epic CTP-00 — Baseline, requirements and decision control

**Goal:** Establish reproducible evidence and freeze only the requirements
needed to safely select the next implementation steps.

| ID      | Priority | Task                                                                                                                                                                                                            | Dependencies / acceptance evidence                                                                                                                                                      |
| ------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CTP-001 | P0       | Capture a clean, reproducible ERC baseline: exact commit/dirty snapshot, Node/npm versions, dependency inventory, format/lint/typecheck/unit/integration/build/smoke/performance results and existing failures. | None. Preserve dirty work. Tests that emit build artifacts run in an isolated worktree or controlled disposable copy. Baseline report distinguishes PASS/FAIL/NOT RUN.                  |
| CTP-002 | P0       | Confirm the release-version source of truth against package manifests, installer contract, existing Git tags/releases and CI policy; reconcile 1.1.4/1.1.3/1.1.2 drift.                                         | CTP-001. All version assertions/docs derive from one verified release contract; packaging tests agree. Do not choose a release number from assumption alone.                            |
| CTP-003 | P0       | Resolve toolchain reproducibility: pinned Node 26.8.1/npm 12.0.2 versus locally observed Node 26.14.0/npm 11.19.0.                                                                                              | CTP-001. Local and CI commands use documented/pinned versions; no global tool change without explicit authorization.                                                                    |
| CTP-004 | P1       | Create a product/instrument capability matrix: fixed-expiry contracts, spot, derivatives, supported order types, expiry/settlement, payout/fees, data feed and account capabilities.                            | CTP-001. Confirmed facts separated from assumptions; unknown broker capabilities remain blockers, not invented behavior.                                                                |
| CTP-005 | P1       | Create an ADR comparing independently designed ERC-native solutions against approved product requirements and existing ERC contracts. Signal source is evidence only, never a code-reuse candidate.                                                                                                                         | CTP-001. Per-domain decision is `reuse`, `adapt`, `reimplement`, or `exclude`, each with file-level evidence and parity criteria.                                                       |
| CTP-006 | P1       | Select one first broker integration candidate whose official API and terms permit the proposed automated use.                                                                                                   | CTP-004. Official docs, capabilities, terms, account modes, authentication and rate limits recorded. Binomo automation remains excluded unless explicit written permission is verified. |

### Epic CTP-01 — Security and release stabilization

**Goal:** Remove the current blockers before extending privileged trading
capabilities.

| ID      | Priority | Task                                                                                                                                                                                | Dependencies / acceptance evidence                                                                                                                                                                            |
| ------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CTP-010 | P0       | Remediate Electron 44.0.0 security advisories and verify the patched compatible Electron release.                                                                                   | CTP-001. Windows smoke, preload, fuses, utility processes, native dependencies and packaging tests pass on the selected release.                                                                              |
| CTP-011 | P0       | Remediate vulnerable `cross-spawn` and `tar` dependency paths plus other high/critical findings.                                                                                    | CTP-001. Resolve the dependency graph and compatibility constraints; update lockfile once through a single owner; audit finds no unresolved high/critical items or documented exception.                      |
| CTP-012 | P0       | Repair `audit:ci` execution under the pinned npm toolchain and validate the npm audit/OSV fallback paths.                                                                           | CTP-003. Both service-success and service-failure test paths are covered; a failed network scan is never reported as a clean scan.                                                                            |
| CTP-013 | P0       | Fix release version contract drift and all four failing packaging integration tests.                                                                                                | CTP-002. `npm run test:integration` passes; package manifest, ASAR, installer name, tags and docs share a verified release identity.                                                                          |
| CTP-014 | P1       | Activate signed-publisher enforcement for production plugin import paths.                                                                                                           | Security design/ADR. Production mode rejects unsigned/untrusted plugins; Developer Mode is explicit and visibly isolated; negative tests cover invalid signature, revoked/unknown key and integrity mismatch. |
| CTP-015 | P1       | Threat-model provider/plugin Utility Process boundaries and decide whether Windows OS-level isolation is needed.                                                                    | Security ADR. Explicitly document OS permissions, filesystem/network/credential access, compromise impact and mitigations. Utility Process is not represented as an OS sandbox.                               |
| CTP-016 | P1       | Re-run full quality gates after P0 fixes: typecheck, unit, integration, build, Electron smoke, workspace restart, multi-instance, performance and installer smoke where applicable. | CTP-010–013. Results are bound to exact commit/worktree snapshot and environment; prior audit's unrun suites remain unverified until run.                                                                     |

### Epic CTP-02 — Signal behavioural inventory and domain-requirement assessment

**Goal:** Extract approved user-visible behaviour and domain requirements from the read-only Signal reference, then specify independently designed ERC-native implementations. Preserve useful behaviour without carrying forward legacy code, architecture, runtime, APIs, or compatibility obligations.

| ID      | Priority | Task                                                                                                                                                                                | Dependencies / acceptance evidence                                                                                                                                                                                  |
| ------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CTP-020 | P1       | Build a read-only inventory of Signal's chart, candle, TA, MTF, replay, backtest, stake, optimizer, storage and executor modules.                                                   | CTP-001. Record the exact Signal HEAD inspected (the 2026-12-27 audit baseline is `a975428ebbd8a183ba890e8944798a713ae0e14d`); treat older catalogue snapshots as historical and keep the Signal checkout read-only.                                                                                  |
| CTP-021 | P1       | Extract and specify the required time/MTF semantics observed in Signal, then compare them with ERC Data Service and Indicator Runtime.                                                                         | CTP-020. Add fixtures for confirmed vs rolling HTF alignment, cursor boundaries, gaps, timezone and no-lookahead. Do not transplant or reuse Signal implementation; implement missing approved semantics through ERC-native contracts.                                                      |
| CTP-022 | P1       | Extract Signal binary-options outcome and payout semantics into provider-neutral domain requirements.                                                                               | CTP-020. Specify entry/expiry/settlement, payout ratio, ties/neutral results, missing candle, market closure and data quality semantics. Distinguish this from conventional order fills.                            |
| CTP-023 | P1       | Verify all four Signal stake modes and historical state reconstruction semantics.                                                                                                   | CTP-020. Golden fixtures cover win/loss/neutral runs, max steps, restart/reconstruction, stake rounding, insufficient balance and overflow. No production risk behavior is inferred from legacy backtest behavior.  |
| CTP-024 | P1       | Extract replay and optimizer requirements/edge cases from Signal and evaluate independently designed ERC-native algorithms.                                                                                                     | CTP-020. Define an ERC-native design using ERC candles/indicators and current contracts; do not transplant Signal source, chart/UI/storage coupling, classes, or runtime.                                                                                    |
| CTP-025 | P1       | Independently reimplement approved domain behaviours in TypeScript ERC packages from written requirements and deterministic fixtures; do not copy or port Signal source components.                                                                                                | CTP-021–024 and product-owner approval for the ERC-native design. No Signal source/classes are copied or ported; behaviour is independently specified, implemented, and tested.                                    |
| CTP-026 | P0       | Exclude Signal browser executor from ERC live execution and add an explicit architecture/security rule against DOM/WebSocket monkey-patching and undocumented Binomo endpoints.     | CTP-020. No `DOMManager`, browser-cookie API, `WebSocketManager` interception or hidden Binomo endpoint dependency in ERC execution packages.                                                                       |
| CTP-027 | P1       | Build a per-feature behavioural traceability matrix from Signal requirements to ERC-native implementation/tests for every relevant chart, indicator, authoring, replay, backtest, stake, history, optimizer, settings and diagnostics feature. | CTP-020. Each row names Signal source/docs/tests, current ERC package/contract, disposition (`preserve/reimplement`, `improve`, `replace`, `exclude`, `unresolved`), acceptance fixture and backlog ID. |
| CTP-028 | P1       | Create immutable golden fixtures for all 8 built-in and 21 plugin indicators, 36 TA functions, MTF policies, plots, signal metadata and stake/outcome cases.                        | CTP-027. Fixtures use sanitized deterministic OHLC data; no credentials/account history; each discrepancy is classified as bug, intentional change or unresolved requirement.                                       |
| CTP-029 | P1       | Review the four Pine files and derive explicit TypeScript Indicator SDK definitions and parity cases.                                                                               | CTP-027/028. No Pine interpreter is introduced; inputs, outputs, persistent state, MTF lookahead rules, plots and signals are mapped to the existing SDK.                                                           |

### Epic CTP-03 — Market-data and broker capability boundaries

**Goal:** Make data quality, provider health and execution capability explicit.

| ID      | Priority | Task                                                                                                                                                        | Dependencies / acceptance evidence                                                                                                                     |
| ------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| CTP-030 | P1       | Extend provider capability contracts to distinguish market data, accounts, product types, order support, cancellation, fills, positions and reconciliation. | CTP-004/006. Versioned schemas and contract tests reject unsupported operations. Existing data-only plugins continue to function.                      |
| CTP-031 | P1       | Define provider connection states (`CONNECTING`, `LIVE`, `DEGRADED`, `POLLING`, `STALE`, `DISCONNECTED`, `AUTH_REQUIRED`, `ERROR`).                         | CTP-030. UI and data-service consumers can distinguish WebSocket streaming from polling fallback.                                                      |
| CTP-032 | P1       | Define normalized event metadata: exchange/source event time, local receive time, sequence/revision, final/provisional state and source status.             | CTP-031. Out-of-order, duplicate, stale and delayed event tests are deterministic.                                                                     |
| CTP-033 | P1       | Validate 1-second candle/tick update requirements with measurable latency and delivery tests.                                                               | CTP-032. Measure p50/p95/p99, missing events, burst behavior and fallback intervals. Polling interval is never described as a guaranteed delivery SLA. |
| CTP-034 | P1       | Implement the first official market-data provider adapter selected in CTP-006.                                                                              | CTP-030–033. Official auth, paging, rate limits, reconnect, history/live parity and permission constraints pass the provider contract kit.             |
| CTP-035 | P2       | Assess additional Signal demonstration feeds (including Deriv) against official API terms and the ERC provider SDK.                                         | CTP-004/006/030. Implement only feeds with documented, permitted interfaces; userscript hooks and private endpoints are excluded.                      |

### Epic CTP-04 — Trading domain and event contracts

**Goal:** Establish provider-independent trading concepts before implementing
broker effects.

| ID      | Priority | Task                                                                                                                                                        | Dependencies / acceptance evidence                                                                                                                                       |
| ------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| CTP-040 | P1       | Design versioned domain types for account, instrument/product, contract terms, trade intent, order, execution/fill, position, balance event and settlement. | CTP-004–006. Separate fixed-expiry contract types from conventional order types. Contracts include currency, precision, timestamps, identity and capability constraints. |
| CTP-041 | P1       | Define order and contract lifecycle state machines, including `UNKNOWN`/reconciliation-needed states.                                                       | CTP-040. Invalid transitions rejected; duplicate and late reports are idempotent.                                                                                        |
| CTP-042 | P1       | Define canonical trade-intent and risk-decision contracts.                                                                                                  | CTP-040. Strategy emits intent only; approval/denial reasons are auditable; no direct broker call is possible from strategy code.                                        |
| CTP-043 | P1       | Define versioned IPC/events between Electron main, Trading Runtime, Strategy Runtime and Renderer.                                                          | CTP-040–042. Strict schema validation, bounded payloads, authorization and secret redaction are tested.                                                                  |

### Epic CTP-05 — Deterministic replay and backtesting

**Goal:** Use the existing ERC data/indicator foundation with selected Signal
domain semantics to produce repeatable, bias-resistant simulation.

| ID      | Priority | Task                                                                                                                                                                                       | Dependencies / acceptance evidence                                                                                                                                 |
| ------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| CTP-050 | P1       | Design a deterministic clock and replay event stream over finalized ERC candles/ticks.                                                                                                     | CTP-040 and CTP-021. Same data/config yields byte-stable event ordering and reproducible results.                                                                  |
| CTP-051 | P1       | Create a shared strategy execution interface for `BACKTEST`, `REPLAY`, `PAPER` and (later) `LIVE`.                                                                                         | CTP-042/050. Runtime differences are explicit adapters; strategy logic is not duplicated by mode.                                                                  |
| CTP-052 | P1       | Implement replay cursor/session lifecycle using the ERC Data Service, not a second candle store.                                                                                           | CTP-050. Main live charts are unaffected; start/pause/step/speed/seek/reset/dispose tests pass.                                                                    |
| CTP-053 | P1       | Implement conventional OHLC/tick backtest execution model with configurable fees/slippage/fill policy.                                                                                     | CTP-050/051. Intrabar ambiguity, next-event ordering, gaps, stale data and lookahead counterexamples are covered.                                                  |
| CTP-054 | P1       | Implement fixed-expiry/binary-contract simulator as a separate product-specific simulator.                                                                                                 | CTP-022/023/050. Entry, expiry, settlement, payout, tie/neutral and missing-data behavior have golden tests.                                                       |
| CTP-055 | P1       | Add deterministic behavioural fixtures for approved MTF, replay, outcome and stake requirements observed in Signal.                                                                                                          | CTP-021–025, CTP-052–054. Every reimplemented behaviour has a source-evidenced requirement, deterministic fixture, and explicit documented intentional difference where applicable.                                  |
| CTP-056 | P1       | Run backtests in a supervised worker/utility process with bounded memory, cancellation, progress and deterministic restart.                                                                | CTP-050–055. UI remains responsive; worker crash/timeout/stale-generation tests pass.                                                                              |
| CTP-057 | P1       | Specify and implement approved evaluation controls: hedge/both-direction mode, calculation timeframe, flat-candle policy, finalized-candle cutoff, per-indicator overrides and signal skip reasons. | CTP-053–056. Inputs are explicit/versioned and golden tests reproduce the source-observed semantics or approved intentional differences.                                     |
| CTP-058 | P1       | Implement backtest signal-flow/diagnostic traces and chart/result navigation.                                                                                                              | CTP-053–057. Collected/accepted/skipped/deduplicated signals have stable reasons and IDs; clicking a result locates its candle without loading a second data copy. |
| CTP-059 | P1       | Implement backtest run persistence, JSON result export/import and reproducible run metadata.                                                                                               | CTP-056–058/100. Data range, instrument, timeframe, indicator/plugin versions, configuration, engine version and payout/fill assumptions are stored with each run. |

### Epic CTP-06 — Paper trading and simulated brokerage

**Goal:** Validate trade lifecycle, risk and portfolio behavior without real
broker side effects.

| ID      | Priority | Task                                                                                                                            | Dependencies / acceptance evidence                                                                                     |
| ------- | -------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| CTP-060 | P1       | Implement a deterministic Paper Broker implementing the execution SDK contract.                                                 | CTP-040–043. Configurable latency, rejection, partial fill, expiry, cancel and disconnect scenarios are deterministic. |
| CTP-061 | P1       | Implement simulated account balances, orders, fills, positions and settlement.                                                  | CTP-060. Ledger and state projections reconcile after restart and duplicate events.                                    |
| CTP-062 | P1       | Build end-to-end paper scenarios from market event to strategy intent, risk decision, simulated execution and portfolio update. | CTP-051, CTP-060–061 and CTP-070. No live network/broker calls are made by paper tests.                                |

### Epic CTP-07 — Indicator and Strategy Runtime

**Goal:** Implement the approved indicator authoring and domain behaviours through the current ERC Indicator SDK, without Signal API/runtime compatibility, then provide deterministic, isolated strategy lifecycle on top of it.

| ID      | Priority | Task                                                                                                                                                                                                 | Dependencies / acceptance evidence                                                                                                                                                                     |
| ------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| CTP-070 | P1       | Implement Strategy SDK/runtime with typed configuration, lifecycle, market-data subscription, indicator access and intent output.                                                                    | CTP-042/043/051. Strategy cannot access renderer, Electron, credentials, database or raw provider clients.                                                                                             |
| CTP-071 | P1       | Implement strategy registry, versioning, enable/disable, configuration validation and per-instance isolation.                                                                                        | CTP-070. Bad, hung and crashed strategies fail without taking down charts or unrelated strategies.                                                                                                     |
| CTP-072 | P1       | Implement shared live/paper/backtest/replay strategy conformance tests.                                                                                                                              | CTP-070–071. Equivalent input streams produce equivalent strategy decisions across non-execution modes.                                                                                                |
| CTP-073 | P2       | Add strategy optimization parameter spaces and reproducible optimization reports.                                                                                                                    | CTP-055/070–072. Optimizer never sends live orders; data splits and overfitting controls are explicit.                                                                                                 |
| CTP-074 | P1       | Complete the ERC-native Indicator SDK behaviour required by approved authoring semantics observed in Signal: `series`, persistent state, history/offset/nz, signal helpers, price sources, MTF security/timeframe and math helpers.    | CTP-027–029. Implementations follow current ERC public SDK contracts; all authoring calls compile to bounded, validated host operations and cannot access chart/Electron internals.                                   |
| CTP-075 | P1       | Close approved TA behavioural coverage gaps: MACD, Bollinger Bands, Stochastic, True Range, ADX output semantics, linear regression, standard deviation, rolling sum, source and normalize.               | CTP-028/074. Incremental and batch results match golden fixtures, including warm-up, NaN, provisional-bar, period boundary and MTF behavior.                                                           |
| CTP-076 | P1       | Independently reimplement and verify each approved Signal plugin indicator's required domain behaviour through ERC plugin/Indicator SDK contracts.                                                                                            | CTP-027–029/074–075. Inputs/defaults/ranges, output names, panel/overlay placement, plots, signal directions, dependencies and cleanup have parity fixtures; existing ERC examples are not duplicated. |
| CTP-077 | P1       | Implement remaining Signal plot semantics through klinecharts indicators/overlays and the existing Indicator SDK plot protocol.                                                                      | CTP-027–029/076. Line, hline, histogram, bands/fill, shapes, text, boxes/segments and background/grid behaviors are mapped; no Signal Canvas renderer is ported.                                       |
| CTP-078 | P1       | Add complete indicator library UX: search/category, add/remove/enable/disable, duplicate instances, input/style editing, pane controls, defaults, saved presets and versioned ERC-native config import/export. | CTP-071/076/077/110. Workspace restore and config migrations are tested; UI exposes only capabilities supported by the installed plugin manifest.                                                      |
| CTP-079 | P1       | Enforce indicator/strategy runtime resource budgets and cleanup across add/remove/reconfigure/chart close.                                                                                           | CTP-056/071/076. Repeated lifecycle tests show no retained workers, listeners, large arrays or stale results; quotas and timeout failures are visible.                                                 |

### Epic CTP-08 — Risk Engine and safety controls

**Goal:** Make risk approval mandatory and independently enforceable.

| ID      | Priority | Task                                                                                                                                                   | Dependencies / acceptance evidence                                                                            |
| ------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| CTP-080 | P1       | Implement pre-trade risk evaluation and immutable decision result.                                                                                     | CTP-040–043. All execution paths require an explicit allow decision; default is deny on missing/stale inputs. |
| CTP-081 | P1       | Implement configurable limits: per-order stake/size, account exposure, open positions/contracts, daily loss, drawdown, session limits and rate limits. | CTP-080. Boundary, rounding, concurrency and bypass tests pass.                                               |
| CTP-082 | P1       | Implement stale-data, disconnection, market-state, abnormal payout/price and account-mismatch gates.                                                   | CTP-031–034/080. Unsafe/stale or unknown state prevents new orders.                                           |
| CTP-083 | P1       | Implement global and per-strategy kill switches, restart-safe disable state and emergency stop workflow.                                               | CTP-080–082. Kill switch blocks new submissions and has tested behavior for pending/unknown orders.           |
| CTP-084 | P1       | Security review of strategy-to-risk-to-execution authorization boundary.                                                                               | CTP-080–083. Adversarial tests demonstrate a strategy/plugin cannot self-approve or bypass limits.            |

### Epic CTP-09 — Execution SDK, router and authorized broker adapters

**Goal:** Enable broker execution only for officially supported and permitted
providers.

| ID      | Priority | Task                                                                                                                                             | Dependencies / acceptance evidence                                                                                 |
| ------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| CTP-090 | P1       | Implement Execution SDK and provider capability interfaces.                                                                                      | CTP-030/040–043. Supports only advertised order/product types and validates precision, currency and session state. |
| CTP-091 | P1       | Implement Execution Runtime/router and order-state machine.                                                                                      | CTP-041/080/090. Risk approval required; transition validation and durable outbox/idempotency strategy tested.     |
| CTP-092 | P1       | Implement broker acknowledgement/fill/cancel/reject processing and reconciliation.                                                               | CTP-091. Timeouts become `UNKNOWN`; no blind retry; broker snapshot reconciliation closes uncertainty safely.      |
| CTP-093 | P1       | Implement one official, explicitly permitted broker adapter.                                                                                     | CTP-006/090–092. Demo/sandbox account conformance passes first; no unsupported reverse-engineered endpoint.        |
| CTP-094 | P2       | Add further broker adapters through the SDK without changing trading-domain contracts.                                                           | CTP-093. Each provider has contract tests, capability matrix and independent failure isolation.                    |
| CTP-095 | P1       | Add operational execution controls: connection health, order rate budget, duplicate suppression, audit reasons and operator confirmation policy. | CTP-091–093. Fault-injection and manual recovery scenarios pass.                                                   |

### Epic CTP-10 — Portfolio, financial ledger and persistence

**Goal:** Make account and financial state durable, auditable and reconcilable.

| ID      | Priority | Task                                                                                                             | Dependencies / acceptance evidence                                                                                                         |
| ------- | -------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| CTP-100 | P1       | Design append-only financial/event ledger schema and migrations.                                                 | CTP-040/061. Orders, fills, settlement, fee, funding, deposit/withdrawal and balance adjustments have immutable identities and timestamps. |
| CTP-101 | P1       | Implement decimal-safe money and quantity arithmetic.                                                            | CTP-040/100. Currency precision, product precision, rounding and overflow properties are tested.                                           |
| CTP-102 | P1       | Implement account, balance, equity, positions, realized/unrealized P&L and exposure projections.                 | CTP-100/101. Projections rebuild from ledger and match source events exactly under test.                                                   |
| CTP-103 | P1       | Implement broker reconciliation and discrepancy workflow.                                                        | CTP-092/100–102. Snapshot/delta mismatch is detected, persisted and surfaced; no silent overwrite of ledger history.                       |
| CTP-104 | P1       | Add transactional recovery, backup/restore, migrations and multi-instance ownership rules for financial records. | CTP-100–103. Crash/restart, concurrent writer, migration rollback and backup restore drills pass.                                          |

### Epic CTP-11 — Trading workspace UI/UX and observability

**Goal:** Integrate trading workflows without compromising the existing chart
experience.

| ID      | Priority | Task                                                                                                                                                                              | Dependencies / acceptance evidence                                                                                                                                      |
| ------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CTP-110 | P1       | Design a trading workspace around the existing klinecharts UI.                                                                                                                    | CTP-040 and design approval. Chart, watchlist, instrument, account, trade and portfolio information hierarchy is reviewed before implementation.                        |
| CTP-111 | P1       | Implement order/contract ticket with capability-aware validation and explicit confirmation.                                                                                       | CTP-090/080. Unsupported fields/types are hidden or disabled; risk and execution state is visible.                                                                      |
| CTP-112 | P1       | Implement open orders, order history, executions, positions and trade details panels.                                                                                             | CTP-091/100–103. Views are derived from validated domain state and clearly distinguish pending/unknown/finalized records.                                               |
| CTP-113 | P1       | Implement portfolio, P&L, exposure, drawdown and risk-limit dashboards.                                                                                                           | CTP-102/081. Currency, time range and realized/unrealized figures are unambiguous.                                                                                      |
| CTP-114 | P1       | Implement strategy manager, backtest/replay controls, run comparison and reports.                                                                                                 | CTP-052–056/070–073. UI only offers verified capabilities and never implies a live order was executed by a simulation.                                                  |
| CTP-115 | P1       | Add audit/diagnostics UI with provider health, stale-data, risk denial, reconciliation and recovery guidance.                                                                     | CTP-031/080–083/092/103. Secrets are redacted; user can diagnose failures and safely stop trading.                                                                      |
| CTP-116 | P2       | Run full accessibility and Windows Electron E2E review using BrowserMCP where its supported surface permits.                                                                      | UI tasks complete. Keyboard/focus/reader, multi-window, scale/DPI and failure-state paths verified; do not silently substitute Playwright if BrowserMCP is unavailable. |
| CTP-117 | P1       | Add the replay/backtest/stake configuration UX, including payout, stake base, mode/step limits, calculation timeframe, hedge mode, flat-candle rules and clear simulation labels. | CTP-054/057/140–143. Every setting is versioned and persisted; simulated settings cannot leak into a live provider profile.                                             |
| CTP-118 | P2       | Derive notification and settings-form requirements from Signal, then implement accessible desktop notifications and schema-driven forms.                                                             | CTP-078/110/114. Notifications are non-blocking, deduplicated and actionable; form constraints come from validated SDK/domain schemas.                                  |

### Epic CTP-12 — Production readiness and operations

**Goal:** Establish release, security, operational and support evidence for
the completed platform.

| ID      | Priority | Task                                                                                                           | Dependencies / acceptance evidence                                                                                                                    |
| ------- | -------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| CTP-120 | P1       | Establish end-to-end reliability gates for data, strategy, execution, risk and portfolio.                      | CTP-030–118. Fault injection covers network loss, process crash, duplicate/out-of-order events, clock skew, database contention and restart recovery. |
| CTP-121 | P1       | Establish Windows minimum-hardware performance and soak tests.                                                 | Core implementation complete. Multi-chart, live updates, strategy workers, backtest workloads, memory plateau and utility-process recovery measured.  |
| CTP-122 | P1       | Complete threat model, penetration review, secret scan, dependency/license inventory and signed-plugin review. | CTP-014/015/084/093. No unresolved critical/high security blocker without a signed exception.                                                         |
| CTP-123 | P1       | Complete Windows installer signing, upgrade/uninstall/data preservation and release pipeline rehearsal.        | CTP-010–016/120–122. Installer/upgrade/rollback and backup restore tested on clean Windows profiles.                                                  |
| CTP-124 | P2       | Define support diagnostics, incident playbooks, release rollback and broker outage procedures.                 | CTP-120–123. Operator runbooks and tested recovery steps exist.                                                                                       |

### Epic CTP-13 — Signal delivery, result analysis and trade history parity

**Goal:** Deliver every safe Signal event/result workflow without coupling
indicator calculation to a broker or to UI components.

| ID      | Priority | Task                                                                                                                      | Dependencies / acceptance evidence                                                                                                                      |
| ------- | -------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CTP-130 | P1       | Implement reliable `SignalCandidate` publication and consumer subscription APIs.                                          | CTP-042/074–077. Versioned schema, source provenance, direction, timestamps, timeframe, confidence/metadata and provisional/final status are validated. |
| CTP-131 | P1       | Implement configurable signal routing/filtering, batching, cooldowns, deduplication, idempotency and per-consumer limits. | CTP-130. Duplicate/out-of-order/late signals, consumer restarts and backpressure are tested; one consumer cannot stall the indicator runtime.           |
| CTP-132 | P1       | Implement consumer failure isolation, bounded retry, dead-letter/diagnostic review and signal audit history.              | CTP-130/131. No unbounded queue/retry; event retention is configurable and secrets are redacted.                                                        |
| CTP-133 | P1       | Build signal list/marker UX with filtering, timeframe/instrument scope, selection and chart navigation.                   | CTP-130–132. Live/provisional/finalized states are visually distinct; selecting a signal navigates the owning chart/time without changing its data.     |
| CTP-134 | P1       | Implement provider-neutral trade result ingestion and monitoring from documented provider events or user-imported files.  | CTP-030/040/092. No WebSocket monkey-patching, browser cookie extraction or private endpoint scraping.                                                  |
| CTP-135 | P1       | Implement trade history import, normalization, grouping and reconciliation with stable external identities.               | CTP-100/101/134. Duplicate imports are idempotent; timezone, fees, currency and missing fields have explicit validation.                                |
| CTP-136 | P1       | Implement trade statistics and P&L analysis (win/loss/neutral, net P&L, payout/fees, balance curve, drawdown, sequences). | CTP-101/102/135. Fixed-expiry and conventional instrument metrics remain separate; sums reconcile to ledger records.                                    |
| CTP-137 | P1       | Add virtualized trade/result tables, filters, sorting, paging and chart-linked row navigation.                            | CTP-133/135/136. Large datasets render bounded DOM; server-side/SQLite filtering is used when data exceeds the in-memory budget.                        |

### Epic CTP-14 — Stake progression and recovery simulation

**Goal:** Preserve Signal's stake progression features as deterministic
simulation policies; never confuse them with live risk authorization.

| ID      | Priority | Task                                                                                                                                                                                                           | Dependencies / acceptance evidence                                                                                                                                                        |
| ------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CTP-140 | P1       | Implement Original, Loss Martingale, Win Martingale and combined Win/Loss recovery as independent stake-policy modules.                                                                                        | CTP-023/054. Each mode has golden win/loss/neutral sequences, step caps and reset/continue rules.                                                                                         |
| CTP-141 | P1       | Persist/restore stake-policy state and reconstruct open progression from historical outcomes.                                                                                                                  | CTP-140/100. Restart and imported-history parity are deterministic; no secret/account data is embedded in policy state.                                                                   |
| CTP-142 | P1       | Define fixed-expiry stake rounding, payout precision, minimum/maximum amounts and insufficient-balance behavior; expose a stake-size proposal adapter for paper and only explicitly authorized live providers. | CTP-080–095/101/140. Currency/provider rounding and balance rejection are explicit; every live proposal is re-approved by Risk Engine; legacy backtest over-staking is never live policy. |
| CTP-143 | P1       | Implement stake sequence summaries and recovery visualizations in backtest/replay result views.                                                                                                                | CTP-136/140–142. Sequence P&L, max steps, stop/reset conditions and negative-balance simulations are traceable to individual runs.                                                        |

### Epic CTP-15 — Optimizer, seed management and reports

**Goal:** Reimplement approved optimizer workflows as ERC-native reproducible research tools with out-of-sample controls.

| ID      | Priority | Task                                                                                                                          | Dependencies / acceptance evidence                                                                                                      |
| ------- | -------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| CTP-150 | P1       | Implement seed/profile schema, validation, versioning, preset library, workspace import/export and optimizer-result profiles. | CTP-059/074–078. Invalid/unknown indicator classes and incompatible versions are rejected with actionable messages.                     |
| CTP-151 | P1       | Implement grid, matrix and staged parameter search with cancellation and bounded concurrency.                                 | CTP-053–056/150. Search space size is estimated before running; memory and CPU budgets are enforced; runs are reproducible.             |
| CTP-152 | P1       | Implement multi-indicator and multi-timeframe optimization combinations.                                                      | CTP-075/076/151. Dependency DAG, config identity and combined outputs are validated; duplicate parameter sets are not rerun needlessly. |
| CTP-153 | P1       | Implement optimizer diagnostics, candidate acceptance/rejection, comparative metrics and Pareto/robustness views.             | CTP-136/151/152. Criteria are explicit; no candidate is called profitable based only on in-sample final balance.                        |
| CTP-154 | P1       | Implement walk-forward, train/validation/test splits and overfitting/leakage checks.                                          | CTP-151–153. Future data cannot leak into tuning/validation; selection metrics are separate from holdout metrics.                       |
| CTP-155 | P1       | Export/import optimizer results as JSON and CSV, plus self-contained HTML report when requested.                              | CTP-150–154. Artifacts include data/config/engine provenance and can rehydrate the exact supported indicator/workspace configuration.   |
| CTP-156 | P2       | Add batch dataset management and time-based split utilities (day/month/custom windows) to the desktop optimizer workspace.    | CTP-151/154. Splits preserve chronological order, gaps and timezone semantics; large imports run outside the renderer.                  |

### Epic CTP-16 — Persistence, data import/export and approved data-conversion UX

**Goal:** Replace browser-local storage behaviors with native desktop
persistence while preserving portable user workflows.

| ID      | Priority | Task                                                                                                                           | Dependencies / acceptance evidence                                                                                                           |
| ------- | -------- | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| CTP-160 | P1       | Add versioned persistence for chart drawings/overlays, layout, indicator configs, replay/backtest settings, seeds and presets. | CTP-052/078/150. SQLite transactions, workspace schema migration and crash restore are tested; drawings are no longer silently session-only. |
| CTP-161 | P1       | Implement CSV/JSON OHLC dataset import with streaming/chunking and validation.                                                 | CTP-032/150/156. Malformed rows, duplicate timestamps, timezone, precision and large files produce bounded diagnostics, not renderer OOM.    |
| CTP-162 | P1       | Implement CSV/JSON export for candles, signals, trade history, P&L, backtest and optimizer results.                            | CTP-059/133/135/155. Export filters, schema/version, redaction and large-file streaming are verified.                                        |
| CTP-163 | P1       | If explicitly approved, add a one-way data converter for selected Signal indicator/workspace/seed JSON files; do not implement legacy plugin, indicator API, runtime, or schema compatibility.                                     | CTP-027/078/150/161. Explicit product-owner approval, import preview, schema validation, mapping report, rollback-safe apply, and tests prove the output is native ERC data; no legacy runtime compatibility is introduced. |
| CTP-164 | P2       | Add optional spreadsheet export only if CSV/HTML reporting cannot satisfy confirmed workflow requirements.                     | CTP-155/162. Library/dependency evaluated first; no large office suite is added without a measured need.                                     |

### Epic CTP-17 — Desktop resource isolation and memory safety

**Goal:** Prevent a repeat of Signal's browser tab memory exhaustion by making
CPU and memory use observable, bounded, cancellable and recoverable.

| ID      | Priority | Task                                                                                                                                       | Dependencies / acceptance evidence                                                                                                                    |
| ------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| CTP-170 | P0       | Define memory/CPU budgets for renderer, chart data, indicator workers, backtest/optimizer jobs and plugin workers.                         | CTP-001/121. Budgets are based on the agreed minimum Windows PC and measured datasets, not guessed limits.                                            |
| CTP-171 | P1       | Enforce bounded queues/concurrency, typed-array transfer/reuse, cancellation and disposal for replay/backtest/optimizer jobs.              | CTP-056/079/151. No unbounded pending tasks or full-history copies per worker; cancelled jobs release buffers/listeners promptly.                     |
| CTP-172 | P1       | Add lazy plugin/indicator loading, per-instance compute lifecycle, cache eviction and result retention policies.                           | CTP-076/079/170. Deactivated plugins/workers release memory; cache limits and retention are configurable and tested.                                  |
| CTP-173 | P1       | Add repeatable soak tests: four chart slots, five indicators per chart, large histories, live updates and repeated job start/cancel.       | CTP-170–172. Memory reaches a measured plateau, no detached UI/worker/process leaks, and p95 UI interaction latency meets the agreed target.          |
| CTP-174 | P1       | Add memory pressure telemetry, job admission control and graceful degradation/recovery.                                                    | CTP-170–173. New expensive jobs are throttled or rejected before OOM; affected worker restart never terminates unrelated charts or loses ledger data. |
| CTP-175 | P1       | Benchmark KLineCharts rendering/overlays and the existing Indicator SDK against 100k+ candle histories before adding another chart engine. | CTP-121/170–173. uPlot or another chart is adopted only for a profiled secondary visualization gap, never as a second primary candlestick renderer.   |

### Epic CTP-18 — Library adoption and dependency governance

**Goal:** Reuse focused libraries where they reduce delivery time without
duplicating existing ERC capabilities or undermining security/performance.

| ID      | Priority | Task                                                                                                                                                              | Dependencies / acceptance evidence                                                                                                                 |
| ------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| CTP-180 | P1       | Assess KLineCharts 10.1.1 against the installed 10.0.3 adapter and decide whether to upgrade.                                                                     | CTP-001/121/175. Check changelog/API compatibility, chart/indicator/overlay regression fixtures, performance and license before changing lockfile. |
| CTP-181 | P1       | Integrate TanStack Table v9 and TanStack Virtual for large trade/backtest/optimizer tables, if a focused prototype beats the current UI.                          | CTP-137. Server-side pagination/filtering remains authoritative for large datasets; virtual DOM only renders visible rows.                         |
| CTP-182 | P1       | Adopt `decimal.js` for financial-domain arithmetic after defining currency, stake, payout and rounding policies.                                                  | CTP-101/142. Decimal config is centralized; conversions at IPC/SQLite/broker boundaries are explicit and property-tested.                          |
| CTP-183 | P1       | Adopt PapaParse for CSV streaming import/export when CTP-161/162 implementation begins.                                                                           | CTP-161/162. Large-file parsing occurs in a worker/utility process; input is validated before persistence.                                         |
| CTP-184 | P1       | Add fast-check as a dev-only property-testing tool for MTF, TA kernels, money rounding, stake sequences and state machines.                                       | CTP-028/075/101/140/154. Seeds are deterministic/replayable and existing focused examples remain in the test suite.                                |
| CTP-185 | P2       | Evaluate Radix UI primitives for dialogs, menus, popovers, tooltips and accessible controls; adopt incrementally only where they replace fragile custom behavior. | CTP-110/116. Keyboard/focus behavior and visual design are preserved; no wholesale UI rewrite.                                                     |
| CTP-186 | P2       | Evaluate trading-signals only as an independent arithmetic oracle for common TA parity tests; do not replace ERC's incremental runtime.                           | CTP-028/075. License/version/dependency review and independent outputs are checked; ERC remains the production TA source of truth.                 |
| CTP-187 | P2       | Benchmark uPlot only for high-density secondary time-series such as equity curves/optimizer charts.                                                               | CTP-136/153/175. Add only if the existing KLineCharts/custom SVG/Canvas approach is a measured bottleneck; retain one primary price-chart engine.  |
| CTP-188 | P1       | Reuse existing Ajv, React, Electron utilityProcess, Worker and `node:sqlite`; prohibit duplicate schema, UI, database and worker frameworks without ADR evidence. | CTP-001/005. Dependency graph and license inventory show no unnecessary Zod/second SQLite/second chart engine or redundant TA package.             |

## 5. Recommended library and reuse decisions

This is an adoption shortlist, not a dependency installation request. Check
exact versions, advisories, peer dependencies and licenses again at the task's
implementation kickoff.

| Library / existing platform feature                                 | Decision                      | Use                                                                 | Boundary / why                                                                                                                                   |
| ------------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `klinecharts` 10.0.3 installed; 10.1.1 observed latest              | Already have; assess upgrade  | Main candles, built-in indicators, overlays and chart interactions  | Apache-2.0. Keep as the only primary price chart. Validate API/performance/parity before upgrade.                                                |
| `@tanstack/react-table` 9.3.1 + `@tanstack/react-virtual` 3.14.32   | Adopt for large tables        | Trade history, backtest result tables and optimizer candidate grids | MIT. Headless React table plus virtualized visible rows; add server/SQLite filtering and pagination for data too large to load.                  |
| `decimal.js` 10.6.0                                                 | Adopt                         | Money, payout, fee, stake and P&L calculations                      | MIT, no runtime dependencies. Precision is significant digits, not decimal places; centralize currency/rounding policy and boundary conversions. |
| `papaparse` 5.7.1                                                   | Adopt for CSV boundary        | OHLC/trade-history import and result export                         | MIT, no runtime dependencies. Stream/chunk outside the renderer; validate and normalize before writing to SQLite.                                |
| `fast-check` 4.11.0                                                 | Adopt as dev dependency       | Property tests for MTF, TA, money, stake and order-state invariants | MIT. Test-only; retain named golden fixtures and seed failing cases for replay.                                                                  |
| Radix UI primitives                                                 | Optional incremental adoption | Accessible dialogs, menus, popovers, tooltips and inputs            | MIT. Use only for controls where it reduces custom focus/keyboard behavior; retain current visual system.                                        |
| `trading-signals` 8.4.1                                             | Optional test oracle only     | Independent comparison of common TA arithmetic                      | MIT. Not production runtime; ERC needs its own incremental kernels, provisional/finalized semantics and MTF behavior.                            |
| `uPlot` 1.6.32                                                      | Benchmark-gated optional      | Dense equity/optimizer time-series charts                           | MIT, 0 runtime dependencies. Do not add a second primary chart stack; only add if measured workloads prove a separate visualization gap.         |
| Ajv, React 19, Electron `utilityProcess`, Web Worker, `node:sqlite` | Already have; reuse           | Contracts, UI, CPU isolation, durable local storage                 | Avoid adding Zod, another SQLite wrapper, a competing worker abstraction or another chart engine by default.                                     |
| `technicalindicators`                                               | Do not adopt by default       | —                                                                   | It duplicates TA coverage and would still require ERC-specific streaming, incremental-state, provisional/finalized and MTF adapters.             |

### Resource-safety rule

Signal's original failure mode was a browser tab accumulating enough UI,
candle, indicator and optimizer state to exhaust memory. ERC-Chart must not
recreate that failure in the renderer. Keep chart presentation separate from
CPU-heavy jobs; use existing Worker/Utility Process boundaries, typed-array
transfer/reuse, bounded concurrency, streaming/chunked input, explicit
cancellation/disposal, bounded caches and persisted results. A worker is not
permission to copy an entire multi-timeframe history to every indicator/job.

## 6. Parallel execution plan

Use dependency-aware waves, not one unconstrained swarm that edits shared
files simultaneously.

### Wave A — independent discovery (parallel, read-only)

- ERC baseline/test/release analysis (CTP-001–003).
- dependency/security analysis (CTP-010–012).
- Signal read-only behavioural inventory and domain-requirement analysis (CTP-020–024).
- broker capability/terms research for candidate providers (CTP-004–006).
- trading domain/contract alternatives (CTP-040–043), using findings from the
  above but not committing an unapproved design.

### Wave B — stabilization (parallel only with isolated ownership)

- Security dependency remediation owner owns dependency manifests/lockfile.
- Release contract owner owns version contract and associated packaging tests.
- Audit pipeline owner owns audit script and toolchain validation.
- Behavioural traceability owner owns only the requirement mapping/fixtures
  after target behaviour is approved; no edits to the Signal repository.

Changes sharing `package.json`, `package-lock.json`, packaging contract or CI
workflow must be serialized or integrated by one owner. Run the complete
regression suite against the assembled final candidate.

### Wave C — domain foundation (ordered)

CTP-030–043 → CTP-050–056 → CTP-060–062 and CTP-070–073. Replay, paper trading
and strategy work can proceed in parallel only after the shared domain and
event contracts are accepted and package/file ownership is non-overlapping.

### Wave D — safety and execution (ordered)

CTP-080–084 → CTP-090–095 → CTP-100–104. The Risk Engine and ledger contracts
must be reviewed before any broker adapter can produce live side effects.

### Wave E — product integration and release

CTP-110–116 → CTP-120–124. UI implementation may parallelize by independently
owned panels after final contracts are fixed; integration and final E2E remain
serialized.

## 7. Global definition of done

An item can be marked verified only when all applicable criteria are met:

- code and tests are complete; contracts and migrations are documented;
- negative, failure, restart and recovery paths are tested;
- security boundaries validate input and redact credentials;
- performance claims are measured against a reproducible baseline;
- source-derived Signal behavior has golden/parity fixtures or documented
  intentional differences;
- no unsupported Binomo automated execution, undocumented endpoint, browser
  monkey-patch or policy bypass is introduced;
- backtest/replay, paper and live strategy paths have clearly separated
  execution effects and share only approved deterministic strategy behavior;
- financial values use decimal-safe precision and all live side effects are
  risk-approved, idempotent, reconcilable and auditable;
- UI never displays an intent as an accepted order or an unknown order as a
  failed/not-submitted order;
- all existing ERC user changes remain preserved and unrelated files are not
  overwritten;
- final Windows x64 build, installer, upgrade, recovery and security gates pass.

## 8. Required delivery evidence

For each task, record: task ID, owner, dependency IDs, baseline commit/snapshot,
exact changed paths, design/ADR reference, commands and exit codes, test counts,
security/performance evidence, independent reviewer, unresolved risks and
actual delivery state. `IMPLEMENTED`, `VERIFIED`, `PUSHED`, `MERGED` and
`RELEASED` are separate facts; never infer a later state from an earlier one.

Do not use a fictional global “100% complete” score. Report completion by epic,
with blocked/untested/out-of-scope items clearly visible.
