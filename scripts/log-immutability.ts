#!/usr/bin/env node
/**
 * log-immutability.ts — the push-level write-path gate for the journal
 * (issue #468).
 *
 * Once the fragment carrier (`.agentic-workflow/journal/`) is opted in,
 * `docs/LOGS.md` has exactly one legal writer — the merge-to-main aggregator
 * (issue #405, the weekly bot PR) — and the carrier has exactly one legal
 * mutation — the aggregator consuming the fragments it appended. Sessions
 * prove their own discipline at close time (`session-close close` refuses a
 * journal touch and a fragment deletion); this gate holds even when a session
 * skips its close. The incident it exists for is one commit (37e5e01f, merged
 * by PR #464) that deleted 19 pending fragments and hand-appended their blocks
 * straight into the journal.
 *
 * What it checks, over a push range (`--base`, default: the upstream or
 * `origin/main` merge-base) and always over the working tree:
 *
 *   - `docs/LOGS.md` must be a byte-prefix extension of a legal baseline — the
 *     published journal tip when the current blob extends it (a legitimate
 *     integration merge), else its base version. Appends at EOF only, so a
 *     rewritten line, a dropped block or a middle insertion fails no matter who
 *     committed it;
 *   - every appended block must satisfy the crate's one entry-block predicate
 *     (`contentFault`, `src/journal/fragment.ts`) — never a second copy of
 *     the grammar;
 *   - every non-merge commit touching `docs/LOGS.md`, or deleting or editing a
 *     tracked fragment, must carry the aggregator identity; carrier additions
 *     are legal for anyone (that door is the flow). Merge commits are judged
 *     by resolution: a fragment that vanishes relative to every parent is a
 *     resolution deletion, a fragment that survives every parent's edit is a
 *     resolution edit;
 *   - a local push may never publish a `docs/LOGS.md` change, even one whose
 *     commit carries the aggregator identity: only the GitHub Action's journal
 *     PR may (`log-local-push`, issue #706). The identity rule alone let a local
 *     `journal-bot` commit through (the `e60f051cf` incident); the push context
 *     is the missing half;
 *   - a commit already reachable from a published ref (`origin/main`, and the
 *     pushed branch's own remote tip) is walked but never *judged*: what it
 *     wrote is already published, so no push from this checkout can change it
 *     (issue #539 — judging it refused every push of a branch that merged main);
 *   - the working tree half mirrors `session-close close`: an uncommitted
 *     journal rewrite or pending-fragment deletion/edit is refused before any
 *     commit can carry it.
 *
 * The aggregator identity is a closed set, in any of these forms:
 *   - committer `journal-bot@users.noreply.github.com` (the workflow's git
 *     identity, set inside the aggregation job);
 *   - author or committer `github-actions[bot]@users.noreply.github.com`;
 *   - `GITHUB_ACTOR=github-actions[bot]` (CI names the actor that drove the
 *     run — a local checkout has no such env, so a hand commit can never
 *     borrow the identity there).
 *
 * stdout: one `Log-immutability:` line per violation with its named code and
 * detail, then the tally and the verdict. exit: 0 only when the verdict is
 * `PASS`; 1 on violations; 2 on usage. Read-only: it writes nothing.
 *
 * Known limit (deliberate, v1): the appended blocks' order is not checked —
 * the aggregator appends newest-first, but a legitimate integration merge can
 * union an older branch's appends after main's newer ones, so an order
 * assertion would false-positive exactly where the flow is healthy.
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { contentFault } from "../packages/agentic-workflow/src/journal/fragment.ts";
import { publishedRefs, unpublishedCommits } from "./published-refs.ts";

const LOG = "docs/LOGS.md";
const CARRIER = ".agentic-workflow/journal";
const BOT_EMAIL = "journal-bot@users.noreply.github.com";
const FORGE_BOT_EMAIL = "github-actions[bot]@users.noreply.github.com";
const FORGE_BOT_ACTOR = "github-actions[bot]";

const USAGE = `usage: log-immutability [--base <rev>] [--json]

  --base <rev>  the push range's base (default: merge-base with the upstream,
                then origin/main, then HEAD — working-tree checks always run)
  --json        one JSON object instead of the fixed text block

Commits reachable from a published ref (origin/main, and the pushed branch's own
remote tip) are walked but never judged, and the published journal tip is a legal
byte-prefix baseline (issue #539).

stdout: one "Log-immutability:" line per violation, the tally, the verdict.
exit: 0 pass · 1 violations · 2 usage`;

/** One journal write-path violation, with its named code and detail. */
export interface Violation {
  code: string;
  detail: string;
}

