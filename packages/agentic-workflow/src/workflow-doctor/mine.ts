/**
 * mine.ts — the ceremony-failure history miner (issue #703 S4/S14a).
 *
 * The corpora are the project's own durable record, and this module **joins**
 * them instead of re-parsing anything:
 *
 *   journal   `docs/LOGS.md` plus the pending fragments, read through
 *             `journal-corpus`'s `buildJournalCorpus`. Its correcting lines,
 *             refuted findings and per-unit session counts are the carrier this
 *             unit reads; the entry grammar, the fence handling and the
 *             `(unit, F<n>)` join all live there.
 *   unit docs every `docs/{features,fix}/*\/SPEC.md`, its `## Log` read through
 *             the shared `parseLog` (`log-kind@1`'s reader). A `G`/`E` line that
 *             records a non-zero exit is a gate/evidence event; an `R` line that
 *             carries a failing verdict is a review event; the per-unit `F` and
 *             `R` counts against the correction budget are the aggregate events.
 *
 * Two properties are the whole point:
 *
 *   * **it never decides.** A non-zero exit includes the red-first receipt a
 *     green unit is required to record, so the miner emits a candidate and the
 *     rubric (the skill's table, `bundle.ts`'s validation) is where an expected
 *     red exits the report. That separation is what keeps a 400-row corpus an
 *     eight-row lookup instead of a weighing.
 *   * **the anchor is real.** Every row carries a repository-relative
 *     `file:line` (or the carrier itself, for an aggregate) plus the redaction
 *     handle the bundle prints in place of it. The internal anchor never reaches
 *     the bundle.
 *
 * Read-only: it reads bytes, writes nothing, spawns nothing (the journal reader
 * is called with `resolveFold: () => null`, so no git).
 */

import fs from "node:fs";
import path from "node:path";

import { parseProvenance } from "../edit/Provenance.ts";

import { DEFAULT_RECURRENCE, LOG_REL, FRAGMENTS_REL, buildJournalCorpus } from "../journal-corpus/index.mjs";
import { parseLog } from "../runner/unit-doc-phases.ts";

import {
  DEFAULT_CYCLE_BUDGET,
  DEFAULT_FOLD_BUDGET,
  DoctorRefusal,
  MARKER_KINDS,
  MINE_CONTRACT,
} from "./vocabulary.ts";

/** The unit homes, in the order their rows are read. */
export const UNIT_HOMES = Object.freeze(["docs/fix", "docs/features"]);

/** A `## Log` line that records an exit code (`· exit 1 ·`). */
const EXIT = /\bexit\s+(\d+)\b/u;
/** An `R` line whose verdict is a failure — the `log-kind@1` receipt row. */
const FAILING_VERDICT = /\bREVIEW[- ]FAIL\b|\bverdict\s+FAIL\b|\bBLOCKED\b/u;

/** One mined row — the journal-corpus row plus the miner's own cells. */
export interface MineRow {
  kind: string;
  unit: string | null;
  token: string | null;
  handle: string;
  anchor: string | null;
  detail: string;
  /** Set by `buildMine` when the row joins the corpus by its own anchor. */
  provenance?: string;
  joined?: string | null;
  axis?: string | null;
  klass?: string | null;
  reason?: string | null;
  class?: string;
  [key: string]: unknown;
}

/** One unit doc the mine read. */
export interface MineUnit {
  path: string;
  unit: string;
  log: boolean;
  created_by: unknown;
}

/** One `## Log` line as `parseLog` spells it. */
interface LogLine {
  kind: string;
  token: string;
  body: string;
}

/** One unit doc the miner discovered. */
interface UnitDoc {
  unit: string;
  home: string;
  file: string;
  rel: string;
}

/** One journal corpus the miner was handed (or read). */
interface JournalCorpus {
  log?: { present?: boolean; entries?: number } | null;
  fragments?: { present?: boolean; files?: number } | null;
  rows: MineRow[];
  signals: { sessions: { unit: string; sessions: number }[] } & Record<string, unknown>;
}

/** The result of reading one unit doc's `## Log`. */
interface RowsOfUnitResult {
  rows: MineRow[];
  hasLog: boolean;
}

/** The options `buildMine` takes. */
export interface BuildMineOptions {
  foldBudget?: number;
  cycleBudget?: number;
  journal?: JournalCorpus;
}

/** The `workflow-doctor-mine@1` envelope. */
export interface MineReceipt {
  contract: string;
  root: string;
  carriers: {
    log: { path: string; present: boolean; entries: number };
    fragments: { path: string; present: boolean; files: number };
    units: MineUnit[];
  };
  budgets: { folds: number; cycles: number };
  kinds: string[];
  rows: MineRow[];
  groups: { kind: string; count: number; rows: string[] }[];
  totals: { rows: number; units: number };
  verdict: string;
}

