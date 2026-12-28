#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/package.json,packages/agentic-workflow/bin/agentic-workflow.ts,scripts/package-build.ts,scripts/release-binary.ts obligations=distribution-contract,boundary,contract

/**
 * pack-bin.test.ts — the published tarball's executable entry (owner-directed
 * scope extension D11/D12 of fix/1042).
 *
 * The npm-installed CLI is a launcher that executes the compiled AOT binary
 * from the matching optional platform package; when that package is absent it
 * falls back to the pure-JS CLI shipped in the crate's dist. This suite packs
 * the crate the way the release does, installs the tarball into a throwaway
 * prefix, proves both routes under plain Node, and checks the published graph
 * carries no TypeScript specifier.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

import { HOST_TARGET } from "../scripts/compile-surface.ts";
import { bundleJsPayload, compileTarget, platformPackageFor } from "../scripts/release-binary.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CRATE_DIR = path.join(ROOT, "packages", "agentic-workflow");
const BUN = process.env.BUN_BIN ?? "bun";
const NODE = process.env.NODE_BIN ?? "node";

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

function packCrate(destination: string): string {
  const packed = spawnSync(BUN, ["pm", "pack", "--destination", destination, "--quiet"], {
    cwd: CRATE_DIR,
    encoding: "utf8",
    timeout: 120_000,
  });
  assert.equal(packed.status, 0, `packing the crate failed:\n${packed.stdout}\n${packed.stderr}`);
  const tarball = readdirSync(destination).find((name) => name.endsWith(".tgz"));
  assert.ok(tarball, "bun pm pack wrote no tarball");
  return path.join(destination, tarball);
}

function installTarball(tarball: string, prefix: string): string {
  const extract = mkdtempSync(path.join(prefix, "extract-"));
  const extracted = spawnSync("tar", ["-xzf", tarball, "-C", extract], { encoding: "utf8" });
  assert.equal(extracted.status, 0, `extracting the packed tarball failed:\n${extracted.stderr}`);
  const scopeDir = path.join(prefix, "node_modules", "@gtrabanco");
  mkdirSync(scopeDir, { recursive: true });
  const installed = path.join(scopeDir, "agentic-workflow");
  renameSync(path.join(extract, "package"), installed);
  rmSync(extract, { recursive: true, force: true });

  const crateModules = path.join(CRATE_DIR, "node_modules");
  for (const entry of readdirSync(crateModules)) {
    if (entry === "@gtrabanco") {
      for (const sub of readdirSync(path.join(crateModules, entry))) {
        if (sub === "agentic-workflow") continue;
        symlinkSync(path.join(crateModules, entry, sub), path.join(scopeDir, sub));
      }
      continue;
    }
    if (entry === "@types") continue;
    symlinkSync(path.join(crateModules, entry), path.join(prefix, "node_modules", entry));
  }
  return installed;
}

/** Materialize a REAL platform package directory under the scratch prefix for
 *  the host target. `installTarball` symlinks `@gtrabanco/*` into the workspace
 *  packages, so writing through it would both pollute the workspace and let a
 *  stale gitignored binary answer the launcher's binary route — a false green
 *  (fix 1149). The dir is replaced by a fresh copy of the shipped manifest. */
function materializeHostPlatformPackage(prefix: string): string {
  const host = platformPackageFor(HOST_TARGET as string);
  assert.ok(host, "this host resolves to a platform package");
  const scope = path.join(prefix, "node_modules", "@gtrabanco");
  mkdirSync(scope, { recursive: true });
  const pkgDir = path.join(scope, host.dirName);
  rmSync(pkgDir, { recursive: true, force: true });
  mkdirSync(path.join(pkgDir, "bin"), { recursive: true });
  copyFileSync(path.join(ROOT, "packages", host.dirName, "package.json"), path.join(pkgDir, "package.json"));
  return pkgDir;
}

