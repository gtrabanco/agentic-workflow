#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/docs-generated-merge/index.ts obligations=contract,failure-path,boundary

/**
 * docs-generated-merge.test.mjs — the sibling suite of the projection's merge
 * driver (fix #420).
 *
 * The defect: `docs/generated/**` is a generated projection committed to the
 * tree, so two PRs that regenerate it conflict on bytes neither author wrote —
 * the header line every regeneration rewrites is the same line for both sides.
 * A line-level merge of two regenerations is never a real conflict, so the
 * resolution is mechanical; whether the bytes are *right* is the generator's
 * question, answered by the local gate's `docs-generated-projection` step.
 *
 * What this suite pins:
 *   - the resolution answers the incoming side, byte for byte;
 *   - every refusal fails closed: the conflict stays, the local side is intact;
 *   - `--install` arms a checkout, is idempotent, and is relocatable;
 *   - a real `git merge` in a scratch repository loses its conflict with the
 *     driver armed and keeps it unarmed — the arming is what does the work;
 *   - the same holds for `docs/ROADMAP.md` (fix #507): two branches that each
 *     append a roadmap row merge clean once armed, and the regeneration the
 *     driver's note names restores the local side's derived row;
 *   - `.gitattributes` covers exactly the directory the generator writes plus
 *     the roadmap index, so the two can never drift apart.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { parseDocsSiteBlock, projectionDir } from "../src/docs-generate/index.ts";
import { coveredPrefix, driverCommand } from "../src/docs-generated-merge/index.ts";
import { attributeLines } from "../src/writer/shared-merge.ts";

/** The crate's entry and the subcommand this suite judges (issue #858): the
 *  `scripts/` forwarder the suite used to spawn is retired. */
const CRATE_CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "packages", "agentic-workflow", "bin", "agentic-workflow.ts");
const CRATE_COMMAND = "docs-generated-merge";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const SCRIPT = CRATE_CLI;
const DRIVER = "docs-generated";
const PREFIX = "docs/generated";

const GIT_ENV = {
  ...process.env,
  GIT_AUTHOR_NAME: "fixture",
  GIT_AUTHOR_EMAIL: "fixture@example.invalid",
  GIT_COMMITTER_NAME: "fixture",
  GIT_COMMITTER_EMAIL: "fixture@example.invalid",
};

/** Run the driver under the runtime running this suite. */
interface Repo {
  dir: string;
  run: (args: string[]) => { status: number | null; stdout: string; stderr: string };
  write: (rel: string, text: string) => string;
  read: (rel: string) => string;
  commit: (message: string) => void;
  cleanup: () => void;
}

function driver(args: string[], cwd: string): { status: number | null; stdout: string; stderr: string } {
  const result = spawnSync(process.execPath, [SCRIPT, CRATE_COMMAND, ...args], { cwd, encoding: "utf8" });
  return { status: result.status, stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
}

/** A throwaway repository: `git init`, a writer, a reader and a committing run. */
function scratch(label: string): Repo {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `docs-generated-merge-${label}-`));
  const run = (args: string[]) =>
    spawnSync("git", ["-c", "commit.gpgsign=false", "-c", "init.defaultBranch=main", ...args], {
      cwd: dir,
      encoding: "utf8",
      env: GIT_ENV,
    });
  const init = run(["init", "-q"]);
  assert.equal(init.status, 0, `git init: ${init.stderr}`);
  return {
    dir,
    run,
    write(rel, text) {
      const abs = path.join(dir, rel);
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, text);
      return abs;
    },
    read(rel) {
      return fs.readFileSync(path.join(dir, rel), "utf8");
    },
    commit(message) {
      const staged = run(["add", "-A"]);
      assert.equal(staged.status, 0, `git add: ${staged.stderr}`);
      const done = run(["commit", "-qm", message]);
      assert.equal(done.status, 0, `git commit ${message}: ${done.stderr}`);
    },
    cleanup() {
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

/** A repository whose projection is the only file that diverges on both sides. */
function divergentProjection(repo: Repo) {
  repo.write(".gitattributes", `${PREFIX}/** merge=${DRIVER}\n`);
  repo.write(`${PREFIX}/index.md`, "Generated from 137 unit docs\n");
  repo.commit("base");
  repo.run(["checkout", "-qb", "incoming"]);
  repo.write(`${PREFIX}/index.md`, "Generated from 141 unit docs\n");
  repo.commit("incoming");
  repo.run(["checkout", "-q", "main"]);
  repo.write(`${PREFIX}/index.md`, "Generated from 139 unit docs\n");
  repo.commit("local");
  return repo.run(["merge", "--no-edit", "incoming"]);
}

/* ------------------------------------------------------------------ usage */

test("no merge targets and no --install is a usage error", () => {
  const result = driver([], REPO);
  assert.equal(result.status, 2, "a driver invoked with nothing forbids a guess");
  assert.match(result.stderr, /DOCS GENERATED MERGE REFUSAL —/);
  assert.match(result.stderr, /--install/, "the refusal says how the driver is armed");
});

test("an unknown argument refuses instead of resolving something", () => {
  const result = driver(["--nope"], REPO);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /unknown argument --nope/);
});

