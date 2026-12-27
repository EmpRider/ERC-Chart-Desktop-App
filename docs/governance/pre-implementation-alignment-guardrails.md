# Pre-Implementation Alignment Guardrails

**Status:** Accepted product-owner direction; mandatory project guardrail  
**Created:** 2026-12-27  
**Audit baseline:** ERC-Chart-Desktop-App `main` at `d8dc0072f629e92b96352d2108f751c2608a0487`; Signal `main` at `a975428ebbd8a183ba890e8944798a713ae0e14d`.  
**Purpose:** Prevent future agents, contributors, backlog tasks, and implementation work from confusing behavioural reference extraction with source-code migration or legacy compatibility.

This document consolidates the pre-implementation cross-repository audit and turns its findings into mandatory rules, evidence requirements, and gates. It does not claim that the listed gaps have already been fixed. Current implementation status must be rechecked at the exact target commit before work begins.

## 1. Product-owner intent — non-negotiable

ERC-Chart Desktop App was started because the Signal browser userscript could not meet the required product/runtime needs, especially resource use and browser-tab stability. Signal was already a mature source of business behaviour, feature requirements, indicators, trading concepts, replay/backtesting semantics, and previously discovered edge cases.

**Signal is a read-only behavioural and requirements reference. It is not the Desktop App's codebase, architecture, implementation foundation, or compatibility target.**

The Desktop App must be designed and implemented as a genuinely new desktop product, with its own architecture, contracts, runtime, UI, data ownership, process boundaries, testing, and performance model.

The project must preserve required and approved user-visible capabilities and business semantics—not preserve Signal's implementation choices. The objective is to fix known shortcomings, improve performance and reliability, and avoid repeating discovered bugs across charting, market data, indicators, login/authentication, replay, backtesting, persistence, and other product areas.

### 1.1 Allowed use of Signal

Signal may be inspected read-only to:

- discover and document user-visible features and workflows;
- understand domain rules, formulas, signal timing, candle/timeframe semantics, replay and backtest outcomes;
- identify edge cases, bugs, limitations, security risks, and performance problems;
- derive sanitized deterministic input/output fixtures and black-box behavioural tests;
- investigate external protocol/message shapes where lawful and appropriate;
- classify a capability as preserve, improve, replace, or exclude;
- compare the new ERC implementation's externally observable behaviour against approved requirements.

### 1.2 Prohibited assumptions and work

Unless the product owner explicitly approves a specific exception in a new decision record, agents and contributors MUST NOT:

- copy, port, transplant, wrap, embed, or adapt Signal source modules/classes into Desktop App packages;
- treat Signal's internal architecture, module boundaries, runtime, chart engine, candle store, TA engine, storage, UI, workers, or execution internals as design templates that ERC must preserve;
- maintain legacy Signal indicator types, old indicator authoring APIs, runtime contracts, plugin formats, or backwards compatibility solely because Signal had them;
- describe the work as a Signal code migration, port, or compatibility project;
- infer that every Signal feature must be recreated unchanged or in the MVP;
- import undocumented/private browser endpoints, DOM automation, browser WebSocket interception, cookie scraping, or unsafe credential handling;
- treat a historical feature inventory, old commit, old Jira snapshot, or previous agent summary as current source-of-truth evidence.

A new implementation may independently arrive at similar algorithms or domain rules when required. Similarity of behaviour is expected; copying source implementation is not. Any proposed third-party/library reuse must be evaluated independently against current ERC contracts, licence, maintenance, security, performance, and user-approved architecture. That is not permission to reuse Signal source.

### 1.3 Vocabulary

Use these terms consistently:

| Term | Meaning |
| --- | --- |
| Behavioural parity | Matching an approved externally observable rule, workflow, or outcome using ERC-native implementation. |
| Domain-requirement extraction | Deriving a clear requirement from observed behaviour, source evidence, tests, or user confirmation. |
| Reimplementation | Designing and writing new ERC-native code against ERC contracts. |
| Intentional improvement | A documented, product-approved difference that fixes a Signal defect, security issue, performance weakness, or unsuitable design. |
| Replacement | Providing the required outcome through a different library, architecture, workflow, or domain model. |
| Exclusion | Explicitly deciding that a Signal capability is not part of ERC scope, with rationale. |
| Legacy compatibility | Supporting an old Signal API, runtime, package format, or implementation contract. This is **not required** by default. |
| Data/config import | A separately approved, validated conversion of user-owned data/settings. It must not reintroduce old runtime or API compatibility. |

Avoid ambiguous words such as `migrate`, `port`, `reuse Signal`, or `Signal-compatible` in active requirements unless the sentence explicitly defines a data-only conversion or a behavioural comparison. Prefer the vocabulary above.

