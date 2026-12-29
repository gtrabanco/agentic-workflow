#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/runner/flow.ts obligations=contract,failure-path,determinism

/**
 * Issue #669 — the deterministic lane driver: `flow <unit>`.
 *
 * The driver is the sense → decide → hand-off half of `/flow` and `/draft`: it
 * reads machine state only (the unit doc, the router's triage answer and the
 * router's route), decides the one next step from the closed catalog, applies
 * the post-plan stop rule, composes the session mode and prints the receipt the
 * model executes. It never invents: an unknown unit, an unknown step name and an
 * unknown `--stop-after` value each refuse by name, print no `next:` line and
 * exit non-zero.
 *
 * Fixtures are throwaway trees under `os.tmpdir()`: `UNIT_ROUTE_REPO` re-points
 * the router (and therefore the driver) at them, exactly as the router's own
 * suite does. Every tree carries a roadmap row so the route is answered from a
 * real index, and the unit docs carry the re-cut `spec-by-reference` shape the
 * triage reader accepts.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const BIN = path.join(REPO_ROOT, "packages", "agentic-workflow", "bin", "agentic-workflow.ts");
const LIFECYCLE = path.join(REPO_ROOT, "docs", "workflow", "LIFECYCLE.md");
const CATALOG = JSON.parse(
  fs.readFileSync(path.join(REPO_ROOT, "packages", "agentic-workflow", "src", "runner", "catalog.json"), "utf8"),
);

/**
 * The environment one driver run reads: the router re-pointed at `root`, and the
 * pi-web session marker cleared so a host that runs this suite inside PI WEB
 * cannot turn the session composition into `relay` by accident.
 */
const envFor = (root: string): NodeJS.ProcessEnv => {
  const env: NodeJS.ProcessEnv = { ...process.env, UNIT_ROUTE_REPO: root };
  delete env.PI_WEB_SESSION;
  return env;
};

/** The relay-mode environment: the composition table's top row composes only from a live PI WEB marker. */
const envRelayFor = (root: string): NodeJS.ProcessEnv => ({ ...envFor(root), PI_WEB_SESSION: "1" });

const run = (args: string[], root: string, env: NodeJS.ProcessEnv = envFor(root)) => spawnSync(process.execPath, [BIN, "flow", ...args], { cwd: REPO_ROOT, encoding: "utf8", env });

/** stderr minus the feedback channel's wall-clock lines (IR12): once a spawned
 *  run passes FEEDBACK_START_AFTER_MS (250 ms) the channel legitimately writes
 *  `feedback: start/done …` to stderr, so an exact-stderr pin holds the
 *  command's own bytes and never the host's clock (unit-route.test.ts precedent). */
const plainStderr = (text: string): string => text.split("\n").filter((line) => !/^feedback: /.test(line)).join("\n");

/** One field of the printed block: the first line whose prefix is `<name>: `. */
const field = (stdout: string, name: string): string => {
  const match = new RegExp(`^${name}: (.*)$`, "mu").exec(stdout);
  if (match === null) throw new Error(`the printed block carries no \`${name}:\` line:\n${stdout}`);
  return match[1];
};

/** The read-set block's entries. */
const readSet = (stdout: string): string[] | null => {
  const block = /^read-set \((\d+)\):\n([\s\S]*?)\nfingerprint: /mu.exec(stdout);
  if (block === null) return null;
  return block[2]
    .split("\n")
    .filter((line) => line.startsWith("  "))
    .map((line) => line.trim());
};

const APPROVAL_FIELDS = ["unit", "plan", "tiers", "unlocks", "tier", "session", "continue"];

/** The approval block's fields, or `null` when no block was printed. */
const approval = (stdout: string): Record<string, string> | null => {
  const at = stdout.indexOf("APPROVAL — ");
  if (at === -1) return null;
  const body = stdout.slice(at).split("\n");
  const fields: Record<string, string> = {};
  for (const line of body.slice(1)) {
    const match = /^([a-z-]+): (.*)$/u.exec(line);
    if (match !== null) fields[match[1]] = match[2];
  }
  return fields;
};

// ---------------------------------------------------------------------------
// Fixtures — a throwaway repository the driver can sense
// ---------------------------------------------------------------------------

