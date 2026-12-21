/**
 * roadmap-check.test.ts — the cross-document check between a unit doc's own
 * facts (NN, slug, PR URL) and its index row (issue #316's frozen-failure corpus).
 *
 * Reproducers come from git history:
 *   unit 77 `promise-coherence-guard` — PR #309 merged 2026-10-21, the roadmap
 *   row still read `in-progress` on `main` (caught at audit-pr, after the
 *   review pass was already paid);
 *   unit 79 `spec-by-reference` — seven phases logged, PR #311 open, the row
 *   still `in-progress` until the audit blocked on it.
 *
 * Both live cases carry the URL in-doc (77 in `## Next`, 79 in an Evidence
 * row), so the contradiction is offline-detectable — that is exactly what
 * `checkUnitDoc` detects, with the closed code set in `ROADMAP_CHECK_CODES`.
 */

import { describe, it, before, after } from "node:test";
import { strictEqual, deepStrictEqual, ok } from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { checkIndexTable, checkUnitDoc, findRow, ROADMAP_CHECK_CODES, rowUpsert } from "../src/edit/Roadmap.ts";
import { syncRoadmapDocument } from "../src/docs-generate/index.ts";
import type { UnitModel } from "../src/docs-generate/index.ts";
import { ROADMAP_DOCUMENT, roadmapTableRows } from "../src/index-document.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = join(ROOT, "bin", "agentic-workflow.ts");

const OWNER = "https://github.com/gtrabanco/agentic-workflow";

// The separator/header shapes are the repository's real ones (unit #316 found
// the writer refusing `|----|------|…` because it matched only the literal
// `|---|` — the check and the writer must accept the table that exists).
const REAL_SEPARATOR = "|----|------|--------|------------|---------|";
const roadmapTable = (rows: string[]): string =>
  ["# Roadmap", "", "## Features", "", "| NN | Slug | Status | Depends on | Summary |", REAL_SEPARATOR, ...rows, ""].join("\n");

const fixIndexTable = (rows: string[]): string =>
  ["# Active fixes", "", "| Issue | Topic | Status | Notes |", "|---|---|---|---|", ...rows, ""].join("\n");

let tmpDir: string;

before(() => {
  tmpDir = mkdtempSync(join(tmpdir(), "agentic-workflow-roadmap-check-"));
});

after(() => {
  if (tmpDir && existsSync(tmpDir)) rmSync(tmpDir, { recursive: true, force: true });
});

const write = (relative: string, content: string): string => {
  const p = join(tmpDir, relative);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content, "utf8");
  return p;
};

describe("checkUnitDoc — the frozen-failure corpus (issue #316)", () => {
  it("REPRODUCER unit 77: doc carries its PR URL in ## Next while the row reads in-progress", () => {
    // Verbatim shape of docs/features/77-promise-coherence-guard/SPEC.md:274
    // against the row state main carried while PR #309 was merged.
    const docText = [
      "# 77 — promise-coherence-guard",
      "## Next",
      "",
      "Owner review of PR #309 (`" + OWNER + "/pull/309`); the",
      "external verifier decides, and no self-approval follows from a green suite.",
      "",
      "## References",
      "",
      "Issue `#305`.",
    ].join("\n");
    const indexText = roadmapTable(["| 77 | `promise-coherence-guard` | in-progress | — | Issue [#305](…) (M) |"]);
    const result = checkUnitDoc({ nn: 77, slug: "promise-coherence-guard", kind: "feature", docText, indexText });
    strictEqual(result.ok, false);
    strictEqual(result.violations.length, 1);
    strictEqual(result.violations[0].code, "pr-url-unsettled");
    ok(result.violations[0].detail.includes("Next"));
    ok(result.violations[0].detail.includes(OWNER + "/pull/309"));
  });

  it("REPRODUCER unit 79: doc carries its PR URL in an Evidence row while the row reads in-progress", () => {
    // Verbatim shape of 79's Evidence row (line 378) against the row state at
    // filing time (`in-progress` until the audit blocked on it).
    const docText = [
      "# 79 — spec-by-reference",
      "## Evidence",
      "",
      "| — | PR opened with `Closes #308` | exit 0 | " + OWNER + "/pull/311 | this session, 2026-10-21 |",
    ].join("\n");
    const indexText = roadmapTable(["| 79 | `spec-by-reference` | in-progress | — (soft: 303 305, both merged) | Issue [#308](…) (L) |"]);
    const result = checkUnitDoc({ nn: 79, slug: "spec-by-reference", kind: "feature", docText, indexText });
    strictEqual(result.ok, false);
    strictEqual(result.violations[0].code, "pr-url-unsettled");
  });

  it("both reproducers pass once the row reads done · [#N](same url)", () => {
    const doc77 = "# 77 — x\n## Next\n\nOwner review of PR #309 (`" + OWNER + "/pull/309`).\n";
    const doc79 = "# 79 — x\n## Evidence\n\n| — | PR opened | exit 0 | " + OWNER + "/pull/311 | x |";
    const settled = roadmapTable([
      "| 77 | `promise-coherence-guard` | done · [#309](" + OWNER + "/pull/309) | — | Issue [#305](…) |",
      "| 79 | `spec-by-reference` | done · [#311](" + OWNER + "/pull/311) | — | Issue [#308](…) |",
    ]);
    strictEqual(checkUnitDoc({ nn: 77, slug: "promise-coherence-guard", kind: "feature", docText: doc77, indexText: settled }).ok, true);
    strictEqual(checkUnitDoc({ nn: 79, slug: "spec-by-reference", kind: "feature", docText: doc79, indexText: settled }).ok, true);
  });

  it("a settle link with backticked decoration or trailing punctuation still matches", () => {
    const docText = "# 40 — x\n## Log\n\nL1 — PR #235 → " + OWNER + "/pull/235.";
    const indexText = roadmapTable(["| 40 | `versioned-skills-releases` | done · [`#235`](" + OWNER + "/pull/235) | — | Issue [#180](…) |"]);
    const result = checkUnitDoc({ nn: 40, slug: "versioned-skills-releases", kind: "feature", docText, indexText });
    strictEqual(result.ok, true, JSON.stringify(result.violations));
  });
});

