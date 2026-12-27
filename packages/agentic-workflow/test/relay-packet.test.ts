// test-obligation: protects=packages/agentic-workflow/src/relay/Packet.ts obligations=contract,failure-path
/**
 * relay-packet.test.mjs — issue #798: `relay tiers` resolves each leg's concrete
 * model reference instead of printing the bare tier label.
 *
 * The defect: the block printed `execute: cheap` / `coherence-review: strong`,
 * so the conductor had nothing to pass to `dispatch_relay` and every leg
 * inherited the conductor's model. The block now carries the reference the
 * tier's command route holds, the route it resolved from, and the thinking
 * level the dispatch sets (or `inherit`, which the dispatch omits).
 *
 * Fail-closed is the contract (D2, charter API posture): an unconfigured route,
 * a route whose model is `inherit` or malformed, or an unreadable config file
 * refuses with `RELAY REFUSAL —` exit 2 — never a silent inherit, which is the
 * exact defect this unit reports. The config texts arrive through
 * `--global/--project` (D5, the `resolve-passes` convention): the module stays
 * host-free, the entry point reads the two files the pi host would resolve.
 *
 * Written red-first: the CLI accepted neither flag when this landed.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const BIN = fileURLToPath(new URL("../bin/agentic-workflow.ts", import.meta.url));
const UNIT = "798-relay-leg-tier-model";
const CHEAP_ROUTE = "commands.execute-phase";
const REVIEW_ROUTE = "commands.review-change";
const CATALOG_LABEL = "packages/agentic-workflow/src/runner/catalog.json";

let scratch: string;
let copies = 0;

before(() => {
  scratch = fs.mkdtempSync(path.join(os.tmpdir(), "relay-tiers-"));
});

after(() => {
  fs.rmSync(scratch, { recursive: true, force: true });
});

/** A throwaway workspace holding one unit doc — `tiers` reads nothing else. */
const workspace = (): string => {
  const root = path.join(scratch, `ws-${++copies}`);
  fs.mkdirSync(path.join(root, "docs", "features", UNIT), { recursive: true });
  fs.writeFileSync(path.join(root, "docs", "features", UNIT, "SPEC.md"), `# 798 — ${UNIT}\n`);
  return root;
};

/** One config text on disk; the CLI reads it, the module never discovers it. */
const config = (body: string | Record<string, unknown>, name = "config"): string => {
  const file = path.join(scratch, `${name}-${++copies}.json`);
  fs.writeFileSync(file, typeof body === "string" ? body : JSON.stringify(body));
  return file;
};

const routes = (value: Record<string, unknown>): string => config({ commands: value });

const run = (args: string[], { cwd = workspace() }: { cwd?: string } = {}) =>
  spawnSync(process.execPath, [BIN, "relay", ...args], { encoding: "utf8", cwd });

const line = (stdout: string, name: string): string | null => new RegExp(`^${name}: (.+)$`, "m").exec(stdout)?.[1] ?? null;

/**
 * One leg's cells, parsed from the block's own shape
 * (`<leg>: tier <t> · model <ref> · thinking <level> · source <route>`), so the
 * assertions read the grammar the conductor reads.
 */
const leg = (stdout: string, name: string): Record<string, string> => {
  const value = line(stdout, name);
  assert.ok(value, `the ${name} line is missing:\n${stdout}`);
  const fields: Record<string, string> = {};
  for (const cell of value.split(" · ")) {
    const at = cell.indexOf(" ");
    assert.ok(at > 0, `cell "${cell}" is not \`<field> <value>\``);
    fields[cell.slice(0, at)] = cell.slice(at + 1);
  }
  return fields;
};

/* ------------------------------------------------------------- resolved block */

