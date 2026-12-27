# Signal-to-ERC-Chart Reference Feature Catalogue

Version: 2.0 draft
Inventory snapshot: Signal `master` at `c2390644d943335a83c3efbdb7d9a64237534e21` (read-only inspection, 2026-12-08)
Purpose: Historical read-only inventory of Signal behaviour used to derive ERC-native requirements, acceptance fixtures, replacements, improvements, or explicit exclusions. This is not a source-migration plan.

> **Read-only constraint confirmed:** The Signal project at `d:\Trading\binomo\Signal` was inspected read-only. No file in Signal was created, modified, renamed, or deleted. No Signal dependency, build config, Git history, or working-tree change was made.

---

## 1. Scope and interpretation

This catalogue is a dated Signal source/feature inventory. Its snapshot commit is older than the Signal main HEAD inspected in the 2026-12-27 pre-implementation audit; therefore it is not a complete current-head inventory or current ERC status report. Refresh the inventory against the exact Signal commit before using it to scope new work.

The product requirement is to account for approved, safe, user-visible behaviour and give each capability a preserve/reimplement, improve, replace, exclude, or unresolved disposition. It is NOT a requirement to preserve Signal source, userscript packaging, custom chart renderer, IndexedDB implementation, browser memory model, internal classes, old indicator types, or old APIs. Follow the [mandatory pre-implementation guardrails](../governance/pre-implementation-alignment-guardrails.md).

**Disposition labels** (every catalogue row ends in exactly one):

| Label                        | Meaning                                                           |
| ---------------------------- | ----------------------------------------------------------------- |
| **IMPLEMENTED**              | working implementation found in Signal source/tests               |
| **PARTIALLY_IMPLEMENTED**    | only some expected behavior implemented                           |
| **EXPERIMENTAL**             | experimental / unstable functionality                             |
| **DEPRECATED**               | explicitly deprecated functionality                               |
| **INACTIVE_OR_UNREFERENCED** | implementation exists but no active production usage established  |
| **DOCUMENTED_ONLY**          | described in docs, no implementation found                        |
| **TEST_ONLY**                | appears in tests/fixtures, no confirmed production implementation |
| **UNKNOWN**                  | insufficient evidence to establish status                         |

The authoritative task details and acceptance evidence are in [`../roadmap/mvp-implementation-backlog.md`](../roadmap/mvp-implementation-backlog.md) and [`../roadmap/complete-trading-platform-backlog.md`](../roadmap/complete-trading-platform-backlog.md). `CTP-###` references below point to the latter task IDs.

---

## 2. Executive feature overview

| Domain                    | Major capabilities                                                                                                                                                                                       | Subsystems                                                                                                                         |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Charting & visualization  | Candlestick rendering (OHLC bodies/wicks), crosshair, layout, status/tooltip UI, replay controls                                                                                                         | `CandlestickChart`, `ChartRenderer`, `ChartLayout`, `ChartInteraction`, `Crosshair`, `SharedChartView`                             |
| Market data & candles     | Columnar OHLC store (Float64), UTC epoch-ms, last-write-wins duplicates, live tick → finalize, historical bulk load, timeframe aggregation, MTF resolution                                               | `CandleDataStore`, `CandleAccessor`, `ChartDataManager`, `ChartStateManager`, `MTFResolver`, `RuntimeCandleState`, `ExecutionMode` |
| Technical analysis        | 36 public TA functions, incremental kernels, Pine-like authoring API, stateful series                                                                                                                    | `src/ta/*`, `src/framework/*`, `src/ta/incremental.js`                                                                             |
| Indicators                | 8 built-ins + 21 plugin indicators; registration/registry; plugin.json authoring; plot primitives                                                                                                        | `src/indicators/v2/*`, `src/registry/availableIndicators.js`, `src/plot/*`                                                         |
| Signal generation         | Binary BUY/SELL detection, per-timestamp dedup, hedge mode, next-candle entry, signal flow metrics, diagnostics                                                                                          | `BinarySignalCollector`, `BacktestingEngine._collectSignalsFromIndicator`, `SignalTracker`, `SignalProcessor`                      |
| Replay & backtesting      | Historical replay (cursor, play/pause/step/seek/speed), fixed-expiry backtest (entry next-candle open, exit next-candle close, 1-candle duration), outcome/win-loss/flat, payout 82% default             | `ChartReplayEngine`, `ReplayUI`, `BacktestingEngine`, `BacktestingUI`, `BacktestingExecutor`                                       |
| Trading & stake           | Original / loss-martingale / win-martingale / win+loss stake modes, live stake engine, sequence IDs, reset conditions                                                                                    | `src/core/backtestingMoney/*`, `src/executor/core/LiveStakeEngine.js`, `src/executor/core/stakeModes/*`                            |
| Trade execution           | Userscript executor: WS interception on ws.binomo.com, DOM trade placement, cookie-based auth, result monitoring (WS/candle/API fallback), trade history grouping                                        | `TradeExecutor`, `SignalProcessor`, `TradeResultMonitor`, `WebSocketManager`, `TradeHistoryAPI`, `TradeGrouping`, `DOMManager`     |
| Portfolio & P&L           | Backtest balance simulation, drawdown, sequence summary, win/loss stats, JSON export of backtest stats                                                                                                   | `backtestingMoney.js`, `simulateBalance`, `BacktestingUI` downloadStatsJson                                                        |
| Optimizer                 | Grid/matrix/staged sweep scripts, seed/profile handling, HTML/JSON reporting, config import back into indicator/workspace                                                                                | `optimizer/scripts/*`, `optimizer/README.md`                                                                                       |
| Persistence               | IndexedDB `BinomoChartDB` (candles/indicators/chart_state/executor_config/executor_data/ui_state), localStorage executor config, indicator settings storage, write queue (no-op), no migration/retention | `UnifiedIndexedDBStorage`, `ConfigManager`, `IndicatorSettingsStorage`, `ChartStateManager`, `WriteQueue`                          |
| UI & workflows            | Executor settings panel, toast notifications, backtest modal (dashboard/summary/simulation/trades), replay UI, indicator config modal                                                                    | `ExecutorUI`, `ToastNotification`, `BacktestingUI`, `ReplayUI`, `IndicatorConfigUI`                                                |
| Performance & reliability | Performance monitor, bounded typed-array candle store, worker backtest bridge, CSP `default-src 'none'`, no retention/TTL (risk)                                                                         | `PerformanceMonitor`, `CandleDataStore` capacity, `compute/v1/` worker bundles                                                     |

---

## 3. Repository coverage and evidence method

**Source repository:** `d:\Trading\binomo\Signal`, branch `master`, commit `c2390644d943335a83c3efbdb7d9a64237534e21`, working tree clean except untracked `.codegraph/`.

**First-party file inventory** (excluding `node_modules`, `dist`, `.edge-devtools-profile`, `.git`, `.history`, `.idea`, `.taskmaster`, `.cursor`, `.claude`, `.qwen`, `.superpowers`, `.agents`, `.codegraph`, `.github`, `optimizer` generated sweep outputs):

| Category                            | Count | Notes                                                                                                                                          |
| ----------------------------------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| First-party source files (non-test) | 201   | under `src/` (179 `.js` + 21 `plugin.json` + 1 `.orig` = `src/plot/functions/plot.js.orig`)                                                    |
| First-party test files              | 98    | `97` under `src/core/runtime/__tests__/` (incl. `runtime-test-helpers.js`), `1` under `src/ui/__tests__/` (`BacktestingUIBalanceSync.test.js`) |
| Pine reference scripts              | 4     | `ADX-DI Profile.pine`, `ATR Rope.pine`, `Autonomous Recursive Moving Average.pine`, `RSI Footprint Profile.pine`                               |
| Optimizer scripts                   | ~10   | grid/matrix/staged sweep + split/bridge scripts                                                                                                |
| Executor docs                       | 4     | CODEBASE_ANALYSIS_REPORT, EDGE_CASE_ROBUST_HANDLING_REPORT, PARTIAL_RECOVERY_BUG_REPORT_ARCHIVED, UI_OPTIMIZATION_REPORT                       |

**Coverage methodology:** read-only static inspection of every first-party `src/` file plus rollup config, package.json, scripts, docs, pine scripts, optimizer scripts, root config. Evidence conventions: file:line refs; production implementation > tests > integration call sites > config/examples > documentation > interpretation. Discrepancies flagged as AMBIGUOUS.

**Coverage limitations:**

- `optimizer/` generated sweep outputs (JSON/JSONL/LOG/MD grid results) were enumerated but not individually read as features; sweep _scripts_ were read.
- Test _bodies_ were inspected where sampled; not all 98 tests executed.
- Runtime behavior (actual indicator values, WS message shapes) not executed — source-reconstructed only.
- Indicator v2 plugin-level details: the 21 `plugin.json` set is verified complete. All 21 plugin `main.js` files were re-inspected on 2026-12-09; §6.2 carries corrected per-plugin defaults/formulas for the 7 previously-partial plugins (`choppiness-index`, `forecast-oscillator`, `mtf-ema`, `next-1m-candle`, `next-1m-candle-dual-ma`, `zero-lag-macd`, `arma`). Caveat: framework helper internals (`div`, `ema`, `series`, `security`, `signal`) were not re-derived in that pass, so NaN guards inside helpers remain assumed, not independently verified.

