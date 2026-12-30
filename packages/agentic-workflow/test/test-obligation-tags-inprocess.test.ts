#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/test-obligation-tags/index.ts obligations=contract,failure-path,boundary

/**
 * test-obligation-tags-inprocess.test.ts — the in-process seam of the
 * test-obligation-tags gate (issue #1040 coverage campaign, D20).
 *
 * `test-obligation-tags.test.ts` spawns the bin as a child process (a child is
 * not instrumented), so the module's own `main()` body and its pure readers —
 * parseTag, tagFindings, readSuites, clusterRows, selectSuspects,
 * parseCostLog, discoverEstate, resolveImportedSurfaces, readAdjudications,
 * estateRows, missingAdjudications, readBudgetManifest and the report
 * renderers — stay unmeasured. This suite calls `main(argv)` in-process with
 * `process.stdout.write` / `process.stderr.write` / `process.exit` swapped for
 * the call and restored in a `finally`, over throwaway fixture trees.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import {
  CONTRACT_ID,
  TAG_PREFIX,
  TAG_GRAMMAR_ID,
  VOCABULARY_EXPORT,
  SUITE_DIR,
  FINDING_CODES,
  COST_PER_OBLIGATION_LIMIT,
  SUSPECT_LIMIT,
  SELECTION_RULE,
  publishedObligationKinds,
  obligationBlockKinds,
  parseTag,
  tagFindings,
  readSuites,
  parseCostLog,
  clusterRows,
  selectSuspects,
  resolveImportedSurfaces,
  discoverEstate,
  readAdjudications,
  estateRows,
  missingAdjudications,
  readBudgetManifest,
  main,
} from "../src/test-obligation-tags/index.ts";
import { captureSeamSync } from "./seam-harness.ts";

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "test-obligation-tags-inprocess-"));
test.after(() => fs.rmSync(scratch, { recursive: true, force: true }));

interface Seam {
  stdout: string;
  stderr: string;
  exit: number | null;
}

function seam(argv: string[], context: { root?: string } = {}): Seam {
  const captured = captureSeamSync(() => main(argv, context));
  return { stdout: captured.stdout, stderr: captured.stderr, exit: captured.exit };
}

function tree(files: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(scratch, "tree-"));
  for (const [rel, body] of Object.entries(files)) {
    const full = path.join(root, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, body);
  }
  return root;
}

const TAGGED = (protects: string, obligations: string): string =>
  `#!/usr/bin/env node\n${TAG_PREFIX}protects=${protects} obligations=${obligations}\n\nexport {};\n`;

const KINDS = ["contract", "failure-path", "boundary"];

/** The refusal-carrying module the happy-path-only standard reads: a refusal
 *  signal (`refuse` naming a code) is the live failure surface. */
const REFUSAL_MODULE = `export function emit(value: string): string {\n  if (value === "") refuse("empty", "an empty value is refused");\n  return value;\n}\nfunction refuse(code: string, message: string): never { throw new Error(code + message); }\n`;
/** A module with no refusal, non-zero exit or refusal vocabulary: happy-only is
 *  the whole of its behaviour, so the standard must not fire on it. */
const PLAIN_MODULE = `export function add(left: number, right: number): number { return left + right; }\n`;


// ---------------------------------------------------------------------------
// the pure readers
// ---------------------------------------------------------------------------

test("publishedObligationKinds: the exported const's string values are parsed, a missing block is empty", () => {
  const text = `export const ${VOCABULARY_EXPORT} = Object.freeze(["contract", "failure-path"]);\n`;
  assert.deepEqual(publishedObligationKinds(text), ["contract", "failure-path"]);
  assert.deepEqual(publishedObligationKinds("nothing here"), []);
  assert.deepEqual(publishedObligationKinds(`export const ${VOCABULARY_EXPORT} = Object.freeze([`), []);
});

test("obligationBlockKinds: the fenced block's kind rows are read; a missing block is empty", () => {
  const block = `\`\`\`text\n${TAG_GRAMMAR_ID}\nkind contract | a thing\nkind failure-path | another\n\`\`\`\n`;
  assert.deepEqual(obligationBlockKinds(block), ["contract", "failure-path"]);
  assert.deepEqual(obligationBlockKinds("no block"), []);
});

