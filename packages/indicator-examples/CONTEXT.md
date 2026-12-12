---
kind: workspace-context
workspace: packages/indicator-examples
package: "@erc-chart/indicator-examples"
---

# Indicator examples workspace

## Purpose

Provide example indicator plugins implemented against the public Indicator SDK
only. These examples demonstrate authoring patterns; they are not a host-runtime
shortcut.

## Inputs and boundaries

- Read `packages/indicator-sdk/CONTEXT.md` and the example's manifest before
  changing authoring behaviour.
- Depend on the public SDK surface only. Do not import renderer, runtime, or
  other private implementation modules.
- Keep examples representative of the supported manifest/input/output/plot
  contract and avoid embedding provider or Electron privileges.

## Process and outputs

- Keep each example independently understandable and deterministic.
- Update example documentation/fixtures when the public authoring API changes.
- Put regression tests in `test/` and preserve the package's public root export.

## Checks

- `npm run boundaries:check`, `npm run typecheck`, and `npm run build`.
- `npm run test:legacy-indicators` runs this workspace's example tests.
