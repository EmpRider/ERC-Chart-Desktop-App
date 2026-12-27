# Architecture

This is the current architecture entry point. The original combined MVP specification has been split into smaller, content-preserving documents.

## Architecture documents

- [System architecture and process boundaries](system-architecture.md)
- [Market data and provider runtime](market-data-and-provider-runtime.md)
- [Chart, indicator, and plugin architecture](chart-indicator-plugin-architecture.md)
- [Storage, security, reliability, and observability](storage-security-reliability.md)
- [Indicator SDK implementation decisions](indicator-sdk-design.md)
- [Provider SDK implementation decisions](provider-sdk-design.md)
- [Architecture decision records](decisions.md)
- [Pre-implementation alignment guardrails](../governance/pre-implementation-alignment-guardrails.md) — mandatory boundary for using Signal as a read-only behavioural reference.
- [Frozen contract baseline v1](contracts/contract-baseline-v1.md)
- [Risk and execution design](risk-and-execution-design.md)

## Related references

- [Product requirements](../product/requirements.md)
- [Reference feature catalogue](../product/reference-feature-catalog.md) — behavioural inventory of the supplied Signal reference, not an instruction to port its architecture.
- [Verification and release criteria](../quality/verification-release-roadmap.md)
- [Delivery roadmaps](../roadmap/README.md)
- Contracts: [ERC contract sketch](contracts/erc-contracts.v1.ts), [plugin manifest](contracts/plugin-manifest.schema.json), [workspace schema](contracts/workspace.schema.json).
- Examples: [Binomo provider manifest](examples/binomo-provider.plugin.json), [sample workspace](examples/sample-workspace.json).

## Decision authority

ADR-015 supersedes ADR-004's custom Canvas chart proposal and selects klinecharts. The [pre-development readiness record](../history/architecture/2026-07-31-pre-development-readiness-record.md) superseded the original specification's draft review label for the decision to begin implementation; it did not close technical spikes expressly deferred to later milestones.

The original specification and legacy architecture index remain under [history](../history/README.md), not as current entry points.
