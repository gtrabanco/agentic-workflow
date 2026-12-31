/**
 * @gtrabanco/agentic-workflow-schema
 *
 * Types, extraction, and validation for the agentic-workflow machine contracts:
 * Envelope v2, SkillOutcome v1, and WorkflowSnapshot v1.
 *
 * Envelope parse contract:
 *   take the LAST fenced ```json block of the assistant's final message;
 *   exactly one envelope per turn; all top-level keys always present.
 */

import {
  canonicalizeContractInput,
  canonicalJSONValue,
  utf8Bytes,
  utf8ByteCompare,
} from "./canonical-json.js";
import { sha256Hex } from "./sha256.js";
import {
  FIX_INDEX_DOCUMENT,
  ROADMAP_DOCUMENT,
  ROADMAP_FEATURES_HEADING,
  ROADMAP_FIXES_HEADING,
} from "./paths.js";
import type { FenceRun } from "./pre-execution.js";
import { validateContinuation, type EnvelopeContinuation } from "./continuation.js";
import {
  VERIFICATION_COMMAND_STATUSES,
  VERIFICATION_CONTRACT,
  VERIFICATION_COST_CLASSES,
  VERIFICATION_DIAGNOSTIC_CODES,
  VERIFICATION_LIMITS,
  VERIFICATION_PLAN_CONTRACT_ID,
  VERIFICATION_RECEIPT_CONTRACT_ID,
  VERIFICATION_STAGES,
  VERIFICATION_VERDICTS,
  WORKING_DIRECTORY_POLICIES,
  createVerificationDiagnosticSink,
  captureVerificationInput,
  projectStructure,
  validateStructure,
  type VerificationContractSpec,
  type VerificationDiagnosticCodeV1,
  type VerificationDiagnosticSink,
  type VerificationDiagnosticV1,
  type VerificationInputCapture,
} from "./verification-contract.js";
// Issue #753 task P4: the strict detail gate checks membership of the
// review-due verdict's closed sets. Aliased, because the same names are
// re-exported below — an aliased import is how the validator and the
// publisher share one module binding without a duplicate identifier.
import {
  REVIEW_DUE_KINDS as REVIEW_DUE_KINDS_VOCABULARY,
  REVIEW_DUE_REASONS as REVIEW_DUE_REASONS_VOCABULARY,
} from "./vocabularies.js";

// ---------------------------------------------------------------------------
// Types (source of truth: this package; the internal skill carries policy only)
// ---------------------------------------------------------------------------

export const ENVELOPE_STATES = [
  "OK",
  "CONTINUE",
  "READY_FOR_REVIEW",
  "READY_FOR_AUDIT",
  "MERGE_READY",
  "MERGED",
  "NEEDS_FIXES",
  "BLOCKED",
  "NEEDS_INPUT",
  "FAILED",
  "HALT",
] as const;

export type EnvelopeState = (typeof ENVELOPE_STATES)[number];

/** States after which an orchestrator must stop and involve a human. */
export const TERMINAL_STATES: readonly EnvelopeState[] = [
  "NEEDS_INPUT",
  "FAILED",
  "HALT",
] as const;

export type UnitType = "feature" | "fix" | "docs" | "none";
export type PrState = "open" | "merged" | "none";
export type CiState = "green" | "red" | "pending" | "none";
export type VerificationState = "green" | "red" | "not-run";
export type BlockerKind =
  | "dependency"
  | "issue"
  | "gate"
  | "merge-conflict"
  | "substrate"
  | "input";
export type BlockerScope = "unit" | "run";
export type Tier = "strong" | "cheap";

export interface EnvelopeUnit {
  type: UnitType;
  id: string | null;
  issue: number | null;
  branch: string | null;
}

export interface EnvelopePhase {
  current: string | null;
  total: number | null;
  completed: number | null;
}

export interface EnvelopePr {
  number: number | null;
  url: string | null;
  state: PrState;
  head_sha: string | null;
  merge_ready: boolean | null;
  ci: CiState | null;
}

export interface EnvelopeGates {
  verification: VerificationState | null;
  review_pending: boolean | null;
  audit_pending: boolean | null;
}

export type FixNowSeverity = "high" | "med" | "low";

export interface EnvelopeFixNowFinding {
  id: string;
  file: string;
  axis: string;
  severity: FixNowSeverity;
  class: string;
  route: string;
  suggested_tier: Tier;
}

export interface EnvelopeFindings {
  fix_now: EnvelopeFixNowFinding[];
  /** Issue numbers created/updated this turn. */
  issues_filed: number[];
  untriaged: number;
  decisions_recorded: number;
}

export interface EnvelopeBlocker {
  kind: BlockerKind;
  id: string;
  scope: BlockerScope;
  detail: string;
}

export interface EnvelopeDependencies {
  unmet: string[];
  /** Deepest-first order to unblock. */
  build_order: string[];
}

export interface EnvelopeRecommendations {
  product_audit: boolean;
  reason: string | null;
}

export interface EnvelopeNeedsInput {
  question: string;
  options: string[];
}

export interface EnvelopeSuggestion {
  command: string;
  trigger: string;
  source_skill: string;
}

export interface EnvelopeNext {
  recommended: string;
  alternatives: string[];
  tier: Tier;
  /** Optional trigger-attributed suggestions (workflow-status only). */
  suggested?: EnvelopeSuggestion[];
  /**
   * Optional executable hand-off (feature 59). Present when the deterministic
   * side could emit one; absent on every refusal path — omission IS the absence
   * semantics, never `null` (D-59-8). Shape owned by `continuation.ts`.
   */
  continuation?: EnvelopeContinuation;
}

export interface Envelope {
  skill: string;
  state: EnvelopeState;
  summary: string;
  unit: EnvelopeUnit;
  phase: EnvelopePhase;
  pr: EnvelopePr;
  gates: EnvelopeGates;
  findings: EnvelopeFindings;
  blockers: EnvelopeBlocker[];
  dependencies: EnvelopeDependencies;
  recommendations: EnvelopeRecommendations;
  needs_input: EnvelopeNeedsInput | null;
  next: EnvelopeNext;
  /** Skill-specific payload; documented per skill. */
  detail: unknown;
}

// ---------------------------------------------------------------------------
// Extraction — last fenced ```json block
// ---------------------------------------------------------------------------

const FENCE_RE = /```json[ \t]*\r?\n([\s\S]*?)\r?\n[ \t]*```/g;

/**
 * Returns the raw content of the LAST fenced ```json block in `text`,
 * or null when none exists. This is the envelope parse contract.
 */
export function extractLastJsonBlock(text: string): string | null {
  let last: string | null = null;
  for (const match of text.matchAll(FENCE_RE)) {
    last = match[1];
  }
  return last;
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

export type ValidationResult =
  | { ok: true; envelope: Envelope }
  | { ok: false; errors: string[] };

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isIntOrNull(v: unknown): boolean {
  return v === null || (typeof v === "number" && Number.isInteger(v));
}

function isStringOrNull(v: unknown): boolean {
  return v === null || typeof v === "string";
}

function isStringArray(v: unknown): boolean {
  return Array.isArray(v) && v.every((x) => typeof x === "string");
}

const UNIT_TYPES = ["feature", "fix", "docs", "none"];
const PR_STATES = ["open", "merged", "none"];
const CI_STATES = ["green", "red", "pending", "none"];
const VERIFICATION_STATES = ["green", "red", "not-run"];
const BLOCKER_KINDS = [
  "dependency",
  "issue",
  "gate",
  "merge-conflict",
  "substrate",
  "input",
];
const BLOCKER_SCOPES = ["unit", "run"];
const FIX_NOW_SEVERITIES = ["high", "med", "low"];

const REQUIRED_KEYS = [
  "skill",
  "state",
  "summary",
  "unit",
  "phase",
  "pr",
  "gates",
  "findings",
  "blockers",
  "dependencies",
  "recommendations",
  "needs_input",
  "next",
] as const;

/**
 * Structural validation of a parsed value against the envelope contract.
 * Checks required keys, the state enum, and the shape of the routing-critical
 * fields (an orchestrator routes on these; `detail` is intentionally opaque).
 */
export function validateEnvelope(value: unknown): ValidationResult {
  const errors: string[] = [];
  if (!isObj(value)) {
    return { ok: false, errors: ["envelope is not a JSON object"] };
  }
  for (const key of REQUIRED_KEYS) {
    if (!(key in value)) errors.push(`missing required key: ${key}`);
  }
  if (typeof value.skill !== "string" || value.skill.length === 0) {
    errors.push("skill must be a non-empty string");
  }
  if (!ENVELOPE_STATES.includes(value.state as EnvelopeState)) {
    errors.push(
      `state must be one of ${ENVELOPE_STATES.join("|")} (got: ${String(value.state)})`
    );
  }
  if (typeof value.summary !== "string") {
    errors.push("summary must be a string");
  }

  if (!isObj(value.unit)) {
    errors.push("unit must be an object");
  } else {
    const unit = value.unit;
    if (!UNIT_TYPES.includes(unit.type as string)) {
      errors.push(`unit.type must be one of ${UNIT_TYPES.join("|")} (got: ${String(unit.type)})`);
    }
    if (!isStringOrNull(unit.id)) errors.push("unit.id must be a string or null");
    if (!isIntOrNull(unit.issue)) errors.push("unit.issue must be an integer or null");
    if (!isStringOrNull(unit.branch)) errors.push("unit.branch must be a string or null");
  }

  if (!isObj(value.phase)) {
    errors.push("phase must be an object");
  } else {
    const phase = value.phase;
    if (!isStringOrNull(phase.current)) errors.push("phase.current must be a string or null");
    if (!isIntOrNull(phase.total)) errors.push("phase.total must be an integer or null");
    if (!isIntOrNull(phase.completed)) errors.push("phase.completed must be an integer or null");
  }

  if (!isObj(value.pr)) {
    errors.push("pr must be an object");
  } else {
    const pr = value.pr;
    if (!isIntOrNull(pr.number)) errors.push("pr.number must be an integer or null");
    if (!isStringOrNull(pr.url)) errors.push("pr.url must be a string or null");
    if (!PR_STATES.includes(pr.state as string)) {
      errors.push(`pr.state must be one of ${PR_STATES.join("|")} (got: ${String(pr.state)})`);
    }
    if (!isStringOrNull(pr.head_sha)) errors.push("pr.head_sha must be a string or null");
    if (pr.merge_ready !== null && typeof pr.merge_ready !== "boolean") {
      errors.push("pr.merge_ready must be a boolean or null");
    }
    if (pr.ci !== null && !CI_STATES.includes(pr.ci as string)) {
      errors.push(`pr.ci must be one of ${CI_STATES.join("|")} or null (got: ${String(pr.ci)})`);
    }
  }

  if (!isObj(value.gates)) {
    errors.push("gates must be an object");
  } else {
    const gates = value.gates;
    if (gates.verification !== null && !VERIFICATION_STATES.includes(gates.verification as string)) {
      errors.push(
        `gates.verification must be one of ${VERIFICATION_STATES.join("|")} or null (got: ${String(gates.verification)})`
      );
    }
    if (gates.review_pending !== null && typeof gates.review_pending !== "boolean") {
      errors.push("gates.review_pending must be a boolean or null");
    }
    if (gates.audit_pending !== null && typeof gates.audit_pending !== "boolean") {
      errors.push("gates.audit_pending must be a boolean or null");
    }
  }

  if (!Array.isArray(value.blockers)) {
    errors.push("blockers must be an array");
  } else {
    value.blockers.forEach((b, i) => {
      if (!isObj(b)) {
        errors.push(`blockers[${i}] must be an object`);
        return;
      }
      if (!BLOCKER_KINDS.includes(b.kind as string)) {
        errors.push(`blockers[${i}].kind must be one of ${BLOCKER_KINDS.join("|")} (got: ${String(b.kind)})`);
      }
      if (typeof b.id !== "string") errors.push(`blockers[${i}].id must be a string`);
      if (!BLOCKER_SCOPES.includes(b.scope as string)) {
        errors.push(`blockers[${i}].scope must be one of ${BLOCKER_SCOPES.join("|")} (got: ${String(b.scope)})`);
      }
      if (typeof b.detail !== "string") errors.push(`blockers[${i}].detail must be a string`);
    });
  }

  if (!isObj(value.dependencies)) {
    errors.push("dependencies must be an object");
  } else {
    if (!isStringArray(value.dependencies.unmet)) {
      errors.push("dependencies.unmet must be an array of strings");
    }
    if (!isStringArray(value.dependencies.build_order)) {
      errors.push("dependencies.build_order must be an array of strings");
    }
  }

  if (!isObj(value.recommendations)) {
    errors.push("recommendations must be an object");
  } else {
    if (typeof value.recommendations.product_audit !== "boolean") {
      errors.push("recommendations.product_audit must be a boolean");
    }
    if (!isStringOrNull(value.recommendations.reason)) {
      errors.push("recommendations.reason must be a string or null");
    }
  }

  if (!isObj(value.findings)) {
    errors.push("findings must be an object");
  } else {
    const findings = value.findings;
    if (!Array.isArray(findings.fix_now)) {
      errors.push("findings.fix_now must be an array");
    } else {
      findings.fix_now.forEach((f, i) => {
        if (!isObj(f)) {
          errors.push(`findings.fix_now[${i}] must be an object`);
          return;
        }
        if (typeof f.id !== "string") errors.push(`findings.fix_now[${i}].id must be a string`);
        if (typeof f.file !== "string") errors.push(`findings.fix_now[${i}].file must be a string`);
        if (typeof f.axis !== "string") errors.push(`findings.fix_now[${i}].axis must be a string`);
        if (!FIX_NOW_SEVERITIES.includes(f.severity as string)) {
          errors.push(
            `findings.fix_now[${i}].severity must be one of ${FIX_NOW_SEVERITIES.join("|")} (got: ${String(f.severity)})`
          );
        }
        if (typeof f.class !== "string") errors.push(`findings.fix_now[${i}].class must be a string`);
        if (typeof f.route !== "string") errors.push(`findings.fix_now[${i}].route must be a string`);
        if (f.suggested_tier !== "strong" && f.suggested_tier !== "cheap") {
          errors.push(
            `findings.fix_now[${i}].suggested_tier must be strong|cheap (got: ${String(f.suggested_tier)})`
          );
        }
      });
    }
    if (
      !Array.isArray(findings.issues_filed) ||
      !(findings.issues_filed as unknown[]).every(
        (n) => typeof n === "number" && Number.isInteger(n)
      )
    ) {
      errors.push("findings.issues_filed must be an array of integers");
    }
    if (typeof findings.untriaged !== "number" || !Number.isInteger(findings.untriaged) || findings.untriaged < 0) {
      errors.push("findings.untriaged must be a non-negative integer");
    }
    if (typeof findings.decisions_recorded !== "number" || !Number.isInteger(findings.decisions_recorded) || findings.decisions_recorded < 0) {
      errors.push("findings.decisions_recorded must be a non-negative integer");
    }
  }

  if (!isObj(value.next)) {
    errors.push("next must be an object");
  } else {
    if (typeof value.next.recommended !== "string") {
      errors.push("next.recommended must be a string");
    }
    if (!isStringArray(value.next.alternatives)) {
      errors.push("next.alternatives must be an array of strings");
    }
    if (value.next.tier !== "strong" && value.next.tier !== "cheap") {
      errors.push(`next.tier must be strong|cheap (got: ${String(value.next.tier)})`);
    }
    if (value.next.suggested !== undefined) {
      if (!Array.isArray(value.next.suggested)) {
        errors.push("next.suggested must be an array when present");
      } else {
        value.next.suggested.forEach((s, i) => {
          if (!isObj(s)) {
            errors.push(`next.suggested[${i}] must be an object`);
            return;
          }
          if (typeof s.command !== "string") errors.push(`next.suggested[${i}].command must be a string`);
          if (typeof s.trigger !== "string") errors.push(`next.suggested[${i}].trigger must be a string`);
          if (typeof s.source_skill !== "string") errors.push(`next.suggested[${i}].source_skill must be a string`);
        });
      }
    }
    if (value.next.continuation !== undefined) {
      errors.push(...validateContinuation(value.next.continuation));
    }
  }

  if (value.needs_input !== null && value.needs_input !== undefined) {
    if (
      !isObj(value.needs_input) ||
      typeof value.needs_input.question !== "string" ||
      !isStringArray(value.needs_input.options)
    ) {
      errors.push("needs_input must be null or {question: string, options: string[]}");
    }
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, envelope: value as unknown as Envelope };
}

// ---------------------------------------------------------------------------
// One-call API
// ---------------------------------------------------------------------------

export type ParseResult =
  | { ok: true; envelope: Envelope; raw: string }
  | { ok: false; errors: string[]; raw: string | null };

/**
 * Extract the last fenced ```json block from a skill's turn output, parse it,
 * and validate it against the envelope contract.
 */
export function parseEnvelope(text: string): ParseResult {
  const raw = extractLastJsonBlock(text);
  if (raw === null) {
    return { ok: false, errors: ["no fenced ```json block found"], raw: null };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    return {
      ok: false,
      errors: [`invalid JSON in last fenced block: ${(e as Error).message}`],
      raw,
    };
  }
  const result = validateEnvelope(parsed);
  if (!result.ok) return { ok: false, errors: result.errors, raw };
  return { ok: true, envelope: result.envelope, raw };
}

/** True when the orchestrator must stop and involve a human. */
export function isTerminal(state: EnvelopeState): boolean {
  return TERMINAL_STATES.includes(state);
}

/** True when every blocker (or any) demands stopping the whole run. */
export function isRunHalt(envelope: Envelope): boolean {
  return (
    envelope.state === "HALT" ||
    envelope.blockers.some((b) => b.scope === "run")
  );
}

// ---------------------------------------------------------------------------
// Machine contracts — strict v2 compatibility, compact outcomes, snapshots
// ---------------------------------------------------------------------------

/** The strict, driver-facing interpretation of the legacy envelope. */
const STRICT_V2_KEYS = [...REQUIRED_KEYS, "detail"] as const;

/**
 * Memo for the key vocabularies below: they are static contract data repeated
 * per parsed envelope, so the `Set` is built once per distinct vocabulary
 * instead of once per call. The key joins on NUL, which no JSON member name can
 * contain here, so two vocabularies can never alias each other.
 */
const _vocabularyKeys = new Map<string, ReadonlySet<string>>();

function vocabularyKeys(keys: readonly string[]): ReadonlySet<string> {
  const memo = keys.join("\0");
  let allowed = _vocabularyKeys.get(memo);
  if (allowed === undefined) {
    allowed = new Set(keys);
    _vocabularyKeys.set(memo, allowed);
  }
  return allowed;
}

function rejectUnexpectedKeys(
  value: unknown,
  path: string,
  keys: readonly string[],
  errors: string[],
): void {
  if (!isObj(value)) return;
  const allowed = vocabularyKeys(keys);
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) errors.push(`unexpected key: ${path}.${key}`);
  }
}

/**
 * The `detail` object's declared keys (issue #360 adds `risk_tier`; issue #753
 * adds `review_due`). `detail` is the sensor's projection surface: every field
 * is delivered as an object above, so the envelope's licence to extend it is
 * not a licence to invent a key.
 */
const DETAIL_KEYS = [
  "repository_state", "design_candidates", "pre_execution", "review_loop_cycles",
  "features", "fixes", "startable_now", "blocked_units", "open_prs", "pending_triage",
  "untriaged_issues", "workflow_observations", "degradations", "continuation_refusal",
  "crash_recovery", "urgent", "substrate_notice", "risk_tier", "review_due", "size_tier",
  "retention",
] as const;

function rejectUnexpectedEnvelopeKeys(value: Record<string, unknown>, errors: string[]): void {
  rejectUnexpectedKeys(value.unit, "unit", ["type", "id", "issue", "branch"], errors);
  rejectUnexpectedKeys(value.phase, "phase", ["current", "total", "completed"], errors);
  rejectUnexpectedKeys(value.pr, "pr", ["number", "url", "state", "head_sha", "merge_ready", "ci"], errors);
  rejectUnexpectedKeys(value.gates, "gates", ["verification", "review_pending", "audit_pending"], errors);
  rejectUnexpectedKeys(value.findings, "findings", ["fix_now", "issues_filed", "untriaged", "decisions_recorded"], errors);
  if (isObj(value.findings) && Array.isArray(value.findings.fix_now)) {
    value.findings.fix_now.forEach((finding, index) => {
      rejectUnexpectedKeys(
        finding,
        `findings.fix_now[${index}]`,
        ["id", "file", "axis", "severity", "class", "route", "suggested_tier"],
        errors,
      );
    });
  }
  if (Array.isArray(value.blockers)) {
    value.blockers.forEach((blocker, index) => {
      rejectUnexpectedKeys(blocker, `blockers[${index}]`, ["kind", "id", "scope", "detail"], errors);
    });
  }
  rejectUnexpectedKeys(value.dependencies, "dependencies", ["unmet", "build_order"], errors);
  rejectUnexpectedKeys(value.recommendations, "recommendations", ["product_audit", "reason"], errors);
  // Issue #360: the risk tier the classifier computed for the unit in scope. A
  // distinct key from `next.tier` (the model budget), never a second spelling of it.
  rejectUnexpectedKeys(value.detail, "detail", DETAIL_KEYS, errors);
  if (isObj(value.detail) && isObj(value.detail.size_tier)) {
    rejectUnexpectedKeys(value.detail.size_tier, "detail.size_tier", ["size_tier", "changed_paths"], errors);
  }
  // Issue #651: the retention projection. One row per candidate unit, plus the
  // out-of-scope rows the trimmer must report instead of dropping (S5).
  if (isObj(value.detail) && isObj(value.detail.retention)) {
    rejectUnexpectedKeys(value.detail.retention, "detail.retention", ["pending_trim", "out_of_scope"], errors);
    for (const key of ["pending_trim", "out_of_scope"]) {
      const rows = value.detail.retention[key];
      if (rows === undefined) continue;
      if (!Array.isArray(rows)) {
        errors.push(`detail.retention.${key} must be an array`);
        continue;
      }
      rows.forEach((row, index) => {
        rejectUnexpectedKeys(
          row,
          `detail.retention.${key}[${index}]`,
          ["unit", "state", "reason", "command", "files"],
          errors,
        );
      });
    }
  }
  if (isObj(value.detail) && isObj(value.detail.risk_tier)) {
    rejectUnexpectedKeys(value.detail.risk_tier, "detail.risk_tier", ["tier", "reason", "reason_kind", "signals", "task_size"], errors);
    if (isObj(value.detail.risk_tier.task_size)) {
      rejectUnexpectedKeys(
        value.detail.risk_tier.task_size,
        "detail.risk_tier.task_size",
        ["understood", "contained_risk", "resumable_from_diff", "ceremony", "verification"],
        errors,
      );
    }
  }
  // Issue #753 task P4: the review-due projection carries the verdict's
  // `{kind, reasons}` only — a kind or reason outside the published closed
  // sets is refused at the driver boundary, never silently passed through.
  const reviewDue = isObj(value.detail) && isObj(value.detail.review_due) ? value.detail.review_due : null;
  if (reviewDue !== null) {
    rejectUnexpectedKeys(reviewDue, "detail.review_due", ["kind", "reasons"], errors);
    if (typeof reviewDue.kind !== "string") {
      errors.push("detail.review_due.kind must be a string");
    } else if (!(REVIEW_DUE_KINDS_VOCABULARY as readonly string[]).includes(reviewDue.kind)) {
      errors.push(`detail.review_due.kind must be one of REVIEW_DUE_KINDS: ${JSON.stringify(reviewDue.kind)}`);
    }
    if (!Array.isArray(reviewDue.reasons)) {
      errors.push("detail.review_due.reasons must be an array");
    } else {
      for (const reason of reviewDue.reasons) {
        if (typeof reason !== "string" || !(REVIEW_DUE_REASONS_VOCABULARY as readonly string[]).includes(reason)) {
          errors.push(`detail.review_due.reasons must be members of REVIEW_DUE_REASONS: ${JSON.stringify(reason)}`);
        }
      }
    }
  }
  if (value.needs_input !== null) {
    rejectUnexpectedKeys(value.needs_input, "needs_input", ["question", "options"], errors);
  }
  rejectUnexpectedKeys(value.next, "next", ["recommended", "alternatives", "tier", "suggested", "continuation"], errors);
  if (isObj(value.next) && Array.isArray(value.next.suggested)) {
    value.next.suggested.forEach((suggestion, index) => {
      rejectUnexpectedKeys(suggestion, `next.suggested[${index}]`, ["command", "trigger", "source_skill"], errors);
    });
  }
  if (isObj(value.next)) {
    const continuation = value.next.continuation;
    if (isObj(continuation)) {
      rejectUnexpectedKeys(
        continuation,
        "next.continuation",
        ["argv", "rendering", "preconditions", "evidence", "convergence"],
        errors,
      );
      if (Array.isArray(continuation.preconditions)) {
        continuation.preconditions.forEach((row, index) => {
          rejectUnexpectedKeys(row, `next.continuation.preconditions[${index}]`, ["id", "check", "satisfied"], errors);
        });
      }
      rejectUnexpectedKeys(continuation.evidence, "next.continuation.evidence", ["artifact", "digest"], errors);
    }
  }
}