const SECTIONS = (title: string, { tasks, tier, tests }: { tasks?: string | null; tier?: string; tests?: string | null }): string => `---
type: feature
scope: medium
---

# ${title}

## Specs

**S1 — the fixture requirement.**
> the fixture requirement

## Acceptance criteria

1. The fixture answers.

## Impact

none

## Non-goals

none

## Risk tier

- **Tier** — \`${tier ?? "standard"}\` · **Task Size** — \`Contained\`
- **Named high-risk item** — \`none\`

## Future cost

none

## Applicable tests

${tests ?? "Fixture cases run under this suite."}

## Known pre-existing issues

none

## Tasks

${tasks ?? "No plan yet — this unit has not been drafted."}

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-23, the fixture request.

## Next

${tasks ?? "the lane's design and plan"}

## References

none
`;

const PLANNED_TASKS = `- P1 — first phase (validator: \`true\` exits 0)
  (Implements: S1)
- P2 — second phase (validator: \`true\` exits 0)
  (Implements: S1)`;

/** A throwaway tree: a roadmap row, a feature unit, optionally planned. */
interface FixtureOptions {
  slug?: string;
  number?: string;
  planned?: boolean;
  tier?: string;
  tests?: string | null;
  roadmapIssue?: string | null;
  fixIssue?: string | null;
}

function fixture({ slug = "901-flow-fixture", number = "901", planned = true, tier = "standard", tests, roadmapIssue = null, fixIssue = null }: FixtureOptions = {}): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "flow-driver-"));
  fs.mkdirSync(path.join(root, "docs", "features", slug), { recursive: true });
  fs.mkdirSync(path.join(root, "docs", "fix"), { recursive: true });
  fs.writeFileSync(
    path.join(root, "docs", "ROADMAP.md"),
    [
      "# Roadmap",
      "",
      "## Features",
      "",
      "| NN | Slug | Status | Depends on | Summary |",
      "|----|------|--------|------------|---------|",
      `| ${number} | ${slug} | planned | — | fixture |`,
      ...(roadmapIssue === null
        ? []
        : [
            `| ${roadmapIssue} | ${roadmapIssue}-orphan-issue | idea | — | Issue [#${roadmapIssue}](https://github.com/gtrabanco/agentic-workflow/issues/${roadmapIssue}) (XS): fixture bootstrap row — a tracked issue whose unit folder does not exist |`,
          ]),
      "",
      "## Fixes",
      "",
      "| Issue | Topic | Status | Notes |",
      "|-------|-------|--------|-------|",
      ...(fixIssue === null ? [] : [`| #${fixIssue} | ${fixIssue}-fixture-fix | done | fixed |`]),
      "",
    ].join("\n"),
  );
  fs.writeFileSync(
    path.join(root, "docs", "features", slug, "SPEC.md"),
    SECTIONS(`${number} — ${slug}`, { tasks: planned ? PLANNED_TASKS : null, tier, tests }),
  );
  return root;
}

const cleanup = (root: string): void => fs.rmSync(root, { recursive: true, force: true });

/**
 * A Relay packet under the fixture root: the packet's `State:` cell is the only
 * thing the composition table's top row reads, so a minimal baton suffices.
 */
function relayPacket(root: string, slug = "901-flow-fixture"): void {
  // The packet home is product state (issue #799 S7): the flow reads it there.
  const dir = path.join(root, ".agentic-workflow", "relays", slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "status.md"), ["# Fixture baton", "", "State: Active", "Legs: 2 → 3", ""].join("\n"));
}

/** A recursive digest of every file under `root` — the read-only case's witness. */
function digest(root: string): string {
  const entries: string[] = [];
  const walk = (dir: string): void => {
    for (const name of fs.readdirSync(dir).sort()) {
      const abs = path.join(dir, name);
      if (fs.statSync(abs).isDirectory()) walk(abs);
      else entries.push(`${path.relative(root, abs)}:${fs.readFileSync(abs, "utf8").length}`);
    }
  };
  walk(root);
  return entries.join("\n");
}

// ---------------------------------------------------------------------------
// AC2 — the step list is the closed catalog's
// ---------------------------------------------------------------------------

