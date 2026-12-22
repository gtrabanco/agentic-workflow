
/**
 * unit-lineage — the machine surface of audit-pr's pre-execution lineage
 * gate (gate 1 of `skills/audit-pr/references/02_CLOSURE_AND_SCOPE_GATES.md`).
 *
 * The gate was prose end to end: the lane-era/legacy discriminator, the
 * triage-block currency check, and the obligation-closure rules existed as
 * sentences a reviewer re-implemented by hand — review findings F4/F5/F6/F7 on
 * fix/285 were answered with prose, and the cycle-4 review (F9–F13) rejected
 * that fold: the rules had no reader and no test. This module is that runtime.
 *
 * Discriminator (F10): the lane-era/legacy split is keyed on **evidence, not on
 * an author-controlled artifact**. The legacy path is entered only when the
 * unit's `progress.md` carries a plan receipt whose digest re-derives
 * (`pre-execution-snapshot.mjs verify --stage plan` exits 0 over the bound
 * bytes); a receipt that does not re-derive is never a pass — the check falls
 * through to the lane-era checks, so a planted or stale `progress.md` cannot
 * buy a weaker gate.
 *
 * Byte binding (F9): the lane-era currency check compares the unit doc's pasted
 * `## Triaged steps` block with the block `unit-route.mjs --triage` re-derives
 * from the doc's own facts. Triage output is a pure function of the unit doc's
 * bytes, so any tampering changes the re-derived lines and the check answers
 * BLOCKED — no separate digest surface is needed (the earlier "frozen digest
 * anchor" wording named a digest `unit-route.mjs` never emitted and is
 * retracted).
 *
 * Obligations (F11): the ledger — `### Obligations` inside the unit doc
 * (embedded shape) or `planning-obligations.md` (separate-file shape, never
 * both) — must carry ≥1 row, every row `verified` or an explicit `n/a:`.
 * Absent, empty, or open rows answer BLOCKED naming the ids.
 *
 * Fixed verdicts on stdout; diagnostics on stderr:
 *   LINEAGE OK — legacy (plan receipt re-derives) · obligations closed (<n>)
 *   LINEAGE OK — lane-era (triage block re-derives) · obligations closed (<n>)
 *   LINEAGE BLOCKED — <reason>        followed by  → Next: <route>
 *   LINEAGE N/A — <reason>            (branch mode: nothing to verify)
 *
 * Two stages (issue #842): the verdict judges the ledger at the moment the
 * ceremony piece is due. `plan` — the piece is due and the ledger must exist and
 * declare itself (a row may still be `planned`, or carry an evidenced `n/a`) — is
 * the push-time and producer-time verdict. `close` — every row `verified` or an
 * evidenced `n/a` — is the merge-gate verdict and stays the default, so
 * `audit-pr`'s recipe reads exactly what it read before. The `n/a` evidence rule
 * is LEDGERS.md §2's: the status cell carries the reason inline (`n/a: …`) or the
 * row carries a real evidence cell; the row shape (nine cells) is refused by
 * name, never silently dropped — the relay's reader used to be the only one
 * enforcing that.
 *
 * One reader (issue #842, `IR1`): this module is the only implementation of the
 * obligations rule. `relay/Packet.mjs` imports `obligationsVerdict` for its own
 * block instead of parsing a second time.
 *
 * Branch resolution (`--branch`): the push-time gate step does not know the unit
 * id, so the gate derives it from the branch the checkout is on — `<type>/<n>-…`
 * resolves the unit folder whose name starts with that number, scoped to the
 * tree the branch type names. A branch that resolves no unit is not a failure:
 * the step answers `LINEAGE N/A` and exits 0.
 *
 * Usage: runner unit-lineage (--unit <slug> | --branch)
 *          [--root <dir>] [--stage plan|close] [--json]
 * Exit: 0 OK · 1 BLOCKED · 2 usage/resolve error.
 */

import { spawnSync } from "node:child_process";
import type { SpawnSyncOptions } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { parseUnitDocPhases, sectionBounds } from "../runner/unit-doc-phases.ts";
import { spawnCrateEntry } from "../crate-entry.ts";
import { compute as computeNeedsInput, render as renderNeedsInput } from "../runner/sensors/needs-input.ts";

/** One obligation ledger row as the reader sees it. */
export interface ObligationRow {
  readonly id: string;
  readonly status: string;
  readonly evidence: string;
  readonly cells: number;
  readonly malformed?: { readonly got: number; readonly want: number };
}

/** A parsed ledger table: present or not, with its rows and header width. */
export interface ObligationTable {
  readonly present: boolean;
  readonly rows?: readonly ObligationRow[];
  readonly headerCells?: number;
}

