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

/** The host manifest: `embed` names workspace packages compiled INTO this dist. */
interface HostManifest {
  name?: string;
  version?: string;
  embed?: unknown;
  dependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}
const MANIFEST: HostManifest = (() => {
  try {
    return JSON.parse(fs.readFileSync(path.join(PACKAGE_ROOT, "package.json"), "utf8"));
  } catch {
    return {};
  }
})();
const EMBED_NAMES: string[] = Array.isArray(MANIFEST.embed)
  ? MANIFEST.embed.filter((name): name is string => typeof name === "string" && name.length > 0)
  : [];

/** A dependency section that would ship the embedded package to consumers. */
function shippedSectionOf(name: string): string | null {
  for (const section of ["dependencies", "optionalDependencies", "peerDependencies"] as const) {
    if (Object.prototype.hasOwnProperty.call(MANIFEST[section] ?? {}, name)) return section;
  }
  return null;
}

/** One embedded workspace package resolved beside the host package. */
interface EmbeddedPackage {
  name: string;
  short: string;
  root: string;
  outDir: string;
}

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

// An embedded package must not ALSO be a shipped dependency: a consumer would
// install a registry copy beside the embedded one (the embedded code is the
// whole point — pi-core is internal and never published). Fail closed.
for (const name of EMBED_NAMES) {
  const section = shippedSectionOf(name);
  if (section !== null) {
    process.stderr.write(
      `package-build: "${name}" is declared in embed[] and also listed in ${section} — remove it from ${section}; the embedded build already ships its code\n`,
    );
    process.exit(1);
  }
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

// --- embedded packages -----------------------------------------------------
// A host package declares `"embed": ["@gtrabanco/pi-core"]` in its manifest:
// the named workspace package is compiled by bun build INTO this package's
// dist under internal/<short>/ and every host specifier that names it is
// rewritten to the relative path of the emitted module. The embedded package
// stops being a published dependency — its code travels inside the host
// tarball, so no consumer resolves a second copy from the registry, and every
// host entry shares the one emitted copy (module state stays one instance
// within the host). Two manifest rules fail the build closed: the name must
// not sit in a shipped dependency section (checked above), and it must be a
// resolvable workspace package (below).

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Resolve one embedded package: the host's node_modules link first (the
 *  workspace symlink), then the sibling workspace directory. */
function resolveEmbeddedPackage(name: string): EmbeddedPackage | null {
  const candidates: string[] = [];
  const linked = path.join(PACKAGE_ROOT, "node_modules", ...name.split("/"));
  if (fs.existsSync(linked)) {
    try {
      candidates.push(fs.realpathSync(linked));
    } catch {
      // fall through to the sibling scan
    }
  }
  const parent = path.dirname(PACKAGE_ROOT);
  try {
    for (const entry of fs.readdirSync(parent, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const candidate = path.join(parent, entry.name);
      if (!fs.existsSync(path.join(candidate, "package.json"))) continue;
      try {
        if (JSON.parse(fs.readFileSync(path.join(candidate, "package.json"), "utf8")).name === name) candidates.push(candidate);
      } catch {
        // not a package manifest
      }
    }
  } catch {
    // unreadable parent — the empty candidate list fails closed below
  }
  for (const candidate of candidates) {
    if (fs.existsSync(path.join(candidate, "src"))) {
      const short = path.basename(candidate);
      return { name, short, root: candidate, outDir: path.join(STAGING, "internal", short) };
    }
  }
  return null;
}

const EMBED_TARGETS: EmbeddedPackage[] = [];
for (const name of EMBED_NAMES) {
  const target = resolveEmbeddedPackage(name);
  if (target === null) {
    process.stderr.write(`package-build: embedded package "${name}" names no resolvable workspace package\n`);
    fs.rmSync(STAGING, { recursive: true, force: true });
    process.exit(1);
  }
  EMBED_TARGETS.push(target);
}

/** Copy `*.json` assets of an embedded package's src beside its emitted modules. */
function copyJsonAssetsTo(srcDir: string, outDir: string): void {
  if (!fs.existsSync(srcDir)) return;
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const full = path.join(srcDir, entry.name);
    if (entry.isDirectory()) {
      copyJsonAssetsTo(full, path.join(outDir, entry.name));
      continue;
    }
    if (!entry.name.endsWith(".json")) continue;
    fs.mkdirSync(outDir, { recursive: true });
    fs.copyFileSync(full, path.join(outDir, entry.name));
  }
}