test("the block names the closed catalog's steps and the first pending step", () => {
  const root = fixture({ planned: false });
  try {
    const result = run(["901-flow-fixture"], root);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(field(result.stdout, "unit"), "901-flow-fixture");
    assert.equal(field(result.stdout, "unit-type"), "feature");
    assert.equal(field(result.stdout, "planned"), "no");
    const steps = field(result.stdout, "steps").split(", ");
    const triage = spawnSync(process.execPath, [BIN, "unit-route", "--triage", "901-flow-fixture", "--json"], {
      cwd: REPO_ROOT,
      encoding: "utf8",
      env: envFor(root),
    });
    assert.equal(triage.status, 0, triage.stderr);
    assert.deepEqual(steps, JSON.parse(triage.stdout).steps, "the driver's steps are the router's own triage answer");
    assert.equal(field(result.stdout, "next-step"), "research", "the first pending catalog step is handed over");
    assert.ok(field(result.stdout, "next").startsWith("/unit-lane "), "the lane conductor runs the planning steps");
    assert.deepEqual(readSet(result.stdout), ["docs/features/901-flow-fixture/SPEC.md"], "the read set is the unit's own state");
  } finally {
    cleanup(root);
  }
});

// ---------------------------------------------------------------------------
// AC3 — a planned unit implements directly; --retriage is the only way back
// ---------------------------------------------------------------------------

test("a planned unit implements directly and never re-plans", () => {
  const root = fixture({ planned: true });
  try {
    const result = run(["901-flow-fixture"], root);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(field(result.stdout, "planned"), "yes");
    assert.equal(field(result.stdout, "next-step"), "implement");
    assert.match(field(result.stdout, "next"), /^\/execute-phase 901-flow-fixture P1 /u, "the router's per-phase hand-off is the answer");
    assert.equal(field(result.stdout, "retriage"), "no");
  } finally {
    cleanup(root);
  }
});

test("--retriage is the only path back to planning", () => {
  const root = fixture({ planned: true });
  try {
    const result = run(["901-flow-fixture", "--retriage"], root);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(field(result.stdout, "retriage"), "yes");
    assert.equal(field(result.stdout, "next-step"), "research", "re-planning is an explicit act, and it is named in the receipt");
    assert.match(field(result.stdout, "next"), /^\/unit-lane /u);
  } finally {
    cleanup(root);
  }
});

// ---------------------------------------------------------------------------
// AC4/AC5 — the stop rule is a seam; --yes is the recorded override
// ---------------------------------------------------------------------------

test("tier high stops after the plan with the approval block", () => {
  const root = fixture({ planned: true, tier: "high" });
  try {
    const result = run(["901-flow-fixture"], root);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(field(result.stdout, "tier"), "high");
    assert.equal(field(result.stdout, "stop"), "after-plan (rule: tier-high)");
    assert.equal(field(result.stdout, "next-step"), "halt");
    assert.equal(field(result.stdout, "next"), "/flow 901-flow-fixture");
    assert.notEqual(approval(result.stdout), null, "the stop prints the approval block");
    assert.equal(fs.existsSync(path.join(root, "docs", "features", "901-flow-fixture", "decisions.md")), false, "a rule stop writes nothing");
  } finally {
    cleanup(root);
  }
});

test("tier standard does not stop after the plan", () => {
  const root = fixture({ planned: true, tier: "standard" });
  try {
    const result = run(["901-flow-fixture"], root);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(field(result.stdout, "stop"), "none");
    assert.equal(approval(result.stdout), null);
  } finally {
    cleanup(root);
  }
});

test("--yes cancels the tier rule and records a human-owner D row", () => {
  const root = fixture({ planned: true, tier: "high" });
  try {
    const result = run(["901-flow-fixture", "--yes"], root);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(field(result.stdout, "stop"), "none", "--yes is the owner's override");
    assert.equal(field(result.stdout, "next-step"), "implement");
    assert.equal(approval(result.stdout), null);
    const ledger = path.join(root, "docs", "features", "901-flow-fixture", "decisions.md");
    assert.ok(fs.existsSync(ledger), "the override is auditable: the unit's decisions ledger exists");
    const text = fs.readFileSync(ledger, "utf8");
    assert.match(text, /^\| D1 \| \*\*`--yes` override\*\*/mu, "the row is a human-owner D row");
    assert.match(text, /tier-high/u, "the row names the rule it overrode");
    assert.match(text, /2026-\d\d-\d\d|20\d\d-\d\d-\d\d/u, "the row carries its date");
    assert.match(text, /human-owner/u, "the row names the authority that typed it");
  } finally {
    cleanup(root);
  }
});

