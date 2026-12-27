#!/usr/bin/env node
// test-obligation: protects=scripts/package-build.ts obligations=contract,boundary,convention

/**
 * package-build.test.ts — the sibling suite of `scripts/package-build.ts`
 * (unit 1042 P1, D1/D6: the single shared emit owner `scripts/package-build.ts`,
 * the bun `--no-bundle --dts` form decisions.md D7 records).
 *
 * The contract it pins:
 *   entries     every non-ambient `src/**\/*.ts` is an entry; an ambient
 *               `*.d.ts` is never one and is never copied to dist (tsc's
 *               `--declaration` emit never landed them either)
 *   prune       the emitter extras (`dist/package.json`, `LICENSE`,
 *               `README.md`, `*.aot.ts`) are removed so the published file
 *               surface matches the tsc baseline
 *   shape       one `.js` + one `.d.ts` per source module, and a `dist/`
 *               rebuilt from scratch (no stale file survives a rebuild),
 *               published atomically: every emitted module is visible under
 *               `dist/` at the same instant, so a consumer importing during a
 *               concurrent rebuild never sees a missing module (the gate runs
 *               a rebuild step beside the suite pool)
 *   failure     a package dir with no source module exits non-zero, never
 *               silently producing an empty dist
 */

import test from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SCRIPT = path.join(ROOT, "scripts", "package-build.ts");

function fixture(): string {
  const dir = fs.mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "package-build-"));
  fs.mkdirSync(path.join(dir, "src"), { recursive: true });
  fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "fixture", type: "module" }, null, 2));
  fs.writeFileSync(path.join(dir, "src", "a.ts"), "export const a = 1;\n");
  fs.writeFileSync(path.join(dir, "src", "b.ts"), "import { a } from './a.js';\nexport const b = a + 1;\n");
  fs.writeFileSync(path.join(dir, "src", "ambient.d.ts"), "declare module 'x' { export const y: number; }\n");
  return dir;
}

function run(dir: string): number | null {
  const result = spawnSync(process.execPath, [SCRIPT, dir], { encoding: "utf8" });
  return result.status;
}

