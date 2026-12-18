/**
 * block.mjs — the ONE owner of a narrative journal entry's bytes and of the
 * git facts that block carries (issue #452, S1/S7).
 *
 * A `docs/LOGS.md` entry and a fragment carry the same block shape: one
 * `## <stamp> — <branch> — <label>` heading, the commit count and range, the
 * paths the session touched, and — for a hand-written entry — the Summary,
 * Decisions and Next cells. Three callers produce it and they must not drift:
 * `runner session-close` (the session writer), the crate's
 * `journal write` (the fragment writer) and, through the extension, the
 * `/log-session` directive. They agree because they all come through
 * `renderEntryBlock`; the facts come from `readSessionFacts` for the same
 * reason.
 *
 * The block is deliberately the hook's punctuation, not a nicer one: a second
 * renderer is how the journal and the carrier grew different bytes in the first
 * place.
 */

import { spawnSync } from "node:child_process";

import { JOURNAL_ERRATA_MARKERS } from "@gtrabanco/agentic-workflow-schema";

import { mergeRedactions, redactCredentials } from "../credential-shapes/index.mjs";

/** One redaction row a composed block reports. */
export interface RedactionRow {
  kind: string;
  count: number;
}

/** The facts a block carries: commit count + range, files and touched paths. */
export interface SessionFacts {
  commits: { count: number; range: string | null };
  files: string;
  touched: string[];
}

/** The options a narrative/mechanical block is composed from. */
export interface EntryBlockOptions {
  timestamp: string;
  branch: string;
  label?: string;
  commits?: { count?: number; range?: string | null };
  files?: string;
  summary?: string;
  decisions?: string;
  next?: string;
  supersedes?: string;
  prose?: boolean;
}

/** The block and the redaction rows its composition collected. */
export interface EntryBlockReceipt {
  block: string;
  redactions: RedactionRow[];
}

/** `YYYY-MM-DDTHH:MM:SSZ` — the entry heading's second precision, UTC. */
export function isoSecond(timestamp: string | Date): string {
  const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
  if (Number.isNaN(date.getTime())) throw new Error(`timestamp is not a date, got ${JSON.stringify(timestamp)}`);
  return date.toISOString().replace(/\.\d{3}Z$/u, "Z");
}

/**
 * One entry block, with the credential shapes redacted out of its prose
 * (issue #935).
 *
 * `prose` is the difference between the two writers the same shape serves: the
 * mechanical/auto entry carries only the facts lines, while a narrative entry
 * carries Summary (always, so the cell is never silently dropped) and
 * Decisions/Next only when they hold something real — an empty
 * `**Decisions:**` line reads as a decision that was never made.
 *
 * `supersedes` is the errata link (issue #676): a correcting entry names the
 * fragment it corrects, in the one cell the vocabulary publishes, so the
 * carrier lint can read the slot's chain from the bytes instead of guessing. It
 * is the one cell the redaction never touches: it is a fragment name the writer
 * already validated, and the grammar reads it byte-exactly.
 *
 * The redaction rides this composer because every narrative block the crate
 * writes is composed here (the fragment writer's fields, the headless
 * declaration, `session-close render`, the store drivers), so a route cannot
 * compose prose that skips it. A caller with a receipt (`journal write`, the
 * headless writer, the session-close renderer) reads `redactions` from the
 * receipt form below and reports it.
 */
