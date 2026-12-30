/**
 * review-finder/index.ts — the `review-finder` subcommand's op dispatcher
 * (unit 1162 S1, issue #1162).
 *
 * One subcommand name, three ops:
 *   - `brief` — the finder session's sharp binary gate (S1·A, session-brief.ts);
 *   - `proof` — the spawn plane's proof row (S1·D, spawn-plane.ts);
 *   - `recover` — the finder run's recovery ladder (S1·B, run/index.ts).
 *
 * The bin hands every `review-finder` invocation here, so both ops share one
 * entry and one usage block. No op runs on an unknown verb: the closed-world
 * refusal is exit 2.
 */

import process from "node:process";

import { main as briefMain } from "./session-brief.ts";
import { main as proofMain } from "./spawn-plane.ts";
import { main as recoverMain } from "./run/index.ts";

const USAGE =
  "usage: agentic-workflow review-finder <brief|proof|recover> [args...]\n\n"
  + "  brief   [--env <json>] [--shell <command>] [--raw-env]   the finder session gate (review-finder-brief@1)\n"
  + "  proof   [--env <json>] [--raw-env]                       the spawn plane's proof row (review-finder-spawn-plane@1)\n"
  + "  recover --runs <json> [--no-reclaim] [--no-redispatch]   the finder run's recovery ladder (review-finder-run@1)\n";

/** The `review-finder` op dispatcher (the dispatch table's entry). */
export function main(argv: readonly string[] = process.argv.slice(2), options: Record<string, unknown> = {}): number {
  const op = argv[0];
  if (!op || op === "--help" || op === "-h") {
    process.stdout.write(USAGE);
    return op ? 0 : 2;
  }
  if (op === "brief") return briefMain(argv.slice(1), options);
  if (op === "proof") return proofMain(argv.slice(1), options);
  if (op === "recover") return recoverMain(argv.slice(1), options);
  process.stderr.write(`REVIEW FINDER — error\nUnknown op: ${op}\n${USAGE}`);
  return 2;
}
