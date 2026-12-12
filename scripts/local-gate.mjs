#!/usr/bin/env node
/**
 * The gate, run locally — the same checks the remote workflow runs, in the same
 * order, with independent steps running concurrently in a bounded worker pool.
 *
 * Owner decision (AGENTS.md → Verification → "Where the gate runs"): the gate
 * is local-first. `.github/workflows/root-suite.yml` is manual only and runs
 * this script, so a push spends no runner minutes and the command a contributor
 * runs before pushing is byte-for-byte the command CI runs.
 *
 * Concurrency: `jobs` workers (one per CPU capped at 4 by default; `--jobs`
 * overrides and `--jobs auto` sizes from the load average) pull the next step
 * whose prerequisites — the `DEPS` graph — have all passed. The graph exists because table order no longer serializes the
 * steps: `schema-build`'s tsc writes dist/, and both the schema node-compat
 * step (its own tsc writes the same tree) and every suite that resolves dist
 * at import time depend on it. With bail — the default — the first red stops
 * the dispatch: in-flight steps finish and nothing new starts, so a red never
 * sends dependents against a broken prerequisite. `--no-bail` runs every
 * runnable step and reports the failed ones plus their skipped dependents.
 *
 * Fail-fast is the default because that is what a local run is for: the first
 * red is the one to fix, and every later step would test a tree already known
 * to be broken. `--no-bail` runs the whole list and reports every red instead.
 *
 * A step marked `network: true` reads the registry (pin drift, advisories) or
 * installs a third-party tarball (`pi-compat-guard`). The `pre-push` hook runs
 * with `--skip-network`: a registry that happens to be unreachable must not
 * block a push over a fact no commit changed. A full run before a merge keeps
 * them.
 *
 * A step marked `tests: true` runs a test suite (or the build the suites
 * resolve). The pre-push hook passes `--push-base <rev>`: the gate then asks the
 * runner for `test-impact` against the push range and, when the verdict is
 * `empty` (no executable path changed — prose and assets only), skips exactly
 * those steps. A `targeted` verdict, a refusal, or an unresolvable runner all
 * run the full gate — a skip is never inferred from a failed look (unit 100).
 *
 * **The empty verdict keeps only the code-side skip** (issue #940). The verdict
 * reads the push *range*, and a root suite that asserts this checkout's own
 * documents reads the *tree* the push publishes: a docs-only commit that left a
 * unit doc's PR URL unsettled against an `in-progress` roadmap row answered
 * `empty` while `roadmap-settle` was red, and the hook published it. So the
 * `tree-state-readers` step — the declared `TREE_STATE_SUITES` class — runs on
 * the empty arm instead of `root-suite`, which stays skipped, and is dropped on
 * every arm where `root-suite` runs (it contains the class).
 *
 * **Product steps cite the runner, never a path** (issue #858). A step that runs
 * a command the crate ships declares `runner: { command, args }` instead of a
 * literal argv; the table is composed through the crate's own resolver
 * (`src/runner/resolve.mjs`), so `AGENTIC_WORKFLOW_RUNNER` wins, then the
 * checkout's own bin, then the closed launcher set at the crate's pin — never a
 * hard-coded launcher, and never one of the retired `scripts/<name>.mjs`
 * forwarders. `--dry-run` prints the candidate each shaped step resolved to; a
 * real run refuses before the first step when one cannot be composed, because a
 * step the gate cannot run is a check that silently did not happen.
 *
 * Usage
 *   bun scripts/local-gate.mjs                   # every step, fail-fast
 *   bun scripts/local-gate.mjs --list            # step ids, one per line
 *   bun scripts/local-gate.mjs --only a,b        # a subset, in table order
 *   bun scripts/local-gate.mjs --skip-network    # the offline subset
 *   bun scripts/local-gate.mjs --push-base <rev> # skip test steps on an empty impact verdict
 *   bun scripts/local-gate.mjs --remote <name>    # the remote that is being pushed to
 *   bun scripts/local-gate.mjs --jobs 2          # cap the worker count
 *   bun scripts/local-gate.mjs --jobs auto       # size the pool from the load average (what the push hook passes)
 *   bun scripts/local-gate.mjs --no-bail         # run everything, report all
 *   bun scripts/local-gate.mjs --dry-run         # print the plan, run nothing
 *   bun scripts/local-gate.mjs --json <path>     # also write the machine result document
 *   bun scripts/local-gate.mjs --install-hook    # write .git/hooks/pre-push
 *   bun scripts/local-gate.mjs --install-hook --force   # replace a foreign hook
 *   bun scripts/local-gate.mjs --repo <dir>      # gate another checkout
 *
 * Exit: 0 all selected steps passed; 1 the first failed step; 2 usage error.
 *
 * Its sibling suite is `scripts/local-gate.test.mjs`.
 */

import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { scrubGitEnv } from "./git-env.mjs";
import { resolveRunner } from "../packages/agentic-workflow/src/runner/resolve.mjs";

const SCRIPT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BUN = process.env.AGENTIC_WORKFLOW_BUN ?? "bun";
const NODE = process.env.AGENTIC_WORKFLOW_NODE ?? "node";
/** The crate's entry, root-relative: the one program a product step spawns. */
export const CRATE_ENTRY = path.join("packages", "agentic-workflow", "bin", "agentic-workflow.mjs");
/** The header sentence that marks a hook as this gate's own. It is
 *  interpolated into the body, so a marker that no longer matches the body it
 *  generates cannot happen (issue #580). */
const HOOK_MARKER = "installed by `bun scripts/local-gate.mjs --install-hook`";

/**
 * The declared pre-push budget (issue #598 S4). The offline subset a push runs
 * must return inside this on the host the receipt names: the budget is declared
 * here, once, and `scripts/pre-push-budget.json` records the per-class
 * measurements it is declared against — the sibling suite refuses a receipt
 * that sits outside it or measures another command. It is a declaration, never
 * a kill switch: no step is cut short to fit it, because a push that skips a
 * guard to be fast is the failure the budget exists to prevent.
 */
export const PRE_PUSH_BUDGET_SECONDS = 480;
export const PRE_PUSH_BUDGET_RECEIPT = "scripts/pre-push-budget.json";

/**
 * The lowest version a consumer may install, read from a peer range.
 *
 * The two legs of the compatibility guard answer two different defects, and
 * neither replaces the other:
 *
 *   the floor   catches `src/` using an API that only exists above the declared
 *               floor — invisible to a `latest` run, and fatal for a consumer
 *               who installs the floor the manifest promises;
 *   `latest`    catches an upstream breaking change, which the floor run cannot
 *               see and which a range with no ceiling (`>=x.y.z`) accepts by
 *               construction.
 *
 * The floor is READ, never typed: a literal drifts from the manifest, and the
 * stale one this gate carried (`0.99.1`, below a `>=1.1.0` floor) was proving
 * compatibility with a version the package no longer claims. A spec with no
 * lower bound (a tag, `*`, a floating range) returns null and the step refuses
 * to run — a guard silently pinned to the wrong version proves nothing.
 */
export function peerFloor(spec) {
  const match = /^(?:>=|\^|~|=)?\s*(\d+\.\d+(?:\.\d+)?)/.exec(String(spec ?? "").trim());
  return match ? match[1] : null;
}

/** The pi peer the guard pins both legs against: the package under test requires
 * both, and they are published in lockstep, so one version string installs both. */
const PI_PEER = "@earendil-works/pi-coding-agent";
const PI_TUI = "@earendil-works/pi-tui";

/**
 * Every workspace package under the root manifest's `workspaces` patterns, by
 * published name. The compat guard needs the directory a dependency lives in,
 * and the workspace is the only place that answers it without a registry.
 */
