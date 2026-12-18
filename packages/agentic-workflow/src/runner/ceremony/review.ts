/**
 * review.ts — ceremony `review` module (issue #352 P4): the review pass as a
 * checked operation over the unit's *own* record.
 *
 * No new artifact: a review is an `R<n>` line in the doc's `## Log` (the head it
 * judged, the cycle, and — once decided — the verdict) plus the open rows of its
 * `## Findings` table. That is the pair the ledger ownership map already declares
 * (`review-change:finding-rows` + `review-change:review-mark`), so this module
 * writes exactly those two carriers and nothing else.
 *
 * Manual checks and proposals ride inside the same `R` entry — a nested bullet,
 * which the entry grammar does not mistake for a second entry and a reader can
 * still count.
 *
 * The `due` op (issue #753) computes the review-on-slices verdict `{kind,
 * reasons}` from the unit's own ledger — the recorded row-97 tier and the
 * `## Log`'s P/R boundary entries — with the schema-published closed reason
 * vocabulary; see `reviewDue` for the full contract.
 *
 * Exit contract (unchanged from #338): 0 success, 1 usage error, 2 ceremonial
 * block. JSON on stdout, always.
 */

import { out, fail, block, onlyFlags, parseFlags, resolveUnit, unitDoc, appendSectionLine, sectionRows, writeSection, splitSections, type Section } from "../lib.ts";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { PRE_EXECUTION_FINDING_CLASSES, PASS_NAMES } from "@gtrabanco/agentic-workflow-schema";
import { recordedTier } from "./tier.ts";
import { BUDGET_CONTRACT } from "../../correction-budget/index.mjs";
import { shippedResourcePath } from "../../shipped-resource.mjs";
import { main as citeMain } from "../../review-citation/index.mjs";

/** The published class/route vocabularies a classified finding must satisfy.
 *  The class set has one owner (issue #315, `IR1`): this module imports the
 *  schema's published set instead of keeping a second copy, so `workflow` and
 *  every later token resolve here without an edit. */
export const FINDING_CLASSES = PRE_EXECUTION_FINDING_CLASSES;
export const FINDING_ROUTES = Object.freeze(["fold", "replan-in-unit", "decision-required", "proposal", "ignore"]);
const SEVERITIES = Object.freeze(["BLOCKER", "CRITICAL", "WARNING", "SUGGESTION"]);

const R_RE = /^- \*\*R(\d+)\*\* — (.*)$/u;

/** One parsed `R<n>` entry. */
interface ReviewEntry {
  n: number;
  text: string;
}

/** One findings row as this module reads it. */
interface FindingsRow {
  id: string;
  target: string;
  axis: string;
  severity: string;
  impact: string;
  class: string;
  route: string;
}

/** Every `R<n>` entry, in file order. */
const reviewsOf = (text: string): ReviewEntry[] =>
  text
    .split("\n")
    .map((line) => R_RE.exec(line.trim()))
    .filter((match): match is RegExpExecArray => match !== null)
    .map((match) => ({ n: Number(match[1]), text: match[2] }));

/** The open findings rows of the doc's `## Findings` table. */
function findingsOf(file: string): FindingsRow[] {
  return sectionRows(file, "Findings")
    .filter((line) => /^\|\s*F\d+\s*\|/u.test(line))
    .map((line) => {
      const cells = line.split("|").slice(1, -1).map((cell) => cell.trim());
      return { id: cells[0], target: cells[1], axis: cells[2], severity: cells[3], impact: cells[4], class: cells[5], route: cells[6] };
    });
}

/** The verdict recorded on the latest entry, or null. */
const verdictOf = (text: string): string | null => /verdict:\s*([A-Z-]+)/iu.exec(text)?.[1]?.toUpperCase() ?? null;

/** A `P<n>` progress entry line — the phase boundary marker the `due` op reads. */
const P_RE = /^- \*\*P(\d+)\*\*/u;

/**
 * The delta-review convergence cap (issue #824, unit 974 S1): the review loop's
 * attempt bound as a runner-enforced fact instead of skill prose.
 *
 * The count is the unit's own durable carrier — the `R<n>` entries in the doc's
 * committed `## Log`, the same entries `review create`/`read` already write and
 * count — so it survives sessions and Relay legs and no new ledger family is
 * introduced (owner decision D1). The cap is the loop's economics and composes
 * with `correction-budget@1` (`correction-budget.mjs`), the one owner of the
 * findings-corpus budget; this op names that owner and adds no second budget.
 *
 * The op refuses and stops — a typed envelope on exit 2, never a fix-forward —
 * because the operator exit is the owner's decision. A count at the cap is the
 * last attempt the cap permits; the attempt PAST it is the refusal.
 */
export const REVIEW_CONVERGENCE_CAP_CONTRACT = "review-convergence-cap@1";
export const DEFAULT_CONVERGENCE_CAP = 2;

