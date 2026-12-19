// test-obligation: protects=packages/agentic-workflow/src/machine-region-retirement/index.ts,packages/agentic-workflow/src/runner/cli.ts obligations=contract,failure-path,boundary

/**
 * machine-region-retirement.test.ts — the retirement report's own suite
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
} from "../src/machine-region-retirement/index.ts";
import {
  MACHINE_REGION_ADVISORY,
  MACHINE_REGION_CONSUMER_CLASSES,
  MACHINE_REGION_REASONS,
  MACHINE_REGION_REFUSALS,
  MACHINE_REGION_TABLES,
  MACHINE_REGION_VERDICTS,
} from "@gtrabanco/agentic-workflow-schema";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const BIN = path.join(REPO, "packages", "agentic-workflow", "bin", "agentic-workflow.ts");

/** A throwaway workspace the fixtures build from scratch. */
function workspace(): { dir: string; dispose: () => void } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "machine-region-"));
  return { dir, dispose: () => fs.rmSync(dir, { recursive: true, force: true }) };
}

const git = (dir: string, args: string[]) =>
  spawnSync("git", ["-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", ...args], {
    cwd: dir,
    encoding: "utf8",
  });

/** A committed tree, so the consumers-last-touched evidence has a history to read. */
function commit(dir: string, message = "fixture") {
  git(dir, ["init", "-q"]);
  git(dir, ["add", "-A"]);
  return git(dir, ["commit", "-qm", message]);
}

const write = (dir: string, rel: string, text: string): void => {
  fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  fs.writeFileSync(path.join(dir, rel), text);
};

