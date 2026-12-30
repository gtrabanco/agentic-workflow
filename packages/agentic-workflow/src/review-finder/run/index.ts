/**
 * review-finder/run/index.ts — the finder run's recovery ladder (unit 1162
 * S1·B, issue #1162).
 *
 * The audit's measured incident: a finder session died and its axis fell back
 * to one inline model without a trace — the run read full-strength while most
 * of its axes had degraded. This module owns the ladder that retires that
 * fall-through: an orphaned run is reclaimed, or re-dispatched when the
 * reclaim path cannot reach it, and only when neither works does the axis
 * degrade — with a marker naming it. Three states, no fourth.
 *
 * `review-finder-run@1` is the printed receipt; `recover` is the subcommand
 * the review conductor reads after the finder stage.
 *
 * Exit: 0 every axis recovered · 1 an axis degraded inline (the receipt on
 * stdout names it) · 2 usage. Diagnostics go to stderr; the receipt goes to
 * stdout.
 */

import process from "node:process";

/** The published contract id this module answers. */
export const FINDER_RUN_CONTRACT = "review-finder-run@1";

/** The whole state vocabulary: no silent degrade state exists. */
export const FINDER_RUN_STATES: readonly string[] = Object.freeze(["running", "reclaimed", "re-dispatched", "degraded-inline"]);

/** The lifecycle event each state emits. */
export const FINDER_RUN_EVENTS: readonly string[] = Object.freeze(["found-running", "reclaimed", "re-dispatched", "degraded-inline"]);

/** The ladder's order — the only three recovery states that exist. */
export const RECOVERY_LADDER_STATES: readonly string[] = Object.freeze(["reclaim", "re-dispatch", "degrade-with-marker"]);

export type FinderRunState = "running" | "reclaimed" | "re-dispatched" | "degraded-inline";
export type FinderRunEvent = (typeof FINDER_RUN_EVENTS)[number];

/** One finder run as the ladder reads it: the axis it serves and whether it
 *  is still alive on the box. */
export interface FinderRun {
  id: string;
  axis: string;
  state: FinderRunState;
  alive: boolean;
}

/** The ladder's three probes. Each is optional; an absent probe answers
 *  `false` (not reclaimable, not re-dispatchable) except `reclaimed`, where a
 *  present-but-false probe moves the run down the ladder. */
export interface RecoveryHooks {
  reclaimed?: (run: FinderRun) => boolean;
  reclaimable?: (run: FinderRun) => boolean;
  redispatch?: (run: FinderRun) => string | null;
}

/** One run after the ladder answered it. */
export interface RecoveredRun extends FinderRun {
  event: FinderRunEvent;
}

/** The whole axis set after the ladder. */
export interface RecoveryLadder {
  runs: RecoveredRun[];
  degradedAxes: string[];
  events: FinderRunEvent[];
}

function settle(run: FinderRun, hooks: RecoveryHooks): RecoveredRun {
  if (run.alive) {
    return { ...run, state: "running", event: "found-running" };
  }
  // Reclaim first: an orphan the reclaim half can reach is reclaimed, not
  // re-run. The reclaim half exists whenever `reclaimed` is supplied; a
  // supplied half that declines leaves the run orphaned.
  if (hooks.reclaimed?.(run) === true) {
    return { ...run, state: "reclaimed", event: "reclaimed" };
  }
  // Then re-dispatch: an explicit new run, never a silent reuse. A
  // `redispatch` probe that mints a handle is the rung's answer. `reclaimable`
  // is the reachability gate — true says the reclaim half tried and missed,
  // false says it could not be tried at all; a rung whose reclaim half was
  // never supplied goes straight here, and a rung whose reclaim half was
  // supplied and declined only re-dispatches when the gate says it tried.
  const reclaimAttempted = hooks.reclaimed !== undefined;
  const reclaimable = hooks.reclaimable?.(run);
  const rungOpen = !reclaimAttempted || reclaimable === true;
  if (rungOpen) {
    const fresh = hooks.redispatch?.(run) ?? null;
    if (fresh !== null) {
      return { ...run, id: fresh, state: "re-dispatched", event: "re-dispatched" };
    }
  }
  // Only now degrade — and the marker names the axis so the receipt reads it.
  return { ...run, alive: false, state: "degraded-inline", event: "degraded-inline" };
}

