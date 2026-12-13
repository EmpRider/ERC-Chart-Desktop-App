# TypeScript Monorepo

For scalar indicator development with generated inputs/plots and incremental
worker execution, see [Indicator authoring](indicator-authoring.md).

## Toolchain

ERC Chart uses Node.js `26.8.1`, npm `12.0.2`, TypeScript `7.0.2` for
native compilation, and the official `@typescript/typescript6` compatibility API
`6.0.2` for `typescript-eslint` and the workspace-boundary parser. The root
`package-lock.json` is the only lockfile. Use the following clean setup:

```bash
npm ci
```

Do not run a second package manager or create lockfiles inside a workspace.

## Workspace Map

| Workspace                     | Public package                  | Responsibility                                                                    |
| ----------------------------- | ------------------------------- | --------------------------------------------------------------------------------- |
| `apps/desktop`                | `@erc-chart/desktop`            | Electron application composition and packaging entry                              |
| `packages/contracts`          | `@erc-chart/contracts`          | Pure versioned data shapes, error codes, capability identifiers, and validators   |
| `packages/electron-main`      | `@erc-chart/electron-main`      | Lifecycle, privileged APIs, process supervision, protocols, and security policy   |
| `packages/preload`            | `@erc-chart/preload`            | Narrow renderer bridge generated from allowlisted IPC contracts                   |
| `packages/renderer`           | `@erc-chart/renderer`           | React shell, chart-slot composition, UI state, klinecharts integration, and views |
| `packages/data-service`       | `@erc-chart/data-service`       | Canonical market-data state, candle building, cache coordination, and revisions   |
| `packages/provider-sdk`       | `@erc-chart/provider-sdk`       | Provider manifest and adapter authoring API                                       |
| `packages/provider-runtime`   | `@erc-chart/provider-runtime`   | Validated provider loading and utility-process protocol                           |
| `packages/indicator-sdk`      | `@erc-chart/indicator-sdk`      | Indicator manifest, inputs, outputs, and plot authoring API                       |
| `packages/indicator-runtime`  | `@erc-chart/indicator-runtime`  | Worker lifecycle, dependency graph, budgets, and output validation                |
| `packages/storage`            | `@erc-chart/storage`            | SQLite, workspace persistence, and migration APIs                                 |
| `packages/testing`            | `@erc-chart/testing`            | Contract fixtures, builders, and conformance helpers                              |
| `packages/indicator-examples` | `@erc-chart/indicator-examples` | Public-SDK-only example indicator plugins                                         |
| `packages/provider-examples`  | `@erc-chart/provider-examples`  | Public-SDK-only example provider plugins                                          |
| `packages/replay`             | `@erc-chart/replay`             | Deterministic replay clock and backtest simulation over ERC market data           |
| `packages/risk-engine`        | `@erc-chart/risk-engine`        | Pre-trade risk evaluation, kill switches, and execution routing (no live broker)  |

Each app and package workspace has a strict TypeScript project and one public root
entry. Import another workspace only through its package name:

```typescript
import type { Candle } from "@erc-chart/contracts";
```

Deep imports such as `@erc-chart/contracts/src/market-data.js` and relative
imports that escape a workspace are forbidden.

## Dependency Direction

The executable contract in
`tools/workspace-boundaries/workspace-contract.json` mirrors Contract Baseline
v1. In particular:

- contracts depend on no application package;
- provider and indicator SDKs may depend only on contracts;
- preload may depend only on contracts;
- renderer may depend on contracts, klinecharts, public SDK types, and the
  browser-only indicator runtime supervisor;
- provider runtime may depend only on contracts and provider SDK;
- indicator runtime may depend only on contracts and indicator SDK;
- storage may depend only on contracts;
- data service may depend only on contracts, storage, and provider SDK;
- renderer cannot depend on privileged main, provider-runtime, or storage
  internals; and
- circular workspace dependencies are forbidden.

## Tool Workspaces and Script Entrypoints

The two registered tool workspaces are `tools/delivery-governance` and
`tools/workspace-boundaries`. Their package manifests and scripts are part of
the root npm workspace inventory. `tools/application-gates`,
`tools/indicator-authoring`, and `tools/packaging` are supporting tool
directories, not additional npm workspaces.

