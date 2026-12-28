#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/relay/Packet.ts obligations=contract,failure-path

/**
 * relay-packet.test.mjs — the packet checker's suite (red-first, issue #294).
 *
 * The contract under test (unit 82 `## Specs` S4, S5, S6, S7, S9, S11, S12, S25):
 *   - a packet is pi-web's three documents, validated with pi-web's own bounds;
 *   - the charter is a pointer (it names an existing unit doc and restates no
 *     plan, gate or step);
 *   - the baton is a state + a leg cursor + a phase cursor + evidence pointers,
 *     never a second copy of the unit doc's evidence table;
 *   - `decisions.md` is optional, never required;
 *   - the leg tier comes from the runner's bundled catalog only;
 *   - the coherence verdict matches the `REVIEW-VERDICT` grammar owned by
 *     `skills/unit-lane/references/REVIEW.md`;
 *   - the handover (charter + baton) measures under the declared ceiling.
 *
 * The corpus lives in `packages/agentic-workflow/test/fixtures/relay-packet/`: one accepted packet and
 * one rejected document per fault class, so a regression names the document that
 * caught it. Every run copies the corpus into a throwaway tree, so no test can
 * mutate a committed fixture.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

import { RELAY_MODES } from "../src/relay/Packet.ts";

/** The crate's entry and the subcommand this suite judges (issue #858): the
 *  `scripts/` forwarder the suite used to spawn is retired. */
const CRATE_CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "bin", "agentic-workflow.ts");
const CRATE_COMMAND = "relay";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const SCRIPT = CRATE_CLI;
const CORPUS = path.join(ROOT, "packages", "agentic-workflow", "test", "fixtures", "relay-packet");
const CATALOG = path.join(ROOT, "packages", "agentic-workflow", "src", "runner", "catalog.json");
const BUDGETS = path.join(ROOT, "docs", "workflow", "SKILL_CONTEXT_BUDGETS.json");

const UNIT = "20-relay-unit";
const PACKET = ".agentic-workflow/relays/20-relay-unit";

let scratch: string;

before(() => {
  scratch = fs.mkdtempSync(path.join(os.tmpdir(), "relay-packet-"));
});

after(() => {
  fs.rmSync(scratch, { recursive: true, force: true });
});

/** A throwaway copy of the corpus, so a mutation never touches the committed tree. */
let copies = 0;
const tree = () => {
  const dir = path.join(scratch, `tree-${++copies}`);
  fs.cpSync(CORPUS, dir, { recursive: true });
  return dir;
};

const run = (args: string[], { root = CORPUS, catalog = CATALOG, budgets = BUDGETS, env = {} }: { root?: string; catalog?: string; budgets?: string; env?: Record<string, string> } = {}) => spawnSync(
  process.execPath,
  [SCRIPT, CRATE_COMMAND, ...args],
  {
    encoding: "utf8",
    cwd: ROOT,
    env: {
      ...process.env,
      RELAY_PACKET_REPO: root,
      RELAY_PACKET_CATALOG: catalog,
      RELAY_PACKET_BUDGETS: budgets,
      ...env,
    },
  },
);

const write = (root: string, relative: string, body: string): void => {
  const target = path.join(root, relative);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, body);
};

/** Swap one packet document for its rejected corpus twin. */
const swap = (root: string, document: string, fixture: string): void => {
  fs.copyFileSync(path.join(CORPUS, "rejected", fixture), path.join(root, PACKET, document));
};

const copyCatalog = (mutate: (catalog: any) => void): string => {
  const copy = path.join(scratch, `catalog-${++copies}.json`);
  const catalog = JSON.parse(fs.readFileSync(CATALOG, "utf8"));
  mutate(catalog);
  fs.writeFileSync(copy, JSON.stringify(catalog, null, 2));
  return copy;
};

const copyBudgets = (mutate: (budgets: any) => void): string => {
  const copy = path.join(scratch, `budgets-${++copies}.json`);
  const budgets = JSON.parse(fs.readFileSync(BUDGETS, "utf8"));
  mutate(budgets);
  fs.writeFileSync(copy, JSON.stringify(budgets, null, 2));
  return copy;
};

const line = (stdout: string, name: string): string | null => new RegExp(`^${name}: (.+)$`, "m").exec(stdout)?.[1] ?? null;

/* --------------------------------------------------------------- check: PASS */

test("check: the accepted packet passes with the fixed block", () => {
  const result = run(["check", UNIT]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /^RELAY-PACKET — 20-relay-unit$/m);
  assert.equal(line(result.stdout, "packet"), PACKET);
  assert.equal(line(result.stdout, "state"), "Active");
  assert.equal(line(result.stdout, "legs"), "1 → 2");
  assert.equal(line(result.stdout, "phase"), "P2");
  assert.equal(line(result.stdout, "verdict"), "PASS");
  assert.match(line(result.stdout, "fingerprint") ?? "", /^[0-9a-f]{16}$/);
});

