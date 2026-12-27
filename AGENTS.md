---
kind: instruction-router
scope: repository
---

# Repository agent instructions

This file is the shared entry point for coding agents and contributors. Load the
closest `CONTEXT.md` for the folder being changed instead of reading every
workspace contract.

## Start here

1. Read [README.md](README.md) for the product and repository overview.
2. Read [the documentation portal](docs/README.md) and the
   [monorepo guide](docs/implementation/guides/monorepo.md) when the task touches
   architecture, workspaces, dependencies, or tooling.
3. Read [Pre-Implementation Alignment Guardrails](docs/governance/pre-implementation-alignment-guardrails.md) before any Signal-derived feature, replay/backtest/indicator/TA work, Exit Plan work, cross-package architecture change, or new feature implementation based on prior product behaviour. These rules are mandatory.
4. Read the nearest `CONTEXT.md` before editing a folder.
5. Claude Code reads [CLAUDE.md](CLAUDE.md), which points back to these shared
   rules; do not expect a separate Claude-only toolchain to be configured.

## Authority and boundaries

- Signal is a read-only behavioural/requirements reference only. It is not an implementation foundation, architecture template, code source to port, or legacy compatibility target. Follow [the mandatory pre-implementation guardrails](docs/governance/pre-implementation-alignment-guardrails.md); do not copy Signal source/classes/runtime/APIs or introduce legacy compatibility without an explicit product-owner-approved amendment.
- Preserve approved behaviour, not old implementation. Reimplement or improve it through ERC-native contracts; distinguish fixed-expiry simulation from conventional trade backtesting.
- User-confirmed requirements and accepted architecture decisions outrank
  summaries and historical plans. Follow the source-of-truth order in
  [docs/README.md](docs/README.md).
- `package.json` manifests and
  `tools/workspace-boundaries/workspace-contract.json` define the executable
  workspace/dependency inventory. Do not silently broaden dependencies.
- Import other app/package workspaces through their public package names only;
  do not use deep imports or relative paths that escape a workspace.
- Keep the root `package-lock.json` as the only lockfile. Use Node.js `26.8.1`
  and npm `12.0.2` as pinned by the repository.
- Never assume a third-party agent framework, plugin, MCP server, hook, or CLI
  is installed. Verify project configuration and actual availability first.
- Do not install tools, execute remote packages through `npx`, or change global
  agent configuration unless the user explicitly requests it.
- Root-level `tools/*.mjs` paths are command entrypoints referenced by scripts,
  tests, formatting/lint commands, and CI. Do not move them without updating
  every consumer and validating the result.
- Treat `docs/history/` as historical evidence, not current implementation
  instructions. Check current source and evidence dates before repeating claims.

## Change and verification discipline

- Inspect the current file and its references before editing, moving, or
  deleting it. Preserve unrelated user changes and local-only state.
- Never commit secrets, credentials, local databases, or `.env` files. Validate
  untrusted input at system and process boundaries.
- Prefer the smallest coherent change. Do not reorganize folders only for
  visual symmetry; preserve established workspace boundaries and entrypoints.
- Run `npm run boundaries:check` after workspace, manifest, or import changes.
  Run the relevant formatting, lint, typecheck, build, and tests for the scope;
  the standard root checks are `format:check`, `lint`, `typecheck`, `test:unit`,
  `test:integration`, and `build`.
- Report the exact checks run and their outcomes. Never describe an unrun check
  as passing, or infer release approval from source-level validation.