for (const target of EMBED_TARGETS) {
  const embeddedEntries = entries(path.join(target.root, "src")).sort();
  if (embeddedEntries.length === 0) {
    process.stderr.write(`package-build: embedded package "${target.name}" has no source module under src/\n`);
    fs.rmSync(STAGING, { recursive: true, force: true });
    process.exit(1);
  }
  const embedResult = spawnSync(
    "bun",
    [
      "build",
      ...embeddedEntries,
      "--outdir",
      path.relative(target.root, target.outDir),
      "--no-bundle",
      "--root",
      "src",
      "--dts",
      "--entry-naming",
      "[dir]/[name].[ext]",
    ],
    { cwd: target.root, encoding: "utf8", env: process.env },
  );
  const embedMessages = (embedResult.stderr ?? "")
    .split("\n")
    .filter((line) => line.length > 0 && !line.startsWith("warn: "));
  if (embedResult.error || embedResult.status !== 0) {
    process.stderr.write(embedMessages.join("\n") + (embedMessages.length > 0 ? "\n" : ""));
    process.stderr.write(`package-build: embedded emit failed for ${target.name} (exit ${embedResult.status ?? "spawn-error"})\n`);
    fs.rmSync(STAGING, { recursive: true, force: true });
    process.exit(embedResult.status ?? 1);
  }
  rewriteSpecifiers(target.outDir);
  copyJsonAssetsTo(path.join(target.root, "src"), target.outDir);
}

if (EMBED_TARGETS.length > 0) {
  // The embedded tree's `import.meta.url`-relative manifest lookups (e.g.
  // `../package.json` from internal/<short>/session-telemetry.js) read the
  // host manifest: the version a sample reports is the package that produced it.
  fs.mkdirSync(path.join(STAGING, "internal"), { recursive: true });
  const hostManifest: Record<string, unknown> = {};
  if (typeof MANIFEST.name === "string") hostManifest.name = MANIFEST.name;
  if (typeof MANIFEST.version === "string") hostManifest.version = MANIFEST.version;
  fs.writeFileSync(path.join(STAGING, "internal", "package.json"), JSON.stringify(hostManifest, null, 2) + "\n");
}

function rewriteEmbeddedSpecifiers(): void {
  if (EMBED_TARGETS.length === 0) return;
  const walk = (dir: string, relPrefix: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      const rel = relPrefix === "" ? entry.name : `${relPrefix}/${entry.name}`;
      if (entry.isDirectory()) {
        if (rel === "internal") continue; // the embedded tree never names the embedded package
        walk(full, rel);
        continue;
      }
      if (!entry.name.endsWith(".js") && !entry.name.endsWith(".d.ts")) continue;
      let content = fs.readFileSync(full, "utf8");
      const original = content;
      for (const target of EMBED_TARGETS) {
        const pattern = new RegExp(
          `(from\\s+|import\\s*\\(\\s*|import\\s+|require\\s*\\(\\s*)(["'])(${escapeRegExp(target.name)}(?:\\/[^"']+)?)\\2`,
          "g",
        );
        content = content.replace(pattern, (match, lead: string, quote: string, spec: string) => {
          const sub = spec === target.name ? "index" : spec.slice(target.name.length + 1);
          const relTarget = path.posix.join("internal", target.short, `${sub}.js`);
          if (!fs.existsSync(path.join(STAGING, relTarget))) {
            process.stderr.write(`package-build: ${rel} imports "${spec}" which has no emitted embedded module at ${relTarget}\n`);
            fs.rmSync(STAGING, { recursive: true, force: true });
            process.exit(1);
          }
          const relative = path.posix.relative(path.posix.dirname(rel), relTarget);
          return `${lead}${quote}${relative.startsWith(".") ? relative : `./${relative}`}${quote}`;
        });
      }
      if (content !== original) fs.writeFileSync(full, content);
    }
  };
  walk(STAGING, "");
}
rewriteEmbeddedSpecifiers();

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
