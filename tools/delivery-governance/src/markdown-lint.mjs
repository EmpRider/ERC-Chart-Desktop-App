import fs from "node:fs/promises";
import path from "node:path";
import { parse } from "jsonc-parser";
import { formatLintResults } from "markdownlint/helpers";
import { lint } from "markdownlint/promise";

const repositoryRoot = path.resolve(process.cwd(), "../..");
const excludedFiles = new Set([
  ".github/pull_request_template.md",
  "docs/architecture/decisions.md",
  "docs/product/requirements.md",
  "docs/architecture/system-architecture.md",
  "docs/architecture/market-data-and-provider-runtime.md",
  "docs/architecture/chart-indicator-plugin-architecture.md",
  "docs/architecture/storage-security-reliability.md",
  "docs/quality/verification-release-roadmap.md",
  "docs/roadmap/mvp-implementation-backlog.md",
  "docs/product/reference-feature-catalog.md",
  "docs/roadmap/complete-trading-platform-backlog.md",
  "docs/history/architecture/2026-12-08-legacy-architecture-index.md",
]);
const excludedDirectories = new Set([
  ".git",
  "node_modules",
  "_bmad",
  ".agentic-qe",
  ".claude-flow",
  ".omc",
  ".swarm",
]);

/** Collect markdown files covered by the repository governance lint policy. */
async function collectMarkdownFiles(directory) {
  const files = [];
  const entries = await fs.readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!excludedDirectories.has(entry.name)) {
        files.push(...(await collectMarkdownFiles(absolutePath)));
      }
      continue;
    }
    if (!entry.isFile() || !entry.name.toLowerCase().endsWith(".md")) {
      continue;
    }
    const relativePath = path
      .relative(repositoryRoot, absolutePath)
      .split(path.sep)
      .join("/");
    if (!excludedFiles.has(relativePath)) {
      files.push(absolutePath);
    }
  }
  return files;
}

const configPath = path.join(repositoryRoot, ".markdownlint-cli2.jsonc");
const parseErrors = [];
const parsedConfig = parse(await fs.readFile(configPath, "utf8"), parseErrors, {
  allowTrailingComma: true,
});
if (parseErrors.length > 0) {
  throw new Error(
    `Unable to parse ${configPath}: ${JSON.stringify(parseErrors)}`,
  );
}
const config = parsedConfig?.config ?? parsedConfig;
const files = (await collectMarkdownFiles(repositoryRoot)).sort();
const results = await lint({ files, config });
const errors = formatLintResults(results);
if (errors.length > 0) {
  for (const error of errors) {
    console.error(error);
  }
  process.exitCode = 1;
} else {
  console.log(`Markdown lint passed (${files.length} files).`);
}
