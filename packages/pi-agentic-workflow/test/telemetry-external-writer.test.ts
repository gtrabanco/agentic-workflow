// test-obligation: protects=packages/pi-agentic-workflow/src/telemetry-external-writer.ts obligations=contract,failure-path
/**
 * telemetry-external-writer.test.ts — the operator's own egress (issue #855
 * S14, AC17).
 *
 * The operator declares a program; this sink hands it the sample. Two rules:
 *
 *  - **What it receives is what the posture allows.** The payload is the sample
 *    object exactly as the accumulator emitted it — post-opt-out, so a disabled
 *    stat is `null` rather than a value the operator switched off, and no field
 *    carries prompt text, model output, a diff or file content.
 *  - **A failure is a refusal the accumulator can report.** A writer that exits
 *    non-zero throws with the program, the exit code and the tail of its stderr,
 *    so the one channel that reports sink failures names what happened instead
 *    of leaving a silent gap.
 *
 * Red-first: the module this suite imports does not exist until P5 lands.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import { createExternalWriterSink } from "../dist/telemetry-external-writer.js";
import { tempRoot } from "../../../scripts/temp-root.ts";

/** One published sample, with the fields a case overrides. */
function sample(overrides: Record<string, unknown> = {}) {
  return {
    unit: "855-telemetry-analytics",
    phase: "execute-phase",
    version: "5.0.1",
    model: "glm5.3-flash",
    changed_paths: 4,
    tokens: null,
    turns: 3,
    input_tokens: 600,
    output_tokens: 300,
    cache_read_tokens: 60,
    cache_write_tokens: 20,
    reasoning_tokens: 20,
    model_ms: 900,
    tool_ms: 60,
    observed: "2026-12-07",
    source: "pi:session=abc",
    provider: "nan",
    pr: 856,
    issue: 855,
    title: "telemetry analytics",
    started_at: "2026-12-07T09:00:00Z",
    ended_at: "2026-12-07T10:00:00Z",
    duration_ms: 3_600_000,
    subcommands: "execute-phase",
    skills: "execute-phase",
    tools: "bash,edit",
    mcps: "serena",
    ...overrides,
  };
}

/** A writer program the test owns: `cat > <file>` with the pinned node. */
function writerScript(body: string): { root: string; file: string } {
  const root = tempRoot("telemetry-writer-");
  const file = path.join(root, "writer.mjs");
  fs.writeFileSync(file, body);
  return { root, file };
}

test("the declared writer receives the sample as one JSON line, post-opt-out", () => {
  const out = path.join(tempRoot("telemetry-writer-out-"), "payload.jsonl");
  const { file } = writerScript(`
    import fs from "node:fs";
    let text = "";
    process.stdin.on("data", (chunk) => { text += chunk; });
    process.stdin.on("end", () => { fs.appendFileSync(${JSON.stringify(out)}, text); });
  `);
  const sink = createExternalWriterSink({ command: process.execPath, args: [file], timeoutMs: 10_000 });
  assert.equal(sink.name, "external-writer");
  sink.write(sample());
  const lines = fs.readFileSync(out, "utf8").trim().split("\n");
  assert.equal(lines.length, 1, "one sample is one line");
  const payload = JSON.parse(lines[0]) as Record<string, unknown>;
  assert.equal(payload.tokens, null, "a disabled stat travels as the absence it is, never as a value the operator switched off");
  assert.equal(payload.pr, 856);
  assert.equal(payload.duration_ms, 3_600_000, "the widened window travels too");
  assert.equal("prompt" in payload, false, "nothing content-shaped can travel: the sample carries none");
});

test("a writer that cannot run throws a refusal naming it, so the accumulator can report it", () => {
  const sink = createExternalWriterSink({ command: path.join(tempRoot("telemetry-writer-missing-"), "nope"), args: [] });
  assert.throws(() => sink.write(sample()), /external writer .*could not run/);
});

test("a writer that exits non-zero throws with its code and the tail of its stderr", () => {
  const { file } = writerScript(`
    process.stdin.resume();
    process.stdin.on("end", () => { process.stderr.write("no more quota\\n"); process.exit(3); });
  `);
  const sink = createExternalWriterSink({ command: process.execPath, args: [file] });
  assert.throws(() => sink.write(sample()), (error: unknown) => {
    const message = (error as Error).message;
    assert.match(message, /exited 3/);
    assert.match(message, /no more quota/);
    return true;
  });
});
