---
kind: workspace-context
workspace: packages/renderer
package: "@erc-chart/renderer"
---

# Renderer workspace

## Purpose

Own the React shell, chart-slot composition, klinecharts integration, renderer
UI state, and views.

## Inputs and boundaries

- Read the renderer/chart architecture and the machine workspace contract
  before changing data flows or imports.
- Renderer dependencies are deliberately limited to approved public contracts,
  SDKs, and the browser-safe indicator runtime supervisor.
- Do not import privileged main-process, provider-runtime, storage internals,
  Node APIs, or deep source paths. Use the narrow preload bridge for host work.

## Process and outputs

- Keep UI state and chart behaviour renderer-local; send persistence and
  privileged operations through approved services/IPC.
- Preserve chart/workspace isolation, deterministic state restoration, and
  accessibility semantics when changing UI flows.
- Add renderer tests for chart, plugin, provider, and workspace regressions.

## Checks

- `npm run boundaries:check`, `npm run typecheck`, and `npm run build`.
- `npm run test:unit` includes this workspace's renderer tests.
