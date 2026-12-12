---
kind: workspace-context
workspace: packages/indicator-runtime
package: "@erc-chart/indicator-runtime"
---

# Indicator runtime workspace

## Purpose

Own indicator worker lifecycle, dependency graph evaluation, execution budgets,
incremental synchronization, and result validation.

## Inputs and boundaries

- Read the indicator-runtime design and `package.json` before changing worker
  protocols, data revisions, or runtime contracts.
- The executable dependency contract currently permits contracts and
  indicator-sdk. Do not add dependencies or imports outside the approved graph.
- `packages/indicator-runtime/src/worker-entry.ts` is the explicitly approved
  non-literal dynamic-import exception. Do not expand that exception casually.

## Process and outputs

- Keep worker messages typed and validate identity, generation/revision,
  resource budgets, and result shapes at runtime boundaries.
- Preserve deterministic fallback/resynchronization when incremental updates
  cannot be safely applied.
- Test success, malformed output, stale messages, worker failure, and recovery.

## Checks

- `npm run boundaries:check`, `npm run typecheck`, and `npm run build`.
- `npm run test:unit` includes this workspace's runtime tests.
