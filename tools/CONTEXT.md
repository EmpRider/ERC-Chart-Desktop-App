---
kind: directory-context
scope: tools
---

# Repository tooling

## Purpose

Contain build, validation, development, performance, smoke-test, and release
tooling used by root package scripts and CI.

## Inputs and boundaries

- Read the root `package.json` before changing a tool: scripts call many files by
  exact path, and `format:check`/`lint` also enumerate specific tool paths.
- Only `tools/delivery-governance` and `tools/workspace-boundaries` are registered
  tool workspaces. The other subdirectories are supporting code groupings.
- Root-level `tools/*.mjs` files are stable command entrypoints. Do not move or
  rename them based on aesthetics; find and update every consumer first.

## Process and outputs

- Keep each tool focused on one operational job and preserve its exit-code and
  output contract for scripts/CI.
- Put cohesive helper internals in their existing domain folder while keeping
  current command entrypoints stable.
- Add or update tests for changed command behaviour and document destructive or
  release-affecting operations.

## Checks

- Run the affected root command and relevant targeted tests.
- Run `npm run format:check`, `npm run lint`, and `npm run boundaries:check` for
  broad tooling changes.
