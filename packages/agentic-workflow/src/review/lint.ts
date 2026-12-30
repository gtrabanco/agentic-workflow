/**
 * review/lint.ts — the pre-review lint's class registry (unit 1162 S2, issue
 * #1162).
 *
 * The audit's third leak family: mechanical finding classes kept burning
 * human-priced review cycles. This module is the seam review reads first: a
 * closed registry, one first-class row per class, each hit routed to its own
 * row settlement (`REVIEW_LINT_ROUTES`) — the lint row or a report-note, never
 * a review cycle.
 *
 * `review-lint@1` is the printed block: the contract id, the verdict, the
 * findings, each naming its class, its row route and its subject.
 *
 * Exit: 0 clean · 1 at least one finding · 2 usage. Diagnostics go to stderr;
 * the machine receipt goes to stdout.
 */

import fs from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import process from "node:process";

/** The published contract id this lint answers. */
export const LINT_CONTRACT = "review-lint@1";

/** Where a mechanical hit settles. A hit never consumes a review cycle. */
export const REVIEW_LINT_ROUTES: readonly string[] = Object.freeze(["lint-row", "report-note"]);

/** One lint hit: the closed class id, the subject it names and its row route. */
export interface LintFinding {
  class: string;
  subject: string;
  detail: string;
  route: string;
  severity: string;
}

/** One mechanical class of the closed registry. */
export interface LintClass {
  id: string;
  /** Always one of `REVIEW_LINT_ROUTES`. */
  route: string;
  severity: string;
  description: string;
  /** True when the class can run from the workspace alone (no inputs handed in). */
  workspace: boolean;
}

/**
 * The closed class registry — the four mechanical classes the audit named.
 * Every class is one row; a future mechanical class joins here, and a review
 * cycle never re-derives the set.
 */
export const LINT_CLASSES: readonly LintClass[] = Object.freeze([
  {
    id: "es-mirror",
    route: "lint-row",
    severity: "low",
    description: "a committed `.es.md` translation sibling exists (IR9 — English-only, no translated sibling)",
    workspace: true,
  },
  {
    id: "fmt-drift",
    route: "report-note",
    severity: "low",
    description: "formatter drift: a JSON carrier is not canonical, or a markdown carrier carries trailing whitespace",
    workspace: true,
  },
  {
    id: "changeset-fragment",
    route: "lint-row",
    severity: "low",
    description: "a package change carries no changeset fragment, or the workspace carries more than one",
    workspace: true,
  },
  {
    id: "findings-dedupe",
    route: "report-note",
    severity: "low",
    description: "a candidate finding is already recorded in the unit's findings table (already persisted, never re-listed)",
    workspace: false,
  },
]);

/** What a lint run answers. */
export interface LintReport {
  contract: string;
  findings: LintFinding[];
  deduped: LintFinding[];
  classes: string[];
}

/** The candidate a caller asks to dedupe against a unit's findings table. */
export interface LintCandidate {
  class: string;
  subject: string;
  detail: string;
  route?: string;
  severity?: string;
}

export interface LintRepositoryOptions {
  /** The workspace the repo-shaped classes read (default: the working directory). */
  root: string;
  candidates?: LintCandidate[];
  /** The unit doc carrying the findings table to dedupe against. */
  findingsTable?: string;
  /** The rev the changeset class compares the workspace against (default: `origin/main`). */
  base?: string;
  /** The set of changed paths the changeset class reads (default: the git diff against `base`). */
  changedPaths?: string[];
}

const CARRIER_ROOTS = Object.freeze(["docs", "skills", "template"]);

function walk(dir: string): string[] {
  const out: string[] = [];
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name === ".git" || entry.name === "dist" || entry.name === ".serena") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function relativeAll(root: string): string[] {
  return walk(root).map((full) => path.relative(root, full).split(path.sep).join("/"));
}

/** es-mirror: a committed `.es.md` sibling never survives the tree (IR9). */
function esMirrorClass(root: string): LintFinding[] {
  const roots = CARRIER_ROOTS.map((r) => path.join(root, r)).filter((p) => fs.existsSync(p));
  return roots
    .flatMap((dir) => walk(dir))
    .filter((full) => full.endsWith(".es.md"))
    .map((full) => ({
      class: "es-mirror",
      subject: path.relative(root, full).split(path.sep).join("/"),
      detail: "committed translation sibling — English-only is permanent (IR9)",
      route: "lint-row",
      severity: "low",
    }));
}

