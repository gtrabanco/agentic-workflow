// The Pi adapter — `src/extension/index.ts`, compiled to the file Pi loads.
//
// Everything else in this suite drives `createRouter` against a session double.
// That is the right split for the rules, and it left the unit's headline
// guarantees (AC7's operator guard, AC8's restore, AC13's trust gate) verified
// only *inside* the double: the end review deleted all three event listeners,
// hardcoded `projectTrusted: true` and `cwd: process.cwd()`, and passed an empty
// command list to the console — with the whole suite green.
//
// These tests call the shipped entry with a Pi-shaped API, fire the lifecycle it
// subscribes to, and assert what Pi would actually do.

import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { SETTINGS_COMMAND } from "@gtrabanco/pi-core/routing/types";
import { readCatalogue } from "@gtrabanco/pi-core/routing/catalogue";
import { prompts } from "../dist/settings/console.js";
import { richUi } from "../dist/extension/index.js";
import { PAGED_SELECT_NEXT, PAGED_SELECT_PREV, SELECT_OPTION_LIMIT } from "../dist/settings/picker.js";
import { createExtension } from "../dist/extension/factory.js";

const bundleSkills = join(import.meta.dirname, "..", "skills");

/** The adapter's rich picker, loose-double cast at the ExtensionContext boundary. */
function pickerOf(ctx: unknown) {
  const pick = richUi(ctx as never).pick;
  assert.ok(pick, "the rich picker seam is present");
  return pick as (title: string, options: readonly string[], opts?: { initial?: string; multiple?: boolean }) => Promise<string | readonly string[] | undefined>;
}

/** Let every already-started `settle()` run to completion. */
const flush = () => new Promise((resolve) => setImmediate(resolve));

/** A Pi-shaped API that records the handlers instead of registering them. */
function piDouble(options: Record<string, any> = {}) {
  const calls: Record<string, any[]> = { setModel: [], setThinkingLevel: [], sendUserMessage: [], notify: [], registerMcpServer: [], registerTool: [] };
  // Stateful like a session: `setThinkingLevel` moves the level the router reads
  // back, so settle's "only write when it differs" guard is exercised too.
  const state: { thinking?: any; model?: any } = { thinking: options.thinking ?? "medium" };
  const handlers = new Map<string, any>();
  const registered = new Map<string, any>();
  const recorder = {
    registerCommand: (name: string, command: any) => registered.set(name, command),
  };
  const api = {
    registerCommand: (name: string, command: any) => {
      registered.set(name, { ...command, name });
      recorder.registerCommand(name, command);
    },
    sendUserMessage: (content: string, sendOptions: any) => calls.sendUserMessage.push([content, sendOptions]),
    setModel: async (model: any) => {
      calls.setModel.push(model);
      return options.rejectModelSwitch ? false : true;
    },
    getThinkingLevel: () => state.thinking,
    setThinkingLevel: (level: any) => {
      calls.setThinkingLevel.push(level);
      state.thinking = level;
    },
    // A real host invokes every listener an event carries (the extension
    // registers its own session_start/session_shutdown handlers and, when the
    // telemetry or journal switches are on, the wirings register more on the
    // same events) — compose in registration order instead of last-writer-wins,
    // or a second listener silently silences the first.
    on: (type: string, handler: (...args: any[]) => any) => {
      const previous = handlers.get(type);
      handlers.set(type, previous ? (...args: any[]) => { previous(...args); return handler(...args); } : handler);
    },
    // Engram provisioning reaches both structurally (the peer floor is a range),
    // so the double can say what the host could see. `mcpServers` is the
    // operator's own list; an empty one makes the `mcp.json` files the only
    // declaration surface, which is exactly the F6 case.
    registerMcpServer: (name: string, config: any) => calls.registerMcpServer.push([name, config]),
    // Issue #274: the deferred workflow tools register at load; the double
    // records the registrations without exercising them.
    registerTool: (tool: any) => calls.registerTool.push(tool),
    getMcpServers: () => (options.mcpServers ?? []).map((name: string) => ({ name })),
    // Issue #174: the State Flow backend is detected through the session's
    // command list; the double scripts what the host could see.
    getCommands: () => options.commands ?? [],
  };
  // Pi applies an operator's choice to the session and *then* emits the event, so
  // the doubles below do the same: mutate, then notify. Otherwise the router's
  // "only write when it differs" guard sees a session that never moved.
  const operatorSelectsThinking = (level: any) => {
    state.thinking = level;
    handlers.get("thinking_level_select")!({ level });
  };
  const operatorSelectsModel = (model: any) => {
    state.model = model;
    handlers.get("model_select")!({ model });
  };
  return { api, calls, handlers, registered, operatorSelectsThinking, operatorSelectsModel };
}

/**
 * One isolated extension instance: its own agent dir (where the global config and
 * the hint state live) and its own repo cwd (where `.pi/` would live), so the
 * adapter's real file reads are exercised without touching this machine's `~/.pi`.
 */
const FEATURE_KEYS = new Set(["logSession", "memory", "telemetry", "guard", "advance", "pathProtection"]);

function splitConfig(config: Record<string, any>) {
  const feature: Record<string, any> = {};
  const pi: Record<string, any> = {};
  for (const [key, value] of Object.entries(config)) (FEATURE_KEYS.has(key) ? feature : pi)[key] = value;
  return { feature, pi };
}

