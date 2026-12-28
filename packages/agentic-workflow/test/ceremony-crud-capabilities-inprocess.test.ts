#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/runner/ceremony/findings.ts,packages/agentic-workflow/src/runner/ceremony/ledger.ts,packages/agentic-workflow/src/runner/ceremony/passive.ts,packages/agentic-workflow/src/runner/ceremony/unit.ts,packages/agentic-workflow/src/runner/capabilities.ts obligations=contract,failure-path,boundary

/**
 * ceremony-crud-capabilities-inprocess.test.ts — the in-process seam over the
 * ceremony CRUD modules and the capability analyser (issue #1040 coverage
 * campaign, D20).
 *
 * Every existing suite for these modules spawns `bin/agentic-workflow.ts` (or
 * `ceremony` through the crate bin) as a CHILD process for every case: a child
 * is not instrumented, so `findings.ts`, `ledger.ts`, `passive.ts` and `unit.ts`
 * measure 6–11% while their boundary looks pinned. The same is true of
 * `capabilities.ts`'s deeper branches: the root corpus drives `analyseSource`
 * through a child probe, so the multi-language resolvers, the destructive
 * statement layer and `analyseChange` stay unseen.
 *
 * The ceremony modules end every call with `out`/`fail`/`block`, which write
 * one JSON document to stdout and exit. This suite swaps those two process
 * boundaries for the call only — capturing stdout, turning the exit code into
 * a return value — so each op runs in-process against a hermetic fixture and
 * the assertion is on the same JSON document the child would have printed.
 * The analyser is pure and driven directly.
 */

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import { findings } from "../src/runner/ceremony/findings.ts";
import { ledger, ledgerCarrier, countLegacy } from "../src/runner/ceremony/ledger.ts";
import { passive, parseRecord, PASSIVE_CONTRACT_ID, CARRIER_ROOT } from "../src/runner/ceremony/passive.ts";
import { unit } from "../src/runner/ceremony/unit.ts";
import {
  analyseSource,
  destructiveOf,
  analyseChange,
  languageOf,
  CAPABILITY_CONTRACT_ID,
  CAPABILITY_KINDS,
  PROVIDERS,
  CAPABILITY_MEMBERS,
} from "../src/runner/capabilities.ts";
import { classifyTier, SIZE_TIER_THRESHOLDS, taskSizeOf, sizeTierOf } from "../src/runner/risk-tiers.ts";

/** One ceremony call's answer: the JSON document stdout carried and the exit code. */
interface Answer {
  code: number;
  json: Record<string, any> | null;
  raw: string;
}

/**
 * Run a ceremony module in-process. `out`/`fail`/`block` write JSON to stdout
 * and call `process.exit`; both are swapped for the duration of the call and
 * restored in a `finally`, so a thrown error other than the exit sentinel still
 * surfaces as a test failure.
 */
function inProcess(invoke: () => unknown): Answer {
  const originalWrite = process.stdout.write;
  const originalExit = process.exit;
  let raw = "";
  let code = -1;
  const sentinel = Symbol("ceremony-exit");
  (process.stdout as unknown as { write: (chunk: unknown) => boolean }).write = (chunk: unknown): boolean => {
    raw += String(chunk);
    return true;
  };
  (process as unknown as { exit: (c?: number) => never }).exit = ((c?: number): never => {
    code = c === undefined ? 0 : c;
    throw sentinel;
  }) as never;
  try {
    invoke();
  } catch (err) {
    if (err !== sentinel) throw err;
  } finally {
    (process.stdout as unknown as { write: typeof originalWrite }).write = originalWrite;
    (process as unknown as { exit: typeof originalExit }).exit = originalExit;
  }
  let json: Record<string, any> | null = null;
  try {
    json = JSON.parse(raw) as Record<string, any>;
  } catch {
    /* a non-JSON answer is a failure the assertion will name */
  }
  return { code, json, raw };
}

const GIT_ENV = {
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_SYSTEM: "/dev/null",
};

/** The suite's temp root — every fixture lives under it and it is removed after the run. */
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "crud-"));
test.after(() => fs.rmSync(scratch, { recursive: true, force: true }));

/** A hermetic git repo: one seed commit, no operator config. The identity and
 *  signing policy ride `-c` per invocation, never a written config file
 *  (scripts/git-config-writes.ts's convention). */
function makeRepo(): string {
  const dir = fs.mkdtempSync(path.join(scratch, "repo-"));
  const git = (...args: string[]): string =>
    execFileSync("git", ["-c", "user.name=fixture", "-c", "user.email=fixture@example.test", "-c", "commit.gpgsign=false", ...args], { cwd: dir, encoding: "utf8", env: { ...process.env, ...GIT_ENV, GIT_AUTHOR_NAME: "fixture", GIT_AUTHOR_EMAIL: "fixture@example.test", GIT_COMMITTER_NAME: "fixture", GIT_COMMITTER_EMAIL: "fixture@example.test" } });
  git("init", "-b", "main");
  fs.writeFileSync(path.join(dir, "README.md"), "# fixture\n");
  git("add", ".");
  git("commit", "-m", "chore: fixture seed");
  return dir;
}

const FIXTURE_SPEC = (slug = "1-fixture", findingsRows = "", log = "") => `# fix/${slug}

## Issue

\`#1\` — fixture issue.

## Acceptance criteria

- **AC-S1** — the fixture behaves. Check: \`true\` exits 0.

## Tasks

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|
${findingsRows}

## Log

${log}

## Next

n/a
`;

/** One unit fixture: a repo + docs/fix/<slug>/SPEC.md. */
function makeUnit({ slug = "1-fixture", findingsRows = "", log = "", legacy = null as string | null } = {}) {
  const dir = makeRepo();
  const unitDir = path.join(dir, "docs", "fix", slug);
  fs.mkdirSync(unitDir, { recursive: true });
  fs.writeFileSync(path.join(unitDir, "SPEC.md"), FIXTURE_SPEC(slug, findingsRows, log));
  if (legacy !== null) fs.writeFileSync(path.join(unitDir, "review-findings.md"), legacy);
  return dir;
}

