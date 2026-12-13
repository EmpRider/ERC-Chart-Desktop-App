---
kind: directory-context
scope: tools/application-gates
---

# Application gates helpers

## Purpose

Hold small application-gate helper modules. This directory is not a standalone
npm workspace; it is part of the root tooling surface.

## Inputs and boundaries

- Read the caller and the relevant root governance/script before changing a
  gate's contract.
- Preserve the distinction between an automated check, a deferred/manual gate,
  and a release-owner approval. A helper must not silently convert one into
  another.
- Keep interfaces narrow and avoid introducing a second policy source.

## Process and outputs

- Make gate state and failure reasons explicit to the caller.
- Add tests at the owning root test layer when behaviour is added or changed.

## Checks

- Run the root command/test that consumes the helper, then `npm run lint` and
  `npm run format:check` when its source changes.