function installHostPlatformPackage(prefix: string, compiledBinary: string): string {
  const host = platformPackageFor(HOST_TARGET as string);
  assert.ok(host, "this host resolves to a platform package");
  const pkgDir = materializeHostPlatformPackage(prefix);
  const dest = path.join(pkgDir, host.binary);
  copyFileSync(compiledBinary, dest);
  chmodSync(dest, 0o755);
  return pkgDir;
}

/** Install a host platform package that carries ONLY the js payload at `bin/cli.mjs`. */
function installHostPlatformJsPackage(prefix: string, jsCli: string): string {
  const pkgDir = materializeHostPlatformPackage(prefix);
  const dest = path.join(pkgDir, "bin", "cli.mjs");
  copyFileSync(jsCli, dest);
  chmodSync(dest, 0o755);
  return pkgDir;
}

test("the packed crate installs a launcher with a JS fallback and runs the compiled binary under plain node", { timeout: 120_000 }, () => {
  // justifies: distribution-contract — a consumer that installs the tarball
  // must get the compiled host-platform binary when optional dependencies are
  // installed, and the JS fallback must still run when they are absent.
  const scratch = mkdtempSync(path.join(tmpdir(), "aw-pack-bin-"));
  try {
    const tarball = packCrate(scratch);
    const installed = installTarball(tarball, scratch);

    const manifest = JSON.parse(readFileSync(path.join(installed, "package.json"), "utf8")) as {
      version: string;
      bin?: Record<string, string>;
      files?: string[];
      optionalDependencies?: Record<string, string>;
    };
    const binRel = manifest.bin?.["agentic-workflow"];
    assert.equal(binRel, "./dist/bin/agentic-workflow.js", "the manifest bin entry points at the launcher");
    assert.equal(JSON.stringify(manifest).includes("bin/agentic-workflow.ts"), false, "the TS bin is not in the manifest");
    assert.equal((manifest.files ?? []).includes("bin"), false, "the whole bin/ directory is not packed while a TS entry lives there");
    assert.equal(manifest.optionalDependencies?.["@gtrabanco/agentic-workflow-linux-x64"], manifest.version, "the crate pins the platform packages at its version");

    const binPath = path.resolve(installed, binRel);
    assert.ok(existsSync(binPath), "the emitted launcher is present in the installed tarball");
    const fallbackPath = path.join(installed, "dist", "bin", "agentic-workflow-cli.js");
    assert.ok(existsSync(fallbackPath), "the JS fallback CLI ships beside the launcher");
    assert.equal(existsSync(path.join(installed, "bin", "agentic-workflow.ts")), false, "the TS bin is not shipped");
    assert.ok((statSync(binPath).mode & 0o111) !== 0, "the emitted launcher is executable");
    const binSource = readFileSync(binPath, "utf8");
    assert.match(binSource, /^#!\/usr\/bin\/env node\n/u, "the emitted launcher keeps the portable node shebang");

    // justification: boundary — the published executable graph is pure JS; an
    // unrewritten `.ts` import fails at Node's module loader.
    const distJs = walk(path.join(installed, "dist")).filter((file) => file.endsWith(".js"));
    for (const file of distJs) {
      const text = readFileSync(file, "utf8");
      const tsSpecifier = /(?:from\s+|import\s*\(\s*|import\s+)(["'])([^"']+\.ts)\1/u.test(text);
      assert.equal(tsSpecifier, false, `${path.relative(installed, file)} imports a TypeScript specifier`);
    }

    const cwd = path.join(scratch, "project");
    mkdirSync(cwd, { recursive: true });
    const env = { ...process.env, HOME: scratch, PI_CODING_AGENT_DIR: path.join(scratch, "pi-agent") };
    const run = (args: string[]) =>
      spawnSync(NODE, [binPath, ...args], { cwd, encoding: "utf8", env, timeout: 30_000 });

    // justification: failure-path — without the optional platform package the
    // launcher still serves the command through the shipped JS fallback.
    for (const args of [["--help"], ["telemetry", "reconstruct", "--help"], ["resolve-passes"]] as string[][]) {
      const fallback = run(args);
      assert.equal(fallback.status, 0, `fallback ${args.join(" ")} exited ${fallback.status}:\n${fallback.stderr}`);
    }

    // justification: contract — with the optional platform package installed
    // the launcher executes the compiled binary itself; removing the JS
    // fallback proves the binary route is the one that answered.
    assert.ok(HOST_TARGET, "the host has a bun compile target");
    const buildDir = path.join(scratch, "platform-build");
    mkdirSync(buildDir, { recursive: true });
    const compiled = path.join(buildDir, "agentic-workflow-bin");
    const built = compileTarget({ target: HOST_TARGET as string, outfile: compiled });
    assert.equal(built.outcome, "built", `compiling the host binary failed: ${built.detail ?? ""}`);
    installHostPlatformPackage(scratch, compiled);
    renameSync(fallbackPath, `${fallbackPath}.disabled`);

    const help = run(["--help"]);
    assert.equal(help.status, 0, `--help exited ${help.status}:\n${help.stderr}`);
    assert.match(help.stdout, /agentic-workflow — the universal CLI's own grammar/u);

    const reconstructHelp = run(["telemetry", "reconstruct", "--help"]);
    assert.equal(reconstructHelp.status, 0, `telemetry reconstruct --help exited ${reconstructHelp.status}:\n${reconstructHelp.stderr}`);
    assert.match(reconstructHelp.stdout, /usage: agentic-workflow telemetry reconstruct/u);

    const readOnly = run(["resolve-passes"]);
    assert.equal(readOnly.status, 0, `resolve-passes exited ${readOnly.status}:\n${readOnly.stderr}`);
    assert.equal(JSON.parse(readOnly.stdout).schema, "resolve-passes@1");
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});

test("a platform package carrying only the js payload at bin/cli.mjs serves --help under plain node", { timeout: 120_000 }, () => {
  // justifies: contract — the launcher's resolution order grows the platform
  // JS step (fix 1149, D3): binary → platform bin/cli.mjs → crate JS fallback.
  // A js-mode row publishes no binary, so a consumer must still be served.
  const scratch = mkdtempSync(path.join(tmpdir(), "aw-pack-bin-js-"));
  try {
    const tarball = packCrate(scratch);
    const installed = installTarball(tarball, scratch);
    const fallbackPath = path.join(installed, "dist", "bin", "agentic-workflow-cli.js");
    assert.ok(existsSync(fallbackPath), "the crate JS fallback ships beside the launcher");
    const binPath = path.resolve(installed, JSON.parse(readFileSync(path.join(installed, "package.json"), "utf8")).bin["agentic-workflow"]);

    // The platform package carries ONLY the bundled js payload — no binary, and
    // no workspace symlink that could lend a stale compiled binary to the test.
    const jsPayload = path.join(scratch, "payload-cli.mjs");
    bundleJsPayload({ cli: fallbackPath, outfile: jsPayload });
    installHostPlatformJsPackage(scratch, jsPayload);
    // Disable the crate fallback so the platform JS is the only route that can answer.
    renameSync(fallbackPath, `${fallbackPath}.disabled`);

    const cwd = path.join(scratch, "project");
    mkdirSync(cwd, { recursive: true });
    const env = { ...process.env, HOME: scratch, PI_CODING_AGENT_DIR: path.join(scratch, "pi-agent") };
    const help = spawnSync(NODE, [binPath, "--help"], { cwd, encoding: "utf8", env, timeout: 30_000 });
    assert.equal(help.status, 0, `--help exited ${help.status}:\n${help.stderr}`);
    assert.match(help.stdout, /agentic-workflow — the universal CLI's own grammar/u, "the platform JS answered, not a missing-binary error");
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});