test("--stop-after plan always stops, --yes included", () => {
  const root = fixture({ planned: true, tier: "standard" });
  try {
    for (const extra of [[], ["--yes"]]) {
      const result = run(["901-flow-fixture", "--stop-after", "plan", ...extra], root);
      assert.equal(result.status, 0, result.stderr);
      assert.equal(field(result.stdout, "stop"), "after-plan (rule: explicit)", `explicit stop after plan, args ${extra.join(" ") || "(none)"}`);
      assert.equal(field(result.stdout, "next-step"), "halt");
      assert.notEqual(approval(result.stdout), null);
    }
  } finally {
    cleanup(root);
  }
});

// ---------------------------------------------------------------------------
// AC6 — the approval block and the session composition
// ---------------------------------------------------------------------------

test("the approval block carries unit, plan, unlocks, tier, session and next", () => {
  const root = fixture({ planned: true, tier: "high" });
  try {
    const result = run(["901-flow-fixture"], root);
    const block = approval(result.stdout);
    assert.ok(block !== null, "the stop prints the approval block");
    assert.deepEqual(Object.keys(block).sort(), [...APPROVAL_FIELDS].sort(), "the block is exactly its declared fields");
    assert.equal(block.unit, "901-flow-fixture");
    assert.match(block.plan, /^2 phases — P1, P2$/u, "the plan summary is the phase list");
    assert.match(block.tiers, /^implement: cheap, /u, "the tier line is the catalog's own");
    assert.match(block.unlocks, /^implement, /u, "the unlocked steps are the catalog's steps after plan");
    assert.equal(block.tier, "high");
    assert.equal(block.session, "phase-per-turn", "a high-tier unit runs one phase per turn");
    assert.equal(block.continue, "/flow 901-flow-fixture", "continuing is /flow and nothing else");
  } finally {
    cleanup(root);
  }
});

test("session composition is derived from the recorded tier and size", () => {
  const cases = [
    { scope: "small", tier: "standard", expected: "single-session" },
    { scope: "medium", tier: "standard", expected: "phase-per-turn" },
    { scope: "large", tier: "standard", expected: "orchestrate" },
    { scope: "medium", tier: "high", expected: "phase-per-turn" },
  ];
  for (const entry of cases) {
    const root = fixture({ planned: true, tier: entry.tier });
    try {
      const spec = path.join(root, "docs", "features", "901-flow-fixture", "SPEC.md");
      fs.writeFileSync(spec, fs.readFileSync(spec, "utf8").replace(/^scope: medium$/mu, `scope: ${entry.scope}`));
      const result = run(["901-flow-fixture"], root);
      assert.equal(result.status, 0, result.stderr);
      assert.equal(field(result.stdout, "session"), entry.expected, `scope ${entry.scope} + tier ${entry.tier}`);
    } finally {
      cleanup(root);
    }
  }
});

test("--record writes the composition into the unit's decision ledger", () => {
  const root = fixture({ planned: true, tier: "high" });
  try {
    const unitDir = path.join(root, "docs", "features", "901-flow-fixture");
    const specBefore = fs.readFileSync(path.join(unitDir, "SPEC.md"), "utf8");
    const result = run(["901-flow-fixture", "--record"], root);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(fs.readFileSync(path.join(unitDir, "SPEC.md"), "utf8"), specBefore, "the unit doc is never written by a script");
    const ledger = fs.readFileSync(path.join(unitDir, "decisions.md"), "utf8");
    assert.match(ledger, /^\| D1 \| \*\*Session composition\*\* — `phase-per-turn`/mu, "one row names the mode");
    assert.match(ledger, /tier `high` · size `medium`/u, "the row names what the mode was derived from");
    assert.match(ledger, /authority: flow driver/u, "the row names its authority, so it never reads as an owner decision");
  } finally {
    cleanup(root);
  }
});

test("a read-only run leaves the tree byte-identical", () => {
  const root = fixture({ planned: true, tier: "high" });
  try {
    const before = digest(root);
    const result = run(["901-flow-fixture"], root);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(digest(root), before, "the driver reads; only --record and --yes write");
  } finally {
    cleanup(root);
  }
});

