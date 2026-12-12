# ERC-chart Architecture Documentation

> Historical index snapshot dated 2026-12-08. Its draft-status label is superseded by the 2026-07-31 readiness record for the decision to begin implementation. The live [architecture index](../../architecture/README.md) is maintained separately.

Version: 1.0 draft
Date: 2026-12-08
Status: Architecture baseline and full Signal-to-ERC-Chart migration planning

This package defines the from-scratch architecture for **ERC-chart**, a Windows 10/11 x64 desktop charting application. The supplied Signal project is used only as a source of behavioral requirements and protocol evidence; its architecture and source code are not the implementation base.

The SDK implementation decision set introduced here is maintained under Jira Epic `ECDD-79` so subsequent implementation work can trace these decisions back to the Provider SDK and plugin-installer delivery stream. The detailed Provider SDK authoring contract is tracked by `ECDD-207`; the indicator result/complexity/settings reconciliation is tracked by `ECDD-208`. Indicator runtime implementation remains under Epic `ECDD-135`.

## Review order

1. [ERC-chart Architecture Specification](2026-07-30-mvp-architecture-specification-original.md)
2. [Architecture Decisions](../../architecture/decisions.md)
3. [SDK Implementation Decisions](../../architecture/indicator-sdk-design.md)
4. [Provider SDK Implementation Decisions](../../architecture/provider-sdk-design.md)
5. [Reference Feature Catalogue](../../product/reference-feature-catalog.md)
6. [Implementation Backlog](../../roadmap/mvp-implementation-backlog.md)
7. [Complete Trading Platform Backlog](../../roadmap/complete-trading-platform-backlog.md)
8. Contract definitions in `contracts/`

## Package contents

| File                                         | Purpose                                                                                                                                                                                                                                             |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `2026-07-30-mvp-architecture-specification-original.md` | MVP scope, quality attributes, component/process design, data flow, storage, security, testing, and acceptance criteria                                                                                                                             |
| `../../architecture/decisions.md`                  | Accepted and proposed architecture decision records                                                                                                                                                                                                 |
| `../../architecture/indicator-sdk-design.md`            | Detailed SDK/runtime decisions for clean `ta.*` authoring APIs, hidden data plumbing, incremental/MTF dependencies, dynamic provider/indicator configuration, and klinecharts settings synchronization                                              |
| `PROVIDER-../../architecture/indicator-sdk-design.md`   | Detailed provider-plugin authoring contract: minimal adapter API, provider definition/configuration, instrument discovery, history/live normalization, Binomo-derived protocol requirements, and provider-vs-data-service responsibility boundaries |
| `../../product/reference-feature-catalog.md`               | Traceability from the supplied Signal source to MVP and post-MVP phases                                                                                                                                                                             |
| `../../roadmap/mvp-implementation-backlog.md`                  | Canonical MVP and complete Signal user-visible feature migration backlog                                                                                                                                                                            |
| `../../roadmap/complete-trading-platform-backlog.md`       | Detailed CTP task IDs, dependencies, acceptance evidence, selective Signal migration, library adoption and memory-safety plan                                                                                                                       |
| `contracts/erc-contracts.ts`                 | Illustrative TypeScript contracts for market data, providers, indicators, plots, signals, and IPC                                                                                                                                                   |
| `contracts/plugin-manifest.schema.json`      | JSON Schema for installable provider and indicator plugin packages                                                                                                                                                                                  |
| `contracts/workspace.schema.json`            | JSON Schema for the local MVP workspace document; drawing persistence is deliberately absent                                                                                                                                                        |
| `examples/`                                  | Schema-valid example Binomo manifest and four-chart workspace                                                                                                                                                                                       |

## Decision authority

If documents appear to conflict, use this order:

1. Explicit user-confirmed requirements
2. Accepted architecture decisions
3. SDK implementation decisions for SDK/runtime behavior
4. Provider SDK implementation decisions for provider-plugin authoring and provider/data-service boundaries
5. Main architecture specification
6. Contract examples
7. Reference-project behavior

Open decisions are listed in the main specification. They do not block architecture approval, but the release-gating items must be resolved before the MVP is distributed.
