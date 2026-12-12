# Chart, indicator, and plugin architecture

> Content-preserving split of the original architecture specification. Original section numbering and source wording are retained.

## 13. Chart engine design

### 13.1 klinecharts integration

The custom `@erc-chart/chart-core` package has been removed (see ADR-015). Chart rendering, interaction, and drawing are provided by klinecharts v10, integrated within `@erc-chart/renderer`.

Integration responsibilities:

- **Data adapter**: bridges `@erc-chart/data-service` candle feeds into klinecharts data format;
- **Theme/style configuration**: applies ERC-chart dark theme through klinecharts style API;
- **Chart instance management**: creates/destroys klinecharts instances per chart slot;
- **Indicator overlay bridge**: maps indicator SDK plot outputs to klinecharts custom technical indicator and overlay APIs;
- **Drawing integration**: configures built-in overlays and registers thin rectangle/text overlay extensions composed from klinecharts figures;
- **Event observation**: observes klinecharts viewport, crosshair, and interaction events for workspace state and UI coordination.

### 13.2 Rendering

klinecharts handles all Canvas 2D rendering internally with its own layered rendering pipeline. ERC-chart does not manage canvas layers, dirty regions, or viewport math directly.

### 13.3 Chart types

- **Candlestick:** klinecharts `candle_solid` / `candle_stroke` / `candle_up_stroke` / `candle_down_stroke` styles.
- **Line:** klinecharts area presentation with transparent fill; use a thin presentation extension only if behavioral parity cannot be met through styles.
- **Area:** klinecharts native area presentation.

Changing chart type never changes underlying market data or indicator calculations.

### 13.4 Drawings

klinecharts supplies built-in overlays for Fibonacci, horizontal/vertical lines, annotations, and tags. ERC-chart adds only thin rectangle and free-text overlay definitions using klinecharts `rect` and `text` figures. These extensions use klinecharts coordinates, lifecycle, selection, and rendering; ERC-chart does not build a separate chart engine or coordinate renderer. Drawings are session-only, the workspace serializer omits them in schema version 1, and MVP undo/redo is intentionally deferred.

## 14. Indicator architecture

### 14.1 Authoring model

The SDK is TypeScript-first and also usable from JavaScript. The accepted authoring facade is defined by ADR-016 and `SDK-IMPLEMENTATION-DECISIONS.md`. Authors use direct series aliases and declarative helpers, for example:

```ts
const rsi = ta.rsi(14);
const trend = ta.ema({ length: 50, value: close, tf: "1h" });
```

No public runtime `ctx`, renderer, provider adapter, transport, or klinecharts object is exposed. Authors declare:

- plugin metadata and host API compatibility;
- configuration schema;
- typed calculation inputs and presentation styles;
- output series and plot definitions;
- `ta.*` dependencies, including multi-timeframe calls, through ordinary author expressions;
- optional explicit cross-indicator bindings;
- signal-candidate production where allowed by the current product phase.

A distributable plugin contains precompiled ESM JavaScript. ERC-chart never runs arbitrary build scripts during installation.

### 14.2 Inputs and dependency graph

The runtime normalizes each `ta.*` call into a hidden dependency on canonical market data. Omitted source means `close`; omitted timeframe means the active chart timeframe. A declared input may bind to one of:

- current chart candles;
- a specific available timeframe;
- bounded live ticks;
- another indicator instance and published output key.

The chart builds a directed graph from explicit instance bindings. It:

1. verifies every dependency exists and is type-compatible;
2. rejects self-reference and cycles;
3. calculates independent graph layers in parallel;
4. runs dependent layers after their inputs publish the same source revision;
5. invalidates downstream results when an upstream configuration or source changes.

Name-only lookup is not accepted because duplicate indicator names are ambiguous.

Equivalent TA dependencies may share upstream canonical series/subscriptions while retaining isolated instance calculation state. Provider capabilities remain authoritative for native or safely derived timeframes, and background MTF access never changes the visible chart timeframe.

### 14.3 Output and plot contract

Indicators publish named, typed numeric/boolean results. The renderer maps those normalized, revision-tagged results into klinecharts technical-indicator/overlay APIs. Supported MVP presentation primitives:

- line;
- horizontal line;
- histogram;
- upper/lower band and fill;
- shape/marker;
- line segment;
- box/rectangle;
- text.

The host, not plugin code, performs canvas drawing. Malformed coordinates, excessive object counts, unsupported styles, and stale revisions are rejected. The renderer's pinned klinecharts adapter validates `indicator.result`, correlates it with canonical candle timestamps/revisions, and fails closed on an unknown dependency layout; raw klinecharts objects never cross the plugin boundary.

### 14.4 Calculation lifecycle

- Initial history calculation may process up to 100,000 candles inside the worker.
- Incremental updates append/finalize one bar where the algorithm supports it.
- Steady-state SMA, EMA, RSI, ATR, and crossover updates are O(1); highest/lowest updates are amortized O(1).
- Initial history may be O(N); reconfiguration or corrected history may rebuild O(N) or the correctness-relevant dirty range.
- A mutable building bar derives provisional state from the last committed bar; replacement does not compound provisional rolling state.
- Building-candle recalculation is distinct from finalization.
- A configuration change creates a new calculation generation.
- Results from an older generation or data revision are discarded.
- A worker has a startup budget, per-update budget, output-size quota, and crash/restart counter.
- Repeated violations disable that indicator instance and show a user-visible error.

### 14.5 Future signal compatibility

An indicator may create a `SignalCandidate` containing:

- unique event ID;
- indicator plugin and instance IDs;
- provider/feed, instrument, and timeframe;
- direction/type;
- event time and related bar time;
- finalized/provisional state;
- optional confidence and JSON metadata;
- source-data revision.

In the MVP this is an inert contract: there is no delivery bus, consumer configuration, retry, persistence, or external broadcast. Implementing those belongs to Post-MVP Phase 1.

The host nevertheless maintains a bounded normalized result tail so future signal processing can read the latest result in O(1) or the last N results in O(N requested), without scanning complete candle history. Actionable reads default to finalized values; provisional reads must be explicit and retain provisional state.

## 15. Plugin package and trust model

### 15.1 Package layout

```text
plugin-package/
  plugin.json
  dist/
    index.js
    optional-modules.js
  assets/
    optional-static-assets
  LICENSE
```

No package may contain executable installers, native libraries, Python, or install hooks.

### 15.2 Installation pipeline

1. Copy the selected ZIP/folder into an application staging directory.
2. Enforce package size, file-count, path-length, and extension limits.
3. Reject absolute paths, traversal (`..`), links/reparse points, and duplicate normalized paths.
4. Parse and validate `plugin.json`.
5. Validate ID, semantic version, host API range, entry path, permissions, and declared kind.
6. Compute file hashes and validate signature/integrity when required.
7. Perform static policy checks and a short isolated load probe.
8. Atomically move the package to its versioned installation directory.
9. Register it as disabled if permissions need review; otherwise activate.
10. Preserve the previously active version until the new version starts successfully.

### 15.3 Production Mode

- bundled first-party packages and trusted signed packages only;
- no remote plugin download or store;
- no unsigned override;
- permission changes require re-approval;
- plugin entry points never load from arbitrary `file://` URLs.

### 15.4 Developer Mode

- unsigned local packages are allowed;
- a persistent banner identifies Developer Mode;
- enabling it requires explicit warning acceptance and restart;
- provider plugins are clearly described as capable of harming local data because process isolation is not a malicious-code sandbox;
- all normal manifest, traversal, API-compatibility, output, timeout, and CSP checks still apply.

\n