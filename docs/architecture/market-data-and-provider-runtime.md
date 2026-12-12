# Market data and provider runtime

> Content-preserving split of the original architecture specification. Original section numbering and source wording are retained.

## 10. Runtime data flows

### 10.1 Historical load

```mermaid
sequenceDiagram
    participant UI as Chart renderer
    participant DS as Data service
    participant DB as SQLite cache
    participant PR as Provider process

    UI->>DS: Open series(provider, symbol, timeframe, limit)
    DS->>DB: Read newest cached candles
    DB-->>DS: Cached range
    DS->>PR: Fetch missing historical gaps
    PR-->>DS: Normalized candle batches
    DS->>DS: Validate, merge, de-duplicate
    DS->>DB: Upsert finalized candles
    DS-->>UI: Versioned typed-array snapshot
```

Rules:

- request identity includes provider profile, instrument, timeframe, and a generation number;
- an obsolete response is discarded after symbol/timeframe change;
- equal `(feed, instrument, timeframe, open time)` records use deterministic last-valid-source precedence;
- a building candle is never persisted as finalized;
- a chart receives no more than 100,000 active candles.

### 10.2 Live update and reconnect

```mermaid
stateDiagram-v2
    [*] --> Disconnected
    Disconnected --> Connecting
    Connecting --> Live: authenticated and subscribed
    Connecting --> AuthRequired: credential rejection
    Live --> Reconnecting: close, timeout, or protocol error
    Reconnecting --> Connecting: backoff elapsed
    Reconnecting --> AuthRequired: credential rejection
    Live --> Disconnected: user disconnects
    AuthRequired --> Connecting: credential updated
```

On a live tick:

1. Provider process emits a normalized tick with provider receive time.
2. Data service validates the symbol, timestamp, price, and optional sequence.
3. Duplicate/out-of-order policy is applied.
4. Bounded tick subscribers are notified.
5. Candle builder updates or finalizes affected active timeframes.
6. The canonical series revision increments.
7. Renderer and indicator workers receive compact deltas.
8. The renderer schedules one animation-frame redraw rather than drawing per message.

After reconnect, the data service backfills from the latest finalized bar before accepting the feed as fully Live.

## 11. Canonical market-data model

All timestamps are integer Unix milliseconds in UTC at contract boundaries.

### Candle

- provider/feed ID;
- instrument ID;
- timeframe in positive integer seconds;
- `openTimeMs`;
- optional `closeTimeMs`;
- finite `open`, `high`, `low`, and `close`;
- optional finite `volume`;
- `isFinal`;
- monotonically increasing `revision`.

Required invariants:

- `high >= max(open, close)`;
- `low <= min(open, close)`;
- `openTimeMs` follows the adapter’s alignment rule;
- finalized bars are unique by feed/instrument/timeframe/open time;
- no `NaN`, infinity, or silently coerced invalid number enters the store.

### Tick

- provider/feed ID;
- instrument ID;
- `timeMs`;
- finite `price`;
- optional `bid`, `ask`, `volume`, and provider sequence;
- local receive time for diagnostics.

Volume, bid, and ask are optional capabilities because the supplied Binomo reference does not provide them.

### Derived price sources

The chart/indicator SDK supplies zero-copy or cached arrays for:

- `HL2 = (high + low) / 2`;
- `HLC3 = (high + low + close) / 3`;
- `OHLC4 = (open + high + low + close) / 4`.

## 12. Binomo provider design

### 12.1 Observed protocol evidence

The supplied reference shows:

- historical candles from `https://api.binomo.com/candles/v1/...`;
- live asset ticks from `wss://as.binomo.com/` using a `rics` subscription;
- an authenticated Phoenix-style connection at `wss://ws.binomo.com/?v=2&vsn=2.0.0`;
- Binomo historical `created_at` treated as candle close time, with opening time derived by subtracting the timeframe;
- UTC/epoch-aligned custom timeframe aggregation;
- retry/backoff and backward chunk pagination.

The TypeScript adapter must reproduce confirmed protocol semantics, not copy the browser hook or Python implementation.

### 12.2 Production constraints

- TLS certificate validation is always enabled.
- No “browser mimic,” weak-cipher override, or certificate-verification bypass is permitted.
- No hard-coded cookie, token, or device identifier is permitted.
- Credentials are referenced as `authtoken` and `device_id` in the provider profile and retrieved from Credential Manager.
- Logs redact cookies, authorization headers, query secrets, and device identifiers.
- Endpoint and protocol changes produce a clear Provider Incompatible state rather than silently falling back to a browser hook.

### 12.3 Protocol validation spike

Before full provider implementation, verify on a test account:

1. current TLS compatibility without disabled verification;
2. required authentication fields and expiry/renewal behavior;
3. instrument discovery or the source of an initial instrument catalogue;
4. historical endpoint pagination, timestamp semantics, and rate limits;
5. live subscription format, heartbeat, reconnect, and sequence behavior;
6. native and safely derived timeframes;
7. provider terms and permission to use the protocol in a distributed desktop client.

Binomo endpoints observed in the reference appear to be private implementation interfaces rather than a documented stable public SDK. Protocol drift is therefore a high product risk and must remain isolated inside the adapter.

\n