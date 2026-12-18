/**
 * The derived structure index (issue #366, half A of #192).
 *
 * `doc index` regenerates a deterministic JSON structure document over the
 * repository's tracked Markdown corpus — the same corpus retrieval indexes
 * (`corpusFiles`, #192's "docs/** and skills/** first"). Per file: sections
 * with stable D5 ids through `chunks.mjs`' one shared ID function, frontmatter
 * parsed once per file by the chunks parser, skill triggers read from the
 * frontmatter `description`'s `Triggers:` clause. Unit docs (frontmatter
 * `type` in the repo's closed set) additionally carry their phase mapping —
 * `- [x] P<n>` rows from `## Tasks`, plus previous/current/next pointers — and
 * the bullet lines of their `## Dependencies` (or `## Depends on`) section.
 *
 * Determinism contract: content only — no timestamps, no mtimes, no HEAD — so
 * two runs over an unchanged corpus emit byte-identical canonical JSON
 * (issue #192's resolved open question: the structure index is the separate,
 * commit-compatible artifact; the retrieval `.db` stays 65's and untouched).
 *
 * The output is never a decision authority: no producer of gates or decisions
 * ever reads it (#192's transversal rule).
 */

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

import { canonicalJson, corpusFiles } from "./manifest.mjs";
import { leadingFrontmatterEnd, parseFrontmatter } from "./chunks.ts";
import type { FrontmatterMeta } from "./chunks.ts";
import { sectionsWithIds } from "./docops.ts";
import type { SectionWithId } from "./docops.ts";

/** The closed unit-doc frontmatter `type` set (the unit-doc template's keys). */
export const UNIT_DOC_TYPES: readonly string[] = Object.freeze(["feature", "fix", "docs", "chore"]);

/** One section row of a file's structure entry. */
export interface StructureSectionRow {
  id: string;
  title: string;
  depth: number;
  lines: [number, number];
}

/** One phase row read from a unit doc's `## Tasks` section. */
export interface PhaseRow {
  id: string;
  status: "open" | "complete";
}

/** The phase mapping of a unit doc: previous/current/next around the first open phase. */
export interface PhaseMapping {
  previous: string | null;
  current: string | null;
  next: string | null;
}

/** A unit doc's structure entry: kind, phases and dependency bullets. */
export interface UnitEntry {
  path: string;
  type: string;
  phases: PhaseRow[];
  previous: string | null;
  current: string | null;
  next: string | null;
  dependencies: string[];
}

/** One corpus file's structure row. */
export interface DocFileEntry {
  path: string;
  kind: "skill" | "doc";
  frontmatter: FrontmatterMeta;
  triggers: string[];
  sections: StructureSectionRow[];
  unit?: UnitEntry;
}

/** The full index document. */
export interface DocIndex {
  version: number;
  files: DocFileEntry[];
  units: UnitEntry[];
}

/** One in-memory corpus file fed to `buildDocIndex`. */
export interface CorpusFile {
  path: string;
  content: string;
}

/** The `doc index` CLI op's parsed grammar. */
export interface DocIndexGrammar {
  out: string | null;
  json: boolean;
}

const TRIGGERS_RE = /Triggers:\s*(.+)$/s;
const QUOTED_RE = /"([^"]+)"/g;

/** Skill triggers: the description scalar's `Triggers:` clause, or a
 *  frontmatter `triggers` key when the project declares one there. */