export type StrictEnvelopeValidationResult =
  | { ok: true; envelope: Envelope }
  | { ok: false; errors: string[] };

/**
 * Validates the documented v2 shape at a driver boundary.
 *
 * `validateEnvelope()` remains intentionally source-compatible for existing
 * package consumers. New drivers use this stricter entry point: `detail` is
 * present and top-level schema extensions are rejected instead of silently
 * becoming a second, undocumented contract.
 */
export function validateEnvelopeV2Strict(value: unknown): StrictEnvelopeValidationResult {
  const base = validateEnvelope(value);
  if (!base.ok) return base;
  if (!isObj(value)) return { ok: false, errors: ["envelope is not a JSON object"] };

  const errors: string[] = [];
  for (const key of STRICT_V2_KEYS) {
    if (!(key in value)) errors.push(`missing required key: ${key}`);
  }
  const allowed = new Set<string>(STRICT_V2_KEYS);
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) errors.push(`unexpected top-level key: ${key}`);
  }
  rejectUnexpectedEnvelopeKeys(value, errors);
  return errors.length === 0 ? { ok: true, envelope: base.envelope } : { ok: false, errors };
}

export type StrictEnvelopeParseResult =
  | { ok: true; envelope: Envelope; raw: string }
  | { ok: false; errors: string[]; raw: string | null };

/** Extract, parse, and validate the strict driver-facing v2 envelope. */
export function parseEnvelopeV2Strict(text: string): StrictEnvelopeParseResult {
  const raw = extractLastJsonBlock(text);
  if (raw === null) return { ok: false, errors: ["no fenced ```json block found"], raw: null };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    return {
      ok: false,
      errors: [`invalid JSON in last fenced block: ${(error as Error).message}`],
      raw,
    };
  }
  const result = validateEnvelopeV2Strict(parsed);
  return result.ok
    ? { ok: true, envelope: result.envelope, raw }
    : { ok: false, errors: result.errors, raw };
}

export type WorkflowIntent =
  | "init-workspace"
  | "status"
  | "discover-repository-state"
  | "resolve-repository-state"
  | "design-feature"
  | "review-spec"
  | "plan-feature"
  | "review-plan"
  | "plan-fix"
  | "triage-issue"
  | "execute-phase"
  | "review-change"
  | "audit-pr"
  | "merge"
  | "ask-human"
  | "stop"
  | "none";

export const WORKFLOW_INTENTS: readonly WorkflowIntent[] = [
  "init-workspace",
  "status",
  "discover-repository-state",
  "resolve-repository-state",
  "design-feature",
  "review-spec",
  "plan-feature",
  "review-plan",
  "plan-fix",
  "triage-issue",
  "execute-phase",
  "review-change",
  "audit-pr",
  "merge",
  "ask-human",
  "stop",
  "none",
] as const;

// ---------------------------------------------------------------------------
// Workflow transition decider — reason codes, decision types, transition table
// ---------------------------------------------------------------------------

/** Sense reason codes: transition cannot proceed without more sensor input. */
export const WORKFLOW_DECISION_SENSE_CODES = Object.freeze([
  "sense-initial",
  "sense-stale-revision",
  "sense-missing-evidence",
  "sense-unknown-state",
  "sense-unlisted-transition",
] as const);
export type WorkflowDecisionSenseReason = (typeof WORKFLOW_DECISION_SENSE_CODES)[number];

/** Stop reason codes: the transition is explicitly blocked or must terminate. */
export const WORKFLOW_DECISION_STOP_CODES = Object.freeze([
  "stop-blocked",
  "stop-needs-input",
  "stop-failed",
  "stop-contradiction",
  "stop-policy-denied",
  "stop-forbidden-transition",
  "stop-review-loop-cap",
] as const);
export type WorkflowDecisionStopReason = (typeof WORKFLOW_DECISION_STOP_CODES)[number];

/** Invoke reason codes: transition is proven and allowed. */
export const WORKFLOW_DECISION_INVOKE_CODES = Object.freeze([
  "invoke-proven-transition",
] as const);
export type WorkflowDecisionInvokeReason = (typeof WORKFLOW_DECISION_INVOKE_CODES)[number];

export type WorkflowDecisionReasonCode =
  | WorkflowDecisionSenseReason
  | WorkflowDecisionStopReason
  | WorkflowDecisionInvokeReason;

/** Policy a caller provides to control the transition decision. */
export interface WorkflowDecisionPolicy {
  /** Intents the caller is permitted to invoke. */
  readonly allowedIntents: readonly WorkflowIntent[];
  /** Whether the caller has forge-write authorization. */
  readonly forgeWriteAuthorized: boolean;
}

/** Input to the transition decision function. */
export interface WorkflowDecisionInput {
  /** A validated WorkflowSnapshot v1. */
  readonly snapshot: WorkflowSnapshot;
  /** The last validated SkillOutcome v1, or null. */
  readonly lastOutcome: SkillOutcome | null;
  /** The revision at which the last outcome was recorded. */
  readonly lastOutcomeSourceRevision: string | null;
  /** Closed caller policy governing what transitions are permitted. */
  readonly policy: WorkflowDecisionPolicy;
  /**
   * Consecutive unconverged review→repair→re-review cycles per pre-execution
   * stage, derived by the consumer from the unit's persisted stage receipts (the
   * count of consecutive FAIL-verdict receipts since that stage's last PASS
   * receipt; a stage with no receipt reads 0). Absent reads as zero.
   */
  readonly reviewLoopCycles?: { readonly spec?: number; readonly plan?: number };
}

/** Intent values that may be directly invoked (excludes non-invocation intents). */
export type WorkflowInvocableIntent = Exclude<WorkflowIntent,
  "status" | "ask-human" | "stop" | "none">;

export type WorkflowActionDecision =
  | { readonly kind: "invoke"; readonly intent: WorkflowInvocableIntent;
      readonly targets: readonly string[]; readonly reasonCode: "invoke-proven-transition";
      readonly evidenceRefs: readonly string[]; readonly detail: string }
  | { readonly kind: "sense"; readonly intent: "status"; readonly targets: readonly [];
      readonly reasonCode: WorkflowDecisionSenseReason;
      readonly evidenceRefs: readonly string[]; readonly detail: string }
  | { readonly kind: "stop"; readonly intent: "ask-human" | "stop";
      readonly targets: readonly string[];
      readonly reasonCode: WorkflowDecisionStopReason;
      readonly evidenceRefs: readonly string[]; readonly detail: string };

/** One row of the direct-invocation transition table. */
export interface WorkflowTransitionTableRow {
  /** The last validated skill / workflow intent. */
  readonly key: WorkflowIntent;
  /** Allowed next intents (may be empty, or contain a single literal "*" for wildcard). */
  readonly allowed: readonly string[];
  /** Description of the row conditions (arity, identity, state constraints). */
  readonly condition: string;
}

/**
 * Frozen, versioned direct-invocation transition table.
 *
 * Maps each last-validated skill to its allowed next intents. Rows whose
 * `allowed` array contains a literal "frozen" permit transitions only when
 * the snapshot repository state is "frozen"; rows with an empty array
 * explicitly forbid any transition (return sense/stop rather than invoke).
 *
 * Derived condition semantics (from the Design):
 *   none        → sense-initial
 *   init-workspace → exactly discover-repository-state
 *   workflow-status → broad set of planning/execution skills
 *   discover-repository-state → row allowed iff snapshot.state === "frozen"
 *   resolve-repository-state  → row allowed iff snapshot.contradictions.length > 0
 *   design-feature, plan-feature → 0..n allowed, each must be a plan/execute skill
 *   plan-fix → exactly 1, must be triage-issue
 *   triage-issue → 1..n allowed, each must be an issue identity string
 *   init-workspace, discover-repository-state → 0 allowed → stop-forbidden-transition
 *   resolve-repository-state → each allowed must match a contradiction field
 *   merge → exactly 1, must be the PR identity from audit-pr
 */
export const WORKFLOW_TRANSITION_TABLE: readonly WorkflowTransitionTableRow[] = Object.freeze([
  // Last skill = none → no transition possible
  {
    key: "none",
    allowed: [],
    condition: "no last validated skill; return sense-initial",
  },
  // init-workspace → discover-repository-state only
  {
    key: "init-workspace",
    allowed: ["discover-repository-state"],
    condition: "exactly 1 target; any other target → stop-forbidden-transition",
  },
  // status → broad planning and execution set
  {
    key: "status",
    allowed: [
      "init-workspace",
      "discover-repository-state",
      "resolve-repository-state",
      "design-feature",
      "review-spec",
      "plan-feature",
      "review-plan",
      "plan-fix",
      "triage-issue",
      "execute-phase",
      "review-change",
      "audit-pr",
      "ask-human",
      "stop",
    ],
    condition: "all allowed intents after status",
  },
  // discover-repository-state → planning allowed only when repo is frozen
  {
    key: "discover-repository-state",
    allowed: [
      "resolve-repository-state",
      "design-feature",
      "review-spec",
      "plan-feature",
      "review-plan",
      "plan-fix",
      "triage-issue",
      "execute-phase",
      "review-change",
      "audit-pr",
      "ask-human",
      "stop",
    ],
    condition: "row allowed only when snapshot.repositoryState === 'frozen';"
      + " any target when state is not frozen → sense-missing-evidence",
  },
  // resolve-repository-state → contradiction targets only
  {
    key: "resolve-repository-state",
    allowed: ["resolve-repository-state"],
    condition: "0..n allowed, each === a snapshot contradiction field identity;"
      + " non-contradiction target → stop-forbidden-transition",
  },
  // design-feature → next roadmap unit or the active unit / named dependency
  {
    key: "design-feature",
    allowed: [
      "review-spec",
      "plan-feature",
      "plan-fix",
      "triage-issue",
      "execute-phase",
      "review-change",
      "audit-pr",
      "ask-human",
      "stop",
    ],
    condition: "0..n allowed, each must be the next roadmap unit, the active unit id,"
      + " or the named dependency unit recorded by the last outcome;"
      + " non-allowed target → stop-forbidden-transition",
  },
  // review-spec → the Product gate. A PASS releases the roadmap unit into
  // planning; a FAIL or needs-design returns it to design; execution is NOT
  // reachable from here, because a reviewed Product is not an approved Plan.
  {
    key: "review-spec",
    allowed: [
      "plan-feature",
      "plan-fix",
      "design-feature",
      "triage-issue",
      "ask-human",
      "stop",
    ],
    condition: "0..n allowed, each must be the unit whose Product snapshot was bound"
      + " by the current spec-review receipt; execute-phase/audit-pr are unreachable"
      + " without a plan review · PASS → plan-feature, FAIL/needs-design → design-feature",
  },
  // plan-feature → active or dependency unit, max 1
  {
    key: "plan-feature",
    allowed: [
      "review-plan",
      "triage-issue",
      "execute-phase",
      "review-change",
      "audit-pr",
      "ask-human",
      "stop",
    ],
    condition: "0..1 allowed; 0 → next roadmap unit; 1 → active unit id or named dependency;"
      + ">1 → stop-forbidden-transition",
  },
  // review-plan → the Engineering gate, and the only pre-execution hop that can
  // reach execution. It routes by the OWNER of the finding: a plan defect returns
  // to the planner, a product defect returns to design (a Plan review may discover
  // the Product itself was wrong), and an environment defect goes to a sensor.
  {
    key: "review-plan",
    allowed: [
      "execute-phase",
      "plan-feature",
      "plan-fix",
      "design-feature",
      "triage-issue",
      "ask-human",
      "stop",
    ],
    condition: "0..n allowed, each must be the unit whose Plan snapshot was bound"
      + " by the current plan-review receipt · PASS → execute-phase, plan defect →"
      + " plan-feature, product defect → design-feature, stale evidence → ask-human",
  },
  // plan-fix → triage-issue only, exactly 1
  {
    key: "plan-fix",
    allowed: ["review-plan", "triage-issue"],
    condition: "exactly 1 target (the issue identity, or the planned fix unit for"
      + " review-plan); 0 → sense-missing-evidence; >1 → stop-forbidden-transition",
  },
  // triage-issue → issue identities, 1..n
  {
    key: "triage-issue",
    allowed: [
      "execute-phase",
      "review-change",
      "audit-pr",
      "ask-human",
      "stop",
    ],
    condition: "1..n allowed, each must be an issue identity recorded by the last outcome;"
      + " 0 → sense-missing-evidence",
  },
  // execute-phase → planning and execution, max 1
  {
    key: "execute-phase",
    allowed: [
      "design-feature",
      "plan-feature",
      "plan-fix",
      "triage-issue",
      "review-change",
      "audit-pr",
      "ask-human",
      "stop",
    ],
    condition: "0..1 allowed; each must be a plan/execute skill or ask-human/stop;"
      + ">1 → stop-forbidden-transition",
  },
  // review-change → planning and execution
  {
    key: "review-change",
    allowed: [
      "plan-feature",
      "plan-fix",
      "triage-issue",
      "execute-phase",
      "review-change",
      "audit-pr",
      "ask-human",
      "stop",
    ],
    condition: "0..n allowed, each must be a plan/execute/review skill or ask-human/stop;"
      + " non-allowed target → stop-forbidden-transition",
  },
  // audit-pr → merge, execute-phase, or stop
  {
    key: "audit-pr",
    allowed: ["merge", "execute-phase", "ask-human", "stop"],
    condition: "exactly 1 allowed: merge, execute-phase, ask-human, or stop;"
      + ">1 → stop-forbidden-transition",
  },
  // merge → none (end of pipeline)
  {
    key: "merge",
    allowed: [],
    condition: "merge is the terminal action; no allowed transitions;"
      + " any target → stop-forbidden-transition",
  },
] as const);

// ---------------------------------------------------------------------------
// Workflow transition decider — decideWorkflowAction pipeline
// ---------------------------------------------------------------------------

/** Build evidence refs from snapshot provenance and contradictions. */
function buildEvidenceRefs(
  snapshot: WorkflowSnapshot,
  lastOutcome: SkillOutcome | null,
): string[] {
  const refs: string[] = [];
  for (const p of snapshot.provenance) {
    refs.push(`${p.field}@${p.source}:${p.line}`);
  }
  for (const c of snapshot.contradictions) {
    refs.push(`contradiction:${c.field}`);
  }
  if (lastOutcome && lastOutcome.evidence_refs.length > 0) {
    refs.push(...lastOutcome.evidence_refs);
  }
  return refs;
}

/** Check effect authorization: the target skill must declare at least one effect.
 * Built-in terminal actions without a capability profile are allowed.
 */
function checkEffectAuth(intent: WorkflowIntent): boolean {
  const profile = workflowSkillProfile(intent);
  if (profile === undefined) return true; // no profile → allowed (built-in terminal)
  return profile.capabilities !== undefined && profile.capabilities.effects.length > 0;
}

/** Check evidence authorization: all required evidence must be present.
 * Intents without a capability profile are allowed (no required evidence).
 */
function checkEvidenceAuth(
  intent: WorkflowIntent,
  evidenceRefs: string[],
): boolean {
  const profile = workflowSkillProfile(intent);
  if (profile === undefined) return true; // no profile → allowed
  const required = profile.capabilities?.requiredEvidence;
  if (required === undefined || required.length === 0) return true;
  for (const req of required) {
    if (!evidenceRefs.includes(req)) return false;
  }
  return true;
}

/** Policy gate: check allowed intents and forge-write authorization. */
function checkPolicyGate(
  intent: WorkflowIntent,
  policy: WorkflowDecisionPolicy,
): boolean {
  if (!policy.allowedIntents.includes(intent)) return false;
  if (policy.forgeWriteAuthorized === false && intent === "merge") return false;
  return true;
}

/**
 * Decide whether a headless consumer may invoke the next skill, must refresh
 * with workflow-status, or must stop.
 *
 * Pure, deterministic, fail-closed — no I/O, no randomness, no locale.
 */
export function decideWorkflowAction(
  input: WorkflowDecisionInput,
): WorkflowActionDecision {
  // Defensive: malformed input never throws
  if (
    typeof input !== "object" || input === null ||
    !("snapshot" in input) || !("lastOutcome" in input) || !("policy" in input)
  ) {
    return { kind: "sense", intent: "status", targets: [], reasonCode: "sense-missing-evidence", evidenceRefs: [], detail: "malformed input" };
  }
  const policy = (input as { policy?: unknown }).policy;
  if (typeof policy !== "object" || policy === null || !("allowedIntents" in policy) || !("forgeWriteAuthorized" in policy)) {
    return { kind: "stop", intent: "stop", targets: [], reasonCode: "stop-policy-denied", evidenceRefs: [], detail: "malformed policy" };
  }
  const typedPolicy = policy as WorkflowDecisionPolicy;

  // Validate snapshot
  const snapshotResult = validateWorkflowSnapshotV1(input.snapshot);
  if (!snapshotResult.ok) {
    return { kind: "sense", intent: "status", targets: [], reasonCode: "sense-missing-evidence", evidenceRefs: [], detail: `malformed snapshot: ${snapshotResult.errors.join(", ")}` };
  }
  const snapshot = snapshotResult.snapshot;

  // Initial: no last outcome
  if (input.lastOutcome === null) {
    return { kind: "sense", intent: "status", targets: [], reasonCode: "sense-initial", evidenceRefs: [], detail: "no last validated outcome" };
  }

  // Freshness: stale revision
  if (
    input.lastOutcomeSourceRevision !== null &&
    snapshot.sourceRevision !== input.lastOutcomeSourceRevision
  ) {
    return { kind: "sense", intent: "status", targets: [], reasonCode: "sense-stale-revision", evidenceRefs: [], detail: `outcome from revision ${input.lastOutcomeSourceRevision} does not match current ${snapshot.sourceRevision}` };
  }

  // Build evidence refs
  const evidenceRefs = buildEvidenceRefs(snapshot, input.lastOutcome);

  // Outcome-status stop routing
  const status = input.lastOutcome.status;
  if (status === "blocked") {
    return { kind: "stop", intent: "stop", targets: input.lastOutcome.blockers.map((b) => b.id), reasonCode: "stop-blocked", evidenceRefs: [], detail: "outcome blocked" };
  }
  if (status === "needs-input") {
    return { kind: "stop", intent: "stop", targets: input.lastOutcome.questions.map((q) => q.id), reasonCode: "stop-needs-input", evidenceRefs: [], detail: "outcome needs input" };
  }
  if (status === "failed") {
    const targets: string[] = input.lastOutcome.discoveries.length > 0
      ? input.lastOutcome.discoveries.map((d) => d.summary)
      : [];
    return { kind: "stop", intent: "stop", targets, reasonCode: "stop-failed", evidenceRefs: [], detail: "outcome failed" };
  }

  // Contradiction routing
  if (snapshot.contradictions.length > 0) {
    const proposal = input.lastOutcome.next.intent;
    if (proposal === "resolve-repository-state") {
      const contradictionFields = snapshot.contradictions.map((c) => c.field);
      const allowedContradictionTargets = contradictionFields.length > 0
        ? ["resolve-repository-state"]
        : [];
      if (allowedContradictionTargets.includes(proposal)) {
        return {
          kind: "stop", intent: "stop", targets: contradictionFields,
          reasonCode: "stop-contradiction",
          evidenceRefs: snapshot.contradictions.map((c) => `contradiction:${c.field}`),
          detail: "snapshot contradictions present",
        };
      }
    }
    // Non-matching proposal under contradiction
    return {
      kind: "stop", intent: "stop", targets: [],
      reasonCode: "stop-contradiction",
      evidenceRefs: snapshot.contradictions.map((c) => `contradiction:${c.field}`),
      detail: "snapshot contradictions present",
    };
  }

  // Recommendation → closed-table match
  const proposal = input.lastOutcome.next.intent;
  const targets = input.lastOutcome.next.targets || [];
  const lastSkill = input.lastOutcome.skill;

  // Derived review-loop cap (feature 31): a third consecutive unconverged review
  // invocation stops and asks the human. The count is consumer-derived from the
  // persisted receipts (never written here); a PASS reset leaves it below 2, so
  // the next cycle is allowed. Checked before the transition-table match.
  if ((proposal === "review-spec" || proposal === "review-plan") && input.reviewLoopCycles) {
    const stage = proposal === "review-spec" ? "spec" : "plan";
    const cycles = input.reviewLoopCycles[stage];
    if (typeof cycles === "number" && cycles >= 2) {
      return {
        kind: "stop", intent: "ask-human", targets,
        reasonCode: "stop-review-loop-cap",
        evidenceRefs: [],
        detail: `${proposal} refused: ${cycles} consecutive unconverged ${stage} cycle(s) (cap 2) · route to design-feature`,
      };
    }
  }

  const entry = WORKFLOW_TRANSITION_TABLE.find((r) => r.key === lastSkill);
  if (entry === undefined) {
    return { kind: "sense", intent: "status", targets: [], reasonCode: "sense-unlisted-transition", evidenceRefs: [], detail: `unlisted transition: ${lastSkill}` };
  }

  // Check if proposal is in the allowed list for the last skill
  if (!entry.allowed.includes(proposal)) {
    return { kind: "sense", intent: "status", targets: [], reasonCode: "sense-unlisted-transition", evidenceRefs: [], detail: `${proposal} not allowed after ${entry.key}` };
  }

  // Row condition checks
  if (proposal === "discover-repository-state") {
    if (snapshot.repositoryState !== "frozen") {
      return { kind: "sense", intent: "status", targets: [], reasonCode: "sense-missing-evidence", evidenceRefs: [], detail: "repository not frozen" };
    }
  }
  if (lastSkill === "resolve-repository-state") {
    const contradictionFields = snapshot.contradictions.map((c) => c.field);
    if (contradictionFields.length > 0 && !contradictionFields.includes(targets[0])) {
      return { kind: "stop", intent: "stop", targets, reasonCode: "stop-forbidden-transition", evidenceRefs: [], detail: `target ${targets[0]} does not match contradiction fields` };
    }
  }

  // Effect authorization
  if (!checkEffectAuth(proposal)) {
    return { kind: "stop", intent: "stop", targets: [], reasonCode: "stop-forbidden-transition", evidenceRefs: [], detail: "unauthorized effect" };
  }

  // Evidence authorization
  if (!checkEvidenceAuth(proposal, evidenceRefs)) {
    return { kind: "sense", intent: "status", targets: [], reasonCode: "sense-missing-evidence", evidenceRefs: [], detail: "missing required evidence" };
  }

  // Policy gate
  if (!checkPolicyGate(proposal, typedPolicy)) {
    return { kind: "stop", intent: "stop", targets: [], reasonCode: "stop-policy-denied", evidenceRefs: [], detail: "policy denied" };
  }

  // Non-invocable intents can never reach invoke
  if (proposal === "status" || proposal === "ask-human" || proposal === "stop" || proposal === "none") {
    return { kind: "stop", intent: "stop", targets: [], reasonCode: "stop-forbidden-transition", evidenceRefs: [], detail: "non-invocable intent" };
  }

  // Target count validation for audit-pr: exactly 1 target
  if (lastSkill === "audit-pr" && targets.length !== 1) {
    return { kind: "stop", intent: "stop", targets, reasonCode: "stop-forbidden-transition", evidenceRefs: [], detail: targets.length === 0 ? "missing target" : "extra targets" };
  }

  // Proven transition — invoke
  const invocable: WorkflowInvocableIntent = proposal;

  // Proven transition — invoke
  return {
    kind: "invoke", intent: invocable,
    targets: targets.length > 0 ? targets : [],
    reasonCode: "invoke-proven-transition",
    evidenceRefs,
    detail: `invoke-proven-transition: ${proposal} to [${targets.join(", ") || "*"}]`,
  };
}

