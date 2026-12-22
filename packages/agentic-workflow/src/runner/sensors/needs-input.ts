#!/usr/bin/env node
/**
 * needs-input.ts — the deterministic needs-input dispatcher.
 *
 * One writer/verifier split: the unit folder's `decisions.md` owns the ledger
 * (the append-only `open-questions@1` grammar the template agent guide
 * publishes), and this script only *reads* it. Given a unit folder it prints
 * the open questions that block the next step, each with the evidence behind
 * it — the search receipt, the researched options, the route back to the stage
 * that owns the fact — plus the typed continuation. It never asks, never
 * infers, and never writes.
 *
 * Usage
 *   agentic-workflow needs-input <unit-dir> [--workspace <dir>] [--json]
 *
 * stdout: the fixed `open-questions@1` block (grammar owned by
 * `skills/orchestration-envelope/references/TURN_CONTRACT.md`), or — when the
 * artifact is missing or malformed — the `NEEDS-INPUT FAIL` block naming the
 * reason and where it was found.
 * exit: 0 only for a well-formed artifact (pending questions or none);
 *       1 fail-closed on a missing/malformed artifact; 2 usage error.
 *
 * The third route (issue #644 S3) is the only one this script *verifies*: a
 * question routed `init-workspace:<class>` claims that no document in the
 * workspace owns its fact, and the claim is read against the substrate census
 * (`./substrate.ts`) instead of trusted — an owned surface refuses the claim
 * (`substrate-present`), so the scaffold route cannot become a way around an
 * owner that exists. `--workspace` re-points the census; without it the
 * workspace is the nearest ancestor carrying a guide or a git directory.
 *
 * The continuation is the schema's existing `no-decision-available`
 * (`packages/agentic-workflow-schema/src/continuation.ts`), emitted when
 * `decisionAvailable === false` — which is exactly what an open question is —
 * so this script needs no schema change and no envelope field.
 *
 * Fail-closed reason codes: `missing-unit-doc`, `malformed-ledger-header`,
 * `malformed-entry`, `missing-search-receipt`, `missing-options`,
 * `unknown-route`, `unknown-question`, `invalid-authority`, `duplicate-id`,
 * `substrate-present`, `missing-workspace`, `malformed-workspace`.
 *
 * Read-only, dependency-free, and block-aware: a fenced example inside
 * `decisions.md` is quoted text, never an entry, and so is every other
 * published block the file holds side by side — this grammar owns its own
 * span, from its `open-questions@1` marker to the next published block.
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";

import { DECISION_SCOPES, NEEDS_INPUT_ROUTES, SUBSTRATE_CLASSES } from "@gtrabanco/agentic-workflow-schema";

import { census, discoverWorkspace, stateOf } from "./substrate.ts";

/** A ledger entry as parsed from one row; fields widen as the row type dictates. */
export interface LedgerEntry {
  id: string;
  date: string;
  type: string;
  question: string;
  blocks: string;
  searchReceipt: string;
  options: string | string[];
  route: string;
  closes?: string;
  authority?: string;
  receipt?: string;
  chosen?: string;
  discarded?: string;
  scope?: string | null;
  routeKind?: string;
  substrateClass?: string | null;
  where?: string;
  [key: string]: unknown;
}

/** One row split on unescaped pipes. */
export interface SplitRow {
  cells: string[];
  escapeLost: boolean;
}

/** The parse outcome: entries or a named refusal. */
export type LedgerParse = { ok: true; entries: LedgerEntry[] } | { ok: false; reason: string; where: string };

/** The route cell read: a published route, optionally a substrate class. */
export type RouteParse = { ok: true; kind: string; klass: string | null } | { ok: false };

/** The pending set after decisions close questions. */
export type PendingResult = { ok: true; pending: LedgerEntry[] } | { ok: false; reason: string; where: string };

/** One printed question row. */
export interface OpenQuestionRow {
  id: string;
  date: string;
  question: string;
  blocks: string;
  search_receipt: string;
  options: string[];
  route: string;
}

/** The machine result for a unit folder, or its named failure. */
export interface NeedsInputResult {
  ok: true;
  block: string;
  unit: string;
  open_questions: OpenQuestionRow[];
  routes: string[];
  continuation: string;
  decision: string;
}

/** The fail-closed result; the preflight receipt also names what it is owed. */
export interface NeedsInputFailure {
  ok: false;
  unit: string;
  reason: string;
  where: string;
  owed?: string[];
}

