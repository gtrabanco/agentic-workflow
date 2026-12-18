/**
 * Section locator — fence-safe Markdown section/range location and a lossless
 * byte-offset splice (issue #407).
 *
 * The defect this module exists for: a raw `indexOf("\n## ")` heading scan
 * matches `## `-like lines inside fenced code blocks, so it corrupts a section
 * body that documents Markdown (the `UnitDoc.setSection` class). Here the
 * document is parsed once with `mdast-util-from-markdown`, section bounds come
 * from node positions, and the mutation is a slice of the original string —
 * everything outside the reported range is carried through byte for byte.
 *
 * The source contract, frozen by the suite beside this file:
 *
 *   - A **section** is an ATX heading (a `heading` node whose source starts
 *     with one to six `#` and a space) that is a **direct child of the document
 *     root**. A fenced line, a blockquote heading and a setext heading are
 *     never sections; an mdast setext heading would otherwise swallow a
 *     frontmatter block (`---` + `key: value` + `---`).
 *   - A section spans from its heading's start offset to the start offset of the
 *     next root heading of depth <= its own, or to end-of-document. Nested
 *     sections are inside their parent's range.
 *   - `start`/`end` are UTF-16 code-unit offsets into the source string, which
 *     is exactly what `String.prototype.slice` takes. `byteStart`/`byteEnd` are
 *     the derived UTF-8 byte offsets — a caller that hashes a range must use
 *     those, never the string offsets (multi-byte content makes them differ).
 *   - A selector resolving to zero sections raises `NO_MATCH`; more than one
 *     raises `AMBIGUOUS_MATCH`. Callers decide the policy — this module never
 *     guesses which duplicate was meant.
 *   - A line range covers each matched line **with its terminator**, so removing
 *     a line leaves no blank residue and a replacement carries its own newline
 *     (adjacent matches join into one range; disjoint matches are ambiguous).
 *
 * No normalization, no reformatting, no clock: same input, same output.
 */

import { fromMarkdown } from "mdast-util-from-markdown";

/** A regular expression in its JSON form, for callers that carry a selector as data. */
export interface RegexSource {
  source: string;
  flags?: string;
}

/** A line selector: a whole-line match, optionally scoped to one section. */
export interface LineSelector {
  /** Section scope; omitted or `null` searches the whole document. */
  within?: SectionSelector | null;
  /** Exact line content (terminator excluded), or a regex over that content. */
  line: string | RegExp | RegexSource;
}

/** Every accepted selector spelling. */
export type SectionSelector =
  | string
  | string[]
  | { heading: string }
  | { path: string[] }
  | { headingRegex: RegExp | RegexSource }
  | LineSelector;

/** The selector after normalization, JSON-serializable for the CLI envelope. */
export type NormalizedSelector =
  | { kind: "title"; title: string }
  | { kind: "path"; path: string[] }
  | { kind: "heading-regex"; source: string; flags: string }
  | { kind: "line"; within: NormalizedSelector | null; match: { kind: "exact"; text: string } | { kind: "regex"; source: string; flags: string } };

/** One root ATX section. Offsets are UTF-16 indices; the byte fields are UTF-8. */
export interface SectionDescriptor {
  depth: number;
  title: string;
  path: string[];
  start: number;
  end: number;
  byteStart: number;
  byteEnd: number;
  /** Whole section, 1-based inclusive. */
  lines: [number, number];
  /** The heading line, 1-based inclusive. */
  headingLines: [number, number];
}

/** A located section or line range, with the source bytes it owns. */
export interface SectionRange {
  kind: "section" | "line-range";
  start: number;
  end: number;
  byteStart: number;
  byteEnd: number;
  text: string;
  lines: [number, number];
  /** The scope section for a line range; the located section for a section. */
  section: SectionDescriptor | null;
  selector: NormalizedSelector;
}

export type SectionErrorCode = "NO_MATCH" | "AMBIGUOUS_MATCH" | "BAD_SELECTOR";

/** One internal heading record while a document is scanned. */
interface HeadingDraft {
  depth: number;
  title: string;
  start: number;
  headingLines: [number, number];
}

