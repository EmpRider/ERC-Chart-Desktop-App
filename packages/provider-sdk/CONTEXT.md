---
kind: workspace-context
workspace: packages/provider-sdk
package: "@erc-chart/provider-sdk"
---

# Provider SDK workspace

## Purpose

Define the public provider manifest and adapter authoring API.

## Inputs and boundaries

- Treat the accepted Provider SDK design decisions and frozen contract baseline
  as the compatibility reference.
- This package may depend only on shared contracts. Keep process management,
  credential access, network brokering, and provider installation in the host
  runtime layers.
- Consumer imports must use the package root export.

## Process and outputs

- Keep adapter contracts explicit for discovery, capabilities, historical data,
  live data, configuration, and lifecycle.
- Validate public manifest/configuration shapes and update provider examples
  and conformance tests when the API changes.
- Never embed host-only privileges in the SDK surface.

## Checks

- `npm run boundaries:check`, `npm run typecheck`, and `npm run build`.
- `npm run test:unit` includes the Provider SDK tests.
