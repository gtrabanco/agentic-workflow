// test-obligation: protects=packages/agentic-workflow/src/machine-region-retirement/index.mjs,packages/agentic-workflow/src/runner/cli.mjs obligations=contract,failure-path,boundary

/**
 * machine-region-retirement.test.mjs — the retirement report's own suite
 * (feature 808, issue #808).
 *
 * The gap the report closes: the guide's always-loaded machine region only ever
 * grew, because IR6 fires on a *superseded* surface and a `schema-export:` row
 * whose vocabulary lost its last live consumer is never superseded. The command
 * that answers "which row is retirement-eligible" is a *recommendation* — it
 * names a row and the owner decides the removal — so the assertions here are
 * about the two directions a recommendation can be wrong in, and about the bytes
 * it must not move:
 *
 *  - eligibility is affirmative evidence: a row is `retirement-eligible` only
 *    when every consumer class was counted and every one came back empty, and a
 *    hand-trimmed table, an unresolvable export or an unreadable root can never
 *    reach that verdict (the fail-closed direction, AC2);
 *  - a run writes nothing: the measured files come back byte-identical, because
 *    the report's whole safety property is that an agent cannot retire a row by
 *    running it (AC3);
 *  - stdout is the machine receipt and progress is stderr-only (AC1, IR12).
 *
 * The live run at the end is the AC1 shape on the real guide: one typed line per
 * machine-region row of the two tables, a tally, a verdict and the
 * `recommendation-only` advisory.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  CONTRACT,
  CONSUMER_ROOTS,
  analyze,
  consumerClassesFor,
  render,
  resolveSource,
} from "../src/machine-region-retirement/index.mjs";
import {
  MACHINE_REGION_ADVISORY,
  MACHINE_REGION_CONSUMER_CLASSES,
  MACHINE_REGION_REASONS,
  MACHINE_REGION_REFUSALS,
  MACHINE_REGION_TABLES,
  MACHINE_REGION_VERDICTS,
} from "@gtrabanco/agentic-workflow-schema";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const BIN = path.join(REPO, "packages", "agentic-workflow", "bin", "agentic-workflow.mjs");

/** A throwaway workspace the fixtures build from scratch. */
function workspace() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "machine-region-"));
  return { dir, dispose: () => fs.rmSync(dir, { recursive: true, force: true }) };
}

const git = (dir, args) =>
  spawnSync("git", ["-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", ...args], {
    cwd: dir,
    encoding: "utf8",
  });

/** A committed tree, so the consumers-last-touched evidence has a history to read. */
function commit(dir, message = "fixture") {
  git(dir, ["init", "-q"]);
  git(dir, ["add", "-A"]);
  return git(dir, ["commit", "-qm", message]);
}

const write = (dir, rel, text) => {
  fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  fs.writeFileSync(path.join(dir, rel), text);
};

/** One guide carrying the two machine-region tables, with the rows a case needs. */
function guide({ normative = [], facts = [], tables = true } = {}) {
  const head = "# Guide\n\n## Machine regions\n\n```text\n";
  if (!tables) return "# Guide\n\nNo machine region here.\n";
  return (
    `${head}normative-surfaces@1\nsurface | file | grammar | machine | must-name\n${normative.join("\n")}\n\`\`\`\n\n`
    + "```text\nrendered-facts@1\nsurface | claim | machine | rule\n"
    + `${facts.join("\n")}\n\`\`\`\n`
  );
}

const SCHEMA_FILE = "packages/agentic-workflow-schema/src/vocabularies.ts";

/** A workspace whose schema source publishes the named const array. */
function tree({ normative, facts, constants = { ORPHAN_SET: ["a", "b"], LIVE_SET: ["x"] }, consumers = {} } = {}) {
  const space = workspace();
  const dir = space.dir;
  write(dir, "AGENTS.md", guide({ normative, facts }));
  const source = Object.entries(constants)
    .map(([name, values]) => `export const ${name} = (Object.freeze([${values.map((value) => `"${value}"`).join(", ")}])) as const;`)
    .join("\n");
  write(dir, SCHEMA_FILE, `${source}\n`);
  for (const [rel, text] of Object.entries(consumers)) write(dir, rel, text);
  return { ...space, dir };
}

const codeOf = (result) => result.rows.map((row) => row.code);

