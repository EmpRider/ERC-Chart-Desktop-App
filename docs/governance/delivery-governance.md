# Delivery governance

> Consolidated operating reference. The former application-gate contract, review runbook, and calibration procedure remain as separate labelled parts. Machine-enforced controls remain distinct from manual review evidence.

## Part I — Application gate contract

### Purpose — application gate contract

The stable `Delivery gates` workflow exists before the application scaffold. Until a root `package.json` exists, it reports application checks as not applicable and never claims that an application build passed.

### Required Root Scripts

| Script | Owner issue | Platforms | Required behavior |
| --- | --- | --- | --- |
| `format:check` | ECDD-56 | Windows | Exit `0` only when formatting is compliant; do not modify files. |
| `lint` | ECDD-56 | Windows | Exit `0` only when strict lint rules pass. |
| `typecheck` | ECDD-56 | Windows | Exit `0` only when the complete TypeScript workspace type-checks. |
| `test:unit` | ECDD-56 | Windows | Run deterministic unit tests and fail on any test failure. |
| `test:integration` | ECDD-56 | Windows | Run isolated integration tests and fail on any test failure. |
| `build` | ECDD-54 | Windows | Build the declared workspace without publishing or signing. |
| `test:performance` | ECDD-56 | Windows | Run reproducible performance checks and fail declared regressions. |
| `audit:ci` | ECDD-56 | Release | Run the approved dependency/security audit and fail blocking findings before release publication. |
| `version:check` | ECDD-54 | Windows | Validate version consistency without changing versions. |
| `package:win` | ECDD-62 | Windows | Build the unsigned NSIS x64 installer without publishing it. |
| `smoke:installer` | ECDD-62 | Windows | Exercise the installer smoke contract and fail unsafe or incomplete packaging. |

ECDD-54 owns the root npm workspace and application manifest. When that scaffold is created, it removes `tools/delivery-governance/package-lock.json`, includes the governance tool in the root npm workspace, and moves the governance dependency graph into the single root `package-lock.json`.

ECDD-56 owns the strict lint, type, test, audit, and performance gates. Those commands must be non-interactive and deterministic in CI.

ECDD-62 owns `package:win`, `smoke:installer`, checksum generation, tag creation, GitHub Release publication, and the release workflow. No checksum, tag, release, installer publication, or auto-update behavior is part of the governance bootstrap.

### Platform Rules

- `Application / Windows` runs for task-to-epic and epic-to-main pull requests whenever the root application manifest is present and the change is not documentation-only or delivery-governance-only.
- Windows installer packaging and installer smoke steps run only for an `epic/*` pull request targeting `main`.
- `Application / Linux` is not part of the pull-request delivery gates while the project targets Windows releases only.
- `audit:ci` remains enforced by the release workflow and is not part of pull-request delivery gates.
- A skipped Windows job is valid only for documentation-only changes, delivery-governance-only changes, or when no application manifest exists.
- Cancelled jobs and missing required scripts fail the aggregate gate.

---

## Part II — Delivery review runbook

### Purpose — delivery review runbook

This runbook is the operational source of truth for task-to-epic and epic-to-main
pull requests.

Solo-maintainer mode permits `EmpRider` to author and merge after every
GitHub-enforced condition is current. The machine-enforced merge contract is
fail-closed and has no administrator bypass.

Qodo and Code Review AI currently publish comments or review evidence rather than
stable pass/fail contexts. GitHub rulesets do not enforce Qodo or Code Review AI.
They are manual, non-blocking review evidence: the maintainer should request and
consider them at the documented stage, but this runbook does not claim that they
technically block a GitHub merge.

CodeRabbit has two distinct roles. Its stable `CodeRabbit` status context is part
of the machine-enforced contract, while a separately requested comprehensive
CodeRabbit review is operational review evidence. These two roles must not be
conflated.

### Machine-Enforced GitHub Evidence

- Deterministic checks run before any AI review.
`semgrep-cloud-platform/scan` and `CodeRabbit` are the required GitHub status
contexts. During the temporary implementation-alignment stage, `Delivery gates`
continues to run and report its result but is intentionally not a required merge
context. This is a temporary exception, not a disabled workflow or waived test.
- CodeRabbit required status remains mandatory at both pull-request levels.
- A missing, skipped, cancelled, stale, or failed required context blocks merge.
- Strict branch freshness requires the pull-request head to be current with its
  target branch.