describe("roadmap check — the malformed rows reach the CLI (issue #916)", () => {
  it("S4: the junk row makes the command exit 1, naming the index line and the codes", () => {
    const docDir = join(tmpDir, "docs", "features", "02-days-off");
    mkdirSync(docDir, { recursive: true });
    writeFileSync(join(docDir, "SPEC.md"), "# 02 — days-off\n## Tasks\n\n- P1 — work\n", "utf8");
    const table = write(
      "cli-repro/ROADMAP.md",
      roadmapTable([
        "| 02 | days-off | defined | — | the real row |",
        "| undefined | days-off | defined | |",
      ]),
    );

    const failing = spawnSync(process.execPath, [CLI, "roadmap", "check", join(docDir, "SPEC.md"), "--roadmap", table], { encoding: "utf8" });
    strictEqual(failing.status, 1, failing.stdout + failing.stderr);
    ok(failing.stdout.includes(`${table}:8 row-short`), failing.stdout);
    ok(failing.stdout.includes("slug-duplicate"), failing.stdout);
    ok(failing.stdout.includes("verdict: FAIL"), failing.stdout);

    const json = spawnSync(
      process.execPath,
      [CLI, "roadmap", "check", join(docDir, "SPEC.md"), "--roadmap", table, "--json"],
      { encoding: "utf8" },
    );
    strictEqual(json.status, 1, json.stderr);
    const envelope = JSON.parse(json.stdout);
    strictEqual(envelope.ok, false);
    ok(envelope.violations.every((violation: { code: string }) => ROADMAP_CHECK_CODES.includes(violation.code)));
    deepStrictEqual(
      [...new Set(envelope.violations.map((violation: { code: string }) => violation.code))].sort(),
      // issue #928: the junk row's `undefined` sits in the NN column — a key
      // column — so `key-placeholder` joins the pair #916 pinned. Strengthened,
      // never weakened: the same row, one more code.
      ["key-placeholder", "row-short", "slug-duplicate"],
    );
    ok(envelope.violations.every((violation: { path: string }) => violation.path === table), JSON.stringify(envelope.violations));
  });

  it("the merged receipt is a total order — at one line the doc↔row comparison is printed before the table refusals", () => {
    // issue #916's correction batch (external-verify 2026-12-11, advisory 2):
    // the merged list is sorted by line only, so two violations on one line
    // kept append order. The determinism NFR owns the receipt: for a given
    // index, the printed block and the --json envelope are byte-stable, which
    // needs a total order — the doc↔row comparison wins a same-line tie.
    const docDir = join(tmpDir, "docs", "features", "02-tie-order");
    mkdirSync(docDir, { recursive: true });
    // The doc's own PR URL must sit on the SAME document line the junk row sits
    // on in the index (line 8), so the doc↔row `pr-url-unsettled` and a table
    // refusal tie on one line number in the merged receipt.
    writeFileSync(
      join(docDir, "SPEC.md"),
      [
        "# 02 — tie-order",
        "## Tasks",
        "",
        "- P1 — work",
        "",
        "## Log",
        "",
        `- L2 — opened ${OWNER}/pull/9002`,
        "",
      ].join("\n"),
      "utf8",
    );
    const table = write(
      "tie-order/ROADMAP.md",
      roadmapTable([
        // line 7: the real row, its status left unsettled so the doc's own PR
        // URL (doc line 8) answers pr-url-unsettled at that line
        "| 02 | tie-order | defined | — | the real row |",
        // line 8: the junk row — row-short AND slug-duplicate on that one line
        "| undefined | tie-order | defined | |",
      ]),
    );

    const failing = spawnSync(process.execPath, [CLI, "roadmap", "check", join(docDir, "SPEC.md"), "--roadmap", table], { encoding: "utf8" });
    strictEqual(failing.status, 1, failing.stdout + failing.stderr);
    const lines = failing.stdout.split("\n").filter((line) => line.includes("roadmap-check:"));
    strictEqual(lines.length, 4, failing.stdout);
    // All four violations tie on line 8: the doc↔row `pr-url-unsettled` (the
    // doc's URL line) and the junk row's `row-short` + `key-placeholder` +
    // `slug-duplicate` (the key column face is issue #928's). The total order
    // pins the doc↔row comparison before the table refusals.
    ok(lines[0].includes(":8 pr-url-unsettled"), lines.join("\n"));
    const tableLines = lines.filter((line) => line.includes("row-short") || line.includes("slug-duplicate") || line.includes("key-placeholder"));
    strictEqual(tableLines.length, 3, failing.stdout);
    ok(lines.indexOf(tableLines[0]) > lines.indexOf(lines[0]), failing.stdout);

    const json = spawnSync(
      process.execPath,
      [CLI, "roadmap", "check", join(docDir, "SPEC.md"), "--roadmap", table, "--json"],
      { encoding: "utf8" },
    );
    strictEqual(json.status, 1, json.stderr);
    const envelope = JSON.parse(json.stdout);
    const printed = lines.map((line) => line.replace(/^roadmap-check: /, "").replace(/ — .*$/, ""));
    const jsoned = envelope.violations.map((violation: { path?: string; line: number; code: string }) => `${violation.path ?? envelope.path}:${violation.line} ${violation.code}`);
    deepStrictEqual(printed, jsoned, "the printed receipt and the envelope carry the same total order");
    // And the envelope itself carries the pin: the doc↔row violation first at
    // the tie.
    strictEqual(envelope.violations[0].code, "pr-url-unsettled");
  });
});