/** The unit's ledger: `source` names the home the rows came from. */
export interface ObligationLedger extends ObligationTable {
  readonly source: string;
  readonly ok?: boolean;
  readonly reason?: string;
}

/** The verdict at one stage. */
export interface ObligationVerdict {
  readonly ok: boolean;
  readonly stage: string;
  readonly count: number;
  readonly verified: number;
  readonly notApplicable: number;
  readonly open: readonly ObligationRow[];
  readonly faults: readonly string[];
  readonly reason: string;
  readonly source?: string;
}

/** What `obligationsVerdict` reads: the unit doc, its optional separate ledger, and the stage. */
export interface ObligationsVerdictInput {
  doc: string;
  separateLedgerText?: string | null;
  stage?: string;
}

/** The unit a branch names, or the ambiguous matches, or null. */
export type BranchUnit =
  | { slug: string; dir: string; kind: string }
  | { ambiguous: readonly string[] }
  | null;

/** The options `main` accepts (`root` re-points the default repository). */
export interface UnitLineageOptions {
  root?: string;
}

/**
 * The runner's bin: the two runtime commands this gate re-derives its verdict
 * with (the router's triage block and the receipt verifier) live in the crate,
 * so the gate spawns them there instead of assuming a `scripts/` copy in the
 * project it judges.
 */
const BIN = fileURLToPath(new URL("../../bin/agentic-workflow.ts", import.meta.url));

/** Run one crate command through the entry resolver: the binary answers itself
 *  when embedded, the script under the runtime in source mode (unit 1011 F2). */
function spawnCrate(rest: readonly string[], options: SpawnSyncOptions): { status: number | null; stdout: string; stderr: string } {
  return spawnCrateEntry(rest, { spawn: spawnSync, options, binPath: BIN }) as unknown as { status: number | null; stdout: string; stderr: string };
}

/** Unescaped-pipe cell split — a markdown table escapes a literal `\|`. */
const CELL_RE = /(?<!\\)\|/;

/** The three triage lines the currency check compares, verbatim. */
const TRIAGE_LINE_NAMES: readonly string[] = ["Steps", "Skipped", "Budget"];

/** The block markers a lane pastes verbatim, compared byte for byte (fix #1002 S4). */
const PRINTED_BLOCK_MARKERS: readonly string[] = ["TRIAGE —", "open-questions@1"];

/** The two moments the verdict can judge (issue #842), in display order. */
export const OBLIGATION_STAGES: readonly string[] = Object.freeze(["plan", "close"]);

/** Cell values that carry no evidence (`n/a` needs one — LEDGERS.md §2). */
const NO_EVIDENCE = new Set(["", "—", "-", "n/a"]);

/** The branch prefixes that scope unit resolution to one tree. */
const BRANCH_TREES: Readonly<Record<string, string>> = Object.freeze({ fix: "docs/fix", feat: "docs/features", feature: "docs/features" });

/** Body of a `## <name>` section (after its heading line), or `null`.
 *  Delegates to the shared fence-aware reader (`unit-doc-phases.sectionBounds`):
 *  a fenced block inside the section never truncates it — the
 *  fence-blind inline copy this replaces is the F37/F38/F39 defect class
 *  (unit 84, issue #315 S3 pin). */
export function sectionBody(text: string, name: string): string | null {
  const bounds = sectionBounds(text, name);
  if (bounds === null) return null;
  const after = text.indexOf("\n", bounds[0]) + 1;
  return text.slice(after, bounds[1]);
}

/** The first fenced code block inside a section body, or `null`. */
function firstFencedBlock(body: string | null): string | null {
  const m = /```[^\n]*\n([\s\S]*?)```/.exec(body ?? "");
  return m ? m[1] : null;
}

/**
 * Parse the pasted `## Triaged steps` block of a unit doc: the `Steps:` /
 * `Skipped:` / `Budget:` lines, or `null` when the block or any line is missing.
 */
export function parseTriagedBlock(doc: string): Record<string, string> | null {
  const body = sectionBody(doc, "Triaged steps");
  const block = body === null ? null : firstFencedBlock(body);
  if (block === null) return null;
  const lines: Record<string, string> = {};
  for (const name of TRIAGE_LINE_NAMES) {
    const line = block.split("\n").find((l) => l.startsWith(`${name}:`));
    if (!line) return null;
    lines[name] = line.trim();
  }
  return lines;
}

