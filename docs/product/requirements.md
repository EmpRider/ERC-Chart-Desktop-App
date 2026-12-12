# Product requirements and MVP scope

> Content-preserving split of the original architecture specification. Original section numbering and source wording are retained.

## Original document control

## Document control

| Field               | Value                                           |
| ------------------- | ----------------------------------------------- |
| Product             | ERC-chart                                       |
| Document version    | 1.0 draft                                       |
| Date                | 2026-07-30                                      |
| Target release      | MVP                                             |
| Target platform     | Windows 10/11 x64                               |
| Distribution        | `.exe` installer                                |
| Primary theme       | Dark only                                       |
| Architecture status | Baseline for review and implementation planning |

## 1. Executive summary

ERC-chart will be a standalone desktop application for users who can install a normal Windows setup executable, launch the application, configure a data-provider credential, and use charts without development knowledge.

The MVP will:

- obtain historical candles and live ticks through installable data-provider plugins;
- ship first with a Binomo provider plugin;
- display candlestick, line, and area charts;
- support tabs and layouts containing up to four charts per application window;
- allow multiple independent ERC-chart application instances;
- provide zoom, pan, scale, crosshair, latest-candle navigation, indicator panels, and other confirmed reference interactions;
- provide trend line, horizontal line, vertical line, rectangle, Fibonacci retracement, and text/annotation drawing tools;
- run up to five JavaScript/TypeScript indicator instances per chart;
- give indicators candles, the building candle, live ticks, multi-timeframe data, and explicitly bound outputs of other indicators;
- install plugins from a local ZIP or folder;
- allow unsigned packages only when Developer Mode is enabled;
- cache finalized historical candles locally;
- save settings and workspaces locally;
- protect provider credentials with Windows Credential Manager; and
- install through a Windows x64 `.exe` package.

Signal broadcasting, signal consumers, replay, backtesting, trade execution, automatic updates, cloud synchronization, user accounts, plugin store, telemetry, licensing, localization, and theme switching are excluded from the MVP. A forward-compatible signal event shape is defined now so indicator plugins do not require a breaking redesign later.

The application will be implemented from zero. The supplied Signal project is evidence for desired behavior and Binomo protocol semantics, not a source tree to migrate or an architecture to preserve.

## 2. Confirmed product decisions

| Area                      | Confirmed decision                                                                                |
| ------------------------- | ------------------------------------------------------------------------------------------------- |
| Product name              | ERC-chart                                                                                         |
| First platform            | Windows 10/11 x64 only                                                                            |
| Installer                 | `.exe`                                                                                            |
| First provider            | Binomo                                                                                            |
| Per-window chart capacity | Four visible charts                                                                               |
| Additional windows        | Launch additional independent application instances                                               |
| Chart types               | Candlestick, line, area                                                                           |
| Timeframes                | Declared by the selected provider adapter; no hard-coded global list                              |
| Max active history        | 100,000 candles per chart series                                                                  |
| Max indicators            | Five active indicator instances per chart                                                         |
| Indicator languages       | JavaScript and TypeScript authoring; packaged runtime is ESM JavaScript                           |
| Indicator inputs          | Candles, building candle, live ticks, multi-timeframe series, bound outputs from other indicators |
| Plugin installation       | Local ZIP or folder                                                                               |
| Unsigned plugins          | Developer Mode only                                                                               |
| Plugin store              | Excluded from MVP                                                                                 |
| Historical cache          | Required                                                                                          |
| Settings/workspaces       | Local only                                                                                        |
| Drawing persistence       | Excluded from MVP; drawings exist only for the running session                                    |
| Accounts/cloud sync       | Excluded from MVP                                                                                 |
| Provider credentials      | Entered in the app and stored through Windows Credential Manager                                  |
| Offline mode              | Not a supported product mode                                                                      |
| Theme                     | Dark only in MVP                                                                                  |
| Automatic update          | Excluded from MVP                                                                                 |
| Languages                 | One UI language in MVP                                                                            |
| Crash analytics/telemetry | Excluded from MVP                                                                                 |
| Commercial licensing      | Excluded from MVP                                                                                 |
| Signal broadcasting       | First post-MVP phase                                                                              |

### Clarification: workspace versus drawing persistence

Workspaces and application settings are persisted locally in the MVP. A workspace stores tabs, chart layouts, provider profile references, symbols, timeframes, chart types, viewport state, and indicator configurations. It does **not** store drawing objects. Closing the application discards drawings.

### Clarification: cache versus offline mode

