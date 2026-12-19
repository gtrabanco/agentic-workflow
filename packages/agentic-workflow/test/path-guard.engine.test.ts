// Engine suite for packages/agentic-workflow/src/path-policy.ts.
//
// The freeze × class × operation matrix, creation-vs-modification, the
// justification / approval / unmatched-record / malformed-declaration cases,
// the shipped-default fallback and degradation cases, and the
// `path-guard:empty-diff` pin (AC1, AC3, AC5, AC6).

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

import {
  CHANGED_PATH_LIMIT,
  DEGRADATION_CODES,
  PATH_GUARD_REASONS,
  REQUIREMENTS,
  SHIPPED_PATH_POLICY,
  evaluatePathGuard,
  freezeStateFor,
  globToRegExp,
  parsePlanDeclaration,
  parsePathPolicy,
  parseRecords,
  pathMatchesGlob,
  resolvePathPolicy,
  serializeShippedPolicy,
} from "../src/path-policy.ts";
import type {
  PathDeclaration,
  PathGuardEvaluation,
  PathPolicy,
  PathRecord,
  ResolvedPathPolicy,
} from "../src/path-policy.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.join(here, "..", "bin", "path-guard.ts");
const GIT_CONFIG = ["-c", "user.email=t@example.com", "-c", "user.name=test", "-c", "commit.gpgsign=false"];
const TMP: string[] = [];

function repo(name: string): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), `path-guard-${name}-`));
  TMP.push(dir);
  execFileSync("git", ["init", "-q", "-b", "feat/unit", dir]);
  execFileSync("git", [...GIT_CONFIG, "-C", dir, "commit", "-q", "--allow-empty", "-m", "base"]);
  return dir;
}

function commitFile(dir: string, rel: string, content = "x\n"): void {
  const target = path.join(dir, rel);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, content);
  execFileSync("git", [...GIT_CONFIG, "-C", dir, "add", rel]);
  execFileSync("git", [...GIT_CONFIG, "-C", dir, "commit", "-q", "-m", `add ${rel}`]);
}

function runCli(dir: string, args: string[]): { code: number | null; stdout: string; stderr: string } {
  const result = spawnSync(process.execPath, [CLI, ...args], { cwd: dir, encoding: "utf8" });
  return { code: result.status, stdout: result.stdout, stderr: result.stderr };
}

test.after(() => {
  for (const dir of TMP) rmSync(dir, { recursive: true, force: true });
});

const DECLARED = `path-protection-plan@1
freeze-after: P4
kind | path | justification
created | ** | all paths declared for the matrix`;

const DECLARATION: PathDeclaration = (parsePlanDeclaration(DECLARED) as { declaration: PathDeclaration }).declaration;
const POLICY: ResolvedPathPolicy = resolvePathPolicy(SHIPPED_PATH_POLICY, null);

interface EvaluateOptions {
  phase?: string;
  records?: PathRecord[];
  declaration?: PathDeclaration | null;
  policy?: PathPolicy | ResolvedPathPolicy | null;
}

function evaluate(
  changes: Array<{ path: string; operation: string }>,
  { phase = "P1", records = [], declaration = DECLARATION, policy = POLICY }: EvaluateOptions = {},
) {
  return evaluatePathGuard({ changes, policy, declaration, records, phase } as PathGuardEvaluation);
}

function justification(paths: string | string[], phase = "P1"): PathRecord {
  return { kind: "justification", paths: ([paths] as string[][]).flat(), phase, date: "2026-09-18", authority: "execute-phase", justification: "why" };
}

function approval(paths: string | string[], phase = "P5"): PathRecord {
  return { kind: "approval", paths: ([paths] as string[][]).flat(), phase, date: "2026-09-18", authority: "human-owner", justification: "owner said yes" };
}

/* ------------------------------------------------------------- vocabularies */

test("the shipped defaults are frozen and carry the five classes", () => {
  assert.deepEqual(Object.keys(SHIPPED_PATH_POLICY.classes), ["tests", "e2e", "test-file", "fixtures", "policy-config"]);
  assert.equal(SHIPPED_PATH_POLICY.classes["policy-config"].freeze, false);
  assert.equal(Object.isFrozen(SHIPPED_PATH_POLICY.classes.tests.globs), true);
  assert.equal(serializeShippedPolicy().endsWith("\n"), true);
});

