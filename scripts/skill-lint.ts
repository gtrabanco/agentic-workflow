#!/usr/bin/env node
/**
 * skill-lint.ts — the mechanical half of `skills/skill-lint` (fix #357).
 *
 * The ten checks it runs — a hidden HTML comment, an XML/HTML tag in the
 * frontmatter description, an invisible codepoint, an unpinned external URL, a
 * credential-access or exfiltration-shaped instruction, a Windows-style
 * backslash path, a dated currency claim, a frontmatter flow scalar, an
 * unanchored rule sentence (issue #834's `SL-09`, report-only), and a
 * project-particular citation in distributable prose (fix #1023's `SL-10`) —
 * are owned by `skills/skill-lint/references/CHECKS.md`, together with the
 * declared allowances and the smells this repository deliberately does not
 * adopt.
 *
 * Since issue #591 the first nine checks live in the crate
 * (`packages/agentic-workflow/src/skills/screen.ts`), because the discovery route
 * screens a candidate's tree with the very same code a target project installs.
 * This file is the repository's CLI over that engine: it owns the argv, the
 * block and the exit codes, and the engine owns what a finding is. `SL-10` is
 * the one check the CLI owns: it judges whether *this repository's own prose*
 * leaked a project particular into the distributable set, which is a question
 * about the authoring tree and never about a candidate's — a target project
 * installs the screen, not this repository's issue numbers.
 *
 * Usage
 *   bun scripts/skill-lint.ts                     (node fallback, same argv)
 *   bun scripts/skill-lint.ts --root <dir>        scan another tree's skills/
 *   bun scripts/skill-lint.ts --skill <name> …    report the named skill(s) only
 *   bun scripts/skill-lint.ts --json              the same verdict, machine shape
 *
 * Scope: every `*.md` under `<root>/skills/` — the `SKILL.md` and its
 * `references/`, because `npx skills add` ships the folder and an installing
 * agent reads both. `SL-10` walks the **distributable** skills only: the set an
 * install ships, so a skill that declares `metadata.internal: true` (never
 * distributed by the skills CLI) is out of its scope and its own repo prose is
 * not judged.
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
 * Its sibling suite is `tests/skill-lint.test.ts` (one fixture per check,
 * the ablation of each, the shipped tree's clean pin, and the two pipe cases
 * of issue #895).
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { SKILL_SCREEN_CHECKS, byPathThenLine, discoverSkillFiles, screenSkillFile } from "../packages/agentic-workflow/src/skills/screen.ts";
import type { SkillScreenFinding } from "../packages/agentic-workflow/src/skills/screen.ts";

const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** The check the CLI owns — a repo-authoring leak, never a candidate smell. */
const LEAK_CHECK = Object.freeze({ id: "SL-10", name: "project-particular-leak" });

/**
 * A bare forge citation of this repository: `#N` with no owner qualifier — the
 * `issue #N` / `PR #N` / `(#N)` forms and the bare `#N` a reader cannot resolve
 * on a target. `(?<![\w/.#@-])` leaves a URL fragment (`#section`), an external
 * owner-qualified reference (`cli/cli #10821`), a markdown heading and a lane
 * sub-key (`docs#1`) out. The ordinal sentinel (`the #1 …`) and a roadmap row
 * example (`22-other #7 @ <sha>`) are admitted by the allowlist below.
 */
const FORGE_CITATION = /\b(?:issues?|PR|pull request)\s*#\d+\b|\(#\d+\)|(?<![\w/.#@-])#\d{1,5}(?!\d)/gi;

/**
 * The declared exemptions — the shapes a `#N` can carry while naming no issue
 * of this repository, so the finding is a false positive a reviewer can judge:
 * an external owner-qualified reference (`cli/cli #10821`), a sub-key of a lane
 * or anchor token (`docs#1`), a numeric ordinal in prose (`the #1 …`), and a
 * roadmap-row / receipt example inside backticks (`22-other #7 @ <sha>`).
 */