test("tiers: each leg resolves the route's reference, naming the route it came from", () => {
  const global = routes({
    "execute-phase": { model: "nan/qwen3.6", thinking: "low" },
    "review-change": { model: "anthropic/claude-opus-4-5", thinking: "high" },
  });
  const result = run(["tiers", UNIT, "--global", global]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, new RegExp(`^RELAY-TIERS — ${UNIT}$`, "m"));
  assert.deepEqual(leg(result.stdout, "execute"), {
    tier: "cheap",
    model: "nan/qwen3.6",
    thinking: "low",
    source: CHEAP_ROUTE,
  });
  assert.deepEqual(leg(result.stdout, "coherence-review"), {
    tier: "strong",
    model: "anthropic/claude-opus-4-5",
    thinking: "high",
    source: REVIEW_ROUTE,
  });
  assert.equal(line(result.stdout, "catalog"), CATALOG_LABEL);
  assert.equal(line(result.stdout, "verdict"), "PASS");
  assert.doesNotMatch(result.stdout, /model-discipline:/,
    "two distinct legs models print no advisory — the line is the same-model signal only");
});

test("tiers: both leg kinds resolving one model prints the model-discipline advisory, still PASS (issue #1136)", () => {
  const global = routes({
    "execute-phase": { model: "zhipuai/glm-5.3-flash", thinking: "low" },
    "review-change": { model: "zhipuai/glm-5.3-flash", thinking: "high" },
  });
  const result = run(["tiers", UNIT, "--global", global]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /^\+ model-discipline: /m,
    "identical models across the two leg kinds print the advisory line");
  assert.match(result.stdout, /distinct from/i,
    "the advisory names the discipline: the coherence review on a model distinct from the executor's");
  assert.match(result.stdout, /recorded exception|operator|configured/i,
    "the advisory names the recorded-exception door, never a refusal");
  assert.equal(line(result.stdout, "verdict"), "PASS", "the advisory never moves the verdict");
});

test("check: the pending dispatch line carries the model-discipline advisory for a same-model pair (issue #1136)", async () => {
  const { checkPacket } = await import("../src/relay/Packet.ts");
  const catalog = JSON.parse(fs.readFileSync(new URL("../src/runner/catalog.json", import.meta.url), "utf8"));
  const globalText = JSON.stringify({
    commands: {
      "execute-phase": { model: "zhipuai/glm-5.3-flash", thinking: "low" },
      "review-change": { model: "zhipuai/glm-5.3-flash", thinking: "high" },
    },
  });
  const block = checkPacket({
    workspace: process.cwd(),
    unit: { slug: UNIT } as never,
    packet: { absolute: path.join(scratch, "no-packet"), relative: ".agentic-workflow/relays/none" },
    catalogPath: new URL("../src/runner/catalog.json", import.meta.url).pathname,
    globalText,
  });
  assert.ok(block.lines.some((value: string) => value.startsWith("+ model-discipline:")),
    `the check block prints the advisory:\n${block.lines.join("\n")}`);
});

test("tiers: two runs print byte-identical blocks", () => {
  const global = routes({ "execute-phase": { model: "nan/qwen3.6" }, "review-change": { model: "nan/glm5.3-flash" } });
  const cwd = workspace();
  const first = run(["tiers", UNIT, "--global", global], { cwd });
  const second = run(["tiers", UNIT, "--global", global], { cwd });
  assert.equal(first.status, 0, first.stderr);
  assert.equal(first.stdout, second.stdout);
});