async function shippedEntry({ globalConfig, projectConfig, ...piOptions }: Record<string, any> = {}) {
  const root = mkdtempSync(join(tmpdir(), "paw-adapter-"));
  const agentDir = join(root, "agent");
  const cwd = join(root, "repo");
  mkdirSync(agentDir, { recursive: true });
  mkdirSync(cwd, { recursive: true });
  if (globalConfig) {
    const { feature, pi } = splitConfig(globalConfig);
    if (Object.keys(pi).length > 0) writeFileSync(join(agentDir, "pi-agentic-workflow.json"), JSON.stringify(pi));
    if (Object.keys(feature).length > 0) writeFileSync(join(agentDir, "agentic-workflow.json"), JSON.stringify(feature));
  }
  if (projectConfig) {
    mkdirSync(join(cwd, ".pi"), { recursive: true });
    const { feature, pi } = splitConfig(projectConfig);
    if (Object.keys(pi).length > 0) writeFileSync(join(cwd, ".pi", "pi-agentic-workflow.json"), JSON.stringify(pi));
    if (Object.keys(feature).length > 0) writeFileSync(join(cwd, ".pi", "agentic-workflow.json"), JSON.stringify(feature));
  }

  const double = piDouble(piOptions);
  const previous = process.env.PI_CODING_AGENT_DIR;
  process.env.PI_CODING_AGENT_DIR = agentDir;
  try {
    const { default: extension } = await import("../dist/extension/index.js");
    extension(double.api as never);
  } finally {
    if (previous === undefined) delete process.env.PI_CODING_AGENT_DIR;
    else process.env.PI_CODING_AGENT_DIR = previous;
  }

  /** The `ExtensionContext` Pi would hand a command handler or an event. */
  const context = (over: Record<string, any> = {}) => ({
    cwd,
    model: over.model ?? { provider: "anthropic", id: "claude-sonnet-4-5" },
    isIdle: () => over.isIdle ?? true,
    isProjectTrusted: () => over.trusted ?? true,
    ui: { notify: (message: string, kind: any) => double.calls.notify.push([message, kind]), select: () => undefined, input: () => undefined, confirm: () => undefined },
    modelRegistry: {
      find: (provider: string, modelId: string) =>
        provider === "openai" && modelId === "gpt-5.2" ? { provider: "openai", id: "gpt-5.2" } : undefined,
      hasConfiguredAuth: () => true,
      getAll: () => [{ provider: "openai", id: "gpt-5.2" }],
    },
    ...over.extra,
  });

  const cleanup = () => rmSync(root, { recursive: true, force: true });
  return { ...double, cwd, agentDir, context, cleanup, readState: () => readFileSync(join(agentDir, "pi-agentic-workflow.json"), "utf8") };
}

test("AC13 through the adapter: the project config is read from Pi's cwd, and only while the project is trusted", async () => {
  // A route that exists only in `<cwd>/.pi/…`: if the adapter hardcoded
  // `projectTrusted: true` or `cwd: process.cwd()`, one of the two assertions
  // below stops holding.
  const entry = await shippedEntry({
    projectConfig: { commands: { "unit-lane": { model: "openai/gpt-5.2" } } },
  });
  try {
    const untrusted = entry.context({ trusted: false });
    await entry.registered.get("unit-lane").handler("", untrusted);
    assert.deepEqual(entry.calls.setModel, [], "an untrusted project must not be able to steer the model");
    assert.deepEqual(
      entry.calls.sendUserMessage.map(([content]) => content),
      ["/skill:unit-lane"],
      "the command still runs, unrouted",
    );

    await entry.registered.get("unit-lane").handler("", entry.context({ trusted: true }));
    assert.deepEqual(
      entry.calls.setModel.map((model: any) => `${model.provider}/${model.id}`),
      ["openai/gpt-5.2"],
      "the same file, trusted, does route it",
    );
  } finally {
    entry.cleanup();
  }
});

test("AC7/AC8 through the adapter: the listener guards and the restore are the ones that run", async () => {
  const entry = await shippedEntry({ globalConfig: { default: { model: "openai/gpt-5.2", thinking: "high" }, onSettle: "restore" } });
  try {
    const before = { provider: "anthropic", id: "claude-sonnet-4-5" };
    const handlerCtx = entry.context({ model: before });
    handlerCtx.isProjectTrusted = () => false; // the route lives in the global file
    await entry.registered.get("unit-lane").handler("x", handlerCtx);
    assert.equal(entry.calls.setModel.length, 1, "the turn applied a model");
    assert.deepEqual(entry.calls.setThinkingLevel, ["high"], "and the level the route named");

    // Our own `setModel` also fires `model_select` in Pi. Treated as an operator
    // switch, AC8's restore would be cancelled by the router's own action.
    // Our own switch: Pi emits `model_select` for `setModel` too, and the event
    // carries the model we just applied.
    entry.operatorSelectsModel({ provider: "openai", id: "gpt-5.2" });
    // Pi's `agent_settled` handler is fire-and-forget (`void router.settle(...)`),
    // so the restore is observed after the microtask queue drains, not by awaiting
    // a handler that never returns the promise.
    entry.handlers.get("agent_settled")(undefined, entry.context({ model: { provider: "openai", id: "gpt-5.2" } }));
    await flush();
    assert.deepEqual(
      entry.calls.setModel.map((model) => `${model.provider}/${model.id}`),
      ["openai/gpt-5.2", "anthropic/claude-sonnet-4-5"],
      "the session is put back after the turn",
    );
    assert.deepEqual(
      entry.calls.setThinkingLevel,
      ["high", "medium"],
      "then the level the session held before is put back — the restore is not cancelled by our own switch",
    );
  } finally {
    entry.cleanup();
  }
});

test("AC7 through the adapter: a model the operator picked mid-turn is left in place", async () => {
  const entry = await shippedEntry({ globalConfig: { default: { model: "openai/gpt-5.2" }, onSettle: "restore" } });
  try {
    await entry.registered.get("unit-lane").handler("", entry.context());
    const operatorModel = { provider: "anthropic", id: "claude-opus-4-5" };
    entry.operatorSelectsModel(operatorModel);
    entry.handlers.get("agent_settled")(undefined, entry.context({ model: operatorModel }));
    await flush();
    assert.equal(entry.calls.setModel.length, 1, "only the route's switch — nothing is restored over the operator");
    assert.ok(
      entry.calls.notify.some(([message]) => message.includes("leaving the model you chose")),
      `backing off is said out loud: ${JSON.stringify(entry.calls.notify)}`,
    );
  } finally {
    entry.cleanup();
  }
});

test("AC10 through the adapter: the console is offered the commands that were registered", async () => {
  const entry = await shippedEntry();
  try {
    const asked: any[] = [];
    // Answer: edit the global file, then set a command override — recording what
    // the console offered at each step.
    const answers = ["the global file (~", prompts.setOverride];
    const ctx = entry.context();
    ctx.ui.select = async (title: string, options: any) => {
      asked.push([title, options]);
      return answers.shift();
    };
    ctx.ui.input = async (title: string) => {
      asked.push([title, []]);
      return undefined; // cancel the model reference → back to the menu → cancel
    };
    ctx.ui.confirm = async () => false;
    await entry.registered.get(SETTINGS_COMMAND).handler("", ctx);

    const titles = asked.map(([title]) => title);
    assert.ok(titles.some((title) => /which file/i.test(title)), `the console opened on its own questions: ${JSON.stringify(titles)}`);
    const commandQuestion = asked.find(([title]) => /which command/i.test(title));
    assert.ok(commandQuestion, "it reaches the command list");
    const names = readCatalogue(bundleSkills).commands.map((command) => command.name);
    const offered = commandQuestion[1].join("\n");
    for (const name of names) {
      assert.ok(offered.includes(name), `${name} is missing from the console's command list`);
    }
  } finally {
    entry.cleanup();
  }
});