- Merge is blocked until all review conversations are resolved.
- `CODEOWNERS` routes ownership to `@EmpRider`; it is not a self-approval gate.
- Any code commit invalidates prior review evidence for affected checks.
- A bot comment is evidence, not a GitHub approval or status check.
- A provider becomes required by a ruleset only after calibration proves a stable
  machine-readable pass/fail context.

### Manual AI Evidence

- Manual comprehensive CodeRabbit review is mandatory only for epic-to-main.
- Task-to-epic requires a maintainer code review on the stable exact head.
- On task-to-epic, request one comprehensive CodeRabbit review when current quota
  is available. If quota is unavailable or rate-limited, record that fact and continue
  after maintainer code review once all machine gates and conversations are clean.
- The process must not delay a task-to-epic merge solely for manual CodeRabbit review capacity.
- When a manual CodeRabbit review is requested, it runs before Qodo so its findings
  can be handled before optional follow-up review evidence.
- Qodo is requested with `/agentic_review` only on a stable head during approved
  capacity.
- Code Review AI is reserved for epic-to-main pull requests only.
- Findings from any manual review that is actually run should be fixed or
  explicitly rejected with rationale.
- Review comments that create GitHub conversations remain enforceable through the
  required conversation-resolution rule.
- Absence of optional task-to-epic CodeRabbit, Qodo, or Code Review AI evidence
  does not create a GitHub ruleset failure under the current provider capabilities.

### Task-to-Epic Sequence

1. Keep the task pull request in draft while files are changing.
2. Run deterministic commands and record exact output.
3. Mark the pull request ready for review.
4. Wait for current-head `semgrep-cloud-platform/scan` and `CodeRabbit` required
   status contexts. Inspect the `Delivery gates` result as diagnostic evidence;
   it remains running but is non-blocking during the temporary alignment stage.
5. Perform maintainer code review on the stable exact head and resolve every
   actionable finding and every review conversation.
6. Check CodeRabbit manual-review capacity once. If quota is available, request
   one comprehensive review and consider its findings. If quota is unavailable or
   rate-limited, record the capacity result and continue without polling for it.
7. During approved Qodo capacity, request `/agentic_review` after the machine
   gates are clear and the head is stable.
8. Consider any manual AI findings and resolve any GitHub conversations they
   create.
9. Confirm Code Review AI was not intentionally invoked on the task pull request.
10. Recheck the machine-enforced merge contract and squash merge with expected-head
    locking.

A fix commit returns the sequence to step 4 and requires a fresh maintainer code
review. A manual comprehensive CodeRabbit rerun is best-effort and is requested
only when quota is available.

### Epic-to-Main Sequence

1. Keep the epic pull request in draft while the branch is changing.
2. Run the complete deterministic and Windows packaging suite that applies.
3. Mark the pull request ready for review.
4. Wait for current-head `semgrep-cloud-platform/scan` and `CodeRabbit` required
   status contexts. Inspect the `Delivery gates` result as diagnostic evidence;
   it remains running but is non-blocking during the temporary alignment stage.
5. Perform maintainer code review on the stable exact head and resolve actionable
   findings and conversations.
6. Request and wait for a comprehensive CodeRabbit review on the current stable
   head. This manual comprehensive review is mandatory for epic-to-main.
7. Request Qodo `/agentic_review` on the stable head when capacity is available.
8. Invoke Code Review AI once after the earlier evidence is clear.
9. Consider the manual AI findings and resolve any GitHub conversations.
10. Recheck the machine-enforced merge contract and merge with a merge commit using
    expected-head locking.

After any code or governance commit made after review evidence, return to step 4
for the applicable pull-request level. Rerun affected machine checks, including CodeRabbit.
For task-to-epic, repeat maintainer code review and request manual comprehensive CodeRabbit review only when quota is available; if unavailable, record the approved unavailability explicitly and continue once required statuses and conversations are clean. For epic-to-main, fresh comprehensive CodeRabbit review remains mandatory. Request fresh manual reviews on the stable head when their applicable policy requires them and never represent stale evidence as current.

