#!/usr/bin/env node
// test-obligation: protects=.github/workflows obligations=contract,failure-path,convention

/**
 * journal-carrier-ci.test.ts — the carrier's forge-time check (issue #783 S2,
 * re-cut when the dead PR trigger was replaced by a workflow_run follower).
 *
 * The only machine gate over fragment *shape* used to be `journal-carrier-check`
 * in the local gate, which rides the pre-push hook. A commit that skips its hook
 * (or a session whose clone has none installed) published two fragments with no
 * trailing newline in `91b0c141f`, and the weekly aggregator then refused the
 * whole week fail-closed. The shape gate was red on `main` and nothing on the
 * forge had looked.
 *
 * The first cut checked the carrier on `pull_request` over the carrier's
 * paths — and was recursion-dead for the one PR that matters most: the weekly
 * batch is created with `GITHUB_TOKEN` (the repo carries no JOURNAL_PR_TOKEN
 * secret), and GitHub never runs a workflow for an event that token created.
 * Every weekly journal PR shipped a startup-failed run with zero jobs and a
 * red X (PR #1010, run 49699812590); no `if:` can help, because the run dies
 * before any job exists.
 *
 * So the check follows the aggregation instead of the PR event. A
 * `workflow_run` job on `journal-aggregate` fires in the base repository's
 * context regardless of the token that created the batch PR, waits for the
 * aggregation to settle, and only behind a successful push checks out the
 * tree the aggregation produced (`workflow_run.head_sha` — the batch PR's
 * head) and runs the gate's own argv. Per-branch coverage for human commits
 * keeps its older carriers: the local gate's `journal-carrier-check` (the
 * pre-push hook) and the aggregator's own fail-closed validate-then-mutate,
 * whose receipt is now teed into the run summary visible on the forge.
 *
 * Three properties make this job worth having rather than decorative, and all
 * are asserted here rather than described:
 *
 *  - **No second copy of the command.** The workflow runs the argv the local
 *    gate's `journal-carrier-check` step declares, read from `STEPS` — a
 *    literal copy would drift the day the step changes, which is exactly the
 *    two-grammar split the journal's own contract forbids;
 *  - **No masked verdict.** The job's status IS the command's exit code, and
 *    the refusal block reaches the run summary. A `|| true` here would make
 *    the job green over a carrier the aggregator refuses. The same visibility
 *    contract covers the aggregator itself (CI-6): its receipt — refusal
 *    names and the `quarantined` rows included — reaches the aggregation
 *    run's summary;
 *  - **The rejected censor stays rejected.** A pre-push
 *    `journal aggregate --check` inside the aggregation step would refuse
 *    what the aggregator quarantines (issue #927's mechanical-fault path) and
 *    deadlock the weekly batch fail-closed. CI-6 forbids its return.
 *
 * The reproducer from the issue is frozen as a fixture (case `CI-5`): a
 * carrier holding a truncated fragment must be refused by the very command
 * the workflow runs, and the same carrier with the terminator appended must
 * pass. Nothing else is padded in.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { DEPS, STEPS } from "../scripts/local-gate.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WORKFLOW = ".github/workflows/journal-carrier.yml";
const JOURNAL_WORKFLOW = ".github/workflows/agentic-workflow-journal.yml";
const CARRIER = ".agentic-workflow/journal";
const CLI = "packages/agentic-workflow/bin/agentic-workflow.ts";
const read = (rel: string): string => fs.readFileSync(path.join(ROOT, rel), "utf8");

/** The gate step this workflow carries — the ONE owner of the command's argv. */
const STEP = STEPS.find((entry) => entry.id === "journal-carrier-check");
/** The command tail, minus the interpreter the gate spawns it with. */
const COMMAND = STEP!.argv!.slice(1).join(" ");

/** Every token appears in `text`, in order — the loose form a shell line needs
 *  (`bun run --cwd <dir> build` carries `run` and `build` without adjacency). */
function assertTokensInOrder(text: string, tokens: string[], label: string): void {
  let cursor = 0;
  for (const token of tokens) {
    const at = text.indexOf(token, cursor);
    assert.notEqual(at, -1, `${label}: the workflow never names "${token}" in order (missing from ${JSON.stringify(tokens.join(" "))})`);
    cursor = at + token.length;
  }
}

test("CI-1 the carrier check follows the aggregation run, never the PR event", () => {
  const workflow = read(WORKFLOW);
  // A `pull_request` job over the carrier's paths was recursion-dead for the
  // one PR that matters most: the weekly batch, created with GITHUB_TOKEN. No
  // `if:` can save it — the run dies before any job exists.
  const trigger = workflow.slice(workflow.indexOf("on:"), workflow.indexOf("permissions:"));
  assert.doesNotMatch(trigger, /pull_request/u, "the PR event is the dead trigger — a GITHUB_TOKEN-created batch PR never fires it (PR #1010, run 49699812590)");
  assert.match(trigger, /workflow_run:/u, "the check rides the aggregation run's own event, which fires in the base context whatever token created the PR");
  assert.match(trigger, /workflows:\s*\n\s*-\s*journal-aggregate/u, "the followed workflow is the weekly aggregator");
  assert.match(trigger, /types:\s*\n\s*-\s*completed/u, "the follower waits for the aggregation to settle");
  assert.match(workflow, /github\.event\.workflow_run\.conclusion\s*==\s*'success'/u, "a failed or skipped aggregation push leaves no new carrier to check");
  assert.match(workflow, /github\.event\.workflow_run\.head_sha/u, "the job checks out the tree the aggregation pushed — also the batch PR's head");
});

