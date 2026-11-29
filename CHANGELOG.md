# Changelog

All notable changes to ERC Chart are documented here.

## [1.1.4] - 2026-10-18

### Drawing tools integration (Epic 6)

- Adds 9 drawing tools to chart toolbar: trend line, horizontal line, vertical line, Fibonacci, price channel, parallel lines, brush, rectangle, and annotation.
- Implements color picker and width slider for restyling selected overlays via `chart.overrideOverlay()`.
- Adds undo/redo with 50-depth history stack using klinecharts overlay snapshots (`drawing-persistence.ts`).
- Session-only persistence — drawings discarded on application exit per DRAW-009.
- Clear button resets selection and pushes undo snapshot.
- Creating an overlay auto-selects it for immediate restyling.

## [1.1.3] - 2026-10-16

### ATR Rope history performance

- Eliminates per-bar parameter normalization and input re-normalization during finalized history replay.
- Removes redundant deep clones in persistentVar for finalized replay phase.
- Rewrites projectedPocCandidate to single-pass monotonic cursor (O(n) → O(1) per row).
- Adds Windows EBUSY retry guard for storage test cleanup.

## [1.1.2] - 2026-09-21

### Indicator chart-source hotfix

- Fixes standard same-timeframe plugin indicators that could render only `n/a` by evaluating them directly from the exact chart candles instead of reacquiring redundant provider history.
- Keeps provider-backed source acquisition for multi-timeframe indicators, explicitly different-timeframe sources, and Heikin Ashi inputs.

## [1.1.1] - 2026-09-20

### SDK v2 corrected release identity

- Publishes the corrected Indicator SDK v2 delivery under the new immutable `v1.1.1` release identity after `v1.1.0` was already published from the earlier accepted main.
- Keeps the SDK/compiler/runtime behavior unchanged; this release advances package, installer, and release metadata only.

## [1.1.0] - 2026-09-14

### Indicator SDK v2

- Completed the v2-only indicator authoring/runtime contract with compiler-owned
  hidden identity for inputs, TA state, plots, drawings, and signals.
- Added deterministic history and conditional execution, provider-aware
  multi-timeframe and Heikin Ashi sources, source-confirmed signals, persistent
  drawing handles, and explicit cross-indicator dependency ordering.
- Hardened worker transport and recovery with typed snapshots, bounded deltas,
  generation/revision validation, resource limits, and final correctness and
  performance acceptance across maintained v2 indicators.

### v1.1.0 release packaging

- Publishes the completed SDK v2 delivery under the new immutable `v1.1.0`
  release identity instead of reusing the published `v1.0.0` tag.
- Adds a release preflight that rejects an application version when it does not
  advance beyond the versions already represented by release tags.
- Automatic updates remain disabled and the Windows installer remains unsigned.

## [1.0.0] - 2026-09-08

### MVP release hardening

- Moved canonical market-data and SQLite ownership into the data utility process,
  including cache-backed history, session/workspace persistence, provider/plugin
  metadata access, cancellation fencing, and bounded request cleanup.
- Hardened live/history correctness around shared upstream subscriptions,
  timeframe aggregation, profile invalidation, gap repair, cache identity, and
  canonical generation/revision metadata.
- Added recoverable per-instance workspace sessions and shared-profile storage
  protections so concurrent application instances do not overwrite one another.
- Expanded indicator authoring with the public `defineIndicator`, `input`, `ta`,
  `plot`, and signal APIs, plus reusable plugin packaging/build tooling and
  example indicators.
- Extended chart/plugin integration and regression coverage for provider controls,
  runtime persistence, indicator settings, cached chart updates, and utility
  process lifecycle behavior.

### v1.0.0 release packaging

- Major-version MVP release produced by the protected `task` -> `epic` -> `main`
  workflow and the Windows release pipeline.
- Automatic updates remain disabled and the Windows installer remains unsigned.
- Final hardware-performance, provider-approval, and documented manual acceptance
  checks remain explicit operational follow-ups.

## [0.3.6] - 2026-09-06

### Indicator worker runtime and SDK

- Moved plugin indicator execution into a persistent worker runtime with
  generation checks, result validation, incremental updates, and history
  rebuild fallback when a worker needs to resynchronize.
- Expanded the public indicator SDK with price-series helpers and reusable
  technical-analysis primitives, including moving averages, ATR, DMI, RSI,
  extrema, crossover, and crossunder kernels.
- Added provider-series revision metadata so candle changes can distinguish
  incremental updates from history rebuilds and keep indicator calculations in
  sync with repaired or revised market data.
- Refactored the ATR Rope + UT Bot example and renderer integration around the
  public SDK/worker path, with regression coverage for incremental execution and
  result validation.

### v0.3.6 release packaging

- Unsigned x64 per-user Windows installer.
- Automatic updates and production code signing remain unavailable.

## [0.3.5] - 2026-09-06

### Plugin Manager redesign

- Replaced the provider-only management flow with a dedicated Plugin Manager
  for both provider and indicator plugins.
- Added separate Installed Providers and Installed Profiles views so provider
  metadata, profile selection, profile editing, lifecycle controls, and profile
  creation follow the same list-on-the-left/detail-on-the-right workflow.
- Added ZIP and folder import entry points for both provider and indicator
  plugins through the existing secure staging path.
- Kept indicator instance parameters in the chart settings UI while exposing
  installed indicator metadata and declared parameters in Plugin Manager.
- Kept provider connection status visible beside the secure bridge status in
  the application header.

### v0.3.5 release packaging

- Unsigned x64 per-user Windows installer.
- Automatic updates and production code signing remain unavailable.

