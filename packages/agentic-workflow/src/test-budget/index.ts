/**
 * test-budget — the test-economy ladder (unit 840, D1 option C).
 *
 * The unit-level test-LOC ladder bounds how much test code a unit may add
 * beside its production code, and reports the per-surface direction on demand.
 * The values are owner-set and fixed — no config key until a consumer exists:
 *
 *   ≤10%  the norm      a unit inside it is silent (no row, no finding)
 *   ≤15%  exceptional   over the norm, inside the exception
 *   ≤20%  justified     over the exception, inside the explicit justification
 *   > 20% over the ladder → a `fix-now` review finding, never a silent pass
 *
 * Two surfaces answer two different questions (S5a):
 *
 *   the per-unit verdict — `unitVerdict` over the unit's added lines: the
 *   ceiling check and the trend rule. A unit that *improves* its surface's
 *   ratio gets no row of its own; silence is the success state.
 *   the trend table — `trendRows` over a tree's line counts, one row per
 *   residency class the tree actually holds (the tree's own surfaces — no new
 *   vocabulary).
 *
 * The scope rule keeps the honest conflict settled (S6): the ladder measures
 * feature-delivery diffs (product code under `packages/*​/src` and the tests
 * beside it); the structural/gate scripts keep the sibling-suite law as their
 * dated exception, because they are the mechanism that enforces the ladder
 * itself. Neither IR4 nor the pairing law is amended.
 *
 * Usage
 *   runner test-budget [--base <rev>] [--paths <p>…] [--json]
 *   runner test-budget --trend [--paths <p>…] [--json]
 *
 * The per-unit verdict's file set reuses test-impact's derivation (`--base`
 * scopes the diff; `--paths` scopes named files). Progress goes to stderr
 * through the feedback channel; the machine receipt is stdout. Read-only.
 * Exit: 0 a verdict was printed · 1 a refusal (fail closed, never wide).
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

import {
  COVERAGE_EXEMPTION_GROUNDS,
  COVERAGE_VERDICT_FIELDS,
} from "@gtrabanco/agentic-workflow-schema";

import { createFeedback } from "../feedback/index.ts";
import { classifyPath } from "../test-impact/index.ts";

/** The coverage-floor clamp's two owner-set bounds (issue #1040 S1): the line
 *  floor is the refusal threshold, the ideal the target a surface aims at.
 *  Values are fixed, never a config key until a consumer needs one. */
export const COVERAGE_FLOOR = 80;
export const COVERAGE_IDEAL = 90;

/** The exemption vocabulary is the schema package's published closed set —
 *  the one home every consumer imports (IR1). */
export { COVERAGE_EXEMPTION_GROUNDS, COVERAGE_VERDICT_FIELDS };

/** The ladder's three owner-set ceilings, in order. Published, frozen, fixed. */
export const LADDER_CEILINGS: readonly number[] = Object.freeze([10, 15, 20]);

/** The residency classes a surface key is derived from — the tree's own two. */
export const RESIDENCY_CLASSES: readonly string[] = Object.freeze(["packages", "scripts", "tests"]);

/** A path whose change counts as added production/test LOC under the ladder. */
const PRODUCTION = "production";
const TEST = "test";
const GATE_SCRIPT = "gate-script";
const INERT = "inert";

const TEST_FILE = /\.(test|spec)\.[A-Za-z0-9]+$/u;

/** The directory a test suite's surface key lives under, or `null`. */
const PACKAGE_TEST_DIR = /^(packages\/[^/]+)\/test\//u;
const PACKAGE_SOURCE_DIR = /^(packages\/[^/]+)\/src\//u;