/** One name-status row of a git diff. */
export interface NameStatus {
  status: string;
  file: string;
}

/** The range half's result: its violations and how many commits it walked. */
export interface RangeCheck {
  violations: Violation[];
  rangeCommits: number;
}

/** The working-tree half's result. */
export interface WorkingTreeCheck {
  ok: boolean;
  violations: Violation[];
}

/** Resolving the push range's base: the tool resolves it once, or says why not. */
export type BaseResolution =
  | { ok: true; base: string; source: string }
  | { ok: false; reason: string };

/** A git query boundary: the trimmed stdout of one git call, or null. */
export type GitQuery = (root: string, args: string[]) => string | null;

/** The closed aggregator-identity predicate: any of the forms in the header. */
export function aggregatorCommit({ committerEmail, authorEmail, actor }: { committerEmail?: string; authorEmail?: string; actor?: string } = {}): boolean {
  if (committerEmail === BOT_EMAIL) return true;
  if (committerEmail === FORGE_BOT_EMAIL || authorEmail === FORGE_BOT_EMAIL) return true;
  if (actor === FORGE_BOT_ACTOR) return true;
  return false;
}

/**
 * Resolve the push range's base. `gitQuery(root, args)` returns the trimmed
 * stdout or `null` — injected so the preference order stays testable. The
 * order is: the explicit flag, the `LOG_IMMUTABILITY_BASE` env (a driver can
 * pin the base it already computed), the upstream merge-base, the `origin/main`
 * merge-base, and finally HEAD (empty range; the working-tree half still runs).
 */
export function resolveBase({
  root = ".",
  explicit,
  env,
  gitQuery = defaultGitQuery,
}: {
  root?: string;
  explicit?: string;
  env?: string;
  gitQuery?: GitQuery;
} = {}): BaseResolution {
  if (explicit !== undefined) return { ok: true, base: explicit, source: "flag" };
  if (env !== undefined && env !== "") return { ok: true, base: env, source: "env" };
  for (const candidate of ["@{upstream}", "origin/main"]) {
    const rev = gitQuery(root, ["rev-parse", "--verify", "--quiet", candidate]);
    if (rev !== null) {
      const base = gitQuery(root, ["merge-base", "HEAD", candidate.trim()]);
      if (base !== null) return { ok: true, base, source: candidate === "@{upstream}" ? "upstream" : "origin/main" };
    }
  }
  const head = gitQuery(root, ["rev-parse", "HEAD"]);
  if (head !== null) return { ok: true, base: head, source: "HEAD" };
  return { ok: false, reason: "no base to diff against — pass --base" };
}

/** spawnSync's default maxBuffer is 1 MiB — a real year-old journal is past it
 *  (observed live: `git show <base>:docs/LOGS.md` killed at ~1 MB). Every git
 *  read gets an explicit 64 MiB ceiling, the repo's own suites' allowance. */
const GIT_MAX_BUFFER = 64 * 1024 * 1024;

function defaultGitQuery(root: string, args: string[]): string | null {
  const result = spawnSync("git", ["-C", root, ...args], { encoding: "utf8", maxBuffer: GIT_MAX_BUFFER });
  return result.status === 0 ? result.stdout.trim() : null;
}

