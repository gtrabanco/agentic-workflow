/**
 * machine-region-retirement — the retirement report for the guide's always-loaded
 * machine region (feature 808, issue #808).
 *
 * The guide grew from 682 to 798 lines in ten days, one to four machine-region
 * rows per unit, and every one of those rows rides on every session that loads
 * the guide. The growth path was covered — IR6 fires when a surface is
 * *superseded* — but a row whose vocabulary lost its last live consumer is never
 * superseded, so nothing could ever retire it (arXiv 2608.11095's
 * growth-without-pruning failure mode). This module is that missing exit.
 *
 * Three rules the shape enforces rather than documents:
 *
 *   * **Eligibility is affirmative evidence, never an absence.** A row is
 *     `retirement-eligible` only when every consumer class was counted and every
 *     one came back empty. A class that could not be read is
 *     `consumer-unreadable`, a source that cannot be resolved is
 *     `unresolvable-source`, and a recompute source that is no published schema
 *     export is `no-schema-export-source`. There is no "unknown, therefore
 *     removable".
 *   * **A found consumer always vetoes.** One live consumer outranks every other
 *     verdict, so a hand-trimmed table can never talk the report into a removal.
 *   * **The report writes nothing.** It reads the guide, the sources the rows
 *     name and the consumer roots; it creates no file, rewrites no cell and
 *     records no state. The report is a recommendation — the owner decides each
 *     removal — and the drift gate that produces the row is the removal's
 *     verifier.
 *
 * Usage
 *   machine-region-retirement [--root <dir>] [--json]
 *   (node fallback, same argv)
 *
 * stdout: one fixed block — `machine-region-retirement@1`, the root, one
 * `row | surface | table | code | reason | vocabulary | detail` line per
 * machine-region row in table order, one `refusal | <CODE> | <detail>` line when
 * the region could not be read, a `tally`, a `verdict` and the
 * `recommendation-only` advisory. Exit: 0 `PASS` · 1 `DEBT` · 2 a refusal or a
 * usage error.
 *
 * Its sibling suite is `packages/agentic-workflow/test/machine-region-retirement.test.mjs`.
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { spawnSync } from "node:child_process";

import { pathMatchesAny } from "../path-policy.mjs";

import {
  MACHINE_REGION_ADVISORY,
  MACHINE_REGION_CONSUMER_CLASSES,
  MACHINE_REGION_REASONS,
  MACHINE_REGION_REFUSALS,
  MACHINE_REGION_RETIREMENT_CONTRACT_ID,
  MACHINE_REGION_RETIREMENT_SCHEMA,
  MACHINE_REGION_TABLES,
  MACHINE_REGION_VERDICTS,
  isMachineRegionVerdict,
} from "@gtrabanco/agentic-workflow-schema";

/** The block's own identity (the schema package owns the token). */
export const CONTRACT = MACHINE_REGION_RETIREMENT_SCHEMA;

/** The guide the machine region lives in. */
export const GUIDE = "AGENTS.md";

/**
 * The closed consumer roots (D3), one entry per published consumer class: the
 * glob that selects the class, and what its last-touched evidence means. The
 * guide itself and `docs/` tutorial prose are deliberately absent — a
 * declaration is not a consumer, and counting a restatement would keep every row
 * alive forever, which is the anomaly this report exists to find.
 */
export const CONSUMER_ROOTS = Object.freeze({
  "schema-source": {
    glob: "packages/agentic-workflow-schema/src/**/*.{ts,mjs}",
    lastTouched: "consumer imported the vocabulary from the schema package",
  },
  "runner-source": {
    glob: "packages/agentic-workflow/src/**/*.mjs",
    lastTouched: "consumer read the vocabulary through the published export",
  },
  "runner-test": {
    glob: "packages/agentic-workflow/test/**/*.mjs",
    lastTouched: "consumer asserted the vocabulary's values",
  },
  "companion-source": {
    glob: "packages/pi-agentic-workflow/src/**/*.{ts,mjs}",
    lastTouched: "consumer rendered or routed on the vocabulary",
  },
  "companion-test": {
    glob: "packages/pi-agentic-workflow/test/**/*.{ts,mjs}",
    lastTouched: "consumer asserted the vocabulary's values",
  },
  "project-script": {
    glob: "scripts/**/*.mjs",
    lastTouched: "consumer read the machine surface the row declares",
  },
  "skill-prose": {
    glob: "skills/**/*.md",
    lastTouched: "an agent-facing skill cites the vocabulary by name",
  },
  "published-source": {
    glob: "packages/agentic-workflow-schema/src/**/*.ts",
    lastTouched: "the row's own declaration surface — a declaration, never a consumer",
  },
});