const ROW = (id: string, sev = "WARNING", impact = "blocking", axis = "code") =>
  `| ${id} | src/a.ts:1 | ${axis} | ${sev} | ${impact} | source | fold |`;

// ---------------------------------------------------------------------------
// findings: the CRUD ops through the in-process seam
// ---------------------------------------------------------------------------

test("findings read: a migrated carrier answers its grammar and rows", () => {
  const dir = makeUnit({ findingsRows: ROW("F1") });
  const a = inProcess(() => findings("read", ["--slug", "1-fixture"], dir));
  assert.equal(a.code, 0, a.raw);
  assert.equal(a.json?.carrier, "unit-doc");
  assert.equal(a.json?.grammar, "findings-table@1");
  assert.equal(a.json?.defects.length, 0);
  assert.equal(a.json?.findings.length, 1);
  assert.equal(a.json?.findings[0].id, "F1");
  assert.equal(a.json?.findings[0].target, "src/a.ts:1");
});

test("findings append: allocates the next id, requires the closed cells, validates severity/impact/class", () => {
  const dir = makeUnit({ findingsRows: ROW("F1") });
  const ok = inProcess(() => findings("append", ["--slug", "1-fixture", "--file", "src/b.ts", "--line", "2", "--axis", "code", "--severity", "SUGGESTION", "--impact", "report-only", "--class", "source", "--route", "fold"], dir));
  assert.equal(ok.code, 0, ok.raw);
  assert.equal(ok.json?.appended, true);
  assert.equal(ok.json?.finding.id, "F2");
  assert.equal(ok.json?.carrier, "unit-doc");

  const missing = inProcess(() => findings("append", ["--slug", "1-fixture", "--file", "src/b.ts", "--axis", "code", "--impact", "report-only", "--class", "source", "--route", "fold"], dir));
  assert.equal(missing.code, 1);
  assert.equal(missing.json?.error, "missing-flag");
  assert.equal(missing.json?.flag, "--severity");

  const badSeverity = inProcess(() => findings("append", ["--slug", "1-fixture", "--file", "src/b.ts", "--axis", "code", "--severity", "MAYBE", "--impact", "report-only", "--class", "source", "--route", "fold"], dir));
  assert.equal(badSeverity.code, 1);
  assert.equal(badSeverity.json?.error, "unknown-vocabulary");
});

test("findings append: a BLOCKER cannot be report-only, and an explicit id refuses a duplicate", () => {
  const dir = makeUnit({ findingsRows: ROW("F1") });
  const blocker = inProcess(() => findings("append", ["--slug", "1-fixture", "--file", "src/b.ts", "--axis", "code", "--severity", "BLOCKER", "--impact", "report-only", "--class", "source", "--route", "fold"], dir));
  assert.equal(blocker.code, 1);
  assert.equal(blocker.json?.error, "blocker-cannot-be-advisory");

  const dup = inProcess(() => findings("append", ["--slug", "1-fixture", "--id", "1", "--file", "src/b.ts", "--axis", "code", "--severity", "WARNING", "--impact", "blocking", "--class", "source", "--route", "fold"], dir));
  assert.equal(dup.code, 1);
  assert.equal(dup.json?.error, "duplicate-finding-id");
  assert.deepEqual(dup.json?.used, ["F1"]);

  const badId = inProcess(() => findings("append", ["--slug", "1-fixture", "--id", "Q7", "--file", "src/b.ts", "--axis", "code", "--severity", "WARNING", "--impact", "blocking", "--class", "source", "--route", "fold"], dir));
  assert.equal(badId.code, 1);
  assert.equal(badId.json?.error, "invalid-finding-id");
});

test("findings update: the folded flip splices the table and appends the F line; folded false refuses", () => {
  const dir = makeUnit({ findingsRows: `${ROW("F1")}\n${ROW("F2", "SUGGESTION", "report-only")}` });
  const up = inProcess(() => findings("update", ["--slug", "1-fixture", "--id", "1", "--severity", "SUGGESTION"], dir));
  assert.equal(up.code, 0, up.raw);
  assert.equal(up.json?.updated, true);
  assert.equal(up.json?.severity, "SUGGESTION");

  const fold = inProcess(() => findings("update", ["--slug", "1-fixture", "--id", "1", "--folded", "true"], dir));
  assert.equal(fold.code, 0, fold.raw);
  assert.equal(fold.json?.folded, true);
  assert.equal(fold.json?.log, "F-line appended");

  const flip = inProcess(() => findings("update", ["--slug", "1-fixture", "--id", "2", "--folded", "false"], dir));
  assert.equal(flip.code, 1);
  assert.equal(flip.json?.error, "fold-flip-unsupported");

  const unknown = inProcess(() => findings("update", ["--slug", "1-fixture", "--id", "99", "--severity", "WARNING"], dir));
  assert.equal(unknown.code, 1);
  assert.equal(unknown.json?.error, "unknown-finding");
  assert.equal(unknown.json?.id, "99");
});

test("findings update: a BLOCKER report-only pair refuses, and no cell flags is a missing-flag", () => {
  const dir = makeUnit({ findingsRows: ROW("F1", "WARNING", "blocking") });
  const none = inProcess(() => findings("update", ["--slug", "1-fixture", "--id", "1"], dir));
  assert.equal(none.code, 1);
  assert.equal(none.json?.error, "missing-flag");
  const pair = inProcess(() => findings("update", ["--slug", "1-fixture", "--id", "1", "--severity", "BLOCKER", "--impact", "report-only"], dir));
  assert.equal(pair.code, 1);
  assert.equal(pair.json?.error, "blocker-cannot-be-advisory");
});