/** The owner's options named on a refusal — the operator exit stays their call. */
const CONVERGENCE_CAP_OPTIONS = Object.freeze([
  "stop the loop — the owner decides whether the remaining finding stands as a known issue",
  "re-verify the latest verdict manually before granting another round",
  "record the exit in the unit doc's `## Log` and close the review stage",
]);

/** The cap verdict the `cap` op returns. */
interface ConvergenceCapVerdict {
  contract: string;
  verdict: "within_cap" | "cap_exceeded";
  count: number;
  cap: number;
  composes_with: string;
  stop?: string;
  options?: string[];
}

/**
 * The cap verdict without the I/O — one arithmetic, the op its only reader.
 */
export function reviewConvergenceCapVerdict({ text, cap = DEFAULT_CONVERGENCE_CAP }: { text: string; cap?: number }): ConvergenceCapVerdict {
  const count = reviewsOf(text).length;
  const verdict = count > cap ? "cap_exceeded" : "within_cap";
  return {
    contract: REVIEW_CONVERGENCE_CAP_CONTRACT,
    verdict,
    count,
    cap,
    composes_with: BUDGET_CONTRACT,
    ...(verdict === "cap_exceeded"
      ? {
          stop: `NEEDS-YOUR-DECISION: the review loop has spent ${count} attempts at a cap of ${cap} — the owner decides the next round`,
          options: [...CONVERGENCE_CAP_OPTIONS],
        }
      : {}),
  };
}

/**
 * `cap <unit> [--cap <n>]`: the convergence cap's refusing carrier.
 *
 * Exit contract: 0 within the cap, 2 the cap is exceeded (a typed block naming
 * the count, the cap and the owner's options), 1 a usage error.
 */
function reviewCapOp(argv: string[]): void {
  const flags = parseFlags(argv, ["slug", "cap"]);
  onlyFlags(flags, ["cap"]);
  if (flags._.length > 1) fail("usage", { usage: "agentic-workflow ceremony review cap <unit> [--cap <n>]", received: flags._.length });
  const slug = flags._[0] ?? flags.slug;
  if (typeof slug !== "string" || slug === "") fail("missing-unit", { usage: "agentic-workflow ceremony review cap <unit> [--cap <n>]" });
  if (flags.slug !== undefined && flags.slug !== slug) fail("conflicting-unit", { positional: slug, slug: flags.slug });
  let cap = DEFAULT_CONVERGENCE_CAP;
  if (flags.cap !== undefined) {
    if (flags.cap === true || !/^\d+$/u.test(String(flags.cap))) fail("bad-cap", { flag: "--cap", expected: "a positive integer" });
    cap = Number(flags.cap);
    if (!Number.isInteger(cap) || cap < 1) fail("bad-cap", { flag: "--cap", expected: "a positive integer" });
  }
  const unit = resolveUnit(slug);
  const verdict = reviewConvergenceCapVerdict({ text: unitDoc(unit).text, cap });
  if (verdict.verdict === "cap_exceeded") block({ unit: slug, ...verdict });
  out({ unit: slug, ...verdict });
}

/** The verdict the `due` op and the workflow-status projection share. */
interface ReviewDueVerdict {
  tier: string | null;
  kind: "due" | "not_due";
  reasons: string[];
  pending: number;
  phases: number;
  reviews: number;
  scope: string;
  sessions_replaced?: number;
  rerank?: { signal: string; tier: string };
  assessment?: { input: string; state: string };
}

/**
 * The verdict computation without the I/O — the pure half the `due` op and the
 * `workflow-status` sensor's projection share, so the projection is never a
 * second arithmetic (issue #753 task P4, the `detail.risk_tier` precedent:
 * one classifier, one verdict, many readers).
 *
 * Inputs are the unit doc's own parsed shape — the `{lines, sections}` object
 * `splitSections` answers — plus the caller's ask flag. Output is the receipt
 * minus its `unit` field. The grounds and their semantics are exactly the `due`
 * op's (see its contract comment below); the two cannot drift because there is
 * one computation and this is it.
 */
