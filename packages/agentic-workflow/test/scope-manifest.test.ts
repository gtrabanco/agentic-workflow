#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/scope-manifest/index.ts obligations=contract,failure-path

/**
 * fix/286 — the affecting-path scope manifest, black box over the CLI in a
 * throwaway git repository (#182 AC 3/9 remain the spec via issue #286).
 *
 *   · `sign` emits the manifest: sorted affected paths (branch delta vs base,
 *     minus the non-affecting classes), per-path SHA-256 over the git blob at
 *     the head, base/head revisions, and one scope digest — computed by the
 *     schema package's `sha256HexSync`, never a second hash implementation;
 *   · the non-affecting classes are exactly the named ones — session log and
 *     agent toolstate/memory dirs — and any path matching no named class binds
 *     (fail-closed);
 *   · `verify` re-derives the manifest at a head: a non-affecting delta keeps
 *     the digest fresh, an affecting delta goes stale naming the path.
 */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

/** The crate's entry and the subcommand this suite judges (issue #858): the
 *  `scripts/` forwarder the suite used to spawn is retired. */
const CRATE_CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "packages", "agentic-workflow", "bin", "agentic-workflow.ts");
const CRATE_COMMAND = "scope-manifest";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const script = CRATE_CLI;

const git = (cwd: string, ...args: string[]): string => execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd, encoding: "utf8" }).trim();
const commit = (root: string, files: Record<string, string>, message: string): string => {
  for (const [rel, text] of Object.entries(files)) {
    const abs = path.join(root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, text);
  }
  git(root, "add", "-A", "--", ".");
  git(root, "commit", "-qm", message);
  return git(root, "rev-parse", "HEAD");
};

/** A repo with a base commit, then a branch carrying affecting + foreign work. */
function makeRepo(t: { after: (fn: () => void) => void }): { root: string; base: string; foreign: string; unit: string } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "scope-manifest-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  git(root, "init", "-q", "-b", "main");
  const base = commit(root, { "src/keep.md": "base\n", "docs/LOGS.md": "base log\n" }, "base");
  git(root, "checkout", "-qb", "feat/unit");
  const foreign = commit(root, {
    "docs/LOGS.md": "base log\n\n- session entry (foreign)\n",
    ".serena/project.yml": "cache: fast\n",
    ".engram/memory.md": "recall\n",
    ".pi/agent/state.json": "{}\n",
  }, "chore(foreign): session log + toolstate");
  const unit = commit(root, { "src/feature.ts": "export {};\n" }, "feat: the unit");
  return { root, base, foreign, unit };
}

const run = (root: string, args: string[]): { status: number | null; stdout: string; stderr: string } => spawnSync(process.execPath, [script, CRATE_COMMAND, ...args], {
  cwd: root, encoding: "utf8", timeout: 120000,
});

const sign = (t: unknown, { root, base, head }: { root: string; base: string; head: string }): any => {
  const r = run(root, ["sign", "--base", base, "--head", head, "--root", root]);
  assert.equal(r.status, 0, `sign failed: ${r.stderr}`);
  return JSON.parse(r.stdout);
};

test("sign emits the affecting-path manifest: sorted bound paths, blob digests, scope digest (AC1)", (t) => {
  const f = makeRepo(t);
  const manifest = sign(t, { ...f, head: f.unit });
  assert.equal(manifest.contract, "scope-manifest-v1");
  assert.equal(manifest.base, f.base);
  assert.equal(manifest.head, f.unit);
  const paths = manifest.paths.map((row: { path: string }) => row.path);
  assert.deepEqual(paths, [...paths].sort(), "bound paths are sorted");
  assert.deepEqual(paths, ["src/feature.ts"], "exactly the affecting delta binds — session log and toolstate/memory dirs are excluded");
  for (const row of manifest.paths as Array<{ path: string; digest: string }>) {
    assert.match(row.digest, /^[a-f0-9]{64}$/, "per-path digest is 64-hex");
    const blob = execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "show", `${f.unit}:${row.path}`], { cwd: f.root });
    assert.equal(row.digest, createHash("sha256").update(blob).digest("hex"), "the digest is over the git blob at the head");
  }
  assert.match(manifest.scope, /^[a-f0-9]{64}$/, "the scope digest is 64-hex");
  // determinism: same inputs, same digest — no timestamps, no locale
  assert.equal(sign(t, { ...f, head: f.unit }).scope, manifest.scope);
});


test("fail-closed: a path matching no named class binds even when it looks foreign (AC2)", (t) => {
  const f = makeRepo(t);
  const stray = commit(f.root, { "notes.txt": "looks foreign, is not listed\n" }, "chore: stray note");
  const manifest = sign(t, { ...f, head: stray });
  assert.ok(manifest.paths.some((row: { path: string }) => row.path === "notes.txt"),
    "an unlisted path is affecting — the classes are a closed list");
});