### Review Capacity

Task-to-epic work must not spend repeated turns waiting on CodeRabbit manual-review
quota. Check capacity once after the exact head is stable. If a review is available,
run it once and handle its findings. If capacity is unavailable or rate-limited,
record the result, complete maintainer code review, and proceed when the required
machine statuses and conversation-resolution gate are green.

Epic-to-main is the mandatory comprehensive CodeRabbit boundary. Reserve available
CodeRabbit review capacity for this level; if comprehensive review capacity is
unavailable, the epic-to-main merge remains blocked until that review can run.

Code Review AI quota is eight first-pass epic reviews plus two re-reviews. It must
not be intentionally invoked on task pull requests. The re-reviews remain
reserved for coherent fixes after an initial epic review.

For an active Qodo trial, record the observed numeric day in `trialDay` and use
matching `displayText` in the form `Day N of 14 · Trial`. For example, day one is
`Day 1 of 14 · Trial`. When Qodo capacity is inactive or unavailable, set
`active: false`, omit `trialDay`, and record a non-empty explanatory `displayText`.
Keep `exactEndsOn` as `null` unless the provider exposes a trustworthy date.

Provider unavailability does not weaken the machine-enforced GitHub contract. It
means the corresponding optional manual evidence is unavailable and must be
recorded honestly rather than represented as a blocking status. The exception is
manual comprehensive CodeRabbit review on epic-to-main, which this runbook makes
an operational merge requirement even though its separate status context is the
machine-enforced check.

### Failure Handling

- Missing or cancelled required status: do not merge.
- Required status attached to an older head: rerun it.
- Out-of-date branch: update the branch and rerun affected checks.
- New blocking Semgrep finding: do not merge.
- Comprehensive CodeRabbit review unavailable or rate-limited on task-to-epic:
  record the result, complete maintainer code review, and continue when the
  machine-enforced contract is green.
- Comprehensive CodeRabbit review unavailable or rate-limited on epic-to-main:
  do not merge until a fresh comprehensive review can run.
- Actionable manual AI finding: fix it or record a reasoned rejection.
- Unresolved conversation: do not merge.
- Unexpected status-context name: do not edit the live ruleset until the exact
  stable name is calibrated and committed.

---

## Part III — Gate calibration procedure

### Preconditions

- Bootstrap PR #1 is merged and the initial rulesets are active.
- The same `EmpRider` identity performs branch creation, commits, pull-request
  authorship, review coordination, and merge through `@GitHub` MCP.
- CodeRabbit, Semgrep, Qodo, and Code Review AI are installed for the repository.
- For an active Qodo trial, record the observed numeric day in `trialDay` and use
  the matching `displayText` form `Day N of 14 · Trial`. For example, day one is
  recorded as `Day 1 of 14 · Trial`.
- For inactive or unavailable Qodo capacity, set `active: false`, omit `trialDay`,
  and record a non-empty explanatory `displayText`.
- `exactEndsOn` remains `null` unless Qodo exposes a trustworthy date.
- No administrator bypass or bypass actor is used.

Qodo and Code Review AI are manual review evidence, not machine-enforced merge conditions.
Only stable pass/fail contexts may be added to GitHub rulesets. The stable
`CodeRabbit` status context is required at both pull-request levels, while manual
comprehensive CodeRabbit review follows the tiered policy below.

### Create Calibration Work

Use Jira epic `ECDD-53` and child task `ECDD-56`. Create the epic branch from
current `main`, then create the task branch from that epic branch. Use only Jira
returned keys in branch names and pull-request bodies.

### Level 1: Task-to-Epic

1. Open the task pull request as a draft.
2. Add a temporary non-production JavaScript fixture containing an obvious injection sink.
3. Mark the pull request ready and record Semgrep blocking behavior and the stable
   `CodeRabbit` status context.
4. Return to draft, remove the unsafe fixture, and commit the safe implementation.
5. Wait for `semgrep-cloud-platform/scan` and `CodeRabbit` on the stable current
   head. Record the `Delivery gates` result separately as diagnostic evidence;
   it is not a required merge context during the temporary alignment stage.
