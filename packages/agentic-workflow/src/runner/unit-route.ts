#!/usr/bin/env node
/**
 * unit-route.ts — deterministic, read-only router for a delivery unit.
 *
 * One closed route table answers "which route does this unit take now?" from the
 * unit's own ledger, prints the bounded read set the chosen route needs, and
 * never guesses: an unknown unit exits 1 and an ambiguous one exits 2, both
 * without printing a route.
 *
 * Routes, first match winning:
 *   replan          an open row whose frozen route is the plan owner
 *   decision        an open row that needs a product/architecture decision
 *   product         an open row whose frozen route is the product owner
 *                   (#293: repaired by the lane, never folded — the fold loop
 *                   repairs source, not authority)
 *   fold            an open row that folds into the current unit
 *   execute         a known unit with no open row and open work
 *   close-out       a done unit with no open row (the merge gate is next)
 *   historical      an archived unit: no open row and no status source left
 *   plan-from-issue a tracked issue with no unit folder yet
 *
 * Diagnostics go to stderr; the routed block goes to stdout. The script writes
 * nothing and spawns no shell. `UNIT_ROUTE_REPO` re-points it at a fixture tree.
 */

import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { UNIT_DOC_SECTION_SHAPES, normalizeRelaySeam } from "@gtrabanco/agentic-workflow-schema";

import { readShippedResource } from "../shipped-resource.ts";
import { createConfigApi } from "../config/api.ts";

import { parseUnitDocPhases, loggedPhases, parseLog, parseSpecs, sectionText, sectionBounds } from "./unit-doc-phases.ts";
import { findingsSectionBody, parseCarrierBody } from "./findings-carrier.ts";
import { readCeremonyProfile, charterSectionOf, CEREMONY_PROFILE_CONTRACT_ID, CEREMONY_REVIEW_SURFACES, capabilityRoles } from "./ceremony-profile.ts";
import type { CeremonyProfile } from "./ceremony-profile.ts";
import { recordedTier } from "./ceremony/tier.ts";
import { batonOf } from "../relay/Packet.ts";
import { RELAY_PACKET_ROOT, legTiersOf } from "../relay/dispatch.ts";
import { RELAY_BRIDGE, piWebPresent } from "./pi-web.ts";
import { gitRoot } from "./root.ts";
import {
  FIX_INDEX_DOCUMENT,
  ROADMAP_DOCUMENT,
  ROADMAP_FEATURES_HEADING,
  ROADMAP_FIXES_HEADING,
  roadmapSection,
  roadmapTableRows,
  resolveRoadmapSource,
  tableCells,
} from "../index-document.ts";

/** One unit folder: a `docs/features|docs/fix` directory matching `NNN-slug`. */
export interface UnitFolder {
  kind: "feature" | "fix";
  number: string;
  slug: string;
  dir: string;
}

/** The catalog's closed shape (`packages/agentic-workflow/src/runner/catalog.json`). */
export interface CatalogStep {
  applies_when: string;
  skipped_when: string;
  requires_gate: boolean;
  budget_tier: string;
}

export interface CatalogFusion {
  schemaVersion: number;
  steps: string[];
  applies_when: string;
  skipped_when: string;
  carriers: string;
  gates: string;
}

export interface Catalog {
  schemaVersion: number;
  steps: string[];
  relay?: unknown;
  activityFusion?: CatalogFusion;
  reviewTopology?: unknown;
  catalog: Record<string, CatalogStep>;
  ceremonyProfile?: { schemaVersion?: number; stepPieces?: Record<string, string>; rolePieces?: Record<string, string[]> };
  [key: string]: unknown;
}

/** A row of the legacy `review-findings.md` ledger or a `## Findings` carrier table. */
export interface LedgerRow {
  id: string;
  file: string;
  axis: string;
  severity: string;
  klass: string;
  route: string;
  folded: string;
  impact?: string;
  carrier?: string;
  grammar?: string;
}

/** One triage skipped step and the reason it was skipped. */
export interface SkippedStep {
  step: string;
  reason: string;
}

/** The step→tier map `triageSteps` derives from the catalog. */
export type StepTiers = Record<string, string>;

export interface TriageResult {
  steps: string[];
  skipped: SkippedStep[];
  tiers: StepTiers;
  budget: string;
  fused: string[] | null;
}

/** A narrow record of what the ceremony profile changed (`issue #436`). */
export interface ProfileApplication {
  piece: string;
  step: string | null;
  receipt: string;
}

/** The `--triage` JSON/object answer. */
export interface TriageAnswer {
  unit: string;
  type: string;
  steps: string[];
  skipped: SkippedStep[];
  tiers: StepTiers;
  budget: string;
  profile?: { contract: string; source: string; applied: ProfileApplication[]; refused: { piece: string; receipt: string }[] };
  fused?: { steps: string[] };
  relay: RelayAnswer | null;
}

/** What the router can say about the Relay seam. */
export interface RelayAnswer {
  kind: string | null;
  packet: string | null;
  unitDoc: string;
  legs: number | null;
  tiers: Record<string, string> | null;
  next: string | null;
  seam: string | null;
  reason?: string;
  leg?: number;
}

/** The plain route record `computeRoute` answers. */
export interface RouteAnswer {
  unit: string;
  status: string;
  route: Route;
  command: string;
  openCount: number;
  rows: string[];
  readSet: string[];
  reviewCycles: number;
  ledgerSize: number;
  relay: RelayAnswer | null;
}

const PROJECT = process.env.UNIT_ROUTE_REPO
  ? path.resolve(process.env.UNIT_ROUTE_REPO)
  : gitRoot(process.cwd());

/**
 * The project root this router senses — the worktree enclosing the caller's
 * working directory, or the `UNIT_ROUTE_REPO` fixture root. Exported so the lane
 * driver (`flow.mjs`) reads the same tree this router answered for instead of
 * resolving a second root (issue #669).
 */
export const projectRoot = () => PROJECT;

/** Read-set cap; beyond it the block carries one explicit remainder line. */
export const READ_SET_MAX = 12;
/** Longest echoed cell before the sanitizer truncates it. */
export const CELL_MAX = 160;

export type Route = "replan" | "decision" | "product" | "fold" | "execute" | "close-out" | "historical" | "plan-from-issue";
export const ROUTES = Object.freeze(["replan", "decision", "product", "fold", "execute", "close-out", "historical", "plan-from-issue"]);

/**
 * The tier-aware close-out command (unit 974 S3, #829): the audit-pr **session**
 * runs for the `high` tier only. A `standard` tier closes receipt-only on the
 * machine gate's own verdict (`runner audit-pr-gate evaluate` over the
 * `review-change:pass` receipt + the `gate-receipt@1`), with no session owed;
 * `/audit-pr` stays the owner's optional escalation, never a required session.
 * The `high` tier keeps today's ordered terminal stage (`/audit-pr`) exactly.
 */
export function closeoutCommand(tier: string | null): string {
  return tier === "standard" ? "receipt-only — runner audit-pr-gate evaluate" : "/audit-pr";
}
const PLAN_ROUTE = /replan[- ]in[- ]unit|owned by plan|plan owner|plan-owner/i;
const DECISION_ROUTE = /decision[- ]required|surface (the )?decision|needs a decision/i;
/** #293: the `Route` cell review-change persists for a product-owned row
 * (`product owner — …`), plus the spellings CLASSIFY.md's owner table allows.
 * Anchored to the cell head so a source row that merely *mentions* the product
 * owner does not leave the fold (`CLASSIFY.md`'s `source` owner folds locally). */
