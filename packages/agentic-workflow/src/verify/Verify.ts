/**
 * Verify.mjs — the document verifier (issue #260 S7, non-negotiable #2).
 *
 * A deterministic check of one unit document against the frozen schemas,
 * distinct from the `edit` writer CLI (the writer composes; the verifier
 * only reads and fails closed). Consumes the unit-doc schema constants through
 * `src/edit/schema.ts`, which re-exports the schema package's published shapes
 * (owner: `vocabulary-residency@1`) — never an LSP and never a model.
 *
 * Checks, by doc shape:
 *   both shapes      — required sections (presence, duplication, order,
 *                      half-migration) via `UnitDoc.validate`; the
 *                      obligations ledger (embedded `### Obligations` table
 *                      or the sibling `planning-obligations.md`) closed;
 *                      the consumed fences (`src/edit/Fences.ts`) — a record
 *                      whose opener never closes, or a second opener inside
 *                      one, is `unbalanced-fence` / `nested-opener` naming the
 *                      file and the offending opener's line;
 *                      the provenance stamp well-formed, published and in
 *                      parity with the carrier (issue #462) — an absent stamp
 *                      is a degradation, never a violation;
 *                      receipt marks (`REVIEW-RAN` / `GATE-RAN` / `R`/`G`
 *                      log lines) carry a resolvable 40-hex HEAD sha and no
 *                      future-dated stamp; the tree cross-checks (issue
 *                      #227's 2026-11-03 re-scope residual) — a root-relative
 *                      path citation exists in the tree and a gate citation
 *                      resolves to something published.
 *   legacy only      — the Evidence table's columns; the Progress-log entry
 *                      pattern.
 *   spec-ref only    — Log lines carry a kind token from the closed set.
 *
 * The receipt-fabricated checks are the reproducers of the 2026-09-24
 * incident (a mark produced as plausible text: future date, head sha absent
 * from the repo, truncated `…` sha) and of the fix-258 class (an unclosed
 * obligations ledger). `headExists` is injected: the CLI wires it to git;
 * a caller without git passes `null` and the sha-resolution check reports
 * itself as skipped rather than passing silently.
 *
 * Read-only: verify writes nothing. Refusals carry a closed violation-code
 * vocabulary — new checks append codes, never rename them (`consumed-fences`
 * appends `unbalanced-fence` and `nested-opener`, issue #917).
 *
 * Tree cross-checks (issue #227, injected `pathExists`/`rootHasDir`/`gateKnown`):
 * the 2026-11-03 re-scope's residual half — "referenced paths exist, cited
 * gates are the published ones". The claim grammar is closed and lexical:
 *   path claim — an inline code span (outside fenced blocks) with no
 *     whitespace and no `{ } < > | *` character, containing a slash, ending in
 *     a known extension, optionally followed by a `:line`/`:Lline` citation
 *     suffix, whose FIRST segment is a real directory at the repo root.
 *     Everything else — context-relative shorthand (`src/…`), brace expansion
 *     (`{a,b}.ts`), commands, branch names, URLs — is not a claim a verifier
 *     can decide, so it is never checked. Unresolvable != absent is a
 *     deliberate boundary: the check refuses what the tree disproves, not
 *     what it cannot interpret.
 *   gate claim — an inline span that is a bare kebab-case id immediately
 *     followed by the word "gate" (`the `phase-lint-rules` gate`). The id must
 *     resolve to something published: the repo's sources decide (the CLI
 *     builds the set from the gate inventory, audit-pr's `GATE_NAMES`, existing
 *     skills and script stems); the module only takes `gateKnown` injected.
 * With `null` deps (no repo context, `--no-git`) a cross-check is skipped and
 * its name stays out of the receipt's `checks` — skipped, never silently
 * passed: the same contract `headExists` established for sha resolution.
 */

import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";

import { LOG_KIND_TOKENS } from "@gtrabanco/agentic-workflow-schema";

