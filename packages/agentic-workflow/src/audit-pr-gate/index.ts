/**
 * audit-pr-gate — the machine surface of the merge gate.
 *
 * `audit-pr`'s decision was prose end to end: the receipt currency rule, the
 * gate set, the verdict and the idempotent `audit-pr:merge-ready` comment all
 * existed as sentences in a reference file plus a **local reimplementation**
 * inside `packages/agentic-workflow/test/audit-pr-receipt.test.mjs` — a test of a copy of a rule no
 * runtime executed (issue #182). This module is that runtime.
 *
 * Split by purity, as `runner review-receipt` does:
 *
 * - Every decision is an exported pure function (`newestAuditComment`,
 *   `auditVerdict`, `mergeCommentAction`, `blockedCommentAction`,
 *   `hygieneFromState`, `renderMergeReadyBody`, `renderBlockedBody`), so
 *   `audit-pr-receipt.test.mjs` proves the contract
 *   against the code the skill runs instead of against itself.
 * - The CLI reads forge/git state and prints one JSON report on stdout;
 *   diagnostics go to stderr, and every uncertainty fails closed.
 *
 * The receipt gate is **first**: without a current `review-change` receipt —
 * and no current repair receipt answering it (issue #698 S4/S5) — the gate set
 * is not evaluated at all. That ordering is the point — an absent receipt routes
 * back to `/review-change`, and re-reviewing the diff from the
 * merge gate is exactly the duplicated work the routing forbids.
 *
 * Hygiene gates (`tree-clean`, `branch-pushed`, `pr-ready`) were the missing
 * half of the merge contract: terminal hygiene had no owner at merge time, so a
 * clean, pushed, non-draft PR was an assumption rather than a checked fact.
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import process from "node:process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { sectionText } from "../runner/unit-doc-phases.ts";
import { spawnCrateEntry } from "../crate-entry.ts";

/** This package's bin: the one entry every command shares (source mode only —
 *  an embedded binary answers itself, so its argv carries no script path). */
const BIN = fileURLToPath(new URL("../../bin/agentic-workflow.ts", import.meta.url));

// `receiptStatus`/`judgeReceipt` are the review receipt's own grammar; importing
// them (rather than restating it) is what keeps one parser for one grammar —
// fix/286 adds the scope-aware judge to the same import.
import { judgeReceipt, latestReceipt, receiptStatus } from "../review-receipt/index.ts";

export interface GateOutcome {
  outcome: string;
  reason?: string;
}

export type GateValue = string | GateOutcome;

export type GateMap = Record<string, GateValue>;

export interface GateReport {
  [name: string]: GateOutcome;
}

export interface AcceptanceRow {
  id: string;
  criterion: string;
  provedBy: string;
}

export interface TierCloseout {
  tier: string;
  session: boolean;
  owesSession: boolean;
  autoMerge: boolean;
  evidence: string;
  mergeReadyMarker: boolean;
  required: readonly string[];
  escalation: string | null;
  receipts: readonly string[];
}

export interface AuditReceipt {
  sha: string;
  contract: string;
  scope?: string;
}

export interface AuditVerdictInput {
  comments: unknown;
  headSha: string;
  gates?: GateMap;
  changedPaths?: string[] | null | undefined;
  repair?: RepairJudgeLike | null;
}

export interface RepairJudgeLike {
  current: boolean;
  currency?: boolean;
  route?: string;
  reason: string;
}

export interface AuditVerdict {
  verdict: string;
  reason: string;
  route: string | null;
  gatesEvaluated: boolean;
  blockers: string[];
  gates?: GateReport;
  unevaluatable?: string[];
  receiptSource?: string;
  repairJudge?: unknown;
  scopeJudge?: unknown;
  attribution?: string | null;
}

export interface HygieneState {
  gates: Record<string, string>;
  blockers: string[];
  repairs: string[];
  clean?: boolean;
}

export interface ForgeState {
  head: string;
  number: number;
  isDraft: boolean | null;
  mergeable?: string;
  comments: Array<{ body?: string }>;
}

export interface CommandOptions {
  _: string[];
  [key: string]: unknown;
}
import { changedPathsBetween } from "../scope-manifest/index.ts";
import { forgeAttributionBlock } from "../review-receipt/attribution.ts";
import { foreignPorcelainLines } from "../machine-ledger/index.ts";
import { collectRepairFacts, judgeRepair, latestRepairReceipt } from "../repair-receipt/index.ts";

export const AUDIT_CONTRACT = "v1";
export const AUDIT_MARKER_RE = /<!-- audit-pr:merge-ready sha=([0-9a-f]{40}) -->/;

/** The BLOCKED verdict's own receipt (issue #698 S7): a typed marker, so a failed
 *  audit leaves the same machine trace its merge-ready sibling does. */
export const AUDIT_BLOCKED_MARKER_RE = /<!-- audit-pr:blocked sha=([0-9a-f]{40}) blockers=(\d+) route=([^ \n]+) -->/;

/**
 * The merge gate's per-gate outcome vocabulary (issue #702 S5/S10).
 *
 * `pass` and `fail` are this report's own spellings of the receipt family's
 * `passed`/`failed`; `skipped` and `unevaluatable` are the same values the
 * published gate-check-status family carries, and `unevaluatable` is the one a
 * gate nobody could read must answer: an ambiguous `HEAD`, an unprovable
 * merge-base, a forge this checkout cannot reach. Folding that into `failed`
 * accuses content nobody observed and misroutes the diagnosis.
 *
 * One owner: the value is declared by `GATE_CHECK_STATUSES` in
 * `@gtrabanco/agentic-workflow-schema`, and no second copy of that set lives here.
 */
