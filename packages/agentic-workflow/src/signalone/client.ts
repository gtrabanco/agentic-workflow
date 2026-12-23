/**
 * client.ts — the serial SystemOne client for the `signal` producer
 * (issue #444, unit `444-decision-substrate`, task P3, S4/ND3).
 *
 * One request in flight per process (ND3), a 50 s timeout, a ~1 s serial wait
 * on `429`, and a ≤64-question request bound — the four limits the wire
 * contract publishes (`DECISION_REQUEST_LIMITS`, IR1). Nothing here names a
 * vendor: the endpoint, the model id and the credential's env-var NAME come
 * from the resolved provider entry (`{ base_url, model, auth_env_var }`), so
 * the same adapter serves any provider that speaks the `/v1/systemone` shape.
 *
 * The transport is the runtime's own `fetch` (PE-003: no new dependency), and
 * the caller may hand in its own fetch for a suite to drive without a socket.
 * Every failure the wire can produce lands on one of the published degradation
 * causes — never an invented one:
 *
 *   timeout             the request did not settle inside the timeout
 *   unreachable         the endpoint refused, errored or is not a URL
 *   malformed-response  a body that is not the SystemOne answer shape
 *   below-threshold     a well-formed answer whose confidence is under the
 *                       template's threshold (judged by the caller, not here)
 *
 * A `429` is retried once after the serial wait; a second `429` or any other
 * non-2xx body is `unreachable` (the endpoint answered but not with a usable
 * answer), which is the recorded degrade, never a guess.
 */

import { DECISION_REQUEST_LIMITS } from "@gtrabanco/agentic-workflow-schema";
import type { DecisionProviderEntry, DecisionQuestion } from "@gtrabanco/agentic-workflow-schema";

/** One typed question as the wire carries it — the published question shape
 *  with its closed kind and its own option set. */
export type SystemOneQuestion = DecisionQuestion;

/** One SystemOne request: the state the question is asked over plus the typed
 *  question list. `state` is the operator's own state document — the adapter
 *  never invents one. */
export interface SystemOneRequest {
  readonly state: unknown;
  readonly questions: readonly SystemOneQuestion[];
}

/** One answer as the wire returns it: the chosen option (or a `noul` yes/no),
 *  the per-option probabilities and the model's own confidence. */
export interface SystemOneAnswer {
  readonly questionId: string;
  readonly chosen: string;
  readonly probabilities: Readonly<Record<string, number>>;
  readonly confidence: number;
}

/** A well-formed SystemOne answer document. */
export interface SystemOneResponse {
  readonly answers: readonly SystemOneAnswer[];
  readonly modelVersion?: string;
}

/** One client call's outcome: the answer document or the degradation cause
 *  with the latency it spent (always measured, even on a degrade). */
export type SystemOneOutcome =
  | { ok: true; response: SystemOneResponse; latencyMs: number }
  | { ok: false; cause: "timeout" | "unreachable" | "malformed-response"; detail: string; latencyMs: number };

/** The fetch seam: a suite hands its own in; production uses the global. */
export type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

export interface SystemOneClientOptions {
  fetch?: FetchLike;
  timeoutMs?: number;
  retryAfter429Ms?: number;
  maxInFlight?: number;
}

/** The SystemOne path: one protocol family, never a vendor URL. */
export const SYSTEMONE_PATH = "/v1/systemone";

/** The request URL for a provider entry: the base URL with the family path
 *  appended once (a trailing slash on the base is the only tolerated spelling). */
export function systemOneUrl(baseUrl: string): string {
  const trimmed = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
  return `${trimmed}${SYSTEMONE_PATH}`;
}

/**
 * One serial client instance. `inFlight` is the published cap (`maxInFlight`,
 * 1 by default): a second call awaits the first, so two questions never race
 * the endpoint from one process.
 */
export class SystemOneClient {
  private readonly fetchImpl: FetchLike;
  private readonly timeoutMs: number;
  private readonly retryAfter429Ms: number;
  private readonly maxInFlight: number;
  private inFlight = 0;
  private tail: Promise<unknown> = Promise.resolve();

  constructor(options: SystemOneClientOptions = {}) {
    this.fetchImpl = options.fetch ?? (globalThis.fetch as unknown as FetchLike);
    this.timeoutMs = options.timeoutMs ?? DECISION_REQUEST_LIMITS.timeoutMs;
    this.retryAfter429Ms = options.retryAfter429Ms ?? DECISION_REQUEST_LIMITS.retryAfter429Ms;
    this.maxInFlight = options.maxInFlight ?? DECISION_REQUEST_LIMITS.maxInFlight;
  }

  /** The number of calls in flight right now — a suite reads it to prove the
   *  serial cap, production never needs it. */
  get active(): number {
    return this.inFlight;
  }

  /**
   * Ask one question over the wire. The request body is the published
   * `{ model, state, questions }` shape; the credential is read from the
   * provider entry's env-var NAME and sent as a bearer header — never logged,
   * never returned.
   */
  async ask(
    provider: DecisionProviderEntry,
    request: SystemOneRequest,
    env: Record<string, string | undefined> = process.env,
  ): Promise<SystemOneOutcome> {
    if (request.questions.length === 0) {
      return { ok: false, cause: "malformed-response", detail: "no questions to ask", latencyMs: 0 };
    }
    if (request.questions.length > DECISION_REQUEST_LIMITS.maxQuestions) {
      return {
        ok: false,
        cause: "malformed-response",
        detail: `${request.questions.length} questions exceed the ${DECISION_REQUEST_LIMITS.maxQuestions}-question bound`,
        latencyMs: 0,
      };
    }
    return this.serial(() => this.dispatch(provider, request, env));
  }