/** A section being built: opens with an end at document length, closed by the next peer. */
interface SectionDraft extends SectionDescriptor {
  end: number;
}

/** One memo entry: the parsed source and its mdast tree. */
interface ParseMemoEntry {
  source: string;
  ast: ReturnType<typeof fromMarkdown>;
}

/** One line span: its offsets and the content a matcher sees. */
interface LineSpan {
  start: number;
  end: number;
  content: string;
}

/** A byte-offset measurement event over one range boundary. */
interface ByteOffsetEvent {
  range: { start: number; end: number; byteStart?: number; byteEnd?: number };
  field: "byteStart" | "byteEnd";
  offset: number;
}

/**
 * The same-source parse memo (the suite-wall class issue #882 records on the
 * corpus suites): `fromMarkdown` is the dominant cost of every heading pass,
 * and the hot callers parse one document's source two and three times in a
 * single run (`sectionsWithIds` and `scanChunks` on the same bytes, then
 * `buildDocIndex` again in the next case). The memo holds a small bounded ring
 * of `{source, ast}` pairs keyed by the source string's value, so a repeated
 * pass over the same document reuses the parse and pays extraction only. It is
 * semantically neutral: the AST is never mutated and the descriptors
 * `listSections` builds are fresh objects per call, so a caller that mutates
 * its answer (like `sectionsWithIds` writing `.id`) cannot poison another
 * caller's.
 */
const PARSE_MEMO_LIMIT = 2048;
const parseMemo: ParseMemoEntry[] = [];

function parseSource(source: string): ReturnType<typeof fromMarkdown> {
  const hit = parseMemo.findIndex((entry) => entry.source === source);
  if (hit !== -1) {
    const [entry] = parseMemo.splice(hit, 1);
    parseMemo.unshift(entry);
    return entry.ast;
  }
  const ast = fromMarkdown(source);
  parseMemo.unshift({ source, ast });
  if (parseMemo.length > PARSE_MEMO_LIMIT) parseMemo.pop();
  return ast;
}

/** The closed set of selector-resolution failures. */
export const SECTION_ERROR_CODES: readonly SectionErrorCode[] = Object.freeze(["NO_MATCH", "AMBIGUOUS_MATCH", "BAD_SELECTOR"]);

/** A typed resolution failure: `code` is one of `SECTION_ERROR_CODES`. */
export class SectionLocatorError extends Error {
  readonly code: SectionErrorCode;
  readonly matches: number;
  readonly selector: unknown;
  constructor(code: SectionErrorCode, message: string, details: { matches?: number; selector?: unknown } = {}) {
    super(message);
    this.name = "SectionLocatorError";
    this.code = code;
    /** Sections (or lines) that matched; `0` for a malformed selector. */
    this.matches = details.matches ?? 0;
    /** The normalized selector that failed, JSON-serializable for the CLI envelope. */
    this.selector = details.selector ?? null;
  }
}

/** An ATX heading opens with at most three spaces, one to six `#`, then a space
 *  or the end of the line. Bounded to the widest legal prefix. */
const ATX_HEADING = /^ {0,3}#{1,6}(?:[ \t]|$)/;
/** The widest legal ATX prefix: 3 spaces + 6 hashes + one separator. */
const ATX_PREFIX_WIDTH = 10;

function assertSource(markdown: unknown): string {
  if (typeof markdown !== "string") {
    throw new TypeError(`section-locator: the document must be a string, got ${typeof markdown}`);
  }
  return markdown;
}

/** The plain text of a heading: text and inline-code values, links flattened,
 *  images as their alt text. Markup is never part of a title. */
function nodeText(node: { value?: unknown; type?: string; alt?: string | null; children?: unknown[] }): string {
  if (typeof node.value === "string") return node.value;
  if (node.type === "image") return node.alt ?? "";
  return (node.children ?? []).map((child) => nodeText(child as Parameters<typeof nodeText>[0])).join("");
}

/** 1-based start offset of every line. A trailing newline opens a final empty
 *  line, which is what every offset-to-line conversion then sees. */
