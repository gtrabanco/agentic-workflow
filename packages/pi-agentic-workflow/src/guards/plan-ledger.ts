/**
 * plan-ledger.ts — the write-time carrier for the obligations rule (issue #842
 * S4/S8).
 *
 * The rule is coded and invoked at plan close (`unit-doc validate`) and at push
 * (`local-gate`), but a session can still write a plan-done document and never
 * run either — so the same verdict is asked at the moment the document is
 * written. The guard answers only when the ceremony piece is due: a write that
 * leaves plan outputs behind and resolves no ledger home.
 *
 * One reader, one verdict (`IR1`): the due-condition and the ledger verdict are
 * `@gtrabanco/agentic-workflow`'s `unit-lineage` module — the same code the
 * lineage gate, the producer-time check and the relay run. This module owns the
 * write-shaped input, the derivation of a document's post-write bytes, and the
 * words the model reads, and nothing else.
 *
 * Pi-free on purpose (the receipt guard's shape): `index.ts` is the only file
 * that imports Pi values. The disposition is `guard.planLedger.mode`, resolved
 * from the unified config; `allow` stands the guard down, and both other modes
 * refuse — a `tool_call` has no question path, so `ask` answers as `deny`.
 */

import { obligationsVerdict, planOutputsPresent } from "@gtrabanco/agentic-workflow/src/unit-lineage/index.mjs";

/** The narrow slice of a Pi `tool_call` this guard reads. */
export interface PlanLedgerWrite {
  /** `write` or `edit`; any other tool is never inspected. */
  toolName: string;
  /** The write target, workspace-relative or absolute. */
  path: string;
  /** `write`: the bytes the call will leave on disk. */
  content?: string | undefined;
  /** `edit`: the replacements the call will apply to `current`. */
  edits?: ReadonlyArray<{ oldText: string; newText: string }> | undefined;
  /** The target's current bytes, read by the caller; `null` when absent. */
  current?: string | null | undefined;
  /** The unit's `planning-obligations.md` bytes, read by the caller; `null` when absent. */
  separateLedgerText?: string | null | undefined;
}

/** The Pi `tool_call` result shape: `block` plus an actionable `reason`. */
export interface PlanLedgerDecision {
  block: boolean;
  reason?: string;
}

/** A unit doc: the one file the obligations ledger of a unit lives in. */
const UNIT_DOC = /(?:^|\/)(?:docs\/(?:features|fix))\/([^/]+)\/SPEC\.md$/u;

/**
 * The document's bytes after the write. `write` hands them over; `edit` is
 * derived by applying each replacement once, in order, and the derivation gives
 * up — the guard then passes — when a replacement does not match exactly once,
 * because the edit tool itself refuses that call and this guard never invents a
 * prediction of a write that will not happen.
 */
function postWriteText(write: PlanLedgerWrite): string | null {
  if (write.toolName === "write") return typeof write.content === "string" ? write.content : null;
  if (write.toolName !== "edit") return null;
  if (typeof write.current !== "string" || write.edits === undefined) return null;
  let text = write.current;
  for (const edit of write.edits) {
    if (typeof edit?.oldText !== "string" || edit.oldText === "") return null;
    const at = text.indexOf(edit.oldText);
    if (at === -1) return null;
    if (text.indexOf(edit.oldText, at + 1) !== -1) return null;
    text = text.slice(0, at) + (edit.newText ?? "") + text.slice(at + edit.oldText.length);
  }
  return text;
}

/**
 * Decide one `tool_call`. Blocks only a unit-doc write that leaves plan outputs
 * and resolves no ledger home; every other tool, path and disposition passes.
 */
export function planLedgerGuard(write: PlanLedgerWrite, disposition: "allow" | "deny" | "ask" = "ask"): PlanLedgerDecision {
  if (disposition === "allow") return { block: false };
  const match = UNIT_DOC.exec((write.path ?? "").replaceAll("\\", "/"));
  if (match === null) return { block: false };
  const text = postWriteText(write);
  if (text === null || !planOutputsPresent(text)) return { block: false };
  const ledger = obligationsVerdict({ doc: text, separateLedgerText: write.separateLedgerText ?? null, stage: "plan" });
  if (ledger.ok) return { block: false };
  const slug = match[1];
  return {
    block: true,
    reason:
      `this write leaves ${write.path} plan-done with no obligation ledger: ${ledger.reason}. ` +
      `Add one row per normative behaviour to \`### Obligations\` (or to \`planning-obligations.md\` beside the document) — a single \`n/a: <reason>\` row is a full pass — then run \`runner unit-doc ${slug} validate\` to check it. ` +
      "The row shape, the status vocabulary and the evidence rule are owned by `skills/pre-execution-review/references/LEDGERS.md` §2.",
  };
}