test("check: two runs print byte-identical blocks", () => {
  const first = run(["check", UNIT]);
  const second = run(["check", UNIT]);
  assert.equal(first.status, 0, first.stderr);
  assert.equal(first.stdout, second.stdout);
});

test("check: the packet is accepted without decisions.md — the document is optional", () => {
  assert.equal(fs.existsSync(path.join(CORPUS, PACKET, "decisions.md")), false);
  const result = run(["check", UNIT]);
  assert.equal(result.status, 0, result.stderr);
});

test("check: a decisions.md beside the packet is accepted when it carries text", () => {
  const root = tree();
  write(root, `${PACKET}/decisions.md`, "# Decisions\n\n- D1 — keep the packet pointer-only.\n");
  const result = run(["check", UNIT], { root });
  assert.equal(result.status, 0, result.stderr);
});

test("check: an empty decisions.md is refused, never silently ignored", () => {
  const root = tree();
  write(root, `${PACKET}/decisions.md`, "   \n\n");
  const result = run(["check", UNIT], { root });
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /decisions\.md must contain saved text/);
});

test("check: a well-formed REVIEW-VERDICT in the unit doc passes", () => {
  const root = tree();
  fs.appendFileSync(path.join(root, "docs", "features", UNIT, "SPEC.md"), [
    "",
    "REVIEW-VERDICT: PASS",
    "- Findings: 0 material, 1 report-notes",
    "- Evidence reproduced: yes",
    "- AC integrity: unchanged from triage",
    "",
  ].join("\n"));
  const result = run(["check", UNIT], { root });
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

/* -------------------------------------------------------------- check: FAULT */

const faults: Array<[string, string, string, RegExp]> = [
  ["a charter that restates the plan's tasks", "charter.md", "charter-restates-tasks.md", /charter restates the plan/],
  ["a charter that names a unit doc that does not exist", "charter.md", "charter-missing-unit-doc.md", /names no existing unit doc/],
  ["a baton whose state is outside the closed set", "status.md", "status-unknown-state.md", /state must be one of/],
  ["a baton that duplicates an evidence row", "status.md", "status-duplicates-evidence.md", /baton duplicates the unit doc's evidence/],
  ["a baton whose leg cursor is malformed", "status.md", "status-bad-cursor.md", /leg cursor/],
  ["a baton with no phase cursor", "status.md", "status-no-phase.md", /phase cursor/],
  ["a log with no leg entry", "log.md", "log-no-legs.md", /carries no leg entry/],
];

for (const [what, document, fixture, expected] of faults) {
  test(`check: refuses ${what}`, () => {
    const root = tree();
    swap(root, document, fixture);
    const result = run(["check", UNIT], { root });
    assert.equal(result.status, 1, result.stdout);
    assert.equal(line(result.stdout, "verdict"), "FAIL");
    assert.match(result.stdout, expected);
    assert.match(result.stdout, new RegExp(`rejected/${fixture.replace(".", "\\.")}|${document.replace(".", "\\.")}`));
  });
}

test("check: refuses a malformed REVIEW-VERDICT block", () => {
  const root = tree();
  fs.copyFileSync(path.join(CORPUS, "rejected", "verdict-malformed.md"), path.join(root, "docs", "features", UNIT, "SPEC.md"));
  const result = run(["check", UNIT], { root });
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /REVIEW-VERDICT/);
});

test("check: refuses a missing document", () => {
  const root = tree();
  fs.rmSync(path.join(root, PACKET, "status.md"));
  const result = run(["check", UNIT], { root });
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /status\.md is missing/);
});

test("check: refuses an empty document", () => {
  const root = tree();
  write(root, `${PACKET}/charter.md`, "\n\n");
  const result = run(["check", UNIT], { root });
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /charter\.md must contain saved text/);
});

test("check: refuses a document above pi-web's 256 KiB bound", () => {
  const root = tree();
  write(root, `${PACKET}/log.md`, `# Log\n\n## Leg 1\n\n${"x".repeat(256 * 1024)}\n`);
  const result = run(["check", UNIT], { root });
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /log\.md must be at most 262144 bytes/);
});

test("check: refuses a packet that is not a directory", () => {
  const root = tree();
  fs.rmSync(path.join(root, PACKET), { recursive: true, force: true });
  write(root, `${PACKET}/charter.md`, "# not a packet\n");
  const result = run(["check", UNIT, "--packet", `${PACKET}/charter.md`], { root });
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /packet must be a directory/);
});

test("check: refuses an unknown unit", () => {
  const result = run(["check", "99-nope"]);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /unknown unit/);
});

/* ---------------------------------------------------------------- budget gate */