export function reviewDueVerdict({ lines, sections, ask = false }: { lines: string[]; sections: Section[]; ask?: boolean }): ReviewDueVerdict {
  // The assessment: the tier input is the unit's own recorded verdict.
  const tierSection = sections.find((entry) => entry.level === 2 && entry.heading === "Risk tier");
  let tier: string | null = null;
  let assessment: { input: string; state: string } | null = null;
  if (tierSection === undefined) assessment = { input: "risk-tier", state: "missing" };
  else {
    tier = recordedTier(lines.slice(tierSection.bodyStart, tierSection.end).join("\n"));
    if (tier === null) assessment = { input: "risk-tier", state: "failed" };
  }

  // A mid-lane high-risk signal re-ranks the cadence (unit 974 S2, AC-S2b): the
  // unit's own `## Rerank` block records the tier a later signal re-raised; when
  // it stands, the effective cadence follows it and the receipt names it.
  const rerank = rerankOf(lines, sections);
  const effectiveTier = rerank === null ? tier : rerank.tier;

  // The boundary accounting over the unit's own Log.
  const logSection = sections.find((entry) => entry.level === 2 && entry.heading === "Log");
  const logLines = logSection === undefined ? [] : lines.slice(logSection.bodyStart, logSection.end);
  let phases = 0;
  let reviews = 0;
  let pending = 0;
  for (const line of logLines) {
    if (P_RE.test(line)) {
      phases += 1;
      pending += 1;
    } else if (R_RE.test(line)) {
      reviews += 1;
      pending = 0; // the review covered every boundary entered before it
    }
  }

  const reasons: string[] = [];
  if (ask) reasons.push("user_ask");
  if (assessment === null) {
    // Unit 974 S2 (#828, D2): review-on-slices is bound to the high tier — the
    // standard tier's one review is the close pass over the union diff, so its
    // boundary accounting fires no ground; `escalation_line` stays the high
    // tier's own.
    if (effectiveTier === "high" && pending > 0) reasons.push("escalation_line");
  } else if (!ask) {
    // #566 clause 2: the degraded input is a named not_due receipt — it never
    // produces or lowers a ground, and the boundary accounting does not run.
    reasons.push(assessment.state === "missing" ? "assessment_missing" : "assessment_failed");
  }
  // The degradation reasons are receipts on a not_due verdict, never grounds:
  // kind due only when a due ground (ask, the high tier's declared line)
  // stands in the reasons set.
  const dueGround = reasons.includes("user_ask") || reasons.includes("escalation_line");
  const kind = dueGround ? "due" : "not_due";
  return {
    tier,
    kind,
    reasons,
    pending,
    phases,
    reviews,
    // The review scope the cadence owes: a high tier reviews each pending
    // slice, a standard tier reviews the union diff once at close.
    scope: effectiveTier === "high" ? "slice" : "union",
    // The counted session delta the standard close pass replaces (AC-S2c):
    // one close review stands in for every recorded review mark the unit spent.
    sessions_replaced: reviews,
    ...(rerank === null ? {} : { rerank }),
    ...(assessment === null ? {} : { assessment }),
  };
}

/**
 * The recorded cadence rerank, or null. Read from the unit's own `## Rerank`
 * block: one `Signal` line and one `Tier` line, the tier a mid-lane high-risk
 * signal re-raised the cadence to (unit 974 S2, AC-S2b). An unresolvable tier
 * is no rerank — the cadence keeps its recorded tier rather than guessing.
 */
function rerankOf(lines: string[], sections: Section[]): { signal: string; tier: string } | null {
  const section = sections.find((entry) => entry.level === 2 && entry.heading === "Rerank");
  if (section === undefined) return null;
  const body = lines.slice(section.bodyStart, section.end);
  let tier: string | null = null;
  let signal: string | null = null;
  for (const line of body) {
    const ranked = /^- \*\*Tier\*\* — `([a-z]+)`/u.exec(line.trim());
    if (ranked && (REVIEW_TOPOLOGY_TIERS as readonly string[]).includes(ranked[1])) tier = ranked[1];
    const named = /^- \*\*Signal\*\* — (.+)$/u.exec(line.trim());
    if (named) signal = named[1].trim();
  }
  if (tier === null) return null;
  return { signal: signal ?? "a mid-lane high-risk signal", tier };
}

/**
 * `due` (issue #753 task P3): the review-on-slices verdict, {kind, reasons},
 * computed over the unit's own ledger and nothing else.
 *
 * Inputs, each a fact the unit already carries:
 * - the tier — the row-97 classifier's verdict as the unit recorded it, read
 *   from the `## Risk tier` block by the same reader `ceremony tier read`
 *   uses, so two callers get one answer for the same block;
 * - the boundary signals — the `## Log`'s own `P<n>` phase and `R<n>` review
 *   entries; a pending boundary is a phase the last review has not covered.
 *
 * The grounds the receipt may name come from the schema-published closed
 * vocabulary (decision Q4/D2), so the receipt and the schema share one owner:
 * - `assessment_missing` / `assessment_failed` — the tier input is absent or
 *   does not resolve. #566 clause 2: the degradation is a named `not_due`
 *   receipt (the `assessment` field), never an inferred `due` and never a
 *   preflight transition; when an explicit ask stands beside it, the receipt
 *   still reports the missing proof, and the reasons name the ask — the ask
 *   is clause 1's own ground and is not gated by the assessment.
 * - `escalation_line` — a `high` tier declares escalation on the verdict
 *   itself (its named high-risk block), so review arrives through the tier's
 *   declared line, never through a boundary event alone. Unit 974 S2 (#828,
 *   D2) retired the standard tier's `budget_threshold` ground under IR6: the
 *   standard tier reviews the union diff once at close, never per slice.
 * - `user_ask` — the `--ask` flag: the explicit request clause 1 names, valid
 *   over any tier state and any pending count.
 *
 * A `passive` tier owes no slice review, so its boundary accounting never
 * fires; only the ask starts review. A `due` verdict always names the ground
 * it arrived on — never the boundary event that merely triggered it.
 */
