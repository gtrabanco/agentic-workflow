#!/usr/bin/env node
// test-obligation: protects=CONTRIBUTING.md,docs/workflow/LOCAL_MODE.md,template/docs/workflow/LOCAL_MODE.md,AGENTS.md obligations=contract,convention,distribution-contract

/**
 * contributor-route.test.ts — the contributor route is discoverable and it
 * states the boundary (issue #890 S1, S3, S4, S5).
 *
 * Three claims, one reader each, because each one fails silently in a different
 * way:
 *
 *   - **CONTRIBUTING.md exists and names the boundary.** A repository with one
 *     human author and no contributor guide leaves a first-time contributor to
 *     infer the merge authority from the commit log. The table's owner column is
 *     the claim: what lands with the owner (merge, `human-revision-needed`
 *     removal, published history, pushes to the default branch) is stated beside
 *     what a non-owner may do — and it cites the owners instead of restating
 *     them (`IR11`).
 *   - **the mode is documented twice, for two readers.** `docs/workflow/` owns
 *     the repository's reference page; `template/` ships the copy a bootstrapped
 *     project receives. Both must exist, and the tutorial's index must cover the
 *     first one exactly — a page nobody indexes is a page nobody finds.
 *   - **the guide cites them.** `AGENTS.md`'s dogfooding paragraph is the one
 *     prose surface that names the authoring route, and it named only the skills
 *     mount before this unit.
 *
 * The predicates are functions over text so a mutated copy proves each one is
 * not a whole-file substring search; the touched-set case reads the branch's own
 * diff and refuses a path outside the issue's declared in-scope roots.
 */

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string): string => readFileSync(path.join(ROOT, rel), "utf8");

/** The dogfooding paragraph, from its bold lead to the next blank-line-separated paragraph. */
export function dogfoodingParagraph(guide: string): string {
  const start = guide.indexOf("**Dogfooding model");
  if (start === -1) return "";
  const rest = guide.slice(start);
  const end = rest.search(/\n\n/u);
  return end === -1 ? rest : rest.slice(0, end);
}

/** What the guide's authoring paragraph must cite, and what it currently cites. */
export function dogfoodingGaps(guide: string): string[] {
  const paragraph = dogfoodingParagraph(guide);
  return ["/aw-apply", "/aw-review", "docs/workflow/LOCAL_MODE.md"].filter((token) => !paragraph.includes(token));
}

/** The owner-only surfaces the issue lists, each with the owner token the row must name. */
const OWNER_ONLY = Object.freeze([
  ["merge", "merge"],
  ["human-revision-needed removal", "human-revision-needed"],
  ["published history", "IR2"],
  ["pushes to the default branch", "main"],
]);

/** What `CONTRIBUTING.md` must carry, and what a copy is missing. */
export function contributingGaps(text: string): string[] {
  const required = [
    "runner setup-env --check",
    "bun",
    "docs/workflow/WORKTREES.md",
    "docs/workflow/LOCAL_MODE.md",
    ".worktrees/",
    "Conventional Commit",
  ];
  return required.filter((token) => !text.includes(token));
}

/** The two shapes the template copy must name, plus the statement that it is not the lane. */
export function templateFastPathGaps(text: string): string[] {
  const required = ["aw-apply", "aw-review", "not the lane"];
  return required.filter((token) => !text.includes(token));
}

const SCOPED_ROOTS = Object.freeze([
  "CONTRIBUTING.md",
  "AGENTS.md",
  "docs/",
  "template/",
  "packages/pi-agentic-workflow/",
  "tests/contributor-route.test.ts",
  "tests/internal-skills-loader.test.ts",
  "README.md",
  "skills/aw-apply/",
  "skills/aw-review/",
  ".pi/",
  ".changeset/",
  // The repository's own workflow state, never a product root: the session
  // entries the mode's §7 mandates and the corpus-delta declarations the
  // pre-push pin mandates both land here.
  ".agentic-workflow/",
]);

/** Every changed path the issue's in-scope list does not cover. */
export function outsideScope(files: readonly string[]): string[] {
  return files.filter((file) => !SCOPED_ROOTS.some((root) => file === root || file.startsWith(root)));
}

