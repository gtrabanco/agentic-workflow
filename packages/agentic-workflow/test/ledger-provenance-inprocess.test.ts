#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/runner/sensors/ledger-provenance.ts obligations=contract,failure-path,boundary

/**
 * ledger-provenance-inprocess.test.ts — the in-process recount seam of the
 * ledger-provenance sensor (issue #1040 coverage campaign, D20).
 *
 * `ledger-provenance.test.ts` spawns `bin/agentic-workflow.ts` as a child
 * process (a child is not instrumented) and the in-process dispatch suite only
 * reaches the usage and refusal arms, so the whole recount walk — the flip
 * detection, the candidate ranking, the three carriers and the annotate writer
 * — stays unmeasured. This suite calls `run(argv)` in-process over throwaway
 * git repositories, with `process.stdout.write` / `process.stderr.write` /
 * `process.exit` / `process.exitCode` swapped for the call and restored in a
 * `finally` (an `exit` throws a sentinel the seam catches, exactly as the CLI
 * boundary does):
 *
 *   - the legacy ledger carrier: open rows, a proved `· fold <sha>` marker, a
 *     dangling marker, a cited-but-unverified marker, an unproven tick, a
 *     recovered row, and the `--check` / `--annotate` / `--json` outputs;
 *   - the collapsed unit-doc carrier: open rows in `## Findings`, folded lines
 *     in `## Log` proven / unproven / cited-unverified, `--annotate` refused;
 *   - the arity fault and the rejected-row reporting.
 */

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import { run } from "../src/runner/sensors/ledger-provenance.ts";

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "ledger-provenance-inprocess-"));
test.after(() => fs.rmSync(scratch, { recursive: true, force: true }));

const GIT_CONFIG = ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false"];
const LEDGER = "docs/review-findings.md";
const HEADER = "| id | file:line | axis | severity | class | route | folded |\n| --- | --- | --- | --- | --- | --- | --- |\n";

function git(cwd: string, ...args: string[]): string {
  return execFileSync("git", [...GIT_CONFIG, ...args], { cwd, encoding: "utf8" }).trim();
}

interface SeamResult {
  stdout: string;
  stderr: string;
  exit: number | null;
  exitCode: number;
}

function seam(argv: string[], cwd: string): SeamResult {
  const out: string[] = [];
  const err: string[] = [];
  const origOut = process.stdout.write;
  const origErr = process.stderr.write;
  const origExit = process.exit;
  const prevCode = process.exitCode;
  process.exitCode = 0;
  let exit: number | null = null;
  (process.stdout as unknown as { write: (c: unknown) => boolean }).write = (c: unknown) => { out.push(String(c)); return true; };
  (process.stderr as unknown as { write: (c: unknown) => boolean }).write = (c: unknown) => { err.push(String(c)); return true; };
  (process as unknown as { exit: (code?: number) => never }).exit = ((code?: number): never => {
    exit = code ?? 0;
    throw new Error("__EXIT__");
  }) as never;
  const prevCwd = process.cwd();
  process.chdir(cwd);
  try {
    run(argv);
  } catch (error) {
    if ((error as Error).message !== "__EXIT__") {
      // The seam may throw from the arity guard's inner process.exit — rethrow others.
      throw error;
    }
  } finally {
    process.chdir(prevCwd);
    (process.stdout as unknown as { write: (c: unknown) => boolean }).write = origOut;
    (process.stderr as unknown as { write: (c: unknown) => boolean }).write = origErr;
    (process as unknown as { exit: (code?: number) => never }).exit = origExit;
  }
  const exitCode = Number(process.exitCode ?? 0);
  process.exitCode = prevCode;
  return { stdout: out.join(""), stderr: err.join(""), exit, exitCode };
}

function repo(): { root: string; write: (rel: string, text: string) => void; commit: (message: string) => string } {
  const root = fs.mkdtempSync(path.join(scratch, "repo-"));
  git(root, "init", "-q", "-b", "main");
  const write = (rel: string, text: string): void => {
    const abs = path.join(root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, text);
  };
  const commit = (message: string): string => {
    git(root, "add", "-A", "--", ".");
    git(root, "commit", "-qm", message);
    return git(root, "rev-parse", "HEAD");
  };
  write("src/index.ts", "export const a = 1;\n");
  commit("seed");
  return { root, write, commit };
}

const row = (id: string, file: string, route: string, folded: string): string => `| ${id} | ${file} | code | high | fix-now | ${route} | ${folded} |\n`;

// ---------------------------------------------------------------------------
// legacy ledger carrier — the flip walk, the citations and the marker
// ---------------------------------------------------------------------------

