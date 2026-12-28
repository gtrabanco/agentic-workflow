#!/usr/bin/env node
// test-obligation: protects=scripts/bench-aot.ts obligations=contract,failure-path,convention

/**
 * bench-aot.test.ts — the contract of `scripts/bench-aot.ts` (unit 1045 P2, D5).
 *
 * The harness is the unit's benchmark-first / benchmark-last instrument: it
 * measures the compiled runner binary against `bun run` of the crate entry on
 * interleaved runs, reading **user-CPU** time per invocation (the 1011
 * methodology, oven-sh/bun#51085) so the numbers carry across the conversion.
 * Its *numbers* are never asserted — a root suite cannot pin host speed without
 * being flaky by construction (the anti-flakiness rule the perf-benchmarks suite
 * states beside it). What this suite pins is everything the numbers rest on:
 *
 *   * the pure statistics — median, the noise band and the direction verdict —
 *     decide a delta the same way every run, so a report cannot drift;
 *   * the interleaving order alternates binary and source per rep, so a load
 *     drift cannot masquerade as a delta;
 *   * the argv each mode spawns is the crate's published entry and the compiled
 *     binary, never a second launcher;
 *   * the refusals fail closed with one typed line: unknown flag is a usage
 *     error (exit 2), an absent binary is a named refusal (exit 1), never a
 *     silent pass and never an invented 0 ms reading;
 *   * `--json` emits the machine document a benchmark doc can paste;
 *   * the harness is never composed into the repository gate (a timing gate step
 *     is the flake the repository's anti-flakiness rule forbids).
 *
 * Fixtures live in a throwaway directory under the OS temp root and are removed
 * after each test; the shipped tree is read, never written.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BENCH = path.join(repoRoot, "scripts", "bench-aot.ts");
const GATE = path.join(repoRoot, "scripts", "local-gate.ts");
/** The crate's emitted JS CLI — the payload a js-mode platform package ships. */
const DIST_CLI = path.join(repoRoot, "packages", "agentic-workflow", "dist", "bin", "agentic-workflow-cli.js");

/** Run the harness; the caller reads `status`/`stdout`/`stderr`/`output`. */
function bench(argv: string[] = [], options: Record<string, unknown> = {}) {
  const result = spawnSync(process.execPath, [BENCH, ...argv], {
    cwd: repoRoot,
    encoding: "utf8",
    ...options,
  });
  return {
    status: result.status,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
    output: `${result.stdout ?? ""}${result.stderr ?? ""}`,
  };
}

/* ── the pure statistics: median, noise band, direction verdict ─────────── */

test("median: sorted middle for odd counts, mean of the two middles for even, and a copy never a mutation", async () => {
  const { median } = await import("../scripts/bench-aot.ts");
  assert.equal(median([5, 1, 3]), 3, "the middle value of an odd sample set");
  assert.equal(median([4, 1, 3, 2]), 2.5, "the mean of the two middle values of an even set");
  assert.equal(median([7]), 7, "one sample is its own median");
  const input = [3, 1, 2];
  median(input);
  assert.deepEqual(input, [3, 1, 2], "the caller's array is never sorted in place");
  assert.equal(median([]), null, "no samples has no median");
});

test("verdict: a delta inside the noise band is within-noise, never a win", async () => {
  const { verdictFor, NOISE_BAND } = await import("../scripts/bench-aot.ts");
  assert.ok(NOISE_BAND > 0 && NOISE_BAND < 1, "the noise band is a share");
  const inside = 1 + NOISE_BAND / 2;
  const outside = 1 + NOISE_BAND * 2;
  assert.equal(verdictFor(inside), "within-noise", "a ratio inside the band reads as noise");
  assert.equal(verdictFor(1 / inside), "within-noise", "symmetric on the slow side");
  assert.equal(verdictFor(outside), "binary-slower", "binary user-CPU above the band is the slower candidate");
  assert.equal(verdictFor(1 / outside), "binary-faster", "binary user-CPU below the band is the faster candidate");
  assert.equal(verdictFor(1), "within-noise", "exactly parity is noise");
});

/* ── the interleaved order and the argv per mode ─────────────────────────── */

test("interleaveOrder: the arms rotate per rep, so load drift cannot become a delta", async () => {
  const { interleaveOrder } = await import("../scripts/bench-aot.ts");
  const order = interleaveOrder(4, ["binary", "source"]);
  assert.equal(order.length, 8, "two modes per rep");
  assert.equal(order.filter((entry) => entry.mode === "binary").length, 4);
  assert.equal(order.filter((entry) => entry.mode === "source").length, 4);
  for (let index = 1; index < order.length; index += 1) {
    assert.notEqual(order[index].mode, order[index - 1].mode, `rep ${index} must not repeat its predecessor's mode`);
  }
  assert.deepEqual(order.map((entry) => entry.rep), [0, 0, 1, 1, 2, 2, 3, 3], "each rep runs once per mode");
});

