#!/usr/bin/env bun
/**
 * package-build.ts — the single emit owner for the four workspace packages
 * (unit 1042 D1: `bun build` replaces the `tsc` build leg). The shipped argv is
 * decisions.md D7's `--no-bundle --root src --dts` form (the P1 `--library`
 * per-entry bundle superseded); the suite pins the D7 form.
 *
 * Every non-ambient `src/**\/*.ts` module is an entry with `--no-bundle --root
 * src`, so the emitted tree keeps exactly one `.js` + one `.d.ts` per source
 * module at its src-relative path — the shape tsc's `--declaration` emit
 * produced — and each emitted module imports its siblings as real files, so
 * module-level state (pi's provider-preset registry) stays a single instance
 * across entries. `--dts` emits the declarations in the same pass.
 *
 * The `--no-bundle` form keeps relative `.ts` specifiers unchanged; tsc's
 * `rewriteRelativeImportExtensions` rewrote them to `.js`, so the emitted `.js`
 * gets the same rewrite (a no-op for the packages whose sources already spell
 * `.js`).
 *
 * The build publishes `dist/` atomically: the emitter writes a staging
 * sibling that is renamed over `dist/` when complete, so a consumer importing
 * during a concurrent rebuild (the gate runs a rebuild step beside the suite
 * pool) always reads the previous or the next complete tree — never a
 * half-published one.
 *
 * The crate's executable surface is emitted as two pure-JavaScript files:
 * `dist/bin/agentic-workflow.js` is the launcher transpiled from
 * `bin/launcher.ts` (the published `bin`, resolving and executing the optional
 * platform package's compiled binary with a fallback to the JS CLI), and
 * `dist/bin/agentic-workflow-cli.js` is the full fallback CLI transpiled from
 * `bin/agentic-workflow.ts`. `bun build --target=node --no-bundle` keeps the
 * portable `#!/usr/bin/env node` shebang; the fallback CLI's `../src/*.ts`
 * imports are rewritten to the dist-relative `.js` siblings. A relative `.ts`
 * import left behind would fail under Node's loader, so the emit fails closed
 * on one.
 *
 * Non-TypeScript assets under `src/` (the runner's `catalog.json`) are copied
 * to the same dist-relative path, so the emitted `.js` modules resolve the
 * resources their source twins read by module URL.
 *
 * Two extras the emitter leaves behind are pruned so the published surface
 * matches the tsc baseline: (when present) the `.aot.ts`
 * companions and any stale `dist/package.json` wrapper left by a superseded
 * emit form.
 *
 * Ambient `*.d.ts` sources are not entries and are not copied: tsc's
 * `--declaration` emit never landed them in `dist/` either.
 *
 * Usage: bun scripts/package-build.ts <package-dir>
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.argv[2];
if (!root) {
  process.stderr.write("package-build: usage: bun scripts/package-build.ts <package-dir>\n");
  process.exit(2);
}
const PACKAGE_ROOT = path.resolve(root);
const SRC = path.join(PACKAGE_ROOT, "src");
const DIST = path.join(PACKAGE_ROOT, "dist");
const BIN_LAUNCHER = path.join(PACKAGE_ROOT, "bin", "launcher.ts");
const BIN_CLI = path.join(PACKAGE_ROOT, "bin", "agentic-workflow.ts");

/** Every `.ts` module under `src/`, ambient `*.d.ts` excluded. */
function entries(dir: string, prefix = "src"): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = path.join(prefix, entry.name);
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...entries(full, rel));
    else if (entry.name.endsWith(".ts") && !entry.name.endsWith(".d.ts")) out.push(rel);
  }
  return out;
}

const ENTRIES = entries(SRC).sort();
if (ENTRIES.length === 0) {
  process.stderr.write(`package-build: no entries under ${SRC}\n`);
  process.exit(1);
}

