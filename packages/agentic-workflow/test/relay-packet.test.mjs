// test-obligation: protects=packages/agentic-workflow/src/relay/Packet.mjs obligations=contract,failure-path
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

const BIN = fileURLToPath(new URL("../bin/agentic-workflow.mjs", import.meta.url));
const UNIT = "798-relay-leg-tier-model";
const CHEAP_ROUTE = "commands.execute-phase";
const REVIEW_ROUTE = "commands.review-change";
const CATALOG_LABEL = "packages/agentic-workflow/src/runner/catalog.json";

let scratch;
let copies = 0;

before(() => {
  scratch = fs.mkdtempSync(path.join(os.tmpdir(), "relay-tiers-"));
});

after(() => {
  fs.rmSync(scratch, { recursive: true, force: true });
});

/** A throwaway workspace holding one unit doc — `tiers` reads nothing else. */
const workspace = () => {
  const root = path.join(scratch, `ws-${++copies}`);
  fs.mkdirSync(path.join(root, "docs", "features", UNIT), { recursive: true });
  fs.writeFileSync(path.join(root, "docs", "features", UNIT, "SPEC.md"), `# 798 — ${UNIT}\n`);
  return root;
};

/** One config text on disk; the CLI reads it, the module never discovers it. */
const config = (body, name = "config") => {
  const file = path.join(scratch, `${name}-${++copies}.json`);
  fs.writeFileSync(file, typeof body === "string" ? body : JSON.stringify(body));
  return file;
};

const routes = (value) => config({ commands: value });

const run = (args, { cwd = workspace() } = {}) =>
  spawnSync(process.execPath, [BIN, "relay", ...args], { encoding: "utf8", cwd });

const line = (stdout, name) => new RegExp(`^${name}: (.+)$`, "m").exec(stdout)?.[1] ?? null;

/**
 * One leg's cells, parsed from the block's own shape
 * (`<leg>: tier <t> · model <ref> · thinking <level> · source <route>`), so the
 * assertions read the grammar the conductor reads.
 */
const leg = (stdout, name) => {
  const value = line(stdout, name);
  assert.ok(value, `the ${name} line is missing:\n${stdout}`);
  const fields = {};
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
  const project = routes({ "execute-phase": { thinking: "high" } }, "project");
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

test("tiers: the config flags do not apply to the packet modes", () => {
  const root = workspace();
  const global = routes({ "execute-phase": { model: "nan/qwen3.6" } });
  const result = run(["check", UNIT, "--global", global], { cwd: root });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /--global does not apply to check/);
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
const obligationRow = (status) =>
  `| O1 | S1 | the ledger resolves from either home | P1 | P1 | execute-phase | \`bun test\` | the gate line in \`## Log\` | ${status} |`;

/** A workspace whose unit doc carries the ledger embedded in `### Obligations`. */
const embeddedHome = (status = "verified") => {
  const root = workspace();
  fs.writeFileSync(
    path.join(root, "docs", "features", UNIT, "SPEC.md"),
    `# 798 — ${UNIT}\n\n## Evidence\n\n### Obligations\n\n${OBLIGATION_HEADER}\n${OBLIGATION_SEPARATOR}\n${obligationRow(status)}\n`,
  );
  return root;
};

/** A workspace whose unit doc names the ledger in a separate file. */
const separateHome = (status = "verified") => {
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
  const source = fs.readFileSync(new URL("../src/relay/Packet.mjs", import.meta.url), "utf8");
  assert.match(source, /from "\.\.\/unit-lineage\/index\.mjs"/, "the one implementation is imported, not copied");
  assert.match(source, /obligationsVerdict/, "the verdict function is what it calls");
  assert.ok(!/OBLIGATION_HEADER|OBLIGATION_CELLS|function obligationRows|function cellsOfRow/.test(source),
    "no second obligations table parser survives in this module");
});