test("budget: the accepted handover measures under the declared ceiling", () => {
  const result = run(["budget", UNIT]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const measured = Number(line(result.stdout, "measured")?.replace(" est", ""));
  const ceiling = Number(line(result.stdout, "ceiling")?.replace(" est", ""));
  assert.ok(Number.isFinite(measured) && measured > 0, result.stdout);
  assert.ok(measured < ceiling, `measured ${measured} must sit under ${ceiling}`);
  assert.equal(line(result.stdout, "verdict"), "PASS");
});

test("budget: a handover above the ceiling fails closed", () => {
  const root = tree();
  write(root, `${PACKET}/status.md`, `# Baton\n\nState: Active\nLegs: 1 → 2\nPhase: P2\n\n${"- filler line for the ceiling case\n".repeat(400)}`);
  const result = run(["budget", UNIT], { root });
  assert.equal(result.status, 1, result.stdout);
  assert.equal(line(result.stdout, "verdict"), "FAIL");
  assert.match(result.stdout, /measured .* > ceiling/);
});

test("budget: the ceiling is read from the budgets manifest, never a constant", () => {
  const budgets = copyBudgets((manifest: any) => {
    manifest.relays.legHandoverEstimateMax = 10;
  });
  const result = run(["budget", UNIT], { budgets });
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /^ceiling: 10 est$/m);
});

test("budget: a manifest without the relays ceiling fails closed", () => {
  const budgets = copyBudgets((manifest: any) => {
    delete manifest.relays;
  });
  const result = run(["budget", UNIT], { budgets });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /relays\.legHandoverEstimateMax/);
});

/* ---------------------------------------------------------- tier → reference */

/**
 * #798 — the block no longer prints a bare tier label: each leg carries the
 * model reference its tier's command route holds, the route it resolved from,
 * and the thinking level the dispatch sets (`inherit` means the flag is
 * omitted). The two config texts arrive through `--global/--project`, exactly
 * the `resolve-passes` convention, and an unresolving route refuses closed —
 * inheritance is what the block exists to replace.
 */

const leg = (stdout: string, name: string): Record<string, any> => {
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

const routingConfig = (root: string, commands: unknown, name: string = "routing"): string => {
  write(root, `${name}.json`, JSON.stringify({ commands }));
  return path.join(root, `${name}.json`);
};

test("tiers: each leg resolves the reference its route carries, naming that route", () => {
  const root = tree();
  const global = routingConfig(root, {
    "execute-phase": { model: "nan/qwen3.6", thinking: "low" },
    "review-change": { model: "anthropic/claude-opus-4-5", thinking: "high" },
  });
  const result = run(["tiers", UNIT, "--global", global], { root });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.deepEqual(leg(result.stdout, "execute"), {
    tier: "cheap",
    model: "nan/qwen3.6",
    thinking: "low",
    source: "commands.execute-phase",
  });
  assert.deepEqual(leg(result.stdout, "coherence-review"), {
    tier: "strong",
    model: "anthropic/claude-opus-4-5",
    thinking: "high",
    source: "commands.review-change",
  });
  assert.equal(line(result.stdout, "catalog"), "packages/agentic-workflow/src/runner/catalog.json");
  assert.equal(line(result.stdout, "verdict"), "PASS");
});

test("tiers: a catalog that flips the implement tier flips the leg's tier and its route", () => {
  const root = tree();
  const catalog = copyCatalog((value: any) => {
    value.catalog.implement.budget_tier = "strong";
  });
  const global = routingConfig(root, {
    "execute-phase": { model: "nan/qwen3.6" },
    "review-change": { model: "anthropic/claude-opus-4-5" },
  });
  const result = run(["tiers", UNIT, "--global", global], { root, catalog });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(leg(result.stdout, "execute").tier, "strong", "the tier is read, never hardcoded");
  assert.equal(leg(result.stdout, "execute").source, "commands.review-change", "a flipped tier resolves its own route");
});

test("tiers: no route configured refuses — the block never falls back to a bare label", () => {
  const result = run(["tiers", UNIT]);
  assert.equal(result.status, 2);
  assert.equal(result.stdout, "");
  assert.match(result.stderr, /^RELAY REFUSAL — /m);
  assert.match(result.stderr, /\$\.commands\.execute-phase/);
});

test("tiers: a catalog with no relay mapping fails closed", () => {
  const catalog = copyCatalog((value: any) => {
    delete value.relay;
  });
  const result = run(["tiers", UNIT], { catalog });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /catalog: no relay leg mapping/);
});

/* ------------------------------------------- check: the pending leg's reference */

// Issue #863 — the restart path's defect: after a lane restart the conductor ran
// `relay check` and `relay budget`, never `relay tiers`, and dispatched without
// the reference. The packet block now carries it, and an unresolvable route is
// printed as such instead of leaving the leg to inherit the conductor's model.