test("ledger-provenance in-process: a folded row with a proving commit is proven-cited and CHECK PASS", () => {
  const r = repo();
  r.write(LEDGER, HEADER + row("F1", "src/index.ts:1", "fold into current unit", "no"));
  r.commit("open F1");
  r.write("src/index.ts", "export const a = 2;\n");
  r.write(LEDGER, HEADER + row("F1", "src/index.ts:1", "fold into current unit", "yes"));
  const fold = r.commit("fix(1): fold F1 — the repair");
  r.write(LEDGER, HEADER + row("F1", "src/index.ts:1", `fold into current unit · fold ${fold.slice(0, 7)}`, "yes"));
  r.commit("record the fold marker");
  const result = seam(["docs/review-findings.md", "--check"], r.root);
  assert.equal(result.exit, null, "the check arm sets exitCode, never process.exit");
  assert.equal(result.exitCode, 0);
  assert.match(result.stdout, /CHECK PASS: every folded row names a verified commit/u);
  const json = seam(["docs/review-findings.md", "--json"], r.root);
  const rows = JSON.parse(json.stdout) as Array<{ id: string; status: string; fold: string }>;
  assert.equal(rows[0].id, "F1");
  assert.equal(rows[0].status, "proven-cited");
  assert.equal(typeof rows[0].fold, "string");
});

test("ledger-provenance in-process: a tick with no commit behind it is unproven and --check exits 1", () => {
  const r = repo();
  r.write(LEDGER, HEADER + row("F1", "src/index.ts:1", "fold into current unit", "no"));
  r.commit("planning artifacts frozen");
  r.write(LEDGER, HEADER + row("F1", "src/index.ts:1", "fold into current unit", "yes"));
  r.commit("docs(99): ledger bookkeeping");
  const result = seam(["docs/review-findings.md", "--check"], r.root);
  assert.equal(result.exit, 1);
  assert.match(result.stdout, /CHECK FAIL: 1 row\(s\) need a repair, by cause:/u);
  assert.match(result.stdout, /unproven: F1/u);
  const json = seam(["docs/review-findings.md", "--json"], r.root);
  const rows = JSON.parse(json.stdout) as Array<{ id: string; status: string }>;
  assert.equal(rows.find((x) => x.id === "F1")?.status, "unproven");
});

test("ledger-provenance in-process: a marker citing a commit that does not exist is dangling", () => {
  const r = repo();
  r.write(LEDGER, HEADER + row("F1", "src/index.ts:1", "fold into current unit · fold deadbee", "yes"));
  r.commit("cite a phantom commit");
  const json = seam(["docs/review-findings.md", "--json"], r.root);
  const rows = JSON.parse(json.stdout) as Array<{ status: string; evidence: string }>;
  assert.equal(rows[0].status, "dangling");
  assert.match(rows[0].evidence, /resolves to no commit/u);
});

test("ledger-provenance in-process: a marker citing a reachable commit that folded another finding is cited-unverified", () => {
  const r = repo();
  // F1 is the ONLY row: the cited marker commit's subject names F2 (a finding the
  // row does not cite), so the marker resolves and is reachable but claims nothing.
  r.write(LEDGER, HEADER + row("F1", "src/index.ts:1", "fold into current unit", "no"));
  r.commit("planning artifacts frozen");
  r.write("src/index.ts", "export const a = 2;\n");
  r.write(LEDGER, HEADER + row("F1", "src/index.ts:1", "fold into current unit", "yes"));
  r.commit("docs(99): ledger bookkeeping");
  r.write("src/other.ts", "export const b = 1;\n");
  const other = r.commit("fix(77): fold F2 — a different finding");
  r.write(LEDGER, HEADER + row("F1", "src/index.ts:1", `fold into current unit · fold ${other.slice(0, 7)}`, "yes"));
  r.commit("docs(99): record the marker");
  const json = seam(["docs/review-findings.md", "--json"], r.root);
  const rows = JSON.parse(json.stdout) as Array<{ id: string; status: string; evidence: string }>;
  const f1 = rows.find((x) => x.id === "F1");
  assert.ok(f1 !== undefined);
  assert.equal(f1?.status, "cited-unverified");
  assert.match(String(f1?.evidence), /subject does not claim F1/u);
});

