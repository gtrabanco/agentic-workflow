// alias-coverage.test.ts — AC3 (SPEC S1, S2, S3, D-P9) + the P2 carry-in
//
// Three contracts: every bundled public skill gets exactly one command named
// after its own frontmatter `name:`; composed internals get none; and
// `agentic-workflow-settings` exists. The last group closes the loop the config
// schema cannot: a route whose command name does not exist must be reported, not
// silently ignored.

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { readCatalogue, readSkillMeta } from "@gtrabanco/pi-core/routing/catalogue";
import { createExtension } from "../dist/extension/factory.js";
import { ADVANCE_COMMAND, AW_INDEX_COMMAND, DRAFT_COMMAND, FLOW_COMMAND, SETTINGS_COMMAND, SETTINGS_COMMAND_ALIAS } from "@gtrabanco/pi-core/routing/types";
import { createRouter } from "@gtrabanco/pi-core/routing/dispatch";
import { configFor, modelRef } from "./helpers/session.ts";
import { listSkills, parseSkillFrontmatter } from "../scripts/bundle-skills.ts";

const PKG_DIR = resolve(fileURLToPath(new URL(".", import.meta.url)), "..");
const repoSkills = resolve(PKG_DIR, "..", "..", "skills");
const bundleSkills = join(PKG_DIR, "skills");

const skillFile = (name: string, { invocable = true, description }: { invocable?: boolean; description?: string } = {}) =>
  `---\nname: ${name}\n${description ? `description: ${description}\n` : ""}user-invocable: ${invocable ? "true" : "false"}\n---\n\nRun ${name}.\n`;

/** Collect what a registrar was asked to register. */
function recorder() {
  const registered = new Map<string, any>();
  return {
    registered,
    registrar: {
      registerCommand: (name: string, options: any) => registered.set(name, options),
    },
  };
}

function extensionOver(skillsDir: string, { config = configFor({} as never) }: { config?: any } = {}) {
  const { registered, registrar } = recorder();
  const calls = { send: [] as string[], notify: [] as string[] };
  const state = { model: modelRef("anthropic/claude-sonnet-4-5"), thinking: "medium", idle: true, trusted: true };
  const surface = () => ({
    sendUserMessage: (content: string) => calls.send.push(content),
    setModel: async (model: { provider: string; id: string }) => {
      state.model = model;
      return true;
    },
    getThinkingLevel: () => state.thinking,
    setThinkingLevel: (level: string) => {
      state.thinking = level;
    },
  });
  const noopContext = {
    cwd: "/fixture/repo",
    model: state.model,
    isIdle: () => state.idle,
    isProjectTrusted: () => state.trusted,
    notify: (message: string) => calls.notify.push(message),
    find: () => undefined,
    hasConfiguredAuth: () => false,
    ui: { notify: () => {} },
    availableModels: [],
  };
  const handle = createExtension({
    registrar,
    surface,
    skillsDir,
    agentDir: "/fixture/agent",
    hint: { pending: () => false, acknowledge: () => true },
    loadConfig: () => ({ ok: true, config, problems: [], pathProtectionDegradations: [] }),
    settings: ({ ctx }: { ctx: { notify: (m: string) => void } }) => ctx.notify("settings"),
  } as never);
  return { ...handle, registered, calls, noopContext };
}

test("AC3: every bundled user-invocable skill registers one command, named after its frontmatter name", () => {
  const source = listSkills(repoSkills);
  const expected: string[] = source.filter((skill: any) => skill.userInvocable).map((skill: any) => skill.name).sort();
  const catalogue = readCatalogue(bundleSkills);
  const names = catalogue.commands.map((command: any) => command.name).sort();

  assert.ok(expected.length >= 13, `the real bundle should expose a dozen-plus commands, got ${expected.length}`);
  assert.deepEqual(names, expected);
  assert.equal(new Set(names).size, names.length, "no command name is claimed twice");
});