import { validate as validateShape } from "../edit/UnitDoc.ts";
import { resolveUnitDocShape, EVIDENCE_COLUMNS, PROGRESS_ENTRY_REGEX } from "../edit/schema.ts";
import { consumedFenceViolations, formatFenceViolation, unitFenceViolations } from "../edit/Fences.ts";
import { DOC_FORMAT_GRAMMARS, deriveFormat, parseProvenance, readProvenance, validateProvenance } from "../edit/Provenance.ts";

/** One violation the verifier reports. */
export interface VerifyViolation {
  code: string;
  message: string;
}

/** One `## Log` entry: its id and whole text. */
export interface LogEntry {
  id: string;
  body: string;
}

/** One injected sibling document. */
export interface VerifySiblingDoc {
  path: string | null;
  text: string;
}

/** The `verifyUnitDoc` input. */
export interface VerifyUnitDocInput {
  text: string;
  path?: string | null;
  headExists?: ((sha: string) => boolean) | null;
  now?: string | null;
  siblingDir?: string | null;
  pathExists?: ((rel: string) => boolean) | null;
  rootHasDir?: ((name: string) => boolean) | null;
  gateKnown?: ((id: string) => boolean) | null;
  siblings?: VerifySiblingDoc[] | null;
}

/** The `verifyUnitDoc` result. */
export interface VerifyUnitDocResult {
  contract: string;
  path: string | null;
  shape: string | null;
  checks: string[];
  ok: boolean;
  violations: VerifyViolation[];
}

/** The receipt-marks check context. */
interface ReceiptCheckInput {
  headExists: ((sha: string) => boolean) | null;
  nowMs: number | null;
}

/** The citation check context. */
interface CitationCheckInput {
  pathExists: ((rel: string) => boolean) | null;
  rootHasDir: ((name: string) => boolean) | null;
  gateKnown: ((id: string) => boolean) | null;
}

/** The receipt's fixed contract id (same `<name>@<n>` shape as the other crate receipts). */
export const VERIFY_CONTRACT_ID = "verify@1";

/** The closed Log kind tokens — the schema package's published `LOG_KIND_TOKENS`
 * (owner: `vocabulary-residency@1` in docs/architecture/ARCHITECTURAL_INVARIANTS.md). */
export { LOG_KIND_TOKENS };

/** The obligation statuses that close a row. A row's status cell may carry its
 * evidence citation after the token (the closed ledger records where the
 * validator ran), so `verified` matches at the token boundary; `n/a` closes
 * only when the row carries its reason (the `n/a: <reason>` shape). */
const CLOSED_STATUS = /^(?:verified\b|n\/a:)/u;

const SHA_40 = /^[0-9a-f]{40}$/u;
const DATE_PREFIX = /^- \*\*(?:[A-Z]\d+|L\d+[a-z]?)\*\* — (\d{4}-\d{2}-\d{2})/;
const LOG_LINE = /^- \*\*([A-Z])(\d+[a-z]?)\*\* —/;
/** The bullet shape that opens *any* `## Log` entry — the closed `log-kind@1`
 *  token, the same terminator the dimension-regression reader implements
 *  (issue #892): an entry's body runs to the next entry bullet, the next
 *  heading, or a blank line an indented line does not continue. A receipt's
 *  head sha is read from that whole entry, never from one physical line. */
const ENTRY_LINE = /^\s*[-*+]\s+\*\*[A-Z]+\d+[a-z]?\*\*/;
const HEADING_LINE = /^\s*#{1,6}[ \t]/;
const FENCE_OPEN = /^(`{3,}|~{3,})/;
const FENCE_CLOSE = /^(`{3,}|~{3,})\s*$/;
const INDENTED_CONTINUATION = /^[ \t]{2,}\S/;
/** A receipt line: `R`/`G` entries — the marks the anti-fabrication checks
 *  judge (2026-09-24). Judged over the entry's whole text since the wrapped
 *  sha fix (#892 S3). */
const RECEIPT_ENTRY = /^- \*\*[RG]\d+[a-z]?\*\*/;