export function workspacePackageDirs(root) {
  const dirs = new Map();
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  } catch {
    return dirs;
  }
  for (const pattern of manifest.workspaces ?? []) {
    if (!String(pattern).endsWith("/*")) continue;
    const base = path.join(root, String(pattern).slice(0, -2));
    let entries;
    try {
      entries = fs.readdirSync(base, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const dir = path.join(base, entry.name);
      try {
        const workspace = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
        if (typeof workspace.name === "string") dirs.set(workspace.name, dir);
      } catch {
        // A directory without a manifest is not a workspace package.
      }
    }
  }
  return dirs;
}

/**
 * The npm install specs for one compat leg: the pi peers at the leg's version,
 * plus the package's own runtime dependencies, linked from their workspace
 * directories.
 *
 * Both halves are load-bearing. Without the peers there is no floor to test;
 * without the dependencies every mapped `@gtrabanco/agentic-workflow/…`
 * import in `src/` resolves to nothing and `tsc` reports the guard's own blind
 * spot as five TS2307 — the failure this function exists to remove (issue #429). They
 * are linked from the folder rather than installed from the registry because
 * the source under test is this checkout, whose sibling packages may not be
 * published yet: a published pin would fail for a version skew the guard is not
 * asking about. A dependency with no workspace sibling comes back in `missing`
 * for the caller to report — a dropped dependency turns back into the silent
 * TS2307 above.
 */
export function piCompatInstalls(manifest, leg, workspaceDirByName) {
  const specs = [`${PI_PEER}@${leg}`, `${PI_TUI}@${leg}`];
  const missing = [];
  for (const [name, spec] of Object.entries(manifest.dependencies ?? {})) {
    const dir = workspaceDirByName.get(name);
    if (!dir) {
      // A workspace package (the `@gtrabanco/*` family) must link from its
      // folder — its src/ is what our src/ imports, and a published version
      // may lag. A third-party dependency has no folder to link from and its
      // published version is exactly what consumers install (issue #260: the
      // pinned piew substrate is the first one), so it installs at its
      // declared spec instead of refusing the guard.
      if (name.startsWith("@gtrabanco/")) missing.push(name);
      else specs.push(`${name}@${spec}`);
      continue;
    }
    specs.push(`${name}@file:${dir}`);
  }
  return { specs, missing };
}

/**
 * The live-tree readers: the root suites whose assertions read *this
 * checkout's own documents* rather than their own fixtures (issue #940).
 *
 * The impact skip is a statement about the push range, and these suites' input
 * is the tree the push publishes — an `empty` verdict says nothing about them.
 * Membership is measured, never guessed: every suite below went red under a
 * prose-only corruption of the documents it reads (a unit doc whose `## Next`
 * carried a PR URL against an `in-progress` roadmap row; a bogus `AGENTS.md`
 * normative-surface row; a phrase a reader asserts, dropped).
 *
 * `check-skill-context` is deliberately absent: its tree-state half — the
 * budgets — already runs on every push as the `skill-context-budgets` step, its
 * remaining assertions are documentation currency rather than tree state, and
 * it is the class's cost outlier. A new root suite that asserts a live document
 * joins this list in the change that lands it.
 */
export const TREE_STATE_SUITES = Object.freeze([
  // The live roadmap rows settle against the live unit docs — issue #940's
  // reproducer, and the case the skip let through.
  "scripts/roadmap-settle.test.mjs",
  // One row per issue and no duplicate key in the live index, whose sections
  // the readers share.
  "scripts/index-document.test.mjs",
  // Every `AGENTS.md` normative-surface row resolves against the machine it
  // names.
  "scripts/normative-drift.test.mjs",
  // Every `docs/workflow/GATE_INVENTORY.md` row resolves against its carrier.
  "scripts/prose-gate-inventory.test.mjs",
  // The contributor route's live documents, and the guide's citation of them.
  "scripts/contributor-route.test.mjs",
  // Every law row's `owner` and `state` resolve against the tree.
  "scripts/inviolable-rules.test.mjs",
]);

/**
 * One row per check the remote gate carried before it became manual-only. The
 * `mirrors` field names the former job so a reader can trace a step back to the
 * workflow it replaced; `release-workflows.test.mjs` pins the id set.
 */
