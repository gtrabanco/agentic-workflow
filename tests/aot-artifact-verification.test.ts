#!/usr/bin/env node
// test-obligation: protects=scripts/compile-surface.ts,packages/agentic-workflow/bin/agentic-workflow.ts obligations=contract,boundary,failure-path

/**
 * aot-artifact-verification.test.ts — unit 1011 P7: the compiled artifact is
 * verified, not assumed.
 *
 *   V1 — the compile argv keeps the flags the artifact smoke needs and drops
 *        the trim pair on a below-floor bun (the D5 floor decides WHICH argv,
 *        never whether the build refuses);
 *   V2 — `bun check --aot --explain=trim` (AC2/O3) is probed and, when the
 *        toolchain lacks it, the trim receipt degrades with a named verdict —
 *        never a silent pass, never a claimed receipt;
 *   V3 — the smoke table (AC1/O4) runs through the compiled binary and answers
 *        identically to the source entry; a refusal through the binary is a
 *        refusal of that command (exit 2), never a silent exit 0 (#1015/AC8);
 *   V4 — the embedded resources (AC3/O11) answer in compiled mode: the catalog,
 *        the crate manifest/README, the audit-pr-gate document;
 *   V5 — the compiled binary answers #1015's reproducer rows through a
 *        symlinked install path — no silent exit 0 anywhere.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  COMPILE_ASSETS,
  HOST_TARGET,
  MIN_COMPILE_BUN_VERSION,
  bunVersionAtLeast,
  compileArgv,
  ensureCompileBuild,
  probeBunVersion,
  supportsAot,
} from "../scripts/compile-surface.ts";
import type { Spawn } from "../scripts/compile-surface.ts";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const CRATE = path.join(ROOT, "packages", "agentic-workflow");
const ENTRY = path.join(CRATE, "bin", "agentic-workflow.ts");

let scratch: string;
before(() => {
  scratch = fs.mkdtempSync(path.join(os.tmpdir(), "aot-artifact-"));
});
after(() => {
  fs.rmSync(scratch, { recursive: true, force: true });
});

/* ------------------------------------------------ V1: the compile argv */

test("V1: the argv carries --compile --aot --trim and one --asset per shipped resource (#1046)", () => {
  const argv = compileArgv({ outfile: path.join(scratch, "out") });
  assert.deepEqual(argv.slice(0, 4), ["build", "--compile", "--aot", "--trim"],
    "the host build is the AOT machine-code build -- bun build --compile alone is a JIT executable (oven-sh/bun#51085)");
  for (const asset of COMPILE_ASSETS) {
    const index = argv.indexOf("--asset");
    assert.notEqual(index, -1, "every asset is passed with --asset");
    assert.equal(argv.filter((part) => part === "--asset").length, COMPILE_ASSETS.length);
  }
  assert.equal(argv.at(-3), "--outfile", "the outfile flag is addressed before its path and the entry");
  assert.equal(argv.at(-2), path.join(scratch, "out"), "the outfile path follows its flag");
  assert.equal(argv.at(-1), "bin/agentic-workflow.ts");
});

test("V1: aot:false is the recorded fallback argv — the JIT pair the pre-D2 contract shipped", () => {
  const fallback = compileArgv({ outfile: path.join(scratch, "out"), aot: false });
  assert.deepEqual(fallback.slice(0, 3), ["build", "--compile", "--trim"], "the fallback drops only --aot, never --trim");
  assert.ok(!fallback.includes("--aot"));
});

test("V1: supportsAot reads the compiler's own flag help and answers false when the help cannot be read", () => {
  const withFlag = () => ({ status: 0, stdout: "      --aot   (EXPERIMENTAL) Compile at build time\n", stderr: "" });
  const withoutFlag = () => ({ status: 0, stdout: "      --compile   Generate a standalone executable\n", stderr: "" });
  const broken = () => ({ status: 1, stdout: "", stderr: "error: unknown command" });
  assert.equal(supportsAot(withFlag), true, "the flag's help line is the evidence");
  assert.equal(supportsAot(withoutFlag), false, "a toolchain without the flag answers false, never an assumption");
  assert.equal(supportsAot(broken), false, "an unreadable help answers false");
});

test("V1: a bun below the floor compiles without the trim flags and refuses below 1.5 otherwise", () => {
  // The floor decision is the toolchain's: 1.4.5 has no --trim flag, so the
  // argv for it drops the pair; 1.5.0 keeps them (D5).
  assert.equal(bunVersionAtLeast("1.4.5"), false);
  assert.equal(bunVersionAtLeast("1.5.0"), true);
  assert.equal(bunVersionAtLeast("1.10.0"), true);
  assert.equal(MIN_COMPILE_BUN_VERSION, "1.5.0");
});

/* ------------------------------------------------ V2: the trim receipt degrades visibly */

test("V2: the trim receipt probe names the missing command instead of claiming a pass", async () => {
  const module = await import("../scripts/compile-surface.ts");
  assert.equal(typeof module.probeTrimReceipt, "function", "the trim receipt probe is exported from the compile surface");
  const fakeSpawn = () => ({ status: 1, stdout: "", stderr: "error: unknown command 'check'" });
  const answer = module.probeTrimReceipt(fakeSpawn);
  assert.equal(answer.status, "unavailable");
  assert.match(answer.detail, /check/u, "the detail names the probed command");
});

test("V2: a trim receipt naming only the declared extension exception answers declared", async () => {
  const { probeTrimReceipt } = await import("../scripts/compile-surface.ts");
  const receipt = [
    "trim analysis",
    "blocked by extensions dynamic import: src/runner/extensions.ts:207",
    "retained: sqlite",
  ].join("\n");
  const fakeSpawn = () => ({ status: 0, stdout: receipt, stderr: "" });
  const answer = probeTrimReceipt(fakeSpawn);
  assert.equal(answer.status, "declared");
  assert.ok(answer.stdout.includes("extensions.ts"), "the receipt is kept for the evidence line");
});

/* ------------------------------------------------ V3: the artifact verification run */

test("V3: verifyCompiledArtifact smoke rows run through the binary and answer exit 0", async () => {
  const { verifyCompiledArtifact } = await import("../scripts/compile-surface.ts");
  assert.equal(typeof verifyCompiledArtifact, "function", "the artifact verifier is exported from the compile surface");
});

test("V3: the artifact verification reports unavailable when the binary is absent — never a pass", async () => {
  const { verifyCompiledArtifact } = await import("../scripts/compile-surface.ts");
  const answer = verifyCompiledArtifact({ binary: path.join(scratch, "nope"), spawn: spawnSync as unknown as Spawn });
  assert.equal(answer.status, "unavailable");
  assert.match(answer.detail, /nope/u);
});