The historical cache exists to reduce provider requests, speed startup, and fill gaps. ERC-chart does not advertise or guarantee offline operation. Cached data may be shown while reconnecting, but it must be marked **Disconnected/Stale**, and live-dependent functions remain disabled until the provider is connected.

## 3. Goals, non-goals, and success definition

### 3.1 MVP goals

1. A non-developer can install and open ERC-chart on a supported Windows computer.
2. The user can create a Binomo provider profile and connect without exposing credentials in logs or workspace files.
3. The user can open provider-supported symbols and timeframes in independent chart slots.
4. Four active charts and five indicators per chart remain responsive at the defined performance workload.
5. Provider, indicator, and renderer failures do not crash the entire application.
6. Provider-specific and indicator-specific logic stays outside the application core.
7. New compatible provider and indicator packages can be added without recompiling the core application.
8. Local state is deterministic, schema-versioned, and recoverable after a normal application restart.

### 3.2 Explicit MVP non-goals

- broadcasting or delivering signals;
- configuring signal consumers;
- replay and backtesting;
- order placement or trade execution;
- trade-result monitoring and P/L reporting;
- optimizer workflows;
- saving or synchronizing drawings;
- a public plugin marketplace;
- automatic application or plugin updates;
- cloud accounts, cloud storage, or cross-device synchronization;
- mobile, browser, macOS, Linux, or Windows ARM64 releases;
- Python, native, or WebAssembly third-party plugins;
- a supported offline workflow;
- light theme, localization, remote analytics, or commercial licensing.

### 3.3 “Ready for use” acceptance statement

The MVP is ready when a clean Windows 10/11 x64 machine can install the signed or release-candidate setup executable, connect to Binomo, load and update charts, use the required interactions and drawings, run installable indicator plugins, restore a local workspace, survive tested plugin/provider failures, and meet the release performance and security gates in this document.

## 4. Functional requirements

### 4.1 Application shell and workspaces

| ID      | Requirement                                                                                           |
| ------- | ----------------------------------------------------------------------------------------------------- |
| APP-001 | Install and uninstall using a Windows x64 `.exe` installer.                                           |
| APP-002 | Run without requiring administrator rights for normal per-user installation.                          |
| APP-003 | Permit more than one independent ERC-chart process to run.                                            |
| APP-004 | Support multiple tabs per window.                                                                     |
| APP-005 | Support one-, two-, three-, and four-chart layouts, with no more than four visible charts per window. |
| APP-006 | Save and restore the last local workspace using a versioned schema.                                   |
| APP-007 | Use a dark theme only in the MVP.                                                                     |
| APP-008 | Show clear states for Connecting, Live, Reconnecting, Stale, Authentication Required, and Error.      |

### 4.2 Market data

| ID       | Requirement                                                                                                           |
| -------- | --------------------------------------------------------------------------------------------------------------------- |
| DATA-001 | Provider adapters declare their instruments, timeframes, data types, authentication fields, and endpoint permissions. |
| DATA-002 | Load up to 100,000 normalized candles into an active chart series.                                                    |
| DATA-003 | Receive live timestamped ticks and deterministically update a building candle.                                        |
| DATA-004 | Distinguish building and finalized candles.                                                                           |
| DATA-005 | Detect gaps, backfill history, de-duplicate equal bar times, and reject invalid OHLC records.                         |
| DATA-006 | Expose optional volume, bid, and ask fields only when a provider declares them.                                       |
| DATA-007 | Use provider-supplied bar-alignment metadata when deriving timeframes.                                                |
| DATA-008 | Keep live ticks in bounded memory for indicators; raw tick persistence is excluded from MVP.                          |

### 4.3 Charts and interactions

| ID        | Requirement                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------------- |
| CHART-001 | Render candlestick, line, and area price charts.                                                         |
| CHART-002 | Mouse-wheel zoom is anchored to the pointer’s time position.                                             |
| CHART-003 | Horizontal pan supports historical data and controlled future space on the right.                        |
| CHART-004 | X-axis drag adjusts horizontal scale; double-click resets it.                                            |
| CHART-005 | Y-axis drag adjusts price scale; chart drag pans price vertically; reset returns to auto-scale.          |
| CHART-006 | Crosshair snaps to a candle on the time axis and displays time and price labels.                         |
| CHART-007 | Hover status displays OHLC values and change/percentage.                                                 |
| CHART-008 | A Jump to Latest action returns to the current building candle.                                          |
| CHART-009 | Timeframe and symbol changes cancel obsolete requests and cannot mix data from the previous selection.   |
| CHART-010 | Overlay indicators and separate indicator panels can be shown, hidden, configured, resized, and removed. |

