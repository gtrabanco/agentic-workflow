/**
 * docs-generate — the reverse edge of "docs drive the work" (issue #396).
 *
 * The workflow's first principle is that docs order the code, but nothing made
 * the delivered work reach the docs: a unit shipped, its SPEC landed, and the
 * human-facing documentation stayed where it was. This command closes that edge
 * deterministically. It reads the repository's own artifacts — the unit docs,
 * the roadmap rows and the shipped code surface — and renders them into the
 * output format the project declared at initialization, so the projection is a
 * function of the tree instead of a page someone remembered to write.
 *
 * Format discovery reads the guide's `Docs site` block (`AGENTS.md`, the
 * substrate `init-workspace` fills): `format`, `content-dir`, `build`, `map`.
 * The declared format selects the emitter; `md`, `mdx`, `html` and `latex` are
 * the targets. No block degrades to markdown and says so — S4 forbids a silent
 * failure, and an unknown declared value refuses (exit 2) instead of quietly
 * downgrading the format the project asked for.
 *
 * Generated pages are projections, never authored surfaces (feature 65:
 * Markdown stays the single source of truth). They live in their own directory —
 * `<content-dir>/generated/` when the project declares one, else
 * `docs/generated/` — so a hand-written page and a generated one can never
 * collide, and a format change deletes the previous format's pages as orphans.
 *
 * Usage
 *   agentic-workflow docs-generate [--root <dir>]
 *   agentic-workflow docs-generate --check [--root <dir>]    drift report, writes nothing
 *   agentic-workflow docs-generate --dry-run [--root <dir>]  the plan, writes nothing
 *
 * `--root` defaults to the working directory, so the command projects the
 * project it is run in.
 *
 * stdout: one fixed block. `--check` exits 0 when the tree is clean, 1 when a
 * page is missing, stale or orphaned (each named `<path>: <state>`), and the
 * write mode exits 0. Usage errors and an unrecognised declared format exit 2
 * with a `DOCS GENERATE REFUSAL —` line on stderr and nothing written.
 *
 * Deterministic: every list is sorted by its own key, no timestamp, no absolute
 * path and no locale-dependent formatting enters a page, and two consecutive
 * runs are byte-identical — which is what makes `--check` a drift signal rather
 * than a coin flip.
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";

import {
  fenceRun,
  readRoadmapIndex,
  ROADMAP_DOCUMENT,
  roadmapTableRows,
  tableCells,
} from "../index-document.ts";
import type { FenceRun } from "../index-document.ts";
import { sectionBounds, sectionText } from "../runner/unit-doc-phases.ts";
import { readProvenance } from "../edit/Provenance.ts";

const GUIDE = "AGENTS.md";
const SITE_HEADING = "Docs site";
const GENERATOR = "runner docs-generate";

export interface DocsSite {
  format: string;
  contentDir: string | null;
  build: string | null;
  map: string | null;
}

export interface ResolveFormatOk {
  ok: true;
  emitter: string;
  ext: string;
  declared: string | null;
  degraded: string | null;
}

export interface ResolveFormatRefusal {
  ok: false;
  reason: string;
}

export type ResolveFormatResult = ResolveFormatOk | ResolveFormatRefusal;

export interface UnitFacts {
  title: string;
  oneLine: string;
  roadmapSummary: string;
  hasTasks: boolean;
  settled: boolean;
  goalFirst: string;
  dependsOn: string;
}

export interface UnitModel extends UnitFacts {
  id: string;
  slug: string;
  nn: string;
  annex: boolean;
  kind: string;
  status: string;
}

export interface PackageModel {
  name: string;
  version: string;
  commands: string[];
}

export interface SkillModel {
  name: string;
  description: string;
}

export interface ScriptModel {
  name: string;
}

export interface SourcesModel {
  title: string;
  site: DocsSite | null;
  units: UnitModel[];
  roadmapRows: number;
  roadmapText: string | null;
  packages: PackageModel[];
  skills: SkillModel[];
  scripts: ScriptModel[];
}

export type MarkdownBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "table"; head: string[]; rows: string[][] };

export interface RoadmapSyncResult {
  text: string;
  changed: boolean;
}

export interface ProjectionFiles {
  dir: string;
  pages: Map<string, string>;
}

export interface SyncProjectionResult {
  written: string[];
  unchanged: string[];
  deleted: string[];
  missing: string[];
  stale: string[];
  orphaned: string[];
}

export interface RunRefusal {
  refusal: string;
  lines?: undefined;
  status?: undefined;
}

export interface RunOk {
  lines: Array<string | null>;
  status: number;
  refusal?: undefined;
}

export type RunResult = RunRefusal | RunOk;

export interface ParsedArgs {
  root: string;
  mode: string;
}

/** The declared `format` values, mapped onto the emitter each one selects. */
export const FORMAT_ALIASES = Object.freeze({
  markdown: "md",
  md: "md",
  mdx: "mdx",
  starlight: "mdx",
  docusaurus: "mdx",
  html: "html",
  latex: "latex",
  tex: "latex",
});

/** The file extension each emitter writes. */
export const EMITTER_EXTENSIONS = Object.freeze({ md: "md", mdx: "mdx", html: "html", latex: "tex" });

/** The pages the projection always carries, in output order. */
export const PAGES = Object.freeze(["index", "units", "code"]);

