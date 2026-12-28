/**
 * signalone — the `signal` producer (issue #444, unit
 * `444-decision-substrate`, task P3): the runner crate's SystemOne adapter.
 *
 * One subcommand family, two ops, provider-neutral by construction:
 *
 *   signal run --template <id> --state <file|-> [--shadow] [--json] [--root <dir>]
 *        Load a decision template, read the state document, resolve the
 *        provider from the resolved `decisions` config, ask the SystemOne
 *        endpoint over the serial client, and print the typed result: the
 *        verdict (`chosen`), the probabilities, and the provenance (endpoint,
 *        model id, model version, template id, latency, request digest).
 *        Every call — answered or degraded — is recorded to the decision
 *        audit log as a JSONL row. A refusal (no template, a template that
 *        fails validation, a malformed state document) is exit 2 and writes
 *        nothing.
 *   signal explain <template-id> [--root <dir>]
 *        Print the template's closed option set and its declared threshold,
 *        escalation target and consumer — no network, no config, no write.
 *
 * Five rules the module answers to, each a case in its sibling suite:
 *
 *  - **The verdict is typed, never prose** (S2). `signal run --json` emits the
 *    whole `signal-result@1` document — verdict, probabilities, chosen option,
 *    confidence vs threshold, fallback, provenance — so no consumer parses
 *    prose.
 *  - **Below threshold is a human question, never a guess** (S5, ND9). An
 *    answer under the template's threshold degrades as `below-threshold` and
 *    lands on its published fallback.
 *  - **The degradation matrix is closed** (IR1): the four causes are the
 *    schema package's published set, each landing on its published fallback,
 *    plus the fail-closed `unconfigured` state which lands on no fallback and
 *    calls no endpoint.
 *  - **`shadow` recommends, it never enforces** (S9, D4). `--shadow` records a
 *    recommendation; nothing in this unit consumes one.
 *  - **Decisions are recorded, not remembered** (S8). Every call appends one
 *    JSONL row to `<root>/.agentic-workflow/decisions/audit.jsonl`; the row
 *    carries the state digest and never a secret or an auth header.
 *
 * Read-only on the tree except the one audit-log append; the one network call
 * is the single `POST /v1/systemone`. Its sibling suite is
 * `packages/agentic-workflow/test/producer-signalone.test.ts`.
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";

import {
  DECISION_DEGRADATION_FALLBACKS,
  DECISION_TEMPLATE_SCHEMA,
} from "@gtrabanco/agentic-workflow-schema";
import type { DecisionDegradationCause, DecisionDegradationFallback, DecisionTemplate } from "@gtrabanco/agentic-workflow-schema";

import { createConfigApi } from "../config/api.ts";
import { sha256HexSync } from "../digest.ts";
import { createFeedback, parseFeedbackArgs } from "../feedback/index.ts";
import { SystemOneClient, systemOneUrl } from "./client.ts";
import type { SystemOneOutcome, SystemOneQuestion } from "./client.ts";
import {
  SHADOW_COMPARE_CONTRACT,
  compareShadowRow,
  readAuthorizedVerdict,
  renderShadowRow,
} from "./shadow.ts";
import type { AuthorizedVerdict } from "./shadow.ts";
import {
  consumerSwitchOf,
  decisionTemplatesDir,
  listDecisionTemplateIds,
  loadDecisionTemplate,
  resolveDecisionProvider,
} from "./templates.ts";

/** The contract id of a signal result block, so a consumer can pin it. */
export const SIGNAL_RESULT_CONTRACT = "signal-result@1";

/** Where a project's decision audit log rides: the #504 substrate's sibling,
 *  one JSONL row per decide call. */
export const DECISION_AUDIT_LOG_REL = ".agentic-workflow/decisions/audit.jsonl";

/** The fail-closed cause: no provider, or the consumer's switch is off. It is
 *  not a wire degradation — no endpoint was called — and it lands on no
 *  fallback because nothing was asked. */
export const UNCONFIGURED = "unconfigured" as const;