const normalize = (value: string): string => String(value).replace(/\\/g, "/").replace(/^\.\//u, "");

/**
 * The scope rule: what a change path counts as under the ladder (S6).
 *
 * `production` — product code under `packages/<pkg>/src/` (or a package's
 *                shipped `bin/`): the denominator.
 * `test`       — a suite under `packages/<pkg>/test/` (or a `*.test.*` /
 *                `*.spec.*` file beside product code): the numerator.
 * `gate-script`— anything under `scripts/`: exempt — the sibling-suite law
 *                keeps the structural/gate scripts (the dated exception).
 * `inert`      — prose, assets and everything else the ladder never measures.
 */
export type ChangeKind = "production" | "test" | "gate-script" | "inert";

export function classifyChangePath(relativePath: string): ChangeKind {
  const candidate = normalize(relativePath);
  if (candidate.startsWith("scripts/")) return GATE_SCRIPT;
  if (candidate.startsWith("tests/")) return GATE_SCRIPT;
  if (!candidate.startsWith("packages/")) {
    return TEST_FILE.test(candidate) ? TEST : classifyPath(candidate) === "inert" ? INERT : INERT;
  }
  if (TEST_FILE.test(candidate)) return TEST;
  if (PACKAGE_SOURCE_DIR.test(candidate) || /^packages\/[^/]+\/bin\//u.test(candidate)) return PRODUCTION;
  return INERT;
}

/**
 * The surface key a path belongs to, or `null` for a path no residency class
 * holds. A package's tests and sources share the package's surface key; a
 * `scripts/` file shares the scripts surface; a package's `test/` directory
 * names its own key when asked directly (the tree's own vocabulary).
 */
export function surfaceOfPath(relativePath: string): string | null {
  const candidate = normalize(relativePath);
  const testDir = PACKAGE_TEST_DIR.exec(candidate);
  if (testDir) return `${testDir[1]}/test`;
  const source = PACKAGE_SOURCE_DIR.exec(candidate);
  if (source) return source[1];
  if (/^packages\/[^/]+\/bin\//u.test(candidate)) return /^(packages\/[^/]+)\//u.exec(candidate)![1];
  if (candidate.startsWith("scripts/")) return "scripts";
  if (candidate.startsWith("tests/")) return "tests";
  if (TEST_FILE.test(candidate)) return path.posix.dirname(candidate);
  return null;
}

/** The surface a package's own sources and tests share (the trend's row key). */
const packageSurface = (candidate: string): string | null => {
  const source = PACKAGE_SOURCE_DIR.exec(candidate);
  if (source) return source[1];
  const testDir = PACKAGE_TEST_DIR.exec(candidate);
  if (testDir) return testDir[1];
  const bin = /^(packages\/[^/]+)\/bin\//u.exec(candidate);
  if (bin) return bin[1];
  if (candidate.startsWith("scripts/")) return "scripts";
  if (candidate.startsWith("tests/")) return "tests";
  return null;
};

/** The per-unit verdict's answer: the ratio, the ceiling and any finding. */
export interface UnitVerdict {
  verdict: string;
  ratio: number | null;
  ceiling: number | null;
  addedProduction: number;
  addedTest: number;
  finding: { class: string; axis: string; severity: string; ratio: number; ceiling: number; message: string } | null;
  reason: string;
}

/** One trend row: a surface's line counts and its worsening trend entries. */
export interface TrendRow {
  surface: string;
  production: number | null;
  test: number;
  ratio: number | null;
  trendRows: { before: number; after: number }[];
}

/** The ceiling a ratio sits under, or the highest declared one when past it. */
function ceilingFor(ratioPercent: number): number {
  for (const ceiling of LADDER_CEILINGS) {
    if (ratioPercent <= ceiling) return ceiling;
  }
  return LADDER_CEILINGS[LADDER_CEILINGS.length - 1];
}

const percent = (ratio: number): number => Number((ratio * 100).toFixed(4));
const fmtPercent = (ratio: number): string => `${percent(ratio).toFixed(2)}%`;

/**
 * The per-unit verdict over a unit's change rows (`{ path, added, deleted }`):
 * added test LOC as a share of added production LOC, the ceiling it sits under
 * and the finding when it is over the ladder.
 */
export function unitVerdict(changes: readonly { path: string; added?: number; deleted?: number }[] | null | undefined): UnitVerdict {
  let addedProduction = 0;
  let addedTest = 0;
  for (const change of changes ?? []) {
    const kind = classifyChangePath(change.path);
    if (kind === PRODUCTION) addedProduction += Math.max(0, Number(change.added) || 0);
    if (kind === TEST) addedTest += Math.max(0, Number(change.added) || 0);
  }
  const ratio = addedProduction > 0 ? addedTest / addedProduction : null;
  if (addedProduction === 0 || ratio === null) {
    return {
      verdict: "silent",
      ratio: null,
      ceiling: null,
      addedProduction,
      addedTest,
      finding: null,
      reason: addedProduction === 0 ? "no added production LOC in the unit's diff — the ladder does not apply" : "no added test LOC",
    };
  }
  const ratioPercent = percent(ratio);
  const ceiling = ceilingFor(ratioPercent);
  if (ratioPercent <= LADDER_CEILINGS[0]) {
    return { verdict: "silent", ratio, ceiling, addedProduction, addedTest, finding: null, reason: "inside the norm ceiling" };
  }
  const over = ratioPercent > LADDER_CEILINGS[LADDER_CEILINGS.length - 1];
  const finding = over
    ? {
        class: "fix-now",
        axis: "test-budget",
        severity: "medium",
        ratio,
        ceiling,
        message: `added test LOC is ${fmtPercent(ratio)} of added production LOC — over the ladder's ${ceiling}% ceiling; the unit must justify it or shrink its test surface`,
      }
    : null;
  return {
    verdict: "over",
    ratio,
    ceiling,
    addedProduction,
    addedTest,
    finding,
    reason: over ? "over the ladder's highest ceiling" : `over the norm ceiling, inside the ${ceiling}% exceptional ceiling`,
  };
}

/**
 * The trend table: one row per surface the tree holds, sorted by surface. A
 * row's `trendRows` list carries one entry per surface whose ratio worsened
 * against the baseline a caller hands in — a unit that improves fires no row
 * (silence is the success state, S5a).
 */
export function trendRows(tree: Record<string, number>, baseline: Record<string, { baselineTestLines?: number }> = {}): TrendRow[] {
  const totals = new Map<string, { production: number; test: number; holdsProduction: boolean }>();
  for (const [relativePath, lines] of Object.entries(tree)) {
    const candidate = normalize(relativePath);
    const surface = packageSurface(candidate);
    if (!surface) continue;
    const entry = totals.get(surface) ?? { production: 0, test: 0, holdsProduction: false };
    const kind = classifyChangePath(candidate);
    if (kind === PRODUCTION) {
      entry.production += Number(lines) || 0;
      entry.holdsProduction = true;
    } else if (kind === TEST || kind === GATE_SCRIPT) {
      entry.test += Number(lines) || 0;
    }
    totals.set(surface, entry);
  }
  const rows: TrendRow[] = [];
  for (const [surface, entry] of totals) {
    const ratio = entry.holdsProduction && entry.production > 0 ? entry.test / entry.production : null;
    const previous = baseline?.[surface];
    const trendRowsForSurface = [];
    if (ratio !== null && previous && Number.isFinite(previous.baselineTestLines) && entry.production > 0) {
      const before = Number(previous.baselineTestLines) / entry.production;
      if (ratio > before) trendRowsForSurface.push({ before, after: ratio });
    }
    rows.push({
      surface,
      production: entry.holdsProduction ? entry.production : null,
      test: entry.test,
      ratio: ratio === null ? null : Number(ratio.toFixed(4)),
      trendRows: trendRowsForSurface,
    });
  }
  return rows.sort((left, right) => left.surface.localeCompare(right.surface));
}

/** The fixed `TEST BUDGET —` verdict block (stdout's machine receipt). */
export function formatVerdict(verdict: UnitVerdict): string {
  const ratio = verdict.ratio === null ? "—" : fmtPercent(verdict.ratio);
  const ceiling = verdict.ceiling === null ? "—" : `${verdict.ceiling}%`;
  const lines = [
    `TEST BUDGET — ${verdict.verdict}`,
    `ratio: ${ratio}`,
    `ceiling: ${ceiling}`,
    `added production: ${verdict.addedProduction} line(s)`,
    `added test: ${verdict.addedTest} line(s)`,
    `finding: ${verdict.finding ? `fix-now — ${verdict.finding.message}` : "none"}`,
    `reason: ${verdict.reason ?? "—"}`,
  ];
  return `${lines.join("\n")}\n`;
}

/** One line-coverage record read from an lcov stream (file, executable lines,
 *  hit lines). `file` keeps the record's own path — the caller attributes it. */
export interface LcovRecord {
  file: string;
  lines: number;
  covered: number;
}

/** One surface's coverage verdict (`coverage-diet@1`, AC1): the field names
 *  are the schema package's published `COVERAGE_VERDICT_FIELDS`.
 *  `state` is `under-floor` (< 80%), `ok` (< 90%) or `ideal` (≥ 90%). */
export interface CoverageRow {
  surface: string;
  lines: number;
  floor: number;
  ideal: number;
  state: string;
  exemption: string | null;
}

/**
 * Read an lcov stream into one record per source file. `DA:<line>,<hits>` rows
 * carry the executable lines; a record's denominator is its DA count and its
 * numerator is the DA rows with a non-zero hit count. Malformed rows are
 * skipped, never guessed — an unreadable record is indistinguishable from an
 * absent one at this layer, so the caller refuses on the empty result.
 */
export function parseLcov(text: string): LcovRecord[] {
  const records: LcovRecord[] = [];
  let file: string | null = null;
  let lines = 0;
  let covered = 0;
  for (const raw of String(text).split("\n")) {
    const line = raw.trim();
    if (line.startsWith("SF:")) {
      file = line.slice(3).trim();
      lines = 0;
      covered = 0;
      continue;
    }
    if (line === "end_of_record") {
      if (file !== null) records.push({ file, lines, covered });
      file = null;
      lines = 0;
      covered = 0;
      continue;
    }
    if (file === null || !line.startsWith("DA:")) continue;
    const parts = line.slice(3).split(",");
    if (parts.length < 2) continue;
    lines += 1;
    if (Number(parts[1]) > 0) covered += 1;
  }
  if (file !== null) records.push({ file, lines, covered });
  return records;
}

/** The built twin of a source module: a generated artifact lives under a
 *  package's `dist/` (never a surface of its own), and the emitted `dist/`
 *  path mirrors the `src/` layout (`dist/foo.js` ⇄ `src/foo.ts`; `.mjs` /
 *  `.cjs` are the same mapping). The charter's rule is "measurement excludes
 *  only generated `dist/`" — never "measure nothing for a package whose suite
 *  executes the build": a `dist/` record is folded back onto the source
 *  module it was compiled from, and is generated code only when no such
 *  source module exists. */
const SOURCE_EXTENSIONS = [".ts", ".tsx", ".mts", ".js", ".mjs", ".cjs"];

/** Resolve the `src/` module a built record came from, or `null` when the
 *  record is generated code with no source behind it. */
function sourceOfBuiltRecord(root: string, relative: string): string | null {
  const built = /^(packages\/[^/]+)\/dist\/(.+)$/u.exec(relative);
  if (!built) return null;
  const [, surface, emitted] = built;
  const stem = emitted.replace(/\.(?:js|mjs|cjs)$/u, "");
  for (const extension of SOURCE_EXTENSIONS) {
    const candidate = `${surface}/src/${stem}${extension}`;
    try {
      if (fs.statSync(path.join(root, candidate)).isFile()) return candidate;
    } catch {
      continue;
    }
  }
  return null;
}

/** Whether a normalized path scopes a `--paths` filter. A scope names a
 *  surface (`packages/<pkg>`, a directory) or a file inside it; either way the
 *  surface the path belongs to is what the filter selects — a scope never
 *  narrows a surface's measurement to a subset of its lines. */
const scopeMatches = (relative: string, surface: string, scopes: readonly string[]): boolean =>
  scopes.length === 0 ||
  scopes.some((scope) => relative === scope || relative.startsWith(`${scope}/`) || surface === scope || surface.startsWith(`${scope}/`));

/**
 * Attribute line coverage per package surface. Each record's `file` is resolved
 * against the `cwd` the measurement ran in, then reduced to the surface key its
 * `packages/<pkg>/src/` path names. A built `dist/` record folds back onto the
 * source module it was compiled from — a package whose suite executes its build
 * is measured like any other, and only a `dist/` record with no source module
 * behind it (generated data, an embedded copy) contributes to no row. A record
 * outside a package source contributes to no row; a record outside the `scopes`
 * filter contributes to no row. A surface whose recorded lines are zero is
 * unmeasurable and produces no row (the caller refuses by name).
 */
export function coverageRows(
  records: readonly LcovRecord[],
  { root, cwd, scopes = [] }: { root: string; cwd: string; scopes?: readonly string[] },
): CoverageRow[] {
  const totals = new Map<string, { lines: number; covered: number }>();
  for (const record of records) {
    const absolute = path.posix.resolve(cwd, record.file);
    const relative = normalize(path.posix.relative(root, absolute));
    const source = /^(packages\/[^/]+)\/dist\//u.test(relative)
      ? sourceOfBuiltRecord(root, relative)
      : relative;
    if (source === null || !PACKAGE_SOURCE_DIR.test(source)) continue;
    const surface = packageSurface(source);
    if (surface === null) continue;
    if (!scopeMatches(relative, surface, scopes) && !scopeMatches(source, surface, scopes)) continue;
    const entry = totals.get(surface) ?? { lines: 0, covered: 0 };
    entry.lines += record.lines;
    entry.covered += record.covered;
    totals.set(surface, entry);
  }
  const rows: CoverageRow[] = [];
  for (const [surface, entry] of totals) {
    if (entry.lines === 0) continue;
    const percent = Number(((entry.covered / entry.lines) * 100).toFixed(2));
    const state = percent < COVERAGE_FLOOR ? "under-floor" : percent >= COVERAGE_IDEAL ? "ideal" : "ok";
    rows.push({ surface, lines: percent, floor: COVERAGE_FLOOR, ideal: COVERAGE_IDEAL, state, exemption: null });
  }
  return rows.sort((left, right) => left.surface.localeCompare(right.surface));
}

/* ─────────────────── the exemption carrier + its refusals ──────────────── */

/** The exemption file a surface lodges beside its sources (D6):
 *  `packages/<pkg>/coverage-exemptions.json`. */
const EXEMPTION_FILE = "coverage-exemptions.json";

/** A `GATE REJECTION — <type>` refusal, fail-closed. `type` is one of the
 *  `GATE_REJECTION_TYPES` the schema package publishes. */
export interface CoverageRejection {
  type: string;
  surface: string | null;
  reason: string;
  route: string;
}

/** The grounded-exemption row the receipt carries for a surface. */
export interface CarriedExemption {
  surface: string;
  ground: string;
  citation: string;
  at: string;
  grounded: boolean;
  evidence: string;
}

/** The exemption-validation answer: the carried exemptions and the first
 *  fail-closed refusal (null when the measure is grounded or above floor). */
export interface ExemptionVerdict {
  exemptions: CarriedExemption[];
  refusal: CoverageRejection | null;
}

/** One line-range citation (`path:from[-to]`) resolved against the tree,
 *  `false` when the path is not a file or the lines run past its end. */
function resolveCitation(root: string, citation: string): boolean {
  const match = /^(.+?):(\d+)(?:-(\d+))?$/u.exec(citation.trim());
  if (!match) return false;
  const [, filePath, fromText, toText] = match;
  const absolute = path.join(root, normalize(filePath));
  let lines: number;
  try {
    const stat = fs.statSync(absolute);
    if (!stat.isFile()) return false;
    lines = fs.readFileSync(absolute, "utf8").split("\n").length;
  } catch {
    return false;
  }
  const from = Number.parseInt(fromText, 10);
  const to = toText === undefined ? from : Number.parseInt(toText, 10);
  return from >= 1 && to >= from && to <= lines;
}

/** The exemption carrier a package lodges beside its `src/`, read from the
 *  tree; an unreadable or malformed carrier answers an empty list (never a
 *  silent ground). */
function readCarrier(root: string, surface: string): unknown[] {
  const absolute = path.join(root, surface, EXEMPTION_FILE);
  try {
    const parsed = JSON.parse(fs.readFileSync(absolute, "utf8")) as { exemptions?: unknown };
    return Array.isArray(parsed?.exemptions) ? parsed.exemptions : [];
  } catch {
    return [];
  }
}

/** The ground vocabulary the exemption cites must be one the schema package
 *  publishes — never a local copy (IR1). */
const GROUND_SET: ReadonlySet<string> = new Set(COVERAGE_EXEMPTION_GROUNDS);

/**
 * Validate every under-floor surface's exemption against the tree at receipt
 * time (S2, D6). A surface under the 80% line floor with no grounded exemption
 * refuses `coverage-under-floor`; an exemption whose ground is outside the
 * closed vocabulary, whose evidence is empty, or whose citation does not
 * resolve refuses `exemption-ungrounded`. Fail-closed: the first refusal wins,
 * never a silent pass. A surface at or above the floor needs no exemption.
 */
export function validateCoverageExemptions(
  records: readonly LcovRecord[],
  { root, cwd, scopes = [] }: { root: string; cwd: string; scopes?: readonly string[] },
): ExemptionVerdict {
  const rows = coverageRows(records, { root, cwd, scopes });
  const exemptions: CarriedExemption[] = [];
  for (const row of rows) {
    if (row.state !== "under-floor") continue;
    const carriers = readCarrier(root, row.surface);
    const claimed = carriers.find((entry) => (entry as { surface?: string } | null)?.surface === row.surface) as
      | { ground?: unknown; citation?: unknown; evidence?: unknown }
      | undefined;
    if (!claimed) {
      return {
        exemptions,
        refusal: {
          type: "coverage-under-floor",
          surface: row.surface,
          reason: `${row.surface} measures ${row.lines}% lines, under the ${COVERAGE_FLOOR}% floor, with no grounded exemption`,
          route: `add the missing tests, or lodge a grounded exemption in ${row.surface}/${EXEMPTION_FILE}`,
        },
      };
    }
    const ground = typeof claimed.ground === "string" ? claimed.ground : "";
    const citation = typeof claimed.citation === "string" ? claimed.citation : "";
    const evidence = typeof claimed.evidence === "string" ? claimed.evidence.trim() : "";
    if (!GROUND_SET.has(ground)) {
      return {
        exemptions,
        refusal: {
          type: "exemption-ungrounded",
          surface: row.surface,
          reason: `the exemption cites ground \`${ground || "(none)"}\`, which is not in COVERAGE_EXEMPTION_GROUNDS`,
          route: "fix the citation or delete the exemption",
        },
      };
    }
    if (evidence === "") {
      return {
        exemptions,
        refusal: {
          type: "exemption-ungrounded",
          surface: row.surface,
          reason: `the exemption for ${row.surface} cites no evidence — no coverage-coupon pass`,
          route: "fix the citation or delete the exemption",
        },
      };
    }
    if (citation === "" || !resolveCitation(root, citation)) {
      return {
        exemptions,
        refusal: {
          type: "exemption-ungrounded",
          surface: row.surface,
          reason: citation === ""
            ? `the exemption for ${row.surface} cites no lines — no coverage-coupon pass`
            : `the exemption's citation \`${citation}\` does not resolve against the tree`,
          route: "fix the citation or delete the exemption",
        },
      };
    }
    exemptions.push({ surface: row.surface, ground, citation, at: `${row.surface}/${EXEMPTION_FILE}`, grounded: true, evidence });
  }
  return { exemptions, refusal: null };
}

/* ────────────── the composite receipt + `--check` (D7) ─────────────────── */

/** The diet clamp's verdict on one receipt: whether the coverage clamps were
 *  violated, the first fail-closed refusal when they were, and the grounded
 *  exemptions carried on top of it. */
export interface DietVerdict {
  violated: boolean;
  refusal: CoverageRejection | null;
  exemptions: CarriedExemption[];
}

/** One receipt carrying both clamps' verdicts (S3, AC1): the ratio ladder's
 *  per-unit verdict and the coverage diet's per-surface rows, under the
 *  receipt's one published contract id (`test-budget@1`, D7 — the fields grow
 *  additively, there is no second contract to keep alive). */
export interface TestBudgetReceipt {
  contract: "test-budget@1";
  verdict: UnitVerdict;
  coverage: CoverageRow[];
  diet: DietVerdict;
}

/** Compose one receipt from one change set and one lcov measurement (S3, D7):
 *  the ratio verdict over the changes, the per-surface coverage rows, and the
 *  diet verdict — violated when a surface sits under the 80% floor with no
 *  grounded exemption. An unmeasurable surface never silently passes. */
export function composeReceipt(
  changes: readonly { path: string; added?: number; deleted?: number }[] | null | undefined,
  records: readonly LcovRecord[],
  { root, cwd, scopes = [] }: { root: string; cwd: string; scopes?: readonly string[] },
): TestBudgetReceipt {
  const rows = coverageRows(records, { root, cwd, scopes });
  const exemptions = validateCoverageExemptions(records, { root, cwd, scopes });
  const carried = new Map(exemptions.exemptions.map((entry) => [entry.surface, entry]));
  const coverage = rows.map((row) => {
    const carriedRow = carried.get(row.surface);
    return carriedRow ? { ...row, exemption: carriedRow.ground } : row;
  });
  return {
    contract: "test-budget@1",
    verdict: unitVerdict(changes),
    coverage,
    diet: { violated: exemptions.refusal !== null, refusal: exemptions.refusal, exemptions: exemptions.exemptions },
  };
}

/** The exit code a composed receipt owes its caller: `--check` refuses
 *  fail-closed — 1 whenever the coverage diet was violated, 0 otherwise. */
export function checkExit(receipt: TestBudgetReceipt): 0 | 1 {
  return receipt.diet.violated ? 1 : 0;
}

/** The fixed `TEST BUDGET COVERAGE —` block `--check` prints: one row per
 *  measured surface naming its line %, its floor and its state. */
export function formatCoverageCheck(rows: readonly CoverageRow[], citations: readonly BaselineCitation[] = [], scope: string | null = null): string {
  const lines = [`TEST BUDGET COVERAGE — ${rows.length} surface(s)`];
  if (scope !== null) lines.push(`scope ${scope}`);
  for (const row of rows) {
    const exemption = row.exemption === null ? "" : `  exemption ${row.exemption}`;
    lines.push(`${row.surface}  lines ${row.lines.toFixed(2)}%  floor ${row.floor}%  state ${row.state}${exemption}`);
  }
  for (const citation of citations) {
    lines.push(`cited: ${citation.surface}  lines ${citation.lines.toFixed(2)}%  state ${citation.state}`);
  }
  return `${lines.join("\n")}\n`;
}

/** The fixed `GATE REJECTION — <type>` trace a refusal prints (the
 *  `coverage-diet@1` grammar in TESTS.md owns the shape). */
export function formatRejection(rejection: CoverageRejection): string {
  const lines = [
    `GATE REJECTION — ${rejection.type}`,
    `Reason: ${rejection.reason}`,
    `Return route: ${rejection.route}`,
  ];
  return `${lines.join("\n")}\n`;
}

/** The fixed `TEST BUDGET TREND —` trend block (stdout's machine receipt). */
export function formatTrend(rows: readonly TrendRow[]): string {
  const lines = [`TEST BUDGET TREND — ${rows.length} surface(s)`];
  for (const row of rows) {
    const production = row.production === null ? "—" : String(row.production);
    const ratio = row.ratio === null ? "—" : fmtPercent(row.ratio);
    lines.push(`${row.surface}  production ${production}  test ${row.test}  ratio ${ratio}`);
    for (const trend of row.trendRows) {
      lines.push(`  trend: ${fmtPercent(trend.before)} → ${fmtPercent(trend.after)} (worsened)`);
    }
  }
  return `${lines.join("\n")}\n`;
}

/* ─────────────── the scope resolver: the measurement follows the diff (S1–S3) ─────────────── */

/** The coverage scope decision: `one-surface` measures exactly the surfaces the
 *  diff names (`measured`), and the rest are cited from the baseline record;
 *  `full-tree` measures every host surface — the fail-closed fallback a
 *  multi-surface or prose-only diff answers. */
export interface CoverageScope {
  mode: "one-surface" | "full-tree";
  surfaces: string[];
  measured: string[];
}

/** One untouched surface's baseline citation (`coverage-baseline.json` row). */
export interface BaselineCitation {
  surface: string;
  lines: number;
  state: string;
}

/**
 * The scope decision over a diff's changed paths (S1, S2): the surfaces the
 * paths resolve to (a package's `src/`, `test/` and `bin/` share ONE surface
 * key; `scripts/` and `tests/` name no coverage surface the clamp measures).
 * Exactly one package surface → `one-surface`, measuring that surface; any
 * other answer — several surfaces, no surface, or a path outside the package
 * surfaces — falls back to `full-tree`, fail-closed, never a silent shrink.
 */
export function resolveCoverageScope(paths: readonly string[]): CoverageScope {
  const surfaces = new Set<string>();
  let unnamed = false;
  for (const entry of paths ?? []) {
    const candidate = normalize(entry);
    const source = PACKAGE_SOURCE_DIR.exec(candidate);
    const testDir = PACKAGE_TEST_DIR.exec(candidate);
    const bin = /^(packages\/[^/]+)\/bin\//u.exec(candidate);
    const bare = /^(packages\/[^/]+)\/?$/u.exec(candidate);
    const surface = source ? source[1] : testDir ? testDir[1] : bin ? bin[1] : bare ? bare[1] : null;
    if (surface !== null) {
      surfaces.add(surface);
      continue;
    }
    if (candidate.startsWith("scripts/") || candidate.startsWith("tests/")) unnamed = true;
  }
  const resolved = [...surfaces].sort();
  const mode = resolved.length === 1 && !unnamed ? "one-surface" : "full-tree";
  return { mode, surfaces: resolved, measured: mode === "one-surface" ? resolved : [] };
}

/**
 * Cite the untouched surfaces from a `coverage-baseline.json` record (S1, S2):
 * every package row the measured set does not name, as `{ surface, lines,
 * state }`. The measured surfaces are never cited back to themselves. A
 * baseline that cannot cite a row (`packages` absent or unreadable) throws —
 * fail-closed: a missing citation refuses, never shrinks silently.
 */
export function baselineCitations(baseline: unknown, measured: readonly string[] = []): BaselineCitation[] {
  const packages = (baseline as { packages?: Record<string, unknown> } | null)?.packages;
  if (!packages || typeof packages !== "object") {
    throw new Error("the coverage baseline record carries no packages row set — the untouched surfaces cannot be cited");
  }
  const measuredSet = new Set(measured.map(normalize));
  const citations: BaselineCitation[] = [];
  for (const [surface, raw] of Object.entries(packages)) {
    if (measuredSet.has(normalize(surface))) continue;
    const row = (raw ?? {}) as { lines?: unknown; state?: unknown };
    const lines = Number(row.lines);
    if (!Number.isFinite(lines) || typeof row.state !== "string") {
      throw new Error(`the coverage baseline row for ${surface} cannot be cited — its lines/state are unreadable`);
    }
    citations.push({ surface, lines, state: row.state });
  }
  if (citations.length === 0) {
    throw new Error("the coverage baseline cites no untouched surface — a narrowed measurement must cite the surfaces it did not measure");
  }
  return citations.sort((left, right) => left.surface.localeCompare(right.surface));
}

/* ─────────────────────────────── the command ───────────────────────────── */

const USAGE = `usage: runner test-budget [--base <rev>] [--paths <p>…] [--json]
       runner test-budget --trend [--paths <p>…] [--json]
       runner test-budget --check --coverage <lcov> [--base <rev>] [--paths <p>…] [--baseline <record>] [--json]

Prints the test-economy ladder's verdict: the unit's added test LOC as a share
of its added production LOC (≤10% norm · ≤15% exceptional · ≤20% justified ·
over → a fix-now finding; under → silence). The structural/gate scripts under
scripts/ are exempt — the sibling-suite law keeps them.
--trend prints one row per surface the tree holds (the residency classes).
--check composes one receipt carrying the ratio verdict and the per-surface
coverage diet (80% line floor · 90% ideal over real src/, generated dist/
excluded) and exits 1 when a surface sits under the floor with no grounded
exemption. Fail closed: no path in scope, a bare --base, or a missing input
exits 1.
`;

function refuse(reason: string): 1 {
  process.stderr.write(`TEST BUDGET — error\n${reason}\n`);
  return 1;
}

interface BudgetOptions {
  base: string | null;
  paths: string[];
  trend: boolean;
  check: boolean;
  coverage: string | null;
  cwd: string | null;
  baseline: string | null;
  json: boolean;
  help: boolean;
  error?: string;
}

const defaults = (overrides: Partial<BudgetOptions> = {}): BudgetOptions => ({
  base: null,
  paths: [],
  trend: false,
  check: false,
  coverage: null,
  cwd: null,
  baseline: null,
  json: false,
  help: false,
  ...overrides,
});
function parseArgs(argv: readonly string[]): BudgetOptions {
  const options = defaults();
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--help" || argument === "-h") {
      options.help = true;
      continue;
    }
    if (argument === "--trend") {
      options.trend = true;
      continue;
    }
    if (argument === "--check") {
      options.check = true;
      continue;
    }
    if (argument === "--coverage") {
      const value = argv[index + 1];
      if (!value || value.startsWith("-")) return defaults({ error: "--coverage requires an lcov path" });
      options.coverage = value;
      index += 1;
      continue;
    }
    if (argument === "--cwd") {
      const value = argv[index + 1];
      if (!value || value.startsWith("-")) return defaults({ error: "--cwd requires a directory" });
      options.cwd = value;
      index += 1;
      continue;
    }
    if (argument === "--json") {
      options.json = true;
      continue;
    }
    if (argument === "--baseline") {
      const value = argv[index + 1];
      if (!value || value.startsWith("-")) return defaults({ error: "--baseline requires a baseline record path" });
      options.baseline = value;
      index += 1;
      continue;
    }
    if (argument === "--base") {
      const value = argv[index + 1];
      if (!value || value.startsWith("-")) return defaults({ error: "--base requires a revision" });
      options.base = value;
      index += 1;
      continue;
    }
    if (argument === "--paths") {
      let consumed = 0;
      for (let next = index + 1; next < argv.length && !argv[next].startsWith("-"); next += 1) {
        options.paths.push(...argv[next].split(",").map((entry) => entry.trim()).filter(Boolean));
        consumed += 1;
      }
      if (consumed === 0) return defaults({ error: "--paths requires at least one path" });
      index += consumed;
      continue;
    }
    if (argument.startsWith("-")) return defaults({ error: `unknown argument: ${argument}` });
    options.paths.push(...argument.split(",").map((entry) => entry.trim()).filter(Boolean));
  }
  return options;
}

/** `git diff --numstat` rows over the base, as `{ path, added, deleted }`. */
interface ChangeRow { path: string; added: number; deleted: number }

function numstatChanges(root: string, base: string, filter: readonly string[] | null): ChangeRow[] | null {
  const result = spawnSync("git", ["-C", root, "diff", "--numstat", "--no-color", base], {
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });
  if (result.error || result.status !== 0) return null;
  const rows: ChangeRow[] = [];
  for (const line of result.stdout.split("\n")) {
    if (!line.trim()) continue;
    const parts = line.split("\t");
    if (parts.length < 3) continue;
    const added = Number.parseInt(parts[0], 10);
    const deleted = Number.parseInt(parts[1], 10);
    const candidate = normalize(parts[2]);
    if (filter && filter.length > 0 && !filter.includes(candidate)) continue;
    rows.push({ path: candidate, added: Number.isFinite(added) ? added : 0, deleted: Number.isFinite(deleted) ? deleted : 0 });
  }
  return rows;
}

/** Every line count under `root` for the trend: a path → its line count. */
function countLines(root: string, filter: readonly string[]): Record<string, number> {
  const found: [string, number][] = [];
  const walk = (directory: string): void => {
    let entries;
    try {
      entries = fs.readdirSync(directory, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.name === ".git" || entry.name === "node_modules" || entry.name === "dist" || entry.name === ".serena") continue;
      const absolute = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        walk(absolute);
        continue;
      }
      if (!entry.isFile()) continue;
      const relative = normalize(path.relative(root, absolute));
      const kind = classifyChangePath(relative);
      if (kind === INERT) continue;
      if (filter && filter.length > 0 && !filter.some((entry2) => relative === entry2 || relative.startsWith(`${entry2}/`))) continue;
      try {
        const text = fs.readFileSync(absolute, "utf8");
        found.push([relative, text.length === 0 ? 0 : text.split("\n").length]);
      } catch {
        continue;
      }
    }
  };
  walk(root);
  return Object.fromEntries(found);
}

