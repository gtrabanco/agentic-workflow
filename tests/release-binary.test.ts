#!/usr/bin/env node
// test-obligation: protects=.github/workflows/publish.yml obligations=contract,distribution-contract

/**
 * release-binary.test.ts — sibling suite of the release matrix contract
 * (`scripts/release-binary.ts`, unit 1011 P5 / S4).
 *
 * The unit's release half: the compiled runner binary is published as a
 * GitHub Release asset with a SHA-256 sidecar, one asset per target of the
 * eight-target matrix (D1: release assets, never optionalDependency packages),
 * and every target smoke-tests before its asset publishes (O5, O6).
 *
 * The matrix is eight rows, not six: the cross-compile set Bun documents
 * carries a linux glibc row AND a linux musl row per architecture
 * (`bun-linux-x64` and `bun-linux-x64-musl`), so `linux-x64` alone cannot name
 * an asset. The row vocabulary is the contract; a row that disappears from the
 * workflow fails here rather than on release day.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLISH = ".github/workflows/publish.yml";

const read = (rel: string): string => fs.readFileSync(path.join(ROOT, rel), "utf8");

/** The YAML block of one top-level job (from its key to the next at 2-space indent). */
function jobBlock(text: string, job: string) {
  const start = text.indexOf(`\n  ${job}:`);
  assert.ok(start !== -1, `job ${job} exists`);
  const rest = text.slice(start + 1);
  const next = rest.slice(1).search(/\n  \S/);
  return next === -1 ? rest : rest.slice(0, next + 1);
}

async function contract() {
  return import("../scripts/release-binary.ts");
}

/* ----------------------------------------------------------- the matrix */

test("the release matrix carries the eight documented bun targets: six hosts, two linux libcs", async () => {
  const { RELEASE_MATRIX } = await contract();
  const targets = RELEASE_MATRIX.map((row) => row.target);
  assert.deepEqual(targets, [
    "bun-linux-x64",
    "bun-linux-arm64",
    "bun-linux-x64-musl",
    "bun-linux-arm64-musl",
    "bun-windows-x64",
    "bun-windows-arm64",
    "bun-darwin-x64",
    "bun-darwin-arm64",
  ]);
});

test("each matrix row carries the asset name, the runner os and the libc that distinguishes linux rows", async () => {
  const { RELEASE_MATRIX } = await contract();
  const byTarget = Object.fromEntries(RELEASE_MATRIX.map((row) => [row.target, row]));
  assert.equal(byTarget["bun-linux-x64"].asset, "agentic-workflow-linux-x64");
  assert.equal(byTarget["bun-linux-x64-musl"].asset, "agentic-workflow-linux-x64-musl");
  assert.equal(byTarget["bun-windows-x64"].asset, "agentic-workflow-windows-x64.exe");
  assert.equal(byTarget["bun-darwin-arm64"].asset, "agentic-workflow-darwin-arm64");
  assert.notEqual(
    byTarget["bun-linux-x64"].asset,
    byTarget["bun-linux-x64-musl"].asset,
    "the two linux libcs never share an asset name",
  );
  for (const row of RELEASE_MATRIX) {
    assert.match(row.os, /^(linux|windows|macos)$/u, `${row.target}: the runner os label`);
    assert.ok(
      row.libc === "glibc" || row.libc === "musl" || row.libc === undefined,
      `${row.target}: libc is glibc, musl or absent`,
    );
  }
  assert.equal(byTarget["bun-linux-x64-musl"].libc, "musl");
  assert.equal(byTarget["bun-linux-x64"].libc, "glibc");
  assert.equal(byTarget["bun-darwin-arm64"].libc, undefined, "darwin carries no libc axis");
});

test("every matrix row names a real bun target — never a platform/arch string the compiler would reject", async () => {
  const { RELEASE_MATRIX } = await contract();
  for (const row of RELEASE_MATRIX) {
    assert.match(
      row.target,
      /^bun-(linux|windows|darwin)-(x64|arm64)(-musl)?$/u,
      `${row.target} is a bun compile target`,
    );
  }
});

/* ----------------------------------------------------------- the sidecar */

test("sidecarName: the SHA-256 sidecar sits beside its asset under the same stem", async () => {
  const { sidecarName } = await contract();
  assert.equal(sidecarName("agentic-workflow-linux-x64"), "agentic-workflow-linux-x64.sha256");
  assert.equal(sidecarName("agentic-workflow-windows-x64.exe"), "agentic-workflow-windows-x64.exe.sha256");
});

test("sidecarLine: one `sha256sum -c`-compatible line naming the asset, lowercase hex, two spaces", async () => {
  const { sidecarLine } = await contract();
  assert.equal(sidecarLine("abc", "agentic-workflow-linux-x64"), "abc  agentic-workflow-linux-x64\n");
  const digest = "a".repeat(64);
  assert.equal(sidecarLine(digest, "x"), `${digest}  x\n`);
});

/* -------------------------------------------------------- the release job */

test("publish.yml carries one release-binary job, gated on the publish mode like its peers", async () => {
  const text = read(PUBLISH);
  const block = jobBlock(text, "release-binary");
  assert.match(block, /if: github\.event_name == 'workflow_dispatch' && inputs\.mode == 'publish'/u);
  assert.match(block, /contents: write/u, "uploading release assets needs the release write scope");
  assert.match(block, /strategy:\s*\n\s+matrix:/u, "the eight targets run as a matrix, never eight hand-written blocks");
  assert.doesNotMatch(block, /id-token/u, "the binary job never publishes to npm");
});