/** Tree cross-checks (issue #227): the closed path-claim and gate-claim shapes. */
const PATH_EXTENSIONS: ReadonlySet<string> = new Set([
  "md", "mdx", "mjs", "cjs", "js", "mts", "cts", "ts", "tsx", "jsx",
  "json", "yml", "yaml", "txt", "sh", "html", "css",
]);
const PATH_CLAIM = /^([A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.@+-]+)+)\.([A-Za-z0-9]{1,5})(?::(?:\d+|L\d+))?$/u;
const NOT_A_PATH = /[\s{}<>|*]/u;
const GATE_CLAIM = /`([a-z0-9][a-z0-9-]{0,63})` gate\b/gu;

const isRecord = (v: unknown): boolean => typeof v === "object" && v !== null && !Array.isArray(v);

function violation(code: string, message: string): VerifyViolation {
  return { code, message };
}

/** Parse an embedded or sibling obligations ledger into `{id, status}` rows.
 * Cells split on unescaped pipes only: a `\|` inside a cell is a literal
 * pipe (markdown table escaping), not a cell boundary. */
export function obligationsRows(text: string): Array<{ id: string; status: string }> {
  const rows: Array<{ id: string; status: string }> = [];
  for (const line of text.split("\n")) {
    if (!line.startsWith("|") || line.includes("---")) continue;
    const cells = line.split(/(?<!\\)\|/u).slice(1, -1).map((c) => c.trim());
    if (cells.length < 9 || cells[0] === "obligation-id") continue;
    if (!/^(O\d+|n\/a)$/u.test(cells[0])) continue;
    rows.push({ id: cells[0], status: cells[8] });
  }
  return rows;
}

function checkObligations(docText: string, siblingText: string | null, out: VerifyViolation[]): void {
  const embedded = docText.includes("### Obligations") ? obligationsRows(docText) : [];
  const sibling = siblingText ? obligationsRows(siblingText) : [];
  for (const { id, status } of [...embedded, ...sibling]) {
    if (!CLOSED_STATUS.test(status)) {
      out.push(violation("obligations-open", `obligations row ${id} is not closed (status: ${status || "blank"})`));
    }
  }
}

/**
 * The consumed fences (issue #917).
 *
 * A fenced block whose first content line is a contract id is a **record**, and a
 * record's fences must pair unambiguously: an opener that never closes, or a
 * second opener before the record closes, is a violation naming the file and the
 * offending opener's line. `siblings` is the injected rest of the unit folder (the
 * CLI reads it, the same shape `headExists`/`pathExists` use) — a caller with no
 * tree passes nothing and the check judges the document alone, which is exactly
 * what a doc-scoped read can honestly answer.
 */
function checkConsumedFences(text: string, path: string | null, siblings: VerifySiblingDoc[] | null, out: VerifyViolation[]): void {
  const docs: Array<{ path: string | null; text: string }> = [{ path: path ?? null, text }];
  for (const doc of siblings ?? []) {
    if (path !== null && doc.path === path) continue;
    docs.push(doc);
  }
  for (const entry of unitFenceViolations(docs)) {
    out.push(violation(entry.code, formatFenceViolation(entry, entry.path ?? null)));
  }
}

/**
 * The document provenance stamp (issue #462).
 *
 * Three questions, one pass: is the stamp well-formed and does it speak a
 * generation this package publishes (`provenance-invalid` / `provenance-
 * unpublished` / `provenance-newer-than-reader`), and does the declaration agree
 * with the carrier the document actually carries (`provenance-format-mismatch`,
 * `provenance-grammar-mismatch` — S8's parity, both ways).
 *
 * An absent stamp is a declared degradation, never a violation: closed units are
 * never backstamped (S5).
 */