test("parseTag: a well-formed declaration parses; each malformed shape names its fault", () => {
  assert.deepEqual(parseTag(`${TAG_PREFIX}protects=a.ts,b.ts obligations=contract,boundary`), {
    protects: ["a.ts", "b.ts"], obligations: ["contract", "boundary"], faults: [],
  });
  assert.deepEqual(parseTag("not a tag").faults, ["unparsable"]);
  assert.deepEqual(parseTag(`${TAG_PREFIX}protects=a.ts`).faults, ["missing-obligations"]);
  assert.deepEqual(parseTag(`${TAG_PREFIX}obligations=contract`).faults, ["missing-protects"]);
  assert.deepEqual(parseTag(`${TAG_PREFIX}bogus`).faults, ["unparsable"]);
  assert.deepEqual(parseTag(`${TAG_PREFIX}protects= obligations=contract`).faults, ["empty-protects"]);
  assert.deepEqual(parseTag(`${TAG_PREFIX}protects=a.ts obligations=`).faults, ["empty-obligations"]);
  assert.deepEqual(parseTag(`${TAG_PREFIX}obligations=x protects=a.ts`).faults, ["unparsable"]);
  const ordered = parseTag(`${TAG_PREFIX}protects=a.ts obligations=contract`);
  assert.deepEqual(ordered.faults, []);
});

test("tagFindings: a missing, misplaced, faulty, unknown or dead-surface tag is a finding each", () => {
  const root = tree({
    "src/real.ts": "export {};\n",
    "tests/a.test.ts": "// no tag\n",
    "tests/b.test.ts": `#!/usr/bin/env node\n\n${TAG_PREFIX}protects=src/real.ts obligations=contract\n`,
    "tests/c.test.ts": `#!/usr/bin/env node\n${TAG_PREFIX}bad\n`,
    "tests/d.test.ts": `#!/usr/bin/env node\n${TAG_PREFIX}protects=src/real.ts obligations=bogus\n`,
    "tests/e.test.ts": `#!/usr/bin/env node\n${TAG_PREFIX}protects=src/gone.ts obligations=contract\n`,
  });
  const findings = tagFindings({ root, kinds: KINDS, dir: SUITE_DIR });
  const codes = findings.map((f) => `${path.basename(f.file)}:${f.code}`);
  assert.ok(codes.includes("a.test.ts:tag-missing"));
  assert.ok(codes.includes("b.test.ts:tag-misplaced"));
  assert.ok(codes.includes("c.test.ts:tag-shape"));
  assert.ok(codes.includes("d.test.ts:tag-unknown-obligation"));
  assert.ok(codes.includes("e.test.ts:tag-dead-surface"));
  assert.ok(FINDING_CODES.includes("tag-missing"));
});

test("readSuites: a directory of suites parses each declaration, unknown obligations listed", () => {
  const root = tree({
    "tests/a.test.ts": TAGGED("src/a.ts", "contract,boundary"),
    "tests/b.test.ts": TAGGED("src/b.ts", "bogus"),
  });
  const suites = readSuites({ root, kinds: KINDS, dir: SUITE_DIR });
  assert.equal(suites.length, 2);
  assert.deepEqual(suites[0].obligations, ["contract", "boundary"]);
  assert.deepEqual(suites[1].unknown, ["bogus"]);
  assert.deepEqual(readSuites({ root, kinds: KINDS, dir: "missing" }), []);
});

test("parseCostLog: PASS lines give cost per file, non-PASS and other lines are ignored", () => {
  const costs = parseCostLog("PASS tests/a.test.ts (1.5s)\nFAIL tests/b.test.ts (2s)\nPASS tests/c.test.mjs (0.25s)\nnoise\n");
  assert.equal(costs.get("tests/a.test.ts"), 1.5);
  assert.equal(costs.get("tests/c.test.mjs"), 0.25);
  assert.equal(costs.has("tests/b.test.ts"), false);
});