export function renderEntryBlockReceipt({
  timestamp,
  branch,
  label = "manual",
  commits,
  files,
  summary,
  decisions,
  next,
  supersedes,
  prose = true,
}: EntryBlockOptions): EntryBlockReceipt {
  const collected: RedactionRow[][] = [];
  const pass = (value: unknown): string => {
    const result = redactCredentials(String(value ?? "").trim());
    collected.push(result.redactions);
    return result.text;
  };
  const lines = [`## ${timestamp} — ${branch} — ${pass(label)}`];
  lines.push(`- **Commits:** ${commits?.count ?? 0}${commits?.range ? ` (\`${commits.range}\`)` : ""}`);
  lines.push(`- **Files:** ${files ?? "—"}`);
  if (prose) {
    lines.push(`- **Summary:** ${pass(summary)}`);
    const decided = pass(decisions);
    if (decided) lines.push(`- **Decisions:** ${decided}`);
    const following = pass(next);
    if (following) lines.push(`- **Next:** ${following}`);
  }
  if (String(supersedes ?? "").trim()) lines.push(`- **${JOURNAL_ERRATA_MARKERS[0]}:** ${String(supersedes).trim()}`);
  return { block: `${lines.join("\n")}\n`, redactions: mergeRedactions(...collected) };
}

/** The block alone — the byte contract every caller that has no receipt shares. */
export function renderEntryBlock(options: EntryBlockOptions): string {
  return renderEntryBlockReceipt(options).block;
}

/**
 * Every correction link a block declares — the `- **<marker>:** <fragment>`
 * cells, in the order they appear. The writer renders at most one, and the
 * carrier's one predicate refuses more (an entry that names two predecessors
 * has no chain to read).
 */
export function errataLinks(content: string): string[] {
  const markers = JOURNAL_ERRATA_MARKERS.join("|");
  const pattern = new RegExp(`^- \\*\\*(${markers}):\\*\\* (\\S+)$`, "gmu");
  return [...String(content ?? "").matchAll(pattern)].map((match) => match[2]);
}

/** The fragment a block corrects, or null — the first (and only) declared link. */
export function supersedesOf(content: string): string | null {
  return errataLinks(content)[0] ?? null;
}

/** `git` in one project root; the journal is a durable file, so the buffer is generous. */
function git(root: string, args: string[]): { status: number | null; stdout: string; stderr?: string; error?: { message: string } } {
  // maxBuffer: `docs/LOGS.md` is a journal that only grows — `git show` of a
  // large committed log already outgrew spawnSync's 1 MB default once
  // (session-close, issue #182). 64 MB keeps every reader clear of that edge.
  const result = spawnSync("git", ["-C", root, ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (result.error) throw new Error(`git not runnable: ${result.error.message}`);
  return result;
}

function mustGit(root: string, args: string[]): string {
  const result = git(root, args);
  if (result.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${(result.stderr || "").trim()}`);
  return result.stdout;
}

/** The branch a human would name, or `detached` — the fallback every writer shares. */
export function currentBranch(root: string): string {
  try {
    return mustGit(root, ["branch", "--show-current"]).trim() || "detached";
  } catch {
    return "detached";
  }
}

/**
 * The repository's base branch, resolved the same way every writer does. An
 * explicit base that does not resolve is a usage error, never a silent fallback
 * to `origin/main` (issue #182 F7).
 */
export function resolveBase(root: string, explicit?: string | null): string | null {
  if (explicit !== undefined && explicit !== null && String(explicit).trim() !== "") {
    if (git(root, ["rev-parse", "--verify", "--quiet", explicit]).status !== 0) {
      throw new Error(`--base ${explicit} does not resolve to a known revision`);
    }
    return explicit;
  }
  for (const candidate of ["origin/main", "main"]) {
    if (git(root, ["rev-parse", "--verify", "--quiet", candidate]).status === 0) return candidate;
  }
  return null;
}

/** The session's git facts: the commits the base..HEAD range carries and the paths it touched. */
export function readSessionFacts(root: string, base: string | null | undefined): SessionFacts {
  if (!base) return { commits: { count: 0, range: null }, files: "—", touched: [] };
  const shas = mustGit(root, ["rev-list", "--reverse", `${base}..HEAD`]).split("\n").filter(Boolean);
  const touched = mustGit(root, ["diff", "--name-only", `${base}...HEAD`]).split("\n").filter(Boolean);
  const short = (sha: string): string => sha.slice(0, 8);
  return {
    commits: {
      count: shas.length,
      range: shas.length > 0 ? `${short(shas[0])}…${short(shas[shas.length - 1])}` : null,
    },
    files: touched.length === 0 ? "—" : touched.length <= 5 ? touched.join(", ") : `${touched.length} files`,
    touched,
  };
}