function reviewDue(argv: string[]): void {
  const flags = parseFlags(argv, ["slug", "ask"]);
  onlyFlags(flags, ["ask"]);
  if (flags.ask !== undefined && flags.ask !== true) {
    fail("bad-flag", { flag: "--ask", expected: "the explicit ask is a switch, never a value" });
  }
  if (flags._.length > 1) fail("usage", { usage: "agentic-workflow ceremony review due <unit> [--ask]", received: flags._.length });
  const slug = flags._[0] ?? flags.slug;
  if (typeof slug !== "string" || slug === "") fail("missing-unit", { usage: "agentic-workflow ceremony review due <unit> [--ask]" });
  if (flags.slug !== undefined && flags.slug !== slug) fail("conflicting-unit", { positional: slug, slug: flags.slug });
  const unit = resolveUnit(slug);
  const { text } = unitDoc(unit);
  const parsed = splitSections(text);
  out({ unit: slug, ...reviewDueVerdict({ ...parsed, ask: flags.ask === true }) });
}

/**
 * `topology` (issue #823): the review's session topology as a function of the
 * unit's recorded risk tier.
 *
 * The per-tier values are machine config — `catalog.json`'s `reviewTopology`
 * declaration — and this op is their ONLY reader, so the review's session count
 * can never be a judgement call made before a spawn. The tier itself is read by
 * `recordedTier`, the same reader `review due` uses: two callers, one answer for
 * one block.
 *
 * Degradation is named, never inferred (`#566` clause 2's doctrine, applied
 * here):
 * - a unit with no `## Risk tier` section, or a block that does not parse, keeps
 *   TODAY'S topology (`isolated`) and reports the assessment state — a legacy
 *   unit never silently gains, or loses, a fusion;
 * - a catalog with no `reviewTopology` declaration keeps today's topology too;
 * - a declaration that is present but malformed is a defect: it blocks with a
 *   named receipt (exit 2) instead of degrading to a guess.
 *
 * The adversarial route is isolated at every tier and the receipt carries that
 * as its own field, so no reader infers it from the tier.
 */

/** The topology receipt's fixed contract id, and the closed mode set. */
export const REVIEW_TOPOLOGY_CONTRACT_ID = "review-topology@1";
export const REVIEW_TOPOLOGY_MODES = Object.freeze(["none", "fused-inline", "isolated"]);

/** The three published risk tiers, in the classifier's own order. */
const REVIEW_TOPOLOGY_TIERS = Object.freeze(["passive", "standard", "high"]);

/** The axis passes a tier may hold out of the fused session — the published pass
 *  vocabulary's `review-*` members, imported rather than restated (`IR1`). */
const REVIEW_AXIS_PASSES = Object.freeze(PASS_NAMES.filter((name) => name.startsWith("review-")));

/** One declared tier entry in the catalog's `reviewTopology`. */
interface TopologyTierEntry {
  mode: string;
  fused_session: boolean;
  isolated_axes: string[];
}

/** A topology verdict or its refusal. */
interface TopologyVerdict {
  problem?: string;
  contract?: string;
  tier?: string | null;
  mode?: string;
  fused_session?: boolean;
  isolated_axes?: string[];
  adversarial_mode?: string;
  reason?: string;
  assessment?: { input: string; state: string };
}

/** The validated topology declaration. */
interface TopologyDeclaration {
  tiers: Record<string, TopologyTierEntry>;
}

/** The catalog a topology read resolves against; `REVIEW_TOPOLOGY_CATALOG`
 *  re-points it at a copy, so a suite proves the fail-closed cases without
 *  writing into the tracked file the parallel root gate reads. */
function topologyCatalogPath(): URL {
  if (process.env.REVIEW_TOPOLOGY_CATALOG) return pathToFileURL(process.env.REVIEW_TOPOLOGY_CATALOG);
  // The catalog is a shipped resource (S3): a raw module-relative URL escapes
  // the bundle root inside the compiled binary, so the op would refuse in
  // compiled mode where source mode answers.
  return pathToFileURL(shippedResourcePath("../catalog.json", { moduleUrl: import.meta.url }));
}

