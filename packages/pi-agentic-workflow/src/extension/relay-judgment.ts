/**
 * relay-judgment.ts — the #444 SystemOne judgment's wiring half (issue #1037
 * S2/F5, the fold's G-B).
 *
 * The L2 guard's deterministic core is `relayBashGuard`; the #444 question it
 * carries (`relayGuardQuestion` / `relayGuardFailure`) was test-only before this
 * module: nothing answered the question and nothing recorded a judgment. This is
 * that path, one narrow surface:
 *
 *  - **Configured or not is read, never guessed.** The `command-risk` consumer's
 *    switch and the provider entry resolve through the crate's config API — the
 *    same read `signal run` itself performs — so the extension's answer and the
 *    runner's cannot disagree (IR1: the schema package's `decisions` section is
 *    the one owner of the shape).
 *  - **The judgment is asked in-process, recorded, never blocking.** `signal
 *    run` main is invoked over a temp state document with the guarded facts
 *    (command, path, slug, pattern); its typed `signal-result@1` rides into
 *    `relayGuardFailure` — the #444 adapter's own fail-open mapping — and the
 *    refusal text gains the recorded signal line. The verdict never flips the
 *    deterministic trigger's answer: `execute` always.
 *  - **Every unavailability cause is a recorded `execute`.** No section,
 *    `provider: null`, consumer `off`, an absent template or a refused run all
 *    answer `signal: unconfigured` with the reason — fail-open identical to the
 *    runner's own degradation, never a silent pass.
 *
 * Written against the fold's F5 case: consumer on + no provider → the call
 * proceeds and the judgment lands in `.agentic-workflow/decisions/audit.jsonl`
 * (#444's decisions-are-recorded rule), never a test-only shape.
 */

import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { relayGuardFailure, type RelayGuardFailure } from "@gtrabanco/pi-core/guards/relay-bash-guard";

/** The guard's coordinates: the consumer and template the #444 question names. */
export const RELAY_JUDGMENT_CONSUMER = "command-risk";
export const RELAY_JUDGMENT_TEMPLATE = "relay-packet-guard";

/** What the wiring knows about one guard trigger, the judgment's context. */
export interface RelayJudgmentContext {
  /** The bash command that tripped the deterministic trigger. */
  command: string;
  /** The guarded packet path the trigger resolved. */
  path: string;
  /** The packet slug the path belongs to. */
  slug: string;
  /** The direct-write pattern id that fired. */
  pattern: string;
  /** The workspace root the call ran against. */
  cwd: string;
}

/** One recorded #444 answer: the fail-open decision beside the signal. */
export interface RelayJudgmentOutcome {
  /** The decision the guard acts on — always `execute` (fail-open, S2). */
  decision: "execute";
  /** The recorded #444 mapping (S2): the signal and its unavailability reason. */
  judgment: RelayGuardFailure;
  /** The one-line signal record the refusal text gains, or null when the wiring is inert. */
  record: string | null;
}

/** The state document the judgment is asked over: the trigger's own facts. */
function stateDocumentOf(context: RelayJudgmentContext): string {
  return JSON.stringify({
    command: context.command,
    path: context.path,
    slug: context.slug,
    pattern: context.pattern,
    question: "A bash direct-write targets a guarded relay packet document — allow or decline?",
  });
}

/**
 * Ask the #444 question for one guard trigger and record the answer.
 *
 * Unconfigured everywhere → the wiring is inert (record `null`), exactly the
 * pre-F5 behaviour. When anything is configured, `signal run` answers —
 * answered or degraded — the typed result is mapped through `relayGuardFailure`
 * and the one-line record rides in the refusal. The mapping can never block:
 * `relayGuardFailure` answers `execute` on every input.
 */