/** fmt-drift: a canonical JSON carrier, and no trailing whitespace in markdown. */
function fmtDriftClass(root: string): LintFinding[] {
  const out: LintFinding[] = [];
  for (const rel of relativeAll(root)) {
    const full = path.join(root, rel);
    let body: string;
    try {
      body = fs.readFileSync(full, "utf8");
    } catch {
      continue;
    }
    if (rel.endsWith(".json")) {
      let canonical: string;
      try {
        canonical = JSON.stringify(JSON.parse(body), null, 2) + "\n";
      } catch {
        continue;
      }
      if (body !== canonical) {
        out.push({
          class: "fmt-drift",
          subject: rel,
          detail: "JSON carrier is not canonical (2-space indent, trailing newline)",
          route: "report-note",
          severity: "low",
        });
      }
      continue;
    }
    if (rel.endsWith(".md")) {
      const line = body.split("\n").findIndex((l) => /[ \t]+$/u.test(l));
      if (line !== -1) {
        out.push({
          class: "fmt-drift",
          subject: rel,
          detail: `trailing whitespace at line ${line + 1}`,
          route: "report-note",
          severity: "low",
        });
      }
    }
  }
  return out;
}

function gitChangedPaths(root: string, base: string): string[] {
  const result = spawnSync("git", ["-C", root, "diff", "--numstat", "--no-color", base], { encoding: "utf8" });
  if (result.error || result.status !== 0) return [];
  return result.stdout
    .split("\n")
    .filter(Boolean)
    .map((line) => line.split("\t")[2] ?? "")
    .filter(Boolean);
}

function changesetFragments(root: string): string[] {
  try {
    return fs.readdirSync(path.join(root, ".changeset")).filter((f) => f.endsWith(".md") && f !== "README.md");
  } catch {
    return [];
  }
}

/**
 * changeset-fragment: one fragment when a package changed, none when nothing
 * did. The changed set comes from the caller (`changedPaths`) or the git diff
 * against `base`; a workspace that is not a git checkout hands nothing to read
 * and never invents a finding.
 */
export function changesetFragmentClass(root: string, options: { base?: string; changedPaths?: string[] } = {}): LintFinding[] {
  const changed = options.changedPaths ?? gitChangedPaths(root, options.base ?? "origin/main");
  const packages = changed.filter((p) => p.startsWith("packages/"));
  const fragments = changesetFragments(root);
  if (packages.length > 0 && fragments.length === 0) {
    return [{
      class: "changeset-fragment",
      subject: ".changeset/",
      detail: "no changeset fragment for a changed package",
      route: "lint-row",
      severity: "low",
    }];
  }
  if (fragments.length > 1) {
    return [{
      class: "changeset-fragment",
      subject: ".changeset/",
      detail: `${fragments.length} changeset fragments for one workspace change`,
      route: "lint-row",
      severity: "low",
    }];
  }
  return [];
}

