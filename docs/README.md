# ERC-Chart documentation

This is the documentation entry point. Documents are arranged by purpose rather than by the workflow or tool that originally produced them.

## Start here

- [Product requirements](product/requirements.md) — MVP goals, boundaries, user-visible requirements, quality attributes, and success definition.
- [Architecture](architecture/README.md) — system boundaries, data flow, provider/indicator/plugin design, storage, security, and decision records.
- [Roadmap](roadmap/README.md) — MVP delivery and the larger Complete Trading Platform programme.
- [Implementation guides](implementation/README.md) — contributor guidance and current validation/evidence records.
- [Delivery governance](governance/delivery-governance.md) — CI gates, review policy, calibration rules, and evidence requirements.
- [Pre-implementation alignment guardrails](governance/pre-implementation-alignment-guardrails.md) — mandatory Signal-reference boundary, audit findings, Exit Plan requirements, traceability rules, and implementation gates.
- [Quality and release criteria](quality/verification-release-roadmap.md) — test strategy, acceptance gates, risks, open decisions, and release sequence.
- [Release history](releases/CHANGELOG.md).
- [Historical records](history/README.md) — dated designs, plans, superseded decisions, and snapshots.

## Source-of-truth order

When documents disagree, use this order:

1. Explicit user-confirmed product requirements.
2. Accepted architecture decision records and later approved amendments.
3. Mandatory [pre-implementation alignment guardrails](governance/pre-implementation-alignment-guardrails.md) for Signal-reference boundaries and pre-implementation gates.
4. Indicator SDK design decisions for indicator behaviour.
5. Provider SDK design decisions for provider authoring and host boundaries.
6. Current split product/architecture/quality specifications.
7. Frozen contract baseline and machine-readable schemas.
8. Roadmap/backlog documents for delivery sequencing and task evidence; they cannot override the preceding requirements/decisions.
9. Reference catalogue and supplied Signal source inventories for behavioural comparison only.
10. Dated history documents as evidence of earlier intent or decisions, not current instructions.

A historical plan or snapshot never proves that the current branch still matches it. Check the referenced commit, PR, Jira issue, and current source before relying on time-sensitive implementation claims.

## Validation freshness

Detailed recorded validation dates and limitations are stated in their evidence documents. This documentation migration does not rerun historical application tests or turn old measurements into current-head evidence.