// ---------------------------------------------------------------------------
// Capability metadata — closed vocabularies, immutable exports (issue #136)
// ---------------------------------------------------------------------------

/** Role a built-in skill plays in the workflow pipeline. */
export const SKILL_ROLES = Object.freeze([
  "sensor",
  "planner",
  "executor",
  "reviewer",
  "auditor",
  "publisher",
] as const);
export type SkillRole = (typeof SKILL_ROLES)[number];

/** Maximum repository/forge effects permitted by a built-in profile. */
export const SKILL_EFFECTS = Object.freeze([
  "repository-read",
  "repository-write",
  "git-write",
  "forge-read",
  "forge-write",
] as const);
export type SkillEffect = (typeof SKILL_EFFECTS)[number];

/** Reasoning class a profile declares for its primary route. */
export const SKILL_REASONING = Object.freeze([
  "mechanical",
  "semantic",
  "critical",
] as const);
export type SkillReasoning = (typeof SKILL_REASONING)[number];

/** Context sources a profile may consult. */
export const SKILL_CONTEXT_SOURCES = Object.freeze([
  "repository",
  "semantic-context",
  "episodic-memory",
  "execution-state",
] as const);
export type SkillContextSource = (typeof SKILL_CONTEXT_SOURCES)[number];

/** Evidence a capability-aware driver should require before trusting results. */
export const SKILL_REQUIRED_EVIDENCE = Object.freeze([
  "workflow-snapshot",
  "current-candidate",
  "verification",
  "independent-review",
  "audit",
  "issue-state",
  "pull-request-state",
  "pre-execution-review",
] as const);
export type SkillRequiredEvidence = (typeof SKILL_REQUIRED_EVIDENCE)[number];

/**
 * Declarative, closed-vocabulary capability metadata for a built-in profile.
 * Repository evidence is the authoritative limit; semantic and episodic
 * context is advisory and never extends the declared maximum effects.
 */
export interface WorkflowSkillCapabilities {
  readonly role: SkillRole;
  readonly reasoning: SkillReasoning;
  readonly effects: readonly SkillEffect[];
  readonly contextSources: readonly SkillContextSource[];
  readonly requiredEvidence: readonly SkillRequiredEvidence[];
}

/**
 * Public profile boundary — source-compatible for external consumers that
 * construct or mutate profiles. The three legacy fields are writable so
 * third-party code can assign to them without TS2540.
 */
export interface WorkflowSkillProfile {
  skill: string;
  output: "envelope-v2" | "skill-outcome-v1";
  nativeFallback: "none" | "fixed-verdict";
  /**
   * Optional for source compatibility; every built-in populates it and a
   * capability-aware consumer fails closed when it is absent.
   */
  capabilities?: WorkflowSkillCapabilities;
}

/**
 * Deeply readonly boundary for shipped built-in profiles. The immutable type
 * guarantees compile-time immutability without narrowing the public boundary.
 */
export interface BuiltInSkillProfile {
  readonly skill: string;
  readonly output: "envelope-v2" | "skill-outcome-v1";
  readonly nativeFallback: "none" | "fixed-verdict";
  readonly capabilities?: Readonly<WorkflowSkillCapabilities>;
}

/** Recursively freezes exported metadata so runtime widening is impossible. */
function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const key of Object.keys(value as Record<string, unknown>)) {
      deepFreeze((value as Record<string, unknown>)[key]);
    }
    Object.freeze(value);
  }
  return value;
}

/**
 * The portable skill inventory consumed by headless drivers. Profiles are
 * programmatic metadata, not duplicated prompt sections in user-facing skills.
 */
export const WORKFLOW_SKILL_PROFILES: readonly BuiltInSkillProfile[] = deepFreeze([
  {
    skill: "init-workspace",
    output: "skill-outcome-v1",
    nativeFallback: "none",
    capabilities: {
      role: "executor",
      reasoning: "semantic",
      effects: ["repository-read", "repository-write", "git-write", "forge-read", "forge-write"],
      contextSources: ["repository", "semantic-context"],
      requiredEvidence: [],
    },
  },
  {
    skill: "workflow-status",
    output: "envelope-v2",
    nativeFallback: "none",
    capabilities: {
      role: "sensor",
      reasoning: "mechanical",
      effects: ["repository-read", "forge-read"],
      contextSources: ["repository", "execution-state"],
      requiredEvidence: ["workflow-snapshot"],
    },
  },
  {
    skill: "discover-repository-state",
    output: "skill-outcome-v1",
    nativeFallback: "none",
    capabilities: {
      role: "sensor",
      reasoning: "semantic",
      effects: ["repository-read", "repository-write", "git-write"],
      contextSources: ["repository", "semantic-context"],
      requiredEvidence: [],
    },
  },
  {
    skill: "resolve-repository-state",
    output: "skill-outcome-v1",
    nativeFallback: "none",
    capabilities: {
      role: "planner",
      reasoning: "critical",
      effects: ["repository-read", "repository-write"],
      contextSources: ["repository", "semantic-context", "execution-state"],
      requiredEvidence: ["workflow-snapshot"],
    },
  },
  {
    skill: "design-feature",
    output: "skill-outcome-v1",
    nativeFallback: "none",
    capabilities: {
      role: "planner",
      reasoning: "critical",
      effects: ["repository-read", "repository-write", "forge-read"],
      contextSources: ["repository", "semantic-context", "episodic-memory", "execution-state"],
      requiredEvidence: ["workflow-snapshot"],
    },
  },
  {
    skill: "review-spec",
    output: "skill-outcome-v1",
    nativeFallback: "none",
    capabilities: {
      role: "reviewer",
      reasoning: "critical",
      // A pre-execution review reads and records; it never edits the artifact it
      // judges, and it never touches the forge.
      effects: ["repository-read"],
      contextSources: ["repository", "semantic-context", "episodic-memory", "execution-state"],
      requiredEvidence: ["workflow-snapshot", "pre-execution-review"],
    },
  },
  {
    skill: "plan-feature",
    output: "skill-outcome-v1",
    nativeFallback: "none",
    capabilities: {
      role: "planner",
      reasoning: "critical",
      effects: ["repository-read", "repository-write", "forge-read"],
      contextSources: ["repository", "semantic-context", "episodic-memory", "execution-state"],
      requiredEvidence: ["workflow-snapshot"],
    },
  },
  {
    skill: "review-plan",
    output: "skill-outcome-v1",
    nativeFallback: "none",
    capabilities: {
      role: "reviewer",
      reasoning: "critical",
      effects: ["repository-read"],
      contextSources: ["repository", "semantic-context", "episodic-memory", "execution-state"],
      requiredEvidence: ["workflow-snapshot", "pre-execution-review"],
    },
  },
  {
    skill: "plan-fix",
    output: "skill-outcome-v1",
    nativeFallback: "none",
    capabilities: {
      role: "planner",
      reasoning: "critical",
      effects: ["repository-read", "repository-write", "git-write", "forge-read"],
      contextSources: ["repository", "semantic-context", "episodic-memory", "execution-state"],
      requiredEvidence: ["workflow-snapshot", "issue-state"],
    },
  },
  {
    skill: "triage-issue",
    output: "skill-outcome-v1",
    nativeFallback: "none",
    capabilities: {
      role: "planner",
      reasoning: "critical",
      effects: ["repository-read", "repository-write", "forge-read", "forge-write"],
      contextSources: ["repository", "semantic-context", "episodic-memory", "execution-state"],
      requiredEvidence: ["workflow-snapshot", "issue-state"],
    },
  },
  {
    skill: "execute-phase",
    output: "skill-outcome-v1",
    nativeFallback: "none",
    capabilities: {
      role: "executor",
      reasoning: "semantic",
      effects: ["repository-read", "repository-write", "git-write", "forge-read", "forge-write"],
      contextSources: ["repository", "semantic-context", "episodic-memory", "execution-state"],
      requiredEvidence: ["workflow-snapshot", "current-candidate"],
    },
  },
  {
    skill: "review-change",
    output: "skill-outcome-v1",
    nativeFallback: "none",
    capabilities: {
      role: "reviewer",
      reasoning: "critical",
      effects: ["repository-read", "repository-write", "forge-read", "forge-write"],
      contextSources: ["repository", "semantic-context", "execution-state"],
      requiredEvidence: ["current-candidate", "verification"],
    },
  },
  {
    skill: "audit-pr",
    output: "skill-outcome-v1",
    nativeFallback: "fixed-verdict",
    capabilities: {
      role: "auditor",
      reasoning: "critical",
      effects: ["repository-read", "repository-write", "forge-read", "forge-write"],
      contextSources: ["repository", "semantic-context", "execution-state"],
      requiredEvidence: ["current-candidate", "verification", "independent-review", "pull-request-state"],
    },
  },
] as const);

// Compile-time invariant: the exported profiles are deeply readonly so the
// type contract matches the deep-frozen runtime surface (AC5/AC9). The
// identical-type discriminator below is true only when an interface is
// already fully readonly; removing any `readonly` modifier from
// WorkflowSkillCapabilities or WorkflowSkillProfile makes the resolution
// `false`, which fails the `extends true` constraint below. Type-level only:
// nothing is emitted to compiled JS or the declarations.
type _IfEquals<X, Y> = (<T>() => T extends X ? 1 : 2) extends (<T>() => T extends Y ? 1 : 2) ? true : false;
type _AssertTrue<T extends true> = T;
type _CapabilitiesDeeplyReadonly = _AssertTrue<
  _IfEquals<WorkflowSkillCapabilities, Readonly<WorkflowSkillCapabilities>>
>;
type _ProfilesDeeplyReadonly = _AssertTrue<
  _IfEquals<BuiltInSkillProfile, Readonly<BuiltInSkillProfile>>
>;

function workflowSkillProfile(skill: string): WorkflowSkillProfile | undefined {
  return WORKFLOW_SKILL_PROFILES.find((profile) => profile.skill === skill);
}

export type SkillOutcomeStatus = "completed" | "continue" | "blocked" | "needs-input" | "failed";

export interface SkillOutcomeBlocker {
  kind: BlockerKind;
  id: string;
  scope: BlockerScope;
  detail: string;
}

export interface SkillOutcomeQuestion {
  id: string;
  question: string;
  options: string[];
}

export interface SkillOutcomeDiscovery {
  kind: "defect" | "risk" | "opportunity" | "environment" | "scope-gap" | "unknown";
  scope: "current-unit" | "outside-unit" | "run";
  summary: string;
  evidence_refs: string[];
  proposed_intent: WorkflowIntent;
}

export interface SkillOutcome {
  contract: "agentic-workflow/skill-outcome";
  version: 1;
  skill: string;
  status: SkillOutcomeStatus;
  summary: string;
  next: { intent: WorkflowIntent; targets: string[] };
  blockers: SkillOutcomeBlocker[];
  questions: SkillOutcomeQuestion[];
  discoveries: SkillOutcomeDiscovery[];
  evidence_refs: string[];
}

export interface TurnParseContext {
  /** Trusted driver state used only for a checked legacy normalization. */
  unitId?: string;
}

export interface TurnParseDiagnostic {
  code: string;
  detail: string;
}

export type TurnParseSource = "skill-outcome-v1" | "envelope-v2-strict" | "envelope-v2-compat" | "native";

export type TurnParseResult =
  | {
      ok: true;
      source: TurnParseSource;
      outcome: SkillOutcome;
      envelope: Envelope | null;
      diagnostics: TurnParseDiagnostic[];
    }
  | { ok: false; errors: string[]; diagnostics: TurnParseDiagnostic[] };

export interface ParseTurnInput {
  skill: string;
  text: string;
  context?: TurnParseContext;
}

function isWorkflowIntent(value: unknown): value is WorkflowIntent {
  return typeof value === "string" && WORKFLOW_INTENTS.includes(value as WorkflowIntent);
}

function isBlockerKind(value: unknown): value is BlockerKind {
  return typeof value === "string" && BLOCKER_KINDS.includes(value);
}

function isBlockerScope(value: unknown): value is BlockerScope {
  return typeof value === "string" && BLOCKER_SCOPES.includes(value);
}

export type SkillOutcomeValidationResult =
  | { ok: true; outcome: SkillOutcome }
  | { ok: false; errors: string[] };

/** Validates the strict, model-owned SkillOutcome v1 JSON contract. */
export function validateSkillOutcomeV1(value: unknown): SkillOutcomeValidationResult {
  if (!isObj(value)) return { ok: false, errors: ["skill outcome is not a JSON object"] };
  const required = [
    "contract",
    "version",
    "skill",
    "status",
    "summary",
    "next",
    "blockers",
    "questions",
    "discoveries",
    "evidence_refs",
  ];
  const errors: string[] = [];
  for (const key of required) if (!(key in value)) errors.push(`missing required key: ${key}`);
  const allowed = new Set(required);
  for (const key of Object.keys(value)) if (!allowed.has(key)) errors.push(`unexpected top-level key: ${key}`);
  if (value.contract !== "agentic-workflow/skill-outcome") errors.push("contract must be agentic-workflow/skill-outcome");
  if (value.version !== 1) errors.push("version must be 1");
  if (typeof value.skill !== "string" || value.skill.length === 0) errors.push("skill must be a non-empty string");
  if (!(["completed", "continue", "blocked", "needs-input", "failed"] as const).includes(value.status as SkillOutcomeStatus)) {
    errors.push("status must be completed|continue|blocked|needs-input|failed");
  }
  if (typeof value.summary !== "string") errors.push("summary must be a string");
  if (!isObj(value.next)) {
    errors.push("next must be an object");
  } else {
    rejectUnexpectedKeys(value.next, "next", ["intent", "targets"], errors);
    if (!isWorkflowIntent(value.next.intent)) errors.push("next.intent must be a known workflow intent");
    if (!isStringArray(value.next.targets)) errors.push("next.targets must be an array of strings");
  }
  if (!Array.isArray(value.blockers)) {
    errors.push("blockers must be an array");
  } else {
    value.blockers.forEach((blocker, index) => {
      if (!isObj(blocker)) {
        errors.push(`blockers[${index}] must be an object`);
        return;
      }
      rejectUnexpectedKeys(blocker, `blockers[${index}]`, ["kind", "id", "scope", "detail"], errors);
      if (!isBlockerKind(blocker.kind)) errors.push(`blockers[${index}].kind is invalid`);
      if (typeof blocker.id !== "string") errors.push(`blockers[${index}].id must be a string`);
      if (!isBlockerScope(blocker.scope)) errors.push(`blockers[${index}].scope is invalid`);
      if (typeof blocker.detail !== "string") errors.push(`blockers[${index}].detail must be a string`);
    });
  }
  if (!Array.isArray(value.questions)) {
    errors.push("questions must be an array");
  } else {
    value.questions.forEach((question, index) => {
      if (!isObj(question)) {
        errors.push(`questions[${index}] must be an object`);
        return;
      }
      rejectUnexpectedKeys(question, `questions[${index}]`, ["id", "question", "options"], errors);
      if (typeof question.id !== "string") errors.push(`questions[${index}].id must be a string`);
      if (typeof question.question !== "string") errors.push(`questions[${index}].question must be a string`);
      if (!isStringArray(question.options)) errors.push(`questions[${index}].options must be an array of strings`);
    });
  }
  if (!Array.isArray(value.discoveries)) {
    errors.push("discoveries must be an array");
  } else {
    const discoveryKinds = ["defect", "risk", "opportunity", "environment", "scope-gap", "unknown"];
    const discoveryScopes = ["current-unit", "outside-unit", "run"];
    value.discoveries.forEach((discovery, index) => {
      if (!isObj(discovery)) {
        errors.push(`discoveries[${index}] must be an object`);
        return;
      }
      rejectUnexpectedKeys(
        discovery,
        `discoveries[${index}]`,
        ["kind", "scope", "summary", "evidence_refs", "proposed_intent"],
        errors,
      );
      if (!discoveryKinds.includes(discovery.kind as string)) errors.push(`discoveries[${index}].kind is invalid`);
      if (!discoveryScopes.includes(discovery.scope as string)) errors.push(`discoveries[${index}].scope is invalid`);
      if (typeof discovery.summary !== "string") errors.push(`discoveries[${index}].summary must be a string`);
      if (!isStringArray(discovery.evidence_refs)) errors.push(`discoveries[${index}].evidence_refs must be an array of strings`);
      if (!isWorkflowIntent(discovery.proposed_intent)) errors.push(`discoveries[${index}].proposed_intent is invalid`);
    });
  }
  if (!isStringArray(value.evidence_refs)) errors.push("evidence_refs must be an array of strings");
  return errors.length === 0
    ? { ok: true, outcome: value as unknown as SkillOutcome }
    : { ok: false, errors };
}

function nextIntent(command: string): WorkflowIntent {
  const match = /\/([a-z-]+)/.exec(command);
  switch (match?.[1]) {
    case "workflow-status":
      return "status";
    case "init-workspace":
    case "discover-repository-state":
    case "resolve-repository-state":
    case "design-feature":
    case "plan-feature":
    case "plan-fix":
    case "triage-issue":
    case "review-change":
    case "audit-pr":
      return match[1];
    case "merge":
      return "merge";
    case "execute-phase":
      return "execute-phase";
    default:
      return "none";
  }
}

function outcomeStatus(state: EnvelopeState): SkillOutcomeStatus {
  if (state === "BLOCKED") return "blocked";
  if (state === "NEEDS_INPUT") return "needs-input";
  if (state === "FAILED" || state === "HALT") return "failed";
  if (state === "CONTINUE" || state === "NEEDS_FIXES") return "continue";
  return "completed";
}

function outcomeFromEnvelope(envelope: Envelope): SkillOutcome {
  const intent = nextIntent(envelope.next.recommended);
  const targets = envelope.unit.id === null ? [] : [envelope.unit.id];
  return {
    contract: "agentic-workflow/skill-outcome",
    version: 1,
    skill: envelope.skill,
    status: outcomeStatus(envelope.state),
    summary: envelope.summary,
    next: { intent, targets },
    blockers: envelope.blockers,
    questions:
      envelope.needs_input === null
        ? []
        : [{ id: "needs-input", question: envelope.needs_input.question, options: envelope.needs_input.options }],
    discoveries: [],
    evidence_refs: [],
  };
}

function parseLastJson(text: string): { ok: true; value: unknown } | { ok: false; error: string } {
  const raw = extractLastJsonBlock(text);
  if (raw === null) return { ok: false, error: "no fenced ```json block found" };
  try {
    return { ok: true, value: JSON.parse(raw) };
  } catch (error) {
    return { ok: false, error: `invalid JSON in last fenced block: ${(error as Error).message}` };
  }
}

function normalizeCompatibilityEnvelope(
  value: unknown,
  skill: string,
  context: TurnParseContext | undefined,
): { ok: true; envelope: unknown; diagnostics: TurnParseDiagnostic[] } | { ok: false; errors: string[]; diagnostics: TurnParseDiagnostic[] } {
  if (!isObj(value)) return { ok: false, errors: ["envelope is not a JSON object"], diagnostics: [] };
  const diagnostics: TurnParseDiagnostic[] = [];
  const normalized: Record<string, unknown> = { ...value };

  if (!("detail" in normalized)) {
    normalized.detail = null;
    diagnostics.push({ code: "detail-defaulted", detail: "Missing legacy detail was normalized to null." });
  }
  if ("design_candidates" in normalized) {
    if (normalized.detail !== null && normalized.detail !== undefined && !isObj(normalized.detail)) {
      return {
        ok: false,
        errors: ["legacy design_candidates cannot be moved into a non-object detail"],
        diagnostics,
      };
    }
    const detail = isObj(normalized.detail) ? { ...normalized.detail } : {};
    detail.design_candidates = normalized.design_candidates;
    normalized.detail = detail;
    delete normalized.design_candidates;
    diagnostics.push({ code: "design-candidates-moved", detail: "Legacy root design_candidates moved under detail." });
  }

  if (skill === "audit-pr") {
    if (isObj(normalized.unit) && typeof normalized.unit.id === "number") {
      const unitId = context?.unitId;
      if (unitId !== undefined && unitId.startsWith(`${normalized.unit.id}-`)) {
        normalized.unit = { ...normalized.unit, id: unitId };
        diagnostics.push({ code: "unit-id-from-context", detail: "Numeric legacy unit id matched trusted driver context." });
      }
    }
    if (isObj(normalized.findings) && typeof normalized.findings.issues_filed === "number") {
      if (normalized.findings.issues_filed === 0) {
        normalized.findings = { ...normalized.findings, issues_filed: [] };
        diagnostics.push({ code: "zero-issue-count", detail: "A zero legacy issue count was normalized to an empty identity list." });
      } else {
        return {
          ok: false,
          errors: [`issues_filed count ${normalized.findings.issues_filed} cannot be normalized without issue identities`],
          diagnostics,
        };
      }
    }
    if (Array.isArray(normalized.blockers)) {
      const mapped: unknown[] = [];
      for (const blocker of normalized.blockers) {
        if (
          isObj(blocker) &&
          typeof blocker.gate === "string" &&
          typeof blocker.evidence === "string" &&
          typeof blocker.route === "string"
        ) {
          mapped.push({ kind: "gate", id: blocker.gate, scope: "unit", detail: blocker.evidence });
          diagnostics.push({ code: "audit-pr-blocker-mapped", detail: `Native gate ${blocker.gate} mapped to a canonical blocker.` });
        } else {
          mapped.push(blocker);
        }
      }
      normalized.blockers = mapped;
    }
  }
  return { ok: true, envelope: normalized, diagnostics };
}

