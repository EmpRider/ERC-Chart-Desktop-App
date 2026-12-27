# ERC-Chart Implementation Backlog — MVP and Behavioural Feature Coverage

Version: 1.0 draft
Scope: Existing MVP plus approved, user-visible behavioural requirements derived from the Signal reference
Ordering: dependency order, not a calendar estimate

The MVP epics below define the desktop foundation. The post-MVP behavioural
coverage programme at the end of this document is also in scope: **all relevant
safe, user-visible Signal behaviours must be accounted for and given an explicit
preserve/reimplement, improve, replace, exclude, or unresolved disposition**.
This does not require copying Signal source or maintaining legacy compatibility.
The detailed task IDs, acceptance evidence, library decisions and dependency
waves live in
[`COMPLETE-TRADING-PLATFORM-BACKLOG.md`](complete-trading-platform-backlog.md).
The feature-by-feature source mapping lives in
[`REFERENCE-FEATURE-CATALOG.md`](../product/reference-feature-catalog.md).

Signal is a read-only behavioural/requirements reference, not the implementation
architecture or codebase. Preserve approved behaviour through independently
designed ERC-native implementations. Do not copy/port Signal source, preserve
legacy indicator/API/runtime compatibility, or re-create its browser userscript
runtime or custom chart engine. Follow the mandatory [pre-implementation
guardrails](../governance/pre-implementation-alignment-guardrails.md).

## Global definition of done

An item is done only when:

- production code and automated tests are complete;
- public/internal contracts are versioned and documented;
- expected failure paths are tested;
- privileged boundaries validate inputs and redact secrets;
- performance-sensitive code has measurements;
- no deferred feature is exposed as partially working UI;
- Windows x64 packaging remains buildable.

## Epic 0 — Architecture validation spikes

### Deliverables

- freeze provider, indicator, IPC, manifest, workspace, and market-data contract version 1;
- Binomo test-account protocol validation;
- confirm Windows Credential Manager bridge approach;
- prove SQLite WAL access from two independent ERC-chart processes;
- prototype four klinecharts instances with synthetic 100,000-candle data, required interactions, and thin presentation/overlay extensions;
- prototype one Node-disabled indicator worker per instance and measure 20 workers;
- select final minimum PC based on prototype measurements.

### Exit criteria

- no unresolved feasibility blocker;
- protocol findings are recorded without credentials;
- performance figures establish a viable rendering/worker approach;
- high-risk assumptions in the architecture are accepted or replaced through ADRs.

## Epic 1 — Repository, build, and secure desktop shell

### Deliverables

- TypeScript monorepo/package boundaries;
- Electron main, preload, sandboxed renderer, data utility, provider utility, and SDK packages;
- strict lint/type/test gates;
- `erc-app://` custom protocol;
- CSP, navigation denial, IPC sender validation, and Electron fuse policy;
- React dark-theme shell;
- tab and one-to-four chart layout model;
- multiple application instances;
- NSIS x64 installer pipeline with auto-update disabled.

### Exit criteria

- clean Windows 10/11 smoke install launches the sandboxed shell;
- renderer has no Node globals;
- unauthorized IPC and navigation tests pass;
- two independent application instances can run.

## Epic 2 — Local database, workspace, and credentials

### Deliverables

- SQLite schema and migration runner;
- WAL, busy timeout, transactions, and corruption recovery;
- provider-profile metadata;
- Windows Generic Credential create/read/delete;
- workspace version 1 serializer/validator;
- settings and plugin registry persistence;
- local redacted rotating log service.

### Exit criteria

- two processes concurrently read/upsert candles without corruption;
- workspace restores tabs/layouts/charts/indicators but contains no drawings;
- automated scans find no plaintext test secret in DB, workspace, log, argv, or environment;
- Credential Manager failure has no plaintext fallback.

## Epic 3 — Provider SDK and plugin installer

### Deliverables