## [0.3.4] - 2026-09-06

### Chart controls and indicator runtime

- Expanded the KLineCharts workspace controls with chart-native timeframes,
  chart types, timezone selection, drawing tools, screenshots, and fullscreen
  behavior while preserving independent workspace state.
- Added the indicator plugin import/runtime path, SDK metadata-driven settings,
  persisted indicator instances, and the ATR Rope + UT Bot example package.
- Added grouped Inputs/Style indicator settings and runtime presentation metadata
  for dynamic colors and line widths.
- Fixed ATR Rope and UT Bot color-transition gaps by keeping each logical line on
  one continuous series and rendering clean line joins across state changes.

### v0.3.4 release packaging

- Unsigned x64 per-user Windows installer.
- Automatic updates and production code signing remain unavailable.

## [0.3.3] - 2026-09-04

### Realtime background-chart hotfix

- Kept live provider demand active for configured workspaces across inactive
  chart tabs and retained incoming candles in renderer state while chart views
  are unmounted.
- Reconciled live subscriptions incrementally so loading another timeframe does
  not tear down and recreate healthy provider streams.
- Prevented cancelled Binomo polls from emitting late candles and made the
  provider utility ignore late events for retired subscription IDs instead of
  terminating the provider process.

### v0.3.3 hotfix release packaging

- Unsigned x64 per-user Windows installer.
- Automatic updates and production code signing remain unavailable.

## [0.3.2] - 2026-09-04

### Provider management and live data

- Added provider profile management across the desktop UI and runtime for
  creating, editing, starting, stopping, restarting, and removing profiles while
  keeping credential values out of renderer-visible state.
- Added renderer-owned live provider subscriptions with automatic cleanup when a
  renderer closes and incremental candle forwarding into KLineCharts.
- Persisted provider bindings and per-workspace timeframes, restored referenced
  provider profiles during workspace hydration, and preserved independent chart
  workspace settings.
- Extended Binomo provider/runtime handling and regression coverage for the live
  data path.

### v0.3.2 corrective release packaging

- Unsigned x64 per-user Windows installer.
- Automatic updates and production code signing remain unavailable.

## [0.3.1] - 2026-09-03

### Binomo provider patch

- Added the importable Binomo provider package and the desktop flow for provider
  permission review, secure credential entry, installation, startup, instrument
  discovery, and initial candle loading.
- Preserved migrated historical-candle timestamp semantics and added brokered
  authenticated WebSocket live updates with compressed tick handling, with REST
  polling available when no Binomo cookie is supplied.
- Stored credential values through Windows Credential Manager rather than
  provider settings.

### v0.3.1 corrective release packaging

- Unsigned x64 per-user Windows installer.
- Automatic updates and production code signing remain unavailable.

## [0.3.0] - 2026-09-03

### Provider SDK and plugin runtime

- Added the public Provider SDK v1 authoring contract, configuration helpers,
  compatibility metadata, and provider contract conformance kit.
- Added secure provider package staging, integrity/trust validation, permission
  review, versioned install/activation/rollback, and isolated utility-process
  supervision.
- Added profile-scoped provider configuration with controlled restart/reconnect
  lifecycle and brokered network/credential host services.
- Bridged provider instrument discovery, capabilities, historical candles, and
  live tick/candle subscriptions into the provider-neutral Data Service.
- Added public-SDK-only tick and candle provider examples plus end-to-end import,
  startup, conformance, and failure-cleanup regression coverage.

### Provider SDK release packaging

- Unsigned x64 per-user Windows installer.
- Automatic updates and production code signing remain unavailable.

## [0.2.3] - 2026-09-01

### Architecture changes

- Replaced the empty custom chart-core workspace with pinned `klinecharts` 10.0.3.
- Aligned workspace boundaries, TypeScript references, architecture decisions,
  implementation backlog, and drawing requirements with the klinecharts
  integration path.
- Retained provider and indicator SDK/runtime boundaries; chart rendering and
  drawing implementation remain later work.

### Architecture release packaging

- Unsigned x64 per-user Windows installer.
- Automatic updates and production code signing remain unavailable.

## [0.2.2] - 2026-08-31

### Fixed

- Persisted workspace identities, chart fields, and layout orientation across app
  restarts.
- Added safe validation for persisted workspace data and serialized pending saves.

### Workspace persistence release packaging

- Unsigned x64 per-user Windows installer.
- Automatic updates and production code signing remain unavailable.

## [0.2.1] - 2026-08-30

### Changed

- Updated the supported runtime and direct development dependencies to their
  latest stable versions, including Node.js 26.8.1, npm 12.0.2, Electron
  44.0.0, TypeScript 7.0.2 native compilation, and React 19.2.8.
- Updated TypeScript project configuration and package-script policy for the
  upgraded toolchain.
- Hardened workspace validation for malformed project references.

### Corrective release packaging

- Unsigned x64 per-user Windows installer.
- Automatic updates and production code signing remain unavailable.

## [0.2.0] - 2026-08-26

### Added

- SQLite schema migrations, WAL durability safeguards, transactional writes,
  corruption recovery, and concurrent candle access.
- Provider-profile metadata, Windows Generic Credential storage, persistent
  settings and plugin registry state.
- Workspace version 1 serialization and restoration.
- Redacted rotating diagnostics and plaintext-secret containment checks.

### Packaging

- Unsigned x64 per-user Windows installer.
- Automatic updates and production code signing remain unavailable.

## [0.1.0-dev.2] - 2026-08-24

- Added incremental workspace controls and published Development Version 2.

## [0.1.0-dev.1] - 2026-08-11

- Published the initial secure desktop shell development release.
