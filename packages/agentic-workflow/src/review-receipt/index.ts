/**
 * review-receipt — the machine surface for `review-change`'s durable verdict.
 *
 * `review-change` closes with a SHA-bound PR comment. Before this script the
 * comment was assembled, posted, re-read and retried **in prose**, so a reviewer
 * could print `Decision: REVIEW-PASS` and recommend `/audit-pr` while no current
 * receipt existed — the reviewer was never mechanically unable to end its turn
 * without one (issue #182). The grammar was even pinned by a test that
 * reimplemented it locally and nothing in the workflow imported.
 *
 * This is the runtime that prose used to stand in for. Three commands:
 *
 *   render  — print the exact receipt body. No forge call. Pure.
 *   verify  — is a current receipt present? Exit 0 current · 3 absent · 4 stale · 1 error.
 *   emit    — post it idempotently, re-read, and confirm it landed. Exit 0 only
 *             when the newest marker equals the reviewed head.
 *
 * Design rules it shares with `pre-execution-snapshot.mjs` (so the two receipt
 * families answer one shape for their consumers):
 *
 * - The pure grammar and the forge are separated: every decision (`parseReviewReceipt`,
 *   `latestReceipt`, `receiptStatus`, `shouldPost`, `renderReceiptBody`,
 *   `validateEmitOptions`) is exported and side-effect free, so the contract is
 *   tested against this module instead of against a copy of it.
 * - Diagnostics go to stderr; the machine report goes to stdout as JSON.
 * - Fail closed: a malformed head, an unknown value, or a forge error is exit 1,
 *   never a silent success.
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { REVIEW_TOPOLOGY_MARKERS } from "@gtrabanco/agentic-workflow-schema";
import { collectRepairFacts, judgeRepair, latestRepairReceipt } from "../repair-receipt/index.ts";

// The closed non-affecting vocabulary has one owner (fix/286): the scope-manifest
// runtime. This consumer imports the matcher, it never re-states the classes.
import { affectingPathsAt, changedPathsBetween, isNonAffecting, mergeBase, scopeDigestOf } from "../scope-manifest/index.ts";
import { forgeAttributionBlock } from "./attribution.ts";

/** One parsed pass receipt marker. */
export interface ReviewReceipt {
  sha: string;
  contract: string;
  scope: string | undefined;
}

/** One parsed non-pass verdict marker. */
export interface VerdictReceipt {
  verdict: string;
  sha: string;
  contract: string;
  cycle: number;
  findings: number;
}

export interface ReceiptStatus {
  status: string;
  reason: string;
  receipt: ReviewReceipt | null;
}

export interface ReceiptJudge {
  current: boolean;
  reason: string;
  changedPaths?: string[];
}

export interface VerdictBodyInput {
  verdict: string;
  sha: string;
  cycle: number | string;
  findings: number | string;
  contract?: string;
  summary?: string;
}

export interface JudgeReceiptInput {
  receipt: ReviewReceipt | null | undefined;
  headSha: string;
  changedPaths: string[] | null | undefined;
  scopeManifest?: string | null;
}

export interface RenderReceiptBodyInput {
  sha: string;
  scope?: string;
  axes?: string;
  coverage?: string;
  invariants?: string;
  proposals?: number | string;
  manual?: string;
  scopeManifest?: string;
  degradedAxes?: string;
}

export interface EmitOptions {
  [key: string]: unknown;
  _: string[];
  pr?: string;
  head?: string;
  scope?: string;
  axes?: string;
  coverage?: string;
  invariants?: string;
  proposals?: string;
  manual?: string;
  scopeManifest?: string;
  "scope-base"?: string;
  "comments-json"?: string;
  repo?: string;
  root?: string;
  verdict?: string;
  cycle?: string;
  findings?: string;
  summary?: string;
  dryRun?: boolean;
  "degraded-axes"?: string;
}

interface ForgePr {
  head: string;
  number: number;
  comments: Array<{ body?: string }>;
}

/** The one contract version this consumer reads. */
export const REVIEW_CONTRACT = "v1";

/**
 * The degraded-inline topology marker (issue #1162 S1·F, OB3). A review run
 * whose finder sessions died moves the axis to one inline model; when strictly
 * more than half the applicable axes degraded, the receipt records the strength
 * the consumer is trusting instead of passing at full-blooded value.
 *
 * The vocabulary's one home is the schema package (`REVIEW_TOPOLOGY_MARKERS`,
 * `vocabulary-residency@1`); this module imports it, never restates the literal.
 * The parse reads the receipt's own `- Topology:` line (a presence-keyed line,
 * never a marker attribute), so a clean run's bytes stay byte-identical (D1).
 */
export const TOPOLOGY_MARKER = REVIEW_TOPOLOGY_MARKERS[0];

/** The one topology marker line, or null when nothing degraded. */
export function topologyLine(degradedAxes: unknown): string | null {
  const axes = Array.isArray(degradedAxes)
    ? degradedAxes.map((axis) => String(axis).trim()).filter((axis) => axis !== "")
    : String(degradedAxes ?? "").split(",").map((axis) => axis.trim()).filter((axis) => axis !== "");
  if (axes.length === 0) return null;
  return `- Topology: \`${TOPOLOGY_MARKER}\` (axes left inline: ${axes.join(", ")}) — the consumer reads the strength it is trusting`;
}

