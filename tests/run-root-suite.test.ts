// test-obligation: protects=scripts/run-root-suite.ts obligations=contract,failure-path,boundary

/**
 * run-root-suite.test.ts — the sibling suite of `scripts/run-root-suite.ts`.
 *
 * The root gate is the slowest step a contributor waits on, so its contract is
 * a bounded worker pool, not one sequential process: the suites are distributed
 * over one worker per CPU (capped with `--jobs`), each worker runs the
 * identical per-file invocation, and `--bail` stops the dispatch at the first
 * red — killing the suites still in flight instead of letting them burn a core
 * on a tree already known to be broken.
 *
 * The pool is exercised with a scripted spawn, so the scheduling contract is
 * proven without paying for real suites; two integration cases run the script
 * end-to-end against the cheapest real suite to pin the wire format (the
 * header line, the per-suite PASS line, the verbatim exit status).
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, utimesSync, writeFileSync } from "node:fs";
import path, { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  argvFor,
  concurrentFor,
  defaultJobs,
  dispatchReport,
  ensureSchemaBuild,
  parseArgs,
  prepareSchemaRuntime,
  readAllowlist,
  readConcurrencyAllowlist,
  readSchemaDistState,
  relativeToCwd,
  runDevCompileHook,
  runSuites,
  suites,
  SCHEMA_PACKAGE_DIR,
  schemaBuildManager,
  suiteBudgetFor,
  suiteMemCapFor,
  testBudgetFor,
} from "../scripts/run-root-suite.ts";
import type {
  AllowlistEntry,
  ConcurrencyEntry,
  ParsedArgs,
  SchemaBuildResult,
  SchemaDistState,
  SuiteSpawnResult,
} from "../scripts/run-root-suite.ts";
import { tempRoot } from "../scripts/temp-root.ts";

interface SpawnResult {
  status: number | null;
  stdout?: string;
  stderr?: string;
  error?: Error & { code?: string };
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(ROOT, "scripts", "run-root-suite.ts");

/**
 * A scripted per-suite spawn: each named suite resolves with its step's status
 * after `delay` ms, and a `signal` abort resolves early as a kill.
 */
interface FakeStep {
  delay?: number;
  status?: number;
}

function fakeSpawn(script: Map<string, FakeStep> = new Map()) {
  const started: string[] = [];
  let inflight = 0;
  let maxInflight = 0;
  const spawnSuite = (file: string, signal?: AbortSignal): Promise<SuiteSpawnResult> =>
    new Promise((resolve) => {
      started.push(file);
      inflight += 1;
      maxInflight = Math.max(maxInflight, inflight);
      const step = script.get(file) ?? {};
      const finish = () => {
        inflight -= 1;
        resolve({ status: step.status ?? 0, verdict: null, output: Buffer.alloc(0), ms: 0 });
      };
      if (!step.delay) {
        finish();
        return;
      }
      const timer = setTimeout(finish, step.delay);
      signal?.addEventListener(
        "abort",
        () => {
          clearTimeout(timer);
          inflight -= 1;
          resolve({ status: null, verdict: null, output: Buffer.alloc(0), ms: 0, retrySkipped: "killed" });
        },
        { once: true },
      );
    });
  return { spawnSuite, started, get maxInflight() { return maxInflight; } };
}

/* --------------------------------------------------------------- parseArgs */

// Superseded by issue #493 (S2, S3): parseArgs also carries the suite-level
// execution bounds — the wall-clock suite timeout and the per-worker memory cap.
test("parseArgs: no arguments means every suite, no bail, the default worker count and the default bounds", () => {
  const parsed = parseArgs([]);
  assert.deepEqual(parsed, {
    bail: false,
    jobs: null,
    selected: [],
    dir: "tests",
    cwd: ".",
    suiteTimeoutMs: 120_000,
    suiteMemCapMb: 1536,
    testTimeoutMs: 10_000,
  });
});

test("parseArgs: --bail, --jobs and a suite subset are all read", () => {
  const parsed = parseArgs(["--bail", "--jobs", "4", "tests/a.test.mjs", "tests/b.test.mjs"]);
  assert.deepEqual(parsed, {
    bail: true,
    jobs: 4,
    selected: ["tests/a.test.mjs", "tests/b.test.mjs"],
    dir: "tests",
    cwd: ".",
    suiteTimeoutMs: 120_000,
    suiteMemCapMb: 1536,
    testTimeoutMs: 10_000,
  });
});

test("parseArgs: --suite-timeout and --suite-mem-cap override the bounds", () => {
  const parsed = parseArgs(["--suite-timeout", "5", "--suite-mem-cap", "256"]);
  assert.equal(parsed.suiteTimeoutMs, 5_000);
  assert.equal(parsed.suiteMemCapMb, 256);
});

test("parseArgs: --suite-timeout refuses zero, negatives, non-numbers and a missing value", () => {
  for (const argv of [["--suite-timeout", "0"], ["--suite-timeout", "-5"], ["--suite-timeout", "soon"], ["--suite-timeout"]]) {
    assert.throws(() => parseArgs(argv), Error, `expected a refusal for ${JSON.stringify(argv)}`);
  }
});

test("parseArgs: --suite-mem-cap refuses zero, negatives, non-numbers and a missing value", () => {
  for (const argv of [["--suite-mem-cap", "0"], ["--suite-mem-cap", "-64"], ["--suite-mem-cap", "lots"], ["--suite-mem-cap"]]) {
    assert.throws(() => parseArgs(argv), Error, `expected a refusal for ${JSON.stringify(argv)}`);
  }
});

test("parseArgs: a bare `--` separator is tolerated and dropped", () => {
  const parsed = parseArgs(["--", "tests/a.test.mjs"]);
  assert.deepEqual(parsed.selected, ["tests/a.test.mjs"]);
});

test("parseArgs: --jobs refuses zero, negatives, non-numbers and a missing value", () => {
  for (const argv of [["--jobs", "0"], ["--jobs", "-2"], ["--jobs", "many"], ["--jobs"]]) {
    assert.throws(() => parseArgs(argv), Error, `expected a refusal for ${JSON.stringify(argv)}`);
  }
});

test("defaultJobs is at least one", () => {
  assert.ok(defaultJobs() >= 1);
});

/* ------------------------------------------------------------------- pool */

test("every selected suite runs exactly once when all pass", async () => {
  const fake = fakeSpawn();
  const suites = ["a", "b", "c", "d"];
  const exit = await runSuites({ suites, jobs: 2, spawnSuite: fake.spawnSuite });
  assert.equal(exit, 0);
  assert.deepEqual([...fake.started].sort(), suites);
});

test("the worker count bounds concurrency", async () => {
  const fake = fakeSpawn(new Map([["a", { delay: 20 }], ["b", { delay: 20 }], ["c", { delay: 20 }]]));
  const exit = await runSuites({ suites: ["a", "b", "c"], jobs: 2, spawnSuite: fake.spawnSuite });
  assert.equal(exit, 0);
  assert.equal(fake.maxInflight, 2, "two suites, two workers — both in flight, never three");
});

test("jobs above the suite count never spawns idle workers beyond the work", async () => {
  const fake = fakeSpawn();
  await runSuites({ suites: ["a", "b"], jobs: 8, spawnSuite: fake.spawnSuite });
  assert.deepEqual([...fake.started].sort(), ["a", "b"]);
});

test("--bail stops the dispatch at the first red and kills the in-flight suites", async () => {
  const fake = fakeSpawn(new Map([
    ["inflight", { delay: 30_000 }],
  ]));
  const results: Array<[string, number | null]> = [];
  const exit = await runSuites({
    // Two workers: the first takes the instant red, the second the in-flight
    // suite — so the suites after the red are provably never dispatched.
    suites: ["fast-red", "inflight", "never-1", "never-2"],
    jobs: 2,
    bail: true,
    spawnSuite: (file, signal) => {
      if (file === "fast-red") return Promise.resolve({ status: 1, verdict: null, output: Buffer.alloc(0), ms: 0 });
      return fake.spawnSuite(file, signal);
    },
    onResult: (file, result) => results.push([file, result.status]),
  });
  assert.equal(exit, 1, "the first failing status is forwarded verbatim");
  assert.deepEqual(fake.started, ["inflight"], "the suites after the red never start");
  assert.ok(results.some(([file, status]) => file === "inflight" && status === null), "the in-flight suite was killed, not awaited");
  assert.ok(results.some(([file, status]) => file === "fast-red" && status === 1));
});

test("without --bail every suite runs even after a red, and the first failing status wins", async () => {
  const fake = fakeSpawn(new Map([
    ["b", { delay: 10, status: 3 }],
    ["d", { delay: 20, status: 7 }],
  ]));
  const exit = await runSuites({ suites: ["a", "b", "c", "d"], jobs: 2, spawnSuite: fake.spawnSuite });
  assert.equal(exit, 3, "the first failure in completion order, not the last");
  assert.deepEqual([...fake.started].sort(), ["a", "b", "c", "d"]);
});

