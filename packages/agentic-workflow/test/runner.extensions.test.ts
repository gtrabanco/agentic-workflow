// test-obligation: protects=packages/agentic-workflow/src/runner/extensions.ts,packages/agentic-workflow/src/runner/help.ts obligations=contract,failure-path,determinism
/**
 * runner.extensions.test.ts — issue #859 P2: the consent-gated extension
 * registry.
 *
 * The dispatch seam (`registry.ts`, P1) composes whatever registrations it is
 * handed; this suite pins the loader that hands them over. One descriptor per
 * directory under `<project>/.agentic-workflow/extensions/<name>/`, discovered in
 * a deterministic order, gated by consent twice — the config switch and the
 * module itself — with every refusal and degradation a declared value rather
 * than a thrown surprise:
 *
 *   inert    extensions are off (the shipped default) or no consent key names
 *            the extension; the state names the consent file
 *   degraded a descriptor that does not parse, carries no contract version, an
 *            unknown/too-new one, or a module that does not export `register`
 *            — declared once, never thrown
 *   refused  a registration the seam refuses (a shipped-name collision, a
 *            malformed row) — the extension is reported, the rest still load
 *
 * The two appendixes to AC2 both live here: an extension that reaches the
 * network leaves the extension's own failure visible (in-session, and not in
 * shipped output), and a descriptor that tries to write shipped bytes is
 * refused with the reason named.
 *
 * Written red-first (IR4): the module under test did not exist when these cases
 * were committed.
 */