// ---------------------------------------------------------------------------
// AC8 — the driver never invents
// ---------------------------------------------------------------------------

test("an unknown --stop-after value is refused by name", () => {
  const root = fixture();
  try {
    const result = run(["901-flow-fixture", "--stop-after", "invented"], root);
    assert.equal(result.status, 2, "a refusal is exit 2");
    assert.match(result.stderr, /^FLOW REFUSAL — unknown step 'invented'/mu);
    assert.doesNotMatch(result.stdout, /^next: /mu, "a refusal prints no hand-off");
  } finally {
    cleanup(root);
  }
});

test("an unknown unit is refused and prints no next line", () => {
  const root = fixture();
  try {
    const result = run(["999-nope"], root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /^FLOW REFUSAL — /mu);
    assert.doesNotMatch(result.stdout, /^next: /mu);
  } finally {
    cleanup(root);
  }
});

// ---------------------------------------------------------------------------
// AC1 — bootstrap from a tracked issue (issue #757): an issue number with no
// unit folder is answered by the router's plan-from-issue resolution — the
// driver prints the router's own lane invocation verbatim and stops. It never
// re-decides the route (#669 D4/D6: no second router).
// ---------------------------------------------------------------------------

test("a roadmap-referenced issue with no unit folder hands the router's lane command over (bootstrap)", () => {
  const root = fixture({ planned: false, roadmapIssue: "752" });
  try {
    const result = run(["752"], root);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(plainStderr(result.stderr), "", "a bootstrap decision is not a refusal");
    assert.equal(approval(result.stdout), null, "the plan stop is a post-plan rule — a bootstrap prints no approval block");
    assert.equal(field(result.stdout, "unit"), "752");
    assert.equal(field(result.stdout, "planned"), "no", "there is no unit doc yet — nothing is planned");
    assert.equal(field(result.stdout, "stop"), "none");
    assert.equal(field(result.stdout, "next-step"), "plan", "the bridge hands the lane over at the plan step");
    assert.equal(
      field(result.stdout, "next"),
      "/unit-lane --from-issue 752",
      "the lane invocation is the router's own plan-from-issue answer, verbatim",
    );
    assert.deepEqual(readSet(result.stdout), ["docs/ROADMAP.md"], "the read set is the route's own");
  } finally {
    cleanup(root);
  }
});

test("the draft entry (--stop-after plan) hands the same bootstrap invocation with no stop invented", () => {
  const root = fixture({ planned: false, roadmapIssue: "752" });
  try {
    const plain = run(["752"], root);
    assert.equal(plain.status, 0, plain.stderr);
    const draft = run(["752", "--stop-after", "plan"], root);
    assert.equal(draft.status, 0, draft.stderr);
    assert.equal(
      draft.stdout,
      plain.stdout,
      "the plan stop is a post-plan rule: the bootstrap halts before any unit doc is read, so the draft entry composes nothing and prints the identical block",
    );
    assert.equal(field(draft.stdout, "stop"), "none", "no stop semantics invented at bootstrap");
    assert.equal(field(draft.stdout, "next"), "/unit-lane --from-issue 752", "the router's own lane invocation, verbatim");
    assert.equal(approval(draft.stdout), null, "no approval block at bootstrap, even under the explicit plan stop");
  } finally {
    cleanup(root);
  }
});

test("an issue number tracked in neither surface still refuses unknown unit (fail-closed unchanged)", () => {
  const root = fixture({ planned: false, roadmapIssue: "752" });
  try {
    const result = run(["999"], root);
    assert.equal(result.status, 1, "an untracked number keeps the driver's exit 1");
    assert.match(result.stderr, /^FLOW REFUSAL — unknown unit: 999$/mu, "the refusal wording keeps A1's verbatim frame");
    assert.equal(result.stdout, "", "a refusal prints no block and no next line");
  } finally {
    cleanup(root);
  }
});