test("check: the pending leg's dispatch reference is printed with the packet", () => {
  const root = tree();
  const global = routingConfig(root, {
    "execute-phase": { model: "nan/deepseek-v4-flash", thinking: "off" },
    "review-change": { model: "anthropic/claude-opus-4-5", thinking: "high" },
  });
  const result = run(["check", UNIT, "--global", global], { root });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(
    line(result.stdout, "dispatch"),
    "leg 2 · kind execute · tier cheap · model nan/deepseek-v4-flash · thinking off · source commands.execute-phase",
  );
  assert.equal(line(result.stdout, "legs"), "1 → 2", "the leg the line names is the baton's own cursor");
  assert.equal(line(result.stdout, "verdict"), "PASS");
});

test("check: an unresolvable route prints unresolved and never moves the verdict", () => {
  const root = tree();
  const result = run(["check", UNIT], { root });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const dispatch = line(result.stdout, "dispatch");
  assert.ok(dispatch, result.stdout);
  assert.match(dispatch, /^unresolved — /u);
  assert.match(dispatch, /\$\.commands\.execute-phase/u);
  assert.equal(line(result.stdout, "verdict"), "PASS", "a broken route is not a broken packet");
});

test("check: no pending leg is stated, never guessed", () => {
  const root = tree();
  write(root, `${PACKET}/status.md`, "# Baton\n\nState: Complete\nLegs: 7 → 8\nPhase: done\nReview: receipt current at 0123456789abcdef0123456789abcdef01234567\n");
  const global = routingConfig(root, {
    "execute-phase": { model: "nan/deepseek-v4-flash" },
    "review-change": { model: "anthropic/claude-opus-4-5" },
  });
  const result = run(["check", UNIT, "--global", global], { root });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(line(result.stdout, "dispatch"), "none — no pending leg");
});

test("relay-dispatch@1 is published on the relay contract and its rows resolve", () => {
  // The block is the contract for the line `relay check` prints: each row's
  // `shape` cell names a placeholder form, and this case proves the command
  // really produces it — a grammar nobody renders is prose wearing a fence.
  const contract = fs.readFileSync(path.join(ROOT, "skills", "unit-lane", "references", "RELAY.md"), "utf8");
  const block = /```text\nrelay-dispatch@1\n([\s\S]*?)```/u.exec(contract);
  assert.ok(block, "the contract publishes the relay-dispatch@1 block");
  const rows = new Map<string, string>();
  for (const row of block[1].split("\n").slice(1)) {
    const cells = row.split(" | ");
    if (cells.length < 2) continue;
    rows.set(cells[0], cells[1]);
  }
  assert.deepEqual([...rows.keys()], ["line", "unresolved", "model-discipline", "none", "transport", "tool"], "the block's six rows, in order (transport/tool joined in issue #963; the model-discipline advisory in issue #1136)");

  // A placeholder form becomes a pattern: `<name>` is one non-empty field.
  const patternOf = (shape: string): RegExp =>
    new RegExp(
      `^${shape
        .replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")
        .replace(/&lt;[^&]+&gt;/gu, ".+?")
        .replace(/<[^>]+>/gu, ".+?")
        .replace(/\|/gu, "\\|")}$`,
      "u",
    );

  const root = tree();
  const global = routingConfig(root, {
    "execute-phase": { model: "nan/deepseek-v4-flash", thinking: "off" },
    "review-change": { model: "anthropic/claude-opus-4-5", thinking: "high" },
  });
  const resolved = run(["check", UNIT, "--global", global], { root });
  assert.equal(resolved.status, 0, resolved.stderr || resolved.stdout);
  const dispatch = line(resolved.stdout, "dispatch");
  assert.match(`dispatch: ${dispatch}`, patternOf(rows.get("line")!), "the line row is what the packet prints");
  assert.match(dispatch!, /kind (?:execute|coherence-review)/u, "the line row names the leg kind (issue #963)");
  const transport = line(resolved.stdout, "transport");
  assert.match(`transport: ${transport}`, patternOf(rows.get("transport")!), "the transport row is what the packet prints (issue #963)");

  const unresolved = run(["check", UNIT], { root: tree() });
  assert.match(`dispatch: ${line(unresolved.stdout, "dispatch")}`, patternOf(rows.get("unresolved")!), "the unresolved row is what a route-less packet prints");

  const completeRoot = tree();
  write(completeRoot, `${PACKET}/status.md`, "# Baton\n\nState: Complete\nLegs: 7 → 8\nPhase: done\nReview: receipt current at 0123456789abcdef0123456789abcdef01234567\n");
  const completeGlobal = routingConfig(completeRoot, { "execute-phase": { model: "nan/deepseek-v4-flash" }, "review-change": { model: "anthropic/claude-opus-4-5" } });
  const none = run(["check", UNIT, "--global", completeGlobal], { root: completeRoot });
  assert.match(`dispatch: ${line(none.stdout, "dispatch")}`, patternOf(rows.get("none")!), "the none row is what a complete packet prints");

  // The advisory row (issue #1136): a same-model pair prints the line, a
  // distinct pair does not, and neither moves the verdict (exit stays 0).
  const advisoryRoot = tree();
  const advisoryGlobal = routingConfig(advisoryRoot, { "execute-phase": { model: "nan/deepseek-v4-flash" }, "review-change": { model: "nan/deepseek-v4-flash" } });
  const advisory = run(["check", UNIT, "--global", advisoryGlobal], { root: advisoryRoot });
  assert.equal(advisory.status, 0, advisory.stderr || advisory.stdout);
  assert.equal(line(advisory.stdout, "verdict"), "PASS", "the advisory never moves the verdict");
  assert.match(String(advisory.stdout), /^\+ model-discipline: /mu, "the model-discipline row is what a same-model packet prints");
  const distinctRoot = tree();
  const distinctGlobal = routingConfig(distinctRoot, { "execute-phase": { model: "nan/deepseek-v4-flash" }, "review-change": { model: "anthropic/claude-opus-4-5" } });
  const distinct = run(["check", UNIT, "--global", distinctGlobal], { root: distinctRoot });
  assert.equal(distinct.status, 0, distinct.stderr || distinct.stdout);
  assert.doesNotMatch(String(distinct.stdout), /\+ model-discipline:/u, "a distinct pair prints no advisory");
});

