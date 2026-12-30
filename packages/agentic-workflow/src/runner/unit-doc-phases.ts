/**
 * unit-doc-phases.ts — parser for `P<n> —` bullets in a unit doc's `## Tasks`
 * section.
 *
 * This module owns the shared grammar that both `phase-lint.mjs` (the linter)
 * and `unit-route.ts` (the router) need.  Keeping it separate prevents
 * the 1 000+ line linter from being pulled into every router invocation
 * (issue #291 / unit 73 F3). It also owns the one in-flight unit-doc corpus
 * rule (cycle-2 review F20): the roadmap + fix-index row grammar and the
 * dated-progress filter that `promise-coherence` and `vocabulary-probe` used
 * to keep as byte-similar copies that could silently disagree.
 */

import fs from "node:fs";
import path from "node:path";
import { LOG_KIND_TOKENS as LOG_KINDS } from "@gtrabanco/agentic-workflow-schema";
import {
  FIX_INDEX_DOCUMENT,
  ROADMAP_FEATURES_HEADING,
  ROADMAP_FIXES_HEADING,
  readRoadmapIndex,
  roadmapSection,
} from "../index-document.ts";

export interface Fence {
  char: string;
  length: number;
}

export interface Section {
  heading: string;
  raw: string;
}

export interface PhasesResult {
  phases: Phase[];
  orphans: string[];
}

export interface Phase {
  number: number;
  title: string;
  tasks: string[];
  taskScan: string[];
  ticks: string[];
  layer: string | null;
  kind: string;
  validator: string | null;
  relevantFiles: string | null;
  implements?: string | null;
  plannedConsumer?: string | null;
  duplicate: boolean;
  body: string[];
}

export interface Requirement {
  id: string;
  title: string;
  quote: string | null;
  skip: string | null;
}

export interface SpecsResult {
  requirements: Requirement[];
  present: boolean;
}

export interface LogEntry {
  kind: string;
  number: number;
  token: string;
  body: string;
}

export interface LogResult {
  lines: LogEntry[];
  present: boolean;
}

export interface SectionBound {
  start: number;
  end: number;
  line: number;
}

export interface InFlightDoc {
  file: string;
  lines: string[];
}

/** A fence the line opens, or null: three-or-more backticks/tildes. */
export const FENCE_OPEN = /^(`{3,}|~{3,})/;
/** A closing fence: same character at equal-or-greater length. */
export const FENCE_CLOSE = /^(`{3,}|~{3,})$/;
/** A `P<n> —` task bullet, optionally carrying the executed-phase tick mark. */
const UNIT_DOC_BULLET = /^ {0,3}[-*+] (?:\[[ xX]\] )?P(\d+)\s*[—-]\s+(\S.*)$/;
/** The `(Implements: S1, S2)` link line a re-cut task bullet carries. Anchored like
 *  `Relevant files:` — the link is metadata on its own line, so a sentence that
 *  quotes the shape inside a task's prose is task text, never the phase's link. */
const IMPLEMENTS_LINK = /^\(Implements:\s*([^)]*)\)$/;
/** The `(Planned consumer: <surface, surface…>)` cell a scaffold task cites its
 *  planned consumer through (feat 745, decision D3): metadata on its own line,
 *  resolved against the linted doc's sibling `decisions.md` `residual-promise@1`
 *  rows — never task text. */
const PLANNED_CONSUMER_LINK = /^\(Planned consumer:\s*([^)]*)\)$/;
/** A `(skip: <reason>)` written-skip marker on a requirement line (feat 745,
 *  decision D4): closes the marker at line end, so prose naming the shape
 *  mid-line is never a marker. */
const REQUIREMENT_SKIP = /\(skip:\s*([^)]*)\)$/;
/** Metadata line that attaches relevant-files to the preceding bullet. */
const UNIT_DOC_RELEVANT_FILES = /^\s*[-*+]\s+Relevant files:\s*(.*)$/;