/** The class whose hits never prove a live consumer on their own. */
const DECLARATION_CLASS = "published-source";

/** Directories a consumer count never descends into: build output and state. */
const SKIP_DIRS = new Set([".git", "node_modules", "dist", "coverage", ".worktrees", "tmp"]);

/** The two table grammars, keyed by the published marker. */
const TABLE_COLUMNS = Object.freeze({
  "normative-surfaces@1": ["surface", "file", "grammar", "machine", "must-name"],
  "rendered-facts@1": ["surface", "claim", "machine", "rule"],
});

const NA = "n/a";
/** Where this workflow's published vocabularies live (the guide's own schema-export rows). */
const STAMP = "M-808-1";

/** The report's rows carry no free text: a cell is a token, a path, a name or a date. */
const CLAIM_SAFE = /^[A-Za-z0-9 ._:$^()[\]{}*+?/|\\-]*$/u;

const USAGE = "usage: machine-region-retirement [--root <dir>] [--json]  (node fallback, same argv)";

/**
 * The classes a row may be counted against: every published class except the
 * row's own declaration surface, which the caller adds only when a hit lands
 * there.
 */
export function consumerClassesFor() {
  return [...MACHINE_REGION_CONSUMER_CLASSES];
}

/** The fenced blocks a guide carries, as `{marker, header, rows}`. */
export function regionTables(text) {
  const blocks = new Map();
  const fence = /```[a-zA-Z]*\n([\s\S]*?)```/gu;
  for (const match of text.matchAll(fence)) {
    const lines = match[1].replace(/\n$/u, "").split("\n");
    const marker = (lines[0] ?? "").trim();
    if (!Object.hasOwn(TABLE_COLUMNS, marker)) continue;
    const body = lines.slice(1).map((line) => line.trim()).filter((line) => line !== "" && !line.startsWith("#"));
    const header = (body.shift() ?? "").split("|").map((cell) => cell.trim());
    // A hand-trimmed block whose header row was dropped would make its first
    // data row the header and silently collapse every other row into one — a
    // row reported nowhere is the one failure this report exists to prevent, so
    // the block is marked malformed and the caller refuses it.
    const expected = TABLE_COLUMNS[marker];
    const malformed = header.length !== expected.length || header.some((cell, index) => cell !== expected[index]);
    blocks.set(marker, { marker, header, rows: body, malformed });
  }
  return blocks;
}

/** One table row as an object over the block's own header. */
function rowOf(block, line) {
  const cells = line.split("|").map((cell) => cell.trim());
  const row = {};
  block.header.forEach((column, index) => {
    row[column] = cells[index] ?? "";
  });
  return row;
}

/** A guide-relative source path, resolved against the root; `null` when it escapes or is absent. */
function sourcePath(root, rel) {
  if (rel === NA || rel === "" || rel.includes("*")) return null;
  const full = path.resolve(root, rel);
  return full.startsWith(`${path.resolve(root)}${path.sep}`) ? full : null;
}

