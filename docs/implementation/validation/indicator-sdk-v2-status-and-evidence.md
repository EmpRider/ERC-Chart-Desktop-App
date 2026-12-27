# Indicator SDK v2 — implementation status and evidence

**Evidence cutoff:** detailed compliance and performance evidence dated 2026-09-19; current-state inventory refreshed through ECDD-264.

**Freshness and scope:** this is a historical consolidation of dated evidence, not a fresh audit of the current branch. The 2026-12-27 pre-implementation audit inspected ERC main at `d8dc0072f629e92b96352d2108f751c2608a0487`; this document's earlier snapshots do not establish current-main status. The ECDD-263 compliance matrix does not prove the later ECDD-264 follow-up. Performance figures are bounded workload measurements, not interactive FPS or whole-application latency. Re-fetch current source and tests before using any status here to scope new work.

## Evidence authority

- Current-state inventory: implementation narrative refreshed through ECDD-264.
- ECDD-263 post-review compliance: latest complete design-to-code matrix in the supplied records, predating and not proving ECDD-264.
- Performance assessment: bounded workload observations with their original limitations.
- The ECDD-241 initial compliance snapshot remains separate in [history](../../history/indicator-sdk-v2/2026-09-19-initial-compliance-snapshot.md).

---

**Original redesign:** ECDD-216 / ECDD-217 and follow-up tasks

**Pine-semantics correction implementation:** ECDD-236 through ECDD-241 under ECDD-135

**Comprehensive-review corrections:** ECDD-242 through ECDD-264 under ECDD-135

**Final compliance refresh:** ECDD-263 under ECDD-135

**Original design:** `docs/history/indicator-sdk-v2/2026-09-09-indicator-sdk-v2-redesign-design.md`

**Correction design:** `docs/history/indicator-sdk-v2/2026-09-15-indicator-sdk-v2-pine-semantics-correction-design.md`

**Correction plan:** `docs/history/indicator-sdk-v2/2026-09-15-indicator-sdk-v2-pine-semantics-correction-implementation-plan.md`

### Current decision

Indicator SDK v2 has one public authoring model: metadata-only
`defineIndicator(...)` followed by Pine-style top-level TypeScript/JavaScript
statements using direct price globals, `bar`, `input.*`, `ta.*`, `plot.*`,
`signal()`, history indexing, and compiler-managed persistent `var` state.

Authors do not create a per-bar runtime callback/context, persistence IDs,
execution-order counters, source-option tables, replay/finalization plumbing,
worker messages, provider subscriptions, or positional drawing reconciliation.
Those mechanics remain in the compiler/SDK/runtime/host layers.

There is no legacy indicator authoring compatibility requirement. The public SDK
root intentionally exposes only the v2 authoring facade and author-relevant
metadata/result types. Internal runtime helpers may continue to exist when the
worker/runtime requires them; they are not compatibility promises.

#### Correction chronology

The September 14 Phase 16 acceptance was valid evidence for the implementation
that existed at that time, but it is **not** the final acceptance evidence for the
Pine-semantics correction discovered on September 15. The correction work keeps
that historical evidence visible while superseding its author-experience claims.

- **ECDD-236** restored metadata-only top-level authoring, direct bar globals,
  concise inputs, source inputs, and compiler lowering.
- **ECDD-237** added compiler-managed scalar recurrence and Pine-style persistent
  `var` state with committed/provisional semantics and bounded collections.
- **ECDD-238** replaced positional dynamic-drawing reconciliation with opaque
  persistent box/segment handles.
- **ECDD-239** rewrote ATR Rope + UT Bot so remaining complexity is indicator
  domain logic rather than ERC runtime plumbing.
- **ECDD-240** removed legacy public authoring compatibility and kept authored
  packages behind the v2 compiler boundary.
- **ECDD-241** produced the first final design-to-code compliance checklist and
  was promoted to the correction epic through PR #188 / squash merge
  `a2247308642c8622d136b248eed68b99ab2f8922`.
- **ECDD-242 through ECDD-260** are governed follow-up tasks created from the
  comprehensive epic review. They close review findings at the compiler, SDK,
  maintained-indicator, performance, and documentation layers rather than
  weakening the approved design or adding compatibility paths.
- **ECDD-261** removed the remaining final-compliance trailing whitespace without
  changing SDK behavior.
- **ECDD-262** preserved series identity through bracket/`.at(1)` history-derived
  locals while retaining ordinary array indexing and the one-argument `.at()`
  lowering contract. PR #195 merged the reviewed fix as
  `237701774ac4d3da31a474fb5294817f205fcd15`.
- **ECDD-263** refreshes final current-state and design-to-code evidence after
  the complete ECDD-242..ECDD-262 correction sequence. It does not introduce an
  API/runtime redesign unless the fresh audit proves a real implementation gap.
- **ECDD-264** closes the post-refresh compiler gap found during epic review by
  rejecting input declarations that can execute through compiler-provable
  repeated callbacks, while preserving shadowed/custom single-execution helpers
  and leaving runtime input identity unchanged.

No correction task rewrites the historical design documents to hide the
chronology. This file describes the current implementation instead.

#### Current correction acceptance evidence — refreshed through ECDD-264

The final audit re-read both approved SDK-v2 designs before assigning compliance
status. The implementation audit found no remaining maintained-source dependency
on the removed public recurrence/source-plumbing APIs and no author-visible
runtime lifecycle/context path.

Fresh ECDD-263 exact-tree verification is recorded in
`INDICATOR-SDK-V2-FINAL-COMPLIANCE-2026-09-19-POST-REVIEW.md`. That matrix is the
current compliance artifact and rechecks the complete code/test/performance
surface after ECDD-262 rather than inheriting ECDD-260 counts.

