---
kind: workspace-context
workspace: packages/data-service
package: "@erc-chart/data-service"
---

# Canonical data-service workspace

## Purpose

Own canonical market-data state, candle building, cache coordination, and
revision semantics.

## Inputs and boundaries

- Read the data-service architecture and `package.json` before changing data
  ownership, cache identity, or public APIs.
- The allowed workspace dependencies are defined by
  `tools/workspace-boundaries/workspace-contract.json`; the manifest currently
  uses contracts, provider SDK, and storage.
- Provider connectivity and privileged credential/network access belong behind
  their runtime/host boundaries. Do not move provider process supervision or
  SQLite ownership into renderer code.

## Process and outputs

- Preserve canonical generation/revision metadata and deterministic candle/cache
  semantics across live and historical paths.
- Keep external provider-specific details behind the provider SDK contract.
- Add regression coverage for cache identity, timeframes, revisions, gaps, and
  cancellation whenever those behaviours change.

## Checks

- `npm run boundaries:check` for dependency/import changes.
- `npm run typecheck`, `npm run build`, and `npm run test:unit` for implementation
  changes; the root unit suite includes this workspace's tests.