/** The const arrays a committed TypeScript source publishes, read from source, never `dist`. */
export function publishedConstArrays(source) {
  const out = new Map();
  // A published vocabulary is a literal array, optionally frozen and optionally
  // typed. Split on the export, then take the initializer up to its closing bracket:
  // the two shapes are `["a", "b"] as const` and `(Object.freeze(["a"] as const))`,
  // and a single pattern reading both is the one that silently reads neither.
  for (const chunk of source.split(/^export const /gmu).slice(1)) {
    const name = /^([A-Z][A-Z0-9_]+)/u.exec(chunk)?.[1];
    const open = /= *(?:\(?\s*Object\.freeze\(\s*)?\[/u.exec(chunk);
    if (name === undefined || open === null) continue;
    const from = open.index + open[0].length;
    const close = chunk.indexOf("]", from);
    if (close === -1) continue;
    const values = [...chunk.slice(from, close).matchAll(/"((?:[^"\\]|\\.)*)"/gu)].map((entry) => entry[1]);
    out.set(name, values);
  }
  return out;
}

/**
 * Resolve one row's recompute source: the `schema-export:` name a normative row
 * carries in its `grammar` cell, or the `const:`/`schema-export:` name a
 * rendered-facts row carries in its `machine` cell — joined by `+`, the first one
 * that resolves wins.
 *
 * @returns {{ok: true, file: string, name: string, values: string[]} | {ok: false, reason: string, detail: string}}
 */
export function resolveSource({ root, kind, name, file, candidates = [] }) {
  if (kind === null) return { ok: false, reason: "no-schema-export-source", detail: "the row's recompute source is not a published schema export" };
  // A tree whose machine region carries no schema-export row at all has no
  // publisher to read from, and that is its own refusal rather than a missing file.
  // A row names its source, or inherits the guide's schema sources: the first
  // candidate that publishes the name is the vocabulary's home.
  const sources = (candidates.length > 0 ? candidates : [file]).filter((entry) => entry !== NA && entry !== "");
  if (sources.length === 0) return { ok: false, reason: "no-schema-export-source", detail: `${name} is named with no source file to publish it` };
  for (const candidate of sources) {
    const full = sourcePath(root, candidate);
    if (full === null) continue;
    let source;
    try {
      source = fs.readFileSync(full, "utf8");
    } catch {
      continue;
    }
    const values = publishedConstArrays(source).get(name);
    if (values === undefined) continue;
    if (values.length === 0) return { ok: false, reason: "unresolvable-source", detail: `${candidate} publishes ${name} empty, so no consumer can be counted` };
    return { ok: true, file: candidate, name, values };
  }
  return { ok: false, reason: "vocabulary-unpublished", detail: `no schema source the guide names publishes ${name} (tried ${sources.join(", ")})` };
}

/**
 * The line that declares `name`, as a regular expression matched against one
 * body, or `null` when the body does not declare it.
 *
 * `export const <name>` is a declaration when it starts a line and ends before
 * its quotes close: matching the bare token is what made one vocabulary's
 * declaration look like another's (the published names share prefixes), and
 * every liveness claim rests on this distinction.
 */
export function declarationLine(body, name) {
  const line = new RegExp(`^export const ${name}\\b[^\\n]*`, "mu").exec(body);
  return line === null ? null : line[0];
}

/** The body without its declaration line: the text the liveness count reads. */
export function stripDeclaration(body, name) {
  const line = declarationLine(body, name);
  return line === null ? body : body.replace(line, "");
}

/** The `schema-export:`/`const:` reference a cell names, or `null`. */
function referenceOf(cell) {
  const match = /(?:^|\+)\s*(?:schema-export|const):([A-Z][A-Z0-9_]*)\s*(?:\+|$)/u.exec(cell);
  return match === null ? null : match[1];
}

/**
 * A row's recompute target, from the column grammar its table declares (D2):
 * a normative row carries it in the `grammar` cell, a rendered-facts row in the
 * `machine` cell. The source file is the row's own `file` cell in both tables —
 * `rendered-facts@1` has no `file` column, so the machine source file is what the
 * guide's schema-export rows name (one home: the published const's declaration).
 */
function targetOf(marker, row, files) {
  if (marker === "normative-surfaces@1") {
    const grammar = row.grammar ?? "";
    const name = /^schema-export:([A-Z][A-Z0-9_]*)$/u.exec(grammar)?.[1] ?? null;
    return { kind: name === null ? null : "schema-export", name, file: row.file ?? NA, vocabulary: row.machine ?? NA };
  }
  const reference = referenceOf(row.machine ?? "");
  // A published const lives in one of the files the guide's own schema-export
  // rows name; a rendered-facts row carries no `file` cell of its own, so the
  // candidates are those sources and the first one that publishes the name wins.
  if (reference === null) return { kind: null, name: null, file: NA, candidates: [], vocabulary: row.machine ?? NA };
  const candidates = (Array.isArray(files) ? files : [files]).filter((candidate) => candidate !== NA);
  // The first candidate that publishes the name is chosen in `resolveSource`; the
  // `file` here is only the fallback a refusal names.
  return { kind: "const", name: reference, file: candidates[0] ?? NA, candidates, vocabulary: row.machine ?? NA };
}

/** Expand one glob into repo-relative files, sorted.
 *
 * The matcher is `path-policy.mjs`'s published `pathMatchesAny` (`IR11`: one
 * owner per rule — the crate already carries the glob engine, and its memoised
 * linear matcher is the one that cannot backtrack). A `{a,b}` brace list is
 * expanded here into separate globs, because brace alternation is this module's
 * only need and it is not worth a second engine. */
export function filesFor(root, glob) {
  const out = [];
  const faults = [];
  const walk = (current) => {
    let entries;
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      // Every root a glob walks exists for an unreadable root's parent, so a
      // failure here is the root itself being unreadable — never "empty".
      if (current === root) faults.push(glob);
      return;
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name)) continue;
        walk(path.join(current, entry.name));
      } else if (entry.isFile()) {
        out.push(path.relative(root, path.join(current, entry.name)).split(path.sep).join("/"));
      }
    }
  };
  walk(root);
  if (faults.length > 0) return { files: [], unreadable: true };
  const globs = expandBraces(glob);
  return { files: out.filter((rel) => pathMatchesAny(rel, globs)).sort(), unreadable: false };
}