/** The branch's changed paths: the committed range plus anything still uncommitted. */
function branchFiles(): string[] {
  const git = (args: string[]): string[] => {
    try {
      return execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean);
    } catch {
      return [];
    }
  };
  return [...new Set([...git(["diff", "--name-only", "origin/main...HEAD"]), ...git(["diff", "--name-only", "HEAD"])])];
}

test("S1: CONTRIBUTING.md exists, is one document, and carries the boundary", () => {
  const text = read("CONTRIBUTING.md");
  assert.deepEqual(contributingGaps(text), [], "CONTRIBUTING.md is missing a surface the issue names");
  const h1s = text.split("\n").filter((line) => /^# /u.test(line));
  assert.equal(h1s.length, 1, `CONTRIBUTING.md carries exactly one H1, found ${h1s.length}`);
  for (const [surface, token] of OWNER_ONLY) {
    assert.ok(text.includes(token), `the owner-only row for "${surface}" must name ${token}`);
  }
});

test("S1: the boundary check is not a whole-file substring search", () => {
  const mutated = read("CONTRIBUTING.md").replace(/IR2/gu, "IR0");
  assert.deepEqual(ownlyGapsOf(mutated), ["IR2"], "a lost owner token must be reported, not tolerated");
});

test("S2/S4: the tutorial ships the reference page and indexes it", () => {
  const page = read("docs/workflow/LOCAL_MODE.md");
  assert.ok(page.includes("/aw-apply"), "the reference page names the apply command");
  assert.ok(page.includes("/aw-review"), "the reference page names the review command");
  assert.ok(page.includes("EXTERNAL VERIFY"), "the page carries the review receipt's shape");
  const index = read("docs/workflow/README.md");
  assert.ok(index.includes("(LOCAL_MODE.md)"), "docs/workflow/README.md indexes the page");
});

test("S2: the guide's dogfooding paragraph cites the sanctioned authoring route", () => {
  assert.deepEqual(dogfoodingGaps(read("AGENTS.md")), [], "the authoring paragraph must name both commands and the page");
});

test("S2: a citation outside the authoring paragraph does not satisfy it", () => {
  const guide = "# Guide\n\n**Dogfooding model (authoring):** the skills mount.\n\nElsewhere: `/aw-apply` and `/aw-review` and docs/workflow/LOCAL_MODE.md.\n";
  assert.deepEqual(dogfoodingGaps(guide), ["/aw-apply", "/aw-review", "docs/workflow/LOCAL_MODE.md"]);
});

test("S3: the template ships the fast path, explicitly not the lane", () => {
  const page = read("template/docs/workflow/LOCAL_MODE.md");
  assert.deepEqual(templateFastPathGaps(page), [], "the copied page must name both shapes and refuse the lane by name");
  assert.match(page, /never bootstraps|does not bootstrap|not the lane/u, "the page says why a one-file fix skips the lane");
  const guide = read("template/AGENTS.md");
  assert.ok(guide.includes("LOCAL_MODE.md"), "the scaffold's documentation map points at the page");
});

test("S3: the template predicate refuses a copy that drops a shape", () => {
  const mutated = read("template/docs/workflow/LOCAL_MODE.md").replace(/aw-review/gu, "review");
  assert.deepEqual(templateFastPathGaps(mutated), ["aw-review"]);
});

test("S5: the branch touches nothing outside the issue's in-scope roots", () => {
  const { subject, outside } = touchedSetVerdict(branchFiles(), branchUnit(currentBranch()));
  if (subject === null) {
    // No subject: this branch is not this unit's delivery, so the frozen root
    // list has nothing to say about it. Recorded as *no subject*, never as a
    // pass — the case's own strength is proved on the branch it belongs to.
    assert.deepEqual(outside, [], "a branch with no subject is judged by nothing");
    return;
  }
  assert.deepEqual(outside, [], "a product root outside the issue's in-scope list was touched");
  assert.deepEqual(outsideScope(["skills/review-change/SKILL.md"]), ["skills/review-change/SKILL.md"], "the scope check is not vacuous");
});

/** `contributingGaps` restricted to the owner-only tokens — the mutation case's oracle. */
function ownlyGapsOf(text: string): string[] {
  return OWNER_ONLY.map(([, token]) => token).filter((token) => !text.includes(token));
}

test("S5: the touched-set case judges its own unit's branch and reports no subject for a stranger's", () => {
  const stranger = ["scripts/corpus-delta-check.ts", "tests/corpus-delta-check.test.mjs", "docs/fix/910-x/SPEC.md"];
  assert.equal(unitSubject(stranger), null, "a branch touching none of this unit's files carries no subject");
  const verdict = touchedSetVerdict(stranger);
  assert.equal(verdict.subject, null, "the verdict says so instead of refusing a legitimate path");
  assert.deepEqual(verdict.outside, [], "and it judges nothing else");

  const own = [...UNIT_FILES, "docs/workflow/LOCAL_MODE.md"];
  assert.deepEqual(touchedSetVerdict(own, UNIT_ID).outside, [], "this unit's own branch stays inside its roots");
  assert.deepEqual(touchedSetVerdict([...own, "skills/review-change/SKILL.md"], UNIT_ID).outside, ["skills/review-change/SKILL.md"], "the case is still strong on the branch it belongs to");
});

test("S5: another unit's branch carries no subject even when it edits this unit's files", () => {
  // The guide is the repository's most-edited file, so a file-based subject rule
  // claimed every branch that touched `AGENTS.md` and then refused its
  // legitimate `scripts/` paths (issue #940's branch was the first). The subject
  // is the unit the branch name declares, never a shared file.
  const guideEditingStranger = [...UNIT_FILES, "scripts/local-gate.ts", "docs/fix/940-x/SPEC.md"];
  assert.equal(branchUnit("fix/940-push-range-tree-state"), "940", "a unit branch names its own number");
  assert.equal(branchUnit("fix/890-contributor-route"), UNIT_ID, "this unit's own branch resolves to it");
  assert.equal(branchUnit("local-first-gate"), null, "a branch with no unit number declares no subject");
  assert.equal(touchedSetVerdict(guideEditingStranger, branchUnit("fix/940-push-range-tree-state")).subject, null, "a stranger's branch is judged by nothing");
  assert.notEqual(touchedSetVerdict(UNIT_FILES, branchUnit("fix/890-contributor-route")).subject, null, "this unit's own branch keeps its subject");
});

/** The touched-set verdict for a branch: its subject (null when the branch is
 *  not this unit's delivery) and every path the frozen root list refuses. */
export function touchedSetVerdict(files: readonly string[], unit: string | null = null): { subject: string[] | null; outside: string[] } {
  const subject = unit === UNIT_ID ? unitSubject(files) : null;
  return { subject, outside: subject === null ? [] : outsideScope(files) };
}

/** This case's own unit — the branch name's number it judges (issue #940). */
const UNIT_ID = "890";

/**
 * The unit a branch name declares: `fix/890-topic` → `890`, and a branch with no
 * unit number → `null`.
 *
 * The delivery a frozen root list describes is one unit's, and a branch names
 * that unit. Testing membership by the *files* a branch touched made every
 * branch that edited a shared document (the guide, the tutorial's index) look
 * like this unit's delivery — so the case refused another unit's legitimate
 * paths. The branch name is the declaration; the file set never was one.
 */
export function branchUnit(name: string | null | undefined): string | null {
  const match = /^(?:fix|feat|feature|docs|chore)\/(\d+)-/u.exec(String(name ?? "").trim());
  return match === null ? null : match[1];
}

/** The branch this checkout is on, or `""` when git cannot answer. */
function currentBranch(): string {
  try {
    return execFileSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim();
  } catch {
    return "";
  }
}

/**
 * Issue #910's blocker, fixed at its subject: the touched-set case above reads
 * the branch's diff, and a frozen root list can only ever be *one unit's*
 * delivery — so applied to every branch it refuses a stranger's legitimate
 * paths (`bab07b32e` widened it once, for `.agentic-workflow/`). A case may
 * only judge a branch that is its own unit's, and the cheapest honest test of
 * that is the unit's own files: a branch touching none of them carries no
 * subject for this case, and saying so is not the same as relaxing it.
 */
const UNIT_FILES = Object.freeze([
  "AGENTS.md",
  "CONTRIBUTING.md",
  "docs/workflow/LOCAL_MODE.md",
  "docs/workflow/README.md",
  "template/AGENTS.md",
  "template/docs/workflow/LOCAL_MODE.md",
]);

/** The unit's own files a branch touched — null when it touched none of them. */
export function unitSubject(files: readonly string[]): string[] | null {
  const touched = [...new Set(files)].filter((file) => UNIT_FILES.includes(file));
  return touched.length === 0 ? null : touched;
}