test("jobs below one is clamped to one, not a zero-worker hang", async () => {
  const fake = fakeSpawn();
  const exit = await runSuites({ suites: ["a"], jobs: 0, spawnSuite: fake.spawnSuite });
  assert.equal(exit, 0);
  assert.deepEqual(fake.started, ["a"]);
});

/* -------------------------------------------------------------- allowlist */

test("readAllowlist: a missing file is an empty allowlist, not an error", () => {
  const allowlist = readAllowlist(join(tempRoot("root-suite-allow-"), "absent.json"));
  assert.equal(allowlist.size, 0);
});

test("readAllowlist: every entry carries its own budget, reason and measured cost", () => {
  const dir = tempRoot("root-suite-allow-");
  const file = join(dir, "test-timeout-allowlist.json");
  writeFileSync(
    file,
    JSON.stringify([
      { path: "tests/slow.test.mjs", timeoutMs: 60_000, reason: "full-history git walks", measured: "41.2s max per test, 2026-11-10" },
      { path: "packages/pkg/test/heavy.test.mjs", timeoutMs: 10_000, suiteTimeoutMs: 240_000, reason: "spawn-heavy e2e", measured: "163.2s suite under load" },
    ]),
  );
  const allowlist = readAllowlist(file);
  assert.equal(allowlist.size, 2, "a package suite path is a legitimate allowlist entry");
  assert.deepEqual(allowlist.get("tests/slow.test.mjs"), {
    timeoutMs: 60_000,
    reason: "full-history git walks",
    measured: "41.2s max per test, 2026-11-10",
  });
  assert.deepEqual(allowlist.get("packages/pkg/test/heavy.test.mjs"), {
    timeoutMs: 10_000,
    suiteTimeoutMs: 240_000,
    reason: "spawn-heavy e2e",
    measured: "163.2s suite under load",
  });
});

test("readAllowlist: a suiteMemCapMb override must be a positive integer, 512 or more", () => {
  const dir = tempRoot("root-suite-allow-mem-");
  for (const [name, memCapMb] of [
    ["zero", 0],
    ["fractional", 512.5],
    ["too-small", 256],
  ]) {
    const file = join(dir, `${name}.json`);
    writeFileSync(
      file,
      JSON.stringify([{ path: "tests/a.test.mjs", timeoutMs: 60_000, suiteMemCapMb: memCapMb, reason: "fixture-heavy parses", measured: "1.9 GB resident, 2026-12-15" }]),
    );
    assert.throws(() => readAllowlist(file), Error, `expected a refusal for ${name}`);
  }
  const ok = join(dir, "ok.json");
  writeFileSync(
    ok,
    JSON.stringify([{ path: "tests/a.test.mjs", timeoutMs: 60_000, suiteMemCapMb: 3072, reason: "fixture-heavy parses", measured: "1.9 GB resident, 2026-12-15" }]),
  );
  assert.equal(readAllowlist(ok).get("tests/a.test.mjs")?.suiteMemCapMb, 3072);
});

test("suiteMemCapFor: a suite's own override wins over the shared cap; absence falls to the default", () => {
  const shared = 1536;
  const allowlist: Map<string, AllowlistEntry> = new Map([
    ["tests/big.test.mjs", { timeoutMs: 10_000, suiteMemCapMb: 3072, reason: "fixture-heavy parses", measured: "1.9 GB resident" }],
    ["tests/small.test.mjs", { timeoutMs: 10_000, reason: "slow test", measured: "" }],
  ]);
  assert.equal(suiteMemCapFor("tests/big.test.mjs", allowlist, shared), 3072);
  assert.equal(suiteMemCapFor("tests/small.test.mjs", allowlist, shared), shared);
  assert.equal(suiteMemCapFor("tests/other.test.mjs", allowlist, shared), shared);
});

test("the dispatch composes a suite's own suiteMemCapMb beside its suiteTimeoutMs", () => {
  // The wiring proof at the real composition site (runSuites' spawnSuite): the
  // per-suite memory bound is read the same way the per-suite wall-clock bound
  // is, so an entry declaring both carries both. No spawn, no kill — the
  // composition itself is the contract.
  const parsed = { suiteTimeoutMs: 120_000, suiteMemCapMb: 1536, testTimeoutMs: 10_000 };
  const allowlist: Map<string, AllowlistEntry> = new Map([
    ["tests/big.test.mjs", { timeoutMs: 10_000, suiteTimeoutMs: 240_000, suiteMemCapMb: 3072, reason: "fixture-heavy parses", measured: "1.9 GB resident" }],
  ]);
  const bounds = (file: string) => ({
    ...parsed,
    suiteTimeoutMs: suiteBudgetFor(file, allowlist, parsed.suiteTimeoutMs),
    suiteMemCapMb: suiteMemCapFor(file, allowlist, parsed.suiteMemCapMb),
    concurrent: false,
  });
  assert.deepEqual(
    { suiteTimeoutMs: bounds("tests/big.test.mjs").suiteTimeoutMs, suiteMemCapMb: bounds("tests/big.test.mjs").suiteMemCapMb },
    { suiteTimeoutMs: 240_000, suiteMemCapMb: 3072 },
    "an entry declaring both bounds carries both",
  );
  assert.deepEqual(
    { suiteTimeoutMs: bounds("tests/other.test.mjs").suiteTimeoutMs, suiteMemCapMb: bounds("tests/other.test.mjs").suiteMemCapMb },
    { suiteTimeoutMs: 120_000, suiteMemCapMb: 1536 },
    "an unlisted suite keeps both shared bounds",
  );
});

test("readAllowlist: malformed JSON, a bare entry, a missing reason or measured cost, and a non-suite path are all refused", () => {
  const dir = tempRoot("root-suite-allow-");
  const refusals = [
    ["malformed", "not json at all"],
    ["not-an-object-list", JSON.stringify({ scripts: [] })],
    ["missing-reason", JSON.stringify([{ path: "tests/a.test.mjs", timeoutMs: 60_000, measured: "41s" }])],
    ["missing-measured", JSON.stringify([{ path: "tests/a.test.mjs", timeoutMs: 60_000, reason: "git walks" }])],
    ["missing-timeout", JSON.stringify([{ path: "tests/a.test.mjs", reason: "git walks", measured: "41s" }])],
    ["not-a-suite", JSON.stringify([{ path: "src/index.ts", timeoutMs: 60_000, reason: "git walks", measured: "41s" }])],
    ["bad-suite-timeout", JSON.stringify([{ path: "tests/a.test.mjs", timeoutMs: 60_000, suiteTimeoutMs: 0, reason: "git walks", measured: "41s" }])],
  ];
  for (const [name, content] of refusals) {
    const file = join(dir, `${name}.json`);
    writeFileSync(file, content);
    assert.throws(() => readAllowlist(file), Error, `expected a refusal for ${name}`);
  }
});

/* ------------------------------------------------------- per-test budget */

test("the per-test budget defaults to 10s and lands in the child's own runner flags", () => {
  assert.deepEqual(argvFor("tests/a.test.mjs", false, 10_000, "bun"), ["test", "--timeout=10000", "tests/a.test.mjs"]);
  assert.deepEqual(argvFor("tests/a.test.mjs", true, 10_000, "bun"), ["test", "--timeout=10000", "--bail=1", "tests/a.test.mjs"]);
  assert.deepEqual(argvFor("tests/a.test.mjs", false, 10_000, "node"), ["--test", "--test-timeout=10000", "tests/a.test.mjs"]);
});

test("R5: --concurrent is passed only to audited suites and only under bun", () => {
  assert.deepEqual(argvFor("tests/a.test.mjs", false, 10_000, "bun", true), ["test", "--timeout=10000", "--concurrent", "tests/a.test.mjs"]);
  assert.deepEqual(argvFor("tests/a.test.mjs", false, 10_000, "bun", false), ["test", "--timeout=10000", "tests/a.test.mjs"]);
  assert.deepEqual(argvFor("tests/a.test.mjs", false, 10_000, "node", true), ["--test", "--test-timeout=10000", "tests/a.test.mjs"], "the node fallback keeps its own flags");
  const allowlist = new Map([["tests/a.test.mjs", { audit: "pure case fixture" }]]);
  assert.equal(concurrentFor("tests/a.test.mjs", allowlist), true);
  assert.equal(concurrentFor("tests/b.test.mjs", allowlist), false);
});

