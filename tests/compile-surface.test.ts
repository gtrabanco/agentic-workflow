#!/usr/bin/env node
// test-obligation: protects=scripts/compile-surface.ts obligations=contract,failure-path,boundary

/**
 * compile-surface.test.ts — sibling suite of `scripts/compile-surface.ts`.
 *
 * The compile surface owns three contracts the AOT binary depends on
 * (unit 1011, S1 + S5): the bun floor that can compile+trim at all (D5), the
 * `--asset` list the compiled bundle's shipped-resource reads resolve
 * (S3 — a missing asset is a runtime ENOENT inside the binary), and the
 * hash marker that decides whether a dev install recompiles. The dev hook
 * itself lives in `run-root-suite.ts` and is pinned in its sibling suite.
 *
 * Every case runs against throwaway roots: nothing of this repository is
 * touched and no compiler is invoked.
 */

import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  COMPILE_ASSETS,
  CRATE_PACKAGE_DIR,
  HOST_TARGET,
  MIN_COMPILE_BUN_VERSION,
  bunVersionAtLeast,
  compileArgv,
  compileHashMarker,
  compileMarkerPath,
  compileState,
  devInstallGate,
  ensureCompileBuild,
  hostTargetFor,
  readCompileMarker,
  supportsAot,
  supportsAotCrossCompile,
  writeCompileMarker,
} from "../scripts/compile-surface.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function scratchTree(files: Record<string, string> = {}): string {
  const dir = mkdtempSync(path.join(tmpdir(), "compile-surface-"));
  for (const [rel, content] of Object.entries(files)) {
    const file = path.join(dir, rel);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
  return dir;
}

/* -------------------------------------------------------------- the floor */

test("bunVersionAtLeast: compares the major/minor/patch triple, never a string", () => {
  assert.equal(bunVersionAtLeast("1.5.0"), true);
  assert.equal(bunVersionAtLeast("1.5.12"), true);
  assert.equal(bunVersionAtLeast("1.6.0"), true);
  assert.equal(bunVersionAtLeast("2.0.0"), true);
  assert.equal(bunVersionAtLeast("1.4.5"), false);
  assert.equal(bunVersionAtLeast("1.4.99"), false);
  assert.equal(bunVersionAtLeast("0.9.0"), false);
  assert.equal(bunVersionAtLeast("1.5.0-canary.1"), true, "a pre-release of the floor does not read below it");
  assert.equal(bunVersionAtLeast("not-a-version"), false);
});

test("devInstallGate: only AGENTIC_WORKFLOW_DEV_INSTALL=local arms the dev compile", () => {
  assert.equal(devInstallGate({ AGENTIC_WORKFLOW_DEV_INSTALL: "local" }).armed, true);
  assert.equal(devInstallGate({}).armed, false);
  assert.equal(devInstallGate({ AGENTIC_WORKFLOW_DEV_INSTALL: "" }).armed, false);
  assert.equal(devInstallGate({ AGENTIC_WORKFLOW_DEV_INSTALL: "ci" }).armed, false);
});

test("hostTargetFor: the eight bun targets, and the two hosts this box can resolve", () => {
  assert.equal(hostTargetFor({ platform: "linux", arch: "x64" }), "bun-linux-x64");
  assert.equal(hostTargetFor({ platform: "linux", arch: "arm64" }), "bun-linux-arm64");
  assert.equal(hostTargetFor({ platform: "darwin", arch: "x64" }), "bun-darwin-x64");
  assert.equal(hostTargetFor({ platform: "darwin", arch: "arm64" }), "bun-darwin-arm64");
  assert.equal(hostTargetFor({ platform: "win32", arch: "x64" }), "bun-windows-x64");
  assert.equal(hostTargetFor({ platform: "win32", arch: "arm64" }), "bun-windows-arm64");
  assert.equal(hostTargetFor({ platform: "freebsd", arch: "x64" }), null, "a host with no bun target never pretends to compile");
});

