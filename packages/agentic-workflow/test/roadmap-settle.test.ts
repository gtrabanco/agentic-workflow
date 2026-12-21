#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/roadmap-settle/index.ts obligations=contract,failure-path

/**
 * roadmap-settle.test.mjs — the root-suite gate for issue #316: a unit doc
 * that carries a PR URL must have its index row reading `done · [#N](<same
 * url>)`, and the contradiction fails closed offline with named codes.
 *
 * The frozen-failure corpus lives in `fixtures/roadmap-settle/`: the 77-shaped
 * reproducer (PR #309 merged, row `in-progress` on `main`) and the 79-shaped
 * one (PR open, seven phases logged, row `in-progress` until the audit
 * blocked), both derived verbatim from git history. The live-tree case keeps
 * the real drift red in the suite, the same wiring promise-coherence uses.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

/** `fs.tmpdir` has never existed (the temp dir is `os.tmpdir`); the suite reads it defensively and falls back to `/tmp`. */
const tmpBase = (): string => (fs as unknown as { tmpdir?: () => string }).tmpdir?.() ?? "/tmp";

/** The crate's entry and the subcommand this suite judges (issue #858): the
 *  `scripts/` forwarder the suite used to spawn is retired. */
const CRATE_CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "packages", "agentic-workflow", "bin", "agentic-workflow.ts");
const CRATE_COMMAND = "roadmap-settle";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const GATE = CRATE_CLI;
const FIXTURES = path.join(ROOT, "scripts", "fixtures", "roadmap-settle");

const run = (args: string[], cwd = ROOT) => spawnSync(process.execPath, [GATE, CRATE_COMMAND, ...args], { cwd, encoding: "utf8" });

test("the 77-shaped reproducer fails closed with pr-url-unsettled", () => {
  const r = run(["--root", FIXTURES]);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /^Roadmap-settle: .*77-settle-repro\/SPEC\.md:5 pr-url-unsettled/m);
  assert.match(r.stdout, /expected 'done · \[#309\]\(https:\/\/github\.com\/gtrabanco\/agentic-workflow\/pull\/309\)'/);
  assert.match(r.stdout, /verdict: FAIL/);
});

test("the 91-shaped active-fix reproducer fails closed too", () => {
  const r = run(["--root", FIXTURES]);
  assert.match(r.stdout, /^Roadmap-settle: .*91-settle-fix-open\/SPEC\.md:5 pr-url-unsettled/m);
});

test("the settled control, the no-PR unit and the cross-reference pass — and the codes are the closed set", () => {
  const r = run(["--root", FIXTURES]);
  const failing = r.stdout.split("\n").filter((l) => /^Roadmap-settle: .+:\d+ /.test(l));
  assert.equal(failing.length, 2, failing.join("\n")); // the two reproducers only
  assert.match(r.stdout, /units? docs? checked/);
});

test("the annex-shaped dir (`905b-…`) is skipped, never read against a row (905b S4)", () => {
  const r = run(["--root", FIXTURES]);
  assert.doesNotMatch(r.stdout, /905b-annex-repro/, `the annex dir was judged: ${r.stdout}`);
});