/** `a/**\/*.{ts,mjs}` → `["a/**\/*.ts", "a/**\/*.mjs"]`; a glob without braces returns itself. */
function expandBraces(glob) {
  const match = /\{([^{}]+)\}/u.exec(glob);
  if (match === null) return [glob];
  const head = glob.slice(0, match.index);
  const tail = glob.slice(match.index + match[0].length);
  return match[1].split(",").flatMap((alternative) => expandBraces(`${head}${alternative}${tail}`));
}

/** A literal string as a regular-expression body.
 *
 * Not a glob engine: the only pattern this module compiles from guide-sourced
 * text is the published vocabulary name, which is escaped to a literal bounded by
 * `\b` — never a repetition or a group a caller could grow into a backtracking
 * shape. */
const escapeGlob = (value) => value.replace(/[.+^${}()|[\]\\]/gu, "\\$&");

/**
 * One walk per (root, class) per run, matched once per vocabulary: the guide
 * carries hundreds of rows over the same handful of roots, and a tree read per
 * row is minutes of the same bytes.
 */
let RUN = null;

/** The walk and the texts of every class, read once per run and root. */
function runCache(root) {
  const key = path.resolve(root);
  if (RUN === null || RUN.key !== key) RUN = { key, files: new Map(), texts: new Map() };
  return RUN;
}

function classFiles(root, klass) {
  const cache = runCache(root);
  if (!cache.files.has(klass)) cache.files.set(klass, filesFor(root, CONSUMER_ROOTS[klass].glob));
  return cache.files.get(klass);
}

function classTexts(root, klass) {
  const cache = runCache(root);
  if (!cache.texts.has(klass)) {
    cache.texts.set(klass, classFiles(root, klass).files.map((rel) => ({ rel, body: readText(root, rel) })));
  }
  return cache.texts.get(klass);
}

function readText(root, rel) {
  try {
    return fs.readFileSync(path.join(root, rel), "utf8");
  } catch {
    return null;
  }
}

/**
 * Every hit on one vocabulary: the declaration the row names (that file's
 * `export const` line, the publication itself) and every other body that names
 * the vocabulary, which is a live consumer.
 *
 * A body names the vocabulary when it carries the const name or the published
 * vocabulary name — `LIVE_SET` and `live-set` are the two spellings of one
 * vocabulary. The hits inside a declaration line are not hits: the publication is
 * not a consumer of itself (D3: the guide keeps no row alive).
 */