test("tiers: the project file overrides per key — a project thinking keeps the global model", () => {
  const global = routes({
    "execute-phase": { model: "nan/qwen3.6", thinking: "low" },
    "review-change": { model: "nan/glm5.3-flash" },
  });
  const project = config({ commands: { "execute-phase": { thinking: "high" } } }, "project");
  const result = run(["tiers", UNIT, "--global", global, "--project", project]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(leg(result.stdout, "execute").model, "nan/qwen3.6");
  assert.equal(leg(result.stdout, "execute").thinking, "high");
});

test("tiers: a route without a thinking level prints inherit — the field the dispatch omits", () => {
  const global = routes({ "execute-phase": { model: "nan/qwen3.6" }, "review-change": { model: "nan/glm5.3-flash" } });
  const result = run(["tiers", UNIT, "--global", global]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(leg(result.stdout, "execute").thinking, "inherit");
});

test("tiers: a chain-valued route resolves to its first entry", () => {
  const global = routes({
    "execute-phase": { model: ["a/m1", "b/m2"] },
    "review-change": { model: "nan/glm5.3-flash" },
  });
  const result = run(["tiers", UNIT, "--global", global]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(leg(result.stdout, "execute").model, "a/m1");
});

/* ------------------------------------------------------------ fail closed */

test("tiers: a leg whose route is unconfigured refuses, never inheriting", () => {
  const global = routes({ "execute-phase": { model: "nan/qwen3.6" } });
  const result = run(["tiers", UNIT, "--global", global]);
  assert.equal(result.status, 2, result.stdout);
  assert.equal(result.stdout, "", "a refusal never prints a partial block");
  assert.match(result.stderr, /^RELAY REFUSAL — /m);
  assert.match(result.stderr, /\$\.commands\.review-change/);
  assert.match(result.stderr, /coherence-review/, "the refusal names the leg it came from");
});

test("tiers: no config at all refuses — the unconfigured case is the reported defect, not an inherit", () => {
  const result = run(["tiers", UNIT]);
  assert.equal(result.status, 2, result.stdout);
  assert.match(result.stderr, /^RELAY REFUSAL — /m);
  assert.match(result.stderr, /\$\.commands\.execute-phase/);
});

test("tiers: a route whose model is inherit holds no reference — refusal naming the model path", () => {
  const global = routes({ "execute-phase": { model: "inherit" }, "review-change": { model: "nan/glm5.3-flash" } });
  const result = run(["tiers", UNIT, "--global", global]);
  assert.equal(result.status, 2, result.stdout);
  assert.match(result.stderr, /\$\.commands\.execute-phase\.model/);
});

test("tiers: a malformed reference refuses naming its path", () => {
  const global = routes({ "execute-phase": { model: "nan/qwen3.6" }, "review-change": { model: "not-a-reference" } });
  const result = run(["tiers", UNIT, "--global", global]);
  assert.equal(result.status, 2, result.stdout);
  assert.match(result.stderr, /\$\.commands\.review-change\.model/);
});

test("tiers: an invalid thinking level refuses naming its path", () => {
  const global = routes({ "execute-phase": { model: "nan/qwen3.6", thinking: "loud" }, "review-change": { model: "nan/glm5.3-flash" } });
  const result = run(["tiers", UNIT, "--global", global]);
  assert.equal(result.status, 2, result.stdout);
  assert.match(result.stderr, /\$\.commands\.execute-phase\.thinking/);
});

test("tiers: an unreadable config file refuses — present but unreadable is never unconfigured", () => {
  const result = run(["tiers", UNIT, "--global", path.join(scratch, "absent", "config.json")]);
  assert.equal(result.status, 2, result.stdout);
  assert.match(result.stderr, /^RELAY REFUSAL — global config is present but unreadable/m);
});

/* -------------------------------------------------------------------- usage */

test("tiers: the usage text names the pi host's config stem, the two files a conductor passes", () => {
  const result = run(["tiers", UNIT, "--global"]);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /--global needs a path/);
  assert.match(result.stderr, /pi-agentic-workflow\.json5/, "the usage line names the stem the pi host resolves");
});

// Issue #863 D2: `check` now prints the pending leg's dispatch reference, so it
// needs the two routing files `tiers` already takes. The refusal is narrowed to
// the modes that read no route — never dropped.
test("the config flags apply to tiers and check, and to no other packet mode", () => {
  const root = packetWorkspace();
  const global = routes({
    "execute-phase": { model: "nan/qwen3.6" },
    "review-change": { model: "anthropic/claude-opus-4-5" },
  });
  assert.equal(run(["check", UNIT, "--global", global], { cwd: root }).status, 0, "check resolves its dispatch line");
  assert.equal(run(["tiers", UNIT, "--global", global], { cwd: root }).status, 0, "tiers keeps its flags");
  for (const mode of ["budget", "obligations", "closeout"]) {
    const result = run([mode, UNIT, "--global", global], { cwd: root });
    assert.equal(result.status, 2, `${mode} refuses a config flag`);
    assert.match(result.stderr, new RegExp(`--global does not apply to ${mode}`));
  }
});

/* ------------------------------------------------- the pending leg's reference */

// Issue #863 — the tier reference the conductor must dispatch with used to exist
// only in `relay tiers`' block, so a leg inherited the conductor's model whenever
// nobody copied it. One owner (`relay/dispatch.mjs`) now answers "which leg is
// pending, and which reference does it dispatch with", and `relay check` prints it
// at the restart moment that never re-runs `tiers`.

/** A workspace carrying one unit doc and one packet, the shape `check` reads. */
const packetWorkspace = (baton: string = "State: Active\nLegs: 2 → 3\nPhase: P3\n"): string => {
  const root = workspace();
  const dir = path.join(root, ".agentic-workflow", "relays", UNIT);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, "charter.md"),
    `# Charter\n\nGoal: docs/features/${UNIT}/SPEC.md and its acceptance criteria.\n`,
  );
  fs.writeFileSync(path.join(dir, "status.md"), `# Baton\n\n${baton}`);
  fs.writeFileSync(path.join(dir, "log.md"), "# Log\n\n## Leg 1\n\ndone\n");
  return root;
};