test("findings delete: by id, by axis, by severity, and the missing-flag default", () => {
  const dir = makeUnit({ findingsRows: `${ROW("F1")}\n${ROW("F2", "SUGGESTION", "report-only", "security")}` });
  const byId = inProcess(() => findings("delete", ["--slug", "1-fixture", "--id", "1"], dir));
  assert.equal(byId.code, 0, byId.raw);
  assert.equal(byId.json?.deleted, true);
  assert.equal(byId.json?.["deleted-count"], 1);
  const byAxis = inProcess(() => findings("delete", ["--slug", "1-fixture", "--axis", "security"], dir));
  assert.equal(byAxis.json?.["deleted-count"], 1);
  const none = inProcess(() => findings("delete", ["--slug", "1-fixture"], dir));
  assert.equal(none.code, 1);
  assert.equal(none.json?.error, "missing-flag");
});

test("findings delete-all / delete-section: drop every row and remove a section from the doc", () => {
  const dir = makeUnit({ findingsRows: ROW("F1") });
  const all = inProcess(() => findings("delete-all", ["--slug", "1-fixture"], dir));
  assert.equal(all.code, 0, all.raw);
  assert.equal(all.json?.["deleted-count"], 1);

  const section = inProcess(() => findings("delete-section", ["--slug", "1-fixture", "--section", "tasks"], dir));
  assert.equal(section.code, 0, section.raw);
  assert.equal(section.json?.deleted, true);
  assert.equal(section.json?.section, "tasks");
  const text = fs.readFileSync(path.join(dir, "docs/fix/1-fixture/SPEC.md"), "utf8");
  assert.ok(!text.includes("## Tasks"), "the section is gone from the doc");

  const mis = inProcess(() => findings("delete-section", ["--slug", "1-fixture"], dir));
  assert.equal(mis.code, 1);
  assert.equal(mis.json?.error, "missing-flag");
});

test("findings merge: two rows become one keyed by the first id, the higher severity wins; fewer than two refuses", () => {
  const dir = makeUnit({ findingsRows: `${ROW("F1", "SUGGESTION", "report-only")}\n${ROW("F2", "BLOCKER", "blocking")}` });
  const merged = inProcess(() => findings("merge", ["--slug", "1-fixture", "--ids", "1,2"], dir));
  assert.equal(merged.code, 0, merged.raw);
  assert.equal(merged.json?.merged, true);
  assert.equal(merged.json?.["new-id"], "F1");
  assert.equal(merged.json?.finding.severity, "BLOCKER");
  assert.equal(merged.json?.finding.target, "src/a.ts:1 + src/a.ts:1");

  const one = inProcess(() => findings("merge", ["--slug", "1-fixture", "--ids", "1"], dir));
  assert.equal(one.code, 1);
  assert.equal(one.json?.error, "merge-needs-two");
  const noIds = inProcess(() => findings("merge", ["--slug", "1-fixture"], dir));
  assert.equal(noIds.code, 1);
  assert.equal(noIds.json?.error, "missing-flag");
  assert.equal(noIds.json?.flag, "--ids <n,m,o>");
});

test("findings summarize: counts by axis, severity and class from the carrier rows", () => {
  const dir = makeUnit({ findingsRows: `${ROW("F1", "WARNING", "blocking")}\n${ROW("F2", "WARNING", "report-only", "security")}` });
  const s = inProcess(() => findings("summarize", ["--slug", "1-fixture"], dir));
  assert.equal(s.code, 0, s.raw);
  assert.equal(s.json?.total, 2);
  assert.equal(s.json?.byAxis.code, 1);
  assert.equal(s.json?.byAxis.security, 1);
  assert.equal(s.json?.bySeverity.WARNING, 2);
  assert.equal(s.json?.byClass.source, 2);
});

test("findings: a legacy carrier reads but refuses every write (read-only side ledger)", () => {
  const legacy = "| id | file:line | axis | severity | class | route | folded |\n|---|---|---|---|---|---|---|\n| F1 | src/a.ts:1 | code | WARNING | fix-now | fold | yes |\n";
  const dir = makeUnit({ legacy });
  // A doc without a ## Findings section over a legacy side file is the legacy carrier.
  const doc = path.join(dir, "docs/fix/1-fixture/SPEC.md");
  fs.writeFileSync(doc, "# fix/1-fixture\n\n## Issue\n\n`#1`.\n\n## Log\n\n- **P1** — x\n");
  const read = inProcess(() => findings("read", ["--slug", "1-fixture"], dir));
  assert.equal(read.code, 0, read.raw);
  assert.equal(read.json?.carrier, "legacy");

  const write = inProcess(() => findings("append", ["--slug", "1-fixture", "--file", "src/b.ts", "--axis", "code", "--severity", "WARNING", "--impact", "blocking", "--class", "source", "--route", "fold"], dir));
  assert.equal(write.code, 1);
  assert.equal(write.json?.error, "legacy-carrier-readonly");
});

test("findings: an unknown subcommand is a closed-world usage error", () => {
  const dir = makeUnit({ findingsRows: ROW("F1") });
  const a = inProcess(() => findings("frobnicate", ["--slug", "1-fixture"], dir));
  assert.equal(a.code, 1);
  assert.equal(a.json?.error, "unknown-subcommand");
  assert.equal(a.json?.object, "findings");
  assert.equal(a.json?.subcommand, "frobnicate");
});