ECDD-264 is a post-refresh compiler correction discovered during the epic
review. Its exact-head task evidence is recorded in GitHub/Jira. The ECDD-263
compliance artifact remains unchanged as historical verification and does not
claim ECDD-264 test evidence retroactively.

The pinned-toolchain Delivery workflow, Semgrep, CodeRabbit status, exact-head
maintainer review, and applicable manual-review evidence remain delivery gates
for the current task/epic head. Their live results are recorded in GitHub/Jira;
this tracked inventory does not claim evidence from a future check run.

`INDICATOR-SDK-V2-FINAL-COMPLIANCE-2026-09-19.md` is preserved as the checklist
snapshot produced by ECDD-241. Its then-pending CI/delivery rows are historical
task evidence, not the current promotion status. The post-review ECDD-263 matrix
is the current design-to-code evidence; exact-head delivery evidence remains in
the active PR/Jira workflow because a tracked file cannot prove its own future
task/epic merges.

### Current implementation map

| Area                          | Current SDK v2 state                                                                                                                                                                                                                                                                                                                                            | Acceptance requirement                                                                                                                  |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Public authoring surface      | `packages/indicator-sdk/src/index.ts` exposes metadata-only `defineIndicator`, `input`, scalar `ta`, plots/drawing handles, signals, history, constants, whole-indicator controls, and author-relevant types. Runtime instance/snapshot contracts, source tokens, old history helpers, flat TA aliases, and low-level kernels are not public authoring exports. | Public-surface negative type tests must remain green; no compatibility facade may be reintroduced.                                      |
| Script execution model        | `script-transform.mjs` lowers one exported metadata-only declaration plus top-level script statements into the hidden runtime calculation callback. Direct `open/high/low/close/volume/hl2/hlc3/ohlc4` and `bar.index/time/confirmed` are compiler supplied.                                                                                                    | Maintained indicator source must not contain host/runtime context plumbing.                                                             |
| Inputs                        | Input declarations use compiler-generated stable identity. Concise titled overloads and advanced options are supported. Dynamic input multiplicity through loops, recursion, and repeated callbacks fails at build time.                                                                                                                                        | `input.source(close, ...)` must own source selection without author source-token tables/switches.                                       |
| History and scalar recurrence | `close[n]` and derived-value history are compiler-lowered to hidden history state. Ordinary scalar recurrence commits finalized values and rolls building updates back to the same committed predecessor. `history(value, n)` remains an advanced explicit spelling.                                                                                            | Replay, building replacement, finalization, corrected-history reset, and unavailable-history behavior must agree.                       |
| Persistent domain state       | Authored `var` declarations lower to hidden persistent slots with stable declaration/invocation identity, initialize-once semantics, copy-on-write building rollback, finalized commit, rebuild reset, and the existing 4,096 collection-item bound.                                                                                                            | State must exist only for indicator/domain needs; SDK-owned opaque handles must preserve reference identity through state cloning.      |
| Stateful TA                   | Scalar TA kernels remain incremental with committed/provisional state. The authoring compiler canonicalizes ambiguous length-first source overloads such as `ta.ema(20, open)` and `ta.rsi(14, open)` before runtime execution while retaining direct-series provenance for MTF/signal semantics.                                                               | Source-first and approved length-first forms must be execution-equivalent; TA complexity gates remain bounded.                          |
| Plots and shapes              | Compiler-generated plot declarations provide hidden stable output identity. Shape location/text/text-size semantics flow through SDK, contracts, worker results, and renderer mapping.                                                                                                                                                                          | Conditional execution must not depend on unrelated call order.                                                                          |
| Persistent drawings           | `plot.box()` / `plot.segment()` return opaque handles. Creation assigns hidden logical identity once; `.set()` mutates geometry and `.delete()` removes it. Handle identity survives persistent-state cloning, insert/reorder/prune operations, and building rollback.                                                                                          | Keep the 2,000 drawing/change safeguards; do not solve churn by raising limits or exposing drawing IDs.                                 |
| Maintained examples           | `atr-bands.ts` is the compact canonical example. `atr-rope-utbot.ts` uses top-level inputs/globals, compiler-managed `var`, natural TA/history, finalized signals, and zone-owned drawing handles; its remaining state is Rope/UT Bot/POC/follow/MG domain state.                                                                                               | The production-like 10,000-bar POC migration regression must complete within the 2,000 drawing retention/change bounds.                 |
| Provider/MTF source engine    | ECDD-142 supplies provider-aware native/derived timeframe resolution, shared source acquisition, whole-indicator timeframe selection, and per-TA timeframe acquisition/alignment.                                                                                                                                                                               | No finalized lookahead; source leases/subscriptions and fallback remain host-owned.                                                     |
| Synthetic candles             | ECDD-232 keeps standard and Heikin Ashi as distinct source identities. Target timeframe construction occurs before HA transformation; repeated building revisions derive from finalized HA state and bounded-window advancement carries recursive seed/provenance.                                                                                              | Authors do not maintain HA buffers, rollback state, or synthetic provenance.                                                            |
| Signals                       | ECDD-233 commits only finalized events whose compiler-traced chart/TA/MTF dependencies are ready and source-confirmed. Commitment identity follows the confirmed source candle; corrected-history replay replaces stale downstream results.                                                                                                                     | No building-bar commitment, duplicate replay/live events, or lower-timeframe confirmation of an open higher-timeframe source candle.    |
| Cross-indicator dependencies  | ECDD-143/ECDD-149 validate explicit instance/output bindings before activation, reject missing/self/duplicate/circular/invalid bindings, order a runtime-owned DAG deterministically, preindex dependency history, and bound aggregate dependency payload to 400,000 points.                                                                                    | Dependency plumbing and transport keys stay outside normal indicator authoring.                                                         |
| Worker/runtime boundary       | ECDD-140/ECDD-145 retain validated columnar history/rebuild snapshots, bounded candle deltas, generation/revision rejection, quotas, deterministic failure settlement, restart behavior, output caps, and typed validation.                                                                                                                                     | Full-history/rebuild traffic and live deltas must remain bounded and stale work must not mutate current state.                          |
| Renderer orchestration        | Renderer code materializes source/dependency snapshots, keeps live updates incremental, rebuilds when required, rejects stale generations, maps outputs/drawings, and executes the dependency DAG upstream-first.                                                                                                                                               | Four-chart/four-worker acceptance and recovery/resource cleanup remain required.                                                        |
| Documentation                 | `INDICATOR-AUTHORING.md` now documents only metadata-only top-level v2 authoring, direct globals/history, `var`, source inputs, approved TA overloads, persistent drawing handles, source-confirmed signals, MTF, and HA.                                                                                                                                       | Example code in current docs must compile through the production authoring pipeline and must not teach removed author/runtime plumbing. |
| Performance/resource gates    | Existing gates cover large history, provisional/finalized updates, TA complexity, stable and changing drawing workloads, worker materialization, MTF, renderer alignment, 400,000-point dependency payloads, and four-chart orchestration.                                                                                                                      | Final exact-head acceptance must rerun the complete gate plus the 10,000-bar flagship drawing stress before promotion.                  |