export const GATE_OUTCOMES = Object.freeze(["pass", "fail", "skipped", "unevaluatable"]);

/**
 * The closed gate set. Every name must be present with value `pass` for a
 * MERGE-READY verdict; an omitted gate fails closed. The first ten are the
 * gates `audit-pr` has always evaluated; the last three are the terminal-hygiene
 * gates that previously had no owner (issue #182).
 */
export const GATE_NAMES = Object.freeze([
  "acceptance-coverage",
  "phases-complete",
  "scope-creep",
  "docs-updated",
  "traceability",
  "ci",
  "mergeability",
  "closure",
  "descope",
  "invariants",
  "tree-clean",
  "branch-pushed",
  "pr-ready",
  // The gate receipt (issue #409): a missing or stale envelope is a blocker, so
  // a caller that omits the name fails closed exactly like a failed gate.
  "gate-receipt",
  // The acceptance-demonstration gate (unit 974 S3, #829 AC3): every AC in the
  // governing unit doc's `## Acceptance criteria` links a demonstration (the
  // `Proved by` cell names a command, a test or a capture). It is 100% decidable
  // from the unit doc's own bytes, so owner D3 mechanizes it here instead of
  // leaving the audit-pr session to eyeball it.
  "acceptance-demonstration",
]);

/** The hygiene subset, in report order. */
export const HYGIENE_GATES = Object.freeze(["tree-clean", "branch-pushed", "pr-ready"]);

/**
 * The tier-gated closeout (unit 974 S3, #829): the audit-pr **session** runs for
 * the `high` tier only. The `high` tier keeps today's ordered terminal stage
 * exactly (`/review-change`, then `/audit-pr`); the `standard` tier closes
 * receipt-only — the machine gate's own verdict over the `review-change:pass`
 * receipt and the `gate-receipt@1`, with no session owed and no session marker
 * posted. `/audit-pr` remains the owner's optional escalation on `standard`,
 * never a required session.
 */
const TIER_CLOSEOUTS = Object.freeze({
  standard: Object.freeze({
    tier: "standard",
    session: false,
    owesSession: false,
    autoMerge: false,
    evidence: "machine-gate",
    mergeReadyMarker: false,
    required: Object.freeze(["/review-change"]),
    escalation: "/audit-pr",
    receipts: Object.freeze(["review-change:pass", "gate-receipt@1"]),
  }),
  high: Object.freeze({
    tier: "high",
    session: true,
    owesSession: true,
    autoMerge: false,
    evidence: "audit-session",
    mergeReadyMarker: true,
    required: Object.freeze(["/review-change", "/audit-pr"]),
    escalation: null,
    receipts: Object.freeze(["review-change:pass", "gate-receipt@1", "audit-pr:merge-ready"]),
  }),
});

/** The closeout contract for one tier: `standard` is receipt-only, `high` keeps
 *  the ordered terminal stage. An unknown tier fails closed to the `high` plan
 *  (the session), never to a silent session-less closeout. */
export function tierCloseout(tier: string | undefined): TierCloseout {
  if (tier === "standard") return TIER_CLOSEOUTS.standard;
  if (tier === "high") return TIER_CLOSEOUTS.high;
  return TIER_CLOSEOUTS.high;
}

/**
 * The acceptance-demonstration gate (unit 974 S3, #829 AC3) — pure, reading the
 * governing unit doc's own bytes: every `## Acceptance criteria` row's `Proved
 * by` cell must name a demonstration (a command, a test path or a capture). A
 * blank `Proved by` cell is a `fail` naming the criterion; a unit doc with no
 * acceptance-criteria table answers `pass` with reason `no-acceptance-table`
 * (an XS/fix unit may carry prose; nothing to demonstrate).
 *
 * The gate is 100% decidable from the unit doc — owner D3 mechanizes it here so
 * the audit-pr session never eyeballs it.
 */
export function acceptanceDemonstrationGate({ root = process.cwd(), unit = null }: { root?: string; unit?: string | null } = {}): GateOutcome {
  const docPath = resolveUnitDocPath(root, unit);
  if (docPath === null) return { outcome: "pass", reason: "no-unit-doc" };
  const text = fs.readFileSync(docPath, "utf8");
  const section = sectionText(text, "Acceptance criteria");
  if (section === null) return { outcome: "pass", reason: "no-acceptance-table" };
  const rows = parseAcceptanceRows(section);
  if (rows.length === 0) return { outcome: "pass", reason: "no-acceptance-table" };
  const missing = rows.filter((row) => row.provedBy === "");
  if (missing.length > 0) {
    return { outcome: "fail", reason: `AC without a demonstration: ${missing.map((row) => row.id).join(", ")}` };
  }
  return { outcome: "pass" };
}

/** The gates the machine can derive on its own from the checkout, by name — the
 *  caller merges this on top of an explicit `--gates-json` (explicit wins). */
export function latestAuditGates({ root = process.cwd(), unit = null }: { root?: string; unit?: string | null } = {}): Record<string, GateOutcome> {
  return { "acceptance-demonstration": acceptanceDemonstrationGate({ root, unit }) };
}

/** Resolve the governing unit doc for `root`, scoped by `unit` when named or by
 *  the checkout's branch when not (`null` when neither names one). */