---

## 4. Complete product feature map

| Feature ID | Domain      | Name                                                                  | Status                   | Confidence |
| ---------- | ----------- | --------------------------------------------------------------------- | ------------------------ | ---------- |
| F-01       | Charting    | Candlestick rendering (OHLC body/wick, up/down color)                 | IMPLEMENTED              | HIGH       |
| F-02       | Charting    | Crosshair, layout, status/tooltip UI                                  | IMPLEMENTED              | HIGH       |
| F-03       | Market data | CandleDataStore columnar OHLC store, capacity-bound                   | IMPLEMENTED              | HIGH       |
| F-04       | Market data | Live tick → finalize → new building candle                            | IMPLEMENTED              | HIGH       |
| F-05       | Market data | Historical bulk load, sort, trim, baseIndex                           | IMPLEMENTED              | HIGH       |
| F-06       | Market data | Timeframe parsing & period alignment                                  | IMPLEMENTED              | HIGH       |
| F-07       | Market data | MTF resolution: confirmed/rolling/live policies                       | IMPLEMENTED              | MEDIUM     |
| F-08       | Market data | Anti-lookahead HTF guard                                              | IMPLEMENTED              | MEDIUM     |
| F-09       | TA          | 36 public TA functions                                                | IMPLEMENTED              | HIGH       |
| F-10       | TA          | Incremental O(1) kernels for subset                                   | PARTIALLY_IMPLEMENTED    | HIGH       |
| F-11       | TA          | Pine-like authoring API                                               | IMPLEMENTED              | HIGH       |
| F-12       | Indicators  | 8 built-in indicators                                                 | IMPLEMENTED              | HIGH       |
| F-13       | Indicators  | 21 plugin indicators                                                  | IMPLEMENTED              | MEDIUM     |
| F-14       | Indicators  | Indicator registration + class registry (localStorage restore)        | IMPLEMENTED              | HIGH       |
| F-15       | Signal      | BUY/SELL detection from registrations & signal arrays                 | IMPLEMENTED              | HIGH       |
| F-16       | Signal      | Per-timestamp dedup (incl. hedge both sides)                          | IMPLEMENTED              | HIGH       |
| F-17       | Signal      | Signal validity/expiry = next finalized candle                        | IMPLEMENTED              | HIGH       |
| F-18       | Backtest    | Entry next-candle open / exit next-candle close, 1-candle duration    | IMPLEMENTED              | HIGH       |
| F-19       | Backtest    | Outcome win/loss/flat, payout 82% default, loss -100%                 | IMPLEMENTED              | HIGH       |
| F-20       | Backtest    | No lookahead; finalized-only candles                                  | IMPLEMENTED              | HIGH       |
| F-21       | Backtest    | Diagnostics, skip reasons, signal flow metrics                        | IMPLEMENTED              | HIGH       |
| F-22       | Stake       | Original / Loss Martingale / Win Martingale / Win+Loss modes          | IMPLEMENTED              | HIGH       |
| F-23       | Stake       | Sequence IDs, reset conditions, mgPhase                               | IMPLEMENTED              | HIGH       |
| F-24       | Stake       | Martingale recovery ledger (post-hoc reporting)                       | PARTIALLY_IMPLEMENTED    | MEDIUM     |
| F-25       | Replay      | Cursor, play/pause/step/seek/speed, signal markers                    | IMPLEMENTED              | HIGH       |
| F-26       | Replay      | Independent replay chart/session state                                | IMPLEMENTED              | HIGH       |
| F-27       | Execution   | Userscript executor bootstrap + chart-library wait                    | IMPLEMENTED              | HIGH       |
| F-28       | Execution   | WS interception on ws.binomo.com                                      | IMPLEMENTED              | HIGH       |
| F-29       | Execution   | DOM trade placement (amount input / CALL / PUT buttons)               | IMPLEMENTED              | HIGH       |
| F-30       | Execution   | Cookie-based auth (device_id/authtoken)                               | IMPLEMENTED              | HIGH       |
| F-31       | Execution   | Result monitoring: WS / candle / API fallback                         | IMPLEMENTED              | HIGH       |
| F-32       | Execution   | Trade grouping by open minute; net P/L; streak analysis               | IMPLEMENTED              | HIGH       |
| F-33       | P&L         | Backtest balance simulation, drawdown, sequence summary               | IMPLEMENTED              | HIGH       |
| F-34       | P&L         | JSON export of backtest stats                                         | IMPLEMENTED              | HIGH       |
| F-35       | Optimizer   | Grid/matrix/staged sweep scripts                                      | IMPLEMENTED              | MEDIUM     |
| F-36       | Optimizer   | Seed/profile import/export, HTML/JSON reporting                       | IMPLEMENTED              | MEDIUM     |
| F-37       | Persistence | IndexedDB BinomoChartDB schema (6 stores)                             | IMPLEMENTED              | HIGH       |
| F-38       | Persistence | localStorage executor config (fixed field list; payout NOT persisted) | IMPLEMENTED              | HIGH       |
| F-39       | Persistence | Indicator settings storage                                            | IMPLEMENTED              | HIGH       |
| F-40       | Persistence | No migration/retention/TTL; write queue no-op                         | PARTIALLY_IMPLEMENTED    | HIGH       |
| F-41       | UI          | Executor settings panel + toast notifications                         | IMPLEMENTED              | HIGH       |
| F-42       | UI          | Backtest modal dashboard/summary/simulation/trades                    | IMPLEMENTED              | HIGH       |
| F-43       | UI          | Replay UI + indicator config modal                                    | IMPLEMENTED              | HIGH       |
| F-44       | Risk        | No panic/emergency-stop; stake limits unenforced; no balance guard    | INACTIVE_OR_UNREFERENCED | HIGH       |

---

## 5. Detailed feature specifications

### F-01 Candlestick rendering

- **Purpose:** Draw OHLC candles (body open→close, wick high→low, color `CANDLE_UP`/`CANDLE_DOWN` by close≥open).
- **Source:** `src/core/ChartRenderer.js` (~L277-360), `src/core/CandlestickChart.js`.
- **Rules:** body from open/close; wick from high/low; color by close >= open → up else down. `chartRenderer.invalidateCandleCache()` on tick/candle change.
- **Status:** IMPLEMENTED / HIGH.

### F-03 Candle data structure & storage

- **Structure:** `src/core/CandleDataStore.js` columnar Float64Array: `times` (epoch-ms), `opens`/`highs`/`lows`/`closes`/`indexes`. `at(index)` synthesizes `{created_at: ISO string, open, high, low, close, index}`.
- **Time format:** UTC-based (`toISOString`/`getUTC*`); no timezone field; `created_at` accepted as epoch-ms number or ISO string via `Date.parse()`.
- **Serialization:** `ChartStateManager.js` ~L98-102 serializes each candle to IndexedDB as `[timeMs, open, high, low, close]`.
- **No volume field anywhere.**
- **Status:** IMPLEMENTED / HIGH.

### F-04 Live tick → finalize

- **Source:** `CandlestickChart.js` `updateFromTick` (~L500-570).
- **Rules:** compute period start via `_getCandlePeriodStart`; on new period → `setCandles(tf,[current],true)` (finalize building candle, emit `candleClose`), start new building candle `{open=high=low=close=rate, created_at:periodStart}`; else mutate building candle `high=max, low=min, close=rate`.
- **Status:** IMPLEMENTED / HIGH.

### F-09 TA functions catalog

36 functions exported from `src/ta/main.js` (ema, sma, rsi, rma, smma, arma, a2rma, dema, tema, zlema, hma, wma, kama, t3, vidya, mcginley, jma, lsma, tma, swma, alma, macd, bb, atr, tr, adx, stoch, linreg, stdev, highest, lowest, sum, crossover, crossunder, source, normalize). Incremental registry `register/getHandler/extractPrices/isStore/attachState` in `src/ta/incremental.js`. Warm-up = period (leading NaN). Variants: SMA equal-mean; EMA seed=SMA mult=2/(n+1); RMA/Wilder's SMMA = (prev·(n−1)+price)/n, α=1/n; WMA linear weights 1..n; DEMA/TEMA/ZLEMA multi-EMA composites; HMA/KAMA/VIDYA/JMA/MCGINLEY/T3/ALMA/SWMA adaptive or weighted. **Status:** IMPLEMENTED / HIGH (functions), PARTIALLY_IMPLEMENTED / HIGH (incremental coverage — only subset have O(1) handlers; HMA/T3/ALMA explicitly no incremental handler). **Edge cases:** NaN propagation (any later NaN → all NaN for seeded functions); division-by-zero guarded (RSI avgLoss===0→100; MCGINLEY MD===0→price; ADX smoothedTR===0→NaN); length<period → []. **Test coverage:** direct parity tests only for rsi, bb, stoch/atr/tr/adx, arma/a2rma, ema/sma via BaseIndicatorInjection/SignalRuntime; remaining ~20 functions have NO dedicated parity test (LOW confidence for their executed behavior).

