# Verification, release gates, and roadmap

> Content-preserving split of the original architecture specification. Original section numbering and source wording are retained.

## 21. Testing strategy

### 21.1 Unit tests

- candle normalization and OHLC invariants;
- timestamp/bar alignment;
- aggregation and building/finalized transition;
- history merge, de-duplication, gap detection, retention;
- viewport transforms and hit testing;
- drawing creation, selection, move/resize, style, delete, isolation, and cleanup;
- dependency graph and cycle detection;
- workspace/database migration;
- manifest and path validation;
- secret redaction.

### 21.2 Contract tests

- provider conformance fixture suite;
- indicator lifecycle and plot-output suite;
- IPC compatibility across versions;
- workspace and manifest JSON Schema fixtures;
- first-party plugin compatibility with the oldest supported host API.

### 21.3 Integration tests

- Binomo authentication, history, live stream, disconnect, reconnect, and gap repair using a test profile;
- four chart slots sharing and releasing subscriptions;
- symbol/timeframe changes during in-flight history requests;
- plugin install, activation, failure, disable, uninstall, and rollback;
- workspace save/restore across application restart;
- two application instances writing cache concurrently.

### 21.4 Behavioral reference tests

Use Signal only as a read-only source of behavioural requirements. Implement black-box tests against ERC-native contracts; do not copy Signal implementation code, architecture, APIs, or runtime. Classify each observed difference as a defect, an approved improvement/replacement, an exclusion, or unresolved before changing behaviour.

Reproduce confirmed and product-approved Signal behaviour with black-box tests for:

- pointer-anchored wheel zoom;
- horizontal pan and right-side future space;
- X/Y axis drag and reset;
- snapped crosshair labels;
- hover OHLC and percentage;
- Jump to Latest;
- multi-timeframe data alignment;
- building versus finalized indicator results;
- indicator plot primitives.

The expected behavior is preserved; the source implementation is not copied.

### 21.5 Fault and security tests

- worker infinite loop, exception, oversized output, and malformed plot data;
- provider crash, malformed frame, TLS failure, auth rejection, and reconnect storm;
- ZIP traversal, absolute path, symlink/reparse point, duplicate path, oversized archive, and incompatible API;
- renderer navigation/XSS probes and unauthorized IPC sender;
- Credential Manager unavailable and secret-redaction verification;
- SQLite busy, disk full, interrupted write, and corrupt cache.

### 21.6 Performance tests

Required release workload:

- one window;
- four visible chart slots;
- 100,000 candles loaded per chart;
- five active indicators per chart;
- live tick stream and a building candle;
- continuous crosshair movement, pan, and zoom;
- periodic workspace/cache writes.

Also test two concurrent application instances. Results must include frame-time percentiles/FPS, tick-to-paint latency, history-load time, calculation time by indicator, process memory, CPU, and queue depth. Component microbenchmarks do not substitute for this end-to-end workload on the approved minimum PC.

### 21.7 Installer tests

- clean supported Windows 10 x64;
- clean supported Windows 11 x64;
- install without admin rights;
- Start Menu launch and uninstall;
- paths containing spaces and non-ASCII characters;
- upgrade over an earlier test build while preserving data;
- application and installer signature verification when signing is enabled.

### 21.8 Behavioural traceability and SDK example CI

- Every relevant reference-derived feature has an explicit preserve/reimplement, improve, replace, exclude, or unresolved disposition with exact source commit, ERC implementation, and test evidence.
- Current public SDK example indicator tests run as part of the normal unit and delivery/release gates. They must not be labelled legacy tests when they exercise the current SDK.
- Fixed-expiry/binary outcome simulation and conventional trade backtesting have separate specifications and deterministic acceptance suites.
- Historical inventory/traceability snapshots are never treated as current status without exact-head refresh.

## 22. MVP release gates

The MVP cannot be declared ready until:

1. every in-scope requirement has an automated or documented acceptance test;
2. the Binomo protocol spike is closed;
3. no credential is stored or logged in plaintext;
4. production rejects unsigned plugins;
5. four-chart/five-indicator/100,000-candle performance passes on the agreed minimum PC;
6. provider and indicator fault-injection tests prove process/worker containment;
7. Windows 10 and 11 x64 installer smoke tests pass;
8. database, workspace, manifest, IPC, provider, and indicator contract versions are frozen for MVP;
9. high/critical security findings are closed;
10. scope exclusions are not accidentally present as incomplete user-facing features.

## 23. Delivery sequence

```mermaid
flowchart TD
    A["Architecture spikes and contracts"] --> B["Secure desktop shell"]
    B --> C["Data service and Binomo provider"]
    C --> D["klinecharts integration and drawings"]
    D --> E["Indicator SDK and plugin lifecycle"]
    E --> F["Integration, performance, security, installer"]
```

Detailed epics and completion criteria are in `IMPLEMENTATION-BACKLOG.md`.

## 24. Post-MVP roadmap

### Phase 1: signal broadcasting

- activate the versioned signal event bus;
- consumer plugin kind and capability model;
- consumer configuration, routing, retries, idempotency, dead-letter handling, and local audit;
- clear provisional versus finalized signal policy.

### Phase 2: replay and backtesting

- deterministic replay clock;
- strict live-like calculation semantics;
- backtesting worker pool;
- result and trade navigation UI;
- feature parity review against the reference replay/backtesting modules.

### Phase 3: trading and analysis parity

- trade execution only after separate security and risk architecture approval;
- trade-result monitoring and P/L history;
- stake/martingale modes only if still required;
- optimizer workflows and report export.