test("HOST_TARGET is the target the host resolves to, and the compile surface names a real crate package", () => {
  assert.ok(HOST_TARGET !== null, "this host resolves to a bun target");
  assert.match(HOST_TARGET, /^bun-(linux|darwin|windows)-(x64|arm64)$/);
  assert.equal(HOST_TARGET, hostTargetFor({ platform: process.platform, arch: process.arch }));
  assert.equal(CRATE_PACKAGE_DIR, path.join(ROOT, "packages", "agentic-workflow"));
  assert.ok(MIN_COMPILE_BUN_VERSION === "1.5.0", "the floor is the spike pin from issue #1011");
});

/* --------------------------------------------------------- the asset list */

test("COMPILE_ASSETS is the exact set of shipped resources the compiled bundle reads", () => {
  // The list is derived from the crate's own shipped-resource reads: a new
  // read without its asset fails in the compiled binary with ENOENT, and a
  // dropped one leaves a resource embedded that nothing reads.
  assert.deepEqual([...COMPILE_ASSETS], [
    "package.json",
    "README.md",
    "src/runner/catalog.json",
    "src/audit-pr-gate/index.ts",
  ]);
  for (const asset of COMPILE_ASSETS) {
    const file = path.join(CRATE_PACKAGE_DIR, asset);
    assert.ok(readFileSync(file), `asset ${asset} exists in the crate package`);
  }
});

test("compileArgv: one host target, --aot --trim, an explicit --asset per resource, no remove list (D2/D4)", () => {
  const argv = compileArgv({ entry: "bin/agentic-workflow.ts", outfile: "/tmp/out/bin" });
  assert.equal(argv[0], "build");
  assert.ok(argv.includes("--compile"), "--compile is the AOT build mode");
  assert.ok(argv.includes("--aot"), "unit 1045 D2: --aot is the real AOT path (--compile --trim alone is JIT)");
  assert.ok(argv.includes("--trim"), "--trim is the unit's contract");
  assert.ok(!argv.some((arg) => /trim\.remove/.test(arg)), "D4: no explicit remove list");
  assert.equal(argv.filter((arg) => arg === "--asset").length, COMPILE_ASSETS.length, "one --asset per resource");
  for (const asset of COMPILE_ASSETS) assert.ok(argv.includes(asset), `asset ${asset} travels in argv`);
  assert.ok(argv.includes("--outfile"));
  assert.equal(argv[argv.indexOf("--outfile") + 1], "/tmp/out/bin");
  assert.equal(argv[argv.length - 1], "bin/agentic-workflow.ts", "the entry is the last positional");
});

test("compileArgv: aot:false is the recorded JIT fallback and supportsAot probes the flag's own help line", () => {
  const fallback = compileArgv({ entry: "bin/agentic-workflow.ts", outfile: "/tmp/out/bin", aot: false });
  assert.ok(!fallback.includes("--aot"), "the fallback drops --aot only");
  assert.ok(fallback.includes("--trim"), "--trim stays in the fallback");
  assert.equal(supportsAot(() => ({ status: 0, stdout: "      --aot   (EXPERIMENTAL)\n", stderr: "" })), true);
  assert.equal(supportsAot(() => ({ status: 0, stdout: "      --compile\n", stderr: "" })), false);
  assert.equal(supportsAot(() => ({ status: 1, stdout: "", stderr: "no" })), false);
});

/* ------------------------------------ the aot-cross capability probe (1149) */

test("supportsAotCrossCompile: a passing probe --aot --target <foreign> answers true, measured never assumed", () => {
  const calls: Array<{ bin: string; args: string[] }> = [];
  const ok = supportsAotCrossCompile({
    target: "bun-windows-x64",
    spawn: (bin, args) => {
      calls.push({ bin, args });
      return { status: 0, stdout: "", stderr: "" };
    },
  });
  assert.equal(ok, true, "a probe that compiled for a foreign target answers true");
  assert.equal(calls.length, 1, "one spawn per probe — never a flag-help read");
  const args = calls[0].args;
  assert.ok(args.includes("--aot"), "the probe passes --aot");
  assert.ok(args.includes("--target"), "the probe passes --target");
  assert.equal(args[args.indexOf("--target") + 1], "bun-windows-x64", "the foreign target is the one asked for");
  assert.ok(args.includes("--compile"), "the try is a --compile build");
});