- provider contract test kit;
- manifest JSON Schema and runtime validator;
- ZIP/folder staging and validation;
- traversal/link/size/extension/integrity defenses;
- signed-production and unsigned-Developer-Mode policy;
- versioned activation, disable, uninstall, and rollback;
- provider utility-process supervisor and MessagePort protocol;
- permission review UI;
- public provider-definition/registration helper or equivalent stable contract for plugin metadata, config declaration, compatibility, and adapter creation;
- minimal provider adapter surface with `connect`, `disconnect`, `getCapabilities`, `getInstruments`, `requestHistory`, and `subscribe`, with `unsubscribe` owned by the returned subscription handle;
- provider-neutral instrument contract and discovery flow suitable for desktop symbol/instrument selectors;
- capability metadata that distinguishes native history/live behavior, tick-vs-candle delivery, and safe timeframe-derivation/alignment facts;
- restricted provider host services for brokered network access, credential leases, logging, time, and status reporting without exposing Electron/Node/filesystem/database internals;
- TypeScript provider examples covering both a tick-producing provider and a candle-producing provider;
- explicit provider/data-service responsibility boundary that keeps storage, gap policy, canonical revisions, tick-to-candle construction, general MTF aggregation, renderer updates, and indicator distribution outside provider plugins;
- dynamic provider-profile configuration model that distinguishes credentials, connection settings, endpoint/environment settings, provider-declared options, and capability-affecting fields;
- controlled provider reconfigure/reconnect/restart semantics so configuration changes cannot mutate an active adapter unpredictably;
- invalidation/resubscription hooks for chart and indicator consumers affected by provider-profile changes.

### Exit criteria

- malicious package fixtures are rejected;
- incompatible API versions cannot activate;
- a provider crash does not close the renderer;
- Production Mode cannot load unsigned packages;
- no install/build script executes;
- a provider can be authored and instantiated using only the public provider SDK contract without chart, storage, indicator, or renderer internals;
- provider instrument discovery supplies normalized instruments to the application selector path;
- tick and candle providers both normalize live events through the same provider/runtime -> Data Service boundary;
- provider-specific history paging/timestamp behavior remains inside the adapter while cache/gap decisions remain inside Data Service;
- provider capability metadata is sufficient for Data Service to accept native timeframes or safely derive supported timeframes without provider-owned general aggregation;
- provider configuration changes are validated and either applied through a documented safe transition or rejected with a stable error;
- secrets remain in Windows Credential Manager and never enter workspace/plugin configuration documents.

## Epic 4 — Market-data service and Binomo adapter

### Deliverables

- normalized candle/tick validation;
- typed-array series store and revisions;
- historical cache, newest-N query, de-duplication, gap repair, and retention;
- building/finalized candle state machine;
- provider-declared timeframe/alignment/derivation support;
- bounded live tick buffers;
- feed/subscription multiplexing across chart slots;
- provider-neutral series acquisition/subscription APIs usable by both chart and indicator consumers;
- canonical sharing/deduplication of compatible upstream series/subscriptions while keeping consumer state isolated;
- deterministic snapshot + building-bar replacement + finalized-bar append delta model;
- Binomo history and live adapter;
- Binomo-specific history chunk/paging, retry/rate-limit interpretation, and closing-time-to-opening-time normalization inside the Binomo adapter;
- explicit instrument identity on normalized Binomo live events rather than assuming the stream contains only the visible symbol;
- real Binomo provider transport through the provider runtime/network broker with no dependency on a Binomo browser tab or WebSocket monkey patch;
- reconnect/backoff/heartbeat/resubscription and authentication UX;
- instrument/timeframe selector data.

### Exit criteria

- test profile loads history and updates a building candle;
- reconnect repairs a deliberately created gap;
- duplicate, malformed, out-of-order, and obsolete responses follow deterministic tests;
- TLS validation remains enabled;
- no browser tab/hook is needed;
- chart and indicator consumers can share a canonical upstream series without duplicating provider subscriptions unnecessarily;
- derived timeframe building bars update incrementally using provider-declared alignment metadata;
- Binomo provider code contains no direct klinecharts, indicator-runtime, workspace, SQLite, or general MTF-aggregation dependency.

## Epic 5 — Chart integration (klinecharts)

### Deliverables

- klinecharts v10 integration in `@erc-chart/renderer`;
- data-service to klinecharts data adapter (candle feed, building candle updates);
- presentation modes for candlestick, area, and line (area mode with transparent fill, or a thin presentation extension only if parity requires it);
- axes, grid, live-price marker, status bar through klinecharts API;
- pointer-anchored wheel zoom, horizontal pan, and future space;
- X/Y-axis drag and reset;
- crosshair and OHLC/change hover;
- Jump to Latest;
- resize and device-pixel-ratio handling;
- cancellation/generation handling on series changes;
- klinecharts theme configuration matching ERC-chart dark theme;
- renderer-side adapter for klinecharts technical-indicator configuration events so parameter/style edits can be normalized into ERC-chart indicator-instance configuration.