test("R5: readConcurrencyAllowlist refuses a missing audit or a non-suite path", () => {
  const dir = tempRoot("root-suite-concurrency-");
  assert.equal(readConcurrencyAllowlist(join(dir, "absent.json")).size, 0);
  const file = join(dir, "allow.json");
  writeFileSync(file, JSON.stringify({ version: 1, suites: [{ path: "tests/a.test.mjs", audit: "each case owns a temp dir" }] }));
  const allowlist = readConcurrencyAllowlist(file);
  assert.equal(allowlist.size, 1);
  assert.match(allowlist.get("tests/a.test.mjs")?.audit ?? "", /temp dir/);
  for (const [name, payload] of [
    ["bad-json", "{ nope"],
    ["no-audit", JSON.stringify({ version: 1, suites: [{ path: "tests/a.test.mjs" }] })],
    ["not-a-suite", JSON.stringify({ version: 1, suites: [{ path: "src/x.ts", audit: "nope" }] })],
  ]) {
    const target = join(dir, `${name}.json`);
    writeFileSync(target, payload);
    assert.throws(() => readConcurrencyAllowlist(target), Error, `expected a refusal for ${name}`);
  }
});

test("readAllowlist: a duplicate path is refused, not silently last-wins; the shipped allowlist audits clean", () => {
  const dir = tempRoot("root-suite-allow-dup-");
  const file = join(dir, "test-timeout-allowlist.json");
  writeFileSync(
    file,
    JSON.stringify([
      { path: "tests/slow.test.mjs", timeoutMs: 60_000, reason: "walks", measured: "m" },
      { path: "tests/slow.test.mjs", timeoutMs: 99_000, reason: "a strayed duplicate", measured: "m" },
    ]),
  );
  assert.throws(() => readAllowlist(file), /duplicate/, "the parser refuses, never overwrites");
  // The shipped file must hold one row per suite: a duplicate would mask which
  // measured reading the bound rests on (the roadmap-settle duplicate-row class).
  const shipped = readAllowlist();
  const rows = JSON.parse(readFileSync(join(ROOT, "scripts", "test-timeout-allowlist.json"), "utf8"));
  assert.equal(shipped.size, rows.length, "the shipped allowlist keeps one row per suite path");
});

test("R5: the shipped concurrency allowlist names audited suites that exist", () => {
  const allowlist = readConcurrencyAllowlist();
  assert.ok(allowlist.size > 0, "the shipped allowlist audits at least one suite");
  for (const [file, entry] of allowlist) {
    assert.ok(existsSync(join(ROOT, file)), `${file} exists`);
    assert.ok(entry.audit.length > 10, `${file} names the shared-state audit`);
  }
});

test("testBudgetFor: an allowlisted suite gets its own budget, everything else the 10s default", () => {
  const allowlist = new Map([["tests/slow.test.mjs", { timeoutMs: 60_000, reason: "r", measured: "m" }]]);
  assert.equal(testBudgetFor("tests/slow.test.mjs", allowlist), 60_000);
  assert.equal(testBudgetFor("tests/fast.test.mjs", allowlist), 10_000);
  assert.equal(testBudgetFor("tests/fast.test.mjs", new Map()), 10_000);
});

test("suiteBudgetFor: an allowlisted suite gets its own wall-clock bound, everything else the shared 120s default", async () => {
  const { suiteBudgetFor } = await import("../scripts/run-root-suite.ts");
  const allowlist = new Map([
    ["tests/slow.test.mjs", { timeoutMs: 60_000, reason: "r", measured: "m" }],
    ["packages/pkg/test/heavy.test.mjs", { timeoutMs: 10_000, suiteTimeoutMs: 240_000, reason: "r", measured: "m" }],
  ]);
  assert.equal(suiteBudgetFor("packages/pkg/test/heavy.test.mjs", allowlist), 240_000, "the declared suite bound wins");
  assert.equal(suiteBudgetFor("tests/slow.test.mjs", allowlist), 120_000, "an entry without suiteTimeoutMs keeps the shared bound");
  assert.equal(suiteBudgetFor("tests/fast.test.mjs", allowlist), 120_000);
  assert.equal(suiteBudgetFor("tests/fast.test.mjs", new Map()), 120_000);
  assert.equal(suiteBudgetFor("tests/fast.test.mjs", new Map(), 60_000), 60_000, "an explicit --suite-timeout still wins over the default");
});

test("S15: the load-marginal crate suite carries its declared suite bound in the shipped allowlist", () => {
  // doc.structure's e2e cases spawn the doc-index CLI per case: ~64s suite
  // standalone, but 110–163s under the gate pool with concurrent sessions on
  // the box (SUITE TIMEOUT at the shared 120s bound, every case inside in
  // pass) — observed in root-suite runs 44894795525 and 44895748471 — and on
  // the 2026-12-04/05 loaded box past its own 240s bound twice (240.2s at
  // jobs-4 and again at jobs-1, 19/19 inside; standalone 120.2s at load 9)
  // while the box's ambient load roughly doubled the suite's own spawn cost.
  // The per-suite bound is the fix and rides the box with its measured
  // record; the per-test budget stays declared too, since the same load
  // inflates the CLI spawns toward the 10s default. 2026-12-29 (issue #1040
  // F8's root cause): the owner reverted the 300s/480s widening of c0a498112 —
  // an optimization, not a larger wall — so the pin stays at the row's own
  // measured bound; the S11 heading-parity case is optimized where it costs.
  const file = "packages/agentic-workflow/test/doc.structure.test.ts";
  const allowlist = readAllowlist();
  const entry = allowlist.get(file);
  assert.ok(entry, `${file} must be in the shipped allowlist`);
  assert.equal(suiteBudgetFor(file, allowlist), 360_000, "the suite carries its own 360s wall-clock bound");
  assert.ok(entry.reason.trim(), "the entry declares why it needs the bound");
  assert.ok(entry.measured.trim(), "the entry declares what was measured");
});

test("S9: the two measured spawn-heavy suites carry their declared budget in the shipped allowlist", () => {
  // Both spawn the shipped ceremony CLI per case, so their cost is the spawn
  // itself: under the gate's 6-worker pool with concurrent sessions on the
  // box they crossed the 10s per-test budget (10035/10058ms and 10051ms on
  // 2026-11-15) while measuring ~2.1s idle (owner amendment S9).
  const allowlist = readAllowlist();
  for (const file of ["packages/agentic-workflow/test/ceremony-passive.test.ts", "packages/agentic-workflow/test/ceremony-unit-plan.test.ts"]) {
    assert.equal(testBudgetFor(file, allowlist), 30_000, `${file} crossed the 10s per-test budget under load — its measured budget must be declared`);
    const entry = allowlist.get(file);
    assert.ok(entry);
    assert.ok(entry.reason.trim(), `${file} declares why it needs the budget`);
    assert.ok(entry.measured.trim(), `${file} declares what was measured`);
  }
});

test("S14: the load-inflated sensor suite carries its declared budget in the shipped allowlist", () => {
  // Six real workflow-status spawns per case (fixture git walk + shimmed gh +
  // envelope parse); under the push gate with five concurrent local-gates on
  // this box it crossed the 10s per-test budget (10026.89ms on 2026-11-16,
  // load 15.9) while the same file measures 18.2s for 29 tests in a green
  // jobs-4 gate run (owner-routed S14, SPEC L4).
  const file = "packages/agentic-workflow/test/next-step-ranking.test.ts";
  const allowlist = readAllowlist();
  assert.equal(testBudgetFor(file, allowlist), 30_000, `${file} crossed the 10s per-test budget under load — its measured budget must be declared`);
  const entry = allowlist.get(file);
  assert.ok(entry, `${file} must be in the shipped allowlist`);
  assert.ok(entry.reason.trim(), `${file} declares why it needs the budget`);
  assert.ok(entry.measured.trim(), `${file} declares what was measured`);
});

test("the suite spawned by the runner inherits no ambient git tracing (owner-routed S15)", async () => {
  // Imported here rather than at the top so this case fails on its own evidence
  // while the S14 case above still reports its budget assertion.
  const { suiteChildEnv } = await import("../scripts/run-root-suite.ts");
  assert.equal(typeof suiteChildEnv, "function", "the runner publishes its suite-env builder");
  const saved = { ...process.env };
  try {
    process.env.GIT_TRACE = "1";
    process.env.GIT_TRACE2 = "/tmp/trace2";
    const index = String(process.env.GIT_CONFIG_COUNT ?? "0");
    const env = suiteChildEnv();
    assert.equal(env.GIT_TRACE, undefined, "GIT_TRACE must not reach a suite");
    assert.equal(env.GIT_TRACE2, undefined, "GIT_TRACE2 must not reach a suite");
    assert.equal(env.GIT_DIR, undefined, "the locator contract still holds through this builder");
    assert.equal(env[`GIT_CONFIG_KEY_${index}`], "commit.gpgsign", "the gate's own config still lands");
    assert.equal(env[`GIT_CONFIG_VALUE_${index}`], "false");
    assert.equal(env[`GIT_CONFIG_KEY_${Number(index) + 1}`], "user.name", "the fixture identity lands after the signing layer");
    assert.equal(env[`GIT_CONFIG_KEY_${Number(index) + 2}`], "user.email", "the fixture identity carries a non-routable email");
    assert.ok((env[`GIT_CONFIG_VALUE_${Number(index) + 2}`] ?? "").endsWith(".invalid"), "the fixture email is non-routable");
    assert.equal(env.NODE_TEST_CONTEXT, undefined, "a suite never inherits its parent's test-runner context");
    assert.equal(env.PATH, process.env.PATH, "the rest of the environment is inherited");
  } finally {
    for (const name of ["GIT_TRACE", "GIT_TRACE2"]) delete process.env[name];
    Object.assign(process.env, saved);
  }
});