export function main(argv: string[] = process.argv.slice(2), context: { root?: string; feedback?: { stage: (label: string, fn: () => unknown) => unknown; done: (note: string) => void }; baseline?: Record<string, { baselineTestLines?: number }> } = {}): number {
  const options = parseArgs(argv);
  if (options.error) return refuse(options.error);
  if (options.help) {
    process.stdout.write(USAGE);
    return 0;
  }
  const root = path.resolve(context.root ?? process.cwd());
  const feedback = context.feedback ?? createFeedback({ subject: "agentic-workflow test-budget" });

  if (options.check) {
    if (!options.coverage) return refuse("--check requires --coverage <lcov>: the measurement it judges");
    let lcovText: string;
    try {
      lcovText = fs.readFileSync(path.resolve(root, options.coverage), "utf8");
    } catch {
      return refuse(`--coverage is not a readable lcov file: ${options.coverage}`);
    }
    let unreadable: string | null = null;
    const changes = options.base
      ? numstatChanges(root, options.base, options.paths.length > 0 ? options.paths.map(normalize) : null)
      : options.paths.map((entry) => {
          const candidate = normalize(entry);
          let added = 0;
          try {
            added = fs.readFileSync(path.join(root, candidate), "utf8").split("\n").length;
          } catch {
            unreadable = candidate;
            return null;
          }
          return { path: candidate, added, deleted: 0 };
        }).filter((row): row is ChangeRow => row !== null);
    if (changes === null) return refuse(`--base is not a revision this repository can diff: ${options.base}`);
    const records = feedback.stage("reading the lcov measurement", () => parseLcov(lcovText)) as LcovRecord[];
    const cwd = options.cwd === null ? process.cwd() : path.resolve(root, options.cwd);
    const scopes = options.paths.map(normalize);
    const receipt = feedback.stage("composing the receipt", () => composeReceipt(changes, records, { root, cwd, scopes })) as TestBudgetReceipt;
    // A scope that measures nothing claims nothing, and neither does an
    // unmeasured tree: an empty coverage measurement can never be read as a
    // clean pass, scoped or not.
    if (receipt.coverage.length === 0) {
      const where = scopes.length > 0 ? `under --paths ${scopes.join(" ")}` : "with no --paths scope";
      return refuse(`no measured surface ${where}: the lcov covers none — the clamp cannot judge what it did not measure`);
    }
    if (unreadable !== null) return refuse(`the --paths entry ${unreadable} is not a readable file: the ratio half cannot be judged on an unmeasured path`);
    // The scope decision (S1, S2): `--baseline <record>` names the record the
    // untouched surfaces are cited from; without it the scope stays `full-tree`
    // and no surface is cited (the unmodified full-tree measurement).
    let scope: CoverageScope = { mode: "full-tree", surfaces: [], measured: [] };
    let citations: BaselineCitation[] = [];
    if (options.baseline !== null) {
      const diffPaths = options.base ? (numstatChanges(root, options.base, null) ?? []).map((row) => row.path) : options.paths.map(normalize);
      scope = feedback.stage("resolving the coverage scope", () => resolveCoverageScope(diffPaths)) as CoverageScope;
      let baselineText: string;
      try {
        baselineText = fs.readFileSync(path.resolve(root, options.baseline), "utf8");
      } catch {
        return refuse(`--baseline is not a readable baseline record: ${options.baseline}`);
      }
      const measuredSurfaces = receipt.coverage.map((row) => row.surface);
      try {
        citations = scope.mode === "one-surface" ? baselineCitations(JSON.parse(baselineText) as unknown, measuredSurfaces) : [];
      } catch (error) {
        return refuse(error instanceof Error ? error.message : String(error));
      }
    }
    const exitCode = checkExit(receipt);
    if (options.json) {
      process.stdout.write(`${JSON.stringify({ ...receipt, scope: { mode: scope.mode, measured: scope.measured }, cited: citations }, null, 2)}\n`);
    } else {
      process.stdout.write(formatCoverageCheck(receipt.coverage, citations, options.baseline === null ? null : scope.mode));
      if (receipt.diet.refusal) process.stdout.write(formatRejection(receipt.diet.refusal));
    }
    feedback.done(receipt.diet.violated ? "violated" : "clean");
    return exitCode;
  }

  if (options.trend) {
    const tree = feedback.stage("counting lines per surface", () => countLines(root, options.paths.map(normalize))) as Record<string, number>;
    const rows = trendRows(tree, context.baseline ?? {});
    process.stdout.write(options.json ? `${JSON.stringify({ contract: "test-budget-trend@1", rows }, null, 2)}\n` : formatTrend(rows));
    feedback.done(`${rows.length} surface(s)`);
    return 0;
  }

  let changes;
  if (options.base) {
    const scoped = options.paths.length > 0 ? options.paths.map(normalize) : null;
    changes = numstatChanges(root, options.base, scoped);
    if (!changes) return refuse(`--base is not a revision this repository can diff: ${options.base}`);
  } else {
    if (options.paths.length === 0) return refuse("no path in scope: pass --paths <p>… or --base <rev>");
    changes = options.paths.map((entry) => {
      const candidate = normalize(entry);
      const absolute = path.join(root, candidate);
      let added = 0;
      try {
        added = fs.readFileSync(absolute, "utf8").split("\n").length;
      } catch {
        return null;
      }
      return { path: candidate, added, deleted: 0 };
    }).filter((row): row is ChangeRow => row !== null);
    if (changes.length === 0) return refuse("no path in scope: every --paths entry is unreadable");
  }

  feedback.stage("measuring the unit's diff", () => undefined);
  const verdict = unitVerdict(changes);
  process.stdout.write(options.json ? `${JSON.stringify({ contract: "test-budget@1", ...verdict }, null, 2)}\n` : formatVerdict(verdict));
  feedback.done(verdict.verdict);
  return 0;
}
