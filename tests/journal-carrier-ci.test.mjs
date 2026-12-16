#!/usr/bin/env node
// test-obligation: protects=.github/workflows obligations=contract,failure-path,convention

/**
 * journal-carrier-ci.test.mjs — the carrier's PR-time check (issue #783 S2).
 *
 * The only machine gate over fragment *shape* used to be `journal-carrier-check`
 * in the local gate, which rides the pre-push hook. A commit that skips its hook
 * (or a session whose clone has none installed) published two fragments with no
 * trailing newline in `91b0c141f`, and the weekly aggregator then refused the
 * whole week fail-closed. The shape gate was red on `main` and nothing on the
 * forge had looked.
 *
 * So the check gains a second carrier: a `pull_request` job over
 * `.agentic-workflow/journal/**`. Two properties make that carrier worth having
 * rather than decorative, and both are asserted here rather than described:
 *
 *  - **No second copy of the command.** The workflow runs the argv the local
 *    gate's `journal-carrier-check` step declares, read from `STEPS` — a
 *    literal copy would drift the day the step changes, which is exactly the
 *    two-grammar split the journal's own contract forbids;
 *  - **No masked verdict.** The job's status IS the command's exit code, and the
 *    refusal block reaches the run summary. A `|| true` here would make the job
 *    green over a carrier the aggregator refuses.
 *
 * The reproducer from the issue is frozen as a fixture (case `CI-5`): a carrier
 * holding a truncated fragment must be refused by the very command the workflow
 * runs, and the same carrier with the terminator appended must pass. Nothing
 * else is padded in.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { DEPS, STEPS } from "../scripts/local-gate.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WORKFLOW = ".github/workflows/journal-carrier.yml";
const CARRIER = ".agentic-workflow/journal";
const CLI = "packages/agentic-workflow/bin/agentic-workflow.mjs";
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

/** The gate step this workflow carries — the ONE owner of the command's argv. */
const STEP = STEPS.find((entry) => entry.id === "journal-carrier-check");
/** The command tail, minus the interpreter the gate spawns it with. */
const COMMAND = STEP.argv.slice(1).join(" ");

/** Every token appears in `text`, in order — the loose form a shell line needs
 *  (`bun run --cwd <dir> build` carries `run` and `build` without adjacency). */
function assertTokensInOrder(text, tokens, label) {
  let cursor = 0;
  for (const token of tokens) {
    const at = text.indexOf(token, cursor);
    assert.notEqual(at, -1, `${label}: the workflow never names "${token}" in order (missing from ${JSON.stringify(tokens.join(" "))})`);
    cursor = at + token.length;
  }
}

test("CI-1 a pull_request over the carrier's paths triggers the check", () => {
  const workflow = read(WORKFLOW);
  // `pull_request_target` runs in the base repository's context with a writable
  // token; this job reads a checked-out tree, so it must never be that trigger.
  assert.doesNotMatch(workflow, /pull_request_target/u, "the carrier check reads the PR's own tree — a base-context trigger is a privilege footgun, never a convenience");
  const trigger = workflow.slice(workflow.indexOf("on:"), workflow.indexOf("permissions:"));
  assert.match(trigger, /^on:\n(?:(?!\S).*\n)*?\s+pull_request:/mu, "the check runs on pull_request");
  assert.match(trigger, /paths:[\s\S]*?\.agentic-workflow\/journal\/\*\*/u, "the paths filter includes the fragment carrier");
});

test("CI-2 the workflow runs the gate step's argv instead of a copy", () => {
  assert.ok(STEP, "the local gate still declares the journal-carrier-check step");
  read(WORKFLOW)
    .split("\n")
    .some((line) => line.includes(COMMAND)) ||
    assert.fail(`the workflow must run "${COMMAND}" — the tokens come from scripts/local-gate.mjs STEPS, so the two carriers cannot drift`);
});

test("CI-3 a refusal is never masked into a green run", () => {
  const workflow = read(WORKFLOW);
  assert.match(workflow, /set -o pipefail|set -euo pipefail/u, "a piped run needs pipefail or the command's exit code is the tee's");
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
    const tokens = dependency.argv.slice(1);
    assertTokensInOrder(workflow, tokens, `prerequisite ${id}`);
    if (dependency.cwd !== ".") {
      assert.ok(workflow.includes(dependency.cwd), `prerequisite ${id} runs in ${dependency.cwd}, and the workflow must name that directory`);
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

test("CI-6 the job reads the tree and nothing else", () => {
  const workflow = read(WORKFLOW);
  const permissions = workflow.slice(workflow.indexOf("permissions:"), workflow.indexOf("jobs:"));
  assert.match(permissions, /contents:\s*read/u, "the job needs the tree");
  assert.doesNotMatch(permissions, /:\s*write/u, "the carrier check writes nothing — a write scope on it is a leak waiting for a bug");
  assert.doesNotMatch(workflow, /secrets\./u, "an offline carrier check needs no secret");
  assert.doesNotMatch(workflow, /GH_TOKEN/u, "no forge client runs here");
});
