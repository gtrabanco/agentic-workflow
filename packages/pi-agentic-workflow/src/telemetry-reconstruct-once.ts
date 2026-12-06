/**
 * telemetry-reconstruct-once.ts — an empty ledger fills itself from Pi's own
 * transcripts, once (issue #855 S11/S12, the never-landed half of #624).
 *
 * A project that enables telemetry after months of Pi sessions starts with an
 * empty ledger and no history. The reconstruction that #624 shipped is manual
 * (`telemetry reconstruct write`); this module is the automatic half the request
 * asks for: when the ledger carries no row, read the transcripts the project's
 * own sessions left behind and merge them in.
 *
 * Four rules, each a case in `test/telemetry-auto-reconstruct.test.mjs`:
 *
 *  - **The condition is the empty ledger.** A ledger carrying a row is left
 *    alone: this is a first-enable fill, not a reconciliation that runs behind
 *    the operator's back.
 *  - **A missing ledger is a skip.** The live sink owns creating that document
 *    and its grammar; a reconstruction that created one would decide a project's
 *    grammar for it.
 *  - **The merge is the #624 merge**, keyed by the session id after either
 *    producer prefix, so a second run adds nothing.
 *  - **A failure is reported, never thrown.** This runs inside `session_start`,
 *    where an exception would cost the session both its telemetry and its work.
 */

import fs from "node:fs";
import path from "node:path";

import { LEDGER_PATH, parseLedger } from "@gtrabanco/agentic-workflow/src/telemetry/ledger.mjs";
import {
  mergeIntoJsonl,
  mergeIntoLedger,
  piAgentDir,
  reconstructProject,
} from "@gtrabanco/agentic-workflow/src/telemetry/reconstruct.mjs";

export interface AutoReconstructOptions {
  /** The project the transcripts belong to and the ledger lives in. */
  readonly root: string;
  /** The ledger to fill; defaults to the project's `docs/workflow/TIER_COST.md`. */
  readonly ledgerPath?: string;
  /** The per-session JSONL to fill beside it, when the project configured one. */
  readonly jsonFile?: string;
  /** Pi's agent directory; defaults to `$PI_CODING_AGENT_DIR` / `~/.pi/agent`. */
  readonly agentDir?: string;
  /** Where a failure is reported. Absent means the caller has no channel. */
  readonly report?: (message: string) => void;
}

export interface AutoReconstructResult {
  readonly status: "merged" | "skipped" | "failed";
  readonly reconstructed?: number;
  readonly reason?: string;
}

/**
 * Fill an empty ledger from the project's transcripts, or say why it did not.
 *
 * The ledger is parsed before anything is written, so a document this reader
 * refuses (no grammar block, two of them, a drifted header) fails the run with
 * nothing touched. The records are then merged through the #624 merge into each
 * destination that exists, which is what keeps a second run a no-op.
 */
export function runAutoReconstruct(options: AutoReconstructOptions): AutoReconstructResult {
  const root = path.resolve(options.root);
  const ledgerPath = options.ledgerPath ?? path.join(root, LEDGER_PATH);
  try {
    if (!fs.existsSync(ledgerPath)) return { status: "skipped", reason: "the project carries no ledger yet" };
    const parsed = parseLedger(fs.readFileSync(ledgerPath, "utf8"));
    if ("error" in parsed) {
      throw new Error(`${ledgerPath}: ${parsed.error} (${parsed.detail ?? "no detail"})`);
    }
    if (parsed.rows.length > 0) return { status: "skipped", reason: "the ledger already carries a sample" };

    const agentDir = options.agentDir ?? piAgentDir();
    const { records } = reconstructProject({ agentDir, project: root });
    if (records.length > 0) {
      // The ledger first: it is the store a project keeps in git, and the merge
      // dedups by session id, so a later JSONL failure still never doubles a row.
      mergeIntoLedger({ path: ledgerPath, records });
      if (options.jsonFile !== undefined) mergeIntoJsonl({ path: options.jsonFile, records });
    }
    return { status: "merged", reconstructed: records.length };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    const message = `pi-agentic-workflow: telemetry could not fill the empty ledger — ${reason}`;
    try {
      options.report?.(message);
    } catch {
      // The caller's channel died under us; the failure is still not silent: the
      // one channel every host has carries it.
      process.stderr.write(`${message}\n`);
    }
    return { status: "failed", reason: message };
  }
}