const PRODUCT_ROUTE = /^(?:product[- ]owner|product[- ]owned|owned by product)\b/i;
const KNOWN_UNIT_FILES = ["SPEC.md", "ACCEPTANCE.md", "PLAN.md", "TASKS.md", "progress.md", "review-findings.md"];
const PATH_RE = /[A-Za-z0-9_.@-]+(?:\/[A-Za-z0-9_.@-]+)+/g;
const BARE_FILE_RE = /(?:^|[\s(`[{,])((?:SPEC|ACCEPTANCE|PLAN|TASKS|progress|review-findings|planning-evidence)\.md)\b/g;
/** A composed citation: `dir/{PLAN.md:29,TASKS.md:55}` names several artifacts. */
const BRACE_CITE_RE = /([A-Za-z0-9_.@/-]+)\{([^{}]*)\}/g;

/**
 * One sanitizer over every echoed value: flatten control whitespace, collapse
 * runs, truncate. Ledger cells are repository-authored but forge-adjacent, so
 * they are data, never instructions, and never reach stdout verbatim.
 *
 * The flatten class covers the whole control surface, not just C0: the C1 range
 * (U+0080-U+009F, e.g. NEL U+0085) is not matched by `\s`, and the Unicode line
 * and paragraph separators are named explicitly, so no echoed cell can carry a
 * character a consumer might read structurally (F28, extending F16). The
 * **format** characters (F33 — a regression of F28's declared invariant) are
 * covered too: the word joiner, zero-width space/en/em-joiner, the bidi marks and
 * embeddings/overrides/isolates, the soft hyphen and the BOM, all of which are
 * invisible to a reader and structural to a parser that honours them.
 */
const FLATTEN_CLASS = /[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u2064\u2066-\u2069\ufeff]+/g;

/**
 * Flatten and collapse without truncating: the class and the collapse one
 * reader shares with `sanitize`, minus the cell bound. An echoed value that
 * must survive byte-for-byte (a projection, a bounded observation whose cap
 * its own surface owns) goes through this, never a second copy of the class.
 */
export function flattenCell(value: unknown): string {
  return String(value ?? "").replace(FLATTEN_CLASS, " ").replace(/\s+/g, " ").trim();
}

export function sanitize(value: unknown): string {
  const flat = flattenCell(value);
  return flat.length > CELL_MAX ? `${flat.slice(0, CELL_MAX - 1)}…` : flat;
}

/** Split a Markdown table row on pipes that are not escaped (`\|`). */
function cellsOf(line: string): string[] {
  const cells = [];
  let current = "";
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === "\\" && line[index + 1] === "|") {
      current += "|";
      index += 1;
    } else if (char === "|") {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

/**
 * The one open-row predicate, owned here and projected by the sensor: a row is open
 * unless its `folded` cell carries one of the ledger's not-open spellings. Two
 * vocabularies let the same ledger row answer `execute` here and `fold` there.
 *
 * The ledger annotates a closed cell with its provenance — `yes · fold <sha>`
 * (`ledger-provenance.ts`) or `yes ↳ folded by <sha>` — so the comparison is on
 * the cell's leading token, never on the whole cell (F30: the annotated spellings
 * made merged units read as open, which routed them to the fold and the planner).
 */
// `ignore` is the classifier's DISPOSITION (`review-implementation`'s `ignore`
// class): the row is decided, never routed. Its `folded` cell stays `no`, which
// is exactly why it must be named here — unit 74's F-74-6 kept a merged,
// fully-ticked unit on `route: fold` (same class as the padded MARK header row).
const NOT_OPEN = new Set(["yes", "—", "-", "n/a", "", "ignore"]);
export const isOpen = (folded: unknown): boolean => {
  const value = String(folded ?? "").trim().toLowerCase();
  if (value === "") return false;
  const head = value.split(/[\s·↳(,;:]/)[0];
  return !NOT_OPEN.has(head);
};

/**
 * Mark rows are not findings: `VF-<n>` carries a finding's verification signature,
 * `REVIEW-RAN` a review's and `GATE-RAN` a gate run's, and a padded mark row
 * reaches the row parser looking like a finding whose cells are empty. The id
 * shape is the guard — a value-based
 * guard ("`folded: n/a` means not a finding") breaks the moment a mark is padded
 * differently.
 */
export const isMarkRow = (id: unknown): boolean => {
  const value = String(id ?? "").trim();
  // `MARK` is the id cell of a padded ledger HEADER row (`ledger-ownership@1` fixes
  // that shape). Without it the header parses as an open finding and routes a
  // fully-ticked unit back to `/fold-findings`.
  return /^MARK$/i.test(value) || /^VF-/i.test(value) || /^REVIEW-RAN$/i.test(value) || /^GATE-RAN$/i.test(value);
};

const isSeparator = (id: unknown): boolean => /^[-:\s]*$/.test(String(id ?? ""));

/** Every open row of a ledger, in file order, with its cells. */
export function openRows(ledgerText: string | null | undefined): LedgerRow[] {
  if (!ledgerText) return [];
  const rows: LedgerRow[] = [];
  for (const line of ledgerText.split("\n")) {
    if (!line.startsWith("|")) continue;
    const cells = cellsOf(line).slice(1, -1);
    if (cells.length < 7) continue;
    const [id, file, axis, severity, klass] = cells;
    // `folded` is the row's LAST cell, never a fixed index: a row whose route or
    // file cell carries an unescaped pipe splits into extra cells, and reading
    // index 6 then returns route text — which made every such row look open (F29).
    // Joining the middle cells back recovers the split route for classification.
    const route = cells.slice(5, cells.length - 1).join(" | ");
    const folded = cells[cells.length - 1];
    if (/^id$/i.test(id) || isSeparator(id) || !isOpen(folded)) continue;
    if (isMarkRow(id)) continue; // a mark row carries no destination of its own
    rows.push({ id, file, axis, severity, klass, route, folded });
  }
  return rows;
}

/**
 * The OPEN rows of a migrated unit doc's `## Findings` section (#308). A folded
 * row leaves that table for a `## Log` line — in the current grammar. The cells
 * are mapped by the table's own header (one grammar owner,
 * `findings-carrier.ts`), never by position: a doc table carrying the ledger's
 * shape answered `impact = class, class = route, route = folded` under the old
 * positional read (issue #702 S4). The shape is normalized to the legacy
 * ledger's record so `routeOfRow` and the read set work on either carrier.
 *
 * @param doc — the full unit doc text.
 */
export function findingsRows(doc: string): LedgerRow[] {
  const body = findingsSectionBody(doc);
  if (body === null) return [];
  const parsed = parseCarrierBody(body);
  return parsed.rows
    .filter((row) => row.id !== undefined && !/^id$/i.test(row.id) && !isSeparator(row.id) && !isMarkRow(row.id))
    .map((row) => ({
      id: row.id as string,
      file: row.target ?? "",
      axis: row.axis ?? "",
      severity: row.severity ?? "",
      impact: row.impact ?? "",
      klass: row.class ?? "",
      route: row.route ?? "",
      // The current grammars publish no `folded` cell: a row in the table is open
      // by construction. A ledger-shaped table in a doc keeps its own cell.
      folded: row.folded ?? "no",
      // `carrier: "doc"` selects the collapsed carrier's column grammar in
      // `routeOfRow`; the legacy `openRows` rows carry no marker and keep prose
      // matching. `grammar` says which header answered, so a table in the other
      // shape routes by that shape's own columns instead of the doc's.
      carrier: "doc",
      grammar: parsed.grammar ?? undefined,
    }));
}

/**
 * The collapsed carrier's `class` column is a *different* vocabulary from the
 * legacy ledger's: `findings-table@1` (`docs/features/_TEMPLATE/SPEC.md`) publishes
 * `class` as the owner that repairs the row — `product | plan | source | environment
 * | runtime` — while `review-findings.md` puts the disposition there
 * (`fix-now | replan-in-unit | decision-required`). Two vocabularies, one column:
 * read as a whole cell, so a row whose route prose merely *mentions* an owner keeps
 * its own route (#293's over-match rule, applied to the other column).
 */
const OWNER_CLASS: Map<string, Route> = new Map([
  ["plan", "replan"],
  ["product", "product"],
]);
/**
 * The `## Findings` carrier's `route` cell is the ROUTER'S vocabulary, so a
 * disposition is read from the head of the cell — the same anchoring #293 gave the
 * product owner because a source row that merely discusses the plan owner is still
 * a source row. The legacy ledger keeps its loose scan: its route cell is free
 * prose, and its unit fixtures pin that a mention anywhere routes the row.
 */
const DOC_PLAN_ROUTE = /^(?:replan[- ]in[- ]unit|owned by plan|plan owner|plan-owner)\b/i;
const DOC_DECISION_ROUTE = /^(?:decision[- ]required|surface (the )?decision|needs a decision)\b/i;

/** Classify one open row into the route it demands, or `null` for none. */
export function routeOfRow(row: LedgerRow): Route {
  const klass = String(row.klass ?? "");
  const route = String(row.route ?? "");
  // A doc-carrier row in a `findings-table@*` grammar names its owner and its
  // destination; a doc table in the ledger's shape carries the ledger's columns
  // and keeps the ledger's matchers (issue #702 S4).
  const docGrammar = row.grammar === undefined || String(row.grammar).startsWith("findings-table@");
  if (row.carrier === "doc" && docGrammar) {
    // Both collapsed-carrier columns are closed vocabularies: `class` names the
    // owner that repairs the row, `route` names where the row goes.
    if (DOC_PLAN_ROUTE.test(route)) return "replan";
    if (DOC_DECISION_ROUTE.test(route)) return "decision";
    if (PRODUCT_ROUTE.test(route)) return "product";
    return OWNER_CLASS.get(klass.trim().toLowerCase()) ?? "fold";
  }
  if (PLAN_ROUTE.test(klass) || PLAN_ROUTE.test(route)) return "replan";
  if (DECISION_ROUTE.test(klass) || DECISION_ROUTE.test(route)) return "decision";
  // #293: a product-owned row is repaired by the lane, never folded — the fold
  // loop repairs source, not authority (`pre-execution-review` POLICY §4).
  if (PRODUCT_ROUTE.test(route)) return "product";
  // The migrated carrier names the repairing owner in `class`: `plan` and `product`
  // own the same routes their legacy dispositions do; `source`, `environment` and
  // `runtime` are the fold's, which is the default below.
  const owner = OWNER_CLASS.get(klass.trim().toLowerCase());
  if (owner) return owner;
  return "fold";
}

function readProject(relative: string): string | null {
  try {
    return fs.readFileSync(path.join(PROJECT, relative), "utf8");
  } catch {
    return null;
  }
}

const exists = (relative: string): boolean => {
  try {
    fs.statSync(path.join(PROJECT, relative));
    return true;
  } catch {
    return false;
  }
};

const isDir = (relative: string): boolean => {
  try {
    return fs.statSync(path.join(PROJECT, relative)).isDirectory();
  } catch {
    return false;
  }
};

/** Unit folders under `docs/features` and `docs/fix`, sorted for determinism. */
export function unitFolders(): UnitFolder[] {
  const folders: UnitFolder[] = [];
  for (const [kind, dir] of [["feature", "docs/features"], ["fix", "docs/fix"]] as const) {
    let entries: import("node:fs").Dirent[] = [];
    try {
      entries = fs.readdirSync(path.join(PROJECT, dir), { withFileTypes: true });
    } catch {
      entries = [];
    }
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name.startsWith("_")) continue;
      const match = /^(\d+)-(.+)$/.exec(entry.name);
      if (!match) continue;
      folders.push({ kind, number: match[1], slug: entry.name, dir: `${dir}/${entry.name}` });
    }
  }
  return folders.sort((left, right) => left.dir.localeCompare(right.dir));
}

export function resolveUnit(token: string): { matches: UnitFolder[]; clean: string } {
  const folders = unitFolders();
  const clean = token.replace(/^docs\/(?:features|fix)\//, "").replace(/\/+$/, "");
  const matches = /^\d+$/.test(clean)
    ? folders.filter((folder) => folder.number === clean)
    : folders.filter((folder) => folder.slug === clean || folder.dir.endsWith(`/${clean}`));
  return { matches, clean };
}

/** The index's own directory and filename, so its read set follows the constant. */
const ROADMAP_DIR = ROADMAP_DOCUMENT.slice(0, ROADMAP_DOCUMENT.lastIndexOf("/"));
const ROADMAP_FILE = ROADMAP_DOCUMENT.slice(ROADMAP_DOCUMENT.lastIndexOf("/") + 1);

/**
 * The location index this project carries: one document with two tables since
 * issue #319, the pre-move roadmap plus the standalone fix index before it. The
 * path comes from the published constant, never a literal.
 */
function roadmapIndexText(): string | null {
  let source: { path: string; source: string } | null = null;
  try {
    source = resolveRoadmapSource({ exists: (relative: string) => exists(relative) }) as { path: string; source: string } | null;
  } catch (error) {
    // Fail closed with the pointer at the new home: a router that silently read
    // an empty index would route every unit to `historical`.
    fail(1, sanitize((error as Error).message));
  }
  return source === null ? null : readProject(source.path);
}

/**
 * The resolved index document, read once per process: every route asks several
 * questions of the same document (its feature rows, its fix rows, its status
 * cells), and re-reading it per question was four full reads of a document that
 * only changes between invocations.
 */
let indexCache: { text: string } | null | undefined;
function roadmapIndex(): { text: string } | null {
  if (indexCache === undefined) {
    const text = roadmapIndexText();
    indexCache = text === null ? null : { text };
  }
  return indexCache;
}

/** The rows of one index table: the section's own table when the document has it. */
function indexRows(kind: "feature" | "fix"): string[][] {
  const index = roadmapIndex();
  if (index === null) return [];
  return roadmapTableRows(index.text, kind);
}

/**
 * The fix rows of a standalone fix index: read when the consolidated index has
 * no `## Fixes` table of its own (a pre-319 tree, or a half-migrated one), so a
 * fix row is never answered by a feature row and never silently absent.
 */
function standaloneFixRows(): string[] | null {
  const index = roadmapIndex();
  if (index !== null && roadmapSection(index.text, ROADMAP_FIXES_HEADING) !== null) return null;
  const standalone = readProject(FIX_INDEX_DOCUMENT);
  return standalone === null ? null : standalone.split("\n").map((line) => line);
}

/** Issue numbers referenced by the roadmap's own rows (a tracked feature). */
function roadmapIssues(): Set<string> {
  const numbers = new Set<string>();
  for (const cells of indexRows("feature")) {
    const match = /issues\/(\d+)/.exec(cells.join("|"));
    if (match) numbers.add(match[1]);
  }
  return numbers;
}

/**
 * The fix table's header words, read off the raw `## Fixes` section: the
 * template emits `| Issue | Topic | Status | Notes |` but a table may place its
 * columns anywhere. `roadmapTableRows` hands back data rows only, so the
 * header row is read from the section text and its named column indices
 * answer the reader (issue #1161 S4a: the fixed first-cell read answered a
 * reordered or widened template row as no row at all). A table whose header
 * names no key column falls back to the legacy positional reading.
 */
const ISSUE_KEY_HEADER = /^(?:issue|issues|#)$/i;
const STATUS_HEADER = /^status$/i;

function fixTableColumns(): { key: number; status: number } {
  const fallback = { key: 0, status: 2 };
  const index = roadmapIndex();
  if (index === null) return fallback;
  const section = roadmapSection(index.text, ROADMAP_FIXES_HEADING);
  if (section === null) return fallback;
  for (const line of section.split("\n")) {
    if (!line.trim().startsWith("|")) continue;
    const cells = tableCells(line);
    if (cells.length === 0 || /^-+$/.test(cells[0].replace(/[\s:]/g, ""))) continue;
    const key = cells.findIndex((cell) => ISSUE_KEY_HEADER.test(cell.trim()));
    const status = cells.findIndex((cell) => STATUS_HEADER.test(cell.trim()));
    return { key: key === -1 ? fallback.key : key, status: status === -1 ? fallback.status : status };
  }
  return fallback;
}

/** Issue numbers referenced by the fix table (the tracked-issue surface). */
function fixIndexIssues(): Set<string> {
  const numbers = new Set<string>();
  const add = (cell: string) => {
    const match = /issues\/(\d+)|#(\d+)/.exec(cell ?? "");
    if (match) numbers.add(match[1] ?? match[2]);
  };
  const columns = fixTableColumns();
  for (const cells of indexRows("fix")) add(cells[columns.key]);
  for (const line of standaloneFixRows() ?? []) {
    if (!line.startsWith("|")) continue;
    add(line.split("|")[1].trim());
  }
  return numbers;
}

/**
 * The bare status token out of a status cell: the fix index decorates it
 * (`` `done · [#225](…)` ``) while the roadmap does not (`done · [#212](…)`),
 * and the field the block publishes carries the token only, never the markdown.
 */
function statusToken(cell: string): string {
  return cell.replace(/[`*]/g, "").split("·")[0].trim();
}

/** Feature rows whose first cell carries the unit number (`| NN | slug | status |`). */
function roadmapStatus(number: string): string | null {
  for (const cells of indexRows("feature")) {
    if (cells.length < 4) continue;
    if (cells[0] !== String(number)) continue;
    return sanitize(statusToken(cells[2])) || "unknown";
  }
  return null;
}

/** Fix row status for an issue number (`| [#N](url) | topic | status |`). */
function fixIndexStatus(number: string): string | null {
  const pattern = new RegExp(`issues/${number}\\b|#${number}\\b`);
  const columns = fixTableColumns();
  for (const cells of indexRows("fix")) {
    if (cells.length < 4) continue;
    if (!pattern.test(cells[columns.key])) continue;
    return sanitize(statusToken(cells[columns.status])) || "unknown";
  }
  for (const line of standaloneFixRows() ?? []) {
    if (!line.startsWith("|")) continue;
    const cells = line.split("|").map((cell) => cell.trim());
    if (cells.length < 4) continue;
    if (!pattern.test(cells[1])) continue;
    return sanitize(statusToken(cells[3])) || "unknown";
  }
  return null;
}

/**
 * Flatten a brace-composed citation (`dir/{PLAN.md:29,TASKS.md:55}`) into the
 * paths it names, so the delimiter classes below see each one. Without it only
 * the composed directory survives and the isDir guard drops it, which silently
 * loses cited artifacts from the read set.
 */
function expandBraces(text: string): string {
  return text.replace(BRACE_CITE_RE, (whole: string, prefix: string, members: string) => {
    const expanded = members
      .split(",")
      .map((member) => `${prefix}${member.trim()}`)
      .filter((entry) => entry.length > prefix.length);
    return expanded.length ? expanded.join(" ") : whole;
  });
}

/**
 * Repository paths cited by the selected rows. Only paths that exist under the
 * project root are kept, so the printed set is real and bounded.
 */
export function citedPaths(rows: LedgerRow[]): string[] {
  const found: string[] = [];
  for (const row of rows) {
    const text = expandBraces(`${row.file} ${row.route} ${row.klass}`);
    for (const match of text.matchAll(PATH_RE)) found.push(match[0]);
    for (const match of text.matchAll(BARE_FILE_RE)) found.push(match[1]);
  }
  const paths = new Set<string>();
  for (const raw of found) {
    const candidate = sanitize(raw.replace(/[.,;:)\]]+$/, ""));
    if (!candidate || candidate.startsWith("/") || candidate.includes("..") || candidate.includes("://")) continue;
    if (!exists(candidate) || isDir(candidate)) continue;
    paths.add(candidate);
  }
  return [...paths].sort();
}

function readSetFor(unitDir: string, rows: LedgerRow[], base: string[]): string[] {
  const paths = new Set<string>();
  for (const name of base) {
    const relative = `${unitDir}/${name}`;
    if (exists(relative)) paths.add(relative);
  }
  for (const cited of citedPaths(rows)) paths.add(cited);
  return [...paths].sort();
}

/** Deterministic decision fingerprint over the exact inputs the answer used. */
function fingerprint(record: unknown): string {
  return createHash("sha256").update(JSON.stringify(record)).digest("hex");
}

function fail(code: number, message: string): never {
  process.stderr.write(`UNIT ROUTE — error\n${message}\n`);
  process.exit(code);
}

/** The `--help`/`-h` contract: printed on stdout, exit 0 — help is not a failure. */
const USAGE = `usage: agentic-workflow unit-route <unit|issue>

Prints the route one delivery unit takes now, from its own ledger. The routes,
first match winning: replan (an open row whose frozen route is the plan owner),
decision (an open row that needs a product/architecture decision), product (an
open row whose frozen route is the product owner — repaired by the lane, never
folded), fold (any other open row), execute (a known unit with no open row that
is still open work),
close-out (a done unit with no open row — the merge gate is the next step),
historical (a known unit with no open row whose status source is gone: the index
or roadmap row was removed after the merge),
plan-from-issue (a tracked issue with no unit folder yet: a fix-index number or a
roadmap row's own issue number).

The routed block goes to stdout: unit, status, open-rows, review-cycles (the
Log R<n> rows the unit's record carries), ledger-size (the bytes of the findings
carrier the fold queue reads — the unit doc for a migrated unit, the legacy
review-findings.md otherwise), route, next, rows, read-set (at most
${READ_SET_MAX} paths, then an explicit remainder line), fingerprint.

An addendum follows the fingerprint only when a pi-web session is present
(PI_WEB_SESSION=1): \`relay: <state>\` names the unit's Relay packet state
(bootstrap-needed, draft, active, complete, needs-help, unreadable),
\`relay-seam:\` names the owner's answer at the Relay seam (\`ask\`, \`inline\`,
\`relays\` or \`never\`, from \`relay.seam\`; absent means \`relays\`, the
shipped decided default, and \`ask\` preselects nothing — issue #963 D5), and
\`relay-next:\` carries the bootstrap or approval instruction when one is due —
under \`ask\`/\`inline\` an unapproved packet orders the owner's answer and a stop
before any dispatch (issue #722), while a decided value executes the recorded
answer by code and prints no question. Without that marker the block says
\`relay: unavailable — …\` and the per-phase /execute-phase hand-off stays
printed: relay is an enhancement of the seam, never a dependency (owner:
skills/unit-lane/references/RELAY.md). \`--triage\` prints the same addendum
after its Budget line, and carries it as \`relay\` in --json mode.

Exit codes: 0 a route was printed; 1 an unknown unit or an argument count other
than one; 2 an ambiguous unit token (a number matching both a feature and a fix
folder). The last two print no route at all. Diagnostics go to stderr, the
script writes nothing, and UNIT_ROUTE_REPO re-points it at a fixture tree.
`;


// ---------------------------------------------------------------------------
// Relay hint — issue #294. The lane composes with pi-web's Relay when a pi-web
// session is present: one leg per triaged phase plus one coherence-review leg.
// The hint is an addendum printed after the machine block; it never changes a
// route, a command, a read-set or the fingerprint, so an environment without
// pi-web sees the byte-identical block it always saw.
// ---------------------------------------------------------------------------

/** The product-owned Relay packet root, relative to the workspace.
 *
 * The packet (charter, baton, log, decisions) is the project's own state: it
 * describes the unit, and it must outlive any one agent host's view of it. The
 * host integration names only what is its own (`pi-web.ts`: the session marker
 * and the daemon endpoint), so a project without a host carries the same relay
 * packets at the same path (issue #799 S7). */
export const RELAY_ROOT = RELAY_PACKET_ROOT;
/**
 * The coherence-review leg the lane always owes; legs = phases + this one.
 */
export const RELAY_REVIEW_LEGS = 1;
/**
 * The session marker, its daemon endpoint and the host's bridge wording have
 * one owner (`pi-web.ts`), because the doctor's `relay` row asks the same
 * question (issue #705, `IR11`). Re-exported here so the router's contract keeps
 * naming them where a reader of this block looks for them.
 */
export { RELAY_BRIDGE, piWebPresent };

/** A docs unit has no execution leg: `implement` never applies to it (catalog). */
function emitsLegs(doc: unknown): boolean {
  const match = /^---\n([\s\S]*?)\n---/u.exec(String(doc ?? ""));
  const type = match === null ? null : /^type:[ \t]*(\S+)[ \t]*$/mu.exec(match[1])?.[1] ?? null;
  return type !== "docs";
}

/**
 * The owner's preselected answer at the Relay seam (issue #722 S3), read through
 * the same config API the `config` CLI uses so `relay.seam` and this addendum
 * can never disagree about "absent". The resolved value is global-then-project.
 *
 * A config this read cannot resolve degrades to the shipped `ask`: the router is
 * a read-only hint, not the config validator, and the safe direction for an
 * unreadable file is the open question — never the inline answer.
 */
function relaySeamDefault(root: string = PROJECT): string {
  try {
    const { value } = createConfigApi({ projectDir: root }).get("resolved", ["relay", "seam"]) as { value: unknown };
    return normalizeRelaySeam(value);
  } catch {
    return normalizeRelaySeam(undefined);
  }
}

/**
 * The leg tiers, read from the catalog's `budget_tier` rows through the one
 * owner of that mapping (`relay/dispatch.mjs`, issue #863). The router is a
 * read-only hint, so a malformed catalog degrades the hint to `null` rather than
 * failing the route the conductor is reading.
 */
function relayTiers(catalog: unknown): Record<string, string> | null {
  try {
    return legTiersOf(catalog);
  } catch {
    return null;
  }
}

/** The final duty every relay's last leg owes before it writes `State: Complete`
 *  (issue #1016): the seeding and the dispatch handover carry the same sentence
 *  so a leg cannot complete the relay with no PR and no receipt. */
function relayCloseoutDuty(slug: string): string {
  return (
    ` · final duty (coherence-review leg): push the branch, open the PR with \`Closes #<issue>\` and the unit doc as verification record, ` +
    `post the \`/review-change\` receipt at the PR head, record \`Review: receipt current at <40-hex>[ · pr <url>]\`, ` +
    `and run \`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "\${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relay check ${slug}\` to PASS before writing \`State: Complete\``
  );
}

/**
 * What the router can honestly say about the Relay seam:
 * `unavailable` (no pi-web session), `bootstrap-needed` (no packet yet),
 * `draft` (awaiting approval), `active` (a next leg is recorded),
 * `complete`, `needs-help`, or `unreadable` (a state outside pi-web's set).
 */
export function relayAnswer(
  unitDir: string,
  slug: string,
  { catalog = null, phases = 0, command = null }: { catalog?: unknown; phases?: number; command?: string | null } = {},
): RelayAnswer {
  const packet = `${RELAY_ROOT}/${slug}`;
  const tiers = catalog === null ? null : relayTiers(catalog);
  const answer: RelayAnswer = { kind: null, packet: null, unitDoc: `${unitDir}/SPEC.md`, legs: null, tiers, next: command, seam: null };
  if (!piWebPresent()) {
    answer.kind = "unavailable";
    answer.reason = RELAY_BRIDGE;
    return answer;
  }
  answer.seam = relaySeamDefault();
  answer.packet = packet;
  // The two answers the quiet seam asks for. The command is the router's own
  // per-phase `next:` when it has one; triage has none, so the first phase is
  // the honest answer there.
  const inline = command ?? `/execute-phase ${slug} P1`;
  // A decided seam (`relays` | `never`) executes the recorded answer by code —
  // the conductor never prints the question (issue #963 S6). `ask` and `inline`
  // keep the #722 question exactly.
  const decided = answer.seam === "relays" || answer.seam === "never";
  const status = readProject(`${packet}/status.md`);
  if (status === null) {
    answer.kind = "bootstrap-needed";
    answer.legs = phases + RELAY_REVIEW_LEGS;
    answer.next = decided
      ? answer.seam === "relays"
        ? `create ${packet}/ (charter → ${unitDir}/SPEC.md) · set \`State: Active\` in ${packet}/status.md then agentic_workflow_dispatch_relay(packet: "${packet}", leg: "1") as the final action · legs: ${answer.legs} = ${phases} phases + ${RELAY_REVIEW_LEGS} coherence review${relayCloseoutDuty(slug)}`
        : `run inline per-phase: \`${inline}\` · relay.seam: never records the inline answer for every unit (issue #963 S6)`
      : `create ${packet}/ (charter → ${unitDir}/SPEC.md) · ASK the owner: relay legs, or inline \`${inline}\` · STOP for the answer · on "relay" set \`State: Active\` in ${packet}/status.md then agentic_workflow_dispatch_relay(packet: "${packet}", leg: "1") as the final action · legs: ${answer.legs} = ${phases} phases + ${RELAY_REVIEW_LEGS} coherence review${relayCloseoutDuty(slug)}`;
    return answer;
  }
  const baton = batonOf(status);
  if (baton.state === null) {
    answer.kind = "unreadable";
    answer.reason = `state \`${sanitize(baton.stateCell).slice(0, 40)}\` is outside the closed set`;
    return answer;
  }
  if (baton.state === "Draft — awaiting approval") {
    answer.kind = "draft";
    answer.legs = phases + RELAY_REVIEW_LEGS;
    answer.next = decided
      ? answer.seam === "relays"
        ? `set \`State: Active\` in ${packet}/status.md then dispatch leg "1" as the final action${relayCloseoutDuty(slug)}`
        : `run inline per-phase: \`${inline}\` · relay.seam: never records the inline answer for every unit (issue #963 S6)`
      : `ASK the owner: relay legs, or inline \`${inline}\` · STOP for the answer · on "relay" set \`State: Active\` in ${packet}/status.md then dispatch leg "1" as the final action${relayCloseoutDuty(slug)}`;
    return answer;
  }
  if (baton.state === "Complete") {
    answer.kind = "complete";
    return answer;
  }
  if (baton.state === "Needs help") {
    answer.kind = "needs-help";
    answer.reason = "the baton records a human-dependent blocker";
    return answer;
  }
  answer.kind = "active";
  answer.leg = baton.nextLeg === null ? undefined : Number(baton.nextLeg);
  return answer;
}

/**
 * The seam line the addendum carries while the relay-or-inline question is live.
 *
 * `relay-seam: <seam> (relay.seam; absent = relays) — <tail>`. The tail is per
 * value (issue #963 D5): `ask` is the absence of a preselection, never a silent
 * default; `inline` preselects the inline answer; `relays` and `never` are the
 * decided answers the lane executes by code — no question is printed.
 */
export function relaySeamLine(seam: string): string {
  const tails: Record<string, string> = {
    ask: "the question stays open",
    inline: "preselects the inline answer, never skips the question",
    relays: "dispatches every leg without a question",
    never: "runs inline per-phase, no question",
  };
  return `relay-seam: ${seam} (relay.seam; absent = relays) — ${tails[seam] ?? tails.ask}`;
}

/** The hint as stdout lines: the state first, then the next action when there is one. */
export function relayLines(answer: RelayAnswer): string[] {
  if (answer.kind === "unavailable") {
    // The fallback command is already the block's `next:` line: say why relay is
    // absent, never restate the command beside it.
    return [`relay: unavailable — ${answer.reason}`];
  }
  if (answer.kind === "bootstrap-needed") return [`relay: bootstrap-needed — no packet at ${answer.packet}`, relaySeamLine(answer.seam ?? "ask"), `relay-next: ${answer.next}`];
  if (answer.kind === "draft") return ["relay: draft — awaiting approval", relaySeamLine(answer.seam ?? "ask"), `relay-next: ${answer.next}`];
  if (answer.kind === "active") return [`relay: active (leg ${sanitize(answer.leg)})`];
  if (answer.kind === "complete") return ["relay: complete"];
  if (answer.kind === "needs-help") return [`relay: needs-help — ${answer.reason}`];
  return [`relay: unreadable — ${answer.reason}`];
}

/** The phase count a bootstrap hint states (the unit doc's `## Tasks` bullets). */
function phaseCountOf(unitDir: string): number {
  const doc = readProject(`${unitDir}/SPEC.md`);
  if (doc === null) return 0;
  return parseUnitDocPhases(doc).phases.length;
}

// ---------------------------------------------------------------------------
// Triage mode (--triage <unit>) — feature 61 P3: the closed catalog decides
// which steps a unit needs. Deterministic over the unit doc's observable
// facts; the model never re-derives the step list, it consumes this block.
// ---------------------------------------------------------------------------

// The section shapes are the schema package's published `UNIT_DOC_SECTION_SHAPES`
// (#305 for the legacy list, #308 for the re-cut one) — the router reads them
// instead of keeping a third copy (owner: `vocabulary-residency@1`). A unit doc
// satisfies ONE shape: the legacy 14 sections, or the re-cut set whose
// `## Specs` / `## Findings` / `## Log` replace `## Evidence` /
// `## Progress log`. Both are accepted, so an unmigrated unit never breaks and a
// migrated one never needs the legacy sections back.
/** The legacy list, kept as the default a document satisfying neither shape is judged against. */
const UNIT_DOC_SECTIONS = UNIT_DOC_SECTION_SHAPES.legacy;

/** The accepted shape a document's headings satisfy, or `null` when they satisfy neither. */
function resolveSectionShape(doc: string): string | null {
  for (const [name, sections] of Object.entries(UNIT_DOC_SECTION_SHAPES)) {
    if (sections.every((section: string) => sectionBody(doc, section) !== null)) return name;
  }
  return null;
}
const UNIT_TYPES: readonly string[] = ["feature", "fix", "docs", "chore"];
const UNIT_SCOPES: readonly string[] = ["trivial", "xs", "small", "standard", "medium", "large", "xlarge"];

function triageFail(code: number, message: string): never {
  process.stderr.write(`TRIAGE ERROR — ${message}\n`);
  process.exit(code);
}

/** The guide file the ceremony profile is read from (issue #436): the project
 *  guide's `## Project charter` section — the tier-0 home the #435 charter
 *  writer fills. `UNIT_ROUTE_GUIDE` re-points it at a copy, so a validation
 *  test mutates its own bytes instead of the tracked guide. */
function loadCeremonyProfile() {
  const guidePath = process.env.UNIT_ROUTE_GUIDE
    ? path.resolve(process.env.UNIT_ROUTE_GUIDE)
    : path.join(PROJECT, "AGENTS.md");
  let guide;
  try {
    guide = fs.readFileSync(guidePath, "utf8");
  } catch {
    return null;
  }
  const section = charterSectionOf(guide);
  if (section === "") return null;
  const result = readCeremonyProfile(section);
  if (result === null) return null;
  const source = "AGENTS.md ## Project charter";
  if (!result.ok) {
    const named = result.refusals.map((entry) => `${entry.reason}: ${entry.detail}`).join("; ");
    triageFail(2, `CEREMONY PROFILE ERROR — the ${source} block is malformed: ${named}`);
  }
  return { profile: result.profile, source };
}

/**
 * The dispatcher/catalog check (issue #436 S3/S5): narrow the emitted step
 * list by the declared profile. A discarded piece moves its step to `Skipped`
 * with a recorded receipt; a `paid` declaration on a step the catalog already
 * skips earns a no-expansion refusal; `review-passes` narrows the review
 * pack's surfaces (the `review` step itself is never discardable — it carries
 * no piece). With `profile === null` nothing changes: the unprofiled default.
 */
function applyCeremonyProfile(
  catalog: Catalog,
  result: TriageResult,
  profile: { profile: CeremonyProfile; source: string } | null,
): { result: TriageResult; applied: ProfileApplication[]; refused: { piece: string; receipt: string }[] } {
  if (profile === null) return { result, applied: [], refused: [] };
  const declared = catalog.ceremonyProfile;
  const stepPieces = declared && declared.schemaVersion === 1 ? declared.stepPieces ?? {} : {};
  const rolePieces = declared && declared.schemaVersion === 1 ? declared.rolePieces ?? {} : {};
  const applied: ProfileApplication[] = [];
  const refused: { piece: string; receipt: string }[] = [];

  // Slice 10: the role×capability matrix. A declared `model-capability` class
  // below a role's floor discards that role's pieces — the profile only narrows
  // ceremony, never expands it; an unknown class clears nothing and discards
  // nothing (fail-closed to the full ceremony). A capability discards the pieces
  // its declined roles own, keyed back to the pieces they map onto.
  const capability = profile.profile.modelCapability;
  const capabilityDropped = new Set<string>();
  if (capability !== null) {
    const { declined } = capabilityRoles(capability, profile.profile);
    for (const role of declined) {
      for (const piece of rolePieces[role] ?? []) capabilityDropped.add(piece);
    }
  }
  const adoptDiscarded = (piece: string): boolean => profile.profile.adoption[piece as keyof typeof profile.profile.adoption] === "discarded";

  const steps = result.steps.filter((step: string) => {
    const piece = stepPieces[step];
    if (piece === undefined) return true;
    if (capabilityDropped.has(piece)) {
      const reason = `${CEREMONY_PROFILE_CONTRACT_ID}: model-capability: ${capability} is below the role floor — ${piece} discarded`;
      applied.push({ piece, step, receipt: reason });
      result.skipped.push({ step, reason });
      return false;
    }
    if (!adoptDiscarded(piece)) return true;
    applied.push({ piece, step, receipt: `${CEREMONY_PROFILE_CONTRACT_ID}: ${piece} discarded by project charter` });
    result.skipped.push({ step, reason: `${CEREMONY_PROFILE_CONTRACT_ID}: ${piece} discarded by project charter` });
    return false;
  });
  const pieceToStep: Record<string, string> = Object.fromEntries(Object.entries(stepPieces).map(([step, piece]) => [piece, step]));
  for (const [piece, adoption] of Object.entries(profile.profile.adoption)) {
    if (adoption !== "paid") continue;
    const step = pieceToStep[piece];
    if (step === undefined || steps.includes(step)) continue;
    const reason = result.skipped.find((entry) => entry.step === step)?.reason ?? "skipped by the catalog";
    refused.push({ piece, receipt: `no-expansion: ${step} is already skipped by the catalog (${reason})` });
  }
  // A capability that descends a prose-only piece (`review-passes`) is a receipt
  // with no catalog step to move — the review step itself is never discardable.
  for (const piece of capabilityDropped) {
    if (pieceToStep[piece] !== undefined) continue;
    applied.push({
      piece,
      step: null,
      receipt: `${CEREMONY_PROFILE_CONTRACT_ID}: model-capability: ${capability} is below the role floor — ${piece} discarded`,
    });
  }
  if (profile.profile.reviewPasses !== null) {
    const surfaces = profile.profile.reviewPasses;
    const all = surfaces.length === CEREMONY_REVIEW_SURFACES.length;
    if (!all) {
      const named = surfaces.length === 0 ? "none" : surfaces.join(", ");
      applied.push({ piece: "review-passes", step: null, receipt: `${CEREMONY_PROFILE_CONTRACT_ID}: review-passes narrowed to ${named}` });
    }
  }
  const tiers: Record<string, string> = { ...result.tiers };
  for (const { step } of applied) if (step !== null) delete tiers[step];
  const remaining = steps.filter((step: string) => tiers[step] !== undefined);
  const budget = remaining.some((step: string) => tiers[step] === "strong") ? "strong" : "cheap";
  return { result: { ...result, steps, tiers, budget }, applied, refused };
}

export function loadCatalog() {
  // `UNIT_ROUTE_CATALOG` re-points the catalog at a copy, so a validation test
  // mutates its own bytes instead of the tracked
  // `packages/agentic-workflow/src/runner/catalog.json` — the
  // file the parallel root gate reads. Absent, the shipped catalog is used.
  const catalog = process.env.UNIT_ROUTE_CATALOG
    ? JSON.parse(fs.readFileSync(path.resolve(process.env.UNIT_ROUTE_CATALOG), "utf8"))
    : JSON.parse(readShippedResource("./catalog.json", { moduleUrl: import.meta.url }));
  if (catalog.schemaVersion !== 1) {
    triageFail(2, `unsupported schemaVersion: ${catalog.schemaVersion} (expected 1)`);
  }
  const closed = ["research", "design", "plan", "implement", "tests", "evidence", "review", "docs", "release"];
  if (JSON.stringify(catalog.steps) !== JSON.stringify(closed)) {
    triageFail(2, `catalog: must have exactly 9 steps in the closed order`);
  }
  return catalog;
}

function frontmatterOf(text: string): Record<string, string> {
  const fm = /^---\n([\s\S]*?)\n---/.exec(text);
  const out: Record<string, string> = {};
  if (!fm) return out;
  for (const line of fm[1].split("\n")) {
    const kv = /^([a-zA-Z_-]+):\s*(.*)$/.exec(line.trim());
    if (kv) out[kv[1]] = kv[2].trim();
  }
  return out;
}

export function sectionBody(text: string, name: string): string | null {
  // The shared fence-aware reader: a fenced block inside the section never
  // truncates it. The fence-blind inline copy this replaces is the
  // F37/F38/F39 defect class (unit 84, issue #315 S3 pin).
  const bounds = sectionBounds(text, name);
  if (bounds === null) return null;
  const after = text.indexOf("\n", bounds[0]) + 1;
  return text.slice(after, bounds[1]);
}

function unitFacts(doc: string, unitDir: string): { type: string; scope: string; tests: string; tier: string | null } {
  const fm = frontmatterOf(doc);
  let type: string;
  if (fm.type !== undefined) {
    if (!UNIT_TYPES.includes(fm.type)) {
      triageFail(2, `unit type cannot be determined: '${sanitize(fm.type)}' is not one of ${UNIT_TYPES.join(", ")}`);
    }
    type = fm.type;
  } else if (unitDir.startsWith("docs/fix/")) {
    type = "fix";
  } else if (unitDir.startsWith("docs/features/")) {
    type = "feature";
  } else {
    triageFail(2, "unit type cannot be determined: no type frontmatter and the folder is neither a feature nor a fix tree");
  }
  let scope: string;
  if (fm.scope !== undefined) {
    if (!UNIT_SCOPES.includes(fm.scope)) {
      triageFail(2, `invalid scope '${sanitize(fm.scope)}' (one of ${UNIT_SCOPES.join(", ")})`);
    }
    scope = fm.scope;
  } else {
    // #398 B1: read the requirement grammar of every accepted shape — the
    // legacy Objective/Acceptance criteria pair and the spec-by-reference
    // ## Specs requirements (settled shares `Specs`). The count comes from the
    // one reader that owns that grammar (parseSpecs, whose
    // fence-aware scan is what keeps a quoted example from counting); a doc
    // carrying >= 3 requirements is never trivial (real work: design, plan,
    // tests, review).
    const requirements = parseSpecs(doc).requirements.length;
    if (requirements >= 3) {
      scope = "standard";
    } else {
      const objective = sectionBody(doc, "Objective") || "";
      const objectiveLines = objective.split("\n").filter((l: string) => l.trim()).length;
      const acBody = sectionBody(doc, "Acceptance criteria") || "";
      const acCount = (acBody.match(/^\d+\./gm) || []).length;
      scope = objectiveLines <= 3 && acCount <= 2 ? "trivial" : "standard";
    }
  }
  const testsBody = sectionBody(doc, "Applicable tests") || "";
  // The detector reads LINES, never the whole body as one string: the body
  // test matched the character run "n/a" inside `bin/agentic-workflow.ts`
  // ("bi**n/a**gentic..."), triaging a tests-declared unit as `tests n/a` and
  // skipping the tests step — the shape every fix unit of this repo carries.
  // A line whose own text is the n/a mark (optionally behind a dash) is the
  // only n/a reading; anything else is declared.
  const testsLineIsNa = (line: string): boolean => /^\s*(?:-\s*)?n\/a\b/i.test(line);
  const tests = testsBody.split("\n").some(testsLineIsNa) ? "n/a" : "declared";
  // Issue #434: the fused design/plan pass is conditioned on the tier the unit
  // doc recorded, read by the tier module's single reader — never a second
  // parser. `null` keeps the separated (pre-fusion) behaviour.
  const tier = recordedTier(doc);
  return { type, scope, tests, tier };
}

/**
 * The fused design/plan pair triage annotates, or `null` when the pass runs
 * separated. The catalog's `activityFusion` declaration is the single source of
 * the rule; a missing declaration keeps today's behaviour (an older catalog
 * re-pointed into a sandbox never fuses), while a present-but-malformed one
 * fails closed with a named diagnostic — the same doctrine as a missing
 * `budget_tier` (#291 AC4).
 */
function fusedActivity(catalog: Catalog, tier: string | null, steps: string[]): ["design", "plan"] | null {
  const declared = catalog.activityFusion;
  if (declared === undefined) return null;
  const malformed =
    typeof declared !== "object" ||
    declared === null ||
    declared.schemaVersion !== 1 ||
    !Array.isArray(declared.steps) ||
    declared.steps.length !== 2 ||
    declared.steps[0] !== "design" ||
    declared.steps[1] !== "plan" ||
    typeof declared.applies_when !== "string" ||
    typeof declared.skipped_when !== "string" ||
    declared.carriers !== "separated" ||
    declared.gates !== "separated";
  if (malformed) {
    triageFail(2, "catalog: the activityFusion declaration is malformed (expected schemaVersion 1, steps [design, plan], carriers and gates separated)");
  }
  if (tier !== "standard") return null;
  return steps.includes("design") && steps.includes("plan") ? ["design", "plan"] : null;
}

function triageSteps(catalog: Catalog, facts: { type: string; scope: string; tests: string; tier: string | null }): TriageResult {
  const { type, scope, tests } = facts;
  const nonTrivial = scope !== "trivial";
  const codeUnit = type === "feature" || type === "fix";
  const applies: Record<string, boolean> = {
    research: type === "feature" && nonTrivial,
    design: type === "feature" && nonTrivial,
    plan: codeUnit && nonTrivial,
    implement: type !== "docs",
    tests: codeUnit && nonTrivial && tests !== "n/a",
    docs: type === "docs" || (codeUnit && nonTrivial),
    evidence: true,
    review: codeUnit && nonTrivial,
    release: type === "feature" && ["medium", "large", "xlarge"].includes(scope),
  };
  const reasons: Record<string, string> = {
    research: type === "docs" || type === "chore" ? "docs/chore unit" : "trivial scope",
    design: type === "docs" || type === "chore" ? "docs/chore unit" : "trivial scope",
    plan: type === "docs" || type === "chore" ? "docs/chore unit" : "trivial scope",
    implement: "docs unit",
    tests: type === "docs" ? "docs unit" : scope === "trivial" ? "trivial scope" : "tests n/a",
    docs: type === "chore" ? "chore unit" : "trivial scope",
    review: type === "docs" ? "docs unit" : "trivial scope",
    release: type !== "feature" ? "not a feature" : "small scope",
  };
  const steps: string[] = [];
  const skipped: SkippedStep[] = [];
  for (const step of catalog.steps) {
    if (applies[step]) steps.push(step);
    else skipped.push({ step, reason: reasons[step] });
  }
  // #291 AC4: the per-step tiers come from the catalog's own `budget_tier` —
  // one source of truth — and the aggregate is derived from them, never a
  // second rule. A selected step without a tier fails closed.
  const tiers: StepTiers = {};
  for (const step of steps) {
    const tier = catalog.catalog[step].budget_tier;
    if (tier !== "cheap" && tier !== "strong") {
      triageFail(2, `catalog: step ${step} has no budget_tier (expected cheap or strong)`);
    }
    tiers[step] = tier;
  }
  const budget = steps.some((step) => tiers[step] === "strong") ? "strong" : "cheap";
  const fused = fusedActivity(catalog, facts.tier, steps);
  return { steps, skipped, tiers, budget, fused };
}

/**
 * The `implement` step's catalog tier — the execution tier named on per-phase
 * hand-offs (decision D1, issue #291 AC4). One source:
 * `packages/agentic-workflow/src/runner/catalog.json`.
 */
function executionTier() {
  return loadCatalog().catalog.implement.budget_tier;
}

/**
 * The phases a unit's `## Progress log` records as done: only phase-led
 * entry heads (not `next:` tails) name a done phase. A Progress log entry is
 * a markdown list item (`-`/`*`/`+`); indented lines after a blank line are
 * continuation prose, not an entry head, so they must be skipped. Within the
 * head, the `next: P<k>` suffix is stripped before matching — the `P<n>`
 * token the head itself records is the one (and only one) that counts.
 */
export function recordedPhases(doc: string): Set<number> {
  // #308: a migrated unit doc records its phases in `## Log` (`P<n>` progress
  // lines) instead of a `## Progress log`; the two shapes are read by one
  // function so the router's phase answer never depends on which one a unit has.
  const done = new Set(loggedPhases(doc));
  const body = sectionBody(doc, "Progress log");
  if (body === null) return done;
  let entryStarted = false;
  let entryEnded = false;
  for (const line of body.split("\n")) {
    // A blank line ends the entry's prose continuation.
    if (/^\s*$/.test(line)) {
      entryStarted = false;
      entryEnded = true;
      continue;
    }
    // A new entry head: a list-item marker at the column-zero start (no
    // leading whitespace — indented markers are continuation prose).
    if (/^[-*+]\s/.test(line)) {
      // If we are still in a prior entry after a blank line, that entry is
      // closed — but continuation lines across a blank line do not re-open
      // it. (The blank-line break above sets entryStarted=false.)
      entryStarted = true;
      entryEnded = false;
      // Find the first " next:" on this line (if any) and take the head
      // before it — linear scan, no re-anchoring split.  (F7: avoid the
      // quadratic split(/\s+next:.*$/i).)
      const nextIdx = line.indexOf(" next:");
      const head = nextIdx === -1 ? line : line.slice(0, nextIdx);
      // Only the entry head's own phase token may record a done phase — the
      // token that appears after the leading date and em-dash that opens
      // the entry.  A phase id cited later in prose (e.g. "diff-guard …
      // P1 and P2 are separate scoped commits") must NOT count.  (F8: accept
      // the documented `YYYY-MM-DD HH:MM — <action> — next: …`
      // form where the phase id appears after an action keyword in the head
      // before the arrow (→), not only as the first post-dash token.)
      //
      // The `next:` tail is already stripped above.  Find the arrow position
      // and restrict matching to the head portion before it.
      const arrowIdx = head.indexOf(" →");
      const headWork = arrowIdx === -1 ? head : head.slice(0, arrowIdx);
      // Match P<n> that follows the entry head's `— ` prefix.  Two cases:
      // 1) Direct: `— P<digits>` (the original anchor, e.g. `— P2 — implemented`).
      // 2) Action-word: a known action keyword followed by P<digits>, with
      //    up to 3 intervening words (e.g. `— diff guard after P1`).
      //    Closed list prevents "reverted the P2 spike" from matching
      //    (reverted is not a known action).
      const knownActions = new Set([
        "implement", "research", "design", "plan", "diff", "diff-guard",
        "diff guard", "bump", "evidence", "docs", "release", "tests",
        "re-run",
      ]);
      let found = false;
      const dashIdx = headWork.indexOf(" — ");
      if (dashIdx !== -1) {
        const after = headWork.slice(dashIdx + 3);
        // 1) Direct: P immediately after dash.
        const pMatch = /^\s*\b[Pp](\d+)/.exec(after);
        if (pMatch) {
          done.add(Number(pMatch[1]));
          found = true;
        }
        // 2) Action-word: known action keyword then P<digits>, up to
        //    3 intervening words between action and P.
        if (!found) {
          const actionMatch = /([a-zA-Z][a-zA-Z-]*(?:\s[a-zA-Z][a-zA-Z-]*)*)[\s:]+([a-zA-Z]+[\s:]+){0,3}\b[Pp](\d+)/.exec(after);
          if (actionMatch) {
            const firstWord = actionMatch[1].split(/\s/)[0];
            if (knownActions.has(firstWord.toLowerCase()) ||
                knownActions.has(actionMatch[1].toLowerCase())) {
              done.add(Number(actionMatch[3]));
            }
          }
        }
      }

    } else if (entryStarted && !entryEnded) {
      // Continuation line within an active entry — do NOT match.
    }
  }
  return done;
}

/**
 * The unfinished phases of a unit: the set of `P<n>` numbers from the unit
 * doc's `## Tasks` section that the `## Progress log` does not record.
 * Returns `null` when the doc is absent or has no `## Tasks` section
 * (untouched work — caller routes to P1). Returns all parsed phases when done
 * is empty.
 */
function unfinishedPhases(unitDir: string): Set<number> | null {
  const doc = readProject(`${unitDir}/SPEC.md`);
  if (doc === null || sectionBody(doc, "Tasks") === null) return null;
  const { phases } = parseUnitDocPhases(doc);
  if (phases.length === 0) {
    fail(1, `no parseable phase in ${unitDir}/SPEC.md — the Tasks section carries no \`P<n> —\` bullet (re-run the lane's plan step)`);
  }
  const done = recordedPhases(doc);
  return new Set(phases.map((phase) => phase.number).filter((number) => !done.has(number)));
}

/**
 * The first unfinished phase of a unit: the lowest `P<n> —` bullet in the unit
 * doc's `## Tasks` section that the `## Progress log` does not record. A Tasks
 * section that parses to no phase fails closed: the route never emits a bare
 * whole-unit command (#291 AC3). The caller handles the no-doc case (returns `null`).
 */
function firstUnfinishedPhase(unit: UnitFolder): number {
  const donePhases = unfinishedPhases(unit.dir);
  if (donePhases === null) return 1;
  const unfinished = [...donePhases].sort((a, b) => a - b);
  return Math.min(...unfinished);
}

export function runTriage(token: string, { json = false }: { json?: boolean } = {}): TriageAnswer {
  const catalog = loadCatalog();
  const profile = loadCeremonyProfile();
  const { matches, clean } = resolveUnit(token);
  if (matches.length > 1) {
    triageFail(2, `ambiguous unit: ${sanitize(clean)} matches ${matches.map((entry) => sanitize(entry.dir)).join(", ")}`);
  }
  if (matches.length === 0) {
    triageFail(2, `unit not found: ${sanitize(clean)}`);
  }
  const unitDir = matches[0].dir;
  const specPath = path.join(PROJECT, unitDir, "SPEC.md");
  let doc;
  try {
    doc = fs.readFileSync(specPath, "utf8");
  } catch {
    triageFail(2, `unit doc not found: ${unitDir}/SPEC.md`);
  }
  // Missing sections are reported against the shape the doc asserts; a doc
  // satisfying neither is judged against the legacy list (#308).
  const shape = resolveSectionShape(doc);
  const required: readonly string[] = shape === null ? UNIT_DOC_SECTIONS : (UNIT_DOC_SECTION_SHAPES as Record<string, readonly string[]>)[shape];
  const missing = required.filter((name: string) => sectionBody(doc, name) === null);
  if (missing.length > 0) {
    triageFail(2, `missing mandatory sections: ${missing.join(", ")}`);
  }
  const facts = unitFacts(doc, unitDir);
  let result = triageSteps(catalog, facts);
  // Issue #436: the ceremony profile narrows the emitted step list before any
  // hand-off. A discarded piece moves its step to `Skipped` with a recorded
  // receipt — never emitted, never an error; a `paid` declaration on a step
  // the catalog already skips is a no-expansion refusal (the profile can only
  // narrow ceremony, never expand it). `profile` is `null` when no block is
  // declared: the behavior below is today's, byte for byte.
  const profileAnswer = applyCeremonyProfile(catalog, result, profile);
  result = profileAnswer.result;
  const unitLabel = clean;
  // #294: the Relay answer is an addendum to the triage block. It is computed
  // from the packet's own state and the catalog's tiers, never inferred.
  const relay = emitsLegs(doc)
    ? relayAnswer(unitDir, matches[0].slug, { catalog, phases: phaseCountOf(unitDir) })
    : null;
  const skippedText = result.skipped.length === 0
    ? "none"
    : result.skipped.map((entry) => `${entry.step}: ${entry.reason}`).join(", ");
  if (!json) {
    process.stdout.write(
      `TRIAGE — ${unitLabel} (${facts.type})\n` +
      `Steps: ${result.steps.join(", ")}\n` +
      `Tiers: ${result.steps.map((step) => `${step}: ${result.tiers[step]}`).join(", ")}\n` +
      `Skipped: ${skippedText}\n` +
      // Issue #436: an additive annotation — the fixed line-prefix parsers
      // read named lines only, so this line is invisible to them (the same
      // pattern as the `Fused:` line below).
      (profile === null ? "" : `Profile: ${profileAnswer.applied.length} applied, ${profileAnswer.refused.length} refused (${CEREMONY_PROFILE_CONTRACT_ID} — ${profile.source})\n`) +
      `Budget: ${result.budget}\n` +
      // Issue #434: an additive annotation — the fixed line-prefix parsers
      // (unit-cycle, unit-lineage) read named lines only, so the extra line is
      // invisible to them while the block still records the pass's shape.
      (result.fused === null ? "" : `Fused: ${result.fused.join(" + ")} — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)\n`) +
      (relay === null ? "" : `${relayLines(relay).join("\n")}\n`),
    );
  }
  const answer: TriageAnswer = { unit: unitLabel, type: facts.type, steps: result.steps, skipped: result.skipped, tiers: result.tiers, budget: result.budget, relay: null };
  // The `profile` key exists only when a profile is declared, so a consumer
  // distinguishes a profiled run from the unprofiled default by key presence.
  if (profile !== null) answer.profile = { contract: CEREMONY_PROFILE_CONTRACT_ID, source: profile.source, applied: profileAnswer.applied, refused: profileAnswer.refused };
  // The `fused` key exists only when the pass actually fuses, so a consumer
  // distinguishes the fused run from the separated one by key presence.
  if (result.fused !== null) answer.fused = { steps: result.fused };
  answer.relay = relay;
  return answer;
}

function main(argv: string[]): void {
  const args = argv.slice(2).filter((arg) => arg !== "");
  // The universal tier flags are the bin's, not this router's: the bin strips
  // `--debug`/`--profile` before dispatch but hands the rest through untouched
  // (they are this module's args here), so `--quiet`/`--debug` beside `--help`
  // still answer help instead of falling into the argument-count refusals —
  // help is a question about the contract, and the flags that shape stderr
  // verbosity do not change the answer (issue #424's one-strip rule, honored
  // on both sides of the dispatch seam).
  const meaningful = args.filter((arg: string) => arg !== "--quiet" && arg !== "--debug" && arg !== "--profile");
  if (meaningful.length === 1 && (meaningful[0] === "--help" || meaningful[0] === "-h")) {
    process.stdout.write(USAGE);
    return;
  }
  if (meaningful[0] === "--triage") {
    const triageArgs = meaningful.slice(1);
    if (triageArgs.length < 1 || triageArgs.length > 2 || (triageArgs.length === 2 && triageArgs[1] !== "--json")) {
      fail(1, "usage: agentic-workflow unit-route --triage <unit> [--json]");
    }
    const result = runTriage(triageArgs[0], { json: triageArgs[1] === "--json" });
    if (triageArgs[1] === "--json") {
      process.stdout.write(JSON.stringify(result) + "\n");
    }
    return;
  }
  if (meaningful.length === 0) fail(1, "usage: agentic-workflow unit-route <unit|issue>");
  if (meaningful.length > 1) fail(1, `usage: agentic-workflow unit-route <unit|issue> — expected exactly one argument, got ${meaningful.length}`);

  print(computeRoute(meaningful[0]));
}

/**
 * The tracked-issue resolution for a token with no matching unit folder:
 * `null` when the token is not numeric or no surface tracks the number,
 * otherwise the same record `computeRoute` answers for it (issue #757 — the
 * fix-index bridge first, then the roadmap's own issue references, F34's
 * plan-from-issue route). Pure — it never fails the process — so the lane
 * driver keeps its own refusal frame while routing stays single-owned (#669
 * D4/D6: no second router; `computeRoute` itself delegates to this one).
 */
export function resolvePlanFromIssue(clean: string): RouteAnswer | null {
  const numeric = /^\d+$/.test(clean);
  if (numeric && fixIndexIssues().has(clean)) {
    const command = `/unit-lane --fix ${clean}`;
    return { unit: clean, status: "pending", route: "plan-from-issue", command, openCount: 0, rows: [], readSet: readSetFor("docs/fix", [], ["README.md"]), reviewCycles: 0, ledgerSize: 0, relay: null };
  }
  // A roadmap row's own issue number is the other tracked-issue surface this
  // command documents, so it resolves instead of dead-ending (F34).
  if (numeric && roadmapIssues().has(clean)) {
    const command = `/unit-lane --from-issue ${clean}`;
    return { unit: clean, status: "pending", route: "plan-from-issue", command, openCount: 0, rows: [], readSet: readSetFor(ROADMAP_DIR, [], [ROADMAP_FILE]), reviewCycles: 0, ledgerSize: 0, relay: null };
  }
  return null;
}

/**
 * The route one unit takes now, as a plain record — the same answer `main`
 * prints. Extracted so the lane driver (`flow.mjs`) consumes the router's
 * decision instead of keeping a second one (issue #669 D6): a second router is
 * exactly the drift this repository refuses.
 *
 * Failure paths are the printer's own (`fail`/exits): a caller that needs the
 * process alive reads the record, never the printer.
 */
export function computeRoute(token: string): RouteAnswer {
  const { matches, clean } = resolveUnit(token);

  if (matches.length > 1) {
    fail(2, `ambiguous unit: ${sanitize(clean)} matches ${matches.map((entry) => sanitize(entry.dir)).join(", ")}`);
  }

  // No unit folder: a tracked issue routes from the issue, not from a ledger.
  if (matches.length === 0) {
    const planFromIssue = resolvePlanFromIssue(clean);
    if (planFromIssue !== null) return planFromIssue;
    fail(1, `unknown unit: ${sanitize(clean)}`);
  }

  const unit = matches[0];
  const ledgerPath = `${unit.dir}/review-findings.md`;
  const ledger = readProject(ledgerPath) ?? "";
  // #308: a migrated unit doc carries its OPEN rows in `## Findings`; the side
  // ledger is the legacy carrier. The doc is probed first, and a doc with the
  // section owns the answer — a unit never reads both carriers.
  const doc = readProject(`${unit.dir}/SPEC.md`) ?? "";
  const rows = sectionText(doc, "Findings") !== null ? findingsRows(doc) : openRows(ledger);
  const status = (unit.kind === "fix" ? fixIndexStatus(unit.number) : roadmapStatus(unit.number)) ?? "absent";

  let route: Route;
  let command: string;
  let selected: LedgerRow[];
  if (rows.some((row) => routeOfRow(row) === "replan")) {
    route = "replan";
    selected = rows.filter((row) => routeOfRow(row) === "replan");
    command = unit.kind === "fix" ? `/unit-lane --fix ${unit.number}` : `/unit-lane ${unit.slug}`;
  } else if (rows.some((row) => routeOfRow(row) === "decision")) {
    route = "decision";
    selected = rows.filter((row) => routeOfRow(row) === "decision");
    command = "decision required — stop and surface to the user";
  } else if (rows.some((row) => routeOfRow(row) === "product")) {
    // #293 AC1: a product-owned row is lane repair work, not fold work. The
    // command mirrors the replan route's per-kind lane invocation, executable
    // as typed (CLASSIFY.md's owner table).
    route = "product";
    selected = rows.filter((row) => routeOfRow(row) === "product");
    command = unit.kind === "fix" ? `/unit-lane --fix ${unit.number}` : `/unit-lane ${unit.slug}`;
  } else if (rows.length > 0) {
    route = "fold";
    selected = rows;
    command = "/fold-findings";
  } else if (status === "done") {
    // The work is finished; the only step left is the merge gate. Routing here to
    // `/execute-phase` sent an operator at a fully-ticked unit (F24). The tier
    // gates the closeout (unit 974 S3, #829): a `standard` unit closes
    // receipt-only on the machine gate; `high` keeps the `/audit-pr` session.
    route = "close-out";
    selected = [];
    command = closeoutCommand(recordedTier(doc));
  } else if (status === "absent") {
    // A known unit whose status source is gone — the index row is removed only
    // after the merge — is archived, not pending work (F32). The `next:` prose
    // names what was observed, so a unit whose row was never written is visible
    // instead of silent.
    route = "historical";
    selected = [];
    command = "nothing to do — the unit is archived: its status source is gone (merge state lives in the forge)";
  } else if (status === "pending") {
    // The fixes legend's `pending` is *registered, not triaged* (issue #921): a
    // unit doc may already exist, but nothing is planned yet. Routing it to the
    // executor would run a phase the triage never cut, so the lane — which
    // re-triages and cuts the SPEC — owns the next step.
    route = "plan-from-issue";
    selected = [];
    command = unit.kind === "fix" ? `/unit-lane --fix ${unit.number}` : `/unit-lane ${unit.slug}`;
  } else {
    route = "execute";
    selected = [];
    // #291 AC3/AC4: the hand-off names exactly one phase and the execution
    // tier — never the bare whole-unit command. Whole-unit mode survives only
    // as an explicit operator choice (`execute-phase`'s own §7).
    // Close-out keys on the status alone (the branch above): a `done` unit
    // routes to the merge gate whether or not its Progress log records every
    // phase. F31/P6: a unit whose status is NOT "done" (e.g. "defined",
    // "in-progress") with all phases recorded is an ambiguous boundary — not
    // finished (can't audit), no unfinished phases (can't execute) — fail
    // closed. F40: no doc / no `## Tasks` is untouched work — route to P1.
    const unfinished = unfinishedPhases(unit.dir);
    if (unfinished === null) {
      // No doc or no `## Tasks` section — untouched work, P1.
      route = "execute";
      selected = [];
      const phase = firstUnfinishedPhase(unit);
      const tier = executionTier();
      command = unit.kind === "fix"
        ? `/execute-phase --fix ${unit.number} P${phase} (tier: ${tier})`
        : `/execute-phase ${unit.slug} P${phase} (tier: ${tier})`;
    } else if (unfinished.size === 0) {
      // All phases done but status not "done" (checked above at line :733) —
      // refuse; the operator must settle the index/roadmap status first.
      fail(1, `unit ${unit.dir} has all phases recorded but status is '${sanitize(status)}' (not 'done') — settle the index or roadmap status before routing to close-out`);
    } else {
      // Incomplete phases — proceed to execute.
      const phase = firstUnfinishedPhase(unit);
      const tier = executionTier();
      command = unit.kind === "fix"
        ? `/execute-phase --fix ${unit.number} P${phase} (tier: ${tier})`
        : `/execute-phase ${unit.slug} P${phase} (tier: ${tier})`;
    }
  }

  // A doc that owns its open rows (`## Findings` present, #308) also owns the
  // review-cycle record, so both carriers are in the read set beside it; a
  // legacy unit still reads its side ledger and its progress log.
  const docOwnsLedger = sectionText(doc, "Findings") !== null;
  const base = docOwnsLedger
    ? ["SPEC.md"]
    : route === "replan" || route === "decision" || route === "product" || route === "fold"
      ? ["review-findings.md", "SPEC.md", "ACCEPTANCE.md"]
      : ["SPEC.md", "progress.md"];
  const readSet = readSetFor(unit.dir, selected, base);

  const rowIds = rows.map((row) => row.id);
  // Review cycles (S9 b): the `## Log` `R<n>` lines the unit's own record
  // carries (`- **R1** — …`, the `log-kind@1` receipt row). Cycle count is
  // context for an informed override, never the health metric (#318 S4).
  const reviewCycles = (doc.match(/^\s*[-*]\s*\*\*R\d+\*\*/gm) ?? []).length;
  // Ledger size (S9 5): the carrier the fold queue actually reads — the doc
  // itself for a migrated unit, the legacy side ledger otherwise.
  const ledgerSize = Buffer.byteLength(docOwnsLedger || !exists(ledgerPath) ? doc : ledger, "utf8");
  // #294: the execute hand-off names the Relay bootstrap when a pi-web session
  // is present, and the per-phase command stays printed in both cases — Relay
  // is an enhancement of the seam, never a hard dependency.
  const relay = route === "execute" && emitsLegs(doc)
    ? relayAnswer(unit.dir, unit.slug, { catalog: loadCatalog(), phases: phaseCountOf(unit.dir), command })
    : null;
  return {
    unit: unit.slug,
    status,
    route,
    command,
    openCount: rows.length,
    rows: rowIds,
    readSet,
    reviewCycles,
    ledgerSize,
    relay,
  };
}

function print({ unit, status, route, command, openCount, rows, readSet, reviewCycles, ledgerSize, relay = null }: RouteAnswer): void {
  if (!ROUTES.includes(route)) fail(1, `internal error: unknown route ${sanitize(route)}`);
  const shown = readSet.slice(0, READ_SET_MAX);
  const remainder = readSet.length - shown.length;
  const record = { unit, status, route, rows, readSet, command };
  const lines = [
    `UNIT ROUTE — ${sanitize(unit)}`,
    `unit: ${sanitize(unit)}`,
    `status: ${sanitize(status)}`,
    `open-rows: ${openCount}`,
    `review-cycles: ${reviewCycles ?? "n/a"}`,
    `ledger-size: ${ledgerSize ?? "n/a"} bytes`,
    `route: ${route}`,
    `next: ${sanitize(command)}`,
    `rows: ${rows.length ? rows.map((id: string) => sanitize(id)).join(" ") : "none"}`,
    `read-set (${readSet.length}):`,
    ...(shown.length ? shown.map((entry: string) => `  ${sanitize(entry)}`) : ["  (none)"]),
    ...(remainder > 0 ? [`  … and ${remainder} more`] : []),
    `fingerprint: ${fingerprint(record)}`,
    ...(relay === null ? [] : relayLines(relay)),
  ];
  process.stdout.write(`${lines.join("\n")}\n`);
}

/**
 * CLI entry: the arguments after `agentic-workflow unit-route`.
 *
 * The read path prints its block and returns; the failure paths exit with the
 * module's own code (`fail`/`triageFail`). Nothing here sets an exit code of its
 * own, so a caller sees exactly what the script this module replaces printed.
 *
 * @param {string[]} args
 */
export function run(args: string[]): void {
  main([process.argv[0], process.argv[1], ...args]);
}