function resolveUnitDocPath(root: string, unit: string | null): string | null {
  if (unit) {
    for (const home of ["docs/features", "docs/fix"]) {
      const direct = path.join(root, home, unit, "SPEC.md");
      if (fs.existsSync(direct)) return direct;
    }
  }
  const git = spawnSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { cwd: root, encoding: "utf8" });
  const branch = git.status === 0 ? git.stdout.trim() : "";
  const match = /^(?:feat|feature|fix)\/(\d+)-/u.exec(branch);
  if (!match) return null;
  for (const home of ["docs/features", "docs/fix"]) {
    let entries = [];
    try {
      entries = fs.readdirSync(path.join(root, home), { withFileTypes: true });
    } catch {
      continue;
    }
    const hit = entries.find((entry) => entry.isDirectory() && entry.name.startsWith(`${match[1]}-`));
    if (hit) {
      const full = path.join(root, home, hit.name, "SPEC.md");
      if (fs.existsSync(full)) return full;
    }
  }
  return null;
}

/** Parse the `## Acceptance criteria` table: `| # | Criterion | Proved by |` rows. */
function parseAcceptanceRows(section: string): AcceptanceRow[] {
  const rows: AcceptanceRow[] = [];
  for (const line of section.split("\n")) {
    if (!line.trim().startsWith("|")) continue;
    const cells = line.trim().replace(/^\|/u, "").replace(/\|$/u, "").split("|").map((cell) => cell.trim());
    if (cells.length < 3) continue;
    if (/^-+$/u.test(cells[0]) || /^#$/u.test(cells[0]) || /^criterion$/iu.test(cells[1] ?? "")) continue;
    rows.push({ id: cells[0], criterion: cells[1], provedBy: (cells[2] ?? "").replace(/^n\/?a$/iu, "") });
  }
  return rows;
}

/** The newest `audit-pr:merge-ready` marker, or `null`. */
export function newestAuditComment(comments: unknown): string | null {
  const list: Array<{ body?: string }> = Array.isArray(comments) ? (comments as Array<{ body?: string }>) : [];
  for (let i = list.length - 1; i >= 0; i--) {
    const match = AUDIT_MARKER_RE.exec(list[i]?.body ?? "");
    if (match) return match[1];
  }
  return null;
}

/**
 * One gate's outcome and the reason it holds it, for every gate in the closed
 * set. A gate the caller never supplied was **not evaluated** — its own outcome
 * with its own reason, never a content failure (issue #702 S5).
 *
 * A value may be the outcome string or `{ outcome, reason }`, so a caller that
 * knows why a gate could not be read says so instead of implying a failure.
 */
export function gateReport(gates: GateMap = {}): GateReport {
  const report: GateReport = {};
  for (const name of GATE_NAMES) {
    const value: GateValue | undefined = gates[name];
    const stated = value !== null && typeof value === "object" ? value.outcome : value;
    const reason = value !== null && typeof value === "object" ? value.reason : undefined;
    if (stated === undefined || stated === null || stated === "") {
      report[name] = { outcome: "unevaluatable", reason: "not-evaluated" };
    } else if (stated === "pass" || stated === "fail" || stated === "skipped" || stated === "n/a") {
      report[name] = { outcome: stated, ...(reason ? { reason } : {}) };
    } else if (stated === "unevaluatable") {
      report[name] = { outcome: "unevaluatable", reason: typeof reason === "string" && reason !== "" ? reason : "reported" };
    } else {
      // Fail closed on a value outside the vocabulary: a gate that is not exactly
      // a pass did not pass, and the reason names the value nobody published.
      report[name] = { outcome: "unevaluatable", reason: `unknown-outcome:${String(stated)}` };
    }
  }
  return report;
}

/** The blocker line for one gate: the outcome and, when it has one, its reason. */
export function gateBlocker(name: string, { outcome, reason }: GateOutcome): string {
  if (outcome === "unevaluatable") return `gate ${name} unevaluatable: ${reason ?? "not-evaluated"}`;
  if (outcome === "fail") return reason ? `gate ${name} failed: ${reason}` : `gate ${name} failed`;
  return `gate ${name} ${outcome}`;
}

/**
 * The merge verdict.
 *
 * Precedence is deliberate and tested: an absent/stale receipt blocks *before*
 * any gate is read (`gatesEvaluated: false`) so the audit never re-reviews and
 * never implies a gate result it did not compute. Only once the receipt is
 * current does each gate get read, and every gate that is not exactly `pass`
 * blocks — with the outcome it actually holds (`gateReport`).
 */
export function auditVerdict({ comments, headSha, gates = {}, changedPaths, repair = null }: AuditVerdictInput): AuditVerdict {
  let status = receiptStatus(comments, headSha);
  // A current repair receipt is the review gate's currency (issue #698 S4/S5):
  // the fold repaired only ceremony/docs, the acceptance blob is unchanged and
  // the gate ran green, so a review receipt staled by that bookkeeping never
  // re-opens a full review. The remaining gates still decide, below.
  let receiptSource = "review";
  let repairJudge: RepairJudgeLike | null = null;
  // fix/286 (#182 AC 3/9) — a receipt that recorded a scope manifest stays
  // current across a head delta whose changed paths are all non-affecting
  // (foreign session-log/toolstate commits); any affecting path, an
  // unresolvable delta, or a legacy scope-less receipt keeps the BLOCKED
  // precedence: the receipt gate still fires before any gate is read.
  let scopeJudge: { current: boolean; reason: string } | null = null;
  if (status.status === "stale" && status.receipt?.scope) {
    scopeJudge = judgeReceipt({ receipt: status.receipt, headSha, changedPaths, scopeManifest: status.receipt.scope });
    if (scopeJudge.current) {
      status = { status: "current", reason: scopeJudge.reason, receipt: status.receipt };
    }
  }
  if (status.status !== "current" && repair?.current) {
    status = { status: "current", reason: `repair receipt currency at ${headSha}`, receipt: status.receipt };
    receiptSource = "repair";
    repairJudge = repair;
  }
  if (status.status !== "current") {
    return {
      verdict: "BLOCKED",
      reason: repair && !repair.current ? `repair receipt not current: ${repair.reason}` : status.reason,
      route: "/review-change",
      gatesEvaluated: false,
      blockers: [repair && !repair.current ? `repair receipt not current: ${repair.reason}` : status.reason],
      ...(repairJudge ? { repairJudge } : {}),
      ...(scopeJudge && !scopeJudge.current ? { scopeJudge } : {}),
    };
  }
  const report = gateReport(gates);
  // The repair receipt already re-derived the gate's currency (current + pass,
  // or stale only over ceremony bookkeeping), so a stale gate judge answer is
  // cleared with its reason. A genuinely missing/invalid/red gate never is.
  if (repairJudge && report["gate-receipt"]?.outcome === "fail") {
    report["gate-receipt"] = { outcome: "pass", reason: "repair receipt gate currency" };
  }
  const blocking = GATE_NAMES.filter((name) => report[name].outcome !== "pass" && report[name].outcome !== "n/a");
  if (blocking.length > 0) {
    return {
      verdict: "BLOCKED",
      reason: blocking.map((name) => gateBlocker(name, report[name])).join("; "),
      route: null,
      gatesEvaluated: true,
      blockers: blocking.map((name) => gateBlocker(name, report[name])),
      gates: report,
      unevaluatable: GATE_NAMES.filter((name) => report[name].outcome === "unevaluatable"),
      receiptSource,
      ...(repairJudge ? { repairJudge } : {}),
    };
  }
  return {
    verdict: "MERGE-READY",
    reason: "receipt current; every applicable gate passes",
    route: null,
    gatesEvaluated: true,
    blockers: [],
    gates: report,
    unevaluatable: [],
    receiptSource,
    ...(repairJudge ? { repairJudge } : {}),
    ...(scopeJudge?.current ? { scopeJudge } : {}),
  };
}

/**
 * The merge-ready comment action. Idempotent by the SHA marker: a newer marker
 * always wins, so a re-audit at the same head skips and a later head re-comments.
 * A BLOCKED verdict never posts this marker — a stale green flag on a blocked
 * PR is worse than none; it posts its own `audit-pr:blocked` receipt instead
 * (issue #698 S7).
 */
export function mergeCommentAction({ verdict, comments, headSha }: { verdict: string; comments: unknown; headSha: string }): { action: string; reason: string } {
  if (verdict !== "MERGE-READY") return { action: "none", reason: "BLOCKED posts no merge-ready comment (its own blocked marker carries the failure)" };
  const marker = newestAuditComment(comments);
  if (marker === headSha) return { action: "skip", reason: "same SHA already commented — idempotent by SHA marker" };
  return { action: "post", reason: "newest marker wins; older SHA re-comments" };
}

/** The fixed BLOCKED receipt body (issue #698 S7). */
export function renderBlockedBody({ sha, blockers = [], route = "/review-change", gates = {}, attribution = null }: { sha: string; blockers?: string[]; route?: string; gates?: GateMap; attribution?: string | null }): string {
  const list = Array.isArray(blockers) ? blockers : [];
  const gateRows = Object.entries(gates)
    .map(([name, value]) => `${name}=${value !== null && typeof value === "object" ? value.outcome : value}`)
    .join(" · ");
  return [
    `<!-- audit-pr:blocked sha=${sha} blockers=${list.length} route=${route} -->`,
    "## audit-pr: BLOCKED",
    "",
    `- Audited head: \`${sha}\``,
    `- Route: ${route}`,
    `- Blockers (${list.length}):`,
    ...(list.length > 0 ? list.map((blocker) => `  - ${blocker}`) : ["  - none"]),
    `- Gates: ${gateRows || "none evaluated"}`,
    // Issue #1107 — staleness attribution: explains the stale delta beside the
    // blockers, never changes them. Omitted when the delta could not be
    // attributed (fail closed).
    ...(attribution ? [`- Attribution: ${attribution.split("\n").join("\n  ")}`] : []),
    "",
  ].join("\n");
}

/** The newest blocked marker, in comment order. */
export function newestBlockedComment(comments: unknown): { sha: string; blockers: number; route: string } | null {
  const list: Array<{ body?: string }> = Array.isArray(comments) ? (comments as Array<{ body?: string }>) : [];
  for (let index = list.length - 1; index >= 0; index -= 1) {
    const match = AUDIT_BLOCKED_MARKER_RE.exec(list[index]?.body ?? "");
    if (match) return { sha: match[1], blockers: Number(match[2]), route: match[3] };
  }
  return null;
}

/**
 * The verdict's receipt action: MERGE-READY keeps its merge-ready marker, and
 * BLOCKED posts its own blocked marker (issue #698 S7). Both are idempotent by
 * SHA: a newer marker always wins, so a re-audit at the same head skips.
 */
export function auditReceiptAction({ verdict, comments, headSha }: { verdict: string; comments: unknown; headSha: string }): { action: string; reason: string } {
  if (verdict === "MERGE-READY") return mergeCommentAction({ verdict, comments, headSha });
  const marker = newestBlockedComment(comments);
  if (marker?.sha === headSha) return { action: "skip", reason: "same SHA already posted its blocked receipt — idempotent by SHA marker" };
  return { action: "post", reason: "newest blocked marker wins; a later head re-comments" };
}

/** The blocked receipt action — the BLOCKED half of `auditReceiptAction`, named
 *  separately so a caller can act on one verdict without matching strings. */
export function blockedCommentAction({ verdict, comments, headSha }: { verdict: string; comments: unknown; headSha: string }): { action: string; reason: string } {
  if (verdict !== "BLOCKED") return { action: "none", reason: "a MERGE-READY verdict posts its own merge-ready marker" };
  return auditReceiptAction({ verdict, comments, headSha });
}

/** The fixed merge-ready body. */
export function renderMergeReadyBody({ sha, gates = [], hygiene = [], mergeability = "unknown" }: { sha: string; gates?: string[]; hygiene?: string[]; mergeability?: string }): string {
  return [
    `<!-- audit-pr:merge-ready sha=${sha} -->`,
    "## audit-pr: MERGE-READY",
    "",
    `- Audited head: \`${sha}\``,
    `- Review receipt: current at \`${sha}\``,
    `- Gates (${gates.length}/${GATE_NAMES.length}): ${gates.join(", ") || "none"}`,
    `- Hygiene: ${hygiene.join(" · ") || "n/a"}`,
    `- Mergeability: ${mergeability}`,
    "",
  ].join("\n");
}

/**
 * Terminal hygiene, derived from observed state rather than asserted.
 *
 * `treePorcelain` is `git status --porcelain` output; `branchAhead` is the count
 * of local commits not on the remote, or `null` when `@{upstream}` did not resolve
 * (which fails the gate closed — a comparison that never ran is not "zero ahead");
 * `isDraft` is the forge's draft flag — `false`/`true` when actually read, `null`
 * when it was not observed (which fails `pr-ready` closed, never a default
 * `false`). Only `pr-ready` has a mechanical repair (`gh pr ready`), so it is the
 * only gate the caller may clear by acting — the other two are the author's to
 * fix, and a dirty tree names its files so the report is actionable.
 */
export function hygieneFromState({ treePorcelain = "", branchAhead = 0, isDraft = null }: { treePorcelain?: string; branchAhead?: number | null; isDraft?: boolean | null } = {}): HygieneState {
  // Issue #727 S5: the machine-owned ledger class (`machine-ledger-commit@1`,
  // LEDGERS.md) is exempt — its writer is machinery, and refusing the merge on
  // a pending row is the same defect the review's box 5 stopped carrying. The
  // filter is the class module's own, never a second list here.
  const dirty = foreignPorcelainLines(treePorcelain);
  const ahead = branchAhead === null ? null : Number(branchAhead) || 0;
  return {
    gates: {
      "tree-clean": dirty.length === 0 ? "pass" : "fail",
      "branch-pushed": ahead === 0 ? "pass" : "fail",
      "pr-ready": isDraft === false ? "pass" : "fail",
    },
    blockers: [
      ...(dirty.length > 0 ? [`uncommitted changes: ${dirty.join(", ")}`] : []),
      ...(ahead === null
        ? ["the branch has no resolvable upstream to compare against (nothing was pushed)"]
        : ahead > 0
          ? [`branch is ${ahead} commit(s) ahead of its remote`]
          : []),
      ...(isDraft === true ? ["the PR is still a draft"] : []),
      ...(isDraft === null || isDraft === undefined ? ["the PR's draft state was not observed — pass --pr <N> to read it"] : []),
    ],
    repairs: isDraft === true ? ["gh pr ready"] : [],
  };
}

// ---------------------------------------------------------------------------
// Forge / git adapters — the only impure layer.
// ---------------------------------------------------------------------------

function run(cmd: string, args: string[], options: Record<string, unknown> = {}) {
  const result = spawnSync(cmd, args, { encoding: "utf8", ...options });
  if (result.error) throw new Error(`${cmd} not runnable: ${result.error.message}`);
  return result;
}

function ghJson(args: string[]): any {
  const result = run("gh", args);
  if (result.status !== 0) throw new Error(`gh ${args.join(" ")} failed: ${(result.stderr || "").trim()}`);
  const out = result.stdout.trim();
  return out ? JSON.parse(out) : {};
}

function stateFromForge(pr: number | string, repo: string | undefined): ForgeState {
  const scope = repo ? ["-R", repo] : [];
  const meta = ghJson(["pr", "view", String(pr), "--json", "headRefOid,number,isDraft,mergeable,comments", ...scope]);
  return {
    head: meta.headRefOid,
    number: meta.number ?? Number(pr),
    isDraft: Boolean(meta.isDraft),
    mergeable: meta.mergeable ?? "unknown",
    comments: meta.comments ?? [],
  };
}

function aheadCount(): number | null {
  const result = run("git", ["rev-list", "--count", "@{upstream}..HEAD"]);
  // A non-zero exit means `@{upstream}` did not resolve (no remote/upstream), so
  // nothing was compared. That is the blocked state, never a zero ahead-count.
  return result.status === 0 ? Number(result.stdout.trim()) || 0 : null;
}

/**
 * The declared gate absence recorded in the governing unit doc (issue #954,
 * `gate-producer@1`'s `absent` row): when the project has no handshake gate the
 * producer runs its declared gate command directly and records a `## Log` `G`
 * line carrying **no** `manifest <sha>` slot that names the absence. This is the
 * one record that lets the receipt gate answer `n/a` instead of blocking on a
 * `missing` receipt — an unrecorded absence is never invented here, and a line
 * that carries a manifest slot (a real receipt run) is not an absence.
 *
 * Returns `{ unit, phase }` where `phase` is the absence wording the mark
 * states, or `null` when no absence is on record.
 */
export function declaredGateAbsence({ root = process.cwd(), unit = null }: { root?: string; unit?: string | null } = {}): { unit: string; phase: string } | null {
  const docPath = resolveUnitDocPath(root, unit);
  if (docPath === null) return null;
  const section = sectionText(fs.readFileSync(docPath, "utf8"), "Log");
  if (section === null) return null;
  const slug = path.basename(path.dirname(docPath));
  // A G entry runs from its `- **G<n>**` bullet to the next entry bullet or the
  // next heading — the same entry rule the ledger reader uses, so a wrapped
  // mark is still this mark's.
  const entries: string[][] = [];
  let current: string[] | null = null;
  for (const line of section.split("\n")) {
    if (/^\s*[-*+]\s+\*\*[A-Z]+\d+[a-z]?\*\*/.test(line) || /^#{1,6}\s/.test(line)) {
      if (current !== null) entries.push(current);
      current = /^- \*\*G\d+[a-z]?\*\*/.test(line.trim()) ? [line] : null;
      continue;
    }
    if (current !== null) current.push(line);
  }
  if (current !== null) entries.push(current);
  for (const body of entries) {
    const text = body.join("\n");
    // A mark with a manifest slot is a real receipt run, never an absence.
    if (/\bmanifest\s+[0-9a-f]{40,}\b/iu.test(text)) continue;
    // The absence is named in the mark's own wording (gate-producer@1 absent).
    const named = /no handshake gate\b/iu.exec(text);
    if (!named) continue;
    const phase = text.slice(named.index).replace(/["`]/gu, "").trim().split("\n")[0].replace(/[.;\s]+$/u, "");
    return { unit: slug, phase };
  }
  return null;
}

/**
 * The `gate-receipt` gate's own truth (issue #409, split by issue #702, plus the
 * declared-absence branch of issue #954):
 *
 * - the judge answered and the receipt is current + passing → `pass`;
 * - the judge answered `missing` and the unit records the declared absence →
 *   `n/a` with the declared-absence reason (never a blocker, never a fabricated
 *   receipt — `degraded`/`invalid`/`stale-manifest` stay `fail`);
 * - the judge answered anything else → `fail`, naming the freshness status it
 *   reported (`missing`, `stale-manifest`, `invalid`) — a missing receipt
 *   without a recorded absence is a genuinely failed gate;
 * - the judge could not be read at all (no output, not JSON) → `unevaluatable`,
 *   because nothing about the gate's content was observed.
 */
export function receiptGateOutcome(result: { stdout?: string }, { absence = null }: { absence?: { unit: string; phase: string } | null } = {}): GateOutcome {
  try {
    const report = JSON.parse(result.stdout ?? "");
    if (report.status === "current" && report.verdict === "pass") return { outcome: "pass" };
    if (report.status === "missing" && absence) {
      return { outcome: "n/a", reason: `no handshake gate declared (absence recorded at ${absence.unit}/${absence.phase})` };
    }
    return { outcome: "fail", reason: typeof report.status === "string" && report.status !== "" ? report.status : "receipt-not-current" };
  } catch {
    return { outcome: "unevaluatable", reason: "judge-unreadable" };
  }
}

/**
 * The `gate-receipt` gate (issue #409): the merge gate reads the machine
 * envelope instead of trusting a prose claim that the suite is green.
 *
 * The judgment is delegated to `runner gate-receipt verify --json` — one
 * implementation of the freshness rule, never a second copy here. A subprocess
 * that cannot run, prints no verdict, or answers anything but
 * `status: current` + `verdict: pass` never passes: a judged miss is a `fail`
 * with its status, and an unreadable judge is `unevaluatable`.
 */
export function gateReceiptGate({ receipt = null, root = process.cwd(), unit = null }: { receipt?: string | null; root?: string; unit?: string | null } = {}): GateOutcome {
  // The judge is this package's own bin (issue #553): `--root` names the project
  // whose receipt is being read, so a receipt is judged in the tree it signs.
  const argv = ["gate-receipt", "verify", "--json", "--root", root];
  if (receipt) argv.push("--receipt", receipt);
  const result = spawnCrateEntry(argv, { spawn: spawnSync, options: { encoding: "utf8" }, binPath: BIN });
  // Issue #954: a `missing` receipt whose unit recorded the declared absence
  // answers `n/a`, not a blocker — the record, never an invented one.
  const absence = declaredGateAbsence({ root, unit });
  return receiptGateOutcome(result as { stdout?: string }, { absence });
}

async function repairJudgeAt({ comments, head, root }: { comments: unknown; head: string; root: string }): Promise<RepairJudgeLike & { marker?: unknown } | null> {
  const marker = latestRepairReceipt(comments);
  if (!marker) return null;
  try {
    const facts = await collectRepairFacts({ root, unit: marker.unit, reviewed: marker.reviewed, head });
    return { ...judgeRepair({ marker, headSha: head, derived: facts.derived }), marker };
  } catch (error) {
    return { current: false, currency: false, route: "RE-REVIEW-REQUIRED", reason: (error as Error).message, marker };
  }
}

const USAGE = `usage: audit-pr-gate <command> [options]

  evaluate  (--pr <N> | --comments-json <file|->) [--head <40-hex>] [--gates-json <file>]
            [-R owner/name] [--hygiene] [--receipt <path>] [--unit <slug>]
            Print the merge verdict as JSON. Exit 0 MERGE-READY, 2 BLOCKED.

  hygiene   [--pr <N>] [-R owner/name] [--apply] [--gates-json <file>]
            Read git/forge terminal hygiene. --apply runs the mechanical repairs
            (\\\`gh pr ready\\\`) and re-reads. Exit 0 clean, 2 blocked.

  comment   --pr <N> --head <40-hex> [--gates-json <file>] [-R owner/name]
            Post the merge-ready comment idempotently and confirm it landed.
`;

const VALUE_FLAGS = new Set(["--pr", "--repo", "--head", "--gates-json", "--comments-json", "--receipt", "--unit"]);
const BOOLEAN_FLAGS = new Set(["--hygiene", "--apply"]);
const FLAG_ALIASES: Record<string, string> = { "-R": "--repo" };

/** Closed flag set: an unknown or misspelled flag is a usage error, never a
 * silent default, and the documented `-R owner/name` alias is honored (F5). */
function parseArgs(argv: string[]): CommandOptions {
  const opts: CommandOptions = { _: [] };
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
      opts[name.slice(2)] = true as never;
      continue;
    }
    if (!VALUE_FLAGS.has(name)) throw new Error(`unknown flag: ${rawName}`);
    const value = inline ?? argv[++i];
    if (value === undefined) throw new Error(`${name} needs a value`);
    opts[name.slice(2)] = value as never;
  }
  return opts;
}

function readJson(flag: string, opts: CommandOptions): any {
  const target = opts[flag];
  if (!target) return null;
  const raw = (target === "-" ? fs.readFileSync(0, "utf8") : fs.readFileSync(target as string, "utf8")) as string;
  return JSON.parse(raw);
}

/**
 * Refuse a gate value outside `GATE_OUTCOMES`, naming the gate, the value and
 * the closed set. A value the merge gate cannot classify is a usage error; the
 * alternative — classifying it as a failure — is the misreport issue #702 S5
 * removes.
 */
function assertGateValues(stated: GateMap | null): void {
  for (const [name, value] of Object.entries(stated ?? {})) {
    const outcome = value !== null && typeof value === "object" ? value.outcome : value;
    if (!(GATE_OUTCOMES as readonly unknown[]).includes(outcome)) {
      throw new Error(`gate ${name} has outcome ${JSON.stringify(outcome)}; the closed set is ${GATE_OUTCOMES.join(", ")}`);
    }
    if (value !== null && typeof value === "object" && (value as GateOutcome).reason !== undefined && typeof (value as GateOutcome).reason !== "string") {
      throw new Error(`gate ${name}'s reason is not a string`);
    }
  }
}

async function dispatch(argv: string[], _options: Record<string, unknown>): Promise<void> {
  const command = argv[0];
  if (!command || command === "--help" || command === "-h") {
    process.stdout.write(USAGE);
    return;
  }
  if (!["evaluate", "hygiene", "comment"].includes(command)) {
    throw new Error(`unknown command "${command}"\n\n${USAGE}`);
  }
  const opts = parseArgs(argv.slice(1));
  const repo = opts.repo as string | undefined;

  if (command === "hygiene") {
    let stated = null;
    try {
      const prMeta = opts.pr ? stateFromForge(opts.pr as string, repo) : { isDraft: null };
      stated = hygieneFromState({ treePorcelain: run("git", ["status", "--porcelain"]).stdout as string, branchAhead: aheadCount(), isDraft: prMeta.isDraft });
      if (opts.apply) {
        for (const repair of stated.repairs) {
          const [cmd, ...rest] = repair.split(" ");
          run(cmd, rest);
        }
        if (stated.repairs.length > 0) {
          const prMeta = opts.pr ? stateFromForge(opts.pr as string, repo) : { isDraft: null };
          stated = hygieneFromState({ treePorcelain: run("git", ["status", "--porcelain"]).stdout as string, branchAhead: aheadCount(), isDraft: prMeta.isDraft });
        }
      }
    } catch (error) {
      // An unreadable forge is never a pass: report the failure as the blocker.
      stated = { gates: Object.fromEntries(HYGIENE_GATES.map((name) => [name, "fail"])), blockers: [(error as Error).message], repairs: [] };
    }
    Object.assign(stated, { clean: Object.values(stated.gates).every((value) => value === "pass") });
    process.stdout.write(`${JSON.stringify(stated, null, 2)}\n`);
    process.exitCode = stated.clean ? 0 : 2;
    return;
  }

  const stated = readJson("gates-json", opts);
  // The caller's gate map walks a closed vocabulary (issue #702 S5/S10): an
  // outcome nobody publishes is a usage error naming it, never a silent `fail`.
  assertGateValues(stated);
  const inline = readJson("comments-json", opts);
  const forge = (inline ? { comments: inline.comments ?? inline, head: opts.head as string, number: Number(opts.pr) || 0, isDraft: null, mergeable: undefined } : stateFromForge(opts.pr as string, repo)) as ForgeState;
  const head = (opts.head ?? forge.head) as string;
  if (!/^[0-9a-f]{40}$/.test(String(head ?? ""))) throw new Error("--head is required when it cannot be read from the PR");

  const gates: GateMap = { ...latestAuditGates({ root: process.cwd(), unit: (opts.unit as string | null) ?? null }), ...(stated ?? {}) };
  if (opts.hygiene) {
    const h = hygieneFromState({ treePorcelain: run("git", ["status", "--porcelain"]).stdout as string, branchAhead: aheadCount(), isDraft: forge.isDraft ?? null });
    Object.assign(gates, h.gates);
  }
  // The receipt gate is read from the machine envelope unless the caller
  // supplied it explicitly; an absent one fails closed like a failed gate.
  if (!Object.hasOwn(gates, "gate-receipt")) {
    gates["gate-receipt"] = gateReceiptGate({ receipt: (opts.receipt as string | null) ?? null, unit: (opts.unit as string | null) ?? null });
  }

  if (command === "evaluate") {
    // fix/286 — when the receipt is stale-by-sha but scoped, the head delta is
    // computed locally (git in this checkout) and the scope-aware judge decides;
    // an unresolvable delta stays null → the judge fails closed.
    const newest = latestReceipt(forge.comments);
    const changedPaths = newest?.scope && newest.sha !== head
      ? changedPathsBetween((...args: string[]) => {
          const result = run("git", args);
          return result.status === 0 ? (result.stdout as unknown as Buffer) : null;
        }, newest.sha, head)
      : undefined;
    // Issue #698 S4/S5 — a current repair receipt is the review gate's currency.
    const repair = await repairJudgeAt({ comments: forge.comments, head, root: process.cwd() });
    const verdict = auditVerdict({ comments: forge.comments, headSha: head, gates, changedPaths, repair });
    const action = auditReceiptAction({ verdict: verdict.verdict, comments: forge.comments, headSha: head });
    // Issue #1107 — attribution for the stale delta the verdict diagnosed: a
    // blocked verdict over a moved head names each changed path's provenance
    // beside its blockers (explains, never exempts). Omitted when it cannot be
    // resolved.
    const attribution = newest?.sha && newest.sha !== head && changedPaths && changedPaths.length > 0
      ? forgeAttributionBlock({ root: process.cwd(), from: newest.sha, head, changedPaths })
      : null;
    process.stdout.write(
      `${JSON.stringify({ ...verdict, head, pr: forge.number ?? null, action: action.action, actionReason: action.reason, ...(attribution !== null ? { attribution } : {}) }, null, 2)}\n`,
    );
    process.exitCode = verdict.verdict === "MERGE-READY" ? 0 : 2;
    return;
  }

  // comment — shares the same scoped-receipt and repair logic as evaluate (fix/286, #698)
  const newest = latestReceipt(forge.comments);
  const changedPaths = newest?.scope && newest.sha !== head
    ? changedPathsBetween((...args: string[]) => {
        const result = run("git", args);
        return result.status === 0 ? (result.stdout as unknown as Buffer) : null;
      }, newest.sha, head)
    : undefined;
  const repair = await repairJudgeAt({ comments: forge.comments, head, root: process.cwd() });
  const verdict = auditVerdict({ comments: forge.comments, headSha: head, gates, changedPaths, repair });
  const action = auditReceiptAction({ verdict: verdict.verdict, comments: forge.comments, headSha: head });
  if (action.action === "post") {
    const body = verdict.verdict === "MERGE-READY"
      ? renderMergeReadyBody({
          sha: head,
          gates: GATE_NAMES.filter((name) => verdict.gates?.[name]?.outcome === "pass"),
          hygiene: HYGIENE_GATES.map((name) => `${name}=${verdict.gates?.[name]?.outcome ?? "n/a"}`),
          mergeability: forge.mergeable ?? "unknown",
        })
      : renderBlockedBody({
          sha: head,
          blockers: verdict.blockers,
          route: verdict.route ?? "/review-change",
          gates: verdict.gates ?? {},
          attribution: newest?.sha && newest.sha !== head && changedPaths && changedPaths.length > 0
            ? forgeAttributionBlock({ root: process.cwd(), from: newest.sha, head, changedPaths })
            : null,
        });
    const scope = repo ? ["-R", repo] : [];
    // `--body-file -` reads standard input: the body never touches the disk.
    const result = run("gh", ["pr", "comment", String(forge.number), "--body-file", "-", ...scope], { input: body });
    if (result.status !== 0) throw new Error(`gh pr comment failed: ${(result.stderr || "").trim()}`);
  }
  const after = stateFromForge(forge.number as unknown as string, repo);
  const marker = verdict.verdict === "MERGE-READY"
    ? newestAuditComment(after.comments)
    : newestBlockedComment(after.comments)?.sha ?? null;
  if (marker !== head) throw new Error(`the ${verdict.verdict === "MERGE-READY" ? "merge-ready" : "blocked"} receipt did not land at ${head} (newest marker: ${marker})`);
  process.stdout.write(`${JSON.stringify({ verdict: verdict.verdict, head, action: action.action, marker }, null, 2)}\n`);
}

/**
 * The command's entry: a forge, git or filesystem failure is a named refusal
 * (exit 1), never a stack trace.
 */
export function main(argv: string[] = process.argv.slice(2), options: Record<string, unknown> = {}) {
  try {
    return dispatch(argv, options);
  } catch (error) {
    process.stderr.write(`audit-pr-gate: ${(error as Error).message}\n`);
    return 1;
  }
}