const LEAK_EXEMPT: readonly { readonly match: RegExp; readonly why: string }[] = [
  { match: /\b[a-z0-9][\w.-]*\/[\w.-]+\s+#\d+/i, why: "an external owner-qualified forge reference" },
  { match: /[\w-]#\d+\b/, why: "a sub-key or anchor token, not a citation" },
  { match: /\bthe #\d+\b/i, why: "a numeric ordinal in prose, not a forge number" },
  { match: /`[^`]*#\d+\s*@\s*/u, why: "a receipt/roadmap-row example inside backticks" },
];

/** Whether a line carries a declared exemption shape. */
const isExemptLine = (line: string): boolean => LEAK_EXEMPT.some((entry) => entry.match.test(line));

/**
 * A dev-tree path: a workspace package's `src/`, `test/` or `bin/` subtree, a
 * repo gate script or a root suite — all resolve on no target install.
 */
const DEV_TREE_PATH = /\b(?:packages\/[\w-]+\/(?:src|test|bin)(?:\/[\w./-]+)?|scripts\/[\w.-]+\.(?:mjs|ts|tsx)|tests\/[\w.-]+\.(?:ts|mjs))\b/g;

/**
 * A relative href that climbs above the skills root. The product boundary is
 * `skills/`: from `skills/<name>/SKILL.md` one `../` reaches a sibling skill and
 * two reach the repo root; from `skills/<name>/references/X.md` two land on the
 * skills root and three leave the product. The budget is therefore the file's
 * own depth below `skills/`, computed per file, never a fixed hop count.
 */
const RELATIVE_HREF = /\]\(((?:\.\.\/)+)/g;

/** How many `../` hops a relative href makes; 0 for a non-climbing href. */
const escapeHops = (href: string): number => (href.match(/\.\.\//g) ?? []).length;

/** How many path segments sit between `skills/` and the file (its escape budget). */
const skillDepth = (file: string): number => {
  const parts = file.split("/");
  if (parts[0] === "skills") return parts.length - 2;
  return parts.length - 1;
};

const LEAK_PATTERNS: readonly { readonly what: string; readonly match: RegExp }[] = [
  { what: "forge citation", match: FORGE_CITATION },
  { what: "dev-tree path", match: DEV_TREE_PATH },
];

/**
 * The relative hrefs on a line that climb above the skills root — the hrefs
 * that resolve on no target install. A file may climb to its own depth before
 * leaving the product, so the budget is `skillDepth(file)`.
 */
const escapingHrefs = (file: string, line: string): string[] => {
  const budget = skillDepth(file);
  const out: string[] = [];
  RELATIVE_HREF.lastIndex = 0;
  for (let hit = RELATIVE_HREF.exec(line); hit !== null; hit = RELATIVE_HREF.exec(line)) {
    if (escapeHops(hit[1]) > budget) out.push(hit[0]);
  }
  return out;
};

/**
 * Whether the skill a file belongs to declares itself internal — a skill's
 * `metadata.internal: true` lives in its `SKILL.md` frontmatter and covers every
 * file of the folder (`npx skills add` skips the whole directory).
 */
const isInternalSkill = (root: string, file: string): boolean => {
  const skillDir = file.startsWith("skills/") ? file.split("/").slice(0, 2).join("/") : null;
  const manifest = path.join(root, skillDir ?? path.dirname(file), "SKILL.md");
  if (!fs.existsSync(manifest)) return false;
  const frontmatter = /^---\n([\s\S]*?)\n---/.exec(fs.readFileSync(manifest, "utf8"));
  return frontmatter !== null && /^\s+internal:\s*true\s*$/m.test(frontmatter[1]);
};

/**
 * `SL-10` — a project-particular citation in distributable prose (fix #1023).
 *
 * The distributable set is every shipped skill that does not declare
 * `metadata.internal: true`, plus the pi package's `prompts/*.md`; a fenced
 * block is a machine grammar and is never scanned. The check is line-based,
 * one finding per leaking line, in line order.
 */
function leakFindings(root: string, files: string[]): SkillScreenFinding[] {
  const out: SkillScreenFinding[] = [];
  const promptsDir = path.join(root, "packages", "pi-agentic-workflow", "prompts");
  const prompts: string[] = fs.existsSync(promptsDir)
    ? fs
        .readdirSync(promptsDir)
        .filter((entry) => entry.endsWith(".md"))
        .sort()
        .map((entry) => path.join("packages", "pi-agentic-workflow", "prompts", entry))
    : [];

  for (const file of [...files, ...prompts]) {
    if (isInternalSkill(root, file)) continue;
    const text = fs.readFileSync(path.join(root, file), "utf8");
    let fenced = false;
    text.split("\n").forEach((line, index) => {
      if (/^\s*```/u.test(line)) {
        fenced = !fenced;
        return;
      }
      if (fenced) return;
      if (isExemptLine(line)) return;
      const escaped = escapingHrefs(file, line);
      if (escaped.length > 0) {
        out.push({
          id: LEAK_CHECK.id,
          name: LEAK_CHECK.name,
          file,
          line: index + 1,
          detail: `repo-escaping href \`${escaped[0]}\` in distributable prose`,
        });
        return;
      }
      for (const pattern of LEAK_PATTERNS) {
        pattern.match.lastIndex = 0;
        const hit = pattern.match.exec(line);
        if (hit === null) continue;
        out.push({
          id: LEAK_CHECK.id,
          name: LEAK_CHECK.name,
          file,
          line: index + 1,
          detail: `${pattern.what} \`${hit[0]}\` in distributable prose`,
        });
        break;
      }
    });
  }
  return out;
}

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

  const scanned = [...new Set(only)];
  const { files } = discoverSkillFiles({ root, only: scanned });
  const perFile = files.flatMap((relative) => screenSkillFile({ file: relative, text: fs.readFileSync(path.join(root, relative), "utf8") }));
  const leaks = leakFindings(root, files);
  const findings = [...perFile.filter((finding) => !finding.report), ...leaks].sort(byPathThenLine);
  const warnings = perFile.filter((finding) => finding.report);
  const tally = { findings: findings.length, warnings: warnings.length, files: new Set(findings.map((finding) => finding.file)).size };
  const verdict = findings.length === 0 ? "PASS" : "FAIL";
  const checks = [...SKILL_SCREEN_CHECKS, LEAK_CHECK];
  const scope = explicit ? root : ".";
  const code = verdict === "PASS" ? 0 : 1;

  if (json) {
    console.log(
      JSON.stringify(
        {
          root: scope,
          files: files.length,
          checks,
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

  console.log(`skill-lint — ${files.length} file(s) · ${checks.length} check(s) · root ${scope}`);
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
