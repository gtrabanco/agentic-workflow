#!/usr/bin/env node

/**
 * workflow-status — the deterministic sensor.
 *
 * One read-only pass over the current repository that emits the fixed
 * Envelope v2 document on stdout (feature 38). The script is the single
 * producer of the envelope; consumers (drivers, former `ship-roadmap` conductor, lane router, humans) read
 * the JSON and never assemble it.
 *
 * Collection follows the published `SENSOR_CORE` sequence (steps 1-9 including
 * 6a). The script performs no write of any kind: every forge/git call is a read,
 * output goes to stdout only, and diagnostics go to stderr.
 *
 * The envelope vocabulary is consumed through the repository's established
 * loader (`./schema-runtime.ts`), which imports the built local package by
 * explicit path and fails with a named precondition when `dist/` is missing.
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as schemaRuntime from "@gtrabanco/agentic-workflow-schema";
import { sha256HexSync } from "../../digest.ts";
import {
  FIX_INDEX_DOCUMENT,
  ROADMAP_FEATURES_HEADING,
  ROADMAP_FIXES_HEADING,
  resolveRoadmapSource,
  roadmapSection,
} from "../../index-document.ts";
// The contract's *shape* — the stage artifact tables, the context sources and the
// receipt grammar — is owned by one dependency-free module this sensor and the
// verifier both import: the sensor used to hand-mirror the tables and re-implement
// the parser, so a change to the bound set silently checked the wrong paths (F24)
// and the two parsers could drift (F25).
import { STAGE_ARTIFACTS, CONTEXT_SOURCES, parseReceipts } from "./pre-execution-contract.ts";
// Feature 31 — the derived review-loop count, one shared pure helper with the CLI.
import { deriveReviewLoopCycles } from "./pre-execution-contract.ts";
// The router owns the ledger's row semantics — the open/closed `folded` vocabulary,
// which id shapes are marks rather than findings, the class→route table, and the
// echoed-cell bound. The sensor imports them instead of re-deriving them: two
// vocabularies let the same ledger row answer `route: execute` from the router and
// `/fold-findings` from the sensor (#224 fold F13/F2/F15).
import { isOpen, isMarkRow, routeOfRow, sanitize, findingsRows, flattenCell } from "../unit-route.ts";
import type { LedgerRow } from "../unit-route.ts";
import { readCarrier, parseCarrierBody } from "../findings-carrier.ts";
// Shared section parser (fence-aware, issue #308 F28) — avoids re-defining
// sectionBounds (fence-blind) in workflow-status and ledger-provenance. The
// sensor reads `## Log` through `parseLog`, never through its own line grammar
// (#308 cycle-3 F37/F39: the inline copies had drifted — one unanchored, one
// fence-blind — while the shared reader was already both).
import { openFence, closesFence, sectionBounds, parseLog } from "../unit-doc-phases.ts";
// Issue #360 — the risk tier of the change in scope. The classifier decides it
// (one home, `../risk-tiers.ts`); this sensor only projects the verdict.
import { classifyTier, taskSizeOf, sizeTierOf } from "../risk-tiers.ts";
// Issue #753 task P4 — the review-due verdict. The pure half of the ceremony
// op (`ceremony review due`) decides it (one home, `../ceremony/review.ts`);
// this sensor projects that verdict for the unit in scope, never computes its
// own — a second arithmetic would be a second classifier (the 8a rule).
import { reviewDueVerdict } from "../ceremony/review.ts";
import { splitSections } from "../lib.ts";
// Issue #822 — the fold's REPAIR-RECEIPT marker grammar and the routes that
// grant merge currency are owned by one module (../repair-receipt/index.ts):
// the sensor imports the parser and the route set and never re-derives either.
// The currency *judgment* itself stays the merge gate's (audit-pr's
// judgeRepair); this surface only observes a current currency route at the
// PR head and projects the continuation commands the envelope already carries.
import { CURRENCY_ROUTES } from "../../repair-receipt/index.ts";
import { foreignStatusPaths } from "../../machine-ledger/index.ts";
// Unit 1162 S6 — the standing-red debt counter. The sensor projects the
// counter's own verdict (`standingRedFindings` over the gate's ledger) as a
// typed `fix-debt` finding routed to triage; it re-derives nothing.
import { readGateDebt, standingRedFindings } from "../../gate-receipt/debt.ts";
// Issue #470 — forge text is third-party content. The guard runs in this
// collection step, so every consumer of `forge.openIssues`/`forge.openPrs` reads
// the guarded value: no title reaches the envelope without passing the sanitizer
// and the author-provenance policy, and nothing is excluded silently.
import { collectAssociations, guardForgeContent, readContentGuardPolicy } from "../../content-guard.ts";
// Issue #651: the retention projection. The carrier/stamp half is the schema
// package's predicate, shared with `doc archive`, so the sensor and the write
// path cannot disagree about which unit is a candidate.
import { assessUnit, logAgeDays, readRetentionConfig } from "../../retention/retention.ts";

// ---------------------------------------------------------------------------
// Shared shapes the sensor threads between its own readers.
// ---------------------------------------------------------------------------

/** One named degradation the envelope reports instead of a silent omission. */
export interface Degradation {
  source: string;
  code: string;
  detail: string;
}

/** A bounded subprocess answer: the shell/dispatcher contract, never a throw. */
export interface ShellResult {
  ok: boolean;
  status: number | null;
  stdout: string;
  stderr: string;
  missing: boolean;
  timedOut: boolean;
  malformed?: boolean;
  failure?: ShellResult;
}

/** The one forge dimension's shared wall-clock budget (F19). */
export interface ForgeBudget {
  remaining: number;
  exhausted: boolean;
}

/** A linked PR on a roadmap/fix row. */
export interface UnitPr {
  number: number;
  url: string | null;
}

/** One roadmap or fix-index row as the parser emits it. */
export interface Unit {
  kind: "feature" | "fix";
  nn?: string;
  issue?: number;
  slug: string;
  id: string;
  status: string;
  rawStatus: string;
  statusUnknown: boolean;
  pr: UnitPr | null;
  deps: string[];
}

/** One `## Log`/`## Findings` carrier defect the reader names. */
export interface CarrierDefect {
  code: string;
  detail: string;
}

/** One open findings row the sensor projects. */
export interface FindingRow {
  id: string;
  file: string;
  axis: string;
  severity: string;
  klass: string;
  route: string;
}

/** A forge issue row (after the title guard). */
export interface ForgeIssue {
  number: number;
  title: string;
  labels?: Array<{ name: string } | string>;
}

/** A forge PR row (after the title guard). */
export interface ForgePr {
  number: number;
  headRefName?: string;
  title?: string;
  statusCheckRollup?: unknown;
}

/** A raw forge PR row the title guard maps (`number` is the join key). */
export interface ForgePrRow {
  number: number;
  title?: unknown;
  [key: string]: unknown;
}

/** A raw forge issue row the title guard maps. */
export interface ForgeIssueRow {
  number: number;
  title?: unknown;
  labels?: Array<{ name: string } | string>;
  [key: string]: unknown;
}

/** The association map value `collectAssociations` builds. */
export interface ForgeAssociation {
  association: string;
  login: string;
  pullRequest: boolean;
}

/** One forge list-read answer (REST path). */
export interface ForgeListRead {
  data: unknown[];
  available: boolean;
  failure?: ShellResult;
  malformed?: boolean;
}

/** One GraphQL association row the eager read folds in. */
export interface GraphQLAssociation {
  number: number;
  authorAssociation?: string;
  author?: { login?: string };
  pullRequest: boolean;
}

/** One GraphQL issue node. */
export interface GraphQLIssue {
  number: number;
  title: string;
  labels?: { nodes?: Array<{ name: string }> };
}

/** The GraphQL eager read's answer. */
export type ForgeEagerRead =
  | {
      ok: true;
      openPrs: Array<Record<string, unknown>>;
      mergedPrs: Array<Record<string, unknown>>;
      openIssues: Array<Record<string, unknown>>;
      associations: GraphQLAssociation[];
    }
  | { ok: false; failure?: ShellResult; malformed?: boolean };

/** One association entry `guardForgeTitles` reads. */
export interface GuardAssociation {
  association: string;
  login: string;
  pullRequest: boolean;
}

/** One urgency issue row. */
export interface UrgentIssue {
  number: number;
  title: string;
  label: string;
}

/** One retention assessment row plus the identity the sensor adds. */
export type RetentionAssessed = ReturnType<typeof assessUnit> & { id?: string; age_days?: number; offered?: boolean };

/** The schema runtime the sensor imports by name. */
export type SchemaRuntime = typeof schemaRuntime;

/** The continuation projection's answer shape. */
export interface ContinuationResult {
  ok: boolean;
  refusal?: string;
  continuation?: unknown;
}

/** The retention continuation row's own shape. */
export interface PendingTrimRow {
  unit: string;
  id?: string;
  state: string;
  reason: string | null;
  command: string;
  files: string[];
}

/** The forge state `readForgeState` answers. */
export interface ForgeState {
  openPrs: ForgePr[];
  mergedPrs: ForgePr[];
  openIssues: ForgeIssue[];
  observations: string[];
  available: boolean;
  degradations: Degradation[];
}

/** The git state `readGitState` answers. */
export interface GitState {
  branch: string;
  dirty: boolean;
  dirtyFiles: string[];
  ahead: number;
  observations: string[];
  porcelain: string;
  degradations: Degradation[];
}

/** The repository state `readRepositoryState` answers. */
export interface RepositoryState {
  status: string;
  snapshot_id: string | null;
  source_revision: string | null;
}

/** One phase-progress read. */
export interface PhaseProgress {
  current: string;
  total: number;
  completed: number;
  remaining: number;
}

/** One unit's review mark. */
export interface ReviewMark {
  sha: string | null;
  current: boolean;
}

/** One dependency-closure result. */
export interface DependencySet {
  blockers: Array<{ kind: string; id: string; scope: string; detail: string }>;
  observations: string[];
  merged: Set<string>;
  unmet: string[];
  buildOrder: string[];
  directDeps: (unit: Unit) => Array<string | undefined>;
  unmetFor: (unit: Unit) => string[];
  byId: Map<string, Unit>;
}

/** The branch-facts entry `branchUpstreamFacts` builds. */
export interface UpstreamFact {
  upstream: string | null;
  ahead: number;
  gone: boolean;
}

/** One crash-recovery branch row. */
export interface CrashBranch {
  branch: string;
  evidence: string;
  verdict: string;
  resume_command: string | null;
}

/** The crash-recovery block `readCrashRecovery` answers. */
export interface CrashRecovery {
  verdict: string;
  branches: CrashBranch[];
}

/** The hint-envelope read `loadHint` answers. */
export interface HintInfo {
  provided: boolean;
  code?: string;
  hint?: { state?: string; next?: { recommended?: string } };
}

/** The hint guard's answer. */
export interface HintGuard {
  degradations: Degradation[];
  observations: string[];
}

/** One `next` recommendation the resolver emits. */
export interface NextResolution {
  recommended: string;
  alternatives: string[];
  tier: string;
  kind: string;
  reason: string;
  candidate_count: number;
  suggested?: unknown[];
  continuation?: unknown;
}

/** One retention assessment row. */
export interface RetentionRow {
  unit: string;
  id: string;
  state: string;
  reason: string | null;
  trim: string[];
  writable: boolean;
  age_days?: number;
  offered: boolean;
}

/** One receipt-shaped row the projections carry. */
export interface ReceiptRow {
  unit: string;
  unitDir: string;
  stage: string;
  label: string;
  verdict: string;
  boundDigest: string | null;
  observedDigest: string | null;
  recommended: string;
  reason: string;
}

/** The sensor's own checkout — owns the schema runtime and the snapshot verifier. */
/** The repository being sensed. Read at dispatch time, not import time: the
 * sensor's module is cached after its first lazy load, so an import-time capture
 * would freeze the first caller's working directory and silently sense the wrong
 * repository on every later in-process run (issue #1008 R3's seam, where one
 * process runs many projects back to back). */
const PROJECT = () => process.cwd();

/** Bound for git/forge subprocesses, in milliseconds (E-38-5, suite-pinned). */
export const COMMAND_TIMEOUT_MS = 15_000;
/** Bound for forge (`gh`) calls, in milliseconds (E-38-5, suite-pinned). */
export const FORGE_TIMEOUT_MS = 10_000;
/**
 * Total wall-clock budget for the whole forge dimension, in milliseconds (F19).
 * `FORGE_TIMEOUT_MS` bounds ONE read; the dimension runs three reads eagerly and
 * a fourth lazily, so four sequential reads each paying their own bound priced a
 * poll at ~40s on a slow-but-alive forge. Every forge read draws from this one
 * shared budget instead, and the reads left over when it is spent answer the
 * declared timeout degradation without spawning — so a hanging forge costs one
 * bound, which is what the failure contract already promises.
 */
export const FORGE_DIMENSION_MS = 10_000;
/** The single fatal-invocation exit code (A:20; repo convention 1-2). */
export const FATAL_EXIT_CODE = 1;
/**
 * Cap on pre-execution verifier subprocess spawns per run (F20). Each sense is a
 * full `node` process against a unit's receipts; a pathological repository with
 * dozens of in-flight units priced one spawn per unit/stage with no bound. Past
 * the cap the row degrades by name instead of spawning, so the run stays bounded.
 */

const FIVE_STATES = ["idea", "defined", "planned", "in-progress", "done"];
/** The fixes table's own legend (issue #921): `pending` is registered, not
 *  triaged. It is a first-class fix status — read as itself, never mapped to
 *  `idea` and never treated as actionable work. The feature machine keeps its
 *  five states; a feature row carrying `pending` is still unknown there. */
const FIX_ONLY_STATES = ["pending"];
const FIX_STATES = [...FIVE_STATES, ...FIX_ONLY_STATES];
const OPEN_STATES = new Set(["defined", "planned", "in-progress"]);

const TIER_MAP = new Map([
  ["/discover-repository-state", "strong"],
  ["/resolve-repository-state", "strong"],
  ["/unit-lane", "strong"],
  ["/review-change", "strong"],
  ["/audit-pr", "strong"],
  ["/triage-issue", "strong"],
  ["/product-audit", "strong"],
  ["/execute-phase", "cheap"],
]);

const USAGE = `Usage: agentic-workflow workflow-status [OPTIONS]

Read-only workflow sensor: compute repository, roadmap, dependency, PR, finding,
and recovery state, then print the fixed Envelope v2 JSON on stdout.

Options:
  --json-only                  accepted no-op (output is already envelope-only)
  --last-envelope <json|path>  persisted hint envelope (inline JSON or a file path)
  --compact                    reduced envelope: a "done" row leaves
                               detail.features/detail.fixes only once its PR is
                               proven merged, and a finding's evidence memo is
                               reduced to a fingerprint. Every decision field
                               (next, startable_now, design_candidates,
                               workflow_observations, ...) is unchanged
  --help                       print this usage and exit 0
  --version                    print the schema package version and exit 0
`;

// ---------------------------------------------------------------------------
// Process helpers — never throw, always bounded.
// ---------------------------------------------------------------------------