### F-11 Pine-like authoring API

- **Source:** `src/framework/index.js`, `src/framework/SignalSeries.js`, `src/framework/MTFConfig.js`, `src/framework/MTFSecurity.js`, `src/framework/StatefulSeries.js`.
- **API:** `indicator(config, definitionFn)`, `series(callback, initialState)`, `signal(conditionArray, direction, metadata)`, `detectSignal(...)`, `plot/hline/line/box/plotHistogram/fill/shape`, `input`, `security/timeframe/formatTimeframe`, `configureMTF`, `offset`, `nz`, `bar_index/time`, `rising/falling/state`, `ta_change`, `ta_valuewhen`, `wrapTA` wrappers for all TA functions, arithmetic/comparison/math operators (`add/sub/mul/div/gt/lt/gte/lte/eq/neq/max/min/log10/abs`), price source series open/high/low/close/hl2/hlc3/ohlc4.
- **State:** `StatefulSeries` O(1) per-bar `fullCalc/tick/finalize` with auto-detected simple/complex/multi-value modes; `__state` "penultimate state" pattern.
- **Security boundary:** do NOT expose chart instance, Electron API, raw process object, provider object or unrestricted runtime context to third-party indicators.
- **Status:** IMPLEMENTED / HIGH.

### F-15 Signal detection & delivery

- **Detection:** `BinarySignalCollector.js` `collectBinarySignalsFromRegistrations` iterates `indicator.signalRegistrations` ({conditionArray, direction, type, metadata}); `signalType = direction ?? type`; normalize via `signalDirectionFromKey` ('sell'/'short'/'rob'→SELL, 'buy'/'long'/'ros'→BUY, else null→skip); `isTruthySignal` (number≠0&&!NaN, or ===true). `collectBinarySignalsFromValues` reads signal-keyed arrays (boolean/number/object `{index}`).
- **Dedup:** BacktestingEngine key `${indicatorKey}_${timestamp}_${signalType}_${signalKey}` (incl. indicatorId + signalKey → cross-indicator same ts+type preserved). BinarySignalCollector inline dedup key `${timestamp}_${signalType}` (no indicatorId). `TradeResultUtils.deduplicateResults` key `${timestamp}_${signalType}_${indicatorId ?? ''}` (line 64); ChartReplayEngine uses the same shape at line 888. BinarySignalCollector exports no `deduplicateResults` function.
- **Hedge mode:** each signal also emits opposite at same candle (`isHedge` metadata).
- **Validity/expiry:** `_findEntryCandleIndex` binary search first candle `created_at > signal.timestamp` (strictly after); valid only if `0 ≤ entryIndex < finalizedCount`; else skip (`no-next-candle`/`missing-entry-candle`). No explicit TTL.
- **Live:** `SignalProcessor.executedSides[BUY|SELL]` one per side per timestamp (hedge allowed); `SignalTracker` defined but UNUSED.
- **Status:** IMPLEMENTED / HIGH.

### F-18 Backtest entry/exit & outcome

- **Entry:** next candle's open; **exit:** next candle's close; **duration:** 1 candle (fixed). Signal belongs to candle that just closed; evaluated on next candle.
- **Outcome:** BUY wins if close>open (green), loses if close<open (red); SELL inverse. Flat (close===open) → `flatCandleResult` default `neutral` → NEUTRAL(0); configurable win/loss.
- **Payout:** default `payoutPercent = 82` (BacktestingEngine L53; TradeResultUtils L8; BacktestingWorkerSource L917). User-configurable via BacktestingUI `#payout-percent` (default 82) and ReplayUI `payout` default 0.82. **NOT persisted** — `ConfigManager.save()` omits payoutPercent (ConfigManager L23-32), resets to 82 on reload.
- **Loss payout:** -100% of stake; **profitPercent:** WIN +payoutPercent, LOSS -100, NEUTRAL 0.
- **Lookahead:** NONE — engine documents next-candle evaluation is intentional, not lookahead.
- **Status:** IMPLEMENTED / HIGH.

### F-22 Stake modes

**Source:** `src/core/backtestingMoney/StakeModeSelector.js` + `OriginalStakeMode.js`, `LossMartingaleStakeMode.js`, `WinMartingaleStakeMode.js`, `WinLossMartingaleStakeMode.js`.

- **Normalize:** `normalizeBacktestingMoneyOptions` → `{baseStake, martingaleSteps, martingaleMultiplier, winMultiplier, winSteps, winLossRecoveryStakeMode, martingaleMode}`.
- **Original:** flat `baseStake` every trade; mgStep/mgSequenceId null.
- **Loss Martingale:** on LOSS start sequence step=0 stake=base; consecutive LOSS step++ stake=base×mult^step until step>=martingaleSteps (reset); WIN resets; NEUTRAL no state change; sequence closes on WIN or loss-at-max-step.
- **Win Martingale:** always in sequence; stake=base×winMult^step; WIN step++ (cap winSteps→reset); LOSS reset step=0/base.
- **Win+Loss:** two phases; win phase builds winSteps then resets; LOSS in win phase → recovery phase (recoveryStep 1..martingaleSteps, escalating stake base×mult); WIN in recovery → back to win/base; LOSS at max recoverySteps → reset.
- **All four** output per-trade `stakeAmount, mgStep, mgSequenceId, mgSequenceClosed` (WinLoss adds `mgPhase`).
- **Live stake engine** (`LiveStakeEngine.js`, `LiveStakeModeSelector.js`): `getNextStake()/recordExecutedTrade/recordOutcome`; smart-wait prediction snapshot (`applyPredictedOutcome`/`correctPrediction` rollback). Defaults: initialStake 300, mode original, steps 0, mult 2.5, winMult 1.5, winSteps 0, recoveryMode multiply. PLATFORM_MIN_STAKE 300 / MAX_STAKE 1500000 **unenforced**.
- **Status:** IMPLEMENTED / HIGH.

### F-24 Martingale recovery ledger (post-hoc)

- **Source:** `BacktestingEngine._applyMartingaleRecovery` (~L1301-1345) + `_calculateRecoveredLossesByLedger` (~L1347-1377): openDebts FIFO queue; each LOSS pushes debt=stakeAmount; each WIN credits stake×payout, pays off oldest debts up to credit; debt recovered when remaining ≤ 1e-9; `adjustedProfit` excludes recovered trades' profitPercent (counts 0); `martingaleRecovered` flag per recovered trade. **Reporting-only**, not live stake adjustment.
- **Status:** PARTIALLY_IMPLEMENTED / MEDIUM.

### F-25 Replay lifecycle

- **Source:** `src/core/ChartReplayEngine.js`, `src/ui/ReplayUI.js`.
- **Controls:** enter/load finalized candles → separate replay chart instance → clone indicators → replay session `finalizedOnly:true` + cursorIndex; play() setInterval(_tick, baseIntervalMs/speed); pause/toggle; stepForward/stepBackward cursor±1; seekTo(index) clamp; setSpeed(multiplier); focusOnCandle zoom 50 candles + highlight; exit() pause+destroy+clear; restart() re-clone indicators keep cursor.
- **Signals:** `_collectReplayTradesAtCursor` evaluates newly-finalized signals against sourceCandles up to cursor; `finalizedCount = Math.min(cursorIndex, sourceCandles.length)`; `_seenReplayTradeKeys` + `_pendingReplaySignals` dedup; results accumulate in `replayTrades`, UI updated each step.
- **Status:** IMPLEMENTED / HIGH.

### F-28 Execution (browser userscript — excluded from ERC port)

- **Source:** `src/executor/main.js` bootstrap IIFE; `WebSocketManager.js` replaces `window.WebSocket`, hooks only `ws.binomo.com`, wraps `addEventListener('message')`, global `__binomo_ws_registry` anti-double-hook; `CircuitBreaker.js` maxFailures 5 baseDelay 1s maxDelay 30s jitter 0.3.
- **Auth:** `TradeHistoryAPI.js` `GET https://api.binomo.com/bo-deals-history/v3/deals/trade?type=demo\|real`; `device_id`+`authtoken` from `document.cookie`; headers `Device-Type: web`, `Device-Id`, `Authorization-Token`; static UA; account from `#account-name` DOM text (default demo).
- **DOM:** amount input / CALL / PUT buttons via selectors (fallback pairs); `setAmountFast` dispatches input/change/blur; strips `රු` (Sinhala rupee) symbol — locale-specific/brittle.
- **Risk:** full-page-privilege userscript; cookie theft → full account access; WS hook exposes all binary-options traffic to co-located scripts; localStorage executor config cross-script readable; stake limits unenforced; no CSP/origin validation.
- **Decision:** **EXCLUDE** from ERC-Chart port; use official documented provider APIs + provider-runtime broker + Windows Credential Manager. Binomo automated bot/AI trading excluded unless current written provider permission + legal/compliance review allow.
- **Status:** IMPLEMENTED (legacy) / EXCLUDE (ERC target) / HIGH.