test("clusterRows: surfaces cluster across suites, the dead surface deletes, marks a duplicate", () => {
  const entries = [
    { file: "tests/a.test.ts", protects: ["src/x.ts"], obligations: ["contract", "boundary"], faults: [], unknown: [] },
    { file: "tests/b.test.ts", protects: ["src/x.ts"], obligations: ["contract", "boundary"], faults: [], unknown: [] },
    { file: "tests/c.test.ts", protects: ["src/gone.ts"], obligations: ["contract"], faults: [], unknown: [] },
  ];
  const root = tree({ "src/x.ts": "export {};\n" });
  const rows = clusterRows(entries, new Map([["tests/a.test.ts", 3], ["tests/b.test.ts", 1]]), { root });
  const x = rows.find((r) => r.surface === "src/x.ts");
  assert.equal(x?.decision, "duplicate");
  assert.equal(x?.cost, 3);
  assert.deepEqual(x?.obligations, ["boundary", "contract"]);
  const gone = rows.find((r) => r.surface === "src/gone.ts");
  assert.equal(gone?.decision, "delete", "a surface with no file on disk is dead");
  assert.ok(SUSPECT_LIMIT > 0);
  assert.ok(COST_PER_OBLIGATION_LIMIT > 0);
  assert.equal(typeof SELECTION_RULE, "string");
});

test("selectSuspects: a duplicate or over-cost cluster is flagged; only the cap is selected", () => {
  const root = tree({ "src/x.ts": "export {};\n", "src/y.ts": "export {};\n" });
  const rows = clusterRows([
    { file: "tests/a.test.ts", protects: ["src/x.ts"], obligations: ["contract"], faults: [], unknown: [] },
    { file: "tests/b.test.ts", protects: ["src/x.ts"], obligations: ["contract"], faults: [], unknown: [] },
    { file: "tests/c.test.ts", protects: ["src/y.ts"], obligations: ["contract"], faults: [], unknown: [] },
  ], new Map([["tests/c.test.ts", 9]]), { root });
  const scored = selectSuspects(rows);
  const x = scored.find((r) => r.surface === "src/x.ts");
  assert.equal(x?.suspect, true);
  assert.equal(x?.selected, true);
  const y = scored.find((r) => r.surface === "src/y.ts");
  assert.equal(y?.suspect, true, "9 cost / 1 obligation ≥ limit");
});

test("resolveImportedSurfaces: a relative import inside the package names a src surface, a dist import maps back", () => {
  const root = tree({
    "packages/toy/src/a.ts": "export {};\n",
    "packages/toy/test/a.test.ts": 'import "../src/a.ts";\n',
    "packages/toy/test/b.test.ts": 'import "../dist/b.js";\n',
    "packages/toy/src/b.ts": "export {};\n",
    "packages/toy/test/c.test.ts": 'import "./helper.ts";\n',
    "packages/toy/test/helper.ts": "export {};\n",
    "packages/toy/test/d.test.ts": 'import "bare-pkg";\n',
  });
  assert.deepEqual(resolveImportedSurfaces({ root, file: "packages/toy/test/a.test.ts" }), ["packages/toy/src/a.ts"]);
  assert.deepEqual(resolveImportedSurfaces({ root, file: "packages/toy/test/b.test.ts" }), ["packages/toy/src/b.ts"]);
  assert.deepEqual(resolveImportedSurfaces({ root, file: "packages/toy/test/c.test.ts" }), []);
  assert.deepEqual(resolveImportedSurfaces({ root, file: "packages/toy/test/d.test.ts" }), []);
});

test("discoverEstate: root and package suites each get their row with surfaces and obligations", () => {
  const root = tree({
    "src/x.ts": "export {};\n",
    "tests/a.test.ts": TAGGED("src/x.ts", "contract"),
    "packages/toy/test/t.test.ts": 'import "../src/t.ts";\n',
    "packages/toy/src/t.ts": "export {};\n",
  });
  const rows = discoverEstate({ root });
  const r = rows.find((row) => row.suite === "tests/a.test.ts");
  assert.equal(r?.scope, "root");
  assert.equal(r?.declared, true);
  const p = rows.find((row) => row.suite === "packages/toy/test/t.test.ts");
  assert.equal(p?.scope, "packages/toy");
  assert.deepEqual(p?.surfaces, ["packages/toy/src/t.ts"]);
});