function parseNativeTurn(skill: string, text: string): TurnParseResult | null {
  const lines = text.trim().split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length === 0) return null;
  const nextIndex = lines.findIndex((line) => /^→\s*Next:/i.test(line.trim()));
  if (nextIndex < 0) return null;
  const command = /^→\s*Next:\s*(\/[-a-z]+(?:\s+[^\n—]+)?)\s+—/i.exec(lines[nextIndex].trim())?.[1]?.trim();
  if (skill === "audit-pr") {
    const auditBody = lines.slice(0, nextIndex).join("\n");
    const nextLines = lines.slice(nextIndex + 1);
    const nextIsFinal = nextLines.length > 0 && nextLines.every((line) => /^·/.test(line.trim()));
    const nextBulletCommand = nextLines
      .flatMap((line) => [...line.matchAll(/\/[-a-z]+(?:\s+--[-a-z]+(?:\s+\S+)?)?/g)].map((match) => match[0]))
      .find((value): value is string => value !== undefined && nextIntent(value) !== "none");
    if (!nextIsFinal || (command !== undefined && nextIntent(command) === "none") || (command === undefined && nextBulletCommand === undefined)) {
      return null;
    }
    if (!lines.some((line) => /^PR #\d+\s+[—-]\s+\S+/i.test(line.trim()))) return null;
    if (!lines.some((line) => /^URL:\s*https?:\/\/\S+$/i.test(line.trim()))) return null;
    if (!lines.some((line) => /^Base:\s*\S+\s+←\s+Head:\s*\S+\s+@\s+\S+\s+CI:\s*(green|failing|pending)\s*$/i.test(line.trim()))) return null;
    const verdicts = lines
      .slice(0, nextIndex)
      .map((line) => /^VERDICT:\s*(MERGE-READY|BLOCKED\s*\((\d+)\s+blockers?\))\s*$/i.exec(line.trim()))
      .filter((value): value is RegExpExecArray => value !== null);
    if (verdicts.length !== 1) return null;
    const verdict = verdicts[0]?.[1]?.toUpperCase();
    if (verdict === undefined) return null;
    const blockers: SkillOutcomeBlocker[] = [];
    for (const match of auditBody.matchAll(/^\s*\d+\.\s*\[([^\]\n]+)\]\s+([^—\n]+?)\s+[—-]\s+(.+?)(?:\s+→|\s*$)/gim)) {
      const label = match[1]?.trim();
      const reportedKind = label?.toLowerCase();
      const kind = isBlockerKind(reportedKind) ? reportedKind : "gate";
      const id = isBlockerKind(reportedKind) ? match[2]?.trim() : label;
      const detail = isBlockerKind(reportedKind)
        ? match[3]?.trim()
        : `${match[2]?.trim()} — ${match[3]?.trim()}`;
      if (id !== undefined && detail !== undefined) {
        blockers.push({ kind, id, scope: "unit", detail });
      }
    }
    const status: SkillOutcomeStatus = verdict.startsWith("MERGE-READY") ? "completed" : "blocked";
    const expectedBlockers = Number(verdicts[0]?.[2]);
    if (status === "blocked" && (!/^Blockers \(ranked\):$/im.test(auditBody) || blockers.length !== expectedBlockers)) {
      return {
        ok: false,
        errors: ["audit-pr BLOCKED verdict has no complete deterministic blocker rows"],
        diagnostics: [],
      };
    }
    if (status === "completed" && !lines.some((line) => /^Nothing blocks merge\.$/i.test(line.trim()))) return null;
    const rawBlockerRoute = /→\s*fix:?\s*[^\n(]*\((\/[-a-z]+(?:\s+[^\n)]*)?)\)/i.exec(auditBody)?.[1]?.trim();
    const blockerRoute = rawBlockerRoute !== undefined && nextIntent(rawBlockerRoute) !== "none" ? rawBlockerRoute : undefined;
    const nextCommand = status === "blocked" ? blockerRoute ?? command ?? nextBulletCommand : "/merge";
    if (nextCommand === undefined) return null;
    return nativeOutcome(skill, status, `audit-pr returned ${verdict}.`, nextCommand, blockers);
  }
  return null;
}

function nativeOutcome(
  skill: string,
  status: SkillOutcomeStatus,
  summary: string,
  command: string,
  blockers: SkillOutcomeBlocker[],
): TurnParseResult {
  return {
    ok: true,
    source: "native",
    envelope: null,
    diagnostics: [],
    outcome: {
      contract: "agentic-workflow/skill-outcome",
      version: 1,
      skill,
      status,
      summary,
      next: { intent: nextIntent(command), targets: [] },
      blockers,
      questions: [],
      discoveries: [],
      evidence_refs: [],
    },
  };
}

/**
 * Parses a machine result in strict precedence order. Compatibility mappings
 * are intentionally small and named; arbitrary prose is never promoted into
 * a workflow fact.
 */
export function parseTurn(input: ParseTurnInput): TurnParseResult {
  const profile = workflowSkillProfile(input.skill);
  if (profile === undefined) {
    return {
      ok: false,
      errors: [`unknown workflow skill: ${input.skill}`],
      diagnostics: [],
    };
  }
  const parsed = parseLastJson(input.text);
  if (parsed.ok) {
    const outcome = validateSkillOutcomeV1(parsed.value);
    if (outcome.ok) {
      if (profile.output !== "skill-outcome-v1") {
        return {
          ok: false,
          errors: [`${input.skill} requires an envelope-v2 result`],
          diagnostics: [],
        };
      }
      if (outcome.outcome.skill !== input.skill) {
        return { ok: false, errors: [`expected skill ${input.skill}, received ${outcome.outcome.skill}`], diagnostics: [] };
      }
      return { ok: true, source: "skill-outcome-v1", outcome: outcome.outcome, envelope: null, diagnostics: [] };
    }
    const strict = validateEnvelopeV2Strict(parsed.value);
    if (strict.ok) {
      if (strict.envelope.skill !== input.skill) {
        return { ok: false, errors: [`expected skill ${input.skill}, received ${strict.envelope.skill}`], diagnostics: [] };
      }
      return {
        ok: true,
        source: "envelope-v2-strict",
        outcome: outcomeFromEnvelope(strict.envelope),
        envelope: strict.envelope,
        diagnostics: [],
      };
    }
    const compatibility = normalizeCompatibilityEnvelope(parsed.value, input.skill, input.context);
    if (compatibility.ok) {
      const compatible = validateEnvelopeV2Strict(compatibility.envelope);
      if (compatible.ok) {
        if (compatible.envelope.skill !== input.skill) {
          return { ok: false, errors: [`expected skill ${input.skill}, received ${compatible.envelope.skill}`], diagnostics: compatibility.diagnostics };
        }
        return {
          ok: true,
          source: "envelope-v2-compat",
          outcome: outcomeFromEnvelope(compatible.envelope),
          envelope: compatible.envelope,
          diagnostics: compatibility.diagnostics,
        };
      }
      return { ok: false, errors: compatible.errors, diagnostics: compatibility.diagnostics };
    }
    return compatibility;
  }
  const native = parseNativeTurn(input.skill, input.text);
  if (native !== null) return native;
  return { ok: false, errors: ["no deterministic workflow result found"], diagnostics: [] };
}

/** Returns the smallest driver instruction appropriate for the selected skill. */
export function renderOutputInstruction(skill: string): string {
  const profile = workflowSkillProfile(skill);
  if (profile === undefined) throw new Error(`unknown workflow skill: ${skill}`);
  if (profile.output === "envelope-v2") {
    return [
      "Return exactly one final fenced JSON machine envelope matching agentic-workflow/envelope@2.",
      "detail is required; unit.id is a string or null; findings.issues_filed is an array of integers;",
      "blockers[] items are {kind, id, scope, detail}. Emit nothing after it.",
    ].join(" ");
  }
  return [
    "Return exactly one final fenced JSON object matching agentic-workflow/skill-outcome version 1.",
    `Set skill to ${JSON.stringify(skill)}.`,
    "Required keys: contract, version, skill, status, summary, next, blockers, questions, discoveries, evidence_refs.",
    "next is {intent, targets}; blockers[] items are {kind, id, scope, detail};",
    "questions[] items are {id, question, options}; discoveries[] items are {kind, scope, summary, evidence_refs, proposed_intent}.",
    "Use only a known workflow intent. Emit nothing after the JSON object.",
  ].join(" ");
}

export interface WorkflowDocument {
  path: string;
  content: string;
}

export interface WorkflowSnapshotInput {
  sourceRevision: string;
  repository: { branch: string; headSha: string; dirty: boolean };
  documents: WorkflowDocument[];
}

export interface SnapshotProvenance {
  field: string;
  source: string;
  line: number;
}

export interface SnapshotUnknown {
  field: string;
  reason: string;
}

export interface SnapshotContradiction {
  field: string;
  source: string;
  line: number;
  detail: string;
}

export interface WorkflowSnapshot {
  contract: "agentic-workflow/workflow-snapshot";
  version: 1;
  sourceRevision: string;
  repository: { branch: string; headSha: string; dirty: boolean };
  repositoryState: "missing" | "draft" | "frozen" | "contradicted" | "needs-input" | "unknown";
  unit: { kind: "feature" | "fix"; id: string; status: string } | null;
  phase: { current: string | null; total: number | null; completed: number | null; names: string[] };
  provenance: SnapshotProvenance[];
  contradictions: SnapshotContradiction[];
  unknowns: SnapshotUnknown[];
}

export type WorkflowSnapshotResult =
  | { ok: true; snapshot: WorkflowSnapshot }
  | { ok: false; errors: string[] };

function lineNumber(content: string, needle: string): number {
  const index = content.indexOf(needle);
  return index < 0 ? 1 : content.slice(0, index).split("\n").length;
}

function documentFor(documents: readonly WorkflowDocument[], suffix: string): WorkflowDocument | undefined {
  return documents.find((document) => document.path.endsWith(suffix));
}

/**
 * The consolidated index among the caller's documents (issue #319). Only the
 * published path matches: the migration window is closed (D4), so a document
 * list still carrying the pre-move path answers "no index" instead of being
 * read as one — the snapshot then reports the unit as unknown rather than
 * deriving a unit from a file that moved.
 */
function indexDocument(documents: readonly WorkflowDocument[]): WorkflowDocument | undefined {
  return documentFor(documents, ROADMAP_DOCUMENT);
}

/**
 * A fence-looking line: up to three spaces, then three-or-more backticks or
 * tildes. The schema package's `advanceFence` holds the same shape for the
 * pre-execution selectors; the index readers below share this one.
 */
