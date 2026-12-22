#!/usr/bin/env bun
// test-obligation: protects=scripts/telemetry-precommit-hook.ts obligations=contract,failure-path

/**
 * telemetry-precommit-hook.test.ts — the sibling suite of
 * `scripts/telemetry-precommit-hook.ts` and
 * `packages/agentic-workflow/src/telemetry/hook-install.ts` (issue #1030 S2).
 *
 * The capture net: a per-clone, opt-in `pre-commit` hook that reconstructs the
 * telemetry carriers from Pi's transcripts, stages exactly the two carriers into
 * the in-flight commit, silently no-ops when the stores are current, and never
 * blocks a commit on a reconstructor failure (stderr report, exit 0).
 *
 * Every case drives the hook's own pure helpers against a throwaway checkout —
 * no real transcript store is read and no real commit is created outside the
 * fixture.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import {
  HOOK_MARKER,
  TELEMETRY_CARRIERS,
  preCommitHookBody,
  stageCarriers,
} from "../scripts/telemetry-precommit-hook.ts";

/* --------------------------------------------------------------- fixtures */

function sandbox(): { parent: string; dir: string; cleanup: () => void } {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "telemetry-precommit-"));
  const dir = path.join(parent, "repo");
  fs.mkdirSync(dir, { recursive: true });
  return { parent, dir, cleanup: () => fs.rmSync(parent, { recursive: true, force: true }) };
}

/* ------------------------------------------------------------------ cases */

test("the hook body is a bash script that carries the install marker and never blocks a commit", () => {
  const body = preCommitHookBody();
  assert.ok(body.startsWith("#!"), "the hook body starts with a shebang");
  assert.ok(body.includes(HOOK_MARKER), "the body names the install marker the installer writes");
  assert.ok(/reconstruct\s+write/.test(body), "the body runs the reconstructor's write operation");
  assert.ok(body.includes("exit 0"), "the hook always exits 0 — telemetry is best-effort, never a gate");
});

test("the hook stages exactly the two telemetry carriers, never another file", () => {
  assert.deepEqual([...TELEMETRY_CARRIERS].sort(), [
    ".pi/.telemetry/sessions.jsonl",
    "docs/workflow/TIER_COST.md",
  ]);
});

test("stageCarriers stages only the carriers that changed, leaving an unrelated staged file in the index", () => {
  const fixture = sandbox();
  try {
    const git = (args: string[]): { status: number | null; stdout: string; stderr: string } => {
      const r = Bun.spawnSync(["git", "-C", fixture.dir, ...args], { stderr: "pipe", stdout: "pipe" });
      return { status: r.exitCode, stdout: r.stdout.toString(), stderr: r.stderr.toString() };
    };
    git(["init", "-q", "-b", "main"]);
    git(["config", "user.email", "fixture@example.test"]);
    git(["config", "user.name", "Fixture"]);
    fs.writeFileSync(path.join(fixture.dir, "unrelated.txt"), "x\n");
    git(["add", "unrelated.txt"]);
    fs.mkdirSync(path.join(fixture.dir, "docs", "workflow"), { recursive: true });
    fs.mkdirSync(path.join(fixture.dir, ".pi", ".telemetry"), { recursive: true });
    // Only the ledger changed; the JSONL is absent.
    fs.writeFileSync(path.join(fixture.dir, "docs", "workflow", "TIER_COST.md"), "| row |\n");
    git(["add", "docs/workflow/TIER_COST.md"]);
    git(["reset", "-q", "docs/workflow/TIER_COST.md"]);
    const staged = stageCarriers(fixture.dir);
    assert.deepEqual(staged.staged, ["docs/workflow/TIER_COST.md"], "only the changed carrier is staged");
    assert.equal(fs.existsSync(path.join(fixture.dir, ".pi", ".telemetry", "sessions.jsonl")), false);
    git(["commit", "-q", "-m", "fixture"]);
    // The unrelated file stayed where the caller put it — the hook never unstages.
    const status = git(["status", "--porcelain"]).stdout;
    assert.match(status, /A\s+unrelated\.txt/, "the hook never touches another staged file");
  } finally {
    fixture.cleanup();
  }
});

test("stageCarriers reports an honest no-op when neither carrier changed", () => {
  const fixture = sandbox();
  try {
    const git = (args: string[]): void => {
      Bun.spawnSync(["git", "-C", fixture.dir, ...args], { stderr: "pipe", stdout: "pipe" });
    };
    git(["init", "-q", "-b", "main"]);
    git(["config", "user.email", "fixture@example.test"]);
    git(["config", "user.name", "Fixture"]);
    fs.writeFileSync(path.join(fixture.dir, "keep.txt"), "k\n");
    git(["add", "keep.txt"]);
    git(["commit", "-q", "-m", "seed"]);
    const staged = stageCarriers(fixture.dir);
    assert.deepEqual(staged.staged, [], "a clean store stages nothing");
  } finally {
    fixture.cleanup();
  }
});
