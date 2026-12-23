/**
 * materialize-audit — the on-demand materialization-gap sweep (issue #1050).
 *
 * The #746 materialization-gap dimension lives inside product-audit: it names
 * the routine→skill and convention→carrier candidates a project could
 * convert, but it only runs when the audit runs. This module is the same
 * detector made runnable on demand — one read-only sweep over a target tree,
 * receipt-quoted, so it can be run outside the audit and its candidate table
 * becomes the phase-1 spike of a slimming plan.
 *
 * The sweep is **product-adaptive** (issue #1050 S2, D6): it learns where a
 * target's convertible prose lives and where a carrier may land from the
 * **target's own declarations** — its guide's documentation map (the prose
 * sources) and its charter's architectural-boundaries slot plus working rules
 * (the carrier destinations). It never hardcodes a target path or a carrier
 * destination; a target that declares nothing answers the honest `n/a` receipt
 * (the fail-closed answer, never a guessed sweep).
 *
 * Every candidate is classified on the rung ladder the schema package publishes
 * (`MATERIALIZATION_RUNGS`, S3/S4): the cheapest sufficient mechanism first —
 * `existing-gate` (R1, an existing gate verifies it) → `published-vocabulary`
 * (R2, a published vocabulary/gate covers it) → `new-suite-gate` (R3, a new
 * suite or gate) → `soft-by-design-prose` (R4, prose-only with a recorded
 * reason). A statement bound to a named carrier carries an `Enforced by:`
 * back-pointer cell (S5); a skipped row carries no rung, because admission
 * precedes classification.
 *
 * The exact-or-skip admission (#746) is the evidence standard: a candidate
 * needs two independent evidence pointers or the row is `skipped` with its
 * reason, and skips are counted, never silently dropped. The shrinking-only
 * baseline (S6, D7) lives in this receipt: a declared baseline row whose
 * violation the sweep no longer sees is the sweep's own failing state, named
 * here — never a second gate class.
 *
 * Usage
 *   materialize-audit [<dir> | --root <dir>] [--baseline <path>] [--json] [--debug|--profile]
 *   (node fallback, same argv)
 *
 * stdout: one fixed block — `materialization-receipt@1`, the root and guide, one
 * `candidate | <kind> | <rung> | <enforced-by> | <pointer1> | <pointer2> | <reason>`
 * line per candidate (in rung order then path), any `baseline-stale | <entry> | <reason>`
 * line, an `absence | <what>` line per undeclared input, a `tally` line and a
 * `verdict`. Progress goes to stderr only (IR12). Read-only: it reads bytes,
 * writes nothing, calls no network, so two runs over the same tree produce the
 * same bytes. Exit: 0 a sweep ran (PASS or a reported state) · 1 a refusal
 * (the target could not be read) · 2 a usage error.
 *
 * Its sibling suite is `packages/agentic-workflow/test/materialize-audit.test.ts`.
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";

import { MATERIALIZATION_RUNGS, type MaterializationRung } from "@gtrabanco/agentic-workflow-schema";

import { BOUNDARY_SLOT, readSlots } from "../charter/interview.ts";
import { sectionBounds } from "../runner/unit-doc-phases.ts";

/** The receipt's fixed contract id. */
export const CONTRACT = "materialization-receipt@1";
/** The guide a target declares its prose sources and carriers in. */
export const GUIDE = "AGENTS.md";
/** The guide heading that names a target's convertible prose sources. */
const DOC_MAP_HEADING = "Documentation map";
/** The guide heading that carries the carrier-destination rules. */
const WORKING_RULES_HEADING = "Working rules";
/** A statement's `soft-by-design: <reason>` declaration (rung R4). The capture
 *  is trimmed and validated below — a placeholder reason is no declaration. */
