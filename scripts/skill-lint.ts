#!/usr/bin/env node
/**
 * skill-lint.ts — the mechanical half of `skills/skill-lint` (fix #357).
 *
 * The nine checks it runs — a hidden HTML comment, an XML/HTML tag in the
 * frontmatter description, an invisible codepoint, an unpinned external URL, a
 * credential-access or exfiltration-shaped instruction, a Windows-style
 * backslash path, a dated currency claim, a frontmatter flow scalar, and an
 * unanchored rule sentence (issue #834's `SL-09`, report-only) — are owned
 * by `skills/skill-lint/references/CHECKS.md`, together with the declared
 * allowances and the smells this repository deliberately does not adopt.
 *
 * Since issue #591 the checks themselves live in the crate
 * (`packages/agentic-workflow/src/skills/screen.ts`), because the discovery route
 * screens a candidate's tree with the very same code a target project installs.
 * This file is the repository's CLI over that engine: it owns the argv, the
 * block and the exit codes, and the engine owns what a finding is.
 *
 * Usage
 *   bun scripts/skill-lint.ts                     (node fallback, same argv)
 *   bun scripts/skill-lint.ts --root <dir>        scan another tree's skills/
 *   bun scripts/skill-lint.ts --skill <name> …    report the named skill(s) only
 *   bun scripts/skill-lint.ts --json              the same verdict, machine shape
 *
 * Scope: every `*.md` under `<root>/skills/` — the `SKILL.md` and its
 * `references/`, because `npx skills add` ships the folder and an installing
 * agent reads both.
 *
 * stdout: one fixed, byte-stable block — a `skill-lint —` header naming the
 * scope and the check count, one `FINDING <id> <name> <path>:<line> — <detail>`
 * line per finding and one `REPORT <id> …` line per report-only warning
 * (issue #834's SL-09), both in path and line order, a `warnings:` line when
 * warnings exist, the findings tally, then `verdict`.
 * exit: 0 only when the verdict is `PASS`; 1 when it is `FAIL`; 2 on a usage
 * error (an unknown flag, or a `--skill` that is not in the tree).
 *
 * The block is written, then the code is set — never `process.exit()` (issue
 * #895). A write to a POSIX **pipe** is asynchronous under `node`, so an exit
 * that follows the last `console.log` discards whatever is still queued and the
 * reader loses the tail: the shipped tree's report crosses the 64 KiB pipe
 * buffer, which is why the sweep case answered 24/1 under `node` and 25/0 under
 * `bun` on the same bytes. `process.exitCode` lets the loop empty first.
 * The same repair opens the early-close mode (`| head`, `| grep -m1`), so a
 * closed read end raises `EPIPE` — swallowed, because the chunk is already lost
 * and the verdict's code is the answer. Both halves are feature 37's F22/F25
 * findings, and both are pinned in this CLI's suite.
 *
 * Read-only: it writes nothing, calls no network, has no external dependency,
 * and holds no state between runs — the same bytes always print the same block.
 * Its sibling suite is `tests/skill-lint.test.mjs` (one fixture per check,
 * the ablation of each, the shipped tree's clean pin, and the two pipe cases
 * of issue #895).
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { SKILL_SCREEN_CHECKS, byPathThenLine, discoverSkillFiles, screenSkillTree } from "../packages/agentic-workflow/src/skills/screen.ts";

const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function usage(message: string): number {
  process.stderr.write(`skill-lint: ${message}\n`);
  process.stderr.write("usage: bun scripts/skill-lint.ts [--root <dir>] [--skill <name> ...] [--json]\n");
  return 2;
}

/** The exit code the run ends on — the caller assigns it, never exits on it. */
function main(argv: string[]): number {
  let root: string | null = null;
  let json = false;
  const only: string[] = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--json") json = true;
    else if (arg === "--root") {
      const value = argv[index + 1];
      if (value === undefined) return usage("--root needs a directory");
      root = path.resolve(value);
      index += 1;
    } else if (arg === "--skill") {
      const value = argv[index + 1];
      if (value === undefined) return usage("--skill needs a skill name");
      only.push(value);
      index += 1;
    } else return usage(`unknown argument ${arg}`);
  }

  const explicit = root !== null;
  root = root ?? DEFAULT_ROOT;
  if (!fs.existsSync(root)) return usage(`root ${root} does not exist`);

  const { missing } = discoverSkillFiles({ root, only: [...new Set(only)] });
  if (missing.length > 0) return usage(`no such skill in the tree: ${missing.join(", ")}`);

  const { files, findings, warnings, tally, verdict } = screenSkillTree({ root, only: [...new Set(only)] });
  const scope = explicit ? root : ".";
  const code = verdict === "PASS" ? 0 : 1;

  if (json) {
    console.log(
      JSON.stringify(
        {
          root: scope,
          files: files.length,
          checks: SKILL_SCREEN_CHECKS,
          findings,
          warnings,
          tally,
          verdict,
        },
        null,
        2,
      ),
    );
    return code;
  }

  console.log(`skill-lint — ${files.length} file(s) · ${SKILL_SCREEN_CHECKS.length} check(s) · root ${scope}`);
  const sorted = [...findings, ...warnings].sort(byPathThenLine);
  for (const finding of sorted) console.log(`${finding.report ? "REPORT" : "FINDING"} ${finding.id} ${finding.name} ${finding.file}:${finding.line} — ${finding.detail}`);
  if (warnings.length > 0) console.log(`warnings: ${warnings.length} (report-only — they never fail the verdict)`);
  console.log(`skill-lint: ${findings.length} finding(s) in ${tally.files} file(s)`);
  console.log(`verdict: ${verdict}`);
  return code;
}

// A closed read end (`| head -1`) is how a human reads a report, not an error:
// the truncated chunk is already gone, so swallow EPIPE and keep the verdict's
// code. Anything else is a real write failure and must not be hidden.
for (const stream of [process.stdout, process.stderr]) {
  stream.on("error", (error: NodeJS.ErrnoException) => {
    if (error && error.code === "EPIPE") return;
    throw error;
  });
}

process.exitCode = main(process.argv.slice(2));