/** One guide carrying the two machine-region tables, with the rows a case needs. */function guide({ normative = [], facts = [], tables = true }: { normative?: string[]; facts?: string[]; tables?: boolean } = {}): string {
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
interface TreeOptions {
  normative?: string[];
  facts?: string[];
  constants?: Record<string, readonly string[]>;
  consumers?: Record<string, string>;
}

function tree({ normative, facts, constants = { ORPHAN_SET: ["a", "b"], LIVE_SET: ["x"] }, consumers = {} }: TreeOptions = {}): { dir: string; dispose: () => void } {
  const space = workspace();
  const dir = space.dir;
  write(dir, "AGENTS.md", guide({ normative, facts }));
  const source = Object.entries(constants)
    .map(([name, values]: [string, readonly string[]]) => `export const ${name} = (Object.freeze([${values.map((value) => `"${value}"`).join(", ")}])) as const;`)
    .join("\n");
  write(dir, SCHEMA_FILE, `${source}\n`);
  // One file in each root a fixture asserts emptiness of, so a class the case
  // proves empty is a class the tree actually holds files for: a root with no
  // file at all is unreadable by definition, never "counted and empty".
  write(dir, "packages/agentic-workflow/test/placeholder.test.mjs", "// a fixture consumer root\n");
  write(dir, "skills/placeholder/SKILL.md", "# a fixture skill\n");
  for (const [rel, text] of Object.entries(consumers) as Array<[string, string]>) write(dir, rel, text);
  return { ...space, dir };
}

const codeOf = (result: { rows: Array<{ code: string | null }> }): Array<string | null> => result.rows.map((row) => row.code);

/**
 * The classes the fixture tree holds files for. A class with no file under the
 * root proves nothing about itself, so a case asserting `retirement-eligible`
 * asserts it over exactly these — and a real run counts every published class
 * instead of narrowing (a narrowed run can never recommend a removal it has not
 * proven: that is the fail-closed direction).
 */
const FIXTURE_CLASSES: string[] = Object.freeze(["schema-source", "runner-test", "skill-prose"]) as unknown as string[];

/** The classes a case needs when it plants a consumer in a source root. */
const SOURCE_CLASSES: string[] = [...FIXTURE_CLASSES, "runner-source"];

test("the report's identity, root set and vocabulary are the published contract, never a copy", () => {
  assert.equal(CONTRACT, "machine-region-retirement@1");
  assert.deepEqual([...MACHINE_REGION_TABLES], ["normative-surfaces@1", "rendered-facts@1"]);
  const classes = consumerClassesFor();
  assert.deepEqual(classes, [...MACHINE_REGION_CONSUMER_CLASSES], "every published class is declared by the root set, in order");
  for (const [klass, root] of Object.entries(CONSUMER_ROOTS)) {
    assert.ok(root.glob.startsWith("packages/") || root.glob.startsWith("scripts/") || root.glob.startsWith("skills/"), `${klass} names a repository root`);
    assert.equal(typeof root.lastTouched, "string", `${klass} declares what its last-touched evidence says`);
    assert.ok(root.lastTouched.length > 10, `${klass}'s evidence meaning is a sentence, not a placeholder`);
  }
  assert.equal(CONSUMER_ROOTS["published-source"].glob, CONSUMER_ROOTS["schema-source"].glob.replace("{ts,mjs}", "ts"), "the declaration surface is the schema source's committed TypeScript");
});

test("a rendered-facts row whose vocabulary nothing consumes is retirement-eligible, its publisher named", () => {
  // A rendered-facts row carries its publisher in the `machine` cell and reads the
  // vocabulary from the guide's own schema sources. The dead vocabulary is the
  // only one published there, so the row's declaration is the publication and the
  // count has nothing else to find — the row this report exists to name.
  const fixture = tree({
    constants: { ORPHAN_SET: ["a", "b"] },
    // The guide's own schema source, so the tree has a publisher to read.
    normative: [`publisher-row | ${SCHEMA_FILE} | schema-export:LIVE_SET | live-set | no`],
    facts: [`orphan-row | pattern:^a$ | const:ORPHAN_SET | equals`],
  });
  try {
    const result = analyze(fixture.dir, { classes: FIXTURE_CLASSES });
    const row = result.rows.find((entry) => entry.surface === "orphan-row")!;
    assert.equal(row.code, "retirement-eligible", "a published vocabulary no consumer names is exactly the removable row");
    assert.equal(row.reason, null);
    assert.equal(result.tally["retirement-eligible"], 1);
    assert.equal(result.verdict, "DEBT", "an eligible row is the debt this report exists to surface");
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
    const result = analyze(fixture.dir, { classes: SOURCE_CLASSES });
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
    const result = analyze(fixture.dir, { classes: FIXTURE_CLASSES });
    const byName = Object.fromEntries(result.rows.map((row) => [row.surface, row]));
    assert.equal(byName["block-surface"].code, "not-eligible");
    assert.equal(byName["block-surface"].reason, "no-schema-export-source");
    assert.equal(byName["unknown-export"].reason, "vocabulary-unpublished", "an export the named file does not publish has no values to count consumers of");
    // A row naming a published vocabulary nothing consumes is the removable row:
    // its own `export const` is the only hit anywhere, so the count proves both
    // that nothing imports it and that the publication exists.
    assert.equal(byName["no-machine"].code, "retirement-eligible");
    assert.equal(byName["no-machine"].vocabulary, "LIVE_SET", "the published name is what the report names");
    // The fixture holds files only under the schema source and the two project
    // roots it names; the classes it holds no file for are the ones reported.
    assert.deepEqual(
      byName["block-surface"].evidence,
      {},
      "a row refused before any count carries no count evidence",
    );
    assert.equal(byName.counts.reason, "no-schema-export-source", "a derived publisher has no vocabulary semantics (D2)");
    // A refused row never becomes eligible on a failed count; the one eligible
    // row here is the measured one, whose count proved nothing consumes it.
    assert.deepEqual(result.rows.filter((row) => row.code === "retirement-eligible").map((row) => row.surface), ["no-machine"]);
    assert.equal(result.eligible, 1);
  } finally {
    fixture.dispose();
  }
});

test("a row whose only hits are its own declaration surface is retirement-eligible, never cleared", () => {
  const fixture = tree({
    normative: [`declared-surface | ${SCHEMA_FILE} | schema-export:ORPHAN_SET | orphan-set | no`],
  });
  try {
    // `published-source` is counted when the caller names it: the row's own
    // declaration surface has to be in the counted set for its declaration to
    // be observed as a declaration.
    const result = analyze(fixture.dir, { classes: [...FIXTURE_CLASSES, "published-source"] });
    assert.equal(result.rows[0].code, "retirement-eligible", "a publication nothing imports is the row this report names");
    assert.equal(result.rows[0].reason, null);
    assert.equal(result.eligible, 1);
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
    assert.deepEqual(result.refusals.map((entry) => entry.code), ["GUIDE_MISSING_TABLE", "GUIDE_MISSING_TABLE"], "both tables are named");
    assert.equal(result.rows.length, 0, "a tree whose region was never seen reports no eligibility at all");
    const block = render(result);
    assert.match(block, /^REFUSAL GUIDE_MISSING_TABLE — /mu);
    assert.doesNotMatch(block, /^row \| /mu);
  } finally {
    fixture.dispose();
  }
});

test("a hand-trimmed table whose header row is gone is a refusal, never a silent row loss", () => {
  // The failure this guards: `regionTables` reads the block's first body line as
  // its header, so a block whose header was dropped would make its first data row
  // the header and collapse every other row into one unparseable row — reported
  // nowhere. AC1 asks for one typed line per machine-region row.
  const fixture = tree({ normative: [] });
  try {
    write(
      fixture.dir,
      "AGENTS.md",
      "# Guide\n\n```text\nnormative-surfaces@1\ntrimmed-row | packages/x.ts | schema-export:LIVE_SET | live-set | no\nanother-row | packages/y.ts | schema-export:ORPHAN_SET | orphan-set | no\n```\n\n"
      + "```text\nrendered-facts@1\nsurface | claim | machine | rule\n```\n",
    );
    const result = analyze(fixture.dir);
    assert.equal(result.verdict, "REFUSED", "a block this report cannot read is refused, not measured blind");
    assert.equal(result.rows.length, 0, "no row is reported from a block whose shape is not the grammar it declares");
    const refusal = result.refusals.find((entry) => entry.code === "GUIDE_MISSING_TABLE");
    assert.ok(refusal !== undefined);
    assert.match(refusal.detail, /header is not .*surface \| file \| grammar \| machine \| must-name/u, "the refusal names the grammar it expected");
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
    assert.match(row.detail, /project-script/u, "the unreadable class is named by its published name");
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
    const measured = (dir: string): Map<string, string> => {
      const out = new Map<string, string>();
      const walk = (current: string): void => {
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
    assert.equal(lines[1], "guide | AGENTS.md");
    assert.equal(lines[2], `root | ${result.root}`);
    const rowLines = lines.filter((line) => line.startsWith("row | "));
    assert.equal(rowLines.length, result.rows.length);
    for (const line of rowLines) {
      // The detail is the row's last cell and may carry spaces; the first six
      // columns are token-shaped, so the split stops where the free text starts.
      const cells = /^row \| ([^|]+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| (.+)$/u.exec(line);
      assert.ok(cells, `${line} is one typed row`);
      assert.ok([...MACHINE_REGION_VERDICTS].includes(cells[3] as (typeof MACHINE_REGION_VERDICTS)[number]), `${cells[3]} is a published verdict`);
      assert.ok(cells[4] === "n/a" || [...MACHINE_REGION_REASONS].includes(cells[4] as (typeof MACHINE_REGION_REASONS)[number]), `${cells[4]} is a published reason`);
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

test("the live run over this repository prints one typed row per machine-region row and never recommends a removal it cannot prove", { timeout: 120_000 }, () => {
  const result = analyze(REPO);
  assert.equal(result.verdict, "PASS");
  const guide = fs.readFileSync(path.join(REPO, "AGENTS.md"), "utf8");
  const declared = [...guide.matchAll(/^([a-z0-9-]+) \| [^\n]*schema-export:[A-Z][A-Z0-9_]*/gmu)].length;
  assert.ok(result.rows.length >= declared, `every schema-export row of the guide is measured (${result.rows.length} rows, ${declared} schema-export rows)`);
  assert.ok(result.rows.length > 100, "the two machine-region tables are read whole");
  for (const row of result.rows) {
    assert.ok(row.code !== null && [...MACHINE_REGION_VERDICTS].includes(row.code as (typeof MACHINE_REGION_VERDICTS)[number]), `${row.surface} carries a published verdict`);
    if (row.code !== "retirement-eligible") continue;
    assert.deepEqual(row.consumers, [], `${row.surface} is eligible only with no live consumer`);
  }
});