describe("checkUnitDoc — no false positives on cross-references and conventions", () => {
  it("a doc citing another unit's settled PR passes (fix 272 → #276 shape)", () => {
    // Verbatim shape of docs/fix/272-…/SPEC.md:347: it cites PR #276, which the
    // fix index settles on the unit's own row.
    const docText = "# 272 — x\n## Log\n\nL9 — phase-lint fix landed via " + OWNER + "/pull/276.\n";
    const indexText = fixIndexTable([
      "| [#272](" + OWNER + "/issues/272) | phase-lint-unit-doc-grammar | `done` · [#276](" + OWNER + "/pull/276) · [SPEC](272-phase-lint-unit-doc-grammar/SPEC.md) | notes |",
    ]);
    strictEqual(checkUnitDoc({ nn: 272, slug: "phase-lint-unit-doc-grammar", kind: "fix", docText, indexText }).ok, true);
  });

  it("a fix doc with no index row passes — merged fixes are removed by the index's own convention", () => {
    const docText = "# 99 — x\n## References\n\n- PR: " + OWNER + "/pull/241\n";
    strictEqual(checkUnitDoc({ nn: 99, slug: "x", kind: "fix", docText, indexText: fixIndexTable([]) }).ok, true);
  });

  it("an active fix whose doc carries its PR URL and whose row is not settled fails", () => {
    const docText = "# 91 — x\n## Evidence\n\n| — | PR opened | exit 0 | " + OWNER + "/pull/303 | x |";
    const indexText = fixIndexTable(["| [#91](" + OWNER + "/issues/91) | toy-fix | `in-progress` | notes |"]);
    const result = checkUnitDoc({ nn: 91, slug: "toy-fix", kind: "fix", docText, indexText });
    strictEqual(result.ok, false);
    strictEqual(result.violations[0].code, "pr-url-unsettled");
  });

  it("a doc with no PR URL of its own carries no settle obligation", () => {
    const indexText = roadmapTable(["| 80 | `planned-unit` | planned | — | work |"]);
    strictEqual(checkUnitDoc({ nn: 80, slug: "planned-unit", kind: "feature", docText: "# 80 — x\n## Tasks\n- P1 — work\n", indexText }).ok, true);
  });

  it("URLs outside the doc's own lifecycle surfaces are never treated as its PR", () => {
    const docText = "# 80 — x\n## References\n\n- the corpus: docs/fix/258-… (reviewed in " + OWNER + "/pull/302)\n";
    const indexText = roadmapTable(["| 80 | `planned-unit` | planned | — | work |"]);
    strictEqual(checkUnitDoc({ nn: 80, slug: "planned-unit", kind: "feature", docText, indexText }).ok, true);
  });
});

describe("checkUnitDoc — row identity", () => {
  it("a feature doc whose NN has no roadmap row fails with row-missing", () => {
    const result = checkUnitDoc({ nn: 81, slug: "rowless", kind: "feature", docText: "# 81 — x\n", indexText: roadmapTable([]) });
    strictEqual(result.ok, false);
    strictEqual(result.violations[0].code, "row-missing");
  });

  it("a doc whose folder slug disagrees with the row fails with slug-mismatch", () => {
    // The F48 class: the renumber to 79 left unit-identity headings behind.
    const indexText = roadmapTable(["| 79 | `spec-by-reference` | in-progress | — | work |"]);
    const result = checkUnitDoc({ nn: 79, slug: "unit-78-leftover", kind: "feature", docText: "# 79 — x\n", indexText });
    strictEqual(result.ok, false);
    strictEqual(result.violations[0].code, "slug-mismatch");
  });

  it("a row settled `done` with a different URL than the doc's PR fails closed", () => {
    const docText = "# 78 — x\n## Log\n\nL1 — PR #311 → " + OWNER + "/pull/311\n";
    const indexText = roadmapTable(["| 78 | `x` | done · [#999](" + OWNER + "/pull/999) | — | work |"]);
    const result = checkUnitDoc({ nn: 78, slug: "x", kind: "feature", docText, indexText });
    strictEqual(result.ok, false);
    strictEqual(result.violations[0].code, "pr-url-unsettled");
  });

  it("ROADMAP_CHECK_CODES is the closed vocabulary and nothing else is emitted", () => {
    // Re-pinned by issue #916: the set grew by the three malformed-row refusals,
    // so the pin is the exact set (stronger than the three `includes` it replaces)
    // and a code added anywhere else still fails here.
    deepStrictEqual([...ROADMAP_CHECK_CODES], [
      "row-missing",
      "slug-mismatch",
      "pr-url-unsettled",
      "slug-placeholder",
      "slug-duplicate",
      "row-short",
      "key-placeholder",
    ]);
  });
});