function checkProvenance(text: string, headings: string[], out: VerifyViolation[]): void {
  const parsed = parseProvenance(text);
  if (parsed.value === null) {
    if (parsed.errors.length > 0) {
      out.push(violation("provenance-invalid", parsed.errors.join("; ")));
    }
    return;
  }
  const stamp = parsed.value;

  for (const { code, detail } of validateProvenance(stamp).errors) {
    const published = code.startsWith("unpublished-");
    out.push(violation(published ? "provenance-unpublished" : "provenance-invalid", detail));
  }

  const reading = readProvenance(text);
  if (reading.verdict === "refuse") {
    const code = reading.reason === "stamp-invalid" || reading.reason === "format-too-old"
      ? "provenance-invalid"
      : reading.reason === "format-unknown-to-reader"
        ? "provenance-unpublished"
        : "provenance-newer-than-reader";
    out.push(violation(code, `${stamp.format} · ${reading.reason}`));
  }

  const derived = deriveFormat(headings);
  if (derived !== null && stamp.format !== derived) {
    out.push(violation("provenance-format-mismatch", `declared format ${stamp.format}, but the carrier is ${derived}`));
  }
  const expected: readonly string[] = (DOC_FORMAT_GRAMMARS as unknown as Record<string, readonly string[] | undefined>)[stamp.format as unknown as string] ?? [];
  const declared: string[] = Object.keys(stamp.grammars as unknown as Record<string, unknown>);
  const missing = expected.filter((family: string) => !declared.includes(family));
  const extra = declared.filter((family: string) => !expected.includes(family));
  if (missing.length > 0 || extra.length > 0) {
    out.push(violation(
      "provenance-grammar-mismatch",
      `the carrier declares [${expected.join(", ")}] and the stamp declares [${declared.join(", ")}]`,
    ));
  }
}

function extractLogLines(text: string): string[] {
  const lines: string[] = [];
  let inLog = false;
  for (const line of text.split("\n")) {
    if (line.startsWith("## ")) inLog = line.startsWith("## Log");
    if (inLog) lines.push(line);
  }
  return lines;
}

/** A fenced block is a quote's home, never an entry's: its delimiters and
 *  content are dropped before the entry read, the rule the repository's other
 *  log readers apply (`unit-doc-phases.ts#parseLog`, the dimension-regression
 *  reader). An unclosed fence ends the readable text — its tail is quote
 *  content by declaration, so no entry opens inside it. */
function unfenced(lines: string[]): string[] {
  const kept: string[] = [];
  let fence: string | null = null;
  for (const line of lines) {
    const trimmed = line.trim();
    if (fence !== null) {
      const closer = FENCE_CLOSE.exec(trimmed);
      if (closer !== null && closer[1][0] === fence[0] && closer[1].length >= fence.length) fence = null;
      continue;
    }
    const opener = FENCE_OPEN.exec(trimmed);
    if (opener !== null) {
      fence = opener[1];
      continue;
    }
    kept.push(line);
  }
  return kept;
}

/** The `## Log` entries as `{ id, body }` — `body` the entry's whole text.
 *  The entry rule #892's reader implements: a bullet opens an entry and the
 *  body runs to the next entry bullet, the next heading, or a blank line the
 *  entry cannot continue through (a blank line continues it only when an
 *  indented line follows — the loose-list shape markdown keeps in the item).
 *  A receipt whose sha wraps onto a continuation line is read whole, and one
 *  entry's text never answers for another. */
function logEntriesOf(text: string): LogEntry[] {
  const lines = unfenced(extractLogLines(text));
  const entries: LogEntry[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    const head = LOG_LINE.exec(lines[index]);
    if (head === null) continue;
    const body = [lines[index]];
    let cursor = index + 1;
    while (cursor < lines.length) {
      const line = lines[cursor];
      if (ENTRY_LINE.test(line) || HEADING_LINE.test(line)) break;
      if (line.trim() === "") {
        const next = lines[cursor + 1];
        if (next === undefined || !INDENTED_CONTINUATION.test(next)) break;
        body.push("");
        cursor += 1;
        continue;
      }
      body.push(line);
      cursor += 1;
    }
    entries.push({ id: `${head[1]}${head[2]}`, body: body.join("\n") });
    index = cursor - 1;
  }
  return entries;
}