export function openFence(trimmed: string): Fence | null {
  const match = FENCE_OPEN.exec(trimmed);
  return match ? { char: match[1][0], length: match[1].length } : null;
}

export function closesFence(trimmed: string, fence: Fence): boolean {
  const match = FENCE_CLOSE.exec(trimmed);
  return Boolean(match && match[1][0] === fence.char && match[1].length >= fence.length);
}

/** A `## ` level-2 heading, used as the section bound. */
const H2_HEADING = /^## /;

/**
 * Partition a unit doc into its preamble and its level-2 sections, fence-aware.
 *
 * `sectionBounds` answers "where is section X" for one reader; a projection that
 * rewrites a document needs the whole partition *and* the raw bytes of every
 * section, so a kept section is re-emitted verbatim rather than re-rendered (a
 * re-render is how a projection silently rewrites prose nobody asked it to
 * touch). A `## ` line inside a fence is content, never a boundary — the same
 * grammar `sectionBounds` uses, which is why both live here.
 *
 * @param {string} text — the full unit doc text.
 * @returns {{ preamble: string, sections: { heading: string, raw: string }[] }}
 */
export function splitSections(text: string): { preamble: string; sections: Section[] } {
  const sections: Section[] = [];
  let preambleEnd = text.length;
  let fence: Fence | null = null;
  let start: number | null = null;
  let heading = "";
  let offset = 0;
  while (offset < text.length) {
    const eol = text.indexOf("\n", offset);
    const lineEnd = eol === -1 ? text.length : eol;
    const line = text.slice(offset, lineEnd);
    const trimmed = line.trim();
    if (fence) {
      if (closesFence(trimmed, fence)) fence = null;
    } else {
      const opened = openFence(trimmed);
      if (opened) fence = opened;
      else if (H2_HEADING.test(trimmed)) {
        if (start === null) preambleEnd = offset;
        else sections.push({ heading, raw: text.slice(start, offset) });
        start = offset;
        heading = line.replace(/^\s*## /u, "").trim();
      }
    }
    offset = lineEnd + 1;
  }
  if (start !== null) sections.push({ heading, raw: text.slice(start) });
  return { preamble: text.slice(0, preambleEnd), sections };
}

/**
 * Locate the real `## Tasks` section, ignoring headings that sit inside a
 * fenced code block.
 *
 * @param {string} text — the full unit doc text.
 * @returns {{ start: number, end: number } | null} offsets of the section body
 *   (after the heading line, before the next level-2 heading or EOF).
 */
export function locateTasksSection(text: string): { start: number; end: number } | null {
  let fence: Fence | null = null;
  let offset = 0;
  let bodyStart: number | null = null;
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    const lineStart = offset;
    offset += line.length + 1; // the split swallowed one newline
    if (fence) {
      if (closesFence(trimmed, fence)) fence = null;
      continue;
    }
    const opened = openFence(trimmed);
    if (opened) {
      fence = opened;
      continue;
    }
    if (bodyStart === null) {
      if (/^## Tasks[ \t]*$/.test(trimmed)) bodyStart = offset;
      continue;
    }
    if (H2_HEADING.test(trimmed)) return { start: bodyStart, end: lineStart };
  }
  return bodyStart === null ? null : { start: bodyStart, end: text.length };
}

/**
 * Parse a unit doc's `## Tasks` section into phases and orphans.
 *
 * @param {string} text — the full unit doc text.
 * @returns {{ phases: Array<{number, title, tasks, taskScan, ticks, layer, kind, validator, relevantFiles, duplicate, body}>, orphans: Array<string> }}
 */
export function parseUnitDocPhases(text: string): PhasesResult {
  // Locate `## Tasks` and its body bound with the same fence state machine the
  // body scan uses: a `## Tasks` example inside a fenced code block is quoted
  // text, never the real section (F-74-1: locating it with a bare regex let a
  // fenced example hijack the section and linte a `P9` sample while the real
  // `P1` went unjudged).
  const section = locateTasksSection(text);
  if (!section) return { phases: [], orphans: [] };
  const { start, end } = section;
  const body = text.slice(start, end);

  const phases: { number: number; lines: string[]; relevantFiles: string | null; duplicate: boolean; implements: string | null; plannedConsumer: string | null }[] = [];
  const orphans: string[] = [];
  const seen = new Set<number>();
  let current: { number: number; lines: string[]; relevantFiles: string | null; duplicate: boolean; implements: string | null; plannedConsumer: string | null } | null = null;
  let mode = "prose";
  let closed = false;
  let fence: Fence | null = null;
  for (const line of body.split("\n")) {
    const trimmed = line.trim();
    // Fence inertness — the same contract the plan grammar keeps: a fenced
    // example of a bullet is quoted text, never a phase, so a unit doc may
    // show its own shape without linting the example.
    if (fence) {
      if (closesFence(trimmed, fence)) fence = null;
      continue;
    }
    const opened = openFence(trimmed);
    if (opened) {
      fence = opened;
      continue;
    }
    const bullet = UNIT_DOC_BULLET.exec(line);
    if (bullet) {
      const number = Number(bullet[1]);
      current = { number, lines: [bullet[2]], relevantFiles: null, duplicate: seen.has(number), implements: null, plannedConsumer: null };
      seen.add(number);
      phases.push(current);
      mode = "prose";
      closed = false;
      continue;
    }
    const files = UNIT_DOC_RELEVANT_FILES.exec(line);
    if (files) {
      if (!current) {
        orphans.push(trimmed);
        continue;
      }
      current.relevantFiles =
        current.relevantFiles === null ? files[1] : `${current.relevantFiles} ${files[1]}`;
      mode = "files";
      closed = false;
      continue;
    }
    if (!current) continue;
    if (trimmed === "") {
      closed = true;
      continue;
    }
    if (/^#{1,6}\s/.test(trimmed)) {
      current = null;
      mode = "prose";
      closed = false;
      continue;
    }
    if (closed) {
      // Prose after a blank line is a new block, not a continuation of the
      // bullet; only the metadata line may still attach at this point.
      current = null;
      mode = "prose";
      closed = false;
      continue;
    }
    if (mode === "files") {
      current.relevantFiles = `${current.relevantFiles} ${trimmed}`;
      continue;
    }
    // A re-cut bullet's requirement link is its own line (`(Implements: S1, S2)`)
    // and is metadata, exactly like `Relevant files:` — it never becomes task text,
    // and no line that merely quotes the shape inside a sentence replaces it (F46).
    const link = IMPLEMENTS_LINK.exec(trimmed);
    if (link) {
      current.implements = link[1];
      continue;
    }
    const planned = PLANNED_CONSUMER_LINK.exec(trimmed);
    if (planned) {
      current.plannedConsumer = planned[1];
      continue;
    }
    current.lines.push(trimmed);
  }

  const built = phases.map((phase) => {
    const first = (phase.lines[0] || "").trim();
    const titleEnd = first.indexOf("(validator:");
    const head = (titleEnd === -1 ? first : first.slice(0, titleEnd)).trim();
    const title = (head.split(":")[0] || head).trim() || first;
    const scan = phase.lines.join(" ");
    const validatorAt = scan.indexOf("(validator:");
    const validator =
      validatorAt === -1
        ? null
        : scan.slice(validatorAt + "(validator:".length).replace(/\)\s*$/, "").trim();
    return {
      number: phase.number,
      title,
      tasks: [first],
      taskScan: [scan],
      ticks: [],
      layer: null,
      kind: "unit-doc",
      validator,
      relevantFiles: phase.relevantFiles,
      implements: phase.implements,
      plannedConsumer: phase.plannedConsumer,
      duplicate: phase.duplicate,
      body: phase.lines,
    };
  });
  return { phases: built, orphans };
}
// ---------------------------------------------------------------------------
// The re-cut (`spec-by-reference`) grammar — issue #308
//
// A migrated unit doc numbers its requirements `S#` in `## Specs` (each one
// quoting the requester verbatim), links every task bullet to the requirements
// it implements, and appends its history to one `## Log` whose lines carry a
// closed kind token. The linter and the router read the same three readers, so
// the two can never disagree about what a migrated document says.
// ---------------------------------------------------------------------------