describe("findRow", () => {
  it("parses the real table shape's cells for the settle writer's callers", () => {
    const p = write("findrow/ROADMAP.md", roadmapTable(["| 77 | `promise-coherence-guard` | in-progress | — | Issue [#305](…) (M) |"]));
    const row = findRow(p, "77")!;
    strictEqual(row.slug, "`promise-coherence-guard`"); // raw cell — the settle writer re-emits it verbatim
    strictEqual(row.slug.replace(/`/g, ""), "promise-coherence-guard");
    strictEqual(row.status, "in-progress");
    strictEqual(row.dependsOn, "—");
    ok(row.description.startsWith("Issue [#305]"));
    strictEqual(findRow(p, "999"), null);
  });
});

describe("roadmap check — CLI exit contract", () => {
  it("exit 0 when consistent, 1 with named codes, 2 on usage refusal", () => {
    const docDir = join(tmpDir, "docs", "features", "77-cli-unit");
    mkdirSync(docDir, { recursive: true });
    writeFileSync(join(docDir, "SPEC.md"), "# 77 — cli-unit\n## Next\n\nPR #309 (`" + OWNER + "/pull/309`).\n", "utf8");
    const table = write(ROADMAP_DOCUMENT, roadmapTable(["| 77 | `cli-unit` | in-progress | — | work |"]));

    const failing = spawnSync(process.execPath, [CLI, "roadmap", "check", join(docDir, "SPEC.md"), "--roadmap", table], { encoding: "utf8" });
    strictEqual(failing.status, 1);
    ok(failing.stdout.includes("pr-url-unsettled"), failing.stdout);
    ok(failing.stdout.includes("verdict: FAIL"));

    // The same table after the settle write the writer performs.
    rowUpsert(table, { nn: "77", slug: "cli-unit", status: "done · [#309](" + OWNER + "/pull/309)", dependsOn: "—", description: "work" });
    const passing = spawnSync(process.execPath, [CLI, "roadmap", "check", join(docDir, "SPEC.md"), "--roadmap", table], { encoding: "utf8" });
    strictEqual(passing.status, 0);
    ok(passing.stdout.includes("verdict: PASS"));

    const usage = spawnSync(process.execPath, [CLI, "roadmap", "check"], { encoding: "utf8" });
    strictEqual(usage.status, 2);
  });

  it("a bare rowUpsert is a usage error, never a table path (review F4)", () => {
    // `roadmap rowUpsert …` used to resolve the subcommand word as the table
    // path, so the writer refused with ENOENT on a file named `rowUpsert` — an
    // unreadable-table error for what is a missing-argument mistake
    // (issue #316).
    const bare = spawnSync(process.execPath, [CLI, "roadmap", "rowUpsert", '{"nn":"77"}'], { encoding: "utf8", cwd: tmpDir });
    strictEqual(bare.status, 2);
    ok(bare.stderr.includes("usage: agentic-workflow roadmap <table-path> rowUpsert"), bare.stderr);
    ok(!bare.stderr.includes("ENOENT"), bare.stderr);
    strictEqual(existsSync(join(tmpDir, "rowUpsert")), false);

    const bareAnnotate = spawnSync(process.execPath, [CLI, "roadmap", "annotate", "77", "note"], { encoding: "utf8", cwd: tmpDir });
    strictEqual(bareAnnotate.status, 2);
  });

  it("--json emits the envelope with the same codes", () => {
    const docDir = join(tmpDir, "docs", "features", "78-json-unit");
    mkdirSync(docDir, { recursive: true });
    writeFileSync(join(docDir, "SPEC.md"), "# 78 — json-unit\n## Next\n\nPR #311 (`" + OWNER + "/pull/311`).\n", "utf8");
    const table = write("docs/features/json-ROADMAP.md", roadmapTable(["| 78 | `json-unit` | in-progress | — | work |"]));
    const r = spawnSync(process.execPath, [CLI, "roadmap", "check", join(docDir, "SPEC.md"), "--roadmap", table, "--json"], { encoding: "utf8" });
    strictEqual(r.status, 1);
    const envelope = JSON.parse(r.stdout);
    strictEqual(envelope.service, "roadmap");
    strictEqual(envelope.op, "check");
    strictEqual(envelope.ok, false);
    strictEqual(envelope.violations[0].code, "pr-url-unsettled");
  });
});

describe("previous behavior holds — the writer ops the call sites already name", () => {
  it("roadmap rowUpsert still writes the real separator shape and emits the same receipt", () => {
    const p = write("writer/ROADMAP.md", roadmapTable(["| 61 | `adaptive-unit-lane` | active | — | Adaptive unit lane implementation |"]));
    const receipt = rowUpsert(p, { nn: "61", slug: "adaptive-unit-lane", status: "completed", dependsOn: "", description: "Updated description" });
    strictEqual(receipt.service, "roadmap");
    strictEqual(receipt.op, "rowUpsert");
    strictEqual(receipt.schema, "roadmap-table@1");
    strictEqual(receipt.ok, true);
  });
});

describe("roadmap check — the half-migrated tree (issue #319)", () => {
  // The documented two-pass migration: the consolidated index exists without a
  // `## Fixes` table while the active fix rows are still in the standalone fix
  // index. `MIGRATION.md` and `init-workspace`'s upgrade reference promise that
  // a tree in this state still reads its fix rows.
  const halfMigrated = (featureRow: string): string =>
    [
      "# Roadmap",
      "",
      "## Features",
      "",
      "| NN | Slug | Status | Depends on | Summary |",
      REAL_SEPARATOR,
      featureRow,
      "",
    ].join("\n");

  const fixDocDir = (relative: string): string => {
    const dir = join(tmpDir, relative);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "SPEC.md"), "# fix unit\n## Next\n\nReady to merge.\n", "utf8");
    return dir;
  };

  it("reads the standalone fix index instead of a feature row with the same NN", () => {
    const root = join(tmpDir, "half-1");
    const docDir = fixDocDir("half-1/docs/fix/91-beta");
    writeFileSync(join(root, "docs", "ROADMAP.md"), halfMigrated("| 91 | `alpha` | in-progress | — | a feature row that must never be read as fix 91 |"), "utf8");
    const standalone = join(root, "docs", "fix", "README.md");
    writeFileSync(standalone, fixIndexTable(["| [#91](https://example.invalid/issues/91) | `beta` | in-progress | x |"]), "utf8");

    const r = spawnSync(process.execPath, [CLI, "roadmap", "check", join(docDir, "SPEC.md")], { encoding: "utf8" });
    strictEqual(r.status, 0, r.stdout + r.stderr);
    ok(r.stdout.includes("verdict: PASS"), r.stdout);
  });

  it("never reports a vacuous pass: the fix row's own settle obligation is checked", () => {
    const root = join(tmpDir, "half-2");
    const docDir = join(tmpDir, "half-2", "docs", "fix", "91-beta");
    mkdirSync(docDir, { recursive: true });
    // The doc carries its PR URL, so an unsettled row must fail once the
    // standalone index is read.
    writeFileSync(join(docDir, "SPEC.md"), "# fix unit\n## Next\n\nPR #402 (`" + OWNER + "/pull/402`).\n", "utf8");
    writeFileSync(join(root, "docs", "ROADMAP.md"), halfMigrated("| 90 | `alpha` | in-progress | — | no row for 91 here |"), "utf8");
    writeFileSync(
      join(root, "docs", "fix", "README.md"),
      fixIndexTable(["| [#91](https://example.invalid/issues/91) | `beta` | in-progress | x |"]),
      "utf8",
    );

    const r = spawnSync(process.execPath, [CLI, "roadmap", "check", join(docDir, "SPEC.md")], { encoding: "utf8" });
    strictEqual(r.status, 1, r.stdout + r.stderr);
    ok(r.stdout.includes("pr-url-unsettled"), r.stdout);
  });

  it("keeps preferring the consolidated ## Fixes table once the tree is migrated", () => {
    const root = join(tmpDir, "half-3");
    const docDir = fixDocDir("half-3/docs/fix/91-beta");
    writeFileSync(
      join(root, "docs", "ROADMAP.md"),
      [
        "# Roadmap",
        "",
        "## Features",
        "",
        "| NN | Slug | Status | Depends on | Summary |",
        REAL_SEPARATOR,
        "| 90 | `alpha` | in-progress | — | a feature row |",
        "",
        "## Fixes",
        "",
        "| Issue | Topic | Status | Notes |",
        "|---|---|---|---|",
        "| [#91](https://example.invalid/issues/91) | `beta` | in-progress | consolidated |",
        "",
      ].join("\n"),
      "utf8",
    );
    // A stale standalone index that would disagree: it must be ignored.
    writeFileSync(join(root, "docs", "fix", "README.md"), fixIndexTable(["| [#91](https://example.invalid/issues/91) | `other` | in-progress | x |"]), "utf8");

    const r = spawnSync(process.execPath, [CLI, "roadmap", "check", join(docDir, "SPEC.md")], { encoding: "utf8" });
    strictEqual(r.status, 0, r.stdout + r.stderr);
  });

  it("never reads a feature row as the fix row of the same NN when ## Fixes is absent", () => {
    // F1: a consolidated document that has no `## Fixes` table and no standalone
    // index has NO fix rows. Reading its Features table as fixes makes feature
    // row 91 answer for fix 91 and report a slug mismatch against a row that
    // belongs to another kind entirely.
    const root = join(tmpDir, "half-4");
    const docDir = fixDocDir("half-4/docs/fix/91-beta");
    writeFileSync(join(root, "docs", "ROADMAP.md"), halfMigrated("| 91 | `alpha` | in-progress | — | a feature row that must never be read as fix 91 |"), "utf8");

    const r = spawnSync(process.execPath, [CLI, "roadmap", "check", join(docDir, "SPEC.md")], { encoding: "utf8" });
    strictEqual(r.status, 0, r.stdout + r.stderr);
    ok(r.stdout.includes("verdict: PASS"), r.stdout);
    ok(!r.stdout.includes("slug-mismatch"), "no feature row answers for the fix row: \n" + r.stdout);
  });

  it("the documented rollback lever re-opens the pre-move path for every consumer", () => {
    // F10: `ROADMAP_LEGACY_READ = true` is the documented emergency rollback
    // (`index-document.ts`), and the shared reader honours it — but the CLI
    // computed its canonical index directly and never consulted the reader, so
    // flipping the lever changed nothing here: a legacy-only tree answered
    // "index not found" and lost the `roadmap-moved` pointer that names the new
    // home. The CLI reads the index through the shared resolver now.
    //
    // The tree is its own tmp root: the doc's walk must stop at this repository
    // root, never climb to the checkout's real `docs/ROADMAP.md`.
    const root = mkdtempSync(join(tmpdir(), "agentic-workflow-lever-"));
    const docDir = join(root, "docs", "fix", "91-beta");
    mkdirSync(docDir, { recursive: true });
    writeFileSync(join(docDir, "SPEC.md"), "# fix unit\n## Next\n\nReady to merge.\n", "utf8");
    mkdirSync(join(root, "docs", "features"), { recursive: true });
    writeFileSync(
      join(root, "docs", "features", "ROADMAP.md"),
      roadmapTable(["| 91 | `beta` | in-progress | — | a pre-319 tree |"]),
      "utf8",
    );

    // Window closed: the pre-move path is refused with its pointer at the new home.
    const closed = spawnSync(process.execPath, [CLI, "roadmap", "check", join(docDir, "SPEC.md")], { encoding: "utf8" });
    strictEqual(closed.status, 2, closed.stdout + closed.stderr);
    ok(closed.stderr.includes("roadmap-moved"), closed.stderr);
    ok(closed.stderr.includes("docs/ROADMAP.md"), closed.stderr);

    // Window re-opened by the lever: the same tree reads its fix row.
    const reOpened = spawnSync(process.execPath, [CLI, "roadmap", "check", join(docDir, "SPEC.md")], {
      encoding: "utf8",
      env: { ...process.env, AGENTIC_WORKFLOW_ROADMAP_LEGACY_READ: "1" },
    });
    strictEqual(reOpened.status, 0, reOpened.stdout + reOpened.stderr);
    ok(reOpened.stdout.includes("verdict: PASS"), reOpened.stdout);
    rmSync(root, { recursive: true, force: true });
  });

  it("#319 F14: the row scanner reads one fence grammar, so a fenced example is never a live row", () => {
    // The consolidated index teaches its own row format; a writer editing it
    // copies a row into a fence. That example is content, not an active unit.
    const doc = [
      "# Roadmap",
      "",
      "## Features",
      "",
      "| NN | Slug | Status | Depends on | Summary |",
      "|----|------|--------|------------|---------|",
      "| 01 | `real` | in-progress | — | a live feature row |",
      "",
      "## Fixes",
      "",
      "The row format:",
      "",
      "```markdown",
      "| [#999](https://example.test/999) | example-fix | pending | not a unit |",
      "```",
      "",
      "| [#319](https://example.test/319) | real-fix | done | a live fix row |",
      "",
      "~~~",
      "| 42 | `tilde` | pending | — | fenced with tildes |",
      "~~~",
      "",
    ].join("\n");

    const fixRows = roadmapTableRows(doc, "fix");
    deepStrictEqual(fixRows.map((cells) => cells[1]), ["real-fix"], "the fenced example is not a fix row");

    const featureRows = roadmapTableRows(doc, "feature");
    deepStrictEqual(
      featureRows.map((cells) => cells[0]).filter((cell) => /^\d+$/.test(cell ?? "")),
      ["01"],
      "neither fence leaks into the features table",
    );

    // The reported face: a headline rule outside a fence does not open one, so
    // an equal-length fence is needed for anything past it to be content.
    const rule = ["## Fixes", "", "| #3 | headline-fix | done |", "", "| #4 | live-fix | done |"].join("\n");
    deepStrictEqual(roadmapTableRows(rule, "fix").map((cells) => cells[0]), ["#3", "#4"], "a headline rule is not a fence");

    // A run shorter than the one that opened the block does not close it
    // (CommonMark), and a fence closes only on its own character.
    const mixed = [
      "## Fixes",
      "````",
      "```",
      "| #5 | still-fenced | done |",
      "~~~~~~~~~",
      "| #6 | still-fenced-too | done |",
      "````",
      "| #7 | live | done |",
    ].join("\n");
    deepStrictEqual(
      roadmapTableRows(mixed, "fix").map((cells) => cells[0]),
      ["#7"],
      "only a fence of the opening character at equal-or-greater length closes the block",
    );

    // The keyed consumer shares the grammar instead of restating it.
    const result = checkUnitDoc({
      nn: "999",
      slug: "example-fix",
      kind: "fix",
      docText: "# fix unit\n\nStatus: planned\n",
      indexText: doc,
    });
    ok(
      result.violations.every((violation) => violation.code !== "row-missing"),
      `a fenced example never answers a fix check as a missing row: ${JSON.stringify(result.violations)}`,
    );
    ok(
      result.violations.every((violation) => violation.code !== "slug-mismatch"),
      `a fenced example never answers a fix check with its slug: ${JSON.stringify(result.violations)}`,
    );
  });
});

// ── the CAS read half answers the `## Fixes` table (issue #740; EXTERNAL VERIFY B2, correction P10) ──

describe("findRow — the ## Fixes fallback", () => {
  const fixesDoc = () =>
    [
      "# Roadmap",
      "",
      "## Features",
      "",
      "| NN | Slug | Status | Depends on | Summary |",
      REAL_SEPARATOR,
      "| 650 | `decision-promotion` | done | — | work |",
      "",
      "## Fixes",
      "",
      "| Issue | Topic | Status | Notes |",
      "|---|---|---|---|",
      "| [#740](https://github.com/gtrabanco/agentic-workflow/issues/740) | config-json5-stem | done · [#741](https://github.com/gtrabanco/agentic-workflow/pull/741) | Issue [#740] (L) |",
      "",
    ].join("\n");

  it("answers the Fixes row by issue key through the writer's locator (#740 B2)", () => {
    const p = write("fixes-read/ROADMAP.md", fixesDoc());
    const row = findRow(p, "740")!;
    ok(row, "the CAS read half answers the row fixRowUpsert keys");
    strictEqual(row.slug, "config-json5-stem");
    strictEqual(row.status, "done · [#741](https://github.com/gtrabanco/agentic-workflow/pull/741)");
    strictEqual(row.dependsOn, "", "the Fixes table carries no depends column");
    ok(row.description.includes("Issue [#740]"), row.description);
    strictEqual(findRow(p, "999"), null, "an absent issue still answers null");
    strictEqual(findRow(p, "650")!.slug, "`decision-promotion`", "the Features row keeps precedence with its own cells");
  });

  it("CLI: roadmap read --nn <issue> answers the Fixes row (the receipt E12 claimed)", () => {
    const p = write("fixes-read-cli/ROADMAP.md", fixesDoc());
    const read = spawnSync(process.execPath, [CLI, "roadmap", "read", p, "--nn", "740", "--json"], { encoding: "utf8" });
    strictEqual(read.status, 0, read.stderr);
    const receipt = JSON.parse(read.stdout);
    ok(receipt.row, "the row answers instead of null");
    strictEqual(receipt.row.slug, "config-json5-stem");
  });
});

// ── the malformed-row refusals (issue #916) ─────────────────────────────────

describe("checkIndexTable — a row that cannot be a real unit is refused (issue #916)", () => {
  it("REPRODUCER S4: the junk row a docs commit injected is refused — verbatim shape", () => {
    // Verbatim row from montra-hr's `## Features` table (issue #916): a template
    // literal interpolated an unset variable into the number cell, the status
    // cell reads `defined`, the summary is empty and the trailing pipe closes a
    // 4-cell row in a 5-column table.
    const indexText = roadmapTable([
      "| 02 | 02-days-off-request | defined | — | the real unit row |",
      "| undefined | 02-days-off-request | defined | |",
    ]);
    const result = checkIndexTable({ indexText, kind: "feature" });
    strictEqual(result.ok, false);
    const codes = result.violations.map((violation: { code: string }) => violation.code);
    ok(codes.includes("row-short"), JSON.stringify(result.violations));
    ok(codes.includes("slug-duplicate"), JSON.stringify(result.violations));
    // The junk row is the second data row: header 5, separator 6, rows 7 and 8.
    strictEqual(result.violations.find((violation: { code: string }) => violation.code === "row-short")!.line, 8);
  });

  it("S1: a slug cell reading `undefined`, `null` or empty is refused while a status cell is present", () => {
    for (const slug of ["undefined", "null", ""]) {
      const indexText = roadmapTable([`| 02 | ${slug} | defined | — | work |`]);
      const result = checkIndexTable({ indexText, kind: "feature" });
      strictEqual(result.ok, false, `slug '${slug}' must be refused`);
      strictEqual(result.violations[0].code, "slug-placeholder", JSON.stringify(result.violations));
      strictEqual(result.violations[0].line, 7);
    }
  });

  it("S1: the refusal is bounded by the status cell — an empty slug with no status is not a violation", () => {
    const indexText = roadmapTable(["| 02 |  |  | — | work |"]);
    strictEqual(checkIndexTable({ indexText, kind: "feature" }).ok, true);
  });

  it("S1: the slug column is located by the header, so a table that puts it first is judged too", () => {
    const indexText = [
      "# Roadmap",
      "",
      "## Features",
      "",
      "| Slug | NN | Status | Depends on | Summary |",
      REAL_SEPARATOR,
      "| undefined | 02 | defined | — | work |",
      "",
    ].join("\n");
    const result = checkIndexTable({ indexText, kind: "feature" });
    strictEqual(result.ok, false);
    strictEqual(result.violations[0].code, "slug-placeholder");
  });

  it("S3: a row with fewer cells than the header is refused, naming both counts", () => {
    const indexText = roadmapTable(["| 03 | short-row | defined |"]);
    const result = checkIndexTable({ indexText, kind: "feature" });
    strictEqual(result.ok, false);
    strictEqual(result.violations[0].code, "row-short");
    ok(result.violations[0].detail.includes("3"), result.violations[0].detail);
    ok(result.violations[0].detail.includes("5"), result.violations[0].detail);
  });

  it("S3: a row with MORE cells stays legal — the live table's summary cells carry unescaped pipes", () => {
    // Nine live `## Features` rows carry a raw `|` inside the summary
    // (`GATE-RAN|HEAD <sha>|cmds|exit 0`); they render, they are not filler, and
    // the rule must never rewrite a document this repository already ships.
    const indexText = roadmapTable(["| 04 | pipes | defined | — | GATE-RAN | HEAD | cmds | exit 0 |"]);
    strictEqual(checkIndexTable({ indexText, kind: "feature" }).ok, true);
  });

  it("S2: a duplicate slug is refused when a colliding row carries no unit number", () => {
    const indexText = roadmapTable([
      "| 02 | days-off | defined | — | the real row |",
      "| n/a | days-off | defined | — | a well-formed filler row |",
    ]);
    const result = checkIndexTable({ indexText, kind: "feature" });
    strictEqual(result.ok, false);
    strictEqual(result.violations[0].code, "slug-duplicate");
    strictEqual(result.violations[0].line, 8);
  });

  it("S2: a shared stem across two distinct numbered units is legal (the 758/766 shape)", () => {
    // The merged `.changeset/790-docs-generate-slug-collision.md` records the
    // shared stem as the workflow's own design: a decision unit and the
    // implementation it spawns share one. Refusing it would fail this
    // repository's own index closed.
    const indexText = roadmapTable([
      "| 758 | `flow-loop-semantics` | done · [#767](https://x/pull/767) | — | the decision |",
      "| 766 | `flow-loop-semantics` | done · [#793](https://x/pull/793) | — | its implementation |",
    ]);
    strictEqual(checkIndexTable({ indexText, kind: "feature" }).ok, true);
  });

  it("a clean table answers no violation, and the three pre-existing codes keep their own meaning", () => {
    const indexText = roadmapTable(["| 02 | 02-days-off-request | defined | — | work |"]);
    strictEqual(checkIndexTable({ indexText, kind: "feature" }).ok, true);
    // A `## Fixes` table is judged for width and placeholder slugs too — its
    // `Topic` column, not `Slug` — while the duplicate rule stays features-only.
    const fixText = fixIndexTable([
      "| [#02](https://x/issues/2) | days-off | `defined` | notes |",
      "| [#03](https://x/issues/3) | days-off | `defined` | notes |",
    ]);
    strictEqual(checkIndexTable({ indexText: fixText, kind: "fix" }).ok, true);
  });

  it("S1: a KEY cell reading `undefined` or `null` is refused while a status cell is present (issue #928)", () => {
    for (const key of ["undefined", "null"]) {
      const indexText = fixIndexTable([`| ${key} | days-off | defined | work |`]);
      const result = checkIndexTable({ indexText, kind: "fix" });
      strictEqual(result.ok, false, `key '${key}' must be refused`);
      const codes = result.violations.map((v) => v.code);
      ok(codes.includes("key-placeholder"), JSON.stringify(result.violations));
    }
  });

  it("S1: an EMPTY key cell is refused when it is interior to the row (issue #928)", () => {
    // The reader drops edge-empty cells, so an empty first cell reads as a
    // short row, not as an empty key: the empty-key face is judged where the
    // key column is not the row's first visible cell.
    const indexText = [
      "# Active fixes",
      "",
      "| Topic | Status | Issue | Notes |",
      "|---|---|---|---|",
      "| days-off | defined |  | work |",
      "",
    ].join("\n");
    const result = checkIndexTable({ indexText, kind: "fix" });
    strictEqual(result.ok, false);
    strictEqual(result.violations[0].code, "key-placeholder");
  });

  it("S1: the bound carries over \u2014 a placeholder key with no status cell is a stub, not filler (issue #928)", () => {
    const indexText = fixIndexTable(["|  | days-off |  | work |"]);
    strictEqual(checkIndexTable({ indexText, kind: "fix" }).ok, true);
  });

  it("S3: the key column is located by the header, so a table naming it last is judged too (issue #928)", () => {
    const indexText = [
      "# Active fixes",
      "",
      "| Topic | Status | Issue | Notes |",
      "|---|---|---|---|",
      "| days-off | defined | undefined | work |",
      "",
    ].join("\n");
    const result = checkIndexTable({ indexText, kind: "fix" });
    strictEqual(result.ok, false);
    strictEqual(result.violations[0].code, "key-placeholder");
  });

  it("S2: the reported junk row in the Fixes key cell is refused (issue #928)", () => {
    const indexText = fixIndexTable([
      "| [#02](https://x/issues/2) | real | done | ok |",
      "| undefined | real | done | filler |",
    ]);
    const result = checkIndexTable({ indexText, kind: "fix" });
    strictEqual(result.ok, false);
    ok(result.violations.some((v) => v.code === "key-placeholder"), JSON.stringify(result.violations));
  });
});

describe("docs-generate — the annex-unit NN collision (unit 905b S4)", () => {
  // 905b's dir id `905b-…` derives nn "905" through nnOf's leading digit run,
  // so the byNn map silently replaced unit 905 with its annex: any regeneration
  // rewrote row 905's summary with 905b's. Observed live 2026-12-12 and
  // reverted; the convention below makes the annex a first-class shape.
  const unit905 = {
    id: "905-pi-host-delta-skill", slug: "pi-host-delta-skill", nn: "905", kind: "feature",
    title: "905", oneLine: "the pi host delta skill", roadmapSummary: "the pi host delta skill (905's own summary)",
    hasTasks: true, settled: false, goalFirst: "", dependsOn: "", status: "in-progress",
  } as unknown as UnitModel;
  const unit905b = {
    id: "905b-gh-pr-edit-doctor-check", slug: "gh-pr-edit-doctor-check", nn: "905", kind: "feature",
    title: "905b", oneLine: "the gh pr-edit floor", roadmapSummary: "gh-pr-edit-doctor-check — the doctor's gh check evaluates a version floor",
    hasTasks: true, settled: false, goalFirst: "", dependsOn: "", status: "in-progress",
  } as unknown as UnitModel;
  const roadmap = [
    "## Features",
    "",
    "| NN | Slug | Status | Depends on | Summary |",
    "|---|---|---|---|---|",
    "| 905 | `pi-host-delta-skill` | in-progress | — | 905's own hand summary |",
    "",
  ].join("\n");

  it("RED: an ambiguous NN never hands its row to either unit — row 905 keeps its summary verbatim", () => {
    const synced = syncRoadmapDocument(roadmap, [unit905, unit905b]);
    ok(synced.text.includes("| 905 | `pi-host-delta-skill` | in-progress | — | 905's own hand summary |"),
      `row 905 was rewritten: ${synced.text.split("\n").find((l) => l.startsWith("| 905 "))}`);
  });

  it("RED: the annex unit derives no missing row of its own", () => {
    const synced = syncRoadmapDocument(roadmap, [unit905, unit905b]);
    ok(!synced.text.includes("905b"), "the annex leaked into the features table");
    ok(!synced.text.includes("gh-pr-edit-doctor-check"), "the annex slug leaked into the features table");
  });

  it("the unambiguous control still syncs (the convention does not mute the ordinary case)", () => {
    const synced = syncRoadmapDocument(roadmap, [{ ...unit905, roadmapSummary: "905's regenerated summary" }]);
    ok(synced.text.includes("| 905 | `pi-host-delta-skill` | in-progress | — | 905's regenerated summary |"),
      "a lone unit holding its NN must still sync its row");
  });
});
