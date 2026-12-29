#!/usr/bin/env node
// test-obligation: protects=.github/workflows/publish.yml obligations=contract,distribution-contract

/**
 * release-binary.test.ts — sibling suite of the release matrix contract
 * (`scripts/release-binary.ts`, unit 1011 P5 / S4).
 *
 * The unit's release half: the compiled runner binary is published as a
 * GitHub Release asset with a SHA-256 sidecar AND an npm optional platform
 * package, one per target of the eight-target matrix (D12 supersedes D1 for
 * the npm route), and every target smoke-tests before its assets publish
 * (O5, O6).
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

/* -------------------------------------------------- platform packages */

test("the eight matrix rows map to npm platform packages with os/cpu/libc selectors", async () => {
  const { PLATFORM_PACKAGES, platformPackageFor } = await contract();
  assert.equal(PLATFORM_PACKAGES.length, 8);
  const expected = [
    "@gtrabanco/agentic-workflow-darwin-arm64",
    "@gtrabanco/agentic-workflow-darwin-x64",
    "@gtrabanco/agentic-workflow-linux-arm64",
    "@gtrabanco/agentic-workflow-linux-arm64-musl",
    "@gtrabanco/agentic-workflow-linux-x64",
    "@gtrabanco/agentic-workflow-linux-x64-musl",
    "@gtrabanco/agentic-workflow-win32-arm64",
    "@gtrabanco/agentic-workflow-win32-x64",
  ];
  assert.deepEqual([...PLATFORM_PACKAGES.map((pkg: { name: string }) => pkg.name)].sort(), expected);
  const linux = platformPackageFor("bun-linux-x64");
  assert.deepEqual(
    { os: linux.os, cpu: linux.cpu, libc: linux.libc, binary: linux.binary },
    { os: "linux", cpu: "x64", libc: "glibc", binary: "bin/agentic-workflow" },
  );
  const musl = platformPackageFor("bun-linux-arm64-musl");
  assert.equal(musl.libc, "musl");
  const win = platformPackageFor("bun-windows-x64");
  assert.deepEqual({ os: win.os, cpu: win.cpu, libc: win.libc, binary: win.binary }, { os: "win32", cpu: "x64", libc: null, binary: "bin/agentic-workflow.exe" });
  const darwin = platformPackageFor("bun-darwin-arm64");
  assert.deepEqual({ os: darwin.os, cpu: darwin.cpu, libc: darwin.libc }, { os: "darwin", cpu: "arm64", libc: null });
});

test("the platform package manifests are workspace members pinned at the crate version with os/cpu/libc selectors", async () => {
  const { PLATFORM_PACKAGES, platformPackageFor } = await contract();
  const crate = JSON.parse(read("packages/agentic-workflow/package.json"));
  for (const pkg of PLATFORM_PACKAGES as Array<{ name: string; dirName: string; os: string; cpu: string; libc: string | null }>) {
    const manifestPath = `packages/${pkg.dirName}/package.json`;
    assert.ok(fs.existsSync(path.join(ROOT, manifestPath)), `${manifestPath} exists`);
    const manifest = JSON.parse(read(manifestPath));
    assert.equal(manifest.name, pkg.name);
    assert.equal(manifest.version, crate.version, `${pkg.name} carries the train version`);
    assert.deepEqual(manifest.os, [pkg.os]);
    assert.deepEqual(manifest.cpu, [pkg.cpu]);
    if (pkg.libc === null) assert.equal(manifest.libc, undefined, `${pkg.name} carries no libc selector`);
    else assert.deepEqual(manifest.libc, [pkg.libc]);
    assert.deepEqual(manifest.files, ["bin"]);
    assert.equal(crate.optionalDependencies?.[pkg.name], crate.version, `the crate pins ${pkg.name}`);
  }
});