test("supportsAotCrossCompile: a failing probe (bun refuses --aot with --target) answers false", () => {
  const refused = supportsAotCrossCompile({
    target: "bun-windows-x64",
    spawn: () => ({ status: 1, stdout: "", stderr: "error: --aot can't cross-compile. It only builds for the platform it runs on\n" }),
  });
  assert.equal(refused, false, "a refusing toolchain reads false");
  const errored = supportsAotCrossCompile({
    target: "bun-linux-arm64-musl",
    spawn: () => ({ status: null, error: Object.assign(new Error("spawn bun ENOENT"), { code: "ENOENT" }) }),
  });
  assert.equal(errored, false, "an absent toolchain reads false instead of throwing");
});

test("supportsAotCrossCompile: a host target is not a foreign probe -- the question is cross-compilation", () => {
  let spawns = 0;
  const answer = supportsAotCrossCompile({
    target: HOST_TARGET as string,
    spawn: () => {
      spawns += 1;
      return { status: 1, stdout: "", stderr: "refused\n" };
    },
  });
  assert.equal(answer, false, "the host target runs natively -- the cross probe answers false, never a silent true");
  assert.equal(spawns, 0, "no foreign probe spawns for the host target");
});

test("supportsAotCrossCompile: the probe compiles a tiny entry into a scratch file and leaves the tree alone", () => {
  const seen: string[][] = [];
  const answer = supportsAotCrossCompile({
    target: "bun-darwin-arm64",
    spawn: (_bin, args, options) => {
      seen.push(args);
      const scratch = options?.cwd as string | undefined;
      if (scratch !== undefined) {
        const entry = path.join(scratch, "probe.js");
        assert.doesNotThrow(() => readFileSync(entry), "the scratch entry exists while the probe runs");
        assert.ok(args.includes(entry), "the probe compiles the scratch entry, never the crate's entry");
      }
      return { status: 0, stdout: "", stderr: "" };
    },
  });
  assert.equal(answer, true);
  assert.equal(seen.length, 1);
});

/* ------------------------------------------------------------ the aot axis */

test("compileArgv aot: the host target compiles ahead of time -- --aot is in argv (#1046)", () => {
  const argv = compileArgv({ entry: "bin/agentic-workflow.ts", outfile: "/tmp/out/bin", target: HOST_TARGET });
  assert.ok(argv.includes("--aot"), "the host build carries --aot (machine code, no startup parse)");
});

test("compileArgv aot: a passing AOT-cross probe flips a cross target to --aot --target (fix 1149 AC4)", () => {
  const argv = compileArgv({ entry: "bin/agentic-workflow.ts", outfile: "/tmp/out/bin", target: "bun-windows-x64", aotCross: true });
  assert.ok(argv.includes("--aot"), "a passing probe compiles --aot for the foreign target");
  assert.equal(argv[argv.indexOf("--target") + 1], "bun-windows-x64", "the foreign target is still named");
  const off = compileArgv({ entry: "bin/agentic-workflow.ts", outfile: "/tmp/out/bin", target: "bun-windows-x64", aotCross: false });
  assert.ok(!off.includes("--aot"), "a failing/absent probe keeps the JIT cross-compile");
});

test("compileArgv aot: a cross-compile target drops --aot -- --aot cannot cross-compile (#1046)", () => {
  const argv = compileArgv({ entry: "bin/agentic-workflow.ts", outfile: "/tmp/out/bin", target: "bun-darwin-arm64" });
  const other = compileArgv({ entry: "bin/agentic-workflow.ts", outfile: "/tmp/out/bin", target: "bun-windows-x64" });
  for (const [label, list] of [["darwin", argv], ["windows", other]]) {
    assert.ok(!list.includes("--aot"), `${label}: --aot is absent — cross-compiles stay on the JIT bundle`);
    assert.ok(list.includes("--target", 1) || list.includes("--target"), `${label}: the build names its --target`);
  }
});

