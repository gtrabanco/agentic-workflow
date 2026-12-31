#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/fold/verify.ts obligations=contract,failure-path

/**
 * fold-verify.test.ts — the fold's claim verification receipt (unit 1162
 * S3 / P7).
 *
 * The audit's fourth leak family: a fold's written claim was trusted without
 * re-deriving the bytes. A `nameclaim` regression stayed byte-identical through
 * five fold commits while the claim table read all rows green, because
 * FOLD_CLAIMS.md's claim-evidence loop was a prose obligation with no machine
 * enforcement.
 *
 * This suite pins the receipt that replaces the prose obligation: `fold verify`
 * re-derives every claim row a fold declares at the current head — a
 * `swept: /<pattern>/<flags> → expected <n> in <glob>` row re-runs its sweep,
 * a `byte-transform` row re-hashes its file — and refuses by name when a claim
 * does not reproduce. The printed block is `fold-verify@1`.
 *
 * Every assertion is against the module the fold consumes.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { tempRoot } from "../../../scripts/temp-root.ts";

import {
  FOLD_VERIFY_CONTRACT,
  FOLD_VERIFY_KINDS,
  FOLD_VERIFY_VERDICTS,
  foldClaimFromLine,
  formatFoldVerify,
  verifyFoldClaims,
} from "../src/fold/verify.ts";

const CRATE_CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "bin", "agentic-workflow.ts");

/** The suite's own digest over a fixture: the same owner the module re-hashes. */
function sha256Of(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

/** A scratch workspace with the files the claim rows read — the tracked temp
 *  root, so the exit hook removes it even when a case fails. */
async function scratch(files: Record<string, string>): Promise<string> {
  const dir = tempRoot("fold-verify-");
  for (const [rel, body] of Object.entries(files)) {
    const full = path.join(dir, rel);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, body, "utf8");
  }
  return dir;
}

/** Run the bin's `fold verify` over a claims file. */
function runVerify(claimsFile: string, root: string) {
  return spawnSync(process.execPath, [CRATE_CLI, "fold", "verify", "--claims", claimsFile, "--root", root], { encoding: "utf8" });
}

test("the receipt publishes its contract id, its closed claim kinds and its closed verdict set", () => {
  assert.equal(FOLD_VERIFY_CONTRACT, "fold-verify@1");
  assert.deepEqual(FOLD_VERIFY_KINDS, ["sweep", "byte-transform"]);
  assert.deepEqual(FOLD_VERIFY_VERDICTS, ["verified", "failed"]);
});

test("a swept-pattern row is parsed from its declaration into the closed sweep claim", () => {
  const claim = foldClaimFromLine("swept: /nameclaim/g → expected 0 in skills/*.md");
  assert.ok(claim);
  assert.equal(claim.kind, "sweep");
  assert.equal(claim.pattern, "nameclaim");
  assert.equal(claim.expected, 0);
  assert.equal(claim.glob, "skills/*.md");
});

test("a swept-pattern row keeps its /<flags> group through the claim receipt (F3)", () => {
  const claim = foldClaimFromLine("swept: /foobar/i → expected 3 in docs/*.md");
  assert.ok(claim);
  assert.equal(claim.kind, "sweep");
  assert.equal(claim.pattern, "foobar");
  assert.equal(claim.flags, "i");
  assert.equal(claim.expected, 3);
  assert.equal(claim.glob, "docs/*.md");
});

test("a case-insensitive sweep claim verifies against the flags it declared, never a flagless recompile (F3)", async () => {
  const root = await scratch({
    "docs/a.md": "FOOBAR\nfooBar\nfoobar\n",
    "docs/b.md": "clean\n",
  });
  const result = verifyFoldClaims({
    root,
    claims: [{ kind: "sweep", pattern: "foobar", flags: "i", expected: 3, glob: "docs/*.md" }],
  });
  assert.equal(result.verdict, "pass", JSON.stringify(result.claims));
  assert.equal(result.claims[0].verdict, "verified");
  assert.equal(result.claims[0].observed, "3 in docs/*.md");

  const claim = foldClaimFromLine("swept: /foobar/i → expected 3 in docs/*.md");
  assert.ok(claim);
  assert.equal(verifyFoldClaims({ root, claims: [claim] }).claims[0].verdict, "verified");
});

test("a byte-transform row is parsed into its file and declared digest", () => {
  const digest = sha256Of("the bytes the fold claims\n");
  const claim = foldClaimFromLine(`byte-transform: skills/a.md sha256=${digest}`);
  assert.ok(claim);
  assert.equal(claim.kind, "byte-transform");
  assert.equal(claim.file, "skills/a.md");
  assert.equal(claim.digest, digest);
});