### Public/private boundary

The following are normal author concerns:

- indicator metadata;
- input declarations and settings metadata;
- direct current-bar prices and derived values;
- indicator mathematics and helper functions;
- history indexing and genuine persistent domain state;
- TA, plots, drawing handles, and signal conditions;
- requested whole-indicator/per-TA timeframe and candle type.

The following remain platform concerns:

- hidden call-site/persistence identity;
- discovery/replay/building/finalized execution phases;
- committed/provisional snapshots and corrected-history rebuilds;
- source-option tokens and provider acquisition/subscriptions;
- MTF aggregation/alignment and HA recursive transform state;
- worker generations/revisions, quotas, restart/recovery, and transport encoding;
- drawing registries/reconciliation/retention;
- signal event keys, deduplication, source revisions, and provenance;
- dependency graph scheduling and snapshot transport;
- host settings normalization.

If code is necessary only because ERC Chart has those runtime mechanics, it must
not be moved back into maintained indicator source.

### Preserved runtime foundations

The correction intentionally preserves runtime mechanisms that already satisfy
the approved design:

- incremental history/building/finalized execution;
- committed/provisional rollback semantics;
- 100,000-candle/result retention bounds and bounded state/drawings/signals;
- O(1) or amortized-O(1) steady-state TA kernels where applicable;
- provider-aware MTF source sharing/alignment;
- post-timeframe Heikin Ashi transformation and provenance;
- source-confirmed/no-lookahead signals;
- validated dependency DAG/bounded dependency payloads;
- typed worker snapshots/deltas, stale-generation rejection, quotas, and restart;
- renderer recovery and resource cleanup.

These mechanisms may be refactored behind their boundaries when required by the
corrected authoring model; they are not removed merely because authors no longer
see them.

### Correction acceptance checklist

Final SDK-v2 correction acceptance is complete only when fresh exact-head
evidence marks every row below PASS (or records an explicitly approved
exception):

1. one public metadata-only top-level authoring model;
2. direct globals/helpers with compiler-owned hidden identity;
3. static input identity, source inputs, and dynamic-multiplicity rejection;
4. history, scalar recurrence, persistent `var`, rollback, and bounds;
5. approved `ta.*` overloads, replay behavior, MTF provenance, and complexity;
6. opaque persistent drawing handles with stable identity and unchanged bounds;
7. ATR Rope + UT Bot domain-only source and semantic parity;
8. no public legacy authoring compatibility;
9. provider/MTF acquisition and source lifecycle;
10. Heikin Ashi transform order, recursive rollback, and provenance;
11. finalized/source-confirmed signals, replay equivalence, and no-lookahead;
12. dependency DAG validation/order/history/bounds;
13. worker/runtime/renderer validation, quotas, recovery, and cleanup;
14. 100,000-bar/update, 400,000-dependency-point, four-chart/four-worker, MTF,
    drawing, and 10,000-bar flagship performance/resource coverage;
15. maintained examples and current public docs match the corrected surface;
16. current-state documentation supersedes the September 14 author-experience
    acceptance claim without falsifying its historical chronology;
17. repository-wide exact-head correctness/audit/version/format gates pass;
18. task-to-epic and epic-to-main delivery governance is satisfied.

After those checks, the correction task must repeat the design review with these
anti-drift questions: does source match the approved design, expose runtime
details, add ERC architecture to indicator code, weaken Pine-like authoring,
restore compatibility, place abstractions in the wrong layer, preserve
committed/provisional semantics, preserve no-lookahead, preserve MTF/provider and
HA behavior, preserve dependencies, preserve worker/resource bounds, make author
code simpler, and leave the flagship ATR Rope + UT Bot source cleaner rather than
more framework-aware?

### Historical acceptance and release notes

The original redesign sequence (ECDD-218 through ECDD-229 plus ECDD-232,
ECDD-233, ECDD-140, ECDD-145, ECDD-143/ECDD-149) established the runtime/source
foundations listed above. PR #157 / merge `990353bc8ad2022504c367f1baaee52caa4d8c90`
recorded the September 14 Phase 16 acceptance of that then-current model.

PR #161 later promoted that accepted state to `main`, followed by the `1.1.0`
release remediation. Those events remain valid history. They do not override the
September 15 correction design or substitute for the current final
design-to-code and delivery acceptance. ECDD-241's checklist was subsequently
reviewed through the ECDD-242..ECDD-262 correction sequence. ECDD-263 performs
the fresh final compliance refresh before epic-to-`main` promotion is allowed
to proceed.