function checkReceipts(text: string, { headExists, nowMs }: ReceiptCheckInput, out: VerifyViolation[]): void {
  const shas = new Set<string>();
  const entries = logEntriesOf(text);
  for (const entry of entries) {
    const line = entry.body;
    // Future-dated stamp on any log entry (a fabricated mark got its date
    // from imagination — the 2026-09-24 incident's `2025-01-15` tell is the
    // past-date cousin; both are caught by comparing against the caller's now).
    const date = line.match(DATE_PREFIX)?.[1];
    if (date && nowMs !== null) {
      const t = Date.parse(`${date}T00:00:00Z`);
      if (Number.isFinite(t) && t > nowMs) {
        out.push(violation("receipt-future-date", `log entry is dated in the future (${date})`));
      }
    }
    // HEAD sha citations: R (review) and G (gate) entries must carry a sha;
    // every 40-hex sha must resolve in the repo.
    // Receipt entries (R/G log entries and REVIEW-RAN/GATE-RAN comment marks)
    // must carry a resolvable full 40-hex sha: a mark attests a reviewed/gated
    // state, and a state cited by an elided prefix can never be pinned to a
    // revision — the fabricated mark's exact shape (2026-09-24). The check
    // reads the entry's whole text (#892 S3): a sha that wraps onto a
    // continuation line is still this receipt's, a later entry's sha never is,
    // and a truncated citation without the ellipsis is malformed on either
    // line — never a silent pass. Ordinary prose sha prefixes elsewhere in the
    // Log stay valid git citations.
    if (RECEIPT_ENTRY.test(line)) {
      const truncated = /\b[0-9a-f]{4,39}…/iu.exec(line);
      if (truncated !== null) {
        out.push(violation("receipt-malformed-head", `receipt entry carries a truncated sha: ${line.trim().slice(0, 80)}`));
      }
      const shortHead = /\bHEAD(?:[ \t]+|\n[ \t]*)([0-9a-f]{1,39})\b/iu.exec(line);
      const fullHead = /\bHEAD(?:[ \t]+|\n[ \t]*)([0-9a-f]{40})/iu.exec(line);
      if (fullHead !== null) {
        shas.add(fullHead[1].toLowerCase());
      } else if (shortHead !== null) {
        // A `HEAD <fewer than 40 hex>` citation is the truncated mark the
        // anti-fabrication rule refuses, ellipsis or not, quoted or not: it
        // names a state no revision can pin.
        out.push(violation("receipt-malformed-head", `receipt entry carries a truncated sha: ${line.trim().slice(0, 80)}`));
      } else {
        // No literal `HEAD` token: either the entry cites no sha at all (the
        // gate-ran@1 grammar requires one — malformed), or it cites a full
        // 40-hex sha in a backtick span beside a prose "head"/"at" word (the
        // citation shape some recorded receipts carry — resolvable, so the
        // sha is collected and verified rather than refused). Prose "head"
        // never satisfies the check by itself; the sha must be whole and
        // quoted to count through this path.
        const quotedFull = /`([0-9a-f]{40})`/u.exec(line);
        if (quotedFull !== null) {
          shas.add(quotedFull[1].toLowerCase());
        } else if (!/\bHEAD\b/u.test(line)) {
          out.push(violation("receipt-malformed-head", `receipt entry without a HEAD sha: ${line.trim().slice(0, 80)}`));
        }
      }
    }
    // Review-mark comments (the legacy ledger carrier): <!-- REVIEW-RAN:date:head=sha:cycle=n -->
    for (const m of line.matchAll(/<!--\s*(REVIEW-RAN|GATE-RAN):([0-9T:Z-]+):head=([0-9a-f…]+)[^>]*-->/giu)) {
      if (nowMs !== null) {
        const t = Date.parse(m[2].slice(0, 10));
        if (Number.isFinite(t) && t > nowMs) {
          out.push(violation("receipt-future-date", `${m[1]} mark is dated in the future (${m[2]})`));
        }
      }
      if (!SHA_40.test(m[3].toLowerCase())) {
        out.push(violation("receipt-malformed-head", `${m[1]} mark carries a truncated sha: ${m[3]}`));
      }
      shas.add(m[3].toLowerCase());
    }
  }
  if (headExists) {
    for (const sha of shas) {
      if (!SHA_40.test(sha)) {
        out.push(violation("receipt-malformed-head", `receipt sha is not 40-hex: ${sha}`));
      } else if (!headExists(sha)) {
        out.push(violation("receipt-unknown-head", `receipt names a commit absent from the repo: ${sha}`));
      }
    }
  } else {
    for (const sha of shas) {
      if (!SHA_40.test(sha)) {
        out.push(violation("receipt-malformed-head", `receipt sha is not 40-hex: ${sha}`));
      }
    }
  }
}

