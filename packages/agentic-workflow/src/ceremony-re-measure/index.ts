/**
 * ceremony-re-measure — the ceremony re-measure report (issue #812 S1,
 * decision D1: a `runner` subcommand, recomputed per run).
 *
 * S1 asks for one owner-facing verdict candidate per ceremony piece (keep /
 * retune / drop) derived from the telemetry this repo already records, re-run
 * per model generation instead of the one-shot re-confirm the ceremony profile
 * shipped with. The report joins three stores that already exist:
 *
 *   telemetry rows   the session samples the sink writes — the `tier-cost@N`
 *                    ledger (`docs/workflow/TIER_COST.md`) when the project
 *                    carries one, else the per-session JSONL the live sink
 *                    writes (`telemetry readTelemetry`)
 *   gate receipts    `gate-receipt@1` documents the machine gate wrote
 *                    (`.agentic-workflow/gate/gate-receipt.json`)
 *   profile costs    the `ceremony-profile@1` block's per-piece declarations,
 *                    read from the guide's `## Project charter` section
 *
 * The report is **advisory only**: it emits candidates and decides nothing.
 * The owner decides each verdict and the ceremony profile records it as a
 * dated decision; a report that wrote a verdict would be inventing an owner.
 *
 * **Fail-closed.** A dimension the telemetry cannot measure is reported
 * `not-measured`, never guessed: a piece with no measured cost answer, a
 * project with no telemetry store and no receipts, and a guide the report
 * cannot read are each a named gap — never a silent zero that reads as
 * "nothing was spent".
 *
 * **Cadence keyed to the model-generation change** (the delta units' trigger,
 * not wall time): the report names the model generation it measured and the
 * generation the previous run recorded; a different generation is `due`.
 *
 * Usage
 *   ceremony-re-measure [--root <dir>] [--json]
 *   ceremony-re-measure --previous <file> [--root <dir>] [--json]
 *
 * stdout: the fixed `ceremony-re-measure —` block, or the `ceremony-re-measure@1`
 * envelope under `--json`. `--previous <file>` reads the previous run's envelope
 * (or JSON) to answer the cadence status; absent, the cadence answers `due`.
 * stderr: the refusal naming what it rejected (IR12). Read-only: writes nothing,
 * calls no network, holds no state between runs.
 *
 * exit: 0 a report was produced · 2 a usage error or a named gap (missing guide
 * root, missing `--previous` file, an unreadable flag value).
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { CEREMONY_PROFILE_PIECES, CEREMONY_PROFILE_CONTRACT_ID } from "@gtrabanco/agentic-workflow-schema";

import { readCeremonyProfile, charterSectionOf } from "../runner/ceremony-profile.ts";
import { readTelemetry, TelemetryRefusal } from "../telemetry/query.ts";
import type { TelemetrySample } from "../telemetry/query.ts";
import { GATE_RECEIPT_PATH } from "../gate-receipt/index.mjs";

/** The ceremony profile the report joins: declared state and per-piece adoption. */
export interface ReportProfile {
  declared: boolean;
  piece_adoption: Record<string, string | undefined>;
  review_passes: string[] | null;
  refusals: unknown[];
}

/** The telemetry read the report joins, or a named absence. */
export interface ReportTelemetry {
  source: unknown;
  rows: TelemetrySample[] | null;
  reason?: string;
  [key: string]: unknown;
}

/** The gate receipt slice the report joins. */
export interface ReportReceipt {
  verdict: string | null;
  duration_ms: number | null;
  checks: number;
  generated_at: string | null;
}

/** One piece row in the report. */
export interface PieceRow {
  piece: string;
  adoption: string | null;
  verdict: string;
  evidence: Record<string, unknown> | null;
}

/** The cadence block: model generation measured vs the previous run's. */
export interface CadenceBlock {
  kind: string;
  key: string | null;
  previous_key: string | null;
  status: string;
  models: { model: string; samples: number }[];
}

