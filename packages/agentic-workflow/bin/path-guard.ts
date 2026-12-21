#!/usr/bin/env node
// Tier 1 path-protection gate (feature 60).
//
// Deterministic, read-only, offline: it reads the effective policy, the plan
// declaration, the escape records, and the changed paths derived from git,
// evaluates every (path, operation) pair, and prints one fixed block. It writes
// nothing (the git reads use `--no-optional-locks`, so not even `.git/index`).
//
// The runner itself lives in `../src/path-guard.ts`: the fold's repair receipt
// re-derives the same verdict (issue #880), so the changed-path reader and the
// evaluation have one owner and this file only owns the grammar of the command.
//
// usage: path-guard --unit <unit-dir> --phase <P<n>> [--base <ref>] [--help]
// prints:
//   PATH-GUARD <pass|fail> — <code>
//   offenders: <path:operation:reason[, …]|none>
//   phase: <P<n>> · freeze-after: <P<m>|none|n/a> · checked: <n>   (n/a when no declaration)
//   DEGRADED — <code>: <detail>        (only when a degradation is reported; code ∈
//                                        missing-config | malformed-config | ignored-removal | ignored-lowering)
// exit: 0 pass | 1 fail | 2 usage error

import { PathGuardRefusal, renderPathGuardBlock, runPathGuard } from "../src/path-guard.ts";

const USAGE =
  "usage: path-guard --unit <unit-dir> --phase <P<n>> [--base <ref>] [--help]\n\n" +
  "  --unit <dir>    the unit directory holding the plan declaration and records\n" +
  "  --phase <P<n>>  the phase whose protected changes are checked\n" +
  "  --base <ref>    union the committed range <ref>..HEAD into the changed paths\n" +
  "  --help          print this usage and exit 0\n";

function fail(message: string): number {
  process.stderr.write(`path-guard: ${message}\n`);
  process.stderr.write(USAGE);
  return 2;
}

function main(argv: string[]): number {
  const args = [...argv];
  let unit = "";
  let phase = "";
  let base = "";
  while (args.length > 0) {
    const arg = args.shift();
    if (arg === "--help") {
      process.stdout.write(USAGE);
      return 0;
    }
    if (arg === "--unit") unit = args.shift() ?? "";
    else if (arg === "--phase") phase = args.shift() ?? "";
    else if (arg === "--base") base = args.shift() ?? "";
    else return fail(`unknown argument: ${arg}`);
  }
  if (unit === "") return fail("--unit is required");

  let result;
  try {
    result = runPathGuard({ root: process.cwd(), unit, phase, base });
  } catch (error) {
    if (error instanceof PathGuardRefusal) return fail(error.message);
    throw error;
  }
  process.stdout.write(`${renderPathGuardBlock(result)}\n`);
  return result.verdict === "pass" ? 0 : 1;
}

process.exitCode = main(process.argv.slice(2));
