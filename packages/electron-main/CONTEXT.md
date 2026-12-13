---
kind: workspace-context
workspace: packages/electron-main
package: "@erc-chart/electron-main"
---

# Electron main-process workspace

## Purpose

Own Electron lifecycle, privileged APIs, process supervision, protocols, and
security policy.

## Inputs and boundaries

- Use the accepted architecture/security decisions and the root boundary
  contract as authority for privileged operations.
- Keep renderer access narrow through `packages/preload` and explicit IPC
  contracts. Never expose raw Electron objects or generic IPC to the renderer.
- The main process brokers credential/network access and supervises utility
  processes; canonical SQLite/data-service ownership remains in the data utility
  process rather than being reintroduced here.

## Process and outputs

- Validate IPC inputs at the boundary and keep secrets out of renderer-visible
  state, logs, and persisted non-secret settings.
- Keep process lifecycle, crash handling, protocol, and security tests beside
  this package in `test/`.
- Update the threat boundary and operational documentation when privileged
  behaviour changes.

## Checks

- `npm run boundaries:check`, `npm run typecheck`, and `npm run build`.
- `npm run test:unit` includes this workspace's security and lifecycle tests.