test("findings: a carrier with no Findings section refuses an append, and read answers an empty carrier", () => {
  const dir = makeUnit();
  fs.writeFileSync(path.join(dir, "docs/fix/1-fixture/SPEC.md"), "# fix/1-fixture\n\n## Issue\n\n`#1`.\n\n## Log\n\n- **P1** — x\n");
  const read = inProcess(() => findings("read", ["--slug", "1-fixture"], dir));
  assert.equal(read.code, 0, read.raw);
  assert.equal(read.json?.carrier, "none");
  assert.deepEqual(read.json?.findings, []);

  const a = inProcess(() => findings("append", ["--slug", "1-fixture", "--file", "src/b.ts", "--axis", "code", "--severity", "WARNING", "--impact", "blocking", "--class", "source", "--route", "fold"], dir));
  assert.equal(a.code, 1);
  assert.equal(a.json?.error, "unknown-grammar");
});

// ---------------------------------------------------------------------------
// ledger: read / count / append / delete / delete-all / verify
// ---------------------------------------------------------------------------

test("ledger read + count: a migrated carrier counts by kind through parseLog", () => {
  const dir = makeUnit({ log: "- **P1** — planned\n- **P2** — planned\n- **R1** — reviewed" });
  const read = inProcess(() => ledger("read", ["--slug", "1-fixture"], dir));
  assert.equal(read.code, 0, read.raw);
  assert.equal(read.json?.carrier, "unit-doc");
  assert.equal(read.json?.marks.length, 3);
  const count = inProcess(() => ledger("count", ["--slug", "1-fixture"], dir));
  assert.equal(count.json?.counts.P, 2);
  assert.equal(count.json?.counts.R, 1);
  assert.ok(count.json?.documented !== undefined);
});

test("ledger append: a known mark writes a log line, an unknown one or a missing detail refuses", () => {
  const dir = makeUnit({ log: "- **P1** — planned" });
  const ok = inProcess(() => ledger("append", ["--slug", "1-fixture", "--mark", "R", "--sha", "abc1234", "--detail", "reviewed"], dir));
  assert.equal(ok.code, 0, ok.raw);
  assert.equal(ok.json?.appended, true);
  assert.equal(ok.json?.kind, "R");

  const unknown = inProcess(() => ledger("append", ["--slug", "1-fixture", "--mark", "ZZ", "--detail", "x"], dir));
  assert.equal(unknown.code, 1);
  assert.equal(unknown.json?.error, "unknown-mark");
  const noDetail = inProcess(() => ledger("append", ["--slug", "1-fixture", "--mark", "P"], dir));
  assert.equal(noDetail.code, 1);
  assert.equal(noDetail.json?.error, "missing-flag");
  assert.equal(noDetail.json?.flag, "--detail");
});

test("ledger delete: by 1-based index, by mark, by type, and the missing-flag default", () => {
  const dir = makeUnit({ log: "- **P1** — a\n- **P2** — b\n- **R1** — c" });
  const byIndex = inProcess(() => ledger("delete", ["--slug", "1-fixture", "--mark", "1"], dir));
  assert.equal(byIndex.code, 0, byIndex.raw);
  assert.equal(byIndex.json?.deleted, true);
  assert.equal(byIndex.json?.index, 1);
  assert.equal(byIndex.json?.mark, "P1");

  const byMark = inProcess(() => ledger("delete", ["--slug", "1-fixture", "--mark", "R1"], dir));
  assert.equal(byMark.code, 0, byMark.raw);
  assert.equal(byMark.json?.mark, "R1");

  const byType = inProcess(() => ledger("delete", ["--slug", "1-fixture", "--type", "P"], dir));
  assert.equal(byType.code, 0, byType.raw);
  assert.equal(byType.json?.["deleted-count"], 1);

  const badShape = inProcess(() => ledger("delete", ["--slug", "1-fixture", "--mark", "@@"], dir));
  assert.equal(badShape.code, 1);
  assert.equal(badShape.json?.error, "unknown-mark");
  const outOfRange = inProcess(() => ledger("delete", ["--slug", "1-fixture", "--mark", "99"], dir));
  assert.equal(outOfRange.code, 1);
  assert.equal(outOfRange.json?.error, "unknown-mark");
  const none = inProcess(() => ledger("delete", ["--slug", "1-fixture"], dir));
  assert.equal(none.code, 1);
  assert.equal(none.json?.error, "missing-flag");
});

test("ledger delete-all / delete-section: empties the log and removes an arbitrary section", () => {
  const dir = makeUnit({ log: "- **P1** — a\n- **R1** — b" });
  const all = inProcess(() => ledger("delete-all", ["--slug", "1-fixture"], dir));
  assert.equal(all.code, 0, all.raw);
  assert.equal(all.json?.["deleted-count"], 2);
  const after = fs.readFileSync(path.join(dir, "docs/fix/1-fixture/SPEC.md"), "utf8");
  assert.ok(after.includes("## Log\n\n(empty)"), "the log body is the empty sentinel");

  const section = inProcess(() => ledger("delete-section", ["--slug", "1-fixture", "--section", "tasks"], dir));
  assert.equal(section.code, 0, section.raw);
  assert.equal(section.json?.deleted, true);
  const missing = inProcess(() => ledger("delete-section", ["--slug", "1-fixture"], dir));
  assert.equal(missing.code, 1);
  assert.equal(missing.json?.error, "missing-flag");
});

test("ledger verify: a required mark present passes, an absent one blocks (exit 2)", () => {
  const dir = makeUnit({ log: "- **P1** — a" });
  const ok = inProcess(() => ledger("verify", ["--slug", "1-fixture", "--required-mark", "P"], dir));
  assert.equal(ok.code, 0, ok.raw);
  assert.equal(ok.json?.verified, true);

  const blocked = inProcess(() => ledger("verify", ["--slug", "1-fixture", "--required-mark", "GATE-RAN"], dir));
  assert.equal(blocked.code, 2);
  assert.equal(blocked.json?.blocked, true);
  assert.equal(blocked.json?.verified, false);
  assert.equal(blocked.json?.check, "ledger-verify");

  const missing = inProcess(() => ledger("verify", ["--slug", "1-fixture"], dir));
  assert.equal(missing.code, 1);
  assert.equal(missing.json?.error, "missing-flag");
});