/* --------------------------------------------------------------- the contract */

/** The body of a `## ` section, heading excluded (the parser's own semantics). */
const sectionBody = (text: string, heading: string): string => {
  const start = text.indexOf(`## ${heading}`);
  assert.ok(start > -1, `the document declares ## ${heading}`);
  const rest = text.slice(start + 3 + heading.length);
  const end = rest.indexOf("\n## ");
  return end === -1 ? rest : rest.slice(0, end);
};

test("RELAY.md §Model routing binds the seam, names the toolkit conflict and forbids the inheritance (issue #863 S4)", () => {
  const contract = sectionBody(fs.readFileSync(path.join(ROOT, "skills", "unit-lane", "references", "RELAY.md"), "utf8"), "Model routing");
  assert.match(contract, /`tool_call`/u, "the host seam is named, not implied");
  assert.match(contract, /fills `model`/u, "what the seam fills is stated");
  assert.match(contract, /relay-dispatch@1/u, "the block the router and `check` print is the grammar this section names");
  assert.match(contract, /tool description|pi-relay.*omit|omit.*inherit/iu, "the toolkit conflict is named, never left for the conductor to resolve");
  assert.match(contract, /never (?:dispatches|runs) on the (?:conductor|dispatcher)/iu, "the prohibition is stated");
});

/* ------------------------------------------------------------- obligations */

const obligations = (rows: string[]): string => [
  "# Obligations",
  "",
  "| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |",
  "|---|---|---|---|---|---|---|---|---|",
  ...rows,
  "",
].join("\n");

test("obligations: every row verified passes with the tally", () => {
  const root = tree();
  write(root, "docs/features/82-obligation-unit/SPEC.md", "# 82 — obligation-unit\n\n## Tasks\n\n- P1 — work (validator: `true` exits 0)\n");
  write(root, "docs/features/82-obligation-unit/planning-obligations.md", obligations([
    "| O1 | S1 | one behaviour | P1 | P1 | execute-phase | `true` exits 0 | the run | verified |",
    "| O2 | S1 | a second behaviour | P1 | P1 | execute-phase | `true` exits 0 | covered by O1 at `docs/features/82-obligation-unit/SPEC.md:5` | n/a |",
  ]));
  const result = run(["obligations", "82-obligation-unit"], { root });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(line(result.stdout, "rows"), "2");
  assert.equal(line(result.stdout, "verified"), "1");
  assert.equal(line(result.stdout, "n/a"), "1");
  assert.equal(line(result.stdout, "open"), "0");
  assert.equal(line(result.stdout, "verdict"), "PASS");
});

test("obligations: a planned row blocks and is named", () => {
  const root = tree();
  write(root, "docs/features/83-open-unit/SPEC.md", "# 83 — open-unit\n\n## Tasks\n\n- P1 — work (validator: `true` exits 0)\n");
  write(root, "docs/features/83-open-unit/planning-obligations.md", obligations([
    "| O1 | S1 | one behaviour | P1 | P1 | execute-phase | `true` exits 0 | the run | verified |",
    "| O2 | S1 | a second behaviour | P1 | P1 | execute-phase | `true` exits 0 | the run | planned |",
  ]));
  const result = run(["obligations", "83-open-unit"], { root });
  assert.equal(result.status, 1, result.stdout);
  assert.equal(line(result.stdout, "open"), "1");
  assert.match(result.stdout, /O2/);
  assert.equal(line(result.stdout, "verdict"), "FAIL");
});

test("obligations: an n/a row with no evidence is an open obligation", () => {
  const root = tree();
  write(root, "docs/features/84-empty-na-unit/SPEC.md", "# 84 — empty-na-unit\n\n## Tasks\n\n- P1 — work (validator: `true` exits 0)\n");
  write(root, "docs/features/84-empty-na-unit/planning-obligations.md", obligations([
    "| O1 | S1 | one behaviour | P1 | P1 | execute-phase | `true` exits 0 | — | n/a |",
  ]));
  const result = run(["obligations", "84-empty-na-unit"], { root });
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /n\/a without evidence/);
});

