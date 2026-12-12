---
kind: workspace-context
workspace: packages/provider-runtime
package: "@erc-chart/provider-runtime"
---

# Provider runtime workspace

## Purpose

Own validated provider package loading and the isolated utility-process
protocol, including staging, trust checks, installation, and supervision.

## Inputs and boundaries

- Read the provider-runtime architecture/security decisions and the machine
  workspace contract before changing package loading or host capabilities.
- The allowed workspace dependencies are contracts and provider-sdk.
- Provider code must not gain direct renderer, SQLite, credential-store, or
  unrestricted network access; privileged capabilities are brokered by host
  services under reviewed permissions.

## Process and outputs

- Validate manifests, package identity, trust/integrity, permission requests,
  protocol messages, and failure cleanup at the boundary.
- Preserve isolated process supervision and deterministic install/activation
  behaviour.
- Test malicious packages, malformed messages, crashes, and rollback paths.

## Checks

- `npm run boundaries:check`, `npm run typecheck`, and `npm run build`.
- `npm run test:unit` includes this workspace's runtime and package-policy tests.
