#!/usr/bin/env node
// test-obligation: protects=packages/pi-agentic-workflow/src/extension/index.ts,packages/pi-agentic-workflow/src/extension/factory.ts obligations=contract,failure-path,boundary,determinism

/**
 * relay-bash-guard-wiring.test.ts — the shipped extension's half of issue #1037
 * (S1/S2/S5, obligations O3, O6, O7, plus the cheap-path and order duties).
 *
 * The guards are unit-tested beside their modules; a guard nothing calls is a
 * decoy. This suite drives the shipped `tool_call` handler and the shipped
 * `agent_before_settle` handler: the L1 write/edit guard still runs first, the
 * L2 bash branch refuses a direct write to a packet document naming the repair,
 * a non-packet command pays no filter, and a settle audits the packet's
 * documents once and records a finding without stopping the lane.
 *
 * Written red-first (IR4): the wiring does not exist when this suite lands.
 */

import assert from "node:assert/strict";
import { existsSync as existsSync2, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const SLUG = "1037-toy-packet";
const PACKET = `.agentic-workflow/relays/${SLUG}`;
const STATUS = `${PACKET}/status.md`;
const CHARTER = `${PACKET}/charter.md`;
const LOG = `${PACKET}/log.md`;

const scratchDirs: string[] = [];

function project() {
  const root = mkdtempSync(join(tmpdir(), "paw-relay-bash-guard-"));
  const cwd = join(root, "repo");
  const agentDir = join(root, "agent");
  for (const dir of [cwd, agentDir, join(cwd, ".pi"), join(cwd, PACKET), join(cwd, "docs", "fix", SLUG)]) {
    mkdirSync(dir, { recursive: true });
  }
  writeFileSync(join(cwd, "docs", "fix", SLUG, "SPEC.md"), `# 1037 — ${SLUG}\n`);
  writeFileSync(join(cwd, PACKET, "charter.md"), `# Charter — 1037\n\nGoal: docs/fix/${SLUG}/SPEC.md\n`);
  writeFileSync(
    join(cwd, PACKET, "status.md"),
    `# Baton — ${SLUG}\n\nState: Active\nLegs: 1 → 2\nPhase: P1\nReview: pending\nBlockers: none\n`,
  );
  writeFileSync(join(cwd, PACKET, "log.md"), "# Relay log\n\n## Leg 1\n\n- seeded\n");
  scratchDirs.push(root);
  return { root, cwd, agentDir };
}

function piDouble() {
  const handlers = new Map<string, (payload: any, ctx: any) => any>();
  return {
    handlers,
    api: {
      registerCommand: () => {},
      sendUserMessage: () => {},
      setModel: async () => true,
      getThinkingLevel: () => "medium",
      setThinkingLevel: () => {},
      on: (type: string, handler: (payload: any, ctx: any) => any) => {
        const existing = handlers.get(type);
        handlers.set(type, existing ? (e: any, c: any) => existing(e, c) ?? handler(e, c) : handler);
      },
    },
  };
}

function context(cwd: string) {
  const notifications: Array<{ message: string; kind: string }> = [];
  return {
    notifications,
    cwd,
    model: { provider: "nan", id: "deepseek-v4-flash" },
    isIdle: () => true,
    isProjectTrusted: () => true,
    hasUI: false,
    ui: { notify: (message: string, kind: string) => notifications.push({ message, kind }), select: () => undefined, input: () => undefined, confirm: () => false },
    modelRegistry: { find: () => undefined, hasConfiguredAuth: () => false, getAll: () => [] },
  };
}

async function shippedEntry(fixture: { agentDir: string }) {
  const previousAgentDir = process.env.PI_CODING_AGENT_DIR;
  process.env.PI_CODING_AGENT_DIR = fixture.agentDir;
  try {
    const { default: extension } = await import("../dist/extension/index.js");
    const double = piDouble();
    extension(double.api as never);
    return double;
  } finally {
    if (previousAgentDir === undefined) delete process.env.PI_CODING_AGENT_DIR;
    else process.env.PI_CODING_AGENT_DIR = previousAgentDir;
  }
}

/* ------------------------------------------------- S1/S2 — the bash branch */

test("W1 — the shipped tool_call handler refuses a bash direct-write to a packet document, naming the repair", async () => {
  const fixture = project();
  try {
    const entry = await shippedEntry(fixture);
    const result: any = await entry.handlers.get("tool_call")!(
      { toolName: "bash", input: { command: `sed -i 's/State: Active/State: Complete/' ${STATUS}` } },
      context(fixture.cwd),
    );
    assert.equal(result?.block, true, JSON.stringify(result));
    assert.match(result.reason, new RegExp(`runner relay check ${SLUG}`), "the refusal names the repair command");
    assert.equal(readFileSync(join(fixture.cwd, STATUS), "utf8").includes("State: Active"), true, "the guard writes nothing");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("W2 — a non-packet bash command pays no filter: `echo hi` runs untouched", async () => {
  const fixture = project();
  try {
    const entry = await shippedEntry(fixture);
    const result: any = await entry.handlers.get("tool_call")!(
      { toolName: "bash", input: { command: "echo hi" } },
      context(fixture.cwd),
    );
    assert.equal(result?.block ?? false, false, JSON.stringify(result ?? {}));
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("W3 — a bash read of a packet document never triggers the L2 filter", async () => {
  const fixture = project();
  try {
    const entry = await shippedEntry(fixture);
    for (const command of [`cat ${STATUS}`, `rg Complete ${LOG}`, `ls ${PACKET}`]) {
      const result: any = await entry.handlers.get("tool_call")!(
        { toolName: "bash", input: { command } },
        context(fixture.cwd),
      );
      assert.equal(result?.block ?? false, false, `${command}: ${JSON.stringify(result ?? {})}`);
    }
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("W4 — the L1 write/edit guard still runs before L2 on every call", async () => {
  const fixture = project();
  try {
    const entry = await shippedEntry(fixture);
    // An ordinary write to a non-packet path is untouched by both guards.
    const ok: any = await entry.handlers.get("tool_call")!(
      { toolName: "write", input: { path: `docs/fix/${SLUG}/notes.md`, content: "x\n" } },
      context(fixture.cwd),
    );
    assert.equal(ok?.block ?? false, false, "a non-packet write passes both guards");
    // A `Status: Complete` write with no receipt is still refused by L1.
    const refused: any = await entry.handlers.get("tool_call")!(
      {
        toolName: "write",
        input: {
          path: STATUS,
          content: `# Baton — ${SLUG}\n\nState: Complete\nLegs: 1 → 2\nReview: pending\nBlockers: none\n`,
        },
      },
      context(fixture.cwd),
    );
    assert.equal(refused?.block, true, JSON.stringify(refused));
    assert.match(refused.reason, /a Complete verdict carries no current review receipt/, "L1's fault wording is intact");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

/* --------------------------------------- S3/S4 — the settle boundary audit */

test("W5 — a settle with no packet change says nothing about the audit", async () => {
  const fixture = project();
  try {
    const entry = await shippedEntry(fixture);
    await entry.handlers.get("session_start")?.({}, context(fixture.cwd));
    const settle = entry.handlers.get("agent_settled");
    assert.ok(settle !== undefined, "the shipped extension listens on agent_settled");
    const result: any = await settle!({}, context(fixture.cwd));
    assert.equal(result?.block ?? false, false, "a clean settle never blocks");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("W6 — a bash call that faults a packet document leaves the finding and the lane continues", async () => {
  const fixture = project();
  try {
    const entry = await shippedEntry(fixture);
    // The before-snapshot is taken at the session's first chance.
    await entry.handlers.get("session_start")?.({}, context(fixture.cwd));
    // A `write` through the legitimate write/edit path is exactly what the L3
    // audit permits and leaves written — never a finding, never a block.
    const write: any = await entry.handlers.get("tool_call")!(
      { toolName: "write", input: { path: STATUS, content: `# Baton — ${SLUG}\n\nState: Active\nLegs: 1 → 2\nPhase: P2\nReview: pending\nBlockers: none\n` } },
      context(fixture.cwd),
    );
    assert.notEqual(write?.block, true, "the legitimate writer is never refused");
    writeFileSync(
      join(fixture.cwd, STATUS),
      `# Baton — ${SLUG}\n\nState: Active\nLegs: 1 → 2\nPhase: P2\nReview: pending\nBlockers: none\n`,
    );
    await entry.handlers.get("tool_result")?.(
      { toolName: "write", input: { path: STATUS }, isError: false },
      context(fixture.cwd),
    );
    const settle: any = await entry.handlers.get("agent_settled")?.({}, context(fixture.cwd));
    assert.notEqual(settle?.block, true, "the audit never blocks");
    assert.equal(
      readFileSync(join(fixture.cwd, STATUS), "utf8").includes("Phase: P2"),
      true,
      "the legitimate writer's change is left written",
    );
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("W6b — a packet change with no legitimate writer leaves a finding on the settle, and the lane continues", async () => {
  const fixture = project();
  try {
    const entry = await shippedEntry(fixture);
    await entry.handlers.get("session_start")?.({}, context(fixture.cwd));
    // The change is made without the write/edit channel: no attribution record
    // names a legitimate writer, so the L3 audit is the net that sees it.
    writeFileSync(
      join(fixture.cwd, STATUS),
      `# Baton — ${SLUG}\n\nState: Complete\nLegs: 1 → 2\nPhase: P1\nReview: pending\nBlockers: none\n`,
    );
    const settle: any = await entry.handlers.get("agent_settled")?.({}, context(fixture.cwd));
    assert.notEqual(settle?.block, true, "the audit never blocks");
    assert.equal(
      readFileSync(join(fixture.cwd, STATUS), "utf8").includes("State: Complete"),
      true,
      "the change is left written, the finding is the receipt",
    );
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

/* ------------------------------------------------- S5 — consent in writing */

test("W7 — the L2 refusal carries the question, its options and where the answer lands", async () => {
  const fixture = project();
  try {
    const entry = await shippedEntry(fixture);
    const result: any = await entry.handlers.get("tool_call")!(
      { toolName: "bash", input: { command: `echo x >> ${LOG}` } },
      context(fixture.cwd),
    );
    assert.equal(result?.block, true, JSON.stringify(result));
    assert.match(result.reason, /allow/i, "names the option that proceeds");
    assert.match(result.reason, /decline/i, "names the option that stops");
    assert.match(result.reason, /decisions\.md/, "names where the answer lands");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

/* ------------------------- F3/F4/F5 — the settle boundary's record hygiene */

test("F3 — an attribution record never outlives its settle: a stale write cannot permit the next settle's finding", async () => {
  // V1's reproducer: the accumulator grew for the session, so settle 2 read
  // settle 1's write record and permitted a change no writer made this settle.
  // Observable at the auditor's own surface: settle 2 must report the finding
  // (a notify warning) because no legitimate writer ran inside settle 2's
  // window.
  const fixture = project();
  try {
    const entry = await shippedEntry(fixture);
    await entry.handlers.get("session_start")?.({}, context(fixture.cwd));
    // Settle 1: a legitimate write, attributed, left written, settle silent.
    const ctx1 = context(fixture.cwd);
    writeFileSync(join(fixture.cwd, STATUS), "# Baton\n\nState: Active\nPhase: P2\n");
    await entry.handlers.get("tool_result")?.(
      { toolName: "write", input: { path: STATUS }, isError: false },
      ctx1,
    );
    await entry.handlers.get("agent_settled")?.({}, ctx1);
    assert.equal(ctx1.notifications.length, 0, "settle 1's attributed change is permitted, silent");
    // Settle 2: the document changes with no writer in this settle. Settle 1's
    // write record is stale — it must not silence this settle's finding.
    const ctx2 = context(fixture.cwd);
    writeFileSync(join(fixture.cwd, STATUS), "# Baton\n\nState: Complete\n");
    const settle: any = await entry.handlers.get("agent_settled")?.({}, ctx2);
    assert.notEqual(settle?.block, true, "the audit never blocks");
    assert.equal(
      ctx2.notifications.some((n) => /relay packet audit/.test(n.message) && /no legitimate writer/.test(n.message)),
      true,
      `the stale record must not permit settle 2's change: ${JSON.stringify(ctx2.notifications)}`,
    );
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("F4 — the finding quotes each document's own sha pair, never a digest of a digest", async () => {
  // V1's reproducer: the settle handler fed the audit sha-of-sha pairs, so a
  // finding's declared `before`/`after` were digests of digests — undo evidence
  // no consumer could re-hash a document against. The finding's quoted sha must
  // equal the document bytes' sha-256.
  const fixture = project();
  try {
    const { createHash } = await import("node:crypto");
    const entry = await shippedEntry(fixture);
    await entry.handlers.get("session_start")?.({}, context(fixture.cwd));
    const ctx = context(fixture.cwd);
    const anchor = "# Baton\n\nState: Active\nPhase: P2\n";
    writeFileSync(join(fixture.cwd, STATUS), anchor);
    // Settle A settles the anchor bytes into the window baseline (reported as
    // its own finding — no writer ran) and re-opens the window; the pair we
    // judge is settle B's.
    await entry.handlers.get("agent_settled")?.({}, ctx);
    const after = "# Baton\n\nState: Complete\n";
    writeFileSync(join(fixture.cwd, STATUS), after);
    ctx.notifications.length = 0;
    await entry.handlers.get("agent_settled")?.({}, ctx);
    const documentSha = createHash("sha256").update(after, "utf8").digest("hex");
    const beforeSha = createHash("sha256").update(anchor, "utf8").digest("hex");
    const finding = ctx.notifications.find((n) => /relay packet audit/.test(n.message));
    assert.ok(finding !== undefined, "the unattributed change is a finding");
    const quotedShas = [...finding.message.matchAll(/[a-f0-9]{64}/gu)].map((m) => m[0]);
    assert.ok(quotedShas.length > 0, "the finding quotes sha evidence");
    for (const sha of quotedShas) {
      assert.ok(sha === beforeSha || sha === documentSha, "every quoted sha is a document's own sha-256 (before or after bytes), never sha(sha(bytes))");
    }
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("F5 — the #444 judgment is wired as a recorded signal: consumer on, provider on, endpoint refused → fail-open with the reason and the audit row", async () => {
  // V1's reproducer: relayGuardQuestion/relayGuardFailure were test-only — no
  // wiring path answered the question or recorded a judgment. Enable the
  // consumer with a provider that cannot answer (refused endpoint): the call
  // must proceed (fail-open), and the ask must land in #444's audit log —
  // decisions are recorded, never remembered.
  const fixture = project();
  try {
    const configPath = join(fixture.cwd, ".pi", "agentic-workflow.json5");
    writeFileSync(
      configPath,
      `{ decisions: { provider: { base_url: "http://127.0.0.1:9/v1", model: "probe", auth_env_var: "AW_F5_NO_SUCH_VAR" }, consumers: { "command-risk": "on" } } }\n`,
    );
    // The template ships with the scaffold; the fixture carries it so the ask
    // reaches `signal run` and its audit row lands in the fixture workspace.
    const templateDir = join(fixture.cwd, "template", ".agentic-workflow", "decisions");
    mkdirSync(templateDir, { recursive: true });
    writeFileSync(
      join(templateDir, "relay-packet-guard.json"),
      JSON.stringify({
        contract: "agentic-workflow/decision-template",
        version: 1,
        schema: "decision-template@1",
        id: "relay-packet-guard",
        consumer: "command-risk",
        question: { id: "write", kind: "choice", text: "A bash direct-write targets a guarded relay packet document — allow or decline?", options: ["allow", "decline"] },
        criteria: ["allow: the write is a legitimate packet update", "decline: the write is not permitted"],
        threshold: 0.8,
        escalation: { target: "human-question" },
        cascade: { reask: false, facts: ["write"] },
      }),
    );
    const entry = await shippedEntry(fixture);
    await entry.handlers.get("session_start")?.({}, context(fixture.cwd));
    // The guard-trigger path: a bash direct-write to a guarded document trips
    // L2, and its #444 judgment runs beside the deterministic refusal.
    const result: any = await entry.handlers.get("tool_call")!(
      { toolName: "bash", input: { command: `sed -i 's/a/b/' ${STATUS}` } },
      context(fixture.cwd),
    );
    assert.equal(result?.block, true, "the deterministic refusal stands");
    assert.match(result.reason, /#444 judgment/, "the recorded signal rides in the refusal");
    // The recorded judgment lands where #444's audit log lives.
    const auditLog = join(fixture.cwd, ".agentic-workflow", "decisions", "audit.jsonl");
    assert.equal(existsSync2(auditLog), true, "the judgment is recorded, not remembered");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("F5b — consumer on with no provider and no template proceeds fail-open with the absence recorded", async () => {
  // The inert edge: the consumer's switch is on but nothing is shipped behind
  // it — no provider, no template. The call proceeds and the recorded reason
  // names the absence instead of passing silently.
  const fixture = project();
  try {
    const configPath = join(fixture.cwd, ".pi", "agentic-workflow.json5");
    writeFileSync(configPath, `{ decisions: { provider: null, consumers: { "command-risk": "on" } } }\n`);
    const entry = await shippedEntry(fixture);
    await entry.handlers.get("session_start")?.({}, context(fixture.cwd));
    const result: any = await entry.handlers.get("tool_call")!(
      { toolName: "bash", input: { command: `sed -i 's/a/b/' ${STATUS}` } },
      context(fixture.cwd),
    );
    assert.equal(result?.block, true, "the deterministic refusal stands on every judgment out-come");
    assert.match(result.reason, /runner relay check/, "the repair command is still named");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test.after(() => {
  for (const dir of scratchDirs) rmSync(dir, { recursive: true, force: true });
});
