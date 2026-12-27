import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { parse } from "yaml";
import {
  REQUIRED_APPLICATION_SCRIPTS,
  REQUIRED_WINDOWS_SCRIPTS,
} from "../src/application-contract.mjs";

const root = new URL("../../../", import.meta.url);
const read = (name) => readFile(new URL(name, root), "utf8");

test("review runbook distinguishes machine gates from manual AI evidence", async () => {
  const runbook = await read("docs/governance/delivery-governance.md");
  const required = [
    "Deterministic checks run before any AI review",
    "/agentic_review",
    "stable head",
    "Code Review AI is reserved for epic-to-main",
    "eight first-pass epic reviews plus two re-reviews",
    "Any code commit invalidates prior review evidence",
    "Solo-maintainer mode permits `EmpRider` to author and merge",
    "`semgrep-cloud-platform/scan` and `CodeRabbit` are the required GitHub status",
    "temporary implementation-alignment stage",
    "not a required merge",
    "continues to run and report its result",
    "all review conversations are resolved",
    "fail-closed",
    "no administrator bypass",
    "A bot comment is evidence, not a GitHub approval",
    "GitHub rulesets do not enforce Qodo or Code Review AI",
    "manual, non-blocking review evidence",
    "machine-enforced merge contract",
    "CodeRabbit required status remains mandatory at both pull-request levels",
    "Manual comprehensive CodeRabbit review is mandatory only for epic-to-main",
    "maintainer code review",
    "If quota is unavailable or rate-limited, record that fact and continue",
    "must not delay a task-to-epic merge solely for manual CodeRabbit review capacity",
  ];
  for (const phrase of required) assert.ok(runbook.includes(phrase), phrase);

  const restartRule = runbook.match(
    /After any code or governance commit[\s\S]*?as current\./,
  )?.[0];
  assert.ok(restartRule, "post-evidence restart rule");
  for (const phrase of [
    "After any code or governance commit",
    "return to step 4",
    "including CodeRabbit",
    "task-to-epic",
    "maintainer code review",
    "manual comprehensive CodeRabbit review only when quota is available",
    "epic-to-main",
    "fresh comprehensive CodeRabbit review remains mandatory",
    "record the approved unavailability explicitly",
  ])
    assert.ok(restartRule.includes(phrase), phrase);
});

test("application contract declares every stable script and handoff", async () => {
  const contract = await read("docs/governance/delivery-governance.md");
  for (const script of [
    ...REQUIRED_APPLICATION_SCRIPTS,
    ...REQUIRED_WINDOWS_SCRIPTS,
  ]) {
    assert.ok(contract.includes(`\`${script}\``), script);
  }
  for (const phrase of [
    "ECDD-54",
    "ECDD-56",
    "ECDD-62",
    "checksum generation",
    "tag creation",
    "GitHub Release publication",
    "single root `package-lock.json`",
  ])
    assert.ok(contract.includes(phrase), phrase);
});

test("calibration procedure requires two levels and honest provider evidence", async () => {
  const procedure = await read("docs/governance/delivery-governance.md");
  for (const phrase of [
    "same `EmpRider` identity",
    "Level 1: Task-to-Epic",
    "Level 2: Epic-to-Main",
    "obvious injection sink",
    "/agentic_review",
    "Code Review AI once",
    "missing required status",
    "out-of-date branch",
    "unresolved conversation",
    "direct push",
    "non-fast-forward push",
    "previous seven days",
    "Day 1 of 14 · Trial",
    "manual review evidence",
    "not machine-enforced merge conditions",
  ])
    assert.ok(procedure.includes(phrase), phrase);
});

test("solo-maintainer amendment preserves the enforceable boundary", async () => {
  const design = await read(
    "docs/history/governance/2026-07-31-solo-maintainer-review-governance-design.md",
  );
  for (const phrase of [
    "GitHub-enforced merge conditions",
    "manual, non-blocking evidence",
    "does not claim that Qodo or Code Review AI blocks a GitHub merge",
    "original version and release policy remains unchanged",
  ])
    assert.ok(design.includes(phrase), phrase);
});

test("delivery workflow executes every governance verification command", async () => {
  const workflow = await read(".github/workflows/delivery-gates.yml");
  assert.ok(
    workflow.includes(
      ".github/workflows/delivery-gates.yml|.github/rulesets/*|docs/governance/*|tools/delivery-governance/*",
    ),
    "ruleset and governance-document changes must skip the application suite",
  );
  for (const command of [
    "npm install --global npm@12.0.2",
    "npm ci --ignore-scripts",
    "npm --workspace @erc-chart/delivery-governance test",
    "npm --workspace @erc-chart/delivery-governance run validate:pr",
    "npm --workspace @erc-chart/delivery-governance run validate:repository",
    "npm --workspace @erc-chart/delivery-governance run lint:markdown",
    "node tools/delivery-governance/src/github-admin.mjs",
  ])
    assert.ok(workflow.includes(command), command);
});

test("release workflow ignores documentation and workflow-only pushes", async () => {
  const source = await read(".github/workflows/release.yml");
  const workflow = parse(source);
  assert.deepEqual(workflow.on.push.branches, ["main"]);
  assert.deepEqual(workflow.on.push.paths, [
    "apps/**",
    "packages/**",
    "tools/**",
    "package.json",
    "package-lock.json",
    ".npmrc",
    ".nvmrc",
    "eslint.config.mjs",
    "tsconfig.base.json",
    "tsconfig.json",
    "tsconfig.tests.json",
  ]);
  assert.ok(Object.hasOwn(workflow.on, "workflow_dispatch"));
  assert.ok(
    source.includes('["tag", "--merged", "HEAD", "--list", "v*"]'),
    "release preflight must consider only release tags reachable from HEAD",
  );
});

test("calibration evidence schema requires solo-maintainer enforcement assertions", async () => {
  const schema = JSON.parse(
    await read("docs/governance/calibration-evidence.schema.json"),
  );
  assert.deepEqual(schema.properties.maintainer, { const: "EmpRider" });
  assert.equal(schema.properties.codingAuthor, undefined);
  assert.equal(schema.properties.independentApprover, undefined);
  assert.ok(
    schema.properties.assertions.required.includes("requiredStatusesBlock"),
  );
  assert.ok(
    schema.properties.assertions.required.includes("staleBranchBlocks"),
  );
  assert.ok(
    schema.properties.assertions.required.includes(
      "unresolvedConversationBlocks",
    ),
  );
  assert.ok(
    schema.properties.assertions.required.includes("mergeMethodsEnforced"),
  );
  assert.equal(
    schema.properties.assertions.properties.soloMaintainer.const,
    true,
  );
  assert.ok(schema.properties.reviewers.required.includes("codeReviewAi"));
});

test("calibration evidence includes representative solo-maintainer observations", async () => {
  const example = JSON.parse(
    await read("docs/governance/calibration-evidence.example.json"),
  );
  assert.equal(example.maintainer, "EmpRider");
  assert.equal(example.qodoCapacity.displayText, "Day 1 of 14 · Trial");
  assert.equal(example.qodoCapacity.active, true);
  assert.equal(example.qodoCapacity.exactEndsOn, null);
  assert.deepEqual(example.reviewers.coderabbit.observedContexts, [
    "CodeRabbit",
  ]);
  assert.deepEqual(example.reviewers.semgrep.observedContexts, [
    "semgrep-cloud-platform/scan",
  ]);
  assert.equal(example.assertions.requiredStatusesBlock, true);
  assert.equal(example.assertions.documentationMergeCreatedNoRelease, true);
});