test("the closed reason set is exactly the ten declared reasons", () => {
  assert.deepEqual([...PATH_GUARD_REASONS].sort(), [
    "approval-required",
    "approved",
    "clean",
    "justified",
    "malformed-config",
    "malformed-declaration",
    "missing-config",
    "protected-modification",
    "undeclared-test",
    "unmatched-record",
  ]);
  assert.equal(Object.isFrozen(PATH_GUARD_REASONS), true);
  assert.equal(DEGRADATION_CODES.includes("ignored-removal"), true);
  assert.equal(CHANGED_PATH_LIMIT, 10000);
  assert.deepEqual(REQUIREMENTS, ["none", "justification", "approval"]);
});

/* ------------------------------------------------------- freeze-state logic */

test("freeze state flips at the declared boundary", () => {
  assert.equal(freezeStateFor("P4", "P4"), "pre-freeze");
  assert.equal(freezeStateFor("P5", "P4"), "post-freeze");
  assert.equal(freezeStateFor("P1", null), "pre-freeze");
});

/* --------------------------------------------------------------- glob match */

test("glob matching crosses directories for ** and stays inside for *", () => {
  assert.equal(pathMatchesGlob("tests/a/b.mjs", "tests/**"), true);
  assert.equal(pathMatchesGlob("a/b/foo.test.mjs", "**/*.test.*"), true);
  assert.equal(pathMatchesGlob("foo.test.mjs", "**/*.test.*"), true);
  assert.equal(pathMatchesGlob("a/foo.spec.mjs", "**/*.test.*"), false);
  assert.equal(globToRegExp("a?c").test("abc"), true);
});

/* ------------------------------------------------------- policy validation */

test("parsePathPolicy fails closed on a wrong schema, unknown key, or bad requirement", () => {
  assert.equal(parsePathPolicy("not json").ok, false);
  assert.equal(parsePathPolicy("{}").ok, false);
  const good = JSON.parse(serializeShippedPolicy());
  assert.equal(parsePathPolicy(JSON.stringify(good)).ok, true);
  assert.equal(parsePathPolicy(JSON.stringify({ ...good, extra: 1 })).ok, false);
  good.matrix["pre-freeze"].modify = "sometimes";
  assert.equal(parsePathPolicy(JSON.stringify(good)).ok, false);
});

/* ------------------------------------------------------- resolution / fallback */

test("a missing override resolves to the shipped defaults with no degradation", () => {
  const resolved = resolvePathPolicy(SHIPPED_PATH_POLICY, null);
  assert.deepEqual(resolved.degradations, []);
  assert.deepEqual(resolved.classes.tests.globs, ["tests/**"]);
});

test("an override may only add globs and raise requirements", () => {
  const override = JSON.parse(serializeShippedPolicy());
  override.classes.tests.globs.push("spec/**");
  override.matrix["pre-freeze"].modify = "approval";
  const resolved = resolvePathPolicy(SHIPPED_PATH_POLICY, override);
  assert.equal(resolved.classes.tests.globs.includes("spec/**"), true);
  assert.equal(resolved.matrix["pre-freeze"].modify, "approval");
  assert.deepEqual(resolved.degradations, []);
});

test("a removal or lowering is ignored and reported", () => {
  const override = JSON.parse(serializeShippedPolicy());
  override.classes.tests.globs = [];
  override.matrix["post-freeze"].modify = "justification";
  const resolved = resolvePathPolicy(SHIPPED_PATH_POLICY, override);
  assert.equal(resolved.classes.tests.globs.includes("tests/**"), true, "the shipped glob stays in force");
  assert.equal(resolved.matrix["post-freeze"].modify, "approval", "the shipped requirement stays in force");
  const codes = resolved.degradations.map((entry) => entry.code);
  assert.equal(codes.includes("ignored-removal"), true);
  assert.equal(codes.includes("ignored-lowering"), true);
});

/* ---------------------------------------------------- matrix: freeze × class */

const CLASS_PATHS: Record<string, string> = {
  tests: "tests/a.mjs",
  e2e: "e2e/a.mjs",
  "test-file": "src/a.test.mjs",
  fixtures: "fixtures/a.json",
  "policy-config": ".agentic-workflow/path-policy.json",
};