/**
 * The line a log token sits on: the token's own bullet. This is an index over
 * lines the shared reader already parsed, not a second grammar — `parseLog`
 * supplies the token, and this finds the line it came from.
 *
 * @param text the unit doc text
 * @param token e.g. `G1`
 * @returns 1-based line number
 */
export function lineOfToken(text: string, token: string): number | null {
  const needle = `**${token}**`;
  const lines = String(text ?? "").split("\n");
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (!/^\s*[-*+]\s/u.test(line)) continue;
    if (line.includes(needle)) return index + 1;
  }
  return null;
}

/** Every unit doc under the two homes, in a stable order. */
function unitDocs(root: string): UnitDoc[] {
  const docs: UnitDoc[] = [];
  for (const home of UNIT_HOMES) {
    const dir = path.join(root, home);
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir).sort()) {
      if (name.startsWith("_")) continue;
      const file = path.join(dir, name, "SPEC.md");
      if (fs.existsSync(file)) docs.push({ unit: name, home, file, rel: `${home}/${name}/SPEC.md` });
    }
  }
  return docs;
}

/** The rows one unit doc contributes: line events, then the two aggregates. */
function rowsOfUnit(
  doc: UnitDoc,
  text: string,
  { foldBudget, cycleBudget }: { foldBudget: number; cycleBudget: number },
): RowsOfUnitResult {
  const { lines, present } = parseLog(text) as { lines: LogLine[]; present: boolean };
  if (!present) return { rows: [], hasLog: false };
  const rows: MineRow[] = [];
  let folded = 0;
  let cycles = 0;

  for (const line of lines) {
    if (line.kind === "F") folded += 1;
    if (line.kind === "R") cycles += 1;
    if (line.kind === "G" || line.kind === "E") {
      const exit = EXIT.exec(line.body);
      if (exit === null || Number(exit[1]) === 0) continue;
      const at = lineOfToken(text, line.token);
      rows.push({
        kind: line.kind === "G" ? "gate-red" : "evidence-red",
        unit: doc.unit,
        token: line.token,
        handle: `lg:${line.token}`,
        anchor: at === null ? doc.rel : `${doc.rel}:${at}`,
        detail: `exit ${exit[1]}`,
      });
      continue;
    }
    if (line.kind === "R" && FAILING_VERDICT.test(line.body)) {
      const at = lineOfToken(text, line.token);
      rows.push({
        kind: "review-fail",
        unit: doc.unit,
        token: line.token,
        handle: `lg:${line.token}`,
        anchor: at === null ? doc.rel : `${doc.rel}:${at}`,
        detail: "failing review verdict",
      });
    }
  }

  if (folded > foldBudget) {
    rows.push({
      kind: "fold-over-budget",
      unit: doc.unit,
      token: null,
      handle: `agg:fold×${folded}`,
      anchor: doc.rel,
      detail: `${folded} folded findings, budget ${foldBudget}`,
    });
  }
  if (cycles > cycleBudget) {
    rows.push({
      kind: "review-cycles-over-budget",
      unit: doc.unit,
      token: null,
      handle: `agg:cycle×${cycles}`,
      anchor: doc.rel,
      detail: `${cycles} review cycles, budget ${cycleBudget}`,
    });
  }
  return { rows, hasLog: true };
}

/** The rows the journal carrier contributes: corrections, refutations, rework. */
function rowsOfJournal(corpus: JournalCorpus): MineRow[] {
  const rows: MineRow[] = [];
  for (const row of corpus.rows) {
    rows.push({
      kind: row.kind === "refuted" ? "refuted-finding" : "correction",
      unit: row.unit ?? null,
      token: null,
      handle: row.kind === "refuted" ? "jn:refuted" : "jn:correction",
      anchor: row.provenance ?? null,
      detail: row.kind === "refuted" ? "a finding the record refutes" : "a correcting journal line",
    });
  }
  for (const signal of corpus.signals.sessions) {
    if (signal.sessions < DEFAULT_RECURRENCE) continue;
    rows.push({
      kind: "rework",
      unit: signal.unit,
      token: null,
      handle: `agg:rework×${signal.sessions}`,
      anchor: null,
      detail: `${signal.sessions} journal sessions on one unit`,
    });
  }
  return rows;
}