## 2. Authority and conflict resolution

When this document, ADRs, backlog tasks, historical records, agent notes, or generated summaries appear to disagree:

1. Explicit, current product-owner decisions and requirements are authoritative.
2. Accepted ADRs and later product-owner-approved amendments define architecture.
3. This guardrail defines the Signal-reference boundary and pre-implementation alignment process.
4. Current product/architecture/SDK contracts define implementation details within those boundaries.
5. Current backlog tasks define delivery sequencing only; they cannot silently redefine product intent.
6. Feature catalogues and Signal source snapshots are evidence for behavioural comparison only.
7. Dated history, old traceability snapshots, local agent notes, and generated summaries are not current implementation status.

An agent MUST stop and ask for clarification when a proposed task would change a product-owner-confirmed behaviour, introduce legacy compatibility, change a cross-module ownership boundary, or conflict with an accepted decision. Do not resolve such conflicts by choosing whichever document is easiest to implement.

## 3. Required Signal-to-ERC feature disposition

Every discovered Signal capability that is relevant to the product must have a traceability row before implementation is declared complete. Each row must include:

- stable feature/requirement ID and user-visible outcome;
- Signal evidence: exact repository commit, path, relevant function/section, and confidence;
- whether the behaviour is directly observed, inferred from source, covered by tests, or confirmed by the product owner;
- current ERC owner/package/contract and exact code/test evidence (or explicitly state none);
- disposition: **preserve/reimplement**, **improve**, **replace**, **exclude**, or **unresolved**;
- explicit intentional differences and why they are better/required;
- deterministic acceptance fixtures/tests and edge cases;
- backlog/Jira link and current status checked at the target commit.

Do not use a generic `migrated` status. Do not mark a feature complete merely because a similarly named package, API, UI screen, or generic engine exists.

### 3.1 Classification rules

- **Preserve/reimplement:** Required behaviour is retained using new ERC-native code and contracts.
- **Improve:** Existing behaviour is retained with a documented fix/improvement and tests for both the old failure and intended new result.
- **Replace:** The same user need is met by a different design/library/domain model; record why and how acceptance is tested.
- **Exclude:** The capability is intentionally out of scope or unsafe/unpermitted; record the reason and ensure no partial misleading UI/API remains.
- **Unresolved:** Evidence or product intent is insufficient; do not implement assumptions as facts.

The eight Signal built-in indicators, 21 plugin indicators, TA functions, plotting, MTF, signal generation, replay, fixed-expiry simulation, stake logic, optimizer, persistence, login/provider flows, and chart interactions must each be classified at feature level. Do not assume all are MVP features.

## 4. Audit findings that must not recur

The 2026-12-27 read-only audit identified the following concrete documentation, validation, and implementation-status risks. The conflicting active-document wording listed below describes the audit baseline before this guardrail branch's corrections; those corrections are being applied in this documentation change and must remain intact when the branch is reviewed or merged.

### 4.1 Conflicting migration language in active documents

The ADR-001 direction is correct, but active backlog wording contradicts or weakens it:

- MVP backlog title and opening scope described a “Signal Feature Migration” and said Signal features were to be “migrated”.
- CTP-02 was titled “Signal compatibility and selective migration assessment”.
- CTP-005 asked for “reuse candidates from Signal”.
- CTP-025 said to “Port approved pure-domain components”.
- CTP-027 offered `migrate` as a feature disposition.
- CTP-074 described a “compatibility surface for Signal authoring”.
- CTP-076 said “Migrate and verify all 21 Signal plugin indicator definitions”.
- Several CTP replay/backtest tasks described behaviour as “Signal-compatible” or “migrated”.

These are terminology/scope defects, not proof that the whole architecture is wrong. The companion backlog edits in this change replace these active phrasings with requirement extraction, independent ERC-native reimplementation, behavioural parity, and explicitly bounded data-only conversion where separately approved. Keep those corrections intact in future refinements. No task may authorize source copying or legacy compatibility.

### 4.2 Signal inventory is behind current Signal HEAD

The feature catalogue and some backlog notes were based on Signal commit `c2390644d943335a83c3efbdb7d9a64237534e21`, while the audited Signal `main` was `a975428ebbd8a183ba890e8944798a713ae0e14d`. The later commits include changes touching signal collection and chart plotting, among other files.

Therefore:

- the old inventory remains a dated evidence snapshot, not a current complete inventory;
- revalidate it against the exact Signal HEAD before using it for new feature scope;
- record the exact inspected commit in every new audit;
- do not silently overwrite historical evidence or claim runtime behaviour from static inspection alone.

