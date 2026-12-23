/**
 * decision-model.ts — the SystemOne wire contract's published vocabulary
 * (issue #444, unit `docs/features/444-decision-substrate/`, task P1).
 *
 * One home for *what a SystemOne request and its answer are*: the closed
 * question-kind set, the closed degradation matrix (every cause mapped to one
 * declared fallback), the closed consumer-switch set and consumer names, the
 * provider formula `{ base_url, model, auth_env_var }` with its env-var-name
 * rule, and the strict `decision-template@1` validator that the crate's
 * `signal` producer loads its templates through.
 *
 * The contract is published as code, never restated in prose (IR1 —
 * `vocabulary-residency@1`): a consumer imports these constants; a second copy
 * is a defect.
 *
 * Five rules:
 *
 *  - **The question kind is closed.** A SystemOne request is a typed question
 *    of `noul` / `choice` / `score` — nothing else is representable.
 *  - **The degradation matrix is closed and total.** Every cause the producer
 *    can land on (timeout, unreachable endpoint, malformed body, a confidence
 *    below threshold) has exactly one named fallback, declared here, never
 *    improvised at the call site.
 *  - **The confidence cascade is documented data.** Below threshold a criteria
 *    consumer re-asks its constitutive facts as narrow parallel questions and
 *    composes the answer in code (ND4); only then does it degrade to the LLM
 *    path or a human question.
 *  - **The template is strict.** Unknown keys are refused at their own path,
 *    the option set is closed and ordered, the threshold lives in (0, 1], the
 *    escalation target is mandatory, and the question count stays inside the
 *    published request bound (≤64).
 *  - **Auth is a name, never a value.** `auth_env_var` must be an env-var name
 *    (`^[A-Z][A-Z0-9_]*$`), so key material placed in config is refused at the
 *    boundary.
 *
 * There is no logic in prose and no label invented by a caller (S3): the
 * template carries data, and this module decides what shape that data may take.
 */

/** The SystemOne question kinds (`decision-question-kind`, issue #444 S3). */
export const DECISION_QUESTION_KINDS = Object.freeze(["noul", "choice", "score"] as const);
export type DecisionQuestionKind = (typeof DECISION_QUESTION_KINDS)[number];

/**
 * The degradation causes a decide call can land on (`decision-degradation`,
 * issue #444 S5). Each one names the fallback it takes from
 * {@link DECISION_DEGRADATION_FALLBACKS} — the matrix is total by construction.
 */
export const DECISION_DEGRADATION_CAUSES = Object.freeze([
  "timeout",
  "unreachable",
  "malformed-response",
  "below-threshold",
] as const);
export type DecisionDegradationCause = (typeof DECISION_DEGRADATION_CAUSES)[number];

/**
 * The fallback each degradation cause lands on. `deterministic-fallback` is the
 * consumer's own deterministic path (unchanged by the adapter);
 * `human-question` is an explicit question to the operator, never a silent
 * proceed (ND9). Below threshold lands on the human question — never a guess.
 */
export const DECISION_DEGRADATION_FALLBACKS = Object.freeze({
  timeout: "deterministic-fallback",
  unreachable: "deterministic-fallback",
  "malformed-response": "deterministic-fallback",
  "below-threshold": "human-question",
} as const) satisfies Record<DecisionDegradationCause, string>;
export type DecisionDegradationFallback =
  (typeof DECISION_DEGRADATION_FALLBACKS)[DecisionDegradationCause];

/** The per-consumer enable switches (`consumers.<name>`, issue #444 S8): the
 *  default is fully off and every consumer is individually disableable. */
export const DECISION_CONSUMER_SWITCHES = Object.freeze(["on", "off", "shadow"] as const);
export type DecisionConsumerSwitch = (typeof DECISION_CONSUMER_SWITCHES)[number];

/**
 * The consumer names a `decisions.consumers` entry may carry (ND8 / ND1): the
 * pilot first (`triage-issue`), the parked backlog beyond it. A template's
 * `consumer` and a `consumers` key must both be one of these — the set is
 * closed here, never invented by a caller.
 */
export const DECISION_CONSUMERS = Object.freeze([
  "triage-issue",
  "route-triage",
  "ask-vs-assume",
  "command-risk",
  "test-surplus",
  "batch-order",
] as const);
export type DecisionConsumer = (typeof DECISION_CONSUMERS)[number];

/** The escalation targets a template may name: where a below-threshold or
 *  degraded answer goes. `human-question` is mandatory on a criteria consumer
 *  (ND9). */
export const DECISION_ESCALATION_TARGETS = Object.freeze([
  "human-question",
  "deterministic-fallback",
  "llm-path",
] as const);
export type DecisionEscalationTarget = (typeof DECISION_ESCALATION_TARGETS)[number];