/** Body of a `### <name>` subsection (to the next `###`/`##` heading), or `null`. */
function subsectionBody(text: string, name: string): string | null {
  const m = new RegExp(`^### ${name}\\s*$`, "m").exec(text);
  if (!m) return null;
  const rest = text.slice(m.index + m[0].length);
  // The section ends at the nearest `###` or `##` heading, whichever comes
  // first. Preferring the first `###` found anywhere swallowed every `##`
  // section up to a much later subsection, so a reader would parse another
  // section's table as its own rows — an obligation ledger read the Findings
  // table and reported its ids as open obligations.
  const next = /^#{2,3} /m.exec(rest);
  return next ? rest.slice(0, next.index) : rest;
}

const isObligationHeader = (cells: readonly string[]): boolean => (cells[0] ?? "").trim() === "obligation-id";
const isSeparatorRow = (cells: readonly string[]): boolean => cells.every((c) => /^:?-{2,}:?$/.test(c.trim()));

/** One table line's cells, boundary pipes removed (`\|` is a literal pipe). */
function cellsOfLine(line: string): string[] {
  const cells = line.trim().split(CELL_RE).map((c) => c.trim());
  // the boundary pipes produce empty edge cells; drop them so cell 0 is the
  // first column and the last cell is the status column
  if (cells[0] === "") cells.shift();
  if (cells[cells.length - 1] === "") cells.pop();
  return cells;
}

/**
 * Parse obligation table rows. A row is `{ id, status, evidence, cells }`; the
 * closure decision belongs to `classifyObligations`, which knows the stage. The
 * `obligation-id` column must be `O\d+` or `AC-<name>`; `n/a` in that column is a
 * contract violation (the `status` column is the sole closure signal per
 * LEDGERS.md). A row that does not carry every column the table's own header
 * declares is reported as `{ malformed: { got, want } }` instead of being
 * silently reshaped — a dropped row is an unverified obligation hiding behind a
 * PASS, and a short row is read with its status in the wrong cell.
 */
export function parseObligationTable(text: string | null | undefined): ObligationTable {
  if (text === null || text === undefined) return { present: false };
  const lines = String(text).split("\n");
  const headerIndex = lines.findIndex((line) => {
    if (!line.trim().startsWith("|")) return false;
    return isObligationHeader(cellsOfLine(line));
  });
  if (headerIndex === -1) return { present: false };
  const headerCells = cellsOfLine(lines[headerIndex]).length;
  const rows: ObligationRow[] = [];
  // A markdown table ends at the first line that is not a row. Without this the
  // reader swallowed every later table in the same section (a ledger followed by
  // the Evidence table answered `carries 5 cells` — a valid document refused).
  for (const line of lines.slice(headerIndex + 1)) {
    if (!line.trim().startsWith("|")) break;
    const cells = cellsOfLine(line);
    if (cells.length < 2 || isSeparatorRow(cells)) continue;
    if (cells.length !== headerCells) {
      rows.push({ id: cells[0] || "(blank id)", status: "", evidence: "", cells: cells.length, malformed: { got: cells.length, want: headerCells } });
      continue;
    }
    // Only the status column determines closure (LEDGERS.md: `obligation-id`
    // is reserved for O\d+/AC-<name>; n/a there is a contract violation)
    rows.push({
      id: cells[0] || "(blank id)",
      status: cells[cells.length - 1] || "",
      evidence: cells[cells.length - 2] || "",
      cells: cells.length,
    });
  }
  return { present: true, rows, headerCells };
}

/**
 * Whether one row closes at `stage` — the two-stage rule of issue #842.
 *
 *   · a malformed row never closes (its columns cannot be read);
 *   · `verified` closes at both stages (a row may be verified before the unit is);
 *   · `planned` closes only at `plan` — it is a declaration, not a receipt;
 *   · an `n/a` row closes only with evidence in the row itself: the reason
 *     inline in the status cell (`n/a: <reason>`) or a real evidence cell
 *     (`path:line`, a ledger row, a cited contract) — LEDGERS.md §2;
 *   · everything else — blank, `in-progress`, `deferred`, an unknown token —
 *     never closes.
 */
function rowCloses(row: ObligationRow, stage: string): boolean {
  if (row.malformed !== undefined) return false;
  const status = row.status.trim();
  if (/^verified$/i.test(status)) return true;
  if (/^n\/a\b/i.test(status)) {
    const inlineReason = /^n\/a\s*:\s*\S/i.test(status);
    const evidence = row.evidence.trim();
    return inlineReason || !NO_EVIDENCE.has(evidence.toLowerCase());
  }
  return stage === "plan" && /^planned$/i.test(status);
}

