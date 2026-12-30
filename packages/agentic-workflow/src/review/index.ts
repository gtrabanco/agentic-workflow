/**
 * review/index.ts — the `review` subcommand's op dispatcher (unit 1162 S2,
 * issue #1162).
 *
 * One subcommand name, one op today:
 *   - `lint` — the pre-review lint's class registry (S2, review/lint.ts).
 *
 * The bin hands every `review` invocation here, so the subcommand keeps one
 * entry and one usage block. No op runs on an unknown verb: the closed-world
 * refusal is exit 2.
 */

import process from "node:process";

import { main as lintMain } from "./lint.ts";

const USAGE =
  "usage: agentic-workflow review <lint> [args...]\n\n"
  + "  lint    [--root <dir>] [--candidates <json>] [--findings-table <path>] [--base <rev>]   the pre-review lint (review-lint@1)\n";

/** The `review` op dispatcher (the dispatch table's entry). */
export function main(argv: readonly string[] = process.argv.slice(2), options: Record<string, unknown> = {}): number {
  const op = argv[0];
  if (!op || op === "--help" || op === "-h") {
    process.stdout.write(USAGE);
    return op ? 0 : 2;
  }
  if (op === "lint") return lintMain(argv.slice(1), options);
  process.stderr.write(`REVIEW — error\nUnknown op: ${op}\n${USAGE}`);
  return 2;
}