/** The full degradation vocabulary a signal result can carry: the published
 *  four causes plus the fail-closed `unconfigured` state. */
export type SignalDegradationCause = DecisionDegradationCause | typeof UNCONFIGURED;

/** The typed result of one decide call (S2): the verdict, the probabilities,
 *  the provenance, and the fallback when the call degraded. */
export interface SignalResult {
  readonly contract: typeof SIGNAL_RESULT_CONTRACT;
  readonly template_id: string;
  readonly consumer: string;
  readonly mode: "shadow" | "on";
  readonly verdict: string | null;
  readonly probabilities: Readonly<Record<string, number>>;
  readonly confidence: number | null;
  readonly threshold: number;
  readonly fallback: DecisionDegradationFallback | null;
  readonly degradation: {
    readonly cause: SignalDegradationCause;
    readonly detail: string;
  } | null;
  readonly provenance: {
    readonly endpoint: string;
    readonly model: string;
    readonly model_version: string;
    readonly template_id: string;
    readonly latency_ms: number;
    readonly request_digest: string;
    readonly state_digest: string;
  };
}

/** One audit-log row — the decision fields the owner requirement 10 names,
 *  and never a secret. */
export interface DecisionAuditRow {
  readonly timestamp: string;
  readonly template_id: string;
  readonly consumer: string;
  readonly mode: "shadow" | "on";
  readonly model: string;
  readonly model_version: string;
  readonly state_digest: string;
  readonly question: string;
  readonly probabilities: Readonly<Record<string, number>>;
  readonly chosen_option: string | null;
  readonly confidence: number | null;
  readonly threshold: number;
  readonly degradation_cause: SignalDegradationCause | null;
  readonly fallback_applied: DecisionDegradationFallback | null;
  readonly request_digest: string;
  readonly latency_ms: number;
}

/** The options a `signal` invocation may hand in — the CLI seam a suite drives. */
export interface SignalOptions {
  root?: string;
  env?: Record<string, string | undefined>;
  now?: () => string;
  client?: SystemOneClient;
  auditLogPath?: string;
}

/** Is `candidate` inside `root` (a path relative to `root` is always in it)? */
function statePathInside(root: string, stateArg: string): boolean {
  const resolvedRoot = path.resolve(root);
  const resolved = path.resolve(resolvedRoot, stateArg);
  const relative = path.relative(resolvedRoot, resolved);
  return relative !== "" && !relative.startsWith("..") && !path.isAbsolute(relative);
}

/** Read the state document: a file path, or `-` for stdin. The state is sent to
 *  the endpoint, so a path outside the project root is refused — a traversal
 *  would read any file on disk and ship it. */
function readState(root: string, stateArg: string): { ok: true; state: unknown } | { ok: false; detail: string } {
  if (stateArg !== "-" && !statePathInside(root, stateArg)) {
    return { ok: false, detail: `state path escapes the project root: ${stateArg}` };
  }
  const resolved = stateArg === "-" ? "-" : path.resolve(root, stateArg);
  let text: string;
  try {
    text = stateArg === "-" ? fs.readFileSync(0, "utf8") : fs.readFileSync(resolved, "utf8");
  } catch (error) {
    return { ok: false, detail: `cannot read state: ${(error as Error).message}` };
  }
  try {
    return { ok: true, state: JSON.parse(text) };
  } catch (error) {
    return { ok: false, detail: `state is not valid JSON: ${(error as Error).message}` };
  }
}

/** The request digest: SHA-256 over the canonical `{ template, state, question }`
 *  the call carries, so an Evidence row can pin exactly what was asked. */
export function requestDigestOf(templateId: string, state: unknown, questions: readonly SystemOneQuestion[]): string {
  return sha256HexSync(JSON.stringify({ template: templateId, state, questions }));
}

/** The state digest: SHA-256 over the state document alone, so two states
 *  that differ anywhere are two rows in the audit log. */
