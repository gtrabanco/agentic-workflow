#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/review/lint.ts obligations=contract,failure-path,routing

/**
 * review-lint.test.ts — the pre-review lint's class registry (unit 1162 S2 / P5).
 *
 * The audit's third leak family: mechanical finding classes (a `.es.md` mirror
 * that must not exist, formatter drift, a missing or double changeset fragment,
 * a finding already recorded in the unit's own findings table) kept consuming
 * human-priced review cycles. This lint runs the mechanical classes first and
 * routes each hit to its own row settlement — the finding routes to the lint
 * row or a report-note, never to a review cycle.
 *
 * Every assertion is against the module the runner consumes — never a copy.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  LINT_CLASSES,
  LINT_CONTRACT,
  REVIEW_LINT_ROUTES,
  changesetFragmentClass,
  formatReviewLint,
  lintRepository,
  lintWorkspace,
} from "../src/review/lint.ts";

const CRATE_CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "bin", "agentic-workflow.ts");

/** Run the bin's `review lint` over a scratch workspace. */
function runLint(root: string, ...extra: string[]) {
  return spawnSync(process.execPath, [CRATE_CLI, "review", "lint", "--root", root, ...extra], { encoding: "utf8" });
}

/** A scratch workspace with the carrier files the repository gate reads. */
async function scratch(files: Record<string, string>): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), "review-lint-"));
  for (const [rel, body] of Object.entries(files)) {
    const full = path.join(dir, rel);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, body, "utf8");
  }
  return dir;
}

const PACKAGE_JSON = JSON.stringify({ name: "@gtrabanco/agentic-workflow", version: "5.0.3" }, null, 2) + "\n";

test("the lint publishes its contract id and its closed class registry", () => {
  assert.equal(LINT_CONTRACT, "review-lint@1");
  assert.deepEqual(
    LINT_CLASSES.map((c) => c.id),
    ["es-mirror", "fmt-drift", "changeset-fragment", "findings-dedupe"],
    "each mechanical class is one first-class row of the closed registry",
  );
  assert.deepEqual([...REVIEW_LINT_ROUTES], ["lint-row", "report-note"], "every hit routes away from a review cycle");
});

test("the es-mirror class reports a committed .es.md sibling and passes a clean tree", async () => {
  const dirty = await scratch({
    "docs/workflow/SKILLS.es.md": "# skills (es)\n",
    "docs/workflow/SKILLS.md": "# skills\n",
  });
  const clean = await scratch({ "docs/workflow/SKILLS.md": "# skills\n" });
  try {
    const hit = lintWorkspace(dirty);
    const row = hit.findings.find((f) => f.class === "es-mirror");
    assert.ok(row, "a committed translation sibling is a mechanical hit");
    assert.equal(row.route, "lint-row", "the mirror hit settles on the lint row, never a review cycle");
    assert.equal(row.severity, "low", "a mechanical class carries the ladder's low severity");
    assert.equal(row.subject, "docs/workflow/SKILLS.es.md", "the hit names the offending file");
    assert.equal(lintWorkspace(clean).findings.some((f) => f.class === "es-mirror"), false, "a clean tree reports the class clean");
  } finally {
    await rm(dirty, { recursive: true, force: true });
    await rm(clean, { recursive: true, force: true });
  }
});

test("the fmt-drift class reports a non-canonical JSON carrier and answers a formatted one clean", async () => {
  const drifted = await scratch({ "packages/x/package.json": `{"name":"x","version":"1.0.0"}\n` });
  const formatted = await scratch({ "packages/x/package.json": PACKAGE_JSON });
  try {
    const hit = lintWorkspace(drifted).findings.find((f) => f.class === "fmt-drift");
    assert.ok(hit, "a compact manifest is formatter drift");
    assert.equal(hit.route, "report-note", "the fmt class settles on a report-note");
    assert.equal(hit.subject, "packages/x/package.json");
    assert.equal(lintWorkspace(formatted).findings.some((f) => f.class === "fmt-drift"), false);
  } finally {
    await rm(drifted, { recursive: true, force: true });
    await rm(formatted, { recursive: true, force: true });
  }
});