test("AC3: `agentic-workflow-settings` is registered alongside the skill aliases", () => {
  const root = mkdtempSync(join(tmpdir(), "paw-alias-"));
  try {
    const skillsDir = join(root, "skills");
    mkdirSync(join(skillsDir, "synthetic"), { recursive: true });
    writeFileSync(join(skillsDir, "synthetic", "SKILL.md"), skillFile("synthetic", { description: "Synthetic fixture skill" }));

    const { registered } = extensionOver(skillsDir);
    assert.deepEqual([...registered.keys()], ["synthetic", ADVANCE_COMMAND, AW_INDEX_COMMAND, FLOW_COMMAND, DRAFT_COMMAND, SETTINGS_COMMAND, SETTINGS_COMMAND_ALIAS]);
    assert.equal((registered.get("synthetic") as Record<string, any>).description, "Synthetic fixture skill");
    assert.equal(typeof registered.get(SETTINGS_COMMAND).handler, "function");
    assert.equal(typeof registered.get(SETTINGS_COMMAND_ALIAS).handler, "function");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("AC6/OB-5: the /aw-settings alias opens the same settings handler with no separate route key", async () => {
  const root = mkdtempSync(join(tmpdir(), "paw-alias-settings-"));
  try {
    const skillsDir = join(root, "skills");
    mkdirSync(join(skillsDir, "synthetic"), { recursive: true });
    writeFileSync(join(skillsDir, "synthetic", "SKILL.md"), skillFile("synthetic", { description: "Synthetic fixture skill" }));

    const { registered, calls, noopContext } = extensionOver(skillsDir);
    assert.equal((registered.get(SETTINGS_COMMAND) as Record<string, any>).description, "Show and configure per-command model routing");
    assert.equal((registered.get(SETTINGS_COMMAND_ALIAS) as Record<string, any>).description, (registered.get(SETTINGS_COMMAND) as Record<string, any>).description, "the alias keeps the same description");
    // Registered-command count: exactly the skill command, the four native
    // commands (advance, aw-index, and issue #669's flow + draft) and the two
    // console names (issue #443 S5).
    assert.equal([...registered.keys()].length, 7, "synthetic + advance + aw-index + flow + draft + settings command + aw-settings alias");

    // The alias handler opens the same console: it invokes the shared settings
    // handler, so no separate route key or config surface is introduced.
    await (registered.get(SETTINGS_COMMAND_ALIAS) as Record<string, any>).handler("", noopContext);
    assert.deepEqual(calls.notify, ["settings"], "the alias invoked the shared settings handler exactly once");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("AC3 / D-P9: composed internal skills are bundled but never callable", () => {
  const internals: string[] = listSkills(repoSkills).filter((skill: any) => !skill.userInvocable).map((skill: any) => skill.name);
  assert.ok(internals.length > 0, "the real bundle does contain composed internals");

  const catalogue = readCatalogue(bundleSkills);
  const names: string[] = catalogue.commands.map((command: any) => command.name);
  for (const internal of internals) {
    assert.ok(!names.includes(internal), `${internal} is user-invocable: false and must not get a command`);
  }
});

test("AC3: a command dispatches the skill NAME Pi expands on, not its directory", () => {
  const root = mkdtempSync(join(tmpdir(), "paw-alias-skillname-"));
  try {
    const skillsDir = join(root, "skills");
    // Directory name deliberately differs from the frontmatter name.
    mkdirSync(join(skillsDir, "review-pack"), { recursive: true });
    writeFileSync(join(skillsDir, "review-pack", "SKILL.md"), skillFile("review-code"));

    const { registered, calls, noopContext } = extensionOver(skillsDir);
    (registered.get("review-code") as Record<string, any>).handler("", noopContext);
    // Pi resolves `/skill:<x>` against the loaded skill's `name:`
    // (`core/agent-session.js` `_expandSkillCommand`:
    //  `skills.find((s) => s.name === skillName)`) and returns the text
    // UNEXPANDED when nothing matches — so `/skill:review-pack` would reach the
    // model as literal text the moment a skill's directory and name diverge.
    // The catalogue keeps the directory separately; it is never the wire value.
    assert.deepEqual(calls.send, ["/skill:review-code"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("AC3: catalogue problems are reported once, on the first command of the session", () => {
  const root = mkdtempSync(join(tmpdir(), "paw-alias-issues-"));
  try {
    const skillsDir = join(root, "skills");
    mkdirSync(join(skillsDir, "alpha"), { recursive: true });
    writeFileSync(join(skillsDir, "alpha", "SKILL.md"), skillFile("alpha"));
    mkdirSync(join(skillsDir, "beta"), { recursive: true });
    writeFileSync(join(skillsDir, "beta", "SKILL.md"), skillFile("alpha"));
    mkdirSync(join(skillsDir, "no-file"), { recursive: true });

    const { registered, calls, noopContext } = extensionOver(skillsDir);
    assert.deepEqual([...registered.keys()], ["alpha", ADVANCE_COMMAND, AW_INDEX_COMMAND, FLOW_COMMAND, DRAFT_COMMAND, SETTINGS_COMMAND, SETTINGS_COMMAND_ALIAS]);
    assert.equal(calls.notify.length, 0, "nothing is reported before a command runs");

    (registered.get("alpha") as Record<string, any>).handler("", noopContext);
    (registered.get("alpha") as Record<string, any>).handler("", noopContext);
    const reports = calls.notify.filter((message: string) => message.includes("skills/"));
    assert.equal(reports.length, 2, `both packaging problems, once each: ${JSON.stringify(reports)}`);
    assert.match(reports[0], /no-file[\s\S]*no readable SKILL.md|alpha[\s\S]*already claimed/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("P2 carry-in: a configured route whose command does not exist is reported, not silently ignored", async () => {
  const router = createRouter({
    surface: () => ({
      sendUserMessage: () => {},
      setModel: async () => true,
      getThinkingLevel: () => "medium",
      setThinkingLevel: () => {},
    }),
    loadConfig: () => ({
      ok: true,
      problems: [],
      config: configFor({ commands: { "unit-lan": { model: "openai/gpt-5.2" } } } as never),
    }),
    hint: { pending: () => false, acknowledge: () => true },
    settingsCommand: SETTINGS_COMMAND,
    knownCommands: new Set(["unit-lane", SETTINGS_COMMAND]),
  } as never);

  const notes: string[] = [];
  const ctx = {
    cwd: "/fixture/repo",
    model: modelRef("anthropic/claude-sonnet-4-5"),
    isIdle: () => true,
    isProjectTrusted: () => true,
    notify: (message: string) => notes.push(message),
    find: (provider: string, id: string) => ({ provider, id }),
    hasConfiguredAuth: () => true,
    ui: { notify: () => {} },
    availableModels: [],
  };

  await router.dispatch({ name: "unit-lane", skill: "unit-lane" }, "", ctx as never);
  const typo = notes.find((message) => message.includes("match no command"));
  assert.ok(typo, `expected a typo report in ${JSON.stringify(notes)}`);
  assert.match(typo, /unit-lan/u);
  assert.match(typo, /agentic-workflow-settings/u);

  notes.length = 0;
  await router.dispatch({ name: "unit-lane", skill: "unit-lane" }, "", ctx as never);
  assert.deepEqual(notes, [], "the report is once per session, not once per command");
});

test("the runtime scanner agrees with the bundler on every real skill", () => {
  const dirs = readdirSync(repoSkills, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  let checked = 0;
  for (const dir of dirs) {
    let text: string | null = null;
    try {
      text = readFileSync(join(repoSkills, dir, "SKILL.md"), "utf8");
    } catch {
      continue;
    }
    checked += 1;
    const bundler = parseSkillFrontmatter(text);
    const runtime = readSkillMeta(text, dir);
    assert.equal(runtime.userInvocable, bundler.userInvocable, `${dir}: user-invocable verdict drifted between bundler and catalogue`);
    assert.equal(runtime.name, bundler.name ?? dir, `${dir}: command-name verdict drifted between bundler and catalogue`);
  }
  assert.equal(checked, dirs.length, "every skill directory in the source tree has a SKILL.md");
});

// The most faithful form of AC3: hand the compiled entry — the file Pi actually
// loads — a session double and check what it registers. Type-level compatibility
// with `ExtensionAPI` is enforced by `tsc`; this is the runtime half.

test("AC3: the entry's session_shutdown handler returns a promise, so the host awaits the seam report", async () => {
  const root = mkdtempSync(join(tmpdir(), "paw-shutdown-"));
  const previousAgentDir = process.env.PI_CODING_AGENT_DIR;
  process.env.PI_CODING_AGENT_DIR = join(root, "agent");
  try {
    const { default: extension } = await import("../dist/extension/index.js");
    const { registrar } = recorder();
    const handlers = new Map<string, any>();
    const pi = {
      registerCommand: (name: string, options: any) => registrar.registerCommand(name, options),
      sendUserMessage: () => {},
      setModel: async () => true,
      getThinkingLevel: () => "medium",
      setThinkingLevel: () => {},
      on: (type: string, handler: any) => handlers.set(type, handler),
    };
    extension(pi as never);
    const shutdown = handlers.get("session_shutdown");
    assert.equal(typeof shutdown, "function", "the entry must subscribe to session_shutdown");
    // Pi awaits every handler of this event before teardown completes
    // (`emitSessionShutdownEvent` -> `await emit`, then `dispose()`); a handler
    // that returns undefined lets the process exit before the seam reports.
    const returned = (shutdown as unknown as (event: any, ctx: any) => Promise<unknown> | undefined)(
      { type: "session_shutdown", reason: "quit" },
      { cwd: root, isProjectTrusted: () => false, ui: { notify: () => {} } },
    );
    assert.ok(returned && typeof returned.then === "function", "session_shutdown must return the seam's promise");
    await returned;
  } finally {
    if (previousAgentDir === undefined) delete process.env.PI_CODING_AGENT_DIR;
    else process.env.PI_CODING_AGENT_DIR = previousAgentDir;
    rmSync(root, { recursive: true, force: true });
  }
});

test("AC3: the shipped entry registers the full alias set against a Pi-shaped API", async () => {
  const root = mkdtempSync(join(tmpdir(), "paw-entry-"));
  const previousAgentDir = process.env.PI_CODING_AGENT_DIR;
  process.env.PI_CODING_AGENT_DIR = join(root, "agent");
  try {
    const { default: extension } = await import("../dist/extension/index.js");
    const { registered, registrar } = recorder();
    const surfaceCalls: any[] = [];

    const pi = {
      registerCommand: (name: string, options: any) => registrar.registerCommand(name, options),
      sendUserMessage: (content: any, options: any) => surfaceCalls.push(["sendUserMessage", content, options]),
      setModel: async (model: any) => surfaceCalls.push(["setModel", model]) || true,
      getThinkingLevel: () => "medium",
      setThinkingLevel: (level: any) => surfaceCalls.push(["setThinkingLevel", level]),
      on: (type: any, handler: any) => surfaceCalls.push(["on", type, typeof handler]),
    };

    extension(pi as never);

    const expected = readCatalogue(bundleSkills).commands.map((command: any) => command.name).sort();
    const names = [...registered.keys()]
      .filter((name: string) => name !== SETTINGS_COMMAND && name !== SETTINGS_COMMAND_ALIAS && name !== ADVANCE_COMMAND && name !== AW_INDEX_COMMAND && name !== FLOW_COMMAND && name !== DRAFT_COMMAND)
      .sort();
    assert.deepEqual(names, expected);
    assert.ok(registered.has(SETTINGS_COMMAND), "the settings command comes from the entry too");
    assert.ok(registered.has(SETTINGS_COMMAND_ALIAS), "the /aw-settings alias is registered from the entry too");
    // `session_start` is the Serena readiness nudge's first chance (feature 67
    // AC9); the gate latches, so the command path never repeats it.
    assert.deepEqual(
      surfaceCalls.filter(([call]: any[]) => call === "on").map(([, type]: any[]) => type).sort(),
      // feature 66 P4: session_start carries the ask-first Engram provisioning,
      // which registers on the session rather than at load so an older host
      // degrades instead of throwing.
      // issue #413: session_shutdown/tool_result carry the seam-hooks wiring's
      // session:end and post:commit seams; tool_call carries pre:commit/pre:push.
      // issue #913: turn_start refreshes the worktree session stamp, so a
      // concurrent push's worktree audit sees this session as alive.
      ["agent_settled", "model_select", "session_shutdown", "session_start", "thinking_level_select", "tool_call", "tool_result", "turn_start"],
      "the entry subscribes to the lifecycle events routing, the receipt/hygiene guards, the Serena nudge, the Engram provisioning and the seam-hooks dispatcher depend on",
    );

    // Running a real alias through the real entry must reach Pi's dispatcher.
    const ctx = {
      cwd: root,
      model: { provider: "anthropic", id: "claude-sonnet-4-5" },
      isIdle: () => true,
      isProjectTrusted: () => true,
      ui: { notify: () => {} },
      modelRegistry: { find: () => undefined, hasConfiguredAuth: () => false, getAll: () => [] },
    };
    await (registered.get("unit-lane") as Record<string, any>).handler("--next", ctx);
    const sent = surfaceCalls.find(([call, arg]: any[]) => call === "sendUserMessage" && arg === "/skill:unit-lane --next");
    assert.ok(sent, `the entry dispatched to Pi: ${JSON.stringify(surfaceCalls)}`);
    assert.equal(sent[2].expandPromptTemplates, true);
  } finally {
    if (previousAgentDir === undefined) delete process.env.PI_CODING_AGENT_DIR;
    else process.env.PI_CODING_AGENT_DIR = previousAgentDir;
    rmSync(root, { recursive: true, force: true });
  }
});

/** The commands the README documents: one row per command name, duplicates collapsed. */
const documentedCommands = (file: string) => {
  const text = readFileSync(new URL(file, import.meta.url), "utf8");
  // /log-session is legitimately listed twice (catalogue row + code-door row);
  // the surface is the set of names, so duplicates collapse before the compare.
  return [...new Set([...text.matchAll(/^\| `(\/[^`]+)` /gmu)].map(([, name]) => String(name).slice(1)))].sort();
};

/** One `/` command per prompt template the package ships (issue #890 S2). */
export const promptTemplateCommands = (dir: string = join(PKG_DIR, "prompts")) =>
  readdirSync(dir).filter((name: string) => name.endsWith(".md")).map((name: string) => `/${name.slice(0, -3)}`).sort();

test("AC15: the README command table is the catalogue", () => {
  const catalogue = readCatalogue(bundleSkills).commands.map((command: any) => command.name).sort();
  // The four native code doors are documented in the README beside the catalogue
  // (issue #443 correction batch, 2026-11-09) and are not catalogue entries — the
  // pin keeps asserting the exact documented surface — catalogue plus doors
  // plus the prompt templates below, nothing invented (an expansion of the
  // pin, never a relaxation).
  const doors = [ADVANCE_COMMAND, AW_INDEX_COMMAND, FLOW_COMMAND, DRAFT_COMMAND].sort();
  // Issue #890 adds the third documented surface: the two prompt templates the
  // manifest ships are `/` commands in every installing session, so they join
  // the exact set instead of being exempt from it. The README set is stored
  // slash-less because the catalogue and the doors are, so the templates come
  // through the same reader.
  const templates = promptTemplateCommands().map((name) => name.slice(1));

  assert.deepEqual(
    documentedCommands("../README.md"),
    [...catalogue, ...doors, ...templates].sort(),
    "README.md lists exactly the commands that exist — every catalogue command, the native code doors and the prompt templates",
  );
});

test("AC15: an undocumented prompt template fails the pin", () => {
  // The pin's meaning is "the README shows what ships", so a template the README
  // omits must be reported rather than tolerated — otherwise the extension above
  // would be a relaxation wearing an expansion's clothes.
  const root = mkdtempSync(join(tmpdir(), "prompt-pin-"));
  try {
    writeFileSync(join(root, "aw-apply.md"), "---\ndescription: x\n---\n");
    writeFileSync(join(root, "undocumented.md"), "---\ndescription: x\n---\n");
    const shipped = promptTemplateCommands(root);
    assert.deepEqual(shipped, ["/aw-apply", "/undocumented"]);
    const documented = documentedCommands("../README.md");
    assert.deepEqual(
      shipped.filter((name) => !documented.includes(name.slice(1))),
      ["/undocumented"],
      "a shipped template with no README row is the defect the pin exists for",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("AC15: the troubleshooting table quotes messages the code actually emits", () => {
  // A docs table that paraphrases an error is worse than none: the operator
  // searches for a string that never appears. Each row's quoted message is
  // therefore checked against the source that builds it.
  const emitters = ["../../pi-core/src/routing/dispatch.ts", "../src/settings/console.ts"]
    .map((file) => readFileSync(new URL(file, import.meta.url), "utf8"))
    .join("\n");

  for (const file of ["../README.md"]) {
    const text = readFileSync(new URL(file, import.meta.url), "utf8");
    // Only the troubleshooting section: the command table is pinned elsewhere.
    const heading = /^(?:## Troubleshooting|## Diagnóstico)$/mu.exec(text);
    assert.ok(heading, `${file} has a troubleshooting section`);
    const rest = text.slice(heading.index + heading[0].length);
    const section = rest.slice(0, /^## /m.test(rest.slice(2)) ? rest.search(/^## /m) + 2 : rest.length);
    const rows = [...section.matchAll(/^\| `([^`]+)`(?: … `([^`]+)`)? \|/gmu)];
    assert.ok(rows.length >= 6, `${file} documents more than a handful of failure messages`);
    for (const [, first, second] of rows) {
      for (const fragment of [first, second].filter(Boolean)) {
        assert.ok(emitters.includes(fragment), `${file} quotes "${fragment}", which no code emits`);
      }
    }
  }
});

// --- F8 fold: the two scanners disagreed about a skill that never declares
// `user-invocable`. AGENTS.md is explicit — the key is REQUIRED to appear in the
// menu — so absence means internal, which is what the bundler already did and
// what the runtime scanner did not.

test("AC2/AC3: a skill that omits `user-invocable` is internal to both scanners", () => {
  const text = "---\nname: quiet-helper\ndescription: Says nothing about invocability.\n---\n\nBody.\n";
  const runtime = readSkillMeta(text, "quiet-helper");
  const bundler = parseSkillFrontmatter(text);

  assert.equal(runtime.userInvocable, false, "absence is not consent to a public command");
  assert.equal(bundler.userInvocable, false);
  assert.equal(runtime.userInvocable, bundler.userInvocable, "one rule, stated twice identically");

  const root = mkdtempSync(join(tmpdir(), "paw-alias-undeclared-"));
  try {
    const skillsDir = join(root, "skills");
    mkdirSync(join(skillsDir, "quiet-helper"), { recursive: true });
    writeFileSync(join(skillsDir, "quiet-helper", "SKILL.md"), text);
    const { registered } = extensionOver(skillsDir);
    assert.equal(registered.has("quiet-helper"), false, "an undeclared skill gets no command");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("AC3: a duplicated name is reported, and the second skill is not a callable shadow", () => {
  // M-AB: the report alone is not the fix — if the duplicate still reached the
  // registrar it would silently take over the command for whoever registered last.
  // `commands` is what the factory registers from, so that is where the exclusion
  // must be pinned.
  const root = mkdtempSync(join(tmpdir(), "paw-alias-duplicate-"));
  try {
    const skillsDir = join(root, "skills");
    for (const dir of ["alpha", "beta"]) {
      mkdirSync(join(skillsDir, dir), { recursive: true });
      writeFileSync(join(skillsDir, dir, "SKILL.md"), skillFile("alpha"));
    }
    const { commands, issues } = readCatalogue(skillsDir);
    assert.deepEqual(commands.map((command: any) => command.skill), ["alpha"], "only the first owner is callable");
    assert.ok(issues.some((issue: any) => issue.dir === "beta" && /already claimed by alpha/u.test(issue.message)),
      `the clash is on the record: ${JSON.stringify(issues)}`);

    const { registered } = extensionOver(skillsDir);
    (registered.get("alpha") as Record<string, any>).handler("", { cwd: "/", isIdle: () => true, isProjectTrusted: () => true, notify: () => {} });
    // Two skills cannot share a command: `beta` must not appear anywhere callable.
    assert.equal([...registered.keys()].filter((name: string) => name === "alpha").length, 1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("AC2/AC3: both scanners stop reading at the closing frontmatter fence", () => {
  // M-AC: a body line that looks like frontmatter must not override the metadata —
  // a skill whose prose contains `user-invocable: false` must not lose its command.
  const tricky =
    "---\nname: alpha\nuser-invocable: true\n---\n\nname: beta\nuser-invocable: false\ndescription: prose, not metadata.\n";
  const runtime = readSkillMeta(tricky, "alpha");
  const bundler = parseSkillFrontmatter(tricky);
  assert.equal(runtime.name, "alpha", "the body's `name:` line was not metadata");
  assert.equal(runtime.userInvocable, true, "the body's `user-invocable: false` was not metadata");
  assert.equal(bundler.name, "alpha");
  assert.equal(bundler.userInvocable, true);
});

test("AC2/AC3: a non-`true` `user-invocable` value is not consent either", () => {
  // The F8 mutant's other arm: the key present with `yes`/`TRUE` must not count.
  // Absence is pinned elsewhere; this pins the value comparison.
  const text = "---\nname: eager-helper\nuser-invocable: yes\n---\n\nBody.\n";
  assert.equal(readSkillMeta(text, "eager-helper").userInvocable, false, "only `true` grants a command");
  assert.equal(parseSkillFrontmatter(text).userInvocable, false, "the bundler agrees");

  const root = mkdtempSync(join(tmpdir(), "paw-alias-nontrue-"));
  try {
    const skillsDir = join(root, "skills");
    mkdirSync(join(skillsDir, "eager-helper"), { recursive: true });
    writeFileSync(join(skillsDir, "eager-helper", "SKILL.md"), text);
    const { registered } = extensionOver(skillsDir);
    assert.equal(registered.has("eager-helper"), false, "`yes` gets no command");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