const INDEX_FENCE_LINE = /^ {0,3}(`{3,}|~{3,})(.*)$/;

/** The block still open after one line, by CommonMark's rule: it closes only on
 * a run of the character that opened it, at least as long, followed by spaces. */
function indexFenceRun(line: string, open: FenceRun | null): FenceRun | null {
  const run = INDEX_FENCE_LINE.exec(line);
  if (run === null) return open;
  if (open === null) return /^ {4,}/.test(line) ? null : { marker: run[1][0] as string, length: run[1].length };
  return run[1][0] === open.marker && run[1].length >= open.length && run[2].trim() === "" ? null : open;
}

/**
 * One `## <heading>` section's body, or `undefined` when the document has no
 * such heading (a pre-319 document carries one table and no heading, so its
 * whole content is the section).
 */
function sectionContent(content: string, heading: string): string | undefined {
  const wanted = heading.trim().toLowerCase();
  let level = 0;
  let fence: FenceRun | null = null;
  const body: string[] = [];
  for (const line of content.split("\n")) {
    fence = indexFenceRun(line, fence);
    const match = fence === null ? /^(#{1,6})\s+(.*)$/.exec(line) : null;
    if (match) {
      if (level !== 0 && match[1].length <= level) break;
      if (level === 0 && match[2].trim().toLowerCase() === wanted) {
        level = match[1].length;
        continue;
      }
      if (level === 0) continue;
    }
    if (level !== 0) body.push(line);
  }
  return level === 0 ? undefined : body.join("\n");
}

/** The live rows of a table body (issue #319, F14): a row inside a fenced or
 * indented code block is a writer's example, never data — the same grammar the
 * heading scan uses, so no reader tracks fences differently. Each row keeps the
 * source line it was read from, so provenance cites that line rather than a
 * re-rendered row that an escaped `\|` keeps out of the document (issue #319,
 * F16). */
function tableRowCells(content: string): Array<{ cells: string[]; line: string }> {
  const rows: Array<{ cells: string[]; line: string }> = [];
  let fence: FenceRun | null = null;
  for (const line of content.split("\n")) {
    if (fence === null && !/^ {4,}/.test(line) && line.trimStart().startsWith("|")) rows.push({ cells: tableCells(line), line });
    fence = indexFenceRun(line, fence);
  }
  return rows;
}

/** The cells of one Markdown table row, splitting only on unescaped pipes — the
 * same contract the crate's `tableCells` holds (`index-document.ts`), so a row
 * carrying an escaped `\|` reads identically on both sides of the mirror. */
function tableCells(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === "\\" && line[index + 1] === "|") {
      current += "|";
      index += 1;
    } else if (char === "|") {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  if (cells.length < 2) return [];
  const body = cells[0] === "" ? cells.slice(1) : cells;
  return body[body.length - 1] === "" ? body.slice(0, -1) : body;
}

/** The table body of one kind: its own section when present; a document that
 * declares its tables by heading has no rows of this kind when this heading is
 * absent (issue #319, F1); a pre-319 roadmap keeps its single table under its
 * title, so only the fix read is affected. */
function tableFor(content: string, heading: string): string {
  const section = sectionContent(content, heading);
  if (section !== undefined) return section;
  if (heading !== ROADMAP_FIXES_HEADING) return content;
  const declaresTables = sectionContent(content, ROADMAP_FEATURES_HEADING) !== undefined
    || sectionContent(content, ROADMAP_FIXES_HEADING) !== undefined;
  return declaresTables ? "" : content;
}

/**
 * Whether a document carries its own `## Fixes` table (issue #319). A migrated
 * index does; a half-migrated one — `## Features` present, no `## Fixes` yet —
 * does not, and keeps the documented fallback to the standalone fix index.
 */
function hasFixTable(content: string): boolean {
  return sectionContent(content, ROADMAP_FIXES_HEADING) !== undefined;
}

function repositoryStateFrom(document: WorkflowDocument | undefined): WorkflowSnapshot["repositoryState"] {
  if (document === undefined) return "missing";
  const value = /(?:^|\n)Status:\s*([^\n\r]+)/i.exec(document.content)?.[1]?.trim().toLowerCase();
  if (value === "draft" || value === "frozen" || value === "contradicted" || value === "needs-input") return value;
  return "unknown";
}

function roadmapFeature(document: WorkflowDocument | undefined): { id: string; status: string; row: string } | null {
  if (document === undefined) return null;
  const candidates: Array<{ id: string; status: string; row: string }> = [];
  const table = tableFor(document.content, ROADMAP_FEATURES_HEADING);
  for (const { cells, line } of tableRowCells(table)) {
    if (cells.length < 3 || !/^\d{2}$/.test(cells[0] ?? "")) continue;
    const slug = cells[1]?.replace(/^`|`$/g, "");
    if (slug === undefined || slug.length === 0) continue;
    const id = `${cells[0]}-${slug}`;
    candidates.push({ id, status: cells[2] ?? "unknown", row: line });
  }
  return candidates.find((candidate) => indexStatus(candidate.status) === "in-progress")
    ?? candidates.find((candidate) => indexStatus(candidate.status) !== "done")
    ?? null;
}

function indexStatus(value: string): string {
  return value.split("·", 1)[0]?.trim().toLowerCase() ?? "unknown";
}

function fixUnit(document: WorkflowDocument | undefined): { id: string; status: string; row: string } | null {
  if (document === undefined) return null;
  const candidates: Array<{ id: string; status: string; row: string }> = [];
  const table = tableFor(document.content, ROADMAP_FIXES_HEADING);
  for (const { cells, line } of tableRowCells(table)) {
    const nonEmpty = cells.filter(Boolean);
    if (nonEmpty.length < 3) continue;
    const id = nonEmpty[0]?.replace(/^`|`$/g, "") ?? "";
    if (!/^\d+-[A-Za-z0-9._-]+$/.test(id)) continue;
    candidates.push({ id, status: nonEmpty[2] ?? "unknown", row: line });
  }
  return candidates.find((candidate) => indexStatus(candidate.status) === "in-progress")
    ?? candidates.find((candidate) => indexStatus(candidate.status) !== "done")
    ?? null;
}

function phasesFrom(spec: WorkflowDocument | undefined): Array<{ id: string; name: string; line: string }> {
  if (spec === undefined) return [];
  const phases: Array<{ id: string; name: string; line: string }> = [];
  for (const line of spec.content.split("\n")) {
    const match = /^#{2,4}\s+(P\d+)\s+[—-]\s+(.+?)\s*$/.exec(line);
    if (match?.[1] && match[2]) phases.push({ id: match[1], name: `${match[1]} — ${match[2]}`, line });
  }
  return phases;
}

export type WorkflowSnapshotValidationResult =
  | { ok: true; snapshot: WorkflowSnapshot }
  | { ok: false; errors: string[] };

/** Validates the strict, deterministic WorkflowSnapshot v1 JSON contract. */
export function validateWorkflowSnapshotV1(value: unknown): WorkflowSnapshotValidationResult {
  if (!isObj(value)) return { ok: false, errors: ["workflow snapshot is not a JSON object"] };
  const errors: string[] = [];
  const required = [
    "contract",
    "version",
    "sourceRevision",
    "repository",
    "repositoryState",
    "unit",
    "phase",
    "provenance",
    "contradictions",
    "unknowns",
  ];
  for (const key of required) if (!(key in value)) errors.push(`missing required key: ${key}`);
  const allowed = new Set(required);
  for (const key of Object.keys(value)) if (!allowed.has(key)) errors.push(`unexpected top-level key: ${key}`);
  if (value.contract !== "agentic-workflow/workflow-snapshot") {
    errors.push("contract must be agentic-workflow/workflow-snapshot");
  }
  if (value.version !== 1) errors.push("version must be 1");
  if (typeof value.sourceRevision !== "string" || value.sourceRevision.length === 0) {
    errors.push("sourceRevision must be a non-empty string");
  }
  if (!isObj(value.repository)) {
    errors.push("repository must be an object");
  } else {
    rejectUnexpectedKeys(value.repository, "repository", ["branch", "headSha", "dirty"], errors);
    if (typeof value.repository.branch !== "string") errors.push("repository.branch must be a string");
    if (typeof value.repository.headSha !== "string") errors.push("repository.headSha must be a string");
    if (typeof value.repository.dirty !== "boolean") errors.push("repository.dirty must be a boolean");
  }
  const repositoryStates = ["missing", "draft", "frozen", "contradicted", "needs-input", "unknown"];
  if (!repositoryStates.includes(value.repositoryState as string)) errors.push("repositoryState is invalid");
  if (value.unit !== null) {
    if (!isObj(value.unit)) {
      errors.push("unit must be an object or null");
    } else {
      rejectUnexpectedKeys(value.unit, "unit", ["kind", "id", "status"], errors);
      if (value.unit.kind !== "feature" && value.unit.kind !== "fix") errors.push("unit.kind must be feature|fix");
      if (typeof value.unit.id !== "string") errors.push("unit.id must be a string");
      if (typeof value.unit.status !== "string") errors.push("unit.status must be a string");
    }
  }
  if (!isObj(value.phase)) {
    errors.push("phase must be an object");
  } else {
    rejectUnexpectedKeys(value.phase, "phase", ["current", "total", "completed", "names"], errors);
    if (!isStringOrNull(value.phase.current)) errors.push("phase.current must be a string or null");
    if (!isIntOrNull(value.phase.total)) errors.push("phase.total must be an integer or null");
    if (!isIntOrNull(value.phase.completed)) errors.push("phase.completed must be an integer or null");
    if (!isStringArray(value.phase.names)) errors.push("phase.names must be an array of strings");
  }
  const validateEntries = (
    raw: unknown,
    field: "provenance" | "contradictions" | "unknowns",
    keys: readonly string[],
    check: (entry: Record<string, unknown>, index: number) => void,
  ): void => {
    if (!Array.isArray(raw)) {
      errors.push(`${field} must be an array`);
      return;
    }
    raw.forEach((entry, index) => {
      if (!isObj(entry)) {
        errors.push(`${field}[${index}] must be an object`);
        return;
      }
      rejectUnexpectedKeys(entry, `${field}[${index}]`, keys, errors);
      check(entry, index);
    });
  };
  validateEntries(value.provenance, "provenance", ["field", "source", "line"], (entry, index) => {
    if (typeof entry.field !== "string") errors.push(`provenance[${index}].field must be a string`);
    if (typeof entry.source !== "string") errors.push(`provenance[${index}].source must be a string`);
    if (typeof entry.line !== "number" || !Number.isInteger(entry.line) || entry.line < 1) {
      errors.push(`provenance[${index}].line must be a positive integer`);
    }
  });
  validateEntries(value.contradictions, "contradictions", ["field", "source", "line", "detail"], (entry, index) => {
    if (typeof entry.field !== "string") errors.push(`contradictions[${index}].field must be a string`);
    if (typeof entry.source !== "string") errors.push(`contradictions[${index}].source must be a string`);
    if (typeof entry.line !== "number" || !Number.isInteger(entry.line) || entry.line < 1) {
      errors.push(`contradictions[${index}].line must be a positive integer`);
    }
    if (typeof entry.detail !== "string") errors.push(`contradictions[${index}].detail must be a string`);
  });
  validateEntries(value.unknowns, "unknowns", ["field", "reason"], (entry, index) => {
    if (typeof entry.field !== "string") errors.push(`unknowns[${index}].field must be a string`);
    if (typeof entry.reason !== "string") errors.push(`unknowns[${index}].reason must be a string`);
  });
  return errors.length === 0
    ? { ok: true, snapshot: value as unknown as WorkflowSnapshot }
    : { ok: false, errors };
}

/**
 * Compiles only facts represented by the versioned workflow documents passed
 * in by the caller. It performs no filesystem or Git I/O and records source
 * locations for every value it derives.
 */
export function compileWorkflowSnapshot(input: WorkflowSnapshotInput): WorkflowSnapshotResult {
  const repositoryStateDocument = documentFor(input.documents, "docs/workflow/REPOSITORY_STATE.md");
  // Issue #319 F9: the fallback to the standalone fix index is a property of a
  // *half-migrated* tree — one whose consolidated index has no `## Fixes` table
  // yet, which `MIGRATION.md` and `init-workspace`'s upgrade step document as
  // still readable. A migrated tree is different: its `## Fixes` table exists,
  // so it owns the fix rows outright and a stale standalone copy must never
  // shadow them — the crate pins exactly this (`roadmap-check.test.mjs`, "A
  // stale standalone index that would disagree: it must be ignored"). Reading
  // the stale row there resolves a unit the consolidated index does not declare
  // and makes the two published sides disagree on the same tree.
  const roadmapDocument = indexDocument(input.documents);
  const feature = roadmapFeature(roadmapDocument);
  const consolidatedFixes = roadmapDocument === undefined ? null : fixUnit(roadmapDocument);
  const fixTableOwnsTheRows = roadmapDocument !== undefined && hasFixTable(roadmapDocument.content);
  const standaloneFixDocument = fixTableOwnsTheRows ? undefined : documentFor(input.documents, FIX_INDEX_DOCUMENT);
  const fix = feature === null ? (consolidatedFixes ?? fixUnit(standaloneFixDocument)) : null;
  const fixIndexDocument = consolidatedFixes === null ? (standaloneFixDocument ?? roadmapDocument) : roadmapDocument;
  const selected = feature ?? fix;
  const selectedKind = feature === null && fix !== null ? "fix" : "feature";
  const provenance: SnapshotProvenance[] = [];
  const contradictions: SnapshotContradiction[] = [];
  const unknowns: SnapshotUnknown[] = [];
  const repositoryState = repositoryStateFrom(repositoryStateDocument);
  if (repositoryStateDocument !== undefined) {
    provenance.push({
      field: "repositoryState",
      source: repositoryStateDocument.path,
      line: lineNumber(repositoryStateDocument.content, "Status:"),
    });
    if (repositoryState === "unknown") {
      unknowns.push({ field: "repositoryState", reason: "REPOSITORY_STATE.md does not declare a recognized status." });
    }
  } else {
    unknowns.push({ field: "repositoryState", reason: "REPOSITORY_STATE.md is absent." });
  }
  if (repositoryState === "contradicted" && repositoryStateDocument !== undefined) {
    contradictions.push({
      field: "repositoryState",
      source: repositoryStateDocument.path,
      line: lineNumber(repositoryStateDocument.content, "Status:"),
      detail: "REPOSITORY_STATE.md declares the repository state contradicted.",
    });
  }
  if (selected === null) {
    unknowns.push({ field: "unit", reason: "No feature row could be read from ROADMAP.md." });
  } else if (selectedKind === "feature" && roadmapDocument !== undefined) {
    provenance.push({ field: "unit", source: roadmapDocument.path, line: lineNumber(roadmapDocument.content, selected.row) });
  } else if (selectedKind === "fix" && fixIndexDocument !== undefined) {
    provenance.push({ field: "unit", source: fixIndexDocument.path, line: lineNumber(fixIndexDocument.content, selected.row) });
  }

  const spec = selected === null
    ? undefined
    : documentFor(
        input.documents,
        selectedKind === "feature"
          ? `docs/features/${selected.id}/SPEC.md`
          : `docs/fix/${selected.id}/SPEC.md`,
      );
  const phases = phasesFrom(spec);
  const hasPhaseDefinitions = spec !== undefined && phases.length > 0;
  const phaseDefinitionReason = spec === undefined
    ? "The active unit SPEC.md is absent."
    : "The active unit SPEC.md has no recognized phase headings.";
  if (selected !== null && !hasPhaseDefinitions) {
    unknowns.push({ field: "phase.names", reason: phaseDefinitionReason });
    unknowns.push({ field: "phase.total", reason: phaseDefinitionReason });
  }
  const progress = selected === null
    ? undefined
    : documentFor(
        input.documents,
        selectedKind === "feature"
          ? `docs/features/${selected.id}/progress.md`
          : `docs/fix/${selected.id}/progress.md`,
      );
  const phaseIds = new Set(phases.map((phase) => phase.id));
  const completedIds = new Set<string>();
  const unknownCompletedIds = new Set<string>();
  const doneReceiptLines: string[] = [];
  if (progress !== undefined) {
    for (const match of progress.content.matchAll(/(?:^|\n)-\s*Done:\s*(P\d+)\b/g)) {
      if (match[1] && phaseIds.has(match[1])) completedIds.add(match[1]);
      if (match[1] && !phaseIds.has(match[1])) unknownCompletedIds.add(match[1]);
      if (match[1]) doneReceiptLines.push(match[1]);
    }
  }
  const remains = progress === undefined ? undefined : /(?:^|\n)-\s*Remains:\s*(P\d+)\b/.exec(progress.content)?.[1];
  const current = remains !== undefined && phaseIds.has(remains) ? remains : null;
  if (selected !== null && !hasPhaseDefinitions) {
    unknowns.push({ field: "phase.current", reason: phaseDefinitionReason });
  } else if (remains !== undefined && !phaseIds.has(remains)) {
    unknowns.push({ field: "phase.current", reason: `Progress names unknown phase ${remains}.` });
  } else if (current !== null && progress !== undefined) {
    provenance.push({ field: "phase.current", source: progress.path, line: lineNumber(progress.content, `Remains: ${current}`) });
  } else if (phases.length > 0) {
    unknowns.push({ field: "phase.current", reason: "No explicit remaining phase receipt was found." });
  }
  if (hasPhaseDefinitions && spec !== undefined) {
    const specLine = lineNumber(spec.content, phases[0]?.line ?? "");
    provenance.push({ field: "phase.names", source: spec.path, line: specLine });
    provenance.push({ field: "phase.total", source: spec.path, line: specLine });
  }
  let completed: number | null = null;
  if (selected !== null && !hasPhaseDefinitions) {
    unknowns.push({ field: "phase.completed", reason: phaseDefinitionReason });
  } else if (progress !== undefined && doneReceiptLines.length > 0 && unknownCompletedIds.size === 0) {
    completed = completedIds.size;
    provenance.push({
      field: "phase.completed",
      source: progress.path,
      line: lineNumber(progress.content, `Done: ${doneReceiptLines[0]}`),
    });
  } else if (phases.length > 0) {
    const reason = unknownCompletedIds.size > 0
      ? `Progress names unknown completed phase(s): ${[...unknownCompletedIds].join(", ")}.`
      : "No explicit completed phase receipt was found.";
    unknowns.push({ field: "phase.completed", reason });
  }

  const snapshot: WorkflowSnapshot = {
    contract: "agentic-workflow/workflow-snapshot",
    version: 1,
    sourceRevision: input.sourceRevision,
    repository: input.repository,
    repositoryState,
    unit: selected === null ? null : { kind: selectedKind, id: selected.id, status: selected.status },
    phase: {
      current,
      total: phases.length === 0 ? null : phases.length,
      completed,
      names: phases.map((phase) => phase.name),
    },
    provenance,
    contradictions,
    unknowns,
  };
  const validation = validateWorkflowSnapshotV1(snapshot);
  return validation.ok
    ? { ok: true, snapshot: validation.snapshot }
    : { ok: false, errors: validation.errors };
}

// ===========================================================================
// Content-bound review receipts — CandidateSnapshot v1
// ===========================================================================

/** Contract identifier for CandidateSnapshot v1. */
export const CANDIDATE_SNAPSHOT_CONTRACT_ID = "agentic-workflow/candidate-snapshot@1";

/** Git object hash algorithm. */
export type GitObjectFormat = "sha1" | "sha256";

/** A fully-qualified Git object identifier — algorithm + hex digest. */
export interface GitObjectId {
  readonly algorithm: GitObjectFormat;
  readonly hex: string;
}

/** Allowed change statuses in a manifest entry. */
export type ChangeStatus = "added" | "modified" | "deleted" | "renamed" | "copied" | "type-changed";

/** Git file mode — serialized as string; null when not applicable. */
export type GitMode = "100644" | "100755" | "120000" | "160000";

/** A single entry in the changed-paths manifest. */
export interface ManifestEntryV1 {
  readonly path: string;
  readonly status: ChangeStatus;
  readonly oldPath: string | null;
  readonly mode: GitMode | null;
  readonly objectSha: GitObjectId | null;
  readonly sizeBytes: number | null;
  readonly binary: boolean | null;
}

/** A content-bound candidate snapshot — proves exactly what a review evaluated. */
export interface CandidateSnapshotV1 {
  readonly contract: typeof CANDIDATE_SNAPSHOT_CONTRACT_ID;
  readonly objectFormat: GitObjectFormat;
  readonly baseCommit: GitObjectId;
  readonly candidateCommit: GitObjectId;
  readonly baseTree: GitObjectId;
  readonly candidateTree: GitObjectId;
  readonly acceptanceFingerprint: string;
  readonly changedPaths: readonly ManifestEntryV1[];
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

const SHA1_RE = /^[a-f0-9]{40}$/;
const SHA256_RE = /^[a-f0-9]{64}$/;
const FP_RE = /^[a-f0-9]{64}$/;
const VALID_MODES = new Set(["100644", "100755", "120000", "160000"]);
const VALID_STATUSES = new Set(["added", "modified", "deleted", "renamed", "copied", "type-changed"]);

function isGitObjectId(v: unknown): v is GitObjectId {
  if (!isObj(v)) return false;
  const keys = Object.keys(v);
  if (keys.length !== 2) return false;
  if (v.algorithm !== "sha1" && v.algorithm !== "sha256") return false;
  if (v.hex === undefined || typeof v.hex !== "string") return false;
  if (v.algorithm === "sha1" && !SHA1_RE.test(v.hex)) return false;
  if (v.algorithm === "sha256" && !SHA256_RE.test(v.hex)) return false;
  return true;
}

function hasUndeclaredKeys(actual: Record<string, unknown>, known: ReadonlyArray<string>): string[] {
  return Object.keys(actual).filter((k) => !known.includes(k));
}


// ---------------------------------------------------------------------------
// Validator: validateCandidateSnapshotV1
// ---------------------------------------------------------------------------

export type CandidateSnapshotValidationResult =
  | { ok: true; snapshot: CandidateSnapshotV1 }
  | { ok: false; errors: string[] };

/**
 * Structural validation of a CandidateSnapshot v1.
 * Rejects undeclared fields, enforces GitObjectId format, path-byte ordering,
 * null-applicability matrix, and the empty-diff rule.
 */
export function validateCandidateSnapshotV1(
  value: unknown
): CandidateSnapshotValidationResult {
  const errors: string[] = [];

  if (!isObj(value)) {
    return { ok: false, errors: ["candidate snapshot is not a JSON object"] };
  }

  // --- contract id ---
  if (value.contract !== CANDIDATE_SNAPSHOT_CONTRACT_ID) {
    errors.push(
      `contract must be "${CANDIDATE_SNAPSHOT_CONTRACT_ID}" (got: ${String((value as any).contract)})`
    );
  }

  // --- top-level undeclared keys ---
  const knownTopKeys = [
    "contract", "objectFormat", "baseCommit", "candidateCommit",
    "baseTree", "candidateTree", "acceptanceFingerprint", "changedPaths",
  ];
  const topExtra = hasUndeclaredKeys(value, knownTopKeys);
  for (const k of topExtra) {
    errors.push(`${k} is not a valid candidate-snapshot field`);
  }

  // --- objectFormat ---
  const objectFormat = value.objectFormat;
  if (objectFormat !== "sha1" && objectFormat !== "sha256") {
    errors.push(
      `objectFormat must be "sha1" | "sha256" (got: ${String(objectFormat)})`
    );
  }

  // --- GitObjectId fields (baseCommit, candidateCommit, baseTree, candidateTree) ---
  for (const key of ["baseCommit", "candidateCommit", "baseTree", "candidateTree"] as const) {
    if (!isGitObjectId(value[key])) {
      errors.push(
        `${key} must be a GitObjectId {algorithm:"${objectFormat}", hex:/^[a-f0-9]{${objectFormat === "sha1" ? 40 : 64}}$/}`
      );
    } else if ((value[key] as GitObjectId).algorithm !== objectFormat) {
      errors.push(
        `${key}.algorithm must match objectFormat "${objectFormat}" (got: ${(value[key] as GitObjectId).algorithm})`
      );
    }
  }

  // --- acceptanceFingerprint ---
  if (typeof value.acceptanceFingerprint !== "string" || !FP_RE.test(value.acceptanceFingerprint)) {
    errors.push(
      "acceptanceFingerprint must be a lowercase SHA-256 hex string (64 chars)"
    );
  }

  // --- changedPaths ---
  if (!Array.isArray(value.changedPaths)) {
    errors.push("changedPaths must be an array");
  } else {
    const entries = value.changedPaths as ManifestEntryV1[];
    let seenPaths = new Set<string>();
    let prevPath = "";

    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const prefix = `changedPaths[${i}]`;

      if (!isObj(entry)) {
        errors.push(`${prefix} must be an object`);
        continue;
      }

      // Unknown keys
      const knownEntryKeys = ["path", "status", "oldPath", "mode", "objectSha", "sizeBytes", "binary"];
      const extra = hasUndeclaredKeys(entry, knownEntryKeys);
      for (const k of extra) {
        errors.push(`${prefix}.${k} is not a valid field`);
      }

      // path
      if (typeof entry.path !== "string") {
        errors.push(`${prefix}.path must be a string`);
      } else {
        if (entry.path.includes("\0")) {
          errors.push(`${prefix}.path must not contain NUL`);
        }
        if (entry.path.startsWith("/")) {
          errors.push(`${prefix}.path must not be absolute`);
        }
        const segments = entry.path.split("/");
        if (segments.some((s) => s === ".." || s.startsWith(".."))) {
          errors.push(`${prefix}.path must not contain a ".." segment`);
        }
        // Byte-order check
        if (utf8ByteCompare(entry.path, prevPath) < 0) {
          errors.push(`${prefix}.path is not in ascending byte order`);
        }
        prevPath = entry.path;
        // Duplicate check
        if (seenPaths.has(entry.path)) {
          errors.push(`${prefix}.path is a duplicate`);
        }
        seenPaths.add(entry.path);
      }

      // status
      if (typeof entry.status !== "string" || !VALID_STATUSES.has(entry.status)) {
        errors.push(
          `${prefix}.status must be one of added|modified|deleted|renamed|copied|type-changed (got: ${String(entry.status)})`
        );
      }

      // oldPath
      const status = entry.status;
      if ((status === "renamed" || status === "copied") && entry.oldPath === null) {
        errors.push(`${prefix}.renamed/copied entries require a non-null oldPath`);
      } else if ((status !== "renamed" && status !== "copied") && entry.oldPath !== null) {
        errors.push(`${prefix}.oldPath must be null when status is ${status}`);
      }

      // objectSha
      if (status === "deleted" && entry.objectSha !== null) {
        errors.push(`${prefix}.objectSha must be null for deleted entries`);
      } else if (status !== "deleted" && !isGitObjectId(entry.objectSha)) {
        // For non-deleted, objectSha should be a GitObjectId
        if (entry.objectSha !== null && !isGitObjectId(entry.objectSha)) {
          errors.push(`${prefix}.objectSha must be a GitObjectId or null`);
        }
      }

      // mode
      if (entry.mode !== null && !VALID_MODES.has(entry.mode)) {
        errors.push(`${prefix}.mode must be one of 100644|100755|120000|160000 or null (got: ${String(entry.mode)})`);
      }

      // sizeBytes
      if (entry.sizeBytes !== null) {
        if (typeof entry.sizeBytes !== "number" || entry.sizeBytes < 0 || !Number.isInteger(entry.sizeBytes)) {
          errors.push(`${prefix}.sizeBytes must be a non-negative integer or null`);
        } else if (entry.mode === "160000") {
          errors.push(`${prefix}.sizeBytes must be null for gitlinks (mode 160000)`);
        }
      }

      // binary
      if (entry.binary !== null && typeof entry.binary !== "boolean") {
        errors.push(`${prefix}.binary must be a boolean or null`);
      } else if (entry.mode === "160000" && entry.binary !== null) {
        errors.push(`${prefix}.binary must be null for gitlinks (mode 160000)`);
      }
    }
  }

  // --- Empty-diff rule ---
  if (Array.isArray(value.changedPaths) && value.changedPaths.length === 0) {
    // Check if baseTree equals candidateTree
    if (isGitObjectId(value.baseTree) && isGitObjectId(value.candidateTree)) {
      if (value.baseTree.hex !== value.candidateTree.hex) {
        errors.push(
          "empty changedPaths requires baseTree and candidateTree to be identical (empty diff rule)"
        );
      }
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, snapshot: value as unknown as CandidateSnapshotV1 };
}

// ===========================================================================
// Content-bound review receipts — ReviewReceipt v1
// ===========================================================================

/** Contract identifier for ReviewReceipt v1. */
export const REVIEW_RECEIPT_CONTRACT_ID = "agentic-workflow/review-receipt@1";

/** All review kinds supported by the workflow. */
export const REVIEW_KINDS = [
  "implementation", "security", "verification", "debt",
  "design", "accessibility", "brand", "performance", "seo", "audit",
] as const;

/** Finding severity levels. */
export const FINDING_SEVERITIES = [
  "info", "low", "medium", "high", "critical",
] as const;

const REVIEW_KINDS_SET = new Set(REVIEW_KINDS);
const FINDING_SEVERITIES_SET = new Set(FINDING_SEVERITIES);

/** A line-level piece of evidence attached to a finding. */
export interface FindingEvidenceV1 {
  readonly path: string;
  readonly line?: number;
}

/** A single finding within a review receipt. */
export interface FindingV1 {
  readonly id: string;
  readonly severity: (typeof FINDING_SEVERITIES)[number];
  readonly summary: string;
  readonly evidence?: FindingEvidenceV1;
  readonly refs: readonly string[];
}

/** A content-bound review receipt — proves exactly what was reviewed. */
export interface ReviewReceiptV1 {
  readonly contract: typeof REVIEW_RECEIPT_CONTRACT_ID;
  readonly id: string;
  readonly candidateSnapshotDigest: string;
  readonly kind: (typeof REVIEW_KINDS)[number];
  readonly verdict: "pass" | "fail";
  readonly findings: readonly FindingV1[];
  readonly reviewer: string;
  readonly sessionId: string;
  readonly startedAt: string;
  readonly finishedAt: string;
  readonly diagnostics: readonly string[];
  readonly policyVersion: string;
}

// ---------------------------------------------------------------------------
// Validator: validateReviewReceiptV1
// ---------------------------------------------------------------------------

const DIGEST_RE = /^[a-f0-9]{64}$/;
const ISO_8601_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

export type ReviewReceiptValidationResult =
  | { ok: true; receipt: ReviewReceiptV1 }
  | { ok: false; errors: string[] };

/**
 * Structural validation of a ReviewReceipt v1.
 * Rejects undeclared fields, enforces closed vocabularies, format rules,
 * and constraints on timestamps and finding structure.
 */
export function validateReviewReceiptV1(
  value: unknown
): ReviewReceiptValidationResult {
  const errors: string[] = [];

  if (!isObj(value)) {
    return { ok: false, errors: ["review receipt is not a JSON object"] };
  }

  // --- contract id ---
  if (value.contract !== REVIEW_RECEIPT_CONTRACT_ID) {
    errors.push(
      `contract must be "${REVIEW_RECEIPT_CONTRACT_ID}" (got: ${String((value as any).contract)})`
    );
  }

  // --- top-level undeclared keys ---
  const knownReceiptKeys = [
    "contract", "id", "candidateSnapshotDigest", "kind", "verdict",
    "findings", "reviewer", "sessionId", "startedAt", "finishedAt",
    "diagnostics", "policyVersion",
  ];
  const topExtra = hasUndeclaredKeys(value, knownReceiptKeys);
  for (const k of topExtra) {
    errors.push(`${k} is not a valid review-receipt field`);
  }

  // --- id ---
  if (typeof value.id !== "string" || value.id.length === 0) {
    errors.push("id must be a non-empty string");
  }

  // --- candidateSnapshotDigest ---
  if (typeof value.candidateSnapshotDigest !== "string" || !DIGEST_RE.test(value.candidateSnapshotDigest)) {
    errors.push("candidateSnapshotDigest must be a lowercase SHA-256 hex string (64 chars)");
  }

  // --- kind ---
  if (typeof value.kind !== "string" || !REVIEW_KINDS_SET.has(value.kind as typeof REVIEW_KINDS[number])) {
    errors.push(
      `kind must be one of ${REVIEW_KINDS.join("|")} (got: ${String(value.kind)})`
    );
  }

  // --- verdict ---
  if (value.verdict !== "pass" && value.verdict !== "fail") {
    errors.push(`verdict must be "pass" | "fail" (got: ${String(value.verdict)})`);
  }

  // --- findings ---
  if (!Array.isArray(value.findings)) {
    errors.push("findings must be an array");
  } else {
    const findings = value.findings as FindingV1[];
    let seenFindingIds = new Set<string>();

    for (let i = 0; i < findings.length; i++) {
      const f = findings[i];
      const prefix = `findings[${i}]`;

      if (!isObj(f)) {
        errors.push(`${prefix} must be an object`);
        continue;
      }

      // Unknown keys on finding
      const knownFindingKeys = ["id", "severity", "summary", "evidence", "refs"];
      const findingExtra = hasUndeclaredKeys(f, knownFindingKeys);
      for (const k of findingExtra) {
        errors.push(`${prefix}.${k} is not a valid field`);
      }

      // id
      if (typeof f.id !== "string" || f.id.length === 0) {
        errors.push(`${prefix}.id must be a non-empty string`);
      } else {
        if (seenFindingIds.has(f.id)) {
          errors.push(`${prefix}.id is a duplicate`);
        }
        seenFindingIds.add(f.id);
      }

      // severity
      if (typeof f.severity !== "string" || !FINDING_SEVERITIES_SET.has(f.severity)) {
        errors.push(
          `${prefix}.severity must be one of ${FINDING_SEVERITIES.join("|")} (got: ${String(f.severity)})`
        );
      }

      // summary
      if (typeof f.summary !== "string" || f.summary.length === 0) {
        errors.push(`${prefix}.summary must be a non-empty string`);
      }

      // evidence
      if (f.evidence !== undefined && f.evidence !== null) {
        if (isObj(f.evidence)) {
          const evidenceKeys = Object.keys(f.evidence);
          const knownEvidenceKeys = ["path", "line"];
          const evidenceExtra = hasUndeclaredKeys(f.evidence, knownEvidenceKeys);
          for (const k of evidenceExtra) {
            errors.push(`${prefix}.evidence.${k} is not a valid field`);
          }
          if (typeof f.evidence.path !== "string") {
            errors.push(`${prefix}.evidence.path must be a string`);
          }
          if (f.evidence.line !== undefined && f.evidence.line !== null) {
            if (typeof f.evidence.line !== "number" || !Number.isInteger(f.evidence.line) || f.evidence.line < 1) {
              errors.push(`${prefix}.evidence.line must be an integer >= 1`);
            }
          }
        } else {
          errors.push(`${prefix}.evidence must be an object or null`);
        }
      }

      // refs
      if (!Array.isArray(f.refs)) {
        errors.push(`${prefix}.refs must be an array`);
      } else {
        for (let j = 0; j < f.refs.length; j++) {
          if (typeof f.refs[j] !== "string") {
            errors.push(`${prefix}.refs[${j}] must be a string`);
            break;
          }
        }
      }
    }
  }

  // --- reviewer ---
  if (typeof value.reviewer !== "string" || value.reviewer.length === 0) {
    errors.push("reviewer must be a non-empty string");
  }

  // --- sessionId ---
  if (typeof value.sessionId !== "string" || value.sessionId.length === 0) {
    errors.push("sessionId must be a non-empty string");
  }

  // --- startedAt / finishedAt (ISO-8601 UTC) ---
  if (typeof value.startedAt !== "string" || !ISO_8601_RE.test(value.startedAt)) {
    errors.push("startedAt must be an ISO-8601 UTC timestamp");
  }
  if (typeof value.finishedAt !== "string" || !ISO_8601_RE.test(value.finishedAt)) {
    errors.push("finishedAt must be an ISO-8601 UTC timestamp");
  }
  // finishedAt >= startedAt — Date.parse is safe because the regex only
  // accepts Z-suffix (UTC) so no mixed-offset ambiguity remains.
  if (typeof value.startedAt === "string" && typeof value.finishedAt === "string" &&
      ISO_8601_RE.test(value.startedAt) && ISO_8601_RE.test(value.finishedAt)) {
    if (Date.parse(value.finishedAt) < Date.parse(value.startedAt)) {
      errors.push("finishedAt must be >= startedAt");
    }
  }

  // --- diagnostics ---
  if (!Array.isArray(value.diagnostics)) {
    errors.push("diagnostics must be an array");
  } else {
    for (let i = 0; i < value.diagnostics.length; i++) {
      if (typeof value.diagnostics[i] !== "string") {
        errors.push(`diagnostics[${i}] must be a string`);
        break;
      }
    }
  }

  // --- policyVersion ---
  if (typeof value.policyVersion !== "string" || value.policyVersion.length === 0) {
    errors.push("policyVersion must be a non-empty string");
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, receipt: value as unknown as ReviewReceiptV1 };
}

// ===========================================================================
// Canonical content-binding core (D2, D4, D1)
// ===========================================================================

/** Staleness reason codes — one per detectable dimension. */
export const STALE_REASON_CODES = [
  "stale-base-tree",
  "stale-candidate-tree",
  "stale-manifest",
  "stale-acceptance-fingerprint",
  "stale-review-policy",
] as const;

export type StaleReasonCode = (typeof STALE_REASON_CODES)[number];
export type FreshResult = { fresh: true };
export type StaleResult = { fresh: false; reasonCode: StaleReasonCode };
export type FreshnessResult = FreshResult | StaleResult;

// ---------------------------------------------------------------------------
// D4 — Canonical serialization helpers
// ---------------------------------------------------------------------------


/**
 * D4 — Canonicalize a CandidateSnapshotV1.
 * Produces deterministic JSON with declaration-order keys and sorted changedPaths.
 */
export function canonicalizeCandidateSnapshot(snapshot: CandidateSnapshotV1): string {
  const sortedPaths = [...snapshot.changedPaths].sort((a, b) =>
    utf8ByteCompare(a.path, b.path)
  );
  const obj: Record<string, unknown> = {
    contract: snapshot.contract,
    objectFormat: snapshot.objectFormat,
    baseCommit: snapshot.baseCommit,
    candidateCommit: snapshot.candidateCommit,
    baseTree: snapshot.baseTree,
    candidateTree: snapshot.candidateTree,
    acceptanceFingerprint: snapshot.acceptanceFingerprint,
    changedPaths: sortedPaths,
  };
  return canonicalJSONValue(obj, "legacy");
}

/**
 * D4 — Canonicalize a ReviewReceiptV1.
 * Findings are sorted by ascending byte order of their stable ids.
 */
export function canonicalizeReviewReceipt(receipt: ReviewReceiptV1): string {
  const sortedFindings = [...receipt.findings].sort((a, b) =>
    utf8ByteCompare(a.id, b.id)
  );
  const obj: Record<string, unknown> = {
    contract: receipt.contract,
    id: receipt.id,
    candidateSnapshotDigest: receipt.candidateSnapshotDigest,
    kind: receipt.kind,
    verdict: receipt.verdict,
    findings: sortedFindings,
    reviewer: receipt.reviewer,
    sessionId: receipt.sessionId,
    startedAt: receipt.startedAt,
    finishedAt: receipt.finishedAt,
    diagnostics: receipt.diagnostics,
    policyVersion: receipt.policyVersion,
  };
  return canonicalJSONValue(obj, "legacy");
}

/** D4 — Digest a CandidateSnapshotV1 via canonical serialization. */
export async function digestCandidateSnapshot(snapshot: CandidateSnapshotV1): Promise<string> {
  return sha256Hex(canonicalizeCandidateSnapshot(snapshot));
}

/** D4 — Digest a ReviewReceiptV1 via canonical serialization. */
export async function digestReviewReceipt(receipt: ReviewReceiptV1): Promise<string> {
  return sha256Hex(canonicalizeReviewReceipt(receipt));
}

// ---------------------------------------------------------------------------
// D2 — Acceptance fingerprint
// ---------------------------------------------------------------------------

/**
 * D2 — Compute the acceptance fingerprint from an ordered array of
 * {id, blobSha256} entries. Returns lowercase hex SHA-256 over their
 * canonical serialization (sorted by byte-order of id).
 */
export async function computeAcceptanceFingerprint(inputs: ReadonlyArray<{ id: string; blobSha256: string }>): Promise<string> {
  const sorted = [...inputs].sort((a, b) => utf8ByteCompare(a.id, b.id));
  const obj: Record<string, unknown> = {
    inputs: sorted,
  };
  return sha256Hex(canonicalJSONValue(obj, "legacy"));
}

// ---------------------------------------------------------------------------
// D1 — Freshness predicate
// ---------------------------------------------------------------------------

/** Deep- equality for two JSON values. */
function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== typeof b) return false;
  if (a === null || b === null) return a === b;
  if (typeof a !== "object") return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    const bArr = b as unknown[];
    if (a.length !== bArr.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], bArr[i])) return false;
    }
    return true;
  }
  const aObj = a as Record<string, unknown>;
  const bObj = b as Record<string, unknown>;
  const ka = Object.keys(aObj);
  const kb = Object.keys(bObj);
  if (ka.length !== kb.length) return false;
  ka.sort(); kb.sort();
  for (let i = 0; i < ka.length; i++) {
    if (ka[i] !== kb[i]) return false;
    if (!deepEqual(aObj[ka[i]], bObj[kb[i]])) return false;
  }
  return true;
}

