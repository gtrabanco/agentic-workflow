#!/usr/bin/env node
// test-obligation: protects=scripts/red-first.ts obligations=contract,failure-path

/**
 * red-first.test.ts — the fixture corpus for `scripts/red-first.ts`
 * (fix #382 obligations O1–O5; fix #806 obligations O1–O7 for the case rule).
 *
 * The gate reads a repository's git history and orders every
 * `scripts/<x>.mjs` + `scripts/<x>.test.mjs` pair: the suite's introducing
 * commit must precede the implementation's for pairs introduced after the
 * gate itself, and a commit that grows the suite with case lines while touching
 * the implementation proves no red run for those cases (the case rule, active
 * from its own introducing commit forward). Every case here builds a throwaway
 * git repository (the `run-root-suite` fixture pattern — signing neutralized,
 * `mktemp -d`, removed in a `finally`), commits the scenario, and runs the gate
 * over it. The shipped tree's own history is the grandfathering pin.
 *
 * Usage
 *   node --test tests/red-first.test.ts     (the root gate's form)
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GATE = path.join(repoRoot, "scripts/red-first.ts");
const GATE_SOURCE = fs.readFileSync(GATE, "utf8");
const tmpBase = process.env.TMPDIR || "/var/tmp";

const TEST_FILE = `import { test } from "node:test";\ntest("pair suite", () => {});\n`;
const IMPL_FILE = `export const pair = 1;\n`;
const NO_PAIR_TEST = `import { test } from "node:test";\ntest("structural gate", () => {});\n`;

/**
 * A throwaway repository whose commits are `[{ files, deletes, message }, …]`,
 * each committed in order with signing neutralized (the operator's
 * `commit.gpgsign` cannot fail a fixture that commits nothing real).
 * `deletes` removes paths with `git rm`, so a later re-add counts as an add.
 */
interface CommitSpec {
  files?: Record<string, string>;
  deletes?: string[];
  message: string;
}