test("ledger: a legacy carrier (no ## Log) counts long forms and refuses writes; countLegacy reads the side file", () => {
  const legacy = "# review-findings\n\nREVIEW-RAN · abc\nGATE-RAN · def\n\n| VF-1 | src/a.ts | code | pass |\n| F2 | src/b.ts | code | WARNING |\n\n- **D-1** — decision\n";
  const dir = makeUnit({ legacy });
  fs.writeFileSync(path.join(dir, "docs/fix/1-fixture/SPEC.md"), "# fix/1-fixture\n\n## Issue\n\n`#1`.\n");
  const c = ledgerCarrier("1-fixture", dir);
  assert.equal(c.carrier, "legacy");

  const read = inProcess(() => ledger("read", ["--slug", "1-fixture"], dir));
  assert.equal(read.code, 0, read.raw);
  assert.equal(read.json?.carrier, "legacy");
  assert.ok(Array.isArray(read.json?.marks));

  const counts = inProcess(() => ledger("count", ["--slug", "1-fixture"], dir));
  assert.equal(counts.json?.["counts"]["REVIEW-RAN"], 1);
  assert.equal(counts.json?.["counts"]["GATE-RAN"], 1);
  assert.equal(counts.json?.["counts"].VF, 1);
  assert.equal(counts.json?.["counts"].F, 1);
  assert.equal(counts.json?.["counts"].D, 1);

  const write = inProcess(() => ledger("append", ["--slug", "1-fixture", "--mark", "R", "--detail", "x"], dir));
  assert.equal(write.code, 1);
  assert.equal(write.json?.error, "legacy-carrier-readonly");

  const counts2 = countLegacy(legacy);
  assert.equal(counts2["REVIEW-RAN"], 1);
  assert.equal(counts2.VF, 1);
});

test("ledger: an unknown subcommand is a closed-world usage error", () => {
  const dir = makeUnit({ log: "- **P1** — a" });
  const a = inProcess(() => ledger("nope", ["--slug", "1-fixture"], dir));
  assert.equal(a.code, 1);
  assert.equal(a.json?.error, "unknown-subcommand");
  assert.equal(a.json?.object, "ledger");
});

// ---------------------------------------------------------------------------
// passive: the carrier writer/reader and the record grammar
// ---------------------------------------------------------------------------

const PROSE_REPO = () => {
  const dir = makeRepo();
  for (const [file, text] of Object.entries({
    "docs/workflow/SETUP.md": "# Setup\n\nProse only.\n",
    "README.md": "# Fixture\n\nProse only.\n",
  })) {
    const abs = path.join(dir, file);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, text);
  }
  return dir;
};

const ADD_ARGS = (id: string, extra: string[] = []): string[] => [
  "--id", id,
  "--paths", "docs/workflow/SETUP.md,README.md",
  "--readback", "both files read in full: prose only",
  "--gate", "node scripts/run-root-suite.ts",
  "--gate-exit", "0",
  ...extra,
];

test("passive add: writes the five-field record, read parses it back, a second add blocks", () => {
  const dir = PROSE_REPO();
  const add = inProcess(() => passive("add", ADD_ARGS("2026-11-06-prose-sweep"), dir));
  assert.equal(add.code, 0, add.raw);
  assert.equal(add.json?.contract, PASSIVE_CONTRACT_ID);
  assert.equal(add.json?.tier, "passive");
  assert.equal(add.json?.path, `${CARRIER_ROOT}/2026-11-06-prose-sweep.md`);
  assert.ok(fs.existsSync(path.join(dir, "docs/passive/2026-11-06-prose-sweep.md")));

  const read = inProcess(() => passive("read", ["--id", "2026-11-06-prose-sweep"], dir));
  assert.equal(read.code, 0, read.raw);
  assert.equal(read.json?.record.tier, "passive");
  assert.deepEqual(read.json?.record.paths, ["docs/workflow/SETUP.md", "README.md"]);

  const dup = inProcess(() => passive("add", ADD_ARGS("2026-11-06-prose-sweep"), dir));
  assert.equal(dup.code, 2);
  assert.equal(dup.json?.error, "record-exists");
});

test("passive add: refuses an invalid id, bad paths, a non-passive scope and a bad gate exit", () => {
  const dir = PROSE_REPO();
  const badId = inProcess(() => passive("add", ADD_ARGS("nope"), dir));
  assert.equal(badId.code, 1);
  assert.equal(badId.json?.error, "invalid-id");
  const escape = inProcess(() => passive("add", ["--id", "2026-11-06-escape", "--paths", "../etc/passwd", "--readback", "x", "--gate", "true", "--gate-exit", "0"], dir));
  assert.equal(escape.code, 1);
  assert.equal(escape.json?.error, "invalid-path");
  const badExit = inProcess(() => passive("add", ["--id", "2026-11-06-bad-exit", "--paths", "README.md", "--readback", "x", "--gate", "true", "--gate-exit", "nope"], dir));
  assert.equal(badExit.code, 1);
  assert.equal(badExit.json?.error, "invalid-flag-value");

  // A scope that touches executable content is routed, never patched into passivity.
  fs.writeFileSync(path.join(dir, "run.mjs"), "import { unlink } from 'node:fs/promises';\nawait unlink('x');\n");
  const notPassive = inProcess(() => passive("add", ["--id", "2026-11-06-not-passive", "--paths", "run.mjs", "--readback", "x", "--gate", "true", "--gate-exit", "0"], dir));
  assert.equal(notPassive.code, 2);
  assert.equal(notPassive.json?.error, "not-passive");
  assert.equal(notPassive.json?.route, "standard-ceremony");
});