/** The rows a stage refuses, malformed ones included and named first. */
function openRows(rows: readonly ObligationRow[], stage: string): ObligationRow[] {
  return rows.filter((row) => !rowCloses(row, stage));
}

/**
 * Classify the ledger at `stage` (default `close`): `{ ok, stage, count,
 * verified, notApplicable, open, faults, reason }`. Absent and empty ledgers
 * refuse at both stages — the "no obligations" answer is an explicit row, never
 * an absent section. `faults` is the machine list; `reason` is its one-line
 * rendering.
 */
export function classifyObligations(ledger: ObligationLedger, stage = "close"): ObligationVerdict {
  const refuse = (reason: string): ObligationVerdict => ({ ok: false, stage, count: 0, verified: 0, notApplicable: 0, open: [], faults: [reason], reason });
  if (ledger.ok === false) return refuse(ledger.reason ?? "pre-classification check failed");
  if (!ledger.present) return refuse("no obligation ledger found (neither the embedded `### Obligations` section nor planning-obligations.md)");
  const ledgerRows = ledger.rows ?? [];
  if (ledgerRows.length === 0) return refuse("the obligation ledger is empty (zero rows) — a vacuous ledger cannot demonstrate closure; if there are truly no obligations, carry a single `n/a: <reason>` row");
  let verified = 0;
  let notApplicable = 0;
  for (const row of ledgerRows) {
    if (row.malformed !== undefined) continue;
    if (/^verified$/i.test(row.status.trim())) verified += 1;
    else if (/^n\/a\b/i.test(row.status.trim())) notApplicable += 1;
  }
  const open = openRows(ledgerRows, stage);
  if (open.length > 0) {
    const malformed = open.filter((row): row is ObligationRow & { malformed: { readonly got: number; readonly want: number } } => row.malformed !== undefined);
    const unevidenced = open.filter((row) => row.malformed === undefined && /^n\/a\b/i.test(row.status.trim()));
    const undeclared = open.filter((row) => row.malformed === undefined && !/^n\/a\b/i.test(row.status.trim()));
    const faults: string[] = [];
    for (const row of malformed) {
      faults.push(`a table row carries ${row.malformed.got} cells; the table's header declares ${row.malformed.want} (escape a literal pipe as \\|)`);
    }
    // An `n/a` row that is open is open for exactly one reason — it declares no
    // evidence — so it keeps its own fault line instead of dissolving into the
    // group: the distinction is the reader's whole point (LEDGERS.md §2).
    for (const row of unevidenced) faults.push(`${row.id}: n/a without evidence`);
    if (undeclared.length > 0) {
      faults.push(
        stage === "plan"
          ? `obligation rows this stage cannot accept (a row must be \`planned\`, \`verified\`, or an evidenced \`n/a\`): ${undeclared.map((r) => r.id).join(", ")}`
          : `open obligation rows: ${undeclared.map((r) => r.id).join(", ")}`,
      );
    }
    return { ok: false, stage, count: ledgerRows.length, verified, notApplicable, open, faults, reason: faults.join("; ") };
  }
  return { ok: true, stage, count: ledgerRows.length, verified, notApplicable, open: [], faults: [], reason: "" };
}

/**
 * The unit's obligation ledger: the embedded `### Obligations` unit-doc section
 * first, then the separate `planning-obligations.md` file (never both).
 */
export function obligationLedger(doc: string, separateFileText: string | null): ObligationLedger {
  const embedded = parseObligationTable(subsectionBody(doc, "Obligations"));
  if (embedded.present) {
    // "never both" — reject if a second shape is also present (LEDGERS.md)
    if (separateFileText !== null) {
      const separate = parseObligationTable(separateFileText);
      if (separate.present) {
        return { source: "both", present: true, rows: [],
          ok: false, reason: "never both: embedded and separate-file ledgers present simultaneously" };
      }
      // Separate has content but no valid table — use embedded (n/a note is a discharge)
      return { source: "embedded", ...embedded };
    }
    return { source: "embedded", ...embedded };
  }
  const separate = parseObligationTable(separateFileText);
  if (separate.present) return { source: "separate", ...separate };
  // a separate-file ledger may also discharge its duties with an `n/a:` note
  if (separateFileText !== null && /^n\/a\b/im.test(separateFileText)) {
    return { source: "separate", present: true, rows: [] };
  }
  return { source: "absent", present: false, rows: [] };
}

/** The differing triage line names, in fixed order — empty when identical. */
export function compareTriagedLines(
  pasted: Record<string, string> | null,
  rederived: Record<string, string> | null,
): string[] {
  if (pasted === null || rederived === null) return [...TRIAGE_LINE_NAMES];
  return TRIAGE_LINE_NAMES.filter((name) => (pasted[name] ?? "") !== (rederived[name] ?? ""));
}