test("readAdjudications: a markdown table of suite rulings parses, prose and header are skipped", () => {
  const text = `# Adjudications\n\nsuite | standard | what was read | verdict\n|---|---|---|---|\n\ntests/a.test.ts | dead-surface | read | delete\n`;
  const rows = readAdjudications(text);
  assert.equal(rows.get("tests/a.test.ts")?.verdict, "delete");
  assert.equal(rows.get("tests/a.test.ts")?.standard, "dead-surface");
});

test("estateRows: happy-path-only fires on a contract-only suite protecting a refusal-carrying module", () => {
  const root = tree({
    "src/emitter.ts": REFUSAL_MODULE,
    "tests/emit.test.ts": TAGGED("src/emitter.ts", "contract"),
    "src/plain.ts": PLAIN_MODULE,
    "tests/plain.test.ts": TAGGED("src/plain.ts", "contract"),
    "tests/full.test.ts": TAGGED("src/emitter.ts", "contract,failure-path"),
  });
  const rows = discoverEstate({ root });
  const evidence = estateRows({ root, rows });
  const emit = evidence.find((row) => row.suite === "tests/emit.test.ts");
  assert.equal(emit?.evidence, "happy-path-only", "the refusal-carrying module has no failure-path case declared");
  assert.equal(emit?.verdict, "keep", "a measurement, never an auto-deletion");
  assert.equal(emit?.derived, "keep");
  const plain = evidence.find((row) => row.suite === "tests/plain.test.ts");
  assert.equal(plain?.evidence, "declared", "a module with no refusal surface is genuinely contract-only");
  const full = evidence.find((row) => row.suite === "tests/full.test.ts");
  assert.equal(full?.evidence, "declared", "a suite declaring failure-path is not happy-path-only");
  assert.deepEqual(
    missingAdjudications(evidence).map((row) => row.suite),
    [],
    "a happy-path-only row is a measurement, not a missing adjudication",
  );
});

test("estateRows: dead surface deletes, duplicate merges to the cheapest survivor, cost-over-risk fires", () => {
  const root = tree({
    "src/x.ts": "export {};\n",
    "tests/a.test.ts": TAGGED("src/x.ts", "contract"),
    "tests/b.test.ts": TAGGED("src/x.ts", "contract"),
    "tests/c.test.ts": TAGGED("src/gone.ts", "contract"),
    "tests/d.test.ts": TAGGED("src/x.ts", "boundary"),
  });
  const rows = discoverEstate({ root });
  const costs = new Map([["tests/d.test.ts", 9]]);
  const evidence = estateRows({ root, rows, costs });
  const a = evidence.find((r) => r.suite === "tests/a.test.ts");
  const b = evidence.find((r) => r.suite === "tests/b.test.ts");
  assert.equal(a?.verdict, "keep", "the cheapest of an unmeasured duplicate pair is the alphabetically first");
  assert.equal(b?.verdict, "merge");
  assert.equal(b?.survivor, "tests/a.test.ts");
  const c = evidence.find((r) => r.suite === "tests/c.test.ts");
  assert.equal(c?.verdict, "delete");
  const d = evidence.find((r) => r.suite === "tests/d.test.ts");
  assert.equal(d?.evidence, "cost-over-risk");
});

test("estateRows: an adjudication replaces a derived verdict; missingAdjudications names the unruled", () => {
  const root = tree({
    "tests/c.test.ts": TAGGED("src/gone.ts", "contract"),
    "src/real.ts": "export {};\n",
  });
  const rows = discoverEstate({ root });
  const adjudications = new Map([["tests/c.test.ts", { standard: "dead-surface", read: "", verdict: "keep" }]]);
  const evidence = estateRows({ root, rows, adjudications });
  const c = evidence.find((r) => r.suite === "tests/c.test.ts");
  assert.equal(c?.verdict, "keep");
  assert.equal(c?.adjudicated, true);
  assert.deepEqual(missingAdjudications(evidence), []);
  const noAdj = estateRows({ root, rows });
  assert.equal(missingAdjudications(noAdj).length, 1);
});

