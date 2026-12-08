// test-obligation: protects=packages/agentic-workflow/package.json,packages/agentic-workflow/src/index.mjs,packages/agentic-workflow/src/index.d.mts,packages/agentic-workflow/src/runner/registry.mjs obligations=contract,distribution-contract
/**
 * runner.exports.test.mjs — issue #859 P3: the versioned, typed library surface.
 *
 * The crate has shipped code for years, but no declared surface: an external
 * consumer had only a deep, unversioned import path into whatever bytes the
 * checkout carried. This suite pins the `exports` map that replaces it —
 * one enumerated public API at the train version, `types` conditions pointing
 * at the real declaration twins, every mapped file present, no wildcard that
 * would re-open everything — and the death of the deep-import specifier
 * everywhere a consumer lives:
 *
 *   enumerated  the map's key set is a closed list; adding a surface is a
 *               visible edit here, never a silent widening
 *   typed       each mapped module's dual is the `.d.mts` projection beside it,
 *               compared against the module by this suite (names, not shapes —
 *               the projection rule the twin suites already pin)
 *   dead paths  no consumer imports `@gtrabanco/agentic-workflow/src/...`; the
 *               sweep is a real grep over the tree, so a recovery is a red here
 *
 * The root entry is a barrel over the extension contract, the dispatch
 * registry and the loader — the register-and-run story a library consumer needs
 * — and its exported names are pinned verbatim: widening the public API is a
 * suite edit, visible in review.
 *
 * Written red-first (IR4): the crate's package.json carries no `exports` map
 * and no `src/index.mjs` when these cases were committed.
 */

import { readFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import assert from "node:assert/strict";

const PKG_DIR = join(dirname(fileURLToPath(import.meta.url)), "..");
const REPO_ROOT = join(PKG_DIR, "..", "..");
const pkg = JSON.parse(readFileSync(join(PKG_DIR, "package.json"), "utf8"));

/**
 * The closed public subpath enumeration. `runtime` is the file the `import`
 * condition answers with; `types`, when present, is its `.d.mts` twin.
 */
const MAP = {
  ".": { types: "src/index.d.mts", runtime: "src/index.mjs" },
  "./bin/agentic-workflow.mjs": { runtime: "bin/agentic-workflow.mjs" },
  "./package.json": { runtime: "package.json" },
  "./config/api": { types: "src/config/api.d.mts", runtime: "src/config/api.mjs" },
  "./config/materialize": { types: "src/config/materialize.d.mts", runtime: "src/config/materialize.mjs" },
  "./dependency/versions": { types: "src/dependency/versions.d.mts", runtime: "src/dependency/versions.mjs" },
  "./doc/config": { types: "src/doc/config.d.mts", runtime: "src/doc/config.mjs" },
  "./doc/embeddings": { types: "src/doc/embeddings.d.mts", runtime: "src/doc/embeddings.mjs" },
  "./doc/retrieval": { types: "src/doc/retrieval.d.mts", runtime: "src/doc/retrieval.mjs" },
  "./doc/section-locator": { types: "src/doc/section-locator.d.mts", runtime: "src/doc/section-locator.mjs" },
  "./extensions/contract": { types: "src/extensions/contract.d.mts", runtime: "src/extensions/contract.mjs" },
  "./guard/git-identity": { types: "src/guard/git-identity.d.mts", runtime: "src/guard/git-identity.mjs" },
  "./journal/fragment": { types: "src/journal/fragment.d.mts", runtime: "src/journal/fragment.mjs" },
  "./log/publish": { types: "src/log/publish.d.mts", runtime: "src/log/publish.mjs" },
  "./log/render": { types: "src/log/render.d.mts", runtime: "src/log/render.mjs" },
  "./machine-ledger": { types: "src/machine-ledger/index.d.mts", runtime: "src/machine-ledger/index.mjs" },
  "./relay/dispatch": { types: "src/relay/dispatch.d.mts", runtime: "src/relay/dispatch.mjs" },
  "./runner/catalog.json": { runtime: "src/runner/catalog.json" },
  "./runner/extensions": { types: "src/runner/extensions.d.mts", runtime: "src/runner/extensions.mjs" },
  "./runner/help": { types: "src/runner/help.d.mts", runtime: "src/runner/help.mjs" },
  "./runner/registry": { types: "src/runner/registry.d.mts", runtime: "src/runner/registry.mjs" },
  "./runner/resolve": { types: "src/runner/resolve.d.mts", runtime: "src/runner/resolve.mjs" },
  "./telemetry/ledger": { types: "src/telemetry/ledger.d.mts", runtime: "src/telemetry/ledger.mjs" },
  "./tool-choice/availability": { types: "src/tool-choice/availability.d.mts", runtime: "src/tool-choice/availability.mjs" },
  "./tool-choice/policy": { types: "src/tool-choice/policy.d.mts", runtime: "src/tool-choice/policy.mjs" },
  "./unit-lineage": { types: "src/unit-lineage/index.d.mts", runtime: "src/unit-lineage/index.mjs" },
};

/** The names the root barrel publishes — the register-and-run story, pinned. */
const ROOT_NAMES = Object.freeze([
  "EXTENSION_CONTRACT_VERSION", "EXTENSION_DESCRIPTOR_FILE", "EXTENSION_STATES", "EXTENSIONS_DIR",
  "EXTENSION_TOOL_ERROR_SCHEMA",
  "HELP_FAMILIES", "HELP_NAMES",
  "composedHelpNames", "deferredToolSpecs", "extensionModuleName", "extensionsContext", "extensionsNotice",
  "hasDeferredTool", "hasRunnerCommand", "helpRow",
  "loadExtensions",
  "readConsent",
  "registerProjectExtensions", "registerRunnerCommand", "registryRefusal",
  "renderHelpIndex", "renderSubcommandHelp",
  "resetExtensionsCache", "resetRunnerRegistry", "resolveRunnerRegistry",
  "runRunnerCommand", "validateExtensionDescriptor",
]);

/** Read a target through the map the same way a resolver would. */
function mapTarget(key, condition) {
  const entry = pkg.exports[key];
  if (typeof entry === "string") return condition === "import" ? entry : undefined;
  return entry?.[condition];
}

test("EXP-1 the crate declares an exports map, and its key set is this suite's closed enumeration", () => {
  assert.ok(pkg.exports, "the crate ships no exports map — the library surface is undeclared");
  assert.deepEqual(Object.keys(pkg.exports).sort(), Object.keys(MAP).sort());
});

test("EXP-2 no key re-opens the deep paths: no wildcard, no src/ specifier survives the mapping", () => {
  for (const key of Object.keys(pkg.exports)) {
    assert.ok(key === "." || key.startsWith("./"), `${key} is not a package-relative subpath`);
    assert.ok(key.includes("src") === false, `${key} leaks the internal tree shape into the public map`);
    const text = JSON.stringify(pkg.exports[key]);
    assert.ok(text.includes("*") === false, `${key} carries a wildcard re-entry into the deep paths`);
  }
});

test("EXP-3 every mapped target exists, and each typed pair names an existing .d.mts twin beside its module", () => {
  for (const [key, spec] of Object.entries(MAP)) {
    const run = mapTarget(key, "import");
    assert.ok(run, `${key} answers no import condition`);
    const runPath = join(PKG_DIR, run);
    assert.ok(existsSync(runPath), `${key} -> ${run} resolves to a missing file`);
    if (spec.types) {
      const types = mapTarget(key, "types");
      assert.ok(types, `${key} declares no types condition`);
      assert.ok(types.endsWith(".d.mts"), `${key}'s types condition is not a declaration twin: ${types}`);
      assert.ok(existsSync(join(PKG_DIR, types)), `${key}'s types twin is missing: ${types}`);
      assert.equal(dirname(runPath), dirname(join(PKG_DIR, types)), `${key}'s twin does not sit beside its module`);
    }
  }
});

test("EXP-4 the types twins project their modules: names agree or the pair has drifted", async () => {
  for (const [key, spec] of Object.entries(MAP)) {
    if (!spec.types) continue;
    const twinSource = readFileSync(join(PKG_DIR, spec.types), "utf8");
    const declared = [
      ...[...twinSource.matchAll(/export (?:declare )?(?:async )?(?:const|function|class) (\w+)/gu)].map((m) => m[1]),
      ...[...twinSource.matchAll(/export \{([^}]+)\}/gu)].flatMap((m) =>
        m[1].split(",").map((part) => part.split(/\s+as\s+/)[0].trim())),
    ].filter((name) => name.length > 0);
    const runtime = Object.keys(await import(join(PKG_DIR, spec.runtime))).filter((key) => key !== "default");
    assert.deepEqual(declared.sort(), runtime.sort(), `${key} (${spec.types} vs ${spec.runtime}) export different names`);
  }
});