---

**Date:** 2026-09-19

**Task:** ECDD-263 — SDK v2 refresh final compliance after comprehensive review
corrections

**Task branch:** `task/ECDD-263-final-compliance-refresh`

### Authority and evidence rule

This is the current final compliance artifact after the governed
ECDD-242..ECDD-262 comprehensive-review correction sequence. The original
ECDD-241 checklist in `INDICATOR-SDK-V2-FINAL-COMPLIANCE-2026-09-19.md` remains a
historical snapshot and is intentionally not rewritten.

The requirements below are derived from:

- `docs/history/indicator-sdk-v2/2026-09-09-indicator-sdk-v2-redesign-design.md`;
- `docs/history/indicator-sdk-v2/2026-09-15-indicator-sdk-v2-pine-semantics-correction-design.md`;
- `docs/history/indicator-sdk-v2/2026-09-15-indicator-sdk-v2-pine-semantics-correction-implementation-plan.md`;
- `docs/development/INDICATOR-SDK-V2-CURRENT-STATE.md`;
- current public SDK/compiler/runtime/maintained-indicator source and fresh gates.

Historical intent is not proof. A row is PASS only when current code plus a
fresh verification path covers the requirement. Delivery evidence that can only
exist after a future merge is explicitly external and must be recorded in
GitHub/Jira rather than fabricated in this file.

### Design-to-code acceptance matrix

|   # | Normative requirement                                                                                                                                     | Current implementation evidence                                                                                                                                                                                          | Verification evidence                                                                                                      | Status                    |
| --: | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
|   1 | One public metadata-only top-level SDK v2 authoring model.                                                                                                | `packages/indicator-sdk/src/index.ts` exposes metadata, `input`, scalar `ta`, plots/drawing handles, signals, history, constants and whole-indicator controls; package exports expose only the public root.              | Fresh integration/public-surface negatives plus `npm run build:plugins`.                                                   | PASS                      |
|   2 | Direct price/bar globals and ordinary helpers use compiler-owned hidden identity.                                                                         | Script/callsite/history transforms own generated evaluator bindings and identity; maintained source receives no ERC context parameter.                                                                                   | Fresh top-level/callsite/history compiler coverage in the 303/303 integration run.                                         | PASS                      |
|   3 | Inputs have static identity, source semantics and dynamic-multiplicity rejection.                                                                         | Compiler extracts declarations and source inputs while runtime source tokens remain internal.                                                                                                                            | Fresh input identity/reorder/helper/loop/recursion package coverage in integration.                                        | PASS                      |
|   4 | History, scalar recurrence, persistent `var`, rollback, reset and bounds match Pine-style semantics.                                                      | History lowering keeps bar-derived values series-capable, genuine arrays distinct, scalar/persistent state hidden and bounded. ECDD-262 additionally aligns derived bracket/`.at(1)` classification with lowering arity. | Fresh derived-history, genuine-array and unsupported-`.at()` regressions plus recurrence/persistent-state package tests.   | PASS                      |
|   5 | Approved `ta.*` overloads preserve replay, MTF provenance and bounded complexity.                                                                         | Compiler canonicalizes supported overloads; runtime kernels retain committed/provisional state and provenance.                                                                                                           | Fresh integration overload/provenance coverage; 100,000-update TA complexity gate passed for all required kernels.         | PASS                      |
|   6 | Persistent drawings use opaque handles with stable identity and unchanged 2,000 safeguards.                                                               | `plot.box()`/`plot.segment()` handles own hidden identity; `.set()`/`.delete()` update one logical drawing and survive persistent-state rollback/reorder.                                                                | Fresh handle/reorder regressions; 100,000 x 2,000 drawing gate and 10,000-bar POC stress passed.                           | PASS                      |
|   7 | ATR Rope + UT Bot contains domain logic only and preserves accepted semantics.                                                                            | Maintained source uses metadata-only top-level inputs/globals, TA/history, persistent domain state, opaque drawing handles and finalized signals.                                                                        | Fresh 9/9 maintained-indicator suite plus compiled semantic/provisional/reorder integration fixtures.                      | PASS                      |
|   8 | No public legacy indicator authoring compatibility remains.                                                                                               | No public callback/context, recurrence facade, source-token table, positional drawing sync or compatibility export path is exposed. Internal runtime helpers remain internal only.                                       | Fresh maintained-source forbidden-surface search and public-root negative coverage.                                        | PASS                      |
|   9 | Provider/MTF acquisition and source lifecycle remain host-owned and no-lookahead.                                                                         | Shared source engine owns native/derived acquisition, timeframe selection/alignment, revisions and leases.                                                                                                               | Fresh integration source planning/provenance/signal dependency coverage; exact-head full performance remains row 14.       | PASS                      |
|  10 | Heikin Ashi transform order, recursive rollback, source identity and provenance remain correct.                                                           | Target timeframe construction precedes HA; synthetic identity/provenance and bounded recursive seed remain host-owned.                                                                                                   | Fresh integration runtime/source regressions preserve the accepted HA/source contract.                                     | PASS                      |
|  11 | Signals commit only finalized/source-confirmed events and preserve replay equivalence/no-lookahead.                                                       | Compiler traces dependencies; runtime commits finalized confirmed-source identities and replaces stale corrected-history results.                                                                                        | Fresh finalized-only flagship tests plus compiler dependency/provisional/replay integration coverage.                      | PASS                      |
|  12 | Dependency DAG validates bindings/order/history and enforces aggregate bounds.                                                                            | Runtime validates explicit instance/output bindings, topologically orders them, preindexes history and caps aggregate payload at 400,000 points.                                                                         | Fresh integration dependency coverage plus 400,000-point payload gate, max 1,025.08 ms < 5,000 ms.                         | PASS                      |
|  13 | Worker/runtime/renderer boundaries preserve typed transport, stale rejection, quotas, recovery and cleanup.                                               | Typed-array snapshots/bounded deltas, generation/revision fencing, worker quotas/restart bounds and cleanup remain host/runtime concerns.                                                                                | Fresh integration supervisor/orchestration coverage, worker smoke, and snapshot materialization max 45.72 ms < 60,000 ms.  | PASS                      |
|  14 | Performance/resource coverage exercises the approved large-history and multi-instance limits.                                                             | Existing limits remain unchanged, including 2,000 drawing/change and 400,000 dependency-point safeguards.                                                                                                                | Fresh full `test:performance` under Node 26.8.1 plus the 10,000-bar flagship stress; all configured budgets passed.        | PASS                      |
|  15 | Maintained examples and current public docs teach only corrected SDK v2.                                                                                  | `atr-bands.ts`, `atr-rope-utbot.ts`, `INDICATOR-AUTHORING.md` and README use/describe the corrected top-level model.                                                                                                     | Fresh production plugin build, full SDK-v2 doc re-read, and maintained-source forbidden-surface scan.                      | PASS                      |
|  16 | Current-state documentation preserves chronology while reflecting all review corrections.                                                                 | ECDD-241 remains historical; current-state chronology now includes ECDD-242..ECDD-262 and this ECDD-263 refresh.                                                                                                         | Current documentation diff plus prior exact-tree format/lint and fresh `git diff --check`.                                 | PASS                      |
|  17 | Repository-wide exact-tree correctness, format, lint, type, build, integration, maintained-indicator, performance, Electron, version and diff gates pass. | No implementation exception is allowed for documentation refresh.                                                                                                                                                        | Fresh Node 26.8.1/npm 12.0.2 local gates plus exact-head Delivery, Semgrep and required CodeRabbit status.                 | PASS                      |
|  18 | Task-to-epic and epic-to-main governance is satisfied without stale review evidence.                                                                      | Task merge uses current-head required statuses/conversation resolution; epic promotion additionally requires comprehensive CodeRabbit and the configured manual review sequence.                                         | GitHub/Jira exact-head evidence. A tracked commit cannot prove its own future merges, so final merge evidence is external. | EXTERNAL DELIVERY PENDING |

