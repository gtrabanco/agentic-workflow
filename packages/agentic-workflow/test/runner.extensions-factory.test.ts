// test-obligation: protects=packages/agentic-workflow/src/runner/registry.ts,packages/agentic-workflow/src/extensions/contract.ts obligations=contract,failure-path,determinism

/**
 * runner.extensions-factory.test.ts — issue #859 P4 (AC-4): an extension's
 * `outputSchema` answers as a deferred tool with no factory-side change.
 *
 * The seam (P1) resolves commands, the loader (P2) gates them by consent, and
 * P3 published both as a typed library surface. This suite pins the third thing
 * a registered command can be: a **deferred tool**. An extension declares one
 * `tool` block beside its handler — `parameters`, `outputSchema` and `execute`
 * — and the seam renders it as the Pi-free spec a deferred-tool factory (#802)
 * consumes: `{ name, label, description, parameters, outputSchema, exposure,
 * execute(params, cwd) → { text, structuredContent, isError } }`.
 *
 * The cases are deliberate about *where* each responsibility lives:
 *
 *   one door   the factory is written ONCE in this suite and reads
 *              `deferredToolSpecs()`; two extensions with different schemas
 *              answer through it with no per-extension branch, which is what
 *              "no factory-side change" means
 *   one shape  `execute` answers the same `{ text, structuredContent, isError }`
 *              contract the package's tool adapter already speaks, so a
 *              non-zero/gate-shaped result arrives as data, never a parsed line
 *   fail-closed a malformed `tool` block is a typed refusal against its own
 *              extension; a throwing `execute` answers the published error
 *              branch instead of throwing into the caller
 *   opt-in      a registration with no `tool` block publishes no tool — the
 *              feature never widens the surface by accident
 *
 * The shipped example `examples/extensions/demo/` is loaded here from a copy,
 * the same way a project would copy it: the demo is the copyable answer to
 * "what does a tool-declaring extension look like".
 *
 * Written red-first (IR4): `deferredToolSpecs`, the `tool` block and the
 * example did not exist when these cases were committed.
 */

import { after, test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const src = (rel: string): string => new URL(`../src/runner/${rel}`, import.meta.url).href;
const contract = (rel: string): string => new URL(`../src/extensions/${rel}`, import.meta.url).href;
const DEMO = fileURLToPath(new URL("../examples/extensions/demo/", import.meta.url));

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

/** Each case starts from the shipped surface: registrations are process-global. */
async function fresh() {
  await unload();
}

/** A throwaway project: one `.agentic-workflow/extensions/` tree and one config file. */
function project({ consent }: { consent?: unknown } = {}): string {
  const root = mkdtempSync(join(tmpdir(), "aw-factory-"));
  mkdirSync(join(root, ".pi"), { recursive: true });
  writeFileSync(
    join(root, ".pi", "agentic-workflow.json"),
    JSON.stringify(consent === undefined ? {} : { extensions: consent }),
    "utf8",
  );
  return root;
}

/** Write one `.agentic-workflow/extensions/<name>/` directory: descriptor + module. */
function addExtension(root: string, { name, descriptor, module }: { name: string; descriptor: Record<string, any>; module: string }): string {
  const dir = join(root, ".agentic-workflow", "extensions", name);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "extension.json"), JSON.stringify({ name, contractVersion: 1, ...descriptor }), "utf8");
  writeFileSync(join(dir, `${descriptor.command}.mjs`), module, "utf8");
  return dir;
}

/** The shipped example, copied the way a project copies it. */
function copyDemo(root: string): string {
  const dir = join(root, ".agentic-workflow", "extensions", "demo");
  cpSync(DEMO, dir, { recursive: true });
  return dir;
}

/** The keys a JSON Schema branch requires. */
function requiredKeys(schema: any): string[] {
  return Array.isArray(schema?.required) ? schema.required : [];
}

/**
 * The one factory this suite writes — the shape #802 declares, and the only
 * consumer-side code any number of extensions ever needs. It takes a spec from
 * `deferredToolSpecs()` and turns it into a callable tool: the declared
 * `parameters` are the only input, the declared `outputSchema` is what the
 * answer is checked against (success branch first, the published error branch
 * second), and the result never arrives as text to parse.
 */