### F-37 Persistence (IndexedDB)

- **Source:** `src/storage/UnifiedIndexedDBStorage.js` DB `BinomoChartDB` v1; stores `candles`(timeframe+timestamp), `indicators`(type+className), `chart_state`(category), `executor_config`, `executor_data`(timestamp), `ui_state`(component).
- **Ops:** save/load/delete per store; getStorageStats; clearStore/clearAllData; close; static deleteDatabase. All writes fire-and-forget with `console.error` on failure — no retry, no rollback, no write-ahead.
- **Versioning:** v1 only; `onupgradeneeded` creates stores additively; **no migration logic**, no version bumps, no repair path.
- **Retention:** none — no TTL/pruning; candles grow unbounded per timeframe; `clearAllData`/`clearStore` only explicit.
- **Import/export:** none for executor/storage (backtest stats JSON export exists).
- **Recovery:** none — errors logged/swallowed; no fallback to localStorage for IndexedDB writes. `ConfigManager` self-heals (remove key on parse error).
- **Consistency:** async non-transactional across stores; `saveHistoryCandles` chains per-timeframe saves via `historySaveChains` to avoid merge races.
- **WriteQueue:** instantiated but writer no-op ("all writes go to IndexedDB now"); maxRetries=3 drop-on-exhaust unused.
- **Status:** IMPLEMENTED / HIGH (storage), PARTIALLY_IMPLEMENTED / HIGH (migration/retention/recovery gaps).

### F-38 Executor config persistence (localStorage)

- **Source:** `src/executor/core/ConfigManager.js`, key `ERC_chart_signal_executor_config`.
- **Persisted fields:** autoTradingEnabled, initialStakeAmount, martingaleMode, martingaleSteps, martingaleMultiplier, winMultiplier, winSteps, winLossRecoveryStakeMode.
- **NOT persisted:** payoutPercent (resets to 82 on reload).
- **Gap:** ExecutorUI Save payload omits autoTradingEnabled (persisted separately via checkbox listener).
- **Status:** IMPLEMENTED / HIGH.

### F-44 Risk gaps

- No panic/emergency-stop button (suggested in UI_OPTIMIZATION_REPORT, not implemented).
- Stake limits unenforced; no balance guard before execution.
- `SignalTracker` defined but unused; dedupe lives in SignalProcessor.
- `TradeGrouping.reconstructSessionState()` / `analyzeRecentTradeStreak()` exist but NOT wired into `TradeExecutor.initialize()` (doc describes intent; code only fetches open trades).
- `WriteQueue` no-op writer.
- **Status:** INACTIVE_OR_UNREFERENCED / HIGH.

---

## 6. Complete indicator catalog

### 6.1 Eight built-in indicators

From `src/indicators/index.js` + `src/indicators/v2/*`: RSI, MACD, Bollinger Bands, Moving Average, MA Crossover, ATR, ADX, Stochastic. Each is a v2 class with `DEFAULT_CONFIG` and `register()`; delegating math to `src/ta/functions/*` via `Context.get().ta`. (`shared` directory under v2 is empty/unreferenced — not a builtin.) **Status:** IMPLEMENTED / HIGH.

### 6.2 Twenty-one Signal plugin indicators

Each has a `plugin.json`; built as separate `dist/v2/indicator-<name>.user.js` bundles via `window.ERC_PLUGIN_QUEUE` → `PluginManager.register(plugin)`. Every indicator is `export default indicator(config, definitionFn)` → class extending `IndicatorWrapper` → `BaseIndicator`. All 21 plugin `main.js` files were re-inspected on 2026-12-09 (evidence: `src/indicators/v2/<name>/main.js`).

| Plugin                             | Panel type | Key params (defaults)                                                                                                                                                           | Signals                                                                                                                                                                                                                                                       |
| ---------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `atr-rope`                         | overlay    | period 14, multiplier 1.5, directionThreshold, directionLookback, priceSource, sensitivityMode (7 modes), MTF tf/rolling, signalIssueMode (4), mgStepCount                      | buy/sell via `signal()`; shapes Buy/Sell                                                                                                                                                                                                                      |
| `atr-rope-arma`                    | overlay    | rope params + armaLength 14, armaGamma 3, armaCalculationMode (classic/a2rma), zeroLag, MTF                                                                                     | buy/sell (`finalSignals`); modes original/MG Follow/Win Follow/Win Follow+MG Follow                                                                                                                                                                           |
| `atr-rope-arma-flat-only`          | overlay    | adds ropeDirectionLookback, ropeDirectionMaType (~19 MA types), armaDirectionLookback, armaDirectionMaType                                                                      | buy/sell                                                                                                                                                                                                                                                      |
| `atr-rope-mtf`                     | overlay    | 3 ropes each show/period/multiplier/source/sensitivityMode/MTF/rolling + neutral/chop/efficiency consolidation                                                                  | signalMode all_agree/majority/any/rope1_only/r1_r2/r1_r3/r2_r3 + confidence filter                                                                                                                                                                            |
| `atr-rope-utbot`                   | overlay    | ATR Rope + UT Bot trailing stop + ADX POC (adxPocTimeframe, profilePeriod, fastPocPeriod, rowCount, dmiLength, migrationStrength)                                               | buy/sell (`finalSignals.finalBuy/finalSell`)                                                                                                                                                                                                                  |
| `atr-rope-utbot-v2`                | overlay    | simplified UT Bot (keyValue, atrPeriod, maPeriod, maType)                                                                                                                       | buy/sell + consolidation + reversal_warning                                                                                                                                                                                                                   |
| `dual-atr-rope`                    | overlay    | rope A (14) + rope B (21), each period/multiplier/source/sensitivityMode/MTF                                                                                                    | buy/sell (`finalBuy/finalSell`)                                                                                                                                                                                                                               |
| `rolling-adx-poc-trail`            | overlay    | profilePeriod, rowCount, dmiLength, activeHistoricalPocCount, pocChangeConfirmBars, zone thresholds, band params, drawMode, debug                                               | none (ADX POC zone trail visual)                                                                                                                                                                                                                              |
| `rolling-adx-poc-migration-engine` | overlay    | + fastPocPeriod, minEarlyBars, projectionBars, bodyWeight, migrationStrength, migrationConfirmBars, migrationCenterSmoothing                                                    | none (early POC, projected ADX, migration)                                                                                                                                                                                                                    |
| `rsi-footprint-profile`            | overlay    | profilePeriod, historicalSessions, rowCount, rsiLength, rsiOverbought/Oversold, colors/labels                                                                                   | none (shape labels only)                                                                                                                                                                                                                                      |
| `adx-di-profile`                   | overlay    | ~70 params: calcMode, profile, dmiLength, adxThreshold, show/hide toggles, colors cold/warm/hot, draw modes, carry-forward, debug                                               | none                                                                                                                                                                                                                                                          |
| `smart-trend-predictor`            | overlay    | preset, signalFrequency, atrPeriod/Multiplier, ropeSource, sensitivityMode, emaLen, rsiLen, wOpen/wEMA/wRSI, minConfidence(+Weak), signalMode, choppy detection, trend strength | buy/sell + Choppy/Weak shapes                                                                                                                                                                                                                                 |
| `tsra-rsi`                         | panel      | adxLength 7, diLength 10, strongTrendLimit 15, rsiLength 3, rsiOverbought 70, rsiOversold 30                                                                                    | buy ('ROS') / sell ('ROB'); strongTrend = adx>limit; buy = strongTrend & crossover(rsi, oversold)                                                                                                                                                             |
| `utbot`                            | overlay    | ATR trailing stop via series() → {stop,pos}; buy = crossover(ma,stop)&close>stop                                                                                                | buy/sell                                                                                                                                                                                                                                                      |
| `choppiness-index`                 | panel      | length 14, doAverage true, averageLength 4, extremeChop 61.8, midline 50.0, trending 38.2, colors/widths                                                                        | none — oscillator only (`main.js:L28-L104`); `chop=100·log10(sum(TR,n)/range)/log10(n)`, `range=highest(max(high,close[1]),n)−lowest(min(low,close[1]),n)`; fills chop/trend zones; no guard for range=0                                                      |
| `forecast-oscillator`              | panel      | length 14, source close/open/high/low/hl2/hlc3/ohlc4 → close, colors, lineWidth, buy/sell colors                                                                                | buy/sell (`main.js:L31-L126`); TSF = linreg(src,n,0)+slope; `fosc=100·(src−TSF[1])/src`; buy when fosc turns up (fosc[1]<fosc[2] && fosc>fosc[1]), sell when turns down; no guard for src=0                                                                   |
| `mtf-ema`                          | overlay    | period 20, mtfPeriod 50, mtfTimeframe null, mtfRolling true, currentColor #2962FF, mtfColor #FF6D00, width/mtfWidth 2, mtfStyle ['dashed','solid']                              | none — overlay (`main.js:L19-L66`); current-TF `ema(period)`, optional MTF via `security(resolvedMTFTF,()=>ema(mtfPeriod),{rolling:mtfRolling})`; MTF plot skipped when tf null or equals chart TF                                                            |
| `next-1m-candle`                   | overlay    | emaLen 20, rsiLen 14, wOpen 0.5, wEMA 0.25, wRSI 0.25, minConfidence 0.6, colors                                                                                                | buy/sell (`main.js:L25-L87`); `prob=(close>open·wOpen + close>ema·wEMA + rsi>50·wRSI)/wSum`; buy prob≥minConfidence, sell prob≤1−minConfidence; all-weights-zero → prob=0 → sell every bar                                                                    |
| `next-1m-candle-dual-ma`           | overlay    | fastLen 5, slowLen 12, maType EMA (18 MA options), rsiLen 14, adxLen 14, minADX 20, wOpen 0.2, wTrend 0.5, wRSI 0.3, minConfidence 0.65, strictColor true                       | buy/sell (`main.js:L46-L186`); weighted prob from candle color/fast>slow/rsi>50; ADX<minADX → prob=0.5; strictColor adds close>open for buy / close<open for sell; all-weights-zero degenerates to sell                                                       |
| `zero-lag-macd`                    | panel      | fastPeriod 12, slowPeriod 26, signalPeriod 9, macd/signal/hist colors                                                                                                           | none — oscillator only (`main.js:L7-L55`); `DEMA(src,n)=2·ema(src,n)−ema(ema(src,n),n)`; macd=Dema(close,fast)−Dema(close,slow), signal=Dema(macd,9), histogram=macd−signal                                                                                   |
| `arma`                             | overlay    | length 14, gamma 3, zeroLag false, directionLookback 3, movementLength 14, thresholdMultiplier 1.5, useFlatScore false, flatScoreThreshold 0.5, colors, lineWidth 2             | none — direction dir∈{−1,0,1} drives line color only (`main.js:L7-L125`); recursive ARMA via `series()` with cumulative-MAD window, optional zeroLag `src[i]=close[i]+(close[i]−close[i−length/2])`; bands from mean movement×threshold; flatScore gates flat |