test("obligations: a unit with no ledger is a defect, never an empty pass", () => {
  const root = tree();
  const result = run(["obligations", UNIT], { root });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /planning-obligations\.md is missing/);
});

test("obligations: a row that does not carry the nine declared columns fails closed", () => {
  const root = tree();
  write(root, "docs/features/85-malformed-unit/SPEC.md", "# 85 — malformed-unit\n\n## Tasks\n\n- P1 — work (validator: `true` exits 0)\n");
  write(root, "docs/features/85-malformed-unit/planning-obligations.md", obligations([
    "| O1 | S1 | one behaviour | P1 | P1 | execute-phase | `true` exits 0 | the run | verified |",
    "| O2 | S1 | a row whose validator cell carries an unescaped pipe | P1 | P1 | execute-phase | `rg -c 'a|b' x` matches 0 | the run | verified |",
  ]));
  const result = run(["obligations", "85-malformed-unit"], { root });
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /escape a literal pipe/);
});

test("obligations: an escaped pipe inside a cell is one cell, not a malformed row", () => {
  const root = tree();
  write(root, "docs/features/86-escaped-unit/SPEC.md", "# 86 — escaped-unit\n\n## Tasks\n\n- P1 — work (validator: `true` exits 0)\n");
  write(root, "docs/features/86-escaped-unit/planning-obligations.md", obligations([
    "| O1 | S1 | one behaviour | P1 | P1 | execute-phase | `rg -c 'a\\|b' x` matches 0 | the run | verified |",
  ]));
  const result = run(["obligations", "86-escaped-unit"], { root });
  assert.equal(result.status, 0, result.stdout);
  assert.equal(line(result.stdout, "rows"), "1");
});

/* ------------------------------------------------- check: receipt boundary */

/**
 * Issue #680. The coherence verdict is evidence, not a receipt: a `Complete`
 * baton whose PR carries no current `review-change:pass` receipt leaves the
 * whole review-receipt lane orphaned (`RELAY.md` §Receipt boundary). The checker
 * used to accept it — `state: Complete` / `verdict: PASS` / exit 0 — because the
 * baton grammar never parsed the `Review:` line it publishes.
 *
 * The corpus is the accepted packet with the baton moved to Complete; the
 * evidence is the baton's own `Review:` line, in the closed form the contract
 * publishes. No forge call: the checker stays offline (PE-009).
 */

const COMPLETE = "State: Complete";
const SHA = "0123456789abcdef0123456789abcdef01234567";

/** The accepted packet with its baton in the given state and review line. */
const completeTree = (reviewLine: string | null): string => {
  const root = tree();
  const baton = path.join(root, PACKET, "status.md");
  const lines = fs.readFileSync(baton, "utf8").split("\n").map((entry) => (entry.startsWith("State: ") ? COMPLETE : entry));
  const kept = lines.filter((entry) => !entry.startsWith("Review:"));
  kept.splice(kept.length - 1, 0, ...(reviewLine === null ? [] : [`Review: ${reviewLine}`]));
  fs.writeFileSync(baton, kept.join("\n"));
  return root;
};

test("check CO1: a Complete baton with no current receipt is refused, naming the receipt", () => {
  const root = completeTree(`attempted 1 — REVIEW-VERDICT: PASS (evidence, not a receipt)`);
  const result = run(["check", UNIT], { root });
  assert.equal(result.status, 1, result.stdout);
  assert.equal(line(result.stdout, "state"), "Complete");
  assert.equal(line(result.stdout, "verdict"), "FAIL");
  assert.match(result.stdout, /no current review receipt/i);
});

test("check CO1b: a Complete baton whose Review line carries a coherence verdict is refused with the existing receipt fault (issue #1016)", () => {
  const root = completeTree("attempted 2 of at most 3 — **APPROVED** at 0c184a4b6000000000000000000000000000000a");
  const result = run(["check", UNIT], { root });
  assert.equal(result.status, 1, result.stdout);
  assert.equal(line(result.stdout, "state"), "Complete");
  assert.equal(line(result.stdout, "verdict"), "FAIL");
  assert.match(result.stdout, /a Complete verdict carries no current review receipt/);
  assert.match(result.stdout, /coherence verdict is evidence, not a receipt/);
});

test("check CO2: a Complete baton with no Review line at all is refused — silence is never current", () => {
  const root = completeTree(null);
  const result = run(["check", UNIT], { root });
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /Review: receipt current at/);
  assert.match(result.stdout, /a Complete verdict needs the receipt boundary/i);
});

test("check CO3: a Complete baton whose PR receipt is current passes", () => {
  const root = completeTree(`receipt current at ${SHA}`);
  const result = run(["check", UNIT], { root });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(line(result.stdout, "state"), "Complete");
  assert.equal(line(result.stdout, "verdict"), "PASS");
});

