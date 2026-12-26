// default-inherit.test.ts — AC6 (SPEC S6, D-P6)
//
// Zero-config is the normal path: no files on disk resolve to the shipped
// `inherit` route, and an empty override list is `inherit`, not an error. The
// dispatch half of AC6 (a routed command running without any `setModel` call)
// is asserted in `test/dispatch-refusals.test.mjs` once the command surface
// exists in P3.

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { loadConfig, configFilePaths } from "@gtrabanco/pi-core/config/load";
import { effectiveRoute } from "@gtrabanco/pi-core/config/merge";
import { DEFAULT_CONFIG, DEFAULT_ROUTE } from "@gtrabanco/pi-core/config/defaults";
import { SHIPPED_PATH_POLICY } from "@gtrabanco/pi-core/config/path-policy";
import { SETTINGS_COMMAND } from "@gtrabanco/pi-core/routing/types";
import { createSession } from "./helpers/session.ts";

const agentDir = "/fixture/agent";
const cwd = "/fixture/repo";
const paths = configFilePaths(agentDir, cwd);

/** Loader over an in-memory filesystem; a path that is absent reads as null. */
const readFrom = (map: Record<string, string>) => (path: string): string | null => (path in map ? map[path] : null);

test("AC6: no config files anywhere resolve to the shipped inherit default", () => {
  const result = loadConfig({ agentDir, cwd, projectTrusted: true, readFile: readFrom({}) });

  assert.equal(result.ok, true);
  assert.deepEqual(result.problems, []);
  assert.deepEqual(result.config, DEFAULT_CONFIG);
  assert.deepEqual(effectiveRoute(result.config, "design-feature"), { model: "inherit", thinking: "inherit" });
});

test("AC6: the shipped default is inherit/inherit with the fail-closed fallback and the keep-on-settle policy", () => {
  assert.deepEqual(DEFAULT_ROUTE, { model: "inherit", thinking: "inherit" });
  assert.deepEqual(DEFAULT_CONFIG, {
    default: { model: "inherit", thinking: "inherit" },
    commands: {},
    onUnavailableRoute: "stop",
    onSettle: "keep",
    // Feature 60 added the resolved path-protection policy to the effective
    // config; the shipped floor with no override and no degradation.
    pathProtection: { ...SHIPPED_PATH_POLICY, degradations: [] },
    // Issue #514 — the approved identity ships undeclared and unenforced, so an
    // install that never configures one is never blocked; the agent guard asks.
    gitIdentity: { enforce: "off", approved: {}, agentGuard: { mode: "ask", allow: [] } },
    // Feature 63 — model profiles: recommended built-in profiles, empty
    // named profiles, empty order, and default demotion policy.
    recommendedModels: true,
    profiles: {},
    profileOrder: [],
    profileFallback: { applyTo: "flow", resume: "continue", retryAfterSeconds: 86400, onCreditLimit: "fall-to-next", persist: true },
    // Feature 66 — the memory substrate is ask-first: nothing is provisioned
    // until the operator opts in.
    memory: { engram: false },
    // Issue #383, owner re-decision 2026-11-17: the sample is local and
    // anonymized (no prompt text, no model output, no diff, no file content),
    // so the shipped shape measures by default — "enabled": false opts out.
    // Issue #855 adds the two empty postures and the first-enable fill: no stat
    // disabled, no external writer declared, and an empty ledger fills itself.
    telemetry: {
      enabled: true,
      jsonFile: ".pi/.telemetry/sessions.jsonl",
      disabledStats: [],
      writer: null,
      autoReconstruct: true,
    },
    // Issue #394 / #427: the journal writer is opt-in as well — off, and no
    // publisher named, so a fresh install writes nothing at either switch.
    logSession: { enabled: false, publisher: null },
    // #427: tool-safety guard switches and the token ceiling.
    guard: { default: "ask", gitIdentity: "ask", toolChoice: "ask", receipt: "ask", planLedger: "ask" },
    // Feature 62: the conductor knobs are always resolved from the base file.
    advance: {
      iterationsCap: 12,
      sensitivePaths: [],
      securityPaths: [],
      runLogPath: ".agentic-workflow/advance-run.log",
    },
    // Issue #201: no shipped pass entries — the resolver owns the fail-closed
    // chain, so an unconfigured install resolves every pass to the documented
    // floor (cheap tier, else inline) rather than a compiled-in model.
    passes: {},
    // Issue #260: no shipped subagent resource limits — the resource layer owns
    // the self-detected envelope (conservative defaults), so a fresh install
    // runs automatic, never compiled-in caps.
    subagents: {},
    // Issue #174: the State Flow episode lifecycle is opt-in — off, the
    // two-command allowlist, and a missing backend degrades to a warning.
    stateFlow: {
      enabled: false,
      backend: "pi-state-flow",
      commands: ["execute-phase", "fold-findings"],
      stopOn: "command_settled",
      onBackendMissing: "noop",
    },
    // Issue #610: the shell-tool-choice carrier ships on — the convention is
    // enforced unless an operator opts out, and node stays the documented
    // fallback for the forms `node --test` and the root suite's leg.
    toolChoice: { enabled: true, mode: "block" },
    // Issue #632: the model-aware phase-batching policy ships OFF — the
    // companion preset's recommendation is opt-in until the tier-cost corpus
    // shows a measured saving at equal PASS parity.
    phaseBatching: { enabled: false },
    // Issue #654: the project's own guards ship enabled with nothing declared —
    // declaring a guard IS the opt-in, so an empty section does nothing and a
    // declared one needs no second flag.
    guardPlugins: { enabled: true, guards: {} },
    // Feature 63 — declared keys: zero-config declares nothing.
    declared: { default: { model: false, thinking: false }, commands: {} },
  });
});