export const STEPS = [
  {
    id: "workspace-install",
    title: "Workspace install (frozen lockfile)",
    cwd: ".",
    argv: [BUN, "install", "--frozen-lockfile"],
    network: true,
    mirrors: "root-suite job — the per-package setup steps",
  },
  {
    id: "schema-build",
    title: "Build the schema package (the suites resolve its dist/)",
    cwd: "packages/agentic-workflow-schema",
    argv: [BUN, "run", "build"],
    tests: true,
    mirrors: "root-suite job — Build the schema package",
  },
  {
    id: "crate-suite-bun",
    title: "Crate suite (bun runtime)",
    cwd: "packages/agentic-workflow",
    argv: [BUN, "run", "test"],
    tests: true,
    mirrors: "root-suite job — Crate suite (bun runtime)",
  },
  {
    id: "crate-suite-node",
    title: "Crate suite (node runtime)",
    cwd: "packages/agentic-workflow",
    argv: [BUN, "run", "test:node"],
    tests: true,
    mirrors: "root-suite job — Crate suite (node runtime) and crate-node-compat",
  },
  {
    id: "root-suite",
    title: "Root suites (scripts/*.test.mjs)",
    cwd: ".",
    argv: [process.execPath, "scripts/run-root-suite.mjs"],
    // The pool's own fail-fast flag is the gate's run-time decision, never a
    // table constant: a `--no-bail` run must report every red instead of the
    // first one and the suites it killed beside it.
    bailFlag: true,
    tests: true,
    mirrors: "root-suite job — Root suites",
  },
  {
    id: "tree-state-readers",
    title: "Live-tree readers: the suites that assert this checkout's own documents (offline)",
    cwd: ".",
    argv: [process.execPath, "scripts/run-root-suite.mjs", ...TREE_STATE_SUITES],
    // Same fail-fast rule as its sibling: the gate's run-time decision.
    bailFlag: true,
    // Not `tests:` on purpose (issue #940): the empty impact verdict reads the
    // push range while these suites read the tree the push publishes, so the
    // verdict may not stand them down. `root-suite` keeps its skip.
    tests: false,
    // And it runs only on that arm: every other arm runs `root-suite`, which
    // contains these suites — running both would pay twice for one answer.
    onlyWhenImpactEmpty: true,
    mirrors: "no former remote job — the live-tree readers had no push-time caller of their own (issue #940)",
  },
  {
    id: "version-parity-content",
    title: "Pi package version-parity gate (content — offline)",
    cwd: ".",
    argv: [NODE, "scripts/version-parity-gate.mjs", "--content"],
    tests: false,
    mirrors: "root-suite job — Pi package version-parity gate",
  },
  {
    id: "docs-generated-projection",
    title: "Generated docs projection is current (offline)",
    cwd: ".",
    runner: { command: "docs-generate", args: ["--check"] },
    tests: false,
    mirrors: "no former remote job — the projection staleness has no remote twin",
  },
  {
    id: "corpus-delta-check",
    title: "Declared corpus deltas reproduce and the sum matches the tree (offline)",
    cwd: ".",
    argv: [NODE, "scripts/corpus-delta-check.mjs", "--check"],
    // Not a `tests:` step on purpose: the corpus pin moves with a finding row or
    // a review mark, and a prose-only push is exactly the push that moves one —
    // the push hook skips test-bearing steps on an empty impact verdict, so a
    // declared-delta mismatch would otherwise reach `main` unverified (issue
    // #799). Its own sibling suite covers the grammar, both refusal paths and
    // the per-commit sweep. `pushBase` is what feeds that sweep (issue #818):
    // every commit of the range it hands over must carry the state the carrier
    // accounts for, so a dip an opposing rise cancels is refused where it
    // happened instead of vanishing between two endpoints.
    tests: false,
    // Range-bound like push-identity: the undeclared-change rule covers the
    // interval the push publishes, so the hook hands it the same base the
    // impact gate read.
    pushBase: true,
    mirrors: "no former remote job — the corpus pin is verified by the pre-push offline subset and CI (issue #799)",
  },
  {
    id: "unit-lineage",
    title: "The branch's unit lineage is current when the ceremony piece is due (offline)",
    cwd: ".",
    runner: { command: "unit-lineage", args: ["--branch", "--stage", "plan"] },
    // Not a `tests:` step on purpose: a prose-only push is exactly the push that
    // moves a ledger row or a triage block, and the hook skips test-bearing steps
    // on an empty impact verdict — so the defect would reach the merge gate as an
    // audit blocker (issue #842 AC4). The step judges the branch's unit at the
    // `plan` stage: the due piece at push is "the ledger exists and the triage
    // block re-derives", not "the unit is done" — the close stage belongs to the
    // merge gate, and refusing every WIP push is not a gate, it is a wall.
    tests: false,
    mirrors: "no former remote job — the plan-close obligations verdict had no push-time caller (issue #842)",
  },
  {
    id: "skill-context-budgets",
    title: "Skill context budgets (offline)",
    cwd: ".",
    runner: { command: "skill-context", args: [] },
    // Not a `tests:` step on purpose: the budget sweep is prose-shaped, and a
    // prose-only push is exactly the push that outgrows a skill's ceiling. It
    // had no caller at all before unit 553 — a red budget could merge green.
    tests: false,
    mirrors: "no former remote job — the budget sweep had no caller (issue #553)",
  },
  {
    id: "journal-carrier-check",
    title: "Journal fragment carrier is conforming (offline)",
    cwd: ".",
    argv: [NODE, "packages/agentic-workflow/bin/agentic-workflow.mjs", "journal", "aggregate", "--check"],
    // Not a `tests:` step on purpose: the pre-push hook skips test-bearing steps
    // on an empty test-impact verdict, and a prose-only push is exactly the push
    // that can carry a malformed fragment into `main` (issue #452 S3).
    tests: false,
    mirrors: "no former remote job — the carrier lint rides the pre-push offline subset and CI",
  },
  {
    id: "log-immutability",
    title: "Log immutability: the journal is aggregator-only over the push range (offline)",
    cwd: ".",
    argv: [NODE, "scripts/log-immutability.mjs"],
    // Not a `tests:` step on purpose, same reason as journal-carrier-check: a
    // prose-only push is exactly the push that can hand-append to docs/LOGS.md
    // or delete a pending fragment (issue #468). The script resolves its own
    // base (upstream, then origin/main, then HEAD) and writes nothing.
    tests: false,
    mirrors: "no former remote job — the journal write-path gate rides the pre-push offline subset and CI (issue #468)",
  },
  {
    id: "push-identity",
    title: "Push-range authorship: every author and committer is the approved identity (offline)",
    cwd: ".",
    argv: [NODE, "scripts/push-identity-check.mjs"],
    // Only meaningful with a range: the hook passes `--push-base`, and a full
    // local run (no range) drops the step instead of failing on an absent base.
    pushBase: true,
    // Not `tests:` on purpose: a docs-only push is exactly the push that can
    // carry a fixture identity into published history (issue #514 S4).
    tests: false,
    mirrors: "no former remote job — the push-range identity check is local-first by definition (issue #514)",
  },
  {
    id: "identity-resolved",
    title: "Resolved commit identity matches the approved profile (offline)",
    cwd: ".",
    argv: [NODE, "scripts/identity-resolved.mjs"],
    // Not `tests:` on purpose: a prose-only push is exactly the push whose commits
    // can carry a misconfigured identity, and the suite is where that is cheapest
    // to catch. A project with no approved profile reports `skipped` and passes.
    tests: false,
    mirrors: "no former remote job — the suite-borne identity gate is local-first by definition (issue #763 S4)",
  },
  {
    id: "secret-scan",
    title: "Push-range secret scan: no credential-shaped value in the added lines (offline)",
    cwd: ".",
    // Issue #552: the scan ships to target projects, so this repository's step
    // calls the template's one implementation instead of keeping a copy. The
    // range semantics, the id, the markers and the CI wiring are #487's and stay
    // as shipped; the allowlist is handed over as configuration because this
    // repository's file keeps the path it shipped with, while a project's
    // default lives under `.agentic-workflow/hooks/`.
    argv: [NODE, "template/.agentic-workflow/hooks/secret-scan.mjs", "--allowlist", "scripts/secret-scan-allowlist.json"],
    // Not a `tests:` step on purpose: a prose-only push is exactly the leak path
    // — a token pasted into a fixture, a documentation example or a journal
    // fragment — so an empty impact verdict must never skip the scan, and the
    // script resolves its own range instead of declaring `pushBase` (a range-bound
    // step is dropped when the hook can prove no base; issue #487 S2/S8).
    tests: false,
    mirrors: "no former remote job — the credential class never had a remote check (issue #487)",
  },
  {
    id: "temp-hygiene",
    title: "Temp-dir hygiene floor (offline)",
    cwd: ".",
    argv: [NODE, "scripts/temp-hygiene.mjs"],
    tests: false,
    mirrors: "no former remote job — the leak class never had a remote check (issue #476)",
  },
  {
    id: "tmp-gc",
    title: "Temp GC sweep (TMPDIR, /tmp, /var/tmp — offline)",
    cwd: ".",
    argv: [NODE, "scripts/tmp-gc.mjs"],
    tests: false,
    mirrors: "no former remote job — the sweep is local-only by definition (issue #476)",
  },
  {
    id: "worktree-guard",
    title: "Worktree audit (offline)",
    cwd: ".",
    argv: [NODE, "scripts/worktree-guard.mjs"],
    tests: false,
    mirrors: "no former remote job — CI never carries worktrees (issue #476)",
  },
  {
    id: "rigidity-review",
    title: "Guard rigidity audit: no hardcoded forge, temp root or mainline ref (offline)",
    cwd: ".",
    argv: [NODE, "scripts/rigidity-review.mjs"],
    tests: false,
    mirrors: "no former remote job — the audit reads the guards this repository ships (issue #546)",
  },
  {
    id: "dimension-regression",
    title: "Review-dimension evolution regression over the push range (offline)",
    cwd: ".",
    runner: { command: "dimension-regression", args: [] },
    // A range-bound step: the hook passes `--push-base`, and a full local run
    // without a range is `not-applicable` rather than a failure. Not `tests:` —
    // a prose-only push is exactly the push that can drop a review dimension.
    pushBase: true,
    tests: false,
    mirrors: "no former remote job — the evolution-regression gate is local-first by definition (issue #590)",
  },
  {
    id: "schema-node-compat",
    title: "Schema package (node runtime — the guaranteed fallback)",
    cwd: "packages/agentic-workflow-schema",
    argv: [BUN, "run", "test:node"],
    tests: true,
    mirrors: "schema-node-compat job",
  },
  {
    id: "pi-node-compat",
    title: "Pi package (node runtime — the guaranteed fallback)",
    cwd: "packages/pi-agentic-workflow",
    argv: [BUN, "run", "test:node"],
    tests: true,
    mirrors: "pi-node-compat job",
  },
  {
    id: "pi-compat-guard",
    title: "Type-check src against the declared peer floor and latest",
    run: piCompatGuard,
    network: true,
    mirrors: "pi-compat-guard job",
  },
  {
    id: "dependency-pin-gate",
    title: "Dependency-pin gate (registry — degraded when unreachable)",
    cwd: ".",
    argv: [NODE, "scripts/version-parity-gate.mjs", "--pins"],
    network: true,
    mirrors: "dependency-pin-gate job",
  },
  {
    id: "machine-ledger-commit",
    title: "Commit the pending machine-owned ledger rows before any step (offline)",
    // Issue #727 S1c: a push already runs this gate, so the gate is where the
    // class's pending rows get their commit — before any step is dispatched,
    // never inside the pool, which would race every suite reading the same
    // bytes (a `--only` selection runs it alone, and `--dry-run` plans it like
    // any other step). Not `tests:` on purpose: a prose-only push is exactly
    // the push that leaves the ledger dirty.
    run: machineLedgerPrelude,
    prelude: true,
    tests: false,
    mirrors: "no former remote job — the teardown and the push are the class's only points (issue #727)",
  },
  {
    id: "dependency-advisories",
    title: "Dependency advisories (OSV — report-only, never fails the gate)",
    cwd: ".",
    runner: { command: "dependency-advisory-pass", args: [] },
    network: true,
    mirrors: "dependency-pin-gate job",
  },
];