/* ------------------------------------------- timeout solo-retry (issue 1036) */

// The load class issue #1036 records: a suite crosses a wall-clock or per-test
// bound only while other suites share the box, while every assertion passes
// standalone. The runner must not count that as a red until the suite has been
// re-run alone once with the same declared bounds; assertion failures and the
// memory cap keep failing on the first run.

test("timeoutKind: only the two timeout shapes classify, never assertions or the memory cap", async () => {
  const { timeoutKind } = await import("../scripts/run-root-suite.ts");
  assert.equal(typeof timeoutKind, "function", "timeoutKind is exported for the retry contract");
  assert.equal(
    timeoutKind({ status: 1, verdict: "SUITE TIMEOUT", output: Buffer.alloc(0), ms: 0 }),
    "SUITE TIMEOUT",
    "the runner's external wall-clock verdict is a suite timeout",
  );
  assert.equal(
    timeoutKind({ status: 1, verdict: null, output: Buffer.from("error: test timed out after 90000ms\n"), ms: 0 }),
    "TEST TIMEOUT",
    "bun's per-test timeout line is a timeout outcome",
  );
  assert.equal(
    timeoutKind({ status: 1, verdict: null, output: Buffer.from("test at a.test.mjs:2:1\n  'test timed out after 300ms'\n"), ms: 0 }),
    "TEST TIMEOUT",
    "node's per-test timeout line is a timeout outcome",
  );
  assert.equal(
    timeoutKind({ status: 1, verdict: "SUITE MEMORY CAP", output: Buffer.from("heap grew"), ms: 0 }),
    null,
    "the memory cap is a resource fault, never a timeout retry",
  );
  assert.equal(
    timeoutKind({ status: 1, verdict: null, output: Buffer.from("1 fail\nAssertionError: expected 2 to equal 3"), ms: 0 }),
    null,
    "an assertion failure is never classified as a timeout",
  );
  assert.equal(timeoutKind({ status: 0, verdict: null, output: Buffer.from("test timed out after 1ms"), ms: 0 }), null, "a green run is not a timeout");
});

test("runSuites: a timed-out suite is retried alone after the pool drains and a green retry counts PASS", async () => {
  const calls = new Map();
  let inflight = 0;
  let maxDuringRetry = 0;
  const events: Array<{ file: string; attempt: number; start: boolean; inflight?: number }> = [];
  const spawnSuite = async (file: string): Promise<SuiteSpawnResult> => {
    const attempt = (calls.get(file) ?? 0) + 1;
    calls.set(file, attempt);
    inflight += 1;
    if (attempt > 1) maxDuringRetry = Math.max(maxDuringRetry, inflight);
    events.push({ file, attempt, start: true, inflight });
    if (file === "slow" && attempt === 1) {
      await new Promise((resolve) => setTimeout(resolve, 5));
      inflight -= 1;
      events.push({ file, attempt, start: false });
      return { status: 1, verdict: "SUITE TIMEOUT", output: Buffer.alloc(0), ms: 5 };
    }
    await new Promise((resolve) => setTimeout(resolve, file === "slow" ? 5 : 20));
    inflight -= 1;
    events.push({ file, attempt, start: false });
    return { status: 0, verdict: null, output: Buffer.alloc(0), ms: 5 };
  };
  const results: Array<SuiteSpawnResult & { file: string }> = [];
  const deferred: Array<SuiteSpawnResult & { file: string }> = [];
  const exit = await runSuites({
    suites: ["slow", "other"],
    jobs: 2,
    spawnSuite,
    onResult: (file, result) => results.push({ file, ...result }),
    onDeferred: (file, result) => deferred.push({ file, ...result }),
  });
  assert.equal(exit, 0, "a green solo retry leaves the gate green");
  assert.equal(calls.get("slow"), 2, "the timed-out suite ran exactly twice");
  assert.equal(calls.get("other"), 1, "the healthy suite never re-ran");
  assert.equal(deferred.length, 1, "the first attempt was deferred, not reported as a failure");
  assert.equal(deferred[0].file, "slow");
  assert.equal(results.length, 2, "each suite reaches one terminal result");
  const slow = results.find((row) => row.file === "slow");
  assert.ok(slow);
  assert.equal(slow.status, 0, "the retried suite is green");
  assert.equal(slow.retried, true, "the terminal result names itself as a retry");
  assert.equal(slow.retriedFrom, "SUITE TIMEOUT", "the retry names the timeout it recovered from");
  assert.equal(maxDuringRetry, 1, "the solo retry never overlaps another suite");
  const slowRetryStart = events.findIndex((row) => row.file === "slow" && row.attempt === 2 && row.start);
  const lastInitialEnd = Math.max(...events.map((row, index) => (row.attempt === 1 && !row.start ? index : -1)));
  assert.ok(slowRetryStart > lastInitialEnd, "the retry starts only after the initial pool drained");
});

test("runSuites: multiple timeout retries run one at a time, never beside each other", async () => {
  const calls = new Map();
  let inflight = 0;
  let maxDuringRetry = 0;
  const spawnSuite = async (file: string): Promise<SuiteSpawnResult> => {
    const attempt = (calls.get(file) ?? 0) + 1;
    calls.set(file, attempt);
    inflight += 1;
    if (attempt > 1) maxDuringRetry = Math.max(maxDuringRetry, inflight);
    await new Promise((resolve) => setTimeout(resolve, 5));
    inflight -= 1;
    if (attempt === 1 && file !== "healthy") return { status: 1, verdict: "SUITE TIMEOUT", output: Buffer.alloc(0), ms: 0 };
    return { status: 0, verdict: null, output: Buffer.alloc(0), ms: 0 };
  };
  const exit = await runSuites({ suites: ["slow-a", "slow-b", "healthy"], jobs: 3, spawnSuite });
  assert.equal(exit, 0);
  assert.equal(maxDuringRetry, 1, "the solo lane retries one suite at a time");
  assert.equal(calls.get("slow-a"), 2);
  assert.equal(calls.get("slow-b"), 2);
});

test("runSuites: --bail does not abort the pool for a pending timeout retry", async () => {
  const calls = new Map();
  const spawnSuite = async (file: string): Promise<SuiteSpawnResult> => {
    const attempt = (calls.get(file) ?? 0) + 1;
    calls.set(file, attempt);
    if (file === "slow" && attempt === 1) return { status: 1, verdict: "SUITE TIMEOUT", output: Buffer.alloc(0), ms: 0 };
    return { status: 0, verdict: null, output: Buffer.alloc(0), ms: 0 };
  };
  const results: Array<SuiteSpawnResult & { file: string }> = [];
  const exit = await runSuites({
    suites: ["slow", "other"],
    jobs: 1,
    bail: true,
    spawnSuite,
    onResult: (file, result) => results.push({ file, ...result }),
  });
  assert.equal(exit, 0, "a timeout pending its solo retry is not a bail red");
  assert.equal(calls.get("other"), 1, "the remaining suites still run before the retry");
  assert.equal(calls.get("slow"), 2);
  assert.equal(results.find((row) => row.file === "slow")?.retried, true);
});

// A1 (external-verify.md 2026-12-17): the stderr retry note must fire when the
// solo retry actually spawns, never at defer time — a bail red announced after
// the defer note made that promise a lie the receipt could not keep.
test("runSuites: the solo-retry note fires only when the retry actually spawns, never under a bail red", async () => {
  const notes = [];
  const spawnSuite = async (file: string): Promise<SuiteSpawnResult> =>
    file === "hang"
      ? { status: 1, verdict: "SUITE TIMEOUT", output: Buffer.alloc(0), ms: 0 }
      : { status: 2, verdict: null, output: Buffer.from("AssertionError: first red"), ms: 0 };
  await runSuites({
    suites: ["hang", "red"],
    jobs: 1,
    bail: true,
    spawnSuite,
    onRetry: (file, timeout) => notes.push({ file, timeout }),
  });
  assert.equal(notes.length, 0, "a retry the bail red cancels never announces itself");

  let calls = 0;
  const solo: Array<{ file: string; timeout: string }> = [];
  await runSuites({
    suites: ["slow"],
    jobs: 1,
    spawnSuite: async () => {
      calls += 1;
      return calls === 1
        ? { status: 1, verdict: "SUITE TIMEOUT", output: Buffer.alloc(0), ms: 0 }
        : { status: 0, verdict: null, output: Buffer.alloc(0), ms: 0 };
    },
    onRetry: (file, timeout) => solo.push({ file, timeout }),
  });
  assert.deepEqual(solo, [{ file: "slow", timeout: "SUITE TIMEOUT" }], "the note names the timeout when the retry spawns");
});