### 4.4 Drawing tools

| ID       | Requirement                                                                                          |
| -------- | ---------------------------------------------------------------------------------------------------- |
| DRAW-001 | Trend line                                                                                           |
| DRAW-002 | Horizontal line                                                                                      |
| DRAW-003 | Vertical line                                                                                        |
| DRAW-004 | Rectangle                                                                                            |
| DRAW-005 | Fibonacci retracement                                                                                |
| DRAW-006 | Text/annotation                                                                                      |
| DRAW-007 | Select, move, resize, restyle, and delete supported drawing objects.                                 |
| DRAW-008 | Drawing undo/redo is deferred beyond MVP; the MVP does not maintain a bespoke drawing command stack. |
| DRAW-009 | Drawing objects are isolated per chart slot and discarded when the application exits.                |

### 4.5 Indicator plugins

| ID      | Requirement                                                                                                                 |
| ------- | --------------------------------------------------------------------------------------------------------------------------- |
| IND-001 | Maximum five active indicator instances per chart.                                                                          |
| IND-002 | Support overlay and separate-panel indicators.                                                                              |
| IND-003 | Provide typed OHLC arrays, time/index arrays, derived `HL2`, `HLC3`, and `OHLC4`, and building-candle state.                |
| IND-004 | Provide bounded live-tick events when requested by the plugin.                                                              |
| IND-005 | Provide multi-timeframe data only from timeframes declared available for the current provider/series.                       |
| IND-006 | Bind another indicator’s published output through an explicit instance/output reference.                                    |
| IND-007 | Build a dependency graph, calculate it in topological order, and reject missing or circular dependencies before activation. |
| IND-008 | Support line, horizontal line, histogram, band/fill, shape, box, and text plot primitives.                                  |
| IND-009 | Keep calculations off the UI thread and disable an indicator that repeatedly violates its execution budget.                 |
| IND-010 | Version indicator outputs by source-data revision to prevent stale results from being rendered.                             |

### 4.6 Plugin lifecycle

| ID       | Requirement                                                                                                     |
| -------- | --------------------------------------------------------------------------------------------------------------- |
| PLUG-001 | Install a plugin from a local ZIP or folder after manifest and package validation.                              |
| PLUG-002 | Production Mode accepts only packages trusted by the configured signing policy.                                 |
| PLUG-003 | Developer Mode may install unsigned packages only after an explicit persistent warning and application restart. |
| PLUG-004 | Never run package install scripts, `npm install`, executables, native `.node` modules, or Python.               |
| PLUG-005 | TypeScript is an authoring language; a distributable package must contain a precompiled ESM JavaScript entry.   |
| PLUG-006 | Stage and validate an installation before atomically activating it.                                             |
| PLUG-007 | Disable, enable, uninstall, and roll back activation without corrupting other plugins.                          |
| PLUG-008 | Enforce host API compatibility before loading a package.                                                        |

## 5. Quality attributes and provisional targets

The minimum PC specification is not yet confirmed. Until measured on user-selected hardware, use this provisional benchmark machine: Windows 10 or 11 x64, four logical CPU cores, 8 GB RAM, integrated graphics with hardware acceleration, and SSD storage.

| Attribute           | MVP target                                                                                                               |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| UI responsiveness   | No provider, storage, or indicator calculation on the renderer UI thread                                                 |
| Rendering           | 60 FPS target during normal pan/zoom; p95 frame time below 33 ms under the four-chart stress workload                    |
| Live latency        | p95 below 100 ms from a normalized tick entering ERC-chart to visible update, excluding provider/network transit         |
| Cached history open | p95 below 2 seconds for 100,000 candles on the provisional benchmark                                                     |
| Memory              | No unbounded growth; soft target below 1 GB for one window with four 100,000-candle charts and five indicators per chart |
| Availability        | A provider or indicator crash must not terminate the application shell or unrelated chart tabs                           |
| Recovery            | Reconnect with bounded exponential backoff and historical gap repair                                                     |
| Data integrity      | Duplicate key protection, OHLC invariants, monotonic bar ordering, and atomic workspace writes                           |
| Security            | No plaintext provider credentials at rest; no secrets in logs; renderer Node integration disabled                        |
| Compatibility       | Versioned IPC, workspace, database, provider, indicator, and manifest contracts                                          |

Performance targets are release gates, not assumptions that the first implementation automatically satisfies.

\n