function gitOut(root: string, args: string[]): string {
  const result = spawnSync("git", ["-C", root, ...args], { encoding: "utf8", maxBuffer: GIT_MAX_BUFFER });
  if (result.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${(result.stderr || "").trim()}`);
  return result.stdout;
}

/** The blob at `<rev>:<path>`, or `null` when that revision has no such file. */
function blobAt(root: string, rev: string, rel: string): string | null {
  if (spawnSync("git", ["-C", root, "cat-file", "-e", `${rev}:${rel}`, "--"], { encoding: "utf8", maxBuffer: GIT_MAX_BUFFER }).status !== 0) return null;
  return gitOut(root, ["show", `${rev}:${rel}`]);
}

/** One entry block per element, newlines kept — the journal file is a sequence
 *  of `## `-headed blocks; everything before the first heading is the header. */
export function splitBlocks(text: string): string[] {
  const blocks: string[] = [];
  let current: string | null = null;
  for (const line of text.split(/(?<=\n)/)) {
    if (line.startsWith("## ")) {
      if (current !== null) blocks.push(current);
      current = line;
    } else if (current !== null) {
      current += line;
    }
  }
  if (current !== null) blocks.push(current);
  return blocks;
}

/**
 * The journal's shape contract: `current` must be a byte-prefix extension of
 * `baseline` — append at EOF only — and every appended block must satisfy the
 * crate's entry-block predicate. Returns violations (empty when clean).
 */
export function logShapeViolations(baseline: string | null, current: string, { what = LOG }: { what?: string } = {}): Violation[] {
  if (current === baseline) return [];
  if (baseline !== null && current.startsWith(baseline)) {
    const suffix = current.slice(baseline.length);
    if (suffix === "") return [];
    // The aggregator appends its block behind a blank-line separator; that
    // separator is structural, so the entry-heading test runs on the payload
    // that follows it. Without this the gate reports the aggregator's own
    // output as malformed (a blank line is not an entry heading).
    const appended = suffix.replace(/^\n+/, "");
    if (!appended.startsWith("## ")) {
      return [{ code: "log-block-malformed", detail: `${what}: the appended bytes do not start with an entry heading` }];
    }
    const violations: Violation[] = [];
    for (const block of splitBlocks(appended)) {
      const fault = contentFault(block);
      if (fault !== null) {
        violations.push({
          code: "log-block-malformed",
          detail: `${what}: appended block "${(block.split("\n")[0] || "").slice(0, 80)}" is not a conforming entry block (${fault})`,
        });
      }
    }
    return violations;
  }
  const line = [...(baseline ?? "")].findIndex((ch, i) => ch !== current[i]);
  return [
    {
      code: "log-rewritten",
      detail: `${what}: not a byte-prefix extension of the baseline${line >= 0 ? ` — first difference at byte ${line}` : ""}`,
    },
  ];
}

function nameStatus(root: string, args: string[]): NameStatus[] {
  const out = gitOut(root, args);
  const entries: NameStatus[] = [];
  for (const line of out.split("\n")) {
    if (!line.trim()) continue;
    const tab = line.indexOf("\t");
    if (tab === -1) continue;
    const status = line.slice(0, tab);
    const file = line.slice(tab + 1).split("\t").pop() ?? "";
    entries.push({ status, file });
  }
  return entries;
}

function shortSha(root: string, sha: string): string {
  return gitOut(root, ["rev-parse", "--short", sha]).trim();
}

/**
 * The revision the current journal blob is judged against: the published journal
 * tip when the blob extends it (the integration-push case — main's own journal
 * moved after this branch's baseline), else the range's own base.
 */
function shapeBaseline({ root, base, current, published }: { root: string; base: string; current: string; published: string[] }): string {
  for (const rev of [...published, base]) {
    const candidate = blobAt(root, rev, LOG);
    if (candidate !== null && current.startsWith(candidate)) return rev;
  }
  return base;
}

/**
 * The range half: the journal's shape over `base..HEAD`, plus the identity of
 * every commit that touched it or consumed a fragment. Read-only.
 */
export function checkRange({ root, base, actor, ci = false }: { root: string; base: string; actor?: string; ci?: boolean }): RangeCheck {
  const violations: Violation[] = [];
  // Issue #539: what this push cannot change is not judged. The published refs
  // are the remote mainline plus the range's own base (the pushed branch's own
  // remote tip, when the pre-push hook supplies it) — and the remote side
  // branches the range merges in: commits pushed for review and merged to main
  // are already published history, so the merge is not the pushing session's
  // act and their journal write is not re-judged (issue #997's merge shape).
  const mergedParents = gitOut(root, ["rev-list", "--merges", "--parents", `${base}..HEAD`])
    .split("\n").filter(Boolean)
    .flatMap((line) => line.trim().split(" ").slice(1));
  const mergedPublisheds = [];
  for (const sha of mergedParents) {
    const ref = gitOut(root, ["for-each-ref", `--points-at=${sha}`, "--format=%(refname)", "refs/remotes/"]);
    const first = ref ? ref.split("\n")[0] : "";
    if (first) mergedPublisheds.push(first);
  }
  const published = publishedRefs({ root, extra: mergedPublisheds });
  const unpublished = new Set(unpublishedCommits({ root, base, head: "HEAD", published: [...published, base] }));
  const current = blobAt(root, "HEAD", LOG);
  if (current === null) {
    violations.push({ code: "log-rewritten", detail: `${LOG}: deleted in the range` });
  } else {
    violations.push(...logShapeViolations(blobAt(root, shapeBaseline({ root, base, current, published }), LOG), current));
  }

  // Who touched what: non-merge commits carry their own name-status; merges are
  // judged by resolution (below), because `-m` diffs attribute the other
  // parent's incoming appends to the merge — a clean integration must not red.
  const commits = gitOut(root, ["rev-list", "--reverse", `${base}..HEAD`]).split("\n").filter(Boolean);
  const merges: string[] = [];
  const touchedLog: { sha: string; subject: string }[] = []; // non-merge, never-published commits touching the journal
  const localBotLogWrites: { sha: string; subject: string }[] = []; // never-published bot commits a local push would publish
  const consumed = new Map<string, { sha: string; status: string; isBot: boolean; isPublished: boolean }[]>(); // fragment name → the non-merge commits that D/M'd it
  for (const sha of commits) {
    const parents = gitOut(root, ["rev-list", "--parents", "-n", "1", sha]).trim().split(" ").slice(1);
    if (parents.length > 1) {
      merges.push(sha);
      continue;
    }
    const identity = gitOut(root, ["show", "-s", "--format=%ce%x00%ae", sha]).trim().split("\0");
    const isBot = aggregatorCommit({ committerEmail: identity[0], authorEmail: identity[1], actor });
    // A published commit's write is already in history: it is still recorded as
    // the author of its own fragment change (so no merge is blamed for it), and
    // never judged.
    const isPublished = !unpublished.has(sha);
    for (const { status, file } of nameStatus(root, ["diff-tree", "--no-commit-id", "--name-status", "-r", sha])) {
      if (file === LOG) {
        if (!isBot && !isPublished) touchedLog.push({ sha, subject: gitOut(root, ["show", "-s", "--format=%s", sha]).trim() });
        if (isBot && !isPublished && !ci) localBotLogWrites.push({ sha, subject: gitOut(root, ["show", "-s", "--format=%s", sha]).trim() });
      } else if (file.startsWith(`${CARRIER}/`) && file.endsWith(".md") && (status.startsWith("D") || status.startsWith("M"))) {
        const name = path.basename(file);
        const hits = consumed.get(name) ?? [];
        hits.push({ sha, status, isBot, isPublished });
        consumed.set(name, hits);
      }
    }
  }
  for (const { sha, subject } of touchedLog) {
    violations.push({
      code: "log-hand-appended",
      detail: `${LOG}: touched by non-aggregator commit ${shortSha(root, sha)} "${subject}" — write a fragment instead; the aggregator owns the journal`,
    });
  }
  for (const { sha, subject } of localBotLogWrites) {
    violations.push({
      code: "log-local-push",
      detail: `${LOG}: changed by local commit ${shortSha(root, sha)} "${subject}" — only the GitHub Action's journal PR may publish this file; push it from CI`,
    });
  }
  for (const [name, hits] of consumed) {
    const byHuman = hits.filter((hit) => !hit.isBot && !hit.isPublished);
    for (const hit of byHuman) {
      violations.push({
        code: hit.status.startsWith("D") ? "fragment-hand-deleted" : "fragment-hand-edited",
        detail: `${CARRIER}/${name}: ${hit.status.startsWith("D") ? "deleted" : "edited"} by non-aggregator commit ${shortSha(root, hit.sha)}`,
      });
    }
  }

  // Merge resolutions: a fragment the net diff lost or edited that no
  // non-merge commit explains was resolved away (or into something new) by a
  // merge — the one mutation only the aggregator may perform.
  if (merges.length > 0) {
    const net = nameStatus(root, ["diff", "--name-status", "-r", base, "HEAD"]).filter((entry: NameStatus) =>
      entry.file.startsWith(`${CARRIER}/`) && entry.file.endsWith(".md") && (entry.status.startsWith("D") || entry.status.startsWith("M")));
    for (const { status, file } of net) {
      const name = path.basename(file);
      if (consumed.has(name)) continue; // already attributed (and judged) per commit
      for (const sha of merges) {
        const parents = gitOut(root, ["rev-list", "--parents", "-n", "1", sha]).trim().split(" ").slice(1);
        const perParent = parents.map((parent: string) =>
          nameStatus(root, ["diff-tree", "--no-commit-id", "--name-status", "-r", sha, parent]).find((entry: NameStatus) => entry.file === file));
        const inEveryParent = perParent.every((entry) => entry !== undefined && entry.status[0] === status[0]);
        if (inEveryParent) {
          violations.push({
            code: status.startsWith("D") ? "fragment-hand-deleted" : "fragment-hand-edited",
            detail: `${CARRIER}/${name}: ${status.startsWith("D") ? "deleted" : "edited"} by merge resolution ${shortSha(root, sha)} — only the aggregator consumes fragments`,
          });
          break;
        }
      }
    }
  }
  return { violations, rangeCommits: commits.length };
}

/**
 * The working-tree half — the same claims `session-close close` makes, so a
 * session that skips its close is still caught before the push.
 */
export function checkWorkingTree({ root }: { root: string }): WorkingTreeCheck {
  const violations: Violation[] = [];
  const logPath = path.join(root, LOG);
  if (!fs.existsSync(logPath)) {
    violations.push({ code: "log-rewritten", detail: `${LOG}: missing from the working tree` });
  } else {
    violations.push(...logShapeViolations(blobAt(root, "HEAD", LOG), fs.readFileSync(logPath, "utf8")));
  }
  const committed = gitOut(root, ["ls-tree", "-r", "--name-only", "HEAD", "--", CARRIER])
    .split("\n").filter(Boolean).map((entry) => path.basename(entry))
    // Fragments only, like-for-like with the working list below: the carrier
    // also carries non-entry placeholders (`.gitkeep`), whose deletion is a
    // normal git concern, never a lost entry.
    .filter((name) => name.endsWith(".md"));
  const working = fs.existsSync(path.join(root, CARRIER))
    ? fs.readdirSync(path.join(root, CARRIER)).filter((name) => name.endsWith(".md"))
    : [];
  for (const name of committed) {
    if (!working.includes(name)) {
      violations.push({ code: "fragment-hand-deleted", detail: `${CARRIER}/${name}: deleted in the working tree — a deletion is a lost entry, not a session entry` });
      continue;
    }
    const headBytes = gitOut(root, ["show", `HEAD:${CARRIER}/${name}`]);
    if (headBytes !== fs.readFileSync(path.join(root, CARRIER, name), "utf8")) {
      violations.push({ code: "fragment-hand-edited", detail: `${CARRIER}/${name}: edited in the working tree — append-only holds at fragment level too` });
    }
  }
  return { ok: violations.length === 0, violations };
}

function parseArgs(argv: string[]): { base?: string; json: boolean } {
  const opts: { base?: string; json: boolean } = { base: undefined, json: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--json") opts.json = true;
    else if (arg === "--base") {
      const value = argv[++i];
      if (value === undefined) throw new UsageError("--base needs a revision");
      opts.base = value;
    } else throw new UsageError(`unknown argument: ${arg}`);
  }
  return opts;
}

class UsageError extends Error {}

function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (error) {
    if (error instanceof UsageError) {
      process.stderr.write(`${error.message}\n${USAGE}\n`);
      process.exitCode = 2;
      return;
    }
    throw error;
  }
  const root = process.cwd();
  const resolved = resolveBase({ root, explicit: opts.base, env: process.env.LOG_IMMUTABILITY_BASE });
  if (!resolved.ok) {
    process.stderr.write(`${resolved.reason}\n${USAGE}\n`);
    process.exitCode = 2;
    return;
  }
  let range: RangeCheck = { violations: [], rangeCommits: 0 };
  try {
    range = checkRange({
      root,
      base: resolved.base,
      actor: process.env.GITHUB_ACTOR,
      ci: process.env.GITHUB_ACTIONS === "true" || process.env.GITHUB_ACTOR === FORGE_BOT_ACTOR,
    });
  } catch (error) {
    process.stderr.write(`log-immutability: ${(error as { message?: string }).message ?? String(error)}\n`);
    process.exitCode = 2;
    return;
  }
  const working = checkWorkingTree({ root });
  const violations = [...range.violations, ...working.violations];
  const actor = process.env.GITHUB_ACTOR;
  const payload = {
    ok: violations.length === 0,
    base: shortSha(root, resolved.base),
    source: resolved.source,
    actor: actor ? actor : null,
    rangeCommits: range.rangeCommits,
    violations,
  };
  if (opts.json) {
    process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
  } else {
    for (const violation of violations) process.stdout.write(`Log-immutability: ${violation.code} — ${violation.detail}\n`);
    process.stdout.write(
      `Log-immutability: ${violations.length} violations · base ${payload.base} · range ${range.rangeCommits} commits\n`,
    );
    process.stdout.write(`verdict: ${payload.ok ? "PASS" : "FAIL"}\n`);
  }
  process.exitCode = payload.ok ? 0 : 1;
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) main();