test("runSuites: a solo retry that still times out fails with the timeout verdict and a non-zero exit", async () => {
  let calls = 0;
  const results: Array<SuiteSpawnResult & { file: string }> = [];
  const exit = await runSuites({
    suites: ["hang"],
    jobs: 1,
    spawnSuite: async () => {
      calls += 1;
      return { status: 1, verdict: "SUITE TIMEOUT", output: Buffer.alloc(0), ms: 0 };
    },
    onResult: (file, result) => results.push({ file, ...result }),
  });
  assert.equal(calls, 2, "one initial attempt plus exactly one solo retry");
  assert.equal(exit, 1, "a deterministic timeout still fails the gate");
  assert.equal(results.length, 1);
  assert.equal(results[0].verdict, "SUITE TIMEOUT");
  assert.equal(results[0].retried, true);
  assert.equal(results[0].retriedFrom, "SUITE TIMEOUT");
});

test("runSuites: an assertion failure fails on the first attempt without retrying", async () => {
  let calls = 0;
  const results: Array<SuiteSpawnResult & { file: string }> = [];
  const exit = await runSuites({
    suites: ["red"],
    jobs: 1,
    spawnSuite: async () => {
      calls += 1;
      return { status: 2, verdict: null, output: Buffer.from("AssertionError: boom"), ms: 0 };
    },
    onResult: (file, result) => results.push({ file, ...result }),
  });
  assert.equal(calls, 1, "assertion failures never earn a retry");
  assert.equal(exit, 2, "the suite's own failure status is forwarded verbatim");
  assert.equal(results.length, 1);
  assert.notEqual(results[0].retried, true);
});

test("runSuites: a memory-cap kill is never retried as a timeout", async () => {
  let calls = 0;
  const exit = await runSuites({
    suites: ["alloc"],
    jobs: 1,
    spawnSuite: async () => {
      calls += 1;
      return { status: 1, verdict: "SUITE MEMORY CAP", output: Buffer.from("heap"), ms: 0 };
    },
  });
  assert.equal(calls, 1);
  assert.equal(exit, 1);
});

test("runSuites: an inner per-test timeout is retried solo and a green retry passes", async () => {
  const calls = new Map();
  const results: Array<SuiteSpawnResult & { file: string }> = [];
  const exit = await runSuites({
    suites: ["inner"],
    jobs: 1,
    spawnSuite: async (file) => {
      const attempt = (calls.get(file) ?? 0) + 1;
      calls.set(file, attempt);
      if (attempt === 1) return { status: 1, verdict: null, output: Buffer.from("error: test timed out after 90000ms\n"), ms: 0 };
      return { status: 0, verdict: null, output: Buffer.alloc(0), ms: 0 };
    },
    onResult: (file, result) => results.push({ file, ...result }),
  });
  assert.equal(exit, 0, "an inner per-test timeout recovered alone leaves exit 0");
  assert.equal(calls.get("inner"), 2);
  assert.equal(results[0].retriedFrom, "TEST TIMEOUT");
  assert.equal(results[0].retried, true);
});

test("end-to-end: a suite whose first attempt hangs ends green after its solo retry", () => {
  const dir = tempRoot("root-suite-retry-");
  const marker = join(dir, "first-attempt.marker");
  const suite = join(dir, "load-sensitive.test.mjs");
  writeFileSync(
    suite,
    'import { existsSync, writeFileSync } from "node:fs";\n' +
      'import { test } from "node:test";\n' +
      `const marker = ${JSON.stringify(marker)};\n` +
      'test("passes alone", () => {\n' +
      '  if (existsSync(marker)) return;\n' +
      '  writeFileSync(marker, "seen");\n' +
      '  return new Promise(() => setInterval(() => {}, 1_000));\n' +
      '});\n',
  );
  const result = spawnSync(
    process.execPath,
    [SCRIPT, "--jobs", "1", "--suite-timeout", "2", suite],
    { cwd: ROOT, encoding: "utf8", timeout: 30_000 },
  );
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /PASS .*load-sensitive\.test\.mjs/, "the retried suite reports PASS");
  assert.match(result.stdout, /retr(?:ied|y)/i, "the PASS receipt names the solo retry");
  assert.ok(existsSync(marker), "the first attempt really ran and was killed before the retry");
});

test("end-to-end: an inner per-test timeout recovered alone ends green", () => {
  const dir = tempRoot("root-suite-retry-inner-");
  const marker = join(dir, "first-attempt.marker");
  const suite = join(dir, "inner-timeout.test.mjs");
  writeFileSync(
    suite,
    'import { existsSync, writeFileSync } from "node:fs";\n' +
      'import { test } from "node:test";\n' +
      `const marker = ${JSON.stringify(marker)};\n` +
      'test("slow under load", { timeout: 500 }, async () => {\n' +
      '  if (existsSync(marker)) return;\n' +
      '  writeFileSync(marker, "seen");\n' +
      '  await new Promise((resolve) => setTimeout(resolve, 2_000));\n' +
      '});\n',
  );
  const result = spawnSync(
    process.execPath,
    [SCRIPT, "--jobs", "1", "--suite-timeout", "10", suite],
    { cwd: ROOT, encoding: "utf8", timeout: 30_000 },
  );
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /PASS .*inner-timeout\.test\.mjs/);
  assert.match(result.stdout, /TEST TIMEOUT|retr(?:ied|y)/i, "the receipt names the recovered timeout");
  assert.ok(existsSync(marker), "the first attempt hit the per-test bound before the retry passed");
});

/* -------------------------------------------------- execution bounds (live) */

/** A suite whose only test never resolves while keeping the event loop alive
 *  (a keep-alive timer, no test completion): past the suite bound, the runner's
 *  own per-test timer (10 s by default) has not fired, so only the gate's
 *  external, signal-based killer can end it — the verdict must be named
 *  (`SUITE TIMEOUT`), never a silent pass (issue #493 S2, S7). */
function writeHangingFixture(dir: string) {
  const file = join(dir, "hang.test.mjs");
  writeFileSync(
    file,
    'import { test } from "node:test";\n' +
      'test("never resolves", () => new Promise(() => setInterval(() => {}, 1_000)));\n',
  );
  return file;
}

/** A suite that grows ~1.5 GB a few MB at a time and never finishes — the
 *  watchdog (250 ms sampling) must catch it long before the allocation lands
 *  when the cap is armed; without the cap it runs until the outer bound. */
function writeAllocatingFixture(dir: string) {
  const file = join(dir, "alloc.test.mjs");
  writeFileSync(
    file,
    'import { test } from "node:test";\n' +
      'const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));\n' +
      'test("grows past the cap", async () => { const buffers = []; for (let i = 0; i < 192; i += 1) { buffers.push(Buffer.alloc(8 * 1024 * 1024, 1)); await pause(20); } await new Promise(() => {}); });\n',
  );
  return file;
}

test("end-to-end: a suite that hangs past the suite bound dies with a named SUITE TIMEOUT verdict", () => {
  const fixture = writeHangingFixture(tempRoot("root-suite-hang-"));
  const result = spawnSync(
    process.execPath,
    [SCRIPT, "--jobs", "1", "--suite-timeout", "2", fixture],
    { cwd: ROOT, encoding: "utf8", timeout: 30_000 },
  );
  assert.notEqual(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /SUITE TIMEOUT/, "the verdict is named, never a silent pass");
  assert.match(result.stdout, /FAIL .*hang\.test\.mjs/);
});

test("end-to-end: a suite that allocates past the memory cap dies with a named SUITE MEMORY CAP verdict", () => {
  const fixture = writeAllocatingFixture(tempRoot("root-suite-alloc-"));
  const result = spawnSync(
    process.execPath,
    [SCRIPT, "--jobs", "1", "--suite-mem-cap", "512", fixture],
    { cwd: ROOT, encoding: "utf8", timeout: 60_000 },
  );
  assert.notEqual(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /SUITE MEMORY CAP/, "the verdict is named, never a silent pass");
  assert.match(result.stdout, /FAIL .*alloc\.test\.mjs/);
});