/**
 * Whether the document carries plan outputs — the due-condition the plan-close
 * chokepoint and the pi guard both read (issue #842 S2/S8).
 *
 * The templates print `## Tasks` and `## Triaged steps` at creation time, so
 * heading presence is not plan output: a design-stage document carries both
 * headings and no plan. The plan exists when **the triage block is pasted** (the
 * `Steps:`/`Skipped:`/`Budget:` lines inside its first fenced block) **and**
 * `## Tasks` names at least one `P<n>` bullet.
 */
export function planOutputsPresent(doc: string): boolean {
  if (parseTriagedBlock(doc) === null) return false;
  // The phase bullets are read by the one owner of that grammar, never a second
  // regex: a fenced example of a bullet is quoted text, not a plan.
  return parseUnitDocPhases(doc).phases.length > 0;
}

/**
 * The one obligations verdict both the lineage gate and the relay read
 * (issue #842 S5/S6). `plan` is the producer-time and push-time stage; `close`
 * is the merge gate's and stays the default.
 */
export function obligationsVerdict({ doc, separateLedgerText = null, stage = "close" }: ObligationsVerdictInput): ObligationVerdict {
  const ledger = obligationLedger(doc, separateLedgerText);
  const verdict = classifyObligations(ledger, stage);
  return { ...verdict, source: ledger.source };
}

/* ----------------------------- impure CLI layer ---------------------------- */

let REPO_ROOT = process.cwd();

/** The project this gate judges: `--root`, else the working directory the bin passes. */
function setRoot(dir: string | undefined): void {
  if (dir) REPO_ROOT = path.resolve(dir);
}

function fail(code: number, message: string): never {
  process.stderr.write(`UNIT-LINEAGE ERROR — ${message}\n`);
  process.exit(code);
}

function resolveUnitDir(root: string, token: string): { dir: string; slug: string; kind: string } {
  const clean = token.replace(/^docs\/(?:features|fix)\//, "").replace(/\/+$/, "");
  const matches: string[] = [];
  for (const dir of ["docs/fix", "docs/features"]) {
    const full = path.join(root, dir, clean);
    if (fs.existsSync(path.join(full, "SPEC.md"))) matches.push(full);
  }
  if (matches.length === 0) {
    // suffix match, as `unit-route.mjs` resolves tokens
    for (const dir of ["docs/fix", "docs/features"]) {
      let entries: fs.Dirent[] = [];
      try {
        entries = fs.readdirSync(path.join(root, dir), { withFileTypes: true });
      } catch {
        continue;
      }
      for (const entry of entries) {
        if (!entry.isDirectory() || entry.name.startsWith("_")) continue;
        if (entry.name.endsWith(`/${clean}`) || entry.name === clean) continue;
        if (clean.length >= 4 && entry.name.includes(clean) === false) continue;
        const full = path.join(root, dir, entry.name);
        if (entry.name.endsWith(clean) && entry.name !== clean && fs.existsSync(path.join(full, "SPEC.md"))) matches.push(full);
      }
    }
  }
  if (matches.length === 0) fail(2, `unit not found: ${clean} (no docs/fix or docs/features folder carries a SPEC.md)`);
  if (matches.length > 1) fail(2, `ambiguous unit: ${clean} matches ${matches.join(", ")}`);
  return { dir: matches[0], slug: path.basename(matches[0]), kind: matches[0].includes(`${path.sep}docs${path.sep}fix`) ? "fix" : "feature" };
}

/** Run `unit-route.mjs --triage` over the unit and parse its fixed block. */
function rederiveTriage(root: string, slug: string): { lines?: Record<string, string>; block?: string; error?: string } {
  const r = spawnCrate(["unit-route", "--triage", slug], {
    cwd: root, encoding: "utf8", timeout: 60000, env: { ...process.env, UNIT_ROUTE_REPO: root },
  });
  if (r.status !== 0) {
    return { error: (r.stderr || `unit-route --triage exited ${r.status}`).trim() };
  }
  const lines: Record<string, string> = {};
  for (const name of TRIAGE_LINE_NAMES) {
    const line = r.stdout.split("\n").find((l) => l.startsWith(`${name}:`));
    if (!line) return { error: `unit-route --triage printed no ${name}: line` };
    lines[name] = line.trim();
  }
  return { lines, block: r.stdout };
}

/** One pasted block: its marker name and the lines it carries, trailing blanks trimmed. */
interface PastedBlock {
  readonly name: string;
  readonly body: string;
}

/**
 * The blocks a pasted print obligation covers: the `TRIAGE —` block and any
 * fenced `open-questions@1` block. A block with no marker is not a print
 * obligation — prose that quotes a block's name is never compared.
 */
export function printedBlocks(text: string, sectionName: string): PastedBlock[] {
  const body = sectionBody(text, sectionName);
  const block = body === null ? null : (firstFencedBlock(body) ?? body);
  if (block === null) return [];
  const lines = block.replace(/\s+$/u, "").split("\n");
  const marker = lines[0].trim();
  if (!PRINTED_BLOCK_MARKERS.some((prefix) => marker.startsWith(prefix))) return [];
  return [{ name: marker.startsWith("TRIAGE") ? "Triaged steps" : marker, body: lines.map((line) => line.trimEnd()).join("\n") }];
}

/** The relay addendum lines — packet state, never part of the print obligation. */
const RELAY_ADDENDUM_LINES: readonly string[] = ["relay:", "relay-seam:", "relay-next:"];

/** The pasted block's lines the print obligation compares: non-empty, never the
 *  relay addendum (packet state the emitter re-derives on every read). */
function printObligationLines(body: string): string[] {
  return body
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line) => line.trim() !== "" && !RELAY_ADDENDUM_LINES.some((prefix) => line.startsWith(prefix)));
}

