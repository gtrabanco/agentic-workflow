/**
 * relay/Packet.mjs — the lane's offline half of the Relay packet contract.
 *
 * pi-web owns Relay: it validates the packet on dispatch and it owns the tool.
 * This module owns what the lane can check offline, before any dispatch:
 *
 *   check        is the packet a pointer-shaped Relay packet for this unit?
 *   budget       does the leg handover (charter + baton) fit the declared ceiling?
 *   tiers        does each leg resolve a concrete model reference to dispatch with?
 *   obligations  is the unit's obligations ledger closed?
 *   closeout     the lane's close-out ladder: the receipt verdict and `→ Next:`
 *
 * The packet contract (three documents, pi-web's names and bounds) and the
 * division of ownership are published in `skills/unit-lane/references/RELAY.md`;
 * the `REVIEW-VERDICT` grammar is owned by
 * `skills/unit-lane/references/REVIEW.md`; the leg tiers come from
 * `packages/agentic-workflow/src/runner/catalog.json` and the ceiling from
 * `docs/workflow/SKILL_CONTEXT_BUDGETS.json`. This module mechanizes those, it
 * never redefines them.
 *
 * Read-only and host-free: it reads the workspace and two manifests, writes
 * nothing, spawns no shell, calls no network, and holds no state between runs.
 * The two routing-config texts reach it as arguments (the entry point reads the
 * files, exactly as `resolve-passes` does), so this module discovers no path of
 * its own. No document text is echoed: every value printed is either one of the
 * closed vocabularies it validates or a path from its own candidate list, so no
 * packet byte reaches a consumer as instructions.
 *
 * Two callers share it — `runner relay` (a workspace that carries
 * the workflow's scripts) and `agentic-workflow relay` (a project that has only
 * the crate) — so the block grammar and the exit codes have one owner here.
 */

import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { normalizeRelayLeaseTtl } from "@gtrabanco/agentic-workflow-schema";

import { createConfigApi } from "../config/api.ts";
import { obligationsVerdict } from "../unit-lineage/index.ts";
import { RELAY_LEG_KINDS, RELAY_PACKET_ROOT, legReferenceOf, pendingLegReference, refusalOf, referenceCells, resolveTransport } from "./dispatch.ts";
import type { LegReference } from "./dispatch.ts";

/** pi-web's own bound on one packet document; a packet above it cannot dispatch. */
export const PACKET_DOCUMENT_MAX_BYTES = 256 * 1024;
/** The three documents pi-web validates on dispatch, in its own order. */
export const PACKET_DOCUMENTS = Object.freeze(["charter.md", "status.md", "log.md"]);
/** The optional reasoning document; never required, never a checklist item. */
export const PACKET_OPTIONAL_DOCUMENTS = Object.freeze(["decisions.md"]);
/** The baton's closed state vocabulary (pi-web's Relay runner owns the meaning). */
export const BATON_STATES = Object.freeze(["Draft — awaiting approval", "Active", "Complete", "Needs help"]);
/** A leg identity, exactly pi-web's `dispatch_relay` shape. */
export const LEG_ID = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,31}$/u;
/** The phase cursor: one phase label or `done` (the lane's own `P<n>` grammar). */
export const PHASE_CURSOR = /^(?:P\d+|done)$/u;
/**
 * The dispatched span the dispatch seam appends behind the leg arrow (issue
 * #1161, S1): `· dispatched (session <id> · transport <t>)`. It is the baton's
 * answer to "is this leg already running, and who holds it?" — the value the
 * bare `Legs: N → M` cursor lacked, so a polling conductor re-dispatched over a
 * live leg (audit 2026-12-29 Fst-R1/Fst-R2).
 */
export const DISPATCH_SPAN_RE = / · dispatched \(session ([a-zA-Z0-9][a-zA-Z0-9._-]{0,63}) · transport ([a-z-]+)\)$/u;
/** The leg cursor before the span: `none|leg` → `leg` (pi-web leg identities). */
export const LEGS_CURSOR_RE = /^(none|[a-zA-Z0-9][a-zA-Z0-9._-]{0,31})[ \t]*→[ \t]*([a-zA-Z0-9][a-zA-Z0-9._-]{0,31})$/u;
/**
 * The checkout lease's claim row (issue #1161, S5): `Claims: <session> holds leg
 * <leg> · claimed <YYYY-MM-DDTHH:MM:SSZ>`. One held claim per checkout — the
 * baton's answer to "is another leg already holding this tree?" (audit
 * 2026-12-29 Fst-R1/Fst-R2, Fst-S11). The row is optional: a packet with no
 * claim reads `claim: none` (dual-shape), never a fault.
 */
export const CLAIM_ROW_RE = /^Claims:[ \t]*([a-zA-Z0-9][a-zA-Z0-9._-]{0,31})[ \t]+holds[ \t]+leg[ \t]+([a-zA-Z0-9][a-zA-Z0-9._-]{0,31})[ \t]+·[ \t]+claimed[ \t]+(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z)[ \t]*$/mu;
/** The five modes, in the order the usage strings list them. */
export const RELAY_MODES = Object.freeze(["check", "budget", "tiers", "obligations", "closeout"]);
/** Modes that read the packet; `tiers` reads only the catalog. */
const PACKET_MODES = Object.freeze(["check", "budget", "closeout"]);
/** Modes that consume the two routing-config texts: `tiers` resolves every leg,
 *  `check` the pending one (issue #863 D2). */
const CONFIG_MODES = Object.freeze(["tiers", "check"]);
/** pi-web's `RELAY_ANCHOR_DOCUMENTS` order, so a reader sees status first. */
const BUDGET_DOCUMENTS = Object.freeze(["charter.md", "status.md"]);

/**
 * A usage error: an unknown flag, an unresolvable unit, or a manifest the mode
 * needs. The caller prints the message and exits 2 — the module never exits.
 */
export class RelayUsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RelayUsageError";
  }
}

/* ------------------------------------------------------------------- shared */

/** One unit's resolved directory and its folder name. */
export interface UnitRef {
  readonly dir: string;
  readonly slug: string;
}

/** The packet directory, relative to the workspace and absolute. */
export interface PacketPaths {
  readonly relative: string;
  readonly absolute: string;
}

/** The baton's receipt line as `reviewStateOf` reads it. */
export interface ReviewState {
  readonly state: "absent" | "current" | "stale" | "not-current";
  readonly sha: string | null;
  readonly pr: string | null;
  readonly cell: string | null;
}