test("pre-freeze freeze-class matrix: create passes, modify/delete/rename need a justification", () => {
  for (const name of ["tests", "e2e", "test-file", "fixtures"]) {
    const path0 = CLASS_PATHS[name];
    assert.equal(evaluate([{ path: path0, operation: "create" }]).reason, "clean", `${name} create`);
    for (const operation of ["modify", "delete", "rename"]) {
      const fail = evaluate([{ path: path0, operation }]);
      assert.equal(fail.verdict, "fail", `${name} ${operation} without record`);
      assert.equal(fail.reason, "protected-modification", `${name} ${operation} reason`);
      const pass = evaluate([{ path: path0, operation }], { records: [justification(path0)] });
      assert.equal(pass.verdict, "pass", `${name} ${operation} with justification`);
      assert.equal(pass.reason, "justified");
    }
  }
});

test("post-freeze freeze-class matrix: modify/delete/rename need a justification plus an approval", () => {
  for (const name of ["tests", "e2e", "test-file", "fixtures"]) {
    const path0 = CLASS_PATHS[name];
    for (const operation of ["modify", "delete", "rename"]) {
      assert.equal(
        evaluate([{ path: path0, operation }], { phase: "P5" }).reason,
        "protected-modification",
        `${name} ${operation} without record`,
      );
      assert.equal(
        evaluate([{ path: path0, operation }], { phase: "P5", records: [justification(path0, "P5")] }).reason,
        "approval-required",
        `${name} ${operation} with justification only`,
      );
      const approved = evaluate([{ path: path0, operation }], {
        phase: "P5",
        records: [justification(path0, "P5"), approval(path0, "P5")],
      });
      assert.equal(approved.verdict, "pass", `${name} ${operation} approved`);
      assert.equal(approved.reason, "approved");
    }
    const create = evaluate([{ path: path0, operation: "create" }], { phase: "P5", records: [justification(path0, "P5")] });
    assert.equal(create.verdict, "pass", `${name} create post-freeze needs only a justification`);
  }
});

test("the policy config is protected at all times", () => {
  const path0 = CLASS_PATHS["policy-config"];
  for (const phase of ["P1", "P5"]) {
    assert.equal(evaluate([{ path: path0, operation: "modify" }], { phase }).reason, "protected-modification");
    const pass = evaluate([{ path: path0, operation: "modify" }], {
      phase,
      records: [justification(path0, phase), approval(path0, phase)],
    });
    assert.equal(pass.verdict, "pass");
    assert.equal(pass.reason, "approved");
  }
});

/* ----------------------------------------------- creation ≠ modification */

test("a declared create passes pre-freeze; an undeclared create is undeclared-test", () => {
  const declared = evaluate([{ path: "tests/a.mjs", operation: "create" }]);
  assert.equal(declared.verdict, "pass");

  const narrow = (parsePlanDeclaration(`path-protection-plan@1
freeze-after: P4
kind | path | justification
created | tests/declared.mjs | only this one`) as { declaration: PathDeclaration }).declaration;
  const undeclared = evaluate([{ path: "tests/other.mjs", operation: "create" }], { declaration: narrow });
  assert.equal(undeclared.verdict, "fail");
  assert.equal(undeclared.reason, "undeclared-test");
});

/* ---------------------------------------------------- records and closure */

test("an unmatched record fails the gate", () => {
  const result = evaluate([], { records: [justification("tests/void.mjs")] });
  assert.equal(result.verdict, "fail");
  assert.equal(result.reason, "unmatched-record");
});

test("a record from another phase never satisfies this phase", () => {
  const result = evaluate([{ path: "tests/a.mjs", operation: "modify" }], {
    phase: "P2",
    records: [justification("tests/a.mjs", "P1")],
  });
  assert.equal(result.reason, "protected-modification");
});

test("a malformed declaration fails closed", () => {
  assert.equal(evaluate([], { declaration: null }).reason, "malformed-declaration");
  assert.equal(parsePlanDeclaration("no block here").ok, false);
  assert.equal(parsePlanDeclaration("path-protection-plan@1\nkind | path | justification\ncreated | x | y").ok, false);
});

/* ------------------------------------------------- records across blocks */

const RECORDS_COLUMNS = "kind | paths | phase | date | authority | justification";

function recordsBlock(rows: string[]): string {
  return ["```text", "path-protection-records@1", RECORDS_COLUMNS, ...rows, "```"].join("\n");
}

