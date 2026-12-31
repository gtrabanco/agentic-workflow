/**
 * gate-debt — the standing-red debt counter (`gate-debt@1`, unit 1162 S6).
 *
 * The audit's seventh leak family: an identical out-of-scope gate red repeated
 * forever without forcing the fix lane. Every unit in sos repeated "the
 * pre-existing CSV-BOM assertion (fix #)" and the fix unit never opened.
 *
 * This module is the counter's one home. `gate-receipt run` folds each run's
 * identical failed test ids into a bounded cross-run ledger at
 * `.agentic-workflow/gate/gate-debt.json`; a run that passes an id resets its
 * streak, so the count is a *consecutive* one — a fixed red is no debt. Past N
 * (default 3) the id answers a typed `fix-debt` finding, which `workflow-status`
 * projects routed to triage.
 *
 * The finding's vocabulary (`FIX_DEBT_FINDING_CLASS`) is the schema package's
 * published token, not a crate literal.
 *
 * Its sibling suite is `packages/agentic-workflow/test/gate-debt.test.ts`.
 */

import fs from "node:fs";
import path from "node:path";
import { FIX_DEBT_FINDING_CLASSES } from "@gtrabanco/agentic-workflow-schema";

/** The contract id of the standing-red ledger. */
export const GATE_DEBT_CONTRACT = "gate-debt@1";

/** Where the ledger lives, relative to the project root — under the gitignored
 *  gate dir the receipt already uses, machine state, never hand-edited. */
export const GATE_DEBT_PATH = ".agentic-workflow/gate/gate-debt.json";

/** The published threshold: past N consecutive reds the id is fix-debt. */
export const GATE_DEBT_DEFAULT_THRESHOLD = 3;

/** The finding class a standing red answers — the schema package's token. */
export const FIX_DEBT_FINDING_CLASS = FIX_DEBT_FINDING_CLASSES[0];

/** The one route a fix-debt finding goes: triage, like any received finding. */
export const FIX_DEBT_ROUTE = "triage";

/** One standing-red ledger row. */
export interface GateDebtEntry {
  /** The failing test id as the gate's own runner names it. */
  readonly failed_id: string;
  /** Consecutive runs that failed this id; a pass resets it to absent. */
  readonly count: number;
  /** The last run's timestamp (ISO-8601 UTC). */
  readonly last_seen: string;
}

/** The ledger document. */
export interface GateDebtLedger {
  contract: string;
  /** Consecutive-failure counts keyed by the failed test id. */
  counts: Record<string, number>;
  /** Bounded recent sightings, newest last. */
  entries: GateDebtEntry[];
}

/** The typed `fix-debt` finding the sensor projects. */
export interface FixDebtFinding {
  readonly code: typeof FIX_DEBT_FINDING_CLASS;
  readonly failed_id: string;
  readonly runs: number;
  readonly route: typeof FIX_DEBT_ROUTE;
}

/** The bounded ledger size: the newest N ids survive, older ones are pruned. */
const MAX_LEDGER_IDS = 64;

/** `not ok <n> - <title>` — the TAP shape a test runner's failure fragment carries. */
const TAP_FAILED_LINE = /^not ok \d+ - .+$/u;

/** `(fail) <title> [<duration>]` — bun's test-runner failure line. */
const BUN_FAILED_ID = /^\(fail\)\s+(.+?)(?:\s+\[[^\]]*\])?$/u;

/** `✖ <title> (<duration>)` — node's spec-reporter failure line. */
const NODE_FAILED_ID = /^\u2716\s+(.+?)(?:\s+\([^)]*\))?$/u;

/**
 * The fingerprint of a failing fragment: the test id it names, or `null` when
 * the fragment names no id. Two reds are the same debt only when they name the
 * same id — "both red" is not identity. The gate's own failure fragments are
 * the runner's, not TAP: bun prints `(fail) <title> [<duration>]` and node's
 * spec reporter prints `✖ <title> (<duration>)`. Both reporter shapes
 * fingerprint to the bare test title so the same red is one debt across
 * runtimes; a TAP line keeps its own literal line as before.
 */