test("EXP-5 the root barrel publishes exactly the pinned public names", async () => {
  const root = pkg.exports["."];
  assert.ok(root, "the map answers no bare-package entry");
  const runtime = Object.keys(await import(join(PKG_DIR, mapTarget(".", "import")))).filter((key) => key !== "default");
  assert.deepEqual(runtime.sort(), [...ROOT_NAMES].sort());
});

test("EXP-6 the deep-import specifier is dead: no consumer resolves the crate through src/", () => {
  const run = spawnSync("rg", ["-l", "--glob", "!**/node_modules/**", "--glob", "!.git", "@gtrabanco/agentic-workflow/src", "."], { cwd: REPO_ROOT, encoding: "utf8" });
  assert.equal(run.status, 0, `the sweep could not run (rg): ${run.stderr?.slice(0, 200)}`);
  const offenders = run.stdout.trim().split("\n").filter(Boolean).filter((file) => {
    const rel = relative(REPO_ROOT, join(REPO_ROOT, file));
    // Unit records and the crate's own prose cite the shape history; a live
    // consumer cannot — CONFIG.md's documented consumption shape is a pin, so
    // a re-feeding there is caught under docs/workflow/.
    if (rel.startsWith("docs/") && !rel.startsWith("docs/workflow/")) return false;
    if (rel.startsWith("packages/agentic-workflow/")) return false;
    return true;
  });
  assert.deepEqual(offenders, [], "these files still import the crate through its internal tree");
});

test("EXP-7 the undocumented consumption shapes the change retires stay retired", () => {
  const config = readFileSync(join(REPO_ROOT, "docs/workflow/CONFIG.md"), "utf8");
  assert.ok(!config.includes("@gtrabanco/agentic-workflow/src/"), "CONFIG.md still documents a deep-import consumption shape");
  assert.match(config, /\@gtrabanco\/agentic-workflow\/config\/api/, "CONFIG.md no longer names the config API's mapped subpath");
  assert.match(config, /\@gtrabanco\/agentic-workflow\/config\/materialize/, "CONFIG.md no longer names the materialize engine's mapped subpath");
});


test("EXP-8 a twin never declares optional what the runtime requires: a registration without a help row is refused", async () => {
  // justifies: the published declaration and the seam's validation agree on the
  // one field a registration cannot omit — a registration whose `help` is absent
  // is refused at runtime, so the twin must type it required and a TS consumer
  // must not be able to compile what the seam rejects.
  const twin = readFileSync(join(PKG_DIR, "src/runner/registry.d.mts"), "utf8");
  const block = twin.slice(twin.indexOf("export interface RunnerRegistrationSpec"), twin.indexOf("export interface RunnerRegistrationTool"));
  assert.ok(block.length > 0, "registry.d.mts carries no RunnerRegistrationSpec block");
  assert.doesNotMatch(block, /help\?:/u, "the twin declares `help` optional while the seam refuses a registration without `help.summary`");
  assert.match(block, /^\s+help: RunnerRegistrationHelp;/mu, "the twin does not declare `help` as the required row the seam validates");
  const { registerRunnerCommand } = await import(join(PKG_DIR, "src/runner/registry.mjs"));
  assert.throws(
    () => registerRunnerCommand({ source: "EXP-8", name: "exp-8-no-help", command: () => 0 }),
    /invalid registration: help\.summary is required/u,
    "the seam refuses a registration without a help summary",
  );
});

test("EXP-9 every relative specifier a published twin imports resolves to a file the crate ships", () => {
  // justifies: a consumer that resolves the declaration through the exports map
  // must not inherit a broken import graph — a twin naming `./x.js` (a file this
  // crate never ships) fails to type-check at the consumer, which is invisible
  // to a `skipLibCheck` build that never imports it.
  const offenders = [];
  for (const spec of Object.values(MAP)) {
    if (!spec.types) continue;
    const twinPath = join(PKG_DIR, spec.types);
    for (const match of readFileSync(twinPath, "utf8").matchAll(/from\s+["'](\.[^"']+)["']/gu)) {
      const abs = join(dirname(twinPath), match[1]);
      const candidates = match[1].endsWith(".mjs") ? [abs, `${abs.slice(0, -4)}.d.mts`] : [abs];
      if (!candidates.some((candidate) => existsSync(candidate))) offenders.push(`${spec.types} → ${match[1]}`);
    }
  }
  assert.deepEqual(offenders, [], "these twins import a specifier the crate does not ship");
});