### Exit criteria

- behavioral tests match the confirmed reference interactions;
- obsolete symbol/timeframe responses never appear;
- synthetic four-chart workload meets the provisional frame target or produces an approved replacement ADR;
- klinecharts version is pinned and validated against 100,000-candle dataset;
- klinecharts settings edits do not remain ephemeral chart-only state and can be persisted/restored through ERC-chart configuration.

## Epic 6 — klinecharts drawing integration

### Deliverables

- klinecharts built-in overlays for trend, horizontal, vertical, and Fibonacci tools;
- thin klinecharts overlay extensions using `rect` and `text` figures for rectangle and free-text tools;
- no custom chart engine, coordinate renderer, or MVP undo/redo stack;
- drawing style/theme alignment with ERC-chart design;
- delete and style editing through klinecharts API;
- per-chart isolation and cleanup on chart/tab close;
- session-only lifecycle: drawings are not persisted in workspace schema v1.

### Exit criteria

- each tool has creation/edit/delete tests through klinecharts APIs and the thin rectangle/text extensions;
- pan/zoom preserves drawing anchoring (klinecharts native behavior);
- restart proves drawings are intentionally absent while the workspace restores.

## Epic 7 — Indicator SDK and runtime

### Deliverables

- TypeScript/JavaScript SDK and examples;
- clean authoring surface with no public `ctx` or runtime-context object exposure;
- direct canonical series aliases such as `open`, `high`, `low`, `close`, `volume`, `hl2`, `hlc3`, and `ohlc4`;
- `ta.*` technical-analysis helper family with concise positional overloads and object/named-parameter forms;
- default source/timeframe rules (`close` and active chart timeframe unless function semantics state otherwise);
- canonical TA signature/metadata registry where practical so TypeScript overloads, runtime normalization, history requirements, and docs stay synchronized;
- internal normalization of every `ta.*` invocation into a provider-neutral dependency/request representation;
- independent, incremental, silent data handling for each distinct `ta.*` dependency;
- ERC-chart-owned stateful TA kernels/semantics with O(1) steady-state SMA, EMA, RSI, ATR, and crossover updates plus amortized O(1) highest/lowest updates;
- committed-versus-provisional rolling state so replacing a building candle cannot compound transient values;
- history/warm-up requirement discovery per TA function, including composed/nested requirements;
- provider-native MTF resolution and safely derived MTF fallback using provider-declared alignment metadata;
- no visible-chart timeframe side effect when an indicator requests another timeframe;
- compatible upstream series/subscription deduplication through the data service;
- configuration/input/output/plot declarations;
- explicit distinction between calculation-affecting inputs and presentation-only style settings;
- normalized `IndicatorInstanceConfig` runtime model separate from immutable plugin definition metadata;
- klinecharts settings synchronization: calculation changes increment configuration generation, style-only changes avoid unnecessary recalculation/data reload;
- ERC-chart-owned settings Save/apply transaction using verified klinecharts override APIs without assuming a generic settings-committed callback;
- pinned klinecharts 10.0.3 result compatibility adapter with layout validation, timestamp/index correlation, readiness handling, and stale generation/revision rejection;
- bounded normalized indicator-result tail with O(1) latest and O(requested count) last-N access for signal processing;
- workspace persistence/restore of normalized indicator inputs and presentation settings, including changes originating from klinecharts UI;
- history, tick, bar, and disposal lifecycle;
- one Node-disabled Web Worker per active instance;
- typed-array snapshot plus incremental deltas;
- separate tracking of source-data revision and indicator-configuration generation;
- stale result rejection after data, provider, instrument, timeframe, dependency, or configuration changes;
- five-indicator chart limit;
- MTF access;
- explicit cross-indicator bindings and dependency DAG;
- line, hline, histogram, band/fill, shape, line segment, box, and text plots;
- generation/revision rejection, budgets, quotas, termination, and bounded restart;
- inert `SignalCandidate` contract.