export async function relayJudgmentOf(
  context: RelayJudgmentContext,
  options: { env?: Record<string, string | undefined> } = {},
): Promise<RelayJudgmentOutcome> {
  const failOpen = (reason: string | null): RelayJudgmentOutcome => ({
    decision: "execute",
    judgment: reason === null
      ? { decision: "execute", signal: null, reason: "unconfigured" }
      : { decision: "execute", signal: null, reason },
    record: null,
  });

  const { createConfigApi } = await import("@gtrabanco/agentic-workflow/config/api");
  const signal = await import("@gtrabanco/agentic-workflow/signalone");
  const { main, availableTemplates } = signal;
  // An absent template means the operator never shipped the #444 question —
  // the same fail-open as an off switch, with the absence named.
  if (!availableTemplates(context.cwd).includes(RELAY_JUDGMENT_TEMPLATE)) {
    return failOpen(`template ${RELAY_JUDGMENT_TEMPLATE} is absent under template/.agentic-workflow/decisions`);
  }

  // The one config read: the section's resolved answer decides inert vs asked,
  // mirroring `signal run`'s own resolution so the two can never disagree.
  let section: unknown;
  try {
    ({ value: section } = createConfigApi({ projectDir: context.cwd, env: options.env }).get("resolved", [
      "decisions",
    ]) as { value: unknown });
  } catch {
    return failOpen("config read failed");
  }
  const consumers = (section as { consumers?: Record<string, unknown> } | undefined)?.consumers;
  const consumerSwitch = consumers?.[RELAY_JUDGMENT_CONSUMER];
  if (consumerSwitch !== "on" && consumerSwitch !== "shadow") return failOpen(null);

  // The consumer is enabled: ask through `signal run` in-process. The adapter
  // answers every unavailability cause itself (no provider → `unconfigured`,
  // template absent → the named refusal) — and its audit log row is the record
  // (#444's decisions-are-recorded rule), which is why the ask goes through the
  // main path even when the provider is absent.
  //
  // The state file rides the workspace (`.agentic-workflow/decisions/`, beside
  // the audit log the ask itself appends): `signal run` refuses a state path
  // outside the root it is asked over, and a temp dir would always be outside.
  const stateDir = join(context.cwd, ".agentic-workflow", "decisions");
  mkdirSync(stateDir, { recursive: true });
  const statePath = join(stateDir, "relay-judgment.state.json");
  try {
    writeFileSync(statePath, stateDocumentOf(context));
    const chunks: string[] = [];
    const originalWrite = process.stdout.write.bind(process.stdout);
    process.stdout.write = (chunk: Uint8Array | string): boolean => {
      chunks.push(typeof chunk === "string" ? chunk : Buffer.from(chunk).toString("utf8"));
      return true;
    };
    let code: number | void;
    try {
      code = await main(
        ["run", "--template", RELAY_JUDGMENT_TEMPLATE, "--state", statePath, "--json", "--root", context.cwd],
        { root: context.cwd, env: options.env ?? process.env as Record<string, string | undefined> },
      );
    } finally {
      process.stdout.write = originalWrite;
    }
    const text = chunks.join("");
    if (code !== 0 && code !== undefined) return failOpen(`signal run exited ${code}`);
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(text) as unknown;
    } catch {
      return failOpen("signal run produced no typed result");
    }
    const record = (parsed ?? {}) as { verdict?: unknown; degradation?: { cause?: unknown; detail?: unknown } };
    const verdict = typeof record.verdict === "string" ? record.verdict : null;
    const degradation = record.degradation as { cause?: unknown } | undefined;
    const cause = degradation !== null && degradation !== undefined && typeof degradation.cause === "string" ? degradation.cause : null;
    const judgment = relayGuardFailure(
      cause === null ? { available: true, verdict } : { available: false, reason: cause },
    ) ?? { decision: "execute" as const, signal: null, reason: "signal" };
    const signalPart = cause === null ? `signal ${verdict ?? "permitted"}` : `unavailable (${cause})`;
    return {
      decision: "execute",
      judgment,
      record: `#444 judgment — consumer ${RELAY_JUDGMENT_CONSUMER}: ${signalPart} (recorded in .agentic-workflow/decisions/audit.jsonl)`,
    };
  } finally {
    rmSync(statePath, { force: true });
  }
}
