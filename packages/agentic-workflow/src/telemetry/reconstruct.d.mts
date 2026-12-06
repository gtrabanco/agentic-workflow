/**
 * reconstruct.d.mts — the type projection of `reconstruct.mjs` (#624, #855).
 *
 * A projection of what an importing package uses, compared against the module by
 * its consumer suites, never a second contract.
 */

/** The contract id of the answer this command prints. */
export declare const RECONSTRUCT_CONTRACT_ID: string;

/** The per-session JSONL store the live sink writes, relative to a project root. */
export declare const DEFAULT_JSONL: string;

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
}): { transcripts: unknown[]; records: ReconstructedRecord[]; skipped: { path: string; reason: string }[] };

/** The Pi agent directory: `$PI_CODING_AGENT_DIR`, else `~/.pi/agent`. */
export declare function piAgentDir(env?: NodeJS.ProcessEnv, home?: string): string;

/** Append to the JSONL store only the sessions it does not already carry. */
export declare function mergeIntoJsonl(options: { path: string; records: ReconstructedRecord[] }): {
  added: number;
  skipped: number;
};

/** Append to the ledger only the sessions it does not already carry. */
export declare function mergeIntoLedger(options: { path: string; records: ReconstructedRecord[] }): {
  added: number;
  skipped: number;
};
