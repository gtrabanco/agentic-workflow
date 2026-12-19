#!/usr/bin/env node
/**
 * red-first.ts — the deterministic half of the red-first ceremony (fix #382,
 * case rule fix #806).
 *
 * A new `scripts/<x>.ts` + `tests/<x>.test.ts` pair must land as two
 * commits: the suite's red commit (observed failing on the missing module or
 * the failing assertion) precedes the implementation's green commit. This
 * gate reads the repository's git history and orders every tracked pair —
 * the pair-existence rule stays owned by `tests/structural-sibling-pins.test.mjs`,
 * which this gate composes beside and never replaces. The pair grammar is
 * extension-agnostic since unit 1045 (D7): a suite `tests/<x>.test.<ext>` pairs
 * with the sibling script `scripts/<x>.<ext>` of the current tree, whatever its
 * source extension.
 *
 * The case rule (issue #806) closes the pair rule's blind spot: a commit that
 * touches a script's implementation **and** adds case lines to its sibling
 * suite proves no red run for those cases, because the suite never ran before
 * the code existed. It reads the implementation commit's own diff, counts the
 * added case lines, and emits one finding naming the suite and the commit.
 * A case line whose only change is a source-extension rewrite of a removed
 * line (a path literal following the conversion rename) is not a new case:
 * the rule compares extension-normalized texts so a rename follow cannot
 * redden the gate.
 *
 * Usage
 *   bun scripts/red-first.ts                  (the repository this file lives in)
 *   bun scripts/red-first.ts --repo <dir>     (another tree's history)
 *   (node fallback, same argv)
 *
 * Two cutoffs, both derived from this file's own history and neither stored:
 *   - the pair cutoff is the gate's own introducing commit
 *     (`git log --diff-filter=A` for the gate's own path); every pair
 *     introduced at or before it is grandfathered — the rule never reaches
 *     back into published history;
 *   - the case cutoff is the commit that introduced the case rule's marker
 *     literal (`git log -S`), so the rule's own introducing commit is never a
 *     finding and every earlier case addition is grandfathered. A tree whose
 *     history cannot answer that (a shallow clone) leaves the case rule
 *     inactive and says so in the header instead of failing a gate it cannot
 *     evaluate.
 *
 * stdout: one fixed, byte-stable block — a `red-first —` header naming the
 * pair count, the pairs after the pair cutoff, both cutoffs, one
 * `FINDING <path> — <detail>` line per finding in path order, a tally, then
 * `verdict`.
 * exit: 0 only when the verdict is `PASS`; 1 when it is `FAIL`; 2 on a usage
 * error (an unknown flag, a missing `--repo` value, or a target that is not
 * a git repository).
 *
 * Read-only: it writes nothing, calls no network, has no external dependency,
 * and holds no state between runs — the same history always prints the same
 * block. Its sibling suite is `tests/red-first.test.mjs`.
 */

import path from "node:path";
import process from "node:process";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
/** The gate's own path inside any target repository: the script directory
 *  plus this file's own basename, so the path follows the file's extension. */
const GATE_PATH = `scripts/${path.basename(fileURLToPath(import.meta.url))}`;

/** A source extension the conversion works on (`.mjs`/`.ts`/…), and the suite
 *  suffix built on it — the pair grammar stays extension-agnostic (D7). */
const SOURCE_EXT = /\.[cm]?[jt]s$/;
const SUITE_EXT = /\.test\.[cm]?[jt]s$/;
/** A source extension inside a path literal, with or without its regex-literal
 *  backslash — what an extension-normalized comparison strips. */
const EXT_REWRITE = /\\?\.[cm]?[jt]s\b/g;

/**
 * The literal the case rule's bytes carry, and nothing else does: picking it out
 * of this file's history is what derives the case cutoff (issue #806 D1).
 * Renaming it, or squashing the commit that introduced it, moves the cutoff.
 */
const CASE_RULE_MARKER = "red-first-case-rule@1";

