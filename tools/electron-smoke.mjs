import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import electronPath from "electron";
import {
  createElectronArguments,
  createElectronChildEnvironment,
  runElectronProcess,
} from "./electron-smoke-process.mjs";

const root = path.resolve(import.meta.dirname, "..");
const dataUtilitySmokePath = path.join(
  root,
  "tools/electron-data-utility-smoke.mjs",
);
const entryPath = path.join(root, "apps/desktop/dist/main.js");
if (process.platform === "linux" && process.env.DISPLAY === undefined) {
  throw new Error("Electron smoke test requires a display server on Linux.");
}
const userDataPath = await mkdtemp(
  path.join(os.tmpdir(), "erc-electron-smoke-"),
);
const electronArguments = createElectronArguments({
  userDataPath,
  entryPath,
});
const electronEnvironment = createElectronChildEnvironment();
const smokeTimeoutMs = 15_000;

async function runMeasuredSmoke({ stage, args, readyMarker }) {
  const startedAt = performance.now();
  await runElectronProcess({
    executable: electronPath,
    args,
    cwd: root,
    env: electronEnvironment,
    timeoutMs: smokeTimeoutMs,
    readyMarker,
  });
  console.log(
    JSON.stringify({
      component: "electron-runtime-smoke",
      stage,
      elapsedMs: Number((performance.now() - startedAt).toFixed(1)),
      budgetMs: smokeTimeoutMs,
    }),
  );
}

try {
  await runMeasuredSmoke({
    stage: "data-utility-and-renderer-lifecycle",
    args: [dataUtilitySmokePath],
    readyMarker: "ERC_CHART_DATA_UTILITY_SMOKE_READY",
  });
  await runMeasuredSmoke({
    stage: "desktop-main-and-renderer-startup",
    args: electronArguments,
    readyMarker: "ERC_CHART_SMOKE_READY",
  });
} finally {
  await rm(userDataPath, { recursive: true, force: true });
}