export function extractTriggers(meta: FrontmatterMeta): string[] {
  const declared = meta.triggers;
  const fromKey = Array.isArray(declared) ? declared : typeof declared === "string" && declared !== "" ? [declared] : [];
  if (fromKey.length > 0) return fromKey.map((t) => String(t).trim());
  const description = typeof meta.description === "string" ? meta.description : "";
  const match = TRIGGERS_RE.exec(description);
  if (!match) return [];
  // The clause's own convention is quoted, comma-separated tokens (and it
  // may carry trailing prose); quoted tokens win, a comma split remains the
  // fallback for an unquoted list.
  const quoted = [...match[1].matchAll(QUOTED_RE)].map((m) => m[1].trim()).filter((t) => t !== "");
  if (quoted.length > 0) return quoted;
  return match[1]
    .split(",")
    .map((t) => t.trim().replace(/^["'`]+|["'`]+$/g, ""))
    .filter((t) => t !== "");
}

/** The frontmatter block's lines, or an empty block when the file opens
 *  with anything else (including a lone `---` with no closer). */
function frontmatterLines(markdown: unknown): string[] {
  const lines = String(markdown).split(/\r?\n/);
  const end = leadingFrontmatterEnd(lines);
  return end === 0 ? [] : lines.slice(1, end - 1);
}

/** The section text of any section whose title is exactly `title` (first
 *  match in document order, nested headings included — `##` children of a
 *  root section are inside their parent's range). */
function sectionText(markdown: string, sections: SectionWithId[], title: string): string | null {
  for (const section of sections) {
    if (section.title === title) return markdown.slice(section.start, section.end);
  }
  return null;
}

/** Phase rows from a `## Tasks` section's bullets. The grammar is the
 *  phase-contract's unit-doc shape — `src/runner/unit-doc-phases.ts`'
 *  `UNIT_DOC_BULLET`: one `P<n> —` bullet, the executed-phase `[x]` tick
 *  OPTIONAL because the tick is state, never a second shape. A fenced example
 *  is quoted text and never a phase. The copy exists because this crate cannot
 *  import the repository's script tree; the parity case beside this file runs
 *  both parsers over the in-tree unit docs so they cannot drift. */
const PHASE_RE = /^ {0,3}[-*+] (?:\[([ xX])\] )?P(\d+)\s*[—-]\s+\S/;

function parsePhases(tasksText: string | null): PhaseRow[] {
  if (tasksText === null) return [];
  const phases: PhaseRow[] = [];
  let fence: string | null = null;
  for (const line of tasksText.split("\n")) {
    const trimmed = line.trim();
    if (fence !== null) {
      if (trimmed.startsWith(fence)) fence = null;
      continue;
    }
    const opened = /^(`{3,}|~{3,})/.exec(trimmed);
    if (opened) {
      fence = opened[1][0].repeat(3);
      continue;
    }
    const match = PHASE_RE.exec(line);
    if (match) {
      const tick = match[1];
      phases.push({ id: `P${match[2]}`, status: tick === undefined || tick.trim() === "" ? "open" : "complete" });
    }
  }
  return phases;
}

/** previous/current/next: `current` is the first open phase; the pointers are
 *  the phases immediately around it (null at either end). All open pointers
 *  stay content-derived — no clock, no ordering assumption beyond document
 *  order. */
function phaseMapping(phases: PhaseRow[]): PhaseMapping {
  const currentIndex = phases.findIndex((p) => p.status === "open");
  if (currentIndex === -1) return { previous: null, current: null, next: null };
  return {
    previous: currentIndex > 0 ? phases[currentIndex - 1].id : null,
    current: phases[currentIndex].id,
    next: currentIndex + 1 < phases.length ? phases[currentIndex + 1].id : null,
  };
}

/** The bullet lines of a unit doc's dependencies section (verbatim bodies,
 *  marker stripped). Both spellings the repo's unit docs use are accepted. */
function parseDependencies(markdown: string, sections: SectionWithId[]): string[] {
  const text = sectionText(markdown, sections, "Dependencies") ?? sectionText(markdown, sections, "Depends on");
  if (text === null) return [];
  const out = [];
  for (const line of text.split("\n").slice(1)) {
    const match = /^[-*] (.+)$/.exec(line);
    if (match) out.push(match[1].trim());
  }
  return out;
}

/** One corpus file's structure row. The document is parsed once — the same
 *  `sectionsWithIds` pass feeds the range rows, the phase section and the
 *  dependencies section. */
export function scanDocFile(path: string, content: string): DocFileEntry {
  const sections = sectionsWithIds(content, path);
  const meta: FrontmatterMeta = parseFrontmatter(frontmatterLines(content));
  const kind: "skill" | "doc" = /(^|\/)SKILL\.md$/.test(path) ? "skill" : "doc";
  const rows: StructureSectionRow[] = sections.map((s) => ({
    id: s.id,
    title: s.title,
    depth: s.depth,
    lines: [s.lines[0], s.lines[1]],
  }));
  const file: DocFileEntry = { path, kind, frontmatter: meta, triggers: kind === "skill" ? extractTriggers(meta) : [], sections: rows };
  if (UNIT_DOC_TYPES.includes(String(meta.type))) {
    const phases = parsePhases(sectionText(content, sections, "Tasks"));
    file.unit = {
      path,
      type: String(meta.type),
      phases,
      ...phaseMapping(phases),
      dependencies: parseDependencies(content, sections),
    };
  }
  return file;
}

/**
 * buildDocIndex(corpus) — the deterministic index document over an in-memory
 * corpus `[{path, content}]`. Pure: identical input, identical output.
 */
export function buildDocIndex(corpus: CorpusFile[]): DocIndex {
  const files: DocFileEntry[] = [...corpus]
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
    .map((f) => scanDocFile(f.path, f.content));
  return { version: 1, files, units: files.filter((f) => f.unit !== undefined).map((f) => f.unit as UnitEntry) };
}

/**
 * collectDocIndex(root) — the index over the live repo at `root`, corpus from
 * `corpusFiles` (git-tracked `*.md`). A file that no longer reads is an IO
 * failure naming it.
 */
export function collectDocIndex(root: string): DocIndex {
  const corpus: CorpusFile[] = corpusFiles(root).map((p) => {
    let content: string;
    try {
      content = readFileSync(join(root, p), "utf8");
    } catch (e) {
      throw new Error(`doc index: cannot read the corpus file (${p}): ${(e as Error).message}`);
    }
    return { path: p, content };
  });
  return buildDocIndex(corpus);
}

/** The `doc index` CLI op (wired by the bin's half-A branch). `--json`
 *  prints exactly one JSON document (the canonical index); `--out <path>`
 *  writes the identical canonical bytes plus a newline; the plain surface
 *  prints one summary line. Both switches together do both — an explicit
 *  option is never dropped with a success exit (S11). The retrieval store is
 *  never opened here. */
export async function runDocIndex(g: DocIndexGrammar, { rootDir }: { rootDir: string }): Promise<void> {
  const index = collectDocIndex(rootDir);
  const bytes = canonicalJson(index) + "\n";
  const sections = index.files.reduce((n, f) => n + f.sections.length, 0);
  if (g.out !== null) {
    const target = resolve(rootDir, g.out);
    try {
      const { mkdirSync } = await import("node:fs");
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, bytes);
    } catch (e) {
      throw new Error(`doc index: cannot write the artifact (${target}): ${(e as Error).message}`);
    }
    if (g.json) {
      process.stdout.write(bytes);
      return;
    }
    console.log(`doc index: files=${index.files.length} sections=${sections} units=${index.units.length} written=${target}`);
    return;
  }
  if (g.json) {
    process.stdout.write(bytes);
    return;
  }
  console.log(`doc index: files=${index.files.length} sections=${sections} units=${index.units.length}`);
}