**Important distinction:** the 8 built-in indicators draw plots/shapes but call **no** `signal()` — no registered signal stream. Plugin indicators generally register buy/sell signals; MA Crossover computes buy/sell but renders shapes only (no `signal()` call).
**Test coverage:** no test files under `src/indicators/**` — indicator behavior unverified by tests.

- **Status:** IMPLEMENTED / MEDIUM (existence + params for all 21 confirmed), LOW (framework helper internals — `div`, `ema`, `series`, `security`, `signal` — not re-derived in the 2026-12-09 pass; NaN guards inside helpers remain assumed).

### 6.3 Four Pine reference scripts

`ADX-DI Profile.pine`, `ATR Rope.pine`, `Autonomous Recursive Moving Average.pine`, `RSI Footprint Profile.pine` under `pinescripts/`. Behavioural references for deriving requirements and deterministic fixtures for new ERC Indicator SDK implementations — do not port Pine source or add a Pine interpreter or second runtime. **Status:** DOCUMENTED_ONLY / MEDIUM.

---

## 7. Complete technical analysis function catalog

36 functions (table in F-09). Source: `src/ta/functions/*.js` + `src/ta/main.js` + `src/ta/incremental.js`. Incremental contract: `tick(state,prices,len)` O(1) last value; `finalize(state,prices,len)` → `{value,state}`; `__state` penultimate-state pattern. Output shapes: scalar arrays for single-line; `{macd,signal,histogram}` for MACD; `{upper,middle,lower}` for BB; `{adx,plusDI,minusDI}` for ADX; `{k,d}` for Stoch. Warm-up = period (leading NaN); insufficient length → []. NaN handling: seeded functions propagate NaN (any later NaN → all NaN); division-by-zero guarded per function above.

| Function family  | Members                | Incremental handler?                | Notes                                    |
| ---------------- | ---------------------- | ----------------------------------- | ---------------------------------------- |
| Simple mean      | sma                    | Yes (O(1) windowSum)                | leading-NaN skip                         |
| Exponential      | ema                    | Yes                                 | seed=SMA                                 |
| Wilder's/RMA     | rma, smma              | Yes                                 | α=1/n                                    |
| Adaptive         | arma, a2rma            | No                                  | zero-lag option                          |
| Multi-EMA        | dema, tema, zlema      | Yes (dema/tema/zlema via ema state) | composites                               |
| HMA              | hma                    | No                                  | O(n) 3-pass                              |
| WMA              | wma                    | Yes (tick recomputes O(P))          | linear weights                           |
| KAMA             | kama                   | Yes (O(P) volatility sum)           | ER-based                                 |
| T3               | t3                     | No                                  | GD³                                      |
| VIDYA            | vidya                  | Yes (O(P) CMO sum)                  | CMO-based                                |
| MCGINLEY         | mcginley               | Yes                                 | MD===0 guard                             |
| JMA              | jma                    | Yes                                 | phase clamp                              |
| LSMA/Linreg      | lsma, linreg           | Yes (tick O(P) rescan)              | regression curve                         |
| TMA              | tma                    | No                                  | nested SMA                               |
| SWMA             | swma                   | Yes (O(P))                          | sine weights                             |
| ALMA             | alma                   | Yes (O(P))                          | Gaussian weights                         |
| MACD             | macd                   | Yes (state=3 EMAs)                  | {macd,signal,histogram}                  |
| BB               | bb                     | Yes                                 | {upper,middle,lower}, variance clamp     |
| ATR/TR           | atr, tr                | Yes                                 | ATR=RMA(TR); TR max(h-l,...)             |
| ADX              | adx                    | Yes (tick returns undefined)        | {adx,plusDI,minusDI}, smoothedTR===0→NaN |
| Stoch            | stoch                  | Yes (tick O(P) rescan)              | {k,d}                                    |
| Point-in-time    | stdev, highest, lowest | No                                  | stdev NaN if validCount<period           |
| Rolling          | sum                    | Yes (O(1))                          |                                          |
| Comparators      | crossover, crossunder  | No                                  | Boolean[], NaN→false                     |
| Source/normalize | source, normalize      | No                                  | sourceType close/open/...                |

**Test coverage:** direct parity tests only for rsi, bb, stoch/atr/tr/adx, arma/a2rma, ema/sma via BaseIndicatorInjection/BaseIndicatorSignalRuntime; remaining ~20 functions have NO dedicated parity test. **Count:** `src/ta/main.js` exports 37 statements / 41 symbols = 5 helpers (`register`, `getHandler`, `extractPrices`, `isStore`, `attachState`) + **36 TA functions**.

---

## 8. Indicator authoring and plotting capabilities

**Authoring API:** `indicator(config, definitionFn)` registers via `registerIndicator` → `availableIndicators` array + `indicatorClassRegistry` Map (class name → constructor for localStorage restore). `BaseIndicator.addToAvailableIndicators` alias. Plugins auto-detected by rollup from `plugin.json`, built as separate user-script bundles, registered behind `window.ERC_PLUGIN_QUEUE` proxy → `PluginManager.register(plugin)`.
**Plot primitives:** `src/plot/*` — `plot.js` (line series segmented by color, handles NaN gaps), `plotLine`, `plotHistogram`, `plotBands`, `plotBox`, `plotHLine`, `plotShapes`, `plotText`, `drawBackground`, `drawGrid`; constants `lineStyle`, `location`, `shapes`, `size`. OHLC candle bodies/wicks drawn in `ChartRenderer`, not plot.js.
**Status:** IMPLEMENTED / HIGH (API), MEDIUM (per-indicator plugin detail unconfirmed).

---

## 9. Market data and candle semantics

(See F-03, F-04, F-06, F-07, F-08 above.) Key contracts:

- Candle fields: `created_at` (epoch-ms or ISO), `open`, `high`, `low`, `close`, `index`; no volume; raw float64 prices.
- Update: last-write-wins duplicates (in-memory `updateCandleByTimestamp`, persisted `_sameCandleRecord` overwrite; `bulkInsert` dedup keeps last order); out-of-order sorted insert (`_insertAt`), stale-reject when full & `time ≤ times[0]`; capacity eviction shifts left (`copyWithin`) `baseIndex++`.
- MTF policies: `CONFIRMED` (only finalized HTF), `LIVE` (includes building HTF), `ROLLING` (synthetic HTF via `computeRollingData` sliding-window min/max deques). Anti-lookahead: `buildExpansionIndexes` CONFIRMED guard `htfTimes[safeIndex+1] > time → safeIndex--`.
- Risk: `MTFManager.invalidate()`/`invalidateAll()` are no-ops (`MTFManager.js` L130-134) → MTF results may go stale until cache eviction at 100 entries.
- Status: IMPLEMENTED / HIGH (core), MEDIUM (MTF cache invalidation gap).