// The emitter writes a staging sibling; the rename below publishes it in one
// step. A sibling of dist/, so the rename never crosses a mount point.
const STAGING = path.join(PACKAGE_ROOT, `.package-build-staging-${process.pid}`);
// A killed build (SIGKILL skips every handler) leaves its scratch siblings
// behind; sweep this package's own pattern when the owning pid is gone so a
// crash loop cannot accumulate trees. A live pid's tree is never touched — a
// concurrent build owns it.
for (const entry of fs.readdirSync(PACKAGE_ROOT, { withFileTypes: true })) {
  const match = /^\.package-build-(?:staging|previous)-(\d+)$/.exec(entry.name);
  if (!match || entry.name === path.basename(STAGING)) continue;
  const owner = Number(match[1]);
  if (owner === process.pid) continue;
  try {
    process.kill(owner, 0);
  } catch {
    fs.rmSync(path.join(PACKAGE_ROOT, entry.name), { recursive: true, force: true });
  }
}
fs.rmSync(STAGING, { recursive: true, force: true });

const result = spawnSync(
  "bun",
  [
    "build",
    ...ENTRIES,
    "--outdir",
    path.basename(STAGING),
    "--no-bundle",
    "--root",
    "src",
    "--dts",
    // `[dir]` keeps the src-relative directory: a nested module lands at the
    // same path tsc's `--declaration` emit gave it, and packages whose nested
    // modules share a basename (`crate`: alpha/index.ts + beta/index.ts) never
    // collide. A flat package emits the same tree (`[dir]` is then empty).
    "--entry-naming",
    "[dir]/[name].[ext]",
  ],
  { cwd: PACKAGE_ROOT, encoding: "utf8", env: process.env },
);
// The emitter warns about the `.aot.ts` companions it cannot produce in
// `--no-bundle` mode and about exports its generated manifest does not see —
// noise that never changes the exit code; a real failure still exits non-zero.
const warnings = (result.stderr ?? "")
  .split("\n")
  .filter((line) => line.length > 0 && !line.startsWith("warn: "));
if (result.error || result.status !== 0) {
  process.stderr.write(warnings.join("\n") + "\n");
  process.stderr.write(`package-build: bun build --dts failed (exit ${result.status ?? "spawn-error"})\n`);
  fs.rmSync(STAGING, { recursive: true, force: true });
  process.exit(result.status ?? 1);
}

