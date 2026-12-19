/**
 * differential-baseline — the mechanical run behind the baseline-advisory
 * rule (issue #437, S9; absorbs #363's phase).
 *
 * `skills/review-implementation/references/CLASSIFY.md` owns the rule and keeps
 * owning it: a blocker is *caused by the change and reproducible with realistic
 * input*, so a failure already present at the base commit is a **pre-existing
 * advisory** that never earns a correction round. This script is the run that
 * proves cause: it executes each declared validator in a checkout of the base
 * commit and at the head, and classifies the pair.
 *
 * It also answers the review-staleness question the issue relocated from #363.
 * Owner decision D1 selected **two layers**:
 *
 *   mechanism   the affecting-path scope digest `runner scope-manifest`
 *               already publishes (fix/286) — imported, never copied;
 *   policy      the declared trivial-path list below, one class per entry with
 *               its reason and its test. A `chore(...)`/`docs(...)` commit
 *               subject is never consulted: bytes decide.
 *
 * Usage
 *   differential-baseline --base <ref> --validators <file>
 *                                        [--head <ref>] [--repo <dir>]
 *                                        [--reviewed <ref>] [--json]
 *   differential-baseline --policy
 *
 * The validators file carries one shell command per line; blank lines and `#`
 * comments are ignored.
 *
 * Exit: 0 PASS or PRE-EXISTING (an advisory never blocks); 1 REGRESSION or an
 * unreadable validators file; 2 a usage error. Read-only over the repository:
 * the base checkout is a temporary worktree, removed before exit.
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";

import { changedPathsBetween, isNonAffecting } from "../scope-manifest/index.ts";
import type { GitRun } from "../scope-manifest/index.ts";

/** One declared trivial-path class: its name, globs and reason. */
export interface TrivialPathClass {
  readonly name: string;
  readonly patterns: readonly string[];
  readonly reason: string;
}

/** One excluded class: its name and why no deterministic detector exists. */
export interface ExcludedClass {
  readonly name: string;
  readonly reason: string;
}

/** The staleness judgement for one delta. */
export interface StalenessJudgement {
  state: string;
  affecting: string[];
  trivial: string[];
}

/** The four verdicts a (base exit, head exit) pair yields. */
export type BaselineVerdict = "pass" | "regression" | "repaired" | "pre-existing-failure";

/** One validator row in the report. */
export interface ValidatorResult {
  command: string;
  baseExit: number;
  headExit: number;
  verdict: BaselineVerdict;
}

/** The full baseline report. */
export interface BaselineReport {
  contract: string;
  base: string;
  head: string;
  results: ValidatorResult[];
  verdict: string;
  staleness: StalenessJudgement | null;
}

/** The parsed CLI argument bag. */
export interface BaselineArgs {
  base: string | null;
  head: string | null;
  validators: string | null;
  repo: string | null;
  reviewed: string | null;
  policy: boolean;
  json: boolean;
}

/** The argv slot a flag reads, typed loose so an unread value stays readable. */
export type ArgvSlot = string | undefined;

/** The parse outcome: options, help, or an error message. */
export type ParsedArgs =
  | { opts: BaselineArgs; help?: false; error?: false }
  | { help: true; opts?: undefined; error?: undefined }
  | { error: string; opts?: undefined; help?: false };

/** The main entry's option bag (the dispatcher passes `root`). */
export interface DifferentialBaselineOptions {
  root?: string;
}

export const BASELINE_CONTRACT = "differential-baseline@1";

/**
 * The declared policy layer. Each entry names the paths it owns and why a delta
 * there cannot change the behaviour a validator exercises. `scope-manifest.mjs`
 * keeps its own closed set for review receipts; this list composes with it and
 * never rewrites it.
 */
export const TRIVIAL_PATH_CLASSES: readonly TrivialPathClass[] = Object.freeze([
  {
    name: "documentation",
    patterns: ["docs/**"],
    reason: "documentation-only delta: no executable path is touched",
  },
  {
    name: "changeset",
    patterns: [".changeset/**"],
    reason: "release intent is prose consumed by the release step, never by a validator",
  },
  {
    name: "lockfile",
    patterns: ["bun.lock", "package-lock.json", "yarn.lock", "pnpm-lock.yaml"],
    reason: "dependency resolution, not reviewed bytes; a dependency change that alters behaviour fails its own validator",
  },
]);