export function stateDigestOf(state: unknown): string {
  return sha256HexSync(JSON.stringify(state));
}

/** One question list from the template: the template's own question, typed. */
export function questionsOf(template: DecisionTemplate): SystemOneQuestion[] {
  return [template.question];
}

/** The endpoint the provenance records — scheme + host only, never a path or a
 *  credential. A `base_url` the contract refused never reaches here. */
export function endpointOf(baseUrl: string): string {
  try {
    const url = new URL(systemOneUrl(baseUrl));
    return `${url.protocol}//${url.host}`;
  } catch {
    return baseUrl;
  }
}

/** The effective mode: a `shadow` switch forces shadow regardless of the flag;
 *  the flag can only narrow an `on` consumer to shadow, never widen a shadow
 *  one to `on`. */
function effectiveModeOf(
  consumerSwitch: "on" | "off" | "shadow",
  flaggedMode: "shadow" | "on",
): "shadow" | "on" {
  return consumerSwitch === "shadow" || flaggedMode === "shadow" ? "shadow" : "on";
}

function degradationFallback(cause: SignalDegradationCause): DecisionDegradationFallback | null {
  if (cause === UNCONFIGURED) return null;
  return DECISION_DEGRADATION_FALLBACKS[cause];
}

/**
 * Judge one answer against the template's threshold. Above the threshold the
 * answer is the verdict; at or under it the call degrades `below-threshold`
 * and lands on the template's escalation target's published fallback — a
 * human question for a criteria consumer, never a guess (ND9).
 */
export function judgeAnswer(
  template: DecisionTemplate,
  answer: { chosen: string; probabilities: Readonly<Record<string, number>>; confidence: number },
): { verdict: string | null; degradation: DecisionDegradationCause | null; detail: string } {
  if (answer.confidence > template.threshold) {
    return { verdict: answer.chosen, degradation: null, detail: "" };
  }
  return {
    verdict: null,
    degradation: "below-threshold",
    detail: `confidence ${answer.confidence} is not above the template threshold ${template.threshold}`,
  };
}

/** Build the audit row from the typed result — the one place a decision is
 *  shaped for the log, so no field can be forgotten by a caller. */
export function auditRowOf(result: SignalResult, question: string, timestamp: string): DecisionAuditRow {
  return {
    timestamp,
    template_id: result.template_id,
    consumer: result.consumer,
    mode: result.mode,
    model: result.provenance.model,
    model_version: result.provenance.model_version,
    state_digest: result.provenance.state_digest,
    question,
    probabilities: result.probabilities,
    chosen_option: result.verdict,
    confidence: result.confidence,
    threshold: result.threshold,
    degradation_cause: result.degradation?.cause ?? null,
    fallback_applied: result.fallback,
    request_digest: result.provenance.request_digest,
    latency_ms: result.provenance.latency_ms,
  };
}

/** Append one audit row to the decision log (one JSONL line, created on demand). */
export function appendAuditRow(auditLogPath: string, row: DecisionAuditRow): void {
  fs.mkdirSync(path.dirname(auditLogPath), { recursive: true });
  fs.appendFileSync(auditLogPath, `${JSON.stringify(row)}\n`);
}

/** Build the typed result: the one constructor every path (answered, degraded,
 *  unconfigured, shadow) goes through. */
function makeResult(options: {
  template: DecisionTemplate;
  mode: "shadow" | "on";
  verdict: string | null;
  probabilities: Readonly<Record<string, number>>;
  confidence: number | null;
  degradation: { cause: SignalDegradationCause; detail: string } | null;
  provenance: SignalResult["provenance"];
}): SignalResult {
  return {
    contract: SIGNAL_RESULT_CONTRACT,
    template_id: options.template.id,
    consumer: options.template.consumer,
    mode: options.mode,
    verdict: options.verdict,
    probabilities: options.probabilities,
    confidence: options.confidence,
    threshold: options.template.threshold,
    fallback: options.degradation === null ? null : degradationFallback(options.degradation.cause),
    degradation: options.degradation,
    provenance: options.provenance,
  };
}