test("verify: fresh at the signed head; a non-affecting delta keeps the digest fresh (AC3)", (t) => {
  const f = makeRepo(t);
  const manifest = sign(t, { ...f, head: f.unit });
  const fresh = run(f.root, ["verify", "--base", f.base, "--head", f.unit, "--scope", manifest.scope, "--root", f.root]);
  assert.equal(fresh.status, 0, `verify must be fresh: ${fresh.stderr}`);
  assert.equal(JSON.parse(fresh.stdout).fresh, true);

  const afterForeign = commit(f.root, { "docs/LOGS.md": "another foreign entry\n" }, "docs(log): foreign entry");
  const still = run(f.root, ["verify", "--base", f.base, "--head", afterForeign, "--scope", manifest.scope, "--root", f.root]);
  assert.equal(still.status, 0, `a non-affecting delta must not move the scope: ${still.stderr}`);
  assert.equal(JSON.parse(still.stdout).fresh, true);
});

test("verify: an affecting delta goes stale naming the path, both for content and appearance (AC3)", (t) => {
  const f = makeRepo(t);
  const manifest = sign(t, { ...f, head: f.unit });

  const changed = commit(f.root, { "src/feature.ts": "export const x = 1;\n" }, "feat: touch a bound path");
  const r1 = run(f.root, ["verify", "--base", f.base, "--head", changed, "--scope", manifest.scope, "--since", f.unit, "--root", f.root]);
  assert.equal(r1.status, 4, "a changed bound path voids the scope");
  const report1 = JSON.parse(r1.stdout);
  assert.equal(report1.fresh, false);
  assert.deepEqual(report1.drift.changed, ["src/feature.ts"], "the drifted path is named");

  const appeared = commit(f.root, { "src/extra.ts": "export {};\n" }, "feat: a new affecting path");
  const r2 = run(f.root, ["verify", "--base", f.base, "--head", appeared, "--scope", manifest.scope, "--since", f.unit, "--root", f.root]);
  assert.equal(r2.status, 4, "a new affecting path voids the scope");
  assert.deepEqual(JSON.parse(r2.stdout).drift.appeared, ["src/extra.ts"]);
});

test("verify: a malformed scope digest is a usage error (exit 1), never fresh", (t) => {
  const f = makeRepo(t);
  const r = run(f.root, ["verify", "--base", f.base, "--head", f.unit, "--scope", "nope", "--root", f.root]);
  assert.equal(r.status, 1);
});

test("batch cat-file --batch: exercises the single-invocation path with multiple affected paths", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "scope-manifest-batch-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  git(root, "init", "-q", "-b", "main");
  // Base commit with one file
  const base = commit(root, { "src/main.ts": "base\n" }, "base");
  // Branch with 8 affected paths (batches exercise the cat-file path)
  git(root, "checkout", "-qb", "feat/batch-test");
  const affected = {
    "src/a.ts": "a\n",
    "src/b.ts": "b\n",
    "src/c.ts": "c\n",
    "src/d.ts": "d\n",
    "src/e.ts": "e\n",
    "src/f.ts": "f\n",
    "src/g.ts": "g\n",
    "src/h.ts": "h\n",
  };
  const head = commit(root, affected, "feat: batch-test files");
  // Sign and verify the manifest
  const r = run(root, ["sign", "--base", base, "--head", head, "--root", root]);
  assert.equal(r.status, 0, `sign failed: ${r.stderr}`);
  const manifest = JSON.parse(r.stdout);
  assert.equal(manifest.contract, "scope-manifest-v1");
  const paths = manifest.paths.map((row: { path: string }) => row.path).sort();
  assert.deepEqual(paths, Object.keys(affected).sort(), "all affected paths present");
  assert.equal(paths.length, 8, "exactly 8 affected paths (batch exercise)");
  // Verify each digest is correct
  for (const row of manifest.paths as Array<{ path: string; digest: string }>) {
    const blob = execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "show", `${head}:${row.path}`], { cwd: root });
    assert.equal(row.digest, createHash("sha256").update(blob).digest("hex"),
      `${row.path}: digest matches git blob`);
  }
  // Verify the scope digest is deterministic
  const r2 = run(root, ["sign", "--base", base, "--head", head, "--root", root]);
  assert.equal(r2.status, 0);
  assert.equal(JSON.parse(r2.stdout).scope, manifest.scope, "scope digest is deterministic");
});