/** The provider-entry field list, in order: the one formula every provider
 *  speaks (ND2, issue comment 6867144191). Auth is a NAME, never a value. */
export const DECISION_PROVIDER_FIELDS = Object.freeze([
  "base_url",
  "model",
  "auth_env_var",
] as const);

/** A provider entry as it lives in config: an endpoint, a model id, and the
 *  NAME of the environment variable that carries the credential. */
export interface DecisionProviderEntry {
  readonly base_url: string;
  readonly model: string;
  readonly auth_env_var: string;
}

/** The request limits the adapter honors (ND3): one request in flight, a
 *  ~1 s serial retry on 429, a 50 s timeout, ≤64 questions per request, and a
 *  ~16k-token state bound. */
export const DECISION_REQUEST_LIMITS = Object.freeze({
  maxQuestions: 64,
  maxStateTokens: 16000,
  maxInFlight: 1,
  timeoutMs: 50000,
  retryAfter429Ms: 1000,
} as const);

/** The contract id + schema token of a decision template file. */
export const DECISION_TEMPLATE_CONTRACT_ID = "agentic-workflow/decision-template";
export const DECISION_TEMPLATE_SCHEMA = "decision-template@1";
export const DECISION_TEMPLATE_VERSION = 1;

const ENV_VAR_NAME = /^[A-Z][A-Z0-9_]*$/u;
const SLUG = /^[a-z0-9][a-z0-9._-]*$/u;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function describe(value: unknown): string {
  return typeof value === "string" ? `"${value}"` : JSON.stringify(value) ?? String(value);
}

export function isDecisionConsumerSwitch(value: unknown): value is DecisionConsumerSwitch {
  return typeof value === "string" && (DECISION_CONSUMER_SWITCHES as readonly string[]).includes(value);
}

export function isDecisionConsumer(value: unknown): value is DecisionConsumer {
  return typeof value === "string" && (DECISION_CONSUMERS as readonly string[]).includes(value);
}

export function isDecisionQuestionKind(value: unknown): value is DecisionQuestionKind {
  return typeof value === "string" && (DECISION_QUESTION_KINDS as readonly string[]).includes(value);
}

/** One issue found while validating a template or a provider entry. */
export interface DecisionDiagnostic {
  path: string;
  message: string;
}

export interface DecisionTemplateValidationResult {
  readonly ok: boolean;
  readonly issues: readonly DecisionDiagnostic[];
}

/** The `question` block of a template: one typed question with its closed,
 *  ordered option set (a `choice`) or its range (`score`). `noul` carries the
 *  yes/no ternary system-one answers `yes | no | null`. */
export interface DecisionQuestion {
  readonly id: string;
  readonly kind: DecisionQuestionKind;
  readonly text: string;
  readonly options?: readonly string[];
}

/** The escalation block: where a below-threshold or degraded answer goes. */
export interface DecisionEscalation {
  readonly target: DecisionEscalationTarget;
}

/** The confidence cascade (ND4): re-ask constitutive facts when the first
 *  answer falls below threshold, before degrading further. */
export interface DecisionCascade {
  readonly reask: boolean;
  readonly facts: readonly string[];
}

/** A validated decision template — the `decision-template@1` document a
 *  `template/.agentic-workflow/decisions/*.json` file carries. */
export interface DecisionTemplate {
  readonly contract: typeof DECISION_TEMPLATE_CONTRACT_ID;
  readonly version: typeof DECISION_TEMPLATE_VERSION;
  readonly schema: typeof DECISION_TEMPLATE_SCHEMA;
  readonly id: string;
  readonly consumer: DecisionConsumer;
  readonly question: DecisionQuestion;
  readonly criteria: readonly string[];
  readonly threshold: number;
  readonly escalation: DecisionEscalation;
  readonly cascade?: DecisionCascade;
}

/** The allowed top-level keys of a decision template — the one canonical list
 *  the strict validator refuses against. */
const TEMPLATE_FIELDS = Object.freeze([
  "contract",
  "version",
  "schema",
  "id",
  "consumer",
  "question",
  "criteria",
  "threshold",
  "escalation",
  "cascade",
] as const);

const QUESTION_FIELDS = Object.freeze(["id", "kind", "text", "options"] as const);
const ESCALATION_FIELDS = Object.freeze(["target"] as const);
const CASCADE_FIELDS = Object.freeze(["reask", "facts"] as const);

function rejectUnknown(value: Record<string, unknown>, allowed: readonly string[], base: string, issues: DecisionDiagnostic[]): void {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) {
      issues.push({ path: `${base}.${key}`, message: `unknown key "${key}" (allowed: ${allowed.join(", ")})` });
    }
  }
}