/** Advance one finder run through the ladder. */
export function advanceFinderRun(run: FinderRun, hooks: RecoveryHooks = {}): RecoveredRun {
  return settle(run, hooks);
}

/** Run the ladder over every axis's finder run. */
export function runRecoveryLadder(runs: readonly FinderRun[], hooks: RecoveryHooks = {}): RecoveryLadder {
  const settled = runs.map((run) => settle(run, hooks));
  return {
    runs: settled,
    degradedAxes: settled.filter((run) => run.state === "degraded-inline").map((run) => run.axis),
    events: settled.map((run) => run.event),
  };
}

/** The receipt block a consumer reads — closed grammar, never prose. */
export function formatRecoveryReceipt(ladder: RecoveryLadder): string {
  const lines = [
    FINDER_RUN_CONTRACT,
    `verdict: ${ladder.degradedAxes.length === 0 ? "recovered" : "degraded"}`,
    `degraded-axes: ${ladder.degradedAxes.length > 0 ? ladder.degradedAxes.join(", ") : "none"}`,
  ];
  for (const run of ladder.runs) {
    lines.push(`run: ${run.id} axis=${run.axis} state=${run.state} event=${run.event}`);
  }
  return `${lines.join("\n")}\n`;
}

const USAGE =
  "usage: agentic-workflow review-finder recover --runs <json> [--reclaim] [--no-redispatch]\n\n"
  + "Runs the finder run's recovery ladder over the axis set and prints the receipt\n"
  + "(review-finder-run@1). An orphan is re-dispatched (`--reclaim` reclaims it\n"
  + "instead), or degrades inline with a marker naming the axis when `--no-redispatch`\n"
  + "closes the rung; exit 1 when any axis degraded.\n";

function parseRuns(raw: string): FinderRun[] | null {
  try {
    const value = JSON.parse(raw) as FinderRun[];
    if (!Array.isArray(value)) return null;
    for (const run of value) {
      if (typeof run !== "object" || run === null) return null;
      if (typeof run.id !== "string" || typeof run.axis !== "string") return null;
      if (typeof run.alive !== "boolean") return null;
      if (!FINDER_RUN_STATES.includes(run.state)) return null;
    }
    return value;
  } catch {
    return null;
  }
}

/** The `review-finder recover` CLI (the dispatch table's entry). */
export function main(argv: readonly string[] = process.argv.slice(2), _options: Record<string, unknown> = {}): number {
  if (argv.includes("--help") || argv.includes("-h")) {
    process.stdout.write(USAGE);
    return 0;
  }
  const at = argv.indexOf("--runs");
  const raw = at === -1 ? undefined : argv[at + 1];
  if (raw === undefined) {
    process.stderr.write(`REVIEW FINDER RUN — error\n--runs <json> is required\n${USAGE}`);
    return 2;
  }
  const runs = parseRuns(raw);
  if (runs === null) {
    process.stderr.write("REVIEW FINDER RUN — error\n--runs must be a JSON array of finder runs\n");
    return 2;
  }
  const known = new Set(["--runs", "--reclaim", "--no-redispatch", "--help", "-h"]);
  const unknown = argv.find((arg, index) => {
    if (!arg.startsWith("-") || known.has(arg)) return false;
    return !(index > 0 && argv[index - 1] === "--runs");
  });
  if (unknown) {
    process.stderr.write(`REVIEW FINDER RUN — error\nUnknown argument: ${unknown}\n${USAGE}`);
    return 2;
  }
  // The CLI's ladder over the axis set: it re-dispatches each orphan it can
  // mint a fresh handle for, and `--no-redispatch` closes that rung so the
  // run degrades inline with the axis named. A caller that wants the reclaim
  // half exercised passes `--reclaim` on a run the box can still reach.
  const redispatchOpen = !argv.includes("--no-redispatch");
  const hooks: RecoveryHooks = {
    ...(argv.includes("--reclaim") ? { reclaimed: () => true } : {}),
    redispatch: (run: FinderRun) => (redispatchOpen ? `${run.id}-redispatch` : null),
  };
  const ladder = runRecoveryLadder(runs, hooks);
  process.stdout.write(formatRecoveryReceipt(ladder));
  for (const axis of ladder.degradedAxes) {
    process.stderr.write(`REVIEW FINDER RUN — degraded-inline: ${axis}\n`);
  }
  return ladder.degradedAxes.length === 0 ? 0 : 1;
}