function countConsumers({ root, name, vocabulary, classes, source }) {
  const needle = new RegExp(`\\b${name}\\b`, "u");
  const vocabNeedle = vocabulary === NA || /^[A-Z_]+$/u.test(vocabulary)
    ? null
    : new RegExp(`\\b${escapeGlob(vocabulary)}\\b`, "u");
  const names = (body) => needle.test(body) || (vocabNeedle !== null && vocabNeedle.test(body));
  const consumers = [];
  const unreadable = [];
  const scanned = new Set();

  const record = (rel, klass, body) => {
    // One record per file: the consumer classes overlap on purpose (a schema
    // source is also a published declaration surface), and counting the same
    // file twice would inflate the evidence line the owner reads.
    if (scanned.has(rel)) return;
    scanned.add(rel);
    const declaresHere = rel === source && declarationLine(body, name) !== null;
    const live = names(stripDeclaration(body, name));
    consumers.push({
      file: rel,
      class: klass,
      last_touched: lastTouched(root, rel),
      // `declaration`: the row's own source carries the vocabulary's `export const`.
      // `live`: the body names the vocabulary somewhere else (another file's copy,
      // another statement of the same file) — a consumer, never the publication.
      declaration: declaresHere,
      live,
    });
  };

  for (const klass of classes) {
    const opened = classFiles(root, klass);
    // A class the tree holds no file for proves nothing about itself; it is
    // reported and never counted as empty.
    if (opened.unreadable || opened.files.length === 0) {
      if (!unreadable.includes(klass)) unreadable.push(klass);
      continue;
    }
    for (const { rel, body } of classTexts(root, klass)) {
      if (body === null || body.includes("\u0000")) continue;
      if (klass !== DECLARATION_CLASS && rel === GUIDE) continue;
      if (!names(body)) continue;
      record(rel, klass, body);
    }
  }
  // The row's own source is the publication whatever class the row landed in: a
  // rendered-facts row has no `file` cell, so its source is read here.
  if (source !== NA && !scanned.has(source)) {
    const body = readText(root, source);
    if (body !== null && names(body)) record(source, DECLARATION_CLASS, body);
  }
  return { consumers, unreadable, scanned: scanned.size };
}

/** The last date a committed file changed, or `unversioned` when git cannot answer. */
function lastTouched(root, rel) {
  const value = touchedIndex(root).get(rel);
  return value !== undefined && /^\d{4}-\d{2}-\d{2}$/u.test(value) ? value : "unversioned";
}

/**
 * One `git log --name-only` per run lists every committed file with the date it
 * last changed: a spawn per consumer file is minutes on a tree this size, and the
 * whole history the report needs is one pass.
 */
function touchedIndex(root) {
  const cache = runCache(root);
  if (cache.touchedIndex !== undefined) return cache.touchedIndex;
  const index = new Map();
  const result = spawnSync("git", ["log", "--format=@%cs", "--name-only"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 });
  if (result.status === 0) {
    let date = null;
    for (const line of (result.stdout ?? "").split("\n")) {
      if (line.startsWith("@")) {
        date = line.slice(1).trim();
        continue;
      }
      const file = line.trim();
      // The first occurrence is the most recent change.
      if (date !== null && file !== "" && !index.has(file)) index.set(file, date);
    }
  }
  cache.touchedIndex = index;
  return index;
}

/** One safe cell: a token, path, name or date; anything else is quoted down to its shape. */
function safeCell(value) {
  const text = String(value ?? "");
  if (text === "") return "-";
  if (CLAIM_SAFE.test(text) && text.length <= 160) return text;
  return `<${text.replace(/[^A-Za-z0-9 ._:/-]+/gu, "-").slice(0, 160)}>`;
}

