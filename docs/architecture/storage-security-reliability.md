# Storage, security, reliability, and observability

> Content-preserving split of the original architecture specification. Original section numbering and source wording are retained.

## 16. Local storage design

### 16.1 Locations

Use Windows per-user application data:

```text
%LOCALAPPDATA%\ERC-chart\
  data\erc-chart.sqlite3
  plugins\<kind>\<id>\<version>\
  logs\
  temp\
```

Secrets are not stored in this tree.

### 16.2 Logical SQLite schema

| Table                | Key/purpose                                                                   |
| -------------------- | ----------------------------------------------------------------------------- |
| `schema_migrations`  | Applied database versions                                                     |
| `provider_profiles`  | Non-secret profile metadata and Credential Manager target reference           |
| `instruments`        | Provider instrument catalogue and metadata                                    |
| `candles`            | `(feed_id, instrument_id, timeframe_sec, open_time_ms)` unique finalized bars |
| `series_cache_state` | Range, revision, last synchronization, and retention metadata                 |
| `workspaces`         | Versioned local workspace JSON and timestamps                                 |
| `plugins`            | Installed versions, kind, trust, status, manifest, and hash                   |
| `plugin_permissions` | Reviewed permission grants                                                    |
| `app_settings`       | Versioned application settings                                                |
| `diagnostic_events`  | Bounded, redacted local events when local diagnostics are enabled             |

Raw ticks and session drawing objects are not persisted in the MVP.

### 16.3 Candle retention and queries

- active retrieval hard limit: 100,000 candles per series;
- finalized bars stored only;
- batched prepared upsert transaction;
- newest-N retrieval through a covering series/time index;
- cache pruning by per-series limit in MVP;
- corrupted or semantically invalid cache rows are quarantined or deleted and can be fetched again.

### 16.4 Multi-instance coordination

ERC-chart does not take a single-instance lock. Each instance has its own processes and workspace session but accesses the same per-user database.

Use:

- SQLite WAL mode;
- short write transactions;
- a busy timeout and bounded retry;
- idempotent unique-key upserts;
- no network or long calculations inside a transaction;
- instance IDs in workspace-session metadata;
- atomic last-writer-wins only for explicitly shared settings.

If the same workspace is open in two instances, each instance saves to its own session copy. The user must explicitly overwrite the named workspace to avoid silent state loss.

## 17. Credential design

Provider secrets are stored as Generic Credentials in Windows Credential Manager using stable targets such as:

```text
ERC-chart/provider/<provider-id>/<profile-id>
```

Rules:

- secret fields never enter workspace, plugin manifest, SQLite, argv, environment variables, crash text, or normal logs;
- renderer sends secret values only through a narrow secure profile API;
- main writes/reads Credential Manager and sends required fields to the provider process over IPC;
- plugin code receives only fields declared by its manifest and approved by the user;
- values are retained in memory for the shortest practical connection lifetime;
- deletion of a provider profile deletes the associated credential;
- failure to access Credential Manager fails closed; plaintext fallback is forbidden.

The credential embedded in the supplied Python reference must be treated as compromised and rotated if it was ever valid.

## 18. Security architecture and threat controls

| Threat                             | Primary controls                                                                                                         |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Renderer/XSS obtains native access | Local custom protocol, CSP, sandbox, context isolation, Node disabled, narrow preload API                                |
| IPC spoofing or malformed messages | Sender validation, allowlisted channels, schema validation, request generation/revision checks                           |
| Malicious ZIP path traversal       | Staging, canonical path checks, link/reparse rejection, quotas, atomic activation                                        |
| Malicious indicator                | Node-disabled Web Worker, CSP network denial, typed API, output quotas, timeout/termination                              |
| Malicious provider                 | Production trust/signature requirement, separate process, permission declaration, secret scoping, Developer Mode warning |
| Credential theft from files/logs   | Windows Credential Manager, redaction, no secret persistence or argv/env                                                 |
| Network interception               | HTTPS/WSS only, normal certificate verification, no insecure-content setting                                             |
| Provider protocol drift            | Adapter isolation, contract tests, explicit incompatible state, no browser-hook fallback                                 |
| Resource exhaustion                | Per-chart/plugin limits, worker budgets, bounded queues, bounded tick buffers, cache limits                              |
| Database races/corruption          | WAL, transactions, constraints, migrations, busy timeout, rebuildable cache                                              |
| Untrusted navigation               | Deny arbitrary navigation, window creation, downloads, and external-protocol opening                                     |
| Supply-chain compromise            | Locked dependencies, integrity checks, software composition analysis, reproducible release manifest, code signing        |

Local rotating logs are allowed for support, but remote crash reporting and analytics are excluded. Logs must default to metadata and error codes, not raw provider frames.

## 19. Reliability and error handling

### Provider failure

- status changes immediately;
- stale chart data remains visually identified;
- reconnect uses exponential backoff with jitter and an upper bound;
- authentication failures do not retry indefinitely;
- resubscription is followed by history gap repair;
- repeated protocol-invalid messages trip a circuit breaker and mark the adapter incompatible.

### Indicator failure

- one worker failure affects one indicator instance;
- the last valid result may remain visible but is marked stale;
- automatic restart is bounded;
- repeated failure disables the instance;
- unrelated charts and indicators continue.

### Storage failure

- read-only degradation is allowed when safe;
- cache corruption is rebuildable from provider history;
- workspace writes use an atomic replacement/transaction;
- a failed migration leaves the previous database version intact or produces a clear recovery action;
- secrets never fall back to SQLite.

### Renderer failure

- main records a redacted local diagnostic;
- the affected window may be recreated;
- provider and data services are shut down or rebound deterministically;
- normal shutdown flushes pending workspace and finalized-candle writes.

## 20. Observability without telemetry

The MVP has local-only diagnostics:

- connection state transitions and durations;
- provider reconnect/error counts;
- cache hit/miss and gap-repair counts;
- candle validation rejection counts;
- chart frame-time percentiles;
- indicator calculation duration, timeout, restart, and output size;
- IPC queue depth and dropped stale messages;
- SQLite busy and migration events;
- application version, plugin IDs/versions, and contract versions.

No token, cookie, authorization header, full raw frame, personal account identifier, or trade data is logged. Exporting a support bundle is a later user-invoked capability unless required during MVP testing.

\n