test("dispatch: the leg kind comes from the baton's phase cursor", async () => {
  const { legKindOf, PENDING_LEG_STATES } = await import("../src/relay/dispatch.ts");
  const { BATON_STATES } = await import("../src/relay/Packet.ts");
  // The pending pair is a projection of the closed state set, never a second
  // vocabulary: a state pi-web adds or removes cannot leave this module behind.
  for (const state of PENDING_LEG_STATES) assert.ok((BATON_STATES as readonly string[]).includes(state), `${state} is a BATON_STATE`);
  assert.equal(legKindOf({ state: "Active", phase: "P3" }), "execute");
  assert.equal(legKindOf({ state: "Draft — awaiting approval", phase: "P1" }), "execute");
  assert.equal(legKindOf({ state: "Active", phase: "done" }), "coherence-review");
  assert.equal(legKindOf({ state: "Complete", phase: "done" }), null, "a complete relay has no pending leg");
  assert.equal(legKindOf({ state: "Needs help", phase: "P2" }), null);
  assert.equal(legKindOf({ state: "Active", phase: null }), null, "an unreadable cursor resolves nothing");
});

test("dispatch: the tier comes from the catalog's own budget_tier rows", async () => {
  const { legTiersOf } = await import("../src/relay/dispatch.ts");
  const catalog = JSON.parse(fs.readFileSync(new URL("../src/runner/catalog.json", import.meta.url), "utf8")) as {
    catalog: { implement: { budget_tier: string } };
    relay: unknown;
  };
  assert.deepEqual(legTiersOf(catalog), { execute: "cheap", "coherence-review": "strong" });
  catalog.catalog.implement.budget_tier = "strong";
  assert.equal(legTiersOf(catalog)?.execute, "strong", "the tier is read, never hardcoded");
  delete (catalog as { relay?: unknown }).relay;
  assert.equal(legTiersOf(catalog), null, "a catalog with no relay mapping resolves nothing");
});