/**
 * Compose one `runner:` step through the crate's own resolver: the
 * `AGENTIC_WORKFLOW_RUNNER` override first, then the checkout's own bin (which
 * makes the step offline and judges the working copy), then the closed launcher
 * set at the crate's pin. The script token is rendered root-relative when it
 * lives inside the checkout, so `--dry-run`, the hook body and the receipt name
 * the same stable path a reader can follow.
 *
 * @param {object} step a `runner: { command, args }` step
 * @param {{root?: string, env?: object, installed?: {program: string, script: string}|null, probe?: object|null}} [options]
 * @returns {object} the step with `argv` and `resolved: { source, attempts }`
 * @throws {Error} the resolver's refusal (`no runner resolved: …`)
 */
export function composeRunnerStep(step, { root = SCRIPT_ROOT, env = process.env, installed, probe = null } = {}) {
  const entry = path.join(root, CRATE_ENTRY);
  const answer = resolveRunner({
    args: [step.runner.command, ...(step.runner.args ?? [])],
    env,
    installed: installed === undefined ? { program: NODE, script: entry } : installed,
    ...(probe === null ? {} : { probe }),
  });
  const argv = [...answer.argv];
  if (argv.length > 1 && path.isAbsolute(argv[1]) && (argv[1] === entry || argv[1].startsWith(root + path.sep))) {
    argv[1] = path.relative(root, argv[1]).split(path.sep).join("/");
  }
  return { ...step, argv, resolved: { source: answer.source, attempts: answer.attempts } };
}

/**
 * Compose every `runner:` step of a selection, leaving the others untouched.
 * Throws on the first step the resolver cannot compose — the caller decides
 * whether that is a refusal or a report.
 */
export function composeRunnerSteps(steps, options = {}) {
  return steps.map((step) => (step.runner === undefined ? step : composeRunnerStep(step, options)));
}

/**
 * The report-shaped half: never throws, names every step it could not compose
 * with the resolver's own reason, so `--dry-run` can plan the gate on a checkout
 * that cannot run it yet and a real run can refuse before the first step.
 */
export function prepareRunnerSteps(steps, options = {}) {
  const composed = [];
  const unresolved = [];
  for (const step of steps) {
    if (step.runner === undefined) {
      composed.push(step);
      continue;
    }
    try {
      composed.push(composeRunnerStep(step, options));
    } catch (error) {
      composed.push(step);
      unresolved.push({ id: step.id, program: step.runner.command, reason: error instanceof Error ? error.message : String(error) });
    }
  }
  return { steps: composed, unresolved };
}

/**
 * The prerequisite ids per step id. The gate runs its steps in a bounded worker
 * pool, so steps that would race on the same bytes are held apart by the graph
 * instead of by table order. Four steps emit `packages/agentic-workflow-schema/dist`
 * — `schema-build`, the two crate suites (their package scripts re-run that
 * tsc) and `schema-node-compat` — and five resolve it at import time:
 * `root-suite` through the spawned crate CLI, the crate suites' own tests,
 * `schema-node-compat`, `pi-compat-guard`'s linked types (issue #429) and
 * `pi-node-compat`'s direct imports. The chain is therefore writer → reader →
 * writer: `root-suite` first, so the common red keeps its slot, then
 * `crate-suite-bun`, `crate-suite-node`, `schema-node-compat`, and both pi
 * readers last (owner amendment S9 — before it only `schema-node-compat`
 * waited for `root-suite`, so the crate `tsc` runs overlapped the reader * and each other, and a reader between two emissions imports a half-written
 * module: observed, intermittent). Every id must name a declared
 * step, the map is closed over STEPS, and the graph is acyclic — all pinned by
 * `scripts/local-gate.test.mjs`.
 */
export const DEPS = {
  "workspace-install": [],
  "schema-build": ["workspace-install"],
  "crate-suite-bun": ["workspace-install", "schema-build", "root-suite"],
  "crate-suite-node": ["workspace-install", "schema-build", "crate-suite-bun"],
  "root-suite": ["workspace-install", "schema-build"],
  // The live-tree readers spawn the same crate CLI `root-suite` does (their
  // suites run it against this checkout), so they hold the same edges. On the
  // arm they run, `schema-build` is skipped as a test step and the edge simply
  // finds nothing to wait for — run-root-suite rebuilds a stale dist itself
  // (issue #940).
  "tree-state-readers": ["workspace-install", "schema-build"],
  "version-parity-content": [],
  // The projection check imports the crate's docs-generate module, whose
  // workspace import resolves the schema package and its dist — same edges as
  // journal-carrier-check. Observed red in CI (run 44892151680):
  // ERR_MODULE_NOT_FOUND for the schema package, because the step started
  // before workspace-install linked the workspace on a clean checkout.
  "docs-generated-projection": ["workspace-install", "schema-build"],
  // The corpus-delta check imports the findings-corpus module from the crate
  // and measures historical trees through it — same edges as the readers above
  // (issue #799).
  "corpus-delta-check": ["workspace-install", "schema-build"],
  // unit-lineage spawns the crate's router, whose workspace import resolves the
  // schema's dist — the same edge as journal-carrier-check, for the same reason
  // (issue #842).
  "unit-lineage": ["workspace-install", "schema-build"],  // The budget sweep reads the crate's own module, whose workspace import
  // resolves the schema dist — same edge as journal-carrier-check.
  "skill-context-budgets": ["workspace-install", "schema-build"],
  // journal-carrier-check spawns the crate CLI, whose workspace import resolves
  // the schema's dist — without the edge it raced schema-build's tsc and read
  // a stale or half-written dist ('does not provide an export named ...').
  "journal-carrier-check": ["workspace-install", "schema-build"],
  // log-immutability reads the carrier's one block predicate; that module now
  // imports the schema package's published marker vocabulary, so the step holds
  // the same edges as journal-carrier-check (issue #676).
  "log-immutability": ["workspace-install", "schema-build"],
  "push-identity": [],
  // identity-resolved imports the crate's git-identity module, whose workspace
  // import resolves the schema package's dist — same edges as journal-carrier-check
  // (issue #763 S4).
  "identity-resolved": ["workspace-install", "schema-build"],
  "secret-scan": [],
  "temp-hygiene": [],
  "tmp-gc": [],
  "worktree-guard": [],
  "rigidity-review": [],
  "dimension-regression": [],
  "schema-node-compat": ["workspace-install", "schema-build", "root-suite", "crate-suite-node"],
  "pi-node-compat": ["workspace-install", "schema-node-compat"],
  "pi-compat-guard": ["schema-build", "schema-node-compat"],
  "dependency-pin-gate": [],
  // The advisory pass spawns the crate bin, whose import chain reaches the
  // schema package and its dist — same edges as journal-carrier-check.
  // Observed red in CI (run 44894795525): ERR_MODULE_NOT_FOUND for the schema
  // dist because the step started before the install linked the workspace and
  // schema-build emitted dist/.
  "dependency-advisories": ["workspace-install", "schema-build"],
  // The prelude reads the ledger's own module (node builtins only) and the
  // checkout, so it waits for nothing — it runs before the pool by its own
  // declaration, never by a graph edge.
  "machine-ledger-commit": [],
};

/** The default worker count: one per CPU, capped at 4 — the steps are full
 * suites that already parallelize internally, so more workers than that mainly
 * adds memory pressure on a laptop. */