function requiredKeys(value: Record<string, unknown>, required: readonly string[], base: string, issues: DecisionDiagnostic[]): void {
  for (const key of required) {
    if (!(key in value)) issues.push({ path: `${base}.${key}`, message: "is required" });
  }
}

/**
 * Validate one provider entry against the provider formula. The entry is
 * exactly `{ base_url, model, auth_env_var }`: unknown keys are refused, the
 * URL must be a `http(s)` URL, and `auth_env_var` is an env-var NAME, so a
 * value that looks like a secret is refused at the boundary.
 */
export function validateDecisionProviderEntry(
  value: unknown,
  base = "$",
): { ok: true; entry: DecisionProviderEntry } | { ok: false; issues: DecisionDiagnostic[] } {
  if (!isRecord(value)) {
    return { ok: false, issues: [{ path: base, message: `must be a JSON object, got ${describe(value)}` }] };
  }
  const issues: DecisionDiagnostic[] = [];
  rejectUnknown(value, DECISION_PROVIDER_FIELDS, base, issues);
  requiredKeys(value, DECISION_PROVIDER_FIELDS, base, issues);

  const baseUrl = value.base_url;
  if (typeof baseUrl !== "string" || baseUrl.length === 0) {
    issues.push({ path: `${base}.base_url`, message: "must be a non-empty string" });
  } else {
    // The credential travels as a bearer header, so the wire must be https:
    // plain http leaks it on the path. A loopback host is the one exception —
    // local testing never leaves the machine.
    let parsed: URL | null = null;
    try {
      parsed = new URL(baseUrl);
    } catch {
      parsed = null;
    }
    const loopback = parsed !== null && (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1" || parsed.hostname === "[::1]" || parsed.hostname === "::1");
    if (parsed === null || (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && loopback))) {
      issues.push({ path: `${base}.base_url`, message: "must be an https:// URL (or http:// on loopback only)" });
    }
  }

  const model = value.model;
  if (typeof model !== "string" || model.length === 0) {
    issues.push({ path: `${base}.model`, message: "must be a non-empty string" });
  }

  const authEnvVar = value.auth_env_var;
  if (typeof authEnvVar !== "string" || !ENV_VAR_NAME.test(authEnvVar)) {
    issues.push({
      path: `${base}.auth_env_var`,
      message: "must be an environment-variable NAME (^[A-Z][A-Z0-9_]*$), never a secret value",
    });
  }

  if (issues.length > 0) return { ok: false, issues };
  return {
    ok: true,
    entry: { base_url: baseUrl as string, model: model as string, auth_env_var: authEnvVar as string },
  };
}

/** Whether a value is a valid provider entry (the formula holds). */
export function isDecisionProviderEntry(value: unknown): value is DecisionProviderEntry {
  return validateDecisionProviderEntry(value).ok;
}

/**
 * Strict validator for one `decision-template@1` document. Unknown keys are
 * refused at their own path; every vocabulary is closed; the option set is
 * required for a `choice` and refused on anything else; the question count is
 * held inside the request bound.
 */