function createInProcessTool(spec: any): any {
  return {
    name: spec.name,
    description: spec.description,
    exposure: spec.exposure,
    outputSchema: spec.outputSchema,
    async call(params: any, cwd: string) {
      const run = await spec.execute(params, cwd);
      assert.equal(typeof run?.text, "string", `${spec.name} answers model-facing text`);
      assert.deepEqual(JSON.parse(run.text), run.structuredContent, `${spec.name}'s text is the same data, never a paraphrase`);
      const branches = spec.outputSchema.oneOf ?? [spec.outputSchema];
      const branch = branches.find((candidate: any) =>
        requiredKeys(candidate).every((key: string) => Object.hasOwn(run.structuredContent ?? {}, key)));
      assert.ok(branch, `${spec.name} answers one of its declared branches: ${JSON.stringify(run.structuredContent)}`);
      return run;
    },
  };
}

/** The compact tool declaration a fixture extension carries. */
const SECOND_TOOL = {
  parameters: { type: "object", additionalProperties: false, properties: { tag: { type: "string" } } },
  outputSchema: {
    type: "object",
    required: ["ok", "tag"],
    properties: { ok: { const: true }, tag: { type: "string" } },
  },
};

test("FAC-1 the shipped demo declares a tool and the seam renders one complete deferred-tool spec", async () => {
  const { loadExtensions } = await import(src("extensions.ts"));
  const registry = await import(src("registry.ts"));
  const root = project({ consent: { enabled: true, consent: ["demo"] } });
  await fresh();
  copyDemo(root);
  try {
    const session = await loadExtensions({ root });
    assert.equal(session.state, "loaded", JSON.stringify(session.degradations));

    const specs = registry.deferredToolSpecs();
    assert.equal(specs.length, 1, "the demo publishes exactly one tool");
    const [spec] = specs;
    assert.equal(spec.name, "agentic_workflow_demo_report", "the tool name is the pi namespace plus the command");
    assert.equal(spec.exposure, "deferred", "a tool is declared, never standing cost");
    assert.equal(typeof spec.label, "string", "the label names the tool for a UI");
    assert.equal(typeof spec.description, "string", "the description is the search document");
    assert.match(spec.description, /demo/u, "the description names the extension it came from");
    assert.equal(typeof spec.parameters, "object", "parameters are JSON Schema");
    assert.equal(spec.parameters.type, "object");
    assert.equal(spec.outputSchema.oneOf.length, 2, "the success branch and the published error branch");
    assert.equal(typeof spec.execute, "function", "execute is the tool's door");
    assert.equal(registry.hasDeferredTool("demo-report"), true);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("FAC-2 one factory over the seam answers two differently-shaped extensions with no per-extension change", async () => {
  const { loadExtensions } = await import(src("extensions.ts"));
  const registry = await import(src("registry.ts"));
  const root = project({ consent: { enabled: true, consent: ["demo", "second"] } });
  await fresh();
  copyDemo(root);
  addExtension(root, {
    name: "second",
    descriptor: { command: "second-tool", summary: "the second fixture answers one tag" },
    module: [
      `const tool = ${JSON.stringify(SECOND_TOOL)};`,
      "export function register({ registerRunnerCommand }) {",
      "  registerRunnerCommand({ source: \"second\", name: \"second-tool\", command: () => 0,",
      "    help: { summary: \"the second fixture answers one tag\" },",
      "    tool: { ...tool, execute: async (params) => ({ structuredContent: { ok: true, tag: String(params?.tag ?? \"none\") } }) } });",
      "}",
    ].join("\n"),
  });
  try {
    await loadExtensions({ root });
    const tools = registry.deferredToolSpecs().map(createInProcessTool);
    assert.deepEqual(tools.map((tool: any) => tool.name), ["agentic_workflow_demo_report", "agentic_workflow_second_tool"]);

    const second = await tools[1].call({ tag: "alpha" }, root);
    assert.deepEqual(second.structuredContent, { ok: true, tag: "alpha" }, "the factory forwarded the params verbatim");
    assert.equal(second.isError, undefined, "a green run carries no error flag");

    const demo = await tools[0].call({ limit: 2 }, root);
    assert.equal(demo.structuredContent.ok, true);
    assert.equal(demo.structuredContent.samples.length, 2, "the demo's own parameter reached its handler");
    assert.equal(demo.isError, undefined);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("FAC-3 the tool surface is opt-in: a registration with no tool block publishes no tool", async () => {
  const { loadExtensions } = await import(src("extensions.ts"));
  const registry = await import(src("registry.ts"));
  const root = project({ consent: { enabled: true, consent: ["plain"] } });
  await fresh();
  addExtension(root, {
    name: "plain",
    descriptor: { command: "plain-report", summary: "a plain CLI-only command" },
    module: [
      "export function register({ registerRunnerCommand }) {",
      "  registerRunnerCommand({ source: \"plain\", name: \"plain-report\", command: () => 0,",
      "    help: { summary: \"a plain CLI-only command\" } });",
      "}",
    ].join("\n"),
  });
  try {
    await loadExtensions({ root });
    assert.deepEqual(registry.deferredToolSpecs(), [], "no tool declaration, no tool");
    assert.equal(registry.hasDeferredTool("plain-report"), false);
    assert.equal(registry.hasRunnerCommand("plain-report"), true, "the command itself still dispatches");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("FAC-4 a malformed tool block is a typed refusal against its own extension, naming the field", async () => {
  const { loadExtensions } = await import(src("extensions.ts"));
  const registry = await import(src("registry.ts"));
  const cases = [
    { label: "no outputSchema", tool: { execute: "async () => ({ structuredContent: {} })" }, field: /outputSchema/u },
    {
      label: "outputSchema without a type",
      tool: { outputSchema: { properties: {} }, execute: "async () => ({ structuredContent: {} })" },
      field: /outputSchema/u,
    },
    {
      label: "no execute",
      tool: { outputSchema: SECOND_TOOL.outputSchema },
      field: /execute/u,
    },
    {
      label: "parameters is not an object",
      tool: { parameters: "everything", outputSchema: SECOND_TOOL.outputSchema, execute: "async () => ({ structuredContent: { ok: true } })" },
      field: /parameters/u,
    },
  ];
  for (const [index, entry] of cases.entries()) {
    const name = `bad${index}`;
    const root = project({ consent: { enabled: true, consent: [name] } });
    addExtension(root, {
      name,
      descriptor: { command: `${name}-tool`, summary: "a fixture with a malformed tool block" },
      module: [
        `const tool = ${JSON.stringify(entry.tool)};`,
        "export function register({ registerRunnerCommand }) {",
        `  registerRunnerCommand({ source: "${name}", name: "${name}-tool", command: () => 0,`,
        "    help: { summary: \"a fixture with a malformed tool block\" }, tool });",
        "}",
      ].join("\n"),
    });
    try {
      const session = await loadExtensions({ root });
      const extension = session.extensions.find((row: any) => row.name === name);
      assert.equal(extension.state, "refused", `${entry.label}: ${JSON.stringify(extension)}`);
      assert.match(extension.reason, /^REGISTRY REFUSAL — /u, `${entry.label}: the refusal is typed`);
      assert.match(extension.reason, entry.field, `${entry.label}: the refusal names the field to edit`);
      assert.deepEqual(registry.deferredToolSpecs(), [], `${entry.label}: a refused registration publishes no tool`);
    } finally {
      await unload();
      rmSync(root, { recursive: true, force: true });
    }
  }
});

test("FAC-5 a throwing execute answers the published error branch instead of throwing into the caller", async () => {
  const { loadExtensions } = await import(src("extensions.ts"));
  const registry = await import(src("registry.ts"));
  const { EXTENSION_TOOL_ERROR_SCHEMA } = await import(contract("contract.ts"));
  const root = project({ consent: { enabled: true, consent: ["throws"] } });
  await fresh();
  addExtension(root, {
    name: "throws",
    descriptor: { command: "throws-tool", summary: "a fixture whose execute throws" },
    module: [
      `const tool = ${JSON.stringify(SECOND_TOOL)};`,
      "export function register({ registerRunnerCommand }) {",
      "  registerRunnerCommand({ source: \"throws\", name: \"throws-tool\", command: () => 0,",
      "    help: { summary: \"a fixture whose execute throws\" },",
      "    tool: { ...tool, execute: async () => { throw new Error(\"the fixture refused\"); } } });",
      "}",
    ].join("\n"),
  });
  try {
    await loadExtensions({ root });
    const [spec] = registry.deferredToolSpecs();
    assert.deepEqual(spec.outputSchema.oneOf[1], EXTENSION_TOOL_ERROR_SCHEMA);
    const tool = createInProcessTool(spec);
    const run = await tool.call({}, root);
    assert.equal(run.isError, true, "a failed run is an error carrying data");
    assert.equal(run.structuredContent.ok, false);
    assert.match(run.structuredContent.error, /the fixture refused/u, "the failure's own message survives");
    assert.deepEqual(
      Object.keys(run.structuredContent).sort(),
      requiredKeys(EXTENSION_TOOL_ERROR_SCHEMA).sort(),
      "the answer is the published error branch, verbatim",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("FAC-6 with no extension loaded the tool surface is empty and the shipped command surface is unchanged", async () => {
  const { loadExtensions } = await import(src("extensions.ts"));
  const registry = await import(src("registry.ts"));
  const { RUNNER_COMMANDS } = await import(src("runner-commands.ts"));
  const root = project({ consent: undefined });
  await fresh();
  try {
    const session = await loadExtensions({ root });
    assert.equal(session.state, "inert");
    assert.deepEqual(registry.deferredToolSpecs(), [], "the shipped table declares no tool today, so the answer is empty");
    assert.equal(registry.hasDeferredTool("help"), false, "a shipped command is not silently a tool");
    assert.deepEqual(registry.resolveRunnerRegistry().names, Object.keys(RUNNER_COMMANDS), "the shipped names and order");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("FAC-7 the demo's CLI door and its tool door answer the same payload — one home, two doors", async () => {
  const { loadExtensions } = await import(src("extensions.ts"));
  const registry = await import(src("registry.ts"));
  const root = project({ consent: { enabled: true, consent: ["demo"] } });
  await fresh();
  copyDemo(root);
  try {
    await loadExtensions({ root });
    const [spec] = registry.deferredToolSpecs();
    const viaTool = await createInProcessTool(spec).call({ limit: 2 }, root);

    // A command prints its own receipt ("stdout is the machine receipt"), so the
    // CLI door is observed where it answers: the process's own stdout.
    const printed: string[] = [];
    const log = console.log;
    console.log = (...args) => printed.push(args.map(String).join(" "));
    let exit;
    try {
      exit = await registry.runRunnerCommand("demo-report", ["--limit", "2"]);
    } finally {
      console.log = log;
    }
    assert.equal(exit, 0, "the CLI door answers the exit contract");
    const viaCli = JSON.parse(printed.join(""));
    assert.deepEqual(viaCli, viaTool.structuredContent, "both doors render the extension's one payload");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("FAC-8 a registered command asked for --help answers its declared row, never its report", async () => {
  const { loadExtensions } = await import(src("extensions.ts"));
  const registry = await import(src("registry.ts"));
  const root = project({ consent: { enabled: true, consent: ["demo"] } });
  copyDemo(root);
  await fresh();
  try {
    await loadExtensions({ root });
    const printed: string[] = [];
    const write = process.stdout.write;
    process.stdout.write = (chunk) => {
      printed.push(String(chunk));
      return true;
    };
    let exit;
    try {
      exit = await registry.runRunnerCommand("demo-report", ["--help"]);
    } finally {
      process.stdout.write = write;
    }
    assert.equal(exit, 0, "the help door is not a failure");
    const block = printed.join("");
    assert.match(block, /^agentic-workflow demo-report — /u, "the row the seam recorded is the block it answers");
    assert.match(block, /\nfamily: tooling — /u);
    assert.match(block, /\nusage:\n {2}agentic-workflow demo-report \[--limit <n>\]/u, "the declared usage tail is printed");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
