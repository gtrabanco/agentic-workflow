#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/test-obligation-tags/index.ts obligations=contract,failure-path,convention

/**
 * test-obligation-tags.test.ts — the sibling suite of the obligation-tag gate
 * (issue #596, S2/S3/S4).
 *
 * The gate answers one question per root suite: *which surface does this suite
 * protect, and what obligations do its assertions cover there?* The tag is the
 * answer, it lives beside the suite so it cannot rot away from what it
 * describes, and this suite is what makes the declaration checkable rather than
 * aspirational:
 *
 *   shape      one line at the suite head, `protects=` and `obligations=`, both
 *              non-empty and both parsed by the same grammar the live tree runs
 *              through;
 *   vocabulary the obligation values resolve against the published closed set
 *              (`TEST_OBLIGATION_KINDS`), read from committed source;
 *   surface    a protected path that no longer exists refuses the suite, which
 *              is how "the tagged surface disappears ⇒ the test disappears"
 *              becomes detectable without re-deriving it every audit;
 *   sweep      the clusters (one per protected surface) with their decisions and
 *              the declared deterministic suspect rule the selective kill-rate
 *              reads.
 *
 * Every refusal is a fixture: the injected trees are built under a temp root, so
 * the same pure functions the live tree runs through are asserted against a
 * defect rather than against a claim.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  COST_PER_OBLIGATION_LIMIT,
  SUSPECT_LIMIT,
  TAG_PREFIX,
  clusterRows,
  discoverEstate,
  estateRows,
  obligationBlockKinds,
  parseCostLog,
  parseTag,
  publishedObligationKinds,
  selectSuspects,
  tagFindings,
} from "../src/test-obligation-tags/index.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const SCRIPTS = path.join(ROOT, "tests");
const CLI = path.join(ROOT, "packages", "agentic-workflow", "bin", "agentic-workflow.ts");
const COMMAND = "test-obligation-tags";
const read = (rel: string): string => fs.readFileSync(path.join(ROOT, rel), "utf8");

/** The runtime that started this suite runs the CLI too — never a second guess. */
const run = (args: string[], options: Record<string, unknown> = {}): { status: number | null; stdout: string; stderr: string } => spawnSync(process.execPath, [CLI, COMMAND, ...args], { cwd: ROOT, encoding: "utf8", ...options }) as { status: number | null; stdout: string; stderr: string };

test("the caller's root wins over the working directory (issue #553, #858)", () => {
  // `--list` prints one line per tagged suite of the tree the caller names; a
  // cwd-captured root would print the suites of whatever directory the command
  // ran in. The retired `scripts/` forwarder injected this checkout's root; the
  // runner takes it from the flag the command documents.
  const elsewhere = fs.mkdtempSync(path.join(os.tmpdir(), "tag-gate-"));
  try {
    const result = spawnSync(process.execPath, [CLI, COMMAND, "--list", "--root", ROOT], { cwd: elsewhere, encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /tests\/[a-z-]+\.test\.mjs/u, "the checkout's suites are the ones listed");
  } finally {
    fs.rmSync(elsewhere, { recursive: true, force: true });
  }
});

/** A throwaway tree with a `scripts/` directory, removed when the case ends. The
 *  two sources the CLI reads from the tree it inspects are seeded too, so a
 *  fixture asserts the refusals rather than the reader's inputs. */
function makeTree(files: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "tag-tree-"));
  const kinds = ["contract", "failure-path", "boundary", "distribution-contract", "fixture-support", "convention"];
  const seeded = {
    "packages/agentic-workflow-schema/src/vocabularies.ts": `export const TEST_OBLIGATION_KINDS = Object.freeze([${kinds.map((kind) => `"${kind}"`).join(", ")}]);\n`,
    "skills/unit-lane/references/TESTS.md": `\`\`\`text\ntest-obligation-tag@1\nkind | shape | what it orders\n${kinds.map((kind) => `kind ${kind} | <shape> | <orders>`).join("\n")}\n\`\`\`\n`,
    ...files,
  };
  for (const [rel, body] of Object.entries(seeded) as Array<[string, string]>) {
    const target = path.join(root, rel);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, body);
  }
  return root;
}

