import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test, { after } from "node:test";

import { buildIndicatorPackage } from "../../../tools/build-indicator-package.mjs";

const repoRoot = path.resolve(import.meta.dirname, "../../..");
const packageRoot = await mkdtemp(
  path.join(os.tmpdir(), "erc-tsra-rsi-tests-"),
);
const built = await buildIndicatorPackage({
  source: path.join(repoRoot, "packages/indicator-examples/src/tsra-rsi.ts"),
  outputRoot: path.join(packageRoot, "package"),
  id: "erc.indicator.tsra-rsi",
  version: "0.1.0",
});
const entry = await readFile(
  path.join(built.packageRoot, built.manifest.entry),
);
const { default: indicator } = await import(
  `data:text/javascript;base64,${entry.toString("base64")}`
);
after(async () => rm(packageRoot, { recursive: true, force: true }));

test("TSRA RSI package compiles with definition, inputs, and RSI/signal plots", () => {
  assert.equal(indicator.definition.id, "erc.indicator.tsra-rsi.main");
  assert.equal(indicator.definition.placement, "pane");
  assert.ok(
    indicator.definition.inputs.some((input) => input.label === "RSI period"),
  );
  assert.ok(indicator.definition.plots.some((plot) => plot.label === "RSI"));
  assert.ok(
    indicator.definition.plots.some((plot) => plot.label === "Oversold"),
  );
  const instance = indicator.createInstance(
    Object.fromEntries(
      indicator.definition.inputs.map((input) => [
        input.key,
        input.defaultValue,
      ]),
    ),
    { instrumentId: "tsra-rsi.fixture", timeframeId: "1m" },
  );
  const candles = Array.from({ length: 90 }, (_, index) => ({
    instrumentId: "tsra-rsi.fixture",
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
  const rsiKey = indicator.definition.outputs.find(
    (output) => output.label === "RSI",
  )?.key;
  assert.ok(rsiKey !== undefined);
  assert.ok(Number.isFinite(last.values[rsiKey] ?? Number.NaN));
});