/** One declared tier entry, or the reason it is malformed. */
function topologyEntryProblem(tier: string, entry: TopologyTierEntry): string | null {
  if (typeof entry !== "object" || entry === null || Array.isArray(entry)) return `${tier}: the tier entry must be an object`;
  if (!(REVIEW_TOPOLOGY_MODES as readonly string[]).includes(entry.mode)) return `${tier}: mode ${JSON.stringify(entry.mode)} is not one of ${REVIEW_TOPOLOGY_MODES.join(" | ")}`;
  if (typeof entry.fused_session !== "boolean") return `${tier}: fused_session must be a boolean`;
  if (entry.fused_session !== (entry.mode === "fused-inline")) return `${tier}: fused_session must agree with mode ${entry.mode}`;
  if (!Array.isArray(entry.isolated_axes)) return `${tier}: isolated_axes must be a list`;
  for (const axis of entry.isolated_axes) {
    if (!(REVIEW_AXIS_PASSES as readonly string[]).includes(axis)) return `${tier}: isolated_axes carries ${JSON.stringify(axis)}, which is not a published review pass`;
  }
  if (!entry.fused_session && entry.isolated_axes.length > 0) return `${tier}: a non-fused tier isolates every axis, so isolated_axes must be empty`;
  return null;
}

/**
 * The declared topology, or `null` when the catalog declares none, or a
 * `{ problem }` receipt when it declares one that cannot be read as one.
 */
function readTopologyDeclaration(declared: unknown): TopologyDeclaration | null | { problem: string } {
  if (declared === undefined) return null;
  if (typeof declared !== "object" || declared === null || Array.isArray(declared)) {
    return { problem: "reviewTopology must be an object" };
  }
  const record = declared as Record<string, unknown>;
  if (record.schemaVersion !== 1) return { problem: `reviewTopology.schemaVersion must be 1, got ${JSON.stringify(record.schemaVersion)}` };
  if (record.contract !== REVIEW_TOPOLOGY_CONTRACT_ID) {
    return { problem: `reviewTopology.contract must be ${REVIEW_TOPOLOGY_CONTRACT_ID}, got ${JSON.stringify(record.contract)}` };
  }
  if (record.adversarial !== "isolated") {
    return { problem: `reviewTopology.adversarial must be "isolated", got ${JSON.stringify(record.adversarial)}` };
  }
  const tiers = record.tiers;
  if (typeof tiers !== "object" || tiers === null || Array.isArray(tiers)) return { problem: "reviewTopology.tiers must be an object" };
  const tierRecord = tiers as Record<string, TopologyTierEntry>;
  const named = Object.keys(tierRecord).sort();
  if (JSON.stringify(named) !== JSON.stringify([...REVIEW_TOPOLOGY_TIERS].sort())) {
    return { problem: `reviewTopology.tiers must declare exactly ${REVIEW_TOPOLOGY_TIERS.join(", ")}, got ${named.join(", ") || "none"}` };
  }
  for (const tier of REVIEW_TOPOLOGY_TIERS) {
    const problem = topologyEntryProblem(tier, tierRecord[tier]);
    if (problem !== null) return { problem };
  }
  return { tiers: tierRecord };
}

/**
 * The topology verdict without the I/O, so the op and any later projection share
 * one arithmetic.
 */
export function reviewTopologyVerdict({ text, declared }: { text: string; declared: unknown }): TopologyVerdict {
  const guard = readTopologyDeclaration(declared);
  if (guard !== null && "problem" in guard) return { problem: guard.problem };

  // The tier: the unit's own recorded verdict, read by the one reader.
  const { lines, sections } = splitSections(text);
  const tierSection = sections.find((entry) => entry.level === 2 && entry.heading === "Risk tier");
  let tier: string | null = null;
  let assessment: { input: string; state: string } | null = null;
  if (tierSection === undefined) assessment = { input: "risk-tier", state: "missing" };
  else {
    tier = recordedTier(lines.slice(tierSection.bodyStart, tierSection.end).join("\n"));
    if (tier === null) assessment = { input: "risk-tier", state: "failed" };
  }

  // No declaration, or no tier to read: today's topology, and the receipt says
  // which input was absent instead of implying a choice nobody made.
  if (guard === null || assessment !== null) {
    const reason = guard === null
      ? "the catalog declares no reviewTopology, so today's isolated passes stand"
      : assessment !== null && assessment.state === "missing"
        ? "the unit records no risk tier, so today's isolated passes stand"
        : "the unit's risk tier block does not parse, so today's isolated passes stand";
    return {
      contract: REVIEW_TOPOLOGY_CONTRACT_ID,
      tier,
      mode: "isolated",
      fused_session: false,
      isolated_axes: [],
      adversarial_mode: "isolated",
      reason,
      ...(assessment === null ? {} : { assessment }),
    };
  }

  const entry = guard.tiers[tier as string];
  const fused = entry.mode === "fused-inline";
  return {
    contract: REVIEW_TOPOLOGY_CONTRACT_ID,
    tier,
    mode: entry.mode,
    fused_session: entry.fused_session,
    isolated_axes: [...entry.isolated_axes],
    adversarial_mode: "isolated",
    reason: fused
      ? `the recorded ${tier} tier runs its applicable finder axes as one session, with ${entry.isolated_axes.join(", ") || "nothing"} outside it`
      : entry.mode === "none"
        ? `the recorded ${tier} tier owes no review session at all`
        : `the recorded ${tier} tier keeps one context-clean session per applicable pass`,
  };
}