test("the report's identity, root set and vocabulary are the published contract, never a copy", () => {
  assert.equal(CONTRACT, "machine-region-retirement@1");
  assert.deepEqual([...MACHINE_REGION_TABLES], ["normative-surfaces@1", "rendered-facts@1"]);
  const classes = consumerClassesFor();
  assert.deepEqual(classes, [...MACHINE_REGION_CONSUMER_CLASSES], "every published class is declared by the root set, in order");
  for (const root of Object.values(CONSUMER_ROOTS)) {
    assert.equal(root.glob.split(",").length, 1, `${root.glob} names one root`);
    assert.ok(root.lastTouched.startsWith("consumer "), "every root declares what its last-touched evidence says");
  }
});

test("a schema-export row whose vocabulary no consumer names is retirement-eligible, with its evidence", () => {
  const fixture = tree({
    normative: [`orphan-surface | ${SCHEMA_FILE} | schema-export:ORPHAN_SET | orphan-set | no`],
  });
  try {
    const result = analyze(fixture.dir);
    assert.equal(result.verdict, "PASS");
    assert.deepEqual(codeOf(result), ["retirement-eligible"]);
    const row = result.rows[0];
    assert.equal(row.surface, "orphan-surface");
    assert.equal(row.table, "normative-surfaces@1");
    assert.equal(row.vocabulary, "ORPHAN_SET");
    assert.deepEqual(row.consumers, [], "no live consumer is the affirmative evidence");
    assert.equal(row.evidence.consumer_classes, MACHINE_REGION_CONSUMER_CLASSES.length, "every class was counted");
    assert.match(row.evidence.root, /fixture|machine-region-/u);
    assert.match(row.detail, /scanned \d+ file\(s\) across \d+ class\(es\), 0 hit\(s\)/u);
  } finally {
    fixture.dispose();
  }
});

test("a found consumer always vetoes: not-eligible with consumer-found and the consumer's last-touched evidence", () => {
  const fixture = tree({
    normative: [`live-surface | ${SCHEMA_FILE} | schema-export:LIVE_SET | live-set | no`],
    consumers: { "packages/agentic-workflow/src/uses-live.mjs": 'import { LIVE_SET } from "@gtrabanco/agentic-workflow-schema";\n' },
  });
  try {
    const result = analyze(fixture.dir);
    assert.deepEqual(codeOf(result), ["not-eligible"]);
    const row = result.rows[0];
    assert.equal(row.reason, "consumer-found");
    assert.equal(row.consumers.length, 1);
    assert.equal(row.consumers[0].file, "packages/agentic-workflow/src/uses-live.mjs");
    assert.equal(row.consumers[0].class, "runner-source");
    assert.match(row.consumers[0].last_touched, /^(unversioned|\d{4}-\d{2}-\d{2})$/u, "the last-touched evidence is a date or the honest absence of one");
    assert.equal(result.eligible, 0);
  } finally {
    fixture.dispose();
  }
});

test("a row whose recompute source is not a published schema export is not-eligible under its typed reason", () => {
  const fixture = tree({
    normative: [
      "block-surface | skills/thing/SKILL.md | block:thing@1 | n/a | no",
      "unknown-export | " + SCHEMA_FILE + " | schema-export:ABSENT_SET | absent-set | no",
      "no-machine | " + SCHEMA_FILE + " | schema-export:LIVE_SET | n/a | no",
    ],
    facts: ["counts | pattern:(\\d+) rows | count:rows | equals"],
  });
  try {
    const result = analyze(fixture.dir);
    const byName = Object.fromEntries(result.rows.map((row) => [row.surface, row]));
    assert.equal(byName["block-surface"].code, "not-eligible");
    assert.equal(byName["block-surface"].reason, "no-schema-export-source");
    assert.equal(byName["unknown-export"].reason, "unresolvable-source", "an export the named file does not publish cannot decide a removal");
    assert.equal(byName["no-machine"].reason, "no-schema-export-source", "a row naming no vocabulary has nothing to count consumers of");
    assert.equal(byName.counts.reason, "no-schema-export-source", "a derived publisher has no vocabulary semantics (D2)");
    assert.equal(result.eligible, 0);
  } finally {
    fixture.dispose();
  }
});