test("a sweep claim whose survivors reproduce its expected count verifies at the head", async () => {
  const root = await scratch({
    "skills/a.md": "this tree carries no stale term\n",
    "skills/b.md": "clean\n",
  });
  const result = verifyFoldClaims({
    root,
    claims: [{ kind: "sweep", pattern: "nameclaim", expected: 0, glob: "skills/*.md" }],
  });
  assert.equal(result.verdict, "pass");
  assert.equal(result.claims.length, 1);
  assert.equal(result.claims[0].verdict, "verified");
});

test("a sweep claim whose survivors outrun its expected count fails by name", async () => {
  const root = await scratch({
    "skills/a.md": "the stale nameclaim term survived\n",
    "skills/b.md": "clean\n",
  });
  const result = verifyFoldClaims({
    root,
    claims: [{ kind: "sweep", pattern: "nameclaim", expected: 0, glob: "skills/*.md" }],
  });
  assert.equal(result.verdict, "fail");
  assert.equal(result.claims[0].verdict, "failed");
  assert.equal(result.claims[0].reason, "sweep-mismatch");
});

test("a byte-transform claim re-hashes its file and fails when the bytes moved off the declared digest", async () => {
  const live = "the bytes the fold claims\n";
  const root = await scratch({ "skills/a.md": live });
  const computed = verifyFoldClaims({
    root,
    claims: [{ kind: "byte-transform", file: "skills/a.md", digest: sha256Of(live) }],
  });
  assert.equal(computed.verdict, "pass");
  assert.equal(computed.claims[0].verdict, "verified");

  const moved = verifyFoldClaims({
    root,
    claims: [{ kind: "byte-transform", file: "skills/a.md", digest: sha256Of("another byte set") }],
  });
  assert.equal(moved.verdict, "fail");
  assert.equal(moved.claims[0].verdict, "failed");
  assert.equal(moved.claims[0].reason, "digest-mismatch");
});

test("a claim whose file is gone fails closed by name rather than passing", async () => {
  const root = await scratch({ "skills/a.md": "clean\n" });
  const result = verifyFoldClaims({
    root,
    claims: [{ kind: "byte-transform", file: "skills/gone.md", digest: sha256Of("anything") }],
  });
  assert.equal(result.verdict, "fail");
  assert.equal(result.claims[0].reason, "missing-file");
});

test("a claim outside the closed kinds is refused, never coerced into a pass", async () => {
  const root = await scratch({ "skills/a.md": "clean\n" });
  const result = verifyFoldClaims({
    root,
    claims: [{ kind: "opinion", text: "this reads fine", file: "skills/a.md" } as never],
  });
  assert.equal(result.verdict, "fail");
  assert.equal(result.claims[0].reason, "unknown-kind");
});

test("the CLI prints the fold-verify@1 block and exits 0 when every claim verifies", async () => {
  const root = await scratch({ "skills/a.md": "clean\n" });
  const claims = await scratch({
    "claims.json": JSON.stringify([{ kind: "sweep", pattern: "nameclaim", expected: 0, glob: "skills/*.md" }]),
  });
  const run = runVerify(path.join(claims, "claims.json"), root);
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /fold-verify@1/u);
  assert.match(run.stdout, /verdict: pass/u);
});

test("the CLI exits 1 and names the failed claim on stderr when a claim does not reproduce", async () => {
  const root = await scratch({ "skills/a.md": "the stale nameclaim term survived\n" });
  const claims = await scratch({
    "claims.json": JSON.stringify([{ kind: "sweep", pattern: "nameclaim", expected: 0, glob: "skills/*.md" }]),
  });
  const run = runVerify(path.join(claims, "claims.json"), root);
  assert.equal(run.status, 1);
  assert.match(run.stdout, /verdict: fail/u);
  assert.match(run.stderr, /sweep-mismatch/u);
});

test("the CLI refuses an unreadable claims file as usage, exit 2, never a silent pass", async () => {
  const root = await scratch({ "skills/a.md": "clean\n" });
  const run = runVerify(path.join(root, "absent.json"), root);
  assert.equal(run.status, 2);
  assert.match(run.stderr, /FOLD VERIFY — error/u);
});

test("the printed block names one line per failing claim with its reason", () => {
  const block = formatFoldVerify({
    contract: FOLD_VERIFY_CONTRACT,
    verdict: "fail",
    claims: [
      { kind: "sweep", verdict: "failed", reason: "sweep-mismatch", claim: "swept: nameclaim", observed: "1 in skills/*.md" },
    ],
  });
  assert.match(block, /fold-verify@1/u);
  assert.match(block, /verdict: fail/u);
  assert.match(block, /failed: sweep · sweep-mismatch/u);
});