test("ledger-provenance in-process: a row the annotator re-opens with a REOPENED note is reported and rewritten", () => {
  const r = repo();
  r.write(LEDGER, HEADER + row("F1", "src/index.ts:1", "fold into current unit", "no"));
  r.commit("planning artifacts frozen");
  r.write(LEDGER, HEADER + row("F1", "src/index.ts:1", "fold into current unit", "yes"));
  r.commit("docs(99): ledger bookkeeping");
  const annotate = seam(["docs/review-findings.md", "--annotate"], r.root);
  assert.match(annotate.stdout, /annotated 1 row\(s\)/u);
  const text = fs.readFileSync(path.join(r.root, LEDGER), "utf8");
  assert.match(text, /REOPENED — provenance unproven/u);
  assert.match(text, /\| no \|/u, "the annotator re-opens the row to folded: no");
});

test("ledger-provenance in-process: a row the annotator re-opens with a REOPENED note is reported and rewritten", () => {
  const r = repo();
  r.write(LEDGER, HEADER + row("F1", "src/index.ts:1", "fold into current unit", "no"));
  r.commit("planning artifacts frozen");
  r.write(LEDGER, HEADER + row("F1", "src/index.ts:1", "fold into current unit", "yes"));
  r.commit("docs(99): ledger bookkeeping");
  const annotate = seam(["docs/review-findings.md", "--annotate"], r.root);
  assert.match(annotate.stdout, /annotated 1 row\(s\)/u);
  const text = fs.readFileSync(path.join(r.root, LEDGER), "utf8");
  assert.match(text, /REOPENED — provenance unproven/u);
  assert.match(text, /\| no \|/u, "the annotator re-opens the row to folded: no");
});

test("ledger-provenance in-process: --annotate writes the fold marker into the row that has a proven commit", () => {
  const r = repo();
  r.write(LEDGER, HEADER + row("F1", "src/index.ts:1", "fold into current unit", "no"));
  r.commit("planning artifacts frozen");
  r.write("src/index.ts", "export const a = 2;\n");
  r.write(LEDGER, HEADER + row("F1", "src/index.ts:1", "fold into current unit", "yes"));
  r.commit("fix(1): fold F1 — the repair");
  const annotate = seam(["docs/review-findings.md", "--annotate"], r.root);
  assert.match(annotate.stdout, /annotated 1 row\(s\)/u);
  const text = fs.readFileSync(path.join(r.root, LEDGER), "utf8");
  assert.match(text, /·\s*fold\s[0-9a-f]{7}/u);
});

test("ledger-provenance in-process: --annotate --check reports what it would annotate without writing", () => {
  const r = repo();
  r.write(LEDGER, HEADER + row("F1", "src/index.ts:1", "fold into current unit", "no"));
  r.commit("planning artifacts frozen");
  r.write("src/index.ts", "export const a = 2;\n");
  r.write(LEDGER, HEADER + row("F1", "src/index.ts:1", "fold into current unit", "yes"));
  r.commit("fix(1): fold F1 — the repair");
  const before = fs.readFileSync(path.join(r.root, LEDGER), "utf8");
  const annotate = seam(["docs/review-findings.md", "--annotate", "--check"], r.root);
  assert.match(annotate.stdout, /would annotate 1 row\(s\)/u);
  assert.equal(fs.readFileSync(path.join(r.root, LEDGER), "utf8"), before, "the check arm writes nothing");
});

test("ledger-provenance in-process: an arity-broken row is reported as unparsed, never silent", () => {
  const r = repo();
  r.write(LEDGER, HEADER + row("F1", "src/index.ts:1", "fold into current unit", "yes") + "| F2 | src/index.ts | too short |\n");
  r.commit("a schema-refused row beside a folded row");
  const json = seam(["docs/review-findings.md", "--json"], r.root);
  const rows = JSON.parse(json.stdout) as Array<{ id: string; status: string; evidence: string }>;
  const f2 = rows.find((x) => x.id === "F2");
  assert.equal(f2?.status, "unparsed");
  assert.match(String(f2?.evidence), /cells instead of the 7-column schema/u);
});

test("ledger-provenance in-process: a row whose commit names it in the message is recovered-by-message", () => {
  const r = repo();
  r.write(LEDGER, HEADER + row("F1", "src/index.ts:1", "fold into current unit", "no"));
  r.commit("planning artifacts frozen");
  r.write("src/index.ts", "export const a = 2;\n");
  r.write(LEDGER, HEADER + row("F1", "src/index.ts:1", "fold into current unit", "yes"));
  r.commit("fix(1): fold F1 — the repair");
  const json = seam(["docs/review-findings.md", "--json"], r.root);
  const rows = JSON.parse(json.stdout) as Array<{ status: string; fold: string; evidence: string }>;
  assert.ok(["recovered", "recovered-by-message"].includes(rows[0].status));
  assert.match(rows[0].evidence, /names F1/u);
});