function splitTableRows(sectionText: string): string[][] {
  return sectionText
    .split("\n")
    .filter((l) => l.startsWith("|") && !l.includes("---") && !l.startsWith("| obligation-id"))
    .map((l) => l.split("|").slice(1, -1).map((c) => c.trim()));
}

function sectionBody(text: string, name: string): string | null {
  const lines = text.split("\n");
  const start = lines.findIndex((l) => l === `## ${name}`);
  if (start === -1) return null;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (lines[i].startsWith("## ")) {
      end = i;
      break;
    }
  }
  return lines.slice(start + 1, end).join("\n");
}

function checkLegacyTables(text: string, out: VerifyViolation[]): void {
  const evidence = sectionBody(text, "Evidence");
  if (evidence !== null) {
    const header = evidence.split("\n").find((l) => l.startsWith("|"));
    if (header) {
      const cols = header.split("|").slice(1, -1).map((c) => c.trim());
      const expected = EVIDENCE_COLUMNS.join(", ");
      if (cols.join(", ") !== expected) {
        out.push(violation("evidence-columns", `Evidence table columns are ${JSON.stringify(cols)}; expected ${expected}`));
      }
    }
  }
  const progress = sectionBody(text, "Progress log");
  if (progress !== null) {
    for (const line of progress.split("\n")) {
      const t = line.trim();
      if (t === "" || t.startsWith("#") || t.startsWith("|") || t.startsWith(">")) continue;
      if (!PROGRESS_ENTRY_REGEX.test(t)) {
        out.push(violation("progress-entry", `progress entry does not match progress-log@1: ${t.slice(0, 80)}`));
      }
    }
  }
}

function checkLogKinds(text: string, shape: string | null, out: VerifyViolation[]): void {
  if (shape !== "spec-by-reference") return;
  for (const line of extractLogLines(text)) {
    const m = line.match(LOG_LINE);
    if (!m) continue;
    if (!(LOG_KIND_TOKENS as readonly string[]).includes(m[1])) {
      out.push(violation("log-kind", `unknown Log kind token: ${m[0].slice(0, 12)}`));
    }
  }
}

/**
 * Inline code spans outside fenced blocks. Verbatim quotes in the Log live in
 * fences and are never scanned — a quote is evidence, not a claim of the
 * quoting doc.
 */