test("a row whose only hits are its own declaration surface is cleared, never eligible", () => {
  const fixture = tree({
    facts: [`declared | pattern:^a$ | const:ORPHAN_SET | equals`],
  });
  try {
    const result = analyze(fixture.dir);
    assert.deepEqual(codeOf(result), ["cleared"]);
    assert.equal(result.rows[0].reason, "publication-cited");
    assert.ok(result.rows[0].consumers.every((consumer) => consumer.class === "published-source"), "a declaration is not a live consumer");
    assert.ok(result.rows[0].consumers.some((consumer) => consumer.file === SCHEMA_FILE));
    assert.equal(result.eligible, 0);
  } finally {
    fixture.dispose();
  }
});

test("the report refuses, exits 2 and prints no eligibility when the guide carries no machine region", () => {
  const fixture = tree({ normative: [], facts: [] });
  try {
    write(fixture.dir, "AGENTS.md", "# Guide\n\nNo machine region here.\n");
    const result = analyze(fixture.dir);
    assert.equal(result.verdict, "REFUSED");
    assert.deepEqual(result.refusals.map((entry) => entry.code), [...MACHINE_REGION_REFUSALS]);
    assert.equal(result.rows.length, 0, "a tree whose region was never seen reports no eligibility at all");
    const block = render(result);
    assert.match(block, /^REFUSAL GUIDE_MISSING_TABLE — /mu);
    assert.doesNotMatch(block, /^row \| /mu);
  } finally {
    fixture.dispose();
  }
});

test("an unreadable guide is a refusal naming the service, never an empty report", () => {
  const fixture = tree({ normative: [`orphan-surface | ${SCHEMA_FILE} | schema-export:ORPHAN_SET | orphan-set | no`] });
  try {
    fs.rmSync(path.join(fixture.dir, "AGENTS.md"));
    const result = analyze(fixture.dir);
    assert.equal(result.verdict, "REFUSED");
    assert.deepEqual(result.refusals.map((entry) => entry.code), ["GUIDE_UNREADABLE"]);
    assert.match(render(result), /REFUSAL GUIDE_UNREADABLE — .*agentic-workflow machine-region-retirement/u);
  } finally {
    fixture.dispose();
  }
});

test("a consumer root that cannot be read makes its class unreadable, and an unreadable class vetoes eligibility", () => {
  const fixture = tree({ normative: [`orphan-surface | ${SCHEMA_FILE} | schema-export:ORPHAN_SET | orphan-set | no`] });
  try {
    write(fixture.dir, "skills/thing/SKILL.md", "# a skill\n");
    // A regular file where a directory root is expected: the class cannot be counted.
    write(fixture.dir, "scripts", "not a directory\n");
    const result = analyze(fixture.dir);
    const row = result.rows[0];
    assert.equal(row.code, "not-eligible");
    assert.equal(row.reason, "consumer-unreadable");
    assert.match(row.detail, /scripts/u, "the unreadable class is named");
  } finally {
    fixture.dispose();
  }
});

test("a run writes nothing: every measured file comes back byte-identical", () => {
  const fixture = tree({
    normative: [`orphan-surface | ${SCHEMA_FILE} | schema-export:ORPHAN_SET | orphan-set | no`],
    consumers: { "skills/thing/SKILL.md": "# a skill\n" },
  });
  try {
    commit(fixture.dir);
    const measured = (dir) => {
      const out = new Map();
      const walk = (current) => {
        for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
          if (entry.name === ".git") continue;
          const full = path.join(current, entry.name);
          if (entry.isDirectory()) walk(full);
          else out.set(path.relative(dir, full), fs.readFileSync(full, "utf8"));
        }
      };
      walk(dir);
      return out;
    };
    const before = measured(fixture.dir);
    analyze(fixture.dir);
    const after = measured(fixture.dir);
    assert.deepEqual([...after.keys()].sort(), [...before.keys()].sort(), "the report creates no file and removes none");
    for (const [file, body] of before) assert.equal(after.get(file), body, `${file} is byte-identical`);
  } finally {
    fixture.dispose();
  }
});