/** The render order: the published kind order, then unit, token and anchor. */
function orderRows(rows: MineRow[]): MineRow[] {
  const rank = new Map(MARKER_KINDS.map((kind, index) => [kind, index]));
  return rows.slice().sort((left, right) => {
    const kind = (rank.get(left.kind) ?? 0) - (rank.get(right.kind) ?? 0);
    if (kind !== 0) return kind;
    const unit = String(left.unit ?? "").localeCompare(String(right.unit ?? ""));
    if (unit !== 0) return unit;
    const token = String(left.token ?? "").localeCompare(String(right.token ?? ""));
    if (token !== 0) return token;
    return String(left.anchor ?? "").localeCompare(String(right.anchor ?? ""));
  });
}

/**
 * Build the mine receipt for one project.
 *
 * @param root the project root
 * @param options
 * @returns the `workflow-doctor-mine@1` envelope
 */
export function buildMine(root: string, options: BuildMineOptions = {}): MineReceipt {
  const projectDir = path.resolve(root);
  const foldBudget = Number.isInteger(options.foldBudget) ? (options.foldBudget as number) : DEFAULT_FOLD_BUDGET;
  const cycleBudget = Number.isInteger(options.cycleBudget) ? (options.cycleBudget as number) : DEFAULT_CYCLE_BUDGET;

  const corpus = options.journal ?? (buildJournalCorpus(projectDir) as unknown as JournalCorpus);
  const docs = unitDocs(projectDir);
  const units: MineUnit[] = [];
  const rows: MineRow[] = [...rowsOfJournal(corpus)];

  for (const doc of docs) {
    const text = fs.readFileSync(doc.file, "utf8");
    const result = rowsOfUnit(doc, text, { foldBudget, cycleBudget });
    // #747: the unit doc's thinking stamp decoded through the stamp's own
    // reader (`doc-provenance@1`), null when the doc carries no fence or the
    // fence carries no field — the explicit absence degrade, never a guess or
    // a parse failure.
    const createdBy = parseProvenance(text).value?.created_by ?? null;
    units.push({ path: doc.rel, unit: doc.unit, log: result.hasLog, created_by: createdBy });
    rows.push(...result.rows);
  }

  const logPresent = corpus.log?.present === true;
  const fragmentsPresent = corpus.fragments?.present === true;
  if (!logPresent && !fragmentsPresent && units.length === 0) {
    throw new DoctorRefusal(
      "insufficient-input",
      `no carrier to mine: ${LOG_REL}, ${FRAGMENTS_REL}/ and docs/{features,fix}/*/SPEC.md are all absent`,
    );
  }

  const ordered = orderRows(rows).map((row, index) => ({ id: `W${index + 1}`, ...row }));
  const groups = MARKER_KINDS.map((kind) => {
    const own = ordered.filter((row) => row.kind === kind);
    return { kind, count: own.length, rows: own.map((row) => row.id) };
  });

  return {
    contract: MINE_CONTRACT,
    root: projectDir,
    carriers: {
      log: { path: LOG_REL, present: logPresent, entries: corpus.log?.entries ?? 0 },
      fragments: { path: FRAGMENTS_REL, present: fragmentsPresent, files: corpus.fragments?.files ?? 0 },
      units,
    },
    budgets: { folds: foldBudget, cycles: cycleBudget },
    kinds: [...MARKER_KINDS],
    rows: ordered,
    groups,
    totals: {
      rows: ordered.length,
      units: new Set(ordered.map((row) => row.unit).filter(Boolean)).size,
    },
    verdict: ordered.length === 0 ? "clean" : `rows ${ordered.length}`,
  };
}

/** The fixed human block: header, carriers, one line per group, the verdict. */
export function renderMine(receipt: MineReceipt): string {
  const lines = [
    `WORKFLOW DOCTOR MINE — ${receipt.totals.rows} row(s) · ${receipt.totals.units} unit(s) · contract ${receipt.contract}`,
  ];
  const carriers = receipt.carriers;
  lines.push(
    `carriers: ${carriers.log.path} ${carriers.log.present ? `entries ${carriers.log.entries}` : "absent"}`
      + ` · ${carriers.fragments.path} ${carriers.fragments.present ? `files ${carriers.fragments.files}` : "absent"}`
      + ` · unit docs ${carriers.units.length} (${carriers.units.filter((unit) => unit.log).length} with a Log`
      + ` · ${carriers.units.filter((unit) => unit.created_by !== null).length} carrying created_by)`,
  );
  lines.push(`budgets: folds ${receipt.budgets.folds} · cycles ${receipt.budgets.cycles}`);
  for (const group of receipt.groups) {
    lines.push(`group — ${group.kind} · ${group.count} row(s)${group.rows.length === 0 ? "" : ` · ${group.rows.join(" ")}`}`);
  }
  lines.push(`verdict: ${receipt.verdict}`);
  return lines.join("\n");
}