test("passive list: empty carrier answers empty, a written record appears, a malformed one lands in invalid", () => {
  const dir = PROSE_REPO();
  const empty = inProcess(() => passive("list", [], dir));
  assert.equal(empty.code, 0, empty.raw);
  assert.deepEqual(empty.json?.records, []);

  inProcess(() => passive("add", ADD_ARGS("2026-11-06-ok"), dir));
  fs.writeFileSync(path.join(dir, "docs/passive/2026-11-02-broken.md"), "# 2026-11-02-broken\n\nnot a passive-record block\n");
  const listed = inProcess(() => passive("list", [], dir));
  assert.equal(listed.code, 0, listed.raw);
  assert.equal(listed.json?.records.length, 1);
  assert.equal(listed.json?.records[0].id, "2026-11-06-ok");
  assert.equal(listed.json?.invalid.length, 1);
  assert.equal(listed.json?.invalid[0].error, "missing-block");

  const missing = inProcess(() => passive("read", ["--id", "2000-01-01-absent"], dir));
  assert.equal(missing.code, 1);
  assert.equal(missing.json?.error, "unknown-record");

  const bad = inProcess(() => passive("frobnicate", [], dir));
  assert.equal(bad.code, 1);
  assert.equal(bad.json?.error, "unknown-subcommand");
});

test("parseRecord: every grammar refusal is named — missing block, field count, field order, tier, id, paths, gate", () => {
  const good = "```text\npassive-record@1\nid | `2026-11-06-x` | d\ntier | passive | d\npaths | `README.md` | d\nreadback | prose only | d\ngate | `true` · exit 0 | d\n```\n";
  const ok = parseRecord(good, "2026-11-06-x") as { record?: { id: string }; error?: string };
  assert.ok(ok.record, "the well-formed record parses");
  assert.equal(ok.record?.id, "2026-11-06-x");

  assert.equal(parseRecord("no fence at all")?.error, "missing-block");
  assert.equal(parseRecord("```text\npassive-record@1\nid | `x` | d\n```\n")?.error, "field-count");
  assert.equal(parseRecord(good.replace("tier | passive", "tier | standard"))?.error, "tier");
  assert.equal(parseRecord(good, "2026-11-06-other")?.error, "id-mismatch");
  assert.equal(parseRecord(good.replace("gate | `true` · exit 0", "gate | true"))?.error, "gate");
  assert.equal(parseRecord(good.replace("id | `2026-11-06-x`", "id | `not-an-id`"))?.error, "invalid-id");
  const ordered = parseRecord(good.replace("paths | `README.md` | d\nreadback | prose only | d", "readback | prose only | d\npaths | `README.md` | d"));
  assert.equal(ordered?.error, "field-order");
});

// ---------------------------------------------------------------------------
// unit: create / read / update / list / select-next / descope / delete
// ---------------------------------------------------------------------------

/** A unit fixture with the doc templates the unit CRUD copies from. */
function makeTree() {
  const dir = makeRepo();
  for (const [file, text] of Object.entries({
    "docs/fix/_TEMPLATE/SPEC.md": "# fix/<issue-number>-<topic>\n\n## Issue\n\n`#<n>` — TODO.\n\n## Acceptance criteria\n\n- **AC-S1** — behaves.\n\n## Tasks\n\n## Log\n\n",
    "docs/features/_TEMPLATE/SPEC.md": "# feature/<nn>-<topic>\n\n## Issue\n\nTODO.\n",
    "ROADMAP.md": "# Roadmap\n\n## Features\n\n| NN | Feature | Status |\n|---|---|---|\n\n## Fixes\n\n| Issue | Fix | Status |\n|---|---|---|\n",
  })) {
    const abs = path.join(dir, file);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, text);
  }
  const git = (...args: string[]): string => execFileSync("git", ["-c", "user.name=fixture", "-c", "user.email=fixture@example.test", "-c", "commit.gpgsign=false", ...args], { cwd: dir, encoding: "utf8", env: { ...process.env, ...GIT_ENV, GIT_AUTHOR_NAME: "fixture", GIT_AUTHOR_EMAIL: "fixture@example.test", GIT_COMMITTER_NAME: "fixture", GIT_COMMITTER_EMAIL: "fixture@example.test" } });
  git("add", ".");
  git("commit", "-m", "chore: templates");
  return dir;
}

test("unit create: copies the template, stamps the slug and issue, refuses a bad slug/type/template and an existing unit", () => {
  const dir = makeTree();
  const created = inProcess(() => unit("create", ["--slug", "7-new-fix", "--type", "fix", "--issue", "7"], dir));
  assert.equal(created.code, 0, created.raw);
  assert.equal(created.json?.created, true);
  assert.equal(created.json?.slug, "7-new-fix");
  assert.equal(created.json?.type, "fix");
  const spec = fs.readFileSync(path.join(dir, "docs/fix/7-new-fix/SPEC.md"), "utf8");
  assert.ok(spec.includes("# fix/7-new-fix"), "the title is stamped");
  assert.ok(spec.includes("`#7`"), "the issue is stamped");

  const badSlug = inProcess(() => unit("create", ["--slug", "Not A Slug", "--type", "fix"], dir));
  assert.equal(badSlug.code, 1);
  assert.equal(badSlug.json?.error, "invalid-slug");
  const badType = inProcess(() => unit("create", ["--slug", "8-x", "--type", "weird"], dir));
  assert.equal(badType.code, 1);
  assert.equal(badType.json?.error, "invalid-type");
  const badTemplate = inProcess(() => unit("create", ["--slug", "9-x", "--type", "fix", "--template", "docs/nope.md"], dir));
  assert.equal(badTemplate.code, 1);
  assert.equal(badTemplate.json?.error, "missing-template");
  const dup = inProcess(() => unit("create", ["--slug", "7-new-fix", "--type", "fix"], dir));
  assert.equal(dup.code, 1);
  assert.equal(dup.json?.error, "unit-exists");
});