test("readBudgetManifest: a well-formed pre-push budget parses; a wrong contract or missing row throws", () => {
  const good = JSON.stringify({ contract: "pre-push-budget@1", budgetSeconds: 600, host: "6vcpu", classes: [{ class: "docs", before: 1, after: 2 }] });
  assert.equal(readBudgetManifest(good).budgetSeconds, 600);
  assert.throws(() => readBudgetManifest(JSON.stringify({ contract: "other" })), /not pre-push-budget@1/u);
  assert.throws(() => readBudgetManifest(JSON.stringify({ contract: "pre-push-budget@1", classes: [] })), /records no change class/u);
  assert.throws(() => readBudgetManifest(JSON.stringify({ contract: "pre-push-budget@1", classes: [{ class: "docs" }] })), /is missing its class or a measurement/u);
});

// ---------------------------------------------------------------------------
// main() — the CLI face in-process
// ---------------------------------------------------------------------------

test("test-obligation-tags in-process: an unknown argument is a usage refusal with exit 2", () => {
  const result = seam(["--bogus"]);
  assert.equal(result.exit, 2);
  assert.match(result.stderr, /unknown argument --bogus/u);
});

test("test-obligation-tags in-process: --root without a directory is a usage refusal", () => {
  const result = seam(["--root"]);
  assert.equal(result.exit, 2);
  assert.match(result.stderr, /--root needs a directory/u);
});

test("test-obligation-tags in-process: the default gate over a tagged fixture prints PASS and exits 0", () => {
  const root = tree({
    "src/x.ts": "export {};\n",
    "tests/a.test.ts": TAGGED("src/x.ts", "contract,boundary"),
  });
  const result = seam(["--root", root]);
  assert.equal(result.exit, 0, result.stderr);
  assert.match(result.stdout, new RegExp(`^${CONTRACT_ID} — 1 suite\\(s\\) · 0 finding\\(s\\)$`, "mu"));
  assert.match(result.stdout, /verdict: PASS/u);
});

test("test-obligation-tags in-process: the gate fails closed on an empty estate", () => {
  const root = tree({ "src/x.ts": "export {};\n" });
  const result = seam(["--root", root]);
  assert.equal(result.exit, 1);
  assert.match(result.stdout, /estate-empty/u);
  assert.match(result.stdout, /verdict: FAIL/u);
});

test("test-obligation-tags in-process: --list prints each suite and exits by the findings count", () => {
  const root = tree({
    "src/x.ts": "export {};\n",
    "tests/a.test.ts": TAGGED("src/x.ts", "contract"),
  });
  const result = seam(["--root", root, "--list"]);
  assert.equal(result.exit, 0, result.stderr);
  assert.match(result.stdout, /^tests\/a\.test\.ts protects=src\/x\.ts obligations=contract$/mu);
});

test("test-obligation-tags in-process: --json answers the machine document", () => {
  const root = tree({
    "src/x.ts": "export {};\n",
    "tests/a.test.ts": TAGGED("src/x.ts", "contract"),
  });
  const result = seam(["--root", root, "--json"]);
  assert.equal(result.exit, 0, result.stderr);
  const record = JSON.parse(result.stdout) as { contract: string; grammar: string; verdict: string };
  assert.equal(record.contract, CONTRACT_ID);
  assert.equal(record.grammar, TAG_GRAMMAR_ID);
  assert.equal(record.verdict, "PASS");
});

test("test-obligation-tags in-process: --vocabulary without the owner doc answers n/a PASS", () => {
  const root = tree({ "src/x.ts": "export {};\n" });
  const result = seam(["--root", root, "--vocabulary"]);
  assert.equal(result.exit, 0, result.stderr);
  assert.match(result.stdout, /vocabulary — n\/a — product-internal/u);
});

test("test-obligation-tags in-process: --vocabulary compares the block against the published const", () => {
  const kinds = ["contract", "failure-path", "boundary", "distribution-contract", "fixture-support", "convention"];
  const owner = `\`\`\`text\n${TAG_GRAMMAR_ID}\n${kinds.map((kind) => `kind ${kind} | a`).join("\n")}\n\`\`\`\n`;
  const root = tree({ "skills/unit-lane/references/TESTS.md": owner });
  const result = seam(["--root", root, "--vocabulary"]);
  assert.equal(result.exit, 0, result.stderr);
  assert.match(result.stdout, /verdict: PASS/u);
  // An owner block naming an extra kind fails closed with exit 1.
  const extra = `\`\`\`text\n${TAG_GRAMMAR_ID}\n${kinds.map((kind) => `kind ${kind} | a`).join("\n")}\nkind made-up | x\n\`\`\`\n`;
  const wrong = tree({ "skills/unit-lane/references/TESTS.md": extra });
  const fail = seam(["--root", wrong, "--vocabulary"]);
  assert.equal(fail.exit, 1);
  assert.match(fail.stdout, /named but not published/u);
});