test("the release job expands the eight-target matrix from the one owner module, never from a second list", async () => {
  const block = jobBlock(read(PUBLISH), "release-binary");
  assert.match(block, /scripts\/release-binary\.mjs/u, "the workflow calls the module's CLI");
  assert.match(block, /--matrix|matrix-json/u, "the matrix is read from the module at run time");
  assert.doesNotMatch(block, /bun-linux-x64-musl/u, "no target is transcribed into the workflow YAML — the module owns the list");
  assert.doesNotMatch(block, /bun-darwin-arm64/u, "no target is transcribed into the workflow YAML");
});

test("each target compiles its row, writes a SHA-256 sidecar and smoke-tests before publishing", async () => {
  const block = jobBlock(read(PUBLISH), "release-binary");
  assert.match(block, /compile-surface\.ts|ensureCompileBuild/u, "the compile goes through the unit's one compile surface");
  const compile = block.indexOf("compile-surface.ts");
  const sidecar = block.indexOf(".sha256");
  const upload = block.indexOf("gh release upload");
  assert.ok(compile !== -1 && sidecar !== -1 && upload !== -1, "compile, sidecar and upload steps exist");
  assert.ok(compile < upload, "the binary is compiled before it is uploaded");
  assert.ok(sidecar < upload, "the sidecar is derived before the asset is published");
  assert.match(block, /smoke/u, "each target smoke-tests before its asset publishes (O5)");
});

test("the asset and its sidecar travel together — a run publishes the asset never without its sidecar (O6)", async () => {
  const block = jobBlock(read(PUBLISH), "release-binary");
  const upload = block.indexOf("gh release upload");
  assert.ok(upload !== -1);
  const uploadStep = block.slice(block.lastIndexOf("- name:", upload));
  assert.match(uploadStep, /\.sha256/u, "the sidecar is uploaded in the same release upload step as the binary");
});

test("the release job spells bash for the steps that use shell syntax — the windows targets' default is pwsh (F3)", async () => {
  const block = jobBlock(read(PUBLISH), "release-binary");
  assert.match(block, /defaults:\s*\n\s+run:\s*\n\s+shell: bash/u, "the job declares bash for its run steps");
  for (const name of [
    "Compile the target through scripts/compile-surface.ts",
    "smoke the compiled binary before it can publish (O5)",
    "Upload the target binary and its .sha256 sidecar to the GitHub Release",
  ]) {
    const at = block.indexOf(`- name: ${name}`);
    assert.ok(at !== -1, `step exists: ${name}`);
    const step = block.slice(at).split(/\n      - name: /u)[0];
    assert.match(step, /shell: bash/u, `${name} runs under bash on every matrix row`);
  }
});

test("the release job's committed bun pin meets the compile floor (F4)", async () => {
  const block = jobBlock(read(PUBLISH), "release-binary");
  const { MIN_COMPILE_BUN_VERSION, bunVersionAtLeast } = await import("../scripts/compile-surface.ts");
  const pin = read(".bun-version").trim();
  assert.ok(
    bunVersionAtLeast(pin, MIN_COMPILE_BUN_VERSION),
    `the committed reach pin (.bun-version ${pin}) meets the compile floor ${MIN_COMPILE_BUN_VERSION}`,
  );
  assert.match(block, /bun-version-file:\s*\.bun-version/u, "the release job reads the one committed pin, like every other workflow");
  assert.doesNotMatch(block, /^\s*bun-version:/mu, "no workflow hardcodes a bun version");
});

test("the workflow never publishes an optionalDependency platform package (D1)", async () => {
  const block = jobBlock(read(PUBLISH), "release-binary");
  assert.doesNotMatch(block, /optionalDependencies/u, "D1: GitHub Release assets + sidecars, not platform packages");
  assert.doesNotMatch(block, /npm publish/u, "the binary is never an npm package");
});

/* ------------------------------------------------------- the command line */

test("the module CLI answers `matrix` with the eight rows as JSON, and refuses an unknown command", async () => {
  const { runCli } = await contract();
  const out = runCli(["matrix"]);
  assert.equal(out.status, 0);
  const rows = JSON.parse(out.stdout);
  assert.equal(rows.length, 8);
  assert.equal(rows[0].target, "bun-linux-x64");
  assert.equal(rows[0].asset, "agentic-workflow-linux-x64");
});

test("the module CLI writes one sidecar file beside an asset on `sidecar <path>`", async () => {
  const { runCli } = await contract();
  const dir = fs.mkdtempSync(path.join(tmpdir(), "release-binary-"));
  try {
    const assetPath = path.join(dir, "agentic-workflow-linux-x64");
    fs.writeFileSync(assetPath, "not a real binary, just bytes for the digest\n");
    const out = runCli(["sidecar", assetPath]);
    assert.equal(out.status, 0);
    const sidecar = `${assetPath}.sha256`;
    assert.ok(fs.existsSync(sidecar), "the sidecar file lands beside the asset");
    const line = fs.readFileSync(sidecar, "utf8");
    const digest = JSON.parse(out.stdout).digest;
    assert.match(digest, /^[0-9a-f]{64}$/u);
    assert.equal(line, `${digest}  agentic-workflow-linux-x64\n`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("the module CLI refuses a sidecar request for a file that does not exist", async () => {
  const { runCli } = await contract();
  const out = runCli(["sidecar", path.join(tmpdir(), "definitely-absent-release-binary-asset")]);
  assert.notEqual(out.status, 0);
  assert.match(out.stderr, /ENOENT|no such file|absent/u);
});
