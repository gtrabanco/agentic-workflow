// test-obligation: protects=packages/pi-core/src/config/decision-materialization.ts obligations=contract,failure-path,boundary
/**
 * decision-materialization.test.ts — the decision-profile donation's
 * materialization pair (unit 1138, P1).
 *
 * The embed analog (embed-profile.ts) ships the profile to the crate over the
 * env channel; this pair does the same for a decision profile: the declared
 * env vocabulary `AGENTIC_WORKFLOW_SIGNAL_{BASE_URL,MODEL,API_KEY}`, a
 * withhold ladder (operator config > operator environment > absent credential),
 * and a withdrawal rule so a trio this resolver wrote never shadows a config
 * the operator writes later in the same session.
 *
 * The fixture provider is deliberately fake — pi-core must name no vendor.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  DECISION_DIRECT_ENV,
  DECISION_DEFAULT_ON_REASONS,
  applyDecisionDefaultOn,
  planDecisionDefaultOn,
  resetDecisionSelfExported,
} from "@gtrabanco/pi-core/config/decision-materialization";
import type { DecisionProfile } from "@gtrabanco/pi-core/config/decision-profiles";

const PROVIDER = "acme";

const FIXTURE: DecisionProfile = {
  base_url: "https://decision.example.test/v1",
  model: "acme-decision-1",
  auth_env_var: "ACME_DECISION_KEY",
};

const entry = { provider: PROVIDER, profile: FIXTURE };

/** A throwaway agent dir + cwd carrying no config files. */
function dirs() {
  const agentDir = mkdtempSync(join(tmpdir(), "decision-mat-agent-"));
  const cwd = mkdtempSync(join(tmpdir(), "decision-mat-cwd-"));
  return { agentDir, cwd, cleanup: () => { rmSync(agentDir, { recursive: true, force: true }); rmSync(cwd, { recursive: true, force: true }); } };
}

/** Write a merged config file the loader reads (global scope, base stem). */
function writeConfig(agentDir: string, body: string) {
  writeFileSync(join(agentDir, "agentic-workflow.json"), body);
}

const noConfig = (): string | null => null;

test("vocabulary: DECISION_DIRECT_ENV declares the three AGENTIC_WORKFLOW_SIGNAL_* names once", () => {
  assert.deepEqual({ ...DECISION_DIRECT_ENV }, {
    baseUrl: "AGENTIC_WORKFLOW_SIGNAL_BASE_URL",
    model: "AGENTIC_WORKFLOW_SIGNAL_MODEL",
    apiKey: "AGENTIC_WORKFLOW_SIGNAL_API_KEY",
  });
  assert.ok(Object.isFrozen(DECISION_DIRECT_ENV), "the names are a frozen contract");
});

test("vocabulary: the withhold reason set is closed and carries the three rungs", () => {
  assert.deepEqual([...DECISION_DEFAULT_ON_REASONS].sort(), ["default-on", "explicit-provider-block", "no-credential", "operator-environment", "unreadable-config"]);
});

test("plan: no operator config, credential present — the trio is injected with the profile's values", () => {
  const { agentDir, cwd, cleanup } = dirs();
  try {
    const plan = planDecisionDefaultOn({
      entry,
      agentDir,
      cwd,
      env: { ACME_DECISION_KEY: "  sk-test  " },
      processEnv: {},
      readFile: noConfig,
    });
    assert.equal(plan.inject, true);
    assert.equal(plan.reason, "default-on");
    assert.deepEqual(plan.env, {
      AGENTIC_WORKFLOW_SIGNAL_BASE_URL: FIXTURE.base_url,
      AGENTIC_WORKFLOW_SIGNAL_MODEL: FIXTURE.model,
      AGENTIC_WORKFLOW_SIGNAL_API_KEY: "sk-test",
    });
    assert.ok(plan.detail !== null && /acme/u.test(plan.detail), "one operator-facing detail line names the provider");
    assert.match(plan.detail ?? "", /https:\/\/decision\.example\.test\/v1/u, "the detail names the endpoint");
  } finally {
    cleanup();
  }
});

test("withhold: absent credential — nothing is injected and the reason is no-credential", () => {
  const { agentDir, cwd, cleanup } = dirs();
  try {
    for (const env of [{}, { ACME_DECISION_KEY: "" }, { ACME_DECISION_KEY: "   " }]) {
      const plan = planDecisionDefaultOn({ entry, agentDir, cwd, env, processEnv: {}, readFile: noConfig });
      assert.equal(plan.inject, false);
      assert.equal(plan.reason, "no-credential");
      assert.deepEqual(plan.env, {}, "a withheld plan injects no variable");
      assert.equal(plan.detail, null);
    }
  } finally {
    cleanup();
  }
});

test("withhold: an operator-configured decisions.provider block outranks the donation (explicit-provider-block)", () => {
  const { agentDir, cwd, cleanup } = dirs();
  try {
    writeConfig(agentDir, JSON.stringify({
      version: 1,
      decisions: { provider: { base_url: "https://operator.example.test/v1", model: "operator-1", auth_env_var: "OPERATOR_KEY" } },
    }));
    const plan = planDecisionDefaultOn({
      entry,
      agentDir,
      cwd,
      env: { ACME_DECISION_KEY: "sk-test" },
      processEnv: {},
    });
    assert.equal(plan.inject, false);
    assert.equal(plan.reason, "explicit-provider-block");
    assert.deepEqual(plan.env, {}, "an operator block writes nothing");
    assert.equal(plan.detail, null);
  } finally {
    cleanup();
  }
});

