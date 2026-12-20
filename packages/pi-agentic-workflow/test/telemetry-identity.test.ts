// test-obligation: protects=packages/pi-agentic-workflow/src/telemetry-identity.ts obligations=contract,failure-path,boundary
/**
 * telemetry-identity.test.ts — what a session can honestly say about the work
 * it is doing (issue #855 S1/S2, AC1/AC2).
 *
 * Three rules, one case each:
 *
 *  - **The PR resolves offline, from the branch it is on.** `pull/<n>`, `pr/<n>`
 *    and `pr-<n>` name a pull request; a branch that names none leaves the field
 *    absent. Nothing spawns a forge client: a session must never wait on a
 *    network, and a guessed PR would be a fact nobody checked.
 *  - **The unit names its own issue and title.** The directory is
 *    `<issue>-<slug>`, so the number is read from the name; the title is the
 *    unit doc's own `One-line`, falling back to the slug when the doc carries
 *    none (a fabricated title is worse than a mechanical one).
 *  - **An unreadable input is absent, never invented.** A missing unit doc, a
 *    detached HEAD or a git that is not installed answers `null`.
 *
 * Red-first: the module this suite imports does not exist until P5 lands.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import { prFromBranch, resolveIdentity, unitIdentity } from "../dist/telemetry-identity.js";
import { tempRoot } from "../../../scripts/temp-root.ts";

/** A project with one unit directory and, when asked, its unit doc. */
function project({ unit = "855-telemetry-analytics", oneLine = null }: { unit?: string; oneLine?: string | null } = {}) {
  const root = tempRoot("telemetry-identity-");
  const dir = path.join(root, "docs/features", unit);
  fs.mkdirSync(dir, { recursive: true });
  if (oneLine !== null) {
    fs.writeFileSync(path.join(dir, "SPEC.md"), `# ${unit}\n\n> One-line: ${oneLine}\n`);
  }
  return root;
}

test("the branch names a PR in the three shapes the vocabulary declares, and nothing else", () => {
  assert.equal(prFromBranch("pull/856"), 856);
  assert.equal(prFromBranch("pr/856"), 856);
  assert.equal(prFromBranch("pr-856"), 856);
  assert.equal(prFromBranch("feature/pr-42-extra"), 42, "the marker may sit anywhere in the branch name");
  assert.equal(prFromBranch("feat/855-telemetry-analytics"), null, "a feature branch names an issue, not a PR");
  assert.equal(prFromBranch("fix/854-batch-scheduler"), null);
  assert.equal(prFromBranch("main"), null);
  assert.equal(prFromBranch(""), null);
  assert.equal(prFromBranch(undefined), null);
});

test("the unit names its issue and its title from the unit's own carrier", () => {
  const root = project({ oneLine: "PR/feature tracking, cross-referencing, and a library API" });
  assert.deepEqual(unitIdentity(root, "855-telemetry-analytics"), {
    issue: 855,
    title: "PR/feature tracking, cross-referencing, and a library API",
  });
});

test("a unit doc with no One-line falls back to the slug, never to an invented title", () => {
  const bare = project({ oneLine: null });
  assert.deepEqual(unitIdentity(bare, "855-telemetry-analytics"), { issue: 855, title: "telemetry-analytics" });

  const empty = project({ oneLine: "" });
  assert.equal(unitIdentity(empty, "855-telemetry-analytics").title, "telemetry-analytics");
});

test("a unit that is not a directory name answers no identity at all", () => {
  const root = project();
  assert.deepEqual(unitIdentity(root, "not-a-unit"), { issue: null, title: null });
  assert.deepEqual(unitIdentity(root, "383-measured-acceptance"), { issue: 383, title: "measured-acceptance" });
});

test("the identity composes the branch and the unit, and never spawns a forge client", () => {
  const root = project({ oneLine: "the widened telemetry" });
  const calls: string[][] = [];
  const git = (args: string[]): string => {
    calls.push(args);
    return "  feature/pr-856-widened \n";
  };
  assert.deepEqual(resolveIdentity(root, { unit: "855-telemetry-analytics", git }), {
    pr: 856,
    issue: 855,
    title: "the widened telemetry",
  });
  assert.deepEqual(calls, [["rev-parse", "--abbrev-ref", "HEAD"]], "the only spawn is the local branch read: no gh, no network");

  const noPr = resolveIdentity(root, { unit: "855-telemetry-analytics", git: () => "feat/855-widened" });
  assert.equal(noPr.pr, null);
  assert.equal(noPr.issue, 855);
});

test("git that cannot answer leaves the PR absent, never a guessed one", () => {
  const root = project();
  const git = () => {
    throw new Error("git: not a repository");
  };
  assert.deepEqual(resolveIdentity(root, { unit: "855-telemetry-analytics", git }), {
    pr: null,
    issue: 855,
    title: "telemetry-analytics",
  });
  assert.deepEqual(resolveIdentity("", { unit: null, git: () => "" }), { pr: null, issue: null, title: null });
});
