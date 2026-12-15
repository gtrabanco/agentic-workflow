/**
 * reconstruct.d.mts — the type projection of `reconstruct.mjs` (#624, #855).
 *
 * A projection of the module's published names, compared against the module by
 * the exports gate, never a second contract.
 */

/** The contract id of the answer this command prints. */
export declare const RECONSTRUCT_CONTRACT_ID: string;

/** The per-session JSONL store the live sink writes, relative to a project root. */
export declare const DEFAULT_JSONL: string;

/** The provenance prefix a reconstructed record carries (owned by the ledger writer). */
export declare const RECONSTRUCT_SOURCE_PREFIX: string;

/** The provenance prefix the live sink writes (owned by the ledger writer). */
export declare const LIVE_SOURCE_PREFIX: string;

/** The session identity a provenance string names (owned by the ledger writer). */
export { sessionKeyOf } from "./ledger.mjs";

/** A refusal: the command answers `RECONSTRUCT REFUSAL — <message>` and exits 2. */
export declare class ReconstructRefusal extends Error {}

/** The Pi agent directory: `$PI_CODING_AGENT_DIR`, else `~/.pi/agent`. */
export declare function piAgentDir(env?: NodeJS.ProcessEnv, home?: string): string;

/** Every transcript a project owns, in either store layout, with each one's project key. */
export declare function listTranscripts(options?: {
  agentDir?: string;
  project?: string | null;
}): { path: string; project: string | null }[];

/** The unit slugs the target checkout's real unit census holds (#947). */
export declare function unitCensus(project: string): Set<string>;

/** One transcript's attribution evidence: worktree names and unit-doc write paths. */
export interface AttributionEvidence {
  worktree?: string[];
  unitDocWrites?: string[];
}

/** The attribution verdict: the unit (or null) and the evidence that answered. */
export interface AttributionVerdict {
  unit: string | null;
  source: "none" | "ambiguous" | "unresolved" | "worktree" | "unit-doc-write";
}

/** The attribution rule: the A+ verdict for one transcript's evidence against a census. */
export declare function attributionOf(evidence?: AttributionEvidence, census?: Set<string>): AttributionVerdict;

/** One record a transcript answered, in the published field order. */
export type ReconstructedRecord = Record<string, string | number | null>;

/** One transcript the reconstruction read, and the record it answered. */
export declare function reconstructRecord(transcriptPath: string): {
  record?: ReconstructedRecord;
  ordered?: ReconstructedRecord;
  skip?: string;
};

/** Every transcript a project owns, split into records and named skips. */
export declare function reconstructProject(options?: {
  agentDir?: string;
  project?: string | null;
}): {
  transcripts: unknown[];
  records: ReconstructedRecord[];
  skipped: { path: string; reason: string }[];
  attribution: AttributionVerdict[];
};

/** The aggregation the `stats` answer prints; a group sums only what was measured. */
export declare function statsOf(options: {
  project: unknown;
  records: ReconstructedRecord[];
  skipped?: unknown[];
  byModel?: boolean;
  byDate?: boolean;
}): unknown;

/** One JSON object per record, in the published field order. */
export declare function recordsText(records: ReconstructedRecord[]): string;

/** Append to the JSONL store only the sessions it does not already carry. */
export declare function mergeIntoJsonl(options: { path: string; records: ReconstructedRecord[] }): {
  added: number;
  skipped: number;
};

/** The per-cell honesty verdicts of the transcript as a usage-corpus source (#948). */
export declare function corpusHonesty(): {
  tools: { status: "honest"; source: string };
  subcommands: { status: "partial"; source: string };
  skills: { status: "partial"; source: string };
  mcps: { status: "refused"; reason: string };
};

/** Fill an existing reconstructed row's null corpus cells in place (#948, D2). */
export declare function fillJsonlCorpus(options: { path: string; records: ReconstructedRecord[] }): {
  filled: number;
  sessions: string[];
};

/** Append to the ledger only the sessions it does not already carry. */
export declare function mergeIntoLedger(options: { path: string; records: ReconstructedRecord[] }): {
  added: number;
  skipped: number;
};

/** The command entry: `stats|samples|write` plus flags — exit 0 answered, 2 refused. */
export declare function main(
  argv: string[],
  options?: {
    cwd?: string;
    env?: NodeJS.ProcessEnv;
    stdout?: (text: string) => void;
    stderr?: (text: string) => void;
  },
): number;