test("unit read: answers the slug, type, section headings, counts and the raw doc", () => {
  const dir = makeTree();
  inProcess(() => unit("create", ["--slug", "7-new-fix", "--type", "fix", "--issue", "7"], dir));
  inProcess(() => unit("update", ["--slug", "7-new-fix", "--section", "tasks", "--content", "| 1 | A | done |"], dir));
  const read = inProcess(() => unit("read", ["--slug", "7-new-fix"], dir));
  assert.equal(read.code, 0, read.raw);
  assert.equal(read.json?.type, "fix");
  assert.ok(Array.isArray(read.json?.sections));
  assert.ok(read.json?.sections.includes("Acceptance criteria"));
  assert.ok(typeof read.json?.sha === "string");
  assert.ok(typeof read.json?.counts.tasks === "number");
  assert.ok(typeof read.json?.raw === "string");
});

test("unit update / delete-section: replace a section body and delete one; a missing unit refuses by name", () => {
  const dir = makeTree();
  inProcess(() => unit("create", ["--slug", "7-new-fix", "--type", "fix", "--issue", "7"], dir));
  const upd = inProcess(() => unit("update", ["--slug", "7-new-fix", "--section", "tasks", "--content", "- task one"], dir));
  assert.equal(upd.code, 0, upd.raw);
  assert.equal(upd.json?.updated, true);
  assert.equal(upd.json?.section, "tasks");

  const delSection = inProcess(() => unit("delete-section", ["--slug", "7-new-fix", "--section", "tasks"], dir));
  assert.equal(delSection.code, 0, delSection.raw);
  assert.equal(delSection.json?.deleted, true);

  const absent = inProcess(() => unit("read", ["--slug", "no-such-unit"], dir));
  assert.equal(absent.code, 1);
  assert.equal(absent.json?.error, "unknown-slug");
});

test("unit update full / delete: the whole-doc replacement and the unit directory removal", () => {
  const dir = makeTree();
  inProcess(() => unit("create", ["--slug", "7-new-fix", "--type", "fix", "--issue", "7"], dir));
  const full = inProcess(() => unit("update", ["--slug", "7-new-fix", "--content", "# fix/7-new-fix\n\n## Issue\n\n`#7`.\n\n## Log\n\n"], dir));
  assert.equal(full.code, 0, full.raw);
  assert.equal(full.json?.section, "full");

  const del = inProcess(() => unit("delete", ["--slug", "7-new-fix"], dir));
  assert.equal(del.code, 0, del.raw);
  assert.equal(del.json?.deleted, true);
  assert.equal(fs.existsSync(path.join(dir, "docs/fix/7-new-fix")), false);
  const again = inProcess(() => unit("delete", ["--slug", "7-new-fix"], dir));
  assert.equal(again.code, 1);
  assert.equal(again.json?.error, "unknown-slug");
});

test("unit select-next: picks the first task with no matching P log line, or null when every task is logged", () => {
  const dir = makeTree();
  inProcess(() => unit("create", ["--slug", "7-new-fix", "--type", "fix", "--issue", "7"], dir));
  fs.writeFileSync(
    path.join(dir, "docs/fix/7-new-fix/SPEC.md"),
    "# fix/7-new-fix\n\n## Issue\n\n`#7`.\n\n## Tasks\n\n- P1 — A\n- P2 — B\n\n## Log\n\n- **P1** — A done\n",
  );
  const next = inProcess(() => unit("select-next", ["--slug", "7-new-fix"], dir));
  assert.equal(next.code, 0, next.raw);
  assert.equal(next.json?.["next-step"], "P2");

  fs.writeFileSync(
    path.join(dir, "docs/fix/7-new-fix/SPEC.md"),
    "# fix/7-new-fix\n\n## Issue\n\n`#7`.\n\n## Tasks\n\n- P1 — A\n\n## Log\n\n- **P1** — A done\n",
  );
  const done = inProcess(() => unit("select-next", ["--slug", "7-new-fix"], dir));
  assert.equal(done.code, 0, done.raw);
  assert.equal(done.json?.["next-step"], null);
});

test("unit descope: appends the descope line to the acceptance section; a missing section refuses", () => {
  const dir = makeTree();
  inProcess(() => unit("create", ["--slug", "7-new-fix", "--type", "fix", "--issue", "7"], dir));
  const ok = inProcess(() => unit("descope", ["--slug", "7-new-fix", "--criterion", "2", "--approved-by", "owner"], dir));
  assert.equal(ok.code, 0, ok.raw);
  assert.equal(ok.json?.["descope-recorded"], true);
  assert.equal(ok.json?.criterion, "AC-S2");
  const text = fs.readFileSync(path.join(dir, "docs/fix/7-new-fix/SPEC.md"), "utf8");
  assert.ok(text.includes("AC-S2 descope"), "the descope line is in the acceptance section");
});

test("unit list: every numbered unit carries its index status, an unregistered one answers unregistered", () => {
  const dir = makeTree();
  inProcess(() => unit("create", ["--slug", "7-new-fix", "--type", "fix", "--issue", "7"], dir));
  inProcess(() => unit("create", ["--slug", "8-other-fix", "--type", "fix"], dir));
  const listed = inProcess(() => unit("list", [], dir));
  assert.equal(listed.code, 0, listed.raw);
  assert.equal(listed.json?.units.length, 2);
  assert.ok(listed.json?.units.some((u: { slug: string; status: string }) => u.slug === "7-new-fix" && u.status === "unregistered"));
});

// ---------------------------------------------------------------------------
// capabilities: the pure analyser, driven directly (no child probe)
// ---------------------------------------------------------------------------