  /** Run one call under the serial cap: await the previous tail, count the
   *  call while it runs, and never let a rejection break the chain. The `tail`
   *  chain is the serialization — one call in flight at a time; a second call's
   *  `await previous` resumes only once the first released. */
  private async serial<T>(run: () => Promise<T>): Promise<T> {
    const previous = this.tail;
    let release!: () => void;
    this.tail = new Promise<void>((resolve) => {
      release = resolve;
    });
    await previous.catch(() => {});
    this.inFlight += 1;
    try {
      return await run();
    } finally {
      this.inFlight -= 1;
      release();
    }
  }

  private async dispatch(
    provider: DecisionProviderEntry,
    request: SystemOneRequest,
    env: Record<string, string | undefined>,
  ): Promise<SystemOneOutcome> {
    const url = systemOneUrl(provider.base_url);
    const token = env[provider.auth_env_var];
    const headers: Record<string, string> = { "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const body = JSON.stringify({ model: provider.model, state: request.state, questions: request.questions });

    const started = Date.now();
    const attempt = (): Promise<Response> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);
      return this.fetchImpl(url, { method: "POST", headers, body, signal: controller.signal })
        .finally(() => clearTimeout(timer));
    };

    let response: Response;
    try {
      response = await attempt();
    } catch (error) {
      const latencyMs = Date.now() - started;
      const name = (error as { name?: string }).name;
      if (name === "AbortError" || name === "TimeoutError") {
        return { ok: false, cause: "timeout", detail: `no answer in ${this.timeoutMs} ms`, latencyMs };
      }
      return { ok: false, cause: "unreachable", detail: (error as Error).message, latencyMs };
    }

    if (response.status === 429) {
      // One serial retry after the published wait: the endpoint asked us to
      // slow down, and the contract has exactly one answer for that.
      await sleep(this.retryAfter429Ms);
      try {
        response = await attempt();
      } catch (error) {
        const latencyMs = Date.now() - started;
        const name = (error as { name?: string }).name;
        const cause = name === "AbortError" || name === "TimeoutError" ? "timeout" : "unreachable";
        return { ok: false, cause, detail: (error as Error).message, latencyMs };
      }
    }

    const latencyMs = Date.now() - started;
    if (!response.ok) {
      return { ok: false, cause: "unreachable", detail: `endpoint answered ${response.status}`, latencyMs };
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch (error) {
      return { ok: false, cause: "malformed-response", detail: `body is not JSON: ${(error as Error).message}`, latencyMs };
    }
    const shaped = shapeResponse(payload, request.questions);
    if (shaped === null) {
      return { ok: false, cause: "malformed-response", detail: "body is not the SystemOne answer shape", latencyMs };
    }
    return { ok: true, response: shaped, latencyMs };
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Validate one response document against the question list it answers. Every
 * asked question needs an answer with a numeric confidence; a `probabilities`
 * map, when present, must be numbers. A document that is not this shape is
 * `malformed-response`, never a partially-trusted answer.
 */
export function shapeResponse(payload: unknown, questions: readonly SystemOneQuestion[]): SystemOneResponse | null {
  if (payload === null || typeof payload !== "object" || Array.isArray(payload)) return null;
  const record = payload as Record<string, unknown>;
  if (!Array.isArray(record.answers)) return null;
  const answers: SystemOneAnswer[] = [];
  for (const question of questions) {
    const raw = record.answers.find((entry) => {
      if (entry === null || typeof entry !== "object" || Array.isArray(entry)) return false;
      return (entry as Record<string, unknown>).questionId === question.id
        || (entry as Record<string, unknown>).question_id === question.id;
    });
    if (raw === undefined) return null;
    const entry = raw as Record<string, unknown>;
    const chosen = entry.chosen;
    if (typeof chosen !== "string" || chosen.length === 0) return null;
    // A `choice` answer must be one of the declared options — the option set
    // is closed (S3), so an undeclared label is a malformed body.
    if (question.kind === "choice" && Array.isArray(question.options) && !question.options.includes(chosen)) {
      return null;
    }
    const confidence = entry.confidence;
    if (typeof confidence !== "number" || !Number.isFinite(confidence) || confidence < 0 || confidence > 1) return null;
    const probabilities: Record<string, number> = {};
    if (entry.probabilities !== undefined) {
      if (entry.probabilities === null || typeof entry.probabilities !== "object" || Array.isArray(entry.probabilities)) return null;
      for (const [key, value] of Object.entries(entry.probabilities as Record<string, unknown>)) {
        if (typeof value !== "number" || !Number.isFinite(value)) return null;
        probabilities[key] = value;
      }
    }
    answers.push({ questionId: question.id, chosen, probabilities, confidence });
  }
  const modelVersion = typeof record.model_version === "string"
    ? record.model_version
    : typeof record.modelVersion === "string"
      ? record.modelVersion
      : undefined;
  return modelVersion === undefined ? { answers } : { answers, modelVersion };
}