/** The baton's fields `batonOf` reads back. */
export interface Baton {
  readonly state: string | null;
  readonly stateCell: string;
  readonly lastLeg: string | null;
  readonly nextLeg: string | null;
  readonly session: string | null;
  readonly transport: string | null;
  readonly legsCell: string;
  readonly phase: string | null;
  readonly phaseCell: string;
  readonly review: string;
  readonly reviewSha: string | null;
  readonly reviewPr: string | null;
  readonly reviewCell: string | null;
  readonly claim: ClaimRow | null;
}

/** The checkout lease's claim row (issue #1161, S5): who holds this checkout. */
export interface ClaimRow {
  readonly session: string;
  readonly leg: string;
  readonly claimedAt: string;
}

/** The packet verdict's block: the printed lines and the exit code. */
export interface PacketBlock {
  readonly lines: string[];
  readonly exit: number;
  readonly faults?: string[];
}

const readOrNull = (workspace: string, relative: string): string | null => {
  try {
    return fs.readFileSync(path.join(workspace, relative), "utf8");
  } catch {
    return null;
  }
};

/**
 * Resolve a unit token to its directory: an `NN-slug` under the two unit trees,
 * or an explicit path that already carries a `SPEC.md`. Ambiguity is an error,
 * never a first match.
 */
export function resolveUnit(workspace: string, token: unknown): UnitRef {
  const clean = String(token ?? "").replace(/\/+$/, "");
  if (clean === "") throw new RelayUsageError("a unit token is required");
  const candidates: UnitRef[] = [];
  if (clean.includes("/")) {
    if (fs.existsSync(path.join(workspace, clean, "SPEC.md"))) return { dir: clean, slug: path.basename(clean) };
    throw new RelayUsageError(`unit doc not found: ${clean}/SPEC.md`);
  }
  for (const tree of ["docs/features", "docs/fix"]) {
    const root = path.join(workspace, tree);
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(root, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      if (entry.name === clean || entry.name.startsWith(`${clean}-`) || entry.name.split("-")[0] === clean) {
        candidates.push({ dir: `${tree}/${entry.name}`, slug: entry.name });
      }
    }
  }
  const unique = [...new Map(candidates.map((entry) => [entry.dir, entry])).values()];
  if (unique.length === 0) throw new RelayUsageError(`unknown unit: ${clean}`);
  if (unique.length > 1) throw new RelayUsageError(`ambiguous unit: ${clean} matches ${unique.map((entry) => entry.dir).join(", ")}`);
  return unique[0];
}