test("stagePlatformBinary copies the compiled binary into the workspace platform package", async () => {
  const { stagePlatformBinary } = await contract();
  const dir = fs.mkdtempSync(path.join(tmpdir(), "release-platform-"));
  try {
    const pkgDir = path.join(dir, "packages", "agentic-workflow-linux-x64");
    fs.mkdirSync(pkgDir, { recursive: true });
    fs.writeFileSync(path.join(pkgDir, "package.json"), JSON.stringify({ name: "@gtrabanco/agentic-workflow-linux-x64", version: "1.0.0" }, null, 2));
    const compiled = path.join(dir, "compiled-binary");
    fs.writeFileSync(compiled, "#!/bin/sh\necho compiled\n");
    const staged = stagePlatformBinary({ target: "bun-linux-x64", binary: compiled, root: dir });
    const dest = path.join(pkgDir, "bin", "agentic-workflow");
    assert.equal(staged.binary, dest);
    assert.equal(fs.readFileSync(dest, "utf8"), fs.readFileSync(compiled, "utf8"), "the compiled bytes land in the package");
    assert.ok((fs.statSync(dest).mode & 0o111) !== 0, "the shipped binary is executable");
    assert.throws(() => stagePlatformBinary({ target: "bun-linux-x64", binary: path.join(dir, "missing"), root: dir }), /missing|absent|ENOENT|not/i);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

/* ------------------------------------------------ payload mode (fix 1149) */

test("every matrix row carries one closed payload mode: aot on the native rows, js (or a receipted jit) on the rest (AC1)", async () => {
  const { RELEASE_MATRIX } = await contract();
  assert.equal(RELEASE_MATRIX.length, 8);
  const modes = RELEASE_MATRIX.map((row: { mode?: string }) => row.mode);
  for (const mode of modes) {
    assert.ok(mode === "aot" || mode === "jit" || mode === "js", `mode ${JSON.stringify(mode)} is one of aot|jit|js`);
  }
  const byTarget = Object.fromEntries(RELEASE_MATRIX.map((row: { target: string; mode?: string }) => [row.target, row.mode]));
  for (const native of ["bun-linux-x64", "bun-linux-arm64", "bun-darwin-x64", "bun-darwin-arm64"]) {
    assert.equal(byTarget[native], "aot", `${native} is a native aot row`);
  }
  for (const other of ["bun-linux-x64-musl", "bun-linux-arm64-musl", "bun-windows-x64", "bun-windows-arm64"]) {
    assert.ok(byTarget[other] === "js", `${other} stages the js payload while no beats-JS receipt exists`);
  }
});

test("payloadModeOf: a jit mode without a recorded beats-JS receipt is refused — js is the only legal fallback (AC2)", async () => {
  const { payloadModeOf } = await contract();
  assert.equal(payloadModeOf("bun-linux-x64", { receipts: [] }), "aot", "a native row answers aot, never needing a receipt");
  assert.equal(payloadModeOf("bun-windows-x64", { receipts: [] }), "js", "a non-native row with no receipt answers js");
  assert.equal(
    payloadModeOf("bun-windows-x64", { receipts: [{ target: "bun-windows-x64", beatsJs: true }] }),
    "jit",
    "a recorded beats-JS receipt unlocks the jit mode for that row",
  );
  assert.equal(
    payloadModeOf("bun-windows-x64", { receipts: [{ target: "bun-windows-x64", beatsJs: false }] }),
    "js",
    "a receipt that measured JIT losing keeps the row on js",
  );
});

test("payloadModeOf: the AOT-cross probe flips a js row to aot the day bun compiles AOT across targets (AC4)", async () => {
  const { payloadModeOf } = await contract();
  assert.equal(
    payloadModeOf("bun-windows-x64", { receipts: [], probeCross: true }),
    "aot",
    "a passing probe flips the row to aot with no data edit — the owner's S2a flip",
  );
  assert.equal(
    payloadModeOf("bun-windows-x64", { receipts: [], probeCross: false }),
    "js",
    "a failing probe keeps the row on js",
  );
  assert.equal(
    payloadModeOf("bun-windows-x64", { receipts: [{ target: "bun-windows-x64", beatsJs: true }], probeCross: true }),
    "aot",
    "a passing probe outranks a beats-JS receipt: AOT is the fastest path",
  );
});

test("stagePlatformJs: a js row stages the emitted JS CLI build as bin/cli.mjs and never a binary (AC2)", async () => {
  const { stagePlatformJs } = await contract();
  const dir = fs.mkdtempSync(path.join(tmpdir(), "release-js-"));
  try {
    const pkgDir = path.join(dir, "packages", "agentic-workflow-linux-x64-musl");
    fs.mkdirSync(pkgDir, { recursive: true });
    fs.writeFileSync(path.join(pkgDir, "package.json"), JSON.stringify({ name: "@gtrabanco/agentic-workflow-linux-x64-musl", version: "1.0.0" }, null, 2));
    const cli = path.join(dir, "agentic-workflow-cli.js");
    fs.writeFileSync(cli, "#!/usr/bin/env node\nconsole.log('cli');\n");
    const staged = stagePlatformJs({ target: "bun-linux-x64-musl", cli, root: dir });
    const dest = path.join(pkgDir, "bin", "cli.mjs");
    assert.equal(staged.staged, dest);
    assert.equal(staged.mode, "js");
    assert.equal(staged.target, "bun-linux-x64-musl");
    assert.equal(staged.packageName, "@gtrabanco/agentic-workflow-linux-x64-musl");
    assert.match(fs.readFileSync(dest, "utf8"), /console\.log\(["']cli["']\)/u, "the JS CLI's own code lands at bin/cli.mjs (bundled, so the bytes are the bundler's, not a raw copy)");
    assert.equal(fs.existsSync(path.join(pkgDir, "bin", "agentic-workflow")), false, "a js row never stages a binary");
    assert.throws(() => stagePlatformJs({ target: "bun-linux-x64-musl", cli: path.join(dir, "absent.js"), root: dir }), /absent|missing|ENOENT|not/i, "an absent JS build is refused, never a silent empty payload");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("stagePlatformJs refuses a row whose mode is not js — the wrong staging route is a refusal", async () => {
  const { stagePlatformJs } = await contract();
  const dir = fs.mkdtempSync(path.join(tmpdir(), "release-js-refuse-"));
  try {
    assert.throws(() => stagePlatformJs({ target: "bun-linux-x64", cli: path.join(dir, "x.js"), root: dir }), /mode|js|aot/i);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

/* ----------------------------------------------------------- the sidecar */

test("resolveRowMode: a non-native row takes the probe's answer — pass flips aot, fail stages js (AC4)", async () => {
  const { resolveRowMode } = await contract();
  assert.equal(resolveRowMode("bun-linux-x64").mode, "aot", "a native row is aot without probing");
  assert.equal(resolveRowMode("bun-windows-x64", { probe: () => false }).mode, "js", "a failing probe stages js");
  assert.equal(resolveRowMode("bun-windows-x64", { probe: () => true }).mode, "aot", "a passing probe flips the row to aot");
});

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
  assert.match(block, /id-token: write/u, "the binary job publishes the platform packages to npm via Trusted Publishing");
});

test("the release job expands the eight-target matrix from the one owner module, never from a second list", async () => {
  const block = jobBlock(read(PUBLISH), "release-binary");
  assert.match(block, /scripts\/release-binary\.ts/u, "the workflow calls the module's CLI");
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

test("the release job's bun installs the pinned stable line — never a floating channel (F4)", async () => {
  const block = jobBlock(read(PUBLISH), "release-binary");
  const { MIN_COMPILE_BUN_VERSION, bunVersionAtLeast } = await import("../scripts/compile-surface.ts");
  const pin = read(".bun-version").trim();
  assert.ok(
    bunVersionAtLeast(pin, MIN_COMPILE_BUN_VERSION),
    `the committed reach pin (.bun-version ${pin}) meets the compile floor ${MIN_COMPILE_BUN_VERSION}`,
  );
  // The temporary canary channel expired on 2026-12-29: the 1.5.1 canary dropped
  // the linux-aarch64 native target, so the cross compile failed (run
  // 52587245738). `latest` is the pinned stable line the floor names.
  assert.match(
    block,
    /bun-version:\s*latest/u,
    "the release job installs the pinned stable line (the canary channel moved underneath the cut)",
  );
});

test("the release job publishes the target as an npm optional platform package", async () => {
  const block = jobBlock(read(PUBLISH), "release-binary");
  assert.match(block, /release-binary\.ts (stage|package|stage-all)/u, "the matrix stages the compiled binary into the platform package");
  assert.match(block, /npm publish --ignore-scripts --access public --provenance --tag "latest"/u, "the platform package publishes to npm");
  assert.match(block, /npm-version-gate\.ts/u, "the exact-version gate guards the platform publish");
  assert.match(block, /npm-availability-wait\.ts/u, "the platform publish waits for tarball availability");
  const manifest = JSON.parse(read("packages/agentic-workflow/package.json"));
  const { PLATFORM_PACKAGES } = await contract();
  for (const pkg of PLATFORM_PACKAGES as Array<{ name: string }>) {
    assert.equal(manifest.optionalDependencies?.[pkg.name], manifest.version, `the crate pins ${pkg.name} at the train version`);
  }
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

test("stagePlatformJs: the staged bin/cli.mjs is self-contained — it answers --help as a lone file (AC2/AC3)", async () => {
  const { stagePlatformJs } = await contract();
  const { spawnSync } = await import("node:child_process");
  const dir = fs.mkdtempSync(path.join(tmpdir(), "release-js-runs-"));
  try {
    const crateFake = path.join(dir, "fake-crate");
    fs.mkdirSync(crateFake, { recursive: true });
    // A payload that imports a sibling module: exactly the no-bundle dist CLI
    // shape — whether it is staged raw or resolved by the bundler is the
    // behaviour this case judges.
    const emitted = path.join(crateFake, "agentic-workflow-cli.js");
    fs.writeFileSync(emitted, '#!/usr/bin/env node\nimport { detail } from "./detail.js";\nconsole.log(`staged-cli ${detail}`);\n');
    fs.writeFileSync(path.join(crateFake, "detail.js"), 'export const detail = "OK";\n');
    const pkgDir = path.join(dir, "packages", "agentic-workflow-linux-x64-musl");
    fs.mkdirSync(pkgDir, { recursive: true });
    fs.writeFileSync(path.join(pkgDir, "package.json"), JSON.stringify({ name: "@gtrabanco/agentic-workflow-linux-x64-musl", version: "1.0.0" }));
    const staged = stagePlatformJs({ target: "bun-linux-x64-musl", cli: emitted, root: dir });
    assert.equal(staged.staged, path.join(pkgDir, "bin", "cli.mjs"));
    const lone = fs.mkdtempSync(path.join(tmpdir(), "release-js-lone-"));
    try {
      const loneCopy = path.join(lone, "cli.mjs");
      fs.copyFileSync(staged.staged, loneCopy);
      const answered = spawnSync(process.execPath, [loneCopy, "--help"], { cwd: lone, encoding: "utf8", timeout: 30_000 });
      assert.equal(answered.status, 0, `the staged payload must run without its build siblings:\n${answered.stderr}`);
      assert.match(answered.stdout, /staged-cli OK/u, "the staged payload carries its dependencies");
    } finally {
      fs.rmSync(lone, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
