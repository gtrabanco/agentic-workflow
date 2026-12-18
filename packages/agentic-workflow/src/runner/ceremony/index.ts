/**
 * index.ts — the ceremony CLI's closed registry (issues #338, #352).
 *
 * One entry, one registry: every ceremony operation is `<object> <subcommand>`
 * under `agentic-workflow ceremony`, with JSON on stdout and the uniform exit
 * contract — 0 success, 1 usage error, 2 ceremonial block.
 *
 * Closed world: an object or operation that is not in the registry is a JSON
 * usage error. The CLI never falls back to an invented shell command, which is
 * the property that makes it a ceremony rather than a suggestion.
 *
 * The modules are the same code the repository ran as `scripts/ceremony/*`;
 * they now import their primitives from `../lib.ts` and their shared parsers
 * from `src/runner/`, and the writer half of `unit`/`plan` still delegates to
 * the router and the linter through the shipped bin — one entry point, never a
 * second derivation.
 */

import { workspace } from "./workspace.ts";
import { docs } from "./docs.ts";
import { findings } from "./findings.ts";
import { ledger } from "./ledger.ts";
import { unit } from "./unit.ts";
import { plan } from "./plan.ts";
import { tier } from "./tier.ts";
import { passive } from "./passive.ts";
import { progress } from "./progress.ts";
import { evidence } from "./evidence.ts";
import { acceptance } from "./acceptance.ts";
import { delta } from "./delta.ts";
import { refutation } from "./refutation.ts";
import { fusion } from "./fusion.ts";
import { review } from "./review.ts";
import { commit } from "./commit.ts";
import { roadmap } from "./roadmap.ts";
import { pr } from "./pr.ts";
import { fail } from "../lib.ts";

/** The closed object set: one handler per object. */
export const REGISTRY: Readonly<Record<string, (op: string, argv: string[], cwd?: string) => unknown>> = Object.freeze({
  workspace,
  docs,
  findings,
  ledger,
  unit,
  plan,
  tier,
  passive,
  progress,
  evidence,
  acceptance,
  delta,
  refutation,
  fusion,
  review,
  commit,
  roadmap,
  pr,
});

/** The objects a caller may name, in registry order. */
export const CEREMONY_OBJECTS = Object.keys(REGISTRY);

const EXIT_CODES = { 0: "success", 1: "usage error", 2: "ceremonial block" };

/**
 * CLI entry: the arguments after `agentic-workflow ceremony`.
 * `<object> <subcommand> [flags...]`.
 *
 * @param {string[]} args
 */
export function run(args: string[]): unknown {
  const [object, op, ...rest] = args;

  if (!object) {
    fail("usage", {
      usage: "agentic-workflow ceremony <object> <subcommand> [flags...]",
      objects: CEREMONY_OBJECTS,
      "exit-codes": EXIT_CODES,
    });
  }

  const handler = REGISTRY[object];
  if (!handler) fail("unknown-object", { object, objects: CEREMONY_OBJECTS });

  // Return the handler's answer so an async op (one whose judgment awaits a
  // lazy import, e.g. `review cite`) can be awaited by the dispatch seam.
  return handler(op, rest);
}
