/**
 * resolve.d.mts — the type projection of `resolve.mjs`, the programmatic
 * runner resolver the pi package loads through the exports map (issue #555,
 * published as a mapped surface by #859 P3).
 *
 * Same rule as every twin: a projection of what the module exports, compared
 * against the module by `test/runner.exports.test.mjs`, never a second
 * contract.
 */

/** One candidate's resolution attempt — the evidence a refusal reports. */
export interface RunnerAttempt {
  id: string;
  ok: boolean;
  reason: string;
}

/** The answer: what to spawn, and which route answered (`AGENTIC_WORKFLOW_RUNNER`, `installed`, or a candidate id). */
export interface RunnerResolution {
  source: string;
  program: string;
  argv: string[];
  attempts: RunnerAttempt[];
}

/** A PATH probe a caller injects — the suite's offline seam. */
export interface RunnerProbe {
  has(program: string): boolean;
  version(program: string): string | null;
}

/** The shape this module publishes; the crate suite pins it to its siblings. */
export declare const RESOLVER_CONTRACT_ID: string;

/** The one package every candidate launches, at the pin the contract carries. */
export declare const RUNNER_PACKAGE: string;

/**
 * The closed candidate set, in the order it is tried. Adding a fourth is a
 * contract decision (`runner-set@1` moves with it), never a local preference.
 */
export declare const RUNNER_CANDIDATES: readonly {
  readonly id: string;
  readonly program: string;
  readonly floor: string | null;
  readonly prefix: readonly string[];
  readonly also: { readonly program: string; readonly floor: string } | null;
}[];

/** The resolver's refusal: `attempts` carries one row per candidate tried. */
export declare class RunnerResolutionError extends Error {
  code: string;
  attempts: RunnerAttempt[];
  constructor(message: string, attempts?: RunnerAttempt[]);
}

/** Render one candidate's invocation for a pin and a subcommand's arguments. */
export declare function renderInvocation(
  candidate: { prefix: readonly string[] },
  pin: string,
  args?: string[],
): string;

/**
 * Answer the runner choice: the override first, then a caller's installed bin,
 * then the closed set against the manifest's own floors. Nothing installs or
 * prompts — an environment with none of the set is a typed refusal.
 */
export declare function resolveRunner(options?: {
  args?: string[];
  env?: Record<string, string | undefined>;
  manifest?: { version?: string; engines?: Record<string, string> };
  installed?: { program: string; script: string } | null;
  probe?: RunnerProbe | null;
}): RunnerResolution;