test("too few merge targets refuse", () => {
  const result = driver(["base"], REPO);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /base, ours and theirs/);
});

/* --------------------------------------------------------------- resolve */

test("the driver answers the incoming side, byte for byte", () => {
  const repo = scratch("resolve");
  try {
    const base = repo.write("base.md", "Generated from 137 unit docs\n");
    const ours = repo.write(`${PREFIX}/index.md`, "Generated from 139 unit docs\n");
    const theirs = repo.write("theirs.md", "Generated from 141 unit docs\n");
    const result = driver([base, ours, theirs, "7", `${PREFIX}/index.md`], repo.dir);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(
      fs.readFileSync(ours, "utf8"),
      "Generated from 141 unit docs\n",
      "the incoming bytes land on the local side, untouched",
    );
    assert.match(result.stderr, /resolved to the incoming projection/);
    assert.match(result.stderr, /runner docs-generate/, "the note names the regeneration command");
  } finally {
    repo.cleanup();
  }
});

test("the path git quotes is still recognized as the projection", () => {
  const repo = scratch("quoted");
  try {
    const base = repo.write("base.md", "Generated from 137 unit docs\n");
    const ours = repo.write(`${PREFIX}/code.md`, "Generated from 139 unit docs\n");
    const theirs = repo.write("theirs.md", "Generated from 141 unit docs\n");
    // Git hands `%P` shell-quoted: the driver must not read the quotes as part
    // of the path and refuse its own file.
    const result = driver([base, ours, theirs, "7", `'${PREFIX}/code.md'`], repo.dir);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(fs.readFileSync(ours, "utf8"), "Generated from 141 unit docs\n");
  } finally {
    repo.cleanup();
  }
});

test("the roadmap index is a covered surface (fix #507)", () => {
  const repo = scratch("roadmap");
  try {
    const base = repo.write("base.md", "generated\n");
    const ours = repo.write("docs/ROADMAP.md", "| 100 | local | done | — | local row |\n");
    const theirs = repo.write("theirs.md", "| 101 | incoming | done | — | incoming row |\n");
    const result = driver([base, ours, theirs, "7", "docs/ROADMAP.md"], repo.dir);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(fs.readFileSync(ours, "utf8"), "| 101 | incoming | done | — | incoming row |\n");
    assert.match(result.stderr, /docs\/ROADMAP\.md/);
  } finally {
    repo.cleanup();
  }
});

