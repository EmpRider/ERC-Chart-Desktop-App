---
kind: workspace-context
workspace: apps/desktop
package: "@erc-chart/desktop"
---

# Desktop application workspace

## Purpose

Compose the Electron desktop application and provide its application/packaging
entry. The workspace manifest is `package.json`; the implementation is divided
between `src/`, `static/`, and `test/`.

## Inputs and boundaries

- Read the app manifest and the root
  `tools/workspace-boundaries/workspace-contract.json` before changing imports
  or workspace references.
- This workspace composes platform capabilities; privileged lifecycle/security
  work belongs in `packages/electron-main`, the narrow renderer bridge belongs
  in `packages/preload`, and UI composition belongs in `packages/renderer`.
- Use public workspace package exports. Never reach into another workspace's
  `src/` tree or bypass the preload/IPC boundary.

## Process and outputs

- Keep app-specific orchestration and entry wiring here; move reusable domain
  behaviour into the owning package only when the boundary contract allows it.
- Keep static runtime assets in `static/` and app tests in `test/`.
- Deliver source changes with matching tests and updated docs where behaviour or
  operational assumptions change.

## Checks

- `npm run boundaries:check` for workspace/import changes.
- `npm run typecheck` and `npm run build` for TypeScript/build changes.
- `npm run test:unit` includes `apps/desktop/test`; for a focused run after a
  build use `node --test apps/desktop/test/*.test.mjs`.
