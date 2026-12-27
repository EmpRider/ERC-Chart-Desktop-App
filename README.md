# ERC-Chart Desktop App

ERC-Chart is a Windows 10/11 x64 TypeScript/Electron desktop charting application. Source version 1.1.4 includes provider/history integration, klinecharts, the Indicator SDK v2 runtime, plugin management, recoverable workspace sessions, and integrated drawing tools.

The product uses Binomo as its first market-data provider. The application is designed around four chart slots per window, isolated provider/indicator execution, secure credential handling, and a canonical data-service boundary.

## Project documentation

Start with the [documentation portal](docs/README.md). It links product requirements, architecture, contracts, implementation guides, validation evidence, roadmaps, governance rules, and dated historical design records.

Repository contributors and coding agents should read [AGENTS.md](AGENTS.md) for the shared navigation and change rules. Claude Code also reads [CLAUDE.md](CLAUDE.md), which points to the same instructions.

Key references:

- [Product requirements and MVP scope](docs/product/requirements.md)
- [Architecture index](docs/architecture/README.md)
- [MVP and complete-platform roadmap](docs/roadmap/README.md)
- [Implementation guides](docs/implementation/README.md)
- [Data-integrity validation evidence](docs/implementation/validation/data-integrity-phase6-validation.md)
- [Indicator SDK v2 status and evidence](docs/implementation/validation/indicator-sdk-v2-status-and-evidence.md)
- [Delivery governance](docs/governance/delivery-governance.md)
- [Pre-implementation alignment guardrails](docs/governance/pre-implementation-alignment-guardrails.md)
- [Release changelog](docs/releases/CHANGELOG.md)

## Validation and release status

The latest detailed data-integrity validation record in this repository is dated 2026-09-08; its Phase 6 operator checks remain distinct. On 2026-12-12, the automated root checks were rerun, replay and risk-engine were registered as workspaces, and the performance command was updated to run the synthetic benchmark suite plus native Electron runtime smoke checks (each with a 15-second readiness budget). This does not replace the specified four-chart/100,000-candle workload with frame-time, tick-to-paint, CPU, memory, and queue-depth measurements on the approved minimum PC. Installer packaging/smoke/checksum, production signing, hardware approval, provider approval, and final cache policy remain separate release/owner gates.

Automatic updates remain excluded and production signing remains gated. Do not infer installer readiness or current release approval from source version 1.1.4.

## Development

Install the Node.js version pinned in .nvmrc, then run npm ci from the repository root before using the root quality commands.