export function defaultJobs() {
  return Math.min(4, Math.max(1, os.availableParallelism?.() ?? os.cpus().length));
}

/** The load-aware worker count behind `--jobs auto` (owner amendment S9): an
 * idle machine keeps the default, half the cores busy halves the pool, a
 * saturated box runs one worker — never below one, never above the cap.
 * Pure in its inputs so the policy is tested against a fixture load instead
 * of the machine's own. */
export function autoJobs(
  load = os.loadavg()[0],
  cpus = Math.max(1, os.availableParallelism?.() ?? os.cpus().length),
  cap = defaultJobs(),
) {
  if (load >= cpus) return 1;
  if (load >= cpus / 2) return Math.min(2, cap);
  return Math.max(1, Math.min(cap, cpus));
}

/** The per-step output tail the machine result keeps: enough for a bounded
 *  failing fragment, never the whole log (`runner gate-receipt` owns the
 *  full log and the receipt). */
export const OUTPUT_TAIL_BYTES = 16 * 1024;

/** The machine result document's schema token (consumed by `runner gate-receipt`). */
export const GATE_RESULT_SCHEMA = "local-gate-result@1";

/**
 * The machine result of one gate run — the handshake `runner gate-receipt`
 * turns into a `gate-receipt@1` envelope. It carries facts only: the step table's
 * ids, each step's terminal status, its exit code and duration, and a bounded
 * output tail per stream. Steps whose prerequisites failed under `--no-bail`, or
 * that were never dispatched under fail-fast, are `not-run` — never `passed`.
 */
export function gateResultDocument({ steps, statuses, exits = new Map(), durations = new Map(), outputs = new Map(), bail = true, jobs = 1, durationMs = 0, status = 0 }) {
  return {
    schema: GATE_RESULT_SCHEMA,
    status,
    bail,
    jobs,
    duration_ms: Math.max(0, Math.round(durationMs)),
    steps: steps.map((step) => {
      const output = outputs.get(step.id);
      return {
        id: step.id,
        title: step.title,
        status: statuses.get(step.id) ?? "not-run",
        exit_code: exits.has(step.id) ? exits.get(step.id) : null,
        duration_ms: Math.max(0, Math.round(durations.get(step.id) ?? 0)),
        stdout_tail: output ? String(output.stdout ?? "").slice(-OUTPUT_TAIL_BYTES) : "",
        stderr_tail: output ? String(output.stderr ?? "").slice(-OUTPUT_TAIL_BYTES) : "",
      };
    }),
  };
}

/**
 * The dependency-aware worker pool: `jobs` workers pull the next step whose
 * prerequisites have all passed, so independent steps overlap while a step's
 * dependents wait. A prerequisite that is not in the selection (filtered out by
 * `--only` or `--skip-network`) counts as satisfied — a filtered step can never
 * be a deadlock.
 *
 * `bail` (the default) stops dispatching after the first red — in-flight steps
 * finish, nothing new starts, dependents of the red are never run. Without it,
 * every runnable step is attempted and a failed step's transitive dependents
 * are skipped and reported, never run against a broken prerequisite.
 *
 * `runStep` is `async (step) => exit`. Note for in-tree callers: the one `run:`
 * step (`pi-compat-guard`) shells out synchronously and blocks the event loop
 * for its duration — workers stall behind it, which is why it stays a network
 * step the push hook skips.
 */
export async function scheduleSteps(runnable, runStep, { jobs = defaultJobs(), bail = true, deps = DEPS } = {}) {
  const byId = new Map(runnable.map((step) => [step.id, step]));
  const statuses = new Map(); // id -> "passed" | "failed" | "skipped"
  const running = new Set();
  const failures = [];
  const skipped = [];
  let stop = false;
  let firstExit = null;
  let waiters = [];
  const notify = () => {
    const pending = waiters;
    waiters = [];
    for (const resolve of pending) resolve();
  };
  const wait = () => new Promise((resolve) => {
    waiters.push(resolve);
  });

  const prerequisites = (step) => (deps[step.id] ?? []).filter((id) => byId.has(id));
  const pickReady = () =>
    runnable.find(
      (step) =>
        !statuses.has(step.id) &&
        !running.has(step.id) &&
        prerequisites(step).every((id) => statuses.get(id) === "passed"),
    );

  const skipDependents = (failedId) => {
    let changed = true;
    while (changed) {
      changed = false;
      for (const step of runnable) {
        if (statuses.has(step.id)) continue;
        const blocked = prerequisites(step).some((id) => {
          const status = statuses.get(id);
          return status === "failed" || status === "skipped";
        });
        if (blocked) {
          statuses.set(step.id, "skipped");
          skipped.push(step);
          changed = true;
        }
      }
    }
  };

  const worker = async () => {
    for (;;) {
      if (stop) return;
      const step = pickReady();
      if (!step) {
        if (running.size === 0) return;
        await wait();
        continue;
      }
      // The worker owns its step: it awaits the run, so the number of
      // in-flight steps never exceeds the worker count and the pool cannot
      // resolve while a dispatched step is still in flight.
      running.add(step.id);
      let exit;
      try {
        exit = await runStep(step);
      } catch {
        exit = 1;
      }
      running.delete(step.id);
      if (exit === 0) {
        statuses.set(step.id, "passed");
      } else {
        statuses.set(step.id, "failed");
        failures.push(step);
        if (firstExit === null) firstExit = 1;
        if (bail) stop = true;
        else skipDependents(step.id);
      }
      notify();
    }
  };

  await Promise.all(Array.from({ length: Math.max(1, jobs) }, worker));
  return { failures, skipped, statuses, status: failures.length > 0 ? 1 : 0 };
}

/**
 * One step as a promise: command steps spawn asynchronously and capture their
 * output, so parallel steps never interleave bytes mid-line — each step's
 * output prints atomically after its completion line. `run:` steps execute in
 * process and stream directly (they manage their own output).
 */
/**
 * The machine-owned ledger's commit, as the gate's prelude (issue #727 S1c).
 *
 * A push already runs this gate, so the ledger's pending rows are committed here
 * — by the class's own module, path-scoped and lock-serialised — before any step
 * is dispatched. A held lock is a no-op receipt rather than a blocked push (the
 * class is append-only; the next cycle carries the row), while a failed commit
 * fails the gate: a commit git refused is a real defect, not a timing artifact.
 */
async function machineLedgerPrelude({ root }) {
  const module = await import(new URL("../packages/agentic-workflow/src/machine-ledger/index.mjs", import.meta.url).href);
  const outcome = module.commitMachineLedgers({ root, zone: "auto" });
  const where = outcome.paths.length === 0 ? "nothing pending" : outcome.paths.join(", ");
  process.stdout.write(`machine-ledger-commit: ${outcome.status}${outcome.sha === null ? "" : ` ${outcome.sha}`} (${where})\n`);
  return outcome.status === "failed" ? 1 : 0;
}

/**
 * The argv a step is spawned with: the table's own tokens, then the flags the
 * gate decides at run time.
 *
 * A range-bound step reads the same base the impact gate read, so the push hook
 * verifies exactly the commits it is about to publish — and the same remote,
 * because the scope a project declares is a fact about *which* remote receives
 * the push (issue #546). A step carrying `bailFlag` inherits the gate's
 * fail-fast decision (see the root-suite row).
 */
export function stepArgv(step, { root, pushBase = null, remote = null, bail = true } = {}) {
  const argv = step.argv.slice(1);
  if (step.pushBase === true && pushBase) argv.push("--root", root, "--base", pushBase);
  if (step.pushBase === true && remote) argv.push("--remote", remote);
  if (step.bailFlag === true && bail) argv.push("--bail");
  return argv;
}