test("batch path: mixed affected + non-affecting paths", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "scope-manifest-mixed-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  git(root, "init", "-q", "-b", "main");
  const base = commit(root, { "docs/LOGS.md": "base\n" }, "base");
  git(root, "checkout", "-qb", "feat/mixed");
  const head = commit(root, {
    "src/one.ts": "one\n",
    "docs/LOGS.md": "updated log\n",
    "src/two.ts": "two\n",
    ".pi/state.json": "{}\n",
  }, "feat: mixed paths");
  const r = run(root, ["sign", "--base", base, "--head", head, "--root", root]);
  assert.equal(r.status, 0, `sign failed: ${r.stderr}`);
  const manifest = JSON.parse(r.stdout);
  const paths = manifest.paths.map((row: { path: string }) => row.path);
  assert.deepEqual(paths, ["src/one.ts", "src/two.ts"],
    "only affected paths present; non-affecting dirs excluded");
});

test("the ceremony-bookkeeping class is closed and named", async () => {
  const mod = await import("../src/scope-manifest/index.ts");
  assert.deepEqual([...mod.CEREMONY_BOOKKEEPING_PATHS], ["docs/LOGS.md", "docs/ROADMAP.md", "CHANGELOG.md"]);
  for (const pathname of [
    "docs/LOGS.md",
    "docs/ROADMAP.md",
    "CHANGELOG.md",
    ".agentic-workflow/gate/gate-receipt.json",
    "docs/generated/units.md",
    "docs/fix/334-pre-commit-sandbox-leak/review-findings.md",
    "docs/features/698-toy-unit/planning-obligations.md",
  ]) {
    assert.equal(mod.isCeremonyBookkeeping(pathname), true, `${pathname} is ceremony bookkeeping`);
  }
  for (const pathname of [
    "docs/workflow/SETUP.md",
    "README.md",
    "packages/agentic-workflow/src/core.mjs",
    "skills/fold-findings/SKILL.md",
    "template/docs/features/_TEMPLATE/SPEC.md",
    "packages/agentic-workflow/src/repair-receipt/index.ts",
  ]) {
    assert.equal(mod.isCeremonyBookkeeping(pathname), false, `${pathname} is not bookkeeping`);
  }
});

test("the journal fragment carrier and the relay packet home are non-affecting ceremony surfaces (a log-session push must not void a review receipt)", (t) => {
  const f = makeRepo(t);
  // The workflow's own bookkeeping: a log-session fragment and a relay packet
  // write ride any branch after a review, and neither is a surface a review
  // signed (the PR #1048 reproduction: an R5 pass receipt staled on a
  // +6-line journal commit).
  const carrier = commit(f.root, {
    ".agentic-workflow/journal/20261218T161807Z-fix-narrative-local.md": "## entry\n",
    ".agentic-workflow/relays/x-unit/status.md": "State: Active\n",
  }, "docs(log): session journal fragment + relay baton");
  const manifest = sign(t, { ...f, head: carrier });
  const paths = manifest.paths.map((row: { path: string }) => row.path);
  assert.deepEqual(paths, ["src/feature.ts"],
    "only the unit's own file binds — the two ceremony surfaces are excluded");
  // A non-named .agentic-workflow subdir stays fail-closed.
  const scratch = commit(f.root, { ".agentic-workflow/tmp/scratch.md": "scratch\n" }, "chore: tmp scratch (fail-closed check)");
  const withScratch = sign(t, { ...f, head: scratch });
  assert.ok(withScratch.paths.some((row: { path: string }) => row.path === ".agentic-workflow/tmp/scratch.md"),
    "a non-named .agentic-workflow subdir stays fail-closed (tmp binds)");
});

test("verify: a journal-fragment delta keeps a signed scope fresh", (t) => {
  const f = makeRepo(t);
  const manifest = sign(t, { ...f, head: f.unit });
  const after = commit(f.root, {
    ".agentic-workflow/journal/20261218T170000Z-fix-narrative-local.md": "## entry\n",
  }, "docs(log): journal fragment after the review");
  const still = run(f.root, ["verify", "--base", f.base, "--head", after, "--scope", manifest.scope, "--root", f.root]);
  assert.equal(still.status, 0, `a journal-only delta must keep the scope fresh: ${still.stdout} ${still.stderr}`);
  assert.equal(JSON.parse(still.stdout).fresh, true);
});

test("the scope digest is unchanged for every published class", async () => {
  const mod = await import("../src/scope-manifest/index.ts");
  // The new matcher never feeds the signer: a bookkeeping path still binds.
  assert.equal(mod.isNonAffecting("docs/ROADMAP.md"), false);
  assert.equal(mod.isNonAffecting("docs/LOGS.md"), true);
  assert.equal(mod.isNonAffecting(".pi/state.json"), true);
  // The digest is over the manifest object and never binds the head.
  const manifest = { base: "main", head: "a".repeat(40), paths: [{ path: "docs/ROADMAP.md", digest: "b".repeat(64) }] };
  assert.equal(mod.scopeDigestOf(manifest), mod.scopeDigestOf({ ...manifest, head: "c".repeat(40) }));
});
