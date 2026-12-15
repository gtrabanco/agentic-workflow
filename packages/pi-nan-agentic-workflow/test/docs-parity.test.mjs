// docs-parity.test.mjs — the companion README is the human-facing source of
// truth for the preset (issue #388: the NaN guidance moved here from the root
// README). Two directions are pinned (amendment 2): every model any profile
// routes to is documented, and the README's ladder table agrees with the preset
// on each rung-1 pick — now across the five postures feature #942 declares.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { PROFILE_LADDERS, PROFILES } from "../dist/preset.js";

const readme = () => readFileSync(new URL("../README.md", import.meta.url), "utf8");

test("parity: every model any profile routes to is documented in the companion README", () => {
  const doc = readme();
  const routed = new Set(
    Object.values(PROFILE_LADDERS).flatMap((ladder) =>
      [ladder.default, ...Object.values(ladder.commands)]
        .filter(Boolean)
        .flatMap((route) => route.model ?? []),
    ),
  );
  assert.ok(routed.size >= 8, `expected the five profiles to route several models, got: ${[...routed]}`);
  for (const modelRef of routed) {
    const id = modelRef.split("/")[1];
    assert.ok(doc.includes(`**${id}**`) || doc.includes(`\`${id}\``), `the companion README does not document \`${id}\``);
  }
});

/** The table's rows: a label the README marks in bold, and the skill whose
 *  rung 1 it publishes in each posture's column. */
const README_ROWS = [
  ["Merge gate", "audit-pr"],
  ["Product audit", "product-audit"],
  ["Product definition", "unit-lane"],
  ["Review pass", "review-change"],
  ["Setup", "init-workspace"],
  ["Execution", "execute-phase"],
  ["Fold", "fold-findings"],
  ["Triage", "triage-issue"],
  ["Parallelism", "batch-scheduler"],
  ["Mechanical", "log-session"],
];

/** Row cells split on ` | `; cell 0 = task, cell 1 = skills, cell 2 = thinking,
 *  cells 3-7 = the five posture columns in the header's order (Max, Quality,
 *  Balanced, Economy, No-credits). */
const rung1Of = (doc, task, profile) => {
  const row = new RegExp(`^\\| \\*\\*${task}\\*\\* \\|.*$`, "mu").exec(doc);
  assert.ok(row, `the README has no ladder row for ${task}`);
  const cells = row[0].split(" | ");
  assert.equal(cells.length, 8, `the ${task} row must carry task + skills + thinking + the five posture columns`);
  const column = cells[3 + PROFILES.indexOf(profile)];
  const model = /1\. \*\*([^*]+)\*\*/.exec(column);
  assert.ok(model, `the ${task} row declares no ${profile} rung 1`);
  return model[1];
};

test("parity: the README's per-profile ladder tables and the preset agree on every rung 1", () => {
  const doc = readme();
  for (const profile of PROFILES) {
    for (const [task, skill] of README_ROWS) {
      const expected = PROFILE_LADDERS[profile].commands[skill].model[0].split("/")[1];
      assert.equal(
        rung1Of(doc, task, profile),
        expected,
        `${profile} ${task} rung 1: the README table and the preset disagree`,
      );
    }
  }
});

test("parity: the README's ladder header names the five postures in the preset's order", () => {
  const doc = readme();
  const header = /^\| Task \| Skills \| Thinking \|.*$/mu.exec(doc);
  assert.ok(header, "the README's ladder table has no header row");
  const names = header[0]
    .split(" | ")
    .slice(3)
    .map((cell) => cell.replace(/\|\s*$/u, "").replace(/\*\*/gu, "").trim().toLowerCase());
  assert.deepEqual(names, ["max", "quality", "balanced (default)", "economy", "no-credits"]);
  assert.deepEqual([...PROFILES], ["max", "quality", "balanced", "economy", "no-credits-continue-working"]);
});

test("parity: the README's mechanical row names the five mechanical skills, the execution row only execute-phase", () => {
  // fix #1004 (S15): the repository-state pair became mechanical rows and left
  // the execution class, so the published table has to name them there.
  const doc = readme();
  const mechanical = /^\| \*\*Mechanical\*\* \|([^|]*)\|/mu.exec(doc);
  assert.ok(mechanical, "the README has a Mechanical ladder row");
  for (const skill of ["audit-docs", "log-session", "workflow-status", "discover-repository-state", "resolve-repository-state"]) {
    assert.ok(mechanical[1].includes(`\`${skill}\``), `the README's mechanical row names ${skill}`);
  }
  const execution = /^\| \*\*Execution\*\* \|([^|]*)\|/mu.exec(doc);
  assert.ok(execution, "the README has an Execution ladder row");
  assert.ok(execution[1].includes("`execute-phase`"), "the execution row names execute-phase");
  assert.ok(!execution[1].includes("discover-repository-state"), "and no longer lists the mechanical discovery pass");
});

test("parity: the README states the default posture the preset resolves", () => {
  const doc = readme();
  assert.match(doc, /`balanced` is the default posture/iu, "the README names balanced as the default");
  assert.match(doc, /`max`/u, "and documents the max posture");
});