// ── discovery ────────────────────────────────────────────────────────────

/**
 * The body of one `## ` section of the guide, fenced blocks included. The
 * reader is the shared fence-aware one (`sectionText`): an inline `^## `
 * scan is the fence-blind defect class (#308 F28) the sibling pins refuse.
 */
function sectionBody(text: string, heading: string): string | null {
  return sectionText(text, heading);
}

/** The first fenced code block inside a body, or null. */
function fencedBlock(body: string | null | undefined): string | null {
  const match = /```[^\n]*\n([\s\S]*?)```/.exec(body ?? "");
  return match ? match[1] : null;
}

/**
 * The `Docs site` slots the project declared, or `null` when it declared none.
 * Accepts the block's own `- <slot>: <value>` lines, drops a trailing `#`
 * comment (the scaffold's `build` line carries one), and treats an empty or
 * absent `format` slot as no declaration at all.
 */
export function parseDocsSiteBlock(guideText: string | null | undefined): DocsSite | null {
  const block = fencedBlock(sectionBody(guideText ?? "", SITE_HEADING));
  if (block === null) return null;
  const slots: Record<string, string> = {};
  for (const line of block.split("\n")) {
    const match = /^\s*[-*]\s+(format|content-dir|build|map)\s*:\s*(.*)$/.exec(line);
    if (match === null) continue;
    const value = match[2].replace(/\s+#.*$/, "").trim();
    if (value !== "") slots[match[1]] = value;
  }
  if (slots.format === undefined || slots.format === "none") return null;
  return {
    format: slots.format,
    contentDir: slots["content-dir"] ?? null,
    build: slots.build ?? null,
    map: slots.map ?? null,
  };
}

/**
 * The emitter a declaration selects.
 * @returns {{ ok: true, emitter: string, ext: string, declared: string|null, degraded: string|null }
 *          | { ok: false, reason: string }}
 */
export function resolveFormat(site: DocsSite | null): ResolveFormatResult {
  if (site === null) {
    return {
      ok: true,
      emitter: "md",
      ext: "md",
      declared: null,
      degraded: "no `Docs site` block in AGENTS.md",
    };
  }
  const emitter = (FORMAT_ALIASES as Record<string, string>)[site.format];
  if (emitter === undefined) {
    // The scaffold ships a menu of accepted values, never a chosen one. A copy
    // whose slot still carries the menu declared nothing, so it degrades like an
    // absent block instead of refusing — refusing would blame the owner for a
    // placeholder the scaffold wrote. A single unknown value is a declaration
    // this generator cannot honor, and that refuses.
    if (site.format.includes("|")) {
      return {
        ok: true,
        emitter: "md",
        ext: "md",
        declared: null,
        degraded: `the \`Docs site\` block still carries the scaffold's format menu (\`${site.format}\`)`,
      };
    }
    const accepted = Object.keys(FORMAT_ALIASES).join(" | ");
    return { ok: false, reason: `unrecognised format '${site.format}' in ${GUIDE}; expected ${accepted}` };
  }
  return { ok: true, emitter, ext: (EMITTER_EXTENSIONS as Record<string, string>)[emitter], declared: site.format, degraded: null };
}

/** The projection directory, relative to the project root. */
export function projectionDir(site: DocsSite | null | undefined): string {
  const contentDir = site?.contentDir ?? null;
  if (contentDir === null) return "docs/generated";
  return path.posix.join(contentDir.replace(/\/+$/, "").replace(/^\.\//, ""), "generated");
}

/**
 * The project's name: its root manifest's `name`, else the directory's own name.
 * The guide's H1 is deliberately not a source — this scaffold writes `# AGENTS.md`
 * there, a document title rather than a project name.
 */
function projectTitle(root: string): string {
  const manifest = path.join(root, "package.json");
  if (exists(manifest)) {
    try {
      const parsed = JSON.parse(read(manifest));
      if (typeof parsed.name === "string" && parsed.name.trim() !== "") return parsed.name.trim();
    } catch {
      // a malformed manifest is not a title source, never a crash
    }
  }
  return path.basename(root);
}

// ── sources ──────────────────────────────────────────────────────────────

const read = (file: string): string => fs.readFileSync(file, "utf8");
const exists = (file: string): boolean => fs.existsSync(file);

/** `NN-slug` directories carrying a SPEC.md, in directory order. */
function unitDirs(dir: string): Array<{ id: string; spec: string }> {
  if (!exists(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => /^\d/.test(name))
    .sort()
    .map((name) => ({ id: name, spec: path.join(dir, name, "SPEC.md") }))
    .filter((entry) => exists(entry.spec));
}

/** The unit's title and one-line, read from its own doc. The one-line is the
 * `> One-line:` quote — the unit-doc grammar's only declared carrier for it. A
 * legacy doc without that quote falls back to its title rather than surfacing
 * whatever template prose sits in its first blockquote. The frontmatter is
 * skipped before either scan: the SPEC template opens with `# ` comments, and a
 * YAML comment is not a heading — reading it as one published template prose as
 * the unit's description (issue #413's receipt, F8). */
function unitFacts(specText: string): UnitFacts {
  const lines = specText.split("\n");
  const frontmatterEnd = lines[0]?.trim() === "---" ? lines.findIndex((line, index) => index > 0 && line.trim() === "---") : -1;
  const body = lines.slice(frontmatterEnd + 1);
  const bodyText = body.join("\n");
  const title = body.find((line) => /^# /.test(line))?.slice(2).trim() ?? "";
  const oneLine =
    body
      .map((line) => /^> One-line:\s*(.+)$/.exec(line)?.[1]?.trim() ?? "")
      .find((value) => value !== "") ?? "";
  return {
    title,
    oneLine,
    /** The optional roadmap cell the owner may pin (fix #507); unset falls through the chain. */
    roadmapSummary: lines
      .slice(1, frontmatterEnd === -1 ? 0 : frontmatterEnd)
      .map((line) => /^roadmap_summary:\s*(.+)$/.exec(line)?.[1]?.trim() ?? "")
      .find((value) => value !== "") ?? "",
    /** A `## Tasks` section carrying a `P<n>` task line — the plan step's own mark. */
    hasTasks: /(^|\n)\s*[-*]\s+P\d+\b/.test(sectionText(bodyText, "Tasks") ?? ""),
    /**
     * Whether the document carries the settled carrier (issue #651). A settled
     * unit has no `## Tasks` — the settle trims it — so reading `hasTasks` alone
     * would derive a shipped unit back to `defined`. The carrier is read through
     * the published reader, never a private `format:` literal.
     */
    settled: readProvenance(specText).stamp?.format === "unit-doc@3",
    /** The goal's first paragraph line — the summary chain's last doc-derived rung. */
    goalFirst: (sectionText(bodyText, "Goal") ?? "")
      .split("\n")
      .map((line) => line.trim())
      .find((line) => line !== "") ?? "",
    /** The `## Depends on` first line; `Independent.` renders as the table's `—`. */
    dependsOn: (sectionText(bodyText, "Depends on") ?? "")
      .split("\n")
      .map((line) => line.trim())
      .find((line) => line !== "") ?? "",
  };
}

/** The slug a unit directory names: the part after its number. */
const slugOf = (id: string): string => id.replace(/^\d+-/, "");

/**
 * The roadmap table's row identity: the leading digits of a cell, unpadded.
 *
 * The first column is the row's authoritative key — the crate's typed writer
 * matches `| <nn> |` exactly (`edit/Roadmap.ts`'s `nnRowIndexes`), so this
 * emitter resolves rows the same way. Reading any other cell as the key is the
 * collision fix #790 repairs: two folders of one kind can share a stem (a
 * decision unit and the follow-up it spawned do, by design), and a stem is not
 * unique. The scan is a leading digit run rather than an integer parse because
 * a fix row's first cell is a markdown link (`[#443](…)`), and padding is
 * dropped so `01` and `1` name the same unit.
 */
const nnOf = (cell: string | null | undefined): string => (/^[^\d]*(\d+)/.exec(String(cell ?? ""))?.[1] ?? "").replace(/^0+(?=\d)/, "");

/** The roadmap's status cell per NN, for one index table. */
function statusByNn(indexText: string | null, kind: "feature" | "fix"): Map<string, string> {
  const map = new Map<string, string>();
  if (indexText === null) return map;
  const rows = roadmapTableRows(indexText, kind);
  for (const cells of rows) {
    if (cells.length < 3) continue;
    const nn = nnOf(cells[0]);
    if (nn === "" || map.has(nn)) continue;
    map.set(nn, cells[2].trim());
  }
  return map;
}

/** Every artifact the projection reads, sorted so the render is stable. */
export function collectSources(root: string): SourcesModel {
  const guideText = exists(path.join(root, GUIDE)) ? read(path.join(root, GUIDE)) : "";
  const site = parseDocsSiteBlock(guideText);
  const index = readRoadmapIndex(root);
  const indexText = index === null ? null : index.text;
  const featureStatus = statusByNn(indexText, "feature");
  const fixStatus = statusByNn(indexText, "fix");

  const units: UnitModel[] = [];
  for (const kind of ["feature", "fix"]) {
    const dir = path.join(root, "docs", kind === "feature" ? "features" : "fix");
    for (const entry of unitDirs(dir)) {
      const facts = unitFacts(read(entry.spec));
      const slug = slugOf(entry.id);
      const nn = nnOf(entry.id);
      // The annex-unit convention (unit 905b S4): a dir id shaped `905b-…` has
      // no roadmap row of its own — it rides its parent's NN without owning the
      // row. Marking the shape keeps the annex out of row derivation so it can
      // never make its parent's NN ambiguous (docs-generate --check on main).
      const annex = /^\d+[a-z]+-/.test(entry.id);
      units.push({
        id: entry.id,
        slug,
        nn,
        annex,
        kind,
        title: facts.title,
        oneLine: facts.oneLine,
        roadmapSummary: facts.roadmapSummary,
        hasTasks: facts.hasTasks,
        settled: facts.settled,
        goalFirst: facts.goalFirst,
        dependsOn: facts.dependsOn,
        status: (kind === "feature" ? featureStatus : fixStatus).get(nn) ?? "—",
      });
    }
  }
  units.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

  const packages: PackageModel[] = [];
  const packagesDir = path.join(root, "packages");
  if (exists(packagesDir)) {
    for (const name of fs.readdirSync(packagesDir).sort()) {
      const manifest = path.join(packagesDir, name, "package.json");
      if (!exists(manifest)) continue;
      let parsed: any;
      try {
        parsed = JSON.parse(read(manifest));
      } catch {
        continue;
      }
      packages.push({
        name: parsed.name ?? name,
        version: parsed.version ?? "—",
        commands: Object.keys(parsed.bin ?? {}).sort(),
      });
    }
  }
  packages.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

  const skills: SkillModel[] = [];
  const skillsDir = path.join(root, "skills");
  if (exists(skillsDir)) {
    for (const name of fs.readdirSync(skillsDir).sort()) {
      const file = path.join(skillsDir, name, "SKILL.md");
      if (!exists(file)) continue;
      skills.push({ name, description: skillDescription(read(file)) });
    }
  }

  const scripts: ScriptModel[] = [];
  const scriptsRoot = path.join(root, "scripts");
  if (exists(scriptsRoot)) {
    for (const name of fs.readdirSync(scriptsRoot).sort()) {
      if ((name.endsWith(".mjs") || name.endsWith(".ts")) && !name.endsWith(".test.mjs") && !name.endsWith(".test.ts")) scripts.push({ name });
    }
  }

  return {
    title: projectTitle(root),
    site,
    units,
    roadmapRows: roadmapRowCount(indexText),
    /** The canonical index's bytes; the roadmap sync never touches a legacy path. */
    roadmapText: index !== null && index.path === ROADMAP_DOCUMENT ? indexText : null,
    packages,
    skills,
    scripts,
  };
}

/** The one-line description of a skill, from its frontmatter. */
function skillDescription(text: string): string {
  const lines = text.split("\n");
  const start = lines.findIndex((line) => line.trim() === "---");
  if (start === -1) return "";
  const end = lines.findIndex((line, index) => index > start && line.trim() === "---");
  if (end === -1) return "";
  const front = lines.slice(start + 1, end);
  const at = front.findIndex((line) => /^description\s*:/.test(line));
  if (at === -1) return "";
  const inline = front[at].replace(/^description\s*:\s*/, "").trim();
  if (inline !== "" && inline !== ">" && inline !== "|") return inline;
  const folded = [];
  for (const line of front.slice(at + 1)) {
    if (/^[A-Za-z_-]+\s*:/.test(line)) break;
    const value = line.trim();
    if (value === "") continue;
    folded.push(value);
    if (folded.length === 1) break;
  }
  return folded.join(" ");
}

/** Every live data row of the consolidated index, headers excluded. */
function roadmapRowCount(indexText: string | null): number {
  if (indexText === null) return 0;
  let count = 0;
  for (const kind of ["feature", "fix"] as Array<"feature" | "fix">) {
    for (const cells of roadmapTableRows(indexText, kind)) {
      if (cells.length < 3) continue;
      if (/^\d+$/.test((cells[0] ?? "").trim())) count += 1;
    }
  }
  return count;
}

// ── roadmap table sync (fix #507) ──────────────────────────────────────
//
// `docs/ROADMAP.md`'s two tables are the collision zone the merge driver
// answers, so they are a function of the tree too — with one honest boundary:
// the tables carry cells only the owner can write (the status machine, curated
// summaries, PR links, and every `idea`/`declined` row whose unit has no
// folder). The sync therefore appends what the tree derives and never rewrites
// a hand row: an existing row passes through byte for byte; a feature folder
// without a row gains one (the invariant `docs/ROADMAP.md` itself orders);
// `roadmap_summary:` in a unit doc overrides that unit's summary cell. Fix rows
// are never appended — the Fixes lifecycle removes a row after its merge, and a
// folder cannot distinguish a merged fix from an unregistered one.

/** The summary chain S1 orders: explicit field → One-line → Goal → title. */
function roadmapSummaryFor(unit: UnitModel): string {
  return mdCell(unit.roadmapSummary || unit.oneLine || unit.goalFirst || unit.title || "—");
}

/**
 * The status a rowless feature folder derives: `done` once it is settled (a
 * settle only happens after the merge), `planned` once Tasks carry a P-line,
 * else `defined`.
 */
function derivedFeatureStatus(unit: UnitModel): string {
  if (unit.settled) return "done";
  return unit.hasTasks ? "planned" : "defined";
}

function dependsCellFor(unit: UnitModel): string {
  const value = unit.dependsOn;
  if (value === "" || /^independent\.?$/i.test(value)) return "—";
  return mdCell(value);
}

/** The derived row for a feature folder missing from the table. The NN cell
 * keeps whatever padding the folder carries (`07-foo` → `07`), so a newly
 * appended row reads like the numbered rows beside it. */
function featureRow(unit: UnitModel): string {
  const nn = /^\d+/.exec(unit.id)?.[0] ?? unit.id;
  return `| ${nn} | \`${unit.slug}\` | ${derivedFeatureStatus(unit)} | ${dependsCellFor(unit)} | ${roadmapSummaryFor(unit)} |`;
}

/** Visit each line of `[from, to)` that is document text (never inside a fence). */
function outsideFences(lines: string[], from: number, to: number, visit: (index: number, line: string) => void): void {
  let fence: FenceRun | null = null;
  for (let index = from; index < to; index += 1) {
    const wasOpen = fence !== null;
    fence = fenceRun(lines[index], fence);
    if (wasOpen || fence !== null) continue;
    visit(index, lines[index]);
  }
}

/**
 * The `[first, last]` line indexes of the table inside a section, or null.
 */
function tableRegion(lines: string[], from: number, to: number): [number, number] | null {
  let first: number | null = null;
  let last: number | null = null;
  outsideFences(lines, from, to, (index, line) => {
    if (/^\s*\|/.test(line)) {
      if (first === null) first = index;
      last = index;
    }
  });
  return first === null ? null : [first, last as unknown as number];
}

const SEPARATOR_ROW = /^\|?[\s:|-]+\|?$/;

/**
 * Sync one kind's table in place: hand rows verbatim (with the optional
 * `roadmap_summary:` override on the summary cell), derived rows appended.
 * @returns {string[]} the rebuilt section lines
 */
function syncTable(lines: string[], bounds: [number, number], units: UnitModel[], kind: "feature" | "fix"): string[] {
  const region = tableRegion(lines, bounds[0], bounds[1]);
  if (region === null) return lines;
  const [first, last] = region;
  const regionLines = lines.slice(first, last + 1);

  const pipeIndexes: number[] = [];
  for (let index = 0; index < regionLines.length; index += 1) {
    if (/^\s*\|/.test(regionLines[index])) pipeIndexes.push(index);
  }
  const headerCells = tableCells(regionLines[pipeIndexes[0]]);
  const columns = headerCells.length;
  const separatorAt = pipeIndexes.length > 1 && SEPARATOR_ROW.test(regionLines[pipeIndexes[1]].trim()) ? pipeIndexes[1] : null;

  // The NN column is the row's identity — always the first cell, whatever the
  // table shape (features: NN | Slug | …, fixes: Issue | Topic | …). It is the
  // same key the crate's typed writer resolves rows by (fix #790). The slug and
  // summary cells are never the key: a stem is shared by design between a
  // decision unit and the follow-up it spawned, so a stem-keyed map collapses
  // the two onto one row and hands the earlier unit's hand-owned summary — and
  // its PR, through the units page's status cell — to the later one. Row shape
  // is untouched by the re-keying: a cell count the sync never tries to
  // normalize — a hand row whose summary carries unescaped pipes — still passes
  // through verbatim below.
  const nnOfRow = (line: string): string | null => {
    const nn = nnOf(tableCells(line)[0]);
    return nn === "" ? null : nn;
  };

  // Units that derive the same NN are ambiguous: the row belongs to none of
  // them (unit 905b's `905b-…` id derives `905` — the annex shape unit 905b
  // defines). Handing the row to the Map's last writer silently rewrote the
  // first unit's summary (observed live 2026-12-12), so an ambiguous NN is
  // disclosed on stderr and left verbatim, and it derives no missing row.
  const byNn = new Map<string, UnitModel[]>();
  for (const unit of units.filter((unit) => unit.kind === kind && unit.annex !== true)) {
    byNn.set(unit.nn, [...(byNn.get(unit.nn) ?? []), unit]);
  }
  const seen = new Set<string>();
  const rebuilt = regionLines.map((line, index) => {
    if (index === pipeIndexes[0] || index === separatorAt) return line;
    if (!/^\s*\|/.test(line)) return line;
    const nn = nnOfRow(line);
    if (nn === null) return line;
    seen.add(nn);
    const holding = byNn.get(nn) ?? [];
    const cells = tableCells(line);
    if (holding.length !== 1 || holding[0].roadmapSummary === "" || cells.length !== columns) return line;
    cells[columns - 1] = mdCell(holding[0].roadmapSummary);
    return `| ${cells.join(" | ")} |`;
  });

  const ambiguous = [...byNn.entries()].filter(([, holding]) => holding.length > 1);
  for (const [nn, holding] of ambiguous) {
    process.stderr.write(
      `docs-generate: NN ${nn} is ambiguous — ${holding.map((unit) => unit.id).join(", ")} all derive it; the row stays verbatim and no row is derived\n`,
    );
  }

  if (kind === "feature") {
    const missing = units
      .filter((unit) => unit.kind === "feature" && byNn.get(unit.nn)?.length === 1 && !seen.has(unit.nn))
      .sort((a, b) => (parseInt(a.id, 10) || 0) - (parseInt(b.id, 10) || 0) || (a.id < b.id ? -1 : 1));
    rebuilt.push(...missing.map(featureRow));
  }

  return [...lines.slice(0, first), ...rebuilt, ...lines.slice(last + 1)];
}

/**
 * The synced roadmap document, or `{ text, changed }` — `changed` false means
 * the file already is the fixed point, so generate writes nothing.
 */
export function syncRoadmapDocument(roadmapText: string, units: UnitModel[]): RoadmapSyncResult {
  let lines = roadmapText.split("\n");
  // The heading scan is the shared fence-aware reader's, never a second `## `
  // literal — sectionBounds owns the grammar (#308 F28, the unit-84 pin).
  // Both readers are rebuilt per kind: the Features sync inserts rows, so the
  // Fixes window must come from the text the file actually holds by then —
  // offsets read off the pre-sync text slide with every appended row (S10: at
  // six appends in one run the fix window starts inside the Features table).
  for (const [kind, heading] of [["feature", "Features"], ["fix", "Fixes"]]) {
    const current = lines.join("\n");
    const bounds = sectionBounds(current, heading) as [number, number] | null;
    if (bounds === null) continue;
    const lineStarts: number[] = [];
    let offset = 0;
    for (const line of lines) {
      lineStarts.push(offset);
      offset += line.length + 1;
    }
    const lineAt = (charOffset: number): number => {
      let low = 0;
      let high = lineStarts.length - 1;
      while (low < high) {
        const mid = (low + high + 1) >> 1;
        if (lineStarts[mid] <= charOffset) low = mid;
        else high = mid - 1;
      }
      return low;
    };
    const from = lineAt(bounds[0]) + 1;
    const to = bounds[1] >= current.length ? lines.length : lineAt(bounds[1]);
    lines = syncTable(lines, [from, to], units, kind as "feature" | "fix");
  }
  return { text: lines.join("\n"), changed: lines.join("\n") !== roadmapText };
}

// ── page model ──

/**
 * The provenance line, deliberately **number-free** (fix #420, S7).
 *
 * The counts were the one thing that changed on *every* regeneration, so a page
 * carrying them collided with every concurrent branch that also regenerated:
 * both measured merges (#418 and #419) conflicted on this line and on nothing
 * else — 4 hunks each, all counts. The tables below are the inventory; a count
 * is what they hold, not a fact this page has to restate. `docs-generate
 * --dry-run` still prints the source counts for anyone who wants them.
 */
const provenance = () =>
  `Generated by \`${GENERATOR}\` from this repository's own sources; edit the sources, never this page.`;

/** The three pages, as typed blocks every emitter renders the same way. */
export function buildPages(model: SourcesModel, ext: string): Map<string, MarkdownBlock[]> {
  const pages = new Map<string, MarkdownBlock[]>();

  pages.set("index", [
    { type: "p", text: provenance() },
    { type: "h2", text: "What this project ships" },
    {
      type: "p",
      text:
        "The inventory is carried by the two projections this page indexes: `units` — one row per " +
        "delivered feature and fix, with its status and a line on what it shipped — and `code` — the " +
        "packages with their versions, and the skills with what each one does. Neither page states a " +
        "count: a number every regeneration rewrites is a number every concurrent branch resolves by " +
        "hand.",
    },
    { type: "h2", text: "Reference" },
    {
      type: "ul",
      items: [`Delivered units — units.${ext}`, `Code surface — code.${ext}`],
    },
  ]);

  pages.set("units", [
    { type: "p", text: provenance() },
    { type: "h2", text: "Delivered units" },
    {
      type: "table",
      head: ["Unit", "Kind", "Status", "What it shipped"],
      rows: model.units.map((unit) => [unit.id, unit.kind, unit.status, unit.oneLine || unit.title]),
    },
  ]);

  pages.set("code", [
    { type: "p", text: provenance() },
    { type: "h2", text: "Packages" },
    {
      type: "table",
      head: ["Package", "Version", "Commands"],
      rows: model.packages.map((pkg) => [pkg.name, pkg.version, pkg.commands.join(", ") || "—"]),
    },
    { type: "h2", text: "Skills" },
    {
      type: "table",
      head: ["Skill", "What it does"],
      rows: model.skills.map((skill) => [skill.name, skill.description || "—"]),
    },
    { type: "h2", text: "Scripts" },
    {
      type: "table",
      head: ["Script"],
      rows: model.scripts.map((script) => [script.name]),
    },
  ]);

  return pages;
}

// ── emitters ─────────────────────────────────────────────────────────────
//
// One model, four renderings, no second copy of the content. Every emitter is a
// pure function of the title and the block list, which is what keeps the four
// formats from drifting apart.

const mdCell = (value: unknown): string => String(value).replace(/\|/g, "\\|").replace(/\n/g, " ");

function renderMarkdown(title: string, blocks: MarkdownBlock[]): string {
  const out = [`# ${title}`, ""];
  for (const block of blocks) out.push(...renderMarkdownBlock(block), "");
  return `${out.join("\n").replace(/\n+$/, "")}\n`;
}

function renderMarkdownBlock(block: MarkdownBlock): string[] {
  if (block.type === "p") return [block.text];
  if (block.type === "h2") return [`## ${block.text}`];
  if (block.type === "ul") return block.items.map((item) => `- ${item}`);
  if (block.type === "table") {
    if (block.rows.length === 0) return ["none"];
    return [
      `| ${block.head.map(mdCell).join(" | ")} |`,
      `|${block.head.map(() => "---").join("|")}|`,
      ...block.rows.map((row) => `| ${row.map(mdCell).join(" | ")} |`),
    ];
  }
  throw new Error(`unknown block type ${(block as { type: string }).type}`);
}

const htmlText = (value: unknown): string =>
  String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function renderHtml(title: string, blocks: MarkdownBlock[]): string {
  const body = [`<h1>${htmlText(title)}</h1>`];
  for (const block of blocks) {
    if (block.type === "p") body.push(`<p>${htmlText(block.text)}</p>`);
    else if (block.type === "h2") body.push(`<h2>${htmlText(block.text)}</h2>`);
    else if (block.type === "ul") body.push(`<ul>`, ...block.items.map((item) => `<li>${htmlText(item)}</li>`), `</ul>`);
    else if (block.type === "table") {
      if (block.rows.length === 0) body.push(`<p>none</p>`);
      else {
        body.push(`<table>`, `<thead><tr>${block.head.map((cell) => `<th>${htmlText(cell)}</th>`).join("")}</tr></thead>`, `<tbody>`);
        for (const row of block.rows) body.push(`<tr>${row.map((cell) => `<td>${htmlText(cell)}</td>`).join("")}</tr>`);
        body.push(`</tbody>`, `</table>`);
      }
    } else throw new Error(`unknown block type ${(block as { type: string }).type}`);
  }
  return [
    "<!doctype html>",
    `<html lang="en">`,
    "<head>",
    `<meta charset="utf-8">`,
    `<title>${htmlText(title)}</title>`,
    "</head>",
    "<body>",
    "<main>",
    ...body,
    "</main>",
    "</body>",
    "</html>",
    "",
  ].join("\n");
}

const latexText = (value: unknown): string =>
  String(value)
    .replace(/\\/g, "\\textbackslash{}")
    .replace(/([&%$#_{}])/g, "\\$1")
    .replace(/~/g, "\\textasciitilde{}")
    .replace(/\^/g, "\\textasciicircum{}");

function renderLatex(title: string, blocks: MarkdownBlock[]): string {
  const out = [
    `% Generated by ${GENERATOR} from the repository's own artifacts. Do not edit.`,
    `\\section*{${latexText(title)}}`,
  ];
  for (const block of blocks) {
    if (block.type === "p") out.push(latexText(block.text), "");
    else if (block.type === "h2") out.push(`\\subsection*{${latexText(block.text)}}`);
    else if (block.type === "ul") out.push("\\begin{itemize}", ...block.items.map((item) => `\\item ${latexText(item)}`), "\\end{itemize}", "");
    else if (block.type === "table") {
      if (block.rows.length === 0) out.push("none", "");
      else {
        const columns = block.head.length;
        out.push(`\\begin{tabular}{${"l".repeat(columns)}}`);
        out.push(`${block.head.map(latexText).join(" & ")}\\\\`);
        out.push("\\hline");
        for (const row of block.rows) out.push(`${row.map(latexText).join(" & ")}\\\\`);
        out.push("\\end{tabular}", "");
      }
    } else throw new Error(`unknown block type ${(block as { type: string }).type}`);
  }
  return `${out.join("\n").replace(/\n+$/, "")}\n`;
}

/** Render one page in the emitter the declaration selected. */
export function renderPage(emitter: string, title: string, blocks: MarkdownBlock[]): string {
  if (emitter === "md") return renderMarkdown(title, blocks);
  if (emitter === "mdx") return `---\ntitle: ${title}\n---\n\n${renderMarkdown(title, blocks)}`;
  if (emitter === "html") return renderHtml(title, blocks);
  if (emitter === "latex") return renderLatex(title, blocks);
  throw new Error(`unknown emitter ${emitter}`);
}

/** The whole projection: tree-relative path → bytes. */
export function planProjection(model: SourcesModel, format: ResolveFormatOk): Map<string, string> {
  const pages = buildPages(model, format.ext);
  const files = new Map<string, string>();
  for (const page of PAGES) {
    const title = page === "index" ? model.title : `${model.title} — ${page}`;
    files.set(`${page}.${format.ext}`, renderPage(format.emitter, title, pages.get(page) as MarkdownBlock[]));
  }
  return files;
}

// ── write / check ────────────────────────────────────────────────────────

/** The managed files currently on disk, keyed by their name in the projection dir. */
function existingPages(dir: string): Map<string, string> {
  if (!exists(dir)) return new Map();
  const out = new Map<string, string>();
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    out.set(entry.name, read(path.join(dir, entry.name)));
  }
  return out;
}

/**
 * Bring the projection directory in line with its sources, or report the gap.
 * @returns {{ files: Map<string,string>, written: string[], unchanged: string[],
 *             deleted: string[], missing: string[], stale: string[], orphaned: string[] }}
 */
export function syncProjection(root: string, files: ProjectionFiles, { write }: { write: boolean }): SyncProjectionResult {
  const dir = path.join(root, ...files.dir.split("/"));
  const onDisk = existingPages(dir);
  const written: string[] = [];
  const unchanged: string[] = [];
  const deleted: string[] = [];
  const missing: string[] = [];
  const stale: string[] = [];

  if (write && !exists(dir)) fs.mkdirSync(dir, { recursive: true });

  for (const [name, content] of [...files.pages].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const current = onDisk.get(name);
    if (current === undefined) {
      missing.push(name);
      if (write) {
        fs.writeFileSync(path.join(dir, name), content);
        written.push(name);
      }
      continue;
    }
    if (current === content) {
      unchanged.push(name);
      continue;
    }
    stale.push(name);
    if (write) {
      fs.writeFileSync(path.join(dir, name), content);
      written.push(name);
    }
  }

  for (const name of [...onDisk.keys()].sort()) {
    if (files.pages.has(name)) continue;
    deleted.push(name);
    if (write) fs.rmSync(path.join(dir, name), { force: true });
  }

  return { written, unchanged, deleted, missing, stale, orphaned: write ? [] : [...deleted] };
}

// ── report ───────────────────────────────────────────────────────────────

const formatLine = (format: ResolveFormatOk): string => {
  if (format.degraded !== null) return `Format: ${format.ext} — degraded (${format.degraded})`;
  if (format.declared === format.emitter) return `Format: ${format.ext} (declared)`;
  return `Format: ${format.ext} (declared: ${format.declared})`;
};

const count = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

function sourcesLine(model: SourcesModel): string {
  return (
    `Sources: ${count(model.units.length, "unit", "units")} · ${count(model.roadmapRows, "roadmap row", "roadmap rows")} · ` +
    `${count(model.packages.length, "package", "packages")} · ${count(model.skills.length, "skill", "skills")} · ` +
    `${count(model.scripts.length, "script", "scripts")}`
  );
}

// ── CLI ──────────────────────────────────────────────────────────────────

const USAGE = "usage: agentic-workflow docs-generate [--root <dir>] [--check | --dry-run]\n";

function parseArgs(argv: string[], defaultRoot: string): ParsedArgs {
  const result: ParsedArgs = { root: defaultRoot, mode: "generate" };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--root") {
      const value = argv[index + 1];
      if (value === undefined) {
        process.stderr.write(USAGE);
        process.exit(2);
      }
      result.root = path.resolve(value);
      index += 1;
    } else if (arg === "--check" || arg === "--dry-run") {
      if (result.mode !== "generate") {
        process.stderr.write(USAGE);
        process.exit(2);
      }
      result.mode = arg === "--check" ? "check" : "dry-run";
    } else {
      process.stderr.write(USAGE);
      process.exit(2);
    }
  }
  return result;
}

export function run({ root, mode }: { root: string; mode: string }): RunResult {
  let model = collectSources(root);
  const format = resolveFormat(model.site);
  if (!format.ok) return { refusal: format.reason };
  const projection = projectionDir(model.site);
  let roadmap: { text: string | null; changed: boolean } =
    model.roadmapText !== null ? syncRoadmapDocument(model.roadmapText, model.units) : { text: null, changed: false };
  const roadmapChanged = roadmap.changed;
  if (mode === "generate" && roadmapChanged) {
    fs.writeFileSync(path.join(root, ROADMAP_DOCUMENT), roadmap.text as string);
    // The pages carry the table's status cells, so the model is re-read from
    // the tree the sync just fixed — never rendered from the pre-sync table.
    model = collectSources(root);
    roadmap = { text: model.roadmapText, changed: false };
  }
  const pages = planProjection(model, format);
  const files = { dir: projection, pages };
  const roadmapLine = () =>
    model.roadmapText === null && !roadmapChanged
      ? null
      : mode === "dry-run"
        ? `Roadmap: ${ROADMAP_DOCUMENT} — ${roadmapChanged ? "would update" : "in sync"}`
        : mode === "check"
          ? `Roadmap: ${ROADMAP_DOCUMENT} — ${roadmapChanged ? "stale" : "unchanged"}`
          : `Roadmap: ${ROADMAP_DOCUMENT} — ${roadmapChanged ? "updated" : "unchanged"}`;

  if (mode === "dry-run") {
    return {
      lines: [
        `DOCS DRY-RUN — ${projection}`,
        formatLine(format),
        `Would write: ${[...pages.keys()].sort().join(", ")}`,
        roadmapLine(),
        "verdict: PASS",
      ].filter((line) => line !== null),
      status: 0,
    };
  }

  const result = syncProjection(root, files, { write: mode === "generate" });
  const rel = (name: string): string => path.posix.join(projection, name);

  if (mode === "check") {
    const issues = [
      ...result.missing.map((name) => `${rel(name)}: missing`),
      ...result.stale.map((name) => `${rel(name)}: stale`),
      ...result.orphaned.map((name) => `${rel(name)}: orphaned`),
      ...(roadmapChanged ? [`${ROADMAP_DOCUMENT}: stale`] : []),
    ].sort();
    const drift = issues.length > 0;
    return {
      lines: [
        `DOCS CHECK — ${projection}`,
        formatLine(format),
        `Files: ${count(pages.size, "checked", "checked")} · ${count(result.missing.length, "missing", "missing")} · ` +
          `${count(result.stale.length, "stale", "stale")} · ${count(result.orphaned.length, "orphaned", "orphaned")}`,
        roadmapLine(),
        ...issues,
        `verdict: ${drift ? "DRIFT" : "PASS"}`,
      ].filter((line) => line !== null),
      status: drift ? 1 : 0,
    };
  }

  return {
    lines: [
      `DOCS GENERATE — ${projection}`,
      formatLine(format),
      sourcesLine(model),
      `Files: ${count(result.written.length, "written", "written")} · ${count(result.deleted.length, "deleted", "deleted")} · ` +
        `${count(result.unchanged.length, "unchanged", "unchanged")}`,
      roadmapLine(),
      "verdict: PASS",
    ].filter((line) => line !== null),
    status: 0,
  };
}

/**
 * The command's entry: parse, run, print the fixed block, exit with its status.
 * `options.root` is the workspace the caller means (the bin passes the working
 * directory; the repository script passes this checkout's root).
 */
export function main(argv: string[] = process.argv.slice(2), options: { root?: string } = {}): void {
  const args = parseArgs(argv, path.resolve(options.root ?? process.cwd()));
  const result = run(args);
  if (result.refusal !== undefined) {
    process.stderr.write(`DOCS GENERATE REFUSAL — ${result.refusal}\n`);
    process.exit(2);
  }
  for (const line of result.lines as Array<string | null>) if (line !== null) process.stdout.write(`${line}\n`);
  process.exit(result.status as number);
}