/** The fixed human block a `signal run` prints without `--json`. */
export function renderSignalBlock(result: SignalResult): string {
  const lines = [
    `SIGNAL — ${result.contract} · ${result.template_id} · ${result.mode}`,
    `template: ${result.template_id} · consumer: ${result.consumer} · threshold: ${result.threshold}`,
    `verdict: ${result.verdict ?? "(none)"}${result.verdict === null ? "" : ` · confidence ${result.confidence}`}`,
  ];
  if (result.degradation !== null) {
    lines.push(`degraded: ${result.degradation.cause} · ${result.degradation.detail}`);
    lines.push(`fallback: ${result.fallback ?? "(none — fail-closed)"}`);
  }
  lines.push(
    `provenance: ${result.provenance.endpoint || "(none)"} · ${result.provenance.model || "(none)"} · ${result.provenance.model_version || "(unknown)"} · ${result.provenance.latency_ms}ms`,
  );
  lines.push(`digest: ${result.provenance.request_digest}`);
  return `${lines.join("\n")}\n`;
}

const USAGE = `usage: signal <run|explain> [options]

  run --template <id> --state <file|-> [--shadow] [--expected <file>] [--json] [--root <dir>]
  explain <template-id> [--root <dir>]
`;

/** Parse the `signal` argv: closed op set and closed flag set. */
interface SignalArgs {
  op: string;
  flags: Map<string, string | true>;
}
function parseSignalArgs(argv: readonly string[]): SignalArgs | null {
  const op = argv[0];
  if (!op) return null;
  const flags = new Map<string, string | true>();
  const valueFlags = new Set(["--template", "--state", "--root", "--expected"]);
  const boolFlags = new Set(["--shadow", "--json", "--debug", "--profile"]);
  // `explain <id>` names the template id as its one positional token; a second
  // positional has no meaning anywhere in this family, so it refuses.
  let positional: string | null = null;
  for (let i = 1; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith("--")) {
      if (op === "explain" && positional === null) {
        positional = token;
        continue;
      }
      return null;
    }
    if (valueFlags.has(token)) {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith("--")) return null;
      flags.set(token.slice(2), value);
      i += 1;
    } else if (boolFlags.has(token)) {
      flags.set(token.slice(2), true);
    } else {
      return null;
    }
  }
  if (positional !== null) flags.set("positional", positional);
  return { op, flags };
}

/** The `signal` subcommand entry (registered in `RUNNER_COMMANDS`). It returns
 *  the exit code the seam's contract reads, so a network run's outcome is
 *  awaited before the process settles. */
export async function main(argv: readonly string[] = process.argv.slice(2), options: SignalOptions = {}): Promise<number | void> {
  const parsed = parseSignalArgs(argv);
  if (parsed === null) {
    process.stderr.write(USAGE);
    return 2;
  }
  if (parsed.op === "--help" || parsed.op === "-h" || parsed.op === "help") {
    process.stdout.write(USAGE);
    return 0;
  }
  const root = path.resolve((parsed.flags.get("root") as string | undefined) ?? options.root ?? process.cwd());
  const env = options.env ?? process.env;
  const now = options.now ?? (() => new Date().toISOString());

  if (parsed.op === "explain") return explainSignal(parsed, root);
  if (parsed.op === "run") return runSignal(parsed, root, env, options, now, argv);

  process.stderr.write(`signal: unknown op "${parsed.op}"\n${USAGE}`);
  return 2;
}