async function runStepAsync(step, root, onSpawnOutput, options = {}) {
  if (step.run) return step.run({ root });
  const argv = stepArgv(step, { ...options, root });
  return await new Promise((resolve) => {
    const child = spawn(step.argv[0], argv, {
      cwd: path.join(root, step.cwd ?? "."),
      stdio: ["ignore", "pipe", "pipe"],
      env: stepEnv(),
    });
    const out = [];
    const err = [];
    child.stdout.on("data", (chunk) => out.push(chunk));
    child.stderr.on("data", (chunk) => err.push(chunk));
    child.on("error", (error) => {
      onSpawnOutput(step, Buffer.from(`local-gate: could not run ${step.argv[0]}: ${error.message}\n`), Buffer.alloc(0));
      resolve(1);
    });
    child.on("close", (code) => {
      onSpawnOutput(step, Buffer.concat(out), Buffer.concat(err));
      resolve(code ?? 1);
    });
  });
}

const USAGE = [
  "usage: bun scripts/local-gate.mjs [--list] [--only <id,id>] [--skip-network]",
  "                                    [--push-base <rev>] [--no-bail] [--jobs <n|auto>] [--dry-run]",
  "                                    [--json <path>]",
  "                                    [--install-hook [--force]] [--repo <dir>]",
  "       (node fallback, same argv)",
].join("\n");

function usage(message) {
  process.stderr.write(`local-gate: ${message}\n${USAGE}\n`);
  process.exit(2);
}

function parseArgs(argv) {
  const options = {
    root: SCRIPT_ROOT,
    only: null,
    skipNetwork: false,
    pushBase: null,
    bail: true,
    jobs: null,
    dryRun: false,
    json: null,
    list: false,
    installHook: false,
    force: false,
    remote: null,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--repo") {
      const value = argv[index + 1];
      if (!value) usage("--repo needs a directory");
      options.root = path.resolve(value);
      index += 1;
    } else if (arg === "--only") {
      const value = argv[index + 1];
      if (!value) usage("--only needs a comma-separated step list");
      options.only = value.split(",").map((id) => id.trim()).filter(Boolean);
      index += 1;
    } else if (arg === "--push-base") {
      const value = argv[index + 1];
      if (!value) usage("--push-base needs a revision");
      options.pushBase = value;
      index += 1;
    } else if (arg === "--remote") {
      const value = argv[index + 1];
      if (!value) usage("--remote needs a remote name");
      options.remote = value;
      index += 1;
    } else if (arg === "--skip-network") {
      options.skipNetwork = true;
    } else if (arg === "--no-bail") {
      options.bail = false;
    } else if (arg === "--jobs") {
      const value = argv[index + 1];
      if (value === "auto") {
        // The push hook's sizing policy (owner amendment S9): load-aware, so
        // a shared machine never gets claimed whole by one gate.
        options.jobs = autoJobs();
      } else if (value === undefined || !/^\d+$/.test(value) || Number(value) < 1) {
        usage(`--jobs needs a positive integer or \"auto\"${value === undefined ? "" : `, got ${JSON.stringify(value)}`}`);
      } else {
        options.jobs = Number(value);
      }
      index += 1;
    } else if (arg === "--json") {
      const value = argv[index + 1];
      if (!value) usage("--json needs a path");
      options.json = path.resolve(value);
      index += 1;
    } else if (arg === "--dry-run") {
      options.dryRun = true;
    } else if (arg === "--list") {
      options.list = true;
    } else if (arg === "--install-hook") {
      options.installHook = true;
    } else if (arg === "--force") {
      options.force = true;
    } else {
      usage(`unknown argument ${arg}`);
    }
  }
  return options;
}

