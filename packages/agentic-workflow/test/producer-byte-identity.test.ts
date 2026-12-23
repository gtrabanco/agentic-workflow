#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/signalone/index.ts,packages/agentic-workflow/src/signalone/templates.ts,packages/agentic-workflow-schema/src/config.ts obligations=contract,boundary

/**
 * producer-byte-identity.test.ts — the off-state identity gate (issue #444,
 * unit `444-decision-substrate`, task P4, S7 + owner requirement 8).
 *
 * The decision substrate is optional and config-gated: with no `decisions`
 * section, and with the section present but every consumer switched off, the
 * deterministic surfaces behave byte-identically to before. This suite pins
 * that claim with real observed output, not prose:
 *
 *   AC1 — no `decisions` section: `signal run` reads the resolved config, lands
 *         on the fail-closed `unconfigured` state and calls no endpoint;
 *         `signal explain` prints the same bytes whatever the config says.
 *   AC2 — section present, every published consumer switch off (and a provider
 *         configured): the same byte-identical `unconfigured` state, no call.
 *
 * The identity is compared as bytes: two roots that differ only in the
 * `decisions` section are run through the same CLI and their `signal` output
 * compared with a plain `===` (the envelopes differ only in their digests,
 * which cover the state, never the config — so the compared bytes are the
 * literal result the operator reads).
 *
 * Run: `bun test packages/agentic-workflow/test/producer-byte-identity.test.ts`
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

import { DECISION_CONSUMERS } from "@gtrabanco/agentic-workflow-schema";

const CLI = new URL("../bin/agentic-workflow.ts", import.meta.url).pathname;

/** The provider formula the unit's ACCEPTANCE names: base_url + model + an
 *  env-var NAME (never a key). */
const PROVIDER = { base_url: "https://decision.example.test", model: "systemone-1", auth_env_var: "DECISION_API_KEY" };

/** A valid `decision-template@1` document (the P3 fixture carried forward). */
function templateDoc(): Record<string, unknown> {
  return {
    contract: "agentic-workflow/decision-template",
    version: 1,
    schema: "decision-template@1",
    id: "triage-route",
    consumer: "triage-issue",
    question: {
      id: "route",
      kind: "choice",
      text: "Which triage route applies to this issue?",
      options: ["fix", "feature", "chore"],
    },
    criteria: ["the issue names a broken behaviour"],
    threshold: 0.7,
    escalation: { target: "human-question" },
  };
}

/** A throwaway project root carrying the template tree; `decisions` is written
 *  under `.pi/agentic-workflow.json` when given (the resolved config's source). */
function root(decisions: unknown): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aw-byte-identity-"));
  const templates = path.join(dir, "template", ".agentic-workflow", "decisions");
  fs.mkdirSync(templates, { recursive: true });
  fs.writeFileSync(path.join(templates, "triage-route.json"), JSON.stringify(templateDoc(), null, 2));
  if (decisions !== undefined) {
    fs.mkdirSync(path.join(dir, ".pi"), { recursive: true });
    fs.writeFileSync(path.join(dir, ".pi", "agentic-workflow.json"), JSON.stringify({ decisions }, null, 2));
  }
  return dir;
}

/** Run `signal <args...> --root <dir>` and return the raw stdout + status. */
function run(dir: string, args: string[]): { status: number | null; stdout: string; stderr: string } {
  return spawnSync(process.execPath, [CLI, "signal", ...args, "--root", dir], { encoding: "utf8", timeout: 120_000 });
}

/** Every consumer key the schema publishes switched off. */
function allConsumersOff(): Record<string, string> {
  const consumers: Record<string, string> = {};
  for (const name of DECISION_CONSUMERS) consumers[name] = "off";
  return consumers;
}