test("a path outside the covered surfaces fails closed and keeps the local bytes", () => {
  const repo = scratch("outside");
  try {
    const base = repo.write("base.md", "a\n");
    const ours = repo.write("README.md", "hand-written\n");
    const theirs = repo.write("theirs.md", "generated\n");
    const result = driver([base, ours, theirs, "7", "README.md"], repo.dir);
    assert.equal(result.status, 1, "a hand-written file is never resolved mechanically");
    assert.match(result.stderr, /outside/);
    assert.equal(fs.readFileSync(ours, "utf8"), "hand-written\n");
  } finally {
    repo.cleanup();
  }
});

test("an unreadable incoming side fails closed and keeps the local bytes", () => {
  const repo = scratch("unreadable");
  try {
    const base = repo.write("base.md", "a\n");
    const ours = repo.write(`${PREFIX}/units.md`, "local\n");
    const result = driver([base, ours, path.join(repo.dir, "missing.md"), "7", `${PREFIX}/units.md`], repo.dir);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /cannot read the incoming side/);
    assert.equal(fs.readFileSync(ours, "utf8"), "local\n");
  } finally {
    repo.cleanup();
  }
});

/* --------------------------------------------------------------- install */

test("--install arms the driver once and answers the second run as unchanged", () => {
  const repo = scratch("install");
  try {
    repo.write("AGENTS.md", "# AGENTS.md\n");
    const first = driver(["--install", "--repo", repo.dir], REPO);
    assert.equal(first.status, 0, first.stderr);
    const written = repo.run(["config", "--local", "--get", `merge.${DRIVER}.driver`]);
    assert.equal(written.status, 0, "the checkout carries merge.docs-generated.driver");
    assert.match(written.stdout, /docs-generated-merge\.ts/, "the driver line names this script");
    assert.match(written.stdout, /%O %A %B/, "the driver line passes git's merge placeholders through");
    assert.ok(
      written.stdout.includes(JSON.stringify(process.execPath)),
      "the line invokes the running executable (unit 1011 D3), never a runtime resolved from PATH",
    );

    const second = driver(["--install", "--repo", repo.dir], REPO);
    assert.equal(second.status, 0, second.stderr);
    assert.match(first.stdout, /driver — written:/);
    assert.match(second.stdout, /driver — unchanged:/, "a second install is a no-op, not a rewrite");
    assert.equal(
      repo.run(["config", "--local", "--get", `merge.${DRIVER}.driver`]).stdout,
      written.stdout,
      "the armed line is byte-identical after the second run",
    );
  } finally {
    repo.cleanup();
  }
});