/** The keys a unit doc's findings table records — the `S# / file:line` cell's path token. */
function findingRowKeys(table: string): Set<string> {
  const keys = new Set<string>();
  let inTable = false;
  for (const line of table.split("\n")) {
    if (!line.startsWith("|")) {
      inTable = false;
      continue;
    }
    const cells = line.split("|").map((c) => c.trim());
    if (cells.length < 4) continue;
    if (cells[1] === "id") {
      inTable = true;
      continue;
    }
    if (!inTable || /^[-: ]+$/u.test(cells[1])) continue;
    const cell = cells[2] ?? "";
    const at = cell.match(/`([^`]+)`/u);
    keys.add((at ? at[1] : cell).trim());
  }
  return keys;
}

function findingsDedupeClass(
  candidates: LintCandidate[],
  tablePath: string | undefined,
  root: string,
): LintReport["deduped"] {
  if (!tablePath) return [];
  let table: string;
  try {
    table = fs.readFileSync(path.isAbsolute(tablePath) ? tablePath : path.join(root, tablePath), "utf8");
  } catch {
    return [];
  }
  const ledgered = findingRowKeys(table);
  return candidates
    .filter((c) => ledgered.has(c.subject))
    .map((c) => ({
      class: "findings-dedupe",
      subject: c.subject,
      detail: `already persisted in ${tablePath}`,
      route: "report-note",
      severity: c.severity ?? "low",
    }));
}

/** Run the repo-shaped classes over a workspace root (the workspace classes only). */
export function lintWorkspace(root: string, options: { changedPaths?: string[] } = {}): LintReport {
  const findings: LintFinding[] = [
    ...esMirrorClass(root),
    ...fmtDriftClass(root),
    ...(options.changedPaths ? changesetFragmentClass(root, { changedPaths: options.changedPaths }) : []),
  ];
  return {
    contract: LINT_CONTRACT,
    findings,
    deduped: [],
    classes: LINT_CLASSES.map((c) => c.id),
  };
}

/** Run every class the call can run: the workspace classes plus the caller's candidates deduped. */
export function lintRepository(options: LintRepositoryOptions): LintReport {
  const base = options.base ?? "origin/main";
  const findings: LintFinding[] = [
    ...lintWorkspace(options.root, { changedPaths: options.changedPaths }).findings,
    ...changesetFragmentClass(options.root, { base, changedPaths: options.changedPaths }),
  ];
  const deduped = findingsDedupeClass(options.candidates ?? [], options.findingsTable, options.root);
  const remaining = (options.candidates ?? [])
    .filter((c) => !deduped.some((d) => d.subject === c.subject))
    .map((c) => ({
      class: c.class,
      subject: c.subject,
      detail: c.detail,
      route: c.route ?? "report-note",
      severity: c.severity ?? "low",
    }));
  return {
    contract: LINT_CONTRACT,
    findings: [...findings, ...remaining, ...deduped],
    deduped,
    classes: LINT_CLASSES.map((c) => c.id),
  };
}

/** The printed receipt block a consumer reads. */
export function formatReviewLint(report: LintReport): string {
  const lines = [
    report.contract,
    `verdict: ${report.findings.length > 0 ? "findings" : "clean"}`,
    `findings: ${report.findings.length}`,
  ];
  for (const f of report.findings) {
    lines.push(`finding: ${f.class} · ${f.route} · ${f.subject} — ${f.detail}`);
  }
  return `${lines.join("\n")}\n`;
}

const USAGE =
  "usage: agentic-workflow review lint [--root <dir>] [--candidates <json>] [--findings-table <path>] [--base <rev>]\n\n"
  + "Prints the pre-review lint (review-lint@1): the closed class registry run over\n"
  + "the workspace, each hit routed to its own row settlement. Exit 0 clean, 1 at\n"
  + "least one finding, 2 usage.\n";

/** The `review lint` CLI (the dispatch table's `review` subcommand routes here). */
export function main(argv: readonly string[] = process.argv.slice(2), _options: Record<string, unknown> = {}): number {
  if (argv.includes("--help") || argv.includes("-h")) {
    process.stdout.write(USAGE);
    return 0;
  }
  const valueOf = (flag: string): string | undefined => {
    const at = argv.indexOf(flag);
    return at === -1 ? undefined : argv[at + 1];
  };
  const known = new Set(["--root", "--candidates", "--findings-table", "--base"]);
  const unknown = argv.find((arg, index) => {
    if (!arg.startsWith("-") || known.has(arg)) return false;
    return !(index > 0 && ["--root", "--candidates", "--findings-table", "--base"].includes(argv[index - 1]));
  });
  if (unknown) {
    process.stderr.write(`REVIEW LINT — error\nUnknown argument: ${unknown}\n${USAGE}`);
    return 2;
  }
  const root = valueOf("--root") ?? process.cwd();
  let candidates: LintCandidate[] = [];
  const candidatesFlag = valueOf("--candidates");
  if (candidatesFlag !== undefined) {
    try {
      candidates = JSON.parse(candidatesFlag) as LintCandidate[];
    } catch {
      process.stderr.write("REVIEW LINT — error\n--candidates must be a JSON array\n");
      return 2;
    }
  }
  const report = lintRepository({
    root,
    candidates,
    findingsTable: valueOf("--findings-table"),
    base: valueOf("--base"),
  });
  process.stdout.write(formatReviewLint(report));
  if (report.findings.length > 0) {
    for (const f of report.findings) {
      process.stderr.write(`REVIEW LINT — finding ${f.class} (${f.route}): ${f.subject}\n`);
    }
    return 1;
  }
  return 0;
}
