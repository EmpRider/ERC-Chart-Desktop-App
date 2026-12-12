import type { BacktestResult } from "./backtest.js";

const schemaVersion = 1;

export interface PersistedReplayDocument {
  readonly schemaVersion: number;
  readonly kind: "replay" | "backtest";
  readonly payload: unknown;
}

export function serializeReplayDocument(
  kind: "replay" | "backtest",
  payload: unknown,
): string {
  const document: PersistedReplayDocument = Object.freeze({
    schemaVersion,
    kind,
    payload,
  });
  return JSON.stringify(document);
}

export function serializeBacktestResult(result: BacktestResult): string {
  return serializeReplayDocument("backtest", result);
}

export function parsePersistedDocument(
  serialized: string,
): PersistedReplayDocument {
  let value: unknown;
  try {
    value = JSON.parse(serialized);
  } catch (cause) {
    throw new Error("Persisted replay document must be valid JSON.", { cause });
  }
  if (
    typeof value !== "object" ||
    value === null ||
    !("schemaVersion" in value) ||
    value.schemaVersion !== schemaVersion
  ) {
    throw new Error("Unsupported replay document schema version.");
  }
  const kind = (value as { readonly kind?: unknown }).kind;
  if (kind !== "replay" && kind !== "backtest")
    throw new Error("Unknown persisted replay document kind.");
  return Object.freeze(value as PersistedReplayDocument);
}

export function parseBacktestResult(serialized: string): BacktestResult {
  const document = parsePersistedDocument(serialized);
  if (document.kind !== "backtest")
    throw new Error("Document is not a backtest result.");
  return document.payload as BacktestResult;
}

export function roundTripBacktestResult(
  result: BacktestResult,
): BacktestResult {
  return parseBacktestResult(serializeBacktestResult(result));
}