test("package-build: one js + one d.ts per source module, ambient excluded, wrappers pruned", () => {
  const dir = fixture();
  try {
    assert.equal(run(dir), 0, "the build of a fixture package exits 0");
    const dist = fs.readdirSync(path.join(dir, "dist")).sort();
    assert.deepEqual(dist, ["a.d.ts", "a.js", "b.d.ts", "b.js"], "the emitted tree is exactly the source modules' pair set");
    assert.ok(!dist.includes("package.json"), "the superseded emit form's dist/package.json wrapper is pruned");
    assert.ok(!dist.some((name) => name.endsWith(".aot.ts")), "the .aot.ts companions are pruned");
    assert.ok(!dist.includes("ambient.d.ts"), "an ambient .d.ts is never an entry and never copied");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("package-build: a rebuild replaces dist/ instead of adding to it", () => {
  const dir = fixture();
  try {
    assert.equal(run(dir), 0);
    fs.writeFileSync(path.join(dir, "dist", "stale.js"), "export const stale = 1;\n");
    assert.equal(run(dir), 0);
    assert.ok(!fs.existsSync(path.join(dir, "dist", "stale.js")), "a stale file does not survive a rebuild");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("package-build: a concurrent consumer import survives a rebuild — the emit publishes dist/ atomically", async () => {
  // Independent obligation: the gate runs a rebuild step beside the suite
  // pool, so a build must never leave `dist/` in a state where one emitted
  // module is readable and another is not — the exact failure a pooled suite
  // hit as `Cannot find module '@gtrabanco/agentic-workflow-schema'`
  // (unit 1042 E18's triage called it irreproducible; this case pins the
  // fix). The consumer imports while a rebuild is IN FLIGHT: the rmSync
  // form removes dist/a.js for the whole build, so any probe inside the
  // window fails; an atomic publish keeps the previous dist/ readable.
  const dir = fixture();
  try {
    assert.equal(run(dir), 0, "the first build publishes a complete dist/");
    fs.writeFileSync(path.join(dir, "dist", "stale.js"), "export const stale = 1;\n");
    const consumer = path.join(dir, "consumer.mjs");
    fs.writeFileSync(consumer, "import { a } from './dist/a.js'; import { b } from './dist/b.js';\nif (a !== 1 || b !== 2) process.exit(3);\n");
    let probes = 0;
    let midBuild = false;
    for (let iteration = 0; iteration < 4; iteration += 1) {
      // The build runs while this loop probes — the gate's exact schedule
      // (a rebuild step racing the suite pool). The probe window is bounded
      // so the case holds inside the suite's own per-test budget even when
      // the build is slow: ten in-flight probes per build, which the rmSync
      // form failed on from the first probe onwards (observed red).
      const child = spawn(process.execPath, [SCRIPT, dir], { stdio: "ignore" });
      const started = Date.now();
      let inFlight = 0;
      while (child.exitCode === null && !child.signalCode && inFlight < 10) {
        const probe = spawnSync(process.execPath, [consumer], { cwd: dir, encoding: "utf8" });
        probes += 1;
        inFlight += 1;
        if (Date.now() - started > 10) midBuild = true;
        if (probe.status !== 0) {
          child.kill();
          assert.fail(
            `a consumer import saw a half-published dist/ on iteration ${iteration} `
              + `(${probes} probes, build ${Date.now() - started}ms in): ${probe.stderr.trim().split("\n")[0]}`,
          );
        }
      }
      if (child.exitCode === null) {
        await new Promise((resolve) => child.once("exit", resolve));
      }
      assert.equal(child.exitCode, 0, "the rebuild exits 0");
    }
    assert.ok(probes > 10, "the probe actually ran while builds were in flight");
    assert.ok(midBuild, "probes overlapped the build window, not just its tail");
    assert.ok(!fs.existsSync(path.join(dir, "dist", "stale.js")), "atomic publish still replaces dist/ wholesale");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("package-build: a referenced ambient declaration is emitted so the d.ts graph resolves, an unreferenced one is never emitted", () => {
  const dir = fixture();
  try {
    // An ambient `src/*.d.ts` module declaration that a source resolves against.
    // Bun emits its declaration and the derived `.d.ts` imports it relatively
    // (`./my-shim.js` → `my-shim.d.ts`); an unreferenced ambient is never emitted.
    fs.writeFileSync(
      path.join(dir, "tsconfig.json"),
      JSON.stringify({ compilerOptions: { module: "NodeNext", moduleResolution: "NodeNext", strict: true, skipLibCheck: true }, include: ["src"] }, null, 2),
    );
    fs.writeFileSync(path.join(dir, "src", "my-shim.d.ts"), 'declare module "my-shim" {\n  export class Database { close(): void; }\n}\n');
    fs.writeFileSync(path.join(dir, "src", "lonely.d.ts"), 'declare module "lonely" {\n  export class Thing { run(): void; }\n}\n');
    fs.writeFileSync(
      path.join(dir, "src", "c.ts"),
      'import type { Database } from "my-shim";\nexport const f = (d: Database) => d.close();\n',
    );
    assert.equal(run(dir), 0, "the build exits 0");
    const dist = fs.readdirSync(path.join(dir, "dist"), { recursive: true }).filter((p) => typeof p === "string").sort();
    assert.ok(dist.includes("my-shim.d.ts"), "the referenced ambient declaration is emitted");
    assert.ok(!dist.includes("lonely.d.ts"), "an unreferenced ambient declaration is never emitted");
    const cDts = fs.readFileSync(path.join(dir, "dist", "c.d.ts"), "utf8");
    assert.match(cDts, /from\s+"\.\/my-shim\.js"/, "the derived declaration imports the emitted ambient declaration relatively");
    assert.ok(
      fs.existsSync(path.join(dir, "dist", "my-shim.d.ts")),
      "the declaration the derived `.d.ts` imports exists — the graph resolves",
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("package-build: nested modules keep their src/ directory shape and duplicate basenames never collide", () => {
  const dir = fixture();
  try {
    fs.mkdirSync(path.join(dir, "src", "alpha"), { recursive: true });
    fs.mkdirSync(path.join(dir, "src", "beta"), { recursive: true });
    fs.writeFileSync(path.join(dir, "src", "alpha", "index.ts"), "export const alpha = 1;\n");
    fs.writeFileSync(path.join(dir, "src", "beta", "index.ts"), "export const beta = 2;\n");
    assert.equal(run(dir), 0, "nested modules with a shared basename build without a collision");
    const dist = fs
      .readdirSync(path.join(dir, "dist"), { recursive: true })
      .filter((p) => typeof p === "string" && !p.includes("node_modules"))
      .sort();
    assert.deepEqual(
      dist,
      ["a.d.ts", "a.js", "alpha", "alpha/index.d.ts", "alpha/index.js", "b.d.ts", "b.js", "beta", "beta/index.d.ts", "beta/index.js"],
      "the emitted tree mirrors src/ (a nested module keeps its directory) and both index modules exist",
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("package-build: sibling imports stay real file imports and a .ts specifier is rewritten to .js", () => {
  const dir = fixture();
  try {
    // A module that imports its sibling with a `.ts` specifier (the crate's
    // tsconfig spelling). The emitted .js must keep a real relative import of
    // the sibling file (not an inlined copy — module state stays one instance)
    // and must spell the specifier `.js` so Node resolves it.
    fs.writeFileSync(path.join(dir, "src", "state.ts"), "export const registry = new Map<string, number>();\n");
    fs.writeFileSync(
      path.join(dir, "src", "reader.ts"),
      'import { registry } from "./state.ts";\nexport const size = () => registry.size;\n',
    );
    assert.equal(run(dir), 0, "the build exits 0");
    const emitted = fs.readFileSync(path.join(dir, "dist", "reader.js"), "utf8");
    assert.match(emitted, /from\s+"\.\/state\.js"/, "the sibling import is a real file import, spelled .js");
    const defined = fs.readdirSync(path.join(dir, "dist")).filter((n) => n === "state.js");
    assert.equal(defined.length, 1, "the stateful sibling is its own emitted module, not inlined per entry");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("package-build: the crate bin emits the JS launcher from bin/launcher.ts, never the compile entry", () => {
  const dir = fixture();
  try {
    fs.mkdirSync(path.join(dir, "bin"), { recursive: true });
    fs.writeFileSync(path.join(dir, "bin", "agentic-workflow.ts"), '#!/usr/bin/env node\nconsole.log("compile-entry");\n');
    fs.writeFileSync(path.join(dir, "bin", "launcher.ts"), '#!/usr/bin/env node\nconsole.log("launcher-entry");\n');
    assert.equal(run(dir), 0, "the build of a fixture package with a launcher exits 0");
    const emitted = fs.readFileSync(path.join(dir, "dist", "bin", "agentic-workflow.js"), "utf8");
    assert.match(emitted, /launcher-entry/u, "dist/bin/agentic-workflow.js is the launcher, not the compile entry");
    assert.doesNotMatch(emitted, /compile-entry/u, "the compile entry is not what npm ships as the bin");
    assert.match(emitted, /^#!\/usr\/bin\/env node\n/u, "the emitted launcher keeps the node shebang");
    assert.equal(/(?:from\s+|import\s*\(\s*|import\s+)(["'])[^"']*\.ts\1/u.test(emitted), false, "the emitted launcher imports no TypeScript specifier");
    assert.ok((fs.statSync(path.join(dir, "dist", "bin", "agentic-workflow.js")).mode & 0o111) !== 0, "the emitted launcher is executable");
    const fallback = fs.readFileSync(path.join(dir, "dist", "bin", "agentic-workflow-cli.js"), "utf8");
    assert.match(fallback, /compile-entry/u, "the JS fallback CLI is emitted from the compile entry");
    assert.match(fallback, /^#!\/usr\/bin\/env node\n/u, "the fallback CLI keeps the node shebang");
    assert.equal(/(?:from\s+|import\s*\(\s*|import\s+)(["'])[^"']*\.ts\1/u.test(fallback), false, "the fallback CLI imports no TypeScript specifier");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("package-build: a package with no source module fails closed", () => {
  const dir = fs.mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "package-build-empty-"));
  try {
    fs.mkdirSync(path.join(dir, "src"), { recursive: true });
    assert.notEqual(run(dir), 0, "an empty src/ exits non-zero");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("package-build: no usage argument exits 2", () => {
  const result = spawnSync(process.execPath, [SCRIPT], { encoding: "utf8" });
  assert.equal(result.status, 2, "a missing package dir is a usage error");
});

/**
 * A workspace fixture for the embed contract: `packages/host` embeds the
 * sibling `packages/embedded` package (name @acme/embedded) through the host
 * manifest's `embed` array. The host's own `node_modules` carries the link so
 * `--dts` can resolve the embedded package's declared types at emit time, as
 * the bun workspace link does in the real tree.
 */
function embedFixture({ embed = ["@acme/embedded"] as string[], dependencies = {} as Record<string, string>, peerDependencies = {} as Record<string, string> } = {}): { root: string; host: string } {
  const root = fs.mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "package-build-embed-"));
  const embeddedDir = path.join(root, "embedded");
  fs.mkdirSync(path.join(embeddedDir, "src"), { recursive: true });
  fs.mkdirSync(path.join(embeddedDir, "types"), { recursive: true });
  fs.writeFileSync(
    path.join(embeddedDir, "package.json"),
    JSON.stringify(
      {
        name: "@acme/embedded",
        version: "1.0.0",
        type: "module",
        exports: { "./thing": { types: "./types/thing.d.ts", import: "./src/thing.ts" } },
      },
      null,
      2,
    ),
  );
  fs.writeFileSync(path.join(embeddedDir, "src", "thing.ts"), 'export const GREETING = "hello from embedded";\nexport type Thing = { name: string };\n');
  fs.writeFileSync(path.join(embeddedDir, "types", "thing.d.ts"), "export declare const GREETING: string;\nexport type Thing = { name: string };\n");

  const host = path.join(root, "host");
  fs.mkdirSync(path.join(host, "src"), { recursive: true });
  fs.writeFileSync(
    path.join(host, "package.json"),
    JSON.stringify(
      {
        name: "host-fixture",
        version: "1.0.0",
        type: "module",
        embed,
        devDependencies: { "@acme/embedded": "1.0.0" },
        dependencies,
        peerDependencies,
      },
      null,
      2,
    ),
  );
  fs.mkdirSync(path.join(host, "node_modules", "@acme"), { recursive: true });
  fs.symlinkSync(path.relative(path.join(host, "node_modules", "@acme"), embeddedDir), path.join(host, "node_modules", "@acme", "embedded"), "dir");
  fs.writeFileSync(
    path.join(host, "src", "a.ts"),
    'import { GREETING } from "@acme/embedded/thing";\nimport type { Thing } from "@acme/embedded/thing";\nexport const hello = (name: string): string => `${GREETING} ${name}`;\nexport const make = (name: string): Thing => ({ name });\n',
  );
  return { root, host };
}

test("package-build: an embedded package is emitted inside dist and the host's specifiers rewrite to it", () => {
  const { root, host } = embedFixture();
  try {
    const result = spawnSync(process.execPath, [SCRIPT, host], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    const hostJs = fs.readFileSync(path.join(host, "dist", "a.js"), "utf8");
    assert.match(hostJs, /from\s+"\.\/internal\/embedded\/thing\.js"/, "the host import points at the emitted embedded copy");
    assert.doesNotMatch(hostJs, /@acme\/embedded/, "no import of the embedded package name survives in the emitted js");
    const hostDts = fs.readFileSync(path.join(host, "dist", "a.d.ts"), "utf8");
    assert.doesNotMatch(hostDts, /@acme\/embedded/, "no import of the embedded package name survives in the emitted declaration");
    assert.ok(fs.existsSync(path.join(host, "dist", "internal", "embedded", "thing.js")), "the embedded module is emitted inside dist");
    assert.ok(fs.existsSync(path.join(host, "dist", "internal", "embedded", "thing.d.ts")), "the embedded declaration is emitted inside dist");
    assert.ok(fs.existsSync(path.join(host, "dist", "internal", "package.json")), "a minimal manifest sits beside the embedded tree so import.meta.url package lookups resolve");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("package-build: an embedded package also listed in dependencies or peerDependencies fails closed", () => {
  for (const field of ["dependencies", "peerDependencies"] as const) {
    const { root, host } = embedFixture({ [field]: { "@acme/embedded": "1.0.0" } });
    try {
      const result = spawnSync(process.execPath, [SCRIPT, host], { encoding: "utf8" });
      assert.notEqual(result.status, 0, `${field}: a manifest that both embeds and ships the package must fail the build`);
      assert.match(result.stderr, /dependencies|peerDependencies/, "the refusal names the dependency section");
      assert.ok(!fs.existsSync(path.join(host, "dist")), "no dist is published after a refused build");
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  }
});

test("package-build: an embed target that is not a workspace sibling fails closed", () => {
  const { root, host } = embedFixture({ embed: ["@acme/does-not-exist"] });
  try {
    const result = spawnSync(process.execPath, [SCRIPT, host], { encoding: "utf8" });
    assert.notEqual(result.status, 0, "a missing embedded package must fail the build");
    assert.match(result.stderr, /does-not-exist/, "the refusal names the missing package");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("package-build: a killed build's scratch siblings are swept on the next build, a live pid's are never touched", async () => {
  // Independent obligation: a SIGKILLed build leaves its pid-suffixed
  // staging/previous siblings behind, and repeated kills would accumulate
  // trees beside dist/. The next build sweeps this package's own pattern for
  // owners whose pid is gone, and never touches a live pid's scratch — a
  // concurrent build owns it.
  const dir = fixture();
  try {
    assert.equal(run(dir), 0, "the first build exits 0");
    const deadStaging = path.join(dir, ".package-build-staging-999999998");
    const deadPrevious = path.join(dir, ".package-build-previous-999999999");
    fs.mkdirSync(deadStaging, { recursive: true });
    fs.mkdirSync(deadPrevious, { recursive: true });
    fs.writeFileSync(path.join(deadStaging, "junk.js"), "export const junk = 1;\n");
    // A live pid's tree: this test process's own pid, carrying a marker.
    const liveStaging = path.join(dir, `.package-build-staging-${process.pid}`);
    fs.mkdirSync(liveStaging, { recursive: true });
    fs.writeFileSync(path.join(liveStaging, "live-marker"), "owned");
    assert.equal(run(dir), 0, "the sweeping build exits 0");
    assert.ok(!fs.existsSync(deadStaging), "a dead pid's staging tree is swept");
    assert.ok(!fs.existsSync(deadPrevious), "a dead pid's previous tree is swept");
    assert.ok(fs.existsSync(path.join(liveStaging, "live-marker")), "a live pid's scratch tree is never touched");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
