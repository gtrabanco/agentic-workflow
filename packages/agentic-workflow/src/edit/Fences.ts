/**
 * Fences.mjs — the one reader of a document's fenced blocks (issue #917).
 *
 * Markdown pairs a fence strictly: a block closes on a bare run of the opening
 * character at least as long as the opener, and an unclosed block runs to the
 * end of the document (`https://spec.commonmark.org/0.31.2/#fenced-code-blocks`).
 * The readers that consumed a **record** — a block whose first content line is a
 * contract id, `<name>@<n>` — approximated that rule by toggling on any line
 * that starts with a fence run, so an opener carrying an info string
 * (`` ```text ``) inside a record *closed* it early. Field data (issue #917): a
 * `residual-promise@1` block with assumptions prose and a second opener nested
 * inside it survived two relay legs while the plan-close chokepoint answered
 * `violations: []`, and the corruption cascaded into whatever block followed,
 * silently rebinding grammars. This module owns the pairing so no consumer
 * carries a second copy of it.
 *
 * What a reader of this module gets:
 *
 *   record      a block whose first content line is a contract id. A record is
 *               consumed by a command, never prose, so its fences must pair
 *               unambiguously.
 *   prose       every other block — a highlight, a code sample, a quoted
 *               command. Its imbalance, its info string and its nesting are
 *               never judged, because no consumer reads it as a record.
 *
 * The two failure classes are appended to the verifier's closed code set and are
 * never renamed:
 *
 *   unbalanced-fence  a record's opener reaches the end of the document
 *   nested-opener     a fence opener sits inside a record before it closes, or a
 *                     record opener sits inside a tolerated fence (a stray opener
 *                     above a record — the carve-out is not a hole)
 *
 * Line numbers are 1-based and absolute in the document, so a refusal names the
 * offending opener and the fold is mechanical (issue #917 S3).
 */

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** A fence run at the head of a line: the run itself, then whatever follows it
 *  (an info string on an opener, nothing on a closer). */