/** The `signal explain` op: the closed option set and the declared rules. */
function explainSignal(parsed: SignalArgs, root: string): number {
  const fromFlag = parsed.flags.get("template");
  // `explain <id>` names the id positionally; a `--template` value is the same
  // id spelled with a flag. Both are one id, never two.
  const rawPositional = parsed.flags.get("positional");
  const positional = typeof rawPositional === "string" ? rawPositional : null;
  const templateId = typeof fromFlag === "string" ? fromFlag : positional;
  if (!templateId) {
    process.stderr.write("signal explain: a template id is required\n");
    return 2;
  }
  const loaded = loadDecisionTemplate(root, templateId);
  if (!loaded.ok) {
    process.stderr.write(`SIGNAL REFUSAL — template ${templateId} failed validation\n`);
    for (const issue of loaded.issues) process.stderr.write(`  ${issue.path}: ${issue.message}\n`);
    return 2;
  }
  const template = loaded.template;
  const optionsSet = template.question.options ?? [];
  const lines = [
    `SIGNAL EXPLAIN — ${template.id} · ${DECISION_TEMPLATE_SCHEMA}`,
    `consumer: ${template.consumer}`,
    `question: ${template.question.kind} · ${template.question.text}`,
    `options: ${optionsSet.length > 0 ? optionsSet.join(", ") : "(none — not a choice)"}`,
    `threshold: ${template.threshold}`,
    `escalation: ${template.escalation.target}`,
    `cascade: ${template.cascade ? `${template.cascade.reask ? "re-ask" : "no"} · ${template.cascade.facts.join(", ")}` : "(none)"}`,
  ];
  process.stdout.write(`${lines.join("\n")}\n`);
  return 0;
}