/**
 * The closed log-kind vocabulary, published by the unit-doc templates as the
 * `log-kind@1` block. This module is the reader of that block's `token` column;
 * the set itself is the schema package's published `LOG_KIND_TOKENS` (owner:
 * `vocabulary-residency@1`), re-exported under the crate's spelling
 * (`packages/agentic-workflow/test/phase-lint.test.ts` pins the template to this exact list).
 */
export { LOG_KINDS };

/** A requirement heading in `## Specs`: `**S1 — title.**` / `**S2a — title.**`. */
const SPEC_REQUIREMENT = /^\*\*(S\d+[a-z]?)\s*—\s*(.*)$/;
/** A log line: `- **L1** — …` (the kind token is the id prefix). */
const LOG_LINE = /^[-*+]\s+\*\*([A-Z]+)(\d+)\*\*\s*[—-]\s*(.*)$/;

/**
 * Read `## Specs` into requirement records.
 *
 * @param {string} text — the full unit doc text.
 * @returns {{ requirements: Array<{ id, title, quote }>, present: boolean }}
 *   `quote` is the requirement's first blockquote line, `null` when it has none
 *   (the defect the linter reports as `spec-quote-missing`).
 */
export function parseSpecs(text: string): SpecsResult {
  const body = sectionText(text, "Specs");
  if (body === null) return { requirements: [], present: false };
  const requirements: Requirement[] = [];
  let current: Requirement | null = null;
  let fence: Fence | null = null;
  for (const line of body.split("\n")) {
    const trimmed = line.trim();
    if (fence) {
      if (closesFence(trimmed, fence)) fence = null;
      continue;
    }
    const opened = openFence(trimmed);
    if (opened) {
      fence = opened;
      continue;
    }
    const heading = SPEC_REQUIREMENT.exec(trimmed);
    if (heading) {
      // The heading is `**S1 — title.**`, optionally followed by a note
      // (`_…_`): the title ends at the bold close, the note is not a title.
      const title = heading[2].replace(/\*\*[\s\S]*$/, "").trim();
      // The written-skip marker (feat 745, D4) rides the same heading line and
      // is the requirement's, not a quote's: `null` no marker, `""` a marker
      // with no reason (the linter refuses), otherwise the reason itself.
      const skip = REQUIREMENT_SKIP.exec(trimmed);
      current = { id: heading[1], title, quote: null, skip: skip === null ? null : skip[1].trim() };
      requirements.push(current);
      continue;
    }
    if (!current || current.quote !== null) continue;
    // The quote is the blockquote body; a bold marker (`> **S1a** — …`) and the
    // guillemets a translated correction arrives in are markers, not the words.
    const quoted = /^>\s*(.*)$/.exec(trimmed);
    if (quoted === null) continue;
    const words = quoted[1].replace(/^\*\*[^*]+\*\*\s*[—-]?\s*/, "").trim();
    if (words === "") continue;
    if (/^«.*»$/.test(words)) current.quote = words.slice(1, -1).trim();
    else current.quote = words;
  }
  return { requirements, present: true };
}