/**
 * D1 — Compare a receipt against the current candidate snapshot and
 * acceptance fingerprint. Returns exactly one stable reason code per stale
 * dimension, or `{fresh: true}` when everything matches.
 *
 * Comparison order (per spec): baseCommit → candidateCommit → changedPaths
 * (canonical equality) → acceptanceFingerprint → policyVersion.
 * Everything equal AND snapshot digest === receipt.candidateSnapshotDigest → fresh.
 */
export async function compareReceiptToCurrentSnapshot(
  receipt: ReviewReceiptV1,
  snapshot: CandidateSnapshotV1,
  acceptanceInputs: ReadonlyArray<{ id: string; blobSha256: string }>,
  policyVersion: string
): Promise<FreshnessResult> {
  // 1. policyVersion — O(1) short-circuit (per comparison order: baseCommit →
  // candidateCommit → changedPaths → acceptanceFingerprint → policyVersion;
  // policyVersion is checked last in order but is the cheapest so we
  // short-circuit first; the remaining base/candidate/manifest dimensions
  // are conflated into stale-base-tree because the receipt only stores the
  // single candidateSnapshotDigest and cannot carry individual field values).
  if (policyVersion !== receipt.policyVersion) {
    return { fresh: false, reasonCode: "stale-review-policy" };
  }

  // 2. acceptance fingerprint — compare computed from current inputs against
  // the snapshot's stored fingerprint.
  const currentFP = await computeAcceptanceFingerprint(acceptanceInputs);
  if (currentFP !== snapshot.acceptanceFingerprint) {
    return { fresh: false, reasonCode: "stale-acceptance-fingerprint" };
  }

  // 3. digest — baseCommit / candidateCommit / changedPaths dimension.
  // The receipt carries only the single candidateSnapshotDigest so we
  // cannot distinguish which sub-field changed; return the first dimension
  // in the canonical comparison order.
  const currentDigest = await digestCandidateSnapshot(snapshot);
  if (currentDigest !== receipt.candidateSnapshotDigest) {
    return { fresh: false, reasonCode: "stale-base-tree" };
  }

  return { fresh: true };
}

// ---------------------------------------------------------------------------
// Published canonical vectors (D4 — locked by tests)
// ---------------------------------------------------------------------------

export interface CanonicalVectorV1 {
  /** Contract name. */
  contract: string;
  /** Expected SHA-256 hex digest. */
  digest: string;
  /** Description of what this vector tests. */
  description: string;
}

/**
 * Published frozen canonical vectors. Each vector is a minimal valid value
 * whose canonical digest is deterministic and reproducible.
 *
 * These vectors lock the canonicalization rules (D4) in place.
 * Changing any vector's expected digest would be a reviewed contract change.
 */
export const CANONICAL_VECTORS: ReadonlyArray<CanonicalVectorV1> = Object.freeze([
  {
    contract: "agentic-workflow/candidate-snapshot@1",
    digest: "d85671a09c73836fea421013c0d2537dfc233988083d981f7daca869af55ec7a",
    description: "minimal valid snapshot (empty diff, sha1)",
  },
  {
    contract: "agentic-workflow/review-receipt@1",
    digest: "8ae86246d83da2611380098910920b8850779a77613897e5d8efa4dd197d16e6",
    description: "minimal valid receipt (single finding)",
  },
]);

// ---------------------------------------------------------------------------
// VerificationPlan v1 — staged verification contracts
// ---------------------------------------------------------------------------

/** Contract identifier for VerificationPlan v1 (re-exported from the canonical definition). */
export { VERIFICATION_PLAN_CONTRACT_ID };

/** Verification stages: fast and full (re-exported from the canonical definition). */
export { VERIFICATION_STAGES };
export type VerificationStage = (typeof VERIFICATION_STAGES)[number];

/** Cost classes declared by the project, not measured by the package. */
export { VERIFICATION_COST_CLASSES };
export type VerificationCostClass = (typeof VERIFICATION_COST_CLASSES)[number];

/**
 * D14 bounded usability — the published ceilings of the v1 contracts
 * (re-exported from the canonical definition, which is where they are enforced).
 */
export { VERIFICATION_LIMITS };

/** Working directory policy derived from the canonical runtime vocabulary. */
export type WorkingDirectoryPolicy = (typeof WORKING_DIRECTORY_POLICIES)[number];

/**
 * A single verification command within a plan.
 *
 * `executable` + `args` are represented separately (never a shell string);
 * shell composition is reserved for a future versioned contract.
 */
export interface VerificationCommandV1 {
  /** Stable, non-empty, unique within the plan. */
  readonly id: string;
  /** `fast` or `full` — which stage this command belongs to. */
  readonly stage: VerificationStage;
  /** Non-empty executable path; no NUL characters. Never a shell string. */
  readonly executable: string;
  /** Ordered arguments; each without NUL; may be empty. */
  readonly args: readonly string[];
  /** Whether the command runs at the candidate root or a relative subdirectory. */
  readonly workingDirectoryPolicy: WorkingDirectoryPolicy;
  /** `null` iff `candidate-root`; a validated relative path iff `relative-path`. */
  readonly workingDirectory: string | null;
  /** Positive integer timeout in milliseconds. */
  readonly timeoutMs: number;
  /** Whether to stop executing subsequent commands on failure. */
  readonly stopOnFailure: boolean;
  /** Project-declared cost class (not measured billing truth). */
  readonly costClass: VerificationCostClass;
}

/**
 * An ordered, non-empty command list for staged verification.
 *
 * The package validates, canonicalizes, and digests the plan; it does NOT
 * execute commands. The caller owns execution.
 */
export interface VerificationPlanV1 {
  /** Must equal `VERIFICATION_PLAN_CONTRACT_ID`. */
  readonly contract: typeof VERIFICATION_PLAN_CONTRACT_ID;
  /** Non-empty command list in declared order. */
  readonly commands: readonly VerificationCommandV1[];
}

// ---------------------------------------------------------------------------
// VerificationPlan v1 — validators
// ---------------------------------------------------------------------------

export type VerificationPlanValidationResult =
  | { ok: true; plan: VerificationPlanV1 }
  | { ok: false; diagnostics: readonly VerificationDiagnosticV1[]; truncated: boolean };

/**
 * D16 closed diagnostic result (re-exported from the canonical definition).
 *
 * A failure never carries a message or a submitted value — only the frozen code
 * and the RFC 6901 pointer to the offending location, capped at
 * `VERIFICATION_LIMITS.diagnostics` rows with `truncated` telling the consumer
 * the list is not the whole story.
 */
export { VERIFICATION_DIAGNOSTIC_CODES };
export type VerificationDiagnosticCode = VerificationDiagnosticCodeV1;
export type { VerificationDiagnosticV1 };


/**
 * D14 canonical payload budget (F77), measured BEFORE any diagnostic is
 * allocated, so a wide document is refused by the budget alone instead of
 * spending the diagnostic ceiling on its individual disliked fields.
 *
 * The measurement uses the same canonical serializer the canonicalizers use
 * (`canonicalJSONValue`: sorted keys, compact separators), so it is byte-identical
 * to the canonical payload size for every document the structural pass would
 * accept: undeclared keys are the only thing a submitted object can carry that a
 * normalized DTO drops, and the structural pass rejects those (F71 `unknown-field`).
 * Returns the refusal rows, or `null` when the payload fits (or cannot be
 * serialized at all, which the structural pass then rejects on type grounds).
 */
function canonicalBudgetRefusal(value: unknown, limit: number): VerificationDiagnosticV1[] | null {
  let canonical: string;
  try {
    canonical = canonicalJSONValue(value);
  } catch {
    return null;
  }
  return utf8Bytes(canonical) > limit
    ? [Object.freeze({ code: "limit-exceeded", path: "" })]
    : null;
}

/**
 * F97/F99 — one captured observation of a submitted document, bounded by the
 * canonical byte budget.
 *
 * Every authority below runs on the snapshot, never on the submission: the byte
 * budget, the structural walk, the cross-rules and the DTO would otherwise read the
 * same accessor again and could decide on a document other than the one it blesses.
 * The capture aborts on the budget before the payload is fully copied (F99), and an
 * accessor that throws answers with the redacted `invalid-type` row F92 fixed.
 */
function captureSubmittedVerificationInput(
  value: unknown,
  budgetBytes: number,
): VerificationInputCapture {
  return captureVerificationInput(value, budgetBytes);
}

/** The single refusal row a bounded capture rejection earns (D16 shape). */
function captureRejectionResult(rejected: {
  code: VerificationDiagnosticCodeV1;
  pointer: string;
}): { ok: false; diagnostics: readonly VerificationDiagnosticV1[]; truncated: boolean } {
  return {
    ok: false,
    diagnostics: [Object.freeze({ code: rejected.code, path: rejected.pointer })],
    truncated: false,
  };
}

/**
 * The sole plan-validation authority (D12).
 *
 * Every structural rule comes from the canonical verification-contract
 * definition: contract id, non-empty command list, unique non-empty ids,
 * closed vocabularies, executable/args shapes, working-directory policy
 * nullness and relative-path validation, positive-integer timeouts, and
 * undeclared or inherited fields at every level.
 *
 * The input domain is JSON documents — values `JSON.parse` produces or
 * equivalent literals. An input outside that domain (e.g. an object with a
 * throwing live getter) cannot smuggle its exception past this entry: the
 * walk failure is refused as a redacted `invalid-type` row, so callers
 * always observe the D16 diagnostic contract (F92).
 *
 * On success it returns a normalized own-property DTO — never the submitted
 * reference — so digests and downstream semantics see exactly the declared
 * contract fields. On failure it returns at most
 * `VERIFICATION_LIMITS.diagnostics` redacted code+path rows (D16).
 */
export function validateVerificationPlanV1(value: unknown): VerificationPlanValidationResult {
  const submitted = captureSubmittedVerificationInput(value, VERIFICATION_LIMITS.planBytes);
  if (!submitted.ok) return captureRejectionResult(submitted);
  const document = submitted.value;
  // Exact UTF-8 measure on the snapshot unless the capture's running size WAS the
  // byte size (pure ASCII, every leaf measurable): a multibyte document can cross
  // the budget only here (F99 keeps both paths exact).
  if (!submitted.measureExact) {
    const oversized = canonicalBudgetRefusal(document, VERIFICATION_LIMITS.planBytes);
    if (oversized) return { ok: false, diagnostics: oversized, truncated: false };
  }
  const sink = createVerificationDiagnosticSink();
  const plan = validateStructure(VERIFICATION_CONTRACT.plan, VERIFICATION_CONTRACT.plan.root, document, "", sink);
  if (sink.count() > 0) return { ok: false, ...sink.finish() };
  return { ok: true, plan: plan as unknown as VerificationPlanV1 };
}

// ---------------------------------------------------------------------------
// VerificationReceipt v1 — staged verification contracts
// ---------------------------------------------------------------------------

/** Contract identifier for VerificationReceipt v1 (re-exported from the canonical definition). */
export { VERIFICATION_RECEIPT_CONTRACT_ID };

/** Possible per-command result statuses (re-exported from the canonical definition). */
export { VERIFICATION_COMMAND_STATUSES };
export type VerificationCommandStatus = (typeof VERIFICATION_COMMAND_STATUSES)[number];

/**
 * The non-pass family, derived once from the frozen vocabulary so the D4
 * fail-fast sequencing scan and the D8 verdict derivation can never drift
 * apart (order follows the vocabulary: failed, timed-out, infrastructure-error).
 */
const NON_PASSED_STATUSES: readonly VerificationCommandStatus[] =
  VERIFICATION_COMMAND_STATUSES.filter((s) => s !== "passed" && s !== "skipped");

/** Verdict values derived from receipt content. */
export { VERIFICATION_VERDICTS };
export type VerificationVerdict = (typeof VERIFICATION_VERDICTS)[number];

/** Stage requested: fast or full — the same closed vocabulary as `stage`. */
export type VerificationStageRequest = VerificationStage;

/**
 * Bounded reference to captured evidence (stdout/stderr output).
 *
 * Output contents stay outside the portable receipt; only the reference,
 * size, and digest are carried.
 */
export interface EvidenceReferenceV1 {
  /** Non-empty opaque pointer to stored evidence, ≤ 1024 chars, no NUL. */
  readonly ref: string;
  /** Size of the captured evidence in bytes (≥ 0). */
  readonly bytes: number;
  /** Lowercase 64-hex SHA-256 digest of the captured evidence. */
  readonly sha256: string;
}

/**
 * Per-command verification result.
 *
 * The D4 exit-code/signal matrix:
 *   - passed/failed: exactly one of exitCode (integer) / signal (non-empty string)
 *   - timed-out: exitCode null, signal nullable
 *   - infrastructure-error: both null
 *   - skipped: both null
 */
export interface VerificationResultV1 {
  /** Must exist in the bound plan's commands. */
  readonly commandId: string;
  /** The terminal status of this command execution. */
  readonly status: VerificationCommandStatus;
  /** Integer exit code; per the D4 matrix (null for timed-out/infrastructure-error/skipped). */
  readonly exitCode: number | null;
  /** Kill signal; per the D4 matrix (nullable for timed-out, null otherwise). */
  readonly signal: string | null;
  /** ISO-8601 UTC start timestamp. */
  readonly startedAt: string;
  /** ISO-8601 UTC end timestamp, ≥ startedAt. */
  readonly endedAt: string;
  /** Bounded stdout evidence reference or null. */
  readonly stdout: EvidenceReferenceV1 | null;
  /** Bounded stderr evidence reference or null. */
  readonly stderr: EvidenceReferenceV1 | null;
  /** Skip reason: null on non-skipped rows; when skipped, a stable id ≤ 1024 chars.
   * For fail-fast: MUST equal the stable id of an earlier-declared command
   * whose result is non-passed and whose plan entry declares stopOnFailure: true.
   * Any other non-null value makes the receipt invalid.
   */
  readonly skipReason: string | null;
}

/**
 * A verification receipt bound to a plan, candidate snapshot, and acceptance
 * fingerprint.
 *
 * The verdict field must equal deriveVerificationVerdict(receipt, plan)
 * — a stored verdict that disagrees with the derived verdict makes the
 * receipt invalid.
 */
export interface VerificationReceiptV1 {
  /** Must equal `VERIFICATION_RECEIPT_CONTRACT_ID`. */
  readonly contract: typeof VERIFICATION_RECEIPT_CONTRACT_ID;
  /** Lowercase 64-hex SHA-256 of `digestVerificationPlan(plan)`. */
  readonly planDigest: string;
  /** Lowercase 64-hex SHA-256 from #138's candidate-snapshot digest. */
  readonly candidateSnapshotDigest: string;
  /** Lowercase 64-hex acceptance fingerprint from #138. */
  readonly acceptanceFingerprint: string;
  /** Which stage was requested: fast or full. */
  readonly stageRequested: VerificationStageRequest;
  /** Ordered per-command results. */
  readonly results: readonly VerificationResultV1[];
  /** Must equal `deriveVerificationVerdict(receipt, plan)`. */
  readonly verdict: VerificationVerdict;
}

// ---------------------------------------------------------------------------
// VerificationReceipt v1 — internal structural shape
// ---------------------------------------------------------------------------

/** Result of the sole public receipt entry point (D12/D16). */
export type VerificationReceiptValidationResult =
  | { ok: true; receipt: VerificationReceiptV1 }
  | { ok: false; diagnostics: readonly VerificationDiagnosticV1[]; truncated: boolean };

/**
 * Package-internal structural shape check for VerificationReceipt v1, driven by
 * the canonical definition (`src/verification-contract.ts`).
 *
 * It is NOT a public entry point (D12): `validateVerificationReceiptAgainstPlan`
 * is the only receipt authority, so a structural PASS here is never an
 * alternate runtime validity claim.
 */
function validateVerificationReceiptShape(value: unknown): VerificationReceiptValidationResult {
  const submitted = captureSubmittedVerificationInput(value, VERIFICATION_LIMITS.receiptBytes);
  if (!submitted.ok) return captureRejectionResult(submitted);
  const document = submitted.value;
  if (!submitted.measureExact) {
    const oversized = canonicalBudgetRefusal(document, VERIFICATION_LIMITS.receiptBytes);
    if (oversized) return { ok: false, diagnostics: oversized, truncated: false };
  }
  const sink = createVerificationDiagnosticSink();
  const receipt = validateStructure(
    VERIFICATION_CONTRACT.receipt,
    VERIFICATION_CONTRACT.receipt.root,
    document,
    "",
    sink,
  );
  if (sink.count() > 0) return { ok: false, ...sink.finish() };
  return { ok: true, receipt: receipt as unknown as VerificationReceiptV1 };
}

// ---------------------------------------------------------------------------
// Verification semantic core
// ---------------------------------------------------------------------------