test("AC13 through the factory: an untrusted project is never read, even when the file exists on disk", async () => {
  // The same rule as above, but through `createRouter` with the *real* loader and
  // a spy on the injected reader, so a regression in the loader's trust gate (as
  // opposed to the adapter's) is also caught.
  const root = mkdtempSync(join(tmpdir(), "paw-factory-trust-"));
  try {
    const agentDir = join(root, "agent");
    const cwd = join(root, "repo");
    mkdirSync(join(cwd, ".pi"), { recursive: true });
    mkdirSync(agentDir, { recursive: true });
    writeFileSync(join(cwd, ".pi", "pi-agentic-workflow.json"), JSON.stringify({ default: { model: "openai/gpt-5.2" } }));
    const readPaths: string[] = [];
    const double = piDouble();
    const { router } = createExtension({
      registrar: { registerCommand: () => {} },
      surface: () => double.api,
      skillsDir: bundleSkills,
      agentDir,
      hint: { pending: () => false, acknowledge: () => {} },
      loadConfig: (ctx: any) =>
        createLoader({ agentDir, cwd: ctx.cwd, projectTrusted: ctx.isProjectTrusted(), readPaths })(),
    } as never);
    const ctx = {
      cwd,
      isIdle: () => true,
      isProjectTrusted: () => false,
      notify: () => {},
      find: (provider: string, modelId: string) => (provider === "openai" && modelId === "gpt-5.2" ? { provider, id: modelId } : undefined),
      hasConfiguredAuth: () => true,
      availableModels: () => [{ provider: "openai", id: "gpt-5.2" }],
    };
    await router.dispatch({ name: "unit-lane", skill: "unit-lane" }, "", ctx as never);
    assert.deepEqual(readPaths, [join(agentDir, "pi-agentic-workflow.json5"), join(agentDir, "agentic-workflow.json5")], "the project files are not opened");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// Real loader, with the read list recorded.
const { loadConfig } = await import("@gtrabanco/pi-core/config/load");
function createLoader({ agentDir, cwd, projectTrusted, readPaths }: { agentDir: string; cwd: string; projectTrusted: boolean; readPaths: string[] }) {
  return () =>
    loadConfig({
      agentDir,
      cwd,
      projectTrusted,
      readFile: (path: string) => {
        readPaths.push(path);
        try {
          return readFileSync(path, "utf8");
        } catch (error) {
          const code = (error as { code?: string }).code;
          if (code === "ENOENT" || code === "ENOTDIR") return null;
          throw error;
        }
      },
    });
}

test("AC7 through the adapter: a level the operator moved mid-turn survives the restore", async () => {
  // Without the `thinking_level_select` listener the router would restore the
  // pre-turn level over the operator's choice — the same guard as the model arm,
  // reached through the code Pi runs.
  const entry = await shippedEntry({ thinking: "medium", globalConfig: { default: { thinking: "low" } } });
  try {
    await entry.registered.get("unit-lane").handler("", entry.context());
    assert.deepEqual(entry.calls.setThinkingLevel, ["low"], "the route moved the level");

    entry.operatorSelectsThinking("xhigh");
    entry.handlers.get("agent_settled")(undefined, entry.context());
    await flush();

    assert.deepEqual(
      entry.calls.setThinkingLevel,
      ["low"],
      `nothing is written back over the operator's level, got ${JSON.stringify(entry.calls.setThinkingLevel)}`,
    );
  } finally {
    entry.cleanup();
  }
});

// --- fix #214, P4: the non-TUI pick fallback is bounded (AC8, PE-002) ---

/** A non-TUI context whose `select` records every dialog and answers from a queue. */
function nonTuiContext(answers: any[]) {
  const selects: any[] = [];
  return {
    selects,
    ctx: {
      mode: "non-tui",
      ui: {
        select: async (title: string, offered: string[]) => {
          selects.push({ title, options: [...offered] });
          if (answers.length === 0) throw new Error("no scripted answer left");
          return answers.shift();
        },
        input: async () => undefined,
        confirm: async () => false,
        notify: () => {},
        custom: async () => {
          throw new Error("the TUI path must not run outside a tui session");
        },
      },
    },
  };
}

// --- fix #214, F8: the TUI picker preselects the value in force (OB-3) ---

/**
 * A TUI context whose `custom` builds the picker the adapter hands it and drives
 * that component with the scripted keys, capturing both the built component and
 * what `done` received.
 */
function tuiContext(keys: any[]) {
  const captured: Record<string, any> = {};
  return {
    captured,
    ctx: {
      mode: "tui",
      ui: {
        select: async () => {
          throw new Error("the rich TUI path must not fall back to base.select");
        },
        input: async () => undefined,
        confirm: async () => false,
        notify: () => {},
        custom: async (factory: any, customOpts: any) => {
          captured.customOpts = customOpts;
          return new Promise((resolve) => {
            const component = factory(
              {},
              { bold: (text: string) => text, inverse: (text: string) => text, italic: (text: string) => text },
              {},
              (value: any) => {
                captured.result = value;
                resolve(value);
              },
            );
            captured.component = component;
            for (const key of keys) component.handleInput(key);
          });
        },
      },
    },
  };
}

test("the adapter TUI pick preselects the value in force", async () => {
  const options = ["model-01", "model-02", "model-03", "model-04"];
  const { ctx, captured } = tuiContext(["\r"]);

  const picked = await pickerOf(ctx)("Pick a model", options, { initial: "model-03" });

  assert.equal(picked, "model-03", "Enter accepts the preselected value, not the first option");
  assert.equal(captured.result, "model-03", "the adapter forwarded `initial` into the component");
});

test("the picker overlay reports blocked program status while it waits (issue #694)", async () => {
  const { ctx, captured } = tuiContext(["\r"]);

  await pickerOf(ctx)("Pick a model", ["model-01", "model-02"]);

  assert.equal(captured.customOpts?.overlay, true, "the picker is still an overlay");
  assert.deepEqual(
    captured.customOpts?.blocked,
    { kind: "question", message: "Pick a model" },
    "1.5.1 reports OSC 7501 blocked status for an overlay that names what it waits for",
  );
});

// Issue #752 S3: 1.6.1 taught `select()`, `confirm()` and `input()` to report the
// kind of blocked program status (OSC 7501) they wait for. The adapter is the one
// place the seam meets the host, so the kind crosses here or nowhere.
test("the dialog seam forwards the blocked kind the host renders (issue #752)", async () => {
  const calls: any[] = [];
  const ctx = {
    mode: "non-tui",
    ui: {
      select: async (...args: any[]) => {
        calls.push(["select", ...args]);
        return "a";
      },
      input: async (...args: any[]) => {
        calls.push(["input", ...args]);
        return "typed";
      },
      confirm: async (...args: any[]) => {
        calls.push(["confirm", ...args]);
        return true;
      },
      notify: () => {},
      custom: async () => {
        throw new Error("the dialog seam never reaches the picker overlay");
      },
    },
  };

  const ui = richUi(ctx as never);
  assert.equal(await ui.select("Pick one", ["a"], "question"), "a");
  assert.equal(await ui.input("Name", "slug", "question"), "typed");
  assert.equal(await ui.confirm("Write it?", "/fixture/path", "permission"), true);
  assert.deepEqual(
    calls,
    [
      ["select", "Pick one", ["a"], { blockedKind: "question" }],
      ["input", "Name", "slug", { blockedKind: "question" }],
      ["confirm", "Write it?", "/fixture/path", { blockedKind: "permission" }],
    ],
    "each dialog carries the kind its caller declared, as the host's own dialog options",
  );

  // A caller that declares nothing keeps the host default: no option object at
  // all, so an older host sees exactly the two-argument call it always saw.
  calls.length = 0;
  await ui.select("Pick one", ["a"]);
  assert.deepEqual(calls[0], ["select", "Pick one", ["a"], undefined], "an undeclared kind forwards no option object");
});

test("the adapter TUI pick keeps the first option when nothing is in force", async () => {
  const single = tuiContext(["\r"]);
  assert.equal(await pickerOf(single.ctx)("Pick a model", ["model-01", "model-02"]), "model-01");

  const unmatched = tuiContext(["\r"]);
  assert.equal(
    await pickerOf(unmatched.ctx)("Pick a model", ["model-01", "model-02"], { initial: "model-09" }),
    "model-01",
    "a stale value in force preselects nothing outside the offered list",
  );
});

test("the adapter TUI pick keeps its multiple return shape", async () => {
  const { ctx } = tuiContext(["\r"]);
  assert.deepEqual(await pickerOf(ctx)("Pick several", ["model-01", "model-02"], { multiple: true }), ["model-01"]);
});

test("the adapter non-TUI pick fallback pages long option lists before base.select", async () => {
  const options = Array.from({ length: 30 }, (_, i) => `model-${String(i + 1).padStart(2, "0")}`);
  const { ctx, selects } = nonTuiContext([PAGED_SELECT_NEXT, "model-25"]);

  const picked = await pickerOf(ctx)("Pick a model", options);

  assert.equal(picked, "model-25", "the picked value is returned");
  assert.equal(selects.length, 2, "the fallback paged instead of forwarding all 30 options");
  assert.ok(selects.every((call) => call.options.length <= SELECT_OPTION_LIMIT), "every base.select dialog is under the cap");
  assert.ok(selects[0].options.includes(PAGED_SELECT_NEXT), "page 1 offers the pager");
  assert.ok(!selects[0].options.includes("model-25"), "model-25 is beyond page 1");
  assert.ok(selects[1].options.includes("model-25"), "the pager reached page 2");
  assert.ok(selects[1].options.includes(PAGED_SELECT_PREV), "page 2 offers PREV");
});

test("the adapter non-TUI pick fallback keeps ≤ cap lists and the multiple return shape unchanged", async () => {
  const atCap = Array.from({ length: 24 }, (_, i) => `model-${String(i + 1).padStart(2, "0")}`);
  const single = nonTuiContext(["model-02"]);
  assert.equal(await pickerOf(single.ctx)("Pick a model", atCap), "model-02");
  assert.equal(single.selects.length, 1, "a ≤ cap list still opens one dialog");
  assert.deepEqual(single.selects[0].options, atCap, "the option order is unchanged");

  const overCap = Array.from({ length: 30 }, (_, i) => `model-${String(i + 1).padStart(2, "0")}`);
  const multiple = nonTuiContext([PAGED_SELECT_NEXT, "model-25"]);
  assert.deepEqual(
    await pickerOf(multiple.ctx)("Pick several", overCap, { multiple: true }),
    ["model-25"],
    "multiple still returns an array outside TUI",
  );
});

// --- AC7 (scope extension, pi 1.1.0): agent_settled.aborted handling ---

test("AC7 through the adapter: a settle with aborted=true does not restore the snapshot", async () => {
  // The adapter must forward the `aborted` flag from the event to `router.settle()`.
  const entry = await shippedEntry({ globalConfig: { default: { model: "openai/gpt-5.2", thinking: "high" }, onSettle: "restore" } });
  try {
    await entry.registered.get("unit-lane").handler("", entry.context());
    assert.equal(entry.calls.setModel.length, 1, "the turn applied a model");

    const beforeSettle = [...entry.calls.setModel];
    // Fire agent_settled with aborted: true (passing the event object that
    // pi 1.1.0 carries in the settled event).
    entry.handlers.get("agent_settled")({ aborted: true }, entry.context({ model: { provider: "openai", id: "gpt-5.2" } }));
    await flush();
    assert.deepEqual(entry.calls.setModel, beforeSettle, "no restore: the routed model stays");
    assert.deepEqual(entry.calls.setThinkingLevel, ["high"], "no restore: the routed level stays");
  } finally {
    entry.cleanup();
  }
});

test("AC7 through the adapter: dirty-worktree warning still fires on abort", async () => {
  // The abort path clears the turn but the dirty-worktree warning still runs
  // (an aborted run is exactly when half-applied edits can be left behind).
  // The adapter's agent_settled handler fires both router.settle and the warning,
  // so an abort does not suppress the warning.
  const entry = await shippedEntry({ globalConfig: { default: { model: "openai/gpt-5.2", thinking: "high" }, onSettle: "restore" } });
  try {
    // Seed a dirty git repo so readGitStatusBounded returns non-empty output.
    spawnSync("git", ["init"], { cwd: entry.cwd, stdio: "ignore" });
    writeFileSync(join(entry.cwd, "dirty.txt"), "uncommitted\n");

    await entry.registered.get("unit-lane").handler("", entry.context());

    // Fire agent_settled with aborted: true.
    entry.handlers.get("agent_settled")({ aborted: true }, entry.context({ model: { provider: "openai", id: "gpt-5.2" } }));
    await flush();
    // The latch is released on abort (router cleared pending)
    // The dirty-worktree warning fires regardless of abort — the adapter's handler
    // runs both router.settle and the warning as separate statements.
    assert.deepEqual(entry.calls.setModel.length, 1, "only the route's switch, no restore on abort");
    assert.ok(entry.calls.notify.some(([msg]) => msg.includes("dirty")),
      "the dirty-worktree warning fires on abort");
  } finally {
    entry.cleanup();
  }
});

/**
 * The Engram provisioning the `session_start` listener performs, driven through
 * the shipped entry: the two silences the end review found (F5, F6) live in the
 * adapter's inputs, not in the pure module, so only this harness can see them.
 *
 * Issue #531 added a second environment input — `ENGRAM_URL` decides whether
 * memory is served externally — so both Engram-relevant variables are pinned
 * per case. A green that depends on the operator's shell is the defect #529
 * repaired for a git identity; this is the same class of leak.
 */
function withEngramEnv({ path: withStubBinary = true, url = null, engramBin = null, emptyPath = false }: { path?: boolean; url?: string | null; engramBin?: string | null; emptyPath?: boolean } = {}, body: () => unknown) {
  const bin = withStubBinary ? mkdtempSync(join(tmpdir(), "paw-engram-bin-")) : null;
  const bare = emptyPath ? mkdtempSync(join(tmpdir(), "paw-engram-bare-path-")) : null;
  const saved = { PATH: process.env.PATH, ENGRAM_URL: process.env.ENGRAM_URL, ENGRAM_BIN: process.env.ENGRAM_BIN };
  try {
    if (bin !== null) {
      const stub = join(bin, withStubBinary === true ? "engram" : (withStubBinary as unknown as string));
      writeFileSync(stub, "#!/bin/sh\necho 'engram 0.0.0'\n");
      chmodSync(stub, 0o755);
      process.env.PATH = `${bin}:${saved.PATH}`;
    } else if (bare !== null) {
      // `path: false` only skips the stub; a host that has engram installed would
      // still resolve it, so the no-binary case needs a PATH of its own.
      process.env.PATH = bare;
    }
    if (url === null) delete process.env.ENGRAM_URL;
    else process.env.ENGRAM_URL = url;
    if (engramBin === null) delete process.env.ENGRAM_BIN;
    else process.env.ENGRAM_BIN = engramBin;
    return body();
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    if (bin !== null) rmSync(bin, { recursive: true, force: true });
    if (bare !== null) rmSync(bare, { recursive: true, force: true });
  }
}

test("F6 through the adapter: a project-scope mcp.json declaration is never shadowed", async () => {
  // Pi reads `<cwd>/.pi/mcp.json` for a trusted project and a project entry
  // replaces the same-named user entry. The guard read only the user file, so
  // this declaration was invisible: the package registered anyway and then
  // reported precedence over a file it had never opened.
  const entry = await shippedEntry({ globalConfig: { memory: { engram: true } } });
  try {
    mkdirSync(join(entry.cwd, ".pi"), { recursive: true });
    writeFileSync(join(entry.cwd, ".pi", "mcp.json"), JSON.stringify({ mcpServers: { engram: { command: "/elsewhere/engram" } } }));
    withEngramEnv({}, () => entry.handlers.get("session_start")({}, entry.context()));
    assert.deepEqual(entry.calls.registerMcpServer, [], "the operator's own declaration wins");
    assert.ok(
      entry.calls.notify.some(([message]) => /already declared/i.test(message)),
      `the refusal names what it refused to shadow: ${JSON.stringify(entry.calls.notify)}`,
    );
  } finally {
    entry.cleanup();
  }
});

test("F5 through the adapter: an unparsable config is a stated problem, never a silent opt-out", async () => {
  // The file exists and says `engram: true`, but it does not parse, so
  // `loadConfig` fails closed to the shipped default and reports the parse
  // failure. Issue #740 S6 narrowed that refusal to the parse boundary only: a
  // value that no longer validates is dropped silently, but a file that cannot
  // be read stays evidence and the operator is told which file it is.
  const entry = await shippedEntry({ globalConfig: { memory: { engram: true } } });
  try {
    writeFileSync(join(entry.agentDir, "pi-agentic-workflow.json"), '{"memory":{"engram":true},"default":');
    withEngramEnv({}, () => entry.handlers.get("session_start")({}, entry.context()));
    assert.deepEqual(entry.calls.registerMcpServer, [], "consent that cannot be read registers nothing");
    assert.ok(
      entry.calls.notify.some(([message]) => /config file is invalid/i.test(message)),
      `the operator is told the file is broken, not that they never asked: ${JSON.stringify(entry.calls.notify)}`,
    );
    assert.ok(
      !entry.calls.notify.some(([message]) => /to opt in/i.test(message)),
      "the opt-in instruction is not printed at someone who already opted in",
    );
  } finally {
    entry.cleanup();
  }
});

test("F6 through the adapter: an opted-in session with nothing declared does register", async () => {
  // The guard's two fixes must not disable the feature: with consent readable
  // and no declaration in either scope, the registration still happens and is
  // reported exactly.
  const entry = await shippedEntry({ globalConfig: { memory: { engram: true } } });
  try {
    withEngramEnv({}, () => entry.handlers.get("session_start")({}, entry.context()));
    assert.equal(entry.calls.registerMcpServer.length, 1, "consent is honoured");
    const [name, config] = entry.calls.registerMcpServer[0];
    assert.equal(name, "engram");
    assert.deepEqual(config.args, ["mcp", "--tools=agent"]);
    assert.ok(
      entry.calls.notify.some(([message]) => message.includes("registered MCP server")),
      JSON.stringify(entry.calls.notify),
    );
  } finally {
    entry.cleanup();
  }
});

test("issue #538 through the adapter: a healthy native install prints nothing at all", async () => {
  // The operator's own install is the normal case — gentle-engram provides the
  // mem_* tools over Engram's HTTP server, and the core binary resolves — so the
  // session owes the operator no line. This is the issue's own reproduction: the
  // advisory it printed here was read as "engram is not available" on every start.
  const entry = await shippedEntry({ globalConfig: { memory: { engram: true } } });
  try {
    writeFileSync(
      join(entry.agentDir, "settings.json"),
      JSON.stringify({ packages: ["npm:pi-clear", "npm:gentle-engram@latest"] }),
    );
    withEngramEnv({}, () => entry.handlers.get("session_start")({}, entry.context()));
    assert.deepEqual(entry.calls.registerMcpServer, [], "the native tools already exist; nothing is registered beside them");
    assert.deepEqual(
      entry.calls.notify.filter(([message]) => /Engram/u.test(message)),
      [],
      `a healthy opted-in install says nothing: ${JSON.stringify(entry.calls.notify)}`,
    );
  } finally {
    entry.cleanup();
  }
});

test("issue #538 through the adapter: a native install without its substrate is one error naming the failed resolution", async () => {
  // The second incident the issue records: gentle-engram installed, the core
  // binary off PATH and nobody pointing at another one — a genuinely broken
  // install. It must say which resolution failed and how to repair it, once.
  const entry = await shippedEntry({ globalConfig: { memory: { engram: true } } });
  try {
    writeFileSync(join(entry.agentDir, "settings.json"), JSON.stringify({ packages: ["npm:gentle-engram@latest"] }));
    withEngramEnv({ path: false, emptyPath: true }, () => entry.handlers.get("session_start")({}, entry.context()));
    assert.deepEqual(entry.calls.registerMcpServer, [], "nothing is written beside the native tools");
    const reported = entry.calls.notify.filter(([message]) => /Engram/u.test(message));
    assert.equal(reported.length, 1, `exactly one line about the broken install: ${JSON.stringify(entry.calls.notify)}`);
    assert.equal(reported[0][1], "error", `broken memory is an error: ${JSON.stringify(reported[0])}`);
    assert.match(reported[0][0], /ENGRAM_BIN is unset/u, reported[0][0]);
    assert.match(reported[0][0], /engram --version/u, reported[0][0]);
  } finally {
    entry.cleanup();
  }
});

test("issue #538 through the adapter: a session without the opt-in prints nothing", async () => {
  // The shipped default is `false`; an operator who does not want memory owes
  // the report nothing, and the opt-in guidance row is not a startup line.
  const entry = await shippedEntry({});
  try {
    withEngramEnv({}, () => entry.handlers.get("session_start")({}, entry.context()));
    assert.deepEqual(
      entry.calls.notify.filter(([message]) => /Engram|opt in/u.test(message)),
      [],
      JSON.stringify(entry.calls.notify),
    );
    assert.deepEqual(entry.calls.registerMcpServer, []);
  } finally {
    entry.cleanup();
  }
});

test("issue #531 through the adapter: a project-scope packages declaration is read only while trusted", async () => {
  // `pi install -l` writes `.pi/settings.json`, which Pi reads only after project
  // trust. Reading only the user file left the AC1 defect in place for exactly
  // that install, so the trust value has to move the outcome.
  const entry = await shippedEntry({ globalConfig: { memory: { engram: true } } });
  try {
    mkdirSync(join(entry.cwd, ".pi"), { recursive: true });
    writeFileSync(
      join(entry.cwd, ".pi", "settings.json"),
      JSON.stringify({ packages: ["npm:gentle-engram@latest"] }),
    );
    withEngramEnv({}, () => entry.handlers.get("session_start")({}, entry.context({ trusted: true })));
    assert.deepEqual(entry.calls.registerMcpServer, [], "a trusted project's native install suppresses the MCP path");
    assert.deepEqual(
      entry.calls.notify.filter(([message]) => /Engram/u.test(message)),
      [],
      "issue #538: a healthy native install is silent",
    );

    entry.calls.notify.length = 0;
    entry.calls.registerMcpServer.length = 0;
    withEngramEnv({}, () => entry.handlers.get("session_start")({}, entry.context({ trusted: false })));
    assert.equal(
      entry.calls.registerMcpServer.length,
      1,
      "an untrusted project loads no package, so the MCP path stays the only one available",
    );
    assert.ok(
      entry.calls.notify.some(([message, kind]) => kind === "info" && /registered MCP server/u.test(message)),
      `the write it made is read back: ${JSON.stringify(entry.calls.notify)}`,
    );
  } finally {
    entry.cleanup();
  }
});

test("issue #531 through the adapter: ENGRAM_URL is reported as a deliberate choice, not a missing binary", async () => {
  // The remote/external route is Engram's own documented configuration; the
  // package used to call it `binary-missing` and warn about it every session.
  const entry = await shippedEntry({ globalConfig: { memory: { engram: true } } });
  try {
    withEngramEnv({ path: false, url: "http://127.0.0.1:7437" }, () =>
      entry.handlers.get("session_start")({}, entry.context()),
    );
    assert.deepEqual(entry.calls.registerMcpServer, [], "stdio MCP cannot target a URL");
    const reported = entry.calls.notify.filter(([, kind]) => kind === "info");
    assert.equal(reported.length, 1, JSON.stringify(entry.calls.notify));
    assert.match(reported[0][0], /ENGRAM_URL/u, reported[0][0]);
    assert.ok(
      !entry.calls.notify.some(([message]) => /binary-missing|no "engram" core binary/u.test(message)),
      `a deliberate remote choice never surfaces as a missing binary: ${JSON.stringify(entry.calls.notify)}`,
    );
  } finally {
    entry.cleanup();
  }
});

test("issue #531 through the adapter: ENGRAM_BIN is the binary that gets registered", async () => {
  // The refusal names `ENGRAM_BIN`, so following it has to work end to end:
  // a binary reachable only through the override is registered by that path.
  const entry = await shippedEntry({ globalConfig: { memory: { engram: true } } });
  try {
    const bin = mkdtempSync(join(tmpdir(), "paw-engram-override-"));
    try {
      const stub = join(bin, "engram-custom");
      writeFileSync(stub, "#!/bin/sh\necho 'engram 0.0.0'\n");
      chmodSync(stub, 0o755);
      withEngramEnv({ path: false, engramBin: stub }, () =>
        entry.handlers.get("session_start")({}, entry.context()),
      );
      assert.equal(entry.calls.registerMcpServer.length, 1, JSON.stringify(entry.calls.notify));
      assert.equal(entry.calls.registerMcpServer[0][1].command, stub);
    } finally {
      rmSync(bin, { recursive: true, force: true });
    }
  } finally {
    entry.cleanup();
  }
});

test("issue #274 through the adapter: the shipped entry registers the deferred workflow tools", async () => {
  // The host names registerTool (pi >= 0.99 always does), so the envelope-emitting
  // scripts, the doc index (issue #719 S2), the generic runner door (issue
  // #555) and the leg-dispatch tool (issue #963) land as deferred tools in the
  // agentic-workflow namespace — never declared to the model. The seven runner
  // tools are read-only annotated; the dispatch tool is not (fold F2).
  const entry = await shippedEntry();
  try {
    assert.equal(entry.calls.registerTool.length, 8, "all eight tools register (issue #963 adds the leg-dispatch tool)");
    for (const tool of entry.calls.registerTool) {
      assert.equal(tool.exposure, "deferred", `${tool.name} is deferred`);
      assert.equal(tool.namespace.name, "agentic-workflow");
      // Fold F2: the dispatch tool emits a bridge event, runs a subagent and
      // appends the packet log — it is not read-only; the seven runner tools
      // carry the annotation. The pin narrows per-tool instead of relaxing:
      // neither tool is allowed to drift.
      if (tool.name === "agentic_workflow_dispatch_relay") {
        assert.notEqual(tool.annotations?.readOnlyHint, true, `${tool.name} is not read-only`);
      } else {
        assert.equal(tool.annotations.readOnlyHint, true, `${tool.name} is read-only`);
      }
      // Issue #678: pi calls `execute(toolCallId, params, signal, onUpdate, ctx)`.
      // Asserting the function existed was not enough — the registered object
      // was the Pi-free spec, whose two-argument `execute(params, cwd)` read the
      // toolCallId as its params, so five tools threw and the sixth sampled a
      // non-path cwd. The arity is the assertion that fails on that regression.
      assert.equal(tool.execute.length, 5, `${tool.name} is called the way pi calls a tool`);
    }
    assert.deepEqual(
      entry.calls.registerTool.map((tool) => tool.name).sort(),
      [
        "agentic_workflow_audit_pr_gate",
        "agentic_workflow_diff_guard",
        "agentic_workflow_dispatch_relay",
        "agentic_workflow_phase_lint",
        "agentic_workflow_run",
        "agentic_workflow_snapshot_verify",
        "agentic_workflow_status",
        "doc_search",
      ],
    );
  } finally {
    entry.cleanup();
  }
});

test("issue #690 through the adapter: a runner-door unit command writes the automatic sample both destinations receive", async () => {
  const entry = await shippedEntry({ projectConfig: { telemetry: { enabled: true } } });
  const before = process.env.AGENTIC_WORKFLOW_RUNNER;
  try {
    // The unit the command names, and a ledger whose grammar the sink can write
    // into: without the block the ledger refuses, which is what the degraded
    // report covers, not what this case is about.
    mkdirSync(join(entry.cwd, "docs", "fix", "690-telemetry-attr"), { recursive: true });
    writeFileSync(join(entry.cwd, "docs", "fix", "690-telemetry-attr", "SPEC.md"), "# fix/690-telemetry-attr\n");
    mkdirSync(join(entry.cwd, "docs", "workflow"), { recursive: true });
    writeFileSync(join(entry.cwd, "docs", "workflow", "TIER_COST.md"), ledgerText());

    // The crate is never spawned by a suite: `AGENTIC_WORKFLOW_RUNNER` is the
    // resolver's first candidate, so the door runs this stand-in instead.
    const fake = join(entry.cwd, "fake-runner.mjs");
    writeFileSync(fake, 'process.stdout.write("ran");\n');
    process.env.AGENTIC_WORKFLOW_RUNNER = `${process.execPath} ${fake}`;

    entry.handlers.get("session_start")(undefined, entry.context());
    const runner = entry.calls.registerTool.find((tool) => tool.name === "agentic_workflow_run");
    const ctx = entry.context();
    const signal = new AbortController().signal;
    const result = await runner.execute(
      "call-01HX",
      { subcommand: "execute-phase", args: ["690"] },
      signal,
      () => {},
      ctx,
    );
    assert.equal(result.structuredContent.exitCode, 0, "the stand-in runner answered");

    entry.handlers.get("turn_end")({ message: { usage: { totalTokens: 900 } } }, ctx);
    entry.handlers.get("agent_settled")(undefined, ctx);

    const jsonl = readFileSync(join(entry.cwd, ".pi", ".telemetry", "sessions.jsonl"), "utf8").trim().split("\n");
    assert.equal(jsonl.length, 1, "the JSONL destination received one automatic line — no reconstruction");
    const sample = JSON.parse(jsonl[0]);
    assert.equal(sample.unit, "690-telemetry-attr");
    assert.equal(sample.phase, "execute-phase");
    assert.equal(sample.tokens, 900);
    assert.match(sample.source, /^pi:session=/, "the producer prefix the ledger's session guard reads");

    const ledger = readFileSync(join(entry.cwd, "docs", "workflow", "TIER_COST.md"), "utf8");
    const row = ledger.trim().split("\n").at(-1);
    assert.match(row ?? "", /\| 690-telemetry-attr \|/, "the ledger received the same sample as a row");
    assert.match(row ?? "", /pi:session=/, "and the row carries the live producer's provenance");
  } finally {
    if (before === undefined) delete process.env.AGENTIC_WORKFLOW_RUNNER;
    else process.env.AGENTIC_WORKFLOW_RUNNER = before;
    delete process.env.AG_WF_PHASE;
    entry.cleanup();
  }
});

/** The published `tier-cost@2` row, so the ledger sink can write into a fresh fixture. */
const LEDGER_COLUMNS = [
  "unit", "phase", "version", "model", "changed_paths", "tokens", "turns",
  "input_tokens", "output_tokens", "cache_read_tokens", "cache_write_tokens", "reasoning_tokens",
  "model_ms", "tool_ms", "observed", "source",
];

function ledgerText() {
  const block = LEDGER_COLUMNS.map((column) => `${column} | \`x\` | what it holds`).join("\n");
  const header = `| ${LEDGER_COLUMNS.join(" | ")} |\n|${LEDGER_COLUMNS.map(() => "---").join("|")}|`;
  return `# Tier cost\n\n\`\`\`text\ntier-cost@2\ncolumn | shape | what it holds\n${block}\n\`\`\`\n\n## Samples\n\nOne row per measured session.\n\n${header}\n`;
}

// --- Issue #174: the State Flow episode lifecycle through the shipped adapter ---

/** The command list a session with `@llblab/pi-state-flow` installed could see. */
const STATE_FLOW_COMMANDS = [
  { name: "state-flow-active", source: "extension" },
  { name: "state-flow-passive", source: "extension" },
  { name: "state-flow-off", source: "extension" },
  { name: "state-flow-status", source: "extension" },
];

test("#174 through the adapter: an allowlisted enabled command opens and closes an episode with no manual commands", async () => {
  const entry = await shippedEntry({ globalConfig: { stateFlow: { enabled: true } }, commands: STATE_FLOW_COMMANDS });
  try {
    await entry.registered.get("execute-phase").handler("P1", entry.context());
    assert.deepEqual(
      entry.calls.sendUserMessage.map(([content, opts]) => [content, opts?.expandPromptTemplates === true]),
      [
        ["/state-flow-active", true],
        ["/skill:execute-phase P1", true],
      ],
      "the episode starts before the skill prompt, through extension-command dispatch",
    );
    // The command settles: the package-owned episode stops.
    entry.handlers.get("agent_settled")(undefined, entry.context());
    await flush();
    assert.deepEqual(
      entry.calls.sendUserMessage.map(([content]) => content),
      ["/state-flow-active", "/skill:execute-phase P1", "/state-flow-off"],
      "the episode stops on settle",
    );
  } finally {
    entry.cleanup();
  }
});

test("#174 through the adapter: the default config never sends a state-flow command", async () => {
  const entry = await shippedEntry({ commands: STATE_FLOW_COMMANDS });
  try {
    await entry.registered.get("execute-phase").handler("P1", entry.context());
    entry.handlers.get("agent_settled")(undefined, entry.context());
    await flush();
    assert.deepEqual(
      entry.calls.sendUserMessage.map(([content]) => content),
      ["/skill:execute-phase P1"],
      "opt-in means off: absent stateFlow config sends no episode commands",
    );
  } finally {
    entry.cleanup();
  }
});

test("#174 through the adapter: a non-allowlisted command never touches state-flow", async () => {
  const entry = await shippedEntry({ globalConfig: { stateFlow: { enabled: true } }, commands: STATE_FLOW_COMMANDS });
  try {
    await entry.registered.get("review-change").handler("", entry.context());
    entry.handlers.get("agent_settled")(undefined, entry.context());
    await flush();
    assert.deepEqual(
      entry.calls.sendUserMessage.map(([content]) => content),
      ["/skill:review-change"],
      "design/review surfaces stay history-preserving under the default allowlist",
    );
  } finally {
    entry.cleanup();
  }
});

test("#174 through the adapter: a missing backend with noop warns once and the command still runs", async () => {
  const entry = await shippedEntry({ globalConfig: { stateFlow: { enabled: true } } });
  try {
    await entry.registered.get("execute-phase").handler("P1", entry.context());
    await entry.registered.get("execute-phase").handler("P2", entry.context());
    const warnings = entry.calls.notify.filter(([message, kind]) => kind === "warning" && /stateFlow|state-mode/u.test(message));
    assert.equal(warnings.length, 1, `exactly one warning: ${JSON.stringify(entry.calls.notify)}`);
    assert.match(warnings[0][0], /pi-state-flow/u);
    assert.deepEqual(
      entry.calls.sendUserMessage.map(([content]) => content),
      ["/skill:execute-phase P1", "/skill:execute-phase P2"],
      "the commands still run without state-mode",
    );
  } finally {
    entry.cleanup();
  }
});

test("#174 through the adapter: an aborted settle still clears the package-owned episode", async () => {
  const entry = await shippedEntry({ globalConfig: { stateFlow: { enabled: true } }, commands: STATE_FLOW_COMMANDS });
  try {
    await entry.registered.get("fold-findings").handler("", entry.context());
    entry.handlers.get("agent_settled")({ aborted: true }, entry.context());
    await flush();
    assert.deepEqual(
      entry.calls.sendUserMessage.map(([content]) => content),
      ["/state-flow-active", "/skill:fold-findings", "/state-flow-off"],
      "an aborted run leaves no episode behind",
    );
  } finally {
    entry.cleanup();
  }
});

test("#915 through the adapter: session_start reports a broken config before any command runs", async () => {
  // The field failure the issue records: the file was hand-edited after the
  // scaffold, and the operator learned it from a mid-triage crash. The listener
  // now reads the config once and announces the break — naming the file and the
  // parse offset — before any routed command can be reached.
  const entry = await shippedEntry({});
  try {
    mkdirSync(join(entry.cwd, ".pi"), { recursive: true });
    const broken = join(entry.cwd, ".pi", "pi-agentic-workflow.json");
    writeFileSync(broken, '{\n  "onSettle": "restore"\n');

    withEngramEnv({}, () => entry.handlers.get("session_start")({}, entry.context()));

    const reported = entry.calls.notify.filter(([message]) => /configuration is invalid/u.test(message));
    assert.equal(reported.length, 1, `one config-health report: ${JSON.stringify(entry.calls.notify)}`);
    assert.equal(reported[0][1], "error");
    assert.ok(reported[0][0].includes(broken), reported[0][0]);
    assert.match(reported[0][0], /line 3:1/u);
  } finally {
    entry.cleanup();
  }
});

test("#915 through the adapter: a clean session start says nothing about config health", async () => {
  const entry = await shippedEntry({ projectConfig: { onSettle: "restore" } });
  try {
    withEngramEnv({}, () => entry.handlers.get("session_start")({}, entry.context()));
    assert.deepEqual(
      entry.calls.notify.filter(([message]) => /configuration is invalid/u.test(message)),
      [],
      "nothing to report, nothing reported",
    );
  } finally {
    entry.cleanup();
  }
});