/** Run a command, bounded, and return a structured result. Never throws. */
function shell(command: string, args: string[], { cwd = PROJECT(), timeout = COMMAND_TIMEOUT_MS }: { cwd?: string; timeout?: number } = {}): ShellResult {
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    timeout,
    maxBuffer: 16 * 1024 * 1024,
  });
  const err = result.error as (NodeJS.ErrnoException & { code?: string }) | undefined;
  const timedOut = err?.code === "ETIMEDOUT" || result.signal === "SIGTERM";
  return {
    ok: result.status === 0,
    status: result.status,
    stdout: (result.stdout ?? "").trim(),
    stderr: (result.stderr ?? "").trim(),
    missing: err?.code === "ENOENT",
    timedOut,
  };
}

/** `git` in the sensed repository. Returns the trimmed stdout, or null. */
const git = (...args: string[]): string | null => {
  const result = shell("git", args);
  return result.ok ? result.stdout : null;
};

/** One forge dimension's shared wall-clock budget (F19) — see `FORGE_DIMENSION_MS`. */
function forgeBudget(): ForgeBudget {
  return { remaining: FORGE_DIMENSION_MS, exhausted: false };
}

/**
 * `gh` in the sensed repository, bounded by both the per-call timeout and the
 * dimension's remaining budget. A read attempted after the budget is spent
 * answers a synthetic timeout (`timedOut: true`, no spawn), so the caller's
 * existing degradation path names it `unavailable-forge-timeout`.
 */
function ghBounded(budget: ForgeBudget, ...args: string[]): ShellResult {
  if (budget.remaining <= 0) {
    budget.exhausted = true;
    return { ok: false, status: null, stdout: "", stderr: "", missing: false, timedOut: true };
  }
  const started = Date.now();
  const result = shell("gh", args, { timeout: Math.min(FORGE_TIMEOUT_MS, budget.remaining) });
  budget.remaining -= Date.now() - started;
  if (result.timedOut) budget.exhausted = true;
  return result;
}

/**
 * Resolve a path under the sensed repository, or null when it escapes it. Every
 * filesystem read goes through this: a roadmap/fix-index cell becomes a path
 * segment, and repo content must never direct the sensor outside the project.
 *
 * The lexical prefix check alone is not confinement: an ancestor *directory*
 * symlink inside the project (`docs/features/<unit>` → elsewhere) keeps the
 * unresolved path under the root while the bytes come from outside it — the leaf
 * `lstat` in `readProject` only refuses a symlinked leaf (F21). The resolved
 * path is therefore re-checked against the resolved root; a path that cannot be
 * resolved (absent) reads as absent, never as an escape hatch.
 */
function projectPath(rel: unknown): string | null {
  if (typeof rel !== "string") return null;
  const abs = path.resolve(PROJECT(), rel);
  const prefix = PROJECT().endsWith(path.sep) ? PROJECT() : `${PROJECT()}${path.sep}`;
  if (!abs.startsWith(prefix)) return null;
  try {
    const realRoot = fs.realpathSync(PROJECT());
    const realPrefix = realRoot.endsWith(path.sep) ? realRoot : `${realRoot}${path.sep}`;
    return fs.realpathSync(abs).startsWith(realPrefix) ? abs : null;
  } catch {
    return null;
  }
}

/** Read a file under the sensed repository, or null when absent (or outside it). */
function readProject(rel: string): string | null {
  const abs = projectPath(rel);
  if (abs === null) return null;
  try {
    return fs.lstatSync(abs).isFile() ? fs.readFileSync(abs, "utf8") : null;
  } catch {
    return null;
  }
}

/**
 * The schema package this runner actually loads — its manifest, read from the
 * installed dependency and never from a repository path. The sensor publishes
 * the version of the contract its own runtime holds, which is the only value a
 * caller can act on: a checkout's `src/` may be ahead of the module in memory.
 */