/** The packet directory: the product carrier's default, or an explicit `--packet`. */
export function packetPathOf(workspace: string, unit: UnitRef, explicit?: string | null): PacketPaths {
  const relative = (explicit ?? `${RELAY_PACKET_ROOT}/${unit.slug}`).replace(/^\.\//, "").replace(/\/+$/, "");
  return { relative, absolute: path.join(workspace, relative) };
}

function readManifest(file: string, what: string): unknown {
  let text;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch {
    throw new RelayUsageError(`${what} is missing: ${file}`);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new RelayUsageError(`${what} is not valid JSON: ${file}`);
  }
}

const sha256 = (text: string): string => createHash("sha256").update(text).digest("hex");

/* -------------------------------------------------------------------- baton */

/**
 * The one reader of the baton's state and leg cursor: `check` uses it to
 * validate, the router uses it to decide what to print, so the grammar exists
 * once. Returns `null` for every field it cannot read — never a guess.
 */
export function batonOf(statusText: string | null | undefined): Baton {
  const text = String(statusText ?? "");
  const stateCell = /^State:[ \t]*(.+?)[ \t]*$/m.exec(text)?.[1] ?? "";
  const state = (BATON_STATES as readonly string[]).find((candidate) => stateCell === candidate || stateCell.startsWith(`${candidate};`)) ?? null;
  const legsCell = /^Legs:[ \t]*(.+?)[ \t]*$/m.exec(text)?.[1] ?? "";
  // Dual-shape (issue #1161, S1): the bare cursor and the dispatched span are
  // both readable — a packet written before the span existed keeps passing, and
  // a packet that carries the span reads its session and transport back.
  const span = (DISPATCH_SPAN_RE.exec(legsCell) ?? null) as RegExpExecArray | null;
  const legsMatch = LEGS_CURSOR_RE.exec(span === null ? legsCell : legsCell.slice(0, span.index));
  const phaseCell = /^Phase:[ \t]*(.+?)[ \t]*$/m.exec(text)?.[1] ?? "";
  const review = reviewStateOf(text);
  return {
    state,
    stateCell,
    lastLeg: legsMatch ? legsMatch[1] : null,
    nextLeg: legsMatch ? legsMatch[2] : null,
    session: span === null ? null : span[1],
    transport: span === null ? null : span[2],
    legsCell,
    phase: PHASE_CURSOR.test(phaseCell) ? phaseCell : null,
    phaseCell,
    review: review.state,
    reviewSha: review.sha,
    reviewPr: review.pr,
    reviewCell: review.cell,
    claim: claimRowOf(text),
  };
}

/** Read the `Claims:` row back (issue #1161, S5); `null` when absent or unreadable. */
export function claimRowOf(statusText: string): ClaimRow | null {
  const match = CLAIM_ROW_RE.exec(statusText);
  if (match === null) return null;
  if (Number.isNaN(Date.parse(match[3].replace(/Z$/u, "+00:00")))) return null;
  return { session: match[1], leg: match[2], claimedAt: match[3] };
}

/**
 * The reality probe (issue #1161, S1): the HEAD/origin the leg will build on,
 * read once before any slice is selected — the gate the audit (Fst-R2) asked
 * for after a leg re-executed a phase against a baton that lied. One line of
 * the check block, never a verdict: the probe reports what the checkout says
 * so the leg decides against reality instead of the baton's claim.
 *
 * Read-only and host-free: `git rev-parse` in the workspace, degrading to a
 * named line (never a throw) when the workspace is not a checkout.
 */
export function realityLine(workspace: string): string {
  const git = (args: string[]): string | null => {
    try {
      const result = spawnSync("git", args, { cwd: workspace, encoding: "utf8" });
      if (result.error !== undefined || result.status !== 0) return null;
      const out = String(result.stdout ?? "").trim();
      return out === "" ? null : out;
    } catch {
      return null;
    }
  };
  const head = git(["rev-parse", "HEAD"]);
  if (head === null) return "not a git checkout — no HEAD to probe";
  const branch = git(["rev-parse", "--abbrev-ref", "HEAD"]) ?? "HEAD";
  const origin = git(["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{upstream}"]);
  const ahead = git(["rev-list", "--count", origin === null ? "HEAD" : `@{upstream}..HEAD`]);
  const relation = origin === null ? "no upstream" : `${origin}${ahead === null ? "" : ` ${ahead} ahead`}`;
  return `HEAD ${head} · branch ${branch} · ${relation}`;
}

/* ------------------------------------------------------------------- review */

/**
 * The baton's `Review:` line — the receipt boundary's only input (issue #680).
 * The contract publishes one current form and leaves every other value
 * non-current, so an unreadable, absent, `pending`, `attempted <n> — <result>`
 * or sha-less line can never read as "receipt current". No forge call: the line
 * is what the leg recorded, and `check` stays offline and host-free.
 *
 *   Review: receipt current at <40-hex>[ · pr <url>]
 */
export const REVIEW_CURRENT_RE = /^receipt current at ([0-9a-f]{40})(?:[ \t]*·[ \t]*pr[ \t]+(\S+))?$/u;
/** A stale-but-readable receipt: the leg recorded a receipt at another head. */
export const REVIEW_STALE_RE = /^receipt stale at ([0-9a-f]{40})(?:[ \t]*·[ \t]*pr[ \t]+(\S+))?$/u;

/**
 * The `Review:` field's cell, normalized across the source wrap (issue #1161
 * S4a): a receipt the writer wrapped onto a second physical line reads as one
 * logical cell — a wrapped URL must never read as a trailing space that turns
 * a legitimate `Complete` into a refusal. Only a continuation line (indented,
 * or a bare wrapped URL after a trailing `· pr`) joins the field; the first
 * blank line ends the field.
 */
function reviewCellOf(statusText: string): string | null {
  const lines = statusText.split("\n");
  const start = lines.findIndex((entry) => /^Review:[ \t]*/.test(entry));
  if (start === -1) return null;
  const first = /^Review:[ \t]*(.*?)[ \t]*$/.exec(lines[start]);
  let cell = first?.[1] ?? "";
  for (let index = start + 1; index < lines.length; index += 1) {
    const continuation = lines[index];
    // A blank line or a new field line ends the field.
    if (continuation.trim() === "") break;
    if (!/^[ \t]+\S/u.test(continuation)) break;
    cell = `${cell} ${continuation.trim()}`;
  }
  return cell;
}

/**
 * The three answers the boundary accepts: `current` (the receipt binds the
 * PR's head), `stale` (a receipt exists but names another head) and
 * `not-current` (a line that records no receipt — `pending`, `attempted <n> —
 * <result>`, or anything else). `absent` means the line is not there at all.
 */
export function reviewStateOf(statusText: string | null | undefined): ReviewState {
  const cell = reviewCellOf(String(statusText ?? ""));
  if (cell === null || cell === "") return { state: "absent", sha: null, pr: null, cell };
  const current = REVIEW_CURRENT_RE.exec(cell);
  if (current !== null) return { state: "current", sha: current[1], pr: current[2] ?? null, cell };
  const stale = REVIEW_STALE_RE.exec(cell);
  if (stale !== null) return { state: "stale", sha: stale[1], pr: stale[2] ?? null, cell };
  return { state: "not-current", sha: null, pr: null, cell };
}

/**
 * The receipt boundary: a `Complete` verdict is refused unless its baton records
 * a current receipt (issue #680, S1). A non-Complete baton is never asked — the
 * boundary binds the verdict that ends the relay, not every state of it.
 * Returns `null` when the state does not bind, or the fault to push.
 */
export function receiptBoundaryFault(baton: Baton): string | null {
  if (baton.state !== "Complete" || baton.review === "current") return null;
  if (baton.review === "absent") {
    return "status.md: a Complete verdict needs the receipt boundary — add `Review: receipt current at <40-hex>` (no Review line is never current)";
  }
  const shown = String(baton.reviewCell ?? "").replace(/\s+/gu, " ").slice(0, 60);
  return `status.md: a Complete verdict carries no current review receipt (got \`${shown}\`); a coherence verdict is evidence, not a receipt — run \`runner review-receipt verify --pr <N>\` and record \`Review: receipt current at <40-hex>\``;
}

/* ------------------------------------------------------------------- verdict */

/**
 * The `REVIEW-VERDICT` block, exactly as `skills/unit-lane/references/REVIEW.md`
 * publishes it: one verdict line and three fixed report lines, nothing else.
 * Returns `null` when the document carries no block at all, and
 * `{ fault }` when it carries one that does not match.
 */
export function reviewVerdictOf(unitDoc: string | null | undefined): { fault: string } | { verdict: string } | null {
  const text = String(unitDoc ?? "");
  if (!text.includes("REVIEW-VERDICT")) return null;
  const lines = text.split("\n").map((line) => line.replace(/\s+$/u, ""));
  const start = lines.findIndex((line) => line.startsWith("REVIEW-VERDICT"));
  const block = lines.slice(start, start + 4);
  if (block.length < 4) return { fault: "the block is truncated: four lines are required" };
  if (!/^REVIEW-VERDICT: (?:PASS|FAIL)$/u.test(block[0])) return { fault: "the verdict line must read `REVIEW-VERDICT: PASS` or `REVIEW-VERDICT: FAIL`" };
  if (!/^- Findings: \d+ material, \d+ report-notes$/u.test(block[1])) return { fault: "the findings line must read `- Findings: <n> material, <n> report-notes`" };
  if (!/^- Evidence reproduced: (?:yes|no)$/u.test(block[2])) return { fault: "the evidence line must read `- Evidence reproduced: yes` or `no`" };
  if (block[3] !== "- AC integrity: unchanged from triage") return { fault: "the integrity line must read `- AC integrity: unchanged from triage`" };
  const fifth = lines[start + 4] ?? "";
  if (fifth.startsWith("- ")) return { fault: "the block carries a fifth report line; the grammar publishes three" };
  return { verdict: block[0].slice("REVIEW-VERDICT: ".length) };
}

/* --------------------------------------------------------------------- check */

/** Fault classes the charter may not carry: the plan and the gates stay in the unit doc. */
const PLAN_IN_CHARTER: readonly (readonly [RegExp, string])[] = [
  [/(?:^|\n)[ \t]*[-*][ \t]+P\d+[ \t]+[—-]/u, "a `P<n> —` task bullet"],
  [/\(validator:/u, "a `(validator: …)` span"],
  [/^#{2,3}[ \t]+(?:Tasks|Evidence|Progress log)[ \t]*$/mu, "a plan or evidence heading"],
];

const EVIDENCE_IN_BATON: readonly (readonly [RegExp, string])[] = [
  [/(?:^|\n)[ \t]*\|[ \t]*AC\d*[ \t]*\|/u, "an `| AC |` evidence row"],
  [/^#{2,3}[ \t]+(?:Evidence|Progress log)[ \t]*$/mu, "a plan or evidence heading"],
];

const firstMatch = (text: string, patterns: readonly (readonly [RegExp, string])[]): { label: string; line: number } | null => {
  for (const [pattern, label] of patterns) {
    const match = pattern.exec(text);
    if (match === null) continue;
    const line = text.slice(0, match.index).split("\n").length;
    return { label, line };
  }
  return null;
};

function validateDocumentText(text: string, document: string, faults: string[]): string | null {
  const bytes = Buffer.from(text, "utf8");
  if (bytes.length === 0) {
    faults.push(`${document} must contain saved text`);
    return null;
  }
  if (bytes.length > PACKET_DOCUMENT_MAX_BYTES) {
    faults.push(`${document} must be at most ${PACKET_DOCUMENT_MAX_BYTES} bytes`);
    return null;
  }
  if (text.trim() === "" || text.includes("\0")) {
    faults.push(`${document} must contain saved text`);
    return null;
  }
  return text;
}

function readDocument(absolute: string, document: string, faults: string[]): string | null {
  if (!fs.existsSync(absolute)) {
    faults.push(`${document} is missing`);
    return null;
  }
  const info = fs.statSync(absolute);
  if (!info.isFile()) {
    faults.push(`${document} must be a regular file`);
    return null;
  }
  const bytes = fs.readFileSync(absolute);
  if (bytes.length === 0) {
    faults.push(`${document} must contain saved text`);
    return null;
  }
  if (bytes.length > PACKET_DOCUMENT_MAX_BYTES) {
    faults.push(`${document} must be at most ${PACKET_DOCUMENT_MAX_BYTES} bytes`);
    return null;
  }
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    faults.push(`${document} must be UTF-8 text`);
    return null;
  }
  return validateDocumentText(text, document, faults);
}

/**
 * The pending leg's dispatch reference (issue #863): the line a restarted lane
 * reads instead of re-running `relay tiers`, which is the gap that let leg 3 of
 * the 859 relay dispatch on the conductor's model. It never moves the packet
 * verdict — a broken route is not a broken packet (D2) — so an unresolvable
 * route is printed as such rather than refused here, and the host seam is where
 * the dispatch itself is refused.
 */
function dispatchLineOf({
  baton,
  catalogPath,
  globalText,
  projectText,
  preRead = null,
}: {
  baton: Baton | null;
  catalogPath?: string | null;
  globalText?: string | null;
  projectText?: string | null;
  /** A catalog the caller already read (one read per `check`, never two). */
  preRead?: unknown;
}): string {
  if (baton === null || baton.state === null) return "none — no readable baton state";
  if (typeof catalogPath !== "string" || catalogPath === "") return "unresolved — the catalog path is absent";
  let catalog: unknown;
  try {
    catalog = preRead ?? readManifest(catalogPath, "the catalog");
  } catch (error) {
    if (error instanceof RelayUsageError) return `unresolved — ${error.message}`;
    throw error;
  }
  try {
    const reference = pendingLegReference({ baton, catalog, globalText, projectText });
    return reference === null ? "none — no pending leg" : `leg ${baton.nextLeg} · kind ${reference.kind} · ${referenceCells(reference)}`;
  } catch (error) {
    const refusal = refusalOf(error);
    if (refusal === null) throw error;
    return `unresolved — ${refusal}`;
  }
}

export function checkPacket({
  workspace,
  unit,
  packet,
  catalogPath = null,
  globalText = null,
  projectText = null,
  env = process.env,
  statusText = null,
}: {
  workspace: string;
  unit: UnitRef;
  packet: PacketPaths;
  catalogPath?: string | null;
  globalText?: string | null;
  projectText?: string | null;
  env?: Record<string, string | undefined>;
  statusText?: string | null;
}): PacketBlock {
  const faults: string[] = [];
  const packetExists = fs.existsSync(packet.absolute);
  if (!packetExists) {
    faults.push(`packet is missing: ${packet.relative}`);
  } else if (!fs.statSync(packet.absolute).isDirectory()) {
    faults.push(`packet must be a directory: ${packet.relative}`);
  }

  const documents: Record<string, string> = {};
  if (packetExists && fs.statSync(packet.absolute).isDirectory()) {
    for (const document of [...PACKET_DOCUMENTS, ...PACKET_OPTIONAL_DOCUMENTS]) {
      const absolute = path.join(packet.absolute, document);
      const optional = PACKET_OPTIONAL_DOCUMENTS.includes(document);
      if (optional && !fs.existsSync(absolute)) continue;
      const text =
        document === "status.md" && typeof statusText === "string"
          ? validateDocumentText(statusText, document, faults)
          : readDocument(absolute, document, faults);
      if (text !== null) documents[document] = text;
    }
  }

  const unitDocPath = `${unit.dir}/SPEC.md`;
  const unitDoc = readOrNull(workspace, unitDocPath);

  if (documents["charter.md"] !== undefined) {
    const charter = documents["charter.md"];
    if (!charter.includes(unitDocPath)) {
      faults.push(`charter.md names no existing unit doc: expected \`${unitDocPath}\``);
    } else if (unitDoc === null) {
      faults.push(`charter.md names no existing unit doc: \`${unitDocPath}\` is absent from the workspace`);
    }
    const restated = firstMatch(charter, PLAN_IN_CHARTER);
    if (restated !== null) faults.push(`charter restates the plan: ${restated.label} at charter.md:${restated.line}`);
  }

  const baton: Baton = documents["status.md"] === undefined ? ({} as Baton) : batonOf(documents["status.md"]);
  if (documents["status.md"] !== undefined) {
    if (baton.state === null) {
      faults.push(`status.md: state must be one of ${BATON_STATES.join(", ")} (got \`${baton.stateCell.slice(0, 40)}\`)`);
    }
    if (baton.nextLeg === null) {
      // A cursor carrying the dispatch span but not its grammar is named by
      // its own fault (issue #1161, S1): the span's shape is published in
      // `skills/unit-lane/references/RELAY.md`, never a loose suffix.
      const spanLike = baton.legsCell.includes("dispatched");
      faults.push(
        spanLike
          ? "status.md: leg cursor dispatch span must read `\u00b7 dispatched (session <id> \u00b7 transport <t>)` behind the leg arrow"
          : "status.md: leg cursor must read `Legs: <leg> \u2192 <leg>` with a pi-web leg identity on each side",
      );
    }
    if (baton.phase === null) {
      faults.push("status.md: phase cursor must read `Phase: P<n>` (the phase this leg starts) or `Phase: done`");
    }
    // The receipt boundary (issue #680): a Complete verdict names a current
    // review receipt, or it is refused. The state that ends the relay is the
    // one that owes the close-out ladder, and this is its mechanical half.
    const receiptFault = receiptBoundaryFault(baton);
    if (receiptFault !== null) faults.push(receiptFault);
    // The checkout lease's claim row (issue #1161, S5): an optional row, but a
    // malformed one is refused by name — the shape is published in
    // `skills/unit-lane/references/RELAY.md` `relay-status@1`.
    const claimPresent = /^Claims:/mu.test(documents["status.md"]);
    if (claimPresent && baton.claim === null) {
      faults.push(
        "status.md: claim row must read `Claims: <session> holds leg <leg> · claimed <YYYY-MM-DDTHH:MM:SSZ>` (the checkout lease published in relay-status@1)",
      );
    }
    const duplicated = firstMatch(documents["status.md"], EVIDENCE_IN_BATON);
    if (duplicated !== null) faults.push(`baton duplicates the unit doc's evidence: ${duplicated.label} at status.md:${duplicated.line}`);
  }

  if (documents["log.md"] !== undefined && !/^#{2,3}[ \t]+Leg[ \t]+\S+/mu.test(documents["log.md"])) {
    faults.push("log.md carries no leg entry: add a `## Leg <id>` heading per leg");
  }

  const verdict = unitDoc === null ? null : reviewVerdictOf(unitDoc);
  if (verdict !== null && "fault" in verdict) {
    faults.push(`REVIEW-VERDICT does not match the grammar owned by skills/unit-lane/references/REVIEW.md: ${verdict.fault}`);
  }

  const bytes = PACKET_DOCUMENTS.map((document) => documents[document] ?? "").join("\u0000");
  // The model-discipline advisory (issue #1136): when the catalog maps both leg
  // kinds and their resolved references share one model, the block prints the
  // same advisory `relay tiers` prints — the reader composes the dispatch here.
  // The catalog is read once and shared with the dispatch line below.
  let advisories: string[] = [];
  let sharedCatalog: unknown = null;
  if (typeof catalogPath === "string" && catalogPath !== "") {
    try {
      sharedCatalog = readManifest(catalogPath, "the catalog");
      const resolved: Record<string, LegReference> = {};
      for (const kind of RELAY_LEG_KINDS) {
        try {
          resolved[kind] = legReferenceOf({ catalog: sharedCatalog, kind, globalText, projectText });
        } catch {
          // A route that resolves nothing is checked's `dispatch:` line's own
          // business — the advisory speaks only where both references resolved.
        }
      }
      advisories = modelDisciplineAdvisories(resolved);
    } catch (error) {
      if (!(error instanceof RelayUsageError)) throw error;
      // An unreadable catalog is already the dispatch line's business.
    }
  }
  let transport: string[] | null = null;
  try {
    transport = transportLine(transportOf({ workspace, env }));
  } catch (error) {
    const refusal = refusalOf(error);
    if (refusal === null) throw error;
    // A broken transport route does not move the packet verdict (issue #863 D2):
    // the packet is still a valid packet, and the refusal is printed on the
    // `transport:` line for the reader to see — the dispatch itself is what refuses.
    transport = [`transport: unresolved — ${refusal}`];
  }
  const lines = [
    `RELAY-PACKET — ${unit.slug}`,
    `packet: ${packet.relative}`,
    `state: ${baton?.state ?? "unreadable"}`,
    `legs: ${baton?.nextLeg ? `${baton.lastLeg} → ${baton.nextLeg}` : "-"}`,
    `phase: ${baton?.phase ?? "-"}`,
    `dispatch: ${dispatchLineOf({ baton, catalogPath, globalText, projectText, preRead: sharedCatalog })}`,
    `reality: ${realityLine(workspace)}`,
    `claim: ${claimLine(baton)}`,
    `lease: ${leaseLine(baton, leaseTtlOf(workspace))}`,
    ...advisories,
    ...(transport ?? []),
    `verdict: ${faults.length === 0 ? "PASS" : "FAIL"}`,
  ];
  if (faults.length > 0) lines.push("faults:", ...faults.map((fault) => `  - ${fault}`));
  lines.push(`fingerprint: ${sha256(bytes).slice(0, 16)}`);
  return { lines, exit: faults.length === 0 ? 0 : 1, faults };
}

/* -------------------------------------------------------------------- budget */

/**
 * The seeded handover ceilings the advisory falls back to when the workspace
 * carries no budgets manifest (issue #1161 S4b): 5 of 9 audited consumers ship
 * no `SKILL_CONTEXT_BUDGETS.json`, and the previous hard refusal (`exit 2`)
 * left them with no budget answer at all. The seed is the value the manifest
 * shipped before calibration, named in the advisory so a reader sees the
 * default it graded against, never a silently picked number.
 */
export const SEEDED_LEG_HANDOVER_ESTIMATE_MAX = 1200;
export const SEEDED_LEG_HANDOVER_LINES_MAX = 120;

export function budgetPacket({
  workspace,
  unit,
  packet,
  budgetsPath,
  budgetsLabel,
}: {
  workspace: string;
  unit: UnitRef;
  packet: PacketPaths;
  budgetsPath: string;
  budgetsLabel: string;
}): PacketBlock {
  let manifest: { relays?: { legHandoverEstimateMax?: number; legHandoverLinesMax?: number } } | null = null;
  let manifestMissing = false;
  try {
    manifest = readManifest(budgetsPath, "the budgets manifest") as { relays?: { legHandoverEstimateMax?: number; legHandoverLinesMax?: number } } | null;
  } catch (error) {
    // A missing manifest degrades to the advisory, never a hard refusal (S4b).
    // A manifest that exists but does not parse keeps its typed refusal: a
    // broken file is not the same as an absent one.
    if (error instanceof RelayUsageError && / is missing: /u.test(error.message)) manifestMissing = true;
    else throw error;
  }
  const advisory: string[] = [];
  let ceiling = manifest?.relays?.legHandoverEstimateMax;
  if (manifestMissing) {
    ceiling = SEEDED_LEG_HANDOVER_ESTIMATE_MAX;
    advisory.push(`advisory: manifest-missing — ${budgetsLabel} is absent; grading against the seeded default ceiling ${SEEDED_LEG_HANDOVER_ESTIMATE_MAX} est / ${SEEDED_LEG_HANDOVER_LINES_MAX} lines`);
  }
  const ceilingNumber = Number.isFinite(ceiling) ? (ceiling as number) : NaN;
  if (!Number.isFinite(ceilingNumber)) {
    throw new RelayUsageError(`the budgets manifest declares no relays.legHandoverEstimateMax (${budgetsLabel})`);
  }
  const faults: string[] = [];
  let bytes = 0;
  let lineTotal = 0;
  for (const document of BUDGET_DOCUMENTS) {
    const text = readOrNull(workspace, path.join(packet.relative, document));
    if (text === null) {
      faults.push(`${document} is missing, so the handover cannot be measured`);
      continue;
    }
    bytes += Buffer.byteLength(text, "utf8");
    lineTotal += text.split("\n").length - (text.endsWith("\n") ? 1 : 0);
  }
  const measured = Math.ceil(bytes / 4);
  if (measured > ceilingNumber) faults.push(`measured ${measured} est > ceiling ${ceilingNumber} est`);
  const lineCeiling = manifestMissing
    ? SEEDED_LEG_HANDOVER_LINES_MAX
    : manifest?.relays?.legHandoverLinesMax;
  if (lineCeiling !== undefined && Number.isFinite(lineCeiling) && lineTotal > lineCeiling) {
    faults.push(`measured ${lineTotal} lines > ceiling ${lineCeiling} lines`);
  }
  const lines = [
    `RELAY-BUDGET — ${unit.slug}`,
    `handover: ${BUDGET_DOCUMENTS.join(" + ")}`,
    `measured: ${measured} est`,
    `lines: ${lineTotal}`,
    `ceiling: ${ceilingNumber} est`,
    `lines-ceiling: ${Number.isFinite(lineCeiling) ? lineCeiling : "n/a"}`,
    ...advisory,
    `verdict: ${faults.length === 0 ? "PASS" : "FAIL"}`,
  ];
  if (faults.length > 0) lines.push("faults:", ...faults.map((fault) => `  - ${fault}`));
  return { lines, exit: faults.length === 0 ? 0 : 1 };
}

/* ---------------------------------------------------------------- transport */

/**
 * The configured `relay.leaseTtl` (issue #1161, S5) — the stale-lease TTL in
 * seconds the checker grades a `Claims:` row against, read through the unified
 * config the same way `transportOf` reads `relay.transport`. Absent or
 * unreadable config degrades to the shipped default (900 s), never a throw.
 */
export function leaseTtlOf(workspace: string): number {
  try {
    const { value } = createConfigApi({ projectDir: workspace }).get("resolved", ["relay", "leaseTtl"]) as { value?: unknown };
    return normalizeRelayLeaseTtl(value);
  } catch {
    return normalizeRelayLeaseTtl(undefined);
  }
}

/**
 * The `claim:` line the check block prints (issue #1161, S5): the claim row
 * read back — holder session, leg and instant — or `none` when no lease is
 * held. The `lease:` line beside it grades that claim's age against the TTL.
 */
function claimLine(baton: Baton): string {
  if (!baton.claim) return "none — no claim held";
  return `${baton.claim.session} holds leg ${baton.claim.leg} · claimed ${baton.claim.claimedAt}`;
}

/**
 * The `lease:` line the check block prints (issue #1161, S5): `none` when no
 * claim is held, `live (<session> · <age>s of <ttl>s)` or `stale (<session> ·
 * <age>s > <ttl>s)` when one is. A stale claim is advice — the lease is
 * reclaimable, never a packet fault — so the line never moves the verdict.
 */
function leaseLine(baton: Baton, ttlSeconds: number, now: number = Date.now()): string {
  if (!baton.claim) return "none — no claim held";
  const claimedMs = Date.parse(baton.claim.claimedAt.replace(/Z$/u, "+00:00"));
  const ageSeconds = Math.max(0, Math.floor((now - claimedMs) / 1000));
  if (Number.isNaN(ageSeconds) || ageSeconds > ttlSeconds) {
    return `stale (${baton.claim.session} · ${Number.isNaN(ageSeconds) ? "?" : ageSeconds}s > ${ttlSeconds}s) — reclaimable`;
  }
  return `live (${baton.claim.session} · ${ageSeconds}s of ${ttlSeconds}s)`;
}

/**
 * The configured `relay.transport` and the transport probe's answer (issue
 * #963 S4/S7): `relay tiers` and `relay check` print the transport with the
 * source that resolved it, read through the unified config the same way the
 * router reads `relay.seam` — one owner for "absent reads auto".
 *
 * The workspace is the project the config is read from; an unreadable config
 * degrades to the shipped `auto` (the safe direction is the probe, never a
 * pinned transport a file this process could not parse never declared).
 */
export function transportOf({ workspace, env = process.env }: { workspace: string; env?: Record<string, string | undefined> }): ReturnType<typeof resolveTransport> {
  let transport: string | null = null;
  try {
    const { value } = createConfigApi({ projectDir: workspace }).get("resolved", ["relay", "transport"]) as { value?: unknown };
    transport = typeof value === "string" ? value : null;
  } catch {
    transport = null;
  }
  return resolveTransport({ transport, env, cwd: workspace });
}

/** The `transport:` line both blocks carry: `transport (source)`, plus the
 *  degradations the probe recorded (never swallowed). */
function transportLine(resolved: ReturnType<typeof resolveTransport>): string[] {
  const line = `transport: ${resolved.transport} (${resolved.source})`;
  return resolved.degradations.length === 0
    ? [line]
    : [line, ...resolved.degradations.map((reason) => `transport-degraded: ${reason}`)];
}

/**
 * The model-discipline advisory both blocks print (issue #1136): when the two
 * leg kinds resolve the same model reference, the block names the floor beside
 * the resolved references, so the conductor and the reviewer both read the
 * distinctness fact where the dispatch is composed. Advisory-only (D3): the
 * operator's explicit config is legitimate (the recorded-exception door), so
 * the line never refuses, never moves the verdict, and names the route a
 * reviewer reads.
 */
function modelDisciplineAdvisories(resolved: Record<string, LegReference>): string[] {
  // Guard on the kinds the advisory's own message dereferences, never on a
  // count: the vocabulary is frozen to exactly these two members, and a third
  // member must not turn the advisory into the throw it may never be.
  const execute = resolved.execute;
  const review = resolved["coherence-review"];
  if (execute === undefined || review === undefined) return [];
  if (execute.model === review.model) {
    return [
      `+ model-discipline: the coherence-review leg resolves model ${review.model} — it must run on a model distinct from the execute leg's (the review-authority and model-distinctness floor, ORCHESTRATE.md); keep it only behind the owner's recorded exception, never silent`,
    ];
  }
  return [];
}

/* --------------------------------------------------------------------- tiers */

/**
 * Resolve each leg's dispatch reference (issue #798). The catalog owns the
 * tier; `src/passes/resolve.ts` owns the fail-closed chain that turns a tier
 * into a concrete `provider/modelId` and the route it came from; this module
 * owns only the block it prints. `relay/dispatch.mjs` owns the resolution itself
 * (issue #863), so the block, the packet's `dispatch:` line and the host seam
 * can never disagree about a leg.
 *
 * The two config texts arrive from the caller — the module stays host-free and
 * discovers no file (D5).
 */
export function tiersOf({
  unit,
  catalogPath,
  catalogLabel,
  globalText = null,
  projectText = null,
  workspace = null,
  env = process.env,
}: {
  unit: UnitRef;
  catalogPath: string;
  catalogLabel: string;
  globalText?: string | null;
  projectText?: string | null;
  workspace?: string | null;
  env?: Record<string, string | undefined>;
}): { tiers: Record<string, string>; resolved: Record<string, LegReference>; lines: string[]; exit: number } {
  const catalog = readManifest(catalogPath, "the catalog");
  const resolved: Record<string, LegReference> = {};
  for (const kind of RELAY_LEG_KINDS) {
    try {
      resolved[kind] = legReferenceOf({ catalog, kind, globalText, projectText });
    } catch (error) {
      // The chain's refusal vocabulary stays its own; this CLI answers with
      // `RELAY REFUSAL —` and exit 2, so translate at the boundary and name
      // the leg whose route could not resolve.
      const refusal = refusalOf(error);
      if (refusal !== null) throw new RelayUsageError(`${kind} leg: ${refusal}`);
      throw error;
    }
  }
  let transport: string[];
  try {
    transport = workspace === null ? [] : transportLine(transportOf({ workspace, env }));
  } catch (error) {
    const refusal = refusalOf(error);
    if (refusal === null) throw error;
    throw new RelayUsageError(refusal);
  }
  return {
    tiers: Object.fromEntries(RELAY_LEG_KINDS.map((kind) => [kind, resolved[kind].tier])),
    resolved,
    lines: [
      `RELAY-TIERS — ${unit.slug}`,
      ...RELAY_LEG_KINDS.map(
        (kind) =>
          `${kind}: tier ${resolved[kind].tier} · model ${resolved[kind].model} · thinking ${resolved[kind].thinking} · source ${resolved[kind].source}`,
      ),
      ...modelDisciplineAdvisories(resolved),
      ...transport,
      `catalog: ${catalogLabel}`,
      "verdict: PASS",
    ],
    exit: 0,
  };
}

/* --------------------------------------------------------------- obligations */

/**
 * The unit's obligations ledger, judged by the ONE implementation of the rule
 * (issue #842 S5): `unit-lineage` owns the two homes (the embedded `###
 * Obligations` section and `planning-obligations.md`, never both), the row shape
 * and the closure semantics. This module used to parse the table itself and read
 * only the separate file, so an embedded-home unit could never pass the relay —
 * one rule, two behaviours. The block below is unchanged for its readers
 * (`skills/unit-lane/references/RELAY.md` teaches this exact shape).
 */
export function obligationsOf({ workspace, unit }: { workspace: string; unit: UnitRef }): PacketBlock {
  const doc = readOrNull(workspace, `${unit.dir}/SPEC.md`);
  if (doc === null) throw new RelayUsageError(`SPEC.md is missing: ${unit.dir}/SPEC.md`);
  const separateLedgerText = readOrNull(workspace, `${unit.dir}/planning-obligations.md`);
  const verdict = obligationsVerdict({ doc, separateLedgerText, stage: "close" });
  // A unit that resolves no ledger home at all is a missing manifest this check
  // needs — a usage refusal (exit 2, the mode's own contract), not a verdict about
  // rows. The wording keeps the separate-file name the old reader printed and
  // adds the embedded home it could not see.
  if (verdict.source === "absent") {
    throw new RelayUsageError(
      `planning-obligations.md is missing: ${unit.dir}/planning-obligations.md (and ${unit.dir}/SPEC.md carries no \`### Obligations\` section)`,
    );
  }
  const lines = [
    `RELAY-OBLIGATIONS — ${unit.slug}`,
    "rows: " + String(verdict.count),
    "verified: " + String(verdict.verified),
    "n/a: " + String(verdict.notApplicable),
    `open: ${verdict.open.length}`,
    `verdict: ${verdict.ok ? "PASS" : "FAIL"}`,
  ];
  if (verdict.faults.length > 0) lines.push("faults:", ...verdict.faults.map((fault) => `  - ${fault}`));
  return { lines, exit: verdict.ok ? 0 : 1 };
}

/* ------------------------------------------------------------------ closeout */

/**
 * The close-out ladder's `→ Next:` line — the single owner of that block's shape
 * (issue #680, S2; grammar `relay-closeout@1` in `RELAY.md`). A missing or stale
 * receipt routes back to `/review-change`, the receipt's only owner, and the
 * merge gate is **never named before its precondition exists**. Only a current
 * receipt whose line carries the PR url reaches `/audit-pr`, and it carries that
 * url — a current receipt recorded without one is not routable to the gate.
 */
export function closeoutNext({ slug, receipt, pr }: { slug: string; receipt: string; pr?: string | null }): string {
  if (receipt === "current" && typeof pr === "string" && pr !== "") return `→ Next: /audit-pr ${pr}`;
  return `→ Next: /review-change ${slug}`;
}

/**
 * The lane's close-out ladder, run by the relay's last leg because the lane
 * session has already ended (issue #680): the receipt verdict, the `→ Next:`
 * block, and the precondition the gate rests on. The ladder runs when the relay
 * is `Complete` — before that there is no PR to bind and no close-out to owe —
 * so any other state is a refusal, never a silently routed leg.
 */
export function closeoutPacket({ workspace, unit, packet }: { workspace: string; unit: UnitRef; packet: PacketPaths }): PacketBlock {
  const status = readOrNull(workspace, path.join(packet.relative, "status.md"));
  if (status === null) throw new RelayUsageError(`status.md is missing: ${path.join(packet.relative, "status.md")}`);
  const baton = batonOf(status);
  if (baton.state === null) {
    throw new RelayUsageError(`status.md: state must be one of ${BATON_STATES.join(", ")} (got \`${baton.stateCell.slice(0, 40)}\`)`);
  }
  const lines = [
    `RELAY-CLOSEOUT — ${unit.slug}`,
    `state: ${baton.state}`,
    `receipt: ${baton.review}`,
    `receipt-sha: ${baton.reviewSha ?? "-"}`,
  ];
  if (baton.state !== "Complete") {
    lines.push(
      "faults:",
      `  - the close-out ladder runs when the relay is Complete (state is \`${baton.state}\`); a leg still owes its phase`,
      "verdict: FAIL",
    );
    return { lines, exit: 1 };
  }
  // One condition decides both the precondition line and the route (external
  // verify B4): the gate rests on a current receipt *and* the PR url its
  // `Review:` line records, so the block can never claim the precondition is
  // met while routing the leg to produce it.
  const current = baton.review === "current";
  const gate = current && typeof baton.reviewPr === "string" && baton.reviewPr !== "";
  lines.push(
    `precondition: ${gate ? "a current review-change receipt at the PR head" : current ? "none — the Review line records no PR url" : "none — the review receipt is missing or stale"}`,
    closeoutNext({ slug: unit.slug, receipt: gate ? "current" : "absent", pr: baton.reviewPr }),
    "verdict: PASS",
  );
  return { lines, exit: 0 };
}

/* ---------------------------------------------------------------------- mode */

/**
 * Parse the shared argument grammar. `usage` is the caller's problem (each CLI
 * prints its own command line); every refusal is a `RelayUsageError` with the
 * wording the CLI prints after its own prefix.
 */
export function parseRelayArgs(
  args: readonly string[],
  { defaultWorkspace }: { defaultWorkspace: string },
): {
  mode: string;
  unitToken: string;
  packet: string | null;
  workspace: string;
  globalPath: string | null;
  projectPath: string | null;
} {
  if (!(RELAY_MODES as readonly string[]).includes(args[0])) throw new RelayUsageError("the first argument names the mode");
  const positional: string[] = [];
  const configs: Record<string, string | undefined> = {};
  let packet = null;
  let workspace = defaultWorkspace;
  for (let index = 1; index < args.length; index += 1) {
    if (args[index] === "--repo") {
      const value = args[index + 1];
      if (value === undefined) throw new RelayUsageError("--repo needs a directory");
      if (!fs.existsSync(path.resolve(value))) throw new RelayUsageError(`--repo directory does not exist: ${value}`);
      workspace = path.resolve(value);
      index += 1;
    } else if (args[index] === "--packet") {
      const value = args[index + 1];
      if (value === undefined) throw new RelayUsageError("--packet needs a directory");
      packet = value;
      index += 1;
    } else if (args[index] === "--global" || args[index] === "--project") {
      const value = args[index + 1];
      if (value === undefined || value.startsWith("--")) throw new RelayUsageError(`${args[index]} needs a path`);
      configs[args[index].slice(2)] = value;
      index += 1;
    } else if (args[index].startsWith("--")) {
      throw new RelayUsageError(`unknown flag: ${args[index]}`);
    } else {
      positional.push(args[index]);
    }
  }
  if (positional.length !== 1) throw new RelayUsageError("exactly one unit token is required");
  if (packet !== null && !(PACKET_MODES as readonly string[]).includes(args[0])) {
    throw new RelayUsageError(`--packet does not apply to ${args[0]}`);
  }
  for (const scope of ["global", "project"]) {
    if (configs[scope] !== undefined && !(CONFIG_MODES as readonly string[]).includes(args[0])) {
      throw new RelayUsageError(`--${scope} does not apply to ${args[0]}`);
    }
  }
  return {
    mode: args[0],
    unitToken: positional[0],
    packet,
    workspace,
    globalPath: configs.global ?? null,
    projectPath: configs.project ?? null,
  };
}

/** Run one mode: the block to print and the exit code, or a `RelayUsageError`. */
export function runRelayMode({
  mode,
  workspace,
  unitToken,
  packet,
  globalText = null,
  projectText = null,
  catalogPath,
  catalogLabel,
  budgetsPath,
  budgetsLabel,
}: {
  mode: string;
  workspace: string;
  unitToken: string;
  packet?: string | null;
  globalText?: string | null;
  projectText?: string | null;
  catalogPath: string;
  catalogLabel: string;
  budgetsPath: string;
  budgetsLabel: string;
}): PacketBlock {
  const unit = resolveUnit(workspace, unitToken);
  const resolved = packetPathOf(workspace, unit, packet);
  if (mode === "check") return checkPacket({ workspace, unit, packet: resolved, catalogPath, globalText, projectText });
  if (mode === "budget") return budgetPacket({ workspace, unit, packet: resolved, budgetsPath, budgetsLabel });
  if (mode === "tiers") return tiersOf({ unit, catalogPath, catalogLabel, globalText, projectText, workspace });
  if (mode === "closeout") return closeoutPacket({ workspace, unit, packet: resolved });
  return obligationsOf({ workspace, unit });
}