test("CI-2 the workflow runs the gate step's argv instead of a copy", () => {
  assert.ok(STEP, "the local gate still declares the journal-carrier-check step");
  read(WORKFLOW)
    .split("\n")
    .some((line) => line.includes(COMMAND)) ||
    assert.fail(`the workflow must run "${COMMAND}" — the tokens come from scripts/local-gate.ts STEPS, so the two carriers cannot drift`);
});

test("CI-3 a refusal is never masked into a green run", () => {
  const workflow = read(WORKFLOW);
  assert.match(workflow, /set -o pipefail|set -euo pipefail|set -e pipefail/u, "a piped run needs pipefail or the command's exit code is the tee's");
  assert.doesNotMatch(workflow, /\|\|\s*true/u, "a masked refusal makes the job green over a carrier the aggregator refuses");
  assert.doesNotMatch(workflow, /continue-on-error/u, "the verdict is the command's exit code");
  assert.match(workflow, /GITHUB_STEP_SUMMARY/u, "the refusal block must reach the run summary, or a red run explains nothing");
});

test("CI-4 the job carries the prerequisites the gate declares for the step", () => {
  const workflow = read(WORKFLOW);
  const deps = DEPS["journal-carrier-check"] ?? [];
  assert.ok(deps.length > 0, "the gate declares the step's prerequisites");
  for (const id of deps) {
    const dependency = STEPS.find((entry) => entry.id === id);
    assert.ok(dependency, `the prerequisite ${id} is a real step`);
    const tokens = dependency.argv!.slice(1);
    assertTokensInOrder(workflow, tokens, `prerequisite ${id}`);
    if (dependency.cwd !== ".") {
      assert.ok(workflow.includes(dependency.cwd!), `prerequisite ${id} runs in ${dependency.cwd}, and the workflow must name that directory`);
    }
  }
});

test("CI-5 a truncated fragment is refused, and the terminator is the whole repair", () => {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "journal-carrier-ci-"));
  try {
    fs.mkdirSync(path.join(scratch, CARRIER), { recursive: true });
    const name = "20261201T195334Z-main-narrative-01a224cd-739d-7755-ad77-4db30835bcce.md";
    const block = "## 20261201T195334Z — main — narrative\n\n- body\n";
    const run = () => spawnSync(process.execPath, [path.join(ROOT, CLI), "journal", "aggregate", "--check", "--dir", scratch], { encoding: "utf8" });

    fs.writeFileSync(path.join(scratch, CARRIER, name), block.trimEnd());
    const refused = run();
    assert.equal(refused.status, 2, "a fragment with no terminating newline is a refusal, not a warning");
    assert.match(refused.stderr, new RegExp(`fragment "${name}" is not a newline-terminated entry block`, "u"));

    fs.writeFileSync(path.join(scratch, CARRIER, name), block);
    const accepted = run();
    assert.equal(accepted.status, 0, "the same bytes plus the terminator conform — the repair never rewrites an entry");
    assert.match(accepted.stdout, /"refusals":\[\]/u);
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
});

test("CI-6 the aggregation run's receipt reaches the run summary, and the rejected censor stays rejected", () => {
  const workflow = read(JOURNAL_WORKFLOW);
  const step = workflow.split("- name: ").find((piece) => piece.startsWith("Aggregate into the week branch"));
  assert.ok(step, "the aggregate step exists");
  assert.match(step, /set -euo pipefail/u, "the step is fail-closed: an aggregate refusal fails it");
  assert.match(step, /GITHUB_STEP_SUMMARY/u, "the receipt — refusal names and quarantined rows included — is visible in the run summary");
  // The pre-push `--check` is deliberately absent: the aggregator is
  // validate-then-mutate (issue #405) and a mechanical byte fault must reach
  // quarantine, never deadlock the weekly batch (issue #927).
  assert.doesNotMatch(step, /journal aggregate --check/u, "a pre-push --check would refuse what the aggregator quarantines and deadlock the week");
});

test("CI-7 the follower job reads the tree and nothing else", () => {
  const workflow = read(WORKFLOW);
  const permissions = workflow.slice(workflow.indexOf("permissions:"), workflow.indexOf("jobs:"));
  assert.match(permissions, /contents:\s*read/u, "the job needs the tree");
  assert.doesNotMatch(permissions, /:\s*write/u, "the carrier check writes nothing — a write scope on it is a leak waiting for a bug");
  assert.doesNotMatch(workflow, /secrets\./u, "an offline carrier check needs no secret");
  assert.doesNotMatch(workflow, /GH_TOKEN/u, "no forge client runs here");
});