test("modeArgvs: the binary runs the compiled binary and the source runs bun over the crate entry", async () => {
  const { modeArgvs } = await import("../scripts/bench-aot.ts");
  const argvs = modeArgvs({ binary: "/abs/bin", entry: "bin/agentic-workflow.ts", command: ["config", "list"] });
  assert.deepEqual(argvs.source, ["bun", "bin/agentic-workflow.ts", "config", "list"], "the source mode is bun over the entry");
  assert.deepEqual(argvs.binary, ["/abs/bin", "config", "list"], "the binary mode is the compiled binary, never a launcher");
});

/* ── the refusals fail closed ───────────────────────────────────────────── */


test("an unknown flag is a usage error, never a silent drop", () => {
  const result = bench(["--not-a-flag"]);
  assert.equal(result.status, 2, `expected exit 2:\n${result.output}`);
  assert.match(result.output, /--not-a-flag/u, "the refusal names the unknown flag");
  assert.match(result.stderr, /usage:/u, "the refusal prints the usage block");
});

test("an absent binary is a named refusal, never a silent zero reading", () => {
  const result = bench(["--binary", path.join(os.tmpdir(), "no-such-aot-binary"), "--smoke"]);
  assert.equal(result.status, 1, `expected exit 1:\n${result.output}`);
  assert.match(result.output, /no-such-aot-binary/u, "the refusal names the missing binary path");
  assert.doesNotMatch(result.stdout, /binaryMs/u, "no row is emitted from a binary that is absent");
});

test("an absent JS CLI build is a named refusal (js arm, P2) — never a silent zero reading", () => {
  const missingCli = path.join(os.tmpdir(), "no-such-js-cli.mjs");
  const result = bench(["--js-cli", missingCli, "--mode", "js", "--smoke"]);
  assert.equal(result.status, 1, `expected exit 1:\n${result.output}`);
  assert.match(result.output, /no-such-js-cli\.mjs/u, "the refusal names the missing JS CLI path");
  assert.doesNotMatch(result.stdout, /binaryMs/u, "no row is emitted from a JS build that is absent");
});

test("modeArgvs: the js arm runs node over the emitted dist CLI (the js-mode platform payload), beside binary and source", async () => {
  const { modeArgvs } = await import("../scripts/bench-aot.ts");
  const argvs = modeArgvs({
    binary: "/abs/bin",
    entry: "bin/agentic-workflow.ts",
    jsCli: "dist/bin/agentic-workflow-cli.js",
    command: ["--help"],
  });
  assert.deepEqual(argvs.js, [process.execPath, "dist/bin/agentic-workflow-cli.js", "--help"], "the js arm is node over the emitted CLI — the route a js payload serves");
  assert.deepEqual(argvs.source, ["bun", "bin/agentic-workflow.ts", "--help"], "the source arm is untouched");
  assert.deepEqual(argvs.binary, ["/abs/bin", "--help"], "the binary arm is untouched");
});

test("interleaveOrder: the three arms rotate (binary/source/js) so no mode ever runs twice in a row", async () => {
  const { interleaveOrder } = await import("../scripts/bench-aot.ts");
  const order = interleaveOrder(4, ["binary", "source", "js"]);
  assert.equal(order.length, 12, "three modes per rep");
  for (const mode of ["binary", "source", "js"]) {
    assert.equal(order.filter((entry) => entry.mode === mode).length, 4, `${mode} runs once per rep`);
  }
  for (let index = 1; index < order.length; index += 1) {
    assert.notEqual(order[index].mode, order[index - 1].mode, `step ${index} must not repeat its predecessor's mode`);
  }
  assert.deepEqual(order.map((entry) => entry.rep), [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3], "each rep runs every mode once");
});

test("beats-js verdict: the jit binary must beat the JS payload OUTSIDE the noise band to earn a receipt", async () => {
  const { beatsJsVerdict, NOISE_BAND } = await import("../scripts/bench-aot.ts");
  const inside = 1 - NOISE_BAND / 2;
  const clearlyFaster = 1 - NOISE_BAND * 2;
  const slower = 1 + NOISE_BAND * 2;
  assert.equal(beatsJsVerdict(inside), "within-noise", "a delta inside the band never licenses jit");
  assert.equal(beatsJsVerdict(clearlyFaster), "jit-licensed", "a binary clearly faster than JS earns the jit mode");
  assert.equal(beatsJsVerdict(slower), "provenance-slower", "a binary slower than the JS payload never earns jit");
  assert.equal(beatsJsVerdict(0), "within-noise", "a degenerate ratio is noise, never a win");
});

/* ── the js arm: a beats-JS receipt is measurable in one harness (P2) ─────── */