function withRepo(commits: CommitSpec[], run: (root: string, shas: string[]) => unknown): unknown {
  const root = fs.mkdtempSync(path.join(tmpBase, "red-first-"));
  try {
    const git = (args: string[]): string => {
      const result = spawnSync("git", ["-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd: root, encoding: "utf8" });
      assert.equal(result.status, 0, `git ${args.join(" ")} failed:\n${result.stderr}`);
      return result.stdout;
    };
    git(["init", "-b", "main"]);
    const shas = [];
    for (const commit of commits) {
      for (const [file, content] of Object.entries(commit.files ?? {})) {
        fs.mkdirSync(path.join(root, file, ".."), { recursive: true });
        fs.writeFileSync(path.join(root, file), content);
      }
      if (commit.deletes) git(["rm", "-q", "--", ...commit.deletes]);
      git(["add", "."]);
      git(["-c", "commit.gpgsign=false", "commit", "-m", commit.message]);
      shas.push(git(["rev-parse", "HEAD"]).trim());
    }
    return run(root, shas);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

interface GateResult {
  status: number | null;
  stdout: string;
  stderr: string;
  output: string;
}

/** Run the gate over a fixture repository. */
function gate(root: string, args: string[] = []): GateResult {
  const result = spawnSync(process.execPath, [GATE, "--repo", root, ...args], { encoding: "utf8" });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr, output: `${result.stdout}${result.stderr}` };
}

/** A commit that plants the gate itself — the fixture's cutoff anchor. */
const gateCommit = { files: { "scripts/red-first.ts": GATE_SOURCE }, message: "chore: the gate" };

// ── The required failure states (O1, O3) ────────────────────────────────────

test("a pair committed together after the gate fails (O1)", () => {
  withRepo(
    [gateCommit, { files: { "scripts/pair.mjs": IMPL_FILE, "tests/pair.test.mjs": TEST_FILE }, message: "feat: pair in one commit" }],
    (root) => {
      const result = gate(root);
      assert.equal(result.status, 1, result.output);
      assert.match(result.stdout, /FINDING .*scripts\/pair\.mjs/, result.stdout);
      assert.match(result.stdout, /^verdict: FAIL$/m, result.stdout);
    },
  );
});

test("an implementation committed before its suite fails (O3)", () => {
  withRepo(
    [
      gateCommit,
      { files: { "scripts/late.mjs": IMPL_FILE }, message: "feat: the script alone" },
      { files: { "tests/late.test.mjs": TEST_FILE }, message: "test: the suite arrives late" },
    ],
    (root) => {
      const result = gate(root);
      assert.equal(result.status, 1, result.output);
      assert.match(result.stdout, /FINDING .*scripts\/late\.mjs/, result.stdout);
      assert.match(result.stdout, /^verdict: FAIL$/m, result.stdout);
    },
  );
});

// ── The passing orders (O2) ─────────────────────────────────────────────────

test("a suite-only commit before the implementation passes (O2)", () => {
  withRepo(
    [
      gateCommit,
      { files: { "tests/ordered.test.mjs": TEST_FILE }, message: "test: the suite lands red" },
      { files: { "scripts/ordered.mjs": IMPL_FILE }, message: "feat: the implementation lands green" },
    ],
    (root) => {
      const result = gate(root);
      assert.equal(result.status, 0, result.output);
      assert.match(result.stdout, /^verdict: PASS$/m, result.stdout);
    },
  );
});

// ── Grandfathering and scope (O4) ───────────────────────────────────────────

test("a pair introduced before the gate is grandfathered (O4)", () => {
  withRepo(
    [
      { files: { "scripts/old.mjs": IMPL_FILE, "tests/old.test.mjs": TEST_FILE }, message: "feat: pre-gate pair, one commit" },
      gateCommit,
    ],
    (root) => {
      const result = gate(root);
      assert.equal(result.status, 0, result.output);
      assert.match(result.stdout, /^verdict: PASS$/m, result.stdout);
    },
  );
});

test("a suite with no implementation sibling is out of scope (O4)", () => {
  withRepo(
    [gateCommit, { files: { "tests/structural.test.mjs": NO_PAIR_TEST }, message: "test: structural gate, no pair" }],
    (root) => {
      const result = gate(root);
      assert.equal(result.status, 0, result.output);
      assert.match(result.stdout, /^verdict: PASS$/m, result.stdout);
    },
  );
});

// ── A re-added pair is judged by its latest add (O1) ────────────────────────

test("a pair re-added together after an earlier add still fails (O1)", () => {
  withRepo(
    [
      gateCommit,
      { files: { "tests/back.test.mjs": TEST_FILE }, message: "test: the suite lands red" },
      { files: { "scripts/back.mjs": IMPL_FILE }, message: "feat: the implementation lands green" },
      { deletes: ["scripts/back.mjs", "tests/back.test.mjs"], message: "chore: drop the pair" },
      { files: { "scripts/back.mjs": IMPL_FILE, "tests/back.test.mjs": TEST_FILE }, message: "feat: the pair lands in one commit again" },
    ],
    (root) => {
      const result = gate(root);
      assert.equal(result.status, 1, result.output);
      assert.match(result.stdout, /FINDING .*scripts\/back\.mjs/, result.stdout);
      assert.match(result.stdout, /^verdict: FAIL$/m, result.stdout);
    },
  );
});

// ── Read-only and byte-stable (O5) ──────────────────────────────────────────

test("the gate writes nothing and is byte-stable across runs (O5)", () => {
  withRepo(
    [gateCommit, { files: { "scripts/pair.mjs": IMPL_FILE, "tests/pair.test.mjs": TEST_FILE }, message: "feat: pair in one commit" }],
    (root) => {
      const before = spawnSync("git", ["-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "status", "--porcelain"], { cwd: root, encoding: "utf8" }).stdout;
      const one = gate(root);
      const two = gate(root);
      assert.equal(one.stdout, two.stdout, "the report is byte-stable across runs");
      const after = spawnSync("git", ["-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "status", "--porcelain"], { cwd: root, encoding: "utf8" }).stdout;
      assert.equal(after, before, "the gate wrote nothing");
    },
  );
});

// ── The case rule: in-file additions carry the same obligation (O1–O7) ──────

/** A case-carrying line the rule must count — the shapes the repo's suites use. */
const CASE_LINES = `
test("a new case", () => {
  assert.equal(1, 1);
});
`;

/** The same, in the shapes `PE-005` measured beside `test(` and `assert.equal(`. */
const OTHER_CASE_LINES = `
it("a new it case", () => {
  assert(1 === 1);
});

describe("a new describe block", () => {
  assert.ok(true);
});
`;

/** A suite edit that adds no case line: a reworded comment. */
const COMMENT_EDIT = `${TEST_FILE}// a reworded comment, no case line\n`;

/** The pair planted red-then-green, so a later commit has a suite to grow. */
const pairCommits = (impl = "scripts/grow.mjs", suite = "tests/grow.test.mjs"): CommitSpec[] => [
  { files: { [suite]: TEST_FILE }, message: "test: the suite lands red" },
  { files: { [impl]: IMPL_FILE }, message: "feat: the implementation lands green" },
];

test("a case addition inside the implementation's commit fails (O1)", () => {
  withRepo(
    [
      gateCommit,
      ...pairCommits(),
      { files: { "scripts/grow.mjs": `${IMPL_FILE}export const rule = 2;\n`, "tests/grow.test.mjs": `${TEST_FILE}${CASE_LINES}` }, message: "feat: the rule and its case" },
    ],
    (root, shas) => {
      const result = gate(root);
      const last = shas.at(-1);
      const shortSha = last === undefined ? "" : last.slice(0, 7);
      assert.equal(result.status, 1, result.output);
      assert.match(result.stdout, /FINDING scripts\/grow\.mjs — tests\/grow\.test\.mjs adds \d+ case line\(s\) in the implementation's commit \([0-9a-f]{7}\)/, result.stdout);
      assert.ok(result.stdout.includes(shortSha), `the finding names the commit:\n${result.stdout}`);
      assert.match(result.stdout, /^verdict: FAIL$/m, result.stdout);
    },
  );
});

test("a case declared with it( or asserted through bare assert( is counted (O1)", () => {
  withRepo(
    [
      gateCommit,
      ...pairCommits("scripts/other.mjs", "tests/other.test.mjs"),
      { files: { "scripts/other.mjs": `${IMPL_FILE}export const rule = 2;\n`, "tests/other.test.mjs": `${TEST_FILE}${OTHER_CASE_LINES}` }, message: "feat: the rule and its cases" },
    ],
    (root) => {
      const result = gate(root);
      assert.equal(result.status, 1, result.output);
      assert.match(result.stdout, /FINDING scripts\/other\.mjs — tests\/other\.test\.mjs adds \d+ case line\(s\)/, result.stdout);
    },
  );
});

test("a suite-only commit that adds cases passes — that is the red commit (O2)", () => {
  withRepo(
    [gateCommit, ...pairCommits(), { files: { "tests/grow.test.mjs": `${TEST_FILE}${CASE_LINES}` }, message: "test: the new case lands red" }],
    (root) => {
      const result = gate(root);
      assert.equal(result.status, 0, result.output);
      assert.match(result.stdout, /^verdict: PASS$/m, result.stdout);
    },
  );
});

test("a violating commit already published on origin/main is grandfathered (IR2)", () => {
  withRepo(
    [
      gateCommit,
      ...pairCommits("scripts/pub.mjs", "tests/pub.test.mjs"),
      { files: { "scripts/pub.mjs": `${IMPL_FILE}export const rule = 2;\n`, "tests/pub.test.mjs": `${TEST_FILE}${CASE_LINES}` }, message: "feat: the rule and its case" },
    ],
    (root, shas) => {
      const last = shas.at(-1) ?? "";
      const publish = spawnSync("git", ["update-ref", "refs/remotes/origin/main", last], { cwd: root, encoding: "utf8" });
      assert.equal(publish.status, 0, publish.stderr);
      const result = gate(root);
      assert.equal(result.status, 0, `published history must never be held red:\n${result.output}`);
      assert.match(result.stdout, /^verdict: PASS$/m, result.stdout);
    },
  );
});

test("an implementation-only commit passes — no case line, no unproven case (O3)", () => {
  withRepo([gateCommit, ...pairCommits(), { files: { "scripts/grow.mjs": `${IMPL_FILE}export const rule = 2;\n` }, message: "feat: the rule alone" }], (root) => {
    const result = gate(root);
    assert.equal(result.status, 0, result.output);
    assert.match(result.stdout, /^verdict: PASS$/m, result.stdout);
  });
});

test("a suite edit that adds no case line passes — the rule counts case lines (O3)", () => {
  withRepo(
    [gateCommit, ...pairCommits(), { files: { "scripts/grow.mjs": `${IMPL_FILE}export const rule = 2;\n`, "tests/grow.test.mjs": COMMENT_EDIT }, message: "feat: the rule and a comment" }],
    (root) => {
      const result = gate(root);
      assert.equal(result.status, 0, result.output);
      assert.match(result.stdout, /^verdict: PASS$/m, result.stdout);
    },
  );
});

test("the rule's own introducing commit is never a finding (O4)", () => {
  withRepo(
    [
      ...pairCommits("scripts/pre.mjs", "tests/pre.test.mjs"),
      {
        files: { "scripts/red-first.ts": GATE_SOURCE, "scripts/pre.mjs": `${IMPL_FILE}export const second = 2;\n`, "tests/pre.test.mjs": `${TEST_FILE}${CASE_LINES}` },
        message: "feat: the gate, its own mixed commit",
      },
    ],
    (root) => {
      const result = gate(root);
      assert.equal(result.status, 0, result.output);
      assert.match(result.stdout, /^verdict: PASS$/m, result.stdout);
    },
  );
});

test("a pair introduced with its cases in one commit reports one finding, not two (O5)", () => {
  withRepo(
    [gateCommit, { files: { "scripts/one.mjs": IMPL_FILE, "tests/one.test.mjs": `${TEST_FILE}${CASE_LINES}` }, message: "feat: the pair and its cases in one commit" }],
    (root) => {
      const result = gate(root);
      assert.equal(result.status, 1, result.output);
      assert.equal(result.stdout.split("\n").filter((line) => line.startsWith("FINDING ")).length, 1, result.stdout);
    },
  );
});

test("a case addition outside scripts/ is out of scope (O6)", () => {
  withRepo(
    [
      gateCommit,
      { files: { "packages/p/test/thing.test.mjs": TEST_FILE }, message: "test: the package suite" },
      { files: { "packages/p/src/thing.mjs": IMPL_FILE, "packages/p/test/thing.test.mjs": `${TEST_FILE}${CASE_LINES}` }, message: "feat: the package rule and its case" },
    ],
    (root) => {
      const result = gate(root);
      assert.equal(result.status, 0, result.output);
      assert.match(result.stdout, /^verdict: PASS$/m, result.stdout);
    },
  );
});

test("case findings are byte-stable and the gate writes nothing (O7)", () => {
  withRepo(
    [gateCommit, ...pairCommits(), { files: { "scripts/grow.mjs": `${IMPL_FILE}export const rule = 2;\n`, "tests/grow.test.mjs": `${TEST_FILE}${CASE_LINES}` }, message: "feat: the rule and its case" }],
    (root) => {
      const status = () => spawnSync("git", ["status", "--porcelain"], { cwd: root, encoding: "utf8" }).stdout;
      const before = status();
      const one = gate(root);
      const two = gate(root);
      assert.equal(one.status, 1, one.output);
      assert.equal(one.stdout, two.stdout, "the report is byte-stable across runs");
      assert.equal(status(), before, "the gate wrote nothing");
    },
  );
});

test("a tree whose history cannot answer the case cutoff says the rule is inactive (O4)", () => {
  // A gate file planted without the case-rule marker: the pair cutoff resolves,
  // the pickaxe does not, so the rule reports itself inactive instead of failing
  // a gate it cannot evaluate (a rewritten history is the only way to get here).
  // The mixed commit below would be a finding under an active rule.
  withRepo(
    [
      { files: { "scripts/red-first.ts": "// a pre-806 gate\n" }, message: "chore: the gate, before the case rule" },
      ...pairCommits("scripts/pair.mjs", "tests/pair.test.mjs"),
      { files: { "scripts/pair.mjs": `${IMPL_FILE}export const rule = 2;\n`, "tests/pair.test.mjs": `${TEST_FILE}${CASE_LINES}` }, message: "feat: the rule and its case" },
    ],
    (root) => {
      const result = gate(root);
      assert.equal(result.status, 0, result.output);
      assert.match(result.stdout, /· case rule from none \(inactive\)$/m, result.stdout);
    },
  );
});

// ── The .ts pair grammar and the path-literal case guard (unit 1045, D7) ───

test("a .ts pair committed together after the gate fails (D7)", () => {
  withRepo(
    [gateCommit, { files: { "scripts/pair.ts": IMPL_FILE, "tests/pair.test.ts": TEST_FILE }, message: "feat: ts pair in one commit" }],
    (root) => {
      const result = gate(root);
      assert.equal(result.status, 1, result.output);
      assert.match(result.stdout, /FINDING .*scripts\/pair\.ts/, result.stdout);
      assert.match(result.stdout, /^verdict: FAIL$/m, result.stdout);
    },
  );
});

test("a .ts suite committed before its implementation passes (D7)", () => {
  withRepo(
    [
      gateCommit,
      { files: { "tests/ordered.test.ts": TEST_FILE }, message: "test: the .ts suite lands red" },
      { files: { "scripts/ordered.ts": IMPL_FILE }, message: "feat: the .ts implementation lands green" },
    ],
    (root) => {
      const result = gate(root);
      assert.equal(result.status, 0, result.output);
      assert.match(result.stdout, /^verdict: PASS$/m, result.stdout);
    },
  );
});

/** A suite whose only case line carries a path literal the conversion rewrites. */
const PATH_SUITE = `import { test } from "node:test";\nimport assert from "node:assert/strict";\ntest("pair suite", () => {\n  assert.equal(argv.at(-1), "bin/entry.mjs");\n});\n`;
const PATH_SUITE_RENAMED = PATH_SUITE.replace(".mjs", ".ts");

test("a path-literal extension rewrite does not count as a case line (D7)", () => {
  withRepo(
    [
      gateCommit,
      ...pairCommits("scripts/rename-follow.ts", "tests/rename-follow.test.ts"),
      { files: { "tests/rename-follow.test.ts": PATH_SUITE }, message: "test: the suite carries the path literal" },
      {
        files: { "scripts/rename-follow.ts": `${IMPL_FILE}export const rule = 2;\n`, "tests/rename-follow.test.ts": PATH_SUITE_RENAMED },
        message: "refactor: the extension rename follows the path literal",
      },
    ],
    (root) => {
      const result = gate(root);
      assert.equal(result.status, 0, result.output);
      assert.match(result.stdout, /^verdict: PASS$/m, result.stdout);
    },
  );
});

test("a new case line beside a path-literal rewrite is still counted (D7)", () => {
  withRepo(
    [
      gateCommit,
      ...pairCommits("scripts/mixed.ts", "tests/mixed.test.ts"),
      { files: { "tests/mixed.test.ts": PATH_SUITE }, message: "test: the suite carries the path literal" },
      {
        files: {
          "scripts/mixed.ts": `${IMPL_FILE}export const rule = 2;\n`,
          "tests/mixed.test.ts": `${PATH_SUITE_RENAMED}${CASE_LINES}`,
        },
        message: "feat: the rename and a new case ride one commit",
      },
    ],
    (root) => {
      const result = gate(root);
      assert.equal(result.status, 1, result.output);
      assert.match(result.stdout, /FINDING scripts\/mixed\.ts — tests\/mixed\.test\.ts adds \d+ case line\(s\)/, result.stdout);
    },
  );
});

// ── Usage contract ──────────────────────────────────────────────────────────

test("an unknown flag is a usage error, never a silent drop", () => {
  withRepo([gateCommit], (root) => {
    const result = gate(root, ["--unknown"]);
    assert.equal(result.status, 2, result.output);
    assert.match(result.stderr, /unknown argument/, result.stderr);
  });
});

// ── The shipped tree is clean, and stays clean as scripts evolve (O4) ───────

test("the shipped repository's history passes the gate (O4)", () => {
  const result = spawnSync(process.execPath, [GATE], { cwd: repoRoot, encoding: "utf8" });
  const output = `${result.stdout}${result.stderr}`;
  assert.equal(result.status, 0, `the shipped history reports findings:\n${output}`);
  assert.match(result.stdout, /^verdict: PASS$/m, output);
  assert.match(result.stdout, /^red-first — \d+ pair\(s\) · \d+ after the cutoff · cutoff [0-9a-f]{7} · case rule from [0-9a-f]{7}/m, output);
});