test("settling the rows turns the same fixture tree green", () => {
  const tmp = fs.mkdtempSync(path.join(tmpBase(), "roadmap-settle-"));
  fs.cpSync(FIXTURES, tmp, { recursive: true });
  try {
    // Issue #319: one index document carries both tables, so both repairs land
    // in it — the features row and the fix row.
    const table = path.join(tmp, "docs", "ROADMAP.md");
    fs.writeFileSync(
      table,
      fs
        .readFileSync(table, "utf8")
        .replace("| 77 | `settle-repro` | in-progress |", "| 77 | `settle-repro` | done · [#309](https://github.com/gtrabanco/agentic-workflow/pull/309) |"),
      "utf8",
    );
    fs.writeFileSync(
      table,
      fs
        .readFileSync(table, "utf8")
        .replace("| [#91](https://github.com/gtrabanco/agentic-workflow/issues/91) | settle-fix-open | `in-progress` |", "| [#91](https://github.com/gtrabanco/agentic-workflow/issues/91) | settle-fix-open | `done` · [#303](https://github.com/gtrabanco/agentic-workflow/pull/303) |"),
      "utf8",
    );
    const r = run(["--root", tmp]);
    assert.equal(r.status, 0, r.stdout);
    assert.match(r.stdout, /verdict: PASS/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("the live tree is green — the suite keeps the real drift red, not the fixture's", () => {
  const r = run([]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /verdict: PASS/);
});

test("no roadmap cell quotes row 557's superseded status (external-verify 557 B3)", () => {
  const text = fs.readFileSync(path.join(ROOT, "docs", "ROADMAP.md"), "utf8");
  assert.doesNotMatch(text, /postponed · blocked on #563/, "row 557's pre-#601 status survives in the index");
});

test("no roadmap cell explains another row's status with a quoted stale value (external-verify 557 B3)", () => {
  const text = fs.readFileSync(path.join(ROOT, "docs", "ROADMAP.md"), "utf8");
  assert.doesNotMatch(text, /row 557's .*carries the same blocker/, "row 590 still quotes row 557's old status cell");
});

test("--json emits the envelope with the same codes", () => {
  const r = run(["--root", FIXTURES, "--json"]);
  assert.equal(r.status, 1);
  const envelope = JSON.parse(r.stdout);
  assert.equal(envelope.gate, "roadmap-settle");
  assert.equal(envelope.ok, false);
  for (const v of envelope.violations) {
    assert.ok(["row-missing", "slug-mismatch", "pr-url-unsettled"].includes(v.code), v.code);
  }
});

test("usage — an unreadable root fails closed with exit 2", () => {
  const r = run(["--root", path.join(FIXTURES, "no-such-dir")]);
  assert.equal(r.status, 2);
});

test("usage — --root with no value is a usage error, never a crash (review F5, #316)", () => {
  const r = run(["--root"]);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /usage: agentic-workflow roadmap-settle/);
  assert.doesNotMatch(r.stderr, /ERR_INVALID_ARG_TYPE/);
});

// ── the malformed-row refusals (issue #916) ─────────────────────────────────

/**
 * A tree whose `## Features` table carries the row a docs commit injected in
 * montra-hr: a template literal written with an unset variable — `undefined` in
 * the number cell, the real slug beside it, a status cell and no summary. The
 * unit doc itself is clean, so every violation here is the table's.
 */
const malformedTree = () => {
  const root = fs.mkdtempSync(path.join(tmpBase(), "roadmap-settle-916-"));
  fs.mkdirSync(path.join(root, "docs", "features", "02-days-off-request"), { recursive: true });
  fs.writeFileSync(
    path.join(root, "docs", "features", "02-days-off-request", "SPEC.md"),
    "# 02 — days-off-request\n## Tasks\n\n- P1 — the real unit\n",
    "utf8",
  );
  fs.writeFileSync(
    path.join(root, "docs", "ROADMAP.md"),
    [
      "# Roadmap",
      "",
      "## Features",
      "",
      "| NN | Slug | Status | Depends on | Summary |",
      "|----|------|--------|------------|---------|",
      "| 02 | days-off-request | defined | — | the real unit row |",
      "| undefined | days-off-request | defined | |",
      "",
    ].join("\n"),
    "utf8",
  );
  return root;
};

test("a malformed feature row is refused by the gate, not left to prose review (issue #916)", () => {
  const root = malformedTree();
  try {
    const r = run(["--root", root]);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /docs\/ROADMAP\.md:\d+ row-short/);
    assert.match(r.stdout, /slug-duplicate/);
    assert.match(r.stdout, /verdict: FAIL/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("a junk row in the Fixes key cell is refused by the gate too (issue #928)", () => {
  const root = malformedTree();
  try {
    // The Fixes table gains the row the issue reports: undefined in the key
    // cell, width-clean, topic-real — nothing else about the tree changed.
    const table = path.join(root, "docs", "ROADMAP.md");
    fs.writeFileSync(
      table,
      fs
        .readFileSync(table, "utf8")
        .replace(
          "## Fixes",
          [
            "## Fixes",
            "",
            "| Issue | Topic | Status | Notes |",
            "|---|---|---|---|",
            "| undefined | days-off-request | defined | filler |",
          ].join("\n"),
        ),
      "utf8",
    );
    const r = run(["--root", root]);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /key-placeholder/);
    assert.match(r.stdout, /verdict: FAIL/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("the same tree passes once the junk row is gone (issue #916)", () => {
  const root = malformedTree();
  try {
    const table = path.join(root, "docs", "ROADMAP.md");
    fs.writeFileSync(
      table,
      fs
        .readFileSync(table, "utf8")
        .replace("| undefined | days-off-request | defined | |\n", ""),
      "utf8",
    );
    const r = run(["--root", root]);
    assert.equal(r.status, 0, r.stdout);
    assert.match(r.stdout, /verdict: PASS/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
