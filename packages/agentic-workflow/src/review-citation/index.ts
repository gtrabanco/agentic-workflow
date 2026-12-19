/**
 * review-citation — the gate-citation step (unit 972, slice 1 / #825).
 *
 * `review-change`'s two ceremony passes (`workflow-discipline`, `spec-drift`)
 * retire to a **citation step**: for each gate class the review reads the
 * current gate receipt (`gate-receipt@1`) and folds pass/blocker into the
 * synthesized table with the receipt's digest as evidence. A stale, missing or
 * invalid receipt produces a `re-run` finding — never a silent pass (AC2) — and
 * a class with no machine owner is declared `prose-only` with its owner instead
 * of being spun up as an LLM pass (AC1).
 *
 * **The gate inventory is the one owner of the class set.** A class is a row of
 * `docs/workflow/GATE_INVENTORY.md`'s `prose-gate-inventory@1` block, read
 * through that block's one parser (`parseInventory`): a `script`/`cli` carrier
 * cites the receipt, a `prose` carrier is the honest `prose-only` row and names
 * its own `rederive` home as the owner. This module keeps no second list
 * (`IR11`): the inventory row is the class, its carrier the evidence kind.
 *
 * The one freshness rule is the merge gate's own: `judgeGateReceipt` answers
 * "is this evidence still true?" and this module reads its judgment — it never
 * re-derives freshness, so the citation can never disagree with `audit-pr`
 * about a receipt.
 *
 * Exit contract (uniform with the ceremony CLI): 0 success (a citation report
 * is emitted, `pass` or `fail` — the `reruns` are the report), 1 usage or a
 * refused/unknown class, 2 ceremonial block.
 */

import fs from "node:fs";
import path from "node:path";
import { out, fail, onlyFlags, parseFlags } from "../runner/lib.ts";
import { judgeGateReceipt, GATE_RECEIPT_PATH } from "../gate-receipt/index.mjs";
import { parseInventory, INVENTORY_REL } from "../prose-gate-inventory/index.mjs";

/** The contract id of one citation report — one home, consumers import it. */
export const REVIEW_CITATION_CONTRACT = "review-citation@1";

/** The re-triage sweep report (unit 972, S3 / #825 AC3): the citation scope's
 *  classes each get a recorded disposition in `GATE_INVENTORY.md`'s
 *  `prose-gate-retriage@1` block, machine-checked against the inventory row's
 *  carrier. */
export const RETRIAGE_CONTRACT = "prose-gate-retriage@1";

/** The closed disposition vocabulary: a class is either answered by a machine
 *  owner (it cites the gate receipt) or declared honestly prose-only. */
export const RETRIAGE_DISPOSITIONS = Object.freeze(["machine-owner", "prose-only"]);

/** The closed row outcomes: a gate either answers for its class or it does not. */
export const REVIEW_CITATION_OUTCOMES = Object.freeze(["pass", "rerun"]);

/** Carriers whose class truth lives in the gate receipt; a `prose` carrier is
 *  the honest `prose-only` declaration and never consults a receipt. */
const RECEIPT_CARRIERS = new Set(["script", "cli"]);

/** The gate classes the retired `workflow-discipline` / `spec-drift` axes owned,
 *  as gate ids the inventory declares. This is the *scope* of the citation —
 *  which checks the two passes used to re-derive — not a second class taxonomy:
 *  each id resolves against the inventory row that owns its carrier and owner. */
export const REVIEW_CITATION_SCOPE = Object.freeze([
  "commit-format",
  "docs-language",
  "phase-lint-rules",
  "normalizer-order",
  "unit-doc-contract",
  "scaffold-parity",
  "red-first-ordering",
  "diff-guard-unit-size",
  "machine-ledger-commit",
  "test-obligation-tags",
  "test-justification",
  "one-findings-carrier",
  "unit-lineage",
  "gate-producer",
  "ask-dont-infer",
  "tests-never-weakened",
  "documentation-currency",
]);

const OUTCOME_ORDER: Readonly<Record<string, number>> = Object.freeze({ rerun: 0, pass: 1 });

/** One row of the inventory block — the columns this module reads. */
export interface InventoryRow {
  "gate-id": string;
  carrier: string;
  rederive: string;
  [column: string]: string | number;
}

/** The parsed `prose-gate-inventory@1` block (the shape `parseInventory` returns). */
export interface InventoryParse {
  rows: InventoryRow[];
  directives: Record<string, string>;
  errors: Array<{ gate: string; reason: string; detail: string }>;
}