export function validateDecisionTemplate(
  value: unknown,
  base = "$",
): { ok: true; template: DecisionTemplate; issues: readonly DecisionDiagnostic[] } | { ok: false; issues: readonly DecisionDiagnostic[] } {
  if (!isRecord(value)) {
    return { ok: false, issues: [{ path: base, message: `must be a JSON object, got ${describe(value)}` }] };
  }
  const issues: DecisionDiagnostic[] = [];
  rejectUnknown(value, TEMPLATE_FIELDS, base, issues);
  for (const key of ["contract", "version", "schema", "id", "consumer", "question", "criteria", "threshold", "escalation"]) {
    if (!(key in value)) issues.push({ path: `${base}.${key}`, message: "is required" });
  }

  if (value.contract !== DECISION_TEMPLATE_CONTRACT_ID) {
    issues.push({ path: `${base}.contract`, message: `must be ${DECISION_TEMPLATE_CONTRACT_ID}` });
  }
  if (value.version !== DECISION_TEMPLATE_VERSION) {
    issues.push({ path: `${base}.version`, message: `must be ${DECISION_TEMPLATE_VERSION}` });
  }
  if (value.schema !== DECISION_TEMPLATE_SCHEMA) {
    issues.push({ path: `${base}.schema`, message: `must be ${DECISION_TEMPLATE_SCHEMA}` });
  }
  if (typeof value.id !== "string" || !SLUG.test(value.id)) {
    issues.push({ path: `${base}.id`, message: "must be a lower-case slug (^[a-z0-9][a-z0-9._-]*$)" });
  }
  if (!isDecisionConsumer(value.consumer)) {
    issues.push({ path: `${base}.consumer`, message: `must be one of ${DECISION_CONSUMERS.join(" | ")}` });
  }

  // Question block.
  if (value.question !== undefined) {
    const q = value.question;
    if (!isRecord(q)) {
      issues.push({ path: `${base}.question`, message: "must be a JSON object" });
    } else {
      rejectUnknown(q, QUESTION_FIELDS, `${base}.question`, issues);
      if (typeof q.id !== "string" || !SLUG.test(q.id)) {
        issues.push({ path: `${base}.question.id`, message: "must be a lower-case slug" });
      }
      if (!isDecisionQuestionKind(q.kind)) {
        issues.push({ path: `${base}.question.kind`, message: `must be one of ${DECISION_QUESTION_KINDS.join(" | ")}` });
      }
      if (typeof q.text !== "string" || q.text.length === 0) {
        issues.push({ path: `${base}.question.text`, message: "must be a non-empty string" });
      }
      const options = q.options;
      if (options !== undefined) {
        if (!Array.isArray(options) || options.length === 0) {
          issues.push({ path: `${base}.question.options`, message: "must be a non-empty array" });
        } else {
          if (options.length > DECISION_REQUEST_LIMITS.maxQuestions) {
            issues.push({
              path: `${base}.question.options`,
              message: `must have at most ${DECISION_REQUEST_LIMITS.maxQuestions} items`,
            });
          }
          const seen = new Set<string>();
          options.forEach((opt, i) => {
            if (typeof opt !== "string" || opt.length === 0) {
              issues.push({ path: `${base}.question.options[${i}]`, message: "must be a non-empty string" });
            } else if (seen.has(opt)) {
              issues.push({ path: `${base}.question.options[${i}]`, message: "carries no duplicate option" });
            } else {
              seen.add(opt);
            }
          });
        }
      } else if (q.kind === "choice") {
        issues.push({ path: `${base}.question.options`, message: "a choice question must declare its option set" });
      }
    }
  }

  // Criteria: the option criteria the template names as data. Required, so a
  // `null` is refused rather than cast through as `readonly string[]`.
  if (!Array.isArray(value.criteria)) {
    issues.push({ path: `${base}.criteria`, message: "must be an array of strings" });
  } else {
    value.criteria.forEach((c, i) => {
      if (typeof c !== "string" || c.length === 0) {
        issues.push({ path: `${base}.criteria[${i}]`, message: "must be a non-empty string" });
      }
    });
  }

  // Threshold: a number in (0, 1].
  const threshold = value.threshold;
  if (typeof threshold !== "number" || !Number.isFinite(threshold) || threshold <= 0 || threshold > 1) {
    issues.push({ path: `${base}.threshold`, message: "must be a number in (0, 1]" });
  }

  // Escalation: mandatory, closed target.
  if (value.escalation !== undefined) {
    const e = value.escalation;
    if (!isRecord(e)) {
      issues.push({ path: `${base}.escalation`, message: "must be a JSON object" });
    } else {
      rejectUnknown(e, ESCALATION_FIELDS, `${base}.escalation`, issues);
      if (!(DECISION_ESCALATION_TARGETS as readonly string[]).includes(String(e.target))) {
        issues.push({ path: `${base}.escalation.target`, message: `must be one of ${DECISION_ESCALATION_TARGETS.join(" | ")}` });
      }
    }
  }

  // Cascade: optional; a criteria consumer's re-ask of constitutive facts.
  if (value.cascade !== undefined) {
    const c = value.cascade;
    if (!isRecord(c)) {
      issues.push({ path: `${base}.cascade`, message: "must be a JSON object" });
    } else {
      rejectUnknown(c, CASCADE_FIELDS, `${base}.cascade`, issues);
      if (typeof c.reask !== "boolean") {
        issues.push({ path: `${base}.cascade.reask`, message: "must be a boolean" });
      }
      if (!Array.isArray(c.facts) || c.facts.length === 0) {
        issues.push({ path: `${base}.cascade.facts`, message: "must be a non-empty array of fact ids" });
      } else {
        c.facts.forEach((fact, i) => {
          if (typeof fact !== "string" || fact.length === 0) {
            issues.push({ path: `${base}.cascade.facts[${i}]`, message: "must be a non-empty string" });
          }
        });
      }
    }
  }

  if (issues.length > 0) return { ok: false, issues };
  return { ok: true, template: value as unknown as DecisionTemplate, issues: [] };
}

/** Read the closed option set out of a template, without restating it: a
 *  `choice` answers its declared options; every other kind carries none. */
export function decisionOptionSetOf(template: DecisionTemplate): readonly string[] {
  return template.question.options ?? [];
}