### Fresh ECDD-263 verification

The ECDD-263 tree has only documentation changes over merge
`237701774ac4d3da31a474fb5294817f205fcd15`; no SDK/runtime source is modified by
this task. Fresh/current-tree evidence collected for the task includes:

- `npm run format:check`: PASS;
- `npm run lint`: PASS;
- `npm run typecheck`: PASS;
- `npm run build`: PASS;
- `npm run test:unit`: 654 total, 652 PASS, 0 FAIL, 2 expected Windows
  symlink-capability skips;
- `npm run test:integration`: 303/303 PASS, 0 FAIL, 0 skipped. This fresh run
  includes derived-history/genuine-array/unsupported-`.at()` ECDD-262 coverage,
  compiler identity/input/source/TA/signal behavior, ATR Rope semantic parity,
  provisional replacement and drawing identity;
- `npm run test:legacy-indicators`: 9/9 PASS, including the 10,000-bar POC
  migration stress and paginated-history drawing-update case;
- `npm run build:plugins`: PASS; built Binomo, ATR Rope + UT Bot and ATR Bands;
- Electron development, workspace-restart, multi-instance and indicator-worker
  smokes: PASS under Node `26.8.1` / npm `12.0.2`;
- `npm run version:check`: PASS (`Workspace boundaries: valid`);
- `git diff --check`: PASS;
- maintained-source audit: no `readInputs`, `priceSources`, `priceValue`, public
  `series(...)`, `appendSeries`, `laggedValue`, `plot.sync`, `plot.drawings`,
  `plot.remove`, `ctx`, or `runtimeIdentity` use under
  `packages/indicator-examples/src`; the SDK public root exports `history` but
  does not export `series`, `priceSources`, or `priceValue`;
- full `npm run test:performance`: PASS under Node `26.8.1`. Representative
  exact-tree measurements were authoring transform overhead 39.38 ms < 100 ms;
  package build 658.79 ms < 5,000 ms; 100,000-bar persistent history 699.83 ms;
  100,000-bar runtime identity 40,706.86 ms < 60,000 ms with maximum building
  update 1.46 ms < 100 ms; worker snapshot materialization maximum 45.72 ms <
  60,000 ms; 400,000 dependency points 1,025.08 ms < 5,000 ms; 100,000 bars
  with 4,096 retained persistent items 7,158.14 ms; all required 100,000-update
  TA kernels below 9 ms < 1,000 ms; 100,000 bars with 2,000 stable drawings
  25,306.57 ms < 60,000 ms; 250 bars x 2,000 real drawing updates 298.29 ms <
  5,000 ms; 100,000-bar ATR Rope history 18,950.14 ms; provider MTF alignment
  657.23 ms < 60,000 ms; renderer MTF alignment 11.46 ms < 1,000 ms; and the
  four-chart/four-worker 100,000-bar workload 25,365.20 ms < 60,000 ms with a
  maximum building update of 1.37 ms < 100 ms;
- `audit:ci`: PASS under Node `26.8.1` / npm `12.0.2` with 0 vulnerabilities;
- exact-head GitHub Governance and aggregate Delivery: PASS. The Windows
  application job is correctly skipped because ECDD-263 changes documentation
  only. Exact-head Semgrep and the required CodeRabbit status are also required
  PASS evidence and are recorded externally in the PR/Jira workflow.

### Anti-drift review

The design/specification, implementation plans, authoring guide, current-state
inventory, performance assessment and review runbook were re-read before this
review. Answers from current source plus the fresh evidence above are:

