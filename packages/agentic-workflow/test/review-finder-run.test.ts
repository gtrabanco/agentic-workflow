#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/review-finder/run/index.ts obligations=contract,failure-path,retirement

/**
 * review-finder-run.test.ts — the finder run's recovery ladder (unit 1162
 * S1·B / P2).
 *
 * The audit's measured incident: a finder session died and its axis fell back
 * to one inline model without a word — the run read full-strength while most
 * of its axes had degraded. This suite pins the ladder that retires the
 * silent fall-through: an orphaned run is reclaimed, or re-dispatched when
 * reclaim cannot reach it, and only then degrades with a marker; no other
 * state exists.
 *
 * Every assertion is against the module the review conductor consumes.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  FINDER_RUN_STATES,
  FINDER_RUN_EVENTS,
  RECOVERY_LADDER_STATES,
  advanceFinderRun,
  runRecoveryLadder,
} from "../src/review-finder/run/index.ts";

const CRATE_CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "bin", "agentic-workflow.ts");

const AXES = ["code", "security", "verify", "design", "a11y"];

function alive(id: string, axis: string) {
  return { id, axis, state: "running" as const, alive: true };
}

function orphan(id: string, axis: string) {
  return { id, axis, state: "running" as const, alive: false };
}

test("the ladder's three states are the whole vocabulary — no silent fall-through exists", () => {
  assert.deepEqual(FINDER_RUN_STATES, ["running", "reclaimed", "re-dispatched", "degraded-inline"]);
  assert.deepEqual(FINDER_RUN_EVENTS, ["found-running", "reclaimed", "re-dispatched", "degraded-inline"]);
  assert.deepEqual(RECOVERY_LADDER_STATES, ["reclaim", "re-dispatch", "degrade-with-marker"]);
  assert.ok(!(FINDER_RUN_STATES as readonly string[]).includes("silent-degrade"));
});

test("a live finder run stays running — no event is emitted", () => {
  const run = advanceFinderRun(alive("r1", "code"));
  assert.equal(run.state, "running");
  assert.equal(run.event, "found-running");
  assert.equal(run.axis, "code");
});

test("an orphaned run is reclaimed first when the reclaim path succeeds", () => {
  const run = advanceFinderRun(orphan("r2", "security"), { reclaimed: () => true });
  assert.equal(run.state, "reclaimed");
  assert.equal(run.event, "reclaimed");
  assert.equal(run.axis, "security");
});

test("an orphan the reclaim cannot reach is explicitly re-dispatched, never silently degraded", () => {
  const run = advanceFinderRun(orphan("r3", "verify"), { reclaimable: () => false, redispatch: () => "r3b" });
  assert.equal(run.state, "re-dispatched");
  assert.equal(run.event, "re-dispatched");
  assert.equal(run.id, "r3b", "the re-dispatched run carries the new handle");
});

test("an orphan that can be neither reclaimed nor re-dispatched degrades with a marker, and the marker names the axis", () => {
  const run = advanceFinderRun(orphan("r4", "design"), { reclaimable: () => false, redispatch: () => null });
  assert.equal(run.state, "degraded-inline");
  assert.equal(run.event, "degraded-inline");
  assert.equal(run.axis, "design", "the degraded axis is what the receipt's topology line reads");
});

test("the ladder runs over a whole axis set: reclaimed, re-dispatched and degraded each keep their own state", () => {
  const runs = [
    alive("a", "code"),
    orphan("b", "security"),
    orphan("c", "verify"),
    orphan("d", "design"),
    orphan("e", "a11y"),
  ];
  const ladder = runRecoveryLadder(runs, {
    reclaimed: (run) => run.axis === "security",
    reclaimable: (run) => run.axis === "verify",
    redispatch: () => "fresh",
  });
  assert.equal(ladder.runs.length, 5);
  assert.equal(ladder.runs[0].state, "running");
  assert.equal(ladder.runs[1].state, "reclaimed");
  assert.equal(ladder.runs[2].state, "re-dispatched");
  assert.equal(ladder.runs[3].state, "degraded-inline");
  assert.equal(ladder.runs[4].state, "degraded-inline");
  assert.deepEqual(ladder.degradedAxes, ["design", "a11y"], "only the unrecoverable axes degrade");
  assert.equal(ladder.events.filter((e) => e === "reclaimed").length, 1);
  assert.equal(ladder.events.filter((e) => e === "re-dispatched").length, 1);
  assert.equal(ladder.events.filter((e) => e === "degraded-inline").length, 2, "every degrade is named, never silent");
});

test("the ladder's CLI prints the recovery receipt and exits 0 when every axis recovers", () => {
  const input = {
    runs: [alive("a", "code"), orphan("b", "security")],
    reclaimable: false,
    redispatch: true,
  };
  const pass = spawnSync("bun", [CRATE_CLI, "review-finder", "recover", "--runs", JSON.stringify(input.runs)], { encoding: "utf8" });
  assert.equal(pass.status, 0, pass.stderr);
  assert.match(pass.stdout, /review-finder-run@1/u);
  assert.match(pass.stdout, /re-dispatched/im);
});

test("the ladder's CLI exits 1 when any axis degraded inline, naming the axis on stderr", () => {
  const runs = [orphan("c", "a11y")];
  const refused = spawnSync(
    "bun",
    [CRATE_CLI, "review-finder", "recover", "--runs", JSON.stringify(runs), "--no-redispatch"],
    { encoding: "utf8" },
  );
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /degraded-inline: a11y/u);
  assert.match(refused.stdout, /verdict: degraded/u);
});

test("runRecoveryLadder reports an empty axis set as nothing to recover", () => {
  const ladder = runRecoveryLadder([], {});
  assert.deepEqual(ladder.runs, []);
  assert.deepEqual(ladder.degradedAxes, []);
  assert.deepEqual(ladder.events, []);
});