/**
 * Read `## Log` into its lines.
 *
 * @param {string} text — the full unit doc text.
 * @returns {{ lines: Array<{ kind, number, token, body }>, present: boolean }}
 */
export function parseLog(text: string): LogResult {
  const body = sectionText(text, "Log");
  if (body === null) return { lines: [], present: false };
  const lines: LogEntry[] = [];
  let fence: Fence | null = null;
  for (const line of body.split("\n")) {
    const trimmed = line.trim();
    if (fence) {
      if (closesFence(trimmed, fence)) fence = null;
      continue;
    }
    const opened = openFence(trimmed);
    if (opened) {
      fence = opened;
      continue;
    }
    const entry = LOG_LINE.exec(trimmed);
    if (entry) lines.push({ kind: entry[1], number: Number(entry[2]), token: `${entry[1]}${entry[2]}`, body: entry[3] });
  }
  return { lines, present: true };
}

/** The `P<n>` phases a `## Log` records, in order — a `P<n>` progress line is the receipt. */
export function loggedPhases(text: string): number[] {
  const { lines, present } = parseLog(text);
  if (!present) return [];
  return lines.filter((line) => line.kind === "P").map((line) => line.number);
}

/** The raw body of one level-2 section, fence-aware; `null` when absent. */
export function sectionText(text: string, name: string): string | null {
  let fence: Fence | null = null;
  let offset = 0;
  let start: number | null = null;
  const heading = new RegExp(`^## ${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[ \\t]*$`);
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    const lineStart = offset;
    offset += line.length + 1;
    if (fence) {
      if (closesFence(trimmed, fence)) fence = null;
      continue;
    }
    const opened = openFence(trimmed);
    if (opened) {
      fence = opened;
      continue;
    }
    if (start === null) {
      if (heading.test(trimmed)) start = offset;
      continue;
    }
    if (H2_HEADING.test(trimmed)) return text.slice(start, lineStart);
  }
  return start === null ? null : text.slice(start);
}