test("end-to-end: a suite killed by --bail reports KILLED, never FAIL, and keeps its partial output out of the log (S9)", () => {
  // The first red aborts the dispatch and SIGKILLs what is still in flight:
  // that suite is collateral of the first failure, not a second one — it used
  // to print FAIL over all-green output, which reads as a second defect
  // (owner amendment S9).
  const dir = tempRoot("root-suite-bailkill-");
  const red = join(dir, "red.test.mjs");
  const hang = join(dir, "hang.test.mjs");
  writeFileSync(red, 'import { test } from "node:test";\ntest("fails at once", () => { throw new Error("boom"); });\n');
  writeFileSync(
    hang,
    'import { test } from "node:test";\nconsole.log("PARTIAL-MARKER");\ntest("never resolves", () => new Promise(() => setInterval(() => {}, 1_000)));\n',
  );
  const result = spawnSync(
    process.execPath,
    [SCRIPT, "--bail", "--jobs", "2", red, hang],
    { cwd: ROOT, encoding: "utf8", timeout: 60_000 },
  );
  assert.notEqual(result.status, 0, `the first red exits non-zero (stdout: ${result.stdout})`);
  assert.match(result.stdout, /KILLED .*hang\.test\.mjs/, "a bail-killed suite is named KILLED");
  assert.ok(!/FAIL .*hang\.test\.mjs/.test(result.stdout), "a bail-killed suite is never FAIL");
  assert.ok(!result.stdout.includes("PARTIAL-MARKER"), "a killed suite's partial output stays out of the log");
});

/* ------------------------------------------------------ schema dist state */

/**
 * A throwaway checkout skeleton: `<root>/packages/agentic-workflow-schema/<rel>`
 * for every entry. Sizes and mtimes are set by the case that needs them, so the
 * predicate is exercised without touching this repository's own build output.
 */
function schemaTree(files: Record<string, string>) {
  const root = tempRoot("root-suite-dist-");
  const packageDir = join(root, "packages", "agentic-workflow-schema");
  for (const [rel, content] of Object.entries(files) as Array<[string, string]>) {
    mkdirSync(path.dirname(join(packageDir, rel)), { recursive: true });
    writeFileSync(join(packageDir, rel), content);
  }
  return { root, packageDir };
}

/** Pin one path's mtime, so "older than its sources" is stated, never raced. */
function stamp(file: string, secondsSinceEpoch: number) {
  utimesSync(file, secondsSinceEpoch, secondsSinceEpoch);
}

test("readSchemaDistState: an absent dist entry is 'missing', not a rebuild of nothing", () => {
  const { packageDir } = schemaTree({ "src/index.ts": "export const a = 1;\n" });
  const state = readSchemaDistState({ packageDir });
  assert.equal(state.status, "missing");
  assert.match(state.detail, /dist\/index\.js/);
});

test("readSchemaDistState: a source without its emitted module is 'stale' — a half-built dist is never current", () => {
  const { packageDir } = schemaTree({
    "src/index.ts": "export * from './a.js';\n",
    "src/a.ts": "export const a = 1;\n",
    "dist/index.js": "export * from './a.js';\n",
    "dist/a.d.ts": "export declare const a = 1;\n",
  });
  const state = readSchemaDistState({ packageDir });
  assert.equal(state.status, "stale");
  assert.match(state.detail, /dist[\\/]a\.js/);
});

test("readSchemaDistState: an output older than its sources is 'stale', and the newer source is named", () => {
  const { packageDir } = schemaTree({
    "src/index.ts": "export const a = 1;\n",
    "dist/index.js": "export const a = 1;\n",
  });
  stamp(join(packageDir, "dist", "index.js"), 1_000_000);
  stamp(join(packageDir, "src", "index.ts"), 2_000_000);
  const state = readSchemaDistState({ packageDir });
  assert.equal(state.status, "stale");
  assert.match(state.detail, /src[\\/]index\.ts/);
});

test("readSchemaDistState: a build newer than every source is 'fresh' — the tree a build just left", () => {
  const { packageDir } = schemaTree({
    "src/index.ts": "export const a = 1;\n",
    "tsconfig.json": "{}\n",
    "dist/index.js": "export const a = 1;\n",
  });
  stamp(join(packageDir, "src", "index.ts"), 1_000_000);
  stamp(join(packageDir, "tsconfig.json"), 1_000_000);
  stamp(join(packageDir, "dist", "index.js"), 2_000_000);
  assert.equal(readSchemaDistState({ packageDir }).status, "fresh");
});

test("SCHEMA_PACKAGE_DIR is the package this repository's suites read", () => {
  assert.equal(SCHEMA_PACKAGE_DIR, join(ROOT, "packages", "agentic-workflow-schema"));
});

/* ------------------------------------------------------- the build seam */

test("schemaBuildManager: the runner's own runtime picks the package manager", () => {
  assert.equal(schemaBuildManager("/home/agent/.bun/bin/bun"), "bun");
  assert.equal(schemaBuildManager("/usr/bin/node"), "npm");
});

test("ensureSchemaBuild: runs the package's declared build script in the package directory", () => {
  const calls: Array<{ bin: string; args: string[]; cwd: unknown }> = [];
  const outcome = ensureSchemaBuild({
    manager: "bun",
    spawn: (bin, args, options) => {
      calls.push({ bin, args, cwd: options.cwd });
      return { status: 0, stdout: "$ tsc\n", stderr: "" } as unknown as never;
    },
  });
  assert.deepEqual(calls, [{ bin: "bun", args: ["run", "build"], cwd: SCHEMA_PACKAGE_DIR }]);
  assert.equal(outcome.outcome, "built");
});

test("ensureSchemaBuild: an absent package manager is 'unavailable' — the dispatch is never blocked by a toolchain", () => {
  const outcome = ensureSchemaBuild({
    manager: "npm",
    spawn: () => ({ status: null, error: Object.assign(new Error("spawn npm ENOENT"), { code: "ENOENT" }) }) as unknown as never,
  });
  assert.equal(outcome.outcome, "unavailable");
  assert.match(outcome.detail ?? "", /npm/);
});

test("ensureSchemaBuild: a build that ran and failed is 'failed' and carries the compiler's own output", () => {
  const outcome = ensureSchemaBuild({
    manager: "bun",
    spawn: () => ({ status: 2, stdout: "src/x.ts(1,1): error TS1005: ';' expected.\n", stderr: "" }) as unknown as never,
  });
  assert.equal(outcome.outcome, "failed");
  assert.equal(outcome.status, 2);
  assert.match(outcome.output ?? "", /error TS1005/);
});

// The injected seam above proves the decision, never the default: a suite that
// only passes fakes cannot see a default that does not exist. This drives the
// real spawn against a throwaway package, so the manager resolution, the argv
// and the cwd are exercised end to end with nothing of this repository touched.
test("ensureSchemaBuild: the default spawn really runs the package's build script", () => {
  const { packageDir } = schemaTree({
    "package.json": JSON.stringify({
      name: "fixture-schema",
      version: "0.0.0",
      scripts: { build: "node -e \"require('node:fs').mkdirSync('dist',{recursive:true});require('node:fs').writeFileSync('dist/index.js','export const built = true;')\"" },
    }),
  });
  const outcome = ensureSchemaBuild({ packageDir });
  assert.equal(outcome.outcome, "built", outcome.output || outcome.detail);
  assert.equal(readSchemaDistState({ packageDir }).status, "fresh", "the built tree is current, so the decision would skip the next rebuild");
});

test("ensureSchemaBuild: a manager that does not exist is 'unavailable' for real", () => {
  const { packageDir } = schemaTree({});
  const outcome = ensureSchemaBuild({ manager: "not-a-real-package-manager-xyz", packageDir });
  assert.equal(outcome.outcome, "unavailable");
  assert.match(outcome.detail ?? "", /ENOENT/);
});

/* ------------------------------------------------ the dispatch decision */

test("prepareSchemaRuntime: a current build is not rebuilt — the gate's own tree pays nothing", () => {
  let built = false;
  const decision = prepareSchemaRuntime({
    state: { status: "fresh", detail: "" },
    build: () => {
      built = true;
      return { outcome: "built", manager: "bun", ms: 0 } as SchemaBuildResult;
    },
  });
  assert.equal(decision.action, "current");
  assert.equal(built, false);
});

test("prepareSchemaRuntime: a stale build is rebuilt before the pool starts", () => {
  const decision = prepareSchemaRuntime({
    state: { status: "stale", detail: "src/index.ts is newer than the build" },
    build: () => ({ outcome: "built", manager: "bun", ms: 450 }),
  });
  assert.equal(decision.action, "rebuilt");
  assert.equal(decision.manager, "bun");
});

test("prepareSchemaRuntime: a missing build is rebuilt too — the fresh-clone case", () => {
  const decision = prepareSchemaRuntime({
    state: { status: "missing", detail: "dist/index.js is absent" },
    build: () => ({ outcome: "built", manager: "npm", ms: 900 }),
  });
  assert.equal(decision.action, "rebuilt");
});

