/**
 * fold/index.ts — the `fold` subcommand's op dispatcher (unit 1162 S3, issue
 * #1162).
 *
 * One subcommand name, one op today:
 *   - `verify` — the fold's claim verification receipt (S3, fold/verify.ts).
 *
 * The bin hands every `fold` invocation here, so the subcommand keeps one
 * entry and one usage block. No op runs on an unknown verb: the closed-world
 * refusal is exit 2.
 */

import process from "node:process";

import { main as verifyMain } from "./verify.ts";

const USAGE =
  "usage: agentic-workflow fold <verify> [args...]\n\n"
  + "  verify  --claims <file> [--root <dir>]   re-derive every fold claim row at the head (fold-verify@1)\n";

/** The `fold` op dispatcher (the dispatch table's entry). */
export function main(argv: readonly string[] = process.argv.slice(2), options: Record<string, unknown> = {}): number {
  const op = argv[0];
  if (!op || op === "--help" || op === "-h") {
    process.stdout.write(USAGE);
    return op ? 0 : 2;
  }
  if (op === "verify") return verifyMain(argv.slice(1), options);
  process.stderr.write(`FOLD — error\nUnknown op: ${op}\n${USAGE}`);
  return 2;
}