/**
 * `topology <unit>`: print the topology receipt for one unit.
 *
 * Reads two files and writes none. A malformed declaration blocks (exit 2) with
 * a named receipt; a missing unit, an unknown slug or an unknown flag is the
 * usage class (exit 1).
 */
function reviewTopology(argv: string[]): void {
  const flags = parseFlags(argv, ["slug"], []);
  onlyFlags(flags, []);
  if (flags._.length > 1) fail("usage", { usage: "agentic-workflow ceremony review topology <unit>", received: flags._.length });
  const slug = flags._[0] ?? flags.slug;
  if (typeof slug !== "string" || slug === "") fail("missing-unit", { usage: "agentic-workflow ceremony review topology <unit>" });
  if (flags.slug !== undefined && flags.slug !== slug) fail("conflicting-unit", { positional: slug, slug: flags.slug });
  const unit = resolveUnit(slug);
  let catalog: Record<string, unknown>;
  try {
    catalog = JSON.parse(fs.readFileSync(topologyCatalogPath(), "utf8")) as Record<string, unknown>;
  } catch {
    block({ error: "review-topology-catalog-unreadable", source: "catalog.json" });
  }
  const verdict = reviewTopologyVerdict({ text: unitDoc(unit).text, declared: catalog.reviewTopology });
  if (verdict.problem !== undefined) block({ error: "review-topology-catalog-malformed", problem: verdict.problem });
  out({ unit: slug, ...verdict });
}

/** The gate-citation step (unit 972, #825): `ceremony review cite [--slug <unit>]`
 *  — cites the repository's gate receipt against the gate inventory's classes.
 *  A smaller wrapper over `review-citation`'s `main`; the unit slug, when given,
 *  labels the report only (the citation is repository-scoped, not unit-scoped). */
function citeReview(argv: string[]): Promise<unknown> {
  const flags = parseFlags(argv, ["slug"], []);
  onlyFlags(flags, []);
  const slug = flags._[0] ?? flags.slug;
  if (flags.slug !== undefined && slug !== undefined && flags.slug !== slug) {
    fail("conflicting-unit", { positional: slug, slug: flags.slug });
  }
  return citeMain(slug === undefined ? [] : ["--slug", String(slug)], { root: process.cwd() });
}

