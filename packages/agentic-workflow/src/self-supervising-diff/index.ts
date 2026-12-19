/**
 * self-supervising-diff — the judge-immunity detector (issue #812 S2, owner
 * decision D7b).
 *
 * The invariant: the rules, vocabularies and scripts that *judge* a change must
 * be read from a revision the change cannot modify — a change arriving for
 * review cannot move the yardsticks that review applies to it. Advisory prose
 * cannot hold that line (the owner's principle: "everything the model can skip
 * through prose, it will skip"), so the line is materialized here: the set of
 * supervisory surfaces is declared **in code**, and a diff touching one of them
 * emits a named, mandatory typed finding in the review findings table
 * (`axis: self-supervising-diff`) deterministically, from the changed bytes —
 * the model is never asked to produce it (emit-don't-render).
 *
 * Three properties make the declaration honest:
 *
 *   declared     `SUPERVISORY_SURFACES` is the one list — review-pack skills
 *                and their references, the schema vocabularies that grade a
 *                finding, the gate inventory, the laws table and its validator.
 *   self-verifying  every literal path must exist on disk and every glob must
 *                resolve at least one file: a renamed review skill fails the
 *                check with `stale-surface`/`empty-glob` instead of quietly
 *                letting the list rot. There is no prose copy to keep in step.
 *   deterministic   the scan reads the unified diff and emits one row per
 *                changed supervisory file, the same bytes in, the same bytes
 *                out.
 *
 * Usage
 *   self-supervising-diff --diff <file> [--root <dir>] [--json]
 *   self-supervising-diff --base <rev> [--head <rev>] [--root <dir>] [--json]
 *   self-supervising-diff --list [--json]
 *   (node fallback, same argv)
 *
 * `--base` reads the diff from git (`git diff <base>..<head>`, head default
 * `HEAD`) so the review step can call it with no staging file in between.
 *
 * stdout: one fixed, byte-stable block — a `self-supervising-diff —` header,
 * one `self-supervising-diff finding — <file> · <surface-id> · <reason>` line
 * per finding, the tally, then `verdict`. `--json` replaces the block with the
 * `self-supervising-diff@1` envelope (`{ contract, findings, errors, verdict }`).
 * exit: 0 PASS (no supervisory surface touched, every declared surface resolves)
 * · 1 FAIL (a finding, or a stale/empty declared surface) · 2 a usage error (an
 * unknown flag, a missing flag value, an unreadable diff).
 *
 * Read-only: it reads bytes and runs `git diff` for `--base`, writes nothing,
 * calls no network and holds no state between runs. Its sibling suite is
 * `packages/agentic-workflow/test/self-supervising-diff.test.mjs`, and its
 * contract block is owned by `skills/review-change/references/REVIEW_PROCESS.md`.
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { diffPaths } from "../runner/diff-lines.ts";

/** One declared supervisory surface: an id, the paths/globs it covers and why. */
export interface SupervisorySurface {
  readonly id: string;
  readonly paths: readonly string[];
  readonly reason: string;
}

/** The declared surface table the harness reads. */
export type SurfaceTable = readonly SupervisorySurface[];

/** One resolved surface path after expansion. */
export interface ResolvedSurface {
  surface: string;
  path: string;
  reason: string;
}

/** One declared-surface error (a stale literal path or an empty glob). */
export interface SurfaceError {
  code: string;
  surface: string;
  detail: string;
}

/** The surface self-verification result. */
export interface SurfaceInspection {
  resolved: ResolvedSurface[];
  errors: SurfaceError[];
}

/** One finding the scan emits per changed supervisory file. */
export interface SupervisoryFinding {
  target: string;
  surface: string;
  reason: string;
  axis: string;
  severity: string;
  impact: string;
  class: string;
  route: string;
}

/** The scan result: findings plus the touched paths.
 *
 * `touched` is the raw diffPaths list, so callers still see every path the diff
 * named even when no surface owns it. */
export interface DiffScan {
  findings: SupervisoryFinding[];
  touched: string[];
}

/** The published verdict envelope. */
export interface SelfSupervisingDiffResult {
  contract: string;
  findings: SupervisoryFinding[];
  errors: SurfaceError[];
  verdict: "PASS" | "FAIL";
}