test("an issue number tracked in the fix index but with no unit folder hands the router's fix lane command over (bootstrap)", () => {
  const root = fixture({ planned: false, fixIssue: "503" });
  try {
    const result = run(["503"], root);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(plainStderr(result.stderr), "", "the fix-index bridge is not a refusal either");
    assert.equal(approval(result.stdout), null, "a bootstrap prints no approval block");
    assert.equal(field(result.stdout, "unit"), "503");
    assert.equal(field(result.stdout, "planned"), "no", "there is no unit doc yet — nothing is planned");
    assert.equal(field(result.stdout, "stop"), "none");
    assert.equal(field(result.stdout, "next-step"), "plan", "the fix bridge hands the lane over at the plan step too");
    assert.equal(
      field(result.stdout, "next"),
      "/unit-lane --fix 503",
      "the lane invocation is the router's own plan-from-issue answer, verbatim",
    );
    assert.deepEqual(readSet(result.stdout), ["(none)"], "the fix read set is the route's own (docs/fix has no README in this fixture)");
  } finally {
    cleanup(root);
  }
});

test("the bootstrap fingerprint is one shared record across both output modes", () => {
  const root = fixture({ planned: false, roadmapIssue: "752" });
  try {
    const text = run(["752"], root);
    assert.equal(text.status, 0, text.stderr);
    const asJson = run(["752", "--json"], root);
    assert.equal(asJson.status, 0, asJson.stderr);
    assert.equal(
      field(text.stdout, "fingerprint"),
      JSON.parse(asJson.stdout).fingerprint,
      "both modes hash one shared record — a mode-divergent fingerprint is the F1 defect this case pins",
    );
  } finally {
    cleanup(root);
  }
});

test("write-mode flags at a bootstrap are named on stderr, never swallowed silently", () => {
  const root = fixture({ planned: false, roadmapIssue: "752" });
  try {
    const result = run(["752", "--record"], root);
    assert.equal(result.status, 0, result.stderr);
    assert.match(
      result.stderr,
      /--record/u,
      "the notice names the inert flag by name — an empty stderr is the F3 defect this case pins",
    );
    assert.equal(field(result.stdout, "next"), "/unit-lane --from-issue 752", "the decision still prints on stdout");
    const all = run(["752", "--yes", "--retriage", "--record"], root);
    assert.equal(all.status, 0, all.stderr);
    assert.match(
      all.stderr,
      /^FLOW — bootstrap 752: --yes --retriage --record compose nothing/mu,
      "each inert write-mode flag is named on the one notice line",
    );
  } finally {
    cleanup(root);
  }
});

// ---------------------------------------------------------------------------
// The declared tables — one row per catalog step, and the grammars exist
// ---------------------------------------------------------------------------

test("the declared step-command table maps every catalog step, and the driver's grammars are declared", () => {
  const text = fs.readFileSync(LIFECYCLE, "utf8");
  const block = /```text\nflow-step-references@1\n([\s\S]*?)```/u.exec(text);
  assert.notEqual(block, null, "docs/workflow/LIFECYCLE.md declares flow-step-references@1");
  const rows = block![1]
    .split("\n")
    .filter((line) => line.trim() !== "")
    .slice(1)
    .map((line) => line.split("|")[0].trim());
  assert.deepEqual(rows.sort(), [...CATALOG.steps].sort(), "every catalog step has exactly one declared command row");
  for (const marker of ["flow-approval@1", "flow-stop-rules@1", "flow-session-modes@1"]) {
    assert.ok(text.includes(marker), `docs/workflow/LIFECYCLE.md declares ${marker}`);
  }
});

// ---------------------------------------------------------------------------
// AC8 — the v1 explicit stop is the plan: any other catalog step refuses by
// name (external-verify B1, 2026-11-28)
// ---------------------------------------------------------------------------

test("an unsupported --stop-after step is refused by name (the v1 stop is plan only)", () => {
  const root = fixture({ planned: true, tier: "standard" });
  try {
    for (const step of ["implement", "release"]) {
      const result = run(["901-flow-fixture", "--stop-after", step], root);
      assert.equal(result.status, 2, `a non-plan stop point is exit 2 (${step}): ${result.stderr}`);
      assert.match(
        result.stderr,
        new RegExp(`^FLOW REFUSAL — unsupported stop point '${step}'`, "u"),
        "the refusal names the value it refused",
      );
      assert.equal(result.stdout, "", "a refusal prints nothing on stdout, so no next: line exists");
    }
    const plan = run(["901-flow-fixture", "--stop-after", "plan"], root);
    assert.equal(plan.status, 0, plan.stderr);
    assert.match(plan.stdout, /^stop: after-plan \(rule: explicit\)$/mu, "the plan stop itself still fires");
  } finally {
    cleanup(root);
  }
});

