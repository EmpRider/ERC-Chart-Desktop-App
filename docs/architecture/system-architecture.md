# System architecture and process boundaries

> Content-preserving split of the original architecture specification. Original section numbering and source wording are retained.

## 6. Architecture style

ERC-chart is a modular desktop system with provider-neutral contracts, thin klinecharts renderer integration, and explicit process boundaries.

Key principles:

1. **Chart integration is provider-neutral.** No Binomo endpoint, cookie name, symbol format, or timeframe list belongs in renderer or workspace code.
2. **Indicator contracts are provider-neutral.** Indicator algorithms use an SDK contract and cannot import renderer or storage internals.
3. **Contracts cross boundaries.** IPC and plugin data is schema-validated and versioned.
4. **One owner per state.** The data service owns normalized series/cache state; the renderer owns transient viewport and drawings; indicator workers own calculation state; Credential Manager owns secrets.
5. **Render only visible data.** Loading 100,000 candles does not mean drawing 100,000 elements every frame.
6. **Fail locally.** Provider and indicator failures are supervised, surfaced, and contained.
7. **No hidden browser dependency.** The desktop Binomo adapter connects directly; it never hooks a Binomo browser tab.
8. **No credential downgrade.** TLS verification and secure secret storage cannot be disabled by plugin configuration.

## 7. Technology baseline

| Concern              | Baseline choice                                               | Reason                                                                                                    |
| -------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Desktop runtime      | Electron, current supported release at implementation time    | Mature Windows desktop process model and direct fit for JS/TS plugins                                     |
| Application language | TypeScript with strict compiler settings                      | Shared contracts across main, services, renderer, and SDK                                                 |
| UI shell             | React with domain state kept outside React components         | Tabs, layouts, settings, plugin management, and predictable UI composition                                |
| Chart engine         | klinecharts v10.0.3 integrated through `@erc-chart/renderer`  | Mature open-source financial charting with Canvas 2D, interactions, built-in overlays, and extension APIs |
| Rendering            | klinecharts Canvas 2D pipeline, hardware acceleration enabled | Rendering internals remain upstream; ERC-chart validates behavior and visible-workload performance        |
| Indicator isolation  | Node-disabled Chromium Web Workers                            | CPU work leaves UI thread; worker can be terminated on failure                                            |
| Provider isolation   | Electron utility process supervised by main/data service      | Separate crash boundary and MessagePort IPC                                                               |
| Local database       | SQLite in WAL mode                                            | Indexed local queries, transactions, schema migrations, multi-process readers                             |
| Secrets              | Windows Credential Manager through a small core-owned bridge  | Meets the confirmed credential-storage requirement                                                        |
| Installer            | electron-builder NSIS x64 `.exe`, per-user by default         | Produces the required Windows setup executable; automatic update remains disabled                         |
| Validation           | JSON Schema plus runtime TypeScript validators                | Reject malformed plugin, IPC, and persisted documents at boundaries                                       |

Architecture depends on explicit contracts and the pinned klinecharts version. Other library versions are pinned when implementation starts.

## 8. System context

```mermaid
flowchart TD
    U["ERC-chart user"] --> A["ERC-chart desktop app"]
    A --> B["Binomo endpoints"]
    A --> C["Windows Credential Manager"]
    A --> D["Local SQLite and plugin files"]
    P["Local plugin packages"] --> A
```

There is no cloud service owned by ERC-chart in the MVP.

## 9. Process and container architecture

```mermaid
flowchart TD
    M["Electron main process<br/>app lifecycle and privileged broker"]
    R["Sandboxed renderer<br/>React shell and chart views"]
    D["Data service utility process<br/>cache, aggregation, feed routing"]
    P["Provider utility process<br/>Binomo adapter"]
    W["Indicator Web Workers<br/>one per active instance"]

    M <--> R
    M <--> D
    D <--> P
    R <--> D
    R <--> W
```

### 9.1 Electron main process

Responsibilities:

- application and window lifecycle;
- secure custom `erc-app://` and `erc-plugin://` protocols;
- narrow, validated preload API;
- IPC sender validation and routing;
- plugin installation, trust, activation, and removal;
- Developer Mode state;
- Credential Manager access;
- launching and supervising utility processes;
- local diagnostics and orderly shutdown;
- installer/update policy reporting, with updates disabled in MVP.

The main process does not calculate indicators, render charts, or implement Binomo protocol logic.

### 9.2 Sandboxed renderer

Responsibilities:

- React application shell;
- tabs and one-to-four chart layouts;
- klinecharts instances and canvas surfaces;
- transient viewport, crosshair, selection, and session drawings;
- symbol/timeframe/indicator/plugin management UI;
- presentation of connection and error states;
- routing normalized data to chart views;
- supervising Node-disabled indicator Web Workers.

Security settings:

- `nodeIntegration: false`;
- `nodeIntegrationInWorker: false`;
- `contextIsolation: true`;
- `sandbox: true`;
- `webSecurity: true`;
- restrictive Content Security Policy;
- navigation and new-window creation denied by default;
- only narrow application-specific APIs exposed from preload.

### 9.3 Data service utility process

Responsibilities:

- SQLite migrations and queries;
- normalized candle cache;
- per-series in-memory typed-array store;
- live tick routing and bounded tick buffers;
- candle building/finalization;
- historical merge, de-duplication, gap detection, and retention;
- subscription multiplexing across chart slots in one application instance;
- workspace persistence coordination;
- provider-process supervision requests;
- binary snapshot delivery through transferable buffers.

Only this layer exposes the canonical market-data revision used by renderers and indicators.

### 9.4 Provider utility process

One supervised process is created per active provider profile. It:

- loads one validated provider adapter;
- establishes REST/WebSocket connections;
- performs protocol heartbeats, subscriptions, reconnect, and resubscription;
- normalizes adapter output to the provider contract;
- receives credentials through IPC only after launch;
- emits health/status events;
- exits cleanly on profile disconnect.

Process isolation protects the application from a provider crash. It is not, by itself, a complete security boundary against deliberately malicious Node code. Therefore production accepts trusted provider packages only; unsigned provider packages are limited to Developer Mode with a strong warning.

### 9.5 Indicator workers

Each active indicator instance runs in a Node-disabled Web Worker. The maximum is five per chart.

The worker:

- receives an initial typed-array snapshot;
- applies incremental tick/bar updates after initial calculation;
- publishes declared output series and plot instructions;
- has no Electron, filesystem, process, credential, or direct provider API;
- is terminated on timeout, crash, protocol violation, or removal.

An unsigned Developer Mode indicator gets the same browser worker restrictions. CSP denies arbitrary network access.

\n