/** The result shape `report` accepts: a bare scan or the evaluate envelope. */
export interface ReportInput {
  findings?: readonly SupervisoryFinding[];
  errors?: readonly SurfaceError[];
  verdict?: string;
}

/** The evaluate input; `surfaces` overrides the closed set. */
export interface EvaluateInput {
  root?: string;
  diffText?: string;
  surfaces?: SurfaceTable;
}

/** The main entry's option bag (the dispatcher passes `cwd`). */
export interface SelfSupervisingDiffOptions {
  cwd?: string;
}

export const CONTRACT = "self-supervising-diff@1";

/** The finding's published row values — a fixed cell set, never a judgment:
 *  a change that moves the yardsticks is a correctness-class, blocking,
 *  source-owned finding the owner resolves. */
export const FINDING_ROW = Object.freeze({
  axis: "self-supervising-diff",
  severity: "CRITICAL",
  impact: "blocking",
  class: "source",
  route: "decision-required — a diff touching the rules that judge it is confirmed by the owner, never auto-folded",
});

/** The declared supervisory surfaces. Each entry names a `glob` set (a literal
 *  path is a glob with no wildcard), a `reason` and an `id` the finding cites.
 *  The list is the owner surface for judge-immunity (issue #812 S2): to add or
 *  remove a surface, edit here — no prose copy exists to drift. */
export const SUPERVISORY_SURFACES: readonly SupervisorySurface[] = Object.freeze([
  {
    id: "review-change",
    paths: ["skills/review-change/SKILL.md", "skills/review-change/references/*.md"],
    reason: "the review conductor's own process, ladder and receipt rules",
  },
  {
    id: "review-implementation",
    paths: ["skills/review-implementation/SKILL.md", "skills/review-implementation/references/*.md"],
    reason: "the single classification engine and the severity ladder it grades findings by",
  },
  {
    id: "review-axes",
    paths: ["skills/review-code/SKILL.md", "skills/review-security/SKILL.md", "skills/review-verify/SKILL.md", "skills/review-perf/SKILL.md", "skills/review-design/SKILL.md", "skills/review-a11y/SKILL.md", "skills/review-brand/SKILL.md", "skills/review-seo/SKILL.md", "skills/review-debt/SKILL.md"],
    reason: "the review pack's axis finders — what each pass checks is the yardstick a change may not move",
  },
  {
    id: "schema-vocabularies",
    paths: ["packages/agentic-workflow-schema/src/vocabularies.ts", "packages/agentic-workflow-schema/src/pre-execution-contract.ts"],
    reason: "the published closed vocabularies (severity ladder, impact, class, risk tier) are judge inputs",
  },
  {
    id: "gate-inventory",
    paths: ["docs/workflow/GATE_INVENTORY.md"],
    reason: "the gate inventory names which gates are script-pinned — moving it moves every gate's claim",
  },
  {
    id: "inviolable-rules",
    paths: ["AGENTS.md", "scripts/inviolable-rules.mjs"],
    reason: "the guide's laws table and its validator are the laws that bind the change itself",
  },
  {
    id: "findings-carrier",
    paths: ["packages/agentic-workflow/src/runner/findings-carrier.ts"],
    reason: "the findings-table grammar owner — a change to it rewrites how every finding is read",
  },
  {
    id: "red-first",
    paths: ["scripts/red-first.mjs"],
    reason: "the red-first ordering gate is the yardstick the test policy is judged by",
  },
  {
    id: "audit-pr",
    paths: ["skills/audit-pr/SKILL.md", "skills/audit-pr/references/*.md"],
    reason: "the merge gate's own rules — a change to them changes who may declare a PR ready",
  },
]);

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The expansion outcome of one declared glob. */
export interface GlobExpansion {
  files?: string[];
  error?: string;
  glob?: string;
}

/** Expand one glob (`dir/*.md` or a literal path) to repository-relative paths,
 *  sorted. A `**` segment is refused rather than silently approximated. */