/**
 * The template ledger sub-sections a unit doc places beside its criteria.
 * They are sibling headings of the acceptance block's own level-3 scope, so a
 * lawful insert of one must leave the `ac-hash` window's digest unchanged (the
 * audit's defects: `### Obligations` / `### Planning evidence` sat inside the
 * hashed `## Acceptance criteria` window and invalidated the freeze on insert).
 * The one owner of this list, consumed by the `ac-hash` digest owner and the
 * acceptance reader so both hash the same bytes.
 */
export const ACCEPTANCE_WINDOW_EXCLUDED_SUBHEADS = Object.freeze([
  "Obligations",
  "Planning evidence",
  "Planning obligations",
]);

/**
 * The acceptance section's bytes as the `ac-hash` window defines them: the
 * `## Acceptance criteria` body up to the next level-2 heading, minus any
 * excluded template-ledger sub-section (`### Obligations`, `### Planning
 * evidence`, …) whose sub-tree begins inside it. Fence-aware: a `###` inside a
 * fenced block never bounds anything. `null` when the section is absent.
 *
 * The window is defined by section boundaries, never by "the text after the
 * heading" — that definition is what made a lawful sibling insert invalidate
 * the frozen digest.
 */
export function acceptanceWindowText(text: string, name = "Acceptance criteria"): string | null {
  const body = sectionText(text, name);
  if (body === null) return null;
  const excluded = new Set(ACCEPTANCE_WINDOW_EXCLUDED_SUBHEADS);
  const spans: Array<[number, number]> = [];
  const heading = /^(#{2,6})[ \t]+(.+?)[ \t]*$/;
  const lines = body.split("\n");
  const offsets: number[] = [];
  let offset = 0;
  for (const line of lines) {
    offsets.push(offset);
    offset += line.length + 1;
  }
  let fence: Fence | null = null;
  for (let index = 0; index < lines.length; index += 1) {
    const trimmed = lines[index].trim();
    if (fence) {
      if (closesFence(trimmed, fence)) fence = null;
      continue;
    }
    const opened = openFence(trimmed);
    if (opened) {
      fence = opened;
      continue;
    }
    const match = heading.exec(trimmed);
    if (match === null || !excluded.has(match[2].trim())) continue;
    const level = match[1].length;
    let end = body.length;
    let inner: Fence | null = null;
    for (let next = index + 1; next < lines.length; next += 1) {
      const candidate = lines[next].trim();
      if (inner) {
        if (closesFence(candidate, inner)) inner = null;
        continue;
      }
      const innerOpen = openFence(candidate);
      if (innerOpen) {
        inner = innerOpen;
        continue;
      }
      const nextHeading = /^(#{2,6})[ \t]+/.exec(candidate);
      if (nextHeading && nextHeading[1].length <= level) {
        end = offsets[next];
        break;
      }
    }
    spans.push([offsets[index], end]);
  }
  if (spans.length === 0) return body;
  // Drop any span inside another so an overlapping nested exclusion is removed
  // once, never sliced twice (which would corrupt the offsets).
  const ordered = [...spans].sort((left, right) => left[0] - right[0]);
  const disjoint: Array<[number, number]> = [];
  for (const span of ordered) {
    const last = disjoint[disjoint.length - 1];
    if (last !== undefined && span[0] < last[1]) continue;
    disjoint.push(span);
  }
  disjoint.sort((left, right) => right[0] - left[0]);
  let sliced = body;
  for (const [start, end] of disjoint) sliced = sliced.slice(0, start) + sliced.slice(end);
  return sliced;
}

/* --------------------------------------------- any-level heading anchors */

/**
 * Every section a heading title opens, at any level from 2 to 6, fence-aware.
 *
 * `sectionBounds` is the unit-doc reader and matches level 2 by exact name; the
 * prose-gate inventory anchors rules that live under `###`/`####` headings in
 * `AGENTS.md` and the policy references, and those anchors need the same two
 * properties: the grammar has one home (here) and a heading inside a fenced
 * example never bounds anything. Returns `{ start, end, line }` where `start`
 * is the heading's own offset, `end` the next heading of equal-or-higher level
 * (or EOF) and `line` the 1-based heading line.
 */
export function headingBoundsAll(text: string, title: string): SectionBound[] {
  const escaped = title.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const heading = new RegExp(`^(#{2,6})[ \\t]+${escaped}[ \\t]*$`);
  const lines = text.split("\n");
  const offsets: number[] = [];
  let offset = 0;
  for (const line of lines) {
    offsets.push(offset);
    offset += line.length + 1;
  }
  const bounds: SectionBound[] = [];
  let fence: Fence | null = null;
  for (let index = 0; index < lines.length; index += 1) {
    const trimmed = lines[index].trim();
    if (fence) {
      if (closesFence(trimmed, fence)) fence = null;
      continue;
    }
    const opened = openFence(trimmed);
    if (opened) {
      fence = opened;
      continue;
    }
    const match = heading.exec(trimmed);
    if (!match) continue;
    const level = match[1].length;
    let end = text.length;
    let inner: Fence | null = null;
    for (let next = index + 1; next < lines.length; next += 1) {
      const candidate = lines[next].trim();
      if (inner) {
        if (closesFence(candidate, inner)) inner = null;
        continue;
      }
      const innerOpen = openFence(candidate);
      if (innerOpen) {
        inner = innerOpen;
        continue;
      }
      const nextHeading = /^(#{2,6})[ \t]+/.exec(candidate);
      if (nextHeading && nextHeading[1].length <= level) {
        end = offsets[next];
        break;
      }
    }
    bounds.push({ start: offsets[index], end, line: index + 1 });
  }
  return bounds;
}

/** The `[from, to)` range of one level-2 section, its heading included, or null.
 * Fence-aware: fenced blocks inside the section body are skipped so a line
 * like `## Status` inside a code block does not truncate the section. The
 * old fence-unaware copy (`/^## /m`) is the defect class #308 F28.
 */
export function sectionBounds(text: string, name: string): [number, number] | null {
  let fence: Fence | null = null;
  let start: number | null = null;
  const heading = new RegExp(
    `^## ${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[ \t]*$`,
  );
  for (let offset = 0; offset < text.length; offset++) {
    const eol = text.indexOf("\n", offset);
    const lineEnd = eol === -1 ? text.length : eol;
    const trimmed = text.slice(offset, lineEnd).trim();
    if (fence) {
      if (closesFence(trimmed, fence)) fence = null;
      offset = lineEnd;
      continue;
    }
    const opened = openFence(trimmed);
    if (opened) {
      fence = opened;
      offset = lineEnd;
      continue;
    }
    if (start === null) {
      if (heading.test(trimmed)) start = offset;
      offset = lineEnd;
      continue;
    }
    if (H2_HEADING.test(trimmed)) return [start, offset];
    // Advance past this line before the loop's `offset++` skips the newline;
    // without it the loop re-slices the same line once per character — the F7
    // quadratic class, found by the unit-84 sibling pin on a 50k-char log line.
    offset = lineEnd;
  }
  return start === null ? null : [start, text.length];
}

/* ------------------------------------------------------- in-flight corpus */

/** A roadmap row: `| NN | `slug` | status |`. */
const ROADMAP_ROW = /^\|\s*(\d+)\s*\|\s*`([a-z0-9-]+)`\s*\|\s*([^|]+)\|/;
/** A fix-index row: `| [#N](url) | slug | status |`. */
const FIX_ROW = /^\|\s*\[#(\d+)\]\([^)]*\)\s*\|\s*([a-z0-9-]+)\s*\|\s*`?([a-z-]+)`?/;
/** The dated progress entry that makes a plan a unit in flight. */
const IN_FLIGHT_PROGRESS = /\d{4}-\d{2}-\d{2} \d{2}:\d{2} — /;

function readLinesUnder(root: string, relative: string): string[] | null {
  try {
    return fs.readFileSync(path.join(root, relative), "utf8").split(/\r?\n/);
  } catch {
    return null;
  }
}

/**
 * The unit docs the roadmap and the fix index still call in flight, read
 * once: `{ file, lines }` pairs, `file` repository-relative. A plan that was
 * never started is a plan, not a promise — a dated progress entry makes it
 * live. The one owner of this rule (cycle-2 review F20): both gates consume
 * it, so the corpus they examine cannot drift apart in silence.
 */
export function inFlightUnitDocs(root: string): InFlightDoc[] {
  const out: string[] = [];
  // One index (issue #319): the features and the fixes are two tables of the
  // same document, so each row grammar is fed its own table and never the whole
  // file — a feature row numbered N is not a fix row for issue N.
  const index = readRoadmapIndex(root);
  if (index !== null) {
    const features = roadmapSection(index.text, ROADMAP_FEATURES_HEADING) ?? index.text;
    for (const line of features.split("\n")) {
      const row = ROADMAP_ROW.exec(line);
      if (row === null) continue;
      if (/done|discarded|superseded/i.test(row[3])) continue;
      out.push(`docs/features/${row[1]}-${row[2]}/SPEC.md`);
    }
    const fixes = roadmapSection(index.text, ROADMAP_FIXES_HEADING);
    if (fixes !== null) {
      for (const line of fixes.split("\n")) {
        const row = FIX_ROW.exec(line);
        if (row === null) continue;
        if (/done/i.test(row[3])) continue;
        out.push(`docs/fix/${row[1]}-${row[2]}/SPEC.md`);
      }
    }
  }
  // A pre-319 tree keeps the fixes in their own file; the alias reads it until
  // the migration window closes.
  const standaloneFixes = index === null || roadmapSection(index.text, ROADMAP_FIXES_HEADING) === null
    ? readLinesUnder(root, FIX_INDEX_DOCUMENT)
    : null;
  if (standaloneFixes !== null) {
    for (const line of standaloneFixes) {
      const row = FIX_ROW.exec(line);
      if (row === null) continue;
      if (/done/i.test(row[3])) continue;
      out.push(`docs/fix/${row[1]}-${row[2]}/SPEC.md`);
    }
  }
  // In flight = the Progress log carries a dated entry (the same rule both
  // consumers stated before it was unified here).
  const docs: InFlightDoc[] = [];
  for (const file of out) {
    const lines = readLinesUnder(root, file);
    if (lines !== null && IN_FLIGHT_PROGRESS.test(lines.join("\n"))) docs.push({ file, lines });
  }
  return docs;
}