/** The report envelope. */
export interface ReMeasureAnswer {
  contract: string;
  advisory_only: boolean;
  measured: boolean;
  source: { telemetry: unknown; receipt: { verdict: string | null; checks: number } | null };
  profile: { contract: string; declared: boolean; refusals: unknown[] };
  cadence: CadenceBlock;
  pieces: PieceRow[];
}

/** The options `run` accepts (`root`, the previous run's envelope). */
export interface ReMeasureInput {
  root?: string;
  previous?: Record<string, any> | null;
}

/** The options `main` accepts (the dispatcher passes `cwd`). */
export interface ReMeasureMainOptions {
  cwd?: string;
}

/** The report's contract id, one generation. */
export const CONTRACT = "ceremony-re-measure@1";

/** The three verdict candidates a measured piece may answer. */
export const VERDICT_CANDIDATES = Object.freeze(["keep", "retune", "drop"]);

/** The honest answer for a piece the telemetry cannot measure. */
export const NOT_MEASURED = "not-measured";

/** The cadence's own key — the model generation it measured. */
export const CADENCE_KIND = "model-generation";

const GUIDE_REL = "AGENTS.md";
const USAGE = `usage: agentic-workflow ceremony-re-measure [--root <dir>] [--previous <file>] [--json]

  Print the ceremony re-measure report: one verdict candidate per ceremony
  piece (${CEREMONY_PROFILE_PIECES.join(", ")}), joining the telemetry rows, the
  gate receipt and the declared ceremony profile. Advisory only.

--root <dir>      the project to read (default: cwd)
--previous <file> the previous run's envelope, to answer the cadence status
--json            print the ceremony-re-measure@1 envelope
`;

/** A refusal: a closed code, a message naming what was rejected, exit 2. */
export class ReMeasureRefusal extends Error {
  code: string;
  constructor(code: string, detail: string) {
    super(detail);
    this.name = "ReMeasureRefusal";
    this.code = code;
  }
}

/**
 * Read the guide's declared ceremony profile from `AGENTS.md`.
 *
 * A missing guide is refused by name — the report never guesses a profile. An
 * absent `ceremony-profile@1` block reads as `declared: false` (no profile
 * declared: the full-ceremony adopter, the `doc-provenance` S5 degradation);
 * a present-but-wrong block keeps its typed refusals.
 */
function readProfile(root: string): ReportProfile {
  const guideFile = path.join(root, GUIDE_REL);
  if (!fs.existsSync(guideFile)) {
    throw new ReMeasureRefusal("no-guide", `no guide at ${path.join(root, GUIDE_REL)} — the ceremony profile lives in its project charter`);
  }
  const text = fs.readFileSync(guideFile, "utf8");
  const section = charterSectionOf(text);
  const raw = section === null || section === "" ? text : section;
  const read = readCeremonyProfile(raw);
  if (read === null) return { declared: false, piece_adoption: {}, review_passes: null, refusals: [] };
  if (read.ok === false) {
    return { declared: true, piece_adoption: {}, review_passes: null, refusals: read.refusals ?? [] };
  }
  return {
    declared: true,
    piece_adoption: { ...read.profile.adoption },
    review_passes: read.profile.reviewPasses ?? null,
    refusals: [],
  };
}

/** Read the telemetry rows the report joins, or a named absence. */
function readRows(root: string): ReportTelemetry {
  try {
    const read = readTelemetry({ root });
    return { source: read.source, rows: read.samples };
  } catch (error) {
    if (error instanceof TelemetryRefusal) return { source: null, rows: null, reason: (error as TelemetryRefusal & { code?: string }).code };
    throw error;
  }
}