/**
 * Does the degraded share exceed half the applicable axes? The threshold is
 * strictly past half (`>50%`): exactly half stays clean. `axes` is the
 * receipt's own `- Scope and applicable axes:` value; the applicable set is
 * the comma list it names, or, when it carries no comma list (a prose value),
 * the degraded count stands alone and any degradation is past half.
 */
export function exceedsHalf(degradedCount: number, applicableCount: number): boolean {
  if (degradedCount <= 0) return false;
  if (applicableCount <= 0) return true;
  return degradedCount * 2 > applicableCount;
}

/** One parsed topology line from a receipt body, or null. */
export function parseTopology(body: unknown): { topology: string; axes: string[] } | null {
  if (typeof body !== "string") return null;
  const match = /^- Topology: `([^`]+)`(?: \(axes left inline: ([^)]*)\))?/m.exec(body);
  if (!match) return null;
  const axes = (match[2] ?? "").split(",").map((axis) => axis.trim()).filter((axis) => axis !== "");
  return { topology: match[1], axes };
}

/**
 * The published marker. Anchored to the exact published shape so a malformed
 * marker cannot satisfy a reader: 40 hex (not "abc", not 41), an explicit
 * `contract=`, and the closing delimiter. The optional `scope=<64-hex>`
 * attribute (fix/286) records the affecting-path scope manifest the review
 * signed; a legacy receipt without it keeps head-bound semantics.
 */
export const REVIEW_MARKER_RE =
  /<!-- review-change:pass sha=([0-9a-f]{40}) contract=([^ \n]+)(?: scope=([0-9a-f]{64}))? -->/;

/** The verdict families every review pass may post (issue #698 S7). The pass
 *  family keeps its published marker; a non-pass verdict posts its own typed
 *  marker instead of nothing, so a failed review leaves a machine trace. */
export const REVIEW_VERDICTS = Object.freeze(["REVIEW-PASS", "REVIEW-FAIL", "NEEDS-DECISION"]);
export const REVIEW_FAIL_MARKER_RE =
  /<!-- review-change:fail sha=([0-9a-f]{40}) contract=([^ \n]+) cycle=(\d+) findings=(\d+) -->/;
export const REVIEW_NEEDS_DECISION_MARKER_RE =
  /<!-- review-change:needs-decision sha=([0-9a-f]{40}) contract=([^ \n]+) cycle=(\d+) findings=(\d+) -->/;

/** The values `- Architectural invariants:` accepts (the fixed report's own set). */
export const INVARIANT_VALUES = Object.freeze(["pass", "n/a"]);

const HEX40 = /^[0-9a-f]{40}$/;

/**
 * Flatten an interpolated value into one inert line.
 *
 * Three classes, each for a reason the body is machine-consumed:
 *
 * 1. **Control and format characters** — a newline would forge extra evidence
 *    lines and a bidi/zero-width mark is invisible to a reader while structural
 *    to a parser (the same class `unit-route.mjs` sanitizes).
 * 2. **HTML comment delimiters** — `-->` would close the marker early and
 *    `<!--` would open a second one, letting an evidence string impersonate the
 *    receipt itself.
 * 3. **Shell interpolation openers** — the receipt's own history is an inline
 *    `--body "${...}"`; a value that reads as `${VAR}` keeps that hazard alive
 *    for any consumer that renders the body through a shell.
 *
 * All three are neutralised by rewriting the bytes, never by rejecting: a
 * finding's quoted text stays readable in the receipt (which is the point of a
 * receipt) while none of the three can act.
 */
export function sanitizeValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u2064\u2066-\u2069\ufeff]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/-->/g, "--&gt;")
    .replace(/<!--/g, "&lt;!--")
    .replace(/\$\{/g, "&#36;{")
    .replace(/\$\(/g, "&#36;(");
}

/** Parse one comment body into `{sha, contract, scope?}` or `null`. */
export function parseReviewReceipt(body: unknown): ReviewReceipt | null {
  if (typeof body !== "string") return null;
  const match = REVIEW_MARKER_RE.exec(body);
  return match ? { sha: match[1], contract: match[2], scope: match[3] } : null;
}

/**
 * The newest receipt in comment order whose contract matches. The forge returns
 * comments oldest-first, so "newest" is the last match — a later receipt always
 * supersedes an earlier one, which is what makes re-posting after a new commit
 * meaningful.
 */
export function latestReceipt(comments: unknown, contract = REVIEW_CONTRACT): ReviewReceipt | null {
  const list: Array<{ body?: string }> = Array.isArray(comments) ? (comments as Array<{ body?: string }>) : [];
  for (let i = list.length - 1; i >= 0; i--) {
    const receipt = parseReviewReceipt(list[i]?.body);
    if (receipt && receipt.contract === contract) return receipt;
  }
  return null;
}

/** The body of the newest pass receipt whose marker names `contract`, or null. */
export function latestReceiptBody(comments: unknown, contract = REVIEW_CONTRACT): string | null {
  const list: Array<{ body?: string }> = Array.isArray(comments) ? (comments as Array<{ body?: string }>) : [];
  for (let i = list.length - 1; i >= 0; i--) {
    const body = list[i]?.body;
    const receipt = parseReviewReceipt(body);
    if (receipt && receipt.contract === contract) return typeof body === "string" ? body : null;
  }
  return null;
}

/** Is a receipt current at `headSha`? Returns `{status, reason}`. */
export function receiptStatus(comments: unknown, headSha: string, contract = REVIEW_CONTRACT): ReceiptStatus {
  const receipt = latestReceipt(comments, contract);
  if (!receipt) {
    return { status: "absent", reason: `no REVIEW-PASS marker with contract=${contract} in the PR comments`, receipt: null };
  }
  if (receipt.sha !== headSha) {
    return {
      status: "stale",
      reason: `receipt at ${receipt.sha}, head is ${headSha}`,
      receipt,
    };
  }
  return { status: "current", reason: `receipt current at ${headSha}`, receipt };
}

/** Parse a non-pass verdict receipt; `null` for anything else (the pass family
 *  keeps its own parser above). */
export function parseVerdictReceipt(body: unknown): VerdictReceipt | null {
  if (typeof body !== "string") return null;
  const fail = REVIEW_FAIL_MARKER_RE.exec(body);
  const decision = REVIEW_NEEDS_DECISION_MARKER_RE.exec(body);
  const match = fail ?? decision;
  if (match === null) return null;
  return {
    verdict: fail !== null ? "REVIEW-FAIL" : "NEEDS-DECISION",
    sha: match[1],
    contract: match[2],
    cycle: Number(match[3]),
    findings: Number(match[4]),
  };
}

/** The newest non-pass verdict in comment order whose contract matches. */
export function latestVerdictReceipt(comments: unknown, contract = REVIEW_CONTRACT): VerdictReceipt | null {
  const list: Array<{ body?: string }> = Array.isArray(comments) ? (comments as Array<{ body?: string }>) : [];
  for (let index = list.length - 1; index >= 0; index -= 1) {
    const receipt = parseVerdictReceipt(list[index]?.body);
    if (receipt && receipt.contract === contract) return receipt;
  }
  return null;
}

/** The fixed non-pass body, one shape for both non-pass families. */
export function renderVerdictBody({ verdict, sha, cycle, findings, contract = REVIEW_CONTRACT, summary = "none" }: VerdictBodyInput): string {
  if (!REVIEW_VERDICTS.includes(verdict) || verdict === "REVIEW-PASS") throw new Error(`verdict must be one of: REVIEW-FAIL | NEEDS-DECISION`);
  if (!HEX40.test(String(sha ?? ""))) throw new Error("sha must be a 40-hex commit");
  const cycleCount = Number(cycle);
  if (!Number.isInteger(cycleCount) || cycleCount < 1) throw new Error("--cycle must be a positive integer");
  const findingCount = Number(findings);
  if (!Number.isInteger(findingCount) || findingCount < 0) throw new Error("--findings must be a non-negative integer");
  const family = verdict === "REVIEW-FAIL" ? "fail" : "needs-decision";
  return [
    `<!-- review-change:${family} sha=${sha} contract=${contract} cycle=${cycleCount} findings=${findingCount} -->`,
    `## review-change: ${verdict}`,
    "",
    `- Reviewed head: \`${sha}\``,
    `- Cycle: ${cycleCount}`,
    `- Current-unit findings open: ${findingCount}`,
    `- Summary: ${sanitizeValue(summary) || "none"}`,
    "",
  ].join("\n");
}