### Exit criteria

- contract fixture plugins pass;
- missing/circular dependencies are rejected before calculation;
- a hung worker is terminated without affecting another indicator/chart;
- stale output cannot render after a config/data generation change;
- no signal broadcast or consumer UI exists;
- `ta.rsi(14)` resolves to current timeframe + `close`;
- `ta.rsi(14, open)` resolves to current timeframe + `open`;
- `ta.rsi(14, "1h")` resolves to `1h` + `close` without changing the chart timeframe;
- object-form and equivalent positional overloads normalize to equivalent semantics;
- equivalent TA dependencies share upstream data acquisition where safe;
- different timeframe dependencies can load/fail/update independently;
- live updates use bounded deltas rather than retransmitting/recalculating complete history when unnecessary;
- steady-state complexity tests prove the required O(1)/amortized O(1) TA bounds; initialization, reconfiguration, and corrected-history exceptions are measured separately;
- repeated building-candle replacement cannot mutate committed rolling state more than once;
- unsupported MTF requests fail through a stable provider-neutral error;
- changing an RSI length through klinecharts settings invalidates old-generation calculation output;
- changing only an indicator line color does not trigger provider history reload or TA recalculation;
- workspace save/restore preserves settings edited through klinecharts UI;
- plugin code cannot access internal context, klinecharts instances, Electron/Node, provider adapters, storage, credentials, or transport internals.
- the klinecharts result adapter rejects an unknown layout and cannot publish stale revision/configuration output;
- latest and last-N result readers are bounded, preserve finalized/provisional semantics, and never scan full candle history during an ordinary signal evaluation.

### Jira traceability

| Requirement group                                                                   | Jira implementation work |
| ----------------------------------------------------------------------------------- | ------------------------ |
| Public declarations, normalized calculation/style settings, and settings Save/apply | `ECDD-137`               |
| Building/finalized lifecycle and committed/provisional state                        | `ECDD-138`               |
| Typed-array snapshots, bounded deltas, and incremental TA state                     | `ECDD-140`               |
| Provider-authoritative multi-timeframe dependencies                                 | `ECDD-142`               |
| Explicit cross-indicator identity and DAG validation                                | `ECDD-143`, `ECDD-149`   |
| O(1)/amortized O(1) performance, budgets, revisions, and stale results              | `ECDD-145`, `ECDD-148`   |
| Bounded latest/last-N reads and `SignalCandidate` semantics                         | `ECDD-146`               |
| klinecharts result-layout/settings compatibility fixtures                           | `ECDD-147`               |

`ECDD-208` records the documentation reconciliation. Completion of that task does not complete the implementation tasks above.

## Epic 8 — Workspace integration and UX hardening

### Deliverables

- end-to-end provider profile flow;
- symbol/timeframe/chart-type controls;
- plugin manager and Developer Mode warning;
- indicator selection/configuration/panel controls;
- unified indicator configuration flow so ERC-chart controls, klinecharts native settings, workspace restore, and plugin defaults converge on one validated instance model;
- clear connection/stale/auth/error states;
- last-workspace autosave/restore;
- keyboard/focus/accessibility pass for non-canvas controls;
- first-run and empty-state guidance for basic users.

### Exit criteria

- a new user can install, connect, open four charts, add indicators, draw, restart, and restore the workspace without developer tools;
- secrets never reappear in normal UI after save;
- errors contain recovery actions;
- indicator input/style edits survive restart regardless of whether the edit originated in ERC-chart UI or the klinecharts indicator settings UI.

## Epic 9 — Release hardening

### Deliverables

- full stress, fault, security, and multi-instance tests;
- Windows 10/11 x64 installer matrix;
- dependency and license inventory;
- code-signing integration when certificate is available;
- local support diagnostics review;
- migration/upgrade rehearsal;
- release checklist and known limitations.

### Exit criteria

- all MVP release gates in the architecture specification pass;
- no high/critical unresolved security issue;
- performance passes on the agreed minimum PC;
- setup/uninstall and upgrade preserve intended user data;
- the release clearly identifies post-MVP exclusions.

## Post-MVP Epic 10 — Signal broadcasting and consumer workflows

- implement the typed, versioned `SignalCandidate` publication and consumer
  subscription contracts (detailed tasks CTP-130–133);