/** Read the machine gate receipt if one exists — the second store the report joins. */
function readReceipt(root: string): ReportReceipt | null {
  const file = path.join(root, GATE_RECEIPT_PATH);
  if (!fs.existsSync(file)) return null;
  try {
    const document: any = JSON.parse(fs.readFileSync(file, "utf8"));
    return {
      verdict: typeof document?.verdict === "string" ? document.verdict : null,
      duration_ms: typeof document?.gate?.duration_ms === "number" ? document.gate.duration_ms : null,
      checks: Array.isArray(document?.checks) ? document.checks.length : 0,
      generated_at: typeof document?.provenance?.generated_at === "string" ? document.provenance.generated_at : null,
    };
  } catch {
    return { verdict: "invalid", duration_ms: null, checks: 0, generated_at: null };
  }
}

/** The model generation the rows measured: the distinct models, dominant first. */
function measuredModels(rows: readonly TelemetrySample[]): [string, number][] {
  const tally = new Map<string, number>();
  for (const row of rows) {
    if (typeof row.model !== "string" || row.model === "") continue;
    tally.set(row.model, (tally.get(row.model) ?? 0) + 1);
  }
  return [...tally.entries()].sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]));
}

/** Whether a piece's cost the telemetry can measure: the rows carry a measured value. */
function measuredTokens(rows: readonly TelemetrySample[], predicate: (row: TelemetrySample) => boolean): { tokens: number; samples: number } | null {
  let sum = 0;
  let seen = 0;
  for (const row of rows) {
    if (!predicate(row)) continue;
    const tokens = row.tokens;
    if (tokens === null || tokens === undefined) continue;
    sum += tokens as number;
    seen += 1;
  }
  return seen === 0 ? null : { tokens: sum, samples: seen };
}

/**
 * The per-piece table: one cell per published ceremony piece — a candidate
 * when the telemetry measures the piece, `not-measured` when it cannot.
 *
 * `docs-step` and `review-passes` answer from the telemetry rows' own phase
 * labels (`docs`/`review` mapped to the piece) and the receipt's check count;
 * `test-policy` and `publish-gate` answer from the receipt's duration; `captures`
 * always answers `not-measured` — no session sample carries a capture fact.
 */
function pieceTable(profile: ReportProfile, rows: readonly TelemetrySample[] | null, receipt: ReportReceipt | null): PieceRow[] {
  const measured = rows !== null && rows.length > 0;
  const pieces: PieceRow[] = [];
  for (const piece of CEREMONY_PROFILE_PIECES) {
    const adoption = profile.piece_adoption?.[piece] ?? null;
    let verdict = NOT_MEASURED;
    let evidence: Record<string, unknown> | null = null;
    if (measured) {
      // A piece with a telemetry answer, when the rows carry one for it.
      const predicate: ((row: TelemetrySample) => boolean) | null = piece === "docs-step"
        ? (row) => typeof row.phase === "string" && row.phase === "log-session"
        : piece === "review-passes"
          ? (row) => typeof row.phase === "string" && (row.phase === "review-change" || row.phase === "audit-pr")
          : null;
      const answer = predicate === null ? null : measuredTokens(rows, predicate);
      if (answer !== null) {
        evidence = { tokens: answer.tokens, samples: answer.samples };
        verdict = "keep";
      }
    }
    if (verdict === NOT_MEASURED && receipt !== null && (piece === "test-policy" || piece === "publish-gate")) {
      if (receipt.duration_ms !== null) {
        evidence = { duration_ms: receipt.duration_ms, checks: receipt.checks };
        verdict = "keep";
      }
    }
    pieces.push({ piece, adoption, verdict, evidence });
  }
  return pieces;
}

/** The cadence block: model generation measured vs the previous run's, or due. */
function cadenceBlock(rows: readonly TelemetrySample[] | null, previous: Record<string, any> | null): CadenceBlock {
  const models = rows === null ? [] : measuredModels(rows);
  const key = models.length > 0 ? models[0][0] : null;
  const previousKey = previous?.cadence?.key ?? null;
  const status = previousKey === null || key === null ? "due" : previousKey === key ? "current" : "due";
  return { kind: CADENCE_KIND, key, previous_key: previousKey, status, models: models.map(([model, count]) => ({ model, samples: count })) };
}