6. Perform maintainer code review on the stable exact head.
7. Check manual CodeRabbit review capacity once. If quota is available, request
   one comprehensive review and record its findings. If quota is unavailable or
   rate-limited, record that result and continue without waiting or polling.
8. Request Qodo with `/agentic_review` after the machine gates are clear when
   approved capacity is available.
9. Record Qodo login, comment or review representation, referenced head SHA, and
   any actionable finding.
10. Confirm Code Review AI was not intentionally invoked on the task pull request.
11. Confirm an unresolved GitHub conversation blocks merge, then resolve it.
12. Verify the machine-enforced contexts again and squash merge with expected-head
    locking.

Task-to-epic manual comprehensive CodeRabbit review is best-effort. Its absence
because quota is unavailable must not delay merge after maintainer code review,
required statuses, and conversation resolution are clean. Qodo is also observed
manual evidence in this calibration; its absence is not claimed as a ruleset
failure.

### Level 2: Epic-to-Main

1. Open the epic pull request from `epic/ECDD-53-repository-build` to `main`.
2. Confirm all required machine contexts on the current head.
3. Perform maintainer code review on the stable exact head.
4. Request and wait for a fresh comprehensive CodeRabbit review. This manual
   comprehensive review is mandatory for epic-to-main.
5. Request Qodo `/agentic_review` on the stable head when capacity is available.
6. Invoke Code Review AI once after earlier evidence is clear.
7. Record manual provider evidence and resolve conversations the reviews create.
8. Add one harmless reviewable commit to prove earlier current-head statuses are
   no longer current.
9. Rerun affected machine checks, repeat maintainer review, and obtain a fresh
   comprehensive CodeRabbit review before merge; re-observe other manual reviewers
   as appropriate.
10. Merge with a merge commit using expected-head locking.

Do not merge the epic merely to finish task-level calibration. Level 2 runs when
`ECDD-53` is otherwise ready for normal integration.

### Enforcement Tests

Calibration must prove these GitHub-enforced conditions:

- a missing required status blocks merge;
- an out-of-date branch blocks merge until updated and rechecked;
- an unresolved conversation blocks merge;
- a disallowed merge method is unavailable;
- a direct push to `main` or `epic/*` is rejected;
- a non-fast-forward push to `main` or `epic/*` is rejected;
- branch deletion is rejected;
- approval count is zero;
- Code Owner self-approval is not required; and
- bypass lists remain empty.

Calibration must not claim that missing Qodo or Code Review AI evidence causes a
GitHub ruleset failure.

### Evidence Rules

Populate calibration evidence only from real observations. Record stable check
names observed during the previous seven days. Expected required contexts are:

```text
semgrep-cloud-platform/scan
CodeRabbit
```

`Delivery gates` remains enabled and runs on pull requests, but its result is
non-blocking during the temporary implementation-alignment stage. Before leaving
this stage, restore `Delivery gates` to both desired-state rulesets and the
ruleset contract tests, restore the corresponding required-context wording here,
run the governance suite, and reconcile the live GitHub rulesets through the
approved administrator workflow.

Do not guess or normalize a context name. When GitHub emits a different exact
stable name, update both desired-state rulesets and their tests, rerun the suite,
and then edit live rulesets.

Record comment-only and review-only providers as manual review evidence rather
than GitHub approvals or status checks. Their findings can still create review
conversations, and conversation resolution remains machine-enforced. A manually
requested comprehensive CodeRabbit review is optional for task-to-epic when quota
is unavailable and mandatory for epic-to-main.

The Jira evidence comment must include the task PR number, current head SHA,
exact required contexts, Qodo capacity text, manual provider observations, live
ruleset read-back, unresolved-conversation result, branch-freshness result,
approval count, and empty bypass confirmation.

### Completion

Task-level calibration completes after the task pull request is squash merged
into its declared epic branch with expected-head locking, every machine-enforced
condition is current, and maintainer code review is complete. Manual CodeRabbit
and Qodo evidence is recorded when available but is not represented as a GitHub
merge condition at this level.

Epic-level calibration uses the stronger operational boundary: machine contexts
and conversations are enforced by GitHub, while maintainer review and fresh
manual comprehensive CodeRabbit review must both be complete before epic-to-main
merge. Qodo and Code Review AI remain documented manual evidence.

---