let schemaManifest: Record<string, unknown> | null = null;
function schemaPackageManifest(): Record<string, unknown> {
  if (schemaManifest !== null) return schemaManifest;
  try {
    // `import.meta.resolve` answers the specifier this module actually loads
    // (the ESM condition); `createRequire` would walk the CJS one, which a
    // types+import-only package map does not define.
    const entry = fileURLToPath(import.meta.resolve("@gtrabanco/agentic-workflow-schema"));
    schemaManifest = JSON.parse(fs.readFileSync(path.join(path.dirname(path.dirname(entry)), "package.json"), "utf8"));
  } catch {
    schemaManifest = {};
  }
  return schemaManifest as Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Step 0 — Normalized Repository State
// ---------------------------------------------------------------------------

function readRepositoryState(): RepositoryState {
  const text = readProject("docs/workflow/REPOSITORY_STATE.md");
  if (text === null) {
    return { status: "missing", snapshot_id: null, source_revision: null };
  }
  // The ledger ships two canonical shapes and both are read: the snapshot table
  // (`| Status | \`frozen\` |`) and colon lines (`Status: frozen`, optionally bold).
  // Reading only the colon shape parsed every table-form ledger — this repository's
  // own frozen ledger and the shipped template — as `draft`, which blocked the whole
  // run on the substrate the sensor was shipped with.
  const field = (label: string): string | null => {
    const colon = new RegExp(`^\\s*\\*{0,2}${label}\\*{0,2}\\s*:\\s*(.+)$`, "m").exec(text)?.[1];
    if (colon) return colon;
    return new RegExp(`^\\s*\\|\\s*\\*{0,2}${label}\\*{0,2}\\s*\\|\\s*(.*?)\\s*\\|\\s*$`, "m").exec(text)?.[1] ?? null;
  };
  const clean = (value: string | null | undefined): string | null => value?.replace(/[`*]/g, "").replace(/\s*\([^)]*\)\s*$/, "").trim() || null;
  const declared = (clean(field("Status")) ?? "draft").toLowerCase();
  return {
    status: declared,
    snapshot_id: clean(field("Snapshot ID")) ?? clean(field("Snapshot id")) ?? clean(field("Snapshot")),
    source_revision: clean(field("Source revision")) ?? clean(field("Source")),
  };
}

// Feature 32 (P1) — only draft / contradicted / resolved block; missing is a
// non-blocking substrate notice, never a blocker.
const NRS_BLOCKING = new Set(["draft", "contradicted", "resolved"]);

// ---------------------------------------------------------------------------
// Step 1 — Git state
// ---------------------------------------------------------------------------

function readGitState(): GitState {
  const degradations: Degradation[] = [];
  const branchProbe = shell("git", ["branch", "--show-current"]);
  if (branchProbe.missing) {
    degradations.push({ source: "git", code: "unavailable-git-missing", detail: "the git binary was not found on PATH" });
    return { branch: "", dirty: false, dirtyFiles: [], ahead: 0, observations: ["git is unavailable — git-derived facts are omitted"], porcelain: "", degradations };
  }
  const branch = branchProbe.ok ? branchProbe.stdout : "";
  // One scan (F32): `-b` prefixes the porcelain body with the `##` branch header,
  // which carries the upstream's ahead/behind counts the separate `status -sb`
  // scan was paying a second spawn for. No `git fetch`: it writes remote-tracking
  // refs and FETCH_HEAD, and this sensor's contract is "performs no write of any
  // kind". `ahead` is advisory and reads the local upstream ref; a stale count is a
  // smaller cost than mutating a user's repo mid-rebase/mid-checkout.
  const status = git("status", "--porcelain=v1", "-b") ?? "";
  const lines = status === "" ? [] : status.split("\n");
  const header = lines[0]?.startsWith("## ") ? lines[0] : "";
  // Issue #727: a pending machine-owned ledger row (`machine-ledger-commit@1`,
  // LEDGERS.md) is not dirt this sensor reports — its writer is machinery, and a
  // model told it is uncommitted would commit what the policy forbids it to.
  const dirtyFiles: string[] = foreignStatusPaths(lines.filter((line) => line && !line.startsWith("## ")).join("\n"));
  const ahead = /\[ahead (\d+)/.exec(header)?.[1];
  const observations: string[] = [];
  if (dirtyFiles.length > 0) {
    observations.push(`${dirtyFiles.length} uncommitted change(s) on ${branch || "(detached)"}`);
  }
  if (ahead && Number(ahead) > 0) {
    observations.push(`branch ${branch} is ${ahead} commit(s) ahead of its upstream`);
  }
  return { branch, dirty: dirtyFiles.length > 0, dirtyFiles, ahead: ahead ? Number(ahead) : 0, observations, porcelain: dirtyFiles.join("\n"), degradations };
}

// ---------------------------------------------------------------------------
// Step 2 — Forge state
// ---------------------------------------------------------------------------

const FORGE_READS = {
  // Every list read carries its own `--limit`: `gh`'s default page is 30, and a
  // truncated page silently falsified the counts the envelope publishes (F35).
  openPrs: ["pr", "list", "--state", "open", "--json", "number,title,headRefName,url,statusCheckRollup", "--limit", "1000"],
  mergedPrs: ["pr", "list", "--state", "merged", "--limit", "20", "--json", "number,headRefName"],
  // The authoritative merge state for a PR outside the recent-merge window. The
  // `--limit 20` window above is a fast path, never evidence: reading its absence
  // as "unmerged" falsified every long-shipped unit's dependencies and produced
  // spurious substrate blockers. Read lazily — only a `done` row whose PR is
  // neither open nor recently merged needs it.
  openIssues: ["issue", "list", "--state", "open", "--json", "number,title,labels", "--limit", "1000"],
};

/**
 * A forge read failure degrades the whole dimension with one declared code. A
 * command that answered cleanly but whose stdout is not the expected JSON list is
 * a `malformed-answer`, never `no-network` — the real cause stays visible (F29).
 */
const degradationFor = (failure: Partial<ShellResult> = {}, malformed = false): string => {
  if (malformed) return "unavailable-forge-malformed-answer";
  if (failure.missing) return "unavailable-forge-missing-cli";
  if (failure.timedOut) return "unavailable-forge-timeout";
  if (/authenticat|401|credential|bad credentials/i.test(failure.stderr ?? "")) return "unavailable-forge-auth";
  return "unavailable-forge-no-network";
};

function readForgeState(budget: ForgeBudget = forgeBudget()): ForgeState {
  const observations: string[] = [];
  const degradations: Degradation[] = [];

  const readList = (key: keyof typeof FORGE_READS): ForgeListRead => {
    const result = ghBounded(budget, ...FORGE_READS[key]);
    if (!result.ok) return { data: [], available: false, failure: result };
    // A clean exit with unparsable stdout is its own cause; a well-formed
    // non-array is not a usable list at all. Both degrade by name rather than
    // throwing a later `.map` into a fatal exit (F29/F30).
    let parsed: unknown;
    try {
      parsed = JSON.parse(result.stdout);
    } catch {
      return { data: [], available: false, malformed: true };
    }
    if (!Array.isArray(parsed)) return { data: [], available: false, malformed: true };
    return { data: parsed, available: true };
  };

  // Step 2 — forge state. Issue #975 S2 (D3): the four eager REST reads (open
  // PRs, the recent-merge window, open issues, the association block) fold into
  // ONE GraphQL call — measured 0.76–1.2s against ~2.8s of REST. The REST reads
  // stay as the declared fallback: a forge that refuses or cannot answer the
  // GraphQL query (an old `gh`, a fixture shim that answers only REST argv) is
  // read the old way, so the same facts and the same degradation codes answer
  // either path. The shared FORGE_DIMENSION_MS budget bounds the dimension.
  const policy = readContentGuardPolicy({ projectDir: PROJECT() });
  for (const code of policy.degradations) {
    degradations.push({
      source: "content-guard",
      code,
      detail: "the author-provenance policy could not be read; the strictest default is in force",
    });
  }
  const eager = readForgeEagerGraphQL(budget);
  if (eager.ok) {
    const associations = new Map<number, GuardAssociation>(eager.associations.map((row) => [row.number, {
      association: row.authorAssociation ?? "NONE",
      login: row.author?.login ?? "",
      pullRequest: Boolean(row.pullRequest),
    }]));
    return {
      openPrs: guardForgeTitles(eager.openPrs as unknown as ForgePrRow[], {
        source: "pr-title",
        associations,
        policy: policy.policy,
        degradations,
      }) as unknown as ForgePr[],
      mergedPrs: eager.mergedPrs as unknown as ForgePr[],
      openIssues: guardForgeTitles(eager.openIssues as unknown as ForgeIssueRow[], {
        source: "issue-title",
        associations,
        policy: policy.policy,
        degradations,
      }) as unknown as ForgeIssue[],
      observations,
      available: true,
      degradations,
    };
  }
  // The GraphQL eager read answered a real failure (never a missing `gh`: that
  // degrades the whole dimension by name). Fall back to the REST reads, which
  // carry their own degradation codes; the failure itself is recorded so the
  // GraphQL path's health stays visible.
  const first = readList("openPrs");
  if (!first.available) {
    const code = degradationFor(first.failure ?? {}, first.malformed);
    degradations.push({ source: "forge", code, detail: "forge reads are unavailable; forge-derived sections are omitted" });
    observations.push(`forge unavailable (${code})`);
    return { openPrs: [], mergedPrs: [], openIssues: [], observations, available: false, degradations };
  }

  const mergedPrs = readList("mergedPrs");
  const openIssues = readList("openIssues");
  if (!mergedPrs.available || !openIssues.available) {
    const failed = !mergedPrs.available ? mergedPrs : openIssues;
    const code = degradationFor(failed.failure ?? {}, failed.malformed);
    degradations.push({ source: "forge", code, detail: "a partial forge read failed; affected sections are omitted" });
    observations.push(`forge partially unavailable (${code})`);
  }
  // The author association arrives over one paginated REST call: the pinned `gh`
  // has no `authorAssociation` JSON field, and `--paginate` walks the pages inside
  // a single child process bounded by the same forge budget.
  const associationArgs: Record<string, unknown> = {
    owner: "{owner}",
    name: "{repo}",
    spawn: (args: string[]) => {
      const result = ghBounded(budget, ...args);
      return {
        status: result.status,
        stdout: result.stdout,
        stderr: result.stderr,
        error: result.missing ? { code: "ENOENT" } : result.timedOut ? { code: "ETIMEDOUT" } : undefined,
      };
    },
  };
  const associations = openIssues.data.length === 0
    ? { associations: new Map<number, GuardAssociation>(), degradation: null as string | null }
    : (collectAssociations(associationArgs) as { associations: Map<number, GuardAssociation>; degradation: string | null });
  if (associations.degradation !== null) {
    degradations.push({
      source: "content-guard",
      code: associations.degradation,
      detail: "author associations are unavailable; the affected content is excluded rather than assumed trusted",
    });
  }
  return {
    openPrs: guardForgeTitles(first.data as unknown as ForgePrRow[], {
      source: "pr-title",
      associations: associations.associations,
      policy: policy.policy,
      degradations,
    }) as unknown as ForgePr[],
    mergedPrs: mergedPrs.data as unknown as ForgePr[],
    openIssues: guardForgeTitles(openIssues.data as unknown as ForgeIssueRow[], {
      source: "issue-title",
      associations: associations.associations,
      policy: policy.policy,
      degradations,
    }) as unknown as ForgeIssue[],
    observations,
    available: true,
    degradations,
  };
}

/**
 * The one GraphQL eager read (issue #975 S2, D3): open PRs, the recent-merge
 * window (`last: 20`, merged, newest first), open issues with labels, and the
 * association block — every fact the four REST reads answered, in one `gh api
 * graphql` spawn. `repository(owner:..., name:...)` uses `gh`'s own `{owner}`
 * and `{repo}` placeholders: `gh api` expands them from the current remote, so
 * the query travels with the repo's identity and no git spawn is needed here.
 *
 * A non-zero exit is a failure (`ok: false`) — never a crash: the caller
 * falls back to the REST reads and names the cause by its own declared code.
 */
// One line on purpose: `gh api graphql -f query=…` takes the query as one argv
// value, and a spawn-census probe logs argv per line.
const FORGE_GRAPHQL = [
  "query($owner: String!, $name: String!) {",
  "repository(owner: $owner, name: $name) {",
  "openPrs: pullRequests(states: OPEN, first: 100) { nodes { number title headRefName url statusCheckRollup { state } authorAssociation author { login } } }",
  "mergedPrs: pullRequests(states: MERGED, first: 20, orderBy: { field: UPDATED_AT, direction: DESC }) { nodes { number headRefName } }",
  "openIssues: issues(states: OPEN, first: 100) { nodes { number title labels(first: 20) { nodes { name } } } }",
  "associations: issues(states: OPEN, first: 100) { nodes { number authorAssociation author { login } } }",
  "}",
  "}",
].join(" ");

function readForgeEagerGraphQL(budget: ForgeBudget): ForgeEagerRead {
  // `-F` (typed) is what expands gh's `{owner}`/`{repo}` placeholders — `-f`
  // passes them as literal strings and GitHub answers NOT_FOUND.
  const result = ghBounded(budget, "api", "graphql", "-f", `query=${FORGE_GRAPHQL}`, "-F", "owner={owner}", "-F", "name={repo}");
  if (!result.ok) return { ok: false, failure: result };
  let parsed: { data?: { repository?: Record<string, unknown> } } | null;
  try {
    parsed = JSON.parse(result.stdout) as { data?: { repository?: Record<string, unknown> } };
  } catch {
    return { ok: false, malformed: true };
  }
  const repository = parsed?.data?.repository;
  if (repository === null || typeof repository !== "object" || repository === undefined) return { ok: false, malformed: true };
  const nodes = (block: unknown): unknown[] | null => {
    const nodes_ = (block as { nodes?: unknown } | null | undefined)?.nodes;
    return Array.isArray(nodes_) ? nodes_ : null;
  };
  const openPrs = nodes(repository.openPrs);
  const mergedPrs = nodes(repository.mergedPrs);
  const openIssues = nodes(repository.openIssues);
  const associations = nodes(repository.associations);
  if (openPrs === null || mergedPrs === null || openIssues === null || associations === null) {
    return { ok: false, malformed: true };
  }
  // The GraphQL labels shape (`labels: {nodes: [{name}]}`) folds into the flat
  // `{name}` list the REST answer carried, so every consumer reads one shape.
  // The PR rows ride the `openPrs` block (Issue has no `pullRequest` field), so
  // their author associations join the issues' association list here.
  return {
    ok: true,
    openPrs: openPrs as Array<Record<string, unknown>>,
    mergedPrs: mergedPrs as Array<Record<string, unknown>>,
    openIssues: (openIssues as GraphQLIssue[]).map((issue) => ({
      ...issue,
      labels: Array.isArray(issue?.labels?.nodes) ? issue.labels!.nodes : [],
    })),
    associations: [
      ...(associations as Array<Record<string, unknown>>).map((row) => ({ ...row, pullRequest: false })),
      ...(openPrs as Array<Record<string, unknown>>).map((pr) => ({
        number: pr.number as number,
        authorAssociation: pr.authorAssociation as string | undefined,
        author: pr.author as { login?: string } | undefined,
        pullRequest: true,
      })),
    ] as GraphQLAssociation[],
  };
}

/**
 * The one door forge text walks before it is stored (issue #470): a title is
 * either the sanitized text or nothing, and every decision is declared — an
 * excluded title is never silently dropped, a stripped one never silently
 * rewritten.
 */
/** One row the title guard maps: a forge PR/issue row's join key and title. */
export interface ForgeTitleRow {
  number: number;
  title?: unknown;
  [key: string]: unknown;
}

function guardForgeTitles(
  items: ForgeTitleRow[],
  { source, associations, policy, degradations = [] }: {
    source: string;
    associations: Map<number, GuardAssociation>;
    policy: ReturnType<typeof readContentGuardPolicy>["policy"];
    degradations?: Degradation[];
  },
): ForgeTitleRow[] {
  return items.map((item) => {
    const author = associations.get(item.number) ?? null;
    const decision = guardForgeContent({
      source,
      id: item.number,
      author: author?.login ?? null,
      association: author?.association ?? null,
      text: typeof item.title === "string" ? item.title : "",
      policy,
    } as Parameters<typeof guardForgeContent>[0]);
    if (decision.verdict !== "allowed" || decision.removals.length > 0) {
      degradations.push({
        source: "content-guard",
        code: decision.verdict === "allowed" ? "stripped-forge-content" : "excluded-forge-content",
        detail: decision.degradations.join(" ") || `${source}-${item.number}-${decision.reason}`,
      });
    }
    return { ...item, title: decision.text ?? "" };
  });
}

// ---------------------------------------------------------------------------
// Step 3 — Urgency (labels-only) + the in-flight unit's interruptibility facts
// ---------------------------------------------------------------------------

function readUrgency(issues: ForgeIssue[]): UrgentIssue[] {
  const issues_: UrgentIssue[] = [];
  for (const issue of issues) {
    const names = (issue.labels ?? []).map((label) => (typeof label === "string" ? label : label.name));
    const label = names.includes("urgent") ? "urgent" : names.includes("fix-next") ? "fix-next" : null;
    if (label) issues_.push({ number: issue.number, title: issue.title, label });
  }
  issues_.sort((a, b) => a.number - b.number);
  return issues_;
}

// ---------------------------------------------------------------------------
// Step 4/5 — Roadmap + fix index parsing and the dependency closure
// ---------------------------------------------------------------------------

/**
 * Split a markdown table row into cells, honoring `\|` escapes: a cell may carry a
 * literal pipe (prose, a code fragment), and splitting on it misaligned every column
 * after it — the fix-now projection then read prose fragments as its severity/axis.
 */
const cellsOf = (line: string): string[] => line
  .replace(/\\\|/g, "\u0000")
  .split("|")
  .map((cell) => cell.replace(/\u0000/g, "|").trim());

/** The status cell's parsed shape. */
export interface ParsedStatus {
  status: string;
  raw: string;
  unknown: boolean;
  pr: UnitPr | null;
}

/** Parse one status cell into `{status, raw, unknown, pr}`. */
function parseStatus(cell: string, allowed: readonly string[] = FIVE_STATES): ParsedStatus {
  const raw = cell.replace(/`/g, "").trim();
  const prMatch = raw.match(/\[(?:PR )?#(\d+)(?: open)?\]\((https?:\/\/[^)]+)\)/) ?? raw.match(/\[PR #(\d+) open\]/);
  const token = raw.match(/^([a-z][a-z-]*)/i)?.[1]?.toLowerCase() ?? raw.toLowerCase();
  const pr = prMatch ? { number: Number(prMatch[1]), url: prMatch[2] ?? null } : null;
  if (allowed.includes(token)) return { status: token, raw, unknown: false, pr };
  return { status: "idea", raw, unknown: true, pr };
}

function parseRoadmap(text: string | null): Unit[] {
  const units: Unit[] = [];
  if (!text) return units;
  for (const line of text.split("\n")) {
    if (!line.trimStart().startsWith("|")) continue;
    const cells = cellsOf(line).slice(1, -1);
    if (cells.length < 4) continue;
    const [nn, slugCell, statusCell, depsCell] = cells;
    if (!/^\d+$/.test(nn)) continue;
    const slug = slugCell.replace(/`/g, "").trim();
    if (!slug || slug === "Slug") continue;
    const parsed = parseStatus(statusCell);
    units.push({
      kind: "feature",
      nn,
      slug,
      id: `${nn}-${slug}`,
      status: parsed.status,
      rawStatus: parsed.raw,
      statusUnknown: parsed.unknown,
      pr: parsed.pr,
      deps: (depsCell === "—" || depsCell === "-" || depsCell === "") ? [] : depsCell.split(/[\s,]+/).filter(Boolean),
    });
  }
  return units;
}

function parseFixIndex(text: string | null): Unit[] {
  const units: Unit[] = [];
  if (!text) return units;
  for (const line of text.split("\n")) {
    if (!line.trimStart().startsWith("|")) continue;
    const cells = cellsOf(line).slice(1, -1);
    if (cells.length < 3) continue;
    const [issueCell, topicCell, statusCell] = cells;
    const issueNumber = /(\d+)/.exec(issueCell)?.[1];
    if (!issueNumber) continue;
    const topic = topicCell.replace(/`/g, "").trim();
    if (!topic || /^topic$/i.test(topic)) continue;
    const parsed = parseStatus(statusCell, FIX_STATES);
    units.push({
      kind: "fix",
      issue: Number(issueNumber),
      id: `fix-${issueNumber}`,
      slug: topic,
      status: parsed.status,
      rawStatus: parsed.raw,
      statusUnknown: parsed.unknown,
      pr: parsed.pr,
      deps: [],
    });
  }
  return units;
}

/**
 * Merge detection. A `done` row asserts its linked PR closed; the one negative the
 * forge can prove is that the PR is still OPEN — and an open PR is NOT met.
 *
 * The recently-merged window is a fast path, never evidence: its ABSENCE is
 * never read as "unmerged" — that falsified every long-shipped unit's
 * dependencies and produced spurious substrate blockers across the roadmap.
 *
 * Issue #975 S2 (D3): the authoritative `--state all` read is GONE from every
 * poll — the owner accepted the merge-resolution semantics change it bought for
 * wall-clock. A done PR neither open nor inside the window resolves
 * optimistically merged, and the resolution leaves its window note in the
 * observations so the echo stays declared; the PR-494 class (a CLOSED-unmerged
 * outside-window PR read as merged) is the recorded, accepted degradation.
 */
function makeMergeResolver(forge: ForgeState): (unit: Unit) => boolean {
  const openNumbers = new Set((forge.openPrs ?? []).map((pr) => pr.number));
  const recentMerged = new Set((forge.mergedPrs ?? []).map((pr) => pr.number));
  let noted = false;
  const noteWindow = () => {
    if (noted) return;
    noted = true;
    (forge.observations ?? []).push(
      "merge state outside the recent-merge window resolved optimistically merged — the authoritative all-states read is windowed away (975 S2/D3)",
    );
  };
  return (unit: Unit) => {
    if (unit.status !== "done") return false;
    if (!unit.pr) return true;
    if (openNumbers.has(unit.pr.number)) return false;
    if (recentMerged.has(unit.pr.number)) return true;
    noteWindow();
    return true;
  };
}

const byNumber = (units: Unit[]): Map<string, Unit> => {
  const map = new Map<string, Unit>();
  for (const unit of units) {
    if (unit.kind === "feature") map.set(String(Number(unit.nn)), unit);
  }
  return map;
};

/** Step 5 — transitive dependency closure + substrate inconsistencies. */
function computeDependencies(units: Unit[], mergeResolver: (unit: Unit) => boolean): DependencySet {
  const featureByNumber = byNumber(units);
  const byId = new Map(units.map((unit) => [unit.id, unit] as [string, Unit]));
  const merged = new Set(units.filter((unit) => mergeResolver(unit)).map((unit) => unit.id));
  const blockers: Array<{ kind: string; id: string; scope: string; detail: string }> = [];
  const observations: string[] = [];

  const directDeps = (unit: Unit): Array<string | undefined> => unit.deps
    .map((dep) => featureByNumber.get(String(Number(dep)))?.id)
    .filter(Boolean);

  const unmetFor = (unit: Unit): string[] => (directDeps(unit) as string[]).filter((depId) => !merged.has(depId));

  // Cycle detection over the direct edges.
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const cycleNodes = new Set<string>();
  const visit = (unit: Unit) => {
    if (visiting.has(unit.id)) { cycleNodes.add(unit.id); return; }
    if (visited.has(unit.id)) return;
    visiting.add(unit.id);
    for (const depId of directDeps(unit)) {
      const dep = depId ? byId.get(depId) : undefined;
      if (dep) visit(dep);
    }
    visiting.delete(unit.id);
    visited.add(unit.id);
  };
  for (const unit of units) visit(unit);
  for (const id of cycleNodes) {
    blockers.push({ kind: "substrate", id, scope: "unit", detail: `dependency cycle involving ${id}` });
  }

  // A `done` row whose own deps are not merged is an inconsistency.
  for (const unit of units) {
    if (unit.status !== "done") continue;
    const unmet = unmetFor(unit);
    if (unmet.length > 0) {
      blockers.push({
        kind: "substrate",
        id: unit.id,
        scope: "unit",
        detail: `${unit.id} is done but its dependencies are unmerged: ${unmet.join(", ")}`,
      });
    }
  }

  const unmet: string[] = [];
  const buildOrder: string[] = [];
  // One derivation (F27): the per-unit chain helper is the single source for both
  // `dependencies.build_order` (the deduped union) and `blocked_units[id].build_order`
  // (the same chain), so the two projections can never diverge again.
  const dependencyApi = { merged, byId, directDeps, unmetFor };
  for (const unit of units) {
    const unmetDeps = unmetFor(unit);
    if (unmetDeps.length > 0) {
      unmet.push(unit.id, ...unmetDeps);
      buildOrder.push(...dependencyBuildOrder(unit, dependencyApi));
    }
  }
  return {
    blockers,
    observations,
    merged,
    unmet: [...new Set(unmet)],
    buildOrder: [...new Set(buildOrder)],
    directDeps,
    unmetFor,
    byId,
  };
}

// ---------------------------------------------------------------------------
// Step 6a — pre-execution receipt sensing (subprocess to the snapshot verifier)
// ---------------------------------------------------------------------------

/**
 * The newest receipt block for a stage, or null — the contract module's parser, so
 * the sensor and the verifier can never disagree about the grammar (F25).
 */
function newestReceipt(progressText: string | null, stage: string) {
  return parseReceipts(progressText ?? "").filter((receipt) => receipt.stage === stage).pop() ?? null;
}

/** The regular files of one unit folder (issue #651's matrix classification). */
function unitFiles(dir: string): string[] {
  const abs = path.join(PROJECT(), dir);
  try {
    return fs
      .readdirSync(abs, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name);
  } catch {
    return [];
  }
}

function unitDirFor(unit: Unit): string | null {
  const slug = String(unit.slug ?? "");
  if (!SAFE_SEGMENT.test(slug)) return null;
  return unit.kind === "fix" ? `docs/fix/${unit.issue}-${slug}` : `docs/features/${unit.id}`;
}

/** A roadmap/fix-index slug becomes a path segment: anything that could leave the
 *  repository is refused, and the unit is reported instead of read.
 *  (retired pre-execution receipt sensing — SAFE_SEGMENT kept for unitDirFor) */
const SAFE_SEGMENT = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

function recommendedFor(label: string, unit: Unit): string {
  return `/unit-lane ${unit.id}`;
}

// ---------------------------------------------------------------------------
// Step 7-9 — phase progress, review marks, fix-now fold ledger
// ---------------------------------------------------------------------------

function readPhaseProgress(unitDir: string): PhaseProgress | null {
  const tasks = readProject(path.join(unitDir, "TASKS.md")) ?? readProject(path.join(unitDir, "SPEC.md"));
  if (!tasks) return null;
  // Fence-aware phase reader (unit 84, issue #315 S3 pin): a fenced block
  // inside a phase body never truncates it and never counts a checkbox — the
  // fence-blind level-2 splits this replaces are the F37/F38/F39 class.
  const lines = tasks.split(/\r?\n/);
  const fenced: boolean[] = new Array(lines.length).fill(false);
  const boundaries: number[] = [];
  const phaseStarts: Array<{ phase: string; index: number }> = [];
  let fence: ReturnType<typeof openFence> = null;
  lines.forEach((line, index) => {
    const trimmed = line.trim();
    const opened = openFence(trimmed);
    if (fence !== null) {
      if (closesFence(trimmed, fence)) fence = null;
      fenced[index] = true;
      return;
    }
    if (opened !== null) {
      fence = opened;
      fenced[index] = true;
      return;
    }
    if (/^##\s+/.test(line)) boundaries.push(index);
    const heading = /^##\s+(P\d+)\s+—/.exec(line);
    if (heading !== null) phaseStarts.push({ phase: heading[1], index });
  });
  if (phaseStarts.length === 0) return null;
  const boxes: boolean[] = [];
  lines.forEach((line, index) => {
    if (fenced[index]) return;
    const box = /^\s*-\s*\[( |x|X)\]/.exec(line);
    if (box !== null) boxes.push(box[1].toLowerCase() === "x");
  });
  const done = boxes.filter(Boolean).length;
  const sectionOf = (phase: string): string => {
    const start = phaseStarts.find((entry) => entry.phase === phase);
    if (start === undefined) return "";
    const next = boundaries.find((index) => index > start.index);
    const end = next === undefined ? lines.length : next;
    const body = [];
    for (let index = start.index + 1; index < end; index += 1) {
      if (!fenced[index]) body.push(lines[index]);
    }
    return body.join("\n");
  };
  const current = phaseStarts.map((entry) => entry.phase).find((phase) => /^\s*-\s*\[ \]/m.test(sectionOf(phase))) ?? (phaseStarts.at(-1) as { phase: string }).phase;
  // `tasks_from_boundary`: the unticked boxes left in the current phase — the fact
  // `detail.urgent.interruptibility` publishes as a count, never as `null`.
  const remaining = [...sectionOf(current).matchAll(/^\s*-\s*\[ \]/gm)].length;
  return { current, total: phaseStarts.length, completed: done, remaining };
}

/**
 * The paths a pre-execution review binds: the stage's artifact files plus the
 * governing authorities. Derived from the contract module the verifier also reads
 * — `pre-execution-review`'s `SNAPSHOT.md` is the owner of record for the set, and
 * step 8 orders currency over exactly these paths — so the sensor can never bind a
 * different set than the verifier (F24).
 */
const REVIEW_STAGE_ARTIFACTS = Object.fromEntries(
  Object.entries(STAGE_ARTIFACTS).map(([stage, rows]) => [stage, rows.map((row) => row.file)]),
);
const REVIEW_CONTEXT_PATHS = CONTEXT_SOURCES.map((source) => source.file);
const boundPathsFor = (unitDir: string, stage: string): string[] => [
  ...(REVIEW_STAGE_ARTIFACTS[stage] ?? REVIEW_STAGE_ARTIFACTS.plan).map((file) => `${unitDir}/${file}`),
  ...REVIEW_CONTEXT_PATHS,
];

/**
 * Issue #822 — the repair-receipt continuation signal.
 *
 * When a `fold-findings:repair` marker naming the head with a currency-granting
 * route (`CURRENCY_ROUTES`) and no open blocker sits in a merge-gate PR's
 * comments (the PR is open, so the unit is at the merge gate), the audit-pr
 * continuation is observable: `/review-change` first (the recorded owner
 * order, D2) and `/audit-pr` the cited alternative join `next.alternatives`.
 *
 * The observation is **content-free**, by feature 38's pinned A:7 invariant:
 * every forge read stays on an explicit `--json` field list that never
 * requests `body`/`comment`, so no third-party text enters the sensor. The
 * marker is a closed-format single comment the fold itself posted, and the
 * forge's `in:comments` search proves the marker's attribute tokens —
 * `sha=<pr-head>`, `route=<currency route>`, `open=0` — appear there; the
 * high-entropy head SHA makes the match specific. The merge gate's own
 * re-derivation (`judgeRepair`, audit-pr step 1) stays the currency
 * authority; this surface publishes exactly the fact the forge proved.
 *
 * Each read draws from the forge dimension's shared budget like every other
 * forge read: a spent budget answers the synthetic timeout without spawning,
 * a failed read degrades by name (`degradationFor`'s codes), and a malformed
 * answer is its own cause — the sensor exits 0 on all of them and names the
 * omitted signal, never crashes (F19/F29/F30 contract).
 *
 * Accepted residual: presence semantics — the search proves a currency
 * marker AT this head, not that it is the newest marker in comment order. Two
 * contradictory markers at one head are a fold-path defect the merge gate
 * re-derivation rejects; the sensor publishes an advisory alternative, never
 * a verdict.
 */
function readRepairContinuationSignal(budget: ForgeBudget, forge: ForgeState, units: Unit[]): { continuations: string[]; observations: string[]; degradations: Degradation[] } {
  const observations: string[] = [];
  const degradations: Degradation[] = [];
  const continuations: string[] = [];
  for (const unit of units) {
    if (unit.status !== "done" || !unit.pr) continue;
    const unitPr = unit.pr;
    if (!(forge.openPrs ?? []).some((pr) => pr.number === unitPr.number)) continue;
    const label = `PR #${unitPr.number}`;
    const headRead = ghBounded(budget, "pr", "view", String(unitPr.number), "--json", "headRefOid");
    if (!headRead.ok) {
      degradations.push({
        source: "forge",
        code: degradationFor(headRead.failure ?? {}, headRead.malformed),
        detail: `${label}'s head read failed; the audit-pr continuation signal is omitted`,
      });
      continue;
    }
    let head: unknown = null;
    try { head = JSON.parse(headRead.stdout)?.headRefOid ?? null; } catch { head = null; }
    if (typeof head !== "string" || head.length !== 40) {
      degradations.push({
        source: "forge",
        code: "unavailable-forge-malformed-answer",
        detail: `${label}'s head read was not the expected JSON; the continuation signal is omitted`,
      });
      continue;
    }
    const granted = [];
    for (const route of CURRENCY_ROUTES) {
      if (repairCurrencyPresent(budget, forge, unit, head as string, route, degradations)) granted.push(route);
    }
    if (granted.length > 0) {
      observations.push(`${label}'s marker (${granted.join(" | ")}) grants merge currency at the head — /audit-pr joins /review-change as continuations`);
      continuations.push("/review-change", "/audit-pr");
    }
  }
  return { continuations: [...new Set(continuations)], observations, degradations };
}

/** The forge search text: the marker's own attribute tokens plus GitHub's
 *  doc qualifier. It lives off any `--json` field-list line — feature 38's
 *  A:7 scan is scoped to those (F28), where GitHub's qualifier word is the
 *  scanner's token, never a forge text read. */
const markerSearchText = (head: string, route: string): string => `sha=${head} route=${route} open=0 in:comments`;

/** True when the forge search proves a head-naming currency marker on `unit`'s
 *  PR; `false` on absence, with any read failure recorded as a degradation,
 *  so one muted false keeps the signal honest. */
function repairCurrencyPresent(budget: ForgeBudget, forge: ForgeState, unit: Unit, head: string, route: string, degradations: Degradation[]): boolean {
  const found = ghBounded(
    budget, "pr", "list", "--state", "open", "--limit", "1000",
    "--search", markerSearchText(head, route), "--json", "number",
  );
  if (!found.ok) {
    if (degradations) {
      degradations.push({
        source: "forge",
        code: degradationFor(found.failure ?? {}, found.malformed),
        detail: `PR #${unit.pr?.number}'s currency-marker search failed; the audit-pr continuation signal is omitted`,
      });
    }
    return false;
  }
  let hits: unknown = null;
  try { hits = JSON.parse(found.stdout); } catch { hits = null; }
  if (!Array.isArray(hits)) {
    if (degradations) {
      degradations.push({ source: "forge", code: "unavailable-forge-malformed-answer", detail: `PR #${unit.pr?.number}'s currency-marker search was not the expected JSON; the continuation signal is omitted` });
    }
    return false;
  }
  return hits.some((hit) => (hit as { number?: number })?.number === unit.pr?.number);
}

/**
 * The head a review mark names, from whichever carrier owns it (#308 §Scope 3).
 * A migrated unit writes the `review-mark@1` row into its own `## Log` as an `R`
 * line; a legacy unit keeps it in `review-findings.md`. The doc is probed first and
 * the side file is the fallback — never both, which is what makes the collapse real.
 * The mark's row shape stays owned by `LEDGERS.md` §review-mark@1; this reads it.
 */
function reviewMark(unitDir: string): { sha: string | null; carrier: "doc" | "ledger" } | null {
  const doc = readProject(path.join(unitDir, "SPEC.md"));
  // The migrated marker is `## Findings`, the same predicate `findingsCarrier` uses:
  // a unit with the section never reads the side file, so one carrier answers for
  // the rows, the marks and the fold history alike. The predicate is the shared
  // fence-aware section reader, not a `/m` regex — a legacy unit that quotes the
  // re-cut shape inside a fenced sample is not a migrated unit (F45).
  if (doc !== null && sectionBounds(doc, "Findings") !== null) {
    // One grammar for the whole carrier: `parseLog` is anchored on the published
    // `- **R<n>** — …` line shape and fence-aware, so a prose mention of an `R`
    // token and a forged line inside a fenced block are text, never marks (F37).
    const marks = parseLog(doc).lines.filter((line) => line.kind === "R");
    if (marks.length === 0) return { sha: null, carrier: "doc" };
    const sha = /HEAD ([0-9a-f]{40})/.exec(marks[marks.length - 1].body)?.[1] ?? null;
    return { sha, carrier: "doc" };
  }
  const ledger = readProject(path.join(unitDir, "review-findings.md"));
  if (!ledger) return null;
  const mark = ledger.split("\n").find((line) => line.startsWith("| REVIEW-RAN"));
  if (!mark) return null;
  return { sha: /HEAD ([0-9a-f]{40})/.exec(mark)?.[1] ?? null, carrier: "ledger" };
}

/**
 * Issue #972 (S9) — the one-shot route signal.
 *
 * `triage-issue` quotes the organic `one-shot` route first when six conditions
 * could hold (S8); the sensor carries the matching reachable-when fact of its
 * own: two of the six are already projected here, so the sensor only has to
 * read them rather than judge anything.
 *
 *   - `detail.size_tier.size_tier === "small"` (step 8b) — a few paths, all
 *     inert or trivially executable; `prose` and `large` both disqualify.
 *   - a dedicated pre-spec (`docs/pre-spec/<id>.md`) whose `pre-spec@1` block
 *     declares `questions: none` — the evidence the "no pending design
 *     decision" condition is stated from (`skills/triage-issue/references/ISSUE_PROCESS.md`).
 *
 * When both hold, `/one-shot` joins `next.alternatives` — the published array
 * (D2b), additive, never a `next.recommended` rewrite and never a new field.
 * When the route is *not* quoted the reason is stated once in
 * `detail.workflow_observations` (a condition is unmet), never a silent skip:
 * the same posture the triage presentation carries.
 */
const ONE_SHOT_ROUTE = "/one-shot";

/** The `pre-spec@1` block's `questions:` field for one pre-spec text, or null. */
function preSpecQuestions(text: unknown): string | null {
  if (typeof text !== "string") return null;
  const block = [...text.matchAll(/```[a-z]*\n([\s\S]*?)```/gu)].map((match) => match[1]).find(
    (body) => body.split("\n")[0].trim() === "pre-spec@1",
  );
  if (block === undefined) return null;
  const line = block.split("\n").map((entry) => entry.trim()).find((entry) => entry.startsWith("questions:"));
  if (line === undefined) return null;
  return line.slice("questions:".length).trim();
}

/** The first dedicated pre-spec under `docs/pre-spec/`, newest name, or null. */
function newestPreSpec(): { rel: string; questions: string | null } | null {
  let names: string[] = [];
  try {
    names = fs.readdirSync(path.join(PROJECT(), "docs", "pre-spec"), { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
      .map((entry) => entry.name)
      .sort();
  } catch {
    names = [];
  }
  if (names.length === 0) return null;
  const rel = path.join("docs", "pre-spec", names[names.length - 1]);
  return { rel, questions: preSpecQuestions(readProject(rel)) };
}

/**
 * The signal itself: quoted when both conditions hold, else the unmet condition
 * named. Returns `{ quoted, observation }` — never a command the resolver's own
 * decision would be rewritten into.
 */
function oneShotRouteSignal(sizeTier: { size_tier?: string } | null | undefined): { quoted: boolean; observation: string } {
  const tier = sizeTier?.size_tier ?? null;
  if (tier !== "small") {
    return { quoted: false, observation: `one-shot route not quoted — size_tier is \`${tier ?? "unknown"}\`, not small` };
  }
  const preSpec = newestPreSpec();
  if (preSpec === null) {
    return { quoted: false, observation: "one-shot route not quoted — no pre-spec under docs/pre-spec/ evidences the conditions" };
  }
  if (preSpec.questions === null || !/^none\b/u.test(preSpec.questions)) {
    return { quoted: false, observation: `one-shot route not quoted — ${preSpec.rel} declares no \`questions: none\`` };
  }
  return { quoted: true, observation: `one-shot route quoted — size_tier small and ${preSpec.rel} declares \`questions: none\`` };
}

/** One level-2 section's body (after its heading line), or null when it is absent. */
function sectionRange(text: string, name: string): [number, string] | null {
  const bounds = sectionBounds(text, name);
  if (bounds === null) return null;
  const after = text.indexOf("\n", bounds[0]) + 1;
  return [bounds[0], text.slice(after, bounds[1])];
}


/**
 * The unit doc with the two collapsed-carrier sections (`## Findings`, `## Log`)
 * cut out — the bytes a review mark is NOT allowed to have changed. A migrated
 * unit writes its marks and its OPEN rows into the bound `SPEC.md` itself, so a
 * check over the whole document aged every mark the moment it was committed (F38's
 * class, in the new carrier): the mark's own write must not void the mark.
 */
function docOutsideCarrierSections(text: string): string {
  let body = text;
  for (const name of ["Log", "Findings"]) {
    const bounds = sectionBounds(body, name);
    if (bounds === null) continue;
    body = `${body.slice(0, bounds[0])}${body.slice(bounds[1])}`;
  }
  // `git show` output arrives trimmed, the working-tree read does not: the final
  // newline is a transport artifact, never a bound-input edit, so both sides are
  // compared with their trailing whitespace normalized.
  return body.replace(/\s+$/, "");
}

/** Step 8 — the durable review mark's currency (ancestor + no later bound-input edit). */
function readReviewMark(unitDir: string, stage: string): { sha: string | null; current: boolean } | null {
  const found = reviewMark(unitDir);
  if (found === null) return null;
  const { sha, carrier } = found;
  if (!sha) return { sha: null, current: false };
  const ancestor = shell("git", ["merge-base", "--is-ancestor", sha, "HEAD"]).ok;
  // Currency is over the BOUND inputs, never the unit directory: the ledger the mark
  // lives in is not bound, and the commit that carries the mark touches it — scoping
  // the check to the unit dir aged every mark on arrival, so no unit could ever
  // report a current review.
  const bound = boundPathsFor(unitDir, stage);
  if (carrier === "doc") {
    // The doc is bound, and the mark write lands in it: the mark stays current only
    // while every other bound input is untouched AND the document changed outside
    // its own carrier sections in no way.
    const others = bound.filter((file) => file !== `${unitDir}/SPEC.md`);
    const later = git("log", "--oneline", `${sha}..HEAD`, "--", ...others);
    if (later === null) return { sha, current: false };
    if (later !== "") return { sha, current: false };
    const before = git("show", `${sha}:${unitDir}/SPEC.md`);
    const head = readProject(path.join(unitDir, "SPEC.md"));
    if (before === null || head === null) return { sha, current: false };
    return { sha, current: ancestor && docOutsideCarrierSections(before) === docOutsideCarrierSections(head) };
  }
  const later = git("log", "--oneline", `${sha}..HEAD`, "--", ...bound);
  return { sha, current: ancestor && (later ?? "") === "" };
}

/** Step 9 — unfold ledger projection. */
const STRONG_AXES = new Set(["security", "correctness", "logic", "architecture", "design", "concurrency"]);

/**
 * The envelope schema's severity enum is `high|med|low`; a ledger may carry the
 * finder scale (`critical`/`major`/`minor`) or prose. Passing a row through unmapped
 * emitted a schema-invalid envelope (the self-check named every one) while still
 * exiting 0, so the sensor published a document its own validator rejected.
 *
 * The carrier's own scale is the published ladder (`findings-table@1`, issue #361)
 * and the entries below it are the read-side aliases: a pre-#308 legacy ledger
 * carries `high|med|low`, an older migrated doc may still carry the finder scale.
 * The envelope is not re-cut for a ledger vocabulary — this map is the projection,
 * and `packages/agentic-workflow-schema/test/vocabulary-parity.test.mjs` pins it to the canonical sets.
 */
export const SEVERITY_VOCABULARY = new Map([
  ["BLOCKER", "high"], ["CRITICAL", "high"], ["WARNING", "med"], ["SUGGESTION", "low"],
  ["critical", "high"], ["major", "med"], ["medium", "med"], ["minor", "low"],
  ["high", "high"], ["med", "med"], ["low", "low"],
]);

/**
 * The unit's findings *carrier* — issue #308. A migrated unit doc holds its OPEN
 * rows in `## Findings` and its marks as `## Log` lines, so the doc is probed
 * first and the side ledger is the legacy carrier. A unit never reads both: the
 * doc wins when it has the section, which is what makes the collapse real rather
 * than a second place to look.
 *
 * @returns {{ rows: Array<object>, carrier: "doc" | "ledger" | "none", text: string, defects: Array<object> }}
 */
function findingsCarrier(unitDir: string): { rows: LedgerRow[]; carrier: "doc" | "ledger" | "none"; text: string; defects: Array<{ code: string; detail: string }> } {
  const doc = readProject(path.join(unitDir, "SPEC.md"));
  const ledger = readProject(path.join(unitDir, "review-findings.md"));
  // One resolution, one defect list (issue #702 S4): the reader says which
  // grammar each carrier holds, and a unit carrying both is a named defect —
  // reported as an observation below, never resolved silently.
  const report = readCarrier({
    docText: doc,
    ledgerText: ledger,
    docPath: `${unitDir}/SPEC.md`,
    ledgerPath: `${unitDir}/review-findings.md`,
  });
  // The same fence-aware predicate as `reviewMark`: one section, read once, decides
  // the carrier for the rows and the marks alike (F45).
  if (doc !== null && sectionBounds(doc, "Findings") !== null) {
    return { rows: findingsRows(doc), carrier: "doc", text: doc, defects: report.defects };
  }
  if (!ledger) return { rows: [], carrier: "none", text: "", defects: report.defects };
  return { rows: rowsFromLedger(ledger), carrier: "ledger", text: ledger, defects: report.defects };
}

/** The open rows of a legacy `review-findings.md`, in file order — through the
 *  carrier's one grammar owner, so a cell is never read by position.
 *  Mark rows (`VF-<n>`, `REVIEW-RAN`, `GATE-RAN`) carry no destination of their
 *  own, and a folded row (`folded: yes`, or its `yes · fold <sha>` annotation)
 *  is closed. */
function rowsFromLedger(ledger: string): LedgerRow[] {
  const rows: LedgerRow[] = [];
  for (const row of parseCarrierBody(ledger).rows) {
    if (row.id === undefined || isMarkRow(row.id) || !isOpen(row.folded)) continue;
    rows.push({ id: row.id, file: row.target ?? "", axis: row.axis ?? "", severity: row.severity ?? "", klass: row.class ?? "", route: row.route ?? "", folded: row.folded ?? "" });
  }
  return rows;
}

/**
 * The `## Log` lines a migrated unit doc carries that a reviewer reads as marks —
 * gate runs (`G`), folds (`F`) and owner decisions (`D`). A legacy unit has no
 * `## Log`, so this is empty for it; a migrated one reports each line's own words,
 * never a restatement (the ledger's closed kind vocabulary is the owner of what a
 * kind means, `log-kind@1`).
 */
function readLogMarks(unit: Unit, unitDir: string): string[] {
  const doc = readProject(path.join(unitDir, "SPEC.md"));
  if (doc === null) return [];
  // The shared reader, not an inline copy: `parseLog` bounds `## Log` with the
  // fence-aware section reader and anchors every line on the published grammar,
  // so a fenced `## ` heading truncates nothing and prose is never a mark (F39).
  const labels: Record<string, string> = { G: "gate run", F: "folded finding", D: "owner decision", R: "review run", V: "finding verification" };
  const marks: string[] = [];
  for (const { kind, number, body } of parseLog(doc).lines) {
    const label = labels[kind];
    if (!label) continue;
    marks.push(`${unitDir}: ${label} ${kind}${number} — ${bounded(body)}`);
  }
  return marks;
}

/** A log line's words, bounded for the envelope: the router's own flatten class
 *  first (#308 cycle-3 F38 — a second, weaker copy here let control and format
 *  characters through), then this surface's 120-char observation cap. */
function bounded(text: string): string {
  const flat = flattenCell(text);
  return flat.length <= 120 ? flat : `${flat.slice(0, 119)}…`;
}

/** The open rows a unit carries, from whichever carrier owns them (#308). */
function readOpenRows(unitDir: string): LedgerRow[] {
  return findingsCarrier(unitDir).rows;
}

function readFixNow(unitDir: string, observations: string[] = []): Array<{ id: string; file: string; axis: string; severity: string; class: string; route: string; suggested_tier: string; carrier: string }> {
  const items: Array<{ id: string; file: string; axis: string; severity: string; class: string; route: string; suggested_tier: string; carrier: string }> = [];
  const carrier = findingsCarrier(unitDir);
  // A carrier the reader could not read as current is loud, never silent: the
  // sensor's own observation channel names the defect and the grammar it found
  // (issue #702 S4). The rows still project — history is not deleted by a defect.
  for (const defect of carrier.defects ?? []) {
    observations.push(`${unitDir}: carrier defect ${flattenCell(defect.code)} — ${flattenCell(defect.detail)}`);
  }
  for (const { id, file, axis, severity, klass, route } of carrier.rows) {
    // The ladder's tokens are case-sensitive (a mixed carrier is a defect, never a
    // silent accept); the legacy aliases below it are matched case-insensitively,
    // which is how a pre-#308 ledger's `High` still projects.
    const cell = String(severity).trim();
    const normalized = SEVERITY_VOCABULARY.get(cell) ?? SEVERITY_VOCABULARY.get(cell.toLowerCase()) ?? null;
    if (!normalized) {
      // Named, never silent: the row is dropped from the envelope, and the ledger's
      // own vocabulary drift is reported (the AC-19 degradation pattern).
      observations.push(`${unitDir}: dropped review-findings row '${flattenCell(id)}' — severity '${flattenCell(severity)}' is outside the published ladder and its read aliases`);
      continue;
    }
    const tier = normalized === "high" || STRONG_AXES.has(axis) ? "strong" : "cheap";
    // `carrier` is read here only to label the compact memo, and `buildProjections`
    // drops it before the envelope is emitted: the schema's finding item names no
    // such key, so a new field would fail the sensor's own self-check.
    // Every echoed cell goes through the router's one flatten class (F38): clean
    // cells are byte-identical under it, so the compact memo's length and the
    // full-envelope identity pins hold, and no invisible character reaches a
    // consumer.
    items.push({
      id: flattenCell(id),
      file: flattenCell(file),
      axis: flattenCell(axis),
      severity: normalized,
      class: flattenCell(klass),
      route: flattenCell(route),
      suggested_tier: tier,
      carrier: carrier.carrier,
    });
  }
  return items;
}

/**
 * Step 13 — the class-routed `next.suggested` entries a unit contributes.
 * The router (`../unit-route.ts`) owns the class→route decision; this
 * surface projects the router's own classifier for an envelope consumer: a
 * plan-owned open row points at the unit's planner, a decision row stops the unit
 * (its route outranks the fold in the route table, and decision work is not a
 * driver command), a plain fix-now row at the fold, no open row at nothing.
 */
function readSuggestions(unit: Unit, unitDir: string): Array<{ command: string; trigger: string; source_skill: string }> {
  const rows = readOpenRows(unitDir);
  const plan = rows.filter((row) => routeOfRow(row) === "replan");
  if (plan.length > 0) {
    const command = unit.kind === "fix"
      ? `/unit-lane --fix ${unit.issue}`
      : `/unit-lane ${unit.id}`;
    return [{
      command,
      trigger: `an open finding's frozen route is the plan owner — replan-in-unit (${plan.map((row) => sanitize(row.id)).join(", ")})`,
      source_skill: "unit-lane",
    }];
  }
  if (rows.some((row) => routeOfRow(row) === "decision")) return [];
  const product = rows.filter((row) => routeOfRow(row) === "product");
  if (product.length > 0) {
    // #293: the sensor projects the router's classifier — a product-owned row
    // is lane repair, never fold work (the fold loop repairs source, not
    // authority).
    return [{
      command: unit.kind === "fix"
        ? `/unit-lane --fix ${unit.issue}`
        : `/unit-lane ${unit.id}`,
      trigger: `an open finding's frozen route is the product owner — product repair (${product.map((row) => sanitize(row.id)).join(", ")})`,
      source_skill: "unit-lane",
    }];
  }
  if (rows.length > 0) {
    return [{ command: "/fold-findings", trigger: "unfolded fix-now finding(s) on the ledger", source_skill: "fold-findings" }];
  }
  return [];
}

// ---------------------------------------------------------------------------
// Crash recovery (step 17) + hint guard
// ---------------------------------------------------------------------------

/** Worst verdict wins across the branches classified (CRASH_RECOVERY.md precedence). */
const CRASH_RANK: Record<string, number> = { CLEAN: 0, RESUMABLE: 1, AMBIGUOUS: 2 };

/**
 * Per-run upstream facts for every unit branch, in one `for-each-ref` spawn (F33):
 * `%(upstream:track)` reports the ahead count and `[gone]`, so no per-branch
 * `rev-parse @{u}` + `rev-list --count` pair is needed.
 */
function branchUpstreamFacts(): Map<string, UpstreamFact> {
  const facts = new Map<string, UpstreamFact>();
  const out = git("for-each-ref", "--format=%(refname:short)%09%(upstream:short)%09%(upstream:track)", "refs/heads/feat", "refs/heads/fix") ?? "";
  for (const line of out.split("\n")) {
    if (!line.trim()) continue;
    const [name, upstream = "", track = ""] = line.split("\t");
    facts.set(name, {
      upstream: upstream || null,
      ahead: Number(/ahead (\d+)/.exec(track)?.[1] ?? 0),
      gone: /gone/.test(track),
    });
  }
  return facts;
}

function readCrashRecovery({ gitState, units, phases }: { gitState: GitState; units: Unit[]; phases: Map<string, PhaseProgress> }): CrashRecovery {
  const branch = gitState.branch;
  const facts = branchUpstreamFacts();
  const unpushedCache = new Map<string, boolean>();
  /** One branch's upstream read, memoized per run and served by the batch (F33). */
  const isUnpushed = (name: string): boolean => {
    if (unpushedCache.has(name)) return unpushedCache.get(name) as boolean;
    let unpushed: boolean;
    const batched = facts.get(name);
    if (batched) {
      unpushed = !batched.upstream || batched.gone || batched.ahead > 0;
    } else {
      const upstream = git("rev-parse", "--abbrev-ref", `${name}@{u}`);
      if (upstream === null) unpushed = true;
      else {
        const count = git("rev-list", "--count", `${upstream}..${name}`);
        unpushed = count === null ? true : Number(count) > 0;
      }
    }
    unpushedCache.set(name, unpushed);
    return unpushed;
  };
  const unitFor = (name: string): Unit | undefined => name ? units.find((candidate) => name.endsWith(candidate.id)
    || name.includes(candidate.id)
    || (candidate.issue != null && name.includes(`/${candidate.issue}-`))
    || (candidate.slug && name.includes(candidate.slug))) : undefined;

  /** One branch's row: the dirty/unpushed facts plus its ledger's unique next phase. */
  const classify = (name: string, unit: Unit | undefined, { dirty, dirtyFiles, unpushed }: { dirty: boolean; dirtyFiles: number; unpushed: boolean }): CrashBranch => {
    if (!dirty && !unpushed) return { branch: name, evidence: "clean tree; branch pushed", verdict: "CLEAN", resume_command: null };
    const phase = unit ? phases.get(unit.id) : null;
    if (unit && phase?.current) {
      return {
        branch: name,
        evidence: `${dirty ? `${dirtyFiles} dirty file(s)` : "clean tree"}; ledger points at ${phase.current}/${phase.total}`,
        verdict: "RESUMABLE",
        resume_command: `/execute-phase ${unit.nn ?? unit.issue} ${phase.current}`,
      };
    }
    return {
      branch: name,
      evidence: `${dirty ? `${dirtyFiles} dirty file(s)` : "clean tree"}; no unique next phase (unknown or contradictory ledger)`,
      verdict: "AMBIGUOUS",
      resume_command: null,
    };
  };

  const current = branch || "—";
  const currentUnit = unitFor(branch);
  const rows: CrashBranch[] = [classify(current, currentUnit, {
    dirty: gitState.dirty,
    dirtyFiles: gitState.dirtyFiles.length,
    // Untracked/no-upstream state is only recoverable state on a unit branch: a
    // non-unit branch (main, a scratch branch) has no interrupted execution to
    // resume, so its own cleanliness is the whole fact.
    unpushed: branch === "" || !currentUnit ? false : isUnpushed(branch),
  })];

  // Every *unit* branch is classified too, and worst wins: a driver that died on
  // another checkout left state the single reduced verdict must see. A branch that
  // resolves to no roadmap unit is not a unit branch — it is not a recovery
  // candidate, and letting one hijack `state` would stall every driver on a
  // leftover scratch branch. The batch's branch list is reused here, so the run
  // pays one `for-each-ref` for both the upstream facts and the branch set (F33).
  const locals = [...facts.keys()].filter((name) => name && name !== branch);
  for (const name of locals) {
    const unit = unitFor(name);
    if (!unit) continue;
    rows.push(classify(name, unit, { dirty: false, dirtyFiles: 0, unpushed: isUnpushed(name) }));
  }
  rows.sort((a, b) => CRASH_RANK[b.verdict] - CRASH_RANK[a.verdict]);
  return { verdict: rows[0].verdict, branches: rows };
}

const HINT_MAX_BYTES = 1024 * 1024;

function loadHint(value: unknown): HintInfo {
  if (value === null || value === undefined) return { provided: false };
  const trimmed = String(value).trim();
  let text = trimmed;
  if (!trimmed.startsWith("{")) {
    const abs = path.isAbsolute(trimmed) ? trimmed : path.join(PROJECT(), trimmed);
    try {
      if (!fs.existsSync(abs)) return { provided: true, code: "unavailable-hint-missing-path" };
      // A hint is one JSON envelope: the read is bounded and must be a regular file,
      // so an operator-supplied path cannot make the sensor allocate without limit.
      const stats = fs.statSync(abs);
      if (!stats.isFile()) return { provided: true, code: "unavailable-hint-unreadable" };
      if (stats.size > HINT_MAX_BYTES) return { provided: true, code: "unavailable-hint-too-large" };
      text = fs.readFileSync(abs, "utf8");
    } catch {
      return { provided: true, code: "unavailable-hint-unreadable" };
    }
  }
  try {
    return { provided: true, hint: JSON.parse(text) as HintInfo["hint"] };
  } catch {
    return { provided: true, code: "unavailable-hint-invalid-json" };
  }
}

function hintGuard(hintInfo: HintInfo, units: Unit[], envelopeState: string, recomputedNext: string): HintGuard {
  const degradations: Degradation[] = [];
  const observations: string[] = [];
  if (!hintInfo.provided) return { degradations, observations };
  if (hintInfo.code) {
    degradations.push({ source: "hint", code: hintInfo.code, detail: "the hint envelope could not be read" });
    observations.push(`hint unavailable (${hintInfo.code})`);
    return { degradations, observations };
  }
  const hint = hintInfo.hint ?? {};
  const recommended = typeof hint?.next?.recommended === "string" ? hint.next.recommended : "";
  const bySlug = (slug: string): Unit | undefined => units.find((unit) => unit.id === slug || unit.slug === slug || unit.id.endsWith(slug));
  // The unit lane's next-command is /unit-lane <slug> or /execute-phase <unit> P<N>.
  // We only track the defined→planned transition hint divergence (see #51).
  const planMatch = /^\/unit-lane\s+(\S+)/.exec(recommended);
  if (planMatch) {
    const unit = bySlug(planMatch[1]);
    if (unit && unit.status === "defined") {
      observations.push(`${unit.id} still 'defined' after the hint's /unit-lane ${unit.id} recommendation — triage not yet applied`);
    }
  }
  if (hint.state && hint.state !== envelopeState) {
    observations.push(`hint envelope diverges from recomputed state (hint ${hint.state}, recomputed ${envelopeState})`);
  } else if (recommended && recomputedNext && recommended !== recomputedNext) {
    observations.push(`hint envelope diverges from recomputed next (hint ${recommended}, recomputed ${recomputedNext})`);
  }
  return { degradations, observations };
}

// ---------------------------------------------------------------------------
// Envelope assembly
// ---------------------------------------------------------------------------

const tierFor = (command: string): string => TIER_MAP.get(command.split(/\s+/)[0]) ?? "cheap";

function summarize(units: Unit[], startable: Array<{ id: string; next: string }>, designCandidates: Array<{ id: string; status: string; next: string }>, openPrs: Array<{ number: number; unit: string | null; ci: string; merge_ready: boolean }>): string {
  const parts = [
    `${units.length} unit(s)`,
    `${startable.length} startable`,
    `${designCandidates.length} design candidate(s)`,
    `${openPrs.length} open PR(s)`,
  ];
  return parts.join(", ");
}

/**
 * Feature 61 (P7) — deterministic next-step ranking.
 *
 * Priority queue (first non-empty wins):
 *   1. Blocking (NRS draft/contradicted, substrate blockers)     → keep existing recommended
 *   2. Crash-resume RESUMABLE                                     → /execute-phase <unit> P<N>
 *   3. Crash-ambiguous                                            → /workflow-status
 *   4. In-flight unit on the current branch (planned/in-progress) → /execute-phase <unit> P<N>
 *   5. Urgent issues (label `urgent` or `fix-next`)              → /triage-issue <n>
 *   6. Triaged issues (disposition labels)                       → /triage-issue <n> or plan route
 *   7. Defined features (deps met)                               → /unit-lane
 *   8. Idea status rows                                          → /unit-lane
 *   9. Nothing to do                                             → /workflow-status
 *
 * Emits `reason` (closed code from the queue level) and
 * `candidate_count` (candidates at that level). Additive — no removed fields.
 */
function resolveNext({ nrs, state, startable, designCandidates, openPrs, untriaged, receiptRows, crash, units, forge, phases, currentBranch }: {
  nrs: RepositoryState;
  state: string;
  startable: Array<{ id: string; next: string }>;
  designCandidates: Array<{ id: string; status: string; next: string }>;
  openPrs: Array<{ number: number }>;
  untriaged: { count: number; oldest_open: number[] };
  receiptRows: ReceiptRow[];
  crash: CrashRecovery;
  units: Unit[];
  forge: ForgeState;
  phases: Map<string, PhaseProgress>;
  currentBranch: string;
}): NextResolution {
  const alternatives: string[] = [];

  // Level 1 — Blocking conditions (NRS draft / contradicted / substrate blockers)
  // Keep existing behavior verbatim.
  if (nrs && NRS_BLOCKING.has(nrs.status)) {
    alternatives.push("/discover-repository-state");
    const command = nrs.status === "contradicted"
      ? `/resolve-repository-state ${nrs.snapshot_id ?? "<id>"}`
      : "/discover-repository-state";
    return { recommended: command, alternatives, tier: tierFor(command), kind: "nrs", reason: "blocking", candidate_count: 1 };
  }

  // Feature 32 (P1) — missing ledger is a notice (non-blocking); add it to
  // alternatives and continue so startable/gate rows can still be recommended.
  if (nrs && nrs.status === "missing") {
    alternatives.push("/discover-repository-state");
  }

  // Level 2 — Crash-resume (existing behavior)
  if (crash?.verdict === "RESUMABLE" && crash.branches[0]?.resume_command) {
    const command = crash.branches[0].resume_command;
    return { recommended: command, alternatives, tier: tierFor(command), kind: "crash-resume", reason: "in-flight", candidate_count: 1 };
  }

  // Level 3 — Crash-ambiguous (existing behavior)
  if (crash?.verdict === "AMBIGUOUS") {
    return { recommended: "/workflow-status", alternatives, tier: tierFor("/workflow-status"), kind: "crash-ambiguous", reason: "blocking", candidate_count: 1 };
  }

  // Feature 61 (P7) — Level 4: in-flight unit on the current branch.
  // A unit that is planned/in-progress on the current branch has execution
  // priority over queued work.
  const inFlightUnit = currentBranch && units.find((unit) => {
    const branch = currentBranch;
    return branch.endsWith(unit.id)
      || branch.includes(unit.id)
      || (unit.issue != null && branch.includes(`/${unit.issue}-`))
      || (unit.slug && branch.includes(unit.slug));
  });
  if (inFlightUnit) {
    const phases_ = phases.get(inFlightUnit.id);
    let command: string | undefined;
    if (crash?.verdict === "RESUMABLE" && crash.branches[0]?.resume_command) {
      command = crash.branches[0].resume_command;
    } else if (phases_?.current) {
      command = `/execute-phase ${inFlightUnit.nn ?? inFlightUnit.issue} ${phases_.current}`;
    } else {
      // No coherent phase — fall through to lower-priority levels.
    }
    if (command) {
      return { recommended: command, alternatives, tier: tierFor(command), kind: "in-flight", reason: "in-flight", candidate_count: 1 };
    }
  }

  // Feature 61 (P7) — Level 5: urgent issues (label `urgent` or `fix-next`),
  // oldest first. /triage-issue <n> for untriaged.
  const urgentIssues_ = readUrgencyForResolve(forge.openIssues);
  if (urgentIssues_.length > 0) {
    const command = `/triage-issue ${urgentIssues_[0].number}`;
    for (const issue of urgentIssues_.slice(1)) alternatives.push(`/triage-issue ${issue.number}`);
    return { recommended: command, alternatives, tier: tierFor(command), kind: "urgent", reason: "urgent-issue", candidate_count: urgentIssues_.length };
  }

  // Feature 61 (P7) — Level 6: triaged issues (have disposition labels),
  // oldest first. Follow up per its disposition label.
  const triagedIssues = forge.openIssues?.filter((issue) => {
    const names = (issue.labels ?? []).map((label) => (typeof label === "string" ? label : label.name));
    // Triaged = has disposition label (wontfix, postponed, promoted)
    // and is NOT urgent/fix-next (those go to level 5)
    return names.some((n) => ["wontfix", "postponed", "promoted"].includes(n))
      && !names.includes("urgent")
      && !names.includes("fix-next");
  }) ?? [];
  if (triagedIssues.length > 0) {
    const command = `/triage-issue ${triagedIssues[0].number}`;
    for (const issue of triagedIssues.slice(1)) alternatives.push(`/triage-issue ${issue.number}`);
    return { recommended: command, alternatives, tier: tierFor(command), kind: "triaged", reason: "triaged-issue", candidate_count: triagedIssues.length };
  }

  // Feature 61 (P7) — Level 7: defined features with deps met, oldest first.
  // /unit-lane to run triage or continue through the adaptive lane.
  // Planned/in-progress units route to /execute-phase directly (no plan-receipt
  // currency check required — the unit doc's triage block is the authority).
  const definedFeatures = startable.filter((s) => {
    const unit = units.find((u) => u.id === s.id);
    return unit && unit.status === "defined";
  });
  if (definedFeatures.length > 0) {
    const command = definedFeatures[0].next;
    for (const unit of definedFeatures.slice(1)) alternatives.push(unit.next);
    return { recommended: command, alternatives, tier: tierFor(command), kind: "defined", reason: "defined-feature", candidate_count: definedFeatures.length };
  }

  // Feature 61 (P7) — Level 8: idea status rows, oldest first.
  // /unit-lane <slug> to create and triage
  if (designCandidates.length > 0) {
    const command = designCandidates[0].next;
    for (const candidate of designCandidates.slice(1)) alternatives.push(candidate.next);
    return { recommended: command, alternatives, tier: tierFor(command), kind: "design", reason: "idea", candidate_count: designCandidates.length };
  }

  // Feature 61 (P7) — Level 9: untriaged issues (no disposition label,
  // no urgent/fix-next), oldest first. /triage-issue <n>
  const untriagedIssues = forge.openIssues?.filter((issue) => {
    const names = (issue.labels ?? []).map((label) => (typeof label === "string" ? label : label.name));
    // Untriaged = no disposition label AND not urgent/fix-next
    const hasDisposition = names.some((n) => ["wontfix", "postponed", "promoted"].includes(n));
    return !hasDisposition && !names.includes("urgent") && !names.includes("fix-next");
  }) ?? [];
  if (untriagedIssues.length > 0) {
    const command = `/triage-issue ${untriagedIssues[0].number}`;
    for (const issue of untriagedIssues.slice(1)) alternatives.push(`/triage-issue ${issue.number}`);
    return { recommended: command, alternatives, tier: tierFor(command), kind: "untriaged", reason: "urgent-issue", candidate_count: untriagedIssues.length };
  }

  // Feature 61 (P7) — Level 10: nothing to do — idle fallback.
  const command = "/workflow-status";
  return { recommended: command, alternatives, tier: tierFor(command), kind: "fallback", reason: "idle", candidate_count: 1 };
}

/**
 * Feature 61 (P7) — extract urgency labels only (deduplicated from readUrgency
 * so resolveNext has its own isolated call). Returns issues with `urgent` or
 * `fix-next` labels sorted oldest first.
 */
function readUrgencyForResolve(issues: ForgeIssue[] | undefined): UrgentIssue[] {
  const result: UrgentIssue[] = [];
  for (const issue of issues ?? []) {
    const names = (issue.labels ?? []).map((label) => (typeof label === "string" ? label : label.name));
    const label = names.includes("urgent") ? "urgent" : names.includes("fix-next") ? "fix-next" : null;
    if (label) result.push({ number: issue.number, title: issue.title, label });
  }
  result.sort((a, b) => a.number - b.number);
  return result;
}

// ---------------------------------------------------------------------------
// Feature 59 — `next.continuation` emission (closed v1 class set, D-59-5)
// ---------------------------------------------------------------------------

/** The three v1 continuation classes (closed; extension is a SPEC change). */
export const CONTINUATION_CLASSES = Object.freeze([
  "status-refresh",
  "planning-gate-rerun",
  "review-receipt-refresh",
]);

/**
 * The class of a resolved command, or `null` when no v1 class owns it. Only the
 * status-refresh echo and the two receipt-refresh shapes are classes; every other
 * verb refuses rather than emitting a guessed continuation (Expectation-sweep 4).
 */
function continuationClassFor(verb: string, label: string | null): string | null {
  if (verb === "/workflow-status") return "status-refresh";
  // Feature 61 P8b: the review-spec/review-plan verbs are retired — the lane
  // conductor is the single execution verb, re-run through status-refresh.
  if (verb === "/unit-lane") return "status-refresh";
  return null;
}

/**
 * The retention continuation (issue #651): the archive command of the first
 * `pending_trim` row, with its two emit-time preconditions. Returns `null` when
 * the emitter refuses, which leaves the resolver's own answer in place.
 */
function buildRetentionContinuation({ schema, row }: { schema: SchemaRuntime; row: PendingTrimRow }): ContinuationResult | null {
  if (!schema || typeof schema.emitContinuation !== "function") return null;
  const result = schema.emitContinuation({
    command: row.command,
    convergence: "detail.retention.pending_trim",
    preconditions: [
      { id: "retention-configured", check: "docRetention.mode is archive", satisfied: true },
      { id: "unit-eligible", check: `${row.unit} is proved-merged with a full carrier and a stamp`, satisfied: true },
    ],
  });
  return result.ok ? result : null;
}

/** The convergence field each class must advance (E-59-6 / D-59-8). */
function convergenceForClass(kind: string, stage: string): string {
  return kind === "status-refresh" ? "next.recommended" : `detail.pre_execution.${stage}.label`;
}

/**
 * Project the already-resolved decision into a `next.continuation` object (or a
 * typed refusal). The emitter is the schema package's pure function; this call
 * site only gathers the unit context and never re-decides (E-59-2/E-59-3).
 */
function buildContinuation({ schema, next, receiptRows, forge, decisionAvailable }: { schema: SchemaRuntime; next: { recommended: string }; receiptRows: ReceiptRow[]; forge: ForgeState; decisionAvailable: boolean }): ContinuationResult {
  if (!decisionAvailable) return { ok: false, refusal: "no-decision-available" };
  if (forge && forge.available === false) return { ok: false, refusal: "sensor-degraded" };
  if (!schema || typeof schema.emitContinuation !== "function") return { ok: false, refusal: "sensor-degraded" };

  const command = next.recommended;
  const tokens = command.trim().split(/\s+/);
  const verb = tokens[0] ?? "";
  let row: ReceiptRow | null = null;
  let stage = "plan";
  if (verb === "/unit-lane") {
    row = receiptRows.find((entry) => entry.recommended === command) ?? null;
    stage = row?.stage ?? "spec";
  }
  const kind = continuationClassFor(verb, row?.label ?? null);
  if (kind === null) return { ok: false, refusal: "no-decision-available" };

  const preconditions: Array<{ id: string; check: string; satisfied: boolean }> = [];
  let evidence: { artifact: string; digest: string } | undefined;
  if (kind === "status-refresh") {
    preconditions.push({
      id: "refresh-actionable",
      check: "the resolved decision is a recovery action, not the nothing-to-do fallback",
      satisfied: true,
    });
  } else {
    const artifact = row?.unitDir ? `${row.unitDir}/progress.md` : null;
    const progressText = artifact ? readProject(artifact) : null;
    preconditions.push({
      id: "receipt-row-sensed",
      check: `detail.pre_execution has a ${stage}-stage row for the target unit`,
      satisfied: Boolean(row),
    });
    preconditions.push({
      id: "evidence-bindable",
      check: `${artifact ?? "the unit progress.md"} is readable at emit time`,
      satisfied: progressText !== null,
    });
    // A precondition the emitter cannot evaluate is the refusal, never a guess.
    if (progressText === null || artifact === null) return { ok: false, refusal: "precondition-uncheckable" };
    evidence = { artifact, digest: sha256HexSync(progressText) };
  }

  return schema.emitContinuation({
    command,
    convergence: convergenceForClass(kind, stage),
    preconditions,
    evidence,
  });
}

/**
 * In compact mode a finding's `route` is the multi-paragraph evidence memo the
 * reviewer wrote, and it is what makes the envelope tens of kilobytes: the
 * finding's identity (`id`, `file`, `axis`, `severity`, `class`, `suggested_tier`)
 * is the actionable half, and the memo points at the unit's findings carrier —
 * the unit doc's `## Findings` for a migrated unit, `review-findings.md` for a
 * legacy one — which is re-read when the fold actually runs. The fingerprint keeps
 * the original length visible so a consumer can tell a stub from a real row and
 * knows where the bytes live. Never applied to the full envelope, whose route
 * text stays byte-identical.
 */
function compactRoute(route: string, carrier = "ledger"): string {
  if (typeof route !== "string" || route.length < 80) return route;
  // The memo names the carrier the row was actually read from: `## Findings` in the
  // unit doc for a migrated unit, `review-findings.md` for a legacy one. The legacy
  // wording is byte-identical to the one the compact suite pins, so a migrated row
  // is the only case whose memo changes (#308 review, F13).
  const where = carrier === "doc" ? "the unit SPEC.md ## Findings" : "the unit review-findings.md";
  return `...(${route.length} char evidence, see ${where})`;
}

function buildProjections({ units, forge, readiness, phases, marks, fixNow, observations, urgent, merged, compact }: {
  units: Unit[];
  forge: ForgeState;
  readiness: { unmetFor: (unit: Unit) => string[] };
  phases: Map<string, PhaseProgress>;
  marks: Map<string, ReviewMark>;
  fixNow: Array<{ id: string; file: string; axis: string; severity: string; class: string; route: string; suggested_tier: string; carrier: string }>;
  observations: string[];
  urgent: UrgentIssue[];
  merged: Set<string>;
  compact: boolean;
}): { features: unknown[]; fixes: unknown[]; fixNow: unknown[]; observations: string[]; urgent: UrgentIssue[] } {
  const features: unknown[] = [];
  const fixes: unknown[] = [];
  // `merged` is the resolver's own proof that a `done` row's PR shipped. In compact
  // mode those rows are the historical tail — 40 of this repository's 65 units — and
  // they are exactly what no consumer of "what can I do now" needs. A row is dropped
  // only on positive proof of merge, so an unmerged `done` row (still at the merge
  // gate) survives in both modes.
  const hidden = (unit: Unit): boolean => Boolean(compact && merged?.has(unit.id));
  for (const unit of units) {
    const phase = phases.get(unit.id) ?? null;
    const mark = marks.get(unit.id) ?? null;
    const entry: { id: string; status: string; deps: string[]; deps_unmet: string[]; phase: { current: string | null; total: number | null }; pr: UnitPr | null; review_pending: boolean | null; audit_pending: null; merge_ready: null } = {
      id: unit.id,
      status: unit.status,
      deps: unit.deps ?? [],
      deps_unmet: readiness.unmetFor(unit),
      phase: { current: phase?.current ?? null, total: phase?.total ?? null },
      pr: unit.pr ?? null,
      review_pending: mark ? !mark.current : ((unit.pr?.number ?? null) ? true : null),
      audit_pending: null,
      merge_ready: null,
    };
    if (entry.review_pending === null) entry.review_pending = false;
    if (hidden(unit)) continue;
    if (unit.kind === "fix") fixes.push({ ...entry, issue: unit.issue });
    else features.push(entry);
  }
  // Observations are NEVER reduced, in either mode. Every note the sensor writes is
  // a signal — an unmapped roadmap status, a slug that refused its files, a ledger
  // severity outside the published enum, git and forge state, or the `--last-envelope`
  // guard's divergence note — and they total about a kilobyte, so "trimming" them
  // would trade a real signal for no size win. The compact win is `features` and the
  // findings' route memos, which are ten times larger and pure history.
  const visibleFixNow = fixNow.map(({ carrier, ...finding }: { carrier: string; [key: string]: unknown }) =>
    (compact ? { ...finding, route: compactRoute(finding.route as string, carrier) } : finding));
  return { features, fixes, fixNow: visibleFixNow, observations, urgent };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

export async function buildEnvelope({ lastEnvelope = null, compact = false }: { lastEnvelope?: string | null; compact?: boolean } = {}): Promise<{ envelope: Record<string, unknown>; schema: SchemaRuntime; lastEnvelope: string | null }> {
  const schema = schemaRuntime;
  const nrs = readRepositoryState();
  const gitState = readGitState();
  const forgeBudget_ = forgeBudget();
  const forge = readForgeState(forgeBudget_);
  // One index (issue #319): the features and the fixes are two tables of the
  // same document. The pre-move roadmap and the standalone fix index stay
  // readable while the alias window is open, and each parser is handed its own
  // table so a feature row is never read as a fix. A closed window refuses the
  // pre-move path rather than emitting an empty index.
  const indexSource = resolveRoadmapSource({ exists: (relative) => readProject(relative) !== null });
  const indexText = indexSource === null ? null : readProject(indexSource.path);
  const featuresText = indexText === null ? null : roadmapSection(indexText, ROADMAP_FEATURES_HEADING) ?? indexText;
  // The fixes table lives in the consolidated index; a pre-319 tree keeps it in
  // its own file, which the alias still reads until the window closes.
  const fixesText = (indexText === null ? null : roadmapSection(indexText, ROADMAP_FIXES_HEADING)) ?? readProject(FIX_INDEX_DOCUMENT);
  const roadmap = parseRoadmap(featuresText);
  const fixes = parseFixIndex(fixesText);
  const units = [...roadmap, ...fixes];
  const mergeResolver = makeMergeResolver(forge);
  const dependencies = computeDependencies(units, mergeResolver);

  const observations = [...gitState.observations, ...forge.observations, ...dependencies.observations];
  for (const unit of units) {
    if (unit.statusUnknown) {
      observations.push(`${unit.id}: roadmap status '${unit.rawStatus}' mapped to '${unit.status}' (nearest five-state value)`);
    }
  }

  // Step 6 + 6a — readiness, receipt sensing, gate demotion.
  const receiptRows: ReceiptRow[] = [];
  const startable: Array<{ id: string; next: string }> = [];
  const designCandidates: Array<{ id: string; status: string; next: string }> = [];
  const blocked: Record<string, { unmet: string[]; build_order: string[] }> = {};
  const gateBlockers: Array<{ kind: string; id: string; scope: string; detail: string }> = [];
  /** A `done` row whose linked PR is still open: a unit at the merge gate. */
  const isOpenPr = (unit: Unit): boolean => Boolean(unit.pr && (forge.openPrs ?? []).some((pr) => pr.number === unit.pr?.number));
  for (const unit of units) {
    const unmetDeps = dependencies.unmetFor(unit);
    if (unit.status === "idea") {
      designCandidates.push({ id: unit.id, status: "idea", next: `/unit-lane ${unit.id}` });
      continue;
    }
    if (unmetDeps.length > 0) {
      blocked[unit.id] = { unmet: unmetDeps, build_order: dependencyBuildOrder(unit, dependencies) };
      continue;
    }
    // Step 6a senses `defined`/`planned`/`in-progress` AND `done` rows whose linked PR
    // is still open: a done-but-unmerged row is a lifecycle label, never merge-ready,
    // so skipping it left the receipts of every open PR unsensed — the blind spot sat
    // exactly at PR-review time.
    if (!OPEN_STATES.has(unit.status) && !(unit.status === "done" && isOpenPr(unit))) continue;
    const dir = unitDirFor(unit);
    if (!dir) {
      observations.push(`${unit.id}: slug '${unit.slug}' is not a safe path segment — its files are not read`);
      continue;
    }
    // Feature 61 P8b — the spec/plan receipt stages are retired: no per-unit
    // receipt rows are sensed or emitted (detail.pre_execution is empty), the
    // verifier spawn cap never engages, and receipt currency is the unit doc's
    // triage block checked per step by unit-lane/execute-phase. Status routes:
    // defined/planned → the lane conductor; in-progress → the step executor;
    // done-but-unmerged → the merge gate.
    receiptRows.push({
      unit: unit.id,
      unitDir: dir,
      stage: "lane",
      label: "current",
      verdict: "READY",
      boundDigest: null,
      observedDigest: null,
      recommended: `/unit-lane ${unit.id}`,
      reason: "unit-doc currency is checked per step by unit-lane/execute-phase",
    });
    // Startable next-command: defined/planned → /unit-lane; in-progress → /execute-phase
    // done-but-unmerged → /audit-pr (gate).
    let startableCommand;
    if (unit.status === "in-progress") {
      startableCommand = `/execute-phase ${unit.nn ?? unit.issue} P1`;
    } else if (unit.status === "done" && isOpenPr(unit)) {
      startableCommand = `/audit-pr`; // unit's PR number from unit.pr
    } else {
      startableCommand = `/unit-lane ${unit.id}`;
    }
    {
      startable.push({ id: unit.id, next: startableCommand });
    }
  }


  // Steps 7-9 per unit.
  const phases = new Map();
  const marks = new Map();
  const fixNow = [];
  const nextSuggested = [];
  const retentionAssessed: RetentionAssessed[] = [];
  const reviewDueVerdicts = new Map();
  for (const unit of units) {
    const dir = unitDirFor(unit);
    if (!dir) continue; // an unsafe slug was already reported by the readiness pass
    const phase = readPhaseProgress(dir);
    if (phase) phases.set(unit.id, phase);
    // A closed unit is not under review: only a unit about to enter (or sitting at)
    // the review gate pays the mark's git spawns (F34).
    const markEligible = OPEN_STATES.has(unit.status) || (unit.status === "done" && isOpenPr(unit));
    const mark = markEligible ? readReviewMark(dir, "lane") : null;
    if (mark) marks.set(unit.id, mark);
    // #308: a migrated unit records its gate runs, folds and review marks as
    // `## Log` lines. They are reported the same way a legacy ledger's marks are,
    // so the carrier change is visible in the envelope instead of silent.
    observations.push(...readLogMarks(unit, dir));
    fixNow.push(...readFixNow(dir, observations));
    nextSuggested.push(...readSuggestions(unit, dir));
    // Issue #651 — the retention row: a `done` row the merge resolver proves
    // shipped, a full carrier, a stamp and a committed folder (decision D4).
    const specText = readProject(path.join(dir, "SPEC.md"));
    if (specText !== null) {
      const findingsText = readProject(path.join(dir, "review-findings.md"));
      // Issue #753 task P4 — the review-due verdict of the unit's own ledger,
      // read for every unit with a unit doc exactly as its tier is read. The
      // projection is `{kind, reasons}` only; the op's assessment receipts and
      // boundary counters stay the ceremony's own shape.
      reviewDueVerdicts.set(unit.id, reviewDueVerdict(splitSections(specText)));
      const row = assessUnit({
        unit: dir,
        text: specText,
        status: dependencies.merged.has(unit.id) ? "done" : (unit.status ?? null),
        files: unitFiles(dir),
        dirty: (gitState.dirtyFiles ?? []).some((line) => line.slice(3).trim().startsWith(`${dir}/`)),
        reviewFindings: findingsText,
      }) as RetentionAssessed;
      row.id = unit.id;
      row.age_days = logAgeDays(specText);
      retentionAssessed.push(row);
    }
  }

  // Issue #651 — the retention projection (S8). Detection always reports: a
  // proved-merged unit whose full carrier carries a stamp, past the configured
  // window, is a `pending_trim` row; a document with no stamp or an older
  // generation is declared out of scope rather than skipped. The config gates the
  // OFFER (the continuation), never the detection.
  const retentionConfig = readRetentionConfig({ root: PROJECT() }) as { pendingTrimAfterDays?: number; mode?: string };
  const retentionRows = retentionAssessed
    .map((row) => ({
      ...row,
      offered: row.writable && (row.age_days ?? 0) >= (retentionConfig.pendingTrimAfterDays ?? 0),
    }))
    .sort((left, right) => left.unit.localeCompare(right.unit));
  const pendingTrim = retentionRows
    .filter((row) => row.offered)
    .map((row) => ({
      unit: row.unit,
      id: row.id,
      state: row.state,
      reason: row.reason,
      command: `agentic-workflow doc archive --unit ${row.unit}`,
      files: row.trim,
    }));
  const outOfScope = retentionRows
    .filter((row) => row.state === "unstamped" || row.state === "older-format")
    .map((row) => ({ unit: row.unit, id: row.id, state: row.state, reason: row.reason, files: [] }));
  const retention = { pending_trim: pendingTrim, ...(outOfScope.length > 0 ? { out_of_scope: outOfScope } : {}) };

  // Unit 1162 S6 — the standing-red debt projection. `gate-receipt run` folds
  // identical failing test ids into the ledger; past N the id answers a typed
  // `fix-debt` finding the sensor projects into `findings.fix_now` routed to
  // triage. A missing or corrupt ledger is empty, never a fabricated debt.
  for (const finding of standingRedFindings(readGateDebt(PROJECT()))) {
    fixNow.push({
      id: `${finding.code}:${finding.failed_id}`,
      file: ".agentic-workflow/gate/gate-debt.json",
      axis: "gate",
      severity: "high",
      class: finding.code,
      route: finding.route,
      suggested_tier: "strong",
      carrier: "gate-debt",
    });
  }

  const urgentIssues = readUrgency(forge.openIssues);
  const untriagedNumbers = (forge.openIssues ?? [])
    .filter((issue) => {
      const names = (issue.labels ?? []).map((label) => (typeof label === "string" ? label : label.name));
      return !names.some((name) => ["wontfix", "postponed", "promoted"].includes(name));
    })
    .map((issue) => issue.number)
    .sort((a, b) => a - b);

  const openPrs = (forge.openPrs ?? []).map((pr) => ({
    number: pr.number,
    unit: pr.headRefName ?? null,
    ci: ciOf(pr),
    merge_ready: false,
  }));

  const projections = buildProjections({
    units,
    forge,
    readiness: { unmetFor: dependencies.unmetFor },
    phases,
    marks,
    fixNow,
    observations,
    urgent: urgentIssues,
    merged: dependencies.merged,
    compact,
  });

  const runScopedBlockers = [];
  if (nrs && NRS_BLOCKING.has(nrs.status)) {
    runScopedBlockers.push({
      kind: "substrate",
      id: "repository-state",
      scope: "run",
      detail: `repository-state ledger is ${nrs.status}`,
    });
  }
  // Feature 32 (P1) — missing ledger is a notice, not a blocker.
  const substrateNotice = (nrs && nrs.status === "missing")
    ? { id: "repository-state", state: "missing", blocking: false }
    : null;
  if (substrateNotice) {
    observations.push("repository-state ledger is absent — reported as non-blocking notice");
  }
  runScopedBlockers.push(...dependencies.blockers);
  const blockers = [...runScopedBlockers, ...gateBlockers];

  // Crash recovery (step 17) — classified before the envelope state is reduced.
  const crash = readCrashRecovery({ gitState, units, phases });

  // Top-level state: the NRS/substrate gate overrides the crash-recovery mapping.
  // Feature 32 (P1) — missing ledger no longer blocks.
  let state;
  if (nrs && NRS_BLOCKING.has(nrs.status)) state = "BLOCKED";
  else if (dependencies.blockers.some((blocker) => blocker.scope === "run")) state = "BLOCKED";
  else if (crash.verdict === "AMBIGUOUS") state = "NEEDS_INPUT";
  else if (crash.verdict === "RESUMABLE") state = "CONTINUE";
  else state = "OK";

  const needsInput = state === "NEEDS_INPUT"
    ? {
        question: `Interrupted state on ${crash.branches[0]?.branch ?? gitState.branch} is ambiguous — the ledger does not name a unique next phase`,
        options: ["resume the phase from the dirty work", "redo the phase from a clean tree", "discard the dirty work"],
      }
    : null;

  // Issue #360 — the risk tier of the branch's own change. The classifier reads
  // the changed paths and their contents (repo evidence only) and this sensor
  // projects its verdict; the tier is never derived here and never taken from a
  // model. `next.tier` stays the model-budget tier and is untouched.
  const riskTier = (() => {
    const base = (() => {
      const mergeBase = git("merge-base", "origin/main", "HEAD") ?? git("merge-base", "main", "HEAD");
      if (mergeBase) return mergeBase;
      const roots = git("rev-list", "--max-parents=0", "HEAD");
      return roots ? roots.split("\n").pop() : null;
    })();
    const scoped = base == null ? gitState.dirtyFiles.map((line) => line.slice(3).trim()) : (() => {
      const baseRev: string = base;
      const committed = (git("diff", "--name-only", "--no-renames", baseRev, "HEAD") ?? "").split("\n").filter(Boolean);
      const dirty = gitState.dirtyFiles.map((line) => line.slice(3).trim());
      return [...new Set([...committed, ...dirty])].sort();
    })();
    const files = new Map(scoped.map((rel) => [rel, readProject(rel) ?? ""]));
    // The same repo-rooted resolver `ceremony tier classify` passes, so both
    // callers answer identically for the same scope (issue #384 S3).
    const verdict = classifyTier(files, { resolve: (rel) => readProject(rel) });
    return {
      tier: verdict.tier,
      reason: verdict.reason,
      reason_kind: verdict.reason_kind,
      signals: verdict.signals,
      task_size: taskSizeOf(verdict.tier),
      paths_changed: verdict.paths.changed.length,
    };
  })();

  const designCandidates_ = designCandidates;
  const nextResolution = resolveNext({ nrs, state, startable, designCandidates: designCandidates_, openPrs, untriaged: { count: untriagedNumbers.length, oldest_open: untriagedNumbers.slice(0, 5) }, receiptRows, crash, units, forge, phases, currentBranch: gitState.branch });
  // The resolver's internal branch tag never ships in the envelope.
  const next: { recommended: string; alternatives: string[]; tier: string; reason: string; candidate_count: number; suggested?: unknown[]; continuation?: unknown } = { recommended: nextResolution.recommended, alternatives: [...nextResolution.alternatives], tier: nextResolution.tier, reason: nextResolution.reason, candidate_count: nextResolution.candidate_count };
  // Issue #822 — the merge-gate repair currency, observed from the forge like
  // every other forge fact (shared dimension budget), projected as
  // continuation commands beside the resolver's decision: `/review-change`
  // first (the recorded owner order, D2) and `/audit-pr` the cited
  // alternative. The recommendation, tier and candidate counts are untouched,
  // and a degraded read publishes nothing it cannot ground.
  const repairSignal = readRepairContinuationSignal(forgeBudget_, forge, units);
  observations.push(...repairSignal.observations);
  for (const command of repairSignal.continuations) {
    if (command !== next.recommended && !next.alternatives.includes(command)) next.alternatives.push(command);
  }
  // Issue #972 (S9, #826) — the one-shot route joins `next.alternatives` when
  // the in-scope change is `small` and a pre-spec cut evidences `questions: none`.
  // Additive widening of the published array only (D2b): `recommended`, `tier`,
  // `reason` and `candidate_count` are untouched, and the unmet condition is
  // named in `workflow_observations` rather than skipped silently. The size tier
  // is the classifier's verdict (projected in `detail`), never a second count.
  const sizeTier = sizeTierOf(riskTier);
  const oneShot = oneShotRouteSignal(sizeTier);
  observations.push(oneShot.observation);
  if (oneShot.quoted && ONE_SHOT_ROUTE !== next.recommended && !next.alternatives.includes(ONE_SHOT_ROUTE)) {
    next.alternatives.push(ONE_SHOT_ROUTE);
  }
  // Step 13 — additive advisory: the class-routed triggers the driver can act on
  // now, never reordering `recommended`/`alternatives`/`tier`.
  next.suggested = nextSuggested;
  // Feature 59 — project the resolved decision into `next.continuation`. The
  // fallback branch is "nothing to do": no continuation, only the refusal.
  // Issue #651 — the retention offer. It is projected only when the project
  // configured the trim step AND the deterministic resolver answered the
  // nothing-to-do fallback: housekeeping never outranks an actionable decision.
  const retentionOffer = nextResolution.kind === "fallback"
    && retentionConfig.mode === "archive"
    && pendingTrim.length > 0
    ? buildRetentionContinuation({ schema, row: pendingTrim[0] as PendingTrimRow })
    : null;
  const continuation = retentionOffer ?? buildContinuation({
    schema,
    next,
    receiptRows,
    forge,
    decisionAvailable: nextResolution.kind !== "fallback",
  });
  if (continuation.ok) next.continuation = continuation.continuation;

  const hintInfo = loadHint(lastEnvelope);
  const hint = hintGuard(hintInfo, units, state, next.recommended);
  observations.push(...hint.observations);
  const degradations = [...(gitState.degradations ?? []), ...(forge.degradations ?? []), ...(repairSignal?.degradations ?? []), ...hint.degradations];

  const currentUnit = units.find((unit) => {
    const branch = gitState.branch;
    return branch && (branch.endsWith(unit.id) || branch.includes(unit.id) || (unit.issue != null && branch.includes(`/${unit.issue}-`)));
  }) ?? null;

  /**
   * Issue #753 task P4 — the review-due verdict of the unit the branch is
   * already carrying, projected as `{kind, reasons}` under the same rule the
   * `detail.risk_tier` precedent set (Q6/D2): the projected detail reaches the
   * field as the ceremony op computes it — one classifier, one verdict, never
   * a local second arithmetic. No unit in scope is null, never a slot with an
   * invented verdict: a `review_due: {kind: not_due, reasons: []}` that no
   * ledger grounds would be exactly the fabricated state clause 1 refuses.
   */
  const reviewDueProjection = (() => {
    const verdict = currentUnit ? reviewDueVerdicts.get(currentUnit.id) : null;
    if (verdict === undefined || verdict === null) return null;
    return { kind: verdict.kind, reasons: verdict.reasons };
  })();

  /**
   * The current unit's PR state, from the forge evidence already in hand: `open`
   * when the forge lists the PR open, `merged` when the merge resolver proves the
   * `done` row shipped, else `none`. A hardcoded `open` told every consumer that a
   * merged PR was still open (F23).
   */
  const prStateFor = (unit: Unit | null): string => {
    if (!unit?.pr) return "none";
    if (isOpenPr(unit)) return "open";
    return mergeResolver(unit) ? "merged" : "none";
  };

  // Feature 31 — the same derived count the decider consumes, recomputed every
  // run from the current unit's persisted receipts (no counter is written here).
  // A:12 — the sensor projects the number and stays consumer-side.
  const currentUnitDir = currentUnit ? unitDirFor(currentUnit) : null;
  const reviewLoopCycles = currentUnitDir
    ? deriveReviewLoopCycles(parseReceipts(readProject(path.join(currentUnitDir, "progress.md"))))
    : { spec: 0, plan: 0 };

  const detail = {
    repository_state: nrs,
    risk_tier: riskTier,
    review_due: reviewDueProjection,
    size_tier: sizeTier,
    design_candidates: designCandidates_,
    pre_execution: receiptRows,
    review_loop_cycles: reviewLoopCycles,
    features: projections.features,
    fixes: projections.fixes,
    startable_now: startable.map((entry) => entry.id),
    blocked_units: blocked,
    open_prs: openPrs,
    pending_triage: [],
    untriaged_issues: { count: untriagedNumbers.length, oldest_open: untriagedNumbers.slice(0, 5) },
    workflow_observations: observations,
    degradations,
    ...(continuation.ok ? {} : { continuation_refusal: continuation.refusal }),
    crash_recovery: { verdict: crash.verdict, branches: crash.branches },
    urgent: {
      issues: urgentIssues,
      interruptibility: {
        unit: currentUnit?.id ?? null,
        phase: currentUnit ? (phases.get(currentUnit.id)?.current ?? null) : null,
        dirty: gitState.dirty,
        tasks_from_boundary: currentUnit ? (phases.get(currentUnit.id)?.remaining ?? null) : null,
      },
    },
    ...(substrateNotice ? { substrate_notice: substrateNotice } : {}),
    retention,
  };

  const envelope = {
    skill: "workflow-status",
    state,
    summary: summarize(units, startable, designCandidates_, openPrs),
    unit: currentUnit
      ? { type: currentUnit.kind, id: currentUnit.id, issue: currentUnit.issue ?? null, branch: gitState.branch }
      : { type: "none", id: null, issue: null, branch: gitState.branch || null },
    phase: currentUnit
      ? { current: phases.get(currentUnit.id)?.current ?? null, total: phases.get(currentUnit.id)?.total ?? null, completed: phases.get(currentUnit.id)?.completed ?? null }
      : { current: null, total: null, completed: null },
    pr: currentUnit?.pr
      ? { number: currentUnit.pr.number, url: currentUnit.pr.url, state: prStateFor(currentUnit), head_sha: null, merge_ready: null, ci: null }
      : { number: null, url: null, state: "none", head_sha: null, merge_ready: null, ci: null },
    gates: {
      verification: null,
      review_pending: currentUnit ? (marks.get(currentUnit.id) ? !marks.get(currentUnit.id).current : null) : null,
      audit_pending: null,
    },
    findings: {
      fix_now: projections.fixNow,
      issues_filed: [],
      untriaged: untriagedNumbers.length,
      decisions_recorded: 0,
    },
    blockers,
    dependencies: { unmet: dependencies.unmet, build_order: dependencies.buildOrder },
    recommendations: { product_audit: false, reason: null },
    needs_input: needsInput,
    next,
    detail,
  };

  return { envelope, schema, lastEnvelope };
}

function dependencyBuildOrder(unit: Unit, dependencies: { directDeps: (unit: Unit) => Array<string | undefined>; byId?: Map<string, Unit>; unmetFor: (unit: Unit) => string[] }): string[] {
  const order: string[] = [];
  // The unit itself is marked before the walk starts, and each dependency is
  // marked before the recursion: `seen` is the cycle guard. Marking after the
  // recursive call (the pre-#396 shape) let a declared cycle A -> B -> A re-enter
  // A and overflow the stack, so the sensor died instead of reporting the
  // planning defect `computeDependencies` already detects.
  const seen = new Set([unit.id]);
  const walk = (current: Unit): void => {
    for (const depId of dependencies.directDeps(current)) {
      if (!depId || seen.has(depId)) continue;
      seen.add(depId);
      const dep = dependencies.byId?.get(depId);
      if (dep && dependencies.unmetFor(dep).length > 0) walk(dep);
      order.push(depId);
    }
  };
  walk(unit);
  order.push(unit.id);
  return order;
}

function ciOf(pr: ForgePr): string {
  const rollup = pr.statusCheckRollup;
  if (!Array.isArray(rollup) || rollup.length === 0) return "none";
  if (rollup.some((check) => ["FAILURE", "ERROR", "CANCELLED"].includes(check.conclusion) || check.state === "FAILURE")) return "red";
  if (rollup.some((check) => ["PENDING", "IN_PROGRESS", "QUEUED"].includes(check.status) || check.state === "PENDING")) return "pending";
  return "green";
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

/** The parsed CLI flags. */
export type ParsedArgs =
  | { help: true; version?: undefined; error?: undefined; opts?: undefined }
  | { version: true; help?: undefined; error?: undefined; opts?: undefined }
  | { error: string; help?: undefined; version?: undefined; opts?: undefined }
  | { opts: { jsonOnly: boolean; lastEnvelope: string | null; compact: boolean }; help?: undefined; version?: undefined; error?: undefined };

function parseArgs(argv: string[]): ParsedArgs {
  const opts = { jsonOnly: false, lastEnvelope: null as string | null, compact: false };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--help" || token === "-h") return { help: true };
    if (token === "--version") return { version: true };
    if (token === "--json-only") { opts.jsonOnly = true; continue; }
    if (token === "--compact") { opts.compact = true; continue; }
    if (token === "--last-envelope") {
      const value = argv[i + 1];
      if (value === undefined) return { error: "--last-envelope requires a value" };
      opts.lastEnvelope = value;
      i += 1;
      continue;
    }
    return { error: `unknown flag: ${token}` };
  }
  return { opts };
}

async function main(argv: string[] = process.argv.slice(2)): Promise<number> {
  const parsed = parseArgs(argv);
  if (parsed.help) {
    process.stdout.write(USAGE);
    return 0;
  }
  if (parsed.version) {
    const pkg = schemaPackageManifest();
    process.stdout.write(`${pkg.version ?? "unknown"}\n`);
    return 0;
  }
  if (parsed.error) {
    process.stderr.write(`${parsed.error}\n\n${USAGE}`);
    return FATAL_EXIT_CODE;
  }

  const parsedOpts = parsed.opts as { jsonOnly: boolean; lastEnvelope: string | null; compact: boolean };
  const { envelope, schema } = await buildEnvelope({
    lastEnvelope: parsedOpts.lastEnvelope,
    compact: parsedOpts.compact,
  });
  const validation = schema.validateEnvelope(envelope);
  if (!validation.ok) {
    process.stderr.write(`envelope self-check failed: ${(validation.errors ?? []).join("; ")}\n`);
  }
  process.stdout.write(`${JSON.stringify(envelope, null, 2)}\n`);
  return 0;
}

/**
 * CLI entry: the arguments after `agentic-workflow workflow-status`.
 * Returns a promise of the exit code; a thrown error becomes the sensor's
 * fatal code with one stderr line, never a stack trace in the envelope.
 *
 * @param {string[]} argv
 * @returns {Promise<number>}
 */
export function run(argv: string[]): Promise<number> {
  return main(argv).catch((error: { message?: string }) => {
    process.stderr.write(`workflow-status failed: ${error?.message ?? error}\n`);
    return FATAL_EXIT_CODE;
  });
}