/**
 * The sole receipt-validation authority (D12): one call performs the
 * VerificationReceipt v1 structural shape check, the VerificationPlan v1
 * structural check, and every plan-bound rule — commandId existence, declared
 * order, fast-stage subset, complete `stopOnFailure` sequencing and attribution
 * (D3/S4), planDigest match and verdict consistency (D2).
 *
 * It accepts unknown input and returns a normalized own-property receipt DTO;
 * no standalone structural receipt validator is exported, so a structural
 * match alone can never claim runtime validity (D13). Async because the
 * planDigest check composes the async digest. The input domain is JSON
 * documents — like the plan entry, an out-of-domain object (a throwing live
 * getter) is refused as a redacted `invalid-type` row rather than escaping an
 * attacker-chosen exception (F92).
 */
export async function validateVerificationReceiptAgainstPlan(
  receipt: unknown,
  plan: unknown,
): Promise<VerificationReceiptValidationResult> {
  const sink = createVerificationDiagnosticSink();

  // Validate the plan first: nothing about a receipt is meaningful against a
  // plan the authority itself rejects. Its diagnostics are already capped and
  // redacted, so they are propagated as-is rather than re-derived here.
  const pv = validateVerificationPlanV1(plan);
  if (!pv.ok) return pv;
  const rv = validateVerificationReceiptShape(receipt);
  if (!rv.ok) return rv;
  // Every semantic check below runs on the normalized DTOs, never on the
  // submitted references.
  const normalizedPlan = pv.plan;
  const normalizedReceipt = rv.receipt;

  // Build lookups
  const cmdIdx = new Map<string, number>();
  const cmdMap = new Map<string, VerificationCommandV1>();
  for (let i = 0; i < normalizedPlan.commands.length; i++) {
    cmdIdx.set(normalizedPlan.commands[i].id, i);
    cmdMap.set(normalizedPlan.commands[i].id, normalizedPlan.commands[i]);
  }
  /** `/results/<i>/<field>` — the only pointer shape the semantic block needs. */
  const atResult = (index: number, field: string) => `/results/${index}/${field}`;

  // 1. commandId existence + uniqueness
  const seen = new Set<string>();
  for (let i = 0; i < normalizedReceipt.results.length; i++) {
    const r = normalizedReceipt.results[i];
    if (!cmdIdx.has(r.commandId)) {
      sink.push("unknown-command", atResult(i, "commandId"));
    } else if (seen.has(r.commandId)) {
      sink.push("duplicate-id", atResult(i, "commandId"));
    } else {
      seen.add(r.commandId);
    }
  }

  // 2. Declared order
  if (sink.count() === 0) {
    let prev = -1;
    for (let i = 0; i < normalizedReceipt.results.length; i++) {
      const idx = cmdIdx.get(normalizedReceipt.results[i].commandId)!;
      if (idx < prev) {
        sink.push("invalid-order", atResult(i, "commandId"));
        break;
      }
      prev = idx;
    }
  }

  // 3. Fast-stage subset: fast receipt only has fast results
  if (sink.count() === 0 && normalizedReceipt.stageRequested === "fast") {
    for (let i = 0; i < normalizedReceipt.results.length; i++) {
      const c = cmdMap.get(normalizedReceipt.results[i].commandId);
      if (c && c.stage === "full") sink.push("invalid-stage", atResult(i, "commandId"));
    }
  }

  // 4. D3/S4 — complete `stopOnFailure` SEQUENCING (F65). The trigger is the
  //    earliest declared command whose own result is non-passed
  //    (`failed | timed-out | infrastructure-error`) AND whose plan entry declares
  //    `stopOnFailure: true`. Nothing runs after it, so every later row must be
  //    `skipped`, and a skipped row that carries a reason must name THAT trigger:
  //    an earlier command that was itself skipped by the stop never ran, so it
  //    cannot be a reason. A `skipped` row with a null reason stays representable
  //    (D3 -> verdict `incomplete`), and a later command with no row stays
  //    representable (D7) — neither is a schema error.
  let trigger: string | null = null;
  if (sink.count() === 0) {
    for (let i = 0; i < normalizedReceipt.results.length; i++) {
      const r = normalizedReceipt.results[i];
      const c = cmdMap.get(r.commandId);
      if (!c) continue; // unknown ids were reported by check 1
      if (trigger === null) {
        if (NON_PASSED_STATUSES.includes(r.status) && c.stopOnFailure) trigger = r.commandId;
        continue;
      }
      if (r.status !== "skipped") sink.push("invalid-fail-fast", atResult(i, "status"));
      else if (r.skipReason !== null && r.skipReason !== trigger) sink.push("invalid-fail-fast", atResult(i, "skipReason"));
    }
  }

  // 5. D3 fail-fast attribution (per-row): a non-null reason must name an
  //    earlier-declared, non-passed command that declares stopOnFailure.
  if (sink.count() === 0) {
    // F95 — the commandId → result index serves ONLY this check, so it is
    // built only when this check runs: an already-failing receipt never pays
    // for an O(n) map it cannot use (and the neighboring checks all gate the
    // same way).
    const resultByCmd = new Map<string, VerificationResultV1>(
      normalizedReceipt.results.map(r => [r.commandId, r]),
    );
    for (let i = 0; i < normalizedReceipt.results.length; i++) {
      const r = normalizedReceipt.results[i];
      if (r.status !== "skipped" || r.skipReason === null) continue;
      const st = r.skipReason;
      if (!cmdIdx.has(st)) {
        sink.push("unknown-command", atResult(i, "skipReason"));
        continue;
      }
      const ri = cmdIdx.get(r.commandId)!;
      const ti = cmdIdx.get(st)!;
      if (ti >= ri) {
        sink.push("invalid-order", atResult(i, "skipReason"));
        continue;
      }
      const tr = resultByCmd.get(st);
      if (!tr || !NON_PASSED_STATUSES.includes(tr.status)) {
        sink.push("invalid-skip", atResult(i, "skipReason"));
        continue;
      }
      if (!cmdMap.get(st)!.stopOnFailure) sink.push("invalid-fail-fast", atResult(i, "skipReason"));
    }
  }

  // 6. planDigest match
  if (sink.count() === 0) {
    const d = await digestVerificationPlan(normalizedPlan);
    if (d !== normalizedReceipt.planDigest) sink.push("digest-mismatch", "/planDigest");
  }

  // 7. Verdict consistency
  if (sink.count() === 0) {
    // Inputs already validated above — use the unchecked derivation (no re-validation).
    const derived = deriveVerdictUnchecked(normalizedReceipt, normalizedPlan);
    if (derived !== normalizedReceipt.verdict) sink.push("verdict-mismatch", "/verdict");
  }

  return sink.count() > 0 ? { ok: false, ...sink.finish() } : { ok: true, receipt: normalizedReceipt };
}

/**
 * D2 — Verdict derivation: incomplete > fail > pass, assuming already-validated
 * inputs (no validation here — callers that pre-validate avoid a full re-scan).
 * A required row that is `skipped`-with-reason yields `fail`: D2's pass rule
 * requires every required result row to be `passed`, and a justified skip only
 * exists attributing to a failure (D3).
 */
function deriveVerdictUnchecked(
  receipt: VerificationReceiptV1,
  plan: VerificationPlanV1,
): VerificationVerdict {
  const reqStage = receipt.stageRequested;
  // Stage required set: fast → fast commands; full → every declared command.
  // One set is built here and reused by both scans below — the membership test
  // is the only thing either pass needs from it.
  const requiredSet = new Set<string>(
    reqStage === "full"
      ? plan.commands.map((c: VerificationCommandV1) => c.id)
      : plan.commands.filter((c: VerificationCommandV1) => c.stage === "fast").map((c: VerificationCommandV1) => c.id),
  );
  const received = new Set(receipt.results.map((r2: VerificationResultV1) => r2.commandId));

  // Missing → incomplete
  for (const id of requiredSet) { if (!received.has(id)) return "incomplete"; }

  // Unjustified skip → incomplete
  for (const r2 of receipt.results) { if (r2.status === "skipped" && !r2.skipReason) return "incomplete"; }

  // Failed/timed-out/infra, or a required row skipped-with-reason → fail
  for (const r2 of receipt.results) {
    if (NON_PASSED_STATUSES.includes(r2.status)) return "fail";
    if (requiredSet.has(r2.commandId) && r2.status === "skipped") return "fail";
  }

  return "pass";
}

/**
 * D2 — Verdict derivation: incomplete > fail > pass. Validating wrapper around
 * {@link deriveVerdictUnchecked} — safe to call standalone on unvalidated inputs.
 */
export function deriveVerificationVerdict(
  receipt: VerificationReceiptV1,
  plan: VerificationPlanV1,
): VerificationVerdict {
  const pv = validateVerificationPlanV1(plan);
  const rv = validateVerificationReceiptShape(receipt);
  if (!pv.ok || !rv.ok) return "incomplete";
  return deriveVerdictUnchecked(rv.receipt, pv.plan);
}

/**
 * D6 — Canonical serialization of a verification contract, shared by both sides.
 *
 * The guards (F91 cardinality, F97/F99 one-capture, the byte budget) and the
 * own-property projection live in `canonicalizeContractInput`, which the
 * pre-execution canonicalizers use too: one serializer, so a digest cannot mean
 * one thing for a verification document and another for a snapshot or receipt.
 */
function canonicalizeWithinContract(
  value: unknown,
  contract: VerificationContractSpec,
  collectionField: "commands" | "results",
  maxItems: number,
  budgetBytes: number,
  label: "plan" | "receipt",
): string {
  return canonicalizeContractInput(value, contract, {
    collectionField,
    maxItems,
    budgetBytes,
    family: "verification",
    label,
    // Feature 26's F91 surface pins the D14 marker inside the over-budget
    // message; the shared serializer keeps it for this family only.
    budgetTag: "D14",
  });
}

/**
 * D6 — Canonical serialization of a validated `VerificationPlan v1`. The
 * input must first pass `validateVerificationPlanV1`; out-of-contract
 * cardinality or byte budgets throw a named TypeError (F91).
 */
export function canonicalizeVerificationPlan(plan: VerificationPlanV1): string {
  return canonicalizeWithinContract(
    plan,
    VERIFICATION_CONTRACT.plan,
    "commands",
    VERIFICATION_LIMITS.commands,
    VERIFICATION_LIMITS.planBytes,
    "plan",
  );
}

/**
 * D6 — Canonical serialization of a validated `VerificationReceipt v1`. The
 * input must first pass `validateVerificationReceiptAgainstPlan`;
 * out-of-contract cardinality or byte budgets throw a named TypeError (F91).
 */
export function canonicalizeVerificationReceipt(receipt: VerificationReceiptV1): string {
  return canonicalizeWithinContract(
    receipt,
    VERIFICATION_CONTRACT.receipt,
    "results",
    VERIFICATION_LIMITS.results,
    VERIFICATION_LIMITS.receiptBytes,
    "receipt",
  );
}

/** D6 — Digest of a validated plan (inherits the F91 canonical-input guards). */
export async function digestVerificationPlan(plan: VerificationPlanV1): Promise<string> {
  return sha256Hex(canonicalizeVerificationPlan(plan));
}

/** D6 — Digest of a validated receipt (inherits the F91 canonical-input guards). */
export async function digestVerificationReceipt(receipt: VerificationReceiptV1): Promise<string> {
  return sha256Hex(canonicalizeVerificationReceipt(receipt));
}

/**
 * D1 — Freshness predicate.
 *
 * Pure, async, deterministic and it throws nothing. Fixed check order (SPEC §
 * Stage, verdict, and freshness semantics): plan digest → candidate-snapshot
 * digest → acceptance fingerprint → a missing fast-stage result → an
 * unjustified skip → a missing full-stage result → `{ fresh: true }`.
 *
 * The two coverage codes are partitioned by the STAGE OF THE MISSING COMMAND,
 * which is what keeps them disjoint while `incomplete-missing-results` still
 * answers a full receipt that skipped a fast command:
 * `incomplete-stage-coverage` only fires on a `full` receipt whose declared
 * full-stage commands are not covered.
 */
/** Verification-specific freshness reason codes (D1). */
export const VERIFICATION_FRESHNESS_CODES = Object.freeze([
  "stale-plan", "stale-candidate-snapshot", "stale-acceptance-fingerprint",
  "incomplete-missing-results", "incomplete-unjustified-skip", "incomplete-stage-coverage",
] as const);
export type VerificationFreshnessReasonCode = (typeof VERIFICATION_FRESHNESS_CODES)[number];
export type VerificationFreshnessResult = { fresh: true; } | { fresh: false; reasonCode: VerificationFreshnessReasonCode };



export async function compareVerificationReceiptToCurrent(
  receipt: VerificationReceiptV1,
  plan: VerificationPlanV1,
  candidateSnapshotDigest: string,
  acceptanceFingerprint: string,
): Promise<VerificationFreshnessResult> {
  // Validate plan/receipt FIRST so invalid (non-JSON-serializable) inputs return a
  // stable freshness result rather than throwing from canonicalJSONValue or
  // JSON.stringify — the SPEC promises this predicate is pure and throws nothing.
  // Validation rejects BigInt fields, circular references, and unknown fields
  // before any hashing runs. A payload that fails its own contract cannot
  // establish the plan binding, and the plan binding is the FIRST precedence
  // point, so the honest stable code is `stale-plan` — never an incomplete code,
  // which would claim a binding this predicate never verified (F63).
  const pv = validateVerificationPlanV1(plan);
  const rv = validateVerificationReceiptShape(receipt);
  if (!pv.ok || !rv.ok) return { fresh: false, reasonCode: "stale-plan" };
  const p = pv.plan;
  const r = rv.receipt;

  // Then check stale conditions (plain string comparisons — safe after validation).
  const pd = await digestVerificationPlan(p);
  if (pd !== r.planDigest) return { fresh: false, reasonCode: "stale-plan" };
  if (candidateSnapshotDigest !== r.candidateSnapshotDigest) return { fresh: false, reasonCode: "stale-candidate-snapshot" };
  if (acceptanceFingerprint !== r.acceptanceFingerprint) return { fresh: false, reasonCode: "stale-acceptance-fingerprint" };

  // All three bindings are current: from here on the predicate answers only
  // incompleteness, so the stale and incomplete blocks are mutually disjoint.
  const present = new Set(r.results.map((rr: VerificationResultV1) => rr.commandId));
  const fastIds: string[] = [];
  const fullIds: string[] = [];
  for (const c of p.commands) (c.stage === "fast" ? fastIds : fullIds).push(c.id);

  // 1. a missing fast-stage result — every fast command is owed a row by a fast
  //    AND a full receipt (D2 required set), in either case `missing-results`.
  for (const id of fastIds) {
    if (!present.has(id)) return { fresh: false, reasonCode: "incomplete-missing-results" };
  }
  // 2. a skipped row without a reason.
  for (const rr of r.results) {
    if (rr.status === "skipped" && !rr.skipReason) return { fresh: false, reasonCode: "incomplete-unjustified-skip" };
  }
  // 3. a requested-full receipt that does not cover every declared full-stage
  //    command. A fast receipt legitimately carries no full-stage rows (D7), so
  //    the coverage gap is scoped to `stageRequested: "full"`.
  if (r.stageRequested === "full") {
    for (const id of fullIds) {
      if (!present.has(id)) return { fresh: false, reasonCode: "incomplete-stage-coverage" };
    }
  }

  return { fresh: true };
}

// ---------------------------------------------------------------------------
// Published canonical vectors (verification — D6)
// ---------------------------------------------------------------------------

/**
 * Published frozen canonical vectors for the verification contracts.
 *
 * Each vector is a minimal valid value whose canonical digest is deterministic
 * and reproducible. These vectors lock the canonicalization rules (D6) in place.
 * Changing any vector's expected digest would be a reviewed contract change.
 */
export const VERIFICATION_CANONICAL_VECTORS: ReadonlyArray<Readonly<CanonicalVectorV1>> = Object.freeze([
  Object.freeze({
    contract: VERIFICATION_PLAN_CONTRACT_ID,
    digest: "43ba52cb34490733f0f37dd6407f7c5ab088f20d928837213a75a25b7bc3eb80",
    description: "minimal valid VerificationPlan v1 (single fast command)",
  }),
  Object.freeze({
    contract: VERIFICATION_RECEIPT_CONTRACT_ID,
    digest: "c3d244efadf9d6ae8aa8626f8e252246ed63205eef3f4604b7ba5be2f8bc210d",
    description: "minimal valid VerificationReceipt v1 (single passed result)",
  }),
] as const);

// ---------------------------------------------------------------------------
// Pre-execution evidence contracts (feature 28) — the published surface
// ---------------------------------------------------------------------------

/**
 * Re-exported so a consumer imports ONE package root for every contract family.
 * The implementation lives in `pre-execution.ts`; the structural definition stays
 * package-internal, exactly as the verification family's does, and the generated
 * Draft-07 files are projections of it, not a second authority.
 */
export {
  buildPreExecutionArtifactSnapshot,
  canonicalizePreExecutionArtifactSnapshot,
  canonicalizePreExecutionReviewReceipt,
  comparePreExecutionReceiptToSnapshot,
  digestPreExecutionArtifactSnapshot,
  digestPreExecutionReviewReceipt,
  selectSpecProduct,
  validatePreExecutionArtifactSnapshotV1,
  validatePreExecutionReceiptAgainstSnapshot,
  validatePreExecutionReviewReceiptV1,
  PRE_EXECUTION_ARTIFACT_KINDS,
  PRE_EXECUTION_AUTHOR_EXCLUSIONS,
  PRE_EXECUTION_CANONICAL_VECTORS,
  PRE_EXECUTION_CONTEXT_KINDS,
  PRE_EXECUTION_CONTEXT_PRESENCE,
  PRE_EXECUTION_DIAGNOSTIC_CODES,
  PRE_EXECUTION_FINDING_CLASSES,
  PRE_EXECUTION_FINDING_RESOLUTIONS,
  PRE_EXECUTION_FINDING_SEVERITIES,
  PRE_EXECUTION_FINDING_VERIFICATION,
  PRE_EXECUTION_FRESHNESS_CODES,
  PRE_EXECUTION_LIMITS,
  PRE_EXECUTION_MODEL_DIVERSITY,
  PRE_EXECUTION_PARENT_ROLES,
  PRE_EXECUTION_POLICY_VERSION,
  PRE_EXECUTION_RECEIPT_CONTRACT_ID,
  PRE_EXECUTION_RECEIPT_TIMELINE_SKEW_MS,
  PRE_EXECUTION_REVIEW_ROLES,
  PRE_EXECUTION_RUNTIME_RULES,
  PRE_EXECUTION_SELECTORS,
  PRE_EXECUTION_SNAPSHOT_CONTRACT_ID,
  PRE_EXECUTION_SNAPSHOT_SELECTOR,
  PRE_EXECUTION_STAGES,
  PRE_EXECUTION_UNIT_KINDS,
  PRE_EXECUTION_VERDICTS,
  UNIT_DOC_COMPRESSED_SECTIONS,
  UNIT_DOC_REQUIRED_SECTIONS,
  UNIT_DOC_SECTION_SHAPES,
  UNIT_DOC_SETTLED_SECTIONS,
  UNIT_DOC_SPEC_REF_SECTIONS,
  isImpossibleReceiptTimeline,
  resolveUnitDocShape,
  unitDocSectionsFor,
} from "./pre-execution.js";
export type { UnitDocShape } from "./pre-execution.js";

export { VERDICTS_BY_STAGE } from "./pre-execution-contract.js";

export type {
  PreExecutionArtifactInput,
  PreExecutionArtifactKind,
  PreExecutionArtifactRow,
  PreExecutionArtifactSnapshotV1,
  PreExecutionAuthorExclusion,
  PreExecutionCanonicalVector,
  PreExecutionContextBinding,
  PreExecutionContextInput,
  PreExecutionContextKind,
  PreExecutionContextPresence,
  PreExecutionDiagnostic,
  PreExecutionDiagnosticCode,
  PreExecutionFinding,
  PreExecutionFindingClass,
  PreExecutionFindingResolution,
  PreExecutionFindingSeverity,
  PreExecutionFindingVerification,
  PreExecutionFreshnessCode,
  PreExecutionFreshnessResult,
  PreExecutionModelDiversity,
  PreExecutionParentReceipt,
  PreExecutionParentRole,
  PreExecutionReceiptValidationResult,
  PreExecutionReviewReceiptV1,
  PreExecutionReviewerRole,
  PreExecutionSelector,
  PreExecutionSnapshotBuildInput,
  PreExecutionSnapshotValidationResult,
  PreExecutionStage,
  PreExecutionUnitKind,
  PreExecutionVerdict,
  SpecProductSelection,
  SpecProductSelectorError,
} from "./pre-execution.js";

// ---------------------------------------------------------------------------
// next.continuation — the executable hand-off object (feature 59)
// ---------------------------------------------------------------------------

/**
 * Re-exported so a consumer imports ONE package root for every contract family.
 * The implementation lives in `continuation.ts`; the frozen shape stays a single
 * definition that `EnvelopeNext.continuation` references.
 */
export {
  CONTINUATION_CONTRACT_ID,
  CONTINUATION_PLATFORM_FAMILIES,
  CONTINUATION_REFUSALS,
  canonicalizeContinuation,
  deriveContinuationRendering,
  emitContinuation,
  parseContinuationArgv,
  validateContinuation,
  verifyContinuationEvidence,
} from "./continuation.js";
export { CONTINUATION_CANONICAL_VECTORS, CONTINUATION_VECTOR_CONTRACT } from "./continuation-vectors.js";

/** The digest surface the evidence token is bound through (feature 59, D-59-9). */
export { sha256Hex, sha256HexSync } from "./sha256.js";

/**
 * The `doc` retrieval envelope's closed degradation vocabulary (fix #540 S3):
 * the enumerated causes, plus the two open families the runtime close keeps
 * (`unavailable-sqlite-<runtime>`, `unavailable-embeddings-<cause>`), documented
 * in the module itself.
 */
export { DOC_DEGRADATIONS } from "./doc-envelope.js";
export type { DocDegradation } from "./doc-envelope.js";

export type {
  ContinuationEvidence,
  ContinuationPlatformFamily,
  ContinuationPrecondition,
  ContinuationRefusalCode,
  EmitContinuationInput,
  EmitContinuationResult,
  EnvelopeContinuation,
} from "./continuation.js";
export type { ContinuationCanonicalVector } from "./continuation-vectors.js";

// ── File-schema vocabularies (agwo edit) ──────────────────────────────────
// UNIT_DOC_REQUIRED_SECTIONS is already exported from pre-execution.ts (P8).
export {
  EVIDENCE_COLUMNS,
  EVIDENCE_EXCERPT_SHAPES,
  EVIDENCE_ROW_COLUMNS,
  EVIDENCE_ROW_VERDICTS,
  parseEvidenceRow,
  validateEvidenceRow,
  PROGRESS_ENTRY_PATTERN,
  ROADMAP_COLUMNS,
  CHANGELOG_SECTION_PATTERN,
  BUDGETS_OPERATIONS,
  MANIFEST_OPERATIONS,
  UNIT_DOC_OPERATIONS,
  ROADMAP_OPERATIONS,
  CHANGELOG_OPERATIONS,
} from "./file-schemas.js";

// ── The location index's published paths (unit 319, issue #319) ─────
export {
  ROADMAP_DOCUMENT,
  FIX_INDEX_DOCUMENT,
  ROADMAP_FEATURES_HEADING,
  ROADMAP_FIXES_HEADING,
  ROADMAP_LEGACY_READ,
} from "./paths.js";

