---
kind: workspace-context
workspace: packages/preload
package: "@erc-chart/preload"
---

# Preload bridge workspace

## Purpose

Expose the narrow renderer bridge generated from allowlisted IPC contracts.

## Inputs and boundaries

- Use shared IPC contracts and accepted Electron security decisions as the
  boundary authority.
- This package may depend only on shared contracts. Do not add generic IPC,
  arbitrary channel invocation, Node access, or raw Electron APIs to the bridge.
- The sandboxed renderer must receive only explicitly reviewed capabilities.

## Process and outputs

- Keep every exposed method typed, narrow, and mapped to an approved IPC
  operation.
- Update contract fixtures and renderer callers when the bridge changes.
- Keep the sandbox-compatible preload output constraints intact.

## Checks

- `npm run boundaries:check`, `npm run typecheck`, and `npm run build`.
- `npm run test:unit` includes preload bridge and persistence tests.
