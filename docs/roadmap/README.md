# Delivery roadmaps

The MVP backlog and Complete Trading Platform (CTP) programme backlog remain separate detailed plans because their scope boundaries, dependencies, and acceptance evidence differ. This page is their shared navigation reference; it does not merge or erase task identifiers.

## Delivery layers

1. [MVP implementation backlog](mvp-implementation-backlog.md).
2. [Complete Trading Platform backlog](complete-trading-platform-backlog.md).
3. [Quality and release criteria](../quality/verification-release-roadmap.md) — test strategy, acceptance, risks, open decisions, and release sequencing.
4. [Dated ECDD-281–287 traceability snapshot](traceability/2026-12-10-ecdd-281-287-snapshot.md) — historical Jira/source comparison, not current-main verification.

## Mandatory pre-implementation guardrail

Read [Pre-Implementation Alignment Guardrails](../governance/pre-implementation-alignment-guardrails.md) before refining or implementing Signal-derived behaviour, indicator/TA parity, replay/backtesting, Exit Plan, or other cross-cutting features. Signal is a read-only behavioural reference; backlog terminology cannot authorize source migration or legacy compatibility.

## Planning rules

- MVP acceptance is not evidence that CTP capabilities exist.
- CTP items remain proposed/planned until their own source, tests, and delivery evidence prove completion.
- Keep Jira keys, dependencies, owners, blockers, and acceptance criteria in their detailed records.
- Do not infer implementation completion from a design, plan, package directory, or reference-project feature.
- Treat broker execution as blocked unless written provider authorization and independent legal/compliance approval exist; see [risk and execution design](../architecture/risk-and-execution-design.md).