test("dispatch: pendingLegReference composes the cursor, the tier and the route", async () => {
  const { pendingLegReference } = await import("../src/relay/dispatch.ts");
  const catalog = JSON.parse(fs.readFileSync(new URL("../src/runner/catalog.json", import.meta.url), "utf8"));
  const globalText = JSON.stringify({
    commands: {
      "execute-phase": { model: "nan/deepseek-v4-flash", thinking: "off" },
      "review-change": { model: "anthropic/claude-opus-4-5", thinking: "high" },
    },
  });
  const execute = pendingLegReference({ baton: { state: "Active", phase: "P2" }, catalog, globalText });
  assert.deepEqual(execute, {
    kind: "execute",
    tier: "cheap",
    model: "nan/deepseek-v4-flash",
    thinking: "off",
    source: "commands.execute-phase",
  });
  const review = pendingLegReference({ baton: { state: "Active", phase: "done" }, catalog, globalText });
  assert.ok(review, "a pending review leg resolves a reference");
  assert.equal(review.kind, "coherence-review");
  assert.equal(review.model, "anthropic/claude-opus-4-5");
  assert.equal(pendingLegReference({ baton: { state: "Complete", phase: "done" }, catalog, globalText }), null);
  assert.throws(
    () => pendingLegReference({ baton: { state: "Active", phase: "P1" }, catalog }),
    /\$\.commands\.execute-phase/u,
    "no route is a refusal naming the JSON path, never an inherit",
  );
});

test("the leg tiers have one owner and three consumers", () => {
  const packet = fs.readFileSync(new URL("../src/relay/Packet.ts", import.meta.url), "utf8");
  const router = fs.readFileSync(new URL("../src/runner/unit-route.ts", import.meta.url), "utf8");
  assert.match(packet, /^import \{[^}]*\} from "\.\/dispatch\.ts";$/mu, "the packet reader imports the owner");
  assert.match(router, /^import \{[^}]*legTiersOf[^}]*\} from "\.\.\/relay\/dispatch\.ts";$/mu, "the router imports the owner");
  // The leg mapping is the owner\x27s: neither consumer reads `relay.legs` or a
  // leg\x27s `budget_tier` again. The router\x27s own step-tier reads (#291 AC4) are a
  // different question and keep their lines untouched.
  for (const [name, source] of [["Packet.ts", packet], ["unit-route.mjs", router]]) {
    assert.doesNotMatch(source, /relay\?\.legs|catalog\.relay\.legs/u, `${name} re-derives no leg mapping`);
  }
  assert.doesNotMatch(packet, /budget_tier/u, "the packet reader re-derives no tier");
  assert.doesNotMatch(router, /legs\?\.\[?leg\]?\.\?*\.step/u);
});

test("check prints the pending leg's dispatch reference", () => {
  const root = packetWorkspace();
  const global = routes({
    "execute-phase": { model: "nan/deepseek-v4-flash", thinking: "off" },
    "review-change": { model: "anthropic/claude-opus-4-5", thinking: "high" },
  });
  const result = run(["check", UNIT, "--global", global], { cwd: root });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.equal(line(result.stdout, "dispatch"), "leg 3 · kind execute · tier cheap · model nan/deepseek-v4-flash · thinking off · source commands.execute-phase");
  assert.equal(line(result.stdout, "verdict"), "PASS", "a resolvable reference never moves the packet verdict");
});

test("check prints unresolved, naming the reason, when the route holds no reference", () => {
  const root = packetWorkspace();
  const result = run(["check", UNIT], { cwd: root });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const dispatch = line(result.stdout, "dispatch");
  assert.ok(dispatch, result.stdout);
  assert.match(dispatch, /^unresolved — /u);
  assert.match(dispatch, /\$\.commands\.execute-phase/u);
  assert.equal(line(result.stdout, "verdict"), "PASS", "a broken route is not a broken packet");
});

test("check reports no pending leg for a complete packet", () => {
  const root = packetWorkspace("State: Complete\nLegs: 7 → 8\nPhase: done\nReview: receipt current at 0123456789abcdef0123456789abcdef01234567\n");
  const global = routes({
    "execute-phase": { model: "nan/deepseek-v4-flash" },
    "review-change": { model: "anthropic/claude-opus-4-5" },
  });
  const result = run(["check", UNIT, "--global", global], { cwd: root });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.equal(line(result.stdout, "dispatch"), "none — no pending leg");
});

/* ------------------------------------------------- obligations: one reader ── */

// Issue #842 S5. `obligationsOf` used to parse the ledger itself and read only
// `planning-obligations.md`, so an embedded-home unit could never pass the relay
// — two behaviours for one rule (the divergence unit 794's shape exposed). The
// mode now consumes the `unit-lineage` verdict, and the block it prints is the
// same block `skills/unit-lane/references/RELAY.md` teaches the lane to read.

