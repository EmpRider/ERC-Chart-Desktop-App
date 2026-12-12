import { spawn } from "node:child_process";
import path from "node:path";
import electronPath from "electron";
import { createElectronChildEnvironment } from "./electron-smoke-process.mjs";

const root = path.resolve(import.meta.dirname, "..");
const entryPath = path.join(root, "apps/desktop/dist/main.js");
const child = spawn(electronPath, [entryPath, ...process.argv.slice(2)], {
  cwd: root,
  env: createElectronChildEnvironment(),
  stdio: "inherit",
});

child.on("error", (error) => {
  console.error(`Electron could not start: ${error.message}`);
  process.exitCode = 1;
});

child.on("close", (code, signal) => {
  if (signal !== null) {
    console.error(`Electron exited after signal ${signal}.`);
    process.exitCode = 1;
  } else {
    process.exitCode = code ?? 1;
  }
});