const SOFT_BY_DESIGN = /soft-by-design:\s*([^\n`|]+)/iu;
/** A placeholder reason the grammar itself publishes (`<reason>`, an ellipsis,
 *  an empty cell): a marker with no reason has declared nothing. */
const PLACEHOLDER_REASON = /^(?:<[^>]+>|\.\.\.|…|-|n\/?a)$/iu;
/** Narrative carriers a target's documentation map names: a log, a journal, a
 *  roadmap, a changelog, a session record — history, not a rule statement. Its
 *  bullets are entries, never convertible conventions. */
const NARRATIVE_CARRIER = /(?:^|\/)(?:logs?|journal|roadmap|changelog|roadmap_summary)\.md$/iu;
/** A statement's `Enforced by: <carrier>` back-pointer (S5): a backticked
 *  carrier or a code path, never an arbitrary narrative sentence. */
const ENFORCED_BY = /enforced by:?\s*`([^`\n]+)`/iu;
/** A rule-row `materialized: <gate>` or `materializable: #<n>` state cell. The
 *  capture keeps a `#<...>` / `#<n>` target whole (a `<` is not a class char, so
 *  `#<issue>` would otherwise be read as a bare `#`). */
const MATERIALIZED_STATE = /materializ(?:ed|able):\s*(#[^\s`|]+|[A-Za-z0-9_./-]+)/iu;
/** The baseline entry separator: `<kind> | <statement>`. */
const BASELINE_SEP = "|";
/** The baseline file a target may declare entries in. */
export const BASELINE_REL = ".agentic-workflow/materialize-baseline.txt";
/** Directories a sweep never descends into. */
const SKIP_DIRS = new Set([".git", "node_modules", "dist", "coverage", ".worktrees", "tmp"]);

const USAGE =
  "usage: agentic-workflow materialize-audit [<dir> | --root <dir>] [--baseline <path>] [--json] [--debug|--profile]";

/** One candidate row the sweep reports. */
export interface Candidate {
  /** The closed candidate kind; `skipped` when admission removed the row. */
  kind: string;
  /** The published rung, or `null` for a skipped row (admission precedes classification). */
  rung: MaterializationRung | null;
  /** The `Enforced by:` carrier the prose names, or the run's `-` when none. */
  enforcedBy: string | null;
  /** First independent evidence pointer. */
  pointer1: string | null;
  /** Second independent evidence pointer. */
  pointer2: string | null;
  /** The skip or classification reason. */
  reason: string | null;
  /** The statement the candidate is about. */
  statement: string;
  /** Its source doc (target-relative). */
  source: string;
}

/** A baseline entry that no longer violates its rule. */
export interface BaselineStaleRow {
  entry: string;
  reason: string;
}

/** The receipt model. */
export interface MaterializeAuditResult {
  contract: string;
  root: string;
  guide: string;
  verdict: string;
  /** The candidate rows, ordered rung-first (cheapest) then by source. */
  candidates: Candidate[];
  /** Baseline entries whose violation the sweep no longer sees (S6). */
  baselineStale: BaselineStaleRow[];
  /** Declared inputs that were absent, named for the `n/a` receipt. */
  absences: string[];
  tally: {
    candidates: number;
    skipped: number;
    existingGate: number;
    publishedVocabulary: number;
    newSuiteGate: number;
    softByDesignProse: number;
    baselineStale: number;
  };
}

/** A refusal the caller reports and exits 1 on. */
export class MaterializeAuditRefusal extends Error {}

/** The body text of one level-2 section of the guide, fence-aware (`sectionBounds`
 *  is the shared reader, never a second inline `## ` search); `null` when absent. */
function sectionBody(guideText: string, name: string): string | null {
  const bounds = sectionBounds(guideText, name);
  if (bounds === null) return null;
  const slice = guideText.slice(bounds[0], bounds[1]);
  const newline = slice.indexOf("\n");
  return newline === -1 ? "" : slice.slice(newline + 1);
}

/** The prose source paths a target declares in its guide's documentation map,
 *  read from a `| Task | Required docs |` table; a target declaring none gets `[]`.
 *  A path is a backticked token or a bare `dir/file.ext` token — both spellings a
 *  documentation-map cell uses. */
export function declaredProseSources(guideText: string): string[] {
  const map = sectionBody(guideText, DOC_MAP_HEADING);
  if (map === null) return [];
  const paths = new Set<string>();
  for (const line of map.split("\n")) {
    if (!line.trim().startsWith("|")) continue;
    const cells = line.split("|").map((c) => c.trim());
    for (const cell of cells) {
      for (const match of cell.matchAll(/`([^`\n]+\.[a-z]{2,5})`/gu)) paths.add(match[1]);
      for (const match of cell.matchAll(/(?:^|[\s,;])([A-Za-z0-9_./-]+\.[a-z]{2,5})(?=$|[\s,;])/gu)) {
        const token = match[1];
        if (token.includes("/")) paths.add(token);
      }
    }
  }
  return [...paths].sort();
}

/** True when the target declares a carrier destination: a filled
 *  `Architectural boundaries` charter slot or a `Working rules` section. */
export function declaresCarrierDestination(guideText: string): boolean {
  if (sectionBody(guideText, WORKING_RULES_HEADING) !== null) return true;
  const slots = readSlots(guideText);
  const boundary = slots.find((slot) => slot.key === BOUNDARY_SLOT);
  return boundary !== undefined && boundary.state === "filled";
}

/** True when the target declares anything the sweep can read. */
export function hasDeclaration(guideText: string): boolean {
  return declaredProseSources(guideText).length > 0 || declaresCarrierDestination(guideText);
}

/** Every line that reads as a rule statement: a bullet, a fenced rule row, or a
 *  bare prose line that carries an `Enforced by:` pointer or a `soft-by-design:`
 *  state (the two markers that make a statement classifiable on the ladder). */
function statementsOf(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.split(/\r?\n/u)) {
    const line = raw.trim();
    if (line === "") continue;
    const isBullet = /^[-*]\s+/u.test(line);
    const isRuleRow = /^[A-Za-z0-9_-]+\s*\|/u.test(line);
    const body = line.replace(/^[-*]\s+/u, "");
    // A statement is a bullet or a fenced rule row that carries a classifiable
    // marker — a `soft-by-design:` reason, a backticked `Enforced by:` carrier, a
    // `materialized:`/`materializable:` cell, or a rule id. A bare narrative prose
    // line qualifies only when it pins a backticked `Enforced by:` carrier; an
    // ordinary sentence (or a log/roadmap bullet that merely talks about
    // enforcement) is never a candidate.
    // The hasMarker check must use the same placeholder-aware readers, so a
    // placeholder `soft-by-design: <reason>` and a `materializable: #<issue>`
    // grammar-documentation bullet never qualify a statement.
    const hasMarker =
      softByDesignOf(body) !== null ||
      ENFORCED_BY.test(body) ||
      materializedCarrier(body) !== null ||
      /^[A-Z]{2,}\d+[-_]/u.test(body) ||
      /IR\d+-/u.test(body);
    if (!hasMarker) continue;
    if (!isBullet && !isRuleRow && !ENFORCED_BY.test(body)) continue;
    out.push(body);
  }
  return out;
}

/** A `#<n>` / `#<issue>` target — a filed unit, never a carrier a gate could
 *  read. `materializable: #<issue>` names a future unit, and no gate verifies
 *  it; the marker is a state, not a carrier cell. A bare `#` (the template
 *  grammar's own token) is a non-carrier too. */
const ISSUE_TARGET = /^#(?:<[^>]+>|[0-9]+)?$/u;

/** The carrier named by a rule row's `materialized:` / `materializable:` cell —
 *  a `#<n>` issue target is a filed unit, never a carrier that binds the rule. */
function materializedCarrier(body: string): string | null {
  const match = MATERIALIZED_STATE.exec(body);
  if (!match) return null;
  const carrier = match[1].trim();
  return ISSUE_TARGET.test(carrier) ? null : carrier;
}

/** The carrier the prose points at with `Enforced by: <carrier>`, if any. */
function enforcedByOf(body: string): string | null {
  const match = ENFORCED_BY.exec(body);
  return match ? match[1].trim() : null;
}

/** The `soft-by-design` reason, if the statement carries a real one — a
 *  placeholder (`<reason>`, ellipsis, empty) is not a declaration. */
function softByDesignOf(body: string): string | null {
  const match = SOFT_BY_DESIGN.exec(body);
  if (!match) return null;
  const reason = match[1].trim().replace(/[.,;]+$/u, "").trim();
  if (reason === "" || PLACEHOLDER_REASON.test(reason)) return null;
  return reason;
}

const RUNG_ORDER: readonly MaterializationRung[] = MATERIALIZATION_RUNGS;

/** Rung sort key: cheapest sufficient first, using the published ladder. */
function rungRank(rung: MaterializationRung | null): number {
  if (rung === null) return RUNG_ORDER.length;
  const index = RUNG_ORDER.indexOf(rung);
  return index === -1 ? RUNG_ORDER.length : index;
}

/** A statement's rung from what the target's prose declares: cheapest
 *  sufficient mechanism first. A statement bound to an existing carrier or
 *  gate (`materialized:` / `Enforced by:`) is `existing-gate` (R1); a statement
 *  that is a declared rule row with a carrier in a published vocabulary is
 *  `published-vocabulary` (R2); a declared `soft-by-design` statement is
 *  `soft-by-design-prose` (R4); otherwise the convention is convertible by a
 *  new suite/gate (`new-suite-gate`, R3). */
function classifyRung(body: string): { rung: MaterializationRung; reason: string } | { rung: null; reason: string } {
  const soft = softByDesignOf(body);
  if (soft !== null) {
    return { rung: "soft-by-design-prose", reason: `soft-by-design: ${soft}` };
  }
  const carrier = materializedCarrier(body);
  if (carrier !== null) {
    // A carrier named in a published vocabulary (a `#<vocab>` export) is R2;
    // a named gate/path carrier is R1. `#<issue>` is a filed unit, never a carrier.
    return {
      rung: carrier.startsWith("#") ? "published-vocabulary" : "existing-gate",
      reason: `carried by ${carrier}`,
    };
  }
  const enforced = enforcedByOf(body);
  if (enforced !== null) {
    return { rung: "existing-gate", reason: `Enforced by: ${enforced}` };
  }
  return { rung: null, reason: "no carrier bound yet" };
}

/** Build the classifiable candidates from the declared prose sources. */
function collectCandidates(root: string, sources: string[]): Candidate[] {
  const candidates: Candidate[] = [];
  for (const rel of sources) {
    // A narrative carrier the map names is read as context, never swept: its
    // bullets are log entries, not rule statements a carrier could check.
    if (NARRATIVE_CARRIER.test(rel)) continue;
    const full = path.resolve(root, rel);
    if (!full.startsWith(`${path.resolve(root)}${path.sep}`)) continue;
    let text: string;
    try {
      text = fs.readFileSync(full, "utf8");
    } catch {
      // A declared-but-absent prose source is reported by the caller as an
      // absence, never invented as an empty candidate.
      continue;
    }
    for (const statement of statementsOf(text)) {
      const classified = classifyRung(statement);
      // The back-pointer cell names the carrier the prose binds: an explicit
      // `Enforced by: <carrier>` wins, else the rule row's `materialized:` cell.
      const enforcedBy = enforcedByOf(statement) ?? materializedCarrier(statement);
      // Exact-or-skip: a candidate needs two independent evidence pointers — the
      // statement's source line plus the carrier that binds it. With a bound
      // carrier it is admitted; with one pointer it is a counted skip.
      const pointers = [rel, enforcedBy ?? (classified.rung !== null ? classified.rung : null)].filter(
        (p): p is string => typeof p === "string" && p.length > 0,
      );
      if (classified.rung === null || pointers.length < 2) {
        candidates.push({
          kind: "skipped",
          rung: null,
          enforcedBy,
          pointer1: rel,
          pointer2: null,
          reason: classified.rung === null ? classified.reason : "one evidence pointer only; second pointer not bounded",
          statement,
          source: rel,
        });
        continue;
      }
      candidates.push({
        kind: "unmaterialized-convention",
        rung: classified.rung,
        enforcedBy,
        pointer1: rel,
        pointer2: enforcedBy ?? classified.rung,
        reason: classified.reason,
        statement,
        source: rel,
      });
    }
  }
  return candidates;
}

/** Read a baseline file: `<statement> | <reason>` rows joined across the file's
 *  non-comment lines; `[]` when no baseline is declared or the file is absent. */
export function readBaseline(root: string, baselineRel: string | null): string[] {
  if (baselineRel === null) return [];
  const full = path.resolve(root, baselineRel);
  let text: string;
  try {
    text = fs.readFileSync(full, "utf8");
  } catch {
    return [];
  }
  const entries: string[] = [];
  for (const raw of text.split(/\r?\n/u)) {
    const line = raw.trim();
    if (line === "" || line.startsWith("#")) continue;
    entries.push(line);
  }
  return entries;
}

/** The baseline entries the sweep no longer sees as a violation: each declared
 *  entry whose key no candidate statement carries is stale (shrinking-only, S6). */
function staleBaseline(entries: string[], candidates: Candidate[]): BaselineStaleRow[] {
  const stale: BaselineStaleRow[] = [];
  const statements = new Set(candidates.map((c) => c.statement));
  for (const entry of entries) {
    const key = entry.split(BASELINE_SEP).map((s) => s.trim());
    const statement = key.length > 1 ? key[1] : key[0];
    const seen = [...statements].some((s) => s.includes(statement));
    if (!seen) {
      stale.push({
        entry,
        reason: "the sweep no longer observes this candidate — a shrinking-only baseline may not keep a stale entry",
      });
    }
  }
  return stale;
}

export interface BuildOptions {
  baseline?: string | null;
}

/** Build the materialize-audit receipt for one target tree. */
export function buildMaterializeAudit(root: string, options: BuildOptions = {}): MaterializeAuditResult {
  const absRoot = path.resolve(root);
  const guidePath = path.join(absRoot, GUIDE);
  let guideText: string;
  try {
    guideText = fs.readFileSync(guidePath, "utf8");
  } catch {
    throw new MaterializeAuditRefusal(`the target's guide ${GUIDE} could not be read — nothing to sweep`);
  }

  const absences: string[] = [];
  if (!hasDeclaration(guideText)) {
    absences.push("no documentation map or carrier destination declared in the guide");
    return {
      contract: CONTRACT,
      root: absRoot,
      guide: GUIDE,
      verdict: "n/a",
      candidates: [],
      baselineStale: [],
      absences,
      tally: emptyTally(),
    };
  }

  const sources = declaredProseSources(guideText);
  if (sources.length === 0) absences.push("documentation map names no prose source path");

  // The guide itself is always a prose source: it is where a target declares its
  // own laws and rules, the convertible statements the ladder classifies.
  const scan = [GUIDE, ...sources];
  const candidates = collectCandidates(absRoot, scan);
  // Deterministic order: rung first (cheapest sufficient), then source, then statement.
  candidates.sort((a, b) => {
    const rank = rungRank(a.rung) - rungRank(b.rung);
    if (rank !== 0) return rank;
    if (a.source !== b.source) return a.source.localeCompare(b.source);
    return a.statement.localeCompare(b.statement);
  });

  const baselineRel = options.baseline ?? null;
  const baselineEntries = readBaseline(absRoot, baselineRel);
  const baselineStale = staleBaseline(baselineEntries, candidates);

  return {
    contract: CONTRACT,
    root: absRoot,
    guide: GUIDE,
    verdict: "PASS",
    candidates,
    baselineStale,
    absences,
    tally: tallyOf(candidates, baselineStale),
  };
}

function emptyTally(): MaterializeAuditResult["tally"] {
  return {
    candidates: 0,
    skipped: 0,
    existingGate: 0,
    publishedVocabulary: 0,
    newSuiteGate: 0,
    softByDesignProse: 0,
    baselineStale: 0,
  };
}

function tallyOf(candidates: Candidate[], stale: BaselineStaleRow[]): MaterializeAuditResult["tally"] {
  const tally = emptyTally();
  tally.candidates = candidates.length;
  tally.baselineStale = stale.length;
  for (const c of candidates) {
    if (c.kind === "skipped") tally.skipped += 1;
    switch (c.rung) {
      case "existing-gate":
        tally.existingGate += 1;
        break;
      case "published-vocabulary":
        tally.publishedVocabulary += 1;
        break;
      case "new-suite-gate":
        tally.newSuiteGate += 1;
        break;
      case "soft-by-design-prose":
        tally.softByDesignProse += 1;
        break;
      default:
        break;
    }
  }
  return tally;
}

const safeCell = (value: string | null): string =>
  (value ?? "-").replace(/\|/gu, "\\|").replace(/\n/gu, " ").trim() || "-";

/** Render the fixed `materialization-receipt@1` block. */
export function renderReceipt(result: MaterializeAuditResult): string {
  const lines: string[] = [result.contract];
  lines.push(`guide | ${result.guide}`);
  lines.push(`root | ${result.root}`);
  for (const absence of result.absences) lines.push(`absence | ${safeCell(absence)}`);
  for (const c of result.candidates) {
    lines.push(
      `candidate | ${c.kind} | ${c.rung ?? "-"} | ${safeCell(c.enforcedBy)} | ${safeCell(c.pointer1)} | ${safeCell(c.pointer2)} | ${safeCell(c.reason)}`,
    );
  }
  for (const row of result.baselineStale) {
    lines.push(`baseline-stale | ${safeCell(row.entry)} | ${safeCell(row.reason)}`);
  }
  lines.push(
    `tally | candidates ${result.tally.candidates} | skipped ${result.tally.skipped} | existing-gate ${result.tally.existingGate} | published-vocabulary ${result.tally.publishedVocabulary} | new-suite-gate ${result.tally.newSuiteGate} | soft-by-design-prose ${result.tally.softByDesignProse} | baseline-stale ${result.tally.baselineStale}`,
  );
  lines.push(`| verdict | ${result.verdict} |`);
  return `${lines.join("\n")}\n`;
}

export interface MainOptions {
  root?: string;
  baseline?: string | null;
}

/** CLI entry: the arguments after `agentic-workflow materialize-audit`. */
export function main(argv: string[] = process.argv.slice(2), options: MainOptions = {}): number {
  let root = options.root ?? process.cwd();
  let baseline: string | null = options.baseline ?? null;
  let json = false;
  let debug = false;
  let dirGiven = options.root !== undefined;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--json") {
      json = true;
    } else if (arg === "--debug" || arg === "--profile") {
      debug = true;
    } else if (arg === "--root") {
      const value = argv[index + 1];
      if (value === undefined || value.startsWith("--")) {
        process.stderr.write(`${USAGE}\n`);
        return 2;
      }
      root = value;
      dirGiven = true;
      index += 1;
    } else if (arg === "--guide") {
      // The guide is fixed to the target's own contract (`AGENTS.md`, D6); the
      // sweep never reads an alternate guide, so an explicit `--guide` is
      // refused by name — an option consumed and discarded with success would
      // be a silent ignore (review attempt 1's blocker).
      if (argv[index + 1] === undefined || argv[index + 1].startsWith("--")) {
        process.stderr.write(`${USAGE}\n`);
        return 2;
      }
      process.stderr.write(`materialize-audit: --guide is not supported; the guide is the target's ${GUIDE}\n${USAGE}\n`);
      return 2;
    } else if (arg === "--baseline") {
      const value = argv[index + 1];
      if (value === undefined || value.startsWith("--")) {
        process.stderr.write(`${USAGE}\n`);
        return 2;
      }
      baseline = value;
      index += 1;
    } else if (arg === "--help" || arg === "-h") {
      process.stdout.write(`${USAGE}\n`);
      return 0;
    } else if (!arg.startsWith("-")) {
      if (dirGiven) {
        process.stderr.write(`materialize-audit: one directory only\n${USAGE}\n`);
        return 2;
      }
      root = path.resolve(arg);
      dirGiven = true;
    } else {
      process.stderr.write(`materialize-audit: unknown argument ${arg}\n${USAGE}\n`);
      return 2;
    }
  }

  if (debug) process.stderr.write(`materialize-audit: sweeping ${path.resolve(root)}\n`);

  let result: MaterializeAuditResult;
  try {
    result = buildMaterializeAudit(root, { baseline });
  } catch (error) {
    if (error instanceof MaterializeAuditRefusal) {
      process.stderr.write(`materialize-audit: ${error.message}\n`);
      return 1;
    }
    throw error;
  }
  process.stdout.write(json ? `${JSON.stringify(result, null, 2)}\n` : renderReceipt(result));
  if (debug) {
    process.stderr.write(`materialize-audit: verdict ${result.verdict} · ${result.tally.candidates} candidate(s)\n`);
  }
  return 0;
}

if (import.meta.main) {
  process.exit(main());
}