/** The block's required lines: the header and the currency-critical fields the
 *  lane-era currency check reads — a pasted block lacking one is drift. */
const TRIAGE_REQUIRED_LINES: readonly string[] = ["TRIAGE —", "Steps:", "Skipped:", "Budget:"];

/**
 * The print-drift verdict for a unit doc (fix #1002 S4). A block the runner
 * emits and the model pastes is compared byte for byte against the machine's
 * own re-derivation; a block that differs in a line the currency check never
 * parses (the `TRIAGE —` header, a tier, an open-questions row) is a
 * `print-drift` finding naming the block, never a pass.
 */
export function printDriftFindings(root: string, doc: string, slug: string, triageBlock: string | undefined): string[] {
  const findings: string[] = [];
  if (triageBlock !== undefined) {
    // The emitted block is the `TRIAGE —` header, the named field lines, and
    // the relay addendum (packet state, never a pasted block — every real lane
    // doc still carries the addendum it pasted, so it is read off both sides).
    // The print obligation covers header + fields: every pasted line beyond the
    // addendum must be one the machine emitted (a hand-added note or a drifted
    // field is `print-drift`) and the header + currency lines must be present.
    const emitted = new Set(printObligationLines(triageBlock));
    for (const block of printedBlocks(doc, "Triaged steps")) {
      if (block.name !== "Triaged steps") continue;
      const pastedLines = printObligationLines(block.body);
      const unknown = pastedLines.filter((line) => !emitted.has(line));
      const missing = TRIAGE_REQUIRED_LINES.some((prefix) => !pastedLines.some((line) => line.startsWith(prefix)));
      if (unknown.length === 0 && !missing) continue;
      findings.push(`print-drift — the \`Triaged steps\` block no longer matches the machine's re-derivation (${block.name})`);
    }
  }
  // The open-questions block is a print obligation too: the runner emits the
  // whole block and the model pastes it, so a pasted block whose rows or
  // header no longer match the sensor's emission is drift.
  for (const block of printedBlocks(doc, "Open questions")) {
    if (block.name !== "open-questions@1") continue;
    const unitDir = path.join(root, path.dirname(specPathOf(root, slug)));
    const computed = computeNeedsInput(unitDir);
    if (!computed.ok) {
      findings.push(`print-drift — the \`open-questions@1\` block cannot re-derive: ${computed.reason}`);
      continue;
    }
    const emitted = renderNeedsInput(computed).replace(/\s+$/u, "");
    if (block.body !== emitted) {
      findings.push(`print-drift — the \`open-questions@1\` block no longer matches the sensor's emission`);
    }
  }
  return findings;
}

/** The unit doc path for a slug under the judged root (both trees). */
function specPathOf(root: string, slug: string): string {
  for (const tree of ["docs/fix", "docs/features"]) {
    const candidate = path.join(tree, slug, "SPEC.md");
    if (fs.existsSync(path.join(root, candidate))) return candidate;
  }
  return path.join("docs/fix", slug, "SPEC.md");
}

