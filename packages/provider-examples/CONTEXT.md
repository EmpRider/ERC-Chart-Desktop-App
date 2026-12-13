---
kind: workspace-context
workspace: packages/provider-examples
package: "@erc-chart/provider-examples"
---

# Provider examples workspace

## Purpose

Provide example provider plugins implemented using the public Provider SDK
only.

## Inputs and boundaries

- Read `packages/provider-sdk/CONTEXT.md` and the example plugin manifest before
  changing a provider example.
- Depend on the public SDK surface only. Do not import provider-runtime,
  Electron main, renderer internals, or privileged host APIs.
- Model permissions, configuration, capabilities, and lifecycle through the
  published provider contract.

## Process and outputs

- Keep each example independently understandable and representative of the
  public adapter contract.
- Update examples and their consumer documentation with SDK changes.
- Add conformance coverage where an example introduces new provider behaviour.

## Checks

- `npm run boundaries:check`, `npm run typecheck`, and `npm run build`.
- Run any example-specific tests present in `test/`; this workspace does not
  currently have a dedicated root test script.
