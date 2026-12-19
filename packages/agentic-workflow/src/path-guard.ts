/**
 * path-guard — the Tier 1 path-protection checkpoint's runner (feature 60,
 * issue #880).
 *
 * The gate has two callers and one implementation. `bin/path-guard.mjs` prints
 * the fixed block an agent reads; the fold's repair receipt (`repair-receipt`)
 * re-derives the same verdict so a batch that touched a protected path cannot
 * carry a currency marker. Both call this module: the changed-path reader, the
 * policy/declaration/records load and the evaluation live here once, so the two
 * callers can never disagree about what a batch changed (`IR1`).
 *
 * It is deterministic, read-only and offline: git reads run with
 * `--no-optional-locks`, nothing is written, and a git or containment failure is
 * a typed refusal rather than an empty change list (a fail-open change list is
 * how a gate reports `clean` over a batch it never read).
 *
 * The fold's own contract — the phase label its checkpoint passes and the reason
 * map that freezes a batch — is declared once in
 * `skills/fold-findings/references/FOLD_PROCESS.md` (`fold-path-checkpoint@1`)
 * and implemented by `foldPhaseFor` / `foldFreezes` here.
 */

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import path from "node:path";

import {
  CHANGED_PATH_LIMIT,
  PATH_POLICY_MAX_BYTES,
  SHIPPED_PATH_POLICY,
  evaluatePathGuard,
  parsePathPolicy,
  parsePlanDeclaration,
  parseRecords,
  resolvePathPolicy,
} from "./path-policy.ts";
import type {
  PathChange,
  PathDeclaration,
  PathDegradation,
  PathRecord,
  ShippedPathPolicy,
} from "./path-policy.ts";
import { parseUnitDocPhases } from "./runner/unit-doc-phases.ts";

/** One failure the checkpoint surfaces: `usage` and `git` map to the caller's own refusal surface. */
export interface PathGuardCheckpoint {
  verdict: "pass" | "fail" | "n/a";
  reason: string | null;
  offenders: { path: string; operation: string; reason: string }[];
  phase: string | null;
  freezeAfter: string;
  checked: number;
  degradations: PathDegradation[];
  detail?: string;
}

/** The input `runPathGuard` accepts. */
export interface RunPathGuardInput {
  root: string;
  unit: string;
  phase: string;
  base?: string;
}

/** The input `collectChanges` accepts. */
export interface CollectChangesInput {
  root: string;
  base?: string;
}

/**
 * The verdicts a fold discloses instead of freezing on: `malformed-declaration`
 * means the unit carries no `path-protection-plan@1` to enforce, and a fold
 * repairs a plan it did not write — it cannot author the declaration a freeze
 * would need. Every other `fail` freezes the batch.
 */
export const FOLD_DEGRADED_REASONS = Object.freeze(["malformed-declaration"]);

/** The project's policy document, repo-relative (the Tier 1 config). */
export const PATH_POLICY_PATH = ".agentic-workflow/path-policy.json";

const PHASE_RE = /^P\d+$/;

/** A refusal the caller maps to its own surface: a usage error or a git failure. */
export class PathGuardRefusal extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "PathGuardRefusal";
    this.code = code;
  }
}

