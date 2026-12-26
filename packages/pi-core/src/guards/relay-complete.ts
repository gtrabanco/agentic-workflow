/**
 * relay-complete.ts — the write-time carrier for the `Complete` transition
 * (issue #1016).
 *
 * The detection already exists: `relay check` refuses a `Complete` baton with
 * no current review receipt (issue #680). It used to run only when a person
 * invoked it after the fact, so a relay could record `State: Complete` with no
 * PR and no receipt. This guard asks the same packet check at the moment a
 * `write`/`edit` would leave that state: it derives the post-write `status.md`
 * bytes with the plan-ledger guard's derivation, runs the crate's
 * `completeTransitionFaults` owner and refuses the call with the existing fault
 * wording and the repair command. A non-Complete baton or a path outside
 * `.agentic-workflow/relays/<slug>/status.md` is never inspected.
 *
 * Pi-free on purpose (the plan-ledger guard's shape): the caller hands in the
 * bytes and the workspace, so the whole decision is testable with no session.
 */

import { batonOf } from "@gtrabanco/agentic-workflow/relay/dispatch";
import { completeTransitionFaults } from "@gtrabanco/agentic-workflow/relay/complete";

import { postWriteText } from "./plan-ledger.js";

/** The narrow slice of a Pi `tool_call` this guard reads. */
export interface RelayCompleteWrite {
  /** `write` or `edit`; any other tool is never inspected. */
  toolName: string;
  /** The workspace-relative write target. */
  path: string;
  /** The workspace root the packet lives under. */
  workspace: string;
  /** `write`: the bytes the call will leave on disk. */
  content?: string | undefined;
  /** `edit`: the replacements the call will apply to `current`. */
  edits?: ReadonlyArray<{ oldText: string; newText: string }> | undefined;
  /** The target's current bytes, read by the caller; `null` when absent. */
  current?: string | null | undefined;
  /** Optional catalog path for the check's `dispatch:` line; faults need none. */
  catalogPath?: string | null | undefined;
}

/** The Pi `tool_call` result shape: `block` plus an actionable `reason`. */
export interface RelayCompleteDecision {
  block: boolean;
  reason?: string;
}

/** The packet baton path this guard owns. */
const RELAY_STATUS = /(?:^|\/)\.agentic-workflow\/relays\/([^/]+)\/status\.md$/u;

/**
 * Decide one `tool_call`. Blocks only a `write`/`edit` to a relay packet's
 * `status.md` that leaves `State: Complete` while the packet check reports any
 * fault; every other tool, path and proposed state passes.
 */
export function relayCompleteGuard(write: RelayCompleteWrite): RelayCompleteDecision {
  const normalized = String(write.path ?? "").replaceAll("\\", "/");
  const match = RELAY_STATUS.exec(normalized);
  if (match === null) return { block: false };
  const text = postWriteText(write);
  if (text === null || batonOf(text).state !== "Complete") return { block: false };
  const slug = match[1];
  const faults = completeTransitionFaults({
    workspace: write.workspace,
    packet: `.agentic-workflow/relays/${slug}`,
    statusText: text,
    catalogPath: write.catalogPath ?? null,
  });
  if (faults.length === 0) return { block: false };
  return {
    block: true,
    reason:
      `relay Complete transition refused — relay check FAILs for ${slug}: ${faults.join("; ")}. ` +
      `Fix the packet and run \`runner relay check ${slug}\` to PASS before writing \`State: Complete\`.`,
  };
}