function planBlock(freezeAfter: string): string {
  return [
    "```text",
    "path-protection-plan@1",
    `freeze-after: ${freezeAfter}`,
    "kind | path | justification",
    "created | tests/** | the declared test set",
    "```",
  ].join("\n");
}

test("every records block answers the guard, in file order (issue #896)", () => {
  const text = [
    "# decisions",
    "",
    recordsBlock(["justification | tests/a.mjs | P7 | 2026-12-09 | execute-phase | the fold's row"]),
    "",
    "A later fold appends a block of its own:",
    "",
    recordsBlock(["approval | tests/a.mjs | P7 | 2026-12-09 | human-owner | the owner's answer"]),
    "",
  ].join("\n");

  const parsed = parseRecords(text);
  assert.equal(parsed.ok, true);
  const okParsed = parsed as { ok: true; records: PathRecord[] };
  assert.deepEqual(okParsed.records.map((record) => record.kind), ["justification", "approval"]);
  assert.deepEqual(okParsed.records.map((record) => record.authority), ["execute-phase", "human-owner"]);
  assert.deepEqual(okParsed.records.map((record) => record.phase), ["P7", "P7"]);

  // The frozen failure: the same two rows in one block always answered the
  // checkpoint, and the split pair answers it identically.
  const result = evaluate([{ path: "tests/a.mjs", operation: "modify" }], { phase: "P7", records: okParsed.records });
  assert.equal(result.verdict, "pass");
  assert.equal(result.reason, "approved");
});

test("a later records block is read by the same grammar, header included (issue #896)", () => {
  const first = recordsBlock(["justification | tests/a.mjs | P7 | 2026-12-09 | execute-phase | the fold's row"]);

  // (a) A block with no header row is unreadable, never skipped.
  const headerless = [first, "", ["```text", "path-protection-records@1", "approval | tests/a.mjs | P7 | 2026-12-09 | human-owner | owner", "```"].join("\n"), ""].join("\n");
  assert.equal(parseRecords(headerless).ok, false, "a later block without its header row refuses");

  // (b) A row in a later block breaks the grammar the same way the first block's row would.
  const badRow = [first, "", recordsBlock(["approval | tests/b.mjs | P7 | 2026-12-09 | execute-phase | auto"]), ""].join("\n");
  const parsed = parseRecords(badRow);
  assert.equal(parsed.ok, false, "a later block's row is validated, never trusted");
  assert.match(parsed.message!, /human-owner/);
});

test("a plan declaration in a second block refuses instead of obeying the first (issue #896)", () => {
  const parsed = parsePlanDeclaration([planBlock("P4"), "", planBlock("P7"), ""].join("\n"));
  assert.equal(parsed.ok, false, "two declarations are a contradiction, not a first-wins reading");
  assert.match(parsed.message!, /exactly one|two blocks/);
});

test("records require the sanctioned authority per kind", () => {
  assert.equal(parseRecords("").ok, true);
  assert.equal((parseRecords("") as { records: PathRecord[] }).records.length, 0);
  const bad = `path-protection-records@1
kind | paths | phase | date | authority | justification
approval | tests/a.mjs | P5 | 2026-09-18 | execute-phase | auto`;
  assert.equal(parseRecords(bad).ok, false);
  const good = `path-protection-records@1
kind | paths | phase | date | authority | justification
approval | tests/a.mjs | P5 | 2026-09-18 | human-owner | owner`;
  assert.equal(parseRecords(good).ok, true);
});

/* ------------------------------------------------------- empty-diff pin (CLI) */

test("path-guard:empty-diff — a clean tree yields pass — clean, exit 0", () => {
  const dir = repo("empty");
  const unit = "docs/features/60-demo";
  commitFile(dir, `${unit}/PLAN.md`, `\`\`\`text\n${DECLARED}\n\`\`\`\n`);
  const result = runCli(dir, ["--unit", unit, "--phase", "P1"]);
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /^PATH-GUARD pass — clean\n/);
  assert.match(result.stdout, /offenders: none\n/);
  assert.match(result.stdout, /checked: 0\n/);
});

test("unknown arguments are a usage error on stderr, exit 2", () => {
  const dir = repo("usage");
  const result = runCli(dir, ["--unit", "u", "--phase", "P1", "--bogus"]);
  assert.equal(result.code, 2);
  assert.match(result.stderr, /unknown argument: --bogus/);
  assert.equal(result.stdout, "");
});