/** Run git in `root`; `ok` is false when the process could not run or exited non-zero. */
function runGit(root: string, args: string[]): { ok: boolean; stdout: string } {
  const result = spawnSync("git", ["--no-optional-locks", "-C", root, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  return { ok: result.status === 0 && result.error === undefined, stdout: result.status === 0 ? result.stdout : "" };
}

/** Map a porcelain v1 `-z` status pair to an operation. Both columns count: an unstaged deletion (` D`) is a delete. */
function operationFor(index: string, worktree: string): PathChange["operation"] {
  if (index === "?" || worktree === "?") return "create";
  if (index === "A" || index === "C") return "create";
  if (index === "D" || worktree === "D") return "delete";
  return "modify";
}

function parsePorcelain(raw: string): PathChange[] {
  const changes: PathChange[] = [];
  const tokens = raw.split("\0");
  for (let index = 0; index < tokens.length; index += 1) {
    const entry = tokens[index];
    if (entry === "") continue;
    const x = entry[0];
    const y = entry[1];
    const target = entry.slice(3);
    if (x === "R" || x === "C") {
      const original = tokens[(index += 1)] ?? "";
      changes.push({ path: target, operation: "create" });
      if (original !== "") changes.push({ path: original, operation: "delete" });
      continue;
    }
    if (target === "") continue;
    const operation = operationFor(x, y);
    changes.push({ path: target, operation });
  }
  return changes;
}

function parseNameStatus(raw: string): PathChange[] {
  const changes: PathChange[] = [];
  const tokens = raw.split("\0");
  for (let index = 0; index < tokens.length; index += 1) {
    const status = tokens[index];
    if (status === "") continue;
    const code = status[0];
    if (code === "R" || code === "C") {
      const original = tokens[(index += 1)] ?? "";
      const target = tokens[(index += 1)] ?? "";
      if (target) changes.push({ path: target, operation: "create" });
      if (original) changes.push({ path: original, operation: "delete" });
      continue;
    }
    const target = tokens[(index += 1)];
    if (!target) continue;
    const operation = code === "A" ? "create" : code === "D" ? "delete" : "modify";
    changes.push({ path: target, operation });
  }
  return changes;
}

function dedupe(changes: readonly PathChange[]): PathChange[] {
  const seen = new Set<string>();
  const out: PathChange[] = [];
  for (const change of changes) {
    const key = `${change.path}\0${change.operation}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(change);
  }
  return out;
}

/** The repository root `root` belongs to, or a `git` refusal. */
export function resolveRepoRoot(root: string): string {
  const top = runGit(root, ["rev-parse", "--show-toplevel"]);
  if (!top.ok || top.stdout.trim() === "") throw new PathGuardRefusal("git", "not inside a git repository");
  return top.stdout.trimEnd();
}

/** The realpath of a path, or its lexical spelling when it does not resolve. */
function realpathOrSelf(target: string): string {
  try {
    return realpathSync(target);
  } catch {
    return target;
  }
}

/**
 * The unit directory, resolved and proven inside the repository.
 *
 * An out-of-root `--unit` could read a fabricated declaration/records and flip a
 * failing gate to pass (F22); the containment test runs on the resolved
 * (realpath) unit, because a lexical comparison lets an in-repo symlink point the
 * reads outside the root (F26).
 */
export function resolveUnitDir(root: string, unit: string): string {
  const repoRoot = resolveRepoRoot(root);
  const relative = path.relative(realpathOrSelf(repoRoot), realpathOrSelf(path.resolve(root, unit)));
  if (relative === "" || relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new PathGuardRefusal("usage", "--unit must be a directory inside the repository");
  }
  return path.resolve(root, unit);
}

/**
 * The changed `(path, operation)` set: the dirty working tree, unioned with the
 * committed range `<base>..HEAD` when `base` is given.
 *
 * A git failure is a refusal, never an empty change list (F5): an unresolvable
 * `--base` must not read as "nothing changed".
 */
export function collectChanges({ root, base = "" }: CollectChangesInput): PathChange[] {
  const repoRoot = resolveRepoRoot(root);
  const status = runGit(repoRoot, ["status", "--porcelain=v1", "-z", "--untracked-files=all"]);
  if (!status.ok) throw new PathGuardRefusal("git", "git status failed; cannot determine the changed paths");
  let changes = parsePorcelain(status.stdout);
  if (base !== "") {
    // Resolve the ref first and diff the resolved commit, so a value beginning
    // with `-` can never reach git's option parser (F6).
    const resolved = runGit(repoRoot, ["rev-parse", "--verify", "--quiet", "--end-of-options", `${base}^{commit}`]);
    const baseCommit = resolved.stdout.trim().split(/\r?\n/).pop() ?? "";
    if (!resolved.ok || baseCommit === "") throw new PathGuardRefusal("usage", `unknown base ref: ${base}`);
    // `T` (typechange, e.g. a committed file replaced by a symlink) is a
    // protected modification; excluding it made the committed-range gate a
    // fail-open on exactly the invocation the preflight mandates (F25).
    const diff = runGit(repoRoot, ["diff", "--name-status", "-z", "--diff-filter=ACMRDT", baseCommit]);
    if (!diff.ok) throw new PathGuardRefusal("git", "git diff failed; cannot determine the committed range");
    changes = changes.concat(parseNameStatus(diff.stdout));
  }
  changes = dedupe(changes);
  if (changes.length > CHANGED_PATH_LIMIT) {
    throw new PathGuardRefusal("usage", `changed-path list exceeds ${CHANGED_PATH_LIMIT} entries`);
  }
  return changes;
}

/**
 * The fold's phase label: the unit doc's **last declared phase**, the highest
 * `P<n>` its `## Tasks` section declares — `null` when the doc declares none.
 *
 * A fold repairs a plan that already declared its steps, so the batch belongs to
 * the plan's last phase. That single meaning is what makes two runs over one
 * batch — and the repair receipt's own re-derivation — answer the same verdict.
 */
export function foldPhaseFor(docText: string): string | null {
  const { phases } = parseUnitDocPhases(typeof docText === "string" ? docText : "");
  if (phases.length === 0) return null;
  return `P${Math.max(...phases.map((phase) => phase.number))}`;
}

export function foldFreezes(result: { verdict?: string; reason?: string | null } | null | undefined): boolean {
  if (!result || result.verdict !== "fail") return false;
  return !(FOLD_DEGRADED_REASONS as readonly string[]).includes(result.reason ?? "");
}

/** The effective policy: the project doc config over the shipped defaults. */
function loadPolicy(repoRoot: string, degradations: PathDegradation[]) {
  const policyPath = path.join(repoRoot, PATH_POLICY_PATH);
  if (!existsSync(policyPath)) {
    degradations.push({ code: "missing-config", detail: "shipped defaults in force" });
    return resolvePathPolicy(SHIPPED_PATH_POLICY as ShippedPathPolicy, null);
  }
  let malformed: string | null = null;
  try {
    if (statSync(policyPath).size > PATH_POLICY_MAX_BYTES) malformed = "policy exceeds the size bound";
    else {
      const parsed = parsePathPolicy(readFileSync(policyPath, "utf8"));
      if (parsed.ok) return resolvePathPolicy(SHIPPED_PATH_POLICY as ShippedPathPolicy, parsed.policy);
      malformed = parsed.message;
    }
  } catch (error) {
    malformed = error instanceof Error ? error.message : String(error);
  }
  degradations.push({ code: "malformed-config", detail: `shipped defaults in force — ${malformed}` });
  return resolvePathPolicy(SHIPPED_PATH_POLICY as ShippedPathPolicy, null);
}

/**
 * Run the checkpoint over `root`'s changes for one unit at one phase.
 *
 * The plan declaration comes from the unit's `PLAN.md`, else the SPEC's own
 * block; the escape records from the unit's `decisions.md`. A unit that declares
 * no phase has nothing to check, and answers `n/a` — never a silent pass and
 * never a fabricated phase.
 */
export function runPathGuard({ root, unit, phase, base = "" }: RunPathGuardInput): PathGuardCheckpoint {
  if (typeof phase !== "string" || !PHASE_RE.test(phase)) {
    throw new PathGuardRefusal("usage", "--phase must be P<n>");
  }
  const repoRoot = resolveRepoRoot(root);
  const unitPath = resolveUnitDir(root, unit);
  const changes = collectChanges({ root: repoRoot, base });

  const degradations: PathDegradation[] = [];
  const policy = loadPolicy(repoRoot, degradations);

  const planFile = path.join(unitPath, "PLAN.md");
  const specFile = path.join(unitPath, "SPEC.md");
  let declaration: PathDeclaration | null = null;
  if (existsSync(planFile)) {
    const parsed = parsePlanDeclaration(readFileSync(planFile, "utf8"));
    if (parsed.ok) declaration = parsed.declaration;
  } else if (existsSync(specFile)) {
    const parsed = parsePlanDeclaration(readFileSync(specFile, "utf8"));
    if (parsed.ok) declaration = parsed.declaration;
  }

  const decisionsFile = path.join(unitPath, "decisions.md");
  let records: PathRecord[] = [];
  if (existsSync(decisionsFile)) {
    const parsed = parseRecords(readFileSync(decisionsFile, "utf8"));
    if (!parsed.ok) declaration = null;
    else records = parsed.records;
  }

  const result = evaluatePathGuard({ changes, policy, declaration, records, phase });
  for (const record of policy.degradations ?? []) degradations.push(record);
  return {
    verdict: result.verdict,
    reason: result.reason,
    offenders: result.offenders,
    phase,
    freezeAfter: declaration === null || declaration.freezeAfter === undefined ? "n/a" : (declaration.freezeAfter ?? "none"),
    checked: changes.length,
    degradations,
  };
}

/** The checkpoint's answer when the unit declares no phase to check at. */
export function uncheckedPathGuard(reason = "the unit doc declares no phase to check at"): PathGuardCheckpoint {
  return { verdict: "n/a", reason: null, offenders: [], phase: null, freezeAfter: "n/a", checked: 0, degradations: [], detail: reason };
}

/** The fixed block: the verdict, the offenders, the phase line and any degradation. */
export function renderPathGuardBlock(result: PathGuardCheckpoint): string {
  if (result.verdict === "n/a") return "PATH-GUARD n/a — no phase to check";
  const offenders =
    result.offenders.length === 0
      ? "none"
      : result.offenders.map((offender) => `${offender.path}:${offender.operation}:${offender.reason}`).join(", ");
  const lines = [
    `PATH-GUARD ${result.verdict} — ${result.reason}`,
    `offenders: ${offenders}`,
    `phase: ${result.phase} · freeze-after: ${result.freezeAfter} · checked: ${result.checked}`,
  ];
  for (const degradation of result.degradations) lines.push(`DEGRADED — ${degradation.code}: ${degradation.detail}`);
  return lines.join("\n");
}