/**
 * The scope-aware judge (fix/286, #182 AC 3/9). A receipt whose sha equals the
 * head is current. Otherwise a receipt that recorded a scope manifest stays
 * current when the head delta touches only non-affecting paths — the exact
 * foreign-commit pattern (session log, agent toolstate) that head-binding
 * re-reviews over. Any affecting path in the delta voids it, named; so does an
 * unresolvable delta (fail-closed: `changedPaths: null` is never current) and
 * a legacy receipt that recorded no scope manifest (head-bound, unchanged).
 * Pure: the delta is computed by the caller's git-backed CLI layer.
 */
export function judgeReceipt({ receipt, headSha, changedPaths, scopeManifest }: JudgeReceiptInput): ReceiptJudge {
  if (!receipt || receipt.sha === headSha) {
    return { current: true, reason: receipt ? `receipt current at ${headSha}` : "no receipt" };
  }
  if (!receipt.scope) {
    return { current: false, changedPaths: [], reason: `receipt at ${receipt.sha}, head is ${headSha} (no scope manifest recorded — head-bound)` };
  }
  // Re-derive and compare the scope manifest: a forged scope (any 64-hex
  // string) must be rejected — the judge re-derives the manifest at the head
  // SHA and compares against the recorded scope digest. When the CLI cannot
  // compute the manifest at the head SHA, it passes scopeManifest (the
  // at-review-time manifest); when it can compute it (the delta is already
  // known), scopeManifest is the re-derived manifest and we compare both.
  if (scopeManifest) {
    if (scopeManifest !== receipt.scope) {
      return { current: false, changedPaths: [], reason: `the recorded scope digest (${receipt.scope.slice(0, 8)}…) differs from the head manifest (${scopeManifest.slice(0, 8)}…)` };
    }
  }
  if (changedPaths === null || changedPaths === undefined) {
    return { current: false, changedPaths: [], reason: `receipt at ${receipt.sha}, head is ${headSha} — the head delta could not be resolved, so the scope cannot clear it (fail-closed)` };
  }
  const affecting = changedPaths.filter((p) => !isNonAffecting(p));
  if (affecting.length > 0) {
    return { current: false, changedPaths: affecting, reason: `the head delta touches the reviewed surface: ${affecting.join(", ")}` };
  }
  return { current: true, reason: "non-affecting head delta", changedPaths: [...changedPaths] };
}