test("prepareSchemaRuntime: an unavailable toolchain is reported and the suites still run", () => {
  const decision = prepareSchemaRuntime({
    state: { status: "stale", detail: "dist is older than src" },
    build: () => ({ outcome: "unavailable", detail: "npm is not available (ENOENT)" }) as unknown as SchemaBuildResult,
  });
  assert.equal(decision.action, "unavailable");
  assert.match(decision.detail ?? "", /npm is not available/);
});

test("prepareSchemaRuntime: a failed build is reported with its output, never swallowed", () => {
  const decision = prepareSchemaRuntime({
    state: { status: "stale", detail: "dist is older than src" },
    build: () => ({ outcome: "failed", status: 2, output: "error TS1005" }) as unknown as SchemaBuildResult,
  });
  assert.equal(decision.action, "failed");
  assert.equal(decision.output, "error TS1005");
});

/* --------------------------------------------------------- the report */

test("dispatchReport: a current build says nothing and stops nothing", () => {
  assert.deepEqual(dispatchReport({ action: "current", state: { status: "fresh", detail: "" } }), { lines: [], stop: false });
});

test("dispatchReport: a rebuild is one line naming the build it replaced", () => {
  const report = dispatchReport({ action: "rebuilt", state: { status: "stale", detail: "" }, manager: "bun", ms: 450 });
  assert.equal(report.stop, false);
  assert.equal(report.lines.length, 1);
  assert.match(report.lines[0], /^root gate: schema dist rebuilt in 0\.5s/);
});

test("dispatchReport: an unavailable toolchain names the manual command and the dispatch continues", () => {
  const report = dispatchReport({
    action: "unavailable",
    state: { status: "missing", detail: "" },
    manager: "npm",
    detail: "npm is not available (ENOENT)",
  });
  assert.equal(report.stop, false, "an unprovisioned tree keeps today's behaviour");
  assert.equal(report.lines.length, 1);
  assert.match(report.lines[0], /schema dist is missing/);
  assert.match(report.lines[0], /bun run build/);
  assert.match(report.lines[0], /npm is not available/);
});

test("dispatchReport: a package that does not compile prints the compiler's output and stops the run", () => {
  const report = dispatchReport({
    action: "failed",
    state: { status: "stale", detail: "" },
    manager: "bun",
    status: 2,
    output: "src/x.ts(1,1): error TS1005: ';' expected.",
  });
  assert.equal(report.stop, true, "a tree that does not compile never reports contract results");
  assert.ok(report.lines.some((line) => line.includes("error TS1005")), "the compiler's own words reach the reader");
  assert.ok(report.lines.some((line) => /^root gate: the schema package does not build/.test(line)));
});

/* ------------------------------------------------- per-suite stderr progress */

// Issue #1125 S1/S2: a multi-minute pool run is never silent — each suite
// announces itself on stderr when a worker pulls it and again when it lands,
// with its elapsed seconds. stdout keeps only the receipts it already printed.
test("runSuites: onStart fires once per suite when the worker pulls it", async () => {
  const fake = fakeSpawn(new Map([["a.test.mjs", { delay: 20 }], ["b.test.mjs", {}]]));
  const started: string[] = [];
  const exit = await runSuites({
    suites: ["a.test.mjs", "b.test.mjs"],
    jobs: 2,
    spawnSuite: fake.spawnSuite,
    onStart: (file) => started.push(file),
  });
  assert.equal(exit, 0, "the pool stays green");
  assert.deepEqual(started.sort(), ["a.test.mjs", "b.test.mjs"], "one start tick per suite");
});