/* ------------------------------------------------------- the release matrix */

test("RELEASE_MATRIX aot: the two glibc linux rows and the darwin rows carry native runners (#1046)", async () => {
  const { RELEASE_MATRIX } = await import("../scripts/release-binary.ts");
  assert.equal(RELEASE_MATRIX[0].aot, true, "bun-linux-x64 compiles AOT on a native linux x64 runner");
  assert.equal(RELEASE_MATRIX[1].aot, true, "bun-linux-arm64 compiles AOT on a native linux arm64 runner");
  assert.equal(RELEASE_MATRIX[6].aot, true, "bun-darwin-x64 compiles AOT on a native macos runner");
  assert.equal(RELEASE_MATRIX[7].aot, true, "bun-darwin-arm64 compiles AOT on a native macos runner");
  assert.equal(RELEASE_MATRIX[4].aot, false, "bun-windows-x64 stays on the JIT cross-compile");
  assert.equal(RELEASE_MATRIX[5].aot, false, "bun-windows-arm64 stays on the JIT cross-compile");
});

test("RELEASE_MATRIX aot: the musl rows stay JIT cross-compiled -- no native musl runner exists (#1046)", async () => {
  const { RELEASE_MATRIX } = await import("../scripts/release-binary.ts");
  assert.equal(RELEASE_MATRIX[2].aot, false, "bun-linux-x64-musl has no native musl GitHub runner");
  assert.equal(RELEASE_MATRIX[3].aot, false, "bun-linux-arm64-musl has no native musl GitHub runner");
  assert.match(RELEASE_MATRIX[2].reason, /musl/u, "the musl row names why it cannot compile AOT");
  assert.match(RELEASE_MATRIX[4].reason, /cross/u, "the windows row names why it cannot compile AOT");
});

/* -------------------------------------------------------------- the marker */

