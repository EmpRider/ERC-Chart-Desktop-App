---
kind: tool-workspace-context
workspace: tools/workspace-boundaries
package: "@erc-chart/workspace-boundaries"
---

# Workspace boundary contract

## Purpose

Own the executable inventory and validation of npm workspaces, TypeScript
project references, declared dependencies, source imports, toolchain pins, and
the single-lockfile rule.

## Inputs and boundaries

- `workspace-contract.json` is the machine-readable source for approved package
  relationships and tool workspaces; package manifests and tsconfigs must agree
  with it.
- Treat changes here as architecture changes. Do not add a dependency or
  workspace solely to silence a failing check.
- Keep validation independent of generated build output where possible.

## Process and outputs

- Update the contract, relevant manifests/project references, and focused
  boundary tests together when an approved workspace graph changes.
- Keep errors specific enough to identify the offending workspace/import/path.
- Maintain the root CLI as the single boundary check entrypoint.

## Checks

- `npm run boundaries:check`.
- `npm run test --workspace @erc-chart/workspace-boundaries`.
- Run `npm run lint` after contract/parser changes.