/**
 * Build the report for one project root.
 *
 */
export function run({ root = process.cwd(), previous = null }: ReMeasureInput = {}): ReMeasureAnswer {
  const project = path.resolve(root);
  const profile = readProfile(project);
  const telemetry = readRows(project);
  const receipt = readReceipt(project);

  if (telemetry.rows === null && receipt === null) {
    throw new ReMeasureRefusal(
      "no-source",
      `no telemetry store and no gate receipt under ${project} — nothing the report can measure (telemetry: ${telemetry.reason})`,
    );
  }

  const measured = telemetry.rows !== null && telemetry.rows.length > 0;
  const pieces = pieceTable(profile, telemetry.rows, receipt);
  return {
    contract: CONTRACT,
    advisory_only: true,
    measured,
    source: {
      telemetry: telemetry.source,
      receipt: receipt === null ? null : { verdict: receipt.verdict, checks: receipt.checks },
    },
    profile: { contract: CEREMONY_PROFILE_CONTRACT_ID, declared: profile.declared, refusals: profile.refusals },
    cadence: cadenceBlock(telemetry.rows, previous),
    pieces,
  };
}

/** The fixed, byte-stable report block. */
export function report(answer: ReMeasureAnswer): string {
  const lines = [`ceremony-re-measure — ${answer.pieces.length} piece(s) · ${answer.cadence.key ?? "no model measured"} · cadence ${answer.cadence.status}`];
  for (const piece of answer.pieces) {
    const adoption = piece.adoption === null ? "undeclared" : piece.adoption;
    lines.push(`ceremony-re-measure piece — ${piece.piece} · ${adoption} · ${piece.verdict}`);
  }
  lines.push(`advisory: only — the owner decides each verdict`);
  return lines.join("\n");
}

const usage = (message: string): never => {
  process.stderr.write(`ceremony-re-measure: ${message}\n${USAGE}`);
  process.exit(2);
};

/** Read the previous run's envelope from `--previous <file>`, or null. */
function readPrevious(file: string): any {
  if (!fs.existsSync(file)) throw new ReMeasureRefusal("no-previous", `--previous names a file that does not exist: ${file}`);
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    throw new ReMeasureRefusal("bad-previous", `--previous is not valid JSON: ${file}`);
  }
}

export function main(argv: readonly string[] = process.argv.slice(2), options: ReMeasureMainOptions = {}): number {
  let root = path.resolve(options.cwd ?? process.cwd());
  let previousFile: string | null = null;
  let json = false;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--json") json = true;
    else if (arg === "--help" || arg === "-h") {
      process.stdout.write(USAGE);
      return 0;
    } else if (arg === "--root") {
      const value = argv[index + 1];
      if (value === undefined) usage("--root needs a directory");
      root = path.resolve(value);
      index += 1;
    } else if (arg === "--previous") {
      const value = argv[index + 1];
      if (value === undefined) usage("--previous needs a file");
      previousFile = path.resolve(value);
      index += 1;
    } else usage(`unknown argument ${arg}`);
  }

  try {
    const previous = previousFile === null ? null : readPrevious(previousFile);
    const answer = run({ root, previous });
    process.stdout.write(json ? `${JSON.stringify(answer, null, 2)}\n` : `${report(answer)}\n`);
    return 0;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    const code = error instanceof ReMeasureRefusal ? (error as ReMeasureRefusal).code : "internal";
    process.stderr.write(`CEREMONY RE-MEASURE REFUSAL — ${detail}\n`);
    process.stdout.write(`${JSON.stringify({ contract: CONTRACT, error: code, detail })}\n`);
    return 2;
  }
}

export { USAGE };

// Run only as a program: the suite and the bin import this module.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)) ?? 0);
}