export function failFingerprint(fragment: unknown): string | null {
  const line = String(fragment ?? "").trim();
  if (line.length === 0) return null;
  if (TAP_FAILED_LINE.test(line)) return line;
  for (const shape of [BUN_FAILED_ID, NODE_FAILED_ID]) {
    const match = line.match(shape);
    if (match) return match[1].trim() || null;
  }
  return null;
}

/** The empty ledger (a missing or corrupt ledger is empty, never a debt). */
const emptyLedger = (): GateDebtLedger => ({ contract: GATE_DEBT_CONTRACT, counts: {}, entries: [] });

/** Read the ledger from `root`; missing or unreadable answers the empty ledger. */
export function readGateDebt(root: string): GateDebtLedger {
  try {
    const parsed = JSON.parse(fs.readFileSync(path.join(root, GATE_DEBT_PATH), "utf8")) as Partial<GateDebtLedger>;
    if (parsed?.contract !== GATE_DEBT_CONTRACT || typeof parsed.counts !== "object" || parsed.counts === null) return emptyLedger();
    const counts: Record<string, number> = {};
    for (const [id, value] of Object.entries(parsed.counts)) {
      if (typeof value === "number" && Number.isInteger(value) && value > 0) counts[id] = value;
    }
    return { contract: GATE_DEBT_CONTRACT, counts, entries: Array.isArray(parsed.entries) ? parsed.entries : [] };
  } catch {
    return emptyLedger();
  }
}

/** Write the ledger to `root` under the gitignored gate dir. */
function writeGateDebt(root: string, ledger: GateDebtLedger): void {
  const absolute = path.join(root, GATE_DEBT_PATH);
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  const ids = Object.keys(ledger.counts);
  const bounded: Record<string, number> = {};
  for (const id of ids.slice(-MAX_LEDGER_IDS)) bounded[id] = ledger.counts[id];
  const entries = ledger.entries.filter((entry) => entry.failed_id in bounded).slice(-MAX_LEDGER_IDS);
  fs.writeFileSync(absolute, `${JSON.stringify({ contract: GATE_DEBT_CONTRACT, counts: bounded, entries }, null, 2)}\n`);
}

/** The input of one `recordGateDebt` call. */
export interface RecordGateDebtInput {
  root: string;
  /** The failing test ids this run observed (fingerprints). */
  failed: string[];
  /** The run's instant (ISO-8601 UTC). */
  now: string;
}

/**
 * Fold one run's failed test ids into the ledger: each observed id increments
 * its consecutive count, and an id absent from this run's failures leaves the
 * ledger — a pass resets its streak, so a fixed red is no debt.
 */
export function recordGateDebt({ root, failed, now }: RecordGateDebtInput): GateDebtLedger {
  const previous = readGateDebt(root);
  const observed = new Set(failed.map(failFingerprint).filter((id): id is string => id !== null));
  const counts: Record<string, number> = {};
  for (const id of observed) counts[id] = (previous.counts[id] ?? 0) + 1;
  const entries: GateDebtEntry[] = [...observed].map((failed_id) => ({
    failed_id,
    count: counts[failed_id],
    last_seen: now,
  }));
  const ledger: GateDebtLedger = { contract: GATE_DEBT_CONTRACT, counts, entries };
  writeGateDebt(root, ledger);
  return ledger;
}

/** The `fix-debt` findings a ledger answers at N consecutive reds (default 3). */
export function standingRedFindings(ledger: GateDebtLedger, threshold: number = GATE_DEBT_DEFAULT_THRESHOLD): FixDebtFinding[] {
  const findings: FixDebtFinding[] = [];
  for (const [failed_id, runs] of Object.entries(ledger.counts)) {
    if (runs >= threshold) {
      findings.push({ code: FIX_DEBT_FINDING_CLASS, failed_id, runs, route: FIX_DEBT_ROUTE });
    }
  }
  return findings;
}
