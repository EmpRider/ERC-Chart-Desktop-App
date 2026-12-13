---
kind: workspace-context
workspace: packages/indicator-sdk
package: "@erc-chart/indicator-sdk"
---

# Indicator SDK workspace

## Purpose

Define the public indicator manifest, input/output, plot, signal, and authoring
API consumed by third-party and built-in indicator plugins.

## Inputs and boundaries

- Treat the accepted Indicator SDK design decisions and contract baseline as
  the public compatibility reference.
- This package may depend only on shared contracts. Keep runtime execution,
  chart rendering, and host privileges outside the SDK.
- Public consumers import through the package root; do not expose deep imports.

## Process and outputs

- Prefer explicit, deterministic authoring primitives and validate user-facing
  inputs/outputs at the public boundary.
- When changing the API, update example plugins, conformance fixtures, authoring
  guides, and compatibility tests in the same change.
- Preserve stable identity and drawing/series semantics where the public
  contract promises them.

## Checks

- `npm run boundaries:check`, `npm run typecheck`, and `npm run build`.
- `npm run test:unit` includes this workspace's SDK and authoring tests.