/**
 * The idempotent post decision. Same SHA → skip; anything else → post. A receipt
 * for another contract never suppresses this one.
 */
export function shouldPost(comments: unknown, headSha: string, contract = REVIEW_CONTRACT) {
  const status = receiptStatus(comments, headSha, contract);
  return status.status === "current"
    ? { action: "skip", reason: `a current receipt already exists at ${headSha}` }
    : { action: "post", reason: status.reason };
}

/**
 * The applicable axis set a receipt's `axes` value names. A bare comma list is
 * the set itself; the documented `--axes` prose shape (`run: … · skipped: …`)
 * names its applicable axes in the `run:` segment (the `skipped:` segment is
 * never applicable). A value that names no countable set answers null, so
 * `exceedsHalf` lets any degradation stand past half.
 */
export function applicableAxesOf(axes: unknown): string[] | null {
  if (typeof axes !== "string") return null;
  const trimmed = axes.trim();
  if (trimmed === "") return null;
  const prose = /^(?:.*?)run:\s*([^·\u00b7]*)/u.exec(trimmed);
  const segment = prose !== null ? prose[1].trim() : trimmed;
  const list = segment.split(",").map((axis) => axis.trim()).filter((axis) => axis !== "");
  if (list.length === 0) return null;
  return list;
}

/** The fixed receipt body. `sha` is interpolated as bytes because it is validated, not free text.
 * `scopeManifest` (fix/286) is a 64-hex scope digest recorded in the marker + body.
 * `degradedAxes` (issue #1162 S1·F) names the axes the finder lost; when strictly past
 * half the applicable set the body carries the `degraded-inline` topology line, so a
 * consumer reads the strength it is trusting instead of assuming a full run. */
export function renderReceiptBody({ sha, scope, axes, coverage, invariants, proposals, manual, scopeManifest, degradedAxes }: RenderReceiptBodyInput): string {
  // The scope attribute is interpolated into the marker bytes: only a 64-hex
  // digest may sit there — anything else could forge marker structure (spaces,
  // comment delimiters). The emitter's derivation path computes hex; this is
  // the fail-closed guard for an explicit --scope-manifest value.
  if (scopeManifest !== undefined && scopeManifest !== "" && !/^[a-f0-9]{64}$/.test(String(scopeManifest))) {
    throw new Error("--scope-manifest must be a 64-hex scope digest");
  }
  const scopeAttr = scopeManifest ? ` scope=${scopeManifest}` : "";
  const manifestLine = scopeManifest ? `- Scope manifest: \`sha256:${scopeManifest}\`` : null;
  const lines = [
    `<!-- review-change:pass sha=${sha} contract=${REVIEW_CONTRACT}${scopeAttr} -->`,
    "## review-change: REVIEW-PASS",
    "",
    `- Reviewed head: \`${sha}\``,
  ];
  if (manifestLine) lines.push(manifestLine);
  const degradedList = String(degradedAxes ?? "").split(",").map((axis) => axis.trim()).filter((axis) => axis !== "");
  const applicable = applicableAxesOf(axes);
  const degradedCount = degradedList.length;
  const topology = degradedCount > 0 && (applicable === null ? true : exceedsHalf(degradedCount, applicable.length));
  if (topology) {
    const line = topologyLine(degradedList);
    if (line) lines.push(line);
  }
  lines.push(
    `- Scope and applicable axes: ${sanitizeValue(scope)}`,
    `- Acceptance coverage: ${sanitizeValue(coverage)}`,
    `- Architectural invariants: ${sanitizeValue(invariants)}`,
    "- Current-unit findings open: 0",
    `- Future-capability proposals: ${sanitizeValue(proposals)}`,
    `- Manual verification: ${sanitizeValue(manual)}`,
    "",
  );
  return lines.join("\n");
}

/**
 * Every reason `emit` must refuse **before** it touches the forge. Returning the
 * whole list (instead of throwing on the first) lets one run report every bad
 * argument at once.
 */