test("the resolved source names the file and the values a row's vocabulary publishes", () => {
  const fixture = tree({
    normative: [`live | ${SCHEMA_FILE} | schema-export:LIVE_SET | live-set | no`],
  });
  try {
    const resolved = resolveSource({ root: fixture.dir, kind: "schema-export", name: "LIVE_SET", file: SCHEMA_FILE });
    assert.equal(resolved.ok, true);
    assert.deepEqual(resolved.values, ["x"]);
    assert.equal(resolved.file, SCHEMA_FILE);
    const anonymous = resolveSource({ root: fixture.dir, kind: "schema-export", name: "LIVE_SET", file: "n/a" });
    assert.equal(anonymous.ok, false, "a row naming no file publishes its source nowhere");
  } finally {
    fixture.dispose();
  }
});

test("the block is one typed row per machine-region row, then a tally, a verdict and the advisory", () => {
  const fixture = tree({
    normative: [
      `orphan-surface | ${SCHEMA_FILE} | schema-export:ORPHAN_SET | orphan-set | no`,
      `live-surface | ${SCHEMA_FILE} | schema-export:LIVE_SET | live-set | no`,
    ],
    facts: [`declared | pattern:^a$ | const:ORPHAN_SET | equals`],
    consumers: { "packages/agentic-workflow/src/uses-live.mjs": "export { LIVE_SET };\n" },
  });
  try {
    const result = analyze(fixture.dir);
    const block = render(result);
    const lines = block.split("\n");
    assert.equal(lines[0], CONTRACT);
    assert.equal(lines[1], `root | ${result.root}`);
    const rowLines = lines.filter((line) => line.startsWith("row | "));
    assert.equal(rowLines.length, result.rows.length);
    for (const line of rowLines) {
      const cells = line.split(" | ");
      assert.equal(cells.length, 6, `${line} carries surface | table | code | reason | vocabulary | detail`);
      assert.ok([...MACHINE_REGION_VERDICTS].includes(cells[3]), `${cells[3]} is a published verdict`);
      assert.ok(cells[4] === "n/a" || [...MACHINE_REGION_REASONS].includes(cells[4]), `${cells[4]} is a published reason`);
    }
    assert.match(block, /^tally \| rows \d+ \| retirement-eligible \d+ \| not-eligible \d+ \| cleared \d+ \| retired \d+$/mu);
    assert.match(block, /^verdict \| PASS$/mu);
    assert.ok(block.includes(`advisory | ${MACHINE_REGION_ADVISORY}`), "the advisory rides every report");
  } finally {
    fixture.dispose();
  }
});

test("the CLI prints the block on stdout, keeps stderr for progress, and exits 2 on a refusal (IR12)", () => {
  const fixture = tree({ normative: [`orphan-surface | ${SCHEMA_FILE} | schema-export:ORPHAN_SET | orphan-set | no`] });
  try {
    const run = spawnSync(process.execPath, [BIN, "machine-region-retirement", "--root", fixture.dir], { encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /^machine-region-retirement@1$/mu);
    assert.match(run.stdout, /^verdict \| PASS$/mu);
    assert.doesNotMatch(run.stdout, /feedback: /u, "progress never reaches the receipt");

    const empty = workspace();
    try {
      const refused = spawnSync(process.execPath, [BIN, "machine-region-retirement", "--root", empty.dir], { encoding: "utf8" });
      assert.equal(refused.status, 2, "a refusal is its own exit contract");
      assert.match(refused.stdout, /^REFUSAL GUIDE_UNREADABLE/mu);
    } finally {
      empty.dispose();
    }
  } finally {
    fixture.dispose();
  }
});

test("the live run over this repository prints one typed row per machine-region row and never recommends a removal it cannot prove", () => {
  const result = analyze(REPO);
  assert.equal(result.verdict, "PASS");
  const guide = fs.readFileSync(path.join(REPO, "AGENTS.md"), "utf8");
  const declared = [...guide.matchAll(/^([a-z0-9-]+) \| [^\n]*schema-export:[A-Z][A-Z0-9_]*/gmu)].length;
  assert.ok(result.rows.length >= declared, `every schema-export row of the guide is measured (${result.rows.length} rows, ${declared} schema-export rows)`);
  assert.ok(result.rows.length > 100, "the two machine-region tables are read whole");
  for (const row of result.rows) {
    assert.ok([...MACHINE_REGION_VERDICTS].includes(row.code), `${row.surface} carries a published verdict`);
    if (row.code !== "retirement-eligible") continue;
    assert.deepEqual(row.consumers, [], `${row.surface} is eligible only with no live consumer`);
  }
});