/** The `signal run` op: template → config → provider → client → result → log. */
async function runSignal(
  parsed: SignalArgs,
  root: string,
  env: Record<string, string | undefined>,
  options: SignalOptions,
  now: () => string,
  argv: readonly string[],
): Promise<number | void> {
  const feedback = createFeedback({ tier: parseFeedbackArgs([...argv]).tier, subject: "signal" });
  feedback.attach();
  const templateId = parsed.flags.get("template");
  const stateArg = parsed.flags.get("state");
  if (typeof templateId !== "string" || typeof stateArg !== "string") {
    process.stderr.write("signal run: --template and --state are required\n");
    return 2;
  }
  const loaded = loadDecisionTemplate(root, templateId);
  if (!loaded.ok) {
    process.stderr.write(`SIGNAL REFUSAL — template ${templateId} failed validation\n`);
    for (const issue of loaded.issues) process.stderr.write(`  ${issue.path}: ${issue.message}\n`);
    return 2;
  }
  const template = loaded.template;

  const read = readState(root, stateArg);
  if (!read.ok) {
    process.stderr.write(`SIGNAL REFUSAL — ${read.detail}\n`);
    return 2;
  }
  const state = read.state;

  const flaggedMode: "shadow" | "on" = parsed.flags.get("shadow") === true ? "shadow" : "on";
  const questions = questionsOf(template);
  const requestDigest = requestDigestOf(template.id, state, questions);
  const stateDigest = stateDigestOf(state);

  // Resolve the `decisions` section and the provider through the config API's
  // resolved read: an absent section is the fail-closed answer, never an error.
  let section: unknown;
  try {
    const { value } = createConfigApi({ projectDir: root, env }).get("resolved", ["decisions"]) as { value: unknown };
    section = value;
  } catch {
    section = undefined;
  }
  const consumerSwitch = consumerSwitchOf(section, template.consumer);
  const provider = resolveDecisionProvider(section, env);
  const effectiveMode = effectiveModeOf(consumerSwitch, flaggedMode);

  const auditLogPath = options.auditLogPath ?? path.join(root, ...DECISION_AUDIT_LOG_REL.split("/"));
  const provenanceBase = {
    endpoint: provider.configured ? endpointOf(provider.provider.base_url) : "",
    model: provider.configured ? provider.provider.model : "",
    model_version: "",
    template_id: template.id,
    latency_ms: 0,
    request_digest: requestDigest,
    state_digest: stateDigest,
  };
  const wantJson = parsed.flags.get("json") === true;
  // The shadow pilot's compare row (P6, AC10): a `--shadow` run that also names
  // an authorized verdict prints the compare block (and nothing enforces it);
  // `--shadow` alone prints the signal block as before.
  const expectedArg = parsed.flags.get("expected");
  let authorized: AuthorizedVerdict | null = null;
  if (typeof expectedArg === "string") {
    if (effectiveMode !== "shadow") {
      process.stderr.write("signal run: --expected is a shadow-pilot flag; pass --shadow or an `on`/`shadow` consumer\n");
      return 2;
    }
    let expectedText: string;
    try {
      expectedText = fs.readFileSync(expectedArg, "utf8");
    } catch (error) {
      process.stderr.write(`SIGNAL REFUSAL — cannot read authorized verdict: ${(error as Error).message}\n`);
      return 2;
    }
    const readExpected = readAuthorizedVerdict(expectedText);
    if (!readExpected.ok) {
      process.stderr.write(`SIGNAL REFUSAL — ${readExpected.detail}\n`);
      return 2;
    }
    if (readExpected.templateId !== undefined && readExpected.templateId !== template.id) {
      process.stderr.write(
        `SIGNAL REFUSAL — authorized verdict names template ${readExpected.templateId}, not ${template.id}\n`,
      );
      return 2;
    }
    authorized = readExpected.verdict;
  }
  const emit = (result: SignalResult): void => {
    appendAuditRow(auditLogPath, auditRowOf(result, template.question.id, now()));
    if (authorized !== null) {
      const row = compareShadowRow(result, authorized);
      process.stdout.write(wantJson ? `${JSON.stringify(row, null, 2)}\n` : renderShadowRow(row));
      feedback.done(`${result.template_id} · shadow-compare · ${row.agreement}`);
      return;
    }
    process.stdout.write(wantJson ? `${JSON.stringify(result, null, 2)}\n` : renderSignalBlock(result));
    feedback.done(`${result.template_id} · ${result.degradation?.cause ?? "answered"}`);
  };

  // Fail-closed: no provider or the consumer is off → recorded, never called.
  if (!provider.configured) {
    emit(makeResult({
      template,
      mode: effectiveMode,
      verdict: null,
      probabilities: {},
      confidence: null,
      degradation: { cause: UNCONFIGURED, detail: provider.reason },
      provenance: provenanceBase,
    }));
    return;
  }
  if (consumerSwitch === "off") {
    emit(makeResult({
      template,
      mode: effectiveMode,
      verdict: null,
      probabilities: {},
      confidence: null,
      degradation: { cause: UNCONFIGURED, detail: `consumer "${template.consumer}" is off` },
      provenance: provenanceBase,
    }));
    return;
  }
  // Effective mode is already resolved (`effectiveMode`): a shadow switch
  // forces shadow regardless of the flag; the flag only narrows.

  const client = options.client ?? new SystemOneClient();
  const outcome: SystemOneOutcome = await client.ask(provider.provider, { state, questions }, env);
  if (!outcome.ok) {
    emit(makeResult({
      template,
      mode: effectiveMode,
      verdict: null,
      probabilities: {},
      confidence: null,
      degradation: { cause: outcome.cause, detail: outcome.detail },
      provenance: { ...provenanceBase, latency_ms: outcome.latencyMs },
    }));
    return;
  }
  const answer = outcome.response.answers[0];
  const judged = judgeAnswer(template, answer);
  emit(makeResult({
    template,
    mode: effectiveMode,
    verdict: judged.verdict,
    probabilities: answer.probabilities,
    confidence: answer.confidence,
    degradation: judged.degradation === null ? null : { cause: judged.degradation, detail: judged.detail },
    provenance: {
      ...provenanceBase,
      model_version: outcome.response.modelVersion ?? "",
      latency_ms: outcome.latencyMs,
    },
  }));
  return 0;
}

/** The template ids available under a root — the `explain` listing seam. */
export function availableTemplates(root: string): string[] {
  return listDecisionTemplateIds(root);
}

/** The templates directory for a root — exported so a consumer resolves the
 *  same path the loader does instead of spelling it a second time. */
export function templatesDirectory(root: string): string {
  return decisionTemplatesDir(root);
}