/** The citation class of one inventory row. */
export interface CitationClass {
  gate_class: string;
  carrier: string;
  evidence: "gate-receipt" | "prose-only";
  owner?: string;
}

/** The receipt judgment a citation row reads (the `judgeGateReceipt` shape). */
export interface GateJudgement {
  status?: string;
  verdict?: string;
  consumed?: boolean;
  blockers?: string[];
  route?: string | null;
}

/** The judgment plus the receipt's manifest digest when one exists. */
export interface JudgedReceipt extends GateJudgement {
  digest?: string | null;
}

/** One class's citation row. */
export interface CitationRow {
  gate_class: string;
  evidence: string;
  outcome: string;
  fresh: string;
  digest: string | null;
  detail: string;
}

/** One re-run finding the report folds into the synthesized table. */
export interface CitationRerunFinding {
  gate_class: string;
  finding: string;
  axis: string;
  severity: string;
  impact: string;
  route: string;
  evidence: string;
  detail: string;
}

/** The unknown-class refusal a report returns instead of rows. */
export interface CitationRefusal {
  refused: "unknown-gate-class";
  unknown: string[];
  inventory: string[];
}

/** The citation report over one class set. */
export interface CitationReport {
  contract: string;
  verdict: "pass" | "fail";
  rows: CitationRow[];
  reruns: CitationRerunFinding[];
}

/** The `buildCitationReport` input. */
export interface BuildCitationInput {
  classes?: readonly CitationClass[];
  inventory?: readonly string[];
  judge?: (classRow: CitationClass) => Promise<JudgedReceipt> | JudgedReceipt;
}

/** One recorded re-triage disposition (`prose-gate-retriage@1` row). */
export interface RetriageRow {
  gate_class: string;
  disposition: string;
  owner: string;
  note: string;
}

/** One violation of the re-triage contract. */
export interface RetriageError {
  gate_class: string;
  reason: string;
  detail: string;
}

/** The re-triage sweep report (unit 972, S3 / #825 AC3). */
export interface RetriageReport {
  contract: string;
  verdict: "pass" | "fail";
  rows: RetriageRow[];
  errors: RetriageError[];
}

/** The `retriageReport` input. */
export interface RetriageInput {
  reportRows?: RetriageRow[];
}

/** The `main`/`cite` options. */
export interface ReviewCitationOptions {
  root?: string;
}

/**
 * The citation class of one inventory row: its evidence kind comes from the
 * row's own `carrier`, its owner from the row's `rederive` home when it stays
 * prose-only. Nothing is invented when the inventory answers.
 */
export function classOfRow(row: InventoryRow): CitationClass {
  return {
    gate_class: row["gate-id"],
    carrier: row.carrier,
    evidence: RECEIPT_CARRIERS.has(row.carrier) ? "gate-receipt" : "prose-only",
    ...(RECEIPT_CARRIERS.has(row.carrier) ? {} : { owner: row.rederive }),
  };
}

/**
 * One class's citation row. `judged` is the receipt judgment (`judgeGateReceipt`'s
 * shape plus the receipt's `manifest.digest` when one exists).
 */
export function citationRow(classRow: CitationClass, judged: JudgedReceipt): CitationRow {
  if (classRow.evidence === "prose-only") {
    return {
      gate_class: classRow.gate_class,
      evidence: classRow.evidence,
      outcome: "pass",
      fresh: "prose-only",
      digest: null,
      detail: `judgment declared prose-only — owner ${classRow.owner ?? "unstated"}`,
    };
  }
  const digest = judged.digest ?? null;
  const fresh = judged.status ?? "missing";
  const current = fresh === "current" && judged.consumed === true && judged.verdict === "pass";
  if (current) {
    return {
      gate_class: classRow.gate_class,
      evidence: classRow.evidence,
      outcome: "pass",
      fresh,
      digest,
      detail: "receipt current — the gate ran green at its manifest",
    };
  }
  // Every other path — missing, invalid, stale-manifest, a current receipt that
  // is not `pass`, or one the consumer refused — routes to a re-run finding.
  const blocked = (judged.blockers ?? []).join("; ") || `receipt is ${fresh}`;
  return {
    gate_class: classRow.gate_class,
    evidence: classRow.evidence,
    outcome: "rerun",
    fresh,
    digest,
    detail: `${blocked}${judged.route ? ` — ${judged.route}` : ""}`,
  };
}

/**
 * The citation report over one class set. `judge` is injected so a caller can
 * cite a receipt fixture without touching the project root; when absent the
 * real `judgeGateReceipt` answers at `root`, the one freshness rule the merge
 * gate reads.
 */
