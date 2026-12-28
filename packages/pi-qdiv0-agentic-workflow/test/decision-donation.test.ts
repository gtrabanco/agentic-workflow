// test-obligation: protects=packages/pi-qdiv0-agentic-workflow/src/decision-profile.ts,packages/pi-qdiv0-agentic-workflow/src/extension.ts obligations=contract,failure-path,convention
// decision-donation.test.ts — the Clef 2 decision-provider donation (issue
// #1124 S4) against the #444 decision substrate's donation seam
// (`packages/pi-core/src/config/decision-profiles.ts`).
//
// The donation is data only: `{ base_url, model, auth_env_var }` where the auth
// field is an env-var NAME, never key material. Registering it is the whole
// delivery — the substrate's consumer (#1138) reads the registry; the switch
// posture (shadow, never `on`) is the consumer's, and nothing here activates
// anything without the owner's credential.

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  clearDecisionProfiles,
  findDecisionProfile,
  getDecisionProfiles,
  registerDecisionProfile,
} from "@gtrabanco/pi-core/config/decision-profiles";
import extension from "../dist/extension.js";
import {
  QDIV0_DECISION_PROFILE,
  QDIV0_DECISION_SWITCH_DEFAULTS,
  registerQdiv0DecisionProfile,
} from "../dist/decision-profile.js";

test("AC5: the donation is the #444 decision-provider entry — a URL, a model id and an env-var NAME", () => {
  assert.equal(QDIV0_DECISION_PROFILE.base_url, "https://api.qdiv0.com/v1");
  assert.equal(QDIV0_DECISION_PROFILE.model, "public:clef-2");
  assert.equal(QDIV0_DECISION_PROFILE.auth_env_var, "QDIV0_API_KEY");
  assert.match(QDIV0_DECISION_PROFILE.auth_env_var, /^[A-Z][A-Z0-9_]*$/u, "the auth field is a NAME, never key material");
  assert.ok(!JSON.stringify(QDIV0_DECISION_PROFILE).includes("sk-"), "no credential-shaped value enters the donation");
});

test("AC5: registration lands in the registry under the qdiv0 provider and the seam accepts the shape", () => {
  try {
    clearDecisionProfiles();
    registerQdiv0DecisionProfile();
    const entry = findDecisionProfile("qdiv0");
    assert.deepEqual(entry, QDIV0_DECISION_PROFILE);
    assert.deepEqual(getDecisionProfiles().map((row) => row.provider), ["qdiv0"]);
  } finally {
    clearDecisionProfiles();
  }
});

test("AC5: the consumer switches default to shadow, never to on", () => {
  assert.equal(QDIV0_DECISION_SWITCH_DEFAULTS.mode, "shadow");
  assert.notEqual(QDIV0_DECISION_SWITCH_DEFAULTS.mode, "on");
  assert.equal(QDIV0_DECISION_SWITCH_DEFAULTS.enabled, false, "nothing is enabled without the owner's config");
});

test("AC5: importing the extension registers the donation — nothing activates without the owner's credential", () => {
  try {
    clearDecisionProfiles();
    extension({} as never);
    const entry = findDecisionProfile("qdiv0");
    assert.ok(entry, "the donation is registered at load");
    assert.equal(entry?.auth_env_var, "QDIV0_API_KEY");
    // the donation carries no value for the credential: the name resolves nothing
    assert.equal(entry?.auth_env_var, "QDIV0_API_KEY");
    assert.ok(!Object.values(entry ?? {}).some((value) => typeof value === "string" && value.length > 60), "no credential value rides the entry");
  } finally {
    clearDecisionProfiles();
  }
});

test("AC5: an unusable donation is refused loudly at registration, never half-registered", () => {
  try {
    clearDecisionProfiles();
    assert.throws(
      () =>
        registerDecisionProfile({
          provider: "qdiv0",
          profile: { base_url: "https://api.qdiv0.com/v1", model: "public:clef-2", auth_env_var: "not a name!" },
        } as never),
      /auth_env_var must be an env-var NAME/,
    );
    assert.equal(findDecisionProfile("qdiv0"), undefined, "a refused profile never enters the registry");
  } finally {
    clearDecisionProfiles();
  }
});

test("AC5: re-registration is idempotent — a second load keeps exactly one qdiv0 entry", () => {
  try {
    clearDecisionProfiles();
    registerQdiv0DecisionProfile();
    registerQdiv0DecisionProfile();
    assert.equal(getDecisionProfiles().filter((row) => row.provider === "qdiv0").length, 1);
  } finally {
    clearDecisionProfiles();
  }
});

// ── the donation's apply step (unit 1138, P3) ────────────────────────────────
//
// The companion calls `applyDecisionDefaultOn` right after its registration so
// the env trio reaches `signal run`'s provider resolution when operator config
// is absent and `QDIV0_API_KEY` is present. The detail line is said once per
// process; a withhold leaves the process surface untouched.

import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  applyQdiv0DecisionDefault,
  DECISION_DIRECT_ENV as QDIV0_DECISION_ENV,
  resetDecisionDefaultReports,
} from "../dist/extension.js";

/** The declared trio the donation travels as (D2 — AGENTIC_WORKFLOW_SIGNAL_*). */
const DONATED_TRIO = QDIV0_DECISION_ENV;