- preserve Signal direction, source, indicator instance, instrument,
  timeframe, timestamp and custom metadata where the new contracts permit;
- implement filtering, batching, cooldowns, routing, deduplication and
  idempotency;
- distinguish provisional/building-bar signals from finalized signals and
  define correction/retraction behavior;
- add bounded queues, backpressure, consumer isolation, retry/dead-letter,
  audit and privacy controls;
- add signal history/markers and chart-linked navigation.

Acceptance: duplicate, late, out-of-order and corrected events are deterministic;
one failed consumer cannot block the indicator runtime or other consumers;
all retained events have bounded retention and redacted diagnostics.

## Post-MVP Epic 11 — Replay and backtesting feature parity

- deterministic replay clock and independent replay session using the existing
  Data Service and Indicator Runtime;
- play, pause, step, seek, speed, reset, cursor, chart highlighting and replay
  trade/signal navigation;
- live-like indicator execution with confirmed/provisional and confirmed vs
  rolling MTF semantics, no-lookahead and correct dependency cache invalidation;
- backtest configuration: instrument/range/timeframe, indicator overrides,
  calculation timeframe, hedge/both-direction mode, finalized-candle cutoff,
  flat-candle policy and result filters;
- conventional order-fill simulation and fixed-expiry/binary-contract
  settlement as separate product-specific models;
- worker/utility-process execution, progress, cancellation, deterministic
  restart, bounded payloads and result persistence;
- signal-flow diagnostics, accepted/skipped/deduplicated reasons, trade/result
  tables and chart navigation;
- equity/balance curve, win/loss/neutral counts, net P&L, payout/fees, drawdown
  and stake-sequence statistics.

Detailed tasks: CTP-050–059. Acceptance requires deterministic golden fixtures,
lookahead counterexamples, run reproducibility, failure/cancellation tests and
large-history memory measurements.

## Post-MVP Epic 12 — Risk, authorized execution and trade analysis

- provider-independent trading domain, accounts, instruments, contract terms,
  trade intents, orders, fills, positions and settlement contracts;
- mandatory Risk Engine, account/exposure/drawdown limits, stale-data gates,
  kill switches and operator confirmations;
- Execution SDK/router, idempotent order lifecycle, `UNKNOWN` state handling,
  broker reconciliation and one documented, explicitly permitted broker
  adapter;
- paper broker and simulated accounts before any real-money integration;
- trade result monitoring, history import, normalization, grouping, portfolio
  projections and reconciled P&L;
- fixed-expiry stake modes (Original, Loss Martingale, Win Martingale and
  combined Win/Loss recovery), progression persistence and sequence analysis
  as simulation policies, not a bypass for live risk controls.

Detailed tasks: CTP-040–043, CTP-060–062, CTP-080–104 and CTP-134–143.

**Explicit exclusion:** do not port Signal's `DOMManager`, browser WebSocket
interception, browser cookies, undocumented/private endpoints or userscript
auto-clicking. Binomo automated execution remains excluded unless current
written provider authorization and an independent legal/compliance review
explicitly permit it. Use only official APIs whose terms allow the intended
use.

## Post-MVP Epic 13 — Full indicator, TA and authoring parity

- verify the 8 Signal built-ins against the 8 existing ERC definitions; avoid
  duplicate implementations and record any mathematical/UI differences;
- independently reimplement and verify each approved Signal plugin indicator's
  required domain behaviour through the current ERC plugin/Indicator SDK and
  klinecharts adapter;
- derive requirements and deterministic fixtures from the four Signal Pine
  reference scripts, then write new TypeScript Indicator SDK implementations;
  do not copy Pine source, embed a Pine interpreter, or add a second runtime;
- complete the approved TA behavioural coverage catalogue through ERC-native
  semantics, retaining ERC's
  existing incremental moving-average family, ATR, DMI, RSI, highest/lowest
  and crossover kernels; add only proven missing semantics (including MACD,
  Bollinger, Stochastic, True Range, ADX result compatibility, linreg, stdev,
  rolling sum, source and normalize);
- complete series/state/history/offset/nz, math, MTF security/timeframe,
  signal and plot authoring contracts with bounded host operations;
- map Signal line, hline, histogram, bands/fill, shapes, text, box/segment,
  background/grid semantics onto klinecharts indicators/overlays and the
  existing typed plot protocol;