export async function buildCitationReport(input: BuildCitationInput): Promise<CitationReport | CitationRefusal> {
  const classes = input.classes ?? reviewCitationClasses(process.cwd());
  const inventory = input.inventory;
  if (Array.isArray(inventory)) {
    const unknown = classes
      .filter((entry) => !inventory.includes(entry.gate_class))
      .map((entry) => entry.gate_class);
    if (unknown.length > 0) return { refused: "unknown-gate-class", unknown, inventory: [...inventory] };
  }
  const judge = input.judge ?? (() => judgeGateReceipt());
  const rows: CitationRow[] = [];
  for (const entry of classes) {
    const judged = entry.evidence === "gate-receipt" ? await judge(entry) : {};
    rows.push(citationRow(entry, judged));
  }
  rows.sort((left, right) => {
    const order = (OUTCOME_ORDER[left.outcome] ?? 0) - (OUTCOME_ORDER[right.outcome] ?? 0);
    return order !== 0 ? order : left.gate_class.localeCompare(right.gate_class);
  });
  const reruns = rows.filter((row) => row.outcome === "rerun");
  return {
    contract: REVIEW_CITATION_CONTRACT,
    verdict: reruns.length === 0 ? "pass" : "fail",
    rows,
    reruns: reruns.map((row) => ({
      gate_class: row.gate_class,
      finding: "gate receipt needs re-run",
      axis: "workflow",
      severity: row.fresh === "current" && row.digest !== null ? "WARNING" : "BLOCKER",
      impact: "blocking",
      route: "re-run",
      evidence: row.digest ? `manifest ${row.digest}` : "no receipt digest",
      detail: row.detail,
    })),
  };
}

/** The inventory rows the citation scope resolves to, from the tree's own block. */
export function inventoryRows(root: string): InventoryRow[] {
  const text = fs.readFileSync(path.join(root, INVENTORY_REL), "utf8");
  return (parseInventory(text) as InventoryParse).rows;
}

/** The gate ids the repository's own inventory declares — the set a citation
 *  class resolves against, through the inventory's one parser. */
export function inventoryGateIds(root: string): string[] {
  return inventoryRows(root).map((row) => row["gate-id"]);
}

/**
 * The citation classes this repository declares: each id in the citation scope
 * resolved to its inventory row. An id the inventory does not carry is omitted
 * here and surfaces as the `unknown-gate-class` refusal at `main`, never a
 * silently invented class.
 */
export function reviewCitationClasses(root: string): CitationClass[] {
  const rows = new Map(inventoryRows(root).map((row) => [row["gate-id"], row]));
  return REVIEW_CITATION_SCOPE.filter((id) => rows.has(id)).map((id) => classOfRow(rows.get(id)!));
}

/**
 * The re-triage sweep report (unit 972, S3 / #825 AC3): the citation scope's
 * classes each get a recorded disposition, and the disposition is checked
 * against the inventory row's own carrier — a prose row cannot claim a machine
 * owner, and a class the sweep omits is refused rather than silently dropped.
 *
 * `input.reportRows` lets a fixture (or the CLI's report) supply the sweep's
 * rows; when absent the `prose-gate-retriage@1` block in `INVENTORY_REL` is
 * read through `parseRetriage`.
 */
export function retriageReport(root: string, input: RetriageInput = {}): RetriageReport {
  const rows = inventoryRows(root);
  const byId = new Map(rows.map((row) => [row["gate-id"], row]));
  const classes = REVIEW_CITATION_SCOPE.map((id) => classOfRow(byId.get(id)!));
  const reportRows = input.reportRows ?? parseRetriage(root);
  const reported = new Map(reportRows.map((row) => [row.gate_class, row]));
  const errors: RetriageError[] = [];

  for (const entry of classes) {
    const row = reported.get(entry.gate_class);
    if (row === undefined) {
      errors.push({
        gate_class: entry.gate_class,
        reason: "missing-disposition",
        detail: `${entry.gate_class} is in the citation scope and has no re-triage disposition`,
      });
      continue;
    }
    if (!(RETRIAGE_DISPOSITIONS as readonly string[]).includes(row.disposition)) {
      errors.push({
        gate_class: entry.gate_class,
        reason: "invalid-disposition",
        detail: `${row.disposition} is not one of ${RETRIAGE_DISPOSITIONS.join(" | ")}`,
      });
      continue;
    }
    const expected = entry.evidence === "gate-receipt" ? "machine-owner" : "prose-only";
    if (row.disposition !== expected) {
      errors.push({
        gate_class: entry.gate_class,
        reason: "disposition-mismatch",
        detail: `the inventory row carries ${entry.carrier} so the disposition is ${expected}, not ${row.disposition}`,
      });
    }
    if (typeof row.owner !== "string" || row.owner.length === 0) {
      errors.push({
        gate_class: entry.gate_class,
        reason: "missing-owner",
        detail: `${row.disposition} disposition needs the owner that answers for it`,
      });
    }
  }

  const scope = new Set(REVIEW_CITATION_SCOPE);
  for (const key of reported.keys()) {
    if (!scope.has(key)) {
      errors.push({ gate_class: key, reason: "out-of-scope", detail: `${key} is not in the citation scope` });
    }
  }

  errors.sort((left, right) => `${left.gate_class}${left.reason}`.localeCompare(`${right.gate_class}${right.reason}`));
  return {
    contract: RETRIAGE_CONTRACT,
    verdict: errors.length === 0 ? "pass" : "fail",
    rows: reportRows,
    errors,
  };
}