test("the fmt-drift class reports trailing whitespace in a markdown carrier", async () => {
  const dir = await scratch({ "docs/x.md": "# x  \n\nbody\n" });
  try {
    const hit = lintWorkspace(dir).findings.find((f) => f.class === "fmt-drift");
    assert.ok(hit, "trailing whitespace is formatter drift");
    assert.match(hit.detail, /trailing whitespace/u);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("the changeset-fragment class reports a missing and a doubled fragment", async () => {
  const missing = await scratch({ "packages/x/package.json": PACKAGE_JSON, ".changeset/.keep": "" });
  const doubled = await scratch({
    "packages/x/package.json": PACKAGE_JSON,
    ".changeset/a.md": "---\n\"@gtrabanco/agentic-workflow\": minor\n---\nbody\n",
    ".changeset/b.md": "---\n\"@gtrabanco/agentic-workflow\": patch\n---\nbody\n",
  });
  const single = await scratch({
    "packages/x/package.json": PACKAGE_JSON,
    ".changeset/a.md": "---\n\"@gtrabanco/agentic-workflow\": minor\n---\nbody\n",
  });
  try {
    const changed = ["packages/x/package.json"];
    const none = changesetFragmentClass(missing, { changedPaths: changed })[0];
    assert.ok(none, "a package change with no fragment is a mechanical hit");
    assert.match(none.detail, /no changeset fragment/u);
    const two = changesetFragmentClass(doubled, { changedPaths: changed });
    assert.equal(two.length, 1, "one hit per workspace, not one per fragment");
    assert.match(two[0].detail, /2 changeset fragments/u);
    assert.deepEqual(changesetFragmentClass(single, { changedPaths: changed }), [], "one fragment for a package change is clean");
    assert.deepEqual(changesetFragmentClass(doubled, { changedPaths: ["docs/x.md"] }).length, 1, "a doubled fragment is a hit even when no package moved");
    assert.deepEqual(changesetFragmentClass(missing, { changedPaths: ["docs/x.md"] }), [], "a docs-only change needs no fragment");
  } finally {
    await rm(missing, { recursive: true, force: true });
    await rm(doubled, { recursive: true, force: true });
    await rm(single, { recursive: true, force: true });
  }
});

test("the findings-dedupe class reports a candidate the unit's findings table already records", async () => {
  const unit = [
    "# unit",
    "",
    "## Findings",
    "",
    "| id | S# / file:line | axis | severity | impact | class | route |",
    "|---|---|---|---|---|---|---|",
    "| F1 | S2 `src/x.ts:4` | code | med | 2 | bug | fix-now |",
    "",
  ].join("\n");
  const dir = await scratch({ "docs/features/x/SPEC.md": unit });
  try {
    const candidates = [
      { class: "es-mirror", subject: "docs/x.es.md", detail: "translation sibling", route: "lint-row", severity: "low" },
      { class: "es-mirror", subject: "src/x.ts:4", detail: "translation sibling", route: "lint-row", severity: "low" },
      { class: "es-mirror", subject: "src/y.ts:4", detail: "translation sibling", route: "lint-row", severity: "low" },
    ];
    const treated = lintRepository({ root: dir, candidates, findingsTable: "docs/features/x/SPEC.md", changedPaths: [] });
    assert.equal(treated.deduped.length, 1, "the ledgered file:line is deduped once");
    assert.equal(treated.findings.length, 3, "two unledgered candidates survive plus the one already-persisted row");
    assert.deepEqual(treated.findings.filter((f) => f.class === "es-mirror").map((f) => f.subject), ["docs/x.es.md", "src/y.ts:4"], "the two unledgered candidates survive as hits");
    const dedupe = treated.findings.find((f) => f.class === "findings-dedupe");
    assert.ok(dedupe, "the ruled candidate is reported as already persisted");
    assert.equal(dedupe.route, "report-note", "a duplicate is never a fresh finding");
    assert.match(dedupe.detail, /already persisted/u);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("the printed block carries the contract grammar and a clean verdict", () => {
  const clean = formatReviewLint({ contract: LINT_CONTRACT, findings: [], deduped: [], classes: LINT_CLASSES.map((c) => c.id) });
  assert.match(clean, /^review-lint@1$/mu);
  assert.match(clean, /^verdict: clean$/mu);
  assert.match(clean, /^findings: 0$/mu);
  const dirty = formatReviewLint({
    contract: LINT_CONTRACT,
    findings: [{ class: "es-mirror", subject: "docs/x.es.md", detail: "translation sibling", route: "lint-row", severity: "low" }],
    deduped: [],
    classes: LINT_CLASSES.map((c) => c.id),
  });
  assert.match(dirty, /^verdict: findings$/mu);
  assert.match(dirty, /^finding: es-mirror · lint-row · docs\/x\.es\.md — translation sibling$/mu);
});

test("the CLI prints the receipt on stdout, the findings on stderr, and exits by verdict", async () => {
  const clean = await scratch({ "docs/x.md": "# x\n" });
  const dirty = await scratch({ "docs/workflow/SKILLS.es.md": "# es\n" });
  try {
    const ok = runLint(clean);
    assert.equal(ok.status, 0, ok.stderr);
    assert.match(ok.stdout, /^review-lint@1$/mu);
    assert.match(ok.stdout, /^verdict: clean$/mu);
    assert.equal(ok.stderr, "", "a clean run says nothing on stderr");

    const hit = runLint(dirty);
    assert.equal(hit.status, 1, "at least one finding is exit 1");
    assert.match(hit.stdout, /^verdict: findings$/mu);
    assert.match(hit.stdout, /docs\/workflow\/SKILLS\.es\.md/u);
    assert.match(hit.stderr, /REVIEW LINT — finding es-mirror \(lint-row\): docs\/workflow\/SKILLS\.es\.md/u, "the finding is named on stderr");
  } finally {
    await rm(clean, { recursive: true, force: true });
    await rm(dirty, { recursive: true, force: true });
  }
});

test("the CLI closes its world: an unknown op or flag is exit 2, never a stack", () => {
  const badOp = spawnSync(process.execPath, [CRATE_CLI, "review", "invented"], { encoding: "utf8" });
  assert.equal(badOp.status, 2);
  assert.match(badOp.stderr, /Unknown op: invented/u);
  assert.equal(/\bat .+:\d+:\d+/u.test(badOp.stderr), false, "no stack frame");
  const badFlag = spawnSync(process.execPath, [CRATE_CLI, "review", "lint", "--invented"], { encoding: "utf8" });
  assert.equal(badFlag.status, 2);
  assert.match(badFlag.stderr, /Unknown argument: --invented/u);
});