export function expandGlob(root: string, glob: string): GlobExpansion {
  if (glob.includes("**")) return { error: "unsupported-glob", glob };
  const at = glob.lastIndexOf("/");
  const directory = at === -1 ? "" : glob.slice(0, at);
  const basename = at === -1 ? glob : glob.slice(at + 1);
  if (!basename.includes("*")) {
    return fs.existsSync(path.join(root, glob)) ? { files: [glob] } : { files: [] };
  }
  const absolute = path.join(root, directory);
  if (!fs.existsSync(absolute)) return { files: [] };
  const matcher = new RegExp(`^${escapeRegExp(basename).replaceAll("\\*", "[^/]*")}$`);
  const files = fs
    .readdirSync(absolute, { withFileTypes: true })
    .filter((entry) => entry.isFile() && matcher.test(entry.name))
    .map((entry) => (directory === "" ? entry.name : `${directory}/${entry.name}`))
    .sort();
  return { files };
}

/**
 * Resolve and self-verify the declared surfaces against a tree. Every literal
 * path must exist and every glob must match at least one file; a stale or empty
 * entry is an error, never a silent gap — that is the property the owner's
 * "no prose to keep in step" principle asks for.
 *
 */
export function inspectSurfaces(root: string, surfaces: SurfaceTable = SUPERVISORY_SURFACES): SurfaceInspection {
  const resolved: ResolvedSurface[] = [];
  const errors: SurfaceError[] = [];
  for (const surface of surfaces) {
    for (const glob of surface.paths) {
      const expanded = expandGlob(root, glob);
      if (expanded.error) {
        errors.push({ code: expanded.error, surface: surface.id, detail: glob });
        continue;
      }
      if ((expanded.files?.length ?? 0) === 0) {
        const code = glob.includes("*") ? "empty-glob" : "stale-surface";
        errors.push({ code, surface: surface.id, detail: glob });
        continue;
      }
      for (const file of expanded.files ?? []) resolved.push({ surface: surface.id, path: file, reason: surface.reason });
    }
  }
  return { resolved, errors };
}

/**
 * Scan a unified diff against the declared surfaces. One finding per changed
 * supervisory file, in path order, carrying the published `FINDING_ROW` cells
 * and the surface the file belongs to.
 *
 */
export function scanDiff(diffText: string, surfaces: SurfaceTable = SUPERVISORY_SURFACES): DiffScan {
  const touched = diffPaths(diffText);
  const findings: SupervisoryFinding[] = [];
  const seen = new Set<string>();
  for (const file of touched) {
    for (const surface of surfaces) {
      const owner = surface.paths.find((glob) => pathMatches(glob, file));
      if (!owner) continue;
      if (seen.has(file)) break;
      seen.add(file);
      findings.push({
        target: file,
        surface: surface.id,
        reason: surface.reason,
        axis: FINDING_ROW.axis,
        severity: FINDING_ROW.severity,
        impact: FINDING_ROW.impact,
        class: FINDING_ROW.class,
        route: FINDING_ROW.route,
      });
      break;
    }
  }
  return { findings, touched };
}

/** Whether one declared path/glob matches a repository-relative file path. */
export function pathMatches(glob: string, file: string): boolean {
  if (!glob.includes("*")) return glob === file;
  const at = glob.lastIndexOf("/");
  const directory = at === -1 ? "" : glob.slice(0, at);
  const basename = at === -1 ? glob : glob.slice(at + 1);
  const base = file.slice(file.lastIndexOf("/") + 1);
  const dir = file.lastIndexOf("/") === -1 ? "" : file.slice(0, file.lastIndexOf("/"));
  const matcher = new RegExp(`^${escapeRegExp(basename).replaceAll("\\*", "[^/]*")}$`);
  return dir === directory && matcher.test(base);
}

/** The fixed, byte-stable report block. The scan result (findings + touched)
 *  and the full evaluate envelope are both accepted: the errors and the verdict
 *  default from what is present when the caller hands in a bare scan. */