/** Classify one machine-region row. */
function classify({ root, marker, row, classes = consumerClassesFor(), defaultFile = NA }) {
  const target = targetOf(marker, row, defaultFile);
  const base = {
    surface: row.surface ?? "?",
    table: marker,
    // The row's own vocabulary cell: the published name when the source resolved,
    // the cell as the guide spells it otherwise.
    vocabulary: target.vocabulary === NA ? NA : target.vocabulary,
    code: null,
    reason: null,
    detail: "",
    consumers: [],
    evidence: {},
  };
  const resolved = resolveSource({ root, kind: target.kind, name: target.name, file: target.file, candidates: target.candidates ?? [] });
  const isPublication = (consumer) => consumer.declaration === true && consumer.live === false;
  if (!resolved.ok) {
    return { ...base, code: "not-eligible", reason: resolved.reason, detail: safeCell(resolved.detail) };
  }
  base.vocabulary = resolved.name;
  const counted = countConsumers({
    root,
    name: resolved.name,
    vocabulary: target.vocabulary,
    classes,
    // The row's own source is the file whose `export const` is the publication.
    source: resolved.file,
  });
  // A live consumer vetoes on its own; the row's own declaration is the
  // publication, not a consumer of it.
  const live = counted.consumers.filter((consumer) => !isPublication(consumer));
  const declared = counted.consumers.filter(isPublication);
  // A class the tree holds no file for proves nothing about itself: it is
  // reported, and never counted as empty.
  const unreadable = counted.unreadable;
  const evidence = {
    source: resolved.file,
    values: resolved.values.length,
    root: path.resolve(root),
    consumer_classes: classes.length,
    scanned: counted.scanned,
    unreadable_classes: [...counted.unreadable].sort(),
  };
  if (live.length > 0) {
    return {
      ...base,
      code: "not-eligible",
      reason: "consumer-found",
      detail: `live consumers ${live.length} · first ${live[0].file} (${live[0].class}) · last-touched ${live[0].last_touched}`,
      consumers: live,
      evidence,
    };
  }
  if (unreadable.length > 0) {
    return {
      ...base,
      code: "not-eligible",
      reason: "consumer-unreadable",
      detail: `unreadable classes ${unreadable.join("/")}`,
      evidence,
    };
  }
  if (declared.length > 0 && live.length === 0) {
    // A publication with nothing consuming it is exactly the row this report
    // exists to find: `cleared` means published *and* imported (the published
    // vocabulary's own definition), so this case falls through to
    // `retirement-eligible` below rather than reporting a removal it never
    // recommends.
    return {
      ...base,
      code: "retirement-eligible",
      reason: null,
      detail: `scanned ${evidence.scanned} file(s) · classes ${evidence.consumer_classes} · hits 0 · values ${resolved.values.length}`,
      evidence,
    };
  }
  if (declared.length > 0) {
    return {
      ...base,
      code: "cleared",
      reason: "publication-cited",
      detail: `published at ${declared[0].file} · last-touched ${declared[0].last_touched} · no live consumer names it`,
      consumers: declared,
      evidence,
    };
  }
  return {
    ...base,
    code: "retirement-eligible",
    reason: null,
    detail: `scanned ${evidence.scanned} file(s) · classes ${evidence.consumer_classes} · hits 0 · values ${resolved.values.length}`,
    evidence,
  };
}

/** The consumer-class set a run counts, or `null` when the caller names none. */
function validateClasses(classes) {
  if (classes === undefined) return null;
  const list = [...classes];
  for (const klass of list) {
    if (!Object.hasOwn(CONSUMER_ROOTS, klass)) throw new Error(`unknown consumer class: ${klass}`);
  }
  return list;
}

/**
 * Read one tree and answer the report.
 *
 * `classes` narrows the counted root set to the classes the caller's tree
 * actually holds (a fixture, another project's layout): a class with no file
 * under the root proves nothing, so it is either declared here or reported as
 * unreadable. The CLI never narrows it — a real run counts every published
 * class.
 *
 * @param {string} root
 * @param {{guide?: string, classes?: string[]}} [options]
 */