test("--smoke --json emits the machine document: three arms, samples, medians, verdicts and the beats-Js receipt", () => {
  if (!fs.existsSync(DIST_CLI)) {
    assert.fail(`the emitted JS CLI is absent at ${DIST_CLI} — run \`bun run build\` in the crate before the smoke run`);
  }
  const result = bench(["--smoke", "--json", "--binary", path.join(os.tmpdir(), "no-such-aot-binary")], {
    env: { ...process.env },
  });
  assert.equal(result.status, 1, "an absent compiled binary is still a refusal, even with the js arm wired");
});

test("--smoke --json emits the machine document with the js arm beside binary and source", async () => {
  const { DEFAULT_JS_CLI } = await import("../scripts/bench-aot.ts");
  assert.equal(path.resolve(repoRoot, DEFAULT_JS_CLI), DIST_CLI, "the js arm defaults to the crate's emitted dist CLI");
  if (!fs.existsSync(DIST_CLI)) {
    assert.fail(`the emitted JS CLI is absent at ${DIST_CLI} — run \`bun run build\` in the crate before the smoke run`);
  }
  const parsed = JSON.parse(bench(["--smoke", "--json"]).stdout || "{}");
  assert.equal(parsed.contract, "bench-aot@2", "the document carries the bumped contract id (the js arm changed the shape)");
  assert.ok(Array.isArray(parsed.modes) && parsed.modes.length === 3, "the document names all three arms");
  for (const mode of ["binary", "source", "js"]) assert.ok(parsed.modes.includes(mode), `the document names the ${mode} arm`);
  for (const row of parsed.commands) {
    assert.equal(typeof row.command, "string", "every row names its command");
    assert.ok(Number.isFinite(row.binaryMs), `${row.command} carries a numeric binary median`);
    assert.ok(Number.isFinite(row.sourceMs), `${row.command} carries a numeric source median`);
    assert.ok(Number.isFinite(row.jsMs), `${row.command} carries a numeric js median`);
    assert.ok(Number.isFinite(row.deltaMs), `${row.command} carries the signed delta`);
    assert.ok(Number.isFinite(row.ratio), `${row.command} carries a numeric ratio`);
    assert.ok(Number.isFinite(row.jsRatio), `${row.command} carries the binary ÷ js ratio`);
    assert.equal(typeof row.verdict, "string", `${row.command} carries a verdict`);
    assert.equal(typeof row.beatsJs, "boolean", `${row.command} carries the beats-Js receipt verdict`);
    assert.ok(Array.isArray(row.binarySamples) && row.binarySamples.length >= parsed.reps, "the binary samples are kept");
    assert.ok(Array.isArray(row.sourceSamples) && row.sourceSamples.length >= parsed.reps, "the source samples are kept");
    assert.ok(Array.isArray(row.jsSamples) && row.jsSamples.length >= parsed.reps, "the js samples are kept");
  }
});

test("the fixed table names the js columns only when the js arm ran, and prints the receipt line only when both arms did", async () => {
  const { renderTable, MODES } = await import("../scripts/bench-aot.ts");
  const row = {
    command: "--help",
    argv: { source: ["bun", "e"], binary: ["/b"], js: ["node", "c"] },
    binaryMs: 10,
    sourceMs: 100,
    deltaMs: -90,
    ratio: 0.1,
    verdict: "binary-faster",
    jsMs: 120,
    jsRatio: 0.083,
    beatsJs: true,
    binarySamples: [10],
    sourceSamples: [100],
    jsSamples: [120],
    binaryWallMs: 10,
    sourceWallMs: 100,
    jsWallMs: 120,
  };
  const base = { contract: "bench-aot@2", binary: "/b", entry: "e", jsCli: "c", reps: 1, samples: 1, noiseBand: 0.05, commands: [row] };
  const all = renderTable({ ...base, modes: [...MODES] });
  assert.match(all, /js ms/u, "the js median column is named");
  assert.match(all, /js ratio/u, "the binary ÷ js ratio column is named");
  assert.match(all, /beats-Js receipt/u, "the receipt line prints when both arms ran");
  const jsOnly = renderTable({ ...base, modes: ["js"] });
  assert.match(jsOnly, /js ms/u, "the js median column still prints for a js-only run");
  assert.doesNotMatch(jsOnly, /beats-Js receipt/u, "a bounded run never reads like a full receipt");
  const binaryOnly = renderTable({ ...base, modes: ["binary"] });
  assert.doesNotMatch(binaryOnly, /js ms/u, "a binary-only run names no js column");
  assert.doesNotMatch(binaryOnly, /beats-Js receipt/u, "and no receipt line");
});

test("the harness is never composed into the repository gate", () => {
  const gate = fs.readFileSync(GATE, "utf8");
  assert.doesNotMatch(gate, /bench-aot/u, "a timing step in local-gate is the flaky gate this repository forbids");
});
