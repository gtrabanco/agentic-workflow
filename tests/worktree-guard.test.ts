#!/usr/bin/env node
// test-obligation: protects=scripts/worktree-guard.ts obligations=contract,failure-path

/**
 * worktree-guard.test.ts — the fixture corpus for `scripts/worktree-guard.ts`
 * (issue #476).
 *
 * The guard audits `git worktree list`: corrupted links (`CORRUPTED` — a
 * registered worktree whose `.git` link file vanished, the failure whose
 * symptom is git administration bleeding into the working tree), entries
 * whose directory vanished (`PRUNABLE`), worktrees outside the legal home
 * (`OUTSIDE`), detached HEADs (`DETACHED`, skipped while a rebase/merge is in
 * progress) and the leftover signature of a finished unit: a clean tree on a
 * branch already merged into the base (`STALE`). `--prune` fixes what it can
 * — `git worktree repair` for corrupted links (non-destructive), `git
 * worktree prune` for vanished entries, `git worktree remove` for clean ones
 * — never deletes a branch and never touches the primary checkout; a dirty
 * worktree is reported, never removed.
 *
 * The fixtures model a healthy layout: worktrees live under `<root>/wts`
 * (the `--home` the cases pass), so each worktree carries its own `.git`
 * link file and the git administration stays in the repository's
 * `.git/worktrees` — the collision that produces the corrupted state is what
 * the CORRUPTED cases create deliberately. Every case builds a throwaway git
 * repository (the `run-root-suite` fixture pattern — signing neutralized,
 * `mktemp -d` under `TMPDIR || /var/tmp`, removed in a `finally`). The
 * shipped tree is never scanned from this suite; the local-gate step
 * (`worktree-guard`) does that on every push.
 *
 * Issue #913 adds the audited scope: `--scope <ref|path>` (repeatable) narrows
 * *what blocks*, never what is checked — every signature stays enforced on a
 * worktree inside the scope, while a foreign one is a `REPORT … · foreign to the
 * audited scope` line. The scope's ref half follows the branch↔flat-name law
 * (`fix/913-x` owns `.worktrees/fix-913-x`), so a mid-recreate worktree of the
 * pushed unit is still judged. Beside it, `worktree-session@1` stamps let the
 * guard tell a live session's in-flight worktree (`REPORT … — LIVE`, never
 * pruned) from an orphan (the finding as before).
 *
 * Usage
 *   bun test tests/worktree-guard.test.ts     (the per-file bun-first rule)
 *   node --test tests/worktree-guard.test.ts  (the guaranteed fallback)
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync, type SpawnSyncOptions } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GUARD = path.join(repoRoot, "scripts/worktree-guard.ts");
const tmpBase = process.env.TMPDIR || "/var/tmp";

interface Repo {
  root: string;
  git: (args: string[], opts?: SpawnSyncOptions) => string;
}

interface GuardResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

interface SessionFields {
  session: string;
  pid: number;
  host: string;
  updated: number;
}

interface ParsedReport {
  code?: string;
  path?: string;
}

/** A throwaway git repository (branch main, one seed commit) plus helpers. */
function withRepo(run: (repo: Repo) => void): void {
  const root = fs.mkdtempSync(path.join(tmpBase, "worktree-guard-"));
  try {
    const git = (args: string[], opts: SpawnSyncOptions = {}): string => {
      const result = spawnSync("git", ["-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd: root, encoding: "utf8", ...opts });
      assert.equal(result.status, 0, `git ${args.join(" ")} failed:\n${result.stderr}`);
      return result.stdout as string;
    };
    git(["init", "-b", "main"]);
    fs.writeFileSync(path.join(root, "README.md"), "# fixture\n");
    git(["add", "."]);
    git(["commit", "-m", "chore: fixture seed"]);
    // These cases audit and repair the finding vocabulary itself, so the prune
    // policy gate (issue #693) is set open here; the gate has its own suite
    // and its own deny/ask cases in `tests/worktree-prune-guard.test.mjs`.
    git(["config", "aw.worktreePrunePolicy", "allow"]);
    return run({ root, git });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

/** Add a healthy worktree inside the fixture's legal home (`<root>/wts`):
 *  its own `.git` link file, git administration in `<root>/.git/worktrees`. */
function addWorktree(git: Repo["git"], root: string, name: string, args: string[] = []): string {
  const target = path.join(root, "wts", name);
  git(["worktree", "add", ...args, target]);
  return target;
}

function guard(root: string, args: string[] = []): GuardResult {
  const result = spawnSync(process.execPath, [GUARD, "--repo", root, "--home", path.join(root, "wts"), ...args], {
    encoding: "utf8",
  });
  assert.equal(result.status !== null, true, `the guard spawned (stderr: ${result.stderr})`);
  return result as GuardResult;
}

/** Run the guard with no `--home`: the default-home cases read the shipped
 *  default (`<repo>/.worktrees` since issue #505), never a test override. */
function guardDefault(root: string, args: string[] = []): GuardResult {
  const result = spawnSync(process.execPath, [GUARD, "--repo", root, ...args], {
    encoding: "utf8",
  });
  assert.equal(result.status !== null, true, `the guard spawned (stderr: ${result.stderr})`);
  return result as GuardResult;
}

/** Escape a path for a `new RegExp` match against a guard output line. */
function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

test("a clean worktree on an unmerged branch inside the legal home is healthy", () => {
  withRepo(({ root, git }) => {
    const live = addWorktree(git, root, "live", ["-b", "feat/live"]);
    assert.equal(fs.existsSync(path.join(live, ".git")), true, "the worktree carries its .git link");
    git(["-C", live, "commit", "--allow-empty", "-m", "wip"]);
    const result = guard(root);
    assert.equal(result.status, 0, `exit 0 (stdout: ${result.stdout})`);
    assert.match(result.stdout, /verdict: PASS/);
    assert.match(result.stdout, /2 worktree\(s\)/);
  });
});

test("a worktree whose .git link is severed is a CORRUPTED finding --prune repairs", () => {
  withRepo(({ root, git }) => {
    const target = addWorktree(git, root, "severed", ["-b", "feat/severed"]);
    git(["-C", target, "commit", "--allow-empty", "-m", "wip"]);
    fs.rmSync(path.join(target, ".git"));
    const result = guard(root);
    assert.equal(result.status, 1);
    assert.match(result.stdout, /FINDING .* — CORRUPTED/);

    const fixed = guard(root, ["--prune"]);
    assert.equal(fixed.status, 0, `the repair is non-destructive and succeeds (stdout: ${fixed.stdout})`);
    assert.match(fixed.stdout, /REPAIRED/);
    assert.equal(fs.existsSync(path.join(target, ".git")), true, "the .git link is back");
    assert.equal(git(["-C", target, "rev-parse", "HEAD"]).trim().length, 40, "the worktree resolves HEAD again");
  });
});

test("a worktree whose directory vanished is a PRUNABLE finding", () => {
  withRepo(({ root, git }) => {
    // Outside the legal home: only then do the admin metadata outlive the
    // directory (inside the home the two are separate, and a vanished
    // directory leaves the registration dangling either way).
    const vanished = path.join(root, "vanished-wt");
    git(["worktree", "add", "-b", "feat/vanished", vanished]);
    fs.rmSync(vanished, { recursive: true, force: true });
    const result = guard(root);
    assert.equal(result.status, 1);
    assert.match(result.stdout, /FINDING .* — PRUNABLE/);
    assert.match(result.stdout, /verdict: FAIL/);
  });
});

test("a detached worktree inside the legal home is a DETACHED finding", () => {
  withRepo(({ root, git }) => {
    addWorktree(git, root, "detached", ["--detach"]);
    const result = guard(root);
    assert.equal(result.status, 1);
    assert.match(result.stdout, /FINDING .* — DETACHED/);
  });
});

test("a worktree outside the legal home is a report-only line, never a finding", () => {
  withRepo(({ root, git }) => {
    const outside = path.join(root, "outside-wt");
    git(["worktree", "add", "-b", "feat/outside", outside]);
    const result = guard(root);
    assert.equal(result.status, 0, `a location the owner chose never blocks (stdout: ${result.stdout})`);
    assert.match(result.stdout, /REPORT .* — OUTSIDE/);
    assert.match(result.stdout, /verdict: PASS/);
  });
});

test("a clean worktree on a branch merged into the base is a STALE finding", () => {
  withRepo(({ root, git }) => {
    const target = addWorktree(git, root, "done", ["-b", "feat/done"]);
    git(["-C", target, "commit", "--allow-empty", "-m", "merged work"]);
    git(["merge", "-q", "--ff-only", "feat/done"]);
    const result = guard(root);
    assert.equal(result.status, 1);
    assert.match(result.stdout, /FINDING .* — STALE: branch feat\/done is merged into main/);
  });
});

test("a dirty worktree carries a dirty marker and --prune never removes it", () => {
  withRepo(({ root, git }) => {
    const target = addWorktree(git, root, "dirty", ["-b", "feat/dirty"]);
    fs.writeFileSync(path.join(target, "scratch.txt"), "untracked\n");
    git(["merge", "-q", "--ff-only", "feat/dirty"]);
    const result = guard(root, ["--prune"]);
    assert.equal(result.status, 1, `a dirty finding is not fixable (stdout: ${result.stdout})`);
    assert.match(result.stdout, /FINDING .* — STALE: branch feat\/dirty is merged into main · dirty/);
    assert.match(result.stdout, /SKIP .* — dirty; remove manually/);
    assert.equal(fs.existsSync(target), true, "the dirty worktree stays");
  });
});

test("--prune repairs the corrupted link and removes prunable, detached, outside and stale worktrees", () => {
  withRepo(({ root, git }) => {
    const severed = addWorktree(git, root, "severed", ["-b", "feat/severed"]);
    git(["-C", severed, "commit", "--allow-empty", "-m", "wip"]);
    fs.rmSync(path.join(severed, ".git"));
    const vanished = path.join(root, "vanished-wt");
    git(["worktree", "add", "-b", "feat/vanished", vanished]);
    fs.rmSync(vanished, { recursive: true, force: true });
    const detached = addWorktree(git, root, "detached", ["--detach"]);
    const outside = path.join(root, "outside-wt");
    git(["worktree", "add", "-b", "feat/outside", outside]);
    const done = addWorktree(git, root, "done", ["-b", "feat/done"]);
    git(["merge", "-q", "--ff-only", "feat/done"]);

    const result = guard(root, ["--prune"]);
    assert.equal(result.status, 0, `every fixable finding is fixed (stdout: ${result.stdout})`);
    assert.match(result.stdout, /verdict: PASS/);
    assert.match(result.stdout, /REPAIRED/);
    assert.equal(fs.existsSync(path.join(severed, ".git")), true, "the corrupted link is repaired");
    assert.equal(fs.existsSync(detached), false, "the detached worktree is removed");
    assert.equal(fs.existsSync(outside), true, "the outside worktree is report-only and stays");
    assert.equal(fs.existsSync(done), false, "the stale worktree is removed");
    assert.match(result.stdout, /SUGGEST git branch -D feat\/done/, "the branch-delete suggestion names the branch");

    const after = guard(root);
    assert.equal(after.status, 0, `a re-run after the prune is clean (stdout: ${after.stdout})`);
  });
});

test("--json emits one JSON object with the findings", () => {
  withRepo(({ root, git }) => {
    addWorktree(git, root, "detached", ["--detach"]);
    const result = guard(root, ["--json"]);
    assert.equal(result.status, 1);
    const parsed = JSON.parse(result.stdout);
    assert.equal(parsed.verdict, "FAIL");
    assert.equal(parsed.findings.length, 1);
    assert.equal(parsed.findings[0].code, "DETACHED");
  });
});

test("a worktree inside .git/worktrees is an ADMIN_NAMESPACE finding --prune never removes or moves it", () => {
  withRepo(({ root, git }) => {
    // The lethal layout: the working tree sits in git's private worktree-admin
    // namespace, so any `git worktree prune` deletes the container recursively
    // (exit 0, silent) — the guard must flag it, never certify it as legal.
    fs.mkdirSync(path.join(root, ".git", "worktrees", "fix"), { recursive: true });
    const nested = path.join(root, ".git", "worktrees", "fix", "493-x");
    git(["worktree", "add", "-b", "fix/493-x", nested]);
    fs.writeFileSync(path.join(nested, "precious.txt"), "uncommitted work\n");
    const result = guardDefault(root);
    assert.equal(result.status, 1, `the lethal layout blocks (stdout: ${result.stdout})`);
    assert.match(result.stdout, /FINDING \.git\/worktrees\/fix\/493-x — ADMIN_NAMESPACE/);

    const pruned = guardDefault(root, ["--prune"]);
    assert.equal(pruned.status, 1, `relocating a live checkout is the owner's call, never --prune's (stdout: ${pruned.stdout})`);
    assert.match(pruned.stdout, /SKIP .* — relocate/);
    assert.equal(fs.existsSync(path.join(nested, "precious.txt")), true, "the uncommitted work survives --prune");
  });
});

test("two worktrees under .git/worktrees whose basenames collide are both ADMIN_NAMESPACE findings", () => {
  withRepo(({ root, git }) => {
    // git names the admin dir after the path's basename, so feat/493-x and
    // fix/493-x become 493-x and 493-x1 — an admin-to-tree mapping no tool
    // can follow. Both trees are findings regardless of the collision.
    fs.mkdirSync(path.join(root, ".git", "worktrees", "feat"), { recursive: true });
    fs.mkdirSync(path.join(root, ".git", "worktrees", "fix"), { recursive: true });
    const feat = path.join(root, ".git", "worktrees", "feat", "493-x");
    const fix = path.join(root, ".git", "worktrees", "fix", "493-x");
    git(["worktree", "add", "-b", "feat/493-x", feat]);
    git(["worktree", "add", "-b", "fix/493-x", fix]);
    const result = guardDefault(root);
    assert.equal(result.status, 1);
    const adminFindings = result.stdout.split("\n").filter((line) => line.includes("— ADMIN_NAMESPACE"));
    assert.equal(adminFindings.length, 2, `both nested trees flag (stdout: ${result.stdout})`);
    assert.ok(adminFindings.some((line) => line.includes(".git/worktrees/feat/493-x")), "the feat tree flags");
    assert.ok(adminFindings.some((line) => line.includes(".git/worktrees/fix/493-x")), "the fix tree flags");
  });
});

test("the default legal home is <repo>/.worktrees and other locations stay report-only", () => {
  withRepo(({ root, git }) => {
    const home = path.join(root, ".worktrees", "fix-493-x");
    git(["worktree", "add", "-b", "fix/493-x", home]);
    git(["-C", home, "commit", "--allow-empty", "-m", "wip"]);
    const elsewhere = path.join(root, "elsewhere-wt");
    git(["worktree", "add", "-b", "feat/elsewhere", elsewhere]);
    const result = guardDefault(root);
    assert.equal(result.status, 0, `the shipped home never blocks (stdout: ${result.stdout})`);
    assert.doesNotMatch(result.stdout, /REPORT \.worktrees\/fix-493-x/, "the .worktrees tree is inside the legal home");
    assert.match(result.stdout, /REPORT elsewhere-wt — OUTSIDE/, "a location the owner chose is still report-only");
  });
});

/* ---------------------------------- issue #913 — the audited scope and attribution */

/** Write the pi extension's session stamp into `name`'s git admin dir, in the
 *  `worktree-session@1` shape its writer owns
 *  (`packages/pi-agentic-workflow/src/worktree-session.ts`). The guard reads the
 *  file, never the writer, so the fixture spells it exactly as the reader does. */
function stampSession(root: string, name: string, fields: SessionFields): string {
  const dir = path.join(root, ".git", "worktrees", name);
  fs.writeFileSync(path.join(dir, "aw-session.json"), `${JSON.stringify({ contract: "worktree-session@1", ...fields })}\n`);
  return path.join(dir, "aw-session.json");
}

test("#913 a foreign merged-and-clean worktree reports instead of bouncing another unit's push", () => {
  withRepo(({ root, git }) => {
    // The incident (issue #913 S7): unit X's finished worktree is legitimately
    // STALE — merged, clean, its owner has not removed it yet — and unit Y's
    // push died on it. With the scope, X is a report line and Y's push passes.
    const foreign = addWorktree(git, root, "foreign", ["-b", "feat/foreign"]);
    git(["-C", foreign, "commit", "--allow-empty", "-m", "foreign work"]);
    git(["merge", "-q", "--ff-only", "feat/foreign"]);
    const own = addWorktree(git, root, "own", ["-b", "feat/own"]);
    git(["-C", own, "commit", "--allow-empty", "-m", "own work"]);

    const scoped = guard(root, ["--scope", "feat/own"]);
    assert.equal(scoped.status, 0, `the pushed unit's scope is clean (stdout: ${scoped.stdout})`);
    assert.match(scoped.stdout, /REPORT wts\/foreign — STALE: branch feat\/foreign is merged into main · foreign to the audited scope/);
    assert.doesNotMatch(scoped.stdout, /FINDING/, "a foreign leftover never blocks");
    assert.match(scoped.stdout, /verdict: PASS/);
  });
});

test("#913 every signature stays enforced inside the audited scope", () => {
  withRepo(({ root, git }) => {
    const foreign = addWorktree(git, root, "foreign", ["-b", "feat/foreign"]);
    git(["-C", foreign, "commit", "--allow-empty", "-m", "foreign work"]);
    git(["merge", "-q", "--ff-only", "feat/foreign"]);
    const own = addWorktree(git, root, "own", ["-b", "feat/own"]);
    git(["-C", own, "commit", "--allow-empty", "-m", "own work"]);
    git(["merge", "-q", "--ff-only", "feat/own"]);

    const scoped = guard(root, ["--scope", "feat/own"]);
    assert.equal(scoped.status, 1, `the scope's own leftover still blocks (stdout: ${scoped.stdout})`);
    assert.match(scoped.stdout, /FINDING wts\/own — STALE: branch feat\/own is merged into main/);
    assert.match(scoped.stdout, /REPORT wts\/foreign — STALE/);
    assert.match(scoped.stdout, /verdict: FAIL/);
  });
});

test("#913 the branch-to-flat-name law puts the pushed ref's own worktree in scope", () => {
  withRepo(({ root, git }) => {
    // A worktree of the pushed unit mid-recreate has no branch line, so only the
    // flat-name mapping (fix/913-x → .worktrees/fix-913-x) can recognise it. The
    // other detached worktree must stay foreign, which is what proves the
    // mapping did the work.
    const flat = path.join(root, ".worktrees", "fix-913-own");
    git(["worktree", "add", "--detach", flat]);
    const other = path.join(root, ".worktrees", "other-detached");
    git(["worktree", "add", "--detach", other]);

    const scoped = guardDefault(root, ["--scope", "fix/913-own"]);
    assert.equal(scoped.status, 1, `the flat-named worktree blocks (stdout: ${scoped.stdout})`);
    assert.match(scoped.stdout, /FINDING \.worktrees\/fix-913-own — DETACHED/);
    assert.match(scoped.stdout, /REPORT \.worktrees\/other-detached — DETACHED: .*foreign to the audited scope/);
  });
});

test("#913 a scope may name a path, so the gate can scope to the pushing checkout", () => {
  withRepo(({ root, git }) => {
    const own = addWorktree(git, root, "own", ["-b", "feat/own"]);
    git(["-C", own, "commit", "--allow-empty", "-m", "own work"]);
    git(["merge", "-q", "--ff-only", "feat/own"]);
    const foreign = addWorktree(git, root, "foreign", ["-b", "feat/foreign"]);
    git(["-C", foreign, "commit", "--allow-empty", "-m", "foreign work"]);
    git(["merge", "-q", "--ff-only", "feat/foreign"]);

    const scoped = guard(root, ["--scope", own]);
    assert.equal(scoped.status, 1, `the named path blocks (stdout: ${scoped.stdout})`);
    assert.match(scoped.stdout, /FINDING wts\/own — STALE/);
    assert.match(scoped.stdout, /REPORT wts\/foreign — STALE/);
  });
});

test("#913 --prune under a scope removes only what the scope owns", () => {
  withRepo(({ root, git }) => {
    const own = addWorktree(git, root, "own", ["-b", "feat/own"]);
    git(["-C", own, "commit", "--allow-empty", "-m", "own work"]);
    git(["merge", "-q", "--ff-only", "feat/own"]);
    const foreign = addWorktree(git, root, "foreign", ["-b", "feat/foreign"]);
    git(["-C", foreign, "commit", "--allow-empty", "-m", "foreign work"]);
    git(["merge", "-q", "--ff-only", "feat/foreign"]);

    const pruned = guard(root, ["--scope", "feat/own", "--prune"]);
    assert.equal(pruned.status, 0, `the scope's own leftover is removed (stdout: ${pruned.stdout})`);
    assert.equal(fs.existsSync(own), false, "the scoped leftover is gone");
    assert.equal(fs.existsSync(foreign), true, "another session's worktree is never removed by this scope");
    assert.match(pruned.stdout, /REPORT wts\/foreign — STALE/);
    assert.match(pruned.stdout, /verdict: PASS/);
  });
});

test("#913 a live session stamp is a report line the sweep never removes", () => {
  withRepo(({ root, git }) => {
    const target = addWorktree(git, root, "live", ["-b", "feat/live"]);
    git(["-C", target, "commit", "--allow-empty", "-m", "in flight"]);
    git(["merge", "-q", "--ff-only", "feat/live"]);
    // A live owner: this process's own pid on this host — the attribute the
    // extension writes, whatever the stamp's age (§ D1: pid alive OR fresh).
    stampSession(root, "live", { session: "session-live", pid: process.pid, host: os.hostname(), updated: 0 });

    const result = guard(root);
    assert.equal(result.status, 0, `a live session's worktree never blocks (stdout: ${result.stdout})`);
    assert.match(result.stdout, /REPORT wts\/live — LIVE: STALE: branch feat\/live is merged into main · session session-live/);
    assert.doesNotMatch(result.stdout, /FINDING/);
    assert.match(result.stdout, /verdict: PASS/);

    const pruned = guard(root, ["--prune"]);
    assert.equal(pruned.status, 0, `the sweep leaves it alone (stdout: ${pruned.stdout})`);
    assert.match(pruned.stdout, /SKIP wts\/live — live session session-live/);
    assert.equal(fs.existsSync(target), true, "an in-flight worktree survives --prune");
  });
});

test("#913 a fresh stamp from another host is live for its ttl, and --live-ttl 0 disables that half", () => {
  withRepo(({ root, git }) => {
    const target = addWorktree(git, root, "fresh", ["-b", "feat/fresh"]);
    git(["-C", target, "commit", "--allow-empty", "-m", "in flight"]);
    git(["merge", "-q", "--ff-only", "feat/fresh"]);
    // Another host, an unattributable pid: only the stamp's age can answer.
    stampSession(root, "fresh", { session: "session-fresh", pid: 4242, host: "another-host.invalid", updated: Date.now() });

    const result = guard(root);
    assert.equal(result.status, 0, `a fresh stamp is live (stdout: ${result.stdout})`);
    assert.match(result.stdout, /REPORT wts\/fresh — LIVE: .*session session-fresh/);

    const expired = guard(root, ["--live-ttl", "0"]);
    assert.equal(expired.status, 1, `--live-ttl 0 keeps the age rule out of the answer (stdout: ${expired.stdout})`);
    assert.match(expired.stdout, /FINDING wts\/fresh — STALE/);
  });
});

test("#913 a dead stamp never launders the finding, and the sweep reclaims it", () => {
  withRepo(({ root, git }) => {
    const target = addWorktree(git, root, "dead", ["-b", "feat/dead"]);
    git(["-C", target, "commit", "--allow-empty", "-m", "finished long ago"]);
    git(["merge", "-q", "--ff-only", "feat/dead"]);
    stampSession(root, "dead", { session: "session-gone", pid: 4242, host: "another-host.invalid", updated: Date.now() - 10 * 60 * 60 * 1000 });

    const result = guard(root);
    assert.equal(result.status, 1, `an orphaned worktree still blocks (stdout: ${result.stdout})`);
    assert.match(result.stdout, /FINDING wts\/dead — STALE: branch feat\/dead is merged into main/);

    const pruned = guard(root, ["--prune"]);
    assert.equal(pruned.status, 0, `the orphan is reclaimed (stdout: ${pruned.stdout})`);
    assert.equal(fs.existsSync(target), false, "a dead stamp does not protect the directory");
  });
});

test("#913 an unreadable stamp is no attribution, never an excuse", () => {
  withRepo(({ root, git }) => {
    const target = addWorktree(git, root, "broken", ["-b", "feat/broken"]);
    git(["-C", target, "commit", "--allow-empty", "-m", "finished"]);
    git(["merge", "-q", "--ff-only", "feat/broken"]);
    fs.writeFileSync(path.join(root, ".git", "worktrees", "broken", "aw-session.json"), "{ not json");

    const result = guard(root);
    assert.equal(result.status, 1, `a broken stamp answers today's finding (stdout: ${result.stdout})`);
    assert.match(result.stdout, /FINDING wts\/broken — STALE/);
  });
});

test("#913a a scope token that matches nothing is reported, never silent", () => {
  withRepo(({ root, git }) => {
    // The correction batch (external-verify 2026-12-14, advisory 1): a scope
    // naming no worktree used to degrade every signature to a foreign REPORT
    // and answer PASS with no word about the token — the operator's only
    // answer sheet said nothing about the scope it was handed. The unmatched
    // token is now its own report line; nothing else changes (nothing the
    // scope owns is broken, so the verdict is still PASS).
    const foreign = addWorktree(git, root, "foreign", ["-b", "feat/foreign"]);
    git(["-C", foreign, "commit", "--allow-empty", "-m", "foreign work"]);
    git(["merge", "-q", "--ff-only", "feat/foreign"]);

    const scoped = guard(root, ["--scope", "fix/never-created"]);
    assert.equal(scoped.status, 0, `nothing the scope owns is broken (stdout: ${scoped.stdout}`);
    assert.match(scoped.stdout, /REPORT fix\/never-created — SCOPE: matched no worktree/);
    assert.match(scoped.stdout, /REPORT wts\/foreign — STALE: .*foreign to the audited scope/);
    assert.match(scoped.stdout, /verdict: PASS/);

    const json = guard(root, ["--scope", "fix/never-created", "--json"]);
    assert.equal(json.status, 0);
    const parsed = JSON.parse(json.stdout) as { reports: ParsedReport[] };
    assert.equal(parsed.reports.some((report) => report.code === "SCOPE" && report.path === "fix/never-created"), true, `the json carries the unmatched scope (${json.stdout})`);
  });
});

test("#913a a foreign OUTSIDE report carries the scope suffix and a live stamp is seen outside the legal home", () => {
  withRepo(({ root, git }) => {
    // G-A (the loop): OUTSIDE pushed its report directly, bypassing emit(), so
    // a foreign one missed the suffix every other foreign signature carries
    // and a live stamp on it was invisible. OUTSIDE itself never blocks, in
    // or out of scope — only its report line changes.
    const outside = addWorktree(git, root, "../outside-live", ["-b", "feat/outside"]);
    git(["-C", outside, "commit", "--allow-empty", "-m", "work"]);
    git(["merge", "-q", "--ff-only", "feat/outside"]);
    stampSession(root, "outside-live", { session: "session-out", pid: process.pid, host: os.hostname(), updated: 0 });
    const stray = addWorktree(git, root, "../outside-stray", ["-b", "feat/stray"]);
    git(["-C", stray, "commit", "--allow-empty", "-m", "stray"]);

    const scoped = guard(root, ["--scope", "feat/stray"]);
    assert.equal(scoped.status, 0, `OUTSIDE never blocks (stdout: ${scoped.stdout}`);
    assert.match(scoped.stdout, /REPORT outside-live — LIVE: OUTSIDE: .*session session-out · foreign to the audited scope/);
    assert.match(scoped.stdout, /REPORT outside-stray — OUTSIDE: outside the legal home .*$/m, "the in-scope report stays plain");

    const unscoped = guard(root);
    assert.equal(unscoped.status, 0, `a live stamp never blocks on the sweep (stdout: ${unscoped.stdout}`);
    assert.match(unscoped.stdout, /REPORT outside-live — LIVE: OUTSIDE/);
    assert.match(unscoped.stdout, /REPORT outside-stray — OUTSIDE: outside the legal home/, "the unstamped stray keeps today's report");
  });
});

test("#913a --prune under a scope skips only the live worktrees its scope owns", () => {
  withRepo(({ root, git }) => {
    // G-B (the loop): the live-skip loop copied every LIVE report into the
    // SKIP lines, including foreign ones a scoped prune would never touch.
    const own = addWorktree(git, root, "own-live", ["-b", "feat/own-live"]);
    git(["-C", own, "commit", "--allow-empty", "-m", "work"]);
    git(["merge", "-q", "--ff-only", "feat/own-live"]);
    stampSession(root, "own-live", { session: "session-own", pid: process.pid, host: os.hostname(), updated: 0 });
    const foreign = addWorktree(git, root, "foreign-live", ["-b", "feat/foreign-live"]);
    git(["-C", foreign, "commit", "--allow-empty", "-m", "work"]);
    git(["merge", "-q", "--ff-only", "feat/foreign-live"]);
    stampSession(root, "foreign-live", { session: "session-foreign", pid: process.pid, host: os.hostname(), updated: 0 });

    const scoped = guard(root, ["--scope", "feat/own-live", "--prune"]);
    assert.equal(scoped.status, 0, `the scoped run passes (stdout: ${scoped.stdout}`);
    assert.match(scoped.stdout, /SKIP wts\/own-live — live session session-own/);
    assert.doesNotMatch(scoped.stdout, /SKIP .*session-foreign/, "a foreign live worktree is never at risk, so it is never skipped");
    assert.equal(fs.existsSync(foreign), true);

    const swept = guard(root, ["--prune"]);
    assert.equal(swept.status, 0, `the whole-repo sweep skips both (stdout: ${swept.stdout}`);
    assert.match(swept.stdout, /SKIP wts\/own-live — live session session-own/);
    assert.match(swept.stdout, /SKIP wts\/foreign-live — live session session-foreign/);
  });
});

test("#913 --json carries the audited scopes beside the findings and reports", () => {
  withRepo(({ root, git }) => {
    const foreign = addWorktree(git, root, "foreign", ["-b", "feat/foreign"]);
    git(["-C", foreign, "commit", "--allow-empty", "-m", "foreign work"]);
    git(["merge", "-q", "--ff-only", "feat/foreign"]);
    const own = addWorktree(git, root, "own", ["-b", "feat/own"]);
    git(["-C", own, "commit", "--allow-empty", "-m", "own work"]);

    const result = guard(root, ["--scope", "feat/own", "--json"]);
    assert.equal(result.status, 0, `the scope is clean (stdout: ${result.stdout})`);
    const parsed = JSON.parse(result.stdout);
    assert.deepEqual(parsed.scopes, ["feat/own"], "the answer names what it audited");
    assert.equal(parsed.findings.length, 0);
    assert.equal(parsed.reports.length, 1);
    assert.equal(parsed.reports[0].code, "STALE");
    assert.equal(parsed.verdict, "PASS");
  });
});

test("an unknown flag is a usage error", () => {
  withRepo(({ root }) => {
    assert.equal(guard(root, ["--bogus"]).status, 2);
  });
});

test("a target that is not a git repository is a usage error", () => {
  const notRepo = fs.mkdtempSync(path.join(tmpBase, "worktree-guard-nogit-"));
  try {
    const result = spawnSync(process.execPath, [GUARD, "--repo", notRepo], { encoding: "utf8" });
    assert.equal(result.status, 2);
  } finally {
    fs.rmSync(notRepo, { recursive: true, force: true });
  }
});

test("os.tmpdir() is a real directory this suite may rely on", () => {
  assert.equal(fs.existsSync(os.tmpdir()), true);
});

test("--prune under a deny policy reclaims nothing and reports the refusal", () => {
  withRepo(({ root, git }) => {
    // The fixture opens the gate; this case is the one that closes it.
    git(["config", "aw.worktreePrunePolicy", "deny"]);
    const vanished = path.join(root, "vanished-wt");
    git(["worktree", "add", "-b", "feat/vanished", vanished]);
    fs.rmSync(vanished, { recursive: true, force: true });

    const result = guard(root, ["--prune"]);
    assert.equal(result.status, 1, "the PRUNABLE finding survives the refused prune");
    assert.match(result.stdout, /FINDING .* — PRUNABLE/);
    assert.match(result.stdout, /GATE ERROR: git worktree prune is blocked by policy "deny"/);

    const registered = spawnSync("git", ["worktree", "list", "--porcelain"], { cwd: root, encoding: "utf8" });
    assert.ok(registered.stdout.includes("vanished-wt"), "the refusal reached git: nothing was pruned");
  });
});

test("--prune under ask with no answer on stdin refuses instead of hanging", () => {
  withRepo(({ root, git }) => {
    git(["config", "aw.worktreePrunePolicy", "ask"]);
    const vanished = path.join(root, "vanished-wt");
    git(["worktree", "add", "-b", "feat/vanished", vanished]);
    fs.rmSync(vanished, { recursive: true, force: true });

    // The gate the guard spawns must reach the operator's answer channel and
    // refuse when none arrives (external verify B3) — the 10 s bound turns a
    // hang into a red assertion instead of a wedged suite.
    const result = spawnSync(
      process.execPath,
      [GUARD, "--repo", root, "--home", path.join(root, "wts"), "--prune"],
      { encoding: "utf8", timeout: 10_000 },
    );
    assert.equal(
      result.status,
      1,
      `exit 1 — the refusal reaches the caller, never a hang (status=${result.status}, signal=${result.signal})`,
    );
    assert.match(result.stdout, /FINDING .* — PRUNABLE/);
    assert.match(result.stdout, /GATE/);

    const registered = spawnSync("git", ["worktree", "list", "--porcelain"], { cwd: root, encoding: "utf8" });
    assert.ok(registered.stdout.includes("vanished-wt"), "the refusal left the entry for the operator");
  });
});
