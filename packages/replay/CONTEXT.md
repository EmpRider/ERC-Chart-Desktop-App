---
kind: workspace-context
workspace: packages/replay
package: "@erc-chart/replay"
---

# Replay and backtest workspace

## Purpose

Provide a deterministic replay clock and backtest simulation over ERC market
data.

## Inputs and boundaries

- Read the replay/backtest design and contract definitions before changing
  event ordering, clock semantics, or simulation inputs.
- The machine workspace contract currently permits shared contracts only.
- Replay must remain deterministic and must not introduce live broker or
  external execution connectivity.

## Process and outputs

- Keep time advancement, input ordering, and simulation results reproducible
  from the same market-data inputs and configuration.
- Keep simulation semantics distinct from production order execution.
- Add fixed-fixture tests for ordering, timing, and backtest result behaviour.

## Checks

- `npm run boundaries:check`, `npm run typecheck`, and `npm run build`.
- `npm run test:unit` includes replay and backtest tests.