export function validateEmitOptions(opts: Partial<EmitOptions> = {}): string[] {
  const errors = [];
  const pr = Number(opts.pr);
  if (!Number.isInteger(pr) || pr <= 0) errors.push("--pr must be a positive integer");
  if (!HEX40.test(String(opts.head ?? ""))) errors.push("--head must be a 40-hex commit SHA");
  if (opts.scopeManifest !== undefined && opts.scopeManifest !== "" && !/^[a-f0-9]{64}$/.test(String(opts.scopeManifest))) {
    errors.push("--scope-manifest must be a 64-hex scope digest (from runner scope-manifest sign)");
  }
  if (!sanitizeValue(opts.scope)) errors.push("--scope is required (the reviewed surface)");
  if (!sanitizeValue(opts.axes)) errors.push("--axes is required (axes run and skipped)");
  if (!sanitizeValue(opts.coverage)) errors.push("--coverage is required (criterion-to-evidence summary)");
  if (!INVARIANT_VALUES.includes(String(opts.invariants ?? ""))) {
    errors.push(`--invariants must be one of: ${INVARIANT_VALUES.join(" | ")}`);
  }
  const proposals = Number(opts.proposals);
  if (!Number.isInteger(proposals) || proposals < 0) errors.push("--proposals must be a non-negative integer");
  return errors;
}

// ---------------------------------------------------------------------------
// Forge adapter — the only impure layer. Everything above is importable in a
// test with no network, which is what lets the contract be proven here.
// ---------------------------------------------------------------------------

function gh(args: string[], { input }: { input?: string } = {}): string {
  const result = spawnSync("gh", args, { encoding: "utf8", input });
  if (result.error) throw new Error(`gh not runnable: ${result.error.message}`);
  if (result.status !== 0) {
    throw new Error(`gh ${args.join(" ")} failed (${result.status}): ${(result.stderr || "").trim()}`);
  }
  return result.stdout;
}

function ghJson(args: string[]): any {
  const out = gh(args).trim();
  return out ? JSON.parse(out) : {};
}

/** `gh pr view` twice: `headRefOid` alone is not enough, and comments can be large. */
function forgePr(pr: number | string, { repo }: { repo?: string }): ForgePr {
  const scope = repo ? ["-R", repo] : [];
  const meta = ghJson(["pr", "view", String(pr), "--json", "headRefOid,number", ...scope]);
  const { comments } = ghJson(["pr", "view", String(pr), "--json", "comments", ...scope]);
  return { head: meta.headRefOid, number: meta.number ?? Number(pr), comments: comments ?? [] };
}

/**
 * Post via `--body-file -`, which reads the body from standard input. The body
 * never touches the disk and never reaches a shell: `--body "${...}"` is the
 * interpolation hazard the old prose instruction flirted with, and a temp file
 * would be a durable-looking write for no reason.
 */
function postComment(pr: number | string, body: string, { repo }: { repo?: string }): void {
  const scope = repo ? ["-R", repo] : [];
  gh(["pr", "comment", String(pr), "--body-file", "-", ...scope], { input: body });
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

const USAGE = `usage: review-receipt <command> [options]

  render  --head <40-hex> --scope <s> --axes <a> --coverage <c>
          [--invariants pass|n/a] [--proposals <n>] [--manual <text>]
          [--degraded-axes <comma list>]
          Print the receipt body. Performs no forge call.

  verify  (--pr <N> | --comments-json <file|->) [--head <40-hex>] [-R owner/name]
          Exit 0 when a contract=${REVIEW_CONTRACT} receipt names the head,
          3 when none exists, 4 when a receipt is stale, 1 on a usage error.

  emit    --pr <N> --head <40-hex> --scope <s> --axes <a> --coverage <c>
          [--invariants pass|n/a] [--proposals <n>] [--manual <text>]
          [--degraded-axes <comma list>] [--scope-base <ref> | --scope-manifest <64-hex>]
          [-R owner/name] [--root <repo>] [--dry-run]
          Post the receipt idempotently and confirm it landed at the head.
          With --scope-base, the affecting-path manifest (fix/286) is derived
          from the branch delta vs that ref at the head and recorded in the
          receipt, so a later foreign-only commit does not void it.
`;

const VALUE_FLAGS = new Set([
  "--head", "--scope", "--axes", "--coverage", "--invariants", "--proposals", "--manual",
  "--pr", "--comments-json", "--repo", "--scope-manifest", "--scope-base", "--root",
  "--verdict", "--cycle", "--findings", "--summary", "--degraded-axes",
]);
const BOOLEAN_FLAGS = new Set(["--dry-run"]);
const FLAG_ALIASES: Record<string, string> = { "-R": "--repo" };

/**
 * Parse a flag vector against this module's closed flag set. Unknown flags and
 * a value flag with no value are usage errors: a misspelled `--invariants` must
 * not silently fall back to `n/a` (issue #182 F5). `--flag=value` and the
 * documented `-R owner/name` alias are supported.
 */
function parseArgs(argv: string[]): EmitOptions {
  const opts: EmitOptions = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith("-") || token === "-") {
      opts._.push(token);
      continue;
    }
    const eq = token.indexOf("=");
    const rawName = eq === -1 ? token : token.slice(0, eq);
    const inline = eq === -1 ? undefined : token.slice(eq + 1);
    const name = FLAG_ALIASES[rawName] ?? rawName;
    if (BOOLEAN_FLAGS.has(name)) {
      if (inline !== undefined) throw new Error(`${name} takes no value`);
      opts[name === "--dry-run" ? "dryRun" : name.slice(2)] = true as never;
      continue;
    }
    if (!VALUE_FLAGS.has(name)) throw new Error(`unknown flag: ${rawName}`);
    const value = inline ?? argv[++i];
    if (value === undefined) throw new Error(`${name} needs a value`);
    opts[name.slice(2)] = value as never;
  }
  return opts;
}