### 4.3 Historical traceability snapshots are stale

The dated 2026-12-10 ECDD-281–287 matrix was explicitly tied to older ERC commits and must not be treated as current main status. The audit found examples where it reported missing replay/backtesting or TA golden fixtures even though later code had introduced a replay package, backtest function, and golden TA tests.

Historical matrices must remain labelled historical. Create a fresh exact-head matrix before relying on feature status. Every status needs current source and test evidence; a historical `MISSING` or `PARTIAL` is not automatically still true.

### 4.4 Binary fixed-expiry backtesting is not conventional trade backtesting

Signal's binary fixed-expiry example uses a signal after a candle closes, entry at the next candle open, exit at that candle close, one-candle expiry, and win/loss/neutral payout semantics (the inspected default payout was 82%).

The current ERC `packages/replay/src/backtest.ts` conventional model was observed to enter at signal-candle close and exit on opposite signal or data end, with long/short positions and fee/slippage options.

These are different product models. A generic backtest engine being present does not establish fixed-expiry parity. Keep conventional OHLC/tick trading simulation and fixed-expiry/binary contract simulation as separately specified/tested models. Do not silently change one to mimic the other.

The 82% figure is an observed Signal default, not a universal product requirement. Make payout configurable and use only product-owner-confirmed defaults.

### 4.5 Current SDK example tests are misnamed and not in standard gates

`packages/indicator-examples` is described by its manifest and CONTEXT as current public-SDK-only example plugins. However:

- root script `test:legacy-indicators` runs its tests;
- `packages/indicator-examples/CONTEXT.md` repeats that legacy name;
- the script is not included in root `test:unit`;
- the inspected delivery-gates and release workflows do not invoke it directly.

This is a misleading name and a CI coverage gap. The appropriate future correction is to rename it to a current name such as `test:indicator-examples`, update all references, and include it in the standard unit/delivery/release verification path. This audit documents the required correction; it does not claim that the script or CI has already been changed.

### 4.6 Binomo provider build text misstates implementation lineage

`tools/build-binomo-provider.mjs` described the new provider as “migrated from the Signal userscript to the public ERC Chart Provider SDK”. The inspected provider is an ERC SDK implementation. Its description should state that it is a new ERC-native provider informed by read-only protocol/behaviour research, not a migrated userscript.

This wording is evidence of terminology drift, not proof that the provider source was copied.

### 4.7 Performance architecture and performance acceptance are different

The Desktop repository contains meaningful performance foundations and component benchmarks, including multi-chart/large-history indicator workload tests. This does not prove full application acceptance.

The product-level stress workload remains:

- one window with four visible charts;
- 100,000 candles per chart;
- five active indicators per chart;
- live ticks and a building candle;
- continuous crosshair movement, pan, and zoom;
- periodic workspace/cache writes;
- two concurrent application instances as a separate scenario.

Required measurements include frame-time percentiles/FPS, tick-to-paint latency, history-load time, per-indicator calculation time, CPU, process memory, and queue depth, measured on the approved minimum PC. The exact minimum PC and acceptance thresholds must be agreed. Do not claim performance acceptance from architecture, synthetic component benchmarks, or unmeasured assumptions.

### 4.8 Exit Plan foundations are not implemented yet

The audit found no complete Exit Plan plugin/runtime, weighted consolidation reducer, virtual trade lifecycle, or recovery-voting implementation. A signal router/publication path is not the same thing as a weighted consolidation engine.

Observed gaps include:

- Provider SDK tick callback exists, but the Desktop live subscription's `onTicks` callback is currently a no-op;
- the host-to-Core real-time tick bridge is incomplete;
- the existing signal router handles publication/fan-out/reliability, not weighted voting;
- the current plugin kind model has provider and indicator, not Exit Plan;
- Primary Indicator replacement/ownership rules are not represented as a complete implementation;
- virtual trade lifecycle ownership independent of Indicator disposal is missing;
- recovery signals are not yet integrated into weighted consolidation.

Do not start UI-only Exit Plan implementation while these runtime/contract foundations remain undefined or missing.

## 5. Product-owner-confirmed Exit Plan requirements

The following are product decisions already confirmed in prior discussions. They are requirements for the new ERC implementation, not features to copy from Signal.

### 5.1 Signal and Indicator lifecycle

