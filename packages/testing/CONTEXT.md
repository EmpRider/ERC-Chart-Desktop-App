---
kind: workspace-context
workspace: packages/testing
package: "@erc-chart/testing"
---

# Shared testing workspace

## Purpose

Provide reusable contract fixtures, builders, and conformance helpers for
workspace and plugin tests.

## Inputs and boundaries

- Keep fixtures aligned with public contracts and the executable workspace
  dependency contract.
- This is test support, not a production runtime dependency. Do not move
  application behaviour or runtime side effects into this package.
- Avoid fixtures that silently weaken validation or hide invalid production
  inputs.

## Process and outputs

- Prefer deterministic builders with explicit defaults and readable overrides.
- Update fixtures alongside contract changes; make invalid-case factories
  intentionally invalid and clearly named.
- Keep conformance helpers reusable without importing private source paths.

## Checks

- `npm run boundaries:check`, `npm run typecheck`, and `npm run build`.
- `npm run test:unit` includes the conformance tests for this workspace.
