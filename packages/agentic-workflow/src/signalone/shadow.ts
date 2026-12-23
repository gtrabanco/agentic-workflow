/**
 * shadow.ts — the triage shadow pilot's compare row (issue #444, unit
 * `444-decision-substrate`, task P6, AC10, S9, D4).
 *
 * A shadow run asks the decision endpoint the template's question and then
 * compares the **recommendation** against the **authorized verdict** an
 * operator recorded for the same state. The compare row is the pilot's
 * artifact: it prints both sides with provenance, it never prompts, and it
 * never enforces — nothing in the workflow reads a recommendation, the
 * authorized verdict is already the answer.
 *
 * Three shapes the row can take:
 *
 *   compared     an authorized verdict was supplied and the recommendation is
 *                the same option → the row prints `agreement: match`;
 *   disagreed    an authorized verdict was supplied and the recommendation is
 *                a different option (or a degradation wrote no recommendation)
 *                → `agreement: disagree`, with the degradation cause beside it
 *                so `below-threshold` disagreement is never read as a wrong
 *                answer;
 *   degraded     the call landed on a published degradation (or the fail-closed
 *                `unconfigured` state) → `verdict: (none)` and the recorded
 *                fallback, never a guess (AC10's "unreachable/unfunded endpoint
 *                degrades to the recorded-fallback row").
 *
 * The pin of the row is the request digest: a compare row and an audit row for
 * the same state share it, so the pilot's sample can be joined to the audit
 * log without re-asking the endpoint.
 */

import type { DecisionDegradationFallback } from "@gtrabanco/agentic-workflow-schema";

import type { SignalResult } from "./index.ts";

/** The contract id of one shadow compare row. */
export const SHADOW_COMPARE_CONTRACT = "shadow-compare@1";

/** How the recommendation and the authorized verdict stand against each other. */
export type ShadowAgreement = "match" | "disagree" | "no-verdict";

/** One shadow compare row: the recommendation, the authorized verdict, and
 *  the provenance both sides are joined on (the request digest). */
export interface ShadowCompareRow {
  readonly contract: typeof SHADOW_COMPARE_CONTRACT;
  readonly template_id: string;
  readonly consumer: string;
  readonly agreement: ShadowAgreement;
  readonly recommendation: string | null;
  readonly authorized_verdict: string | null;
  readonly confidence: number | null;
  readonly threshold: number;
  readonly degradation_cause: string | null;
  readonly fallback: DecisionDegradationFallback | null;
  readonly provenance: SignalResult["provenance"];
}

/** The authorized verdict one operator recorded for a state: the option the
 *  deterministic path already chose. It is a label, never a second model
 *  call. */
export interface AuthorizedVerdict {
  readonly verdict: string;
}

/** Read an authorized-verdict file: a JSON object carrying `verdict` (a
 *  non-empty string) and optionally `template_id`. A file that is not that
 *  shape is refused, never repaired. */
export function readAuthorizedVerdict(
  text: string,
): { ok: true; verdict: AuthorizedVerdict; templateId?: string } | { ok: false; detail: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return { ok: false, detail: `authorized verdict is not valid JSON: ${(error as Error).message}` };
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, detail: "authorized verdict must be a JSON object" };
  }
  const record = parsed as Record<string, unknown>;
  const verdict = record.verdict;
  if (typeof verdict !== "string" || verdict.length === 0) {
    return { ok: false, detail: "authorized verdict must carry a non-empty `verdict` string" };
  }
  const templateId = typeof record.template_id === "string" && record.template_id.length > 0
    ? record.template_id
    : undefined;
  return templateId === undefined ? { ok: true, verdict: { verdict } } : { ok: true, verdict: { verdict }, templateId };
}

/** Build the compare row from one typed result and the authorized verdict.
 *  The agreement is the pure judgment: a degradation can never "match" — its
 *  recommendation is absent by construction. */
export function compareShadowRow(result: SignalResult, authorized: AuthorizedVerdict): ShadowCompareRow {
  const recommendation = result.verdict;
  const agreement: ShadowAgreement = recommendation === null
    ? "no-verdict"
    : recommendation === authorized.verdict
      ? "match"
      : "disagree";
  return {
    contract: SHADOW_COMPARE_CONTRACT,
    template_id: result.template_id,
    consumer: result.consumer,
    agreement,
    recommendation,
    authorized_verdict: authorized.verdict,
    confidence: result.confidence,
    threshold: result.threshold,
    degradation_cause: result.degradation?.cause ?? null,
    fallback: result.fallback,
    provenance: result.provenance,
  };
}

/** The fixed human block a `--shadow` compare prints without `--json`. */
export function renderShadowRow(row: ShadowCompareRow): string {
  const lines = [
    `SHADOW COMPARE — ${row.contract} · ${row.template_id}`,
    `recommendation: ${row.recommendation ?? "(none)"}${row.recommendation === null ? "" : ` · confidence ${row.confidence} vs threshold ${row.threshold}`}`,
    `authorized: ${row.authorized_verdict}`,
    `agreement: ${row.agreement}`,
  ];
  if (row.degradation_cause !== null) {
    lines.push(`degraded: ${row.degradation_cause} · fallback: ${row.fallback ?? "(none — fail-closed)"}`);
  }
  lines.push(`consumer: ${row.consumer} · enforcement: none · shadow only`);
  lines.push(
    `provenance: ${row.provenance.endpoint || "(none)"} · ${row.provenance.model || "(none)"} · ${row.provenance.model_version || "(unknown)"} · ${row.provenance.latency_ms}ms`,
  );
  lines.push(`digest: ${row.provenance.request_digest}`);
  return `${lines.join("\n")}\n`;
}