function inlineSpans(text: string): string[] {
  const spans: string[] = [];
  let fenced = false;
  for (const line of text.split("\n")) {
    if (/^\s*```/u.test(line)) {
      fenced = !fenced;
      continue;
    }
    if (fenced) continue;
    for (const m of line.matchAll(/`([^`\n]+)`/gu)) spans.push(m[1]);
  }
  return spans;
}

function checkCitations(text: string, { pathExists, rootHasDir, gateKnown }: CitationCheckInput, out: VerifyViolation[]): void {
  if (pathExists && rootHasDir) {
    for (const span of inlineSpans(text)) {
      if (NOT_A_PATH.test(span)) continue;
      const m = span.match(PATH_CLAIM);
      if (!m || !PATH_EXTENSIONS.has(m[2].toLowerCase())) continue;
      // PATH_CLAIM's group 1 stops before the extension dot; the claim is the
      // whole file path, with the citation suffix (`:line`) already dropped.
      const target = `${m[1]}.${m[2]}`;
      if (!rootHasDir(m[1].split("/")[0])) continue;
      if (!pathExists(target)) {
        out.push(violation("cited-path-missing", `cited path does not exist in the tree: ${span}`));
      }
    }
  }
  if (gateKnown) {
    // Rebuild the fence state instead of reusing inlineSpans: the gate claim
    // is a span-plus-following-word shape, so it needs the surrounding text.
    let stripped = "";
    let fenced = false;
    for (const line of text.split("\n")) {
      if (/^\s*```/u.test(line)) {
        fenced = !fenced;
        continue;
      }
      if (!fenced) stripped += line + "\n";
    }
    for (const m of stripped.matchAll(GATE_CLAIM)) {
      if (!gateKnown(m[1])) {
        out.push(violation("cited-gate-unknown", `gate citation resolves to nothing published: ${m[1]}`));
      }
    }
  }
}

/**
 * verifyUnitDoc({ text, path, headExists?, now?, siblingDir?, pathExists?,
 * rootHasDir?, gateKnown?, siblings? }) — the verifier's whole read. Returns
 * `{ contract, path, shape, checks, ok, violations }`; `ok` is false exactly when
 * `violations` is non-empty. Writes nothing. `siblings` is the unit folder's other
 * markdown documents (`{ path, text }[]`, injected by the CLI); absent, the
 * consumed-fence check reads the document under verification alone.
 */
export function verifyUnitDoc({ text, path, headExists = null, now = null, siblingDir = null, pathExists = null, rootHasDir = null, gateKnown = null, siblings = null }: VerifyUnitDocInput): VerifyUnitDocResult {
  const violations: VerifyViolation[] = [];
  if (typeof text !== "string" || text.trim() === "") {
    return { contract: VERIFY_CONTRACT_ID, path: path ?? null, shape: null, checks: [], ok: false, violations: [violation("empty-document", "the document is empty")] };
  }

  const nowMs: number | null = now ? Date.parse(`${now}T23:59:59Z`) : null;

  // Shape (delegates to the writer's own shape reader — one grammar, one reader).
  const shapeResult = validateShape(text);
  for (const v of shapeResult.violations) {
    const [kind, ...rest] = v.split(":");
    const code = kind === "Missing section" ? "section-missing"
      : kind === "Duplicate section" ? "section-duplicate"
      : kind === "Misordered section" ? "section-misordered"
      : "section-shape";
    // A section two accepted carriers share is not a half-migration signal, and
    // the writer says so itself (issue #651: `## Acceptance criteria` is required
    // by `legacy` and by `settled`); the receipt-carrying legacy sections
    // (Evidence, Progress log) are still refused here because only one carrier
    // requires them.
    violations.push(violation(code, rest.join(":").trim() || v));
  }

  const headings = (text.match(/^## (.+)$/gmu) ?? []).map((h) => h.replace(/^## /, ""));
  const shape = resolveUnitDocShape(headings);

  // Sibling obligations ledger (the M/L home) beside the doc, when discoverable.
  let siblingText: string | null = null;
  if (siblingDir) {
    const siblingPath = join(siblingDir, "planning-obligations.md");
    if (existsSync(siblingPath)) siblingText = readFileSync(siblingPath, "utf8");
  } else if (path) {
    const siblingPath = join(dirname(path), "planning-obligations.md");
    if (existsSync(siblingPath)) siblingText = readFileSync(siblingPath, "utf8");
  }

  checkObligations(text, siblingText, violations);
  checkConsumedFences(text, path ?? null, siblings, violations);
  checkProvenance(text, headings, violations);
  checkReceipts(text, { headExists, nowMs }, violations);
  checkLogKinds(text, shape, violations);
  if (shape === null || shape === "legacy") checkLegacyTables(text, violations);
  checkCitations(text, { pathExists, rootHasDir, gateKnown }, violations);

  const checks = [
    "sections",
    "obligations-closure",
    "consumed-fences",
    "provenance-stamp",
    "receipt-marks",
    shape === "spec-by-reference" ? "log-kinds" : "evidence-columns+progress-entries",
  ];
  if (pathExists && rootHasDir) checks.push("cited-paths");
  if (gateKnown) checks.push("cited-gates");

  return {
    contract: VERIFY_CONTRACT_ID,
    path: path ?? null,
    shape,
    checks,
    ok: violations.length === 0,
    violations,
  };
}