// ---------------------------------------------------------------------------
// Issue #766 (P3, observation-first pins): the runner-side per-mode contract
// the auto-continue loop obeys (D3 — `flow-session-modes@1` drives it, no
// flag). `composeSession` reads the table and the flag set is unchanged today,
// so these cases arrive green by design: a red observation here is a finding
// for the SPEC `## Findings`, never a code change backed into this phase.
// Justifies: the four-mode composition the trip binds on plus its precedence
// edges (AC1–AC4 through the composed line), and the closed flag surface
// (AC7) — the contract input, never the loop's implementation.
// ---------------------------------------------------------------------------

test("the composition table's precedence: relay over tier and size, tier over size", () => {
  // relay > phase-per-turn: a live Relay packet composes relay even for a
  // high-tier unit whose row would otherwise answer.
  const tiered = fixture({ planned: true, tier: "high" });
  try {
    relayPacket(tiered);
    const result = run(["901-flow-fixture"], tiered, envRelayFor(tiered));
    assert.equal(result.status, 0, result.stderr);
    assert.equal(field(result.stdout, "session"), "relay", "a live Relay packet wins over the tier row");
  } finally {
    cleanup(tiered);
  }
  // relay > orchestrate: the packet wins over the size row too.
  const sized = fixture({ planned: true, tier: "standard" });
  try {
    const spec = path.join(sized, "docs", "features", "901-flow-fixture", "SPEC.md");
    fs.writeFileSync(spec, fs.readFileSync(spec, "utf8").replace(/^scope: medium$/mu, "scope: large"));
    relayPacket(sized);
    const result = run(["901-flow-fixture"], sized, envRelayFor(sized));
    assert.equal(result.status, 0, result.stderr);
    assert.equal(field(result.stdout, "session"), "relay", "a live Relay packet wins over the size row as well");
  } finally {
    cleanup(sized);
  }
  // phase-per-turn > orchestrate: the tier row applies before the size row.
  const both = fixture({ planned: true, tier: "high" });
  try {
    const spec = path.join(both, "docs", "features", "901-flow-fixture", "SPEC.md");
    fs.writeFileSync(spec, fs.readFileSync(spec, "utf8").replace(/^scope: medium$/mu, "scope: large"));
    const result = run(["901-flow-fixture"], both);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(field(result.stdout, "session"), "phase-per-turn", "high tier answers before the size row");
  } finally {
    cleanup(both);
  }
});

test("relay composes only from the live bridge: a packet without the marker answers by the table's other rows", () => {
  const root = fixture({ planned: true, tier: "standard" });
  try {
    // fixture default scope is medium; scope small keeps single-session observable
    const spec = path.join(root, "docs", "features", "901-flow-fixture", "SPEC.md");
    fs.writeFileSync(spec, fs.readFileSync(spec, "utf8").replace(/^scope: medium$/mu, "scope: small"));
    relayPacket(root);
    const result = run(["901-flow-fixture"], root);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(field(result.stdout, "session"), "single-session", "the packet alone composes nothing — the marker is the live side");
  } finally {
    cleanup(root);
  }
});