Root-level `tools/*.mjs` files are stable command entrypoints referenced by
root `package.json` scripts, formatting/lint commands, tests, and CI workflows.
Keep those paths stable. When an entrypoint or helper must move, update and
validate every script, workflow, test, and import that refers to it; do not
reorganize files based on folder aesthetics alone.

Run `npm run boundaries:check` to validate the inventory, manifests,
dependencies, imports, project references, pinned toolchain, and one-lockfile
rule. The same validation is part of `npm run lint` and CI.

## Root Commands

| Command                        | Purpose                                                               |
| ------------------------------ | --------------------------------------------------------------------- |
| `npm run format:check`         | Verify formatting without changing files                              |
| `npm run lint`                 | Validate package boundaries and lint source/configuration files       |
| `npm run typecheck`            | Type-check every TypeScript project and contract type fixture         |
| `npm run test:unit`            | Run deterministic contract and governance unit tests                  |
| `npm run test:integration`     | Exercise workspace rules against real filesystem fixtures             |
| `npm run build`                | Build every declared TypeScript project without packaging             |
| `npm run build:runtime`        | Build TypeScript plus preload, renderer, and static runtime files     |
| `npm start`                    | Build and launch the Electron development shell                       |
| `npm run smoke:electron`       | Boot Electron and verify the secure renderer bridge                   |
| `npm run smoke:multi-instance` | Verify isolated boot and concurrent shared-storage autosaves/recovery |
| `npm run package:win`          | Build the unsigned x64 per-user NSIS installer on Windows             |
| `npm run smoke:installer`      | Install, smoke two packaged instances, and uninstall on Windows       |
| `npm run checksum:installer`   | Write the installer's conventional SHA-256 sidecar                    |
| `npm run test:performance`     | Report the honest ECDD-54 scaffold performance disposition            |
| `npm run audit:ci`             | Fail on high or critical dependency vulnerabilities                   |
| `npm run version:check`        | Revalidate pinned versions and package consistency                    |

ECDD-62 activates `package:win` and `smoke:installer` on Windows. Development
installers are unsigned prerelease builds; production code signing remains a
later release decision. Packaging never publishes update metadata and the app
does not include an automatic-update client.

## Electron Development Shell

Source version `1.1.4` launches the secure Electron shell with live provider
selection/history, klinecharts, built-in indicators, controlled plugin imports,
and indicator workers. Provider connections require a configured profile; no real
provider connection is part of deterministic smoke validation.

The data utility owns canonical market data, native/derived history, finalized
history cache access, workspace sessions, and profile/plugin SQLite operations.
Main supervises providers and mediates credential/network access; it no longer
opens SQLite or creates the canonical data service. Each application instance
uses independent session/owner IDs; the renderer retains workspace schema v1.

The [data-integrity/runtime implementation plan](../../history/data-integrity/2026-09-07-data-integrity-runtime-implementation-plan.md)
and [Phase 6 validation and recovery evidence](../validation/data-integrity-phase6-validation.md)
distinguish implemented source behavior from verified release gates. The latter
records command results, fixture sizes, migration compatibility, recovery steps,
and the remaining shared-storage and performance validation.

The renderer is sandboxed and has Node integration disabled. The preload is a
single CommonJS bundle because sandboxed preload scripts cannot load arbitrary
ES modules. The renderer receives no raw Electron or generic IPC API.

On Linux, the Electron smoke command requires a display server. CI runs it
under `xvfb-run`; a local headless environment without X11/Wayland reports the
missing display instead of hanging.

The release workflow publishes only after the exact current `main` commit passes
the complete Windows release pipeline. Package manifests identify source `1.1.4`,
which maps to tag `v1.1.4` and installer `ERC-Chart-Setup-1.1.4.exe`. The release
preflight rejects a version that does not advance beyond the versions represented
by existing release tags, so an already-published release identity is never
retargeted. Prior tags and changelog entries remain historical records.
Automatic updates remain disabled; production code signing is an open release
gate. `test:performance` explicitly reports **NOT MEASURED** and cannot satisfy
the measured application performance gate.