These phases are not permitted to leak trading/executor dependencies into MVP chart, provider, or indicator contracts.

## 25. Risks

| Risk                                                             | Level  | Mitigation                                                                            |
| ---------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------- |
| Binomo private protocol changes or distribution is not permitted | High   | Early protocol/terms spike; adapter isolation; no browser-hook fallback               |
| Twenty active indicator instances exceed CPU/memory target       | High   | Incremental algorithms, worker budgets, typed arrays, benchmark before feature freeze |
| Multiple processes contend on the same cache                     | Medium | SQLite WAL, short transactions, busy timeout, idempotent upserts, stress tests        |
| Unsigned Developer Mode plugin harms user data                   | High   | Strong warning, off by default, indicator browser workers, provider trust disclosure  |
| Exact minimum PC remains unknown                                 | Medium | Provisional benchmark and early measurement; obtain final target before release       |
| Drawing tools expand beyond MVP                                  | Medium | Freeze six tool types and session-only persistence                                    |
| Feature-parity expectation pulls replay/executor into MVP        | High   | Maintain the reference catalogue and phase mapping                                    |
| Electron/native dependency security churn                        | Medium | Current supported Electron, locked dependencies, audits, release manifest             |

## 26. Open decisions

Architecture can proceed, but these need closure at the indicated gate.

| ID     | Decision                                                                              | Needed by                         |
| ------ | ------------------------------------------------------------------------------------- | --------------------------------- |
| OD-001 | Final minimum PC specification                                                        | Performance acceptance planning   |
| OD-002 | Exact Binomo credential capture/renewal UX                                            | Provider implementation           |
| OD-003 | Binomo instrument discovery source and initial catalogue behavior                     | Provider implementation           |
| OD-004 | Verified native/derived Binomo timeframe list                                         | Provider contract test            |
| OD-005 | Windows code-signing certificate and publisher name                                   | Release candidate                 |
| OD-006 | Trusted plugin signing authority/public key ownership                                 | Plugin production-mode completion |
| OD-007 | Final per-series/global cache disk limits                                             | Storage feature freeze            |
| OD-008 | Single UI language for MVP                                                            | UI copy freeze                    |
| OD-009 | Whether line/area charts use close only or allow OHLC-derived source selection in MVP | Chart UI feature freeze           |

## 27. Reference evidence

Key supplied source paths used for this architecture:

| Source path                                                                                | Evidence used                                                                                                   |
| ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `binomo-chart-demo.user.js`                                                                | Historical endpoint, pagination, timestamp adjustment, live asset message shape, custom timeframe aggregation   |
| `python/WSmimicCode.py`                                                                    | Standalone authenticated and asset WebSocket proof of concept; insecure TLS/embedded secret explicitly rejected |
| `src/core/CandlestickChart.js`                                                             | Chart state, current/final candles, MTF and indicator coordination                                              |
| `src/core/ChartInteraction.js`                                                             | Zoom, pan, axis drag/reset, crosshair, hover, latest navigation                                                 |
| `src/core/CandleDataStore.js` and `CandleAccessor.js`                                      | Typed-array and derived-series behavior                                                                         |
| `src/core/BaseIndicator.js`, `src/framework/IndicatorWrapper.js`, `src/core/MTFManager.js` | Indicator configuration, MTF, incremental calculation, other-indicator lookup                                   |
| `src/plot/`                                                                                | Required indicator plot primitives                                                                              |
| `src/core/PluginManager.js`                                                                | Existing runtime registration and the gap to installable packages                                               |
| `src/storage/UnifiedIndexedDBStorage.js`                                                   | Existing local persistence behavior and the need for a desktop storage redesign                                 |
| replay/backtest/executor modules                                                           | Post-MVP feature-parity catalogue                                                                               |

The reference test runner completed 96 tests successfully during inspection. One build-assets test could not run because the inspection environment did not have the project’s Rollup dependency installed; this does not validate or invalidate the new architecture.

## 28. External technical references

- Electron process model: <https://www.electronjs.org/docs/latest/tutorial/process-model>
- Electron security checklist: <https://www.electronjs.org/docs/latest/tutorial/security>
- Electron renderer sandboxing: <https://www.electronjs.org/docs/latest/tutorial/sandbox>
- Electron utility processes: <https://www.electronjs.org/docs/latest/api/utility-process>
- Electron BrowserWindow security preferences: <https://www.electronjs.org/docs/latest/api/browser-window>
- SQLite write-ahead logging: <https://www.sqlite.org/wal.html>
- Microsoft `CredWriteW`: <https://learn.microsoft.com/en-us/windows/win32/api/wincred/nf-wincred-credwritew>
- Microsoft `CredReadW`: <https://learn.microsoft.com/en-us/windows/win32/api/wincred/nf-wincred-credreadw>
- electron-builder NSIS: <https://www.electron.build/docs/nsis/>

## 29. Architecture approval checklist

- [ ] MVP in-scope and out-of-scope lists are accepted.
- [ ] Electron/TypeScript desktop baseline is accepted.
- [ ] Four charts per window and independent multi-instance behavior are accepted.
- [ ] SQLite WAL and Windows Credential Manager choices are accepted.
- [ ] Provider utility-process and indicator Web Worker boundaries are accepted.
- [ ] Session-only drawing persistence is accepted.
- [ ] Production-signed versus Developer Mode unsigned plugin policy is accepted.
- [ ] Binomo protocol spike is authorized before full implementation.
- [ ] Post-MVP feature-parity phases are accepted.
- [ ] Open decisions have owners and resolution gates.

\n