1. **PASS** — maintained indicators use metadata-only `defineIndicator` plus
   top-level Pine-style inputs/globals/TA/plots/drawings/signals.
2. **PASS** — normal authoring exposes no runtime callback/context, persistence
   IDs, worker messages, revisions or replay plumbing.
3. **PASS** — maintained source audit found domain state/logic, not ERC lifecycle
   machinery; runtime source helpers remain internal SDK implementation details.
4. **PASS** — the public root still presents one corrected SDK-v2 model; package
   compilation rejects callback-shaped/escape authoring paths.
5. **PASS** — no legacy authoring compatibility facade has returned; maintained
   source and public-root negatives are clean.
6. **PASS** — compiler identity/history, SDK semantics, source acquisition,
   worker transport and renderer mapping remain in their approved layers.
7. **PASS** — fresh history/recurrence/persistent-state tests cover finalized
   commit, building rollback, rebuild reset, isolation and bounds.
8. **PASS** — finalized-only flagship tests and dependency-tracing integration
   preserve source confirmation, replay/provisional behavior and no-lookahead.
9. **PASS** — provider/MTF acquisition, source identity/revision and dependency
   provenance remain host/runtime-owned rather than authored.
10. **PASS** — current runtime/source tests retain post-timeframe HA semantics,
    recursive building rollback and synthetic provenance.
11. **PASS** — dependency validation/order/history behavior remains runtime-owned;
    the fresh 400,000-point gate remains bounded.
12. **PASS** — worker supervisor/runtime integration and worker smoke preserve
    stale rejection, quotas, deterministic failure settlement/recovery and
    cleanup; snapshot materialization remains bounded.
13. **PASS** — ATR Bands and ATR Rope/UT Bot remain domain-focused and the
    forbidden-plumbing source scan is clean.
14. **PASS** — fresh maintained/integration suites preserve accepted ATR Rope
    outputs/signals, provisional/finalized semantics and stable persistent POC
    drawing identity, including the 10,000-bar migration stress.

### Completion rule

ECDD-263 may merge task-to-epic only after rows 1–17 are PASS, all 14 anti-drift
answers are PASS with fresh evidence, no required gate has an unexplained
failure, and current documentation matches the observed implementation. Row 18
is completed externally through governed task and epic promotion evidence in
GitHub/Jira.

---

The working-tree changes were assessed against Git HEAD `2e4a0f4`, the supplied
data-integrity/runtime plan, the pasted original request, and the screenshot.
The historical documents were treated as context, rather than new instructions.
Existing uncommitted work was preserved.

### Why the application became slow

1. **Valid revision batches caused unnecessary resets.** A candle rollover can
   finalize one candle and start another, advancing the series revision twice.
   React can also combine several updates. The renderer treated these revision
   jumps as missing data and reset chart history and indicator calculations.
   This was reproduced through the production shell in a regression test.
2. **Derived timeframes scanned retained history on ordinary ticks.**
   `provider-bridge.ts` traversed the source map to project a touched bucket and
   materialized finalized candle history just to read its last entry. Work grew
   with the number of loaded bars, even though only one bucket changed.
3. **Incremental indicator updates still copied history.** The legacy ATR Rope
   implementation copied/sorted candle arrays and copied its output points.
   Renderer update preparation also traversed or copied retained data.
4. **Worker requests and visual payloads added avoidable work.** Pending chart
   updates needed serialization and coalescing, and unchanged overlays/signals
   were being sent repeatedly. Together with the rebuilds above, this could
   leave indicators catching up while the chart continued receiving prices.

The screenshot shows the reported visual discrepancy, but does not establish
which runtime operation caused it. The causes above are supported by code
inspection, regression tests, and isolated timing measurements. There was no
before/after interactive FPS recording of the user's live session.

### Changes implemented

- Added batch-start revision metadata and preserved genuine rebuild requirements
  through React batching. Normal rollover and building batches stay incremental;
  historical corrections and actual gaps still trigger recovery.
- Restricted derived-timeframe projection to the touched bucket's source slots,
  with a direct latest-finalized lookup.
- Kept a separate live candle in renderer session state and updated chart tails
  without scanning historical candles, including Heikin-Ashi updates.
- Serialized worker calculation with one active request and one latest pending
  state. Full snapshots are prepared only when a rebuild is required.
- Changed legacy ATR building updates to replace their current candle/point in
  place. Added visual revisions so unchanged drawings/signals are retained
  without being retransmitted.
- Added the first Pine-inspired authored SDK. Its early public recurrence helper
  was later removed by the September 15 SDK-v2 correction; current authoring uses
  top-level scalar/history semantics and compiler-managed persistent `var` state.
  Definitions, output arrays and lifecycle handling remain generated internally.
  Provisional calculations roll back to the last committed bar before each tick,
  preventing cumulative intrabar errors.

### Measured results and checks

#### ECDD-241 final correction measurements — 2026-09-19

Fresh Windows measurements on the final correction task branch use the repository
performance gates rather than the historical observations below. The local
workstation runs Node 25.9.0; exact-head Delivery CI must repeat required gates
with the repository-pinned Node 26.8.1/npm 12.0.2 toolchain before promotion.

