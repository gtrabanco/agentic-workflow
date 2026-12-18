/**
 * Roadmap — row upsert and annotation for the roadmap table.
 *
 * The roadmap table uses pipe-delimited columns:
 *   | NN | slug | status | depends-on | description |
 *
 * Operations validate post-state against the schema and emit receipts.
 *
 * Since issue #498 every write goes through the shared writer driver
 * (`src/writer/driver.ts`): a key-based **splice** — only the target row's
 * byte range moves, every other byte is carried through — with optional
 * **CAS**: `expected` (the `revision` a `readShared` answered) refuses with a
 * named `stale-read` rejection instead of last-write-wins. Receipts keep
 * their published shape (`service/op/path/schema/before/after/ok`, 8-char
 * hashes); `fixRowUpsert` adds the missing writer for the `## Fixes` table, and
 * derives that table's own shape — its header words, its column count and the
 * column carrying the issue key — instead of matching one literal header, so a
 * project whose row shape differs is written, never asked to hand-edit its row.
 */

import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { roadmapTableRows, roadmapTableRowsWithLines, ROADMAP_FIXES_HEADING } from "../index-document.ts";
import { writeShared, WriterError } from "../writer/driver.ts";
import type { ApplierResult as DriverApplierResult } from "../writer/driver.ts";

/** The receipt every roadmap writer answers. */
export interface RoadmapReceipt {
  service: string;
  op: string;
  path: string;
  schema: string;
  before: string;
  after: string;
  ok: boolean;
}

/** One splice edit the shared writer driver applies. */
interface SpliceEdit {
  start: number;
  end: number;
  replacement: string;
}

/** A writer refusal value (the driver's `{ ok: false, … }` shape). */
interface WriterRefusalValue {
  ok: false;
  reason: string;
  detail?: string;
  op?: string;
  path?: string;
}

/** One declared splice result the applier answers. */
interface WriterEditPlan {
  ok: true;
  edits: SpliceEdit[];
}

/** The applier's answer: a declared splice or a refusal. */
type ApplierResult = DriverApplierResult;

/** One cell parse of a roadmap row (`findRow`). */
export interface RoadmapRow {
  nn: string;
  slug: string;
  status: string;
  dependsOn: string;
  description: string;
  line: string;
}

/** One violation of the roadmap check vocabulary. */
export interface RoadmapViolation {
  code: string;
  line: number;
  detail: string;
}

/** One parsed index row (`parseIndexRows`). */
interface IndexRow {
  status: string;
  slug: string;
}

/** One PR URL found on a unit doc's own lifecycle surface. */
interface OwnPrUrl {
  pr: number;
  url: string;
  line: number;
  where: string;
}

/** The `## Fixes` table shape resolved from a document. */
interface FixTableShapeOk {
  ok: true;
  lines: string[];
  offsets: number[];
  total: number;
  end: number;
  sepIdx: number;
  columns: string[];
  keyColumn: number;
}

type FixTableShape = FixTableShapeOk | WriterRefusalValue;

type RowKind = "feature" | "fix";

type RoadmapCell = string | undefined | null;

/** The driver's successful write answer (`writeShared`). */
interface WriteSharedOk {
  ok: true;
  op: string;
  path: string;
  before: string;
  after: string;
  expected?: string;
  edits: number;
  changed: boolean;
}

type WriteSharedResult = WriteSharedOk | WriterRefusalValue;

/**
 * The separator rule matches the table that exists in this repository
 * (`|----|------|…`), not only the literal `|---|` — issue #316 found the
 * writer refusing the repo's own roadmap on the old literal match.
 */
const SEPARATOR_RE = /^\s*\|[-: |]+\|?\s*$/;

function isSeparatorLine(line: string): boolean {
  return SEPARATOR_RE.test(line) && (line.match(/-/g) || []).length >= 3;
}

// ── Helpers ──────────────────────────────────────────────────────────────

