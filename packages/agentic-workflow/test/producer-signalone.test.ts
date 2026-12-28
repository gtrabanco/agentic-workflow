#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/signalone/index.ts,packages/agentic-workflow/src/signalone/templates.ts,packages/agentic-workflow/src/signalone/client.ts obligations=contract,failure-path,boundary

/**
 * producer-signalone.test.ts — the `signal` producer's sibling suite (issue
 * #444, unit `444-decision-substrate`, task P3).
 *
 * The adapter is optional and config-gated: it asks a SystemOne endpoint a
 * typed question from a validated template and returns a typed result, or it
 * lands on one of the published degradations — never a guess. Nine cases:
 *
 *   1. template loading + strict validation (a bad template is refused)
 *   2. request building + typed result with provenance (the `signal-result@1` shape)
 *   3. every degradation cause lands on its published fallback
 *   4. the audit log: one JSONL row per call, no secrets
 *   5. the serial client: one request in flight, 429 retry, timeout, ≤64 bound
 *   6. provider resolution fail-closed (absent section → unconfigured, no call)
 *   7. the per-consumer switch: off never calls; shadow records without effect
 *   8. `signal explain <id>` prints the closed option set
 *   9. the CLI face: run + explain over a temp root, `--json` the typed document
 *
 * Run: `bun test packages/agentic-workflow/test/producer-signalone.test.ts`
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  DECISION_DEGRADATION_CAUSES,
  DECISION_DEGRADATION_FALLBACKS,
  validateDecisionProviderEntry,
  validateDecisionTemplate,
} from "@gtrabanco/agentic-workflow-schema";

import {
  SIGNAL_RESULT_CONTRACT,
  UNCONFIGURED,
  appendAuditRow,
  auditRowOf,
  availableTemplates,
  endpointOf,
  judgeAnswer,
  main as signalMain,
  renderSignalBlock,
  requestDigestOf,
  stateDigestOf,
} from "../src/signalone/index.ts";
import { SystemOneClient } from "../src/signalone/client.ts";
import type { SystemOneOutcome } from "../src/signalone/client.ts";
import {
  SHADOW_COMPARE_CONTRACT,
  compareShadowRow,
  readAuthorizedVerdict,
  renderShadowRow,
} from "../src/signalone/shadow.ts";
import type { SignalResult } from "../src/signalone/index.ts";
import {
  consumerSwitchOf,
  decisionTemplatesDir,
  listDecisionTemplateIds,
  loadDecisionTemplate,
  resolveDecisionProvider,
} from "../src/signalone/templates.ts";

const CLI = new URL("../bin/agentic-workflow.ts", import.meta.url).pathname;

/** A valid `decision-template@1` document: a bounded `choice` over three options. */
function templateDoc(overrides: Record<string, unknown> = {}): Record<string, unknown> {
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
    ...overrides,
  };
}

/** A throwaway project root carrying the template tree the loader reads. */
function fixture(template: Record<string, unknown> = templateDoc(), extra: { config?: unknown } = {}): { root: string; templatePath: string } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aw-signalone-"));
  const dir = path.join(root, "template", ".agentic-workflow", "decisions");
  fs.mkdirSync(dir, { recursive: true });
  const id = String(template.id ?? "triage-route");
  const templatePath = path.join(dir, `${id}.json`);
  fs.writeFileSync(templatePath, JSON.stringify(template, null, 2));
  if (extra.config !== undefined) {
    fs.mkdirSync(path.join(root, ".pi"), { recursive: true });
    fs.writeFileSync(path.join(root, ".pi", "agentic-workflow.json"), JSON.stringify({ decisions: extra.config }, null, 2));
  }
  return { root, templatePath };
}

const PROVIDER = { base_url: "https://decision.example.test", model: "systemone-1", auth_env_var: "DECISION_API_KEY" };

/** A fetch seam that answers one canned SystemOne response (or throws). */
function stubFetch(handler: (url: string, init: RequestInit) => Promise<Response> | Response) {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const fetchImpl = (input: string, init: RequestInit): Promise<Response> => {
    calls.push({ url: input, init });
    return Promise.resolve(handler(input, init));
  };
  return { fetchImpl, calls };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

/** The one answer the canned SystemOne response carries for the triage template. */
function answerDoc(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    model_version: "systemone-1@2026.12",
    answers: [
      {
        questionId: "route",
        chosen: "feature",
        probabilities: { fix: 0.12, feature: 0.86, chore: 0.02 },
        confidence: 0.86,
        ...overrides,
      },
    ],
  };
}

// ── 1. template loading + strict validation ──────────────────────────────────

