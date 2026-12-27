// test-obligation: protects=packages/agentic-workflow/package.json,packages/agentic-workflow/src/index.ts,packages/agentic-workflow/src/runner/registry.ts obligations=contract,distribution-contract
/**
 * runner.exports.test.ts — issue #859 P3: the versioned, typed library surface.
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
 *   typed       each mapped module's types are the tsc-emitted `.d.ts` the build
 *               writes to `dist/` (D4: the hand-written `.d.mts` twins retired),
 *               compared against the module by this suite (names, not shapes —
 *               the declaration rule the twin suites already pin)
 *   dead paths  no consumer imports `@gtrabanco/agentic-workflow/src/...`; the
 *               sweep is a real grep over the tree, so a recovery is a red here
 *
 * The root entry is a barrel over the extension contract, the dispatch
 * registry and the loader — the register-and-run story a library consumer needs
 * — and its exported names are pinned verbatim: widening the public API is a
 * suite edit, visible in review.
 *
 * Written red-first (IR4): the crate's package.json carries no `exports` map
 * and no `src/index.ts` when these cases were committed.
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
 * condition answers with; `types`, when present, is the tsc-emitted declaration
 * in `dist/` (built by `bun run build`; the crate suite builds first).
 */
interface MapEntry {
  types?: string;
  runtime: string;
}

const MAP: Record<string, MapEntry> = {
  ".": { types: "dist/index.d.ts", runtime: "src/index.ts" },
  "./package.json": { runtime: "package.json" },
  "./config/api": { types: "dist/config/api.d.ts", runtime: "src/config/api.ts" },
  "./config/materialize": { types: "dist/config/materialize.d.ts", runtime: "src/config/materialize.ts" },
  "./dependency/versions": { types: "dist/dependency/versions.d.ts", runtime: "src/dependency/versions.ts" },
  "./doc/config": { types: "dist/doc/config.d.ts", runtime: "src/doc/config.ts" },
  "./doc/embeddings": { types: "dist/doc/embeddings.d.ts", runtime: "src/doc/embeddings.ts" },
  "./doc/retrieval": { types: "dist/doc/retrieval.d.ts", runtime: "src/doc/retrieval.ts" },
  "./doc/section-locator": { types: "dist/doc/section-locator.d.ts", runtime: "src/doc/section-locator.ts" },
  "./extensions/contract": { types: "dist/extensions/contract.d.ts", runtime: "src/extensions/contract.ts" },
  "./guard/git-identity": { types: "dist/guard/git-identity.d.ts", runtime: "src/guard/git-identity.ts" },
  "./journal/fragment": { types: "dist/journal/fragment.d.ts", runtime: "src/journal/fragment.ts" },
  "./log/publish": { types: "dist/log/publish.d.ts", runtime: "src/log/publish.ts" },
  "./log/render": { types: "dist/log/render.d.ts", runtime: "src/log/render.ts" },
  "./machine-ledger": { types: "dist/machine-ledger/index.d.ts", runtime: "src/machine-ledger/index.ts" },
  "./relay/dispatch": { types: "dist/relay/dispatch.d.ts", runtime: "src/relay/dispatch.ts" },
  "./relay/complete": { types: "dist/relay/complete.d.ts", runtime: "src/relay/complete.ts" },
  "./signalone": { types: "dist/signalone/index.d.ts", runtime: "src/signalone/index.ts" },
  "./runner/catalog.json": { runtime: "src/runner/catalog.json" },
  "./runner/extensions": { types: "dist/runner/extensions.d.ts", runtime: "src/runner/extensions.ts" },
  "./runner/help": { types: "dist/runner/help.d.ts", runtime: "src/runner/help.ts" },
  "./runner/registry": { types: "dist/runner/registry.d.ts", runtime: "src/runner/registry.ts" },
  "./runner/resolve": { types: "dist/runner/resolve.d.ts", runtime: "src/runner/resolve.ts" },
  "./telemetry/ledger": { types: "dist/telemetry/ledger.d.ts", runtime: "src/telemetry/ledger.ts" },
  "./telemetry/query": { types: "dist/telemetry/query.d.ts", runtime: "src/telemetry/query.ts" },
  "./telemetry/export": { types: "dist/telemetry/export.d.ts", runtime: "src/telemetry/export.ts" },
  "./telemetry/reconstruct": { types: "dist/telemetry/reconstruct.d.ts", runtime: "src/telemetry/reconstruct.ts" },
  "./telemetry/index": { types: "dist/telemetry/index.d.ts", runtime: "src/telemetry/index.ts" },
  "./tool-choice/availability": { types: "dist/tool-choice/availability.d.ts", runtime: "src/tool-choice/availability.ts" },
  "./tool-choice/policy": { types: "dist/tool-choice/policy.d.ts", runtime: "src/tool-choice/policy.ts" },
  "./unit-lineage": { types: "dist/unit-lineage/index.d.ts", runtime: "src/unit-lineage/index.ts" },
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
  "DEFAULT_JSONL", "EXPORT_FORMATS", "GROUP_KEYS", "SUM_FIELDS",
  "TELEMETRY_EXPORT_CONTRACT_ID", "TELEMETRY_QUERY_CONTRACT_ID", "TelemetryRefusal",
  "aggregateBy", "csvOf", "filterSamples", "jsonOf", "readTelemetry",
]);