function lineStarts(markdown: string): number[] {
  const starts = [0];
  for (let index = 0; index < markdown.length; index += 1) {
    if (markdown.charCodeAt(index) === 10) starts.push(index + 1);
  }
  return starts;
}

/** The 1-based line number that owns `offset`. */
function lineAt(starts: number[], offset: number): number {
  let low = 0;
  let high = starts.length - 1;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (starts[middle] <= offset) low = middle;
    else high = middle - 1;
  }
  return low + 1;
}

/** The 1-based line of the last byte (or code unit) inside a range, so a range
 *  ending on a newline reports the line it terminates, never the empty next one. */
function endLineAt(starts: number[], start: number, end: number): number {
  if (end <= start) return lineAt(starts, start);
  return lineAt(starts, end - 1);
}

/** One line span: its offsets, its terminator-inclusive end, and the content a
 *  matcher sees (no line terminator). */
function lineSpan(markdown: string, starts: number[], index: number): LineSpan {
  const start = starts[index];
  const end = index + 1 < starts.length ? starts[index + 1] : markdown.length;
  let contentEnd = end;
  if (contentEnd > start && markdown.charCodeAt(contentEnd - 1) === 10) contentEnd -= 1;
  if (contentEnd > start && markdown.charCodeAt(contentEnd - 1) === 13) contentEnd -= 1;
  return { start, end, content: markdown.slice(start, contentEnd) };
}

/**
 * Derive the UTF-8 byte offset of every range boundary in one forward pass, so
 * `listSections` stays linear in the document instead of re-measuring the
 * prefix once per section.
 */
function attachByteOffsets<T extends { start: number; end: number }>(markdown: string, ranges: T[]): (T & { byteStart: number; byteEnd: number })[] {
  const events: ByteOffsetEvent[] = [];
  for (const range of ranges) {
    events.push({ range, field: "byteStart", offset: range.start });
    events.push({ range, field: "byteEnd", offset: range.end });
  }
  events.sort((left, right) => left.offset - right.offset || (left.field === "byteStart" ? -1 : 1));
  let cursor = 0;
  let byte = 0;
  for (const event of events) {
    byte += Buffer.byteLength(markdown.slice(cursor, event.offset), "utf8");
    cursor = event.offset;
    event.range[event.field] = byte;
  }
  return ranges as (T & { byteStart: number; byteEnd: number })[];
}

function badSelector(message: string): never {
  throw new SectionLocatorError("BAD_SELECTOR", `section-locator: ${message}`);
}

/** A regex in its JSON form `{source, flags}`; `g`/`y` are dropped so `.test` is
 *  stateless across calls. */
function toRegex(value: unknown, field: string): { source: string; flags: string } {
  if (value instanceof RegExp) return { source: value.source, flags: value.flags.replace(/[gy]/g, "") };
  if (value && typeof value === "object" && typeof (value as RegexSource).source === "string" && ((value as RegexSource).flags === undefined || typeof (value as RegexSource).flags === "string")) {
    const candidate = value as RegexSource;
    const flags = (candidate.flags ?? "").replace(/[gy]/g, "");
    try {
      new RegExp(candidate.source, flags);
    } catch (error) {
      badSelector(`${field} is not a valid regular expression: ${(error as Error).message}`);
    }
    return { source: candidate.source, flags };
  }
  badSelector(`${field} must be a RegExp or its JSON form {source, flags}`);
}

function headingTitle(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim() === "") badSelector(`${field} must be a non-empty heading title`);
  return value;
}

function headingPath(value: unknown, field: string): string[] {
  if (!Array.isArray(value) || value.length === 0) badSelector(`${field} must be a non-empty array of heading titles`);
  return value.map((entry, index) => headingTitle(entry, `${field}[${index}]`));
}