---

## 10. Signal generation and delivery

(See F-15, F-17, F-18 above.) Lifecycle: detection → dedup → validity (next finalized candle) → delivery (`chart.emit('signal')` / `SignalProcessor.handleChartSignal`) → execution. Skip reasons: `no-next-candle`, `missing-entry-candle`, `unknown`; diagnostics `_signalFlow` (collected/accepted/skipped/deduped/byType, samples capped 100), `_diagnosticTrace` per accepted result, `_buildNearMiss` (distanceToWinBps, ≤10bps near-miss). Live dedup: one BUY + one SELL per timestamp (hedge). **Status:** IMPLEMENTED / HIGH.

---

## 11. Replay and backtesting specification

**Backtest entry/exit:** entry next-candle open, exit next-candle close, 1-candle duration. No lookahead. Building candles excluded (`finalizedOnly`, `includeBuilding:false`).
**Outcome/payout:** win/loss/flat; payout 82% default (NOT persisted); loss -100%; flatCandleResult default neutral.
**Stake:** 4 modes (F-22) applied via `enrichResultsWithStakes`; balance simulation `simulateBalance` (initialBalance default 100000, payout default 0.82; tracks finalBalance/totalProfitLoss/maxBalance/minBalance/maxDrawdown/balanceHistory/insufficientBalance/sequenceSummary). Stake > balance allowed (flagged `insufficientBalance`, no clamp).
**Replay:** cursor, play/pause/step/seek/speed; finalizedCount cap; dedup via `_seenReplayTradeKeys`/`_pendingReplaySignals`.
**Diagnostics:** signal flow metrics, diagnostic trace, near-miss. **Status:** IMPLEMENTED / HIGH.

---

## 12. Trading and stake management specification

(See F-22, F-23, F-24 above.) Live stake engine defaults: initialStake 300, mode original, steps 0, mult 2.5, winMult 1.5, winSteps 0, recoveryMode multiply. PLATFORM_MIN/MAX_STAKE unenforced. Hedge: one CALL+one PUT per timestamp; hedge outcome = net of both. **Status:** IMPLEMENTED / HIGH (live defaults), MEDIUM (limits unenforced).

---

## 13. Trade execution and provider integrations

(See F-27..F-32 above.) Legacy userscript executor runs on Binomo page load; WS interception on `ws.binomo.com`; DOM placement; cookie auth; result monitoring WS/candle/API fallback (RESULT_MONITOR_TIMEOUT 180s; fallback polling 1s up to 60s); trade grouping by open minute; net P/L; streak analysis. **Security/compliance:** full-page privilege, cookie exfiltration risk, WS traffic exposure, locale-brittle DOM selectors, stake limits unenforced, no CSP/origin validation. **Decision:** EXCLUDE from ERC-Chart; use official documented provider APIs + provider-runtime broker + credential bridge. Binomo automated bot/AI trading excluded unless current written provider permission + legal/compliance review allow. **Status:** IMPLEMENTED (legacy) / EXCLUDE (ERC target) / HIGH.

---

## 14. Portfolio, trade history and P&L

**Live:** P&L from `trade.amount/100` and `trade.payment/100` (`profit = win - amount`); stake engine tracks outcome+stake only — no running balance/cumulative P&L.
**Backtest:** `simulateBalance` balance curve, drawdown (%), sequence summary per `mgSequenceId`. Win/loss stats: wins/losses/neutral, winRate, winRateExcludingNeutral, maxConsecutiveWins/Losses, streakBreakdown.
**Grouping:** `TradeGrouping.groupTradesByOpenMinute` (key `open_quote_created_at` minute, sorted newest-first); `calculateGroupNetResult` (totalStake=amount/100, totalPayout=win/100, netProfit, allClosed/anyOpen, net win/loss/breakeven); `analyzeRecentTradeStreak` boundary detection.
**Export:** `BacktestingUI.downloadStatsJson()` → `{exportedAt, backtestPeriod, stats, balanceStats, trades, config}` `.json` blob.
**Status:** IMPLEMENTED / HIGH.

---

## 15. Strategy optimizer specification

**Core:** `optimizer/scripts/run.mjs` (1125 lines) — headless bridge loading OHLC JSON + indicator seed(s), builds `ExecutionSession` (BACKTEST) + `BacktestingEngine`, runs, writes result JSON.