test("check CO4: a hand-authored receipt heading in the unit doc never clears the fault", () => {
  const root = completeTree("pending");
  fs.appendFileSync(path.join(root, "docs", "features", UNIT, "SPEC.md"), [
    "",
    "## Final review receipt",
    "",
    "REVIEW-VERDICT: PASS — coherence review done, awaiting owner decision, /audit-pr outside the relay.",
    "",
  ].join("\n"));
  const result = run(["check", UNIT], { root });
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /no current review receipt/i);
});

test("check CO5: a non-Complete baton is never asked for a receipt", () => {
  const root = tree();
  const baton = path.join(root, PACKET, "status.md");
  const lines = fs.readFileSync(baton, "utf8").split("\n").map((entry) => (entry.startsWith("State: ") ? "State: Active" : entry));
  lines.splice(lines.length - 1, 0, "Review: pending");
  fs.writeFileSync(baton, lines.join("\n"));
  const result = run(["check", UNIT], { root });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(line(result.stdout, "verdict"), "PASS");
});

/* ---------------------------------------------------- closeout: the ladder */

/**
 * Issue #680 S2. The relay's last leg ends by running the close-out ladder and
 * printing the mandated `→ Next:` block: `/review-change <NN-slug>` while the
 * receipt is missing or stale, `/audit-pr <PR-url>` only once it is current —
 * and never "awaiting owner decision" as a substitute.
 */

const CLOSE = "closeout";

test("closeout CO6: an absent receipt routes the leg to /review-change and never names /audit-pr", () => {
  const root = completeTree("pending");
  const result = run([CLOSE, UNIT], { root });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(line(result.stdout, "receipt"), "not-current");
  assert.match(result.stdout, /^→ Next: \/review-change 20-relay-unit$/m);
  assert.doesNotMatch(result.stdout, /\/audit-pr /);
});

test("closeout CO7: a current receipt routes the leg to /audit-pr with the PR url and states the precondition", () => {
  const root = completeTree(`receipt current at ${SHA} · pr https://github.com/o/r/pull/335`);
  const result = run([CLOSE, UNIT], { root });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(line(result.stdout, "receipt"), "current");
  assert.match(result.stdout, /^→ Next: \/audit-pr https:\/\/github\.com\/o\/r\/pull\/335$/m);
  assert.match(result.stdout, /^precondition: a current review-change receipt/m);
});

test("closeout CO8: a stale receipt routes back to /review-change, never forward to the merge gate", () => {
  const root = completeTree(`receipt stale at ${SHA} · pr https://github.com/o/r/pull/335`);
  const result = run([CLOSE, UNIT], { root });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(line(result.stdout, "receipt"), "stale");
  assert.match(result.stdout, /^→ Next: \/review-change 20-relay-unit$/m);
  assert.doesNotMatch(result.stdout, /^→ Next: \/audit-pr /m);
});

test("closeout CO9: an Active baton is refused — the ladder runs when the relay is complete", () => {
  const root = tree();
  const result = run([CLOSE, UNIT], { root });
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /Complete/);
  assert.doesNotMatch(result.stdout, /^→ Next:/m);
});

test("closeout CO10: the mode is a member of the closed list on both entry points, and an unknown mode still refuses", () => {
  const help = run(["bogus", UNIT]);
  assert.equal(help.status, 2);
  assert.match(help.stderr, /names the mode/);
  assert.equal(RELAY_MODES.includes("closeout"), true, "the crate's closed mode list carries closeout");
});

test("closeout CO11: the crate entry point prints the identical close-out block", () => {
  const root = completeTree("pending");
  const scripted = run(["closeout", UNIT], { root });
  const crate = spawnSync(process.execPath, [path.join(ROOT, "packages", "agentic-workflow", "bin", "agentic-workflow.ts"), "relay", "closeout", UNIT], {
    encoding: "utf8",
    cwd: root,
    env: { ...process.env, RELAY_PACKET_REPO: root },
  });
  assert.equal(crate.status, scripted.status, crate.stderr || crate.stdout);
  assert.equal(crate.stdout, scripted.stdout, "the two entry points print one block");
});

/* ------------------------------------------- closeout: the published grammar */

/**
 * #680 S5 — the close-out shape is a published machine grammar, not a sentence:
 * `block:relay-closeout@1` on the relay contract, and its `→ Next:` line uses
 * the same tokens the runtime prints.
 */