const suiteBody = (tag: string | null) => `${tag === null ? "" : `${tag}\n`}// a suite body\n`;

/* ------------------------------------------------------------------ shape */

test("a tag at line 1 (no shebang) and at line 2 (after the shebang) are both legal heads", () => {
  const plain = parseTag(`${TAG_PREFIX}protects=scripts/a.mjs obligations=contract`);
  assert.deepEqual(plain.faults, []);
  assert.deepEqual(plain.protects, ["scripts/a.mjs"]);
  assert.deepEqual(plain.obligations, ["contract"]);

  const kinds = publishedObligationKinds(read("packages/agentic-workflow-schema/src/vocabularies.ts"));
  const root = makeTree({
    "tests/plain.test.mjs": suiteBody(`${TAG_PREFIX}protects=scripts/plain-missing.mjs obligations=contract`),
    "tests/sibling.test.mjs": `#!/usr/bin/env node\n${TAG_PREFIX}protects=scripts/sibling-missing.mjs obligations=contract,failure-path\n`,
  });
  try {
    const findings = tagFindings({ root, kinds });
    assert.deepEqual(findings.filter((f) => f.code !== "tag-dead-surface"), [], "both head positions are accepted; only the deliberately absent surfaces refuse");
    assert.equal(findings.filter((f) => f.code === "tag-dead-surface").length, 2, "the absent protected surface is the one refusal each fixture earns");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("a tag naming several protected surfaces and several obligations keeps both lists in declaration order", () => {
  const parsed = parseTag(`${TAG_PREFIX}protects=AGENTS.md,scripts/a.mjs obligations=contract,boundary,convention`);
  assert.deepEqual(parsed.faults, []);
  assert.deepEqual(parsed.protects, ["AGENTS.md", "scripts/a.mjs"]);
  assert.deepEqual(parsed.obligations, ["contract", "boundary", "convention"]);
});

test("tag-shape: an empty list, a missing half or an unknown word are refused as shape faults, never guessed", () => {
  for (const [line, fault] of [
    [`${TAG_PREFIX}protects= obligations=contract`, "empty-protects"],
    [`${TAG_PREFIX}protects=scripts/a.mjs obligations=`, "empty-obligations"],
    [`${TAG_PREFIX}protects=scripts/a.mjs`, "missing-obligations"],
    [`${TAG_PREFIX}obligations=contract`, "missing-protects"],
    [`${TAG_PREFIX}protects scripts/a.mjs obligations contract`, "unparsable"],
  ]) {
    const parsed = parseTag(line);
    assert.ok(parsed.faults.includes(fault), `${line} must fault ${fault}, got ${JSON.stringify(parsed.faults)}`);
  }
});

/* ------------------------------------------------------- the three refusals */

test("tag-missing: a suite with no tag at its head is refused by name", () => {
  const root = makeTree({ "tests/untagged.test.mjs": "#!/usr/bin/env node\n\n// no declaration here\n" });
  try {
    const findings = tagFindings({ root, kinds: ["contract"] });
    assert.deepEqual(findings.map((f) => f.code), ["tag-missing"]);
    assert.match(findings[0].file, /untagged\.test\.mjs$/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("tag-misplaced: a tag below the head is refused — the declaration belongs beside the suite's first line", () => {
  const root = makeTree({
    "tests/late.test.mjs": `#!/usr/bin/env node\n/** a docblock */\n${TAG_PREFIX}protects=scripts/ok.mjs obligations=contract\n`,
    "scripts/ok.mjs": "export const ok = true;\n",
  });
  try {
    const findings = tagFindings({ root, kinds: ["contract"] });
    assert.deepEqual(findings.map((f) => f.code), ["tag-misplaced"]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("tag-unknown-obligation: a value outside the published closed set is refused, and the message names the set", () => {
  const root = makeTree({
    "tests/a.test.mjs": suiteBody(`${TAG_PREFIX}protects=scripts/a-missing.mjs obligations=contract,nope`),
  });
  try {
    const findings = tagFindings({ root, kinds: ["contract", "failure-path"] });
    const unknown = findings.filter((f) => f.code === "tag-unknown-obligation");
    assert.equal(unknown.length, 1);
    assert.match(unknown[0].detail, /nope/);
    assert.match(unknown[0].detail, /contract \| failure-path/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("tag-dead-surface: a tag whose protected path is gone is refused — the surface is what the suite exists for", () => {
  const root = makeTree({
    "tests/half.test.mjs": suiteBody(`${TAG_PREFIX}protects=scripts/still-here.mjs,scripts/gone.mjs obligations=contract`),
    "scripts/still-here.mjs": "export const here = true;\n",
  });
  try {
    const findings = tagFindings({ root, kinds: ["contract"] });
    assert.deepEqual(findings.map((f) => f.code), ["tag-dead-surface"]);
    assert.match(findings[0].detail, /scripts\/gone\.mjs/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

/* ------------------------------------------------------------- the live tree */

test("a converted suite tree is discovered by its `.test.ts` suffix, never by the retired `.test.mjs` one", () => {
  const kinds = publishedObligationKinds(read("packages/agentic-workflow-schema/src/vocabularies.ts"));
  const root = makeTree({
    "tests/converted.test.ts": suiteBody(`${TAG_PREFIX}protects=scripts/a.ts obligations=contract`),
    "scripts/a.ts": "export const a = 1;\n",
  });
  const untagged = makeTree({ "tests/untagged.test.ts": "#!/usr/bin/env node\n\n// no declaration here\n" });
  try {
    const found = tagFindings({ root: untagged, kinds });
    assert.equal(found.length, 1, "a `.test.ts` suite under the head is a suite this gate reads");
    assert.equal(found[0].code, "tag-missing");
    const estate = discoverEstate({ root });
    assert.deepEqual(estate.map((row) => row.suite), ["tests/converted.test.ts"], "the estate sees the converted suffix too");
    assert.deepEqual(tagFindings({ root, kinds }).filter((f) => f.code === "tag-dead-surface"), [], "the declared surface resolves");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(untagged, { recursive: true, force: true });
  }
});

test("the live tree: every root suite carries a tag whose obligations resolve and whose surfaces exist", () => {
  const kinds = publishedObligationKinds(read("packages/agentic-workflow-schema/src/vocabularies.ts"));
  assert.ok(kinds.length >= 6, `the published set is the six the issue lists, got ${kinds.join(", ")}`);
  const files = fs.readdirSync(SCRIPTS).filter((name) => name.endsWith(".test.mjs"));
  assert.ok(files.length >= 70, `the sweep covers the whole root suite set, got ${files.length}`);
  assert.deepEqual(tagFindings({ root: ROOT, kinds }), []);
});

/* ------------------------------------------------------------- the vocabulary */

test("the owner doc's block names every published obligation value, and nothing it does not publish", () => {
  const kinds = publishedObligationKinds(read("packages/agentic-workflow-schema/src/vocabularies.ts"));
  assert.deepEqual(kinds, ["contract", "failure-path", "boundary", "distribution-contract", "fixture-support", "convention"]);
  const named = obligationBlockKinds(read("skills/unit-lane/references/TESTS.md"));
  assert.deepEqual([...named].sort(), [...kinds].sort(), "the block and the const are the same closed set");
});

/* -------------------------------------------------------------------- sweep */

test("clusters: one row per protected surface, and identical obligation sets on a shared surface are the duplicate evidence", () => {
  const entries: Array<any> = [
    { file: "tests/a.test.mjs", protects: ["scripts/a.mjs"], obligations: ["contract", "failure-path"] },
    { file: "tests/b.test.mjs", protects: ["scripts/a.mjs"], obligations: ["failure-path", "contract"] },
    { file: "tests/c.test.mjs", protects: ["scripts/c.mjs"], obligations: ["contract"] },
  ];
  const rows = clusterRows(entries, new Map());
  assert.deepEqual(rows.map((row) => row.surface), ["scripts/a.mjs", "scripts/c.mjs"]);
  const shared = rows.find((row: any) => row.surface === "scripts/a.mjs")!;
  assert.equal(shared.suites.length, 2);
  assert.equal(shared.decision, "duplicate", "same surface plus same obligations is the obligation-level duplicate candidate");
  assert.equal(rows.find((row: any) => row.surface === "scripts/c.mjs")!.decision, "keep");
});

test("the suspect rule is declared and deterministic: cost per obligation, duplicates always, at most five measured", () => {
  const entries: Array<any> = [
    { file: "tests/slow.test.mjs", protects: ["scripts/slow.mjs"], obligations: ["contract"] },
    { file: "tests/fast.test.mjs", protects: ["scripts/fast.mjs"], obligations: ["contract", "failure-path", "boundary", "convention"] },
    { file: "tests/dup-a.test.mjs", protects: ["scripts/dup.mjs"], obligations: ["contract"] },
    { file: "tests/dup-b.test.mjs", protects: ["scripts/dup.mjs"], obligations: ["contract"] },
  ];
  const costs = new Map([["tests/slow.test.mjs", 30], ["tests/fast.test.mjs", 1]]);
  const rows = selectSuspects(clusterRows(entries, costs));
  const at = (surface: string): any => rows.find((row: any) => row.surface === surface);
  assert.equal(at("scripts/slow.mjs").suspect, true, "30 s for one obligation is over the declared ceiling");
  assert.equal(at("scripts/slow.mjs").selected, true, "an over-ceiling cluster is measured");
  assert.equal(at("scripts/fast.mjs").suspect, false, "1 s for four obligations is under it");
  assert.equal(at("scripts/fast.mjs").selected, false);
  assert.equal(at("scripts/dup.mjs").suspect, true, "an obligation-level duplicate is a suspect on its declaration alone, whatever it costs");
  assert.equal(COST_PER_OBLIGATION_LIMIT > 0, true);
  assert.equal(SUSPECT_LIMIT, 5, "the sweep is never exhaustive");
  assert.ok(rows.filter((row: any) => row.selected).length <= SUSPECT_LIMIT);
});

test("the cost log the root gate already prints is the only cost input: `PASS <file> (N.Ns)` lines", () => {
  const log = [
    "PASS tests/a.test.mjs (1.5s)",
    "PASS tests/b.test.mjs (0.2s)",
    "FAIL tests/c.test.mjs (12.0s)",
    "noise",
  ].join("\n");
  const costs = parseCostLog(log);
  assert.equal(costs.get("tests/a.test.mjs"), 1.5);
  assert.equal(costs.get("tests/b.test.mjs"), 0.2);
  assert.equal(costs.size, 2, "a FAIL line is not a cost measurement of a passing suite");
});

/* ---------------------------------------------------------------- the CLI */

test("the CLI: PASS on the live tree, one machine document under --json, and the exit code agrees with the verdict", () => {
  const live = run(["--json"]);
  assert.equal(live.status, 0, live.stderr);
  const document = JSON.parse(live.stdout);
  assert.equal(document.contract, "test-obligation-tags@1");
  assert.equal(document.verdict, "PASS");
  assert.equal(document.findings.length, 0);
  assert.ok(document.suites.length >= 70);

  const fixture = makeTree({ "tests/untagged.test.mjs": "#!/usr/bin/env node\n" });
  try {
    const refused = run(["--root", fixture, "--json"]);
    assert.equal(refused.status, 1, "a tree with an untagged suite is a failing verdict");
    const refusedDocument = JSON.parse(refused.stdout);
    assert.equal(refusedDocument.verdict, "FAIL");
    assert.equal(refusedDocument.findings[0].code, "tag-missing");
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
});

test("the CLI: --vocabulary prints the parity tally, --sweep prints the rule, and an unknown flag is a usage error", () => {
  const vocabulary = run(["--vocabulary"]);
  assert.equal(vocabulary.status, 0, vocabulary.stderr);
  assert.match(vocabulary.stdout, /6 of 6/);

  const sweep = run(["--sweep"]);
  assert.equal(sweep.status, 0, sweep.stderr);
  assert.match(sweep.stdout, /selection rule:/);
  assert.match(sweep.stdout, /suspects: \d+/);

  const usage = run(["--nope"]);
  assert.equal(usage.status, 2);
  assert.match(usage.stderr, /usage:/);
});

test("the report is deterministic: two runs of the same tree print the same bytes", () => {
  const first = run(["--json"]);
  const second = run(["--json"]);
  assert.equal(first.stdout, second.stdout);
});

/* ------------------------------------------------------------------- estate */

// Issue #598: the #596 trailing half, applied. The estate is every root suite
// AND every package suite, each with the surface it protects, the obligation
// class it declares, its measured cost and a verdict from the three owner
// standards. A package suite carries no tag (the gate scopes `scripts/`), so its
// obligation class is `undeclared` — the honest reading — and its surface is
// resolved from the suite's own imports.

const ESTATE_FIXTURE = {
  "tests/a.test.mjs": suiteBody(`${TAG_PREFIX}protects=scripts/a.mjs obligations=contract`),
  "scripts/a.mjs": "export const a = 1;\n",
  "tests/dup-a.test.mjs": suiteBody(`${TAG_PREFIX}protects=scripts/a.mjs obligations=contract`),
  "packages/toy/src/thing.ts": "export const thing = 1;\n",
  "packages/toy/dist/thing.js": "export const thing = 1;\n",
  "packages/toy/test/thing.test.mjs": 'import { thing } from "../dist/thing.js";\nimport { helper } from "./helpers.mjs";\n\nconsole.log(thing, helper);\n',
  "packages/toy/test/helpers.mjs": "export const helper = 1;\n",
  "packages/toy/test/untargeted.test.mjs": 'import { helper } from "./helpers.mjs";\n\nconsole.log(helper);\n',
};

test("estate: every root suite and every package suite is discovered, one row each, by its own declaration", () => {
  const root = makeTree(ESTATE_FIXTURE);
  try {
    const estate = discoverEstate({ root });
    const scopes = estate.map((row) => row.scope);
    assert.deepEqual(
      estate.map((row) => row.suite).sort(),
      [
        "packages/toy/test/thing.test.mjs",
        "packages/toy/test/untargeted.test.mjs",
        "tests/a.test.mjs",
        "tests/dup-a.test.mjs",
      ],
      "both scopes are read, and only suites are rows",
    );
    assert.deepEqual([...new Set(scopes)].sort(), ["packages/toy", "root"]);
    const toy = estate.find((row: any) => row.suite === "packages/toy/test/thing.test.mjs")!;
    assert.deepEqual(toy.surfaces, ["packages/toy/src/thing.ts"], "`../dist/x.js` names the source it was built from, never the build output");
    assert.deepEqual(toy.obligations, [], "a package suite declares no obligation value");
    assert.equal(toy.declared, false);
    const untargeted = estate.find((row: any) => row.suite === "packages/toy/test/untargeted.test.mjs")!;
    assert.deepEqual(untargeted.surfaces, [], "an import that stays inside the suite's own `test/` tree protects no surface");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("estate verdicts: a dead surface deletes, an obligation duplicate merges into its cheapest survivor, cost over risk stays a suspect", () => {
  const entries: Array<any> = [
    { suite: "tests/fast.test.mjs", scope: "root", surfaces: ["scripts/a.mjs"], obligations: ["contract"], declared: true },
    { suite: "tests/slow.test.mjs", scope: "root", surfaces: ["scripts/a.mjs"], obligations: ["contract"], declared: true },
    { suite: "tests/dead.test.mjs", scope: "root", surfaces: ["scripts/gone.mjs"], obligations: ["contract"], declared: true },
    { suite: "tests/cheap.test.mjs", scope: "root", surfaces: ["scripts/c.mjs"], obligations: ["contract"], declared: true },
    { suite: "tests/busy.test.mjs", scope: "root", surfaces: ["scripts/b.mjs"], obligations: ["contract"], declared: true },
    { suite: "packages/toy/test/thing.test.mjs", scope: "packages/toy", surfaces: ["packages/toy/src/thing.ts"], obligations: [], declared: false },
  ];
  const costs = new Map([
    ["tests/fast.test.mjs", 0.4],
    ["tests/slow.test.mjs", 9],
    ["tests/cheap.test.mjs", 0.2],
    ["tests/busy.test.mjs", 30],
  ]);
  const root = makeTree({
    "scripts/a.mjs": "export const a = 1;\n",
    "scripts/c.mjs": "",
    "scripts/b.mjs": "",
    "packages/toy/src/thing.ts": "export const thing = 1;\n",
  });
  try {
    const rows = estateRows({ root, rows: entries, costs });
    const at = (suite: string): any => rows.find((row: any) => row.suite === suite);
    assert.equal(at("tests/dead.test.mjs").verdict, "delete");
    assert.equal(at("tests/dead.test.mjs").evidence, "dead-surface");
    assert.equal(at("tests/slow.test.mjs").verdict, "merge", "the duplicate pair keeps exactly one survivor");
    assert.equal(at("tests/slow.test.mjs").survivor, "tests/fast.test.mjs", "the survivor is the cheapest measured suite on the obligation");
    assert.equal(at("tests/fast.test.mjs").verdict, "keep");
    assert.equal(at("tests/busy.test.mjs").evidence, "cost-over-risk");
    assert.equal(at("tests/busy.test.mjs").verdict, "keep", "a measurement is not a verdict: the standard fires and the row is adjudicated");
    assert.equal(at("packages/toy/test/thing.test.mjs").evidence, "undeclared");
    assert.equal(at("packages/toy/test/thing.test.mjs").verdict, "keep");
    assert.equal(at("tests/cheap.test.mjs").evidence, "declared");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("estate: a verdict that would change the tree is refused until an adjudication row records the ground it rests on", () => {
  const root = makeTree({
    "tests/a.test.mjs": suiteBody(`${TAG_PREFIX}protects=scripts/a.mjs obligations=contract`),
    "scripts/a.mjs": "export const a = 1;\n",
    "tests/dead.test.mjs": suiteBody(`${TAG_PREFIX}protects=scripts/gone.mjs obligations=contract`),
  });
  try {
    const refused = run(["--root", root, "--estate"]);
    assert.equal(refused.status, 1, "a delete verdict with no adjudication is not a decision");
    assert.match(refused.stdout, /missing adjudication/);

    const adjudications = path.join(root, "adjudications.md");
    fs.writeFileSync(adjudications, [
      "# suite | standard | what was read | verdict",
      "tests/dead.test.mjs | dead-surface | the surface was renamed; the suite asserts the old one | delete",
    ].join("\n"));
    const accepted = run(["--root", root, "--estate", "--adjudications", adjudications]);
    assert.equal(accepted.status, 0, accepted.stderr);
    assert.match(accepted.stdout, /delete/);
    assert.doesNotMatch(accepted.stdout, /missing adjudication/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("estate: the machine document carries the same rows and tallies as the table it prints", () => {
  const root = makeTree(ESTATE_FIXTURE);
  try {
    const table = run(["--root", root, "--estate"]);
    const document = run(["--root", root, "--estate", "--json"]);
    assert.equal(table.status, document.status);
    const parsed = JSON.parse(document.stdout);
    assert.equal(parsed.contract, "test-obligation-tags@1");
    assert.equal(parsed.scope.root, 2);
    assert.equal(parsed.scope.packages, 2);
    assert.equal(parsed.rows.length, 4);
    const tableRows = table.stdout.split("\n").filter((line: string) => line.startsWith("| `"));
    assert.equal(tableRows.length, parsed.rows.length, "one table row per document row");
    assert.deepEqual(Object.keys(parsed.tallies).sort(), ["delete", "keep", "merge"]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("estate: the cost column is the gate's own measurement and an absent log reads unmeasured, never zero", () => {
  const root = makeTree(ESTATE_FIXTURE);
  try {
    const log = path.join(root, "root.log");
    fs.writeFileSync(log, "PASS tests/a.test.mjs (1.5s)\n");
    const rows = JSON.parse(run(["--root", root, "--estate", "--cost", log, "--json"]).stdout).rows;
    const at = (suite: string): any => rows.find((row: any) => row.suite === suite);
    assert.equal(at("tests/a.test.mjs").cost, 1.5);
    assert.equal(at("packages/toy/test/thing.test.mjs").cost, null, "a package suite's cost is per package, not invented per file");
    const unmeasured = JSON.parse(run(["--root", root, "--estate", "--json"]).stdout).rows;
    assert.equal(unmeasured.find((row: any) => row.suite === "tests/a.test.mjs").cost, null);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("estate: the wall-clock section is the budget manifest's own rows, never a typed table", () => {
  const root = makeTree({
    "tests/a.test.mjs": suiteBody(`${TAG_PREFIX}protects=scripts/a.mjs obligations=contract`),
    "scripts/a.mjs": "export const a = 1;\n",
  });
  try {
    const budget = path.join(root, "budget.json");
    fs.writeFileSync(
      budget,
      JSON.stringify({
        contract: "pre-push-budget@1",
        budgetSeconds: 480,
        host: "fixture host",
        classes: [
          { class: "docs-only", before: 12, after: 11, note: "n" },
          { class: "script change", before: 700, after: 300, note: "n" },
          { class: "package change", before: 720, after: 310, note: "n" },
        ],
      }),
    );
    const report = run(["--root", root, "--estate", "--budget", budget]);
    assert.equal(report.status, 0, report.stderr);
    const rows = report.stdout.split("\n").filter((line: string) => /^\| `(docs-only|script change|package change)` /.test(line));
    assert.equal(rows.length, 3, "one row per change class, read from the manifest");
    assert.match(rows[1], /\| 700 \| 300 \|/, "the before and after figures are the manifest's");
    assert.match(report.stdout, /budget: 480 s on fixture host/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

/* --------------------------------------------------- the foreign-tree answer */

// Issue #717 (S6). The two facts this gate needs used to be read from the tree it
// measured: `packages/agentic-workflow-schema/src/vocabularies.ts` and the tag
// grammar's owner doc. A target project carries neither, so the command refused
// before reading anything — a repo-relative path resolved against the wrong
// root. The vocabulary is the dependency's now, and the owner doc is a
// product-internal parity check that says `n/a` instead of refusing.

test("S6: the vocabulary resolves from the installed schema package, not the project root", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "tag-foreign-"));
  try {
    fs.mkdirSync(path.join(root, "tests"), { recursive: true });
    fs.writeFileSync(
      path.join(root, "tests", "plain.test.mjs"),
      suiteBody(`${TAG_PREFIX}protects=tests/plain.test.mjs obligations=contract`),
    );
    const gate = run(["--root", root]);
    assert.doesNotMatch(`${gate.stdout}${gate.stderr}`, /vocabularies\.ts is absent/u, "no product source path is named");
    assert.equal(gate.status, 0, `${gate.stdout}${gate.stderr}`);
    assert.match(gate.stdout, /verdict: PASS/u);

    const vocabulary = run(["--root", root, "--vocabulary"]);
    assert.equal(vocabulary.status, 0, `${vocabulary.stdout}${vocabulary.stderr}`);
    assert.match(vocabulary.stdout, /n\/a — product-internal/u, "the owner doc ships with the skills tree, not the crate");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("S6: an estate with no suite refuses instead of passing", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "tag-empty-"));
  try {
    const gate = run(["--root", root]);
    assert.equal(gate.status, 1, "an empty estate is a refusal, never a pass");
    assert.match(gate.stdout, /estate-empty/u);
    assert.match(gate.stdout, /verdict: FAIL/u);

    const estate = run(["--root", root, "--estate"]);
    assert.equal(estate.status, 1);
    assert.match(estate.stdout, /estate-empty/u);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