- Functions: `parseOptions` L122-164, `validateOptions` L181-208, `loadInputData` L322-360, `createHeadlessChart` L362-395, `runEngine` L488-533, `evaluateConfig` L641-661, `evaluateMultiConfig` L663-698, `buildEvaluationBlock` L589-639, `acceptanceFor` L539-544.
- **Seeds:** `type:"single"` (direct config) or `type:"optimizer-result"` (named profiles via `--seed-profile`); `loadSeedRecord` L714-729; `validateSingleExport` L700-712. Seed files are JSON snapshots; `indicatorExport` matches UI import/export contract (version 1, type single/workspace, indicators with className+config, plotVisibility/plotStyleOverrides).
- **Multi-indicator:** repeat `--seed`; `evaluateMultiConfig` builds shared chart, runs engine once, combined + per-indicator blocks, `buildMultiIndicatorExport` (`type:"multi"`).
- **MTF:** indicators carry `*Timeframe` config keys; candle store provides multi-timeframe stores; `calculationTimeframe` option.
- **Run options:** timeframe, payout 0-1, `--with-mg`, mg-steps 0-3, mg-multiplier, martingale-mode (`original`/`mg-loss`/`mg-win`/`mg-win-loss`) or `--martingale-modes` comma list, win-multiplier, win-steps, win-loss-recovery-stake-mode, initial-balance, stake, flat-candle-result, hedge, diagnostics flags.
- **MG evaluation:** `martingaleEvaluationSpecs` L565-587 generates step/mode keys (`1:mg-loss`, `mg1+win1:mg-win-loss`); `buildMetrics` L448-486 enriches stakes + balance simulation.
- **Acceptance/rejection (`acceptanceFor` L539-544):** rejected if `finalBalance<=0` (reason `finalBalance<=0`), `minBalance<0` (`balanceBelowZeroDuringRun`), or `insufficientBalance`; else accepted.
- **Output:** `buildEvaluationResult`/`buildMultiEvaluationResult` L830+ include input, dataset (start/end/duration/candles), indicator, config, accepted, rejectionReason, noMg, mg, indicatorExport, errors, optional diagnostics.
- **Diagnostics:** `createDiagnosticsEnvelope` L744-795 — signalTrace (limited), signalFlow, signalDensity, nearMisses, lossClusters, buckets (hour/session/day/direction/indicator/outcome), tradeSamples, aiAnalysisContext, mgRecovery, seedComparison, fullCandleDump; JSONL writer L797-821; `compareEvaluationResults` in `diagnostics.mjs`.
- **Audit HTML:** `optimizer/scripts/audit-html.mjs` (279 lines) self-contained audit report with replay frames + filters (`writeAuditHtml`).
- **Splitting:** `split-candles.mjs`, `split-by-day.mjs`, `split-by-month.mjs` split master OHLC into monthly/daily per timeframe; `ohcl/daily/<month>/<day>.json`, `ohcl/monthly/*.json` (190 files).
- **Search strategies:** `grid-sweep.mjs` (4D grid ropeMultiplier×threshold×gamma×threshold = 625 seeds), `matrix-sweep.mjs` (sensitivity×signal×mg steps = 84 seeds; 7×4×3, corrected from investigator's 105), `run-matrix-sweep.mjs` (batch runner skipping completed), `run_sweep.js` (month×seed matrix), `extract_sweep.js`/`tmp_extract.mjs` (aggregate daily/monthly P&L), `temp/grid-search.sh` (bash grid over ropePeriod×multiplier across months).
- **Results:** `optimizer/results/*.result.json` (6 seed result files + 17 total), `optimizer/runs/*` (51,077 files across run batches), `best/atr-rope-utbot.best.seed.json` + `atr-rope-utbot.parameter-map.md` (8.4K).
- **Indicator resolution:** `getIndicatorClass` + built-ins + `FALLBACK_INDICATOR_CLASSES` L229-245 (15 classes incl. ATRRope, MTF, UTBot, ARMA, Dual, Next1MCandle).
- **Status:** IMPLEMENTED / MEDIUM-HIGH (scripts + acceptance rules; per-mode deep semantics not exhaustively traced).

**Risks:** `temp/grid-search.sh` hardcoded absolute/legacy paths; `run-with-raw.tmp.mjs` stale duplicate of `run.mjs` (drift risk); large generated artifacts (`Trace-*.json` 84MB, `ruvector.db`, 51k run files) in working tree.

---

## 16. Persistence and configuration

(See F-37..F-40 above.) IndexedDB `BinomoChartDB` v1 (6 stores); localStorage executor config (fixed field list, payout NOT persisted); indicator settings storage (prefix `ERC_indicator_defaults_<className>`, excludes `name/type/timeframe/height/visible`); chart state (candles, zoom/pan, window state); no migration/retention/TTL; write queue no-op; no import/export for executor/config; recovery none. **Status:** IMPLEMENTED / HIGH (storage), PARTIALLY_IMPLEMENTED / HIGH (migration/retention/recovery).

---

## 17. User interface and user workflows

**Screens/panels:** Executor settings panel (auto-trade, MG mode, stake, multipliers, steps, Save w/ 1s feedback, minimize/restore); ToastNotification (max 3, 5s, signal toasts green CALL/red PUT); Backtest modal (draggable 1180px, dashboard/summary/simulation/trades tabs, configure/JSON/refresh/replay/close, pagination 50/page, focus/jump navigation); Replay UI (play/pause/step/speed/progress, trade log, stats bar); IndicatorConfigUI; IndicatorSelectorModal; ChartUI; TestSettingsFormBuilder.
**Settings:** executor config persisted to localStorage; indicator settings to IndexedDB `indicators` store.
**Notifications:** signal toasts only; no dedicated reports screen beyond backtest modal + JSON export; no email/export scheduling; no panic button.
**Error messages:** DOMManager throws on amount mismatch/button missing; ConfigManager/IndicatorSettingsStorage log `console.error` only; no user-facing error UI.
**Status:** IMPLEMENTED / HIGH.

---

## 18. Performance and reliability characteristics

**Workers/async:** backtest worker bridge `compute/v1/{worker-bridge.html,worker-bridge.js,backtest-worker.js}` (CSP `default-src 'none'`); worker bundles capped at 2MB; `globalThis.__ERC_WORKER_INDICATORS__`.
**Memory:** columnar Float64 candle store with fixed capacity + baseIndex eviction; no retention/TTL (candles grow unbounded per timeframe until clear); no lazy plugin unload evidenced.
**Monitoring:** `PerformanceMonitor.js`; `WriteQueue` (no-op writer).
**Queues:** `historySaveChains` per-timeframe save chaining to avoid merge races.
**Cleanup:** `ChartStateManager.cleanup()` flushes writeQueue, removes beforeunload/pagehide, closes IndexedDB, clears timers.
**Risk:** desktop process isolation reduces single-tab takedown but does not guarantee memory safety; budgets, bounded data flow, cancellation, disposal, soak tests mandatory (per existing doc conclusions). **Status:** IMPLEMENTED / HIGH (monitoring), PARTIALLY_IMPLEMENTED / HIGH (memory bounds/retention gaps).

---

## 19. Cross-feature dependencies

- Indicators → TA functions (all math delegated to `src/ta/*`); MTF resolution → indicator `security()`/`timeframe` evaluation against HTF candles.
- Signal generation → indicators (signalRegistrations / signal-keyed arrays) → backtest/replay evaluation.
- Backtest → stake modes (enrich results) → balance simulation → P&L/stats.
- Replay → backtest evaluation engine (same `evaluateBinarySignal` path) with cursor gating.
- Execution → chart library (`window.ERC`, `erc:chart-ready`) → signal listener → stake engine → DOM placement → result monitor.
- Persistence → candles/indicators/chart_state feed replay & backtest data loading; executor config (localStorage) feeds live trading; indicator settings (IndexedDB) feed indicator configuration.
- Optimizer → backtest engine (candidate evaluation) → seed/profile import → indicator/workspace config.

---

## 20. Inconsistencies, duplicates and unresolved questions

| #    | Issue                                     | Detail                                                                                                                                                                                                                            | Disposition                                               |
| ---- | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| I-01 | Test count discrepancy                    | Initial estimate 98 (35 runtime); verbatim recount on `master` @ `c239064` = **299** src files total (**201** non-test: 179 `.js` + 21 `plugin.json` + 1 `.orig`; **98** test: 97 runtime incl. `runtime-test-helpers.js` + 1 ui) | Corrected in §3, §21, §24                                 |
| I-02 | Payout not persisted                      | `ConfigManager.save()` omits payoutPercent; user-configured payout resets to 82 on reload                                                                                                                                         | AMBIGUOUS — product decision whether to persist           |
| I-03 | MTF cache invalidation no-op              | `MTFManager.invalidate()`/`invalidateAll()` no-ops; stale MTF possible until 100-entry eviction                                                                                                                                   | MEDIUM — fix before MTF parity work                       |
| I-04 | Stake limits unenforced                   | PLATFORM_MIN/MAX_STAKE (300/1500000) defined, never enforced; no balance guard                                                                                                                                                    | HIGH — must enforce before live trading                   |
| I-05 | No panic/emergency-stop                   | Suggested in UI_OPTIMIZATION_REPORT, not implemented                                                                                                                                                                              | MEDIUM — product decision                                 |
| I-06 | `SignalTracker` unused                    | Defined but not imported; dedupe in SignalProcessor                                                                                                                                                                               | LOW — dead code, remove or activate                       |
| I-07 | Session reconstruction not wired          | `reconstructSessionState` not present; `analyzeRecentTradeStreak` not called from init                                                                                                                                            | MEDIUM — doc describes intent, code lacks it              |
| I-08 | WriteQueue no-op                          | Writer no-op; IndexedDB writes direct, no retry/rollback/atomicity                                                                                                                                                                | MEDIUM — reliability gap                                  |
| I-09 | No persistence migration/retention        | IndexedDB v1 only, no TTL/pruning/version bumps/repair                                                                                                                                                                            | HIGH — data-loss/corruption risk                          |
| I-10 | Legacy executor security risks            | cookie auth, WS interception, DOM scraping, full-page privilege                                                                                                                                                                   | EXCLUDE — do not port; use official provider APIs         |
| I-11 | Framework helper internals not re-derived | 21 plugin `main.js` files inspected; helper implementations (`div`, `ema`, `series`, `security`, `signal`) not independently re-derived in 2026-12-09 pass; helper-level NaN guards are assumed, not runtime-verified             | LOW — retain caveat; no plugin formula detail gap remains |
| I-12 | ~20 TA functions lack parity tests        | No dedicated parity test; behavior source-reconstructed only                                                                                                                                                                      | MEDIUM — add golden parity tests                          |

**Unresolved product questions (require confirmation):**

- Payout persistence policy (I-02).
- Stake-limit enforcement and balance guard before live execution (I-04).
- Panic/emergency-stop requirement (I-05).
- Binomo automated execution permission (I-10) — excluded unless current written provider permission + legal/compliance review.

---

## 21. Complete source coverage matrix

Coverage disposition for first-party `src/` files (201 non-test + 98 test = 299). Mapping to feature IDs where practical:

| File(s)                                                                                                                                | Feature(s)             | Disposition                                                                                                                                                                                                                                                 |
| -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/main.js`                                                                                                                          | F-01, F-12, F-14       | infrastructure — ERC namespace, built-in registration                                                                                                                                                                                                       |
| `src/executor/main.js`                                                                                                                 | F-27                   | entry — userscript bootstrap                                                                                                                                                                                                                                |
| `src/core/CandleDataStore.js`, `CandleAccessor.js`, `ChartDataManager.js`, `ChartStateManager.js`                                      | F-03, F-05, F-37       | market data + persistence                                                                                                                                                                                                                                   |
| `src/core/CandlestickChart.js`, `ChartRenderer.js`, `ChartLayout.js`, `ChartInteraction.js`, `Crosshair.js`, `SharedChartView.js`      | F-01, F-02             | charting UI                                                                                                                                                                                                                                                 |
| `src/core/ChartReplayEngine.js`                                                                                                        | F-25                   | replay                                                                                                                                                                                                                                                      |
| `src/core/MTFManager.js`, `src/core/runtime/MTFResolver.js`                                                                            | F-07, F-08             | MTF                                                                                                                                                                                                                                                         |
| `src/core/runtime/{ExecutionMode,ExecutionSession,IndicatorRuntime,RuntimeCandleState,CandleViewFactory,index.js}.js`                  | F-04, F-09             | execution modes + runtime                                                                                                                                                                                                                                   |
| `src/ta/*`                                                                                                                             | F-09, F-11             | TA functions + authoring wrappers                                                                                                                                                                                                                           |
| `src/framework/*`                                                                                                                      | F-11                   | Pine-like API                                                                                                                                                                                                                                               |
| `src/indicators/v2/*`, `src/indicators/index.js`, `src/registry/availableIndicators.js`                                                | F-12, F-13, F-14       | indicators + registration                                                                                                                                                                                                                                   |
| `src/plot/*`                                                                                                                           | F-11                   | plot primitives                                                                                                                                                                                                                                             |
| `src/core/process/BinarySignalCollector.js`, `TradeResultUtils.js`                                                                     | F-15, F-16             | signal detection/dedup                                                                                                                                                                                                                                      |
| `src/core/BacktestingEngine.js`, `BacktestingExecutor.js`                                                                              | F-18..F-21             | backtest engine                                                                                                                                                                                                                                             |
| `src/core/backtestingMoney.js`, `backtestingMoney/*.js`                                                                                | F-22..F-24             | stake modes                                                                                                                                                                                                                                                 |
| `src/core/backtest-worker/*.js`                                                                                                        | F-18                   | worker backtest bridge                                                                                                                                                                                                                                      |
| `src/core/process/{CandleSeriesUtils,HistoricalCandleRepository,IndicatorDebugAdapter,IndicatorProcessFactory,MainChartEngineHost}.js` | F-03, F-09             | data process                                                                                                                                                                                                                                                |
| `src/executor/core/{TradeExecutor,SignalProcessor,SignalTracker,LiveStakeEngine,TradeResultMonitor,stakeModes/*}.js`                   | F-27..F-32             | live execution                                                                                                                                                                                                                                              |
| `src/executor/api/{TradeHistoryAPI,TradeGrouping}.js`                                                                                  | F-30, F-32             | history + grouping                                                                                                                                                                                                                                          |
| `src/executor/websocket/{WebSocketManager,CircuitBreaker,TradeResultListener}.js`                                                      | F-28, F-31             | WS + monitoring                                                                                                                                                                                                                                             |
| `src/executor/dom/DOMManager.js`, `src/executor/ui/ExecutorUI.js`                                                                      | F-29, F-41             | DOM + executor UI                                                                                                                                                                                                                                           |
| `src/storage/UnifiedIndexedDBStorage.js`                                                                                               | F-37                   | IndexedDB                                                                                                                                                                                                                                                   |
| `src/utils/{IndicatorSettingsStorage,PerformanceMonitor,WriteQueue}.js`                                                                | F-38, F-39, F-18       | settings + monitoring + queue                                                                                                                                                                                                                               |
| `src/ui/{BacktestingUI,ChartUI,IndicatorConfigUI,IndicatorSelectorModal,ReplayUI,TestSettingsFormBuilder,ToastNotification}.js`        | F-33, F-34, F-41, F-25 | UI                                                                                                                                                                                                                                                          |
| `src/core/runtime/__tests__/*` (96) + `src/ui/__tests__/*` (1)                                                                         | various                | tests                                                                                                                                                                                                                                                       |
| `src/executor/docs/*` (4 reports)                                                                                                      | I-05, I-10             | legacy findings (archived)                                                                                                                                                                                                                                  |
| `binomo-chart-demo.user.js`                                                                                                            | F-04, F-05             | root product entry (670 lines) — live WS tick hook, candle API backfill pagination, custom-TF aggregation, chart initialization; requires `window.ERC` preloaded from `dist/erc-chart-library.user.js`                                                      |
| `deriv-chart-demo.user.js`                                                                                                             | F-04, F-05             | root product entry (323 lines) — Deriv WS candle history + live OHLC subscription, chart init; requires `window.ERC`                                                                                                                                        |
| `rollup.config.js`                                                                                                                     | build                  | build config — packages `src/main.js` (main library), `src/executor/main.js` (executor), and auto-detects 22 indicator plugins with `plugin.json` (autoExportIndicator, WORKER_BUNDLE embedding up to 2MB, autoLoader wrapper, userscript header injection) |
| `optimizer/scripts/*`, `optimizer/tests/*`                                                                                             | F-35, F-36             | optimizer                                                                                                                                                                                                                                                   |
| `pinescripts/*.pine` (4)                                                                                                               | F-13                   | Pine references                                                                                                                                                                                                                                             |

**Files not inspected:** none in `src/` — all 299 first-party `src/` files enumerated; 201 non-test mapped above, 98 tests classified as test coverage. Root `binomo-chart-demo.user.js`/`deriv-chart-demo.user.js` (userscript entries) enumerated, not deeply read. `optimizer/` generated sweep outputs enumerated, scripts read.

---

## 22. Feature traceability matrix

| Feature           | Source evidence                                            | Tests                                                            | Doc behavior         | Status      | Confidence |
| ----------------- | ---------------------------------------------------------- | ---------------------------------------------------------------- | -------------------- | ----------- | ---------- |
| F-03 candle store | `src/core/CandleDataStore.js:6-459`                        | `CandleDataStoreBoundedInsert/BulkInsertParity/View.test.js`     | docs                 | IMPLEMENTED | HIGH       |
| F-04 live tick    | `CandlestickChart.js:500-570`                              | `CandlestickChartExecutionFactories.test.js`                     | docs                 | IMPLEMENTED | HIGH       |
| F-07 MTF          | `src/core/runtime/MTFResolver.js:316-494`                  | `MTFResolver/MTFResolverCache/MTFSecurity.test.js`               | docs                 | IMPLEMENTED | MEDIUM     |
| F-09 TA           | `src/ta/functions/*.js`                                    | parity tests for rsi/bb/stoch/atr/tr/adx/arma/a2rma/ema/sma only | docs                 | IMPLEMENTED | HIGH       |
| F-15 signal       | `BinarySignalCollector.js`, `BacktestingEngine.js:641-793` | `BinarySignalCollector.test.js`                                  | docs                 | IMPLEMENTED | HIGH       |
| F-18 backtest     | `BacktestingEngine.js:802-903`                             | `BacktestingEngineBalanceSimulation/…/Isolation.test.js`         | docs                 | IMPLEMENTED | HIGH       |
| F-22 stake        | `backtestingMoney/StakeModeSelector.js` + 4 mode files     | `BacktestingEngineBalanceSimulation.test.js`                     | docs                 | IMPLEMENTED | HIGH       |
| F-27 execution    | `TradeExecutor.js:108-127`                                 | none (no executor unit tests)                                    | TRADING_EXECUTOR.md  | IMPLEMENTED | HIGH       |
| F-37 persistence  | `UnifiedIndexedDBStorage.js`                               | none                                                             | INDEXEDDB_STORAGE.md | IMPLEMENTED | HIGH       |
| F-38 config       | `ConfigManager.js`                                         | none                                                             | docs                 | IMPLEMENTED | HIGH       |

---

## 23. Terminology and glossary

- **Building candle:** current in-progress candle (mutated per tick, not yet finalized).
- **Finalized candle:** closed candle written to the store (immutable).
- **CONFIRMED/LIVE/ROLLING:** HTF policies — only-finalized / includes-building / synthetic-rolling.
- **Penultimate state:** `__state` storing state as of second-to-last candle for O(1) tick.
- **mgSequenceId / mgStep:** martingale sequence identifier and step within sequence.
- **flatCandleResult:** rule for close===open (win/loss/neutral).
- **Hedge mode:** emit opposite-direction signal at same candle.
- **Skip reason:** `no-next-candle` / `missing-entry-candle` / `unknown`.

---

## 24. Final completeness assessment

**Historical inspection:** all 299 first-party `src/` files enumerated (201 non-test mapped to features/infrastructure; 98 tests classified as test coverage); root `binomo-chart-demo.user.js`, `deriv-chart-demo.user.js`, `rollup.config.js`, `package.json`, scripts, docs, 4 pine scripts, optimizer scripts. Signal repo read-only at `master` c239064; **Signal not modified**; no ERC-Chart application code, dependencies, or unrelated files changed.

**Historical completeness gate (for the recorded snapshot only; not current Signal HEAD):**

- [x] Every relevant first-party source file has an explicit coverage disposition (§21).
- [x] All discovered product capabilities represented (§4 feature map).
- [x] All discovered indicators + TA functions accounted for (§6, §7).
- [x] All major business workflows documented (§5, §11, §12, §13, §14).
- [x] Important formulas/decisions have source evidence (file:line refs throughout).
- [x] Implemented vs documented-only distinguished (§6.3 Pine scripts DOCUMENTED_ONLY; legacy executor EXCLUDE).
- [x] Unknown/ambiguous behavior explicitly marked (§20 I-01..I-12).
- [x] Independent verification: prior investigation agents and verification agents confirmed the source inventory, market data, signal/backtest, trade/persistence, TA function count, 21-plugin catalog, optimizer acceptance rules (matrix-sweep count corrected to 84), diagnostics, and Markdown structure. In this session, two additional independent read-only agents re-inspected all 7 formerly partial plugin `main.js` files and root userscripts/build pipeline. Agent findings were integrated; helper internals and runtime behavior remain static-only limitations.
- [x] Document internally consistent after dedup-site correction, matrix-sweep count correction, and structural validation.
- [x] No legacy architecture recommended (§1, §13 — exclude browser executor; use official provider APIs + credential bridge).

**Remaining gaps:** Plugin detail (I-11) is now statically re-inspected for all 21 plugins; only framework-helper internals and runtime NaN semantics remain unverified. MTF cache invalidation fix (I-03), stake-limit enforcement (I-04), payout persistence decision (I-02), and TA parity test gaps (I-12) remain open and must be resolved before ERC-Chart implementation planning for those areas.

**Repository path:** `docs/product/reference-feature-catalog.md`. The historical destination note in the original inventory referred to an earlier repository layout.

**Validation performed:** Markdown structure reviewed; headings align with mission §10 (24 sections); all file:line references point to verified Signal source; no Signal source code copied into this document (behavior only).

---

_End of catalogue._