function sha256(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function shaPrefix(hex: string): string {
  return hex.slice(0, 8);
}

function makeReceipt(
  service: string,
  op: string,
  path: string,
  schema: string,
  before: string,
  after: string,
  ok: boolean,
): RoadmapReceipt {
  return { service, op, path, schema, before, after, ok };
}

/**
 * Throw a writer refusal as a typed WriterError whose message is the refusal's
 * own detail — the exact text the pre-driver writers threw, so the CLI's
 * `EDIT REFUSAL — <message>` output is unchanged.
 */
function throwRefusal(result: WriterRefusalValue): never {
  const error = new WriterError(result.reason, result as unknown as Record<string, unknown>);
  error.message = result.detail ?? result.reason;
  throw error;
}

/**
 * Walk the line starts of `content` once: offsets[i] is the character index
 * of lines[i] inside content — the map a splice edit needs to name a line's
 * byte range without touching any other byte.
 */
function lineOffsets(content: string): { lines: string[]; offsets: number[]; total: number } {
  const lines = content.split("\n");
  const offsets: number[] = new Array(lines.length);
  let cursor = 0;
  for (let i = 0; i < lines.length; i += 1) {
    offsets[i] = cursor;
    cursor += lines[i].length + 1;
  }
  return { lines, offsets, total: content.length };
}

/**
 * A row insert after `sepIdx` as one splice edit, newline-safe: after the
 * separator's own newline when there is one, or appended to the document
 * (with its leading newline) when the separator is the last line.
 */
function insertAfterLineEdit(lines: string[], offsets: number[], total: number, sepIdx: number, replacement: string): SpliceEdit {
  const afterNewline = offsets[sepIdx] + lines[sepIdx].length + 1;
  if (sepIdx === lines.length - 1 && afterNewline > total) {
    return { start: total, end: total, replacement: `\n${replacement}` };
  }
  return { start: afterNewline, end: afterNewline, replacement: `${replacement}\n` };
}

/** The splice edits that delete whole line indexes: each consumes its own
 *  newline so the table stays contiguous, and a final line without one ends
 *  at the document's last byte. */
function deleteLineEdits(lines: string[], offsets: number[], total: number, indexes: number[]): SpliceEdit[] {
  return indexes.map((i) => ({
    start: offsets[i],
    end: Math.min(offsets[i] + lines[i].length + 1, total),
    replacement: "",
  }));
}

/**
 * The line indexes of the rows keyed `nn`, scoped to the table the `| NN |`
 * header opens (every line when no header exists): one scope for the whole
 * NN-lookup family — upsert, read and annotate must never disagree, and a bare
 * `| N |` row under another header is a different key's row (issue #514 P12).
 */
function nnRowIndexes(lines: string[], nn: string, headerIdx: number): number[] {
  const matches: number[] = [];
  for (let i = headerIdx === -1 ? 0 : headerIdx; i < lines.length; i += 1) {
    if (headerIdx !== -1 && !/^\s*\|/.test(lines[i])) break;
    if (/^\| (\d+) \|/.test(lines[i]) && lines[i].trim().startsWith(`| ${nn} |`)) matches.push(i);
  }
  return matches;
}

/** The splice declaration for `rowUpsert`: locate the row (or the insert
 * position) and declare that one range — never the whole content. */
function rowUpsertEdits(content: string, { nn, slug, status, dependsOn, description }: { nn: string; slug?: string; status?: string; dependsOn?: string; description?: string }): ApplierResult {
  const { lines, offsets, total } = lineOffsets(content);

  const headerIdx = lines.findIndex((l) => l.includes("| NN |"));
  if (headerIdx === -1) {
    return { ok: false, reason: "invalid-document", detail: "Roadmap table header not found (expected line with | NN |)" };
  }
  const sepIdx = lines.findIndex(isSeparatorLine);
  if (sepIdx === -1) {
    return { ok: false, reason: "invalid-document", detail: "Roadmap table separator not found (expected line with |---|)" };
  }

  // NN-keyed matches, scoped by the shared helper — the header exists here
  // (refused above when absent), so the walk stops at the table's end.
  const matches = nnRowIndexes(lines, nn, headerIdx);

  /**
   * The composed row. On an update every cell the caller did not pass keeps
   * the row's own value: a status-only write moves the status and nothing else
   * (issue #921 — the same data-loss class #925 reported for the fixes table).
   * A create has no row to preserve, so an absent argument stays empty.
   */
  const composeRow = (existing: string[] = []): string => {
    const cell = (value: string | undefined, index: number): string => (value === undefined ? existing[index] ?? "" : value || "");
    return `| ${cell(nn, 0)} | ${cell(slug, 1)} | ${cell(status, 2)} | ${cell(dependsOn, 3)} | ${cell(description, 4)} |`;
  };

  if (matches.length > 1) {
    // Duplicate NN rows: every reader keeps the last (a Map keyed by NN is
    // overwritten in order), so the last row is the one that settles — the
    // earlier duplicates are unread state this upsert collapses away
    // (issue #514, external-verify 2026-11-15 blocker 1, D10). Each deletion
    // consumes the row's own newline; the survivor is spliced like any update.
    const keeper = matches[matches.length - 1];
    const edits = deleteLineEdits(lines, offsets, total, matches.slice(0, -1));
    edits.push({ start: offsets[keeper], end: offsets[keeper] + lines[keeper].length, replacement: composeRow(rowCells(lines[keeper])) });
    return { ok: true, edits };
  }
  if (matches.length === 1) {
    const existingRowIdx = matches[0];
    return {
      ok: true,
      edits: [{ start: offsets[existingRowIdx], end: offsets[existingRowIdx] + lines[existingRowIdx].length, replacement: composeRow(rowCells(lines[existingRowIdx])) }],
    };
  }
  return { ok: true, edits: [insertAfterLineEdit(lines, offsets, total, sepIdx, composeRow())] };
}

// ── Public API ───────────────────────────────────────────────────────────

/**
 * rowUpsert(table, { nn, slug, status, dependsOn, description })
 * Upserts a row by NN (the first column).  If the NN already exists,
 * the row is updated in place — and when the key carries duplicate rows,
 * the last one (the row every reader keeps) is updated while the earlier
 * duplicates are spliced out.  Otherwise a new row is inserted after
 * the header.  Keeps the | NN | pipe format and column count.
 * Never invents issue links — a link is passed in explicitly.
 *
 * table is the absolute path to the roadmap Markdown file (e.g. ROADMAP.md).
 * nn is the issue number as a string (e.g. "61").
 * slug, status, dependsOn, description are the cell values.
 *
 * Returns a receipt.
 */
export function rowUpsert(
  table: string,
  { nn, slug, status, dependsOn, description, expected }: { nn: string; slug?: string; status?: string; dependsOn?: string; description?: string; expected?: string },
): RoadmapReceipt {
  const result = writeShared({
    path: table,
    expected,
    apply: (content: string) => rowUpsertEdits(content, { nn, slug, status, dependsOn, description }),
  }) as WriteSharedResult;
  if (!result.ok) throwRefusal(result);

  // Validate: check column count by counting pipe separators
  const content = readFileSync(table, "utf8");
  const dataLine = content.split("\n").find((l) => /^\| (\d+) \|/.test(l) && l.trim().startsWith(`| ${nn} |`));
  // A 5-column table row has 6 pipe characters (including leading and trailing)
  const pipeCount = dataLine ? (dataLine.match(/\|/g) || []).length : 0;
  const ok = pipeCount >= 6;

  return makeReceipt(
    "roadmap",
    "rowUpsert",
    table,
    "roadmap-table@1",
    shaPrefix(result.before),
    shaPrefix(result.after),
    ok,
  );
}

/**
 * rowRemove(table, { nn, expected }) — the removal writer for the Features
 * table (issue #926): the machine path the post-merge row-removal convention
 * and the duplicate-row splice never had. The row(s) keyed by NN are spliced
 * out as whole lines (every duplicate of the key leaves, so a duplicate copy
 * cannot survive its own removal), every other byte is carried through, and an
 * absent key refuses as `invalid-document` before the first byte moves.
 * `expected` closes the CAS loop exactly like rowUpsert's.
 *
 * Returns a receipt.
 */
export function rowRemove(table: string, { nn, expected }: { nn?: string | number; expected?: string } = {}): RoadmapReceipt {
  const key = String(nn ?? "").trim();
  const result = writeShared({
    path: table,
    expected,
    apply: (content: string): DriverApplierResult => {
      if (key === "") return { ok: false, reason: "invalid-document", detail: "Roadmap row key (nn) is required" };
      const { lines, offsets, total } = lineOffsets(content);
      const headerIdx = lines.findIndex((l) => l.includes("| NN |"));
      if (headerIdx === -1) {
        return { ok: false, reason: "invalid-document", detail: "Roadmap table header not found (expected line with | NN |)" };
      }
      const matches = nnRowIndexes(lines, key, headerIdx);
      if (matches.length === 0) {
        return { ok: false, reason: "invalid-document", detail: `Roadmap row for NN ${key} not found` };
      }
      return { ok: true, edits: deleteLineEdits(lines, offsets, total, matches) };
    },
  }) as WriteSharedResult;
  if (!result.ok) throwRefusal(result);

  const content = readFileSync(table, "utf8");
  const lines = content.split("\n");
  const headerIdx = lines.findIndex((l) => l.includes("| NN |"));
  const ok = headerIdx === -1 || nnRowIndexes(lines, key, headerIdx).length === 0;

  return makeReceipt(
    "roadmap",
    "rowRemove",
    table,
    "roadmap-table@1",
    shaPrefix(result.before),
    shaPrefix(result.after),
    ok,
  );
}

/**
 * findRow(table, nn) — the full cell parse of one row, for callers that need
 * to re-emit the row through rowUpsert without clobbering the cells they do
 * not touch (the settle write: status changes, everything else preserved).
 *
 * Returns { nn, slug, status, dependsOn, description, line } or null when the
 * row is absent. slug keeps the raw cell (backticks included); callers that
 * compare slugs strip them. When duplicates exist the last row answers — the
 * one `parseIndexRows` keeps (a Map keyed by NN, overwritten in order).
 *
 * The Features `| NN |` scan keeps precedence; when it answers nothing, the
 * `## Fixes` table answers by issue key through the very locator
 * `fixRowUpsert` writes with, so the CAS read half and the write half key the
 * same row (#740 correction P10, EXTERNAL VERIFY B2): Topic/Summary/Title maps
 * to `slug`, the status column to `status`, Notes/Note to `description`, and
 * the absent depends column answers `""`. A document without a `## Fixes`
 * heading answers null exactly as before (D7).
 */
export function findRow(table: string, nn: string): RoadmapRow | null {
  const content = readFileSync(table, "utf8");
  const lines = content.split("\n");
  const matches = nnRowIndexes(lines, nn, lines.findIndex((l) => l.includes("| NN |")));
  const line = matches.length > 0 ? lines[matches[matches.length - 1]] : null;
  if (!line) return findFixRow(content, nn);
  const cells = line.split("|").map((c) => c.trim());
  return {
    nn: cells[1] ?? "",
    slug: cells[2] ?? "",
    status: cells[3] ?? "",
    dependsOn: cells[4] ?? "",
    description: cells[5] ?? "",
    line,
  };
}

/**
 * The `## Fixes` half of the same read: locate the row by the issue number in
 * the table's own key column — the writer's locator (`fixTableShape` +
 * `issueKeyInCell`), so read and write can never disagree about which row the
 * issue names (#740 EXTERNAL VERIFY B2). A table that is absent or malformed
 * under the writer's own rules answers null, never a refusal: reading is never
 * an error for an absent row.
 */
function findFixRow(content: string, nn: string): RoadmapRow | null {
  const shape = fixTableShape(content);
  if (!shape.ok) return null;
  const { lines, sepIdx, end, columns, keyColumn } = shape;
  for (let i = sepIdx + 1; i < end && /^\s*\|/.test(lines[i]); i += 1) {
    const cells = rowCells(lines[i]);
    if (issueKeyInCell(cells[keyColumn] ?? "") !== nn) continue;
    const values: Record<string, string> = {};
    for (let c = 0; c < columns.length; c += 1) {
      const bound = FIX_COLUMN_VALUES[headerWord(columns[c])];
      if (bound !== undefined) values[bound] = cells[c] ?? "";
    }
    return {
      nn,
      slug: values.topic ?? "",
      status: values.status ?? "",
      dependsOn: "",
      description: values.notes ?? "",
      line: lines[i],
    };
  }
  return null;
}

/**
 * The closed vocabulary of `roadmap check`. Adding a code is a change to this
 * constant and its tests, never a new string somewhere else.
 *
 * `row-missing`, `slug-mismatch` and `pr-url-unsettled` are the doc↔row
 * comparison (`checkUnitDoc`); `slug-placeholder`, `slug-duplicate` and
 * `row-short` are the table-wide refusals of issue #916 (`checkIndexTable`);
 * and `key-placeholder` is issue #928's key-cell refusal (same table-wide
 * read).
 */
export const ROADMAP_CHECK_CODES = Object.freeze([
  "row-missing",
  "slug-mismatch",
  "pr-url-unsettled",
  "slug-placeholder",
  "slug-duplicate",
  "row-short",
  "key-placeholder",
]);

/** First cell's unit number: roadmap rows carry it bare, fix-index rows link it. */
function rowNumber(cell: string): string | null {
  if (/^\d+$/.test(cell)) return cell;
  const m = /issues\/(\d+)|#(\d+)/.exec(cell);
  return m ? m[1] ?? m[2] ?? null : null;
}

/**
 * The index rows of one kind, keyed by unit number. Scoped through
 * `roadmapTableRows` so a consolidated document (issue #319) never answers a
 * fix check with a feature row of the same number, while a pre-319 document or
 * a caller-supplied fragment keeps its single-table meaning.
 */
function parseIndexRows(indexText: string, kind: RowKind): Map<string, IndexRow> {
  const rows = new Map<string, IndexRow>();
  for (const cells of roadmapTableRows(indexText, kind === "fix" ? "fix" : "feature")) {
    if (cells.length < 3) continue;
    const nn = rowNumber(cells[0] ?? "");
    if (!nn) continue;
    rows.set(nn, { status: cells[2] ?? "", slug: (cells[1] ?? "").replace(/`/g, "") });
  }
  return rows;
}

/** The status cell's bare token: the decoration (` · [#N](url)`) never carries it. */
function statusToken(cell: string): string {
  return cell.replace(/[`*]/g, "").split("·")[0].trim();
}

/**
 * Whether a status cell is the composed done settle form the checker reads
 * (`done · [#N](url)`, backticks/emphasis tolerated like `statusToken`): the
 * one grammar `row-upsert` accepts beside the bare closed status tokens, so
 * the writer can express the state `pr-url-unsettled` demands (issue #926,
 * IR11). A malformed decoration is not a status.
 */
export function isComposedDoneStatus(cell: unknown): boolean {
  const parts = String(cell ?? "").replace(/[`*]/g, "").split("·");
  if (parts.length !== 2 || parts[0].trim() !== "done") return false;
  return /^\[#\d+\]\(https?:\/\/[^\s)]+\)$/u.test(parts[1].trim());
}

/**
 * PR URLs on the doc's own lifecycle surfaces: the `## Next`, `## Log` and
 * `## Evidence` sections and the References `- PR:` line the release step
 * writes. URLs quoted elsewhere (cross-references in References prose) are
 * other units' PRs and are never treated as this doc's own.
 */
function ownPrUrls(docText: string): OwnPrUrl[] {
  const urls: OwnPrUrl[] = [];
  let section: string | null = null;
  docText.split("\n").forEach((line, i) => {
    const heading = /^##\s+(.*)/.exec(line);
    if (heading) section = heading[1].trim();
    const isReferencePr = /^-\s*PR:/.test(line);
    const own = (section && /^(Next|Log|Evidence)\b/i.test(section)) || isReferencePr;
    if (!own) return;
    for (const m of line.matchAll(/https?:\/\/\S*\/pull\/(\d+)/g)) {
      urls.push({
        pr: Number(m[1]),
        url: m[0].replace(/[`），.]+$/, ""),
        line: i + 1,
        where: isReferencePr ? "References" : (section as string),
      });
    }
  });
  return urls;
}

/**
 * checkUnitDoc({ nn, slug, kind, docText, indexText }) — the cross-document
 * comparison between a unit doc's own facts and its index row (issue #316).
 *
 * kind is "feature" (roadmap-indexed) or "fix" (fix-index rows are removed
 * once merged, so an absent row is that index's own convention, not a
 * contradiction). Returns { ok, violations } where every violation carries a
 * code from ROADMAP_CHECK_CODES, the doc line it was detected on and a detail
 * naming the expected settle form `done · [#N](<same url>)`.
 */
export function checkUnitDoc({ nn, slug, kind, docText, indexText }: { nn: string | number; slug?: string; kind: RowKind; docText: string; indexText: string }): { ok: boolean; violations: RoadmapViolation[] } {
  const violations: RoadmapViolation[] = [];
  const row = parseIndexRows(indexText, kind).get(String(nn));
  if (!row) {
    if (kind !== "fix") {
      violations.push({ code: "row-missing", line: 1, detail: `no roadmap row for NN ${nn}` });
    }
    return { ok: violations.length === 0, violations };
  }
  if (slug && row.slug && row.slug !== slug) {
    violations.push({ code: "slug-mismatch", line: 1, detail: `doc folder says '${slug}', row says '${row.slug}'` });
  }
  for (const { pr, url, line, where } of ownPrUrls(docText)) {
    const token = statusToken(row.status);
    // The settle link is backtick-tolerant: the fix index decorates rows as
    // `done` · [`#302`](…), the roadmap as done · [#212](…). Both are the same
    // settle; only the exact URL is compared, never the decoration.
    const settled =
      token === "done" &&
      new RegExp(`\\[\`?#${pr}\`?\\]\\(${url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\)`).test(row.status);
    if (settled) continue;
    violations.push({
      code: "pr-url-unsettled",
      line,
      detail: `doc carries its PR URL (${where}); row status is '${row.status}' — expected 'done · [#${pr}](${url})'`,
    });
  }
  return { ok: violations.length === 0, violations };
}

/** Header words that name the slug-like column — the feature table's `Slug`,
 *  the fix table's `Topic`/`Summary`/`Title` (the same column `fixrow` writes). */
const SLUG_HEADERS = Object.freeze(["slug", "topic", "summary", "title"]);

/** Header words that name the column carrying the unit's key (`NN`, `Issue`, `#`). */
const KEY_HEADERS = Object.freeze(["nn", "issue", "issues", "#"]);

/** The three strings a template literal writes when the variable it interpolates
 *  is unset — a slug cell carrying one is never a unit's name. */
const SLUG_PLACEHOLDERS = Object.freeze(["undefined", "null", ""]);

/**
 * checkIndexTable({ indexText, kind }) — the table-wide refusals of issue #916:
 * a row cannot be filler and still pass the gate.
 *
 * Three rules, each its own code:
 *
 *   row-short         a row with fewer cells than the table header — silent
 *                     cell padding. A row with **more** cells stays legal: an
 *                     unescaped pipe inside a summary is content a renderer
 *                     keeps, and this repository's own table ships nine such
 *                     rows.
 *   slug-placeholder  the slug cell is the literal `undefined`, `null` or empty
 *                     while the row carries a status cell — what a template
 *                     literal writes when the variable it interpolates is unset.
 *   slug-duplicate    a `## Features` slug repeats and a colliding row carries
 *                     no unit number, so it cannot own the name it copies.
 *                     Two distinct numbered units may share a stem: the merged
 *                     `.changeset/790-docs-generate-slug-collision.md` records
 *                     that shape as the workflow's own design (#758/#766), so
 *                     the rule refuses a filler copy, never a shared stem.
 *
 * The columns are located by the table's own header (`Slug`/`Topic`, `Status`,
 * `NN`/`Issue`), never by a fixed position, and the rows come from the one
 * fence/heading grammar every table reader shares (`roadmapTableRowsWithLines`).
 * A table whose header names no slug column checks only its widths: a cell the
 * reader cannot locate is never guessed at.
 *
 * Returns { ok, violations } where every violation carries a code from
 * ROADMAP_CHECK_CODES, the index document's line and a detail naming the row.
 */
export function checkIndexTable({ indexText, kind }: { indexText: string; kind: RowKind }): { ok: boolean; violations: RoadmapViolation[] } {
  const violations: RoadmapViolation[] = [];
  const rows = roadmapTableRowsWithLines(indexText, kind === "fix" ? "fix" : "feature");
  if (rows.length < 2) return { ok: true, violations };

  const header = rows[0];
  const width = header.cells.length;
  const words = header.cells.map(headerWord);
  const keyIdx = words.findIndex((word) => KEY_HEADERS.includes(word));
  const slugIdx = words.findIndex((word) => SLUG_HEADERS.includes(word));
  const statusIdx = words.findIndex((word) => word === "status");
  const dataRows = rows.slice(1);
  const clean = (cell: unknown): string => String(cell ?? "").replace(/`/g, "").trim();
  const keyOf = (cells: string[]): string | null => rowNumber(cells[keyIdx === -1 ? 0 : keyIdx] ?? "");
  const describe = (row: { cells: string[]; line: number }): string => {
    const key = keyOf(row.cells);
    return key === null ? `the row at line ${row.line}` : `row ${key}`;
  };

  for (const row of dataRows) {
    if (row.cells.length >= width) continue;
    violations.push({
      code: "row-short",
      line: row.line,
      detail: `${describe(row)} has ${row.cells.length} cells, the header has ${width}`,
    });
  }

  if (slugIdx !== -1) {
    for (const row of dataRows) {
      const slug = clean(row.cells[slugIdx]);
      const status = statusIdx === -1 ? "" : clean(row.cells[statusIdx]);
      // The bound S1 states: a placeholder is a defect only where the row also
      // claims a status — an empty cell in a stub or header-shaped row is not.
      if (status === "" || !SLUG_PLACEHOLDERS.includes(slug)) continue;
      violations.push({
        code: "slug-placeholder",
        line: row.line,
        detail: `${describe(row)} carries ${slug === "" ? "an empty" : `'${slug}'`} slug cell while its status reads '${status}'`,
      });
    }
  }

  if (keyIdx !== -1) {
    for (const row of dataRows) {
      const key = clean(row.cells[keyIdx]);
      const status = statusIdx === -1 ? "" : clean(row.cells[statusIdx]);
      // The slug rule's bound carries over (issue #928): a placeholder key with
      // no status cell is a stub or header-shaped row, never filler.
      if (status === "" || !SLUG_PLACEHOLDERS.includes(key)) continue;
      violations.push({
        code: "key-placeholder",
        line: row.line,
        detail: `${describe(row)} carries ${key === "" ? "an empty" : `'${key}'`} key cell while its status reads '${status}'`,
      });
    }
  }

  if (slugIdx !== -1 && kind === "feature") {
    const bySlug = new Map<string, Array<{ line: number; key: string | null }>>();
    for (const row of dataRows) {
      const slug = clean(row.cells[slugIdx]);
      if (SLUG_PLACEHOLDERS.includes(slug)) continue;
      const entries = bySlug.get(slug) ?? [];
      entries.push({ line: row.line, key: keyOf(row.cells) });
      bySlug.set(slug, entries);
    }
    for (const [slug, entries] of bySlug) {
      if (entries.length < 2) continue;
      const filler = entries.find((entry) => entry.key === null);
      // Every colliding row is a numbered unit: a shared stem, not a filler copy.
      if (filler === undefined) continue;
      violations.push({
        code: "slug-duplicate",
        line: filler.line,
        detail: `slug '${slug}' repeats on ${entries.map((entry) => (entry.key === null ? `the row at line ${entry.line}` : `row ${entry.key}`)).join(", ")} — the row at line ${filler.line} carries no unit number, so it cannot own the slug`,
      });
    }
  }

  violations.sort((left, right) => left.line - right.line);
  return { ok: violations.length === 0, violations };
}

/**
 * annotate(nn, note, { expected }) — appends a note to the description cell of the row
 * identified by nn.  The note is appended on the same physical line, with a
 * space and "—" prefix: a newline inside a cell terminates the row, and a
 * renderer turns its tail into a malformed extra row (the 2026-11-09 unit-227
 * damage to this repository's index). The write is a one-line splice through
 * the shared writer driver; `expected` (the revision a `readShared` answered)
 * closes the CAS loop — a moved table refuses with `stale-read`.
 *
 * Returns a receipt.  Throws if the row is not found.
 */
export function annotate(table: string, nn: string, note: string, { expected }: { expected?: string } = {}): RoadmapReceipt {
  const result = writeShared({
    path: table,
    expected,
    apply: (content: string): DriverApplierResult => {
      const { lines, offsets } = lineOffsets(content);
      // The reader's row: last match wins — the same scope and rule `findRow`
      // answers by, so the note lands where every reader looks.
      const rowMatches = nnRowIndexes(lines, nn, lines.findIndex((l) => l.includes("| NN |")));
      const existingRowIdx = rowMatches.length > 0 ? rowMatches[rowMatches.length - 1] : -1;
      if (existingRowIdx === -1) {
        return { ok: false, reason: "invalid-document", detail: `Roadmap row for NN ${nn} not found` };
      }
      // Parse the existing row and append to the description (5th column, 0-indexed: 4)
      const parts = lines[existingRowIdx].split("|").map((p) => p.trim());
      const annotation = `— ${note.trim()}`;
      parts[5] = [(parts[5] || "").trim(), annotation].filter(Boolean).join(" ");
      const newRow = parts.map((p, i) => (i === 0 || i === parts.length - 1 ? p : " " + p + " ")).join("|");
      return {
        ok: true,
        edits: [{ start: offsets[existingRowIdx], end: offsets[existingRowIdx] + lines[existingRowIdx].length, replacement: newRow }],
      };
    },
  }) as WriteSharedResult;
  if (!result.ok) throwRefusal(result);

  return makeReceipt(
    "roadmap",
    "annotate",
    table,
    "roadmap-table@1",
    shaPrefix(result.before),
    shaPrefix(result.after),
    true,
  );
}

/** Header words that name the Fixes table's issue-keyed cell. */
const FIX_ISSUE_HEADERS = Object.freeze(["issue", "issues", "#"]);

/** Header word → the writer argument whose value that column carries. */
const FIX_COLUMN_VALUES: Readonly<Record<string, string>> = Object.freeze({
  topic: "topic",
  summary: "topic",
  title: "topic",
  status: "status",
  notes: "notes",
  note: "notes",
});

/** A header cell as compared: emphasis and backticks dropped, case folded. */
function headerWord(cell: string): string {
  return cell.replace(/[`*_]/g, "").trim().toLowerCase();
}

/** A row's cells between its outer pipes: `| a | b |` answers ["a", "b"].
 *  A pipe escaped with an odd number of backslashes (`\|`) is content, never
 *  a column boundary — the markdown cell rule this repository's own Fixes
 *  rows carry (`Folder \| Topic \| …`); a backslash-escaped backslash before
 *  a pipe (`\\|`) leaves that pipe a delimiter. */
function rowCells(line: string): string[] {
  const parts: string[] = [];
  let current = "";
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === "|") {
      let backslashes = 0;
      for (let j = i - 1; j >= 0 && line[j] === "\\"; j -= 1) backslashes += 1;
      if (backslashes % 2 === 0) {
        parts.push(current);
        current = "";
        continue;
      }
    }
    current += ch;
  }
  parts.push(current);
  return parts.slice(1, -1).map((cell) => cell.trim());
}

/**
 * The issue number a Fixes cell keys: `[#N](url)` inside it, or the bare number.
 * The one locator a reader of the `## Fixes` table keys by, so a `check` cannot
 * answer `row-missing` for a row the writer finds.
 */
export function issueKeyInCell(cell: string): string | null {
  const linked = /\[#(\d+)\]/.exec(cell);
  if (linked) return linked[1];
  const bare = /^(\d+)$/.exec(cell.trim());
  return bare ? bare[1] : null;
}

/** The refusal every reader of the shape answers with. */
function shapeRefusal(detail: string): WriterRefusalValue {
  return { ok: false, reason: "invalid-document", detail };
}

/**
 * Resolve a document's `## Fixes` table: its header cells (column count and
 * words), the column that carries the issue key, and the separator that opens
 * the rows. Every constraint a shape can miss is a refusal that names it — a
 * table that exists is never reported as missing (issue #684 extension, S4).
 */
function fixTableShape(content: string): FixTableShape {
  const { lines, offsets, total } = lineOffsets(content);
  const fixesIdx = lines.findIndex((l) => l.trim() === `## ${ROADMAP_FIXES_HEADING}`);
  if (fixesIdx === -1) {
    return shapeRefusal(`Roadmap Fixes table not found (expected '## ${ROADMAP_FIXES_HEADING}')`);
  }
  // The section ends at the next `#`/`##` heading: a `###` legend inside it is
  // prose about the table, not the end of the table (this repository's own
  // roadmap carries one between `## Fixes` and the header).
  const nextHeading = lines.findIndex((l, i) => i > fixesIdx && /^#{1,2}\s/.test(l));
  const end = nextHeading === -1 ? lines.length : nextHeading;
  const headerIdx = lines.findIndex((l, i) => i > fixesIdx && i < end && /^\s*\|/.test(l));
  if (headerIdx === -1) {
    return shapeRefusal(`Roadmap Fixes section carries no table header (expected a header row under '## ${ROADMAP_FIXES_HEADING}')`);
  }
  if (isSeparatorLine(lines[headerIdx])) {
    return shapeRefusal(`Roadmap Fixes table header missing above its separator (expected a header row under '## ${ROADMAP_FIXES_HEADING}')`);
  }
  const columns = rowCells(lines[headerIdx]);
  const keyColumns = columns
    .map((cell, i) => (FIX_ISSUE_HEADERS.includes(headerWord(cell)) ? i : -1))
    .filter((i) => i !== -1);
  if (keyColumns.length === 0) {
    return shapeRefusal(
      `Roadmap Fixes table has no issue-keyed column (header: ${columns.map((cell) => `'${cell}'`).join(" | ")}; expected one cell named 'Issue' or '#')`,
    );
  }
  if (keyColumns.length > 1) {
    return shapeRefusal(`Roadmap Fixes table has ${keyColumns.length} issue-keyed columns (expected exactly one)`);
  }
  const sepIdx = lines.findIndex((l, i) => i > headerIdx && i < end && isSeparatorLine(l));
  if (sepIdx === -1) {
    return shapeRefusal("Roadmap Fixes table separator not found (expected line with |---|)");
  }
  const separatorCells = rowCells(lines[sepIdx]).length;
  if (separatorCells !== columns.length) {
    return shapeRefusal(
      `Roadmap Fixes table separator has ${separatorCells} cells, its header has ${columns.length} (expected one cell per column)`,
    );
  }
  return { ok: true, lines, offsets, total, end, sepIdx, columns, keyColumn: keyColumns[0] };
}

/**
 * The splice declaration for `fixRowUpsert`: resolve the table's shape, key the
 * row by the issue number in its issue-keyed column, declare one range. The
 * replacement carries the table's column count: the columns the writer knows are
 * rewritten from its arguments, the columns it does not know keep the row's own
 * cells (or stay empty on an insert) — a value the writer was never given is
 * never invented.
 *
 * The key cell obeys the same rule with one edge: it is the row's **identity**.
 * On an update a caller `url` that composes a different cell is a conflict to
 * refuse (`key-moved`, CAS-style) rather than a silent move; a caller that
 * names no url keeps the row's own cell, and a caller that declares
 * `keyLinkBase` is composing the cell for a **create** only.
 */
function fixRowUpsertEdits(
  content: string,
  { issue, url, keyLinkBase, topic, status, notes }: { issue?: string | number | null; url?: string; keyLinkBase?: string; topic?: string; status?: string; notes?: string },
): ApplierResult {
  // The key cell is the row's identity, so a payload that cannot name a real
  // issue number is refused before the table shape is even consulted: the old
  // create arm composed `[#undefined](url)` and returned a failing receipt
  // with exit 0 (issue #1035). `key-placeholder` is the Features table's code
  // for the same template-literal hole; here it rides the existing
  // `invalid-document` refusal reason because the writer's closed vocabulary
  // carries no second code for it.
  const issueNumber = issue === undefined || issue === null ? "" : String(issue).trim();
  if (!/^[1-9]\d*$/u.test(issueNumber)) {
    return shapeRefusal(
      `key-placeholder — a Fixes row's key cell needs a positive issue number; got ${JSON.stringify(issue)}${url === undefined ? "" : ` with url '${url}'`}`,
    );
  }
  const shape = fixTableShape(content);
  if (!shape.ok) return shape;
  const { lines, offsets, total, end, sepIdx, columns, keyColumn } = shape;
  const values: Record<string, string | undefined> = { topic, status, notes };
  // An explicit url is the caller declaring the key; a keyLinkBase composes one
  // from the issue number when the row is created. Neither is a licence to
  // repoint an existing row (issue #925 S4).
  const declaredKey = url !== undefined ? `[#${issueNumber}](${url})` : undefined;
  const createdKey = declaredKey
    ?? (keyLinkBase === undefined ? issueNumber : `[#${issueNumber}](${String(keyLinkBase).replace(/\/+$/u, "")}/${issueNumber})`);
  const rowLine = (existing: string[], existingKeyCell?: string): string =>
    `| ${columns
      .map((cell, i) => {
        if (i === keyColumn) return existingKeyCell ?? existing[i] ?? createdKey;
        const bound = FIX_COLUMN_VALUES[headerWord(cell)];
        if (bound === undefined) return existing[i] ?? "";
        // A cell the caller did not speak about keeps the row's own value: a
        // status-only update moves the status and nothing else (issue #921,
        // the same class #925 reported). An explicit empty string still clears.
        return values[bound] === undefined ? existing[i] ?? "" : values[bound];
      })
      .join(" | ")} |`;

  for (let i = sepIdx + 1; i < end && /^\s*\|/.test(lines[i]); i += 1) {
    const cells = rowCells(lines[i]);
    if (issueKeyInCell(cells[keyColumn] ?? "") !== issueNumber) continue;
    const ownKey = cells[keyColumn] ?? "";
    // The row's key cell is its identity (issue #925's key column): a caller
    // url that composes a different cell is a conflict, never a silent move.
    if (declaredKey !== undefined && ownKey !== "" && ownKey !== declaredKey) {
      return {
        ok: false,
        reason: "key-moved",
        detail: `the row keyed ${issueNumber} carries key cell '${ownKey}' — the caller's url composes '${declaredKey}'; pass the row's own link or leave the url out`,
      };
    }
    return { ok: true, edits: [{ start: offsets[i], end: offsets[i] + lines[i].length, replacement: rowLine(cells, ownKey) }] };
  }
  // A create has no row to preserve: the caller's url, the declared base (or
  // the bare issue) composes the cell.
  return { ok: true, edits: [insertAfterLineEdit(lines, offsets, total, sepIdx, rowLine([], createdKey))] };
}

/**
 * fixRowUpsert(table, { issue, url, topic, status, notes, expected }) — the
 * writer for the `## Fixes` table (issue #498: the rows RELEASE.md said were
 * edited by hand because "no `NN` column, so `rowUpsert` does not apply"). The
 * table's own shape decides everything the old literal header decided: the issue
 * key may sit in any column (a header word `Issue`, `Issues` or `#`), the row is
 * keyed by the issue number in that column's `[#N](url)` or bare numeric cell,
 * and the spliced row carries the table's column count. The link is passed in
 * explicitly — the writer never invents issue links, and neither argument leaves
 * the bare number on a create. Upserts: an existing row is updated in place, a
 * new one inserts after the table's separator. The write is a one-line splice;
 * `expected` closes the CAS loop.
 *
 * One cell is the row's identity rather than a value to set: an update keeps the
 * row's own key cell — `url` omitted — and refuses (`key-moved`) a `url` that
 * composes a different one (issue #925). `keyLinkBase` is the create's
 * composition (`<base>/<issue>`) for a caller whose link it derives, so a
 * derived url never becomes an update declaration.
 *
 * Returns a receipt. Throws a WriterError naming the exact constraint a missing
 * or malformed `## Fixes` table failed.
 */
export function fixRowUpsert(
  table: string,
  { issue, url, keyLinkBase, topic, status, notes, expected }: { issue?: string | number | null; url?: string; keyLinkBase?: string; topic?: string; status?: string; notes?: string; expected?: string },
): RoadmapReceipt {
  const result = writeShared({
    path: table,
    expected,
    apply: (content: string) => fixRowUpsertEdits(content, { issue, url, keyLinkBase, topic, status, notes }),
  }) as WriteSharedResult;
  if (!result.ok) throwRefusal(result);

  // The post-state is judged by the same shape rule that wrote it: the row is
  // there, keyed by the issue in the table's own key column, and carries as many
  // cells as the table has columns. A fixed pipe count would misjudge a bare key
  // and any table that is not four columns wide (issue #684 extension).
  const written = fixTableShape(readFileSync(table, "utf8"));
  let ok = false;
  if (written.ok) {
    for (let i = written.sepIdx + 1; i < written.end && /^\s*\|/.test(written.lines[i]); i += 1) {
      const cells = rowCells(written.lines[i]);
      if (issueKeyInCell(cells[written.keyColumn] ?? "") !== String(issue)) continue;
      ok = cells.length === written.columns.length;
      break;
    }
  }

  return makeReceipt(
    "roadmap",
    "fixRowUpsert",
    table,
    "roadmap-table@1",
    shaPrefix(result.before),
    shaPrefix(result.after),
    ok,
  );
}

/**
 * fixRowRemove(table, { issue, expected }) — the removal writer for the
 * `## Fixes` table (issue #926), keyed by the issue number in the table's own
 * issue-keyed column (`fixTableShape` + `issueKeyInCell`, the same locator the
 * upsert writes with). Every row keyed by the issue is spliced out as a whole
 * line — the duplicate-row cleanup the 2026-12-11 #873 splice needed — with
 * every other byte carried through; an absent issue refuses as
 * `invalid-document` before the first byte moves, and `expected` closes the
 * CAS loop.
 *
 * Returns a receipt.
 */
export function fixRowRemove(table: string, { issue, expected }: { issue?: string | number; expected?: string } = {}): RoadmapReceipt {
  const key = String(issue ?? "").trim();
  const result = writeShared({
    path: table,
    expected,
    apply: (content: string): DriverApplierResult => {
      if (key === "") return shapeRefusal("Roadmap Fixes row key (issue) is required");
      const shape = fixTableShape(content);
      if (!shape.ok) return shape;
      const { lines, offsets, total, end, sepIdx, keyColumn } = shape;
      const matches = [];
      for (let i = sepIdx + 1; i < end && /^\s*\|/.test(lines[i]); i += 1) {
        const cells = rowCells(lines[i]);
        if (issueKeyInCell(cells[keyColumn] ?? "") === key) matches.push(i);
      }
      if (matches.length === 0) {
        return shapeRefusal(`Roadmap Fixes row for issue ${key} not found`);
      }
      return { ok: true, edits: deleteLineEdits(lines, offsets, total, matches) };
    },
  }) as WriteSharedResult;
  if (!result.ok) throwRefusal(result);

  const content = readFileSync(table, "utf8");
  const written = fixTableShape(content);
  let ok = written.ok;
  if (written.ok) {
    for (let i = written.sepIdx + 1; i < written.end && /^\s*\|/.test(written.lines[i]); i += 1) {
      const cells = rowCells(written.lines[i]);
      if (issueKeyInCell(cells[written.keyColumn] ?? "") === key) {
        ok = false;
        break;
      }
    }
  }

  return makeReceipt(
    "roadmap",
    "fixRowRemove",
    table,
    "roadmap-table@1",
    shaPrefix(result.before),
    shaPrefix(result.after),
    ok,
  );
}