- Indicators generate actionable signals only after candle finalization. For a one-minute example, the finalized signal is emitted at the next candle boundary.
- All sources use one shared signal ingress/publication path, followed by consolidation/voting and WebSocket broadcast.
- Multiple Indicator instances on the same chart producing signals for the same finalized candle are independent signals, not duplicates.
- Signal uniqueness is scoped to Indicator instance plus candle/timeframe identity.
- Each Indicator instance has an isolated Exit Plan virtual scope/state.
- Exit Plan-generated recovery signals enter the same consolidation/voting path with explicit provenance and configurable weight/power.
- Signal provenance must distinguish Indicator-generated signals, Exit Plan-generated recovery signals, and future manual sources.
- Virtual outcomes are separate from actual execution outcomes. The core does not own or infer which actual trades an external execution tool placed.

### 5.2 Exit Plan ownership and removal

- One Exit Plan may be selected per Indicator instance for the current scope; multiple Exit Plans per Indicator are deferred.
- Exit Plan selection is optional and defaults disabled.
- Only signal-generating Indicators should be prompted to select an Exit Plan; display-only Indicators must not show that prompt.
- Disabling/removing an Indicator's Exit Plan affects future signals only. Active virtual trades and their recovery lifecycle continue.
- Removing an Indicator must not disable or erase its already-active virtual trades.
- Primary Indicator removal requires a replacement-selection prompt listing other Indicators on the chart plus Cancel. Selecting a replacement makes it Primary before the old Primary is removed; Cancel aborts removal.

### 5.3 Provider binding and price/outcome semantics

- Exit Plan provider binding supports explicit provider plugin IDs, `All` (all currently installed and future providers), and `None`.
- Do not introduce Spot/Futures/Binary capability matching into this selection model. Provider adapters normalize requested timeframe candles and real-time price/tick updates.
- Virtual entry price is a global Exit Plan setting; default is next candle open.
- TP/SL first-hit resolution uses the provider's real-time tick/price update order. Do not invent an OHLC single-tick ordering when both levels appear touched in one candle.
- Exit Plan virtual trades are drawn on the chart. Signal UI shows Indicator, signal, time, and result.

### 5.4 Architecture implications

- Exit Plan needs its own plugin kind/contract/runtime and lifecycle owner.
- Active virtual trade state must outlive Indicator worker/context disposal and chart indicator removal according to its configured lifecycle.
- Tick updates must travel from provider adapter through Data Service/host bridge to the virtual trade monitor with ordering and source timestamps preserved.
- Consolidation must be a distinct component from signal publication/broadcast.
- Weighted voting must define weights, thresholds, tie/no-vote handling, deduplication scope, provenance, recovery signal eligibility, and deterministic tests before implementation.
- Recovery sequence state must be isolated per Indicator instance and must not be confused with actual broker execution state.

## 6. Backlog wording and acceptance rules

Active backlog items must describe ERC-native outcomes, not Signal source migration. Apply these interpretations when refining existing task IDs:

| Existing item | Required interpretation / wording |
| --- | --- |
| CTP-02 | Signal behavioural inventory and domain-requirement assessment; read-only. |
| CTP-005 | Compare independently designed ERC solutions against approved requirements; Signal source reuse is not an option. |
| CTP-020 | Read-only Signal feature/source inventory with exact commit and evidence confidence. |
| CTP-021 | Specify and test time/MTF semantics in ERC contracts; do not transplant ExecutionSession/MTFResolver. |
| CTP-022/023 | Extract fixed-expiry outcome and stake/recovery domain rules into requirements and fixtures. |
| CTP-024 | Evaluate replay/optimizer behaviours and derive ERC-native designs; no Signal implementation reuse. |
| CTP-025 | Reimplement approved domain behaviours in native TypeScript ERC packages from specifications and fixtures; no source porting. |
| CTP-027 | Feature traceability disposition is preserve/reimplement, improve, replace, exclude, unresolved; never `migrate`. |
| CTP-028/029 | Build sanitized deterministic fixtures and ERC-native indicator definitions; no Pine interpreter or old authoring runtime. |
| CTP-054/055/057 | Keep fixed-expiry and conventional simulation separate; use behaviour fixtures and explicit intentional differences. |
| CTP-074–079 | Implement required indicator authoring/TA/plot behaviours through the current ERC SDK; do not provide Signal API compatibility. |
| CTP-076 | Reimplement each approved plugin indicator's domain behaviour using ERC SDK v2; do not migrate source definitions. |

A task that requires an intentional deviation from these rules must link a product-owner-approved amendment. An agent cannot grant itself that exception.

## 7. Pre-implementation gate — mandatory checklist

No new feature implementation that depends on Signal-derived behaviour or touches these shared foundations may begin until the task owner has checked the relevant items below.

### Gate A — Intent and scope