/** Run the receipt verifier; only exit 0 (a current PASS) opens the legacy path. */
function verifyLegacyReceipt(root: string, kind: string, slug: string): { ok: boolean; detail?: string } {
  const unitId = kind === "fix" ? `fix-${slug}` : slug;
  const r = spawnCrate(["pre-execution-snapshot", "verify", "--stage", "plan", "--unit", unitId, "--root", root], {
    cwd: root, encoding: "utf8", timeout: 120000,
  });
  if (r.status === 0) return { ok: true };
  let detail = "";
  try {
    const report = JSON.parse(r.stdout);
    detail = report.structural?.code ?? report.code ?? "";
  } catch {
    detail = r.stderr.trim() || `verify exited ${r.status}`;
  }
  return { ok: false, detail };
}

/** The branch the checkout is on, or `null` for a detached head / no repository. */
function currentBranch(root: string): string | null {
  const r = spawnSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { cwd: root, encoding: "utf8", timeout: 15000 });
  if (r.status !== 0) return null;
  const name = (r.stdout ?? "").trim();
  return name === "" || name === "HEAD" ? null : name;
}

/**
 * Resolve the unit a branch name points at: `<type>/<n>-<topic>` selects the unit
 * folder whose name starts with `<n>-`, scoped to the tree the branch type names
 * (`fix/…` → `docs/fix`, `feat/…`/`feature/…` → `docs/features`) and searched in
 * both trees when the type is neither. `null` means "this branch names no unit" —
 * a legal answer, never a guess.
 */
export function resolveUnitFromBranch(root: string, branch: string): BranchUnit {
  if (typeof branch !== "string" || branch === "") return null;
  const sep = branch.indexOf("/");
  if (sep <= 0) return null;
  const number = /^(\d+)(?:[-_]|$)/.exec(branch.slice(sep + 1))?.[1];
  if (number === undefined) return null;
  const tree = BRANCH_TREES[branch.slice(0, sep)];
  const trees = tree === undefined ? ["docs/fix", "docs/features"] : [tree];
  for (const dir of trees) {
    let entries: fs.Dirent[] = [];
    try {
      entries = fs.readdirSync(path.join(root, dir), { withFileTypes: true });
    } catch {
      continue;
    }
    const matches = entries
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith("_"))
      .filter((entry) => entry.name === `${number}` || entry.name.startsWith(`${number}-`))
      .filter((entry) => fs.existsSync(path.join(root, dir, entry.name, "SPEC.md")))
      .map((entry) => entry.name);
    if (matches.length === 1) return { slug: matches[0], dir: path.join(root, dir, matches[0]), kind: dir === "docs/fix" ? "fix" : "feature" };
    if (matches.length > 1) return { ambiguous: matches };
  }
  return null;
}