/** Parse the `prose-gate-retriage@1` fenced block out of `INVENTORY_REL`.
 *  The block's column order is closed and declared here (the grammar's one
 *  home); a malformed row is reported, never silently skipped. */
export function parseRetriage(root: string): RetriageRow[] {
  const text = fs.readFileSync(path.join(root, INVENTORY_REL), "utf8");
  const lines = text.split("\n");
  const start = lines.findIndex((line) => line.trim() === RETRIAGE_CONTRACT);
  if (start === -1) return [];
  const rows: RetriageRow[] = [];
  let headerSeen = false;
  for (let index = start + 1; index < lines.length; index += 1) {
    const trimmed = lines[index].trim();
    if (trimmed.startsWith("```")) break;
    if (trimmed === "" || trimmed.startsWith("#")) continue;
    const cells = trimmed.split("|").map((cell) => cell.trim());
    if (!headerSeen) {
      headerSeen = true;
      if (cells.join(" | ") !== RETRIAGE_COLUMNS.join(" | ")) return [];
      continue;
    }
    if (cells.length !== RETRIAGE_COLUMNS.length) continue;
    rows.push({
      gate_class: cells[0],
      disposition: cells[1],
      owner: cells[2],
      note: cells[3],
    });
  }
  return rows;
}

/** The closed column order of the `prose-gate-retriage@1` block. */
export const RETRIAGE_COLUMNS = Object.freeze(["gate_class", "disposition", "owner", "note"]);

/** The receipt's manifest digest, read from the on-disk receipt when one exists
 *  (`judgeGateReceipt` does not return it); `null` otherwise. */
export function readReceiptDigest(root: string): string | null {
  try {
    const document = JSON.parse(fs.readFileSync(path.join(root, GATE_RECEIPT_PATH), "utf8"));
    return typeof document?.manifest?.digest === "string" ? document.manifest.digest : null;
  } catch {
    return null;
  }
}

/**
 * The CLI surface over the repository's own gate receipt:
 * `review-citation --repo <dir> [--slug <unit>]`. A `missing` receipt is a
 * `re-run` finding, never a silent pass — the degradation the AC names.
 */
export async function main(argv: string[], { root = process.cwd() }: ReviewCitationOptions = {}): Promise<null> {
  const flags = parseFlags(argv ?? [], ["repo", "slug"], []);
  onlyFlags(flags, ["repo"]);
  const repoRoot = path.resolve(String(flags.repo ?? root));
  let classes: CitationClass[] = [];
  let inventory: string[] = [];
  try {
    inventory = inventoryGateIds(repoRoot);
    classes = reviewCitationClasses(repoRoot);
  } catch (error) {
    fail("inventory-unreadable", { path: INVENTORY_REL, detail: (error as Error | undefined)?.message ?? String(error) });
  }
  const report = await buildCitationReport({
    classes,
    inventory,
    judge: async () => {
      const judged = await judgeGateReceipt({ root: repoRoot });
      return { ...judged, digest: readReceiptDigest(repoRoot) };
    },
  });
  if ("refused" in report) {
    fail("unknown-gate-class", { classes: report.unknown, inventory: report.inventory });
  }
  out({ slug: flags.slug ?? null, ...report });
  return null;
}

/** The `ceremony review cite` handler: one op on the existing `review` object —
 *  no new ceremony object, no new top-level subcommand. */
export async function cite(argv: string[], { root = process.cwd() }: ReviewCitationOptions = {}): Promise<void> {
  await main(argv, { root });
}
