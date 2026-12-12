---
kind: tool-workspace-context
workspace: tools/delivery-governance
package: "@erc-chart/delivery-governance"
---

# Delivery governance workspace

## Purpose

Implement repository and pull-request delivery policy validation, Markdown
checks, and evidence/governance tooling.

## Inputs and boundaries

- Read this workspace's `package.json`, its `src/` entrypoints, and
  `docs/governance/delivery-governance.md` before changing policy behaviour.
- Keep repository policy machine-checkable and consistent with workflow
  configuration; distinguish automated evidence from human approval.
- Do not loosen a release or PR gate merely to make a check pass.

## Process and outputs

- Keep validation messages actionable and identify the failed rule/evidence.
- Preserve deterministic repository/PR validation and Markdown lint behaviour.
- Update governance docs and fixtures when policy semantics change.

## Checks

- `npm run test --workspace @erc-chart/delivery-governance`.
- `npm run validate:repository --workspace @erc-chart/delivery-governance` and
  `npm run lint:markdown --workspace @erc-chart/delivery-governance` as relevant.
- Run `npm run lint` for the root integration check.