test("AC6: an empty commands map is inherit, not an error", () => {
  const result = loadConfig({
    agentDir,
    cwd,
    projectTrusted: true,
    readFile: readFrom({ [paths.global]: '{"commands":{}}' }),
  });

  assert.equal(result.ok, true);
  assert.deepEqual(result.problems, []);
  assert.deepEqual(effectiveRoute(result.config, "execute-phase"), DEFAULT_ROUTE);
});

test("AC6: an explicit inherit route is honoured", () => {
  const result = loadConfig({
    agentDir,
    cwd,
    projectTrusted: true,
    readFile: readFrom({ [paths.project]: '{"commands":{"plan-feature":{"model":"inherit","thinking":"inherit"}}}' }),
  });

  assert.equal(result.ok, true);
  assert.deepEqual(effectiveRoute(result.config, "plan-feature"), DEFAULT_ROUTE);
});

test("AC6: a global-only file applies to every command the project never mentions", () => {
  const result = loadConfig({
    agentDir,
    cwd,
    projectTrusted: true,
    readFile: readFrom({
      [paths.global]:
        '{"default":{"model":"openai/gpt-5.2","thinking":"medium"},"commands":{"plan-feature":{"model":"anthropic/claude-opus-4-5"}}}',
    }),
  });

  assert.equal(result.ok, true);
  assert.deepEqual(effectiveRoute(result.config, "plan-feature"), { model: "anthropic/claude-opus-4-5", thinking: "medium" });
  assert.deepEqual(effectiveRoute(result.config, "review-change"), { model: "openai/gpt-5.2", thinking: "medium" });
});

test("AC6: a blank file behaves like an absent file", () => {
  for (const blank of ["", "   ", "\n"]) {
    const result = loadConfig({ agentDir, cwd, projectTrusted: true, readFile: readFrom({ [paths.global]: blank }) });
    assert.equal(result.ok, true, `blank input ${JSON.stringify(blank)} must not fail the loader`);
    assert.deepEqual(result.config, DEFAULT_CONFIG);
  }
});

test("AC6: the loader reads the two documented files, and real absence is zero-config", () => {
  const root = mkdtempSync(join(tmpdir(), "paw-zero-config-"));
  try {
    assert.deepEqual(configFilePaths("/x/agent", "/y/repo"), {
      global: join("/x/agent", "pi-agentic-workflow.json5"),
      project: join("/y/repo", ".pi", "pi-agentic-workflow.json5"),
      globalBase: join("/x/agent", "agentic-workflow.json5"),
      projectBase: join("/y/repo", ".pi", "agentic-workflow.json5"),
    });

    // No injected reader: the loader's own filesystem read must report the
    // zero-config state instead of failing on missing files.
    const result = loadConfig({ agentDir: join(root, "agent"), cwd: join(root, "repo"), projectTrusted: true });
    assert.equal(result.ok, true);
    assert.deepEqual(result.problems, []);
    assert.deepEqual(result.config, DEFAULT_CONFIG);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("AC6: a real global file on disk is picked up without an injected reader", () => {
  const root = mkdtempSync(join(tmpdir(), "paw-global-file-"));
  try {
    mkdirSync(join(root, "agent"), { recursive: true });
    writeFileSync(
      join(root, "agent", "pi-agentic-workflow.json"),
      '{"commands":{"design-feature":{"model":"openai/gpt-5.2","thinking":"low"}}}',
    );

    const result = loadConfig({ agentDir: join(root, "agent"), cwd: root, projectTrusted: true });
    assert.equal(result.ok, true);
    assert.deepEqual(effectiveRoute(result.config, "design-feature"), { model: "openai/gpt-5.2", thinking: "low" });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// The dispatch leg of AC6: with nothing configured, running a command must not
// touch the session at all. The resolution half lives above; this is the part
// that needed the dispatcher, which is why it was sequenced into P3.

function zeroConfigRouter(root: string) {
  const session = createSession({
    loadConfig: () => loadConfig({ agentDir: join(root, "agent"), cwd: join(root, "repo"), projectTrusted: true }),
    knownCommands: ["plan-feature", SETTINGS_COMMAND],
  });
  return session;
}

test("AC6: a zero-config dispatch never calls setModel or setThinkingLevel", async () => {
  const root = mkdtempSync(join(tmpdir(), "paw-zero-dispatch-"));
  try {
    const session = zeroConfigRouter(root);
    const outcome = await session.dispatch({ name: "plan-feature", skill: "plan-feature" }, "27-pi-agentic-workflow");

    assert.equal(outcome.status, "dispatched");
    assert.equal(outcome.routed, false, "nothing was routed, so nothing can be restored");
    assert.deepEqual(session.log.setModel, []);
    assert.deepEqual(session.log.setThinkingLevel, []);
    assert.deepEqual(session.log.sendUserMessage.map((entry: { content: string }) => entry.content), [
      "/skill:plan-feature 27-pi-agentic-workflow",
    ]);

    // Settling an unrouted turn changes nothing either.
    await session.settle();
    assert.deepEqual(session.log.setModel, []);
    assert.deepEqual(session.log.setThinkingLevel, []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("AC6: the shipped default really does come from the loader, not from a test fixture", () => {
  assert.deepEqual(effectiveRoute(DEFAULT_CONFIG, "plan-feature"), DEFAULT_ROUTE);
});