test("withhold: a decisions block with a null provider does not withhold (null is not configured)", () => {
  const { agentDir, cwd, cleanup } = dirs();
  try {
    writeConfig(agentDir, JSON.stringify({ version: 1, decisions: { provider: null } }));
    const plan = planDecisionDefaultOn({ entry, agentDir, cwd, env: { ACME_DECISION_KEY: "sk-test" }, processEnv: {} });
    assert.equal(plan.inject, true, "provider:null is the shipped default — the donation applies");
    assert.equal(plan.reason, "default-on");
  } finally {
    cleanup();
  }
});

test("withhold: an operator export of the trio outranks the donation (operator-environment), and a self-exported one does not", () => {
  const { agentDir, cwd, cleanup } = dirs();
  try {
    const operatorEnv = { AGENTIC_WORKFLOW_SIGNAL_BASE_URL: "https://mine.example.test/v1" };
    const plan = planDecisionDefaultOn({
      entry,
      agentDir,
      cwd,
      env: { ACME_DECISION_KEY: "sk-test" },
      processEnv: operatorEnv,
      readFile: noConfig,
    });
    assert.equal(plan.inject, false);
    assert.equal(plan.reason, "operator-environment", "a hand-written trio is the operator's choice and outranks the donation");

    resetDecisionSelfExported();
    const target: Record<string, string | undefined> = {};
    const applied = applyDecisionDefaultOn({
      entry,
      agentDir,
      cwd,
      env: { ACME_DECISION_KEY: "sk-test" },
      processEnv: target,
      readFile: noConfig,
    });
    assert.equal(applied.applied, true);
    const second = planDecisionDefaultOn({
      entry,
      agentDir,
      cwd,
      env: { ACME_DECISION_KEY: "sk-test" },
      processEnv: target,
      readFile: noConfig,
    });
    assert.equal(second.inject, true, "a trio this resolver wrote is withdrawn before the next decision");
    assert.equal(second.reason, "default-on");
  } finally {
    cleanup();
  }
});

test("withhold: an unreadable operator config withholds with unreadable-config, never a throw", () => {
  const { agentDir, cwd, cleanup } = dirs();
  try {
    const readFile = (path: string): string | null => {
      const error = new Error("permission denied") as NodeJS.ErrnoException;
      error.code = "EACCES";
      throw error;
    };
    const plan = planDecisionDefaultOn({
      entry,
      agentDir,
      cwd,
      env: { ACME_DECISION_KEY: "sk-test" },
      processEnv: {},
      readFile,
    });
    assert.equal(plan.inject, false);
    assert.equal(plan.reason, "unreadable-config");
    assert.equal(plan.detail, null);
  } finally {
    cleanup();
  }
});

test("apply: the trio lands in processEnv and a second apply withdraws it first (idempotent by withdrawal)", () => {
  resetDecisionSelfExported();
  const { agentDir, cwd, cleanup } = dirs();
  try {
    const target: Record<string, string | undefined> = {};
    const first = applyDecisionDefaultOn({ entry, agentDir, cwd, env: { ACME_DECISION_KEY: "sk-test" }, processEnv: target, readFile: noConfig });
    assert.equal(first.applied, true);
    assert.equal(first.abstained, false);
    assert.equal(target.AGENTIC_WORKFLOW_SIGNAL_API_KEY, "sk-test");
    assert.equal(target.AGENTIC_WORKFLOW_SIGNAL_BASE_URL, FIXTURE.base_url);

    // An operator config written later wins inside the same session: the
    // withdrawal detaches the trio this resolver wrote before planning.
    writeConfig(agentDir, JSON.stringify({
      version: 1,
      decisions: { provider: { base_url: "https://operator.example.test/v1", model: "operator-1", auth_env_var: "OPERATOR_KEY" } },
    }));
    const second = applyDecisionDefaultOn({ entry, agentDir, cwd, env: { ACME_DECISION_KEY: "sk-test" }, processEnv: target, readFile: noConfig });
    assert.equal(second.applied, false);
    assert.equal(second.abstained, true);
    assert.equal(second.plan.reason, "explicit-provider-block");
    assert.equal(target.AGENTIC_WORKFLOW_SIGNAL_API_KEY, undefined, "the self-exported trio was withdrawn");
    assert.equal(target.AGENTIC_WORKFLOW_SIGNAL_BASE_URL, undefined);
    assert.equal(target.AGENTIC_WORKFLOW_SIGNAL_MODEL, undefined);
  } finally {
    cleanup();
  }
});

test("apply: an operator value the resolver never wrote is left untouched", () => {
  resetDecisionSelfExported();
  const { agentDir, cwd, cleanup } = dirs();
  try {
    const target: Record<string, string | undefined> = { AGENTIC_WORKFLOW_SIGNAL_API_KEY: "operator-key" };
    const result = applyDecisionDefaultOn({ entry, agentDir, cwd, env: { ACME_DECISION_KEY: "sk-test" }, processEnv: target, readFile: noConfig });
    assert.equal(result.applied, false, "the operator's own export withholds the donation");
    assert.equal(result.plan.reason, "operator-environment");
    assert.equal(target.AGENTIC_WORKFLOW_SIGNAL_API_KEY, "operator-key", "a value this resolver never wrote is never deleted");
  } finally {
    cleanup();
  }
});

test("apply: no credential leaves the process surface exactly as found", () => {
  resetDecisionSelfExported();
  const { agentDir, cwd, cleanup } = dirs();
  try {
    const target: Record<string, string | undefined> = { UNRELATED: "keep" };
    const result = applyDecisionDefaultOn({ entry, agentDir, cwd, env: {}, processEnv: target, readFile: noConfig });
    assert.equal(result.applied, false);
    assert.deepEqual(target, { UNRELATED: "keep" });
  } finally {
    cleanup();
  }
});