/** Normalize every accepted selector spelling into one JSON-serializable form. */
function normalizeSelector(selector: unknown): NormalizedSelector {
  if (typeof selector === "string") return { kind: "title", title: headingTitle(selector, "the title selector") };
  if (Array.isArray(selector)) return { kind: "path", path: headingPath(selector, "the path selector") };
  if (!selector || typeof selector !== "object") {
    badSelector("a selector is a heading title, a path array, or an object");
  }
  const raw = selector as Record<string, unknown>;
  const forms = ["heading", "path", "headingRegex", "line"].filter((key) => Object.prototype.hasOwnProperty.call(raw, key));
  if (forms.length !== 1) badSelector("a selector object carries exactly one of heading, path, headingRegex, line");
  const form = forms[0];
  if (form !== "line" && Object.prototype.hasOwnProperty.call(raw, "within")) {
    badSelector("within only scopes a line selector");
  }
  if (form === "heading") return { kind: "title", title: headingTitle(raw.heading, "heading") };
  if (form === "path") return { kind: "path", path: headingPath(raw.path, "path") };
  if (form === "headingRegex") return { kind: "heading-regex", ...toRegex(raw.headingRegex, "headingRegex") };
  let within: NormalizedSelector | null = null;
  if (raw.within !== undefined && raw.within !== null) {
    within = normalizeSelector(raw.within);
    if (within.kind === "line") badSelector("within scopes a line selector to a section, not to another line selector");
  }
  if (typeof raw.line === "string") return { kind: "line", within, match: { kind: "exact", text: raw.line } };
  return { kind: "line", within, match: { kind: "regex", ...toRegex(raw.line, "line") } };
}

/**
 * listSections(markdown) — every root ATX section, in document order.
 * Each descriptor: `{depth, title, path, start, end, byteStart, byteEnd, lines,
 * headingLines}`, where `lines` is the whole section and `headingLines` the
 * heading line, both 1-based inclusive.
 */
export function listSections(markdown: string): SectionDescriptor[] {
  const source = assertSource(markdown);
  const starts = lineStarts(source);
  const headings: HeadingDraft[] = [];
  for (const node of parseSource(source).children) {
    if (node.type !== "heading" || !node.position || node.position.start.offset === undefined || node.position.end.line === undefined) continue;
    const start = node.position.start.offset;
    if (!ATX_HEADING.test(source.slice(start, start + ATX_PREFIX_WIDTH))) continue;
    headings.push({
      depth: node.depth ?? 0,
      title: nodeText(node).trim(),
      start,
      headingLines: [node.position.start.line ?? 0, node.position.end.line],
    });
  }

  const sections: SectionDraft[] = [];
  const open: SectionDraft[] = [];
  for (const heading of headings) {
    while (open.length > 0 && open[open.length - 1].depth >= heading.depth) {
      open.pop()!.end = heading.start;
    }
    const added: SectionDraft = {
      depth: heading.depth,
      title: heading.title,
      path: [...open.map((section) => section.title), heading.title],
      start: heading.start,
      end: source.length,
      headingLines: heading.headingLines,
      lines: [0, 0],
      byteStart: 0,
      byteEnd: 0,
    };
    open.push(added);
    sections.push(added);
  }

  for (const section of sections) {
    section.lines = [lineAt(starts, section.start), endLineAt(starts, section.start, section.end)];
  }
  return attachByteOffsets(source, sections);
}

function matchSections(sections: SectionDescriptor[], selector: NormalizedSelector): SectionDescriptor[] {
  if (selector.kind === "title") return sections.filter((section) => section.title === selector.title);
  if (selector.kind === "path") {
    return sections.filter(
      (section) => section.path.length === selector.path.length && section.path.every((title, index) => title === selector.path[index]),
    );
  }
  if (selector.kind === "line") return [];
  const regex = new RegExp(selector.source, selector.flags);
  return sections.filter((section) => regex.test(section.title));
}

function describeSelector(selector: NormalizedSelector): string {
  if (selector.kind === "title") return `the heading title "${selector.title}"`;
  if (selector.kind === "path") return `the heading path ${selector.path.map((title) => `"${title}"`).join(" > ")}`;
  if (selector.kind === "heading-regex") return `the heading regex /${selector.source}/${selector.flags}`;
  return "the line selector";
}

