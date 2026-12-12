import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test, { after } from "node:test";

import { buildIndicatorPackage } from "../../../tools/build-indicator-package.mjs";

const repoRoot = path.resolve(import.meta.dirname, "../../..");
const packageRoot = await mkdtemp(
  path.join(os.tmpdir(), "erc-zero-lag-macd-tests-"),
);
const built = await buildIndicatorPackage({
  source: path.join(
    repoRoot,
    "packages/indicator-examples/src/zero-lag-macd.ts",
  ),
  outputRoot: path.join(packageRoot, "package"),
  id: "erc.indicator.zero-lag-macd",
  version: "0.1.0",
});
const entry = await readFile(
  path.join(built.packageRoot, built.manifest.entry),
);
const { default: indicator } = await import(
  `data:text/javascript;base64,${entry.toString("base64")}`
);
after(async () => rm(packageRoot, { recursive: true, force: true }));

test("Zero-Lag MACD package compiles with definition, inputs, and MACD/signal plots", () => {
  assert.equal(indicator.definition.id, "erc.indicator.zero-lag-macd.main");
  assert.equal(indicator.definition.placement, "overlay");
  assert.ok(
    indicator.definition.inputs.some((input) => input.label === "Fast EMA"),
  );
  assert.ok(indicator.definition.plots.some((plot) => plot.label === "MACD"));
  assert.ok(indicator.definition.plots.some((plot) => plot.label === "Signal"));
  const instance = indicator.createInstance(
    Object.fromEntries(
      indicator.definition.inputs.map((input) => [
        input.key,
        input.defaultValue,
      ]),
    ),
    { instrumentId: "zero-lag-macd.fixture", timeframeId: "1m" },
  );
  const candles = Array.from({ length: 90 }, (_, index) => ({
    instrumentId: "zero-lag-macd.fixture",
    timeframeId: "1m",
    openTimeMs: 1_700_000_000_000 + index * 60_000,
    open: 100 + index,
    high: 101 + index,
    low: 99 + index,
    close: 100 + index,
    volume: 100 + index,
  }));
  instance.onHistory(candles);
  const snapshot = instance.snapshot();
  assert.ok(snapshot.points.length > 0);
  const last = snapshot.points.at(-1);
  const macdKey = indicator.definition.outputs.find(
    (output) => output.label === "MACD",
  )?.key;
  assert.ok(macdKey !== undefined);
  assert.ok(Number.isFinite(last.values[macdKey] ?? Number.NaN));
});