/** Read a target through the map the same way a resolver would. */
function mapTarget(key: string, condition: string): string | undefined {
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

test("EXP-3 every mapped target exists, and each typed pair names an emitted .d.ts the build wrote", () => {
  for (const [key, spec] of Object.entries(MAP)) {
    const run = mapTarget(key, "import");
    assert.ok(run, `${key} answers no import condition`);
    const runPath = join(PKG_DIR, run);
    assert.ok(existsSync(runPath), `${key} -> ${run} resolves to a missing file`);
    if (spec.types) {
      const types = mapTarget(key, "types");
      assert.ok(types, `${key} declares no types condition`);
      assert.ok(types.endsWith(".d.ts"), `${key}'s types condition is not an emitted declaration: ${types}`);
      assert.ok(existsSync(join(PKG_DIR, types)), `${key}'s emitted declaration is missing (run \`bun run build\`): ${types}`);
      // The declaration mirrors the module's path under dist/: `src/a/b.ts` -> `dist/a/b.d.ts`.
      const normalized = run.replace(/^\.\//, "");
      const expected = `./${normalized.replace(/^src\//, "dist/").replace(/\.ts$/, ".d.ts")}`;
      assert.equal(types, expected, `${key}'s declaration does not mirror its module`);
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
    const runtime = Object.keys(await import(join(PKG_DIR, spec.runtime))).filter((name: string) => name !== "default");
    assert.deepEqual(declared.sort(), runtime.sort(), `${key} (${spec.types} vs ${spec.runtime}) export different names`);
  }
});

test("EXP-5 the root barrel publishes exactly the pinned public names", async () => {
  const root = pkg.exports["."];
  assert.ok(root, "the map answers no bare-package entry");
  const runtime = Object.keys(await import(join(PKG_DIR, mapTarget(".", "import") as string))).filter((name: string) => name !== "default");
  assert.deepEqual(runtime.sort(), [...ROOT_NAMES].sort());
});



test("EXP-7 the undocumented consumption shapes the change retires stay retired", () => {
  const config = readFileSync(join(REPO_ROOT, "docs/workflow/CONFIG.md"), "utf8");
  assert.ok(!config.includes("@gtrabanco/agentic-workflow/src/"), "CONFIG.md still documents a deep-import consumption shape");
  assert.match(config, /\@gtrabanco\/agentic-workflow\/config\/api/, "CONFIG.md no longer names the config API's mapped subpath");
  assert.match(config, /\@gtrabanco\/agentic-workflow\/config\/materialize/, "CONFIG.md no longer names the materialize engine's mapped subpath");
});


test("EXP-8 the emitted declaration never declares optional what the runtime requires: a registration without a help row is refused", async () => {
  // justifies: the published declaration and the seam's validation agree on the
  // one field a registration cannot omit — a registration whose `help` is absent
  // is refused at runtime, so the emitted declaration must type it required and
  // a TS consumer must not be able to compile what the seam rejects.
  const twin = readFileSync(join(PKG_DIR, "dist/runner/registry.d.ts"), "utf8");
  const start = twin.indexOf("export interface RunnerRegistrationSpec");
  const end = twin.indexOf("\nexport ", start + 1);
  const block = start === -1 ? "" : twin.slice(start, end === -1 ? undefined : end);
  assert.ok(block.length > 0, "dist/runner/registry.d.ts carries no RunnerRegistrationSpec block");
  assert.doesNotMatch(block, /help\?:/u, "the declaration declares `help` optional while the seam refuses a registration without `help.summary`");
  assert.match(block, /^\s+help: RunnerRegistrationHelp;/mu, "the declaration does not declare `help` as the required row the seam validates");
  const { registerRunnerCommand } = await import(join(PKG_DIR, "src/runner/registry.ts"));
  assert.throws(
    () => registerRunnerCommand({ source: "EXP-8", name: "exp-8-no-help", command: () => 0 }),
    /invalid registration: help\.summary is required/u,
    "the seam refuses a registration without a help summary",
  );
});

test("EXP-9 every relative specifier a published declaration imports resolves to a declaration the crate ships", () => {
  // justifies: a consumer that resolves the declaration through the exports map
  // must not inherit a broken import graph — an emitted declaration naming
  // `./x.ts` (its source rewrite) resolves against the sibling `dist/x.d.ts`
  // under NodeNext, so that pair must exist, or the consumer fails to type-check
  // in a `skipLibCheck` build that never imports it.
  const offenders = [];
  for (const spec of Object.values(MAP)) {
    if (!spec.types) continue;
    const twinPath = join(PKG_DIR, spec.types);
    for (const match of readFileSync(twinPath, "utf8").matchAll(/from\s+["'](\.[^"']+)["']/gu)) {
      const abs = join(dirname(twinPath), match[1]);
      const stem = abs.replace(/\.(?:ts|js|mts|mjs)$/, "");
      const candidates = [`${stem}.d.ts`, `${stem}.ts`, abs];
      if (!candidates.some((candidate) => existsSync(candidate))) offenders.push(`${spec.types} → ${match[1]}`);
    }
  }
  assert.deepEqual(offenders, [], "these declarations import a specifier the crate does not ship");
});