export type ClassifyResult = { ok: true; entry: LedgerEntry } | { ok: false; reason: string; where: string };

/** Contract identifier for the printed block. */
export const BLOCK_ID = "open-questions@1";
/** The envelope's stop code an open question carries. */
export const CONTINUATION = "no-decision-available";
/** The column that carries the pending question's options, split on ` | `. */
export const OPTIONS_SEPARATOR = /\s+\|\s+/;
/** Fewest cells any entry may split into: `id, date, type, question, blocks, options, route`. */
export const MIN_CELLS = 7;
/** Joiner for cells that re-join into the `options` column. */
const OPTIONS_JOIN = " | ";
/**
 * Markers of the other typed blocks the template agent guide publishes in the
 * same `decisions.md` (path-protection records, planning ledgers, the
 * `Decide for me` records). This grammar stops at any of them, fenced or not;
 * an entry row closes the sibling span again, so a block never swallows the
 * ledger line that follows it.
 */
export const SIBLING_BLOCK_MARKERS = Object.freeze([
  /^([a-z][a-z0-9-]*@\d+|#{1,6} .+)$/i,
]);
/** The ledger header line, verbatim. */
export const LEDGER_HEADER = "open-questions@1";
/** Column header the ledger carries under its contract id. */
export const LEDGER_COLUMNS = [
  "id", "date", "type", "question", "blocks", "search-receipt", "options", "route",
];
/** The stages that own a fact and may therefore receive it back (schema owner). */
export const ROUTES = NEEDS_INPUT_ROUTES;
/**
 * The one route whose claim this script verifies: a substrate gap is routed at
 * the scaffolder **and qualified with the class it claims**, so the claim is
 * checkable against the workspace's census. A bare `init-workspace` names no
 * class, so nothing could verify it and it fails closed as `unknown-route`.
 */
export const SUBSTRATE_ROUTE = "init-workspace";
/** Separator between a substrate route and its claimed class. */
export const ROUTE_QUALIFIER = ":";
/** The only authority that may close an open question. */
export const AUTHORITY = "human-owner";
/**
 * The prerequisite sequence the ask stage must not be reachable without (issue
 * #1002 S1): a question is only an answer once the unit carries its provenance
 * trail, its researched options and its ledger. The preflight below reads those
 * three from the unit folder before any block renders, so a degenerate pass
 * gets a typed receipt naming what it owes instead of an empty `0 questions`
 * answer that looks like nothing to ask.
 */
/** The preflight's typed refusal reason. */
export const PREREQUISITE_MISSING = "prerequisite-missing";
/**
 * What this script needs on disk before a run can succeed, declared so the
 * promise-coherence guard can check that every surface instructing the
 * invocation also names the artefact it requires (fix #258 F45/F53: a
 * Turn-contract box ran `<unit-dir>` against a target that has no unit folder,
 * reproducing `missing-unit-doc`). Declared here, never inferred by a reader.
 */
export const PREREQUISITES = Object.freeze([
  Object.freeze({
    script: "needs-input.mjs",
    placeholder: "<unit-dir>",
    artefacts: Object.freeze(["SPEC.md"]),
    reason: "missing-unit-doc",
  }),
]);

/** Ledger paths this script reads, in order, relative to the unit folder. */
const UNIT_DOC = "SPEC.md";
const LEDGER = "decisions.md";
/** Longest cell echoed before truncation; keeps a pasted block readable. */
export const CELL_MAX = 400;

const FENCE_OPEN = /^(`{3,}|~{3,})/;
const FENCE_CLOSE = /^(`{3,}|~{3,})$/;

/**
 * Split a ledger row into its cells on unescaped `|` only.
 *
 * A backslash before a pipe yields a literal pipe (a regex, a table cell)
 * with the escape removed; a backslash before any other character passes
 * through verbatim, so a receipt quoting `\d+` or `\s` never shifts its
 * columns. A trailing lone backslash is reported instead of silently
 * swallowed, so a malformed row never shifts its columns unnoticed.
 *
 * @param {string} line
 * @returns {{ cells: string[], escapeLost: boolean }}
 */
export function splitRow(line: string): SplitRow {
  const cells: string[] = [];
  let cell = "";
  let escapeLost = false;
  let escaping = false;
  for (const char of line) {
    if (escaping) {
      if (char === "|") {
        cell += char; // `\|` → literal pipe, escape removed
      } else {
        cell += `\\${char}`; // any other escape passes through verbatim
      }
      escaping = false;
      continue;
    }
    if (char === "\\") {
      escaping = true;
      continue;
    }
    if (char === "|") {
      cells.push(cell.trim());
      cell = "";
      continue;
    }
    cell += char;
  }
  if (escaping) escapeLost = true;
  cells.push(cell.trim());
  return { cells, escapeLost };
}

/**
 * Whether a line opens one of this grammar's entry rows: an id cell, a date
 * cell and a `type` cell of `open-question` or `decision`.
 *
 * @param {string} line
 */
function looksLikeEntry(line: string): boolean {
  const { cells } = splitRow(line);
  return cells.length >= 3 && /^\d{4}-\d{2}-\d{2}$/.test(cells[1])
    && (cells[2] === "open-question" || cells[2] === "decision");
}

/**
 * Parse `decisions.md` into typed entries.
 *
 * The file owns several typed blocks side by side. This grammar reads its own
 * span — the `open-questions@1` marker, its column row, its entries — and
 * skips every other block wholesale: fenced examples, the other published
 * typed blocks, and headings, each running until the next block marker.
 *
 * @param {string} text
 * @returns {{ ok: true, entries: Array<Record<string, unknown>> }
 *          | { ok: false, reason: string, where: string }}
 */
export function parseLedger(text: string): LedgerParse {
  let fence: { char: string; length: number } | null = null;
  let seenHeader = false;
  let seenColumns = false;
  let skippingSibling = false;
  let lineNo = 0;
  const entries: LedgerEntry[] = [];

  for (const raw of text.split("\n")) {
    lineNo += 1;
    const trimmed = raw.trim();
    const where = `${LEDGER}:${lineNo}`;

    if (fence) {
      const match = FENCE_CLOSE.exec(trimmed);
      if (match && match[1][0] === fence.char && match[1].length >= fence.length) fence = null;
      continue;
    }
    const opened = FENCE_OPEN.exec(trimmed);
    if (opened) {
      skippingSibling = false;
      fence = { char: opened[1][0], length: opened[1].length };
      continue;
    }
    if (trimmed === "") continue;

    // A sibling block owns its span: skip it until the next block marker, so a
    // published `path-protection-records@1`, planning table or `Decide for me`
    // record can never be mistaken for one of this grammar's entries.
    if (trimmed === LEDGER_HEADER) {
      skippingSibling = false;
      if (!seenHeader) {
        seenHeader = true;
        continue;
      }
      if (seenColumns) return { ok: false, reason: "duplicate-id", where };
      continue;
    }
    if (SIBLING_BLOCK_MARKERS.some((marker) => marker.test(trimmed))) {
      skippingSibling = true;
      continue;
    }
    // An entry row ends a sibling span: only the published block shapes are
    // skipped, never the ledger line a previous block happens to precede.
    if (skippingSibling && !looksLikeEntry(trimmed)) continue;
    skippingSibling = false;
    if (!seenHeader) return { ok: false, reason: "malformed-ledger-header", where: `${LEDGER}:1` };
    if (!seenColumns) {
      const { cells } = splitRow(trimmed);
      const normalized = cells.map((cell) => cell.toLowerCase().replace(/[\s-]+/g, "-"));
      if (normalized.join("|") !== LEDGER_COLUMNS.join("|")) {
        return { ok: false, reason: "malformed-ledger-header", where };
      }
      seenColumns = true;
      continue;
    }

    const { cells, escapeLost } = splitRow(trimmed);
    if (escapeLost) return { ok: false, reason: "malformed-entry", where };
    const type = cells[2];
    if (type === "decision") {
      // A `decision` row reads the shared columns per type — the layout the
      // template agent guide publishes: `question` carries the id it closes,
      // `blocks` the authority, `search-receipt` where the human's answer is
      // recorded, `options` what was chosen, and everything from `route` on
      // what was discarded (a stray separator cannot lose the tail).
      if (cells.length < 8) return { ok: false, reason: "malformed-entry", where };
      // The tail is `discarded`, optionally followed by the decision's `scope`
      // cell (issue #650 S4): the scope is read only when the last cell is a
      // member of the published set, because a discarded sentence may carry an
      // unescaped pipe and a nine-cell row predates the cell. A tail that only
      // looks like one stays in `discarded`, so no historical ledger is refused.
      const tail = cells.slice(7);
      const trailing = tail.length > 1 ? tail[tail.length - 1] : null;
      const scoped = trailing !== null && (DECISION_SCOPES as readonly string[]).includes(trailing);
      const entry: LedgerEntry = {
        id: cells[0],
        date: cells[1],
        type,
        question: cells[3],
        blocks: cells[4],
        searchReceipt: cells[5],
        options: [],
        route: "",
        closes: cells[3],
        authority: cells[4],
        receipt: cells[5],
        chosen: cells[6],
        discarded: (scoped ? tail.slice(0, -1) : tail).join(OPTIONS_JOIN),
        scope: scoped ? trailing : null,
      };
      const row = classifyRow(entry, where);
      if (!row.ok) return row;
      entries.push(row.entry);
      continue;
    }
    if (cells.length < MIN_CELLS) {
      return { ok: false, reason: "malformed-entry", where };
    }
    // An `open-question` keeps its search receipt at index 5. Only `options`
    // may span several separators, so a row that splits wider re-joins them
    // there instead of losing an option; cell content keeps its escaped pipes.
    const tailIndex = cells.length - 1;
    const entry: LedgerEntry = {
      id: cells[0],
      date: cells[1],
      type,
      question: cells[3],
      blocks: cells[4],
      searchReceipt: cells[5],
      options: cells.slice(6, tailIndex).join(OPTIONS_JOIN),
      route: cells[tailIndex],
    };
    const row = classifyRow(entry, where);
    if (!row.ok) return row;
    entries.push(row.entry);
  }

  if (!seenHeader) return { ok: false, reason: "malformed-ledger-header", where: `${LEDGER}:1` };
  if (!seenColumns) return { ok: false, reason: "malformed-ledger-header", where: `${LEDGER}:2` };
  return { ok: true, entries };
}

/**
 * Read a route cell: a bare member of the published set, or the scaffolder route
 * qualified with the substrate class it claims. A bare `init-workspace` is not a
 * route — with no class there is nothing to verify, and an unverifiable claim is
 * exactly the inferred answer the no-assumption rule forbids.
 *
 * @param {string} value
 * @returns {{ ok: true, kind: string, klass: string | null } | { ok: false }}
 */
export function parseRoute(value: unknown): RouteParse {
  const cell = String(value);
  if ((ROUTES as readonly string[]).includes(cell) && cell !== SUBSTRATE_ROUTE) return { ok: true, kind: cell, klass: null };
  const parts = cell.split(ROUTE_QUALIFIER);
  if (parts.length !== 2) return { ok: false };
  const [kind, klass] = parts;
  if (kind !== SUBSTRATE_ROUTE || !(SUBSTRATE_CLASSES as readonly string[]).includes(klass)) return { ok: false };
  return { ok: true, kind, klass };
}

/** Validate one row against the closed vocabulary; a defect fails closed. */
function classifyRow(entry: LedgerEntry, where: string): ClassifyResult {
  if (entry.id === "") return { ok: false, reason: "malformed-entry", where };
  if (entry.type === "open-question") {
    if (entry.question === "") return { ok: false, reason: "malformed-entry", where };
    const receipt = entry.searchReceipt;
    if (receipt === "" || /^none$/i.test(receipt)) {
      return { ok: false, reason: "missing-search-receipt", where };
    }
    const rawOptions = Array.isArray(entry.options) ? entry.options.join(OPTIONS_JOIN) : String(entry.options ?? "");
    const options: string[] = rawOptions === "" || /^none$/i.test(rawOptions)
      ? []
      : rawOptions.split(OPTIONS_SEPARATOR).map((option) => option.trim()).filter((option) => option !== "");
    if (options.length === 0) return { ok: false, reason: "missing-options", where };
    const route = parseRoute(entry.route);
    if (!route.ok) return { ok: false, reason: "unknown-route", where };
    return { ok: true, entry: { ...entry, type: "open-question", options, routeKind: route.kind, substrateClass: route.klass, where } };
  }
  if (entry.type === "decision") {
    if (entry.authority !== AUTHORITY) return { ok: false, reason: "invalid-authority", where };
    const authorityReceipt = entry.receipt ?? "";
    if (authorityReceipt === "" || /^none$/i.test(authorityReceipt)) {
      return { ok: false, reason: "missing-search-receipt", where };
    }
    if (entry.closes === "" || entry.chosen === "" || entry.discarded === "") {
      return { ok: false, reason: "malformed-entry", where };
    }
    return { ok: true, entry: { ...entry, type: "decision" } };
  }
  return { ok: false, reason: "malformed-entry", where };
}

/**
 * Fold the ledger into the pending set: only a `decision` closes an
 * `open-question`, and a later `open-question` row re-opens the loop.
 *
 * @param {Array<Record<string, unknown>>} entries
 * @returns {{ ok: true, pending: Array<Record<string, unknown>> }
 *          | { ok: false, reason: string, where: string }}
 */
export function resolvePending(entries: LedgerEntry[]): PendingResult {
  const declared = new Set<string>();
  for (const entry of entries) {
    if (declared.has(entry.id)) return { ok: false, reason: "duplicate-id", where: `${LEDGER} entry ${entry.id}` };
    declared.add(entry.id);
  }
  const questions = new Set<string>();
  for (const entry of entries) {
    if (entry.type !== "open-question") continue;
    questions.add(entry.id);
  }
  const closed = new Set<string>();
  for (const entry of entries) {
    if (entry.type !== "decision") continue;
    const target = entry.closes ?? "";
    if (!questions.has(target)) return { ok: false, reason: "unknown-question", where: `${LEDGER} entry ${entry.id}` };
    closed.add(target);
  }
  const pending = entries.filter((entry) => entry.type === "open-question" && !closed.has(entry.id));
  return { ok: true, pending };
}

/** Truncate one cell to `CELL_MAX` characters, marking the cut. */
function cell(value: unknown): string {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  return text.length <= CELL_MAX ? text : `${text.slice(0, CELL_MAX - 1)}…`;
}

/**
 * The preflight: the degenerate pass the per-row typing cannot see. Returns the
 * `owed` list when the unit folder never prepared its inputs, `null` when the
 * parsed ledger already carries the provenance trail.
 *
 * The per-row typing (missing-search-receipt, missing-options, malformed-*) and
 * the missing unit doc keep their own typed refusals — they fire first and
 * precedence holds. This gate is only for the pass that looks clean because
 * nothing ran: no ledger at all, or a ledger with no provenance receipt row.
 *
 * The owed names follow the published sequence (provenance → researched options
 * → ledger → halt): `provenance`, `researched-options` when no row carries one,
 * and `ledger` when the file is absent.
 */
export function preflight(entries: LedgerEntry[] | null): string[] {
  const rows = entries ?? [];
  const hasProvenance = rows.some((entry) => entry.type === "open-question" && cell(entry.searchReceipt) !== "" && !/^none$/i.test(cell(entry.searchReceipt)));
  const hasOptions = rows.some((entry) => entry.type === "open-question" && (Array.isArray(entry.options) ? entry.options.length > 0 : cell(entry.options) !== "" && !/^none$/i.test(cell(entry.options))));
  const owed: string[] = [];
  if (entries === null) owed.push("ledger");
  if (!hasProvenance) owed.push("provenance");
  if (!hasOptions) owed.push("researched-options");
  return owed;
}

/**
 * Compute the machine result for a unit folder. Pure apart from its file reads;
 * the renderer below never re-derives a value from this one.
 *
 * @param {string} unitDir
 * @param {{ workspace?: string }} [options]
 */
export function compute(unitDir: string, options: { workspace?: string } = {}): NeedsInputResult | NeedsInputFailure {
  const dir = path.resolve(unitDir);
  const unit = path.basename(dir);
  const specPath = path.join(dir, UNIT_DOC);
  if (!fs.existsSync(specPath) || !fs.statSync(specPath).isFile()) {
    return { ok: false, unit, reason: "missing-unit-doc", where: specPath, owed: preflight(null) };
  }
  const ledgerPath = path.join(dir, LEDGER);
  let pending: LedgerEntry[] = [];
  let entries: LedgerEntry[] | null = null;
  if (fs.existsSync(ledgerPath)) {
    const parsed = parseLedger(fs.readFileSync(ledgerPath, "utf8"));
    if (!parsed.ok) return { ok: false, unit, reason: parsed.reason, where: parsed.where };
    const resolved = resolvePending(parsed.entries);
    if (!resolved.ok) return { ok: false, unit, reason: resolved.reason, where: resolved.where };
    pending = resolved.pending;
    entries = parsed.entries;
  }
  // The preflight runs before the ask stage renders: a pass with no prepared
  // inputs is refused with what it owes instead of answering `0 questions`.
  const owed = preflight(entries);
  if (owed.length > 0) {
    return { ok: false, unit, reason: PREREQUISITE_MISSING, where: `${LEDGER}:1`, owed };
  }
  const substrateClaims = pending.filter((entry) => entry.routeKind === SUBSTRATE_ROUTE);
  if (substrateClaims.length > 0) {
    const workspace = options.workspace === undefined ? discoverWorkspace(dir) : path.resolve(options.workspace);
    if (workspace === null) return { ok: false, unit, reason: "missing-workspace", where: ledgerPath };
    const read = census(workspace);
    if (!read.ok) return { ok: false, unit, reason: "malformed-workspace", where: read.where };
    for (const entry of substrateClaims) {
      if (stateOf(read, entry.substrateClass ?? "") === "present") {
        return { ok: false, unit, reason: "substrate-present", where: String(entry.where ?? "") };
      }
    }
  }
  return {
    ok: true,
    block: BLOCK_ID,
    unit,
    open_questions: pending.map((entry) => ({
      id: entry.id,
      date: entry.date,
      question: cell(entry.question),
      blocks: cell(entry.blocks),
      search_receipt: cell(entry.searchReceipt),
      options: (Array.isArray(entry.options) ? entry.options : String(entry.options).split(OPTIONS_SEPARATOR)).map((option) => cell(option)),
      route: entry.route,
    })),
    routes: [...new Set(pending.map((entry) => String(entry.route)))],
    continuation: pending.length === 0 ? "none" : CONTINUATION,
    decision: pending.length === 0 ? "none" : "open",
  };
}

/** Render the fixed `open-questions@1` block. */
export function render(result: NeedsInputResult): string {
  const lines = [
    result.block,
    `Unit: ${result.unit}`,
    `Open questions: ${result.open_questions.length}`,
  ];
  for (const question of result.open_questions) {
    lines.push(
      `- ${cell(question.id)} · ${cell(question.route)} · ${cell(question.question)}`,
      `  Blocks: ${cell(question.blocks)}`,
      `  Searched: ${cell(question.search_receipt)}`,
      "  Options:",
      ...question.options.map((option) => `    - ${cell(option)}`),
    );
  }
  if (result.open_questions.length === 0) lines.push("Pending: none");
  lines.push(
    `Route back: ${result.routes.length === 0 ? "none" : result.routes.join(" · ")}`,
    `Continuation: ${result.continuation}`,
    `Decision: ${result.decision}`,
  );
  return `${lines.join("\n")}\n`;
}

/** Render the fail-closed block; the reason and where are the whole answer. */
export function renderFailure(result: NeedsInputFailure): string {
  const lines = [
    "NEEDS-INPUT FAIL — needs-input@1",
    `Unit: ${result.unit}`,
    `Reason: ${result.reason}`,
    `Where: ${result.where}`,
  ];
  if (Array.isArray(result.owed) && result.owed.length > 0) lines.push(`Owed: ${result.owed.join(" · ")}`);
  lines.push(`Continuation: ${CONTINUATION}`);
  return lines.join("\n") + "\n";
}

const USAGE = "usage: agentic-workflow needs-input <unit-dir> [--workspace <dir>] [--json]\n";

function main(argv: string[]): number {
  const args = argv.slice(2);
  const positional: string[] = [];
  let json = false;
  let workspace: string | undefined;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--json") {
      json = true;
      continue;
    }
    if (arg === "--workspace") {
      const value = args[index + 1];
      if (value === undefined) {
        process.stderr.write(`needs-input: --workspace needs a value\n${USAGE}`);
        return 2;
      }
      index += 1;
      workspace = value;
      continue;
    }
    if (arg.startsWith("-")) {
      process.stderr.write(`needs-input: unknown option: ${arg}\n${USAGE}`);
      return 2;
    }
    positional.push(arg);
  }
  if (positional.length === 0) {
    process.stderr.write(`needs-input: missing <unit-dir>\n${USAGE}`);
    return 2;
  }
  if (positional.length > 1) {
    process.stderr.write(`needs-input: expected one <unit-dir>, got ${positional.length}\n${USAGE}`);
    return 2;
  }

  const result = compute(positional[0], { workspace });
  if (result.ok) {
    process.stdout.write(json ? `${JSON.stringify(result, null, 2)}\n` : render(result));
    return 0;
  }
  if (json) {
    process.stdout.write(`${JSON.stringify({ ...result, block: "needs-input@1", continuation: CONTINUATION }, null, 2)}\n`);
  } else {
    process.stdout.write(renderFailure(result));
  }
  return 1;
}

/**
 * CLI entry: the arguments after `agentic-workflow needs-input`.
 * Returns the exit code (0 answered, 1 refused, 2 usage) for the bin to set.
 *
 * @param {string[]} argv
 * @returns {number}
 */
export function run(argv: string[]): number {
  return main([process.argv[0], process.argv[1], ...argv]);
}