/** The one check that is not a single command: the two pi legs of `tsc --noEmit`. */
function piCompatGuard({ root }) {
  const pkg = path.join(root, "packages/pi-agentic-workflow");
  const manifest = JSON.parse(fs.readFileSync(path.join(pkg, "package.json"), "utf8"));
  const spec = manifest.peerDependencies?.[PI_PEER];
  const floor = peerFloor(spec);
  if (!floor) {
    process.stderr.write(
      `local-gate: ${PI_PEER} peer spec ${JSON.stringify(spec)} carries no lower bound — the floor leg has nothing to test\n`,
    );
    return 1;
  }
  const dirs = workspacePackageDirs(root);
  for (const leg of [floor, "latest"]) {
    const { specs, missing } = piCompatInstalls(manifest, leg, dirs);
    if (missing.length > 0) {
      process.stderr.write(
        `local-gate: ${missing.join(", ")} declared as a dependency with no workspace sibling — \`src/\` would type-check against a project where it resolves to nothing\n`,
      );
      return 1;
    }
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pi-compat-"));
    try {
      fs.cpSync(path.join(pkg, "src"), path.join(tmp, "src"), { recursive: true });
      for (const file of ["tsconfig.json", "package.json"]) {
        fs.copyFileSync(path.join(pkg, file), path.join(tmp, file));
      }
      process.stdout.write(`    pi leg ${leg}: installing…\n`);
      const install = spawnSync(
        "npm",
        ["install", "--ignore-scripts", "--no-save", "--no-package-lock", ...specs],
        { cwd: tmp, stdio: "inherit", env: stepEnv() },
      );
      if (install.status !== 0) return install.status ?? 1;
      const tsc = spawnSync(path.join(tmp, "node_modules", ".bin", "tsc"), ["--noEmit"], { cwd: tmp, stdio: "inherit", env: stepEnv() });
      if (tsc.status !== 0) return tsc.status ?? 1;
      process.stdout.write(`    pi leg ${leg}: tsc --noEmit clean\n`);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
  return 0;
}

/**
 * The `verdict:` line of the fixed `TEST IMPACT —` block the runner's
 * `test-impact` command prints. Anything else — no block, an empty value — is
 * not a verdict, and no verdict never means skip.
 */
export function parseImpactVerdict(stdout) {
  const match = /^verdict:\s*(\S.*?)\s*$/m.exec(String(stdout ?? ""));
  return match ? match[1] : null;
}

/**
 * The impact half of `--push-base`: ask the gated checkout's runner for
 * `test-impact` against the base and read its verdict. An unresolvable runner, a
 * non-zero exit or an unreadable block all answer `null` — the caller then runs
 * the full gate, because a skip is only ever earned by a proven `empty`.
 */
function checkImpact(root, base) {
  let answer;
  try {
    answer = resolveRunner({ args: ["test-impact", "--base", base], installed: { program: NODE, script: path.join(root, CRATE_ENTRY) } });
  } catch (error) {
    return { verdict: null, detail: `no runner resolved: ${error instanceof Error ? error.message : String(error)}` };
  }
  const result = spawnSync(answer.program, answer.argv.slice(1), {
    cwd: root,
    encoding: "utf8",
    env: stepEnv(),
  });
  const verdict = result.status === 0 ? parseImpactVerdict(result.stdout) : null;
  const firstLine = (result.stdout || result.stderr || "").split("\n").find((line) => line.trim()) ?? "";
  return { verdict, detail: result.status === 0 ? firstLine : `runner test-impact (${answer.source}) exited ${result.status ?? "?"}: ${firstLine}` };
}

/** The hook body: banner, escape hatch, then the offline subset of this gate. */
export function hookBody() {
  return `#!/usr/bin/env bash
# Local gate on push — ${HOOK_MARKER}.
# Owner: AGENTS.md → Verification → "Where the gate runs".
#
# Runs the offline subset: a registry that happens to be unreachable must not
# block a push over a fact no commit changed. Run the full gate before merging.
#
# The push range is also checked with the runner's test-impact command: when no
# executable path changed (prose and assets only), the test steps are skipped —
# anything unprovable runs the full gate. Unit 100.
#
# Escape hatch (record why in the PR): AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1
#
# The hatch stands down the *environment-bound* checks (a registry that is
# unreachable, a tool the host cannot install). Attribution is not one of them:
# whose name a commit carries is decided by the commits themselves, so the
# push-range identity check runs before the hatch and its verdict decides the
# push (issue #763 S2).

set -u

root="\$(git rev-parse --show-toplevel)" || exit 1

# The remote being pushed to, so a project whose identity scope is
# \`push-upstream\` judges only the upstream push (issue #546). Pre-push passes it
# as the first argument; a name git does not know (a URL, an ad-hoc path) stays
# unnamed, and an unnamed remote keeps the check.
remote="\${1:-}"
remote_flag=""
if [ -n "\$remote" ] && git -C "\$root" remote get-url "\$remote" >/dev/null 2>&1; then
  remote_flag="--remote \$remote"
fi

# Concurrency for the push: the offline subset still spawns suites, and a push
# usually runs while other sessions work on the same machine — the per-test
# budget is wall-clock. The gate sizes the pool from the load average (auto);
# AGENTIC_WORKFLOW_GATE_JOBS overrides it per machine (owner amendment S9).
jobs_flag="--jobs \${AGENTIC_WORKFLOW_GATE_JOBS:-auto}"

# One base per push: the remote tip of the single ref being pushed. A push that
# publishes nothing — no ref line at all (an up-to-date branch, a dry run) or
# only deletions — has no range: git still runs this hook, and a fabricated
# merge-base put published history in the range and refused a push that sent
# nothing (issue #580). A new branch (zero remote sha) falls back to the
# merge-base with the remote default branch; several publishable refs, or
# anything unresolvable, leaves base empty and the range-bound steps stay
# dropped.
base=""
publishable=0
while read -r _local_ref local_sha _remote_ref remote_sha; do
  # A deletion (local sha all zeros) publishes no commit.
  case "\$local_sha" in *[!0]*) ;; *) continue ;; esac
  publishable=\$((publishable + 1))
  if [ "\$publishable" -gt 1 ]; then
    base=""
    break
  fi
  case "\$remote_sha" in *[!0]*) base="\$remote_sha" ;; *) base="" ;; esac
done

if [ "\$publishable" = 0 ]; then
  printf 'local gate: nothing to publish — this push sends no ref update, so it has no range to judge\n' >&2
  exit 0
fi
if [ -z "\$base" ] && [ "\$publishable" = 1 ]; then
  mainline_remote="\${remote:-origin}"
  default_branch="\$(git symbolic-ref --short "refs/remotes/\$mainline_remote/HEAD" 2>/dev/null || echo "\$mainline_remote/main")"
  base="\$(git merge-base HEAD "\$default_branch" 2>/dev/null || true)"
fi

# Attribution runs before the hatch (issue #763 S2): whose name these commits
# carry is a property of the commits, not of this host's environment, so it is
# judged on every push that publishes something — even one that stands the rest
# of the gate down. With a proven base the range is judged; without one there is
# no range to judge and the step is skipped exactly as the gate would skip it.
identity_check() {
  if [ -z "\$base" ]; then
    printf 'push identity: no range to judge (no proven base for this push) — skipped\n' >&2
    return 0
  fi
  if command -v bun >/dev/null 2>&1; then
    bun "\$root/scripts/push-identity-check.mjs" --root "\$root" --base "\$base" \$remote_flag
    return \$?
  fi
  if command -v node >/dev/null 2>&1; then
    node "\$root/scripts/push-identity-check.mjs" --root "\$root" --base "\$base" \$remote_flag
    return \$?
  fi
  printf 'push identity: neither bun nor node is installed, so the identity cannot be verified and the push is refused\n' >&2
  return 1
}

if ! identity_check; then
  printf 'local gate: the push-range identity check refused this push — every author and committer of the unpublished commits must be the approved identity (issue #763).\n' >&2
  exit 1
fi

if [ "\${AGENTIC_WORKFLOW_SKIP_LOCAL_GATE:-}" = "1" ]; then
  echo "local gate: SKIPPED by AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1 (the push-range identity check already ran)" >&2
  exit 0
fi

if command -v bun >/dev/null 2>&1; then
  if [ -n "\$base" ]; then
    exec bun "\$root/scripts/local-gate.mjs" --skip-network \$remote_flag \$jobs_flag --push-base "\$base"
  fi
  exec bun "\$root/scripts/local-gate.mjs" --skip-network \$remote_flag \$jobs_flag
fi
if command -v node >/dev/null 2>&1; then
  if [ -n "\$base" ]; then
    exec node "\$root/scripts/local-gate.mjs" --skip-network \$remote_flag \$jobs_flag --push-base "\$base"
  fi
  exec node "\$root/scripts/local-gate.mjs" --skip-network \$remote_flag \$jobs_flag
fi

# Neither runtime is installed: the gate cannot run, so the push is refused with
# a message naming what is missing. Falling off the end here *passed* the push
# unverified (issue #546 S6) — the one outcome a fail-closed hook must not have.
printf 'local gate: neither bun nor node is installed, so the offline gate cannot run.\n' >&2
printf 'Install one of them, or push with AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1 and record why in the PR.\n' >&2
exit 1
`;
}

/**
 * Where git keeps this checkout's hooks, asked of git: in a worktree `.git` is a
 * file, and the hooks directory is the one the main checkout owns — guessing it
 * from the shape of `.git` crashed the installer exactly where this repository
 * builds its units (issue #580). `null` is "not a checkout", never "install
 * nowhere".
 */
function hooksDir(root) {
  const result = spawnSync("git", ["-C", root, "rev-parse", "--git-path", "hooks"], { encoding: "utf8" });
  if (result.status !== 0) return null;
  const printed = result.stdout.trim();
  if (printed === "") return null;
  return path.isAbsolute(printed) ? printed : path.resolve(root, printed);
}

function installHook({ root, force }) {
  const hooks = hooksDir(root);
  if (hooks === null) usage(`${root} is not a git checkout`);
  fs.mkdirSync(hooks, { recursive: true });
  const target = path.join(hooks, "pre-push");
  const body = hookBody();

  if (fs.existsSync(target)) {
    const current = fs.readFileSync(target, "utf8");
    if (current === body) {
      process.stdout.write(`local-gate: ${target} already installed\n`);
      return 0;
    }
    if (!current.includes(HOOK_MARKER) && !force) {
      usage(`${target} exists and is not this gate's hook — re-run with --force to replace it`);
    }
  }

  fs.writeFileSync(target, body, { mode: 0o755 });
  fs.chmodSync(target, 0o755);
  process.stdout.write(`local-gate: installed ${target}\n`);
  process.stdout.write(`local-gate: full gate before a merge: bun scripts/local-gate.mjs\n`);
  return 0;
}

/** The steps this run selects, in table order. */
function selectSteps(options) {
  if (options.only) {
    const known = new Set(STEPS.map((step) => step.id));
    for (const id of options.only) {
      if (!known.has(id)) usage(`unknown step ${id} (--list prints the ids)`);
    }
    const wanted = new Set(options.only);
    return STEPS.filter((step) => wanted.has(step.id));
  }
  return STEPS;
}

/**
 * The environment a step inherits. The `pre-push` hook runs this gate with
 * `GIT_DIR` exported, and a suite that `git init`s a fixture directory under it
 * re-initializes the caller's repository instead (see `scripts/git-env.mjs`);
 * the locator variables are stripped once, here, so no fixture has to know.
 * The same call strips the caller's ambient `GIT_TRACE`/`GIT_TRACE2` too: a
 * traced push must not hand its suites a flag whose output lands in the stderr
 * a test pins (owner-routed S15).
 */
export function stepEnv() {
  return scrubGitEnv();
}

async function main(argv) {
  const options = parseArgs(argv);

  if (options.list) {
    for (const step of STEPS) process.stdout.write(`${step.id}\n`);
    return 0;
  }
  if (options.installHook) return installHook(options);

  const selected = selectSteps(options).filter((step) => !(step.pushBase === true && !options.pushBase));

  // The impact gate (unit 100): a proven-empty push range skips the test
  // steps; every other answer — targeted, a refusal, an unresolvable runner —
  // runs the full selection. The live-tree readers are the empty arm's own
  // substitute for `root-suite` (issue #940).
  const skippedByImpact = [];
  let emptyImpact = false;
  if (options.pushBase) {
    const impact = checkImpact(options.root, options.pushBase);
    if (impact.verdict === "empty") {
      emptyImpact = true;
      skippedByImpact.push(...selected.filter((step) => step.tests));
      process.stdout.write(
        `local-gate: skipping ${skippedByImpact.length} test step(s) — test-impact: empty since ${options.pushBase}` +
          `: ${skippedByImpact.map((step) => step.id).join(", ")}\n`,
      );
    } else {
      const detail = impact.verdict === null ? "could not be proven empty" : `verdict ${impact.verdict}`;
      process.stdout.write(
        `local-gate: the push range ${detail} (${impact.detail}) — the test step(s) run\n`,
      );
    }
  }

  const skipped = selected.filter((step) => options.skipNetwork && step.network);
  const runnable = selected.filter(
    (step) =>
      !(options.skipNetwork && step.network) &&
      !skippedByImpact.includes(step) &&
      // `onlyWhenImpactEmpty` reads the arm, and `--only` is not the arm: an
      // operator who selects the step by id means it (issue #940).
      (!step.onlyWhenImpactEmpty || emptyImpact || (options.only ?? []).includes(step.id)),
  );

  if (runnable.length === 0) {
    process.stdout.write("local-gate: nothing to run — every selected step is skipped\n");
    return 0;
  }

  // Product steps cite the runner, so they are composed before anything runs
  // (issue #858): the preview never throws (a `--dry-run` must plan a checkout
  // that cannot run yet), and a real run refuses the whole selection when one
  // step cannot be composed — a skipped step is a green gate that checked
  // nothing.
  const prepared = prepareRunnerSteps(runnable, { root: options.root });

  process.stdout.write(
    `local-gate: ${runnable.length} step(s) · jobs ${options.jobs ?? defaultJobs()} · fail-fast ${options.bail ? "on" : "off"}\n`,
  );
  if (skipped.length > 0) {
    process.stdout.write(`local-gate: skipping ${skipped.length} network step(s): ${skipped.map((step) => step.id).join(", ")}\n`);
  }

  if (options.dryRun) {
    const unresolved = new Map(prepared.unresolved.map((row) => [row.id, row.reason]));
    for (const step of prepared.steps) {
      process.stdout.write(`plan: ${step.id} — ${step.title}\n`);
      if (step.runner === undefined) continue;
      process.stdout.write(
        step.argv === undefined
          ? `  runner: unresolved — ${unresolved.get(step.id)}\n`
          : `  runner: ${step.resolved.source} · ${step.argv.join(" ")}\n`,
      );
    }
    return 0;
  }

  if (prepared.unresolved.length > 0) {
    for (const row of prepared.unresolved) {
      process.stderr.write(`local-gate: REFUSAL — ${row.id} cannot compose \`runner ${row.program}\`: ${row.reason}\n`);
    }
    process.stderr.write("local-gate: no step ran; install bun or node, set AGENTIC_WORKFLOW_RUNNER, or check out the crate's bin\n");
    return 1;
  }
  const composed = prepared.steps;

  // The gate's preludes run sequentially, before the pool is dispatched: a step
  // that commits must not overlap the suites reading the same bytes (issue #727
  // S1c). They are still selected, skipped by the impact gate and planned by
  // `--dry-run` like every other step.
  const preludes = composed.filter((step) => step.prelude === true);
  const pooled = composed.filter((step) => step.prelude !== true);
  for (const step of preludes) {
    process.stdout.write(`\n[prelude] ${step.id} — ${step.title}\n`);
    const exit = await runStepAsync(step, options.root, (target, stdout, stderr) => {
      if (stdout.length > 0) process.stdout.write(stdout);
      if (stderr.length > 0) process.stderr.write(stderr);
    }, { pushBase: options.pushBase ?? null, remote: options.remote ?? null, bail: options.bail });
    process.stdout.write(`${step.id}: ${exit === 0 ? "exit 0" : `exit ${exit}`}\n`);
    if (exit !== 0 && options.bail) {
      process.stderr.write(`\nlocal-gate: FAILED at ${step.id} (${step.mirrors})\n`);
      return 1;
    }
  }
  if (pooled.length === 0) {
    process.stdout.write("\nlocal-gate: PASS — prelude only\n");
    return 0;
  }

  const started = Date.now();
  const total = pooled.length;
  let dispatched = 0;
  const exits = new Map();
  const durations = new Map();
  const outputs = new Map();
  const onSpawnOutput = (step, stdout, stderr) => {
    if (stdout.length > 0) process.stdout.write(stdout);
    if (stderr.length > 0) process.stderr.write(stderr);
    const previous = outputs.get(step.id) ?? { stdout: Buffer.alloc(0), stderr: Buffer.alloc(0) };
    outputs.set(step.id, {
      stdout: Buffer.concat([previous.stdout, stdout]).subarray(-OUTPUT_TAIL_BYTES),
      stderr: Buffer.concat([previous.stderr, stderr]).subarray(-OUTPUT_TAIL_BYTES),
    });
  };
  const result = await scheduleSteps(
    pooled,
    async (step) => {
      dispatched += 1;
      const stepStarted = Date.now();
      // The counter numbers the pool's own dispatch: preludes are reported
      // before it, so they never shift the numerator (issue #727 F8).
      process.stdout.write(`\n[${dispatched}/${total}] ${step.id} — ${step.title}${step.resolved ? ` · runner ${step.resolved.source}` : ""}\n`);
      const exit = await runStepAsync(step, options.root, onSpawnOutput, { pushBase: options.pushBase ?? null, remote: options.remote ?? null, bail: options.bail });
      exits.set(step.id, exit);
      durations.set(step.id, Date.now() - stepStarted);
      const verdict = exit === 0 ? "exit 0" : `exit ${exit}`;
      process.stdout.write(`${step.id}: ${verdict} in ${Math.round((Date.now() - stepStarted) / 1000)}s\n`);
      return exit;
    },
    { jobs: options.jobs ?? defaultJobs(), bail: options.bail },
  );
  if (options.json) {
    fs.writeFileSync(
      options.json,
      JSON.stringify(
        gateResultDocument({
          steps: pooled,
          statuses: result.statuses,
          exits,
          durations,
          outputs,
          bail: options.bail,
          jobs: options.jobs ?? defaultJobs(),
          durationMs: Date.now() - started,
          status: result.status,
        }),
        null,
        2,
      ) + "\n",
    );
  }

  const seconds = Math.round((Date.now() - started) / 1000);
  if (result.failures.length > 0) {
    const failed = result.failures.map((step) => step.id).join(", ");
    if (options.bail) {
      const first = result.failures[0];
      process.stderr.write(`\nlocal-gate: FAILED at ${first.id} (${first.mirrors})\n`);
      process.stderr.write(`local-gate: fix it, then re-run \`bun scripts/local-gate.mjs\`\n`);
    } else {
      for (const step of result.failures) {
        process.stderr.write(`local-gate: FAILED ${step.id} (${step.mirrors})\n`);
      }
      if (result.skipped.length > 0) {
        process.stderr.write(
          `local-gate: skipped ${result.skipped.length} dependent step(s): ${result.skipped.map((step) => step.id).join(", ")}\n`,
        );
      }
    }
    return 1;
  }
  if (dispatched < total) {
    process.stderr.write(`local-gate: not run: ${composed.filter((step) => !result.statuses.has(step.id)).map((step) => step.id).join(", ")}\n`);
    return 1;
  }
  process.stdout.write(`\nlocal-gate: PASS — ${total} step(s) in ${seconds}s\n`);
  return 0;
}

// Run only as a program: the sibling suite imports the step table.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then((code) => process.exit(code));
}