test("#444: a valid template loads from the decisions tree", () => {
  const { root } = fixture();
  try {
    const loaded = loadDecisionTemplate(root, "triage-route");
    assert.equal(loaded.ok, true, JSON.stringify(loaded.ok ? [] : loaded.issues));
    assert.equal(loaded.ok && loaded.template.id, "triage-route");
    assert.deepEqual(availableTemplates(root), ["triage-route"]);
    assert.equal(decisionTemplatesDir(root), path.join(root, "template", ".agentic-workflow", "decisions"));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("#444: an unknown key in a template is refused at its own path, never repaired", () => {
  const { root } = fixture(templateDoc({ invented: true }));
  try {
    const loaded = loadDecisionTemplate(root, "triage-route");
    assert.equal(loaded.ok, false);
    assert.ok(!loaded.ok && loaded.issues.some((issue) => issue.path.endsWith(".invented")), "the unknown key is named");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("#444: a template id that is a path (traversal) is refused before any read", () => {
  const { root } = fixture();
  try {
    const loaded = loadDecisionTemplate(root, "../escape");
    assert.equal(loaded.ok, false);
    assert.ok(!loaded.ok && loaded.issues[0].path === "$.id");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("#444: a missing template names the id and the tree, never a bare ENOENT", () => {
  const { root } = fixture();
  try {
    const loaded = loadDecisionTemplate(root, "does-not-exist");
    assert.equal(loaded.ok, false);
    assert.ok(!loaded.ok && /no template "does-not-exist"/.test(loaded.issues[0].message));
    assert.deepEqual(listDecisionTemplateIds(root), ["triage-route"]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

// ── 2. request building + typed result with provenance ──────────────────────

test("#444: requestDigestOf and stateDigestOf are stable, lowercase 64-hex", () => {
  const questions = [{ id: "route", kind: "choice" as const, text: "q", options: ["fix", "feature"] }];
  const request = requestDigestOf("triage-route", { issue: 444 }, questions);
  const state = stateDigestOf({ issue: 444 });
  assert.match(request, /^[0-9a-f]{64}$/u);
  assert.match(state, /^[0-9a-f]{64}$/u);
  assert.notEqual(requestDigestOf("triage-route", { issue: 444 }, questions), requestDigestOf("triage-route", { issue: 445 }, questions));
});

test("#444: an answer above threshold is a verdict, not a degradation", () => {
  const { root } = fixture();
  try {
    const loaded = loadDecisionTemplate(root, "triage-route");
    assert.ok(loaded.ok);
    const judged = judgeAnswer(loaded.template, { chosen: "feature", probabilities: { feature: 0.86 }, confidence: 0.86 });
    assert.equal(judged.verdict, "feature");
    assert.equal(judged.degradation, null);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("#444: the typed result carries the signal-result@1 contract id and provenance fields", () => {
  const { root } = fixture();
  try {
    const loaded = loadDecisionTemplate(root, "triage-route");
    assert.ok(loaded.ok);
    const judged = judgeAnswer(loaded.template, { chosen: "feature", probabilities: { fix: 0.12, feature: 0.86 }, confidence: 0.86 });
    const result: SignalResult = {
      contract: SIGNAL_RESULT_CONTRACT,
      template_id: loaded.template.id,
      consumer: loaded.template.consumer,
      mode: "shadow" as const,
      verdict: judged.verdict,
      probabilities: { fix: 0.12, feature: 0.86 },
      confidence: 0.86,
      threshold: loaded.template.threshold,
      fallback: null,
      degradation: null,
      provenance: {
        endpoint: endpointOf(PROVIDER.base_url),
        model: PROVIDER.model,
        model_version: "systemone-1@2026.12",
        template_id: loaded.template.id,
        latency_ms: 42,
        request_digest: requestDigestOf(loaded.template.id, { issue: 444 }, []),
        state_digest: stateDigestOf({ issue: 444 }),
      },
    };
    assert.equal(result.contract, "signal-result@1");
    const block = renderSignalBlock(result);
    assert.match(block, /^SIGNAL — signal-result@1 · triage-route · shadow$/mu);
    assert.match(block, /^verdict: feature · confidence 0\.86$/mu);
    assert.match(block, /^provenance: https:\/\/decision\.example\.test · systemone-1 · systemone-1@2026\.12 · 42ms$/mu);
    assert.match(block, /^digest: [0-9a-f]{64}$/mu);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

// ── 3. every degradation cause lands on its published fallback ──────────────

test("#444: the four wire causes land on their published fallback (the matrix is total)", () => {
  for (const cause of DECISION_DEGRADATION_CAUSES) {
    const fallback = DECISION_DEGRADATION_FALLBACKS[cause];
    assert.equal(typeof fallback, "string", `${cause} names a fallback`);
  }
  assert.equal(DECISION_DEGRADATION_FALLBACKS.timeout, "deterministic-fallback");
  assert.equal(DECISION_DEGRADATION_FALLBACKS.unreachable, "deterministic-fallback");
  assert.equal(DECISION_DEGRADATION_FALLBACKS["malformed-response"], "deterministic-fallback");
  assert.equal(DECISION_DEGRADATION_FALLBACKS["below-threshold"], "human-question");
});

test("#444: an answer at or under threshold degrades below-threshold, never a guess", () => {
  const { root } = fixture(templateDoc({ threshold: 0.8 }));
  try {
    const loaded = loadDecisionTemplate(root, "triage-route");
    assert.ok(loaded.ok);
    const judged = judgeAnswer(loaded.template, { chosen: "feature", probabilities: { feature: 0.6 }, confidence: 0.6 });
    assert.equal(judged.verdict, null, "a below-threshold answer never becomes a verdict");
    assert.equal(judged.degradation, "below-threshold");
    assert.equal(DECISION_DEGRADATION_FALLBACKS[judged.degradation!], "human-question");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

// ── 4. the audit log: one JSONL row per call, no secrets ───────────────────────

test("#444: an audit row carries the decision fields the owner requirement names and no auth material", () => {
  const row = {
    timestamp: "2026-12-23T00:00:00.000Z",
    template_id: "triage-route",
    consumer: "triage-issue",
    mode: "shadow" as const,
    model: "systemone-1",
    model_version: "systemone-1@2026.12",
    state_digest: "a".repeat(64),
    question: "route",
    probabilities: { feature: 0.86 },
    chosen_option: "feature",
    confidence: 0.86,
    threshold: 0.7,
    degradation_cause: null,
    fallback_applied: null,
    request_digest: "b".repeat(64),
    latency_ms: 42,
  };
  const serialized = JSON.stringify(row);
  assert.ok(serialized.includes("state_digest") && serialized.includes("chosen_option") && serialized.includes("threshold"));
  assert.ok(!/bearer|authorization|api_key|secret/iu.test(serialized), "no auth material in the row");
});

test("#444: appendAuditRow appends one JSONL line per call, creating the directory", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aw-signalone-audit-"));
  try {
    const log = path.join(dir, ".agentic-workflow", "decisions", "audit.jsonl");
    const row = {
      timestamp: "2026-12-23T00:00:00.000Z",
      template_id: "triage-route",
      consumer: "triage-issue",
      mode: "shadow" as const,
      model: "systemone-1",
      model_version: "",
      state_digest: "a".repeat(64),
      question: "route",
      probabilities: {},
      chosen_option: null,
      confidence: null,
      threshold: 0.7,
      degradation_cause: "timeout" as const,
      fallback_applied: "deterministic-fallback" as const,
      request_digest: "b".repeat(64),
      latency_ms: 0,
    };
    appendAuditRow(log, row);
    appendAuditRow(log, row);
    const lines = fs.readFileSync(log, "utf8").trim().split("\n");
    assert.equal(lines.length, 2, "two calls → two rows");
    assert.deepEqual(JSON.parse(lines[0]), JSON.parse(JSON.stringify(row)));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("#444: auditRowOf shapes a typed result into a row — one place, no field forgotten", () => {
  const { root } = fixture();
  try {
    const loaded = loadDecisionTemplate(root, "triage-route");
    assert.ok(loaded.ok);
    const result: SignalResult = {
      contract: SIGNAL_RESULT_CONTRACT,
      template_id: loaded.template.id,
      consumer: loaded.template.consumer,
      mode: "shadow" as const,
      verdict: "feature",
      probabilities: { feature: 0.86 },
      confidence: 0.86,
      threshold: 0.7,
      fallback: null,
      degradation: null,
      provenance: {
        endpoint: "https://decision.example.test",
        model: "systemone-1",
        model_version: "v1",
        template_id: "triage-route",
        latency_ms: 5,
        request_digest: "c".repeat(64),
        state_digest: "d".repeat(64),
      },
    };
    const row = auditRowOf(result, "route", "2026-12-23T00:00:00.000Z");
    assert.equal(row.chosen_option, "feature");
    assert.equal(row.degradation_cause, null);
    assert.equal(row.fallback_applied, null);
    assert.equal(row.state_digest, "d".repeat(64));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

// ── 5. the serial client: serial cap, 429 retry, timeout, ≤64 bound ──────────

test("#444: the client posts the /v1/systemone shape once and shapes the answer", async () => {
  const { fetchImpl, calls } = stubFetch(() => jsonResponse(answerDoc()));
  const client = new SystemOneClient({ fetch: fetchImpl });
  const outcome: SystemOneOutcome = await client.ask(
    PROVIDER,
    { state: { issue: 444 }, questions: [{ id: "route", kind: "choice", text: "q", options: ["fix", "feature", "chore"] }] },
    { DECISION_API_KEY: "secret-value" },
  );
  assert.equal(outcome.ok, true, JSON.stringify(outcome));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://decision.example.test/v1/systemone");
  assert.equal(calls[0].init.method, "POST");
  assert.ok((calls[0].init.headers as Record<string, string>).authorization === "Bearer secret-value", "the credential travels as a bearer header");
  assert.ok(outcome.ok && outcome.response.answers[0].chosen === "feature");
});

test("#444: the serial cap — two concurrent calls never overlap (one in flight)", async () => {
  let active = 0;
  let peak = 0;
  const { fetchImpl } = stubFetch(async () => {
    active += 1;
    peak = Math.max(peak, active);
    await new Promise((resolve) => setTimeout(resolve, 5));
    active -= 1;
    return jsonResponse(answerDoc());
  });
  const client = new SystemOneClient({ fetch: fetchImpl });
  const questions = [{ id: "route", kind: "choice" as const, text: "q", options: ["fix", "feature", "chore"] }];
  await Promise.all([
    client.ask(PROVIDER, { state: {}, questions }, {}),
    client.ask(PROVIDER, { state: {}, questions }, {}),
  ]);
  assert.equal(peak, 1, "at most one request in flight");
});

test("#444: a 429 is retried once after the serial wait; a second 429 degrades unreachable", async () => {
  let count = 0;
  const { fetchImpl } = stubFetch(() => {
    count += 1;
    return count === 1 ? jsonResponse({ error: "slow down" }, 429) : jsonResponse(answerDoc());
  });
  const client = new SystemOneClient({ fetch: fetchImpl, retryAfter429Ms: 1 });
  const questions = [{ id: "route", kind: "choice" as const, text: "q", options: ["fix", "feature", "chore"] }];
  const outcome = await client.ask(PROVIDER, { state: {}, questions }, {});
  assert.equal(outcome.ok, true, "the retry answered");
  assert.equal(count, 2, "one retry after the 429");

  const always429 = stubFetch(() => jsonResponse({ error: "slow down" }, 429));
  const client2 = new SystemOneClient({ fetch: always429.fetchImpl, retryAfter429Ms: 1 });
  const degraded = await client2.ask(PROVIDER, { state: {}, questions }, {});
  assert.equal(degraded.ok, false);
  assert.ok(!degraded.ok && degraded.cause === "unreachable");
});

test("#444: a timeout degrades as timeout with the measured latency", async () => {
  const { fetchImpl } = stubFetch((_url, init) => new Promise((_resolve, reject) => {
    init.signal?.addEventListener("abort", () => {
      const error = new Error("aborted");
      error.name = "AbortError";
      reject(error);
    });
  }));
  const client = new SystemOneClient({ fetch: fetchImpl, timeoutMs: 5 });
  const questions = [{ id: "route", kind: "choice" as const, text: "q", options: ["fix", "feature", "chore"] }];
  const outcome = await client.ask(PROVIDER, { state: {}, questions }, {});
  assert.equal(outcome.ok, false);
  assert.ok(!outcome.ok && outcome.cause === "timeout");
  assert.ok(!outcome.ok && outcome.latencyMs >= 0);
});

test("#444: a body that is not the SystemOne answer shape degrades malformed-response", async () => {
  const { fetchImpl } = stubFetch(() => jsonResponse({ nope: true }));
  const client = new SystemOneClient({ fetch: fetchImpl });
  const questions = [{ id: "route", kind: "choice" as const, text: "q", options: ["fix", "feature", "chore"] }];
  const outcome = await client.ask(PROVIDER, { state: {}, questions }, {});
  assert.equal(outcome.ok, false);
  assert.ok(!outcome.ok && outcome.cause === "malformed-response");
});

test("#444: a choice answer naming an undeclared option is refused as malformed-response", async () => {
  const { fetchImpl } = stubFetch(() => jsonResponse(answerDoc({ chosen: "invented-route" })));
  const client = new SystemOneClient({ fetch: fetchImpl });
  const questions = [{ id: "route", kind: "choice" as const, text: "q", options: ["fix", "feature", "chore"] }];
  const outcome = await client.ask(PROVIDER, { state: {}, questions }, {});
  assert.equal(outcome.ok, false);
  assert.ok(!outcome.ok && outcome.cause === "malformed-response");
});

test("#444: a request over 64 questions is refused before the fetch", async () => {
  const { fetchImpl, calls } = stubFetch(() => jsonResponse(answerDoc()));
  const client = new SystemOneClient({ fetch: fetchImpl });
  const questions = Array.from({ length: 65 }, (_v, i) => ({ id: `q${i}`, kind: "noul" as const, text: "yes?" }));
  const outcome = await client.ask(PROVIDER, { state: {}, questions }, {});
  assert.equal(outcome.ok, false);
  assert.equal(calls.length, 0, "no fetch was attempted");
  assert.ok(!outcome.ok && /64-question bound/u.test(outcome.detail));
});

test("#444: a fetch that throws degrades unreachable", async () => {
  const { fetchImpl } = stubFetch(() => Promise.reject(new Error("ECONNREFUSED")));
  const client = new SystemOneClient({ fetch: fetchImpl });
  const questions = [{ id: "route", kind: "noul" as const, text: "yes?" }];
  const outcome = await client.ask(PROVIDER, { state: {}, questions }, {});
  assert.equal(outcome.ok, false);
  assert.ok(!outcome.ok && outcome.cause === "unreachable");
});

// ── 6. provider resolution fail-closed ───────────────────────────────────────

test("#444: an absent decisions section or a null provider resolves to no provider", () => {
  assert.equal(resolveDecisionProvider(undefined).configured, false);
  assert.equal(resolveDecisionProvider(null).configured, false);
  assert.equal(resolveDecisionProvider({ provider: null }).configured, false);
  const valid = resolveDecisionProvider({ provider: PROVIDER });
  assert.equal(valid.configured, true);
  assert.ok(valid.configured && valid.authEnvVar === "DECISION_API_KEY");
});

test("#444: a provider entry that fails the formula resolves to no provider (fail-closed)", () => {
  const bad = resolveDecisionProvider({ provider: { base_url: "ftp://x", model: "m", auth_env_var: "K" } });
  assert.equal(bad.configured, false);
  const secretShape = resolveDecisionProvider({ provider: { base_url: "https://x.test", model: "m", auth_env_var: "sk-not-a-name" } });
  assert.equal(secretShape.configured, false, "a secret-shaped env var name is refused");
});

test("#444: consumerSwitchOf reads on|shadow and treats absent as off", () => {
  assert.equal(consumerSwitchOf(undefined, "triage-issue"), "off");
  assert.equal(consumerSwitchOf({ consumers: {} }, "triage-issue"), "off");
  assert.equal(consumerSwitchOf({ consumers: { "triage-issue": "shadow" } }, "triage-issue"), "shadow");
  assert.equal(consumerSwitchOf({ consumers: { "triage-issue": "on" } }, "triage-issue"), "on");
  assert.equal(consumerSwitchOf({ consumers: { "triage-issue": "always" } }, "triage-issue"), "off", "an unknown switch is off");
});

// ── 7. the per-consumer switch and the shadow mode ───────────────────────────

test("#444: with no provider the run records unconfigured and never calls the endpoint", async () => {
  const { root } = fixture();
  try {
    const { fetchImpl, calls } = stubFetch(() => jsonResponse(answerDoc()));
    const client = new SystemOneClient({ fetch: fetchImpl });
    const statePath = path.join(root, "state.json");
    fs.writeFileSync(statePath, JSON.stringify({ issue: 444 }));
    let out = "";
    const originalWrite = process.stdout.write.bind(process.stdout);
    process.stdout.write = ((chunk: string) => {
      out += chunk;
      return true;
    }) as typeof process.stdout.write;
    try {
      await signalMain(["run", "--template", "triage-route", "--state", statePath, "--json", "--root", root], { client });
    } finally {
      process.stdout.write = originalWrite;
    }
    const result = JSON.parse(out);
    assert.equal(result.contract, "signal-result@1");
    assert.equal(result.verdict, null);
    assert.equal(result.degradation.cause, UNCONFIGURED);
    assert.equal(result.fallback, null, "unconfigured lands on no fallback — nothing was asked");
    assert.equal(calls.length, 0, "no endpoint was called");
    const log = fs.readFileSync(path.join(root, ".agentic-workflow", "decisions", "audit.jsonl"), "utf8").trim();
    assert.equal(JSON.parse(log).degradation_cause, UNCONFIGURED);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("#444: a consumer switched off records unconfigured and calls nothing even with a provider", async () => {
  const { root } = fixture(templateDoc(), { config: { provider: PROVIDER, consumers: { "triage-issue": "off" } } });
  try {
    const { fetchImpl, calls } = stubFetch(() => jsonResponse(answerDoc()));
    const client = new SystemOneClient({ fetch: fetchImpl });
    const statePath = path.join(root, "state.json");
    fs.writeFileSync(statePath, JSON.stringify({ issue: 444 }));
    let out = "";
    const originalWrite = process.stdout.write.bind(process.stdout);
    process.stdout.write = ((chunk: string) => {
      out += chunk;
      return true;
    }) as typeof process.stdout.write;
    try {
      await signalMain(["run", "--template", "triage-route", "--state", statePath, "--json", "--root", root], { client });
    } finally {
      process.stdout.write = originalWrite;
    }
    const result = JSON.parse(out);
    assert.equal(result.degradation.cause, UNCONFIGURED);
    assert.match(result.degradation.detail, /consumer "triage-issue" is off/u);
    assert.equal(calls.length, 0);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("#444: a shadow run records the recommendation and never enforces", async () => {
  const { root } = fixture(templateDoc(), { config: { provider: PROVIDER, consumers: { "triage-issue": "shadow" } } });
  try {
    const { fetchImpl } = stubFetch(() => jsonResponse(answerDoc()));
    const client = new SystemOneClient({ fetch: fetchImpl });
    const statePath = path.join(root, "state.json");
    fs.writeFileSync(statePath, JSON.stringify({ issue: 444 }));
    let out = "";
    const originalWrite = process.stdout.write.bind(process.stdout);
    process.stdout.write = ((chunk: string) => {
      out += chunk;
      return true;
    }) as typeof process.stdout.write;
    try {
      await signalMain(["run", "--template", "triage-route", "--state", statePath, "--json", "--root", root], { client, env: { DECISION_API_KEY: "k" } });
    } finally {
      process.stdout.write = originalWrite;
    }
    const result = JSON.parse(out);
    assert.equal(result.mode, "shadow", "a shadow switch forces shadow mode");
    assert.equal(result.verdict, "feature");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

// ── 8. `signal explain` prints the closed option set ──────────────────────────

test("#444: explain prints the closed option set, threshold and escalation", () => {
  const { root } = fixture();
  try {
    const result = spawnSync(process.execPath, [CLI, "signal", "explain", "triage-route", "--root", root], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /SIGNAL EXPLAIN — triage-route · decision-template@1/u);
    assert.match(result.stdout, /^options: fix, feature, chore$/mu);
    assert.match(result.stdout, /^threshold: 0\.7$/mu);
    assert.match(result.stdout, /^escalation: human-question$/mu);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("#444: explain refuses a template that fails validation with exit 2", () => {
  const { root } = fixture(templateDoc({ threshold: 2 }));
  try {
    const result = spawnSync(process.execPath, [CLI, "signal", "explain", "triage-route", "--root", root], { encoding: "utf8" });
    assert.equal(result.status, 2);
    assert.match(result.stderr, /SIGNAL REFUSAL — template triage-route failed validation/u);
    assert.match(result.stderr, /\$\.threshold/u, "the refusal names the path that is wrong");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

// ── 9. the CLI face ───────────────────────────────────────────────────────────

test("#444: a run with a missing template is a refusal (exit 2), never a call or a write", () => {
  const { root } = fixture();
  try {
    const statePath = path.join(root, "state.json");
    fs.writeFileSync(statePath, JSON.stringify({ issue: 444 }));
    const result = spawnSync(process.execPath, [CLI, "signal", "run", "--template", "nope", "--state", statePath, "--root", root], { encoding: "utf8" });
    assert.equal(result.status, 2);
    assert.match(result.stderr, /SIGNAL REFUSAL — template nope failed validation/u);
    assert.equal(fs.existsSync(path.join(root, ".agentic-workflow", "decisions", "audit.jsonl")), false, "a refusal writes nothing");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("#444: a malformed state document is a refusal (exit 2)", () => {
  const { root } = fixture();
  try {
    const statePath = path.join(root, "state.json");
    fs.writeFileSync(statePath, "{ not json");
    const result = spawnSync(process.execPath, [CLI, "signal", "run", "--template", "triage-route", "--state", statePath, "--root", root], { encoding: "utf8" });
    assert.equal(result.status, 2);
    assert.match(result.stderr, /SIGNAL REFUSAL — state is not valid JSON/u);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

// ── 10. the triage shadow pilot harness (P6, AC10) ───────────────────────────

test("#444: the shipped triage-route template is valid data and explain prints its closed option set", () => {
  const repoRoot = fileURLToPath(new URL("../../..", import.meta.url));
  const loaded = loadDecisionTemplate(repoRoot, "triage-route");
  assert.equal(loaded.ok, true, JSON.stringify(loaded.ok ? [] : loaded.issues));
  assert.ok(loaded.ok && loaded.template.consumer === "triage-issue");
  const options = loaded.ok ? (loaded.template.question.options ?? []) : [];
  assert.deepEqual(options, ["one-shot", "fix-now", "fix-in-unit", "promote", "postpone", "wontfix", "remove"]);
  const result = spawnSync(process.execPath, [CLI, "signal", "explain", "triage-route", "--root", repoRoot], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^options: one-shot, fix-now, fix-in-unit, promote, postpone, wontfix, remove$/mu);
});

test("#444: compareShadowRow judges a match, a disagreement and a degradation — never an enforced verdict", () => {
  const result: SignalResult = {
    contract: SIGNAL_RESULT_CONTRACT,
    template_id: "triage-route",
    consumer: "triage-issue",
    mode: "shadow",
    verdict: "feature",
    probabilities: { feature: 0.86 },
    confidence: 0.86,
    threshold: 0.7,
    fallback: null,
    degradation: null,
    provenance: {
      endpoint: "https://decision.example.test",
      model: "systemone-1",
      model_version: "v1",
      template_id: "triage-route",
      latency_ms: 12,
      request_digest: "c".repeat(64),
      state_digest: "d".repeat(64),
    },
  };
  const match = compareShadowRow(result, { verdict: "feature" });
  assert.equal(match.contract, SHADOW_COMPARE_CONTRACT);
  assert.equal(match.agreement, "match");
  assert.equal(match.recommendation, "feature");
  assert.equal(match.authorized_verdict, "feature");

  const disagree = compareShadowRow(result, { verdict: "fix" });
  assert.equal(disagree.agreement, "disagree");

  const degraded = compareShadowRow({ ...result, verdict: null, degradation: { cause: "below-threshold", detail: "0.6 < 0.8" }, fallback: "human-question" }, { verdict: "feature" });
  assert.equal(degraded.agreement, "no-verdict", "a degradation never matches — its recommendation is absent");
  assert.equal(degraded.degradation_cause, "below-threshold");
  assert.equal(degraded.fallback, "human-question");

  const block = renderShadowRow(match);
  assert.match(block, /^SHADOW COMPARE — shadow-compare@1 · triage-route$/mu);
  assert.match(block, /^agreement: match$/mu);
  assert.match(block, /enforcement: none · shadow only/u);
});

test("#444: readAuthorizedVerdict accepts { verdict } and refuses a malformed document", () => {
  assert.deepEqual(readAuthorizedVerdict(JSON.stringify({ verdict: "fix-now" })), { ok: true, verdict: { verdict: "fix-now" } });
  const withTemplate = readAuthorizedVerdict(JSON.stringify({ template_id: "triage-route", verdict: "fix-now" }));
  assert.ok(withTemplate.ok);
  assert.equal(readAuthorizedVerdict("{ not json").ok, false);
  assert.equal(readAuthorizedVerdict(JSON.stringify({ route: "fix-now" })).ok, false);
  assert.equal(readAuthorizedVerdict(JSON.stringify({ verdict: "" })).ok, false);
});

test("#444: a shadow run with an authorized verdict prints the compare row and enforces nothing", async () => {
  const { root } = fixture(templateDoc(), { config: { provider: PROVIDER, consumers: { "triage-issue": "shadow" } } });
  try {
    const { fetchImpl } = stubFetch(() => jsonResponse(answerDoc()));
    const client = new SystemOneClient({ fetch: fetchImpl });
    const statePath = path.join(root, "state.json");
    const expectedPath = path.join(root, "expected.json");
    fs.writeFileSync(statePath, JSON.stringify({ issue: 444 }));
    fs.writeFileSync(expectedPath, JSON.stringify({ template_id: "triage-route", verdict: "fix" }));
    let out = "";
    const originalWrite = process.stdout.write.bind(process.stdout);
    process.stdout.write = ((chunk: string) => {
      out += chunk;
      return true;
    }) as typeof process.stdout.write;
    try {
      await signalMain(["run", "--template", "triage-route", "--state", statePath, "--shadow", "--expected", expectedPath, "--json", "--root", root], { client, env: { DECISION_API_KEY: "k" } });
    } finally {
      process.stdout.write = originalWrite;
    }
    const row = JSON.parse(out);
    assert.equal(row.contract, SHADOW_COMPARE_CONTRACT);
    assert.equal(row.agreement, "disagree", "the recommendation (feature) is compared against the authorized verdict (fix)");
    assert.equal(row.recommendation, "feature");
    assert.equal(row.authorized_verdict, "fix");
    assert.equal(row.provenance.template_id, "triage-route");
    const auditLines = fs.readFileSync(path.join(root, ".agentic-workflow", "decisions", "audit.jsonl"), "utf8").trim().split("\n");
    assert.equal(auditLines.length, 1, "the call still lands one audit row");
    assert.equal(JSON.parse(auditLines[0]).mode, "shadow");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("#444: an unreachable endpoint with an authorized verdict degrades to the recorded-fallback row, never a guess", async () => {
  const { root } = fixture(templateDoc(), { config: { provider: PROVIDER, consumers: { "triage-issue": "shadow" } } });
  try {
    const { fetchImpl } = stubFetch(() => Promise.reject(new Error("ECONNREFUSED")));
    const client = new SystemOneClient({ fetch: fetchImpl });
    const statePath = path.join(root, "state.json");
    const expectedPath = path.join(root, "expected.json");
    fs.writeFileSync(statePath, JSON.stringify({ issue: 444 }));
    fs.writeFileSync(expectedPath, JSON.stringify({ verdict: "feature" }));
    let out = "";
    const originalWrite = process.stdout.write.bind(process.stdout);
    process.stdout.write = ((chunk: string) => {
      out += chunk;
      return true;
    }) as typeof process.stdout.write;
    try {
      await signalMain(["run", "--template", "triage-route", "--state", statePath, "--shadow", "--expected", expectedPath, "--json", "--root", root], { client, env: { DECISION_API_KEY: "k" } });
    } finally {
      process.stdout.write = originalWrite;
    }
    const row = JSON.parse(out);
    assert.equal(row.agreement, "no-verdict");
    assert.equal(row.recommendation, null, "no guess when the endpoint is unreachable");
    assert.equal(row.degradation_cause, "unreachable");
    assert.equal(row.fallback, "deterministic-fallback");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("#444: --expected without --shadow is a refusal (exit 2) — the pilot flag never widens a consumer", async () => {
  const { root } = fixture(templateDoc(), { config: { provider: PROVIDER, consumers: { "triage-issue": "on" } } });
  try {
    const { fetchImpl, calls } = stubFetch(() => jsonResponse(answerDoc()));
    const client = new SystemOneClient({ fetch: fetchImpl });
    const statePath = path.join(root, "state.json");
    const expectedPath = path.join(root, "expected.json");
    fs.writeFileSync(statePath, JSON.stringify({ issue: 444 }));
    fs.writeFileSync(expectedPath, JSON.stringify({ verdict: "feature" }));
    const code = await signalMain(["run", "--template", "triage-route", "--state", statePath, "--expected", expectedPath, "--root", root], { client, env: { DECISION_API_KEY: "k" } });
    assert.equal(code, 2);
    assert.equal(calls.length, 0, "a refusal calls no endpoint");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("#444: an authorized verdict naming another template is a refusal (exit 2)", async () => {
  const { root } = fixture(templateDoc(), { config: { provider: PROVIDER, consumers: { "triage-issue": "shadow" } } });
  try {
    const { fetchImpl, calls } = stubFetch(() => jsonResponse(answerDoc()));
    const client = new SystemOneClient({ fetch: fetchImpl });
    const statePath = path.join(root, "state.json");
    const expectedPath = path.join(root, "expected.json");
    fs.writeFileSync(statePath, JSON.stringify({ issue: 444 }));
    fs.writeFileSync(expectedPath, JSON.stringify({ template_id: "other-template", verdict: "fix" }));
    const code = await signalMain(["run", "--template", "triage-route", "--state", statePath, "--shadow", "--expected", expectedPath, "--root", root], { client, env: { DECISION_API_KEY: "k" } });
    assert.equal(code, 2);
    assert.equal(calls.length, 0, "a refusal calls no endpoint");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

// ── 6. review findings: the fixes the coherence review demanded ──────────────

test("#444: a template whose criteria is null is refused (the cast cannot lie)", () => {
  // Justification: validateDecisionTemplate cast a null criteria through as an
  // array, so the returned value disagreed with its declared type.
  const base = { ...templateDoc(), criteria: null };
  const result = validateDecisionTemplate(base);
  assert.equal(result.ok, false, "criteria: null is refused, not cast to string[]");
});

test("#444: a provider entry with an http:// endpoint is refused (credential cleartext)", () => {
  // Justification: a bearer credential over plain http leaks on the wire.
  const result = validateDecisionProviderEntry({ base_url: "http://decision.example.test", model: "m", auth_env_var: "DECISION_API_KEY" });
  assert.equal(result.ok, false, "a non-loopback http:// endpoint is refused");
  const loopback = validateDecisionProviderEntry({ base_url: "http://127.0.0.1:8080", model: "m", auth_env_var: "DECISION_API_KEY" });
  assert.equal(loopback.ok, true, "a loopback http:// endpoint stays reachable for local testing");
});

test("#444: a state path escaping the root is refused (no traversal)", async () => {
  // Justification: the state document is transmitted to the endpoint, so a
  // path outside the project must not be read.
  const { root } = fixture(templateDoc(), { config: { provider: PROVIDER, consumers: { "triage-issue": "shadow" } } });
  try {
    const { fetchImpl, calls } = stubFetch(() => jsonResponse(answerDoc()));
    const client = new SystemOneClient({ fetch: fetchImpl });
    // The state file really exists outside the root: a refusal cannot come from
    // "file not found".
    const outside = path.join(path.dirname(root), "outside-444-state.json");
    fs.writeFileSync(outside, JSON.stringify({ issue: 444 }));
    try {
      const code = await signalMain(["run", "--template", "triage-route", "--state", outside, "--shadow", "--root", root], { client, env: { DECISION_API_KEY: "k" } });
      assert.equal(code, 2, "a path outside the root is a refusal");
      assert.equal(calls.length, 0, "no endpoint call for a refused state path");
    } finally {
      fs.rmSync(outside, { force: true });
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("#444: a second concurrent ask never spins — the serial tail is a real chain", async () => {
  // Justification: the serial guard was a microtask busy-wait that never lets
  // the in-flight continuation run; a second ask must settle, not spin.
  let active = 0;
  let peak = 0;
  const { fetchImpl } = stubFetch(async () => {
    active += 1;
    peak = Math.max(peak, active);
    await new Promise((resolve) => setTimeout(resolve, 5));
    active -= 1;
    return jsonResponse(answerDoc());
  });
  const client = new SystemOneClient({ fetch: fetchImpl });
  const questions = [{ id: "route", kind: "choice" as const, text: "q", options: ["fix", "feature", "chore"] }];
  const raced = await Promise.race([
    Promise.all([
      client.ask(PROVIDER, { state: {}, questions }, {}),
      client.ask(PROVIDER, { state: {}, questions }, {}),
      client.ask(PROVIDER, { state: {}, questions }, {}),
    ]).then(() => "settled"),
    new Promise((resolve) => setTimeout(() => resolve("HUNG"), 5000)),
  ]);
  assert.equal(raced, "settled", "three concurrent asks settle");
  assert.equal(peak, 1, "at most one request in flight");
});

// ── 10. the decision-profile donation's env fallback (unit 1138, P2) ──────────

/** The declared env trio the companion's apply step writes (pi-core D2). */
const DONATED_ENV = {
  AGENTIC_WORKFLOW_SIGNAL_BASE_URL: "https://donated.example.test/v1",
  AGENTIC_WORKFLOW_SIGNAL_MODEL: "donated-decision-1",
  AGENTIC_WORKFLOW_SIGNAL_API_KEY: "donated-key",
};

test("#1138: a donated env trio resolves the provider when operator config is absent", () => {
  const section = resolveDecisionProvider({ provider: null }, DONATED_ENV);
  assert.equal(section.configured, true, "the env trio is the fallback when no provider block is configured");
  assert.ok(section.configured && section.provider.base_url === DONATED_ENV.AGENTIC_WORKFLOW_SIGNAL_BASE_URL);
  assert.ok(section.configured && section.provider.model === DONATED_ENV.AGENTIC_WORKFLOW_SIGNAL_MODEL);
  assert.ok(section.configured && section.provider.auth_env_var === "AGENTIC_WORKFLOW_SIGNAL_API_KEY");
});

test("#1138: operator config outranks the donated env trio (never the fallback)", () => {
  const section = resolveDecisionProvider({ provider: PROVIDER }, DONATED_ENV);
  assert.equal(section.configured, true);
  assert.ok(section.configured && section.provider.base_url === PROVIDER.base_url, "the operator block wins");
  assert.ok(section.configured && section.provider.model === PROVIDER.model);
});

test("#1138: the donation's env fallback withholds when the credential is empty or the trio is incomplete", () => {
  for (const [label, env] of [
    ["empty credential", { ...DONATED_ENV, AGENTIC_WORKFLOW_SIGNAL_API_KEY: "" }],
    ["absent credential", { ...DONATED_ENV, AGENTIC_WORKFLOW_SIGNAL_API_KEY: undefined }],
    ["no base url", { AGENTIC_WORKFLOW_SIGNAL_MODEL: DONATED_ENV.AGENTIC_WORKFLOW_SIGNAL_MODEL, AGENTIC_WORKFLOW_SIGNAL_API_KEY: "k" }],
    ["no model", { AGENTIC_WORKFLOW_SIGNAL_BASE_URL: DONATED_ENV.AGENTIC_WORKFLOW_SIGNAL_BASE_URL, AGENTIC_WORKFLOW_SIGNAL_API_KEY: "k" }],
  ] as Array<[string, Record<string, string | undefined>]>) {
    const section = resolveDecisionProvider({ provider: null }, env);
    assert.equal(section.configured, false, `fail-closed: ${label}`);
  }
});

test("#1138: a donated env trio that fails the provider formula is refused, never resolved", () => {
  const section = resolveDecisionProvider({ provider: null }, {
    ...DONATED_ENV,
    AGENTIC_WORKFLOW_SIGNAL_BASE_URL: "ftp://not-https.example.test/v1",
  });
  assert.equal(section.configured, false, "a bad donated endpoint resolves to no provider");
});

test("#1138: no operator provider and no donated env still answers unconfigured (AC1 — identical to today)", () => {
  const section = resolveDecisionProvider({ provider: null }, {});
  assert.equal(section.configured, false);
  assert.equal(section.reason, "no provider configured");
});

test("#1138: signal run resolves the donated provider when operator config is absent and the credential is present", async () => {
  const { root } = fixture(templateDoc(), { config: { consumers: { "triage-issue": "shadow" } } });
  try {
    const { fetchImpl, calls } = stubFetch(() => jsonResponse(answerDoc()));
    const client = new SystemOneClient({ fetch: fetchImpl });
    const statePath = path.join(root, "state.json");
    fs.writeFileSync(statePath, JSON.stringify({ issue: 1138 }));
    let out = "";
    const originalWrite = process.stdout.write.bind(process.stdout);
    process.stdout.write = ((chunk: string) => {
      out += chunk;
      return true;
    }) as typeof process.stdout.write;
    try {
      await signalMain(["run", "--template", "triage-route", "--state", statePath, "--json", "--root", root], {
        client,
        env: DONATED_ENV,
      });
    } finally {
      process.stdout.write = originalWrite;
    }
    const result = JSON.parse(out);
    assert.notEqual(result.degradation?.cause, UNCONFIGURED, "the donation resolves the provider");
    assert.equal(result.provenance.endpoint, "https://donated.example.test", "the donated endpoint (normalized to protocol+host) is the resolved one");
    assert.equal(result.provenance.model, "donated-decision-1");
    assert.equal(calls.length, 1, "the donated endpoint was called once");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("#1138: the donation path never flips a consumer switch to on (AC5 — switches keep their off default)", async () => {
  const { root } = fixture();
  try {
    const { fetchImpl, calls } = stubFetch(() => jsonResponse(answerDoc()));
    const client = new SystemOneClient({ fetch: fetchImpl });
    const statePath = path.join(root, "state.json");
    fs.writeFileSync(statePath, JSON.stringify({ issue: 1138 }));
    let out = "";
    const originalWrite = process.stdout.write.bind(process.stdout);
    process.stdout.write = ((chunk: string) => {
      out += chunk;
      return true;
    }) as typeof process.stdout.write;
    try {
      await signalMain(["run", "--template", "triage-route", "--state", statePath, "--json", "--root", root], {
        client,
        env: DONATED_ENV,
      });
    } finally {
      process.stdout.write = originalWrite;
    }
    const result = JSON.parse(out);
    assert.equal(calls.length, 0, "the off consumer never calls the endpoint");
    assert.equal(result.degradation?.cause, UNCONFIGURED, "the consumer switch stays off — nothing is enforced");
    assert.match(result.degradation.detail, /consumer "triage-issue" is off/u);
    assert.equal(result.mode, "on", "the flagged mode is untouched by the donation");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