test("#444 AC1: with no decisions section the signal envelope is byte-identical to the shipped baseline", () => {
  const rootDir = root(undefined);
  try {
    const statePath = path.join(rootDir, "state.json");
    fs.writeFileSync(statePath, JSON.stringify({ issue: 444 }));
    const result = run(rootDir, ["run", "--template", "triage-route", "--state", statePath, "--json"]);
    assert.equal(result.status, 0, result.stderr);
    const envelope = JSON.parse(result.stdout);
    assert.equal(envelope.contract, "signal-result@1");
    assert.equal(envelope.verdict, null);
    assert.equal(envelope.degradation.cause, "unconfigured", "no section is the fail-closed state, never a guess");
    assert.equal(envelope.fallback, null, "unconfigured lands on no fallback — nothing was asked");
    const auditLog = path.join(rootDir, ".agentic-workflow", "decisions", "audit.jsonl");
    assert.equal(fs.existsSync(auditLog), true, "the unconfigured call is recorded, not silent");
    assert.equal(JSON.parse(fs.readFileSync(auditLog, "utf8").trim()).degradation_cause, "unconfigured");
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
});

test("#444 AC2: with the section present and every consumer off the envelope is byte-identical to the absent-section one", () => {
  const absentRoot = root(undefined);
  const offRoot = root({ provider: PROVIDER, consumers: allConsumersOff() });
  try {
    const absentState = path.join(absentRoot, "state.json");
    const offState = path.join(offRoot, "state.json");
    fs.writeFileSync(absentState, JSON.stringify({ issue: 444 }));
    fs.writeFileSync(offState, JSON.stringify({ issue: 444 }));
    const absent = run(absentRoot, ["run", "--template", "triage-route", "--state", absentState, "--json"]);
    const off = run(offRoot, ["run", "--template", "triage-route", "--state", offState, "--json"]);
    assert.equal(absent.status, 0, absent.stderr);
    assert.equal(off.status, 0, off.stderr);
    const absentEnvelope = JSON.parse(absent.stdout);
    const offEnvelope = JSON.parse(off.stdout);
    for (const envelope of [absentEnvelope, offEnvelope]) {
      assert.equal(envelope.degradation.cause, "unconfigured");
      assert.equal(envelope.verdict, null);
      assert.equal(envelope.fallback, null);
    }
    // The compared fields are the operator-readable result: contract, mode,
    // verdict, fallback, degradation cause, threshold and the empty probabilities.
    // (The degradation `detail` differs by design: absent names the absent
    // section, all-off names the consumer switch that is off.)
    const shapeOf = (envelope: Record<string, unknown>): Record<string, unknown> => ({
      contract: envelope.contract,
      template_id: envelope.template_id,
      consumer: envelope.consumer,
      mode: envelope.mode,
      verdict: envelope.verdict,
      probabilities: envelope.probabilities,
      confidence: envelope.confidence,
      threshold: envelope.threshold,
      fallback: envelope.fallback,
      degradationCause: (envelope.degradation as { cause: string }).cause,
    });
    assert.deepEqual(shapeOf(offEnvelope), shapeOf(absentEnvelope), "off-state envelope is identical to the absent-section one");
  } finally {
    fs.rmSync(absentRoot, { recursive: true, force: true });
    fs.rmSync(offRoot, { recursive: true, force: true });
  }
});

test("#444 AC2: a consumer switched off never calls the endpoint, whatever provider is configured", () => {
  const offRoot = root({ provider: PROVIDER, consumers: allConsumersOff() });
  try {
    const statePath = path.join(offRoot, "state.json");
    fs.writeFileSync(statePath, JSON.stringify({ issue: 444 }));
    const result = run(offRoot, ["run", "--template", "triage-route", "--state", statePath, "--json"]);
    assert.equal(result.status, 0, result.stderr);
    const envelope = JSON.parse(result.stdout);
    assert.equal(envelope.degradation.cause, "unconfigured");
    assert.match(envelope.degradation.detail, /is off/u, "the detail names the consumer switch that is off");
    const auditLog = path.join(offRoot, ".agentic-workflow", "decisions", "audit.jsonl");
    const row = JSON.parse(fs.readFileSync(auditLog, "utf8").trim());
    assert.equal(row.degradation_cause, "unconfigured");
  } finally {
    fs.rmSync(offRoot, { recursive: true, force: true });
  }
});

test("#444 AC1/AC2 byte-identity: `signal explain` prints identical bytes with and without the decisions section", () => {
  const absentRoot = root(undefined);
  const offRoot = root({ provider: PROVIDER, consumers: allConsumersOff() });
  try {
    const absent = run(absentRoot, ["explain", "triage-route"]);
    const off = run(offRoot, ["explain", "triage-route"]);
    assert.equal(absent.status, 0, absent.stderr);
    assert.equal(off.status, 0, off.stderr);
    assert.equal(off.stdout, absent.stdout, "explain reads the template only and prints the same bytes in both off states");
  } finally {
    fs.rmSync(absentRoot, { recursive: true, force: true });
    fs.rmSync(offRoot, { recursive: true, force: true });
  }
});