/** Resolve exactly one section or raise the typed failure. */
function resolveSection(source: string, selector: NormalizedSelector): SectionDescriptor {
  const sections = listSections(source);
  const matches = matchSections(sections, selector);
  if (matches.length === 0) {
    throw new SectionLocatorError("NO_MATCH", `section-locator: no section matches ${describeSelector(selector)}`, {
      matches: 0,
      selector,
    });
  }
  if (matches.length > 1) {
    throw new SectionLocatorError(
      "AMBIGUOUS_MATCH",
      `section-locator: ${matches.length} sections match ${describeSelector(selector)}; disambiguate with a path selector`,
      { matches: matches.length, selector },
    );
  }
  return matches[0];
}

function lineMatcher(match: { kind: "exact"; text: string } | { kind: "regex"; source: string; flags: string }): (content: string) => boolean {
  if (match.kind === "exact") return (content) => content === match.text;
  const regex = new RegExp(match.source, match.flags);
  return (content) => regex.test(content);
}

function locateLines(source: string, selector: Extract<NormalizedSelector, { kind: "line" }>): SectionRange {
  const section = selector.within === null ? null : resolveSection(source, selector.within);
  const starts = lineStarts(source);
  const matches = lineMatcher(selector.match);
  const indices: number[] = [];
  for (let index = 0; index < starts.length; index += 1) {
    const span = lineSpan(source, starts, index);
    if (section !== null && (span.start < section.start || span.start >= section.end)) continue;
    if (matches(span.content)) indices.push(index);
  }
  if (indices.length === 0) {
    throw new SectionLocatorError("NO_MATCH", `section-locator: no line matches ${describeSelector(selector)}`, {
      matches: 0,
      selector,
    });
  }
  const contiguous = indices.every((index, position) => position === 0 || index === indices[position - 1] + 1);
  if (!contiguous) {
    throw new SectionLocatorError(
      "AMBIGUOUS_MATCH",
      `section-locator: ${indices.length} non-adjacent lines match ${describeSelector(selector)}; a range is contiguous`,
      { matches: indices.length, selector },
    );
  }
  const first = lineSpan(source, starts, indices[0]);
  const last = lineSpan(source, starts, indices[indices.length - 1]);
  return makeRange(source, starts, "line-range", first.start, last.end, section, selector);
}

function makeRange(
  source: string,
  starts: number[],
  kind: "section" | "line-range",
  start: number,
  end: number,
  section: SectionDescriptor | null,
  selector: NormalizedSelector,
): SectionRange {
  const [range] = attachByteOffsets(source, [{ start, end }]);
  return {
    kind,
    start,
    end,
    byteStart: range.byteStart,
    byteEnd: range.byteEnd,
    text: source.slice(start, end),
    lines: [lineAt(starts, start), endLineAt(starts, start, end)],
    section,
    selector,
  };
}

/**
 * locate(markdown, selector) — the single section or line range a selector
 * names. Raises `SectionLocatorError` on `NO_MATCH`, `AMBIGUOUS_MATCH` and
 * `BAD_SELECTOR`; callers decide whether a miss is fatal.
 */
export function locate(markdown: string, selector: SectionSelector): SectionRange {
  const source = assertSource(markdown);
  const normalized = normalizeSelector(selector);
  if (normalized.kind === "line") return locateLines(source, normalized);
  const section = resolveSection(source, normalized);
  return makeRange(source, lineStarts(source), "section", section.start, section.end, section, normalized);
}

/**
 * splice(markdown, selector, replacement) — the source string with exactly the
 * located range replaced. `{text, range}`; untouched bytes are the source's.
 */
export function splice(markdown: string, selector: SectionSelector, replacement: string): { text: string; range: SectionRange } {
  if (typeof replacement !== "string") {
    throw new TypeError(`section-locator: the replacement must be a string, got ${typeof replacement}`);
  }
  const source = assertSource(markdown);
  const range = locate(source, selector);
  return { text: source.slice(0, range.start) + replacement + source.slice(range.end), range };
}

/** remove(markdown, selector) — splice the range away. */
export function remove(markdown: string, selector: SectionSelector): { text: string; range: SectionRange } {
  return splice(markdown, selector, "");
}

/** replace(markdown, selector, replacement) — splice the range to new text. */
export function replace(markdown: string, selector: SectionSelector, replacement: string): { text: string; range: SectionRange } {
  return splice(markdown, selector, replacement);
}