export function analyze(root, options = {}) {
  const guideRel = options.guide ?? GUIDE;
  const classes = validateClasses(options.classes) ?? consumerClassesFor();
  const full = path.join(root, guideRel);
  let text;
  try {
    text = fs.readFileSync(full, "utf8");
  } catch {
    return {
      contract: CONTRACT,
      mode: "report",
      stamp: STAMP,
      root: path.resolve(root),
      guide: guideRel,
      rows: [],
      tally: { rows: 0, "retirement-eligible": 0, "not-eligible": 0, cleared: 0, retired: 0 },
      eligible: 0,
      refusals: [{ code: "GUIDE_UNREADABLE", detail: `agentic-workflow machine-region-retirement — ${guideRel} could not be read, so the machine region was never measured` }],
      verdict: "REFUSED",
    };
  }
  const blocks = regionTables(text);
  const refusals = [];
  for (const marker of MACHINE_REGION_TABLES) {
    if (!blocks.has(marker)) refusals.push({ code: "GUIDE_MISSING_TABLE", detail: `${guideRel} carries no ${marker} block` });
    else if (blocks.get(marker).malformed) {
      refusals.push({ code: "GUIDE_MISSING_TABLE", detail: `${guideRel} carries a ${marker} block whose header is not \`${TABLE_COLUMNS[marker].join(" | ")}\`` });
    }
  }
  if (refusals.length > 0) {
    return {
      contract: CONTRACT,
      mode: "report",
      stamp: STAMP,
      root: path.resolve(root),
      guide: guideRel,
      rows: [],
      tally: { rows: 0, "retirement-eligible": 0, "not-eligible": 0, cleared: 0, retired: 0 },
      eligible: 0,
      refusals,
      verdict: "REFUSED",
    };
  }
  const rows = [];
  // The schema source a rendered-facts row's `const:`/`schema-export:` names is
  // the file the guide's own schema-export rows declare — read, never guessed.
  const normative = blocks.get("normative-surfaces@1");
  // The files the guide's own schema-export rows name, in row order: the home a
  // rendered-facts row's `const:`/`schema-export:` reads from. A tree whose only
  // rows are rendered-facts rows has none, and the caller gets `n/a` — a source
  // this report never guessed.
  const schemaSources = normative.rows
    .filter((line) => line.includes("|"))
    .map((line) => rowOf(normative, line))
    .filter((row) => /^schema-export:/u.test(row.grammar ?? ""))
    .map((row) => row.file);
  for (const marker of MACHINE_REGION_TABLES) {
    const block = blocks.get(marker);
    for (const line of block.rows) {
      rows.push(classify({ root, marker, row: rowOf(block, line), classes, defaultFile: schemaSources }));
    }
  }
  const tally = { rows: rows.length, "retirement-eligible": 0, "not-eligible": 0, cleared: 0, retired: 0 };
  for (const row of rows) {
    if (isMachineRegionVerdict(row.code)) tally[row.code] += 1;
  }
  return {
    contract: CONTRACT,
    mode: "report",
    stamp: STAMP,
    root: path.resolve(root),
    guide: guideRel,
    rows,
    tally,
    eligible: tally["retirement-eligible"],
    refusals,
    verdict: tally["retirement-eligible"] > 0 ? "DEBT" : "PASS",
  };
}

/** The fixed block. */
export function render(report) {
  const lines = [report.contract];
  lines.push(`guide | ${report.guide}`);
  lines.push(`root | ${report.root}`);
  for (const refusal of report.refusals) lines.push(`REFUSAL ${refusal.code} — ${safeCell(refusal.detail)}`);
  for (const row of report.rows) {
    lines.push(`row | ${safeCell(row.surface)} | ${row.table} | ${row.code} | ${row.reason ?? "-"} | ${safeCell(row.vocabulary)} | ${safeCell(row.detail)}`);
  }
  lines.push(
    `tally | rows ${report.tally.rows} | retirement-eligible ${report.tally["retirement-eligible"]} | not-eligible ${report.tally["not-eligible"]} | cleared ${report.tally.cleared} | retired ${report.tally.retired}`,
  );
  lines.push(`verdict | ${report.verdict}`);
  lines.push(`advisory | ${MACHINE_REGION_ADVISORY}`);
  return `${lines.join("\n")}\n`;
}

export function main(argv = process.argv.slice(2), options = {}) {
  let root = options.root ?? process.cwd();
  let json = false;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--json") {
      json = true;
      continue;
    }
    if (arg === "--root") {
      const value = argv[index + 1];
      if (value === undefined || value.startsWith("--")) {
        process.stderr.write(`${USAGE}\n`);
        return 2;
      }
      root = value;
      index += 1;
      continue;
    }
    if (arg === "--help" || arg === "-h") {
      process.stdout.write(`${USAGE}\n`);
      return 0;
    }
    process.stderr.write(`machine-region-retirement: unknown argument ${arg}\n${USAGE}\n`);
    return 2;
  }
  const report = analyze(root, options);
  process.stdout.write(json ? `${JSON.stringify(report, null, 2)}\n` : render(report));
  const feedback = options.feedback;
  if (feedback && typeof feedback.done === "function") {
    feedback.done(`verdict ${report.verdict} · ${report.tally["retirement-eligible"]} eligible`);
  }
  if (report.verdict === "REFUSED") return 2;
  return report.verdict === "PASS" ? 0 : 1;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  process.exit(main());
}