/**
 * A line a suite adds when it declares or asserts a case. The issue that asked
 * for this rule offered `/^(test\(|\s*assert\.)/`; the repository's suites also
 * declare cases with `it(`/`describe(` and assert through bare `assert(`, so a
 * narrower pattern would leave the rule blind to most of its own corpus
 * (issue #806 D2, the measured shapes in this unit's planning evidence).
 */
const CASE_LINE = /^\s*(test\(|it\(|describe\(|assert[.(])/;

interface Pair {
  impl: string;
  test: string;
  testCommit: string | null;
  implCommit: string | undefined;
}

interface CaseFinding {
  impl: string;
  test: string;
  sha: string;
  added: number;
}

function usage(message: string): never {
  process.stderr.write(`red-first: ${message}\n`);
  process.stderr.write("usage: bun scripts/red-first.ts [--repo <dir>]  (node fallback, same argv)\n");
  process.exit(2);
}

function main(argv: string[]): void {
  let root: string | null = null;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--repo") {
      const value = argv[index + 1];
      if (value === undefined) usage("--repo needs a directory");
      root = path.resolve(value);
      index += 1;
    } else usage(`unknown argument ${arg}`);
  }
  root = root ?? DEFAULT_ROOT;

  const git = (args: string[]): string => {
    const result = spawnSync("git", args, { cwd: root, encoding: "utf8" });
    if (result.status !== 0) usage(`${root} is not a git repository (${result.stderr.trim().split("\n")[0]})`);
    return result.stdout;
  };
  const lines = (out: string): string[] => out.split("\n").map((line: string) => line.trim()).filter(Boolean);

  /**
   * The commits already published on `origin/main`, read live: the working-rules
   * bullet grandfathers published history outright (`IR2`), a live ref keeps
   * D1's no-stored-baseline rule, and a tree without the ref (every fixture)
   * exempts nothing.
   */
  const publishedOnMain = (): Set<string> => {
    const result = spawnSync("git", ["rev-list", "origin/main"], { cwd: root, encoding: "utf8" });
    if (result.status !== 0) return new Set();
    return new Set(lines(result.stdout));
  };

  /** The most recent commit that added `file` — the add that produced its current bytes. */
  const introduced = (file: string): string | null => {
    const commits = lines(git(["log", "--follow", "--diff-filter=A", "--format=%H", "--", file]));
    return commits.length === 0 ? null : commits[0];
  };
  const isAncestor = (older: string, newer: string): boolean => ancestorStatus(older, newer, root as string) === 0;

  const cutoff = introduced(GATE_PATH);
  if (cutoff === null) usage(`${GATE_PATH} is not tracked in ${root} — the cutoff is undefined`);

  /**
   * The commit that introduced the case rule's marker literal. `-S` lists the
   * commits whose diff changed that literal's occurrence count; the oldest is
   * taken, so a later removal-and-re-add never re-grandfathers what the rule
   * already covered. `null` when the history cannot answer (a shallow clone).
   */
  const caseCutoffCommit = (): string | null => {
    const commits = lines(git(["log", "--reverse", `-S${CASE_RULE_MARKER}`, "--format=%H", "--", GATE_PATH]));
    return commits.length === 0 ? null : commits[0];
  };

  /** True when `file` arrives in `sha` as a pure rename (R100): the content
   *  and its case-line budget precede the commit, so the migration move is
   *  grandfathered rather than read as brand-new lines. */
  /** True when `file` arrives in `sha` as a rename (R<n>): the content and
   *  its case-line budget precede the commit, so a residency move is
   *  grandfathered rather than read as brand-new lines. */
  const pureRename = (sha: string, file: string): boolean =>
    lines(git(["show", "--format=", "-M", "--name-status", sha])).some(
      (line) => /^R\d+$/.test(line.split("\t")[0]) && line.split("\t").pop() === file,
    );

  /** The case lines one commit adds to one suite — added lines only, never context.
   *  A case line whose extension-normalized text equals a removed line's is a
   *  path-literal rename follow, not a new case (D7). */
  const addedCaseLines = (sha: string, file: string): number => {
    if (pureRename(sha, file)) return 0;
    const normalize = (text: string): string => text.replace(EXT_REWRITE, "");
    const removed = new Set<string>();
    const added: string[] = [];
    for (const line of git(["show", "--format=", "--unified=0", sha, "--", file]).split("\n")) {
      if (line.startsWith("+++") || line.startsWith("---")) continue;
      if (line.startsWith("-")) { removed.add(line.slice(1)); continue; }
      if (line.startsWith("+")) added.push(line.slice(1));
    }
    const rewritten = new Set([...removed].map(normalize));
    let count = 0;
    for (const line of added) {
      if (!CASE_LINE.test(line)) continue;
      if (rewritten.has(normalize(line))) continue;
      count += 1;
    }
    return count;
  };

  /**
   * One finding per (implementation, commit) after the case cutoff: a commit
   * that touches a script's implementation and adds case lines to that script's
   * sibling suite. The commits are walked in one `git log`, oldest first, so the
   * findings can be ordered deterministically; a commit that merges adds no
   * lines of its own (`git show` renders no patch for it) and reports nothing,
   * and a commit already published on `origin/main` reports nothing either —
   * the working-rules bullet grandfathers published history (`IR2`), and the
   * ref is read live, never stored (D1).
   */
  const caseLevelFindings = (pairList: Pair[], caseCut: string, covered: Set<string>): CaseFinding[] => {
    const byImpl = new Map<string, Pair>(pairList.map((pair) => [pair.impl, pair]));
    const published = publishedOnMain();
    const commits: Array<{ sha: string; files: string[] }> = [];
    let current: { sha: string; files: string[] } | null = null;
    for (const line of lines(git(["log", "--format=%H", "--name-only", `${caseCut}..HEAD`]))) {
      if (/^[0-9a-f]{40}$/.test(line)) {
        current = { sha: line, files: [] };
        commits.push(current);
      } else if (current !== null) current.files.push(line);
    }
    const found: CaseFinding[] = [];
    for (const commit of commits.reverse()) {
      if (published.has(commit.sha)) continue;
      for (const file of commit.files) {
        const pair = byImpl.get(file);
        if (pair === undefined) continue;
        if (covered.has(`${pair.impl} ${commit.sha}`)) continue;
        const added = addedCaseLines(commit.sha, pair.test);
        if (added === 0) continue;
        found.push({ impl: pair.impl, test: pair.test, sha: commit.sha, added });
      }
    }
    return found;
  };

  // The suite side lives in tests/ (test residency, this unit): a gate
  // script's suite no longer sits beside it, so the pairs join scripts/<x>.<ext>
  // with tests/<x>.test.<ext> across the two trees, extension-agnostic (D7).
  const tracked = new Set(lines(git(["ls-files", "--", "scripts", "tests"])));
  const tests = [...tracked].filter((file) => file.startsWith("tests/") && SUITE_EXT.test(file)).sort();
  const scriptByStem = new Map<string, string>();
  for (const file of tracked) {
    if (!file.startsWith("scripts/") || SUITE_EXT.test(file) || !SOURCE_EXT.test(file)) continue;
    const stem = file.slice("scripts/".length).replace(SOURCE_EXT, "");
    if (!scriptByStem.has(stem)) scriptByStem.set(stem, file);
  }
  // One batched walk answers every introduction: adds (A) and renames (R<n>)
  // across both trees, oldest first, so a moved suite keeps its original
  // introduction (the rename chains to the old path's commit) without one
  // `--follow` log per pair.
  const firstAdd = new Map<string, string>();
  const renameOf = new Map<string, string>();
  {
    const rows = lines(git(["log", "--reverse", "--format=%H", "-M", "--name-status", "--diff-filter=AR", "--", "scripts", "tests"]));
    let sha = null;
    for (const row of rows) {
      if (/^[0-9a-f]{40}$/.test(row)) { sha = row; continue; }
      if (sha === null) continue;
      const cells = row.split("\t");
      const target = cells[0].startsWith("R") ? cells[2] : cells[1];
      if (!firstAdd.has(target)) firstAdd.set(target, sha);
    }
  }
  const introducedViaRenames = (file: string): string | null => {
    let seen = file;
    for (let hops = 0; hops < 8; hops += 1) {
      const hit = firstAdd.get(seen);
      if (hit === undefined) return null;
      // A path introduced by a rename chains to wherever its old path came from.
      if (!renameOf.has(hit)) for (const row of lines(git(["show", "--format=", "-M", "--name-status", hit]))) { const cells = row.split("\t"); if (/^R\d+$/.test(cells[0])) renameOf.set(cells[2], cells[1]); }
      const renamedFrom = renameOf.get(seen);
      if (renamedFrom !== undefined) { seen = renamedFrom; continue; }
      return hit;
    }
    return null;
  };
  const pairs: Pair[] = [];
  for (const testFile of tests) {
    const impl = scriptByStem.get(testFile.slice("tests/".length).replace(SUITE_EXT, ""));
    if (impl === undefined) continue;
    pairs.push({ impl, test: testFile, testCommit: introducedViaRenames(testFile), implCommit: firstAdd.get(impl) });
  }

  const after = (sha: string | null | undefined): boolean => sha !== null && sha !== undefined && sha !== cutoff && isAncestor(cutoff, sha);
  const checked = pairs.filter((pair) => after(pair.testCommit) && after(pair.implCommit));
  const findings: string[] = [];
  /** `${impl} ${sha}` — a pair finding already names that commit for that script. */
  const pairCovered = new Set<string>();
  for (const pair of checked) {
    if (pair.testCommit === pair.implCommit) {
      findings.push(`FINDING ${pair.impl} — the pair lands in one commit (${(pair.implCommit as string).slice(0, 7)}): no red commit exists`);
      pairCovered.add(`${pair.impl} ${pair.testCommit}`);
    } else if (pair.testCommit !== null && pair.implCommit !== undefined && isAncestor(pair.implCommit, pair.testCommit)) {
      findings.push(`FINDING ${pair.impl} — the implementation (${pair.implCommit.slice(0, 7)}) precedes its suite (${pair.testCommit.slice(0, 7)}): the suite never ran red`);
    } else if (pair.testCommit !== null && pair.implCommit !== undefined && !isAncestor(pair.testCommit, pair.implCommit)) {
      findings.push(`FINDING ${pair.impl} — the pair's commits diverged; no ordering is provable from the history`);
    }
  }

  // ── The case rule (issue #806) ──────────────────────────────────────────
  const caseCutoff = caseCutoffCommit();
  const caseFindings: CaseFinding[] = caseCutoff === null ? [] : caseLevelFindings(pairs, caseCutoff, pairCovered);
  // Oldest-first collection order is the tie-break: one script may be named by
  // several commits, and the report is byte-stable only if that order is fixed.
  caseFindings.sort((one, two) => (one.impl < two.impl ? -1 : one.impl > two.impl ? 1 : 0));
  for (const finding of caseFindings) {
    findings.push(`FINDING ${finding.impl} — ${finding.test} adds ${finding.added} case line(s) in the implementation's commit (${finding.sha.slice(0, 7)}): no red run proven`);
  }

  const verdict = findings.length === 0 ? "PASS" : "FAIL";
  const caseCell = caseCutoff === null ? "none (inactive)" : caseCutoff.slice(0, 7);
  console.log(`red-first — ${pairs.length} pair(s) · ${checked.length} after the cutoff · cutoff ${(cutoff as string).slice(0, 7)} · case rule from ${caseCell}`);
  for (const finding of findings) console.log(finding);
  console.log(`red-first: ${findings.length} finding(s)`);
  console.log(`verdict: ${verdict}`);
  process.exit(verdict === "PASS" ? 0 : 1);
}

/** `git merge-base --is-ancestor` as a status probe (0 = ancestor or equal). */
function ancestorStatus(older: string, newer: string, root: string): number {
  return spawnSync("git", ["merge-base", "--is-ancestor", older, newer], { cwd: root, encoding: "utf8" }).status ?? 1;
}

main(process.argv.slice(2));