test("end-to-end: per-suite progress announces start and done on stderr, never on stdout", () => {
  const result = spawnSync(process.execPath, [SCRIPT, "--jobs", "1", "tests/workspace-lock-policy.test.ts"], {
    cwd: ROOT,
    encoding: "utf8",
    timeout: 120_000,
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stderr, /^root gate: start tests\/workspace-lock-policy\.test\.ts$/mu, "the start tick is one stderr line");
  assert.match(result.stderr, /^root gate: done tests\/workspace-lock-policy\.test\.ts · \w+ · \d+\.\ds$/mu, "the completion tick names the verdict and the elapsed seconds");
  assert.ok(!result.stdout.includes("root gate: start"), "the start tick never lands on stdout");
  assert.ok(!result.stdout.includes("root gate: done"), "the completion tick never lands on stdout");
});

/* ------------------------------------------------------------ integration */

test("end-to-end: one cheap real suite, two workers, green and reported", () => {
  const result = spawnSync(process.execPath, [SCRIPT, "--jobs", "2", "tests/workspace-lock-policy.test.ts"], {
    cwd: ROOT,
    encoding: "utf8",
    timeout: 120_000,
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /root gate: 1 suite\(s\)/, "the header names the plan");
  assert.match(result.stdout, /PASS tests\/workspace-lock-policy\.test\.ts/);
  // The schema-build report is stderr on purpose: stdout stays the machine
  // receipt a caller reads, and the header keeps its first line.
  assert.ok(result.stdout.startsWith("root gate: 1 suite(s)"), `the header opens stdout, not the build report: ${result.stdout.slice(0, 120)}`);
  assert.doesNotMatch(result.stdout, /root gate: schema/, "the build report never lands on stdout");
});

test("end-to-end: a suite that does not exist fails the gate verbatim", () => {
  const result = spawnSync(process.execPath, [SCRIPT, "--jobs", "2", "tests/no-such-suite.test.mjs"], {
    cwd: ROOT,
    encoding: "utf8",
    timeout: 120_000,
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stdout + result.stderr, /FAIL tests\/no-such-suite\.test\.mjs/);
});

/* ------------------------------------------------- the pooled package suite */

// Issue #598 S4: the crate suite is the gate's dominant cost and it ran its 77
// files through one process. The pool, the per-test budget and the external
// bounds are the same instrument the root gate already uses, so the second
// suite tree is a flag — never a second runner.

test("--dir, --cwd and --test-timeout select a second suite tree, and the defaults keep the root gate as it was", () => {
  const defaults = parseArgs([]);
  assert.equal(defaults.dir, "tests", "the root gate's tree is the default");
  assert.equal(defaults.cwd, ".", "the root gate spawns from the repository root");
  assert.equal(defaults.testTimeoutMs, 10_000);

  const crate = parseArgs(["--dir", "packages/agentic-workflow/test", "--cwd", "packages/agentic-workflow", "--test-timeout", "30"]);
  assert.equal(crate.dir, "packages/agentic-workflow/test");
  assert.equal(crate.cwd, "packages/agentic-workflow");
  assert.equal(crate.testTimeoutMs, 30_000, "the crate's suites declare 30 s per test");
});

test("--test-timeout refuses zero, negatives, non-numbers and a missing value", () => {
  for (const value of ["0", "-1", "ten", undefined]) {
    assert.throws(() => parseArgs(value === undefined ? ["--test-timeout"] : ["--test-timeout", value]), Error, `expected a refusal for ${value}`);
  }
});

test("suites() reads the tree it is given, sorted, and only that tree's suites", () => {
  const root = suites("tests");
  assert.ok(root.length >= 70, "the root tree is the one the gate dispatches");
  assert.ok(root.every((file) => file.startsWith("tests/") && (file.endsWith(".test.ts") || file.endsWith(".test.mjs"))));
  assert.deepEqual(root, [...root].sort());

  const dir = "packages/agentic-workflow/test";
  const crate = suites(dir);
  const onDisk = readdirSync(path.join(ROOT, dir)).filter((name) => name.endsWith(".test.mjs") || name.endsWith(".test.ts")).sort();
  assert.deepEqual(crate, onDisk.map((name) => `${dir}/${name}`), "one entry per suite file, no helper and no fixture");
  assert.ok(crate.length > 50);
});

test("a suite is spawned from the declared cwd with the path relative to it", () => {
  assert.equal(relativeToCwd("packages/agentic-workflow/test/a.test.mjs", "packages/agentic-workflow"), "test/a.test.mjs");
  assert.equal(relativeToCwd("tests/a.test.mjs", "."), "tests/a.test.mjs");
  assert.equal(relativeToCwd("packages/a/test/x.test.mjs", "packages/a"), "test/x.test.mjs");
});

test("the declared per-test budget is the child's own flag, on both runtimes", () => {
  assert.equal(testBudgetFor("packages/a/test/x.test.mjs", new Map(), 30_000), 30_000, "a caller's budget is the default for a tree with no allowlist entry");
  assert.equal(testBudgetFor("tests/x.test.mjs", new Map<string, AllowlistEntry>([["tests/x.test.mjs", { timeoutMs: 60_000, reason: "r", measured: "m" }]]), 30_000), 60_000, "an allowlisted suite keeps its own budget");
  assert.deepEqual(argvFor("test/x.test.mjs", false, 30_000, "bun"), ["test", "--timeout=30000", "test/x.test.mjs"]);
  assert.deepEqual(argvFor("test/x.test.mjs", false, 30_000, "node"), ["--test", "--test-timeout=30000", "test/x.test.mjs"]);
});

/* ------------------------------------------ the --dir and header contract */

// Issue #598, external-verify B2/B3 (correction corpus, `## Log` E11): an
// explicit `--dir` that names nothing must be refused before dispatch — a
// green gate that ran zero suites is the silent skip AC-S8 forbids — the
// default invocation's header keeps the base shape byte-for-byte, and an
// absolute `--dir` runs its tree from wherever the runner is invoked.

test("--dir naming a missing directory is a usage error, never a zero-suite success", () => {
  const result = spawnSync(process.execPath, [SCRIPT, "--dir", "does-not-exist"], {
    cwd: ROOT,
    encoding: "utf8",
    timeout: 120_000,
  });
  assert.equal(result.status, 2, result.stdout + result.stderr);
  assert.match(result.stderr, /--dir does-not-exist/);
  assert.doesNotMatch(result.stdout, /0 suite\(s\)/, "a missing tree never reports a run");
});

test("the default header carries no tree segment, and --dir with the root tree keeps the base shape", () => {
  const plain = spawnSync(process.execPath, [SCRIPT, "--jobs", "2", "tests/workspace-lock-policy.test.ts"], {
    cwd: ROOT,
    encoding: "utf8",
    timeout: 120_000,
  });
  assert.equal(plain.status, 0, plain.stdout + plain.stderr);
  assert.ok(plain.stdout.startsWith("root gate: 1 suite(s) · "), `the default header stays base-shaped: ${plain.stdout.slice(0, 100)}`);
  assert.doesNotMatch(plain.stdout, /suite\(s\) from/, "no tree segment for the default tree");

  const explicit = spawnSync(process.execPath, [SCRIPT, "--dir", "tests", "--jobs", "2", "tests/workspace-lock-policy.test.ts"], {
    cwd: ROOT,
    encoding: "utf8",
    timeout: 120_000,
  });
  assert.equal(explicit.status, 0, explicit.stdout + explicit.stderr);
  assert.ok(explicit.stdout.startsWith("root gate: 1 suite(s) · "), `--dir tests prints the default tree: ${explicit.stdout.slice(0, 100)}`);
  assert.doesNotMatch(explicit.stdout, /suite\(s\) from/);
});

test("an absolute --dir runs that tree, from any invocation cwd, and the header names it", () => {
  const dir = tempRoot("run-root-suite-abs-");
  writeFileSync(join(dir, "one.test.mjs"), 'import { test } from "node:test";\ntest("ok", () => {});\n');
  const result = spawnSync(process.execPath, [SCRIPT, "--dir", dir], {
    cwd: dir,
    encoding: "utf8",
    timeout: 120_000,
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.ok(result.stdout.includes(`1 suite(s) from ${dir} · `), `the header names the absolute tree: ${result.stdout.slice(0, 120)}`);
  assert.match(result.stdout, /PASS .*one\.test\.mjs/);
});

test("--dir and --cwd refuse an empty value at parse time", () => {
  assert.throws(() => parseArgs(["--dir", ""]), /--dir needs a directory/);
  assert.throws(() => parseArgs(["--cwd", ""]), /--cwd needs a directory/);
});

test("the suite spawned by the runner inherits no ambient embeddings profile (issue #872)", async () => {
  const { suiteChildEnv } = await import("../scripts/run-root-suite.ts");
  const saved = { ...process.env };
  try {
    process.env.AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL = "https://embed.example.test";
    process.env.AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY = "k";
    process.env.NAN_API_KEY = "ambient-key";
    const env = suiteChildEnv();
    assert.equal(env.AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL, undefined, "the embed base URL must not reach a suite");
    assert.equal(env.AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY, undefined, "the embed key must not reach a suite");
    assert.equal(env.NAN_API_KEY, undefined, "the provider key must not reach a suite");
    assert.equal(env.PATH, process.env.PATH, "the rest of the environment is inherited");
  } finally {
    for (const name of ["AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL", "AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY", "NAN_API_KEY"]) delete process.env[name];
    Object.assign(process.env, saved);
  }
});

test("no bundle suite inherits the ambient embeddings profile: every bunfig preloads the service scrub (issue #872)", () => {
  // The runner scrubs its children; a package suite run from inside the bundle
  // (`bun run test` in `packages/*`, which spawns its own files) reaches the
  // same rule through the preload each bunfig declares. Both halves are pinned
  // so a package added tomorrow cannot opt out silently.
  const root = path.resolve(import.meta.dirname, "..");
  const configs = [path.join(root, "bunfig.toml"), ...readdirSync(path.join(root, "packages")).map((name) => path.join(root, "packages", name, "bunfig.toml"))];
  let found = 0;
  for (const config of configs) {
    if (!existsSync(config)) continue;
    found += 1;
    assert.match(readFileSync(config, "utf8"), /preload\s*=\s*\[[^\]]*test-preload\.ts/, `${path.relative(root, config)} must preload scripts/test-preload.ts — the service scrub rides that import`);
  }
  assert.ok(found >= 2, `expected the root and package bunfigs, found ${found}`);
});

/* ----------------------------------------- the dev-install compile hook */

// Unit 1011 S5: the local dev install recompiles the host-target binary only
// when `AGENTIC_WORKFLOW_DEV_INSTALL=local`, and only when the hash marker no
// longer matches the tree (the schema dist/ rebuild is the pattern). The hook
// is silent when disarmed and silent when fresh — a suite that recompiles
// every run would pay a compiler on every push for nothing.

test("runDevCompileHook: disarmed by default — no marker read, no build, silence", () => {
  let touched = false;
  const decision = runDevCompileHook({
    env: {},
    compileState: () => {
      touched = true;
      return { status: "stale", detail: "" };
    },
    build: () => {
      touched = true;
      return { outcome: "built", manager: "bun", ms: 0 } as SchemaBuildResult;
    },
  });
  assert.equal(decision.action, "skipped");
  assert.equal(touched, false, "an unarmed dev install pays nothing for the hook");
  assert.deepEqual(decision.lines, []);
});

test("runDevCompileHook: armed and fresh — the marker matches and nothing recompiles", () => {
  let built = false;
  const decision = runDevCompileHook({
    env: { AGENTIC_WORKFLOW_DEV_INSTALL: "local" },
    compileState: () => ({ status: "fresh", detail: "marker matches" }),
    build: () => {
      built = true;
      return { outcome: "built", manager: "bun", ms: 0 } as SchemaBuildResult;
    },
  });
  assert.equal(decision.action, "current");
  assert.equal(built, false);
  assert.deepEqual(decision.lines, []);
});

test("runDevCompileHook: armed and stale — recompiles and reports one line", () => {
  const decision = runDevCompileHook({
    env: { AGENTIC_WORKFLOW_DEV_INSTALL: "local" },
    compileState: () => ({ status: "stale", detail: "src/x.mjs is newer than the marker" }),
    build: () => ({ outcome: "built", ms: 900, target: "bun-linux-x64" }),
  });
  assert.equal(decision.action, "rebuilt");
  assert.equal(decision.lines.length, 1);
  assert.match(decision.lines[0], /compiled runner rebuilt in 0\.9s/);
  assert.match(decision.lines[0], /bun-linux-x64/);
});

test("runDevCompileHook: below-floor refuses with the install hint and never blocks the gate", () => {
  const decision = runDevCompileHook({
    env: { AGENTIC_WORKFLOW_DEV_INSTALL: "local" },
    compileState: () => ({ status: "stale", detail: "" }),
    build: () => ({ outcome: "below-floor", detail: "bun 1.4.5 is below the compile floor 1.5.0 — bun upgrade" }),
  });
  assert.equal(decision.action, "below-floor");
  assert.equal(decision.stop, false, "the gate still runs its suites; the dev install is a convenience, not a gate verdict");
  assert.ok(decision.lines.some((line) => line.includes("1.5.0")));
});

test("runDevCompileHook: an absent toolchain ('unavailable') is one line and no stop", () => {
  const decision = runDevCompileHook({
    env: { AGENTIC_WORKFLOW_DEV_INSTALL: "local" },
    compileState: () => ({ status: "missing", detail: "no binary" }),
    build: () => ({ outcome: "unavailable", detail: "bun is not available on PATH (ENOENT)" }),
  });
  assert.equal(decision.action, "unavailable");
  assert.equal(decision.stop, false);
  assert.equal(decision.lines.length, 1);
});