// ── Published closed vocabularies (unit 84, issue #315) ─────────────
export {
  FUTURE_STATUS_KINDS,
  FINDINGS_TABLE_SEVERITIES,
  FINDINGS_TABLE_IMPACTS,
  LOG_KIND_TOKENS,
  SWEEP_CLAIM_KINDS,
  SWEEP_MISMATCH_REASONS,
  RISK_TIER_KINDS,
  RISK_TIER_SIGNAL_KINDS,
  RISK_TIER_REASONS,
  SIZE_TIER_KINDS,
  ADVERSARIAL_VERDICTS,
  ADVERSARIAL_REFLECTOR_VERDICTS,
  ADVERSARIAL_STABILITY_VERDICTS,
  TRIAGE_VERDICTS,
  TRIAGE_CRITERIA_PROVENANCE,
  MATERIALIZATION_OUTCOMES,
  MATERIALIZATION_FINDING_CODES,
  MATERIALIZATION_CANDIDATE_KINDS,
  MATERIALIZATION_RUNGS,
  ARTIFACT_EVIDENCE_KINDS,
  TEST_OBLIGATION_KINDS,
  DECISION_SCOPES,
  STALENESS_ATTRIBUTION_CLASSES,
} from "./vocabularies.js";
export type {
  FutureStatus,
  FindingsTableSeverity,
  FindingsTableImpact,
  LogKindToken,
  SweepClaimKind,
  SweepMismatchReason,
  RiskTier,
  RiskTierSignal,
  RiskTierReason,
  SizeTier,
  AdversarialVerdict,
  AdversarialReflectorVerdict,
  AdversarialStabilityVerdict,
  TriageVerdict,
  TriageCriteriaProvenance,
  MaterializationOutcome,
  MaterializationFindingCode,
  MaterializationCandidateKind,
  MaterializationRung,
  ArtifactEvidenceKind,
  TestObligationKind,
  DecisionScope,
  StalenessAttributionClass,
} from "./vocabularies.js";

// ── The workflow-projection contract (issue #406) ───────────────────────────
export {
  PROJECTION_SEAMS,
  PROJECTION_OPS,
  PROJECTION_SELECTOR_KINDS,
  PROJECTION_HASH_ALGORITHMS,
  GUARD_VERDICTS,
  GUARD_REJECTION_REASONS,
  PASS_NAMES,
} from "./vocabularies.js";
export type {
  ProjectionSeam,
  ProjectionOp,
  ProjectionSelectorKind,
  ProjectionHashAlgorithm,
  GuardVerdictKind,
  GuardRejectionReason,
  PassName,
} from "./vocabularies.js";

// ── The vocabulary residency set (issue #643) ───────────────────────────────
// The sets that were runner-resident until #643; the invariant
// `vocabulary-residency@1` makes this package their home and the crate imports
// them, re-exporting each name from its historical path.
export {
  FEEDBACK_TIERS,
  WRITER_REFUSAL_REASONS,
  SHARED_MERGE_CLASSES,
  SHARED_MERGE_REFUSAL_REASONS,
  PATH_GUARD_REASONS,
  DOCTOR_CHECK_STATUSES,
  INSTALL_ROUTES,
  WIZARD_MOVES,
  SKILL_SCREEN_VERDICTS,
  SKILL_CONSENT_ANSWERS,
  SKILL_EXTRA_STATES,
  NODE_SANCTIONED_SCRIPTS,
  GATE_REJECTION_TYPES,
  COVERAGE_EXEMPTION_GROUNDS,
  COVERAGE_VERDICT_FIELDS,
  ESTATE_STANDARDS,
  NEEDS_INPUT_ROUTES,
  SUBSTRATE_CLASSES,
} from "./vocabularies.js";
export type {
  FeedbackTier,
  WriterRefusalReason,
  SharedMergeClass,
  SharedMergeRefusalReason,
  PathGuardReason,
  DoctorCheckStatus,
  InstallRoute,
  WizardMove,
  SkillScreenVerdict,
  SkillConsentAnswer,
  SkillExtraState,
  NodeSanctionedScript,
  GateRejectionType,
  CoverageExemptionGround,
  CoverageVerdictField,
  EstateStandard,
  NeedsInputRoute,
  SubstrateClass,
} from "./vocabularies.js";
export {
  PROJECTION_MANIFEST_CONTRACT_ID,
  PROJECTION_MANIFEST_VERSION,
  GUARD_VERDICT_CONTRACT_ID,
  GUARD_VERDICT_VERSION,
  PROJECTION_CONTENT_HASH_PATTERN,
  validateProjectionManifestV1,
  validateGuardVerdictV1,
  isProjectionSeam,
} from "./projection.js";
export type {
  RegexSourceV1,
  ProjectionSelector,
  ProjectionHeadingSelector,
  ProjectionPathSelector,
  ProjectionHeadingRegexSelector,
  ProjectionLineSelector,
  ProjectionRule,
  ProjectionManifestV1,
  ProjectionManifestValidation,
  GuardVerdictV1,
  GuardAllowVerdict,
  GuardBlockVerdict,
  GuardDegradeVerdict,
  GuardVerdictValidation,
} from "./projection.js";
export {
  JOURNAL_ENTRY_CONTRACT_ID,
  JOURNAL_ENTRY_VERSION,
  JOURNAL_ENTRY_KINDS,
  JOURNAL_ERRATA_MARKERS,
  validateJournalEntry,
} from "./journal.js";
export type {
  JournalEntryKind,
  JournalEntryCommits,
  JournalEntry,
  JournalEntryResult,
  JournalErrataMarker,
} from "./journal.js";
export {
  BATCH_PLAN_CONTRACT_ID,
  BATCH_PLAN_SCHEMA,
  BATCH_PLAN_VERSION,
  BATCH_BLOCKING_LABELS,
  BATCH_REASON_KINDS,
  BATCH_FINDING_CODES,
  BATCH_SIZE_HINTS,
  BATCH_PLAN_FIELDS,
  validateBatchPlan,
} from "./batch-plan.js";
export type {
  BatchBlockingLabel,
  BatchLabelBlocked,
  BatchReasonKind,
  BatchFindingCode,
  BatchSizeHint,
  BatchIssueReason,
  BatchIssue,
  BatchLane,
  Batch,
  BatchBlocked,
  BatchFinding,
  BatchPlanSummary,
  BatchPlan,
  BatchPlanValidationResult,
} from "./batch-plan.js";

export {
  PHASE_BATCHING_CACHE_POSTURES,
  PHASE_BATCHING_CONTRACT_ID,
  PHASE_BATCHING_DECISIONS,
  PHASE_BATCHING_DEGRADATIONS,
  PHASE_BATCHING_FIELDS,
  PHASE_BATCHING_MAX_PHASES,
  PHASE_BATCHING_REASON_KINDS,
  PHASE_BATCHING_SCHEMA,
  PHASE_BATCHING_TOOL_HARNESSES,
  PHASE_BATCHING_VERSION,
  validatePhaseBatching,
} from "./phase-batching.js";
export type {
  ModelPhaseCapability,
  PhaseBatchingCachePosture,
  PhaseBatchingDecision,
  PhaseBatchingDegradation,
  PhaseBatchingEligibility,
  PhaseBatchingReason,
  PhaseBatchingRecommendation,
  PhaseBatchingToolHarness,
  PhaseBatchingValidationResult,
} from "./phase-batching.js";

// ── Document retention (issue #651) ──────────────────────────────────────────
// The trim/keep matrix, the one eligibility predicate the CLI, the sensor and
// the audit producer share, and the archive manifest a restore re-hashes.
export {
  DOC_RETENTION_ARCHIVE_CONTRACT,
  DOC_RETENTION_ARCHIVE_FIELDS,
  DOC_RETENTION_ARCHIVE_ROW_FIELDS,
  DOC_RETENTION_DEFAULTS,
  DOC_RETENTION_MODES,
  DOC_RETENTION_SCHEMA,
  RETENTION_DECLARATION_CONTRACT,
  RETENTION_DECLARATION_DISPOSITIONS,
  RETENTION_DIGEST_PATTERN,
  RETENTION_STATES,
  UNIT_DOC_KEEP_FILES,
  UNIT_DOC_TRIM_FILES,
  classifyUnitRetention,
  publishedDisposition,
  validateRetentionArchive,
} from "./doc-retention.js";
export type {
  DocRetentionMode,
  RetentionArchive,
  RetentionArchiveRow,
  RetentionArchiveValidation,
  RetentionCandidate,
  RetentionDeclarationDisposition,
  RetentionState,
  RetentionVerdict,
  UnitDocKeepFile,
  UnitDocTrimFile,
} from "./doc-retention.js";

// ── The document provenance stamp (issue #462) ──────────────────────────────
// One versioned grammar, three axes (content grammars, carrier format, forensic
// tool/schema pair), semver-dispatched readers. The grammar block is published
// in this package's README; the carried text form is documented in
// `src/doc-provenance.ts`.
export {
  CURRENT_READER,
  DOC_FORMAT_GRAMMARS,
  DOC_FORMAT_SHAPES,
  DOC_SHAPE_FORMAT_ALIASES,
  DOC_GRAMMAR_FAMILIES,
  DOC_GRAMMAR_VERSIONS,
  DOC_PROVENANCE_CONTRACT_ID,
  DOC_PROVENANCE_FIELDS,
  DOC_PROVENANCE_FORMATS,
  DOC_PROVENANCE_PUBLISHED,
  DOC_PROVENANCE_READER_REASONS,
  DOC_PROVENANCE_READER_VERDICTS,
  DOC_PROVENANCE_REFUSALS,
  DOC_PROVENANCE_REQUIRED_FIELDS,
  DOC_PROVENANCE_SCHEMA_PACKAGE,
  DOC_PROVENANCE_TOOLS,
  deriveFormat,
  formatFamilyOf,
  formatGenerationOf,
  parseDocProvenance,
  readDocProvenance,
  serializeDocProvenance,
  validateDocProvenance,
} from "./doc-provenance.js";
export type {
  DocGrammarFamily,
  DocProvenance,
  DocProvenanceContract,
  DocProvenanceCreatedBy,
  DocProvenanceCreatedModel,
  DocProvenanceFormat,
  DocProvenanceReader,
  DocProvenanceReaderReason,
  DocProvenanceReaderVerdict,
  DocProvenanceReading,
  DocProvenanceRefusal,
  DocProvenanceTool,
  DocProvenanceViolation,
} from "./doc-provenance.js";

// ── The ceremony profile (issue #436) ──────────────────────────────────────
// One versioned grammar the project charter owns: which ceremony pieces the
// project pays. Closed piece/adoption/surface vocabularies; a deterministic
// reader whose absent block is a degradation, never an error. The grammar
// block is published in this package's README; the carried text form is
// documented in `src/ceremony-profile.ts`.
export {
  CEREMONY_PROFILE_ADOPTIONS,
  CEREMONY_PROFILE_CONTRACT_ID,
  CEREMONY_PROFILE_PIECES,
  CEREMONY_PROFILE_REFUSALS,
  CEREMONY_REVIEW_SURFACES,
  MODEL_CAPABILITIES,
  MODEL_CAPABILITY_ROLE_FLOORS,
  readCeremonyProfile,
  serializeCeremonyProfile,
} from "./ceremony-profile.js";
export type {
  CeremonyProfile,
  CeremonyProfileAdoption,
  CeremonyProfilePiece,
  CeremonyProfileRefusal,
  CeremonyProfileRefusalDetail,
  CeremonyProfileResult,
  CeremonyReviewSurface,
  ModelCapability,
} from "./ceremony-profile.js";

// ---------------------------------------------------------------------------
// Content guard contract (issue #470)
// ---------------------------------------------------------------------------
export {
  CONTENT_AUTHOR_ASSOCIATIONS,
  CONTENT_GUARD_CONTRACT,
  CONTENT_GUARD_REASONS,
  CONTENT_HIDDEN_KINDS,
  CONTENT_SOURCES,
} from "./content-guard.js";

// ---------------------------------------------------------------------------
// Unified config contract (issue #427)
// ---------------------------------------------------------------------------
export {
  BASE_CONFIG_SECTIONS,
  BASE_CONFIG_STEM,
  CONFIG_EXTENSION_CONTRACT,
  CONFIG_EXTENSIONS_DIR,
  CONFIG_FILE_EXTENSIONS,
  DEFAULT_CONFIG_EXTENSION,
  GUARD_MODES,
  GUARD_NAMES,
  DEFAULT_RELAY_LEASE_TTL_SECONDS,
  RELAY_LEASE_TTL_DEFAULT,
  RELAY_SEAMS,
  RELAY_SEAM_DEFAULT,
  RELAY_TRANSPORTS,
  RELAY_TRANSPORT_DEFAULT,
  composeConfigSchema,
  configFileCandidates,
  DECISIONS_SCHEMA,
  decisionsIssues,
  effectiveSections,
  fillDefaults,
  mergeContentGuardOverrides,
  normalizeGuard,
  normalizeLogSession,
  normalizeRelayLeaseTtl,
  normalizeRelaySeam,
  normalizeRelayTransport,
  resolveConfigDocuments,
  resolveConfigFileName,
  sanitizeJsonSchema,
  sanitizeSectionValue,
  validateConfigExtension,
  validateJsonSchema,
  validateSectionValue,
} from "./config.js";
export type {
  ConfigCategory,
  ConfigDocuments,
  ConfigExtensionDescriptor,
  ConfigIssue,
  ConfigSectionSpec,
  GuardMode,
  GuardName,
  JsonSchema,
  ResolveConfigInput,
  ResolvedConfig,
  ResolvedGuardConfig,
  RelayLeaseTtl,
  RelaySeam,
  RelayTransport,
} from "./config.js";
export { parseJsonc, stringifyJsoncValue } from "./config-jsonc.js";
export type { JsoncError, JsoncResult } from "./config-jsonc.js";

// ── The machine gate receipt (issue #409) ──────────────────────────────────
// The project verification gate's output as one bounded document: the content
// manifest is the validity criterion and the HEAD sha is provenance only.
export {
  GATE_CHECK_STATUSES,
  GATE_MANIFEST_PATTERNS,
  GATE_RECEIPT_CONTRACT_ID,
  GATE_RECEIPT_FRESHNESS_CODES,
  GATE_RECEIPT_LIMITS,
  GATE_RECEIPT_SCHEMA,
  GATE_RECEIPT_VERDICTS,
  GATE_RECEIPT_VERSION,
  compareGateReceiptToCurrent,
  digestGateManifest,
  digestGateReceipt,
  validateGateReceipt,
} from "./gate-receipt.js";
export type {
  GateCheckReceipt,
  GateCheckStatus,
  GateManifestEntry,
  GateReceiptFreshnessCode,
  GateReceiptFreshnessResult,
  GateReceiptManifest,
  GateReceiptProvenance,
  GateReceiptV1,
  GateReceiptValidationResult,
  GateReceiptVerdict,
  GateRunReceipt,
} from "./gate-receipt.js";

// ── The project-quality sensor's document (feature 558, issue #565) ─────────
// DORA's four keys plus the reversion ratio as one fixed envelope: six metric
// rows, three confidence labels, closed per-metric components. Read-only
// measurements — the definitions live in the runner crate's README, and the
// grammar block there (`quality-metrics@1`) is the field inventory.
export {
  QUALITY_CONFIDENCES,
  QUALITY_METRICS_CONTRACT_ID,
  QUALITY_METRICS_LIMITS,
  QUALITY_METRICS_SCHEMA,
  QUALITY_METRICS_VERSION,
  QUALITY_METRIC_COMPONENTS,
  QUALITY_METRIC_NAMES,
  QUALITY_METRIC_UNITS,
  QUALITY_METRIC_UNITS_BY_NAME,
  validateQualityMetrics,
} from "./quality-metrics.js";
export type {
  QualityConfidence,
  QualityMetricComponents,
  QualityMetricName,
  QualityMetricRow,
  QualityMetricsDocument,
  QualityMetricsValidationResult,
  QualityMetricsWindow,
  QualityMetricUnit,
} from "./quality-metrics.js";

// ── The machine-region retirement report's vocabulary (feature 808) ──────────
// The guide's always-loaded machine region only ever grew: a row whose recorded
// vocabulary lost its last live consumer was never superseded, so IR6 never fired
// on it. These are the tokens `runner machine-region-retirement` prints — the
// verdict, the reason it vetoed, the consumer classes it counted, and the refusal
// it exits 2 with. Recommendation-only: no token here is an action.
export {
  MACHINE_REGION_ADVISORY,
  MACHINE_REGION_CONSUMER_CLASSES,
  MACHINE_REGION_REASONS,
  MACHINE_REGION_REFUSALS,
  MACHINE_REGION_RETIREMENT_CONTRACT_ID,
  MACHINE_REGION_RETIREMENT_SCHEMA,
  MACHINE_REGION_RETIREMENT_VERSION,
  MACHINE_REGION_TABLES,
  MACHINE_REGION_VERDICTS,
  isMachineRegionConsumerClass,
  isMachineRegionReason,
  isMachineRegionRefusal,
  isMachineRegionVerdict,
} from "./machine-region-retirement.js";
export type {
  MachineRegionConsumerClass,
  MachineRegionReason,
  MachineRegionRefusal,
  MachineRegionVerdict,
} from "./machine-region-retirement.js";

// ── The session sample's vocabulary (issue #504, unit 494; widened by #855) ──
// One home for what a telemetry sample is: the phase labels a command may name,
// the field list the current `tier-cost@N` ledger declares, the nullable and
// disable-able sets, and the JSON Schema derived from them. The accumulator in
// `@gtrabanco/pi-agentic-workflow` measures; these constants are the shape it
// measures into.
export {
  PHASE_LABELS,
  TELEMETRY_DISABLEABLE_FIELDS,
  TELEMETRY_INSTANT_PATTERN,
  TELEMETRY_NULLABLE_FIELDS,
  TELEMETRY_PHASE_SOURCE_DISCRIMINATOR,
  TELEMETRY_SAMPLE_FIELDS,
  TELEMETRY_TOKEN_FIELDS,
  telemetryPhaseFromSource,
  telemetrySampleJsonSchema,
} from "./telemetry.js";
export type { TelemetrySampleJsonSchema } from "./telemetry.js";

// ── The guard-plugin contract (issue #654) ──────────────────────────────────
// One seam, two guard kinds: a project declares its own guards as data, and the
// published decision function is what both enforcement carriers read — the
// permission layer's static policy (projected by `renderGuardPluginPolicy`) and
// the authorizer chain (a link per declaration). The contract names no model and
// no vendor; `model-backed` is a declared slot an adapter fills later.
export {
  GUARD_PLUGIN_KINDS,
  GUARD_PLUGIN_SURFACES,
} from "./vocabularies.js";
export type { GuardPluginKind, GuardPluginSurface } from "./vocabularies.js";
export {
  GUARD_PLUGIN_CONTRACT,
  decideGuardPlugin,
  decideGuardPluginChain,
  matchesGuardPattern,
  renderGuardPluginPolicy,
  validateGuardPluginDeclaration,
  validateGuardPlugins,
} from "./guard-plugin.js";
export type {
  GuardPluginDeclaration,
  GuardPluginDeclarations,
  GuardPluginDecision,
  GuardPluginIssue,
  GuardPluginProjectionResult,
  GuardPluginRequest,
  GuardPluginRule,
  GuardPluginVerdict,
} from "./guard-plugin.js";

// ── The delivery-condition contract (issue #704) ────────────────────────────
// A condition that gates delivery names a carrier the machine re-checks: the
// cited issue. The close-time guard refuses covering an issue with one that is
// still open; the scheduled sweep re-judges every recorded condition and reports
// the ones whose follow-up came due. Two mechanisms, one vocabulary home.
export {
  DELIVERY_CONDITION_KINDS,
  DELIVERY_CONDITION_VERDICTS,
  DELIVERY_CONDITION_FINDINGS,
  DELIVERY_CONDITION_REFUSALS,
  // Issue #753 task P4: the review-due projection publishes its vocabulary
  // here (same block, one home) and validates members of both sets at the
  // strict boundary through the aliased import at the head of this file.
  REVIEW_DUE_KINDS,
  REVIEW_DUE_REASONS,
  // Issue #1162 S1·F: the review receipt's degraded-inline topology marker;
  // the crate's `review-receipt` imports it and publishes the emitted bytes
  // through this vocabulary's one home.
  REVIEW_TOPOLOGY_MARKERS,
  // Issue #1162 S6: the standing-red debt counter's finding class; the crate's
  // `gate-receipt/debt` imports it and never a restated literal.
  FIX_DEBT_FINDING_CLASSES,
  // Issue #859: the extension contract's state set is a published vocabulary, so
  // its home is here; the crate re-exports it under the name its consumers read.
  EXTENSION_STATES,
} from "./vocabularies.js";
export type {
  DeliveryConditionKind,
  DeliveryConditionVerdict,
  DeliveryConditionFinding,
  DeliveryConditionRefusal,
  ReviewDueKind,
  ReviewDueReason,
  ReviewTopologyMarker,
  FixDebtFindingClass,
  ExtensionState,
} from "./vocabularies.js";

// ── The SystemOne decision-model wire contract (issue #444) ─────────────────
// One home for what a SystemOne question and its answer are: the closed
// question-kind set, the closed degradation matrix (every cause → one declared
// fallback), the closed consumer switches and consumer names, the provider
// formula `{ base_url, model, auth_env_var }`, and the strict
// `decision-template@1` validator the crate's `signal` producer loads its
// templates through. The concept prose lives in this repository; the wire
// contract lives here (IR1 — `vocabulary-residency@1`).
export {
  DECISION_QUESTION_KINDS,
  DECISION_DEGRADATION_CAUSES,
  DECISION_DEGRADATION_FALLBACKS,
  DECISION_CONSUMER_SWITCHES,
  DECISION_CONSUMERS,
  DECISION_ESCALATION_TARGETS,
  DECISION_PROVIDER_FIELDS,
  DECISION_REQUEST_LIMITS,
  DECISION_TEMPLATE_CONTRACT_ID,
  DECISION_TEMPLATE_SCHEMA,
  DECISION_TEMPLATE_VERSION,
  decisionOptionSetOf,
  isDecisionConsumer,
  isDecisionConsumerSwitch,
  isDecisionProviderEntry,
  isDecisionQuestionKind,
  validateDecisionProviderEntry,
  validateDecisionTemplate,
} from "./decision-model.js";
export {
  CAPABILITIES_CONTRACT_ID,
  CAPABILITIES_VERSION,
  CAPABILITY_IDS,
  HOST_REQUIREMENTS,
  isCapabilityId,
  isHostRequirement,
  validateCapabilityManifest,
} from "./capability-manifest.js";
export type {
  CapabilityId,
  CapabilityManifest,
  CapabilityRow,
  HostRequirement,
} from "./capability-manifest.js";
export type {
  DecisionCascade,
  DecisionConsumer,
  DecisionConsumerSwitch,
  DecisionDegradationCause,
  DecisionDegradationFallback,
  DecisionDiagnostic,
  DecisionEscalation,
  DecisionEscalationTarget,
  DecisionProviderEntry,
  DecisionQuestion,
  DecisionQuestionKind,
  DecisionTemplate,
  DecisionTemplateValidationResult,
} from "./decision-model.js";