export function review(op: string, argv: string[]): unknown {
  if (op === "due") {
    reviewDue(argv);
    return;
  }
  if (op === "cap") {
    reviewCapOp(argv);
    return;
  }
  if (op === "topology") {
    reviewTopology(argv);
    return;
  }
  if (op === "cite") {
    // The gate-citation step (unit 972): an async op whose judgment awaits the
    // gate-receipt contract; the ceremony `run` seam returns it to be awaited.
    return citeReview(argv);
  }
  switch (op) {
    case "create": {
      const flags = parseFlags(argv, ["slug", "head"], ["slug", "head"]);
      onlyFlags(flags, ["head"]);
      const unit = resolveUnit(String(flags.slug));
      const doc = unitDoc(unit);
      const cycle = reviewsOf(doc.text).length + 1;
      appendSectionLine(doc.path, "Log", `- **R${cycle}** — HEAD ${String(flags.head).slice(0, 12)}, cycle ${cycle}, state open`);
      out({ created: true, cycle, "head-sha": String(flags.head).slice(0, 12) });
    }
    case "read": {
      const flags = parseFlags(argv, ["slug"], ["slug"]);
      onlyFlags(flags, []);
      const unit = resolveUnit(String(flags.slug));
      const doc = unitDoc(unit);
      const reviews = reviewsOf(doc.text);
      const latest = reviews.at(-1) as ReviewEntry | null | undefined;
      const head = latest === null ? null : /HEAD ([0-9a-f]{7,40})/u.exec(latest!.text)?.[1] ?? null;
      out({
        slug: flags.slug,
        state: latest === null ? "absent" : verdictOf(latest!.text) === null ? "open" : "decided",
        "head-sha": head,
        cycle: latest?.n ?? 0,
        verdict: latest === null ? null : verdictOf(latest!.text),
        findings: findingsOf(doc.path),
      });
    }
    case "read-summary": {
      const flags = parseFlags(argv, ["slug"], ["slug"]);
      onlyFlags(flags, []);
      const unit = resolveUnit(String(flags.slug));
      const doc = unitDoc(unit);
      const reviews = reviewsOf(doc.text);
      const latest = reviews.at(-1) as ReviewEntry | null | undefined;
      const text = latest?.text ?? "";
      const manual = [...text.matchAll(/manual checks:\s*(\d+)/gu)].map((match) => Number(match[1]));
      const proposals = [...text.matchAll(/proposals:\s*(\d+)/gu)].map((match) => Number(match[1]));
      out({
        verdict: latest === null ? null : verdictOf(text),
        cycle: latest?.n ?? 0,
        "head-sha": latest === null ? null : /HEAD ([0-9a-f]{7,40})/u.exec(text)?.[1] ?? null,
        "axis-count": new Set(findingsOf(doc.path).map((row) => row.axis)).size,
        "finding-count": findingsOf(doc.path).length,
        "proposal-count": proposals.at(-1) ?? 0,
        "manual-count": manual.at(-1) ?? 0,
      });
    }
    case "append-axis": {
      const flags = parseFlags(argv, ["slug", "axis", "findings"], ["slug", "axis", "findings"]);
      onlyFlags(flags, ["axis", "findings"]);
      const unit = resolveUnit(String(flags.slug));
      let rows: Array<{ target?: string; severity?: string; impact?: string; class?: string; route?: string; [key: string]: unknown }>;
      try {
        rows = JSON.parse(String(flags.findings)) as Array<{ target?: string; severity?: string; impact?: string; class?: string; route?: string; [key: string]: unknown }>;
      } catch {
        fail("bad-json", { flag: "--findings" });
      }
      if (!Array.isArray(rows)) fail("bad-findings", { expected: "[{ finding, severity, evidence }]" });
      const bad = rows.find((row) => !(SEVERITIES as readonly string[]).includes(String(row.severity ?? "").toUpperCase()));
      if (bad !== undefined) fail("bad-severity", { severity: bad.severity, allowed: SEVERITIES });
      const doc = unitDoc(unit);
      const next = findingsOf(doc.path).length + 1;
      rows.forEach((row, index) => {
        appendSectionLine(doc.path, "Findings", `| F${next + index} | ${row.target ?? "—"} | ${flags.axis} | ${String(row.severity).toUpperCase()} | ${row.impact ?? "blocking"} | ${row.class ?? "source"} | ${row.route ?? "fold"} |`);
      });
      out({ appended: rows.length, axis: flags.axis, "first-id": `F${next}` });
    }
    case "synthesize": {
      const flags = parseFlags(argv, ["slug"], ["slug"]);
      onlyFlags(flags, []);
      const unit = resolveUnit(String(flags.slug));
      const rows = findingsOf(unitDoc(unit).path);
      const seen = new Map<string, FindingsRow & { axes: string[] }>();
      for (const row of rows) {
        const key = `${row.target}|${row.severity}`;
        const existing = seen.get(key);
        if (existing === undefined) seen.set(key, { ...row, axes: [row.axis] });
        else if (!existing.axes.includes(row.axis)) existing.axes.push(row.axis);
      }
      out({ slug: flags.slug, fused: [...seen.values()].map((row, index) => ({ "#": index + 1, ...row, axis: row.axes.join("+") })), "deduped-count": rows.length - seen.size });
    }
    case "classify": {
      const flags = parseFlags(argv, ["slug", "findings"], ["slug", "findings"]);
      onlyFlags(flags, ["findings"]);
      resolveUnit(String(flags.slug));
      let rows: Array<{ finding?: string; severity?: string; class?: string; route?: string; why?: string; evidence?: string; [key: string]: unknown }>;
      try {
        rows = JSON.parse(String(flags.findings)) as Array<{ finding?: string; severity?: string; class?: string; route?: string; why?: string; evidence?: string; [key: string]: unknown }>;
      } catch {
        fail("bad-json", { flag: "--findings" });
      }
      if (!Array.isArray(rows)) fail("bad-findings", { expected: "[{ finding, severity, class, route }]" });
      const classified = rows.map((row) => {
        const klass = String(row.class ?? "");
        const route = String(row.route ?? "");
        if (!(FINDING_CLASSES as readonly string[]).includes(klass)) fail("bad-class", { finding: row.finding, class: klass, allowed: FINDING_CLASSES });
        if (!(FINDING_ROUTES as readonly string[]).includes(route)) fail("bad-route", { finding: row.finding, route, allowed: FINDING_ROUTES });
        return { finding: row.finding, severity: String(row.severity ?? "").toUpperCase(), class: klass, why: row.why ?? row.evidence ?? "", route };
      });
      out({ slug: flags.slug, classified });
    }
    case "transform-debt": {
      const flags = parseFlags(argv, ["slug"], ["slug"]);
      onlyFlags(flags, []);
      const unit = resolveUnit(String(flags.slug));
      const debt = findingsOf(unitDoc(unit).path)
        .filter((row) => row.route.startsWith("proposal"))
        .map((row, index) => ({
          id: `D${index + 1}`,
          trigger: row.route.includes("—") ? row.route.split("—").slice(1).join("—").trim() : "needs-trigger",
          finding: row.target,
          severity: row.severity,
        }));
      out({ slug: flags.slug, "debt-items": debt, count: debt.length });
    }
    case "set-verdict": {
      const flags = parseFlags(argv, ["slug", "verdict"], ["slug", "verdict"]);
      onlyFlags(flags, ["verdict"]);
      const verdict = String(flags.verdict).toUpperCase();
      const allowed = ["PASS", "FAIL", "NEEDS-DECISION"];
      if (!allowed.includes(verdict)) fail("bad-verdict", { verdict, allowed });
      const unit = resolveUnit(String(flags.slug));
      const doc = unitDoc(unit);
      const reviews = reviewsOf(doc.text);
      if (reviews.length === 0) block({ check: "no-review", slug: flags.slug });
      const latest = reviews.at(-1) as ReviewEntry;
      const lines = doc.text.split("\n");
      const index = lines.findIndex((line) => R_RE.test(line.trim()) && /HEAD /u.test(line) && line.includes(`**R${latest.n}**`));
      if (index === -1) block({ check: "no-review", slug: flags.slug });
      lines[index] = lines[index].replace(/state open|verdict: [A-Z-]+/iu, "").replace(/\s*$/u, "") + `, verdict: ${verdict}`;
      writeSection(doc.path, "Log", lines.slice(lines.indexOf("## Log") + 1).join("\n").trim());
      out({ set: true, verdict, cycle: latest.n });
    }
    case "append-manual-checks": {
      const flags = parseFlags(argv, ["slug", "checks"], ["slug", "checks"]);
      onlyFlags(flags, ["checks"]);
      const unit = resolveUnit(String(flags.slug));
      let checks: Array<{ description?: string; why?: string }>;
      try {
        checks = JSON.parse(String(flags.checks)) as Array<{ description?: string; why?: string }>;
      } catch {
        fail("bad-json", { flag: "--checks" });
      }
      if (!Array.isArray(checks)) fail("bad-checks", { expected: "[{ description, why }]" });
      const doc = unitDoc(unit);
      const reviews = reviewsOf(doc.text);
      if (reviews.length === 0) block({ check: "no-review", slug: flags.slug });
      appendSectionLine(doc.path, "Log", `  - manual checks: ${checks.length} — ${checks.map((check) => check.description).join("; ")}`);
      out({ appended: checks.length, cycle: (reviews.at(-1) as ReviewEntry).n });
    }
    case "append-proposals": {
      const flags = parseFlags(argv, ["slug", "proposals"], ["slug", "proposals"]);
      onlyFlags(flags, ["proposals"]);
      const unit = resolveUnit(String(flags.slug));
      let proposals: Array<{ finding?: string; trigger?: string }>;
      try {
        proposals = JSON.parse(String(flags.proposals)) as Array<{ finding?: string; trigger?: string }>;
      } catch {
        fail("bad-json", { flag: "--proposals" });
      }
      if (!Array.isArray(proposals)) fail("bad-proposals", { expected: "[{ finding, trigger }]" });
      const doc = unitDoc(unit);
      const reviews = reviewsOf(doc.text);
      if (reviews.length === 0) block({ check: "no-review", slug: flags.slug });
      appendSectionLine(doc.path, "Log", `  - proposals: ${proposals.length} — ${proposals.map((proposal) => `${proposal.finding} (${proposal.trigger})`).join("; ")}`);
      out({ appended: proposals.length, cycle: (reviews.at(-1) as ReviewEntry).n });
    }
    case "delete": {
      const flags = parseFlags(argv, ["slug"], ["slug"]);
      onlyFlags(flags, []);
      const unit = resolveUnit(String(flags.slug));
      const doc = unitDoc(unit);
      const reviews = reviewsOf(doc.text);
      const kept = doc.text.split("\n").filter((line) => !R_RE.test(line.trim()));
      writeSection(doc.path, "Log", kept.slice(kept.indexOf("## Log") + 1).join("\n").trim());
      out({ deleted: true, cycles: reviews.length });
    }
    default:
      fail("unknown-op", {
        object: "review",
        op,
        ops: ["create", "read", "due", "cap", "topology", "cite", "append-axis", "synthesize", "classify", "transform-debt", "set-verdict", "append-manual-checks", "append-proposals", "read-summary", "delete"],
      });
  }
}