export function main(argv: readonly string[] = process.argv.slice(2), options: UnitLineageOptions = {}): void {
  setRoot(options.root);
  const args = argv;
  const asJson = args.includes("--json");
  const stageIndex = args.indexOf("--stage");
  const stage = stageIndex === -1 ? "close" : (args[stageIndex + 1] ?? "");
  if (!(OBLIGATION_STAGES as readonly string[]).includes(stage)) {
    fail(2, `usage: --stage <plan|close> (got "${stage ?? ""}"); plan judges the ledger when the piece is due, close judges closure at the merge gate`);
  }
  const stageExplicit = stageIndex !== -1;
  const rootIndex = args.indexOf("--root");
  const root = rootIndex !== -1 && args[rootIndex + 1] !== undefined
    ? path.resolve(args[rootIndex + 1])
    : REPO_ROOT;

  const byBranch = args.includes("--branch");
  const unitIndex = args.indexOf("--unit");
  if (byBranch && unitIndex !== -1) {
    fail(2, "usage: unit-lineage takes either --unit <slug> or --branch, not both");
  }
  if (!byBranch && (unitIndex === -1 || args[unitIndex + 1] === undefined)) {
    fail(2, "usage: unit-lineage (--unit <slug> | --branch) [--root <dir>] [--stage plan|close] [--json]");
  }

  let unit: { dir: string; slug: string; kind: string };
  let branchNote = "";
  if (byBranch) {
    const branch = currentBranch(root);
    const resolved = branch === null ? null : resolveUnitFromBranch(root, branch);
    if (resolved === null) {
      const reason = branch === null
        ? "no unit resolves from a detached head: nothing to verify"
        : `no unit resolves from branch \`${branch}\`: nothing to verify`;
      if (asJson) process.stdout.write(`${JSON.stringify({ verdict: "n/a", stage, branch, reason })}\n`);
      else process.stdout.write(`LINEAGE N/A — ${reason}\n`);
      return;
    }
    if ("ambiguous" in resolved) {
      fail(2, `ambiguous unit for branch \`${branch}\`: ${resolved.ambiguous.join(", ")}`);
    }
    unit = resolved;
    branchNote = `unit: ${unit.slug} (from branch ${branch})\n`;
  } else {
    unit = resolveUnitDir(root, args[unitIndex + 1]);
  }

  /** The stage suffix: `plan` always names itself, `close` only when asked — so
   *  `audit-pr`'s default invocation keeps the byte-identical verdict it reads. */
  const stageNote = stage === "plan" ? " · stage plan" : stageExplicit ? " · stage close" : "";
  /** The obligations clause: `plan` declares, `close` closes. */
  const obligationsClause = (count: number): string =>
    stage === "plan" ? `obligations declared (${count})${stageNote}` : `obligations closed (${count})${stageNote}`;

  const specPath = path.join(unit.dir, "SPEC.md");
  const doc = fs.readFileSync(specPath, "utf8");
  const separateLedgerPath = path.join(unit.dir, "planning-obligations.md");
  const separateLedgerText = fs.existsSync(separateLedgerPath) ? fs.readFileSync(separateLedgerPath, "utf8") : null;

  const obligations = obligationsVerdict({ doc, separateLedgerText, stage });

  // Legacy first — but only a receipt that actually re-derives opens it (F10).
  const progressPath = path.join(unit.dir, "progress.md");
  let legacy: { ok: boolean; detail?: string } | null = null;
  if (fs.existsSync(progressPath)) {
    legacy = verifyLegacyReceipt(root, unit.kind, unit.slug);
    if (legacy.ok && obligations.ok) {
      const verdict = `LINEAGE OK — legacy (plan receipt re-derives) · ${obligationsClause(obligations.count)}`;
      if (asJson) process.stdout.write(`${JSON.stringify({ verdict: "ok", path: "legacy", unit: unit.slug, stage, obligations: obligations.count })}\n`);
      else process.stdout.write(`${branchNote}${verdict}\n`);
      return;
    }
  }

  // Lane-era path: the checks every unit must satisfy when no receipt re-derives.
  const pasted = parseTriagedBlock(doc);
  const rederived = rederiveTriage(root, unit.slug);
  const blocked = (reason: string, route: string): void => {
    const verdict = `LINEAGE BLOCKED — ${reason}${stageNote}`;
    if (asJson) process.stdout.write(`${JSON.stringify({ verdict: "blocked", path: legacy && !legacy.ok ? "legacy-fallthrough" : "lane-era", unit: unit.slug, stage, reason, route })}\n`);
    else process.stdout.write(`${branchNote}${verdict}\n→ Next: ${route}\n`);
    process.exitCode = 1;
  };

  if (rederived.error !== undefined) {
    blocked(`the triage re-derivation failed: ${rederived.error}`, `/unit-lane ${unit.slug} --retriage`);
    return;
  }
  if (pasted === null) {
    blocked("the unit doc carries no pasted `## Triaged steps` block with Steps/Skipped/Budget lines", `/unit-lane ${unit.slug} --retriage`);
    return;
  }
  const differing = compareTriagedLines(pasted, rederived.lines ?? null);
  if (differing.length > 0) {
    blocked(`triage block currency failed — differing line(s): ${differing.map((n) => `${n}:`).join(" ")}`, `/unit-lane ${unit.slug} --retriage`);
    return;
  }
  // Print obligation (fix #1002 S4): a pasted block the machine emitted is
  // compared byte for byte, so a drift inside a line the currency check never
  // parses (the TRIAGE header, a tier, an open-questions row) is refused as
  // `print-drift`, never silently accepted as current.
  const drift = printDriftFindings(root, doc, unit.slug, rederived.block);
  if (drift.length > 0) {
    blocked(drift.join("; "), `/unit-lane ${unit.slug} --retriage`);
    return;
  }
  if (!obligations.ok) {
    // The route names the step that owes the ledger: at plan the plan step cut it,
    // at close the lane closes it. A route nobody can run is not a repair.
    blocked(obligations.reason, stage === "plan" ? `/execute-phase ${unit.slug} plan` : `/unit-lane ${unit.slug}`);
    return;
  }

  const receiptNote = legacy && !legacy.ok ? ` (a ${progressPath ? "progress.md" : ""} receipt was present but did not re-derive${legacy.detail ? `: ${legacy.detail}` : ""})` : "";
  const verdict = `LINEAGE OK — lane-era (triage block re-derives${receiptNote}) · ${obligationsClause(obligations.count)}`;
  if (asJson) process.stdout.write(`${JSON.stringify({ verdict: "ok", path: "lane-era", unit: unit.slug, stage, obligations: obligations.count })}\n`);
  else process.stdout.write(`${branchNote}${verdict}\n`);
}