test("--install refuses a directory that is not a git checkout", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "docs-generated-merge-plain-"));
  try {
    const result = driver(["--install", "--repo", dir], REPO);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /is not a git checkout/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("the armed line is relocatable inside the checkout it arms", () => {
  assert.match(
    driverCommand(REPO),
    /packages\/agentic-workflow\/bin\/docs-generated-merge\.ts/u,
    "a checkout arms itself with the crate entry it carries, never an absolute one (issue #858: the retired forwarder this line used to name)",
  );
  const outside = driverCommand(path.join(REPO, "..", "elsewhere"));
  assert.match(
    outside,
    /\/packages\/agentic-workflow\/bin\/docs-generated-merge\.ts" %O %A %B %L "%P"$/u,
    "outside the checkout the absolute path is the only honest one",
  );
  assert.ok(
    driverCommand(REPO).startsWith(`${JSON.stringify(process.execPath)} `),
    "the armed line names the executable that installed it (unit 1011 D3)",
  );
});

/* ------------------------------------------------------------ real merges */

test("a real merge loses its projection conflict once the driver is armed", () => {
  const repo = scratch("merge-armed");
  try {
    const armed = driver(["--install", "--repo", repo.dir], REPO);
    assert.equal(armed.status, 0, armed.stderr);
    const merge = divergentProjection(repo);
    assert.equal(merge.status, 0, `the driver resolves the conflict: ${merge.stderr}`);
    assert.equal(repo.read(`${PREFIX}/index.md`), "Generated from 141 unit docs\n");
    assert.doesNotMatch(repo.read(`${PREFIX}/index.md`), /^<<<<<<<|^=======/m, "no marker survives the merge");
  } finally {
    repo.cleanup();
  }
});

test("without the install the same merge keeps its conflict", () => {
  const repo = scratch("merge-unarmed");
  try {
    const merge = divergentProjection(repo);
    assert.equal(merge.status, 1, "an unarmed checkout is the defect this unit removes, not a silent pass");
    assert.match(repo.read(`${PREFIX}/index.md`), /^<<<<<<<|^=======/m);
  } finally {
    repo.cleanup();
  }
});

/**
 * The #269×#505 collision, reproduced small: two branches each register a unit
 * (folder + roadmap row) on the same base. This is the frozen-failure corpus
 * fix #507 answers — before the driver covered the roadmap index the merge
 * conflicted on rows nobody author wrote against each other.
 */
function divergentRoadmap(repo: Repo) {
  const spec = (oneLine: string) => `# Unit\n\n> One-line: ${oneLine}\n\n## Specs\n\n**S1 — something.**\n> the words\n\n## Tasks\n\n- P1 — do it (validator: \`bun test x\` exits 0)\n  (Implements: S1)\n`;
  const roadmap = (rows: string[]) =>
    [
      "# Roadmap",
      "",
      "## Features",
      "",
      "| NN | Slug | Status | Depends on | Summary |",
      "|----|------|--------|------------|---------|",
      ...rows,
      "",
    ].join("\n");
  repo.write("AGENTS.md", "# Fixture project\n");
  repo.write(".gitattributes", `${PREFIX}/** merge=${DRIVER}\ndocs/ROADMAP.md merge=${DRIVER}\n`);
  repo.write("docs/features/100-base/SPEC.md", spec("the base unit"));
  repo.write("docs/ROADMAP.md", roadmap(["| 100 | `base` | defined | — | the base unit |"]));
  repo.commit("base");
  repo.run(["checkout", "-qb", "incoming"]);
  repo.write("docs/features/101-incoming/SPEC.md", spec("the incoming unit"));
  repo.write("docs/ROADMAP.md", roadmap(["| 100 | `base` | defined | — | the base unit |", "| 101 | `incoming` | defined | — | the incoming unit |"]));
  repo.commit("incoming");
  repo.run(["checkout", "-q", "main"]);
  repo.write("docs/features/102-local/SPEC.md", spec("the local unit"));
  repo.write("docs/ROADMAP.md", roadmap(["| 100 | `base` | defined | — | the base unit |", "| 102 | `local` | defined | — | the local unit |"]));
  repo.commit("local");
  return repo.run(["merge", "--no-edit", "incoming"]);
}

test("a real merge loses its roadmap conflict once the driver is armed, and the regeneration restores the local row (fix #507)", () => {
  const repo = scratch("roadmap-merge-armed");
  try {
    const armed = driver(["--install", "--repo", repo.dir], REPO);
    assert.equal(armed.status, 0, armed.stderr);
    const merge = divergentRoadmap(repo);
    assert.equal(merge.status, 0, `the driver resolves the roadmap conflict: ${merge.stderr}`);
    const merged = repo.read("docs/ROADMAP.md");
    assert.doesNotMatch(merged, /^<<<<<<<|^=======/m, "no marker survives the merge");
    assert.match(merged, /\| 101 \| `incoming` /, "the incoming side's row is the resolution");
    // The driver's note names the regeneration: it re-derives the local branch's
    // row from the unit folder the merge already carried.
    const generate = spawnSync(process.execPath, [CRATE_CLI, "docs-generate", "--root", repo.dir], {
      encoding: "utf8",
    });
    assert.equal(generate.status, 0, generate.stderr + generate.stdout);
    const regenerated = repo.read("docs/ROADMAP.md");
    assert.match(regenerated, /\| 101 \| `incoming` /);
    assert.match(regenerated, /\| 102 \| `local` /, "the local unit's row comes back from its folder");
    const check = spawnSync(process.execPath, [CRATE_CLI, "docs-generate", "--check", "--root", repo.dir], {
      encoding: "utf8",
    });
    assert.equal(check.status, 0, "the merged tree is in sync — the gate's docs-generated-projection step passes");
  } finally {
    repo.cleanup();
  }
});

test("without the driver armed the same roadmap merge keeps its conflict", () => {
  const repo = scratch("roadmap-merge-unarmed");
  try {
    const merge = divergentRoadmap(repo);
    assert.equal(merge.status, 1, "the #269×#505 collision is the defect fix #507 removes");
    assert.match(repo.read("docs/ROADMAP.md"), /^<<<<<<<|^=======/m);
  } finally {
    repo.cleanup();
  }
});

/* ------------------------------------------------------------- one home */

test(".gitattributes covers exactly the surfaces the generator writes", () => {
  const prefix = projectionDir(parseDocsSiteBlock(fs.readFileSync(path.join(REPO, "AGENTS.md"), "utf8")));
  assert.equal(coveredPrefix(REPO), prefix, "the driver reads the directory from the generator instead of restating it");
  const entries = fs
    .readFileSync(path.join(REPO, ".gitattributes"), "utf8")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"));
  // Issue #498 generalizes the pattern by file class: the projection entry keeps
  // its exact pin and the shared-document classes are the closed set the shared
  // driver's own suite pins — a foreign entry in either direction is a defect.
  // The #507 driver's roadmap and logs capabilities stay scratch-fixture
  // capabilities (see the divergentRoadmap cases above); the ROADMAP and LOGS
  // attributes belong to the shared-document classes per the 2026-11-11
  // coordination note and the #498 LOGS reinforcement.
  assert.deepEqual(
    entries,
    [`${prefix}/** merge=${DRIVER}`, ...attributeLines()],
    "the projection entry plus the shared-document registry, exactly — both sides derived, so a class or a destination added once moves both",
  );
});

/* ------------------------------------------- rebase integration (issue #507) */

/**
 * The #498 rebase (2026-11-11): the file-class registry (`agentic-shared-*`)
 * landed on main and owns the `docs/ROADMAP.md` merge attribute. The scaffold
 * must ship the integrated registry verbatim — one claim per path, never a
 * second `docs/ROADMAP.md merge=docs-generated` line.
 */
test("template/.gitattributes carries the integrated registry, exactly once per path", () => {
  const text = fs.readFileSync(path.join(REPO, "template", ".gitattributes"), "utf8");
  const entries = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"));
  assert.deepEqual(
    entries,
    ["docs/generated/** merge=docs-generated", ...attributeLines()],
    "the projection entry plus the shared-document registry, exactly",
  );
});

/**
 * The scaffold's arming step (init-workspace bootstrap + upgrade) drives both
 * driver families of the registry and verifies both config keys — one driver
 * left unarmed is a silent textual merge on a collision-prone surface.
 */
test("init-workspace arms both driver families and verifies both config keys", () => {
  const bootstrap = fs.readFileSync(path.join(REPO, "skills", "init-workspace", "references", "BOOTSTRAP_WRITE.md"), "utf8");
  const upgrade = fs.readFileSync(path.join(REPO, "skills", "init-workspace", "references", "UPGRADE.md"), "utf8");
  for (const [name, text] of [["BOOTSTRAP_WRITE.md", bootstrap], ["UPGRADE.md", upgrade]]) {
    assert.match(text, /docs-generated-merge --install/, `${name} arms the projection driver`);
    assert.match(text, /shared-merge --install/, `${name} arms the shared-document classes`);
    assert.match(text, /merge\.agentic-shared-roadmap\.driver/, `${name} verifies the class driver's config key`);
    assert.doesNotMatch(text, /docs\/ROADMAP\.md merge=docs-generated/, `${name} never re-claims the roadmap attribute for the projection driver`);
  }
});
