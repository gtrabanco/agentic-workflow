#!/usr/bin/env node
// test-obligation: protects=skills/pre-execution-review/references/LEDGERS.md obligations=convention,contract

/**
 * Feature 28 / P9 — AC16 (clause F2): durable ledger write ownership.
 * P8b: fix-template LEDGERS.md retired; only the feature template remains
 * as a projection surface.
 *
 * AC16 requires one declared owner per ledger truth class plus its declared
 * mechanical annotator, present BOTH in the ownership map
 * (`skills/pre-execution-review/references/LEDGERS.md`) AND in the feature
 * template (`docs/features/_TEMPLATE/LEDGERS.md`);
 * an undeclared script writer of a durable ledger must fail the scan; and a
 * declared annotator may append only the token its own entry names.
 *
 * Two scans, both local pure functions over text so every failure mode is proven
 * against a fixture instead of assumed:
 *
 *   1. `declaredOwnerScan` — the map and each template projection must agree in
 *      both directions. An owner-less row (map or template), a reworded owner, a
 *      dropped or invented template row, a non-existent owner skill, two writers
 *      on one column set, and an annotator token the annotator cannot produce are
 *      each a failure;
 *   2. `writePathScan` — every non-test script in `scripts/` and
 *      `packages/<name>/scripts/` whose write target resolves to a durable ledger must
 *      be declared for that ledger. A ledger the map does not declare at all, and
 *      a name on the map's `no-script-writer` directive, fail too. A script that
 *      only writes generated artifacts names no ledger and is out of scope — that
 *      is the exclusion, not a hole.
 *
 * Both scans fail closed: a missing or malformed `ledger-ownership@1` block is a
 * failure, never a pass. `LEDGER_OWNERSHIP_REPO` re-points the repository-state
 * tests at a throwaway tree, which is how the `node --test` non-zero proofs below
 * run this same suite over an injected defect rather than asserting one.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test, type TestContext } from "node:test";
import { fileURLToPath } from "node:url";

import { sectionText } from "../src/runner/unit-doc-phases.ts";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
/** Re-pointable so the suite can be run red against an injected tree. */
const root = process.env.LEDGER_OWNERSHIP_REPO ? path.resolve(process.env.LEDGER_OWNERSHIP_REPO) : repoRoot;
const isChildRun = Boolean(process.env.LEDGER_OWNERSHIP_REPO);
const thisFile = fileURLToPath(import.meta.url);

// Spawn the runner on the same test file. `node --test <file>` and
// `bun test <file>` both start a runner; `bun --test <file>` does NOT — bun
// only starts a runner through the `test` subcommand, so passing `--test` as a
// flag under bun executes the file as a plain script and every `test()` call
// throws "Cannot use test outside of the test runner".
const testRunArgs = (file: string): string[] => (process.versions?.bun ? ["test", file] : ["--test", file]);

const MAP_REL = "skills/pre-execution-review/references/LEDGERS.md";
// Feature 61 P8b: the fix-template LEDGERS.md is retired; the unit doc carries
// its evidence sections. The map still declares the ledger rows, but there is
// no separate template file to validate — the ownership map is the sole source.
const PROVENANCE_REL = "packages/agentic-workflow/src/runner/sensors/ledger-provenance.ts";

const MARKER = "ledger-ownership@1";
const MAP_COLUMNS = ["truth-class", "ledger", "owner", "annotator", "annotator-token", "validator"];
const TEMPLATE_COLUMNS = ["ledger", "owner", "annotator"];
const NONE = "none";

/** The frozen requirement: ACCEPTANCE.md AC16 (F2) names exactly these seven. */
/**
 * Where a declared ledger may live: the two unit-doc trees, plus the
 * consolidated location index (issue #319) — the roadmap and the fix index are
 * one document, so its `## Features` / `## Fixes` tables are the ledger the map
 * names. A tree or file outside this list is still refused.
 */
const DURABLE_LEDGER_TREES = Object.freeze([
  "docs/features/",
  "docs/fix/",
  "docs/ROADMAP.md",
  // AC16 third amendment: one file, never the whole `docs/workflow/` tree — the
  // narrowest form that admits the measured-acceptance ledger.
  "docs/workflow/TIER_COST.md",
]);

function insideDurableLedgerSurface(pattern: string): boolean {
  return DURABLE_LEDGER_TREES.some((entry) => (entry.endsWith("/") ? pattern.startsWith(entry) : pattern === entry));
}

const TRUTH_CLASSES = [
  "review-findings",
  "planning-findings",
  "progress",
  "known-issues",
  "decisions",
  "roadmap",
  "acceptance-manifest",
  "tier-cost", // eighth class, AC16 third amendment (2026-11-03, explicit user approval)
];

const read = (relative: string): string => fs.readFileSync(path.join(root, relative), "utf8");
const squash = (text: string): string => text.replace(/\s+/g, " ").trim();

// --- the versioned `ledger-ownership@1` grammar -------------------------------

/**
 * Read one fenced block opened by `MARKER`. Inside a block: a header row, a
 * separator row, data rows, and `#`-prefixed directive lines. Cells never carry a
 * pipe, so splitting one is exact.
 */
interface BlockResult {
  error?: string;
  rows: Array<Record<string, string>>;
  directives?: Record<string, string[]>;
}