test("test-obligation-tags in-process: --sweep prints the cluster report", () => {
  const root = tree({
    "src/x.ts": "export {};\n",
    "tests/a.test.ts": TAGGED("src/x.ts", "contract"),
  });
  const result = seam(["--root", root, "--sweep"]);
  assert.equal(result.exit, 0, result.stderr);
  assert.match(result.stdout, /test-obligation-sweep — 1 cluster\(s\)/u);
  assert.match(result.stdout, /^selection rule: /mu);
});

test("test-obligation-tags in-process: --estate prints the estate report and its verdict", () => {
  const root = tree({
    "src/x.ts": "export {};\n",
    "tests/a.test.ts": TAGGED("src/x.ts", "contract"),
  });
  const result = seam(["--root", root, "--estate"]);
  assert.equal(result.exit, 0, result.stderr);
  assert.match(result.stdout, /estate — 1 root suite\(s\) · 0 package suite\(s\)/u);
  assert.match(result.stdout, /\| suite \| scope \| surface \| obligations \| cost \(s\) \| evidence \| verdict \|/u);
});

test("test-obligation-tags in-process: --estate --json carries the typed estate document", () => {
  const root = tree({
    "src/x.ts": "export {};\n",
    "tests/a.test.ts": TAGGED("src/x.ts", "contract"),
  });
  const result = seam(["--root", root, "--estate", "--json"]);
  assert.equal(result.exit, 0, result.stderr);
  const record = JSON.parse(result.stdout) as { contract: string; verdict: string; tallies: Record<string, number> };
  assert.equal(record.contract, CONTRACT_ID);
  assert.equal(record.verdict, "PASS");
  assert.ok(typeof record.tallies.keep === "number");
});

test("test-obligation-tags in-process: --estate fails closed on an empty estate", () => {
  const root = tree({ "src/x.ts": "export {};\n" });
  const result = seam(["--root", root, "--estate"]);
  assert.equal(result.exit, 1);
  assert.match(result.stdout, /estate-empty — no suite under tests\/ or packages\/\*\/test\//u);
});

test("test-obligation-tags in-process: --estate fires happy-path-only over the scratch fixture, report row named", () => {
  // The scratch fixture (AC4): built under mktemp, never the real tree — a
  // committed fixture inside `test/` would itself be a discovered suite.
  const root = tree({
    "packages/toy/src/emitter.ts": REFUSAL_MODULE,
    "packages/toy/test/emit.test.ts": `${TAG_PREFIX}protects=packages/toy/src/emitter.ts obligations=contract\n\nimport { emit } from "../src/emitter.ts";\n\nexport { emit };\n`,
  });
  const result = seam(["--root", root, "--estate"]);
  assert.match(result.stdout, /\| `packages\/toy\/test\/emit\.test\.ts` \| packages\/toy \|.*\| happy-path-only \| keep \|/u);
  assert.match(result.stdout, /standards fired: 1/u);
  assert.match(result.stdout, /adjudications missing: 0/u, "a measure-only standard never demands an adjudication");
});

test("test-obligation-tags in-process: --estate --budget renders the wall-clock section", () => {
  const root = tree({
    "src/x.ts": "export {};\n",
    "tests/a.test.ts": TAGGED("src/x.ts", "contract"),
  });
  const budget = path.join(scratch, `budget-${Date.now()}.json`);
  fs.writeFileSync(budget, JSON.stringify({ contract: "pre-push-budget@1", budgetSeconds: 600, host: "6vcpu", classes: [{ class: "docs", before: 1, after: 2 }] }));
  const result = seam(["--root", root, "--estate", "--budget", budget]);
  assert.equal(result.exit, 0, result.stderr);
  assert.match(result.stdout, /### wall-clock/u);
  assert.match(result.stdout, /budget: 600 s on 6vcpu/u);
});
