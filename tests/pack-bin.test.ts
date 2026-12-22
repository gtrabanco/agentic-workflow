#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/package.json,packages/agentic-workflow/bin/agentic-workflow.ts,scripts/package-build.ts obligations=distribution-contract,boundary,contract

/**
 * pack-bin.test.ts — the published tarball's executable entry (owner-directed
 * scope extension D11 of fix/1042).
 *
 * The npm-installed CLI must be a pure-JavaScript entry: Node 26 refuses to
 * type-strip a `.ts` file under `node_modules`, so a tarball whose `bin` points
 * at source TypeScript crashes before dispatch. This suite packs the crate the
 * way the release does, installs the tarball into a throwaway prefix, and
 * drives the installed bin under plain Node for the help surfaces and one
 * read-only subcommand.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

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

test("the packed crate installs a pure-JS bin that runs under plain node", { timeout: 60_000 }, () => {
  // justifies: distribution-contract — a consumer that installs the tarball
  // must get an executable Node can start; a `.ts` bin crashes in node_modules
  // before any subcommand runs.
  const scratch = mkdtempSync(path.join(tmpdir(), "aw-pack-bin-"));
  try {
    const tarball = packCrate(scratch);
    const installed = installTarball(tarball, scratch);

    const manifest = JSON.parse(readFileSync(path.join(installed, "package.json"), "utf8")) as {
      bin?: Record<string, string>;
      files?: string[];
    };
    const binRel = manifest.bin?.["agentic-workflow"];
    assert.equal(binRel, "./dist/bin/agentic-workflow.js", "the manifest bin entry points at the emitted JS");
    assert.equal(JSON.stringify(manifest).includes("bin/agentic-workflow.ts"), false, "the TS bin is not in the manifest");
    assert.equal((manifest.files ?? []).includes("bin"), false, "the whole bin/ directory is not packed while a TS entry lives there");

    const binPath = path.resolve(installed, binRel);
    assert.ok(existsSync(binPath), "the emitted JS bin is present in the installed tarball");
    assert.equal(existsSync(path.join(installed, "bin", "agentic-workflow.ts")), false, "the TS bin is not shipped");
    assert.ok((statSync(binPath).mode & 0o111) !== 0, "the emitted bin is executable");
    const binSource = readFileSync(binPath, "utf8");
    assert.match(binSource, /^#!\/usr\/bin\/env node\n/u, "the emitted bin keeps the portable node shebang");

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

    // justification: contract — the first surface a consumer touches is help;
    // it must answer exit 0 before any state or network read.
    const help = run(["--help"]);
    assert.equal(help.status, 0, `--help exited ${help.status}:\n${help.stderr}`);
    assert.match(help.stdout, /agentic-workflow — the universal CLI's own grammar/u);

    // justification: contract — the reported crash command's own help surface
    // must dispatch through the JS bin under plain Node.
    const reconstructHelp = run(["telemetry", "reconstruct", "--help"]);
    assert.equal(reconstructHelp.status, 0, `telemetry reconstruct --help exited ${reconstructHelp.status}:\n${reconstructHelp.stderr}`);
    assert.match(reconstructHelp.stdout, /usage: agentic-workflow telemetry reconstruct/u);

    // justification: contract — one read-only subcommand proves a lazy
    // subcommand module resolves its emitted `.js` siblings under plain Node.
    const readOnly = run(["resolve-passes"]);
    assert.equal(readOnly.status, 0, `resolve-passes exited ${readOnly.status}:\n${readOnly.stderr}`);
    assert.equal(JSON.parse(readOnly.stdout).schema, "resolve-passes@1");
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});