test("P3: the donation env trio names are the declared AGENTIC_WORKFLOW_SIGNAL_* family", () => {
  assert.equal(DONATED_TRIO.baseUrl, "AGENTIC_WORKFLOW_SIGNAL_BASE_URL");
  assert.equal(DONATED_TRIO.model, "AGENTIC_WORKFLOW_SIGNAL_MODEL");
  assert.equal(DONATED_TRIO.apiKey, "AGENTIC_WORKFLOW_SIGNAL_API_KEY");
});

test("P3: applying the donation exports the trio when the credential is present and no operator block exists", () => {
  const agentDir = mkdtempSync(join(tmpdir(), "qdiv0-agent-"));
  const cwd = mkdtempSync(join(tmpdir(), "qdiv0-cwd-"));
  const target: Record<string, string | undefined> = {};
  const lines: string[] = [];
  try {
    resetDecisionDefaultReports();
    const result = applyQdiv0DecisionDefault({
      agentDir,
      cwd,
      env: { QDIV0_API_KEY: "qdiv0-key" },
      processEnv: target,
      report: (line) => lines.push(line),
    });
    assert.equal(result.applied, true);
    assert.equal(target[DONATED_TRIO.apiKey], "qdiv0-key");
    assert.equal(target[DONATED_TRIO.baseUrl], QDIV0_DECISION_PROFILE.base_url);
    assert.equal(target[DONATED_TRIO.model], QDIV0_DECISION_PROFILE.model);
    assert.equal(lines.length, 1, "one operator-facing detail line");
    assert.match(lines[0], /qdiv0/u);
  } finally {
    rmSync(agentDir, { recursive: true, force: true });
    rmSync(cwd, { recursive: true, force: true });
  }
});

test("P3: an absent credential withholds the donation and writes nothing (fail-closed)", () => {
  const agentDir = mkdtempSync(join(tmpdir(), "qdiv0-agent-"));
  const cwd = mkdtempSync(join(tmpdir(), "qdiv0-cwd-"));
  const target: Record<string, string | undefined> = { UNRELATED: "keep" };
  const lines: string[] = [];
  try {
    resetDecisionDefaultReports();
    const result = applyQdiv0DecisionDefault({
      agentDir,
      cwd,
      env: {},
      processEnv: target,
      report: (line) => lines.push(line),
    });
    assert.equal(result.applied, false);
    assert.equal(result.plan.reason, "no-credential");
    assert.deepEqual(target, { UNRELATED: "keep" }, "an absent credential leaves the process surface untouched");
    assert.equal(lines.length, 0, "a withhold is silent");
  } finally {
    rmSync(agentDir, { recursive: true, force: true });
    rmSync(cwd, { recursive: true, force: true });
  }
});

test("P3: an operator-configured decisions.provider block withholds the donation (operator config wins)", () => {
  const agentDir = mkdtempSync(join(tmpdir(), "qdiv0-agent-"));
  const cwd = mkdtempSync(join(tmpdir(), "qdiv0-cwd-"));
  writeFileSync(join(agentDir, "agentic-workflow.json"), JSON.stringify({
    version: 1,
    decisions: { provider: { base_url: "https://operator.example.test/v1", model: "operator-1", auth_env_var: "OPERATOR_KEY" } },
  }));
  const target: Record<string, string | undefined> = {};
  const lines: string[] = [];
  try {
    resetDecisionDefaultReports();
    const result = applyQdiv0DecisionDefault({
      agentDir,
      cwd,
      env: { QDIV0_API_KEY: "qdiv0-key" },
      processEnv: target,
      report: (line) => lines.push(line),
    });
    assert.equal(result.applied, false);
    assert.equal(result.plan.reason, "explicit-provider-block");
    assert.deepEqual(target, {}, "operator config outranks the donation — nothing is written");
    assert.equal(lines.length, 0);
  } finally {
    rmSync(agentDir, { recursive: true, force: true });
    rmSync(cwd, { recursive: true, force: true });
  }
});

test("P3: the detail line is said once per process, not once per load", () => {
  const agentDir = mkdtempSync(join(tmpdir(), "qdiv0-agent-"));
  const cwd = mkdtempSync(join(tmpdir(), "qdiv0-cwd-"));
  const target: Record<string, string | undefined> = {};
  const lines: string[] = [];
  try {
    resetDecisionDefaultReports();
    resetSelfExportedDecision();
    const deps = { agentDir, cwd, env: { QDIV0_API_KEY: "qdiv0-key" }, processEnv: target, report: (line: string) => lines.push(line) };
    applyQdiv0DecisionDefault(deps);
    applyQdiv0DecisionDefault(deps);
    assert.equal(lines.length, 1, "the second load reaches the same decision and stays quiet");
  } finally {
    rmSync(agentDir, { recursive: true, force: true });
    rmSync(cwd, { recursive: true, force: true });
  }
});

/** Reset the pi-core self-exported trio state so one row is independent of the last. */
import { resetDecisionSelfExported } from "@gtrabanco/pi-core/config/decision-materialization";
function resetSelfExportedDecision(): void {
  resetDecisionSelfExported();
}
