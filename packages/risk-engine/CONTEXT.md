---
kind: workspace-context
workspace: packages/risk-engine
package: "@erc-chart/risk-engine"
---

# Risk engine workspace

## Purpose

Evaluate pre-trade risk, enforce kill switches, and route execution decisions.
This workspace does not contain a live broker integration.

## Inputs and boundaries

- Read the risk/execution architecture and accepted risk policy before changing
  limits, state transitions, or routing behaviour.
- The machine workspace contract currently permits shared contracts only.
- Keep the risk engine deterministic and policy-focused. Do not add broker
  connectivity, credential handling, or privileged network access here.

## Process and outputs

- Fail closed when risk inputs are missing, invalid, stale, or outside policy.
- Keep kill-switch and approval paths explicit, observable, and testable.
- Add tests for boundary values, rejected orders, kill-switch transitions, and
  routing outcomes; do not imply production trading readiness from unit tests.

## Checks

- `npm run boundaries:check`, `npm run typecheck`, and `npm run build`.
- `npm run test:unit` includes risk evaluation and router tests.