test("closeout CO12: relay-closeout@1 is published on the relay contract and its rows resolve", async () => {
  const relayDoc = fs.readFileSync(path.join(ROOT, "skills", "unit-lane", "references", "RELAY.md"), "utf8");
  assert.match(relayDoc, /^relay-closeout@1$/m, "the block id is published");
  const block = relayDoc.split("```text").map((chunk) => chunk.split("```")[0]).find((chunk) => chunk.includes("relay-closeout@1"));
  assert.ok(block, "the block is fenced");
  const rows = block.split("\n").filter((line) => line.trim() !== "" && !line.startsWith("relay-closeout@1") && !line.startsWith("#"));
  assert.ok(rows.length >= 3, "the block carries a header and its rows");
  const header = rows[0];
  assert.match(header, /^field \| shape \| what it orders$/);
  for (const field of ["receipt", "next", "precondition"]) {
    assert.ok(rows.some((row) => row.startsWith(`${field} |`)), `the block orders the \`${field}\` field`);
  }
  const { closeoutNext } = await import("../src/relay/Packet.ts");
  assert.equal(closeoutNext({ slug: UNIT, receipt: "absent", pr: null }), `→ Next: /review-change ${UNIT}`);
  assert.equal(closeoutNext({ slug: UNIT, receipt: "current", pr: "https://github.com/o/r/pull/335" }), "→ Next: /audit-pr https://github.com/o/r/pull/335");
});

/* --------------------------------------- external-verify correction corpus */

/**
 * The 2026-11-22 `EXTERNAL VERIFY` reproducers (docs/fix/680-relay-closeout-
 * receipt-orphan/external-verify.md), frozen as failing checks before the
 * correction batch: B1–B3 (three stale mode-count mentions) and B4 (a current
 * receipt with no PR url routed as if the gate's precondition were met).
 */

const MODE_COUNT_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };

test("closeout CO13: every cardinal mode-count mention matches RELAY_MODES (external verify B1-B3)", () => {
  const surfaces = [
    "skills/unit-lane/references/RELAY.md",
    "packages/agentic-workflow/src/relay/Packet.ts",
    "packages/agentic-workflow/src/promise-coherence/index.ts",
  ];
  let seen = 0;
  for (const relative of surfaces) {
    const text = fs.readFileSync(path.join(ROOT, relative), "utf8");
    for (const match of text.matchAll(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\b[ \t]+modes\b/giu)) {
      seen += 1;
      assert.equal(
        MODE_COUNT_WORDS[match[1].toLowerCase()],
        RELAY_MODES.length,
        `${relative}: \`${match[0]}\` vs RELAY_MODES.length ${RELAY_MODES.length}`,
      );
    }
  }
  assert.ok(seen >= 3, `the three known mode-count mentions are scanned (saw ${seen})`);
});

test("closeout CO14: a current receipt that records no PR url is not routable to the gate (external verify B4)", () => {
  const root = completeTree(`receipt current at ${SHA}`);
  const result = run([CLOSE, UNIT], { root });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(line(result.stdout, "receipt"), "current");
  assert.equal(line(result.stdout, "precondition"), "none — the Review line records no PR url");
  assert.match(result.stdout, /^→ Next: \/review-change 20-relay-unit$/m);
  assert.doesNotMatch(result.stdout, /\/audit-pr /);
});

/* ------------------------------------------- the Complete transition gate */

/**
 * Issue #1016: the transition that writes `State: Complete` runs the packet
 * gate over the proposed baton, so a faulting packet is refused at the moment
 * it happens with the existing fault vocabulary.
 */
test("check CO15: the Complete transition gate runs the packet check over the proposed baton (issue #1016)", async () => {
  const { completeTransitionFaults } = await import("../src/relay/complete.ts");
  const root = tree();
  const batonPath = path.join(root, PACKET, "status.md");
  const active = fs.readFileSync(batonPath, "utf8");
  const withState = (text: string, state: string): string => text.replace(/^State: .*$/m, `State: ${state}`);
  const bad = `${withState(active, "Complete")}\nReview: attempted 2 of at most 3 — **APPROVED** at ${SHA}\n`;
  const faults = completeTransitionFaults({ workspace: root, packet: PACKET, statusText: bad });
  assert.ok(Array.isArray(faults), "the gate returns the fault list");
  assert.ok(faults.some((fault) => fault.includes("a Complete verdict carries no current review receipt")), `faults: ${faults.join(" | ")}`);
  assert.ok(faults.some((fault) => fault.includes("coherence verdict is evidence, not a receipt")), "the existing wording is the receipt surface");
  assert.deepEqual(completeTransitionFaults({ workspace: root, packet: PACKET, statusText: active }), [], "a non-Complete proposed status is never asked");
  const good = `${withState(active, "Complete")}\nReview: receipt current at ${SHA} · pr https://github.com/o/r/pull/1016\n`;
  assert.deepEqual(completeTransitionFaults({ workspace: root, packet: PACKET, statusText: good }), [], "a current receipt clears the transition");
  const badCursor = good.replace(/^Legs: .*$/m, "Legs: bad-cursor");
  const cursorFaults = completeTransitionFaults({ workspace: root, packet: PACKET, statusText: badCursor });
  assert.ok(cursorFaults.some((fault) => fault.includes("leg cursor")), `a malformed cursor keeps its existing fault: ${cursorFaults.join(" | ")}`);
});