| Final correction workload                              | Fresh observation |             Enforced budget |
| ------------------------------------------------------ | ----------------: | --------------------------: |
| Authoring transform overhead                           |          36.22 ms |                      100 ms |
| Indicator package build                                |         582.24 ms |                    5,000 ms |
| Compiler history path, 100,000 bars                    |         747.76 ms | 60 s worker history ceiling |
| Runtime identity path, 100,000 bars                    |           30.47 s |                        60 s |
| Runtime identity, slowest building update              |           1.16 ms |                      100 ms |
| Worker snapshot materialization, worst total           |          42.23 ms |        60 s history ceiling |
| Dependency payload, 400,000 points                     | 1.015 s worst run |                         5 s |
| Persistent state, 100,000 bars / 4,096 items           |            5.54 s |          bounded-state gate |
| Drawings, 100,000 bars / 2,000 retained                |           26.00 s |                        60 s |
| ATR Rope + UT Bot, 100,000 bars                        |           19.84 s |                        60 s |
| ATR Rope + UT Bot, slowest building update             |           1.07 ms |                      100 ms |
| Provider-aware MTF, 100,000 chart bars                 |         672.39 ms |                        60 s |
| Renderer MTF alignment, 100,000 chart bars             |          11.57 ms |                         1 s |
| Four-chart/four-worker history, 100,000 aggregate bars |           21.84 s |                        60 s |
| Four-chart building sweep, slowest sweep               |           2.84 ms |                         5 s |
| Four-chart slowest individual building update          |           0.90 ms |                      100 ms |
| Four-chart finalized sweep                             |           7.97 ms |                         1 s |

The dedicated maintained-example stress replayed 10,000 ATR Rope + UT Bot bars
with production-like POC migration in about 2.48 seconds. Its fixture permits at
most 20 retained zones × 11 segments × two overlays = 440 overlays, so it proves
the corrected persistent-handle architecture stays comfortably inside the
unchanged 2,000-drawing safeguard without raising the cap.

The performance command begins with a scaffold step that explicitly reports
`NOT MEASURED`; that step is not treated as acceptance evidence. The measured
indicator/runtime/source/renderer/multi-chart gates that follow all completed
successfully.

In the isolated derived-2m test with 100,000 source bars, 100 tick updates took
approximately 1.59 ms after the changes, versus the earlier 1,004 ms observation.
The new path materialized zero historical candle objects on these updates.
For the legacy ATR building handler, 1,000 updates took approximately 2.16 ms
with either 1,000 or 100,000 historical bars. These single-run measurements
exclude rendering, SQLite and transport; they are not whole-application latency
or FPS measurements.

The authored structured-series contract now caps retained collection items at
4,096. `node tools/indicator-series-performance.mjs` replays 100,000 bars while
holding that maximum state size. On the September 9 workspace run it completed
in approximately 21.4 seconds and produced 100,000 points. This is a synthetic
SDK-only boundary measurement, not whole-application latency.

PR #114 follow-up: `npm run test:performance` now runs the structured-series,
drawing reconciliation and authored ATR benchmarks in CI. History workloads
must finish within the worker's 60,000 ms maximum; ATR building and finalized
updates must each stay below 100 ms. The worker timeout tests also verify the
per-bar formula and 60,000 ms cap using controlled timers.

September 9 observations on Node 26.8.1, Windows (single runs):

| Workload                                                |   Observed time |
| ------------------------------------------------------- | --------------: |
| 100,000 bars, 4,096 numeric series items                |         23.99 s |
| 100,000 bars, 2,000 stable drawings                     |         38.67 s |
| Authored ATR, 100,000 bars, default inputs              |         19.46 s |
| Authored ATR, 1,000 building updates after that history | 116.52 ms total |
| Authored ATR, one finalized update after that history   |         0.65 ms |

Drawing replay before reusing unchanged frozen geometry measured 49.25 s in
isolation and 79.01 s while other tests were running. Reusing the committed
geometry avoids allocating and freezing 2,000 replacement objects per candle.
The ATR fixture uses flat synthetic candles; it does not exercise maximum POC
zone settings. These component budgets do not establish whole-application FPS.

#### ECDD-229 authored multi-chart acceptance

ECDD-229 adds `tools/indicator-multichart-performance.mjs` to the repository's
mandatory `npm run test:performance` command. The canonical gate builds the
maintained ATR Rope + UT Bot indicator through the real SDK v2 authoring
transform, then drives four independent headless chart owners through production
`reconcilePluginIndicators` chart scoping and production
`createBrowserIndicatorRuntime` worker supervision. Each chart-scoped runtime ID
owns one supervisor-managed worker executing the production indicator
`worker-entry` against the compiled maintained plugin package.

Node `worker_threads` supplies only the host adapter needed to present the browser
Worker-style messaging surface in headless CI. Chart ownership, runtime ID
scoping, snapshot/building/rollover classification, browser-runtime supervision,
worker-entry transport and authored plugin execution use production code paths.
The headless chart objects exercise orchestration and KLineCharts indicator
lifecycle ownership but do not render pixels.

The enforced workload and budgets are:

- four chart owners and four isolated workers with 25,000 history bars each,
  100,000 bars aggregate;
- aggregate history replay below 60,000 ms and no individual chart above that
  same history budget;
- 250 provisional rounds across four charts, 1,000 building updates total,
  completing below 5,000 ms;
- every individual provisional or finalized indicator update below the existing
  100 ms worker update budget;
- one finalized rollover per chart, with the four-chart finalized sweep below
  1,000 ms;
- provisional updates must keep each retained renderer row-history array stable
  rather than cloning it.

Delivery #1047 on Ubuntu 24.04 / Node 26.8.1 measured clean head
`0553d2de66cbbfbad2d86ad957786e0840d5489d` as follows:

| ECDD-229 workload                            | Observed time | CI budget |
| -------------------------------------------- | ------------: | --------: |
| Four-chart history, 100,000 bars aggregate   |      14.247 s |      60 s |
| Slowest single-chart 25,000-bar history      |       3.580 s |      60 s |
| 1,000 provisional authored-indicator updates |     327.21 ms |       5 s |
| Slowest four-chart provisional sweep         |       5.67 ms |    100 ms |
| Slowest individual provisional update        |       2.81 ms |    100 ms |
| Four-chart finalized rollover sweep          |       5.16 ms |       1 s |
| Slowest individual finalized update          |       1.24 ms |    100 ms |