test("compileHashMarker: deterministic over the inputs, sensitive to content and the target", () => {
  const root = scratchTree({
    "packages/agentic-workflow/bin/agentic-workflow.ts": "#!/usr/bin/env node\nconsole.log(1);\n",
    "packages/agentic-workflow/src/a.mjs": "export const a = 1;\n",
  });
  try {
    const a = compileHashMarker({ root });
    assert.match(a, /^[0-9a-f]{64}$/, "a sha256 hex digest");
    assert.equal(compileHashMarker({ root }), a, "same tree, same marker");

    writeFileSync(path.join(root, "packages", "agentic-workflow", "src", "a.mjs"), "export const a = 2;\n");
    const b = compileHashMarker({ root });
    assert.notEqual(b, a, "a source edit moves the marker");

    const c = compileHashMarker({ root, target: "bun-darwin-arm64" });
    assert.notEqual(c, b, "the target is part of the marker");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("compileHashMarker: the emit owner's scratch siblings never enter the hash", async () => {
  // Independent obligation: the build-output exclusion (dist/, dist-compile/,
  // node_modules/) extends to the emit owner's staging/previous siblings — a
  // concurrent build's scratch tree present during a marker computation must
  // not move the hash a compile cache keys on (the pooled gate red observed
  // as the staging/previous ENOENT inside compile-surface this leg).
  const root = scratchTree({
    "packages/agentic-workflow/src/a.mjs": "export const a = 1;\n",
  });
  try {
    const before = compileHashMarker({ root });
    const staging = path.join(root, "packages", "agentic-workflow", ".package-build-staging-424242");
    mkdirSync(path.join(staging, "runner"), { recursive: true });
    writeFileSync(path.join(staging, "runner", "passive.d.ts"), "export {};");
    mkdirSync(path.join(root, "packages", "agentic-workflow", ".package-build-previous-424242"), { recursive: true });
    writeFileSync(path.join(root, "packages", "agentic-workflow", ".package-build-previous-424242", "audit-pr-gate.d.ts"), "export {};");
    const after = compileHashMarker({ root });
    assert.equal(after, before, "a scratch sibling in the tree does not move the marker");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("readCompileMarker / writeCompileMarker: the marker file round-trips and refuses a missing file as null", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "compile-marker-"));
  try {
    const file = path.join(dir, "compile-hash.txt");
    assert.equal(readCompileMarker(file), null, "an absent marker file reads as null, never a throw");
    writeCompileMarker(file, "abc123");
    assert.equal(readCompileMarker(file), "abc123");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("compileState: absent binary or marker mismatch is stale; a matching marker with a binary is fresh", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "compile-state-"));
  try {
    const outfile = path.join(dir, "bin");
    const markerPath = path.join(dir, "compile-hash.txt");
    assert.equal(compileState({ outfile, markerPath, hash: "h1" }).status, "missing", "no binary yet");
    writeFileSync(outfile, "binary");
    assert.equal(compileState({ outfile, markerPath, hash: "h1" }).status, "stale", "binary but no marker");
    writeCompileMarker(markerPath, "h0");
    assert.equal(compileState({ outfile, markerPath, hash: "h1" }).status, "stale", "marker from another hash");
    writeCompileMarker(markerPath, "h1");
    assert.equal(compileState({ outfile, markerPath, hash: "h1" }).status, "fresh", "marker matches and binary exists");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("compileMarkerPath: the marker lives beside the binary, keyed by target and version — the dev-install contract", () => {
  const one = compileMarkerPath({ outdir: "/tmp/out", target: "bun-linux-x64", version: "5.0.3" });
  const two = compileMarkerPath({ outdir: "/tmp/out", target: "bun-darwin-arm64", version: "5.0.3" });
  const three = compileMarkerPath({ outdir: "/tmp/out", target: "bun-linux-x64", version: "5.0.4" });
  assert.notEqual(one, two);
  assert.notEqual(one, three);
  assert.equal(path.dirname(one), "/tmp/out");
});

/* ----------------------------------------------------- the dev hook core */

test("ensureCompileBuild: absent toolchain is 'unavailable' and never throws", () => {
  const outcome = ensureCompileBuild({
    packageDir: CRATE_PACKAGE_DIR,
    spawn: () => ({ status: null, error: Object.assign(new Error("spawn bun ENOENT"), { code: "ENOENT" }) }),
  });
  assert.equal(outcome.outcome, "unavailable");
});

test("ensureCompileBuild: below-floor build is refused with an install hint, and the compiler never runs", () => {
  let ran = false;
  const outcome = ensureCompileBuild({
    packageDir: CRATE_PACKAGE_DIR,
    bunVersion: "1.4.5",
    spawn: () => {
      ran = true;
      return { status: 0, stdout: "", stderr: "" };
    },
  });
  assert.equal(outcome.outcome, "below-floor");
  const detail = outcome.detail ?? "";
  assert.match(detail, /1\.4\.5/);
  assert.match(detail, /1\.5\.0/);
  assert.match(detail, /bun upgrade|bun@/u, "the refusal names the install action");
  assert.equal(ran, false, "a below-floor toolchain never starts a compile");
});

test("ensureCompileBuild: a compile that ran and failed is 'failed' with the compiler's own output", () => {
  const outcome = ensureCompileBuild({
    packageDir: CRATE_PACKAGE_DIR,
    bunVersion: "1.5.0",
    spawn: () => ({ status: 1, stdout: "", stderr: "error: could not resolve --trim\n" }),
  });
  assert.equal(outcome.outcome, "failed");
  assert.match(outcome.output ?? "", /--trim/);
});

test("the crate package wires `build:compile` to the compile script (S1)", () => {
  const manifest = JSON.parse(readFileSync(path.join(CRATE_PACKAGE_DIR, "package.json"), "utf8")) as { scripts?: Record<string, string>; files?: string[] };
  assert.match(manifest.scripts?.["build:compile"] ?? "", /scripts\/build-compile\.ts/u, "build:compile runs the compile entry");
  assert.ok(!(manifest.files ?? []).includes("dist-compile"), "the compiled output is gitignored build output, never packed");
});

test("ensureCompileBuild: with no injected version it probes `bun --version` and refuses below the floor (D5)", () => {
  const calls: Array<{ bin: string; args: string[] }> = [];
  const outcome = ensureCompileBuild({
    packageDir: CRATE_PACKAGE_DIR,
    bunVersion: null,
    spawn: (bin, args) => {
      calls.push({ bin, args });
      if (args[0] === "--version") return { status: 0, stdout: "1.4.5\n", stderr: "" };
      return { status: 0, stdout: "", stderr: "" };
    },
  });
  assert.equal(outcome.outcome, "below-floor");
  assert.equal(calls.length, 1, "the probe is the only spawn: a below-floor toolchain never compiles");
  assert.deepEqual(calls[0].args, ["--version"]);
});

test("ensureCompileBuild: a probed >=1.5 version lets the compile run", () => {
  const calls: string[] = [];
  const outcome = ensureCompileBuild({
    packageDir: CRATE_PACKAGE_DIR,
    bunVersion: null,
    outdir: mkdtempSync(path.join(tmpdir(), "compile-probe-")),
    spawn: (bin, args) => {
      calls.push(args[0]);
      if (args[0] === "--version") return { status: 0, stdout: "1.5.0\n", stderr: "" };
      if (args[0] === "build" && args[1] === "--help") return { status: 0, stdout: "      --aot   (EXPERIMENTAL)\n", stderr: "" };
      return { status: 0, stdout: "", stderr: "" };
    },
  });
  assert.equal(outcome.outcome, "built");
  assert.deepEqual(calls, ["--version", "build", "build"], "version probe, the --aot support probe, then the compile");
});

test("ensureCompileBuild: a toolchain without --aot takes the recorded fallback and the result names it", () => {
  const argvSeen: string[][] = [];
  const outcome = ensureCompileBuild({
    packageDir: CRATE_PACKAGE_DIR,
    bunVersion: "1.5.0",
    outdir: mkdtempSync(path.join(tmpdir(), "compile-fallback-")),
    spawn: (bin, args) => {
      if (args[0] === "build" && args[1] === "--help") return { status: 0, stdout: "      --compile\n", stderr: "" };
      argvSeen.push(args);
      return { status: 0, stdout: "", stderr: "" };
    },
  });
  assert.equal(outcome.outcome, "built");
  assert.equal((outcome as { aot?: boolean }).aot, false, "the result reports the fallback, never a silent AOT claim");
  assert.ok(argvSeen[0] && !argvSeen[0].includes("--aot"), "the compile ran the JIT argv");
});

test("ensureCompileBuild: a foreign target compiles with --target, and only the probe's aotCross adds --aot (fix 1149 AC4)", () => {
  const argvSeen: string[][] = [];
  const fallback = ensureCompileBuild({
    packageDir: CRATE_PACKAGE_DIR,
    bunVersion: "1.5.0",
    target: "bun-windows-x64",
    outdir: mkdtempSync(path.join(tmpdir(), "compile-cross-")),
    spawn: (bin, args) => {
      if (args[0] === "build" && args[1] === "--help") return { status: 0, stdout: "      --aot\n", stderr: "" };
      if (args.includes("--aot") && args.includes("--target")) return { status: 1, stdout: "", stderr: "error: --aot can't cross-compile\n" };
      argvSeen.push(args);
      return { status: 0, stdout: "", stderr: "" };
    },
  });
  assert.equal(fallback.outcome, "built", `expected a built row: ${fallback.detail ?? ""}`);
  assert.ok(argvSeen[0]?.includes("--target"), "the foreign compile names its --target");
  assert.ok(argvSeen[0] && !argvSeen[0].includes("--aot"), "with no aot-cross capability the compile drops --aot");
});