const FENCE_RUN = /^(`{3,}|~{3,})(.*)$/u;
/** A contract id: the stamp every consumed grammar puts on its block's first
 *  line (`residual-promise@1`, `doc-provenance@1`, `tier-cost@2`, …). */
const CONTRACT_LINE = /^[a-z][a-z0-9-]*@[0-9]+$/u;

/** One fence opener or closer run at the head of a line. */
interface FenceRun {
  char: string;
  length: number;
}

/** One content line inside a block, with its 1-based document line number. */
export interface FenceContentLine {
  line: number;
  text: string;
}

/** One paired fenced block. */
export interface FenceBlock {
  contract: string | null;
  openLine: number;
  closeLine: number | null;
  content: FenceContentLine[];
  nested: number[];
}

/** One fence failure class entry. */
export interface FenceViolation {
  code: string;
  line: number;
  contract: string;
  openLine: number;
  message: string;
}

/** The result of reading one document's fenced blocks. */
export interface FencedBlocksResult {
  blocks: FenceBlock[];
  violations: FenceViolation[];
}

/** One unit-folder markdown document (path plus its full text). */
export interface UnitDocFile {
  path: string;
  text: string;
}

/** A fence violation carrying the path of the document it came from. */
export interface PathFenceViolation extends FenceViolation {
  path: string | null;
}

/** The codes this reader appends to the verifier's closed violation vocabulary. */
export const FENCE_VIOLATION_CODES = Object.freeze(["unbalanced-fence", "nested-opener"]);

const UNITS_DOC_EXTENSION = ".md";

/**
 * Read a document's fenced blocks, paired strictly.
 *
 * @param {string} text — the document.
 * @returns {{ blocks: { contract: string|null, openLine: number, closeLine: number|null,
 *   content: { line: number, text: string }[], nested: number[] }[],
 *   violations: { code: string, line: number, contract: string, openLine: number, message: string }[] }}
 */
export function readFencedBlocks(text: string): FencedBlocksResult {
  const lines = String(text ?? "").split("\n");
  const blocks: FenceBlock[] = [];
  let index = 0;
  while (index < lines.length) {
    const opened = FENCE_RUN.exec(lines[index].trim());
    if (opened === null) {
      index += 1;
      continue;
    }
    const fence: FenceRun = { char: opened[1][0], length: opened[1].length };
    const block: FenceBlock = { contract: null, openLine: index + 1, closeLine: null, content: [], nested: [] };
    let cursor = index + 1;
    for (; cursor < lines.length; cursor += 1) {
      const trimmed = lines[cursor].trim();
      const run = FENCE_RUN.exec(trimmed);
      if (run !== null) {
        const closes = run[1][0] === fence.char && run[1].length >= fence.length && run[2].trim() === "";
        if (closes) break;
        block.nested.push(cursor + 1);
        continue;
      }
      block.content.push({ line: cursor + 1, text: lines[cursor] });
    }
    if (cursor < lines.length) block.closeLine = cursor + 1;
    const first = block.content[0];
    if (first !== undefined && CONTRACT_LINE.test(first.text.trim())) block.contract = first.text.trim();
    blocks.push(block);
    index = cursor + 1;
  }
  return { blocks, violations: violationsOf(blocks) };
}

/** The content line that follows a nested opener, or null when nothing follows. */
function contentAfter(block: FenceBlock, line: number): FenceContentLine | null {
  for (const entry of block.content) if (entry.line > line) return entry;
  return null;
}

/** The failure classes, per block: records keep their own, prose keeps one rule. */
function violationsOf(blocks: FenceBlock[]): FenceViolation[] {
  const violations: FenceViolation[] = [];
  for (const block of blocks) {
    if (block.contract !== null) {
      if (block.closeLine === null) {
        violations.push({
          code: "unbalanced-fence",
          line: block.openLine,
          contract: block.contract,
          openLine: block.openLine,
          message: `the consumed block \`${block.contract}\` opened here never closes`,
        });
      }
      for (const line of block.nested) {
        violations.push({
          code: "nested-opener",
          line,
          contract: block.contract,
          openLine: block.openLine,
          message: `a second opener sits inside the consumed block \`${block.contract}\` opened at line ${block.openLine}`,
        });
      }
      continue;
    }
    // Prose is tolerated — except when it swallows a record, which is the stray
    // opener above a record the field report names: a fence's content is prose
    // only until a contract id opens a record inside it.
    for (const line of block.nested) {
      const next = contentAfter(block, line);
      if (next === null || !CONTRACT_LINE.test(next.text.trim())) continue;
      const contract = next.text.trim();
      violations.push({
        code: "nested-opener",
        line,
        contract,
        openLine: block.openLine,
        message: `a record opener (\`${contract}\`) is nested inside a tolerated fence opened at line ${block.openLine}`,
      });
    }
  }
  return violations;
}

/**
 * The violations of one document, with the line of the offending opener carried
 * in `message`'s sibling fields so a caller with no path still names a line.
 */
export function consumedFenceViolations(text: string): FenceViolation[] {
  return readFencedBlocks(text).violations;
}

/** Format one violation for a refusal: `<path>:<line> — <what>`. */
export function formatFenceViolation(entry: FenceViolation & { path?: string | null }, displayPath: string | null = entry.path ?? null): string {
  const at = displayPath === null ? `line ${entry.line}` : `${displayPath}:${entry.line}`;
  return `${at} — ${entry.message}`;
}

/**
 * The markdown documents a unit folder holds, sorted by name. A caller that owns
 * no folder passes nothing; nothing here walks a tree or recurses.
 */
export function readUnitDocs(dir: string): UnitDocFile[] {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const docs: UnitDocFile[] = [];
  for (const entry of entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    if (!entry.isFile() || !entry.name.endsWith(UNITS_DOC_EXTENSION)) continue;
    const path = join(dir, entry.name);
    docs.push({ path, text: readFileSync(path, "utf8") });
  }
  return docs;
}

/** The fence violations of a set of documents, each naming its own file. */
export function unitFenceViolations(docs: ReadonlyArray<{ path?: string | null; text: string }>): PathFenceViolation[] {
  const violations: PathFenceViolation[] = [];
  for (const doc of docs) {
    for (const entry of consumedFenceViolations(doc.text)) {
      violations.push({ ...entry, path: doc.path ?? null });
    }
  }
  return violations;
}