test("ledger-provenance in-process: the printed report carries the bucket line for a mixed ledger", () => {
  const r = repo();
  r.write(LEDGER, HEADER + row("F1", "src/index.ts:1", "fold into current unit", "no") + row("F2", "src/index.ts:1", "fold into current unit", "no"));
  r.commit("planning artifacts frozen");
  r.write("src/index.ts", "export const a = 2;\n");
  r.write(LEDGER, HEADER + row("F1", "src/index.ts:1", "fold into current unit", "yes") + row("F2", "src/index.ts:1", "fold into current unit", "no"));
  r.commit("fix(1): fold F1 — the repair");
  const result = seam(["docs/review-findings.md"], r.root);
  assert.match(result.stdout, /^rows 2\s+\{/mu);
  assert.match(result.stdout, /"open":1/u);
});

// ---------------------------------------------------------------------------
// the collapsed unit-doc carrier
// ---------------------------------------------------------------------------

const UNIT_DOC = (logLine: string): string => `# Unit 77-toy

## Findings

| id | file:line | axis | severity | class | route |
| --- | --- | --- | --- | --- | --- |
| F1 | src/index.ts:1 | code | high | fix-now | the repair |

## Log

${logLine}
`;

test("ledger-provenance in-process: a unit-doc folded line naming a proving commit is proven-cited and CHECK PASS", () => {
  const r = repo();
  r.write("docs/features/77-toy/SPEC.md", "# Unit 77-toy\n\n## Findings\n\n| id | file:line | axis | severity | class | route |\n| --- | --- | --- | --- | --- | --- |\n| F1 | src/index.ts:1 | code | high | fix-now | repair |\n");
  r.commit("open the unit doc");
  r.write("src/index.ts", "export const a = 2;\n");
  const fold = r.commit("fix(77): fold F1 — the repair");
  r.write("docs/features/77-toy/SPEC.md", UNIT_DOC(`- **F1** — folded ${fold.slice(0, 7)} · F1 landed`));
  r.commit("record the folded line");
  const result = seam(["docs/features/77-toy/SPEC.md", "--check"], r.root);
  assert.equal(result.exitCode, 0);
  assert.match(result.stdout, /CHECK PASS: every folded line names a verified commit/u);
  const json = seam(["docs/features/77-toy/SPEC.md", "--json"], r.root);
  const record = JSON.parse(json.stdout) as { carrier: string; rows: Array<{ id: string; status: string }> };
  assert.equal(record.carrier, "unit-doc");
  assert.ok(record.rows.some((x) => x.id === "F1" && x.status === "proven-cited"));
});

test("ledger-provenance in-process: a unit-doc folded line with no commit token is unproven and CHECK FAIL", () => {
  const r = repo();
  r.write("docs/features/77-toy/SPEC.md", UNIT_DOC("- **F1** — folded, no commit named at all"));
  r.commit("a folded line with no commit");
  const result = seam(["docs/features/77-toy/SPEC.md", "--check"], r.root);
  assert.equal(result.exitCode, 1);
  assert.match(result.stdout, /CHECK FAIL: 1 folded line\(s\) lack a verified commit/u);
});

test("ledger-provenance in-process: --annotate on a collapsed unit doc is refused with exit 2", () => {
  const r = repo();
  r.write("docs/features/77-toy/SPEC.md", UNIT_DOC("- **F1** — folded, no commit named at all"));
  r.commit("a folded line with no commit");
  const result = seam(["docs/features/77-toy/SPEC.md", "--annotate"], r.root);
  assert.equal(result.exit, 2);
  assert.match(result.stderr, /REFUSED: docs\/features\/77-toy\/SPEC\.md is the collapsed carrier/u);
});

test("ledger-provenance in-process: a unit-doc folded line citing a reachable commit that folded another finding is cited-unverified", () => {
  const r = repo();
  r.write("docs/features/77-toy/SPEC.md", UNIT_DOC("- **F1** — folded"));
  r.commit("open");
  r.write("src/index.ts", "export const a = 2;\n");
  const fold = r.commit("fix(77): fold F2 — a different finding");
  r.write("docs/features/77-toy/SPEC.md", UNIT_DOC(`- **F1** — folded ${fold.slice(0, 7)} · the repair landed`));
  r.commit("record the folded line naming a commit that folded something else");
  const json = seam(["docs/features/77-toy/SPEC.md", "--json"], r.root);
  const record = JSON.parse(json.stdout) as { rows: Array<{ id: string; status: string }> };
  assert.ok(record.rows.some((x) => x.status === "cited-unverified"));
});




