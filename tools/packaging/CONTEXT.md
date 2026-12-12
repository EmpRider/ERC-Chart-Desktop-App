---
kind: directory-context
scope: tools/packaging
---

# Windows packaging and release helpers

## Purpose

Contain Electron Builder configuration, Windows installer preparation/smoke
helpers, packaging contracts, release publishing, and checksum utilities.

## Inputs and boundaries

- Read the root packaging scripts, packaging contract, and release governance
  documents before changing packaging behaviour.
- Distinguish unsigned development packaging from production signing and
  publishing approval. Do not infer release readiness from a successful build.
- Preserve x64/per-user installer assumptions and the explicit no-auto-update
  policy unless an approved architecture/release decision changes them.

## Process and outputs

- Keep packaging deterministic and validate paths, versions, artifacts, and
  checksums before reporting success.
- Treat publishing/signing as separately gated side effects; do not trigger
  them as a side effect of local validation.
- Keep installer smoke and packaging contract tests beside the helpers.

## Checks

- Run targeted tests with `node --test tools/packaging/*.test.mjs`.
- Run `npm run format:check` and `npm run lint` for tooling changes.
- Run `npm run package:win` only when a Windows packaging build is explicitly
  within scope; installer smoke/publish/sign operations remain separate gates.
