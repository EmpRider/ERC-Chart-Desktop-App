---
kind: directory-context
scope: tools/indicator-authoring
---

# Indicator authoring compiler helpers

## Purpose

Contain helper modules for transforming and compiling indicator-authoring
source into the supported SDK/runtime representation. The directory is not a
standalone npm workspace.

## Inputs and boundaries

- Read the public Indicator SDK design, the root build scripts, and all callers
  before changing transform behaviour.
- Keep transforms deterministic and scoped to supported authoring syntax; do
  not silently reinterpret unsupported source constructs.
- Keep runtime execution and renderer state out of compiler helpers.

## Process and outputs

- Preserve source locations, identity semantics, and reproducible output where
  those are part of the compiler contract.
- Root-level `tools/indicator-authoring-*.mjs` files are current entrypoints;
  this folder contains their reusable implementation modules.
- Add focused fixtures for accepted syntax, rejected syntax, and regressions.

## Checks

- Run the relevant root indicator-authoring tests and `npm run test:unit` where
  SDK/runtime behaviour is affected.
- Run `npm run lint` and `npm run format:check` for source changes.
