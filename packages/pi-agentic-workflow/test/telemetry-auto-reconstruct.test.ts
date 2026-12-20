// test-obligation: protects=packages/pi-agentic-workflow/src/telemetry-reconstruct-once.ts obligations=contract,failure-path,boundary
/**
 * telemetry-auto-reconstruct.test.ts — an empty ledger fills itself from Pi's
 * own transcripts, once (issue #855 S11/S12, AC8).
 *
 * Four rules, one case each:
 *
 *  - **The condition is the empty ledger.** A project whose ledger already
 *    carries a row is not touched: the reconstruction is a first-enable fill, not
 *    a reconciliation that runs behind the operator's back.
 *  - **The merge is the #624 merge**, keyed by session id, so a second run adds
 *    nothing.
 *  - **A missing ledger is a skip, not a creation**: the live sink owns creating
 *    the document, and a reconstruction that invented one would decide a
 *    project's grammar for it.
 *  - **A failure is reported, never thrown**: this runs at `session_start`, where
 *    an exception would cost the session its telemetry and its work.
 *
 * Every case drives a throwaway agent directory (`PI_CODING_AGENT_DIR`) and a
 * throwaway project, never the real transcript store.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import { TELEMETRY_SAMPLE_FIELDS } from "@gtrabanco/agentic-workflow-schema";

import { runAutoReconstruct } from "../dist/telemetry-reconstruct-once.js";
import { tempRoot } from "../../../scripts/temp-root.ts";

/** One Pi transcript the reader accepts, written into a throwaway agent store. */
function agentStore(project: string, sessions: string[] = ["sess-one"]): string {
  const agent = tempRoot("telemetry-auto-agent-");
  const dir = path.join(agent, "sessions", "--project--");
  fs.mkdirSync(dir, { recursive: true });
  for (const id of sessions) {
    const lines = [
      { type: "session", id, cwd: project, timestamp: "2026-12-07T09:00:00.000Z" },
      { type: "message", message: { role: "assistant", provider: "nan", model: "glm5.3-flash", usage: { totalTokens: 120, input: 100, output: 20 }, durationMs: 1000 } },
    ];
    fs.writeFileSync(path.join(dir, `${id}.jsonl`), `${lines.map((line) => JSON.stringify(line)).join("\n")}\n`);
  }
  return agent;
}

/** An empty ledger declaring the current grammar, with its published columns. */
function emptyLedger(root: string): string {
  const dir = path.join(root, "docs/workflow");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "TIER_COST.md");
  const columns = [...TELEMETRY_SAMPLE_FIELDS];
  fs.writeFileSync(file, `# Tier cost\n\n\`\`\`text\ntier-cost@3\ncolumn | shape | what it holds\n${columns.map((c) => `${c} | \`x\` | what it holds`).join("\n")}\n\`\`\`\n\n| ${columns.join(" | ")} |\n|${columns.map(() => "---").join("|")}|\n`);
  return file;
}

/** One row in the published column order, with the values a case names. */
function ledgerRow(values: Record<string, unknown>): string {
  return `| ${TELEMETRY_SAMPLE_FIELDS.map((field) => String(values[field] ?? "null")).join(" | ")} |`;
}

test("an empty ledger fills itself from the transcripts, into both destinations", () => {
  const root = tempRoot("telemetry-auto-");
  const ledger = emptyLedger(root);
  const jsonFile = path.join(root, ".pi/.telemetry/sessions.jsonl");
  const agentDir = agentStore(root);
  const reported: string[] = [];

  const result = runAutoReconstruct({ root, ledgerPath: ledger, jsonFile, agentDir, report: (message) => reported.push(message) });
  assert.equal(result.status, "merged");
  assert.equal(result.reconstructed, 1);
  assert.match(fs.readFileSync(ledger, "utf8"), /pi:reconstruct=sess-one/);
  assert.match(fs.readFileSync(jsonFile, "utf8"), /"source":"pi:reconstruct=sess-one"/);
  assert.deepEqual(reported, [], "a clean fill says nothing");

  const again = runAutoReconstruct({ root, ledgerPath: ledger, jsonFile, agentDir, report: () => {} });
  assert.equal(again.status, "skipped", "the ledger is no longer empty: the once is once");
  assert.equal(fs.readFileSync(jsonFile, "utf8").trim().split("\n").length, 1, "and nothing was written twice");
});

test("a ledger that already carries a row is left alone, even with transcripts waiting", () => {
  const root = tempRoot("telemetry-auto-busy-");
  const ledger = emptyLedger(root);
  fs.appendFileSync(ledger, `${ledgerRow({ unit: "383-measured-acceptance", observed: "2026-12-01", source: "pi:session=abc" })}\n`);
  const jsonFile = path.join(root, ".pi/.telemetry/sessions.jsonl");
  const agentDir = agentStore(root);
  const result = runAutoReconstruct({ root, ledgerPath: ledger, jsonFile, agentDir, report: () => {} });
  assert.equal(result.status, "skipped");
  assert.equal(fs.existsSync(jsonFile), false, "nothing was written anywhere");
});

test("a project with no ledger is a skip: the live sink owns creating that document", () => {
  const root = tempRoot("telemetry-auto-noledger-");
  const result = runAutoReconstruct({
    root,
    ledgerPath: path.join(root, "docs/workflow/TIER_COST.md"),
    jsonFile: path.join(root, ".pi/.telemetry/sessions.jsonl"),
    agentDir: agentStore(root),
    report: () => {},
  });
  assert.equal(result.status, "skipped");
  assert.equal(fs.existsSync(path.join(root, "docs")), false);
});

test("a ledger the reader refuses is reported, never thrown", () => {
  const root = tempRoot("telemetry-auto-broken-");
  fs.mkdirSync(path.join(root, "docs/workflow"), { recursive: true });
  const ledger = path.join(root, "docs/workflow/TIER_COST.md");
  fs.writeFileSync(ledger, "# Tier cost\n\nnothing that declares a grammar\n");
  const reported: string[] = [];
  const result = runAutoReconstruct({
    root,
    ledgerPath: ledger,
    jsonFile: path.join(root, ".pi/.telemetry/sessions.jsonl"),
    agentDir: agentStore(root),
    report: (message) => reported.push(message),
  });
  assert.equal(result.status, "failed");
  assert.equal(reported.length, 1, "the operator hears it once");
  assert.match(reported[0], /telemetry/);
  assert.equal(fs.existsSync(path.join(root, ".pi/.telemetry/sessions.jsonl")), false, "a failed run writes nothing");
});

test("a transcript store with nothing new merges nothing and says so", () => {
  const root = tempRoot("telemetry-auto-empty-store-");
  const ledger = emptyLedger(root);
  const result = runAutoReconstruct({
    root,
    ledgerPath: ledger,
    jsonFile: path.join(root, ".pi/.telemetry/sessions.jsonl"),
    agentDir: tempRoot("telemetry-auto-no-sessions-"),
    report: () => {},
  });
  assert.equal(result.status, "merged");
  assert.equal(result.reconstructed, 0);
});
