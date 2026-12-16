/**
 * index.d.mts — the type projection of `index.mjs` (issue #842).
 *
 * Same rule as `tool-choice/policy.d.mts`: a projection of what the module
 * exports, compared against the module by the suite (the parity case in
 * `packages/agentic-workflow/test/lane-era-lineage.test.mjs`), never a second contract. The pi
 * package's `planLedger` guard imports this module, so a TS consumer needs the
 * names without re-deriving the shapes.
 */

/** The two moments the verdict can judge, in display order. */
export declare const OBLIGATION_STAGES: readonly string[];

/** Body of a `## <name>` section (after its heading line), or `null`. */
export declare function sectionBody(text: string, name: string): string | null;

/** The `Steps:`/`Skipped:`/`Budget:` lines a unit doc pastes, or `null`. */
export declare function parseTriagedBlock(doc: string): Record<string, string> | null;

/** One ledger row as the reader sees it. */
export interface ObligationRow {
  readonly id: string;
  readonly status: string;
  readonly evidence: string;
  readonly cells: number;
  readonly malformed?: { readonly got: number; readonly want: number };
}

/** A parsed ledger table: present or not, with its rows and header width. */
export interface ObligationTable {
  readonly present: boolean;
  readonly rows?: readonly ObligationRow[];
  readonly headerCells?: number;
}

/** Parse obligation table rows for the table that starts at the `obligation-id` header. */
export declare function parseObligationTable(text: string | null | undefined): ObligationTable;

/** The unit's ledger: `source` names the home the rows came from. */
export interface ObligationLedger extends ObligationTable {
  readonly source: string;
  readonly ok?: boolean;
  readonly reason?: string;
}

/** The unit's obligations ledger, from either home, never both. */
export declare function obligationLedger(doc: string, separateFileText: string | null): ObligationLedger;

/** The differing triage line names, in fixed order — empty when identical. */
export declare function compareTriagedLines(
  pasted: Record<string, string> | null,
  rederived: Record<string, string> | null,
): readonly string[];

/** The verdict at one stage. */
export interface ObligationVerdict {
  readonly ok: boolean;
  readonly stage: string;
  readonly count: number;
  readonly verified: number;
  readonly notApplicable: number;
  readonly open: readonly ObligationRow[];
  readonly faults: readonly string[];
  readonly reason: string;
  readonly source?: string;
}

/** Classify the ledger at `stage` (default `close`). */
export declare function classifyObligations(ledger: ObligationLedger, stage?: string): ObligationVerdict;

/** Whether the document carries plan outputs — the due-condition both chokepoints read. */
export declare function planOutputsPresent(doc: string): boolean;

/** The one obligations verdict every consumer reads. */
export declare function obligationsVerdict(input: {
  doc: string;
  separateLedgerText?: string | null;
  stage?: string;
}): ObligationVerdict;

/** The unit a branch names, or `null` when it names none. */
export declare function resolveUnitFromBranch(
  root: string,
  branch: string,
): { slug: string; dir: string; kind: string } | { ambiguous: readonly string[] } | null;

/** The command: reads bytes, writes none; returns nothing and sets the exit code. */
export declare function main(argv?: readonly string[], options?: { root?: string }): void;