The same CI run kept the existing authored/runtime gates green: the maintained
ATR Rope + UT Bot 100,000-bar history completed in about 10.31 seconds, its
1,000 building updates in about 70.77 ms total with a 0.58 ms maximum update,
the 100,000-bar structured-series gate in about 8.91 seconds, and the 2,000
stable-drawing/100,000-bar gate in about 28.78 seconds. The authored transform
overhead measured about 5.80 ms against its 100 ms budget and package generation
about 111.05 ms against its 5,000 ms budget.

This is a real multi-chart authored **runtime/orchestration** acceptance gate and
is suitable for CI/release regression detection. It is deliberately not a claim
about renderer FPS, pixel-paint latency, provider/network latency or end-to-end
market-feed responsiveness. Provider-aware MTF acquisition and per-TA timeframe
execution remain owned by ECDD-142; ECDD-229 does not duplicate that
source-engine work.

Validation completed on Delivery #1047:

- Unit suite: 550 passed, one platform-specific skip, zero failures.
- Integration suite: 148 passed, including the production-orchestration contract.
- Repository governance, Markdown lint, formatting, lint and type checking passed.
- Electron application, workspace-restart and multi-instance smokes passed.
- Build, authored performance acceptance, audit and version checks passed.
- Dependency audit reported zero vulnerabilities.

ECDD-237 extends the `indicator-history` gate with one compiler-managed
persistent object containing an opaque `plot.box()` handle. This exercises both
persistent-state reads and finalized commits through `cloneSeriesState()` while
retaining the SDK-owned handle by identity. Review-fix validation on Windows /
Node 26.8.1 measured the following against the existing worker budgets:

| ECDD-237 opaque persistent-state workload | Observed time | CI budget |
| ----------------------------------------- | ------------: | --------: |
| 100,000-bar history replay                |     769.25 ms |      60 s |
| Slowest of 1,000 building updates         |       0.05 ms |    100 ms |
| Finalized update                          |       0.01 ms |    100 ms |

### ECDD-145 worker resilience and TA complexity gate

ECDD-145 adds an enforced finalized steady-state complexity fixture at
`tools/indicator-ta-complexity-performance.mjs`. It runs 100,000 updates per
kernel and uses a 50,000-period adversarial window for SMA, EMA, highest and
lowest. Each kernel has a deliberately loose 1,000 ms regression budget so CI
detects accidental history/window rescans without depending on workstation
micro-benchmark noise.

The fixture covers the Jira acceptance matrix directly: SMA, EMA, RSI, ATR and
crossover must retain O(1) steady-state update structure, while highest/lowest
must retain amortized O(1) behavior. Before the ECDD-145 extrema fix, the
50,000-period descending `highest` case took about 9.9-11.9 seconds for 100,000
updates because each expiration shifted the retained array prefix. The runtime
now advances a deque head and only compacts an accumulated stale prefix
occasionally, keeping both work and retained memory bounded. The local GREEN
measurement after that change was:

| Kernel    | 100,000-update time | Gate budget |
| --------- | ------------------: | ----------: |
| SMA       |             7.17 ms |    1,000 ms |
| EMA       |             5.82 ms |    1,000 ms |
| RSI       |            12.06 ms |    1,000 ms |
| ATR       |             4.46 ms |    1,000 ms |
| Crossover |             3.33 ms |    1,000 ms |
| Highest   |             8.53 ms |    1,000 ms |
| Lowest    |             9.83 ms |    1,000 ms |

Worker supervision now also enforces the existing product/resource limits at
the runtime boundary: at most 20 active indicator workers for the four-chart,
five-indicator-per-chart product maximum, at most two in-flight requests per
instance, and at most three consecutive lifecycle failures before automatic
recreation is refused. A successful calculation clears the consecutive-failure
counter; explicit instance disposal clears the disabled state so a user-driven
restart can start fresh. Lower configuration generations and lower revisions in
the current configuration are rejected before dispatch. Worker creation,
`postMessage`, timeout/crash/protocol failure, and termination paths settle
callers deterministically even when host worker methods themselves throw.

### Remaining work and practical limits

Ordinary tick work is independent of retained history for the updated paths,
with cost still depending on configured lookback, source/target timeframe ratio,
number of plots/drawings and author code. Extrema use amortized constant-time
queues; arbitrary loops or moving-average variants cannot all promise strict
constant work.

ATR Rope + UT Bot now uses the authored API and persistent committed state for
its rope, UT Bot, signal-follow and rolling POC calculations. Finalized bars
advance that state incrementally and building updates reuse the last committed
state. Renderer rollover can still materialize session history; ordinary
same-bar ticks avoid that copy.

Initial load, timeframe/instrument changes, calculation settings, historical
corrections, missed multi-bar catch-up and retention resets may rebuild from the
start. ECDD-229 now enforces production chart/worker orchestration for
multi-chart authored-indicator runtime performance in CI. Live operational
profiling is still required when quantifying actual end-user renderer FPS,
provider/network latency, and a user's market-feed plus indicator configuration.

The authored API is TypeScript/JavaScript, not a Pine parser. It currently offers
lines, horizontal lines, histograms, shapes, boxes, segments and signals.
Provider-aware MTF acquisition/per-TA execution remains ECDD-142 scope; filled
bands and table/text-label APIs are not part of this optimization acceptance.
Signal was consulted only for authoring ideas; its code and architecture were
not copied.

See [the authoring guide](../guides/indicator-authoring.md) and
`packages/indicator-examples/src/atr-bands.ts` for the new API. Restart the rebuilt
application and import the generated ATR Rope + UT Bot **0.1.3** package to use
its updated runtime. A source build does not replace an already installed plugin.
The ATR Bands **0.1.0** example package was also generated. Neither package was
installed into the user's live profile during this work.

---
