---
kind: workspace-context
workspace: packages/contracts
package: "@erc-chart/contracts"
---

# Shared contracts workspace

## Purpose

Own pure, versioned data shapes, error codes, capability identifiers, and
validators shared across the application.

## Inputs and boundaries

- Treat product specifications, accepted ADRs, and the frozen contract baseline
  as the requirements for public shapes.
- This package must remain foundational: it must not depend on application,
  runtime, storage, or UI packages.
- Keep the public API at the package root. Consumers must not deep-import its
  source files.

## Process and outputs

- Make contract changes explicit, typed, and backwards-compatibility aware.
- Update all affected consumers, fixtures, schemas, and tests in the same
  change when a contract changes.
- Export pure types and validation helpers; do not put I/O or platform behaviour
  here.

## Checks

- `npm run boundaries:check` for dependency and import boundaries.
- `npm run typecheck` and `npm run test:unit` for contract/type regressions.