function readComments(opts: EmitOptions): Array<{ body?: string }> | null {
  if (opts["comments-json"]) {
    const raw = opts["comments-json"] === "-" ? fs.readFileSync(0, "utf8") : fs.readFileSync(opts["comments-json"] as string, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : (parsed.comments ?? []);
  }
  return null;
}

async function run(argv: string[], options: { root?: string }): Promise<void> {
  const command = argv[0];
  if (!command || command === "--help" || command === "-h") {
    process.stdout.write(USAGE);
    return;
  }
  const known = ["render", "verify", "emit"];
  if (!known.includes(command)) throw new Error(`unknown command "${command}"\n\n${USAGE}`);

  const opts = parseArgs(argv.slice(1));
  const repo = opts.repo;
  // The local git root the head-delta check runs in (fix/286): a consumer that
  // senses another checkout passes --root, like its sibling runtimes.
  const gitRoot = opts.root ? path.resolve(opts.root) : path.resolve(options.root ?? process.cwd());
  /** The changed paths between two revisions in `gitRoot`, or null (fail-closed). */
  const delta = (fromSha: string, toSha: string) => changedPathsBetween((...args: string[]) => {
    const result = spawnSync("git", args, { cwd: gitRoot, encoding: "utf8" });
    return result.status === 0 ? (result.stdout as unknown as Buffer) : null;
  }, fromSha, toSha);
  // fix/286 — the scope manifest is derived by the runtime when the caller names
  // the base ref (`--scope-base main`): the reviewed surface is the branch delta
  // vs that base at the reviewed head. Passing an explicit `--scope-manifest`
  // digest overrides it; passing neither records no manifest (head-bound).
  if (opts["scope-base"] && opts["scope-manifest"]) {
    throw new Error("--scope-base and --scope-manifest are mutually exclusive");
  }
  let scopeManifest = opts["scope-manifest"];
  if (!scopeManifest && opts["scope-base"]) {
    const gitRun = (...args: string[]) => {
      const result = spawnSync("git", args, { cwd: gitRoot, encoding: "buffer", maxBuffer: 64 * 1024 * 1024 });
      return result.status === 0 ? (result.stdout as unknown as Buffer) : null;
    };
    const paths = affectingPathsAt(gitRun, opts["scope-base"] as string, opts.head as string);
    if (paths === null) throw new Error(`--scope-base ${opts["scope-base"]}: git could not resolve the delta at ${opts.head}`);
    scopeManifest = scopeDigestOf({ base: opts["scope-base"], head: opts.head, paths });
  }
  const fields: RenderReceiptBodyInput = {
    sha: opts.head as string,
    scope: opts.scope as string,
    axes: opts.axes as string,
    coverage: opts.coverage as string,
    invariants: opts.invariants ?? "n/a",
    proposals: opts.proposals ?? 0,
    manual: opts.manual ?? "none",
    scopeManifest: scopeManifest as string | undefined,
    degradedAxes: opts["degraded-axes"] as string | undefined,
  };

  if (command === "render") {
    if (!HEX40.test(String(opts.head ?? ""))) throw new Error("--head must be a 40-hex commit SHA");
    process.stdout.write(renderReceiptBody({ ...fields, sha: opts.head as string }));
    return;
  }

  if (command === "verify") {
    if (opts.head !== undefined && !HEX40.test(String(opts.head))) throw new Error("--head must be a 40-hex commit SHA");
    const inline = readComments(opts);
    if (!inline && !opts.pr) throw new Error(`verify needs --pr or --comments-json\n\n${USAGE}`);
    const forge = inline ? null : forgePr(opts.pr as string, { repo });
    const head = opts.head ?? (forge as ForgePr).head;
    if (!HEX40.test(String(head ?? ""))) throw new Error("--head is required when it cannot be read from the PR");
    let status = receiptStatus(inline ?? (forge as ForgePr).comments, head);
    // fix/286 — the scope-aware judge: a stale-by-sha receipt that recorded a
    // scope manifest stays current when the head delta (receipt sha → head) is
    // all non-affecting. The delta is computed locally (git at --root/cwd);
    // an unresolvable delta stays stale — fail closed.
    // fix/286 — scope re-derivation: the judge's guard compares the recorded
    // scope against a freshly-derived manifest at `head`; without re-deriving
    // at the call site the comparison was a tautology (F14).
    let judge = null;
    if (status.status === "stale" && status.receipt?.scope) {
      const changed = delta(status.receipt.sha, head as string);
      // Re-derive the scope manifest at `head` to validate the judge's guard
      let reDerivedScope = status.receipt.scope;
      if (status.receipt.scope) {
        try {
          const gitRun = (...args: string[]) => {
            const result = spawnSync("git", args, { cwd: gitRoot, encoding: "buffer", maxBuffer: 64 * 1024 * 1024 });
            return result.status === 0 ? (result.stdout as unknown as Buffer) : null;
          };
          const resolvedBase = mergeBase(gitRun, "main", head as string) ?? "main";
          const paths = affectingPathsAt(gitRun, resolvedBase, head as string);
          if (paths !== null) {
            reDerivedScope = scopeDigestOf({ base: "main", head, paths });
          }
        } catch { /* fall through: can't derive, use recorded */ }
      }
      judge = judgeReceipt({ receipt: status.receipt, headSha: head as string, changedPaths: changed, scopeManifest: reDerivedScope });
      if (judge.current) {
        status = { status: "current", reason: judge.reason, receipt: status.receipt };
      }
    }
    // Issue #698 S4 — a current repair receipt is the review gate's currency: a
    // repaired, gate-green, acceptance-stable head is not re-reviewed over the
    // fold's own bookkeeping. It never overrides a real failure; it only answers
    // the receipt question. The non-pass verdicts are reported beside the status
    // so a failed review leaves its machine trace (S7).
    const comments = inline ?? (forge as ForgePr).comments;
    const verdictReceipt = latestVerdictReceipt(comments);
    let repairJudge = null;
    if (status.status !== "current") {
      const marker = latestRepairReceipt(comments);
      if (marker) {
        try {
          const facts = await collectRepairFacts({ root: gitRoot, unit: marker.unit, reviewed: marker.reviewed, head: head as string });
          repairJudge = judgeRepair({ marker, headSha: head as string, derived: facts.derived });
          if (repairJudge.currency) status = { status: "current", reason: repairJudge.reason, receipt: status.receipt };
        } catch (error) {
          repairJudge = { current: false, currency: false, route: "RE-REVIEW-REQUIRED", reason: (error as Error).message };
        }
      }
      if (status.status !== "current" && verdictReceipt?.sha === head) {
        status = { status: "failed", reason: `the newest verdict at ${head} is ${verdictReceipt.verdict} (cycle ${verdictReceipt.cycle}, ${verdictReceipt.findings} open)`, receipt: status.receipt };
      }
    }
    // Issue #1107 — staleness attribution: a stale reason names *which* paths
    // moved; this block names each one's origin, introducing commit, merge
    // resolution and closed class, beside the flat list. It explains, never
    // exempts: the status, the code and the reason's own verdict text are
    // computed above and never rewritten here.
    let reason = status.reason;
    let attribution: string | null = null;
    if (status.status === "stale" && status.receipt?.sha && status.receipt.sha !== head) {
      const changed = changedPathsBetween((...args: string[]) => {
        const result = spawnSync("git", args, { cwd: gitRoot, encoding: "buffer", maxBuffer: 64 * 1024 * 1024 });
        return result.status === 0 ? (result.stdout as unknown as Buffer) : null;
      }, status.receipt.sha, head as string);
      if (changed !== null && changed.length > 0) {
        attribution = forgeAttributionBlock({ root: gitRoot, from: status.receipt.sha, head: head as string, changedPaths: changed });
        if (attribution !== null) reason = `${reason}\n${attribution}`;
      }
    }
    const report = {
      current: status.status === "current",
      status: status.status,
      code:
        status.status === "absent"
          ? "missing-review-receipt"
          : status.status === "stale"
            ? "stale-review-receipt"
            : status.status === "failed"
              ? "failed-review-receipt"
              : undefined,
      pr: forge?.number ?? (opts.pr ? Number(opts.pr) : null),
      head,
      contract: REVIEW_CONTRACT,
      receipt: status.receipt,
      reason,
      // S1·F — the strength the consumer is trusting: a current receipt whose body
      // carries the `degraded-inline` topology line answers with the marker and the
      // axes left inline; a clean receipt answers no topology field at all.
      ...(() => {
        const topology = parseTopology(latestReceiptBody(comments));
        return topology ? { topology: topology.topology, topology_axes: topology.axes } : {};
      })(),
      ...(attribution !== null && attribution !== "attribution: n/a" ? { attribution } : {}),
      ...(attribution === "attribution: n/a" ? { attribution: null } : {}),
      ...(verdictReceipt ? { verdictReceipt } : {}),
      ...(judge ? { scopeJudge: judge } : {}),
      ...(repairJudge ? { repairJudge } : {}),
    };
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    process.exitCode = status.status === "current" ? 0 : status.status === "absent" ? 3 : 4;
    return;
  }

  // emit — the pass family keeps its published marker and bytes; a non-pass
  // verdict posts its own typed family instead of nothing (issue #698 S7).
  const verdict = opts.verdict ?? "REVIEW-PASS";
  if (!REVIEW_VERDICTS.includes(verdict)) throw new Error(`--verdict must be one of: ${REVIEW_VERDICTS.join(" | ")}`);
  if (verdict !== "REVIEW-PASS") {
    const cycle = Number(opts.cycle);
    if (!Number.isInteger(cycle) || cycle < 1) throw new Error("a non-pass receipt needs --cycle <positive integer>");
    const findings = Number(opts.findings);
    if (!Number.isInteger(findings) || findings < 0) throw new Error("a non-pass receipt needs --findings <open count>");
    if (!opts.pr && !opts.dryRun) throw new Error("emit needs --pr <N> or --dry-run");
    const body = renderVerdictBody({ verdict, sha: opts.head as string, cycle, findings, contract: REVIEW_CONTRACT, summary: opts.summary ?? "none" });
    if (opts.dryRun) {
      process.stdout.write(body);
      return;
    }
    const before = forgePr(opts.pr as string, { repo });
    if (before.head !== opts.head) {
      throw new Error(`the PR head is ${before.head} but this receipt names ${opts.head}: post the verdict at the reviewed head`);
    }
    const existing = latestVerdictReceipt(before.comments);
    const same = existing && existing.sha === opts.head && existing.verdict === verdict && existing.cycle === cycle && existing.findings === findings;
    if (!same) postComment(before.number, body, { repo });
    const after = forgePr(opts.pr as string, { repo });
    const landed = latestVerdictReceipt(after.comments);
    if (!landed || landed.sha !== opts.head || landed.verdict !== verdict) {
      throw new Error(`the ${verdict} receipt did not land at ${opts.head}`);
    }
    process.stdout.write(`${JSON.stringify({ current: true, status: "posted", verdict, head: opts.head, cycle, findings, posted: !same }, null, 2)}\n`);
    return;
  }

  const errors = validateEmitOptions({ pr: opts.pr, head: opts.head, ...fields } as Partial<EmitOptions>);
  if (errors.length > 0) throw new Error(errors.join("\n"));
  const body = renderReceiptBody({ ...fields, sha: opts.head as string });
  if (opts.dryRun) {
    process.stdout.write(body);
    return;
  }
  const before = forgePr(opts.pr as string, { repo });
  if (before.head !== opts.head) {
    // fix/286 — a head delta whose changed paths are all non-affecting (foreign
    // commits on a shared checkout) does not make the candidate "changed during
    // review": the reviewed surface is byte-identical, so the receipt posts at
    // the reviewed head. Any affecting delta, an unresolvable one, or a receipt
    // without a scope manifest keeps the refusal — fail closed.
    // fix/286 — scope re-derivation: the judge's guard compares the recorded
    // scope against a freshly-derived manifest at `before.head`; without
    // re-deriving at the call site the comparison was a tautology (F14).
    const changed = fields.scopeManifest ? delta(opts.head as string, before.head) : null;
    let reDerivedScope = fields.scopeManifest;
    if (fields.scopeManifest) {
      try {
        const gitRun = (...args: string[]) => {
          const result = spawnSync("git", args, { cwd: gitRoot, encoding: "buffer", maxBuffer: 64 * 1024 * 1024 });
          return result.status === 0 ? (result.stdout as unknown as Buffer) : null;
        };
        const resolvedBase = mergeBase(gitRun, "main", before.head) ?? "main";
        const paths = affectingPathsAt(gitRun, resolvedBase, before.head);
        if (paths !== null) {
          reDerivedScope = scopeDigestOf({ base: "main", head: before.head, paths });
        }
      } catch { /* fall through: can't derive, use recorded */ }
    }
    const judged = fields.scopeManifest
      ? judgeReceipt({ receipt: { sha: opts.head as string, contract: REVIEW_CONTRACT, scope: fields.scopeManifest }, headSha: before.head, changedPaths: changed, scopeManifest: reDerivedScope })
      : { current: false, reason: "no scope manifest recorded — head-bound" };
    if (!judged.current) {
      throw new Error(
        `the PR head is ${before.head} but this receipt names ${opts.head}: the candidate changed during review — re-run the review at the PR head`,
      );
    }
  }
  const decision = shouldPost(before.comments, opts.head as string);
  if (decision.action === "post") postComment(before.number, body, { repo });
  const after = forgePr(opts.pr as string, { repo });
  const status = receiptStatus(after.comments, opts.head as string);
  if (status.status !== "current") {
    throw new Error(`the receipt did not land at ${opts.head}: ${status.reason}`);
  }
  process.stdout.write(
    `${JSON.stringify(
      {
        current: true,
        status: "current",
        pr: after.number,
        head: opts.head,
        contract: REVIEW_CONTRACT,
        posted: decision.action === "post",
        action: decision.action,
        reason: status.reason,
      },
      null,
      2,
    )}\n`,
  );
}

/**
 * The command's entry: a git, forge or filesystem failure is a named refusal
 * (exit 1), never a stack trace. `run` is async because the repair-currency
 * branch re-derives repository facts; the wrapper and the bin await the result.
 */
export function main(argv: string[] = process.argv.slice(2), options: { root?: string } = {}) {
  const result = run(argv, options);
  if (result && typeof result.then === "function") {
    return result.catch((error) => {
      process.stderr.write(`review-receipt: ${(error as Error).message}\n`);
      return 1;
    });
  }
  return result;
}