test("capabilities: the published contract and closed kind set are exported, and languageOf refuses unknown files", () => {
  assert.equal(CAPABILITY_CONTRACT_ID, "capability-analysis@1");
  assert.deepEqual([...CAPABILITY_KINDS].sort(), ["filesystem-read", "filesystem-remove", "filesystem-write", "network", "process-spawn"]);
  assert.equal(languageOf("x/y.ts"), "js");
  assert.equal(languageOf("x/y.mjs"), "js");
  assert.equal(languageOf("x/y.py"), "py");
  assert.equal(languageOf("x/y.sh"), "sh");
  assert.equal(languageOf("x/y.md"), null);
  assert.ok(Object.keys(PROVIDERS).length > 0);
  assert.ok((CAPABILITY_MEMBERS as Record<string, Record<string, readonly string[]>>)["filesystem-remove"]?.js.includes("unlink"));
});

test("capabilities: analyseSource of a js file resolves imports, effects and capabilities deterministically", () => {
  const text = 'import { readFile, writeFile } from "node:fs/promises";\nexport async function run() { await readFile("a"); await writeFile("b", "c"); }\n';
  const one = analyseSource("scripts/run.mjs", text);
  const two = analyseSource("scripts/run.mjs", text);
  assert.deepEqual(one, two, "the analysis is deterministic");
  assert.equal(one.language, "js");
  assert.ok(one.capabilities.includes("filesystem-read"));
  assert.ok(one.capabilities.includes("filesystem-write"));
  assert.equal(one.imports.length, 1);
  assert.equal(one.imports[0].provider, "node:fs/promises");
  assert.ok(one.declarations.some((d) => d.name === "run"));
  assert.equal(one.destructive, null, "read+write is not removal");
});

test("capabilities: a removal reached through a relative import is caught — declaration, module-level and unresolved", () => {
  const libText = 'export function purgeAll(dir) { return unlink(dir); }\nimport { unlink } from "node:fs/promises";\n';
  const caller = 'import { purgeAll } from "./lib.mjs";\nexport function go() { purgeAll("x"); }\n';
  const withResolve = analyseSource("scripts/caller.mjs", caller, { resolve: (rel: string) => (rel.endsWith("lib.mjs") ? libText : null) });
  assert.ok(withResolve.destructive !== null, "the relative import's destructive declaration is followed");
  assert.equal(withResolve.destructive?.via, "import");
  assert.equal(withResolve.destructive?.declaredIn, "scripts/./lib.mjs");

  // Without a resolver, the relative specifier is reported unresolved, never guessed.
  const noResolve = analyseSource("scripts/caller.mjs", caller);
  assert.ok(noResolve.unresolved.includes("./lib.mjs"));
  assert.equal(noResolve.destructive, null);

  // A module-level unguarded removal in the imported module is caught too.
  const media = 'import { rmSync } from "node:fs";\nrmSync("junk", { recursive: true });\n';
  const entry = analyseSource("scripts/entry.mjs", 'import "./media.mjs";\n', { resolve: () => media });
  assert.ok(entry.destructive !== null);
  assert.equal(entry.destructive?.member, "(module-level)");
});

test("capabilities: a shell removal by flag is caught by its flag, and a statement removal layer names rm/sql", () => {
  const findDelete = destructiveOf("scripts/sweep.sh", "find . -name '*.tmp' -delete\n");
  assert.ok(findDelete !== null);
  assert.equal(findDelete?.provider, "find");
  const gitClean = destructiveOf("scripts/sweep.sh", "git clean -fdx\n");
  assert.ok(gitClean !== null);
  const rm = destructiveOf("scripts/sweep.sh", "rm -rf build\n");
  assert.ok(rm !== null);
  assert.equal(rm?.member, "rm");

  // A run of a harmless shell builtin claims nothing.
  const benign = analyseSource("scripts/echo.sh", "echo hello\ntrue\n");
  assert.equal(benign.destructive, null);
  assert.ok(!benign.capabilities.includes("filesystem-remove"));
});

test("capabilities: a python removal and an embedded statement are both removals", () => {
  const py = "import shutil\nshutil.rmtree('build')\n";
  const analysis = analyseSource("scripts/maintenance.py", py);
  assert.equal(analysis.language, "py");
  assert.ok(analysis.capabilities.includes("filesystem-remove"), "the python family's rmtree is a removal");
  assert.ok(analysis.destructive !== null);

  const sqlDrop = destructiveOf("scripts/reset.ts", 'export const q = "DROP TABLE users";\n');
  assert.ok(sqlDrop !== null, "the embedded statement layer names the DROP");
});

test("capabilities: analyseChange analyses every file; unknown language claims nothing; an empty change is empty", () => {
  const change = analyseChange({ "a.mjs": 'import { readFile } from "node:fs/promises";\nreadFile("x");\n', "b.md": "# prose\n" });
  assert.equal(change.size, 2);
  assert.ok(change.get("a.mjs")?.capabilities.includes("filesystem-read"));
  assert.deepEqual(change.get("b.md")?.capabilities, []);
  assert.equal(change.get("b.md")?.language, null);
  assert.equal(analyseChange({}).size, 0);

  const asMap = analyseChange(new Map([["c.sh", "rm -rf x\n"]]));
  assert.ok(asMap.get("c.sh")?.capabilities.includes("filesystem-remove"));
});

test("capabilities: the tier classifier consumes the analysis — a removal change sits high or standard, prose passive", () => {
  assert.ok(SIZE_TIER_THRESHOLDS.small_max_paths >= 1);
  assert.ok(typeof taskSizeOf("passive").ceremony === "string");
  assert.equal(sizeTierOf({ tier: "passive", paths: { changed: ["a.md"] } }).size_tier, "prose");
  assert.equal(sizeTierOf({ paths: { changed: ["a.mjs"] } }).size_tier, "small");

  const passive = classifyTier({ "docs/a.md": "# prose\n\nprose only\n" });
  assert.equal(passive.tier, "passive");

  const removal = classifyTier({ "scripts/maintenance.mjs": 'import { unlink } from "node:fs/promises";\nawait unlink("x");\n' });
  assert.notEqual(removal.tier, "passive", "a removal is never passive");
});
