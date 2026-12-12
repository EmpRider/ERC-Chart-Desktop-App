---
kind: workspace-context
workspace: packages/storage
package: "@erc-chart/storage"
---

# Storage workspace

## Purpose

Own SQLite access, workspace persistence, and migration APIs.

## Inputs and boundaries

- Read storage/security/reliability decisions and schema/migration definitions
  before changing persistence behaviour.
- This package may depend only on shared contracts. Keep UI and Electron
  privilege decisions outside the storage API.
- Access to storage is mediated by the data utility/process boundary; do not
  reconnect renderer or untrusted plugin code directly to SQLite.

## Process and outputs

- Preserve transactional consistency, migration compatibility, concurrent
  access safeguards, and corruption/recovery behaviour.
- Keep secrets out of ordinary persisted settings and test fixtures.
- Pair every schema/data migration with upgrade and failure-path coverage.

## Checks

- `npm run boundaries:check`, `npm run typecheck`, and `npm run build`.
- `npm run test:unit` includes this workspace's persistence and migration tests.