- [ ] Read this document, ADR-001, the relevant current contracts, and the nearest CONTEXT.md.
- [ ] State the user-visible requirement without naming a Signal class or copying its implementation.
- [ ] Identify whether the feature is MVP, post-MVP, or a new approved scope item.
- [ ] Confirm preserve/reimplement, improve, replace, exclude, or unresolved disposition.
- [ ] Resolve conflicts with product-owner decisions before coding.

### Gate B — Evidence freshness

- [ ] Record exact ERC target branch/commit and exact Signal commit inspected.
- [ ] Revalidate old catalogues/snapshots against current source; label old evidence historical.
- [ ] Separate source-inspected, test-observed, runtime-observed, and product-owner-confirmed facts.
- [ ] Record source paths and deterministic fixtures without copying source code.
- [ ] Identify known Signal defects, unsafe practices, and performance limits that must not recur.

### Gate C — Design and contracts

- [ ] Design the feature around existing ERC ownership boundaries and public contracts.
- [ ] Identify data ownership, lifecycle owner, process/worker boundaries, error handling, and resource budgets.
- [ ] Define intentional differences and why they improve correctness/security/performance.
- [ ] Define compatibility requirements only where the product owner explicitly approved them; data import is separate from runtime compatibility.
- [ ] Update ADR/specification/backlog before coding if architecture or cross-package contracts change.

### Gate D — Verification

- [ ] Add deterministic unit/contract/integration tests for expected behaviour and edge cases.
- [ ] Add regression tests for known Signal failure modes where relevant.
- [ ] Verify no duplicate suppression across independent Indicator instances.
- [ ] Verify removal/reconfigure/worker crash does not destroy independently owned active state.
- [ ] Verify performance/resource bounds with measurable thresholds, not only functional correctness.
- [ ] Include new tests in standard local and CI/release gates.

### Gate E — Independent review and closeout

- [ ] Independent reviewer checks requirements, architecture boundaries, implementation, tests, and unintended legacy coupling.
- [ ] Search changed code/docs for forbidden migration/compatibility assumptions.
- [ ] Update feature traceability with exact current code/test evidence.
- [ ] Record exact commands and PASS/FAIL/NOT RUN; never claim unrun tests passed.
- [ ] Do not mark complete while any unresolved requirement or release gate is silently waived.

## 8. Required review questions for every relevant PR

Reviewers and agents must answer:

1. Does this implement a user-visible/domain requirement, or merely reproduce a Signal internal abstraction?
2. Is any Signal source, class, runtime, API, package format, or architecture being copied or preserved without approval?
3. Have known Signal defects, unsafe patterns, or performance weaknesses been avoided?
4. Are intentional behaviour differences documented and tested?
5. Is the correct ERC component the owner of the state and lifecycle?
6. Are independent Indicator instances, signals, and virtual trade scopes isolated correctly?
7. Do tests prove actual behaviour rather than only type existence or package presence?
8. Are current-head evidence and CI coverage complete?
9. Does the change preserve provider/indicator/renderer/core independence and public SDK boundaries?
10. Is the full performance impact measured where relevant?

Any unanswered question that affects correctness or architecture blocks approval.

## 9. Audit status and limitations

This document records a read-only cross-repository audit at the commit baseline stated at the top. It does not assert that:

- every Signal runtime path was executed;
- every feature was dynamically observed;
- all Desktop branches or local uncommitted work were inspected;
- all Jira issues or unmerged work were refreshed;
- any implementation gap in this document has already been fixed;
- performance acceptance has passed;
- new Exit Plan runtime foundations exist.

Before relying on this audit for a later release, refresh exact commit SHAs, inspect current code/tests/CI and open PRs, and update this document's audit baseline and findings. Preserve historical evidence in the repository; do not rewrite old snapshots to pretend they were current at the time.

## 10. Related authoritative documents

- [Repository agent instructions](../../AGENTS.md)
- [Documentation source-of-truth order](../README.md)
- [ADR-001 — Implement ERC-chart from zero](../architecture/decisions.md#adr-001--implement-erc-chart-from-zero)
- [Architecture index](../architecture/README.md)
- [Complete Trading Platform backlog](../roadmap/complete-trading-platform-backlog.md)
- [MVP implementation backlog](../roadmap/mvp-implementation-backlog.md)
- [Reference feature catalogue](../product/reference-feature-catalog.md)
- [Verification and release gates](../quality/verification-release-roadmap.md)
- Canonical Exit Plan architecture discovery record maintained separately in the ChatGPT Library at `/ERC-Chart-Desktop-App/Exit-Plan-Architecture-Discovery.md`; consult that living record when working on Exit Plan. It is not a repository-relative file.