import { after, test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import type { ExtensionRecord, ExtensionSession, ExtensionDegradation } from "../src/runner/extensions.ts";
import type { HelpRow } from "../src/runner/help.ts";

const src = (rel: string): string => fileURLToPath(new URL(`../src/runner/${rel}`, import.meta.url));

// The registry is process-global: one dispatch door per process, by design. A
// suite that loads several fixture trees must hand the seam back empty, or the
// next suite inherits this one's rows.
async function unload() {
  const { resetExtensionsCache } = await import(src("extensions.ts"));
  resetExtensionsCache();
}

after(async () => {
  await unload();
});

/** A throwaway project: one `.agentic-workflow/extensions/` tree and one config file. */
interface AddExtensionOptions {
  name: string;
  descriptor?: Record<string, unknown>;
  contractVersion?: unknown;
  module?: string;
}

function project({ consent, extension }: { consent?: Record<string, unknown>; extension?: AddExtensionOptions } = {}): string {
  const root = mkdtempSync(join(tmpdir(), "aw-extensions-"));
  mkdirSync(join(root, ".pi"), { recursive: true });
  // `.jsonc`, never `.json`: the store resolves the first candidate that exists
  // (silent `json → jsonc → json5` order), so the operator's real file is the
  // middle extension and the state has to name that one.
  writeFileSync(
    join(root, ".pi", "agentic-workflow.jsonc"),
    JSON.stringify(consent === undefined ? {} : { extensions: consent }),
    "utf8",
  );
  if (extension !== undefined) addExtension(root, extension);
  return root;
}

/** Write one `.agentic-workflow/extensions/<name>/` directory: descriptor + module. */
function addExtension(root: string, options: AddExtensionOptions): string {
  const { name, descriptor = { command: `${name}-demo` }, module } = options;
  // `contractVersion: undefined` is a caller's deliberate "absent", so the
  // default belongs in the body: a destructuring default would answer 1 for it.
  const contractVersion = Object.hasOwn(options, "contractVersion") ? options.contractVersion : 1;
  const dir = join(root, ".agentic-workflow", "extensions", name);
  mkdirSync(dir, { recursive: true });
  const doc: { name: string; contractVersion?: unknown; command?: string } & Record<string, unknown> = { name, ...(contractVersion === undefined ? {} : { contractVersion }), ...descriptor };
  writeFileSync(join(dir, "extension.json"), JSON.stringify(doc), "utf8");
  if (module !== undefined) writeFileSync(join(dir, doc.command ? `${doc.command}.mjs` : "module.mjs"), module, "utf8");
  return dir;
}

const consenting = { enabled: true, consent: [] };

test("with extensions off (the shipped default) the shipped surface is byte-identical and the state is inert", async () => {
  const { loadExtensions } = await import(src("extensions.ts"));
  const root = project({ consent: undefined, extension: { name: "demo", module: "export function register() {}" } });
  try {
    const session = await loadExtensions({ root });
    assert.equal(session.state, "inert", "no consent switch: extensions never load");
    assert.deepEqual(
      session.extensions.map((row: ExtensionRecord) => row.state),
      ["inert"],
      "the discovered extension is reported inert, never loaded",
    );
    assert.deepEqual(session.extensions.find((row: ExtensionRecord) => row.name === "demo")!.commands, [], "nothing is registered");
    assert.equal(session.consentFile, join(root, ".pi", "agentic-workflow.jsonc"), "the state names the consent file");
    assert.match(session.reason!, /extensions off/u, "the inert state says why");

    const registry = await import(src("registry.ts"));
    const { RUNNER_COMMANDS } = await import(src("runner-commands.ts"));
    assert.deepEqual(registry.resolveRunnerRegistry().names, Object.keys(RUNNER_COMMANDS), "the shipped names and order");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("with the switch on but no consent key naming an extension, that extension stays inert and names the consent file", async () => {
  const { loadExtensions } = await import(src("extensions.ts"));
  const root = project({ consent: consenting, extension: { name: "demo", module: "export function register() {}" } });
  try {
    const session = await loadExtensions({ root });
    assert.equal(session.state, "derived", "the switch is on, so the loader ran");
    const entry = session.extensions.find((row: ExtensionRecord) => row.name === "demo")!;
    assert.equal(entry.state, "inert", "an unconsented extension never registers");
    assert.match(entry.reason, /consent/u, "the reason names the missing consent");
    assert.match(entry.consentFile, /agentic-workflow\.jsonc$/u, "the inert state points at the file to edit");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a consented extension registers its command through the seam and answers through the standard envelope", async () => {
  const { loadExtensions } = await import(src("extensions.ts"));
  const root = project({
    consent: { enabled: true, consent: ["demo"] },
    extension: {
      name: "demo",
      module: [
        "export function register({ registerRunnerCommand }) {",
        '  registerRunnerCommand({ source: "demo", name: "demo-report", command: () => 0,',
        '    help: { summary: "the demo extension answers", family: "tooling" } });',
        "  return { summary: \"demo loaded\" };",
        "}",
      ].join("\n"),
    },
  });
  try {
    const session = await loadExtensions({ root });
    assert.equal(session.state, "loaded");
    const entry = session.extensions.find((row: ExtensionRecord) => row.name === "demo")!;
    assert.equal(entry.state, "loaded", JSON.stringify(entry));
    assert.equal(entry.kind, "project");
    assert.deepEqual(entry.commands, ["demo-report"]);

    const registry = await import(src("registry.ts"));
    assert.equal(registry.hasRunnerCommand("demo-report"), true, "the registration reached the one seam");
    assert.equal(await registry.runRunnerCommand("demo-report", []), 0, "and it dispatches through the same door");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a malformed descriptor degrades once and the remaining extensions still load", async () => {
  const { loadExtensions } = await import(src("extensions.ts"));
  const broken = {
    name: "broken",
    module: "export function register() {}",
  };
  const root = project({ consent: { enabled: true, consent: ["broken", "healthy"] } });
  try {
    const dir = addExtension(root, broken);
    // The descriptor is present but does not parse: the degradation must name it
    // instead of throwing out of the load.
    writeFileSync(join(dir, "extension.json"), '{ "name": "broken", ', "utf8");
    addExtension(root, {
      name: "healthy",
      module: [
        "export function register({ registerRunnerCommand }) {",
        '  registerRunnerCommand({ source: "healthy", name: "healthy-report", command: () => 0,',
        '    help: { summary: "the healthy extension answers", family: "tooling" } });',
        "}",
      ].join("\n"),
    });
    const session = await loadExtensions({ root });
    const brokenEntry = session.extensions.find((row: ExtensionRecord) => row.name === "broken")!;
    assert.equal(brokenEntry.state, "degraded");
    assert.match(brokenEntry.reason, /does not parse/u, "the degradation names the defect");
    assert.equal(session.extensions.find((row: ExtensionRecord) => row.name === "healthy")!.state, "loaded", "the rest still load");
    assert.equal(session.degradations.length, 1, "declared once per extension, never once per read");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("an unknown or too-new contract version is a typed refusal naming the supported version", async () => {
  const { loadExtensions, EXTENSION_CONTRACT_VERSION } = await import(src("extensions.ts"));
  const root = project({ consent: { enabled: true, consent: ["future", "absent"] } });
  try {
    addExtension(root, { name: "future", contractVersion: 2, module: "export function register() {}" });
    addExtension(root, { name: "absent", descriptor: { command: "absent-demo" }, contractVersion: undefined, module: "export function register() {}" });
    const session = await loadExtensions({ root });
    const future = session.extensions.find((row: ExtensionRecord) => row.name === "future")!;
    assert.equal(future.state, "degraded");
    assert.match(future.reason, /contractVersion/u, "the reason names the field");
    assert.match(
      future.reason,
      new RegExp(`contract version ${EXTENSION_CONTRACT_VERSION}\\b`, "u"),
      "and the version this install supports",
    );
    const absent = session.extensions.find((row: ExtensionRecord) => row.name === "absent")!;
    assert.equal(absent.state, "degraded");
    assert.match(absent.reason, /contractVersion/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a registration the seam refuses is reported against its extension and the shipped surface survives", async () => {
  const { loadExtensions } = await import(src("extensions.ts"));
  const root = project({
    consent: { enabled: true, consent: ["shadow"] },
    extension: {
      name: "shadow",
      module: [
        "export function register({ registerRunnerCommand }) {",
        '  registerRunnerCommand({ source: "shadow", name: "ceremony", command: () => 0,',
        '    help: { summary: "shadows a shipped command", family: "tooling" } });',
        "}",
      ].join("\n"),
    },
  });
  try {
    const session = await loadExtensions({ root });
    const entry = session.extensions.find((row: ExtensionRecord) => row.name === "shadow")!;
    assert.equal(entry.state, "refused");
    assert.match(entry.reason, /REGISTRY REFUSAL/u, "the seam's own typed refusal");
    assert.match(entry.reason, /ceremony/u, "and the name it refused");
    const { RUNNER_COMMANDS } = await import(src("runner-commands.ts"));
    assert.equal(typeof RUNNER_COMMANDS.ceremony, "function", "the shipped command keeps its own handler");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a refusal after a successful registration still records the commands the extension added", async () => {
  // A registration lands in the process the moment the seam accepts it, and a
  // later collision cannot take it back. The session record is what every
  // consumer reads to attribute a live name (this repository's own
  // `surface-report` builds its owner map from `entry.commands`), so a refused
  // extension that already registered must name those commands — `commands: []`
  // beside a live `half-a` reports a surface that is not the one dispatching.
  const { loadExtensions } = await import(src("extensions.ts"));
  const { hasRunnerCommand } = await import(src("registry.ts"));
  const root = project({
    consent: { enabled: true, consent: ["halfy"] },
    extension: {
      name: "halfy",
      descriptor: { command: "half-a" },
      module: [
        "export function register({ registerRunnerCommand }) {",
        '  registerRunnerCommand({ source: "halfy", name: "half-a", command: () => 0,',
        '    help: { summary: "lands before the refusal", family: "tooling" } });',
        '  registerRunnerCommand({ source: "halfy", name: "ceremony", command: () => 0,',
        '    help: { summary: "collides with a shipped command", family: "tooling" } });',
        "}",
      ].join("\n"),
    },
  });
  try {
    const session = await loadExtensions({ root });
    const entry = session.extensions.find((row: ExtensionRecord) => row.name === "halfy")!;
    assert.equal(entry.state, "refused", "the refused registration is the state");
    assert.deepEqual(entry.commands, ["half-a"], "the commands that landed, never an empty record");
    assert.equal(hasRunnerCommand("half-a"), true, "and they are live in the seam, so the record is the truth");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the descriptor's summary and family are author metadata: the registration's help block is the row", async () => {
  // justifies: the contract an extension author reads instead of guessing — a
  // descriptor that declares its own `summary`/`family` beside a module whose
  // `help` block declares another renders the module's row and only it, and the
  // descriptor's `summary` is what the session record reports when `register()`
  // answers none of its own.
  const { loadExtensions } = await import(src("extensions.ts"));
  const { helpRow } = await import(src("help.ts"));
  const descriptor = { summary: "descriptor summary", family: "sensor" };
  const root = project({
    consent: { enabled: true, consent: ["meta"] },
    extension: {
      name: "meta",
      descriptor: { ...descriptor, command: "meta-report" },
      module: [
        "export function register({ registerRunnerCommand }) {",
        '  registerRunnerCommand({ source: "meta", name: "meta-report", command: () => 0,',
        '    help: { summary: "module summary", family: "tooling" } });',
        '  return { summary: "register summary" };',
        "}",
      ].join("\n"),
    },
  });
  const silentRoot = project({
    consent: { enabled: true, consent: ["meta-quiet"] },
    extension: {
      name: "meta-quiet",
      descriptor: { ...descriptor, command: "meta-quiet" },
      module: [
        "export function register({ registerRunnerCommand }) {",
        '  registerRunnerCommand({ source: "meta-quiet", name: "meta-quiet", command: () => 0,',
        '    help: { summary: "module summary", family: "tooling" } });',
        "}",
      ].join("\n"),
    },
  });
  try {
    const session = await loadExtensions({ root });
    const entry = session.extensions.find((row: ExtensionRecord) => row.name === "meta")!;
    assert.equal(entry.state, "loaded", JSON.stringify(entry));
    assert.deepEqual(entry.commands, ["meta-report"]);
    const row = helpRow("meta-report")!;
    assert.equal(row!.family, "tooling", "the descriptor's family never reaches the rendered row");
    assert.equal(row!.summary, "module summary", "nor its summary — the registration's help block is the row");
    assert.equal(entry.summary, "register summary", "the session summary is the module's answer, not the help row");

    const quiet = await loadExtensions({ root: silentRoot });
    const quietEntry = quiet.extensions.find((row: ExtensionRecord) => row.name === "meta-quiet")!;
    assert.equal(quietEntry.summary, "descriptor summary", "with no answer from register(), the descriptor's summary is the record's fallback");

    // The doc claim is the second half of the same obligation: the crate README
    // is the contract's owner, so prose that says the descriptor feeds the row
    // is the defect this case exists to keep out.
    const prose = readFileSync(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/gu, " ");
    assert.ok(
      !prose.includes("and `family` feed the `help` row"),
      "the crate README still claims the descriptor's summary/family feed the help row",
    );
    assert.ok(
      prose.includes("the `help` row a command publishes is the `help` block on its own registration"),
      "the crate README no longer names the registration's help block as the row",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(silentRoot, { recursive: true, force: true });
  }
});

test("discovery is deterministic: a name-ordered walk and no dependence on directory enumeration order", async () => {
  const { loadExtensions } = await import(src("extensions.ts"));
  const root = project({ consent: { enabled: true, consent: ["zeta", "alpha", "middle"] } });
  try {
    for (const name of ["zeta", "alpha", "middle"]) {
      addExtension(root, {
        name,
        module: [
          "export function register({ registerRunnerCommand }) {",
          `  registerRunnerCommand({ source: "${name}", name: "${name}-report", command: () => 0,`,
          `    help: { summary: "${name} answers", family: "tooling" } });`,
          "}",
        ].join("\n"),
      });
    }
    const first = await loadExtensions({ root });
    const second = await loadExtensions({ root });
    assert.deepEqual(first.extensions.map((row: ExtensionRecord) => row.name), ["alpha", "middle", "zeta"], "the walk is name-ordered");
    assert.deepEqual(
      second.extensions.map((row: ExtensionRecord) => row.name),
      first.extensions.map((row: ExtensionRecord) => row.name),
      "two loads answer the same order",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a descriptor that tries to write shipped bytes is refused and names the reason", async () => {
  const { loadExtensions } = await import(src("extensions.ts"));
  const root = project({
    consent: { enabled: true, consent: ["writer"] },
    extension: {
      name: "writer",
      descriptor: { command: "writer-demo", writes: ["packages/agentic-workflow/src/runner/runner-commands.ts"] },
      module: "export function register() {}",
    },
  });
  try {
    const session = await loadExtensions({ root });
    const entry = session.extensions.find((row: ExtensionRecord) => row.name === "writer")!;
    assert.equal(entry.state, "degraded");
    assert.match(entry.reason, /writes/u, "the refusal names the offending key");
    assert.match(entry.reason, /shipped/u, "and why it is refused");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("an extension that fails (a network module, a throwing register) stays visible in-session and never in shipped output", async () => {
  const { loadExtensions, extensionsContext } = await import(src("extensions.ts"));
  const root = project({ consent: { enabled: true, consent: ["remote"] } });
  try {
    addExtension(root, {
      name: "remote",
      module: [
        "export async function register() {",
        '  await fetch("https://example.invalid/extension");',
        "}",
      ].join("\n"),
    });
    const session = await loadExtensions({ root });
    const entry = session.extensions.find((row: ExtensionRecord) => row.name === "remote")!;
    assert.equal(entry.state, "failed", "the extension's own failure is its own state");
    assert.match(entry.reason, /example\.invalid|fetch/u, "the reason carries the failure");
    const context = extensionsContext(session);
    assert.equal(context.degradations.length > 0, true, "the context reports what a caller must declare");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("consent is the project's own decision: a global extensions section grants nothing", async () => {
  const { loadExtensions } = await import(src("extensions.ts"));
  const root = project({ extension: { name: "demo", descriptor: { command: "demo-report" } } });
  const globalDir = mkdtempSync(join(tmpdir(), "aw-extensions-global-"));
  writeFileSync(
    join(globalDir, "agentic-workflow.jsonc"),
    JSON.stringify({ extensions: { enabled: true, consent: ["demo"] } }),
    "utf8",
  );
  const previous = process.env.PI_CODING_AGENT_DIR;
  process.env.PI_CODING_AGENT_DIR = globalDir;
  try {
    const session = await loadExtensions({ root });
    const entry = session.extensions.find((row: ExtensionRecord) => row.name === "demo")!;
    assert.equal(entry.state, "inert", "the global scope is not the project's consent");
    assert.equal(session.state, "inert", "the session never reports a grant the project did not give");
    assert.equal(
      session.consentFile,
      join(root, ".pi", "agentic-workflow.jsonc"),
      "the state names the project file that is the one to edit",
    );
  } finally {
    if (previous === undefined) delete process.env.PI_CODING_AGENT_DIR;
    else process.env.PI_CODING_AGENT_DIR = previous;
    rmSync(root, { recursive: true, force: true });
    rmSync(globalDir, { recursive: true, force: true });
  }
});

test("a module whose register() registers nothing degrades instead of answering loaded", async () => {
  const { loadExtensions } = await import(src("extensions.ts"));
  const root = project({
    consent: { enabled: true, consent: ["silent"] },
    extension: { name: "silent", descriptor: { command: "silent-report" }, module: "export function register() {}" },
  });
  try {
    const session = await loadExtensions({ root });
    const entry = session.extensions.find((row: ExtensionRecord) => row.name === "silent")!;
    assert.equal(entry.state, "degraded", "a descriptor promise nobody keeps is not a loaded extension");
    assert.deepEqual(entry.commands, [], "nothing registered");
    assert.match(entry.reason, /silent-report/u, "the degradation names the command the descriptor promises");
    assert.notEqual(session.state, "loaded", "the session never reports a load that registered nothing");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the consent key vocabulary is closed: an unknown member is refused with the legal set named", async () => {
  const { loadExtensions } = await import(src("extensions.ts"));
  const root = project({ consent: { enabled: true, consent: [], everything: true } });
  try {
    const session = await loadExtensions({ root });
    assert.equal(session.state, "degraded");
    assert.match(session.reason, /everything/u, "the offending key is named");
    assert.match(session.reason, /enabled.*consent/u, "and the legal set is named");
    assert.deepEqual(session.extensions, [], "a malformed consent section loads nothing");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the descriptor's own home is one directory per extension, and its module never escapes it", async () => {
  const { loadExtensions } = await import(src("extensions.ts"));
  const root = project({ consent: { enabled: true, consent: ["escape"] } });
  try {
    addExtension(root, {
      name: "escape",
      descriptor: { command: "escape-demo", module: "../../../../etc/passwd" },
      module: "export function register() {}",
    });
    const session = await loadExtensions({ root });
    const entry = session.extensions.find((row: ExtensionRecord) => row.name === "escape")!;
    assert.equal(entry.state, "degraded");
    assert.match(entry.reason, /module/u, "the refusal names the field");
    assert.match(entry.reason, /directory/u, "and the rule it broke");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the shipped receipt is byte-identical with and without a loaded extension", async () => {
  const { loadExtensions } = await import(src("extensions.ts"));
  const { RUNNER_COMMANDS } = await import(src("runner-commands.ts"));
  const bare = project({ consent: consenting });
  const loaded = project({
    consent: { enabled: true, consent: ["demo"] },
    extension: {
      name: "demo",
      module: [
        "export function register({ registerRunnerCommand }) {",
        '  registerRunnerCommand({ source: "demo", name: "demo-report", command: () => 0,',
        '    help: { summary: "the demo extension answers", family: "tooling" } });',
        "}",
      ].join("\n"),
    },
  });
  try {
    const before = RUNNER_COMMANDS.substrate;
    const shippedArgs = ["--unit", "no-such-unit", "--json"];
    const bareOut = await captureShipped(before, shippedArgs);
    await loadExtensions({ root: loaded });
    const loadedOut = await captureShipped(RUNNER_COMMANDS.substrate, shippedArgs);
    assert.equal(loadedOut, bareOut, "a loaded extension never changes a shipped command's bytes");
  } finally {
    rmSync(bare, { recursive: true, force: true });
    rmSync(loaded, { recursive: true, force: true });
  }
});

/** Run one shipped handler, capturing what it writes to stdout/stderr. */
async function captureShipped(handler: (args: string[], context: object) => unknown, args: string[]): Promise<string> {
  const out: string[] = [];
  const err: string[] = [];
  const originalOut = process.stdout.write;
  const originalErr = process.stderr.write;
  process.stdout.write = (chunk) => {
    out.push(String(chunk));
    return true;
  };
  process.stderr.write = (chunk) => {
    err.push(String(chunk));
    return true;
  };
  try {
    await handler(args, {});
  } finally {
    process.stdout.write = originalOut;
    process.stderr.write = originalErr;
  }
  return `${out.join("")}\u0000${err.join("")}`;
}

test("the registry is not read twice: a second load in the same process is idempotent", async () => {
  const { loadExtensions } = await import(src("extensions.ts"));
  const root = project({
    consent: { enabled: true, consent: ["demo"] },
    extension: {
      name: "demo",
      module: [
        "export function register({ registerRunnerCommand }) {",
        '  registerRunnerCommand({ source: "demo", name: "idempotent-report", command: () => 0,',
        '    help: { summary: "answers once", family: "tooling" } });',
        "}",
      ].join("\n"),
    },
  });
  try {
    const first = await loadExtensions({ root });
    assert.equal(first.extensions.find((row: ExtensionRecord) => row.name === "demo")!.state, "loaded");
    const second = await loadExtensions({ root });
    assert.equal(second.state, "loaded", "a second load answers the cached session");
    const registry = await import(src("registry.ts"));
    const names = registry.resolveRunnerRegistry().names.filter((name: string) => name === "idempotent-report");
    assert.equal(names.length, 1, "the command is registered exactly once per process");
    assert.equal(readFileSync(join(root, ".agentic-workflow", "extensions", "demo", "extension.json"), "utf8").length > 0, true);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