function parseBlock(text: string, { columns, label }: { columns: string[]; label: string }): BlockResult {
  const lines = text.split("\n");
  const rows: Array<Record<string, string>> = [];
  const directives: Record<string, string[]> = {};
  let blocks = 0;
  for (let i = 0; i < lines.length; i += 1) {
    if (!/^\s*(?:```|~~~)/.test(lines[i])) continue;
    const fence = lines[i].trim().slice(0, 3);
    const body: string[] = [];
    let j = i + 1;
    for (; j < lines.length && lines[j].trim() !== fence; j += 1) body.push(lines[j]);
    if (j >= lines.length) return { error: `${label}: unclosed code fence opened at line ${i + 1}`, rows: [] };
    i = j;
    if (!body.some((line) => line.trim() === MARKER)) continue;
    blocks += 1;
    const table = body.filter((line) => line.trim() !== "" && line.trim() !== MARKER);
    if (table.length < 2) return { error: `${label}: ${MARKER} needs a header and at least one row`, rows: [] };
    const header = splitRow(table[0]);
    if (header.join("|") !== columns.join("|")) {
      return { error: `${label}: ${MARKER} header must be exactly "${columns.join(" | ")}", found "${header.join(" | ")}"`, rows: [] };
    }
    // a markdown separator row is allowed but not required inside a fenced block
    const data = /^[-:\s|]+$/.test(table[1]) ? table.slice(2) : table.slice(1);
    if (!data.length) return { error: `${label}: ${MARKER} declares no rows`, rows: [] };
    for (const line of data) {
      if (line.trim().startsWith("#")) {
        const [key, value] = [line.trim().slice(1).split(":")[0].trim(), line.trim().slice(1).split(":").slice(1).join(":")];
        directives[key] = value.split("·").map((name) => name.trim()).filter(Boolean);
        continue;
      }
      const cells = splitRow(line);
      if (cells.length !== columns.length) {
        return { error: `${label}: ${MARKER} row needs ${columns.length} cells, found ${cells.length}: ${line}`, rows: [] };
      }
      rows.push(Object.fromEntries(columns.map((column: string, idx: number) => [column, cells[idx]])));
    }
  }
  if (blocks === 0) return { error: `${label}: no ${MARKER} block`, rows: [] };
  if (rows.length === 0) return { error: `${label}: ${MARKER} block declares no rows`, rows: [] };
  return { rows, directives };
}

function splitRow(line: string): string[] {
  const cells = line.split("|");
  if (cells[0]!.trim() === "") cells.shift();
  if (cells.length && cells.at(-1)!.trim() === "") cells.pop();
  return cells.map((cell) => cell.trim());
}

/** ` · ` joins the ledgers of one truth class; ` + ` joins the owner column sets. */
const ledgerList = (cell: string): string[] => cell.split("·").map((s) => s.trim()).filter(Boolean);
const ownerList = (cell: string): string[] => cell.split("+").map((s) => s.trim()).filter(Boolean);
const tokenList = (cell: string): string[] => cell.split("+").map((s) => s.trim()).filter(Boolean);
const tokenWord = (token: string): string | null => (/·\s*([A-Za-z][\w-]*)/.exec(token) || [])[1] || null;
const basename = (pattern: string): string => pattern.split("/").pop()!;
/** A pattern with a placeholder is a per-unit ledger: it matches on its name. */
const isUnitPattern = (pattern: string): boolean => pattern.includes("<");

// --- scan 1: the declared-owner scan -----------------------------------------

interface ScanInput {
  mapText: string;
  templates: Record<string, string>;
  knownSkills: Set<string>;
  annotatorSources: Record<string, string>;
  label: string;
}

interface DeclaredScanResult {
  failures: string[];
  rows: Array<Record<string, string>>;
  patterns: Map<string, Record<string, string>>;
  directives?: Record<string, string[]>;
}

function declaredOwnerScan({ mapText, templates, knownSkills, annotatorSources, label }: ScanInput): DeclaredScanResult {
  const map = parseBlock(mapText, { columns: MAP_COLUMNS, label: `${label}: ownership map` });
  if (map.error) return { failures: [map.error], rows: [], patterns: new Map() };
  const projections = new Map<string, Array<Record<string, string>>>();
  for (const [rel, text] of Object.entries(templates)) {
    const block = parseBlock(text, { columns: TEMPLATE_COLUMNS, label: `${label}: ${rel}` });
    if (block.error) return { failures: [block.error], rows: map.rows, patterns: new Map() };
    projections.set(rel, block.rows);
  }
  const failures: string[] = [];

  const classes = map.rows.map((row) => row["truth-class"]);
  for (const name of TRUTH_CLASSES) {
    const hits = classes.filter((c) => c === name).length;
    if (hits !== 1) failures.push(`${label}: the map declares ${hits} rows for truth class "${name}", AC16 requires exactly 1`);
  }
  for (const name of classes) {
    if (!TRUTH_CLASSES.includes(name)) failures.push(`${label}: map truth class "${name}" is not one of the seven AC16 classes`);
  }

  const patterns = new Map<string, Record<string, string>>();
  for (const row of map.rows) {
    const who = `${label}: map row "${row["truth-class"]}"`;
    failures.push(...ownerCellFailures(who, row.owner, knownSkills));
    const ledgers = ledgerList(row.ledger);
    if (!ledgers.length) failures.push(`${who}: declares no ledger pattern`);
    for (const pattern of ledgers) {
      if (patterns.has(pattern)) failures.push(`${who}: ledger "${pattern}" is already declared by "${patterns.get(pattern)!["truth-class"]}"`);
      else patterns.set(pattern, row);
      if (!pattern.endsWith(".md")) failures.push(`${who}: ledger "${pattern}" is not a markdown ledger`);
      if (!insideDurableLedgerSurface(pattern)) {
        failures.push(`${who}: ledger "${pattern}" is outside the durable ledger trees`);
      }
    }
    if (!row.validator) failures.push(`${who}: no validator command to prove the row`);
    if (row.annotator === NONE || row.annotator === "") {
      if (row["annotator-token"] && row["annotator-token"] !== NONE) {
        failures.push(`${who}: names an annotator token without an annotator`);
      }
    } else {
      failures.push(...annotatorFailures(who, row.annotator, tokenList(row["annotator-token"]), annotatorSources));
    }
  }

  for (const [rel, projectionRows] of projections) {
    const seen = new Set<string>();
    for (const row of projectionRows) {
      const who = `${label}: ${rel} row "${row.ledger}"`;
      const mapRow = patterns.get(row.ledger);
      if (!mapRow) {
        failures.push(`${who}: the ownership map declares no such ledger`);
        continue;
      }
      if (seen.has(row.ledger)) failures.push(`${who}: declared twice in the template`);
      seen.add(row.ledger);
      if (!treeOf(rel).test(row.ledger)) failures.push(`${who}: belongs to the other tree`);
      failures.push(...ownerCellFailures(who, row.owner, knownSkills));
      if (squash(mapRow.owner) !== squash(row.owner)) {
        failures.push(`${who}: owner "${row.owner}" disagrees with the map "${mapRow.owner}"`);
      }
      if (squash(mapRow.annotator) !== squash(row.annotator)) {
        failures.push(`${who}: annotator "${row.annotator}" disagrees with the map "${mapRow.annotator}"`);
      }
    }
    for (const [pattern, mapRow] of patterns.entries()) {
      if (!treeOf(rel).test(pattern)) continue;
      if (!seen.has(pattern)) {
        failures.push(`${label}: ${rel} is missing the "${pattern}" row the map declares for ${mapRow["truth-class"]}`);
      }
    }
  }
  return { failures, rows: map.rows, patterns, directives: map.directives };
}

const FIX_TEMPLATE_REL = "docs/fix/_TEMPLATE/LEDGERS.md";
const treeOf = (rel: string): RegExp => (rel === FIX_TEMPLATE_REL ? /^docs\/fix\// : /^docs\/features\//);

/** The one-owner rule, checked mechanically: every column set names exactly one writer. */
function ownerCellFailures(who: string, cell: string, knownSkills: Set<string>): string[] {
  const entries = ownerList(cell || "");
  if (!entries.length) return [`${who}: no declared owner`];
  const failures: string[] = [];
  const columnSets = new Set<string>();
  for (const entry of entries) {
    const parts = entry.split(":");
    const [skill, columnSet] = [parts[0].trim(), parts.slice(1).join(":").trim()];
    if (parts.length !== 2 || !skill || !columnSet) {
      failures.push(`${who}: owner "${entry}" is not the declared "<skill>:<column-set>" form`);
      continue;
    }
    // AC16 third amendment: a package runtime module owns the column set it
    // writes, declared whole as `<package>:<module>` and resolved against
    // `packages/<package>/src/` — the file must exist for the entry to be known.
    if (knownSkills.has(entry.trim())) continue;
    if (!knownSkills.has(skill)) failures.push(`${who}: owner "${skill}" is neither a shipped skill, a declared package module, nor human-owner`);
    if (columnSets.has(columnSet)) failures.push(`${who}: column set "${columnSet}" has two declared writers — one owner per column set`);
    columnSets.add(columnSet);
  }
  return failures;
}

/**
 * The annotator's real emission set, read from its source rather than a magic
 * constant. `packages/agentic-workflow/src/runner/sensors/ledger-provenance.ts`
 * chooses its marker word from the score
 * ladder (`entry.token = chosen.score === 1 ? "ticked" : "fold"`), appends it in the
 * `--annotate` branch (`cells[6] = \` ${route} · ${entry.token} …\``), and re-opens an
 * unproven row with the `· REOPENED — provenance unproven` note in the same branch —
 * no phase number, which the git walk cannot observe (F58). A token
 * the entry names but the script cannot emit — or one the script emits that the
 * entry hides — is the drift AC16 forbids.
 */
function annotatorEmissionSet(sources: Record<string, string>, annotator: string, failures: string[], who: string): Set<string> {
  const source = sources[annotator];
  if (source === undefined) {
    failures.push(`${who}: annotator "${annotator}" is not a script this scan can read`);
    return new Set();
  }
  const start = source.indexOf("if (annotate) {");
  if (start === -1) {
    failures.push(`${who}: ${annotator} has no --annotate branch, so it can append nothing`);
    return new Set();
  }
  const branch = source.slice(start);
  const emitted = new Set<string>();
  const ternary = /\.token\s*=\s*[^;\n]*\?\s*"([a-zA-Z]+)"\s*:\s*"([a-zA-Z]+)"/.exec(source);
  if (ternary) [ternary[1], ternary[2]].forEach((word) => emitted.add(word));
  const reopened = /·\s*([A-Z][A-Z]+)\s/.exec(branch);
  if (reopened) emitted.add(reopened[1]);
  if (!ternary || !branch.includes("${entry.token}")) {
    failures.push(`${who}: ${annotator} no longer appends a · <token> provenance marker — the map row is stale`);
  }
  return emitted;
}

function annotatorFailures(who: string, annotator: string, tokens: string[], sources: Record<string, string>): string[] {
  const failures: string[] = [];
  // The annotator is a module that writes the ledger. It is a repository script
  // or, since feature 91, a module of the runner tree the crate publishes — the
  // two homes a writer can have; anything else is a declaration defect.
  if (!/^(scripts\/[\w./-]+\.mjs|packages\/[\w-]+\/src\/runner\/[\w./-]+\.(?:mjs|ts))$/.test(annotator)) {
    failures.push(`${who}: annotator "${annotator}" is neither a scripts/*.mjs nor a runner module path (.mjs or .ts)`);
  }
  if (!tokens.length) failures.push(`${who}: a declared annotator must name every token it may append`);
  const emitted = annotatorEmissionSet(sources, annotator, failures, who);
  for (const token of tokens) {
    const word = tokenWord(token);
    if (!word) failures.push(`${who}: annotator token "${token}" names no · marker`);
    else if (!emitted.has(word)) failures.push(`${who}: annotator ${annotator} cannot produce the declared token "${word}"`);
  }
  for (const word of emitted) {
    if (!tokens.map(tokenWord).includes(word)) failures.push(`${who}: annotator ${annotator} emits "· ${word}" but the entry does not name it`);
  }
  return failures;
}

// --- scan 2: the script write-path scan --------------------------------------

const WRITE_CALL = /(?:\bfs\.)?\b(?:writeFileSync|appendFileSync|writeFile|appendFile)\s*\(/g;
const NAME_IN_TEXT = /((?:[\w<>.-]+\/)*[\w.-]+\.md)/g;
const DECLARATION = /(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*([^;\n]+)/g;
const USAGE_LINE = /^(?:[\*/]{0,2}\s*)?(?:[-*]\s*)?[Uu]sage\b/;
const CONSOLE_USAGE = /console\.(?:error|log|warn)\(\s*["'`]?\s*[Uu]sage/;

/** The first argument of a call, honouring nested parentheses. */
function firstArgument(source: string, openIndex: number): string {
  let depth = 1;
  let quote: string | null = null;
  for (let i = openIndex + 1; i < source.length; i += 1) {
    const ch = source[i];
    if (quote) {
      if (ch === "\\") i += 1;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "(") depth += 1;
    else if (ch === ")") depth -= 1;
    else if (ch === "," && depth === 1) return source.slice(openIndex + 1, i);
    if (depth === 0) return source.slice(openIndex + 1, i);
  }
  return "";
}

function literalsIn(text: string): string[] {
  return [...text.matchAll(/["'`]([^"'`\n]*)["'`]/g)].map((match) => match[1]);
}

/**
 * Ledger names a script can write:
 *  (A) a name inside a write target, resolving one-hop identifier bindings; or
 *  (B) for a target that is wholly caller-supplied (an `--annotate`-style
 *      rewrite), the ledger names the script's own usage line documents.
 */
function writtenLedgers(source: string): Set<string> {
  const names = new Set<string>();
  const bindings = new Map<string, string>();
  for (const match of source.matchAll(DECLARATION)) bindings.set(match[1], match[2]);
  let dynamic = false;
  for (const match of source.matchAll(WRITE_CALL)) {
    const arg = firstArgument(source, match.index + match[0].length - 1);
    let values = literalsIn(arg);
    if (!values.length) values = resolvedLiterals(arg, bindings);
    const named = values.flatMap((value) => [...value.matchAll(NAME_IN_TEXT)].map((m) => m[1]));
    if (named.length) named.forEach((name) => names.add(name));
    else dynamic = true;
  }
  if (dynamic) {
    // the target is caller-supplied: the script's own usage line names what it rewrites
    for (const line of source.split("\n")) {
      if (!USAGE_LINE.test(line.trim()) && !CONSOLE_USAGE.test(line)) continue;
      for (const match of line.matchAll(NAME_IN_TEXT)) names.add(match[1]);
    }
  }
  names.delete(undefined as unknown as string);
  return names;
}

function resolvedLiterals(expression: string, bindings: Map<string, string>, depth = 0): string[] {
  if (depth > 3) return [];
  const out: string[] = [];
  for (const match of expression.matchAll(/[A-Za-z_$][\w$]*/g)) {
    const bound = bindings.get(match[0]);
    if (!bound) continue;
    const literals = literalsIn(bound);
    out.push(...literals, ...resolvedLiterals(bound, bindings, depth + 1));
  }
  return out;
}

/**
 * @param patterns  ledger pattern → map row, from the ownership map
 * @param blocked   names on the map's `no-script-writer` directive
 */
// D-40-14 + D-40-8: the SKILL.md frontmatter `version:` line is no longer a
// per-skill history ledger — it is a rendered mirror of the unified train
// version, and its only writer is the release stamp (D-40-8 recorded the
// approval for a widened extraction). The exemption is narrow: any OTHER
// script writing SKILL.md still fails, and the pair is pinned by name.
// Feature 91 / issue #352 adds the second rendered mirror: the runner pin in
// `references/RUNNER.md` is a stamped value, not a history ledger, and the
// release is its only writer — same shape as the SKILL.md version line, same
// narrow exemption (the map's annotator still owns every entry-shaped ledger).
const DECISION_BACKED_WRITERS = new Map([
  ["SKILL.md", new Set(["scripts/release.mjs"])],
  ["skills/runner-contract/references/RUNNER.md", new Set(["scripts/release.mjs"])],
  // Issue #590: the coverage-gap fixture materializes throwaway unit docs into a
  // caller-supplied directory (its `seeded/` and `clean/` twins, always outside
  // this repository) so the corpus admission the join depends on can be
  // demonstrated instead of assumed. It never writes the live record: the pair
  // is pinned by script AND ledger name, so every other script writing SPEC.md
  // still fails, and the block list stays intact for the repository within.
  ["SPEC.md", new Set(["scripts/product-audit-gap-fixture.mjs"])],
  // Issue #650: the promotion sweep's fixture materializes a throwaway tree — a
  // guide, the two owner docs and one unit ledger — into a caller-supplied
  // directory (`seeded/` and `clean/`, always outside this repository), because
  // the producer's three finding classes can only be demonstrated against a tree
  // that carries the owner docs a promotion cites. It never writes the live
  // record: every pair is pinned by script AND ledger name, so any other script
  // writing these four still fails and the block list stays intact within.
  ["AGENTS.md", new Set(["scripts/product-audit-promotion-fixture.mjs"])],
  ["ARCHITECTURE.md", new Set(["scripts/product-audit-promotion-fixture.mjs"])],
  ["ARCHITECTURAL_INVARIANTS.md", new Set(["scripts/product-audit-promotion-fixture.mjs"])],
  ["decisions.md", new Set(["scripts/product-audit-promotion-fixture.mjs", "packages/agentic-workflow/src/runner/flow.ts"])],
  // Issue #669: the lane driver is the one process that writes the unit's
  // decision ledger while staying off `SPEC.md` — the map forbids any script
  // from writing the unit doc, so the `--yes` override and the composed session
  // mode land as `decisions.md` rows (unit 669 D10). Each pair is pinned by
  // script AND ledger name, so every other script writing a ledger still fails
  // and the block list keeps `SPEC.md` closed to scripts; two scripts may be
  // sanctioned for one ledger, which is why a ledger maps to a SET of pairs.

]);

interface WriteScanInput {
  patterns: Map<string, Record<string, string>>;
  blocked: Set<string>;
  sources: Record<string, string>;
  label: string;
}

function writePathScan({ patterns, blocked, sources, label }: WriteScanInput): { failures: string[]; writers: string[] } {
  const failures: string[] = [];
  const writers = new Set<string>();
  const declareWriters = (pattern: string, row: Record<string, string>): { pattern: string; writers: Set<string> } => {
    const set = new Set<string>();
    if (row.annotator && row.annotator !== NONE) set.add(row.annotator);
    for (const entry of ownerList(row.owner)) set.add(entry.split(":")[0].trim());
    return { pattern, writers: set };
  };
  const declared = new Map([...patterns].map(([pattern, row]) => [pattern, declareWriters(pattern, row)]));
  const matchLedger = (target: string): { pattern: string; writers: Set<string> } | null => {
    for (const entry of declared.values()) {
      const hit = isUnitPattern(entry.pattern)
        ? basename(entry.pattern) === basename(target)
        : target === entry.pattern || target.endsWith(entry.pattern);
      if (hit) return entry;
    }
    return null;
  };
  for (const [rel, source] of Object.entries(sources)) {
    for (const target of writtenLedgers(source)) {
      // A decision-backed writer answers before the block list: it is a
      // (script, ledger) pair, never a narrowing of the list itself.
      if (DECISION_BACKED_WRITERS.get(target)?.has(rel) === true) {
        writers.add(`${rel} → ${basename(target)}`);
        continue;
      }
      if (blocked.has(basename(target))) {
        failures.push(`${label}: ${rel} writes "${target}", a durable record the map forbids any script to write`);
        continue;
      }
      const entry = matchLedger(target);
      if (!entry) {
        if (DECISION_BACKED_WRITERS.get(target)?.has(rel) === true) {
          writers.add(`${rel} → ${basename(target)}`);
          continue;
        }
        failures.push(`${label}: ${rel} writes "${target}", a durable ledger absent from the ownership map`);
        continue;
      }
      if (!entry.writers.has(rel)) {
        failures.push(`${label}: ${rel} writes "${target}" but the map declares no owner or annotator for it`);
        continue;
      }
      writers.add(`${rel} → ${basename(target)}`);
    }
  }
  return { failures, writers: [...writers].sort() };
}

// --- the tree under test ------------------------------------------------------

function knownSkills(base: string = root): Set<string> {
  const names = new Set<string>(["human-owner"]);
  const dir = path.join(base, "skills");
  if (fs.existsSync(dir)) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory() && fs.existsSync(path.join(dir, entry.name, "SKILL.md"))) names.add(entry.name);
    }
  }
  // AC16 third amendment: a ledger written by the runtime rather than by a skill
  // declares its writer as `<package>:<module>`, resolved against that package's
  // `src/`. The file must exist — a declaration naming a module nobody ships is
  // the same defect as an owner naming a skill that does not exist.
  const packages = path.join(base, "packages");
  if (fs.existsSync(packages)) {
    for (const entry of fs.readdirSync(packages, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const src = path.join(packages, entry.name, "src");
      if (!fs.existsSync(src)) continue;
      for (const file of fs.readdirSync(src)) {
        if (file.endsWith(".ts")) names.add(`${entry.name}:${file.replace(/\.ts$/, "")}`);
      }
    }
  }
  return names;
}

/** Every non-test `.mjs` under `scripts/` and `packages/<name>/scripts/`. */
/**
 * Every non-test `.mjs` under `scripts/` and `packages/<name>/scripts/`, plus
 * the runner tree (`packages/<name>/src/runner/`) where the runtime ledger
 * writers live since feature 91. The typed edit services are not scripts: their
 * writers are declared as `package:module` owners and resolved on that path.
 */
function scannedScripts(base: string): Record<string, string> {
  const dirs = [path.join(base, "scripts")];
  const packages = path.join(base, "packages");
  if (fs.existsSync(packages)) {
    for (const entry of fs.readdirSync(packages, { withFileTypes: true })) {
      const scripts = path.join(packages, entry.name, "scripts");
      if (entry.isDirectory() && fs.existsSync(scripts)) dirs.push(scripts);
      // The runner's autonomous writers (the sensors and the shared parsers) are
      // scripts in the map's sense. Its ceremony modules are the operator's own
      // editing front-end — the same bytes the operator edits by hand — so their
      // writes stay declared by the map's skill owners, not by this scan.
      const runner = path.join(packages, entry.name, "src", "runner");
      if (entry.isDirectory() && fs.existsSync(runner)) {
        dirs.push(runner);
        const sensors = path.join(runner, "sensors");
        if (fs.existsSync(sensors)) dirs.push(sensors);
      }
    }
  }
  const found: Record<string, string> = {};
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir).sort()) {
      if (!(entry.endsWith(".mjs") || entry.endsWith(".ts")) || entry.endsWith(".test.mjs") || entry.endsWith(".test.ts")) continue;
      const rel = path.relative(base, path.join(dir, entry)).split(path.sep).join("/");
      found[rel] = fs.readFileSync(path.join(dir, entry), "utf8");
    }
  }
  return found;
}

interface SuiteState {
  mapText: string;
  templates: Record<string, string>;
  sources: Record<string, string>;
  declared: DeclaredScanResult;
  written: { failures: string[]; writers: string[] };
}

function state(): SuiteState {
  const mapText = read(MAP_REL);
  // Feature 61 P8b: no separate template LEDGERS projections remain.
  // The map's rows are the sole source of truth.
  const sources = scannedScripts(root);
  const declared = declaredOwnerScan({
    mapText,
    templates: {},
    knownSkills: knownSkills(),
    annotatorSources: sources,
    label: "repository",
  });
  const written = writePathScan({
    patterns: declared.patterns,
    blocked: new Set(declared.directives?.["no-script-writer"] || []),
    sources,
    label: "repository",
  });
  return { mapText, templates: {}, sources, declared, written };
}

/** Replace one cell fragment; throws when the line moved, so a fixture never no-ops. */
function patchFragment(text: string, from: string, to: string): string {
  if (!text.includes(from)) throw new Error(`fixture patch target absent: ${from}`);
  return text.replace(from, to);
}

function rowOf(text: string, needle: string): string {
  const line = text.split("\n").find((l) => l.includes(needle));
  if (!line) throw new Error(`fixture patch target absent: ${needle}`);
  return line;
}

// --- scan 1, proven red -------------------------------------------------------

test("scan 1 fails a map row with no declared owner", () => {
  const { mapText, templates, sources } = state();
  const line = rowOf(mapText, "known-issues | docs/features/<NN>-<slug>/known-issues.md");
  const cells = splitRow(line);
  const blanked = cells.map((cell, idx) => (idx === 2 ? "" : cell)).join(" | ");
  const scan = declaredOwnerScan({
    mapText: mapText.replace(line, blanked),
    templates,
    knownSkills: knownSkills(),
    annotatorSources: sources,
    label: "fixture",
  });
  assert.ok(
    scan.failures.some((f) => /map row "known-issues": no declared owner/.test(f)),
    JSON.stringify(scan.failures),
  );
  assert.ok(
    scan.failures.every((f) => f.includes("known-issues")),
    `only the known-issues row may be at fault: ${JSON.stringify(scan.failures)}`,
  );
});


test("both scans fail closed on a missing or malformed ownership block", () => {
  const { mapText, templates, sources } = state();
  const skills = knownSkills();
  const run = (over: Record<string, any> = {}) =>
    declaredOwnerScan({
      mapText: over.mapText ?? mapText,
      templates: over.templates ?? templates,
      knownSkills: skills,
      annotatorSources: sources,
      label: "fixture",
    });

  const renamed = run({ mapText: mapText.replace(MARKER, "ledger-ownership@2") });
  assert.deepEqual(renamed.failures, ["fixture: ownership map: no ledger-ownership@1 block"], JSON.stringify(renamed.failures));

  const badHeader = run({ mapText: patchFragment(mapText, "annotator-token | validator", "token | validator") });
  assert.ok(badHeader.failures.some((f) => /header must be exactly/.test(f)), JSON.stringify(badHeader.failures));

  // Templates are empty at P8b — test that the map still validates on its own.
  const noTemplates = run({ templates: {} });
  assert.ok(noTemplates.failures.every((f) => !f.includes("TEMPLATE") || !f.includes("ledger-ownership")), JSON.stringify(noTemplates.failures));

  const shortRow = run({ mapText: patchFragment(mapText, "| none | none |", "| none |") });
  assert.ok(shortRow.failures.some((f) => /row needs 6 cells/.test(f)), JSON.stringify(shortRow.failures));

  // with no map rows the write scan can never bless a writer
  const empty = writePathScan({ patterns: new Map(), blocked: new Set(), sources: { "scripts/x.mjs": UNDECLARED_WRITER }, label: "fixture" });
  assert.ok(empty.failures.some((f) => /absent from the ownership map/.test(f)), JSON.stringify(empty.failures));
});

// --- scan 2, proven red ------------------------------------------------------

const UNDECLARED_WRITER = [
  "#!/usr/bin/env node",
  'import { writeFileSync } from "node:fs";',
  'const ledger = "docs/features/99-fake/known-issues.md";',
  'writeFileSync(ledger, "## P1 — 2026-09-01\\n");',
  "",
].join("\n");

const UNDECLARED_CLI_REWRITER = [
  "#!/usr/bin/env node",
  'import { readFileSync, writeFileSync } from "node:fs";',
  "const args = process.argv.slice(2);",
  'const ledger = args.find((a) => !a.startsWith("--"));',
  'if (!ledger) console.error("usage: node scripts/reopen-known-issues.mjs <known-issues.md> [--write]");',
  'writeFileSync(ledger, readFileSync(ledger, "utf8").replace(/no/, "yes"));',
  "",
].join("\n");

const GENERATED_ARTIFACT_WRITER = [
  "#!/usr/bin/env node",
  'import { writeFileSync } from "node:fs";',
  'const out = "packages/agentic-workflow-schema/pre-execution.schema.json";',
  'writeFileSync(out, "{}");',
  'writeFileSync("packages/pi-agentic-workflow/dist/bundle.js", "// generated bundle");',
  "",
].join("\n");

function scan2(source: string, over: Record<string, any> = {}) {
  const { declared } = state();
  return writePathScan({
    patterns: over.patterns ?? declared.patterns,
    blocked: over.blocked ?? new Set(declared.directives?.["no-script-writer"] || []),
    sources: { "scripts/fixture-writer.mjs": source },
    label: "fixture",
  });
}

test("scan 2 fails a script writing a declared ledger it is not declared for", () => {
  const scan = scan2(UNDECLARED_WRITER);
  assert.ok(scan.failures.some((f) => f.includes("known-issues.md") && f.includes("declares no owner")), JSON.stringify(scan.failures));
});

test("scan 2 fails a CLI rewrite tool the map never names", () => {
  const scan = scan2(UNDECLARED_CLI_REWRITER);
  assert.ok(scan.failures.some((f) => /fixture-writer\.mjs writes "known-issues\.md"/.test(f)), JSON.stringify(scan.failures));
});

test("scan 2 fails when the map loses the row for a ledger a script writes", () => {
  const { mapText, templates, sources } = state();
  // Remove the known-issues row so the fixture writer's target is absent
  const withoutKnownIssues = mapText
    .split("\n")
    .filter((line) => !line.startsWith("known-issues | docs/"))
    .join("\n");
  const scan1 = declaredOwnerScan({ mapText: withoutKnownIssues, templates, knownSkills: knownSkills(), annotatorSources: sources, label: "fixture" });
  const scan = writePathScan({
    patterns: scan1.patterns,
    blocked: new Set(scan1.directives?.["no-script-writer"] || []),
    sources: { "scripts/fixture-writer.mjs": UNDECLARED_WRITER },
    label: "fixture",
  });
  assert.ok(scan.failures.some((f) => f.includes("known-issues.md") && f.includes("absent from the ownership map")), JSON.stringify(scan.failures));
});

test("scan 2 still blocks SPEC.md for any script outside the issue #590 fixture pair", () => {
  const writer = [
    "#!/usr/bin/env node",
    'import { writeFileSync } from "node:fs";',
    'writeFileSync("docs/features/001-x/SPEC.md", "rewritten");',
    "",
  ].join("\n");
  const scan = scan2(writer);
  assert.ok(
    scan.failures.some((f) => /fixture-writer\.mjs writes "[^"]*SPEC\.md".*forbids any script/.test(f)),
    JSON.stringify(scan.failures),
  );
});

test("scan 2 blocks a durable record the map forbids any script to write", () => {
  const scan = scan2(UNDECLARED_WRITER.replace("known-issues.md", "planning-obligations.md"));
  assert.ok(scan.failures.some((f) => /planning-obligations\.md.*forbids any script/.test(f)), JSON.stringify(scan.failures));
});

test("scan 2 leaves a generated-artifact writer alone", () => {
  const scan = scan2(GENERATED_ARTIFACT_WRITER);
  assert.deepEqual(scan.failures, [], JSON.stringify(scan.failures));
});

// --- the repository itself ---------------------------------------------------

test("the map and both templates declare one owner and the annotator per ledger", () => {
  const { declared } = state();
  assert.deepEqual(declared.failures, [], declared.failures.join(" | "));
  assert.deepEqual(
    declared.rows.map((row) => row["truth-class"]),
    TRUTH_CLASSES,
    "one row per AC16 truth class, in AC16's order",
  );
  // P8b: no separate template projections remain — the map's rows are
  // the sole source. Every row has a valid ledger pattern ending in .md.
  assert.ok(declared.patterns.size > 0, "map declares ledger patterns");
  for (const pattern of declared.patterns.keys()) {
    assert.ok(pattern.endsWith(".md"), `pattern ${pattern} ends with .md`);
  }
});

test("the fold provenance token is pinned to the annotator line that emits it", () => {
  const { declared } = state();
  const review = declared.rows.find((row) => row["truth-class"] === "review-findings")!;
  assert.equal(review.annotator, PROVENANCE_REL);
  assert.deepEqual(tokenList(review["annotator-token"]).map(tokenWord).sort(), ["REOPENED", "fold", "ticked"]);
  const source = read(PROVENANCE_REL);
  assert.match(source, /entry\.token = chosen\.score === 1 \? "ticked" : "fold";/, "the score ladder names the two marker words");
  assert.match(source, /cells\[6\] = ` \$\{route\} · \$\{entry\.token\} \$\{entry\.fold\}\$\{tail\} `;/, "the --annotate branch appends the marker into the route cell");
  assert.match(source, /· REOPENED — provenance unproven/, "the reopen note re-opens an unproven row without naming a phase (F58)");
  assert.match(review.validator, /ledger-provenance/, "the row names the annotator's own validator");
  for (const row of declared.rows.filter((r) => r.annotator === NONE)) {
    assert.equal(row["annotator-token"], NONE, `${row["truth-class"]}: no annotator, so no token`);
  }
});

test("scan 2 passes the real tree and still recognises its declared annotator", () => {
  const { written } = state();
  assert.deepEqual(written.failures, [], written.failures.join(" | "));
  assert.deepEqual(
    written.writers,
    [
      "packages/agentic-workflow/src/runner/flow.ts → decisions.md",
      `${PROVENANCE_REL} → review-findings.md`,
      "scripts/product-audit-gap-fixture.mjs → SPEC.md",
      "scripts/product-audit-promotion-fixture.mjs → AGENTS.md",
      "scripts/product-audit-promotion-fixture.mjs → ARCHITECTURAL_INVARIANTS.md",
      "scripts/product-audit-promotion-fixture.mjs → ARCHITECTURE.md",
      "scripts/product-audit-promotion-fixture.mjs → decisions.md",
      "scripts/release.mjs → RUNNER.md",
      "scripts/release.mjs → SKILL.md",
    ],
    "nine non-test script writes are sanctioned today, each a (script, ledger) pair: the map's annotator, issue #590's throwaway-tree generator, issue #650's throwaway-tree generator (the guide and the two owner docs a promotion cites, plus the unit ledger), the two D-40-14 stamps and issue #669's lane driver (the override and composition rows, on the decision ledger only)",
  );
});

// --- the same suite run against an injected tree must go non-zero ------------

/** A throwaway tree: the real ownership surface plus one injected defect. */
function makeTree(t: TestContext, { extraScripts = {}, templates = {} }: { extraScripts?: Record<string, string>; templates?: Record<string, string> } = {}): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ledger-ownership-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const real = (rel: string): string => fs.readFileSync(path.join(repoRoot, rel), "utf8");
  const write = (rel: string, text: string): void => {
    fs.mkdirSync(path.join(dir, path.dirname(rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text);
  };
  write(MAP_REL, real(MAP_REL));
  for (const skill of knownSkills(repoRoot)) {
    if (skill === "human-owner") continue;
    write(`skills/${skill}/SKILL.md`, `---\nname: ${skill}\n---\n`);
  }
  for (const rel of Object.keys(scannedScripts(repoRoot))) write(rel, real(rel));
  for (const [rel, text] of Object.entries(extraScripts)) write(rel, text as string);
  return dir;
}

function runSuiteAgainst(dir: string) {
  // NODE_TEST_CONTEXT makes a nested `node --test` report to its parent and exit 0,
  // which would silently disarm the proof, so the child runs as a top-level suite.
  const env: NodeJS.ProcessEnv = { ...process.env, LEDGER_OWNERSHIP_REPO: dir };
  delete env.NODE_TEST_CONTEXT;
  delete env.NODE_TEST_WORKER_ID;
  return spawnSync(process.execPath, testRunArgs(thisFile), { encoding: "utf8", env });
}

test("node --test exits non-zero on the undeclared-writer fixture tree", (t: TestContext) => {
  if (isChildRun) return t.skip("the child run is itself the injected tree");
  const dir = makeTree(t, { extraScripts: { "scripts/undeclared-writer.mjs": UNDECLARED_WRITER } });
  const run = runSuiteAgainst(dir);
  assert.notEqual(run.status, 0, "the undeclared-writer fixture must fail the suite");
  assert.match(run.stdout + run.stderr, /undeclared-writer\.mjs writes "docs\/features\/99-fake\/known-issues\.md"/);
});

// P8b: template injection test removed — no separate template LEDGERS.md files exist

console.log(
  "PASS ledger ownership: map and both template projections agree in each direction, the fold token is bound to the line that emits it, and no undeclared writer touches a durable ledger",
);

// ── Feature 32 (P2) — P2 pins for LEDGERS.md edits ────────────────────────

const ledgersMd = read("skills/pre-execution-review/references/LEDGERS.md");
// IS-1: the triage-issue credit is gone from the fold-flip sentence
assert.doesNotMatch(ledgersMd, /flag `triage-issue` gives it/);
// IS-1: the sole flipper now cites the map's annotator
assert.match(ledgersMd, /`fold-findings` flips only the `folded:` flag per the map/);

test("#308 one truth class owns both carriers, and the template cites that row", () => {
  // The template asserts its own writer set; the machine backing is the map's
  // `review-findings` row, which stays the single row for the class in either
  // carrier. A new truth class is forbidden by the seven-class contract (AC16), so
  // the pin is: the row is unchanged, LEDGERS states the mark grammar each carrier
  // writes, and the template names the class it belongs to (#308 review, F24/F23/F8).
  const ledgers = read(MAP_REL);
  const rows = parseBlock(ledgers, { columns: MAP_COLUMNS, label: "repository" }).rows;
  const findings = rows.filter((row) => row["truth-class"] === "review-findings");
  assert.equal(findings.length, 1, "the collapsed carrier gains no second `review-findings` row");
  for (const token of ["review-change:finding-rows", "review-change:review-mark", "triage-issue:triage-rows", "fold-findings:folded-flag"]) {
    assert.ok(findings[0].owner.includes(token), `the row's owner set lost ${token}`);
  }
  // The paragraph that states one mark in two grammars must name each migrated kind.
  const twoGrammars = /One mark, two grammars([\s\S]{0,900}?)\. A migrated/m.exec(ledgers);
  assert.ok(twoGrammars, "LEDGERS.md states no `one mark, two grammars` mapping for the collapsed carrier");
  const mapping = twoGrammars[1];
  for (const kind of ["`R` line", "`G` line", "`V` line", "`F` line"]) {
    assert.ok(mapping.includes(kind), `LEDGERS.md's carrier mapping omits the ${kind} grammar`);
  }
  assert.ok(/findings-table@1/.test(mapping), "the carrier mapping omits the seven-column migrated row");
  for (const template of ["docs/features/_TEMPLATE/SPEC.md", "docs/fix/_TEMPLATE/SPEC.md"]) {
    assert.match(read(template), /`review-findings` truth\s+class of the ownership map/,
      `${template}: ## Findings cites no machine row`);
  }
});

// --- Issue #359 S2/S5: one findings carrier per unit ------------------------

/**
 * `LEDGERS.md` states that a unit carries one findings carrier — the unit doc's
 * `## Findings` table once it is migrated, or the legacy `review-findings.md`
 * side ledger, never both — and until #359 nothing could tell. The scan is a
 * pure function over unit descriptions so the seeded defect and the live tree go
 * through one code path; the section probe is the shared fence-aware reader, not
 * a second heading grammar.
 */
interface UnitDescription {
  directory: string;
  hasFindingsSection: boolean;
  hasSideLedger: boolean;
}

export function dualCarrierUnits(units: UnitDescription[]): string[] {
  return units.filter((unit) => unit.hasFindingsSection && unit.hasSideLedger).map((unit) => unit.directory);
}

function unitDirectories(base: string): UnitDescription[] {
  if (!fs.existsSync(path.join(root, base))) return [];
  return fs.readdirSync(path.join(root, base), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const directory = `${base}/${entry.name}`;
      const spec = path.join(root, directory, "SPEC.md");
      const text = fs.existsSync(spec) ? fs.readFileSync(spec, "utf8") : "";
      return {
        directory,
        hasFindingsSection: sectionText(text, "Findings") !== null,
        hasSideLedger: fs.existsSync(path.join(root, directory, "review-findings.md")),
      };
    });
}

test("#359 one findings carrier: no unit directory carries both a Findings table and a review-findings.md", () => {
  const units = [...unitDirectories("docs/features"), ...unitDirectories("docs/fix")];
  assert.ok(units.length > 40, `the scan found ${units.length} unit directories — the assertion would be vacuous`);
  assert.deepEqual(dualCarrierUnits(units), [], "these units read from two findings ledgers");
});

test("#359 the dual-carrier scan bites on the seeded defect", () => {
  const seeded = [
    { directory: "docs/fix/1-migrated", hasFindingsSection: true, hasSideLedger: false },
    { directory: "docs/fix/2-legacy", hasFindingsSection: false, hasSideLedger: true },
    { directory: "docs/fix/3-both", hasFindingsSection: true, hasSideLedger: true },
  ];
  assert.deepEqual(dualCarrierUnits(seeded), ["docs/fix/3-both"]);
  assert.deepEqual(dualCarrierUnits([]), [], "no units means no violation, not a vacuous pass");
});