test("the auto path binds only on session single-session + stop none (AC1–AC5, the contract the loop senses)", () => {
  // binds: small standard planned — stop none, a present hand, the mode itself.
  const binds = fixture({ planned: true, tier: "standard" });
  try {
    const spec = path.join(binds, "docs", "features", "901-flow-fixture", "SPEC.md");
    fs.writeFileSync(spec, fs.readFileSync(spec, "utf8").replace(/^scope: medium$/mu, "scope: small"));
    const result = run(["901-flow-fixture"], binds);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(field(result.stdout, "stop"), "none");
    assert.equal(field(result.stdout, "session"), "single-session");
    assert.match(field(result.stdout, "next"), /^\/execute-phase /u, "the hand is present, so a single-session trip continues");
    assert.notEqual(field(result.stdout, "next-step"), "halt");
  } finally {
    cleanup(binds);
  }
  // tier-high stop: the mode is phase-per-turn and the stop is a rule — no bind.
  const tier = fixture({ planned: true, tier: "high" });
  try {
    const result = run(["901-flow-fixture"], tier);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(field(result.stdout, "stop"), "after-plan (rule: tier-high)");
    assert.equal(field(result.stdout, "session"), "phase-per-turn");
    assert.equal(field(result.stdout, "next-step"), "halt");
  } finally {
    cleanup(tier);
  }
  // the cancelled stop is not a bind: --yes clears the rule but the mode still
  // stops at the hand-off, because only single-session trips.
  const overridden = fixture({ planned: true, tier: "high" });
  try {
    const result = run(["901-flow-fixture", "--yes"], overridden);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(field(result.stdout, "stop"), "none");
    assert.equal(field(result.stdout, "session"), "phase-per-turn", "no stop rule is not enough — the mode this block carries is the other half of the bind");
  } finally {
    cleanup(overridden);
  }
  // the same half for orchestrate: a size unit never trips either.
  const orchestrates = fixture({ planned: true, tier: "standard" });
  try {
    const spec = path.join(orchestrates, "docs", "features", "901-flow-fixture", "SPEC.md");
    fs.writeFileSync(spec, fs.readFileSync(spec, "utf8").replace(/^scope: medium$/mu, "scope: large"));
    const result = run(["901-flow-fixture"], orchestrates);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(field(result.stdout, "stop"), "none");
    assert.equal(field(result.stdout, "session"), "orchestrate", "orchestrate stops at the hand-off even with no rule firing");
  } finally {
    cleanup(orchestrates);
  }
  // single-session with an explicit stop: the stop rule beats the mode.
  const explicit = fixture({ planned: true, tier: "standard" });
  try {
    const spec = path.join(explicit, "docs", "features", "901-flow-fixture", "SPEC.md");
    fs.writeFileSync(spec, fs.readFileSync(spec, "utf8").replace(/^scope: medium$/mu, "scope: small"));
    const result = run(["901-flow-fixture", "--stop-after", "plan"], explicit);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(field(result.stdout, "stop"), "after-plan (rule: explicit)");
    assert.equal(field(result.stdout, "session"), "single-session");
    assert.notEqual(approval(result.stdout), null, "the explicit stop halts even a single-session unit, with its approval block");
  } finally {
    cleanup(explicit);
  }
});

test("relay keeps the stop-at-hand-off contract (AC4 — unchanged)", () => {
  const root = fixture({ planned: true, tier: "standard" });
  try {
    relayPacket(root);
    const result = run(["901-flow-fixture"], root, envRelayFor(root));
    assert.equal(result.status, 0, result.stderr);
    assert.equal(field(result.stdout, "session"), "relay");
    assert.equal(field(result.stdout, "stop"), "none");
    assert.equal(field(result.stdout, "next-step"), "implement");
    assert.match(field(result.stdout, "next"), /^\/execute-phase 901-flow-fixture P1 /u);
    assert.equal(approval(result.stdout), null, "the relay block is today's receipt minus the mode's name — the packet owns continuity");
  } finally {
    cleanup(root);
  }
});

test("the flag surface stays the closed set of five (AC7 — option (b) stays rejected)", () => {
  const root = fixture({ planned: true, tier: "standard" });
  try {
    // A loop-policy flag does not exist: the driver refuses any invented flag
    // by name, with no block and no hand printed.
    for (const flag of ["--auto-continue", "--loop"]) {
      const result = run(["901-flow-fixture", flag], root);
      assert.equal(result.status, 1, `${flag}: exit 1 — ${result.stderr}`);
      assert.match(result.stderr, new RegExp(`^FLOW REFUSAL — unknown flag: ${flag}$`, "mu"), `${flag} is refused by name`);
      assert.equal(result.stdout, "", `${flag} prints no block and no hand`);
    }
    // The usage line is the flag surface's own declaration: the five flags the
    // stop-rule mechanics own, nothing about loop policy.
    const usage = run([], root);
    assert.equal(usage.status, 1, usage.stderr);
    assert.equal(
      usage.stderr,
      "FLOW REFUSAL — usage: agentic-workflow flow <unit> [--stop-after plan] [--yes] [--retriage] [--record] [--json]\n",
      "the usage line names exactly the closed flag set",
    );
  } finally {
    cleanup(root);
  }
});