export function report(result: ReportInput): string {
  const findings = result.findings ?? [];
  const errors = result.errors ?? [];
  const verdict = result.verdict ?? (findings.length === 0 && errors.length === 0 ? "PASS" : "FAIL");
  const lines = [`self-supervising-diff — ${findings.length} finding(s) · ${errors.length} surface error(s)`];
  for (const finding of findings) {
    lines.push(`self-supervising-diff finding — ${finding.target} · ${finding.surface} · ${finding.reason}`);
  }
  for (const error of errors) lines.push(`self-supervising-diff: ${error.surface} — ${error.code} — ${error.detail}`);
  lines.push(`verdict: ${verdict}`);
  return lines.join("\n");
}

/** The one run: verify the surfaces then scan a diff, assembling the verdict. */
export function evaluate({ root = process.cwd(), diffText = "", surfaces = SUPERVISORY_SURFACES }: EvaluateInput = {}): SelfSupervisingDiffResult {
  const checked = inspectSurfaces(root, surfaces);
  const scanned = scanDiff(diffText, surfaces);
  const verdict: "PASS" | "FAIL" = scanned.findings.length === 0 && checked.errors.length === 0 ? "PASS" : "FAIL";
  return { contract: CONTRACT, findings: scanned.findings, errors: checked.errors, verdict };
}

const usage = (message: string): never => {
  process.stderr.write(`self-supervising-diff: ${message}\n`);
  process.stderr.write("usage: self-supervising-diff --diff <file> [--root <dir>] [--json] | --base <rev> [--head <rev>] | --list  (node fallback, same argv)\n");
  process.exit(2);
};

/** `git diff <base>..<head>` inside `root`. Returns the diff text or an error. */
function gitDiff(root: string, base: string, head: string): { diffText?: string; error?: string } {
  const result = spawnSync("git", ["diff", `${base}..${head}`], { cwd: root, encoding: "utf8" });
  if (result.error || result.status !== 0) {
    return { error: (result.stderr || result.error?.message || "git diff failed").trim() };
  }
  return { diffText: result.stdout };
}

export function main(argv: readonly string[] = process.argv.slice(2), options: SelfSupervisingDiffOptions = {}): number {
  let root = path.resolve(options.cwd ?? process.cwd());
  let diffFile: string | null = null;
  let base: string | null = null;
  let head = "HEAD";
  let json = false;
  let list = false;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--json") json = true;
    else if (arg === "--list") list = true;
    else if (arg === "--diff") {
      diffFile = argv[index + 1];
      if (diffFile === undefined) usage("--diff needs a file");
      index += 1;
    } else if (arg === "--base") {
      base = argv[index + 1];
      if (base === undefined) usage("--base needs a revision");
      index += 1;
    } else if (arg === "--head") {
      head = argv[index + 1];
      if (head === undefined) usage("--head needs a revision");
      index += 1;
    } else if (arg === "--root") {
      const value = argv[index + 1];
      if (value === undefined) usage("--root needs a directory");
      root = path.resolve(value);
      index += 1;
    } else usage(`unknown argument ${arg}`);
  }

  if (list) {
    const surfaces = SUPERVISORY_SURFACES.map((surface) => ({ id: surface.id, reason: surface.reason, paths: [...surface.paths] }));
    process.stdout.write(json ? `${JSON.stringify({ contract: CONTRACT, surfaces }, null, 2)}\n` : `${surfaces.map((s) => `${s.id} — ${s.paths.join(", ")} — ${s.reason}`).join("\n")}\n`);
    return 0;
  }

  let diffText: string | undefined;
  if (diffFile !== null) {
    if (!fs.existsSync(diffFile)) usage(`diff file not found: ${diffFile}`);
    diffText = fs.readFileSync(diffFile, "utf8");
  } else if (base !== null) {
    const pulled = gitDiff(root, base, head);
    if (pulled.error) usage(`git diff failed: ${pulled.error}`);
    diffText = pulled.diffText;
  } else {
    usage("one of --diff, --base or --list is required");
  }

  const result = evaluate({ root, diffText: diffText as string });
  process.stdout.write(json ? `${JSON.stringify(result, null, 2)}\n` : `${report(result)}\n`);
  return result.verdict === "PASS" ? 0 : 1;
}

// Run only as a program: the suite and the review step import this module.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)) ?? 0);
}