- implement indicator search/selection, category, duplicate instances,
  config/style editing, panel controls, enable/disable, defaults, presets and
  explicitly versioned ERC-native JSON import/export;
- establish golden parity fixtures for formula seeding/warm-up, inputs,
  defaults, outputs, colors, plot positions, signals, confirmed/provisional
  behavior, MTF and lifecycle cleanup.

Detailed tasks: CTP-027–029 and CTP-074–079. The complete inventory is in the
Reference Feature Catalogue and the CTP program backlog.

## Post-MVP Epic 14 — Optimizer and reproducible research

- derive seed/profile user-workflow requirements from Signal and define a new
  versioned ERC-native schema, validation, and preset workflow;
- implement grid, matrix, staged and multi-indicator/multi-timeframe search;
- support batch OHLC datasets and chronological day/month/custom splits;
- add diagnostics, candidate comparisons, acceptance/rejection, out-of-sample
  evaluation and walk-forward/overfitting controls;
- persist run provenance and export/import JSON, CSV and HTML reports that can
  restore the supported indicator/workspace configuration.

Detailed tasks: CTP-150–156.

## Post-MVP Epic 15 — Persistence and portable data workflows

- reimplement approved user-visible persistence workflows using the current
  versioned SQLite/`node:sqlite` WAL storage implementation; convert legacy
  user data only through a separately approved, validated import process;
- persist drawings/overlays, chart layouts, indicator configuration,
  replay/backtest settings, optimizer seeds, presets and result metadata;
- add streaming/chunked CSV/JSON OHLC/trade-history import and data validation;
- add export for candles, signals, trade history, P&L, replay/backtest and
  optimizer results;
- if the product owner approves legacy user-data import, provide a one-way
  validated data conversion with preview, mapping report and rollback-safe
  apply; do not provide old Signal runtime/API/plugin compatibility.

Detailed tasks: CTP-160–164.

## Post-MVP Epic 16 — Desktop memory/performance safety

- define measured CPU/memory budgets for renderer, chart series, indicator
  workers, plugin workers and replay/backtest/optimizer jobs;
- bound job queues and concurrency, transfer/reuse typed arrays, avoid repeated
  full-history copies, add cancellation/disposal and cache eviction;
- measure 4 chart slots × 5 indicators with large histories, live updates and
  repeated job start/cancel/restart;
- add soak tests, memory pressure telemetry, job admission control and graceful
  degradation; a crashed worker must not close unrelated charts.

Detailed tasks: CTP-170–175.

## Post-MVP Epic 17 — Library adoption and dependency governance

- reuse current klinecharts, Indicator SDK, React, Ajv, Electron utilityProcess,
  Web Worker and `node:sqlite`; do not install equivalent duplicate platforms;
- assess klinecharts upgrade from installed 10.0.3 to 10.1.1 against existing
  chart/indicator/overlay regression tests before changing the lockfile;
- evaluate TanStack Table v9 + Virtual for large result/history tables;
- adopt decimal.js for exact financial-domain arithmetic after fixing rounding
  and currency policies; PapaParse for CSV boundaries; fast-check as a
  development-only property-testing tool;
- consider Radix UI primitives incrementally for accessibility-sensitive
  controls; use trading-signals only as an optional independent TA test oracle;
- benchmark uPlot only for dense secondary time-series if existing chart
  rendering is a measured bottleneck; do not add a second primary price chart;
- reject stale/overlapping TA packages and duplicate Zod/SQLite/worker/chart
  frameworks unless an ADR proves a need.

Detailed tasks: CTP-180–188. Library decisions are candidates; no dependency is
installed until the owning task verifies version, license, advisories,
compatibility and benchmark impact.

## Program completion and traceability

Every relevant user-visible feature in `REFERENCE-FEATURE-CATALOG.md` must have
an explicit preserve/reimplement, improve, replace, exclude, or unresolved
disposition with current-head evidence and acceptance tests. “All Signal
features” refers to approved behaviour and workflows, **not** carrying legacy
source code, APIs, indicator types, runtime, userscript architecture, browser
monkey-patches, insecure endpoint handling, or browser memory model into the
desktop app. Follow the [mandatory pre-implementation guardrails](../governance/pre-implementation-alignment-guardrails.md).