/** Recorded but not declared: this repository ships no formatter, so a
 *  formatting-only hunk cannot be detected deterministically. */
export const EXCLUDED_CLASSES: readonly ExcludedClass[] = Object.freeze([
  {
    name: "formatting-only",
    reason: "this repository declares no formatter (AGENTS.md §Normalizer inventory), so the class has no deterministic detector",
  },
]);

const GLOB_TO_REGEX = (pattern: string): RegExp => {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*/g, "\\u0000").replace(/\*/g, "[^/]*");
  return new RegExp(`^${escaped.replace(/\\u0000/g, ".*")}$`);
};

const COMPILED = TRIVIAL_PATH_CLASSES.flatMap((entry) =>
  entry.patterns.map((pattern) => ({ name: entry.name, regex: GLOB_TO_REGEX(pattern) })),
);

/** The policy layer: which class, if any, owns this path. */
export function trivialClassOf(relPath: unknown): string | null {
  const candidate = String(relPath ?? "").replace(/^\.\//, "");
  if (!candidate) return null;
  if (isNonAffecting(candidate)) return "agent-state";
  for (const rule of COMPILED) if (rule.regex.test(candidate)) return rule.name;
  return null;
}

/**
 * Judge a delta in the two declared layers: a path no class owns is affecting,
 * and a delta carrying one affecting path is stale (fail-closed).
 */
export function judgeStaleness({ changedPaths }: { changedPaths?: readonly string[] | null }): StalenessJudgement {
  const paths = [...new Set((changedPaths ?? []).filter(Boolean))].sort();
  if (paths.length === 0) return { state: "fresh", affecting: [], trivial: [] };
  const affecting: string[] = [];
  const trivial: string[] = [];
  for (const relPath of paths) {
    if (trivialClassOf(relPath) === null) affecting.push(relPath);
    else trivial.push(relPath);
  }
  return { state: affecting.length === 0 ? "trivial" : "stale", affecting, trivial };
}

/** The four classes, from the two exit codes. */
export function classifyVerdict(baseExit: number, headExit: number): BaselineVerdict {
  if (baseExit === 0 && headExit === 0) return "pass";
  if (baseExit === 0 && headExit !== 0) return "regression";
  if (baseExit !== 0 && headExit === 0) return "repaired";
  return "pre-existing-failure";
}

function gitRunner(cwd: string): (...args: string[]) => string {
  return (...args: string[]): string => {
    const run = spawnSync("git", args, { cwd, encoding: "utf8" });
    if (run.status !== 0) throw new Error(run.stderr.trim() || `git ${args.join(" ")} failed`);
    return run.stdout.trim();
  };
}

function resolveRef(git: (...args: string[]) => string, ref: string): string {
  return git("rev-parse", "--verify", `${ref}^{commit}`);
}

function runValidator(command: string, cwd: string): { exit: number } {
  const result = spawnSync("sh", ["-c", command], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  return { exit: result.status === null ? 1 : result.status };
}

function readValidators(file: string): string[] {
  const text = fs.readFileSync(file, "utf8");
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"));
}

function policyBlock(): string {
  const lines = [
    BASELINE_CONTRACT,
    "mechanism — scope-digest · runner scope-manifest",
    ...TRIVIAL_PATH_CLASSES.map((entry) => `class — ${entry.name} · ${entry.patterns.join(", ")} · ${entry.reason}`),
    ...EXCLUDED_CLASSES.map((entry) => `excluded — ${entry.name} · ${entry.reason}`),
  ];
  return `${lines.join("\n")}\n`;
}

const USAGE =
  "usage: agentic-workflow differential-baseline --base <ref> --validators <file> [--head <ref>] [--repo <dir>] [--reviewed <ref>] [--json]\n" +
  "       agentic-workflow differential-baseline --policy";

function parseArgs(argv: readonly string[]): ParsedArgs {
  const opts: BaselineArgs = { base: null, head: "HEAD", validators: null, repo: null, reviewed: null, policy: false, json: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--policy") opts.policy = true;
    else if (arg === "--json") opts.json = true;
    else if (arg === "--base") opts.base = argv[++i];
    else if (arg === "--head") opts.head = argv[++i];
    else if (arg === "--validators") opts.validators = argv[++i];
    else if (arg === "--repo") opts.repo = argv[++i];
    else if (arg === "--reviewed") opts.reviewed = argv[++i];
    else if (arg === "--help" || arg === "-h") return { help: true };
    else return { error: `unknown argument ${arg}` };
  }
  for (const key of ["base", "validators", "repo", "reviewed"] as const) {
    if (opts[key] !== null && typeof opts[key] !== "string") return { error: `--${key} needs a value` };
  }
  if (opts.policy) return { opts };
  if (!opts.base) return { error: "--base is required" };
  if (!opts.validators) return { error: "--validators is required" };
  return { opts };
}

export function main(argv: readonly string[] = process.argv.slice(2), options: DifferentialBaselineOptions = {}): void {
  const parsed = parseArgs(argv);
  if (parsed.help) {
    process.stdout.write(`${USAGE}\n`);
    return;
  }
  if (parsed.error) {
    process.stderr.write(`differential-baseline: ${parsed.error}\n${USAGE}\n`);
    process.exitCode = 2;
    return;
  }
  const args = parsed.opts as BaselineArgs;
  if (args.policy) {
    process.stdout.write(policyBlock());
    return;
  }

  const root = args.repo
    ? path.resolve(args.repo)
    : path.resolve(options.root ?? process.cwd());
  const git = gitRunner(root);

  let commands: string[];
  try {
    commands = readValidators(path.resolve(args.validators as string));
  } catch (error) {
    process.stderr.write(`differential-baseline: cannot read validators file (${(error as Error).message})\n`);
    process.exitCode = 1;
    return;
  }
  if (commands.length === 0) {
    process.stderr.write("differential-baseline: the validators file declares no command\n");
    process.exitCode = 1;
    return;
  }

  const baseSha = resolveRef(git, args.base as string);
  const headSha = resolveRef(git, args.head as string);
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "differential-baseline-"));
  const baseDir = path.join(temp, "base");
  const added = spawnSync("git", ["-C", root, "worktree", "add", "--detach", "--quiet", baseDir, baseSha], {
    encoding: "utf8",
  });
  if (added.status !== 0) {
    fs.rmSync(temp, { recursive: true, force: true });
    process.stderr.write(`differential-baseline: cannot check out ${baseSha} (${added.stderr.trim()})\n`);
    process.exitCode = 1;
    return;
  }

  let results: ValidatorResult[];
  try {
    results = commands.map((command) => {
      const base = runValidator(command, baseDir);
      const head = runValidator(command, root);
      return { command, baseExit: base.exit, headExit: head.exit, verdict: classifyVerdict(base.exit, head.exit) };
    });
  } finally {
    spawnSync("git", ["-C", root, "worktree", "remove", "--force", baseDir], { encoding: "utf8" });
    fs.rmSync(temp, { recursive: true, force: true });
  }

  const regressions = results.filter((row) => row.verdict === "regression");
  const advisories = results.filter((row) => row.verdict === "pre-existing-failure");
  const verdict = regressions.length > 0 ? "REGRESSION" : advisories.length > 0 ? "PRE-EXISTING" : "PASS";

  let staleness: StalenessJudgement | null = null;
  if (args.reviewed) {
    const reviewedSha = resolveRef(git, args.reviewed);
    const gitRun: GitRun = (...gitArgs: string[]) => Buffer.from(git(...gitArgs), "utf8");
    const changedPaths = reviewedSha === headSha ? [] : changedPathsBetween(gitRun, reviewedSha, headSha);
    staleness = judgeStaleness({ changedPaths });
  }

  const report: BaselineReport = { contract: BASELINE_CONTRACT, base: baseSha, head: headSha, results, verdict, staleness };
  if (args.json) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  } else {
    const lines = [BASELINE_CONTRACT, `base | ${baseSha}`, `head | ${headSha}`];
    for (const row of results) {
      lines.push(`validator — ${row.command} · base exit ${row.baseExit} · head exit ${row.headExit} · ${row.verdict}`);
    }
    lines.push(`verdict | ${verdict}`);
    if (staleness) {
      lines.push(`staleness | ${staleness.state}`);
      for (const relPath of staleness.affecting) lines.push(`affecting — ${relPath}`);
      for (const relPath of staleness.trivial) lines.push(`trivial — ${relPath}`);
    }
    process.stdout.write(`${lines.join("\n")}\n`);
  }

  if (verdict === "REGRESSION") process.exitCode = 1;
}
