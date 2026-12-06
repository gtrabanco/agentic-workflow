/**
 * telemetry-identity.ts — what a session can honestly say about the work it is
 * doing (issue #855 S1/S2).
 *
 * The sample names the unit, the issue, the pull request and the title. Three of
 * those the session already holds (its command names the unit directory); the PR
 * it does not, and the rule here is the one the request implies: read it from the
 * branch, offline.
 *
 *  - **No forge client, ever.** A `gh pr view` would put a network round-trip in
 *    `session_start`, where a slow forge stalls every session, and the SPEC's
 *    non-functional requirement forbids a new spawn in the hot path. The branch
 *    name is a fact the checkout already carries.
 *  - **Absence is `null`.** A branch that names no pull request (`feat/855-…`
 *    names an issue), a unit with no directory name shape, a missing unit doc and
 *    a git that cannot answer all leave the field absent — never a guessed zero.
 *  - **The title comes from the unit, not from the sample's author.** The unit
 *    doc's own `One-line` is the work's one-sentence title; a doc with none falls
 *    back to the slug, because a mechanical title is honest and an invented one
 *    is not.
 */

import fs from "node:fs";
import path from "node:path";

/** The three shapes a branch names a pull request in. */
const PR_BRANCH = /\b(?:pull|pr)[-_/](\d+)\b/i;

/** A unit directory's own shape: `<issue>-<slug>`. */
const UNIT_NAME = /^(\d+)-(.+)$/;

/** The unit trees a project keeps its work in, in the order they are read. */
const UNIT_TREES = ["docs/fix", "docs/features"] as const;

/** What the sample can say about the work: every field absent when unknown. */
export interface TelemetryIdentity {
  readonly pr: number | null;
  readonly issue: number | null;
  readonly title: string | null;
}

/** The pull request a branch name carries, or `null` when it carries none. */
export function prFromBranch(branch: string | null | undefined): number | null {
  const text = String(branch ?? "").trim();
  if (text === "") return null;
  const match = PR_BRANCH.exec(text);
  return match === null ? null : Number(match[1]);
}

/** The unit doc text behind a unit name, or `null` when the project carries none. */
function unitDocOf(root: string, unit: string): string | null {
  for (const tree of UNIT_TREES) {
    const spec = path.join(root, tree, unit, "SPEC.md");
    try {
      return fs.readFileSync(spec, "utf8");
    } catch {
      continue;
    }
  }
  return null;
}

/** The unit doc's own one-line title, or `null` when it declares none. */
function oneLineOf(text: string): string | null {
  for (const line of text.split("\n")) {
    const match = /^>\s*One-line:\s*(.*)$/.exec(line.trim());
    if (match === null) continue;
    const title = match[1].trim();
    return title === "" ? null : title;
  }
  return null;
}

/**
 * The issue and title a unit directory names: the number from its own
 * `<issue>-<slug>` shape, the title from its unit doc's `One-line` (else the
 * slug). A name that is not that shape answers neither.
 */
export function unitIdentity(root: string, unit: string | null | undefined): { issue: number | null; title: string | null } {
  const name = String(unit ?? "").trim();
  const match = UNIT_NAME.exec(name);
  if (match === null) return { issue: null, title: null };
  const doc = unitDocOf(root, name);
  return { issue: Number(match[1]), title: (doc === null ? null : oneLineOf(doc)) ?? match[2] };
}

/** The branch this checkout is on, or `""` when git cannot answer. */
function branchOf(git: (args: string[]) => string): string {
  try {
    return git(["rev-parse", "--abbrev-ref", "HEAD"]);
  } catch {
    return "";
  }
}

/**
 * The work's identity, composed from the branch and the unit the session named.
 *
 * `git` is injected so the suite owns the checkout, and so this module never
 * decides how a subprocess is spawned — the caller that owns the project does.
 */
export function resolveIdentity(
  root: string,
  { unit, git }: { unit: string | null | undefined; git: (args: string[]) => string },
): TelemetryIdentity {
  const pr = prFromBranch(branchOf(git));
  if (unit === null || unit === undefined || String(unit).trim() === "") return { pr, issue: null, title: null };
  const { issue, title } = unitIdentity(root, unit);
  return { pr, issue, title };
}