// Rewrite relative `.ts` specifiers in the emitted `.js` to `.js`: tsc's
// `rewriteRelativeImportExtensions` did this, and a published `.js` importing a
// `.ts` file cannot resolve under Node. Sources that already spell `.js` are
// untouched.
function rewriteSpecifiers(dir: string): void {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      rewriteSpecifiers(full);
      continue;
    }
    if (!entry.name.endsWith(".js")) continue;
    const source = fs.readFileSync(full, "utf8");
    const rewritten = source.replace(/(from\s+|import\s*\(\s*)(["'])(\.\.?\/[^"']*)\.ts\2/g, "$1$2$3.js$2");
    if (rewritten !== source) fs.writeFileSync(full, rewritten);
  }
}
rewriteSpecifiers(STAGING);

// Emit the executable entries as JS beside the emitted library tree. The
// launcher is the published `bin`; the full CLI is its fallback. The CLI's
// `../src/*` imports are emitted under `dist/bin`, so they resolve to the
// emitted `.js` siblings one level up (`../*`) — the rewrite drops the `src/`
// segment instead of only swapping the extension.
function buildBinFile(entry: string, outName: string, { executable, rewriteSourceImports }: { executable: boolean; rewriteSourceImports: boolean }): void {
  const binOut = path.join(STAGING, "bin");
  fs.mkdirSync(binOut, { recursive: true });
  const result = spawnSync(
    "bun",
    ["build", entry, "--target=node", "--no-bundle", "--outdir", binOut],
    { cwd: PACKAGE_ROOT, encoding: "utf8", env: process.env },
  );
  const warningsText = (result.stderr ?? "")
    .split("\n")
    .filter((line) => line.length > 0 && !line.startsWith("warn: "))
    .join("\n");
  if (result.error || result.status !== 0) {
    process.stderr.write(warningsText + (warningsText ? "\n" : ""));
    process.stderr.write(`package-build: bin emit failed for ${entry} (exit ${result.status ?? "spawn-error"})\n`);
    fs.rmSync(STAGING, { recursive: true, force: true });
    process.exit(result.status ?? 1);
  }
  const builtFile = path.join(binOut, path.basename(entry).replace(/\.ts$/u, ".js"));
  const binFile = path.join(binOut, outName);
  if (builtFile !== binFile) fs.renameSync(builtFile, binFile);
  const source = fs.readFileSync(binFile, "utf8");
  const rewritten = rewriteSourceImports
    ? source.replace(/(from\s+|import\s*\(\s*)(["'])\.\.\/src\/([^"']+)\.ts\2/g, "$1$2../$3.js$2")
    : source;
  const leftover = /(?:from\s+|import\s*\(\s*|import\s+)(["'])(?:\.\.?\/)[^"']*\.ts\1/.exec(rewritten);
  if (leftover !== null) {
    process.stderr.write(`package-build: emitted ${outName} still imports TypeScript source (${leftover[0]})\n`);
    fs.rmSync(STAGING, { recursive: true, force: true });
    process.exit(1);
  }
  fs.writeFileSync(binFile, rewritten);
  fs.chmodSync(binFile, executable ? 0o755 : 0o644);
}

if (fs.existsSync(BIN_CLI)) {
  buildBinFile("bin/agentic-workflow.ts", "agentic-workflow-cli.js", { executable: false, rewriteSourceImports: true });
}
if (fs.existsSync(BIN_LAUNCHER)) {
  buildBinFile("bin/launcher.ts", "agentic-workflow.js", { executable: true, rewriteSourceImports: false });
}

// Copy JSON resources (the runner catalog) to their dist-relative paths: the
// emitted `.js` twins read them by module URL, and a source-only resource would
// be a runtime ENOENT in an installed package.
function copyJsonAssets(dir: string, prefix = ""): void {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) {
      copyJsonAssets(full, rel);
      continue;
    }
    if (!entry.name.endsWith(".json")) continue;
    const target = path.join(STAGING, rel);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(full, target);
  }
}
copyJsonAssets(SRC);

// Prune the emitter extras: the `.aot.ts` companions (`--no-bundle` skips them,
// but a larger project can still leave one). An ambient `src/*.d.ts` module
// declaration that a source resolves against is emitted as a referenced
// declaration (`doc/embeddings.d.ts` imports `../bun_sqlite.js`) — that one is
// load-bearing and stays; bun never emits an unreferenced ambient.
function prune(dir: string): void {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      prune(full);
      continue;
    }
    if (entry.name.endsWith(".aot.ts")) fs.rmSync(full, { recursive: true, force: true });
  }
}
prune(STAGING);

// Publish atomically: one rename puts the complete staged tree where `dist/`
// lives. An existing dist/ slides aside first (POSIX rename does not replace
// a non-empty directory) and is unlinked after the swap; a publish failure
// slides it back, so a consumer never finds dist/ missing. The staging names
// carry the pid, so two concurrent builds never share a scratch tree.
const PREVIOUS = path.join(PACKAGE_ROOT, `.package-build-previous-${process.pid}`);
fs.rmSync(PREVIOUS, { recursive: true, force: true });
if (fs.existsSync(DIST)) fs.renameSync(DIST, PREVIOUS);
try {
  fs.renameSync(STAGING, DIST);
} catch (error) {
  if (fs.existsSync(PREVIOUS)) fs.renameSync(PREVIOUS, DIST);
  throw error;
}
fs.rmSync(PREVIOUS, { recursive: true, force: true });