const OBLIGATION_HEADER =
  "| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |";
const OBLIGATION_SEPARATOR = "|---|---|---|---|---|---|---|---|---|";

/** One ledger row in the nine-column shape, with a real evidence cell. */
const obligationRow = (status: string): string =>
  `| O1 | S1 | the ledger resolves from either home | P1 | P1 | execute-phase | \`bun test\` | the gate line in \`## Log\` | ${status} |`;

/** A workspace whose unit doc carries the ledger embedded in `### Obligations`. */
const embeddedHome = (status: string = "verified"): string => {
  const root = workspace();
  fs.writeFileSync(
    path.join(root, "docs", "features", UNIT, "SPEC.md"),
    `# 798 — ${UNIT}\n\n## Evidence\n\n### Obligations\n\n${OBLIGATION_HEADER}\n${OBLIGATION_SEPARATOR}\n${obligationRow(status)}\n`,
  );
  return root;
};

/** A workspace whose unit doc names the ledger in a separate file. */
const separateHome = (status: string = "verified"): string => {
  const root = workspace();
  fs.writeFileSync(path.join(root, "docs", "features", UNIT, "SPEC.md"), `# 798 — ${UNIT}\n`);
  fs.writeFileSync(
    path.join(root, "docs", "features", UNIT, "planning-obligations.md"),
    `${OBLIGATION_HEADER}\n${OBLIGATION_SEPARATOR}\n${obligationRow(status)}\n`,
  );
  return root;
};

test("obligations: an embedded-home ledger passes — the home the old reader could never read", () => {
  const result = run(["obligations", UNIT], { cwd: embeddedHome() });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(result.stdout.split("\n")[0], `RELAY-OBLIGATIONS — ${UNIT}`, "the block names the unit first");
  assert.equal(line(result.stdout, "rows"), "1");
  assert.equal(line(result.stdout, "verified"), "1");
  assert.equal(line(result.stdout, "n/a"), "0");
  assert.equal(line(result.stdout, "open"), "0");
  assert.equal(line(result.stdout, "verdict"), "PASS");
  assert.doesNotMatch(result.stdout, /faults:/, "a passing ledger lists no fault");
});

test("obligations: the separate-file home still passes, unchanged", () => {
  const result = run(["obligations", UNIT], { cwd: separateHome() });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(line(result.stdout, "verdict"), "PASS");
});

test("obligations: an open row fails with the finding's id, never a bare exit code", () => {
  const result = run(["obligations", UNIT], { cwd: embeddedHome("planned") });
  assert.equal(result.status, 1, result.stdout);
  assert.equal(line(result.stdout, "verdict"), "FAIL");
  assert.match(result.stdout, /faults:/, "the block names its faults");
  assert.match(result.stdout, /O1/, "the fault names the open row");
});

test("obligations: a row that does not carry the header's columns refuses instead of being dropped", () => {
  const root = workspace();
  fs.writeFileSync(
    path.join(root, "docs", "features", UNIT, "SPEC.md"),
    `# 798 — ${UNIT}\n\n### Obligations\n\n${OBLIGATION_HEADER}\n${OBLIGATION_SEPARATOR}\n| O1 | S1 | short | P1 |\n`,
  );
  const result = run(["obligations", UNIT], { cwd: root });
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /cells/, "the fault names the cell count");
});

test("obligations: one reader — the module imports the verdict and parses no table of its own", () => {
  const source = fs.readFileSync(new URL("../src/relay/Packet.ts", import.meta.url), "utf8");
  assert.match(source, /from "\.\.\/unit-lineage\/index\.ts"/, "the one implementation is imported, not copied");
  assert.match(source, /obligationsVerdict/, "the verdict function is what it calls");
  assert.ok(!/OBLIGATION_HEADER|OBLIGATION_CELLS|function obligationRows|function cellsOfRow/.test(source),
    "no second obligations table parser survives in this module");
});
