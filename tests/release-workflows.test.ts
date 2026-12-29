#!/usr/bin/env node
// test-obligation: protects=.github/workflows obligations=distribution-contract,convention

/**
 * Workflow contract for the release pipeline (feature 40, issue #180).
 *
 * publish.yml is THE single release entry point (D-40-13, owner-directed):
 * everything runs through scripts/release.ts in CI —
 *   dispatch mode: suggest → read-only plan (stable + canary) to the summary;
 *   dispatch mode: cut + channel: stable → apply the train, one commit, tag,
 *       stable, GitHub Release (never npm publish — the push fires the jobs);
 *   dispatch mode: cut + channel: canary → publish EVERY package at the
 *       canary version under that dist-tag — a full train (owner decision
 *       2026-12-02), repo untouched;
 *   push → REMOVED (owner decision 2026-11-03): the workflow runs only on
 *       `workflow_dispatch`, because the push side spent the whole gate chain
 *       to publish nothing whenever the committed version was already on the
 *       registry. `mode: publish` publishes the committed versions as latest,
 *       in dependency order, each idempotent through the exact-version gate;
 *       `cut` requests that mode for the commit it just pushed.
 * The channel set is CLOSED: stable + canary — nothing else (owner decision,
 * post-#180 follow-up; the npm dist-tag for stable remains `latest`).
 * release-plan.yml and release-train.yml are DELETED (folded into modes).
 * The npm Trusted Publisher records are bound to publish.yml (D-40-12).
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
import { PLATFORM_PACKAGES } from "../scripts/release-binary.ts";
const PUBLISH = ".github/workflows/publish.yml";
const ROOT_SUITE = ".github/workflows/root-suite.yml";
const LOCAL_GATE = "scripts/local-gate.ts";

const read = (rel: string): string => fs.readFileSync(path.join(repoRoot, rel), "utf8");

/** The YAML block of one top-level job (from its key to the next at 2-space indent). */
function jobBlock(text: string, job: string) {
  const start = text.indexOf(`\n  ${job}:`);
  assert.ok(start !== -1, `job ${job} exists`);
  const rest = text.slice(start + 1);
  const next = rest.slice(1).search(/\n  \S/);
  return next === -1 ? rest : rest.slice(0, next + 1);
}

test("publish.yml is the single entry point; the mode workflows and the per-package trio are deleted", () => {
  assert.ok(fs.existsSync(path.join(repoRoot, PUBLISH)));
  for (const gone of [
    ".github/workflows/release-plan.yml",
    ".github/workflows/release-train.yml",
    // D-40-12: the consolidated publish.yml replaced the per-package trio too.
    ".github/workflows/publish-schema.yml",
    ".github/workflows/publish-agentic-workflow.yml",
    ".github/workflows/publish-pi-package.yml",
  ]) {
    assert.equal(fs.existsSync(path.join(repoRoot, gone)), false, `${gone} must be gone`);
  }
});

test("the dispatch exposes mode (suggest|cut), a CLOSED channel choice and version inputs", () => {
  const text = read(PUBLISH);
  assert.match(text, /mode:\s*\n[\s\S]{0,300}?- suggest\n\s*- cut/);
  const channel = text.slice(text.indexOf("      channel:"), text.indexOf("      version:"));
  assert.match(channel, /type: choice/, "the channel is a closed set, not a free string");
  assert.match(channel, /- stable/);
  assert.match(channel, /- canary/);
  assert.doesNotMatch(channel, /- (latest|alpha|beta|rc)\b/, "no retired or manual channels on the menu");
  assert.match(text, /version:/);
});

test("the suggest mode is read-only: plan for stable + canary into the run summary", () => {
  const block = jobBlock(read(PUBLISH), "suggest");
  assert.match(block, /release\.ts plan( --version)? --channel stable/);
  assert.match(block, /--channel canary/);
  assert.match(block, /GITHUB_STEP_SUMMARY/);
  assert.doesNotMatch(block, /npm publish/);
  assert.doesNotMatch(block, /release\.ts apply/);
});

test("cut + stable applies the train, adds one commit, tags and releases — never npm publish", () => {
  const block = jobBlock(read(PUBLISH), "cut");
  assert.match(block, /inputs\.channel == 'stable'/, "the train cuts on the stable channel");
  assert.match(block, /release\.ts apply( --version)?/);
  assert.match(block, /bun install/, "lockfiles refresh after the pins moved");
  assert.match(block, /git commit -m "chore\(release\)/);
  assert.match(block, /git tag "v\$VERSION"/);
  assert.match(block, /gh pr create --base main/, "the release commit lands through a pull request — the ruleset on main rejects a direct push by github-actions[bot] (run 46578305440)");
  assert.match(block, /gh pr merge "\$BRANCH" --merge/, "the bot merges its own release PR in the same run (the rule demands zero approvals, no identity gate)");
  assert.doesNotMatch(block, /git push\s*$/, "no bare push to the protected default branch");
  assert.match(block, /refs\/heads\/stable/);
  assert.match(block, /gh release create "v\$VERSION"[^\n]*--generate-notes/, "the release body is GitHub's, generated from the merged pulls");
  assert.doesNotMatch(block, /npm publish/, "the push fires the publish jobs, this job never touches npm");
});

// Run 46745895533 (2026-12-01): the cut applied the train, committed it,
// merged its release PR — and then died in "Generate release notes" because
// `release-notes` re-resolved the plan against a HEAD whose changesets apply had
// already consumed, so it promoted the canary base 5.0.0 into a collision with
// the existing v5.0.0 tag. The fix is not a better re-derivation: no step may
// re-plan after the train was applied. GitHub generates the body instead.
test("the cut never re-derives the plan after the train was applied (run 46745895533)", () => {
  const block = jobBlock(read(PUBLISH), "cut");
  assert.doesNotMatch(block, /release\.ts release-notes/, "a second plan after apply is what killed the cut");
  assert.doesNotMatch(block, /--notes-file/, "no rendered body file: there is no renderer left to run");
  const commit = block.indexOf("- name: Commit the release");
  const release = block.indexOf("- name: Tag, fast-forward stable, open the release");
  assert.ok(commit !== -1 && release !== -1, "the commit and release steps exist");
  assert.ok(commit < release, "the release names the version the commit step recorded");
  const releaseStep = block.slice(release);
  assert.match(releaseStep, /v\$VERSION/, "the release reads $VERSION from the commit step instead of planning again");
  assert.doesNotMatch(releaseStep, /release\.ts/, "no script re-resolves the version at release time");
});

// The changeset bodies are the intent the train applies. They are not the
// release body any more, but they must not disappear from the run: the release
// PR is where a reader finds what the cut carried.
test("the cut hands the changeset intent to its release PR", () => {
  const block = jobBlock(read(PUBLISH), "cut");
  assert.match(block, /--body-file/, "the PR body is a file, never interpolated data on the command line");
  const apply = block.indexOf("for f in .changeset/*.md");
  assert.ok(apply !== -1, "the capture reads the pending changesets");
  assert.ok(apply < block.indexOf("node scripts/release.ts apply"), "the changesets are captured before apply consumes them");
});

test("cut + canary publishes every package at the canary version, gated and tagged (full train, owner decision 2026-12-02)", () => {
  const block = jobBlock(read(PUBLISH), "cut-prerelease");
  assert.match(block, /inputs\.channel == 'canary'/, "the canary channel is the only prerelease route");
  assert.match(block, /release\.ts publish-stage --channel/);
  assert.match(block, /npm-version-gate\.ts/, "the exact-version gate guards every publish");
  assert.match(block, /npm publish --ignore-scripts --access public --provenance --tag "\$tag"/);
  assert.match(block, /git checkout HEAD -- packages\/\*\/package\.json/, "the repo is restored after the temp version");
  assert.match(block, /packages\/pi-agentic-workflow\/projection-manifest\.json/, "the rebound projection digest is restored with the temp state (issue #723)");
  assert.match(block, /canary-tag\.ts record --tag "v\$V"/, "the tag is the canary counter's input");
});

test("cut + canary stages the platform binaries before publishing the workspace train", () => {
  const block = jobBlock(read(PUBLISH), "cut-prerelease");
  const stage = block.indexOf("- name: Stage the platform binaries");
  const publish = block.indexOf("- name: Publish the channel");
  assert.ok(stage !== -1 && publish !== -1, "the stage and publish steps exist");
  assert.ok(stage < publish, "the platform binaries are staged before the publish loop packs every package");
  assert.match(block.slice(stage, publish), /release-binary\.ts stage-all/u, "the one release contract compiles and stages every target");
  assert.match(block, /if \[ -s publish-plan\.tsv \]/u, "an empty canary plan stages nothing");
});

// The canary job runs the same never-publish-red gate a push publish runs, but
// over the COMMITTED tree: the suites are not there to bless a derived
// prerelease. release.ts then stages the temp channel versions (the npm
// lifecycle scripts stay off during publish so the gate is not re-run against
// them) and the job restores the worktree. A per-package `npm version` reached
// `npm publish` with no dependency tree at all.
test("cut + canary installs the workspace, gates the commit, stages and restores", () => {
  const block = jobBlock(read(PUBLISH), "cut-prerelease");
  assert.match(block, /bun install --frozen-lockfile/, "the publish gate needs the real dependency tree");
  assert.match(block, /npm install -g npm@latest/, "Trusted Publishing needs npm >= 11.21 for publish + dist-tag");
  assert.match(block, /\( cd "packages\/\$dir" && bun run test \)/, "every package is gated before staging");
  assert.match(block, /release\.ts publish-stage --channel/);
  assert.match(block, /CUT_DATE=\$\(date -u \+%F\)/, "the cut date is pinned once");
  assert.doesNotMatch(block, /--date "\$\(date/, "plan and stage read the pinned date, never a second clock read");
  assert.doesNotMatch(block, /npm version/, "no per-package npm version: the stage step owns the temp state");
  assert.match(block, /npm publish --ignore-scripts/, "lifecycle scripts never re-run the gate against the staged version");
  assert.match(block, /if: always\(\)[\s\S]{0,120}git checkout HEAD -- packages\/\*\/package\.json/);
  assert.match(block, /gh release create "v\$V"[^\n]*--prerelease/, "the channel cut is visible as a GitHub pre-release");
});

// Issue #679: a canary tag must carry the pin the cut publishes. The stage
// writes the pin into the worktree and the restore used to throw it away while
// the tag was recorded at HEAD, so `npx skills add …#v<tag>` installed skills
// whose cited services could be younger than the stable pin. The tag now names
// the staged tree, captured before the restore.
test("cut + canary records the tag on the staged tree and restores the staged pin", () => {
  const block = jobBlock(read(PUBLISH), "cut-prerelease");
  const stage = block.indexOf("publish-stage --channel");
  const snapshot = block.indexOf("canary-tag.ts snapshot");
  const restore = block.indexOf("git checkout HEAD --");
  const record = block.indexOf("canary-tag.ts record");
  const push = block.indexOf('git push origin "v$V"');
  assert.ok(stage !== -1 && snapshot !== -1 && restore !== -1 && record !== -1 && push !== -1, "the five steps exist");
  assert.ok(stage < snapshot, "the snapshot reads the staged pin");
  assert.ok(snapshot < restore, "the staged tree is captured before the worktree is restored");
  assert.ok(restore < record, "the tag is recorded after the restore, from the captured commit");
  assert.ok(record < push, "the recorded tag is what is pushed");
  assert.match(block, /RELEASE_COMMIT=\$\(bun scripts\/canary-tag\.ts snapshot\)/, "the snapshot's commit is carried to the tag step");
  assert.match(block, /canary-tag\.ts record --tag "v\$V" --commit "\$TARGET"/, "the tag records the staged tree");
  assert.match(block, /TARGET="\$\{RELEASE_COMMIT:-\$\(git rev-parse HEAD\)\}"/, "the tag step defaults to HEAD only when the snapshot published nothing");
  assert.match(block, /git checkout HEAD -- packages\/\*\/package\.json packages\/pi-agentic-workflow\/projection-manifest\.json skills\/runner-contract\/references\/RUNNER\.md/, "the staged pin is restored with the manifests (and the rebound digest beside it, issue #723)");
  assert.match(block, /skills\/\*\/SKILL\.md/, "the staged skill stamps are restored with them (issue #710 S2)");
});

// Issue #710 S2/S4: a canary cut now stamps the skill frontmatter, but the pi
// tarball's `skills/` copy is build output the gate step produced BEFORE the
// stamp — and `npm publish --ignore-scripts` never rebuilds it. Without the
// re-stage the tag carries the train version and the tarball carries the
// previous one, which is the defect #710 filed with the other half repaired.
test("cut + canary re-stages the skill bundle at the staged train before publishing", () => {
  const block = jobBlock(read(PUBLISH), "cut-prerelease");
  const stage = block.indexOf("publish-stage --channel");
  const bundle = block.indexOf("bundle:skills");
  const publish = block.indexOf("npm publish --ignore-scripts");
  assert.ok(stage !== -1 && bundle !== -1 && publish !== -1, "the three steps exist");
  assert.ok(stage < bundle, "the bundle is rebuilt after the stage wrote the train version into the skills");
  assert.ok(bundle < publish, "and before the tarball is packed");
  assert.match(block, /bun run --cwd packages\/pi-agentic-workflow bundle:skills/, "the rebuild is the package's own script, never a second copy of the projection");
});

test("cut + canary accepts the version input as the canary base (a variable, never a literal)", () => {
  const text = read(PUBLISH);
  const block = jobBlock(text, "cut-prerelease");
  assert.match(block, /VERSION: \$\{\{ inputs\.version \}\}/);
  assert.match(block, /publish-plan --channel "\$CHANNEL" --date "\$CUT_DATE" "\$\{args\[@\]\}"/, "the plan receives the forced base");
  assert.match(block, /publish-stage --channel "\$CHANNEL" --date "\$CUT_DATE" "\$\{args\[@\]\}"/, "the stage receives the same forced base");
  assert.doesNotMatch(block, /Reject a forced version/, "the canary base is a supported override, not a rejected input");
  const suggest = jobBlock(text, "suggest");
  assert.match(suggest, /plan --channel canary[\s\S]{0,80}"\$\{args\[@\]\}"/, "the canary suggestion receives the same base");
});

// The frozen-failure corpus for issue #502: the stable train bumped the
// companion's version and wrote its CHANGELOG companion row on every cut, and
// the package never reached npm — `mode: publish` covered only three of the
// workspace members. Every packages/ member must have a stable publish job;
// a member added to the workspace without one fails here, at the gate, not on
// the release day.
test("every PUBLISHED workspace package member has a stable publish job; a private member carries none (issue #502 reproducer)", () => {
  const text = read(PUBLISH);
  const manifestOf = (dir: string) => JSON.parse(read(`packages/${dir}/package.json`));
  const allMembers = fs
    .readdirSync(path.join(repoRoot, "packages"), { withFileTypes: true })
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(repoRoot, "packages", e.name, "package.json")))
    .map((e) => e.name);
  const members = allMembers.filter((dir) => manifestOf(dir).private !== true);
  assert.ok(members.length >= 4, `the workspace carries the members the train bumps (got ${members.join(", ")})`);
  const platformDirs = new Set((PLATFORM_PACKAGES as Array<{ dirName: string }>).map((pkg) => pkg.dirName));
  const binaryJob = jobBlock(text, "release-binary");
  for (const dir of platformDirs) {
    assert.ok(allMembers.includes(dir), `packages/${dir} is a workspace member so bun install resolves the optional dependency locally`);
  }
  for (const dir of allMembers.filter((member) => manifestOf(member).private === true)) {
    const jobs = [...text.matchAll(/^\s{2}(\S[-a-z0-9]+-publish):$/gm)].map((m) => m[1]);
    const job = jobs.find((name) => jobBlock(text, name).includes(`working-directory: packages/${dir}`));
    assert.ok(!job, `packages/${dir} is private — a private (embedded, never published) member must carry no publish job`);
  }
  for (const dir of members) {
    if (platformDirs.has(dir)) {
      assert.match(binaryJob, /release-binary\.ts stage/u, `packages/${dir} is staged by the release-binary matrix before publish`);
      assert.match(binaryJob, /npm publish --ignore-scripts --access public --provenance --tag "latest"/u, `packages/${dir} publishes from the release-binary matrix`);
      continue;
    }
    const job = [...text.matchAll(/^\s{2}(\S[-a-z0-9]+-publish):$/gm)]
      .map((m) => m[1])
      .find((name) => jobBlock(text, name).includes(`working-directory: packages/${dir}`));
    assert.ok(job, `packages/${dir} has no stable publish job — a stable cut would bump its version and never publish it`);
  }
  for (const job of ["schema-publish", "crate-publish", "pi-publish", "nan-publish", "qdiv0-publish"]) {
    assert.match(text, new RegExp(`^\\s{2}${job}:$`, "m"), `${job} is one of the stable publish jobs`);
  }
});

// A stable release is what `@canary` installs until the next canary cut: every
// stable publish job moves the dist-tag to the version it just published.
test("each stable publish job points the canary dist-tag at the stable release", () => {
  const text = read(PUBLISH);
  assert.equal([...text.matchAll(/npm dist-tag add "\$NAME@\$VERSION" canary/g)].length, 6, "one per publish path (five source-package jobs + the release-binary matrix)");
  for (const job of ["schema-publish", "crate-publish", "pi-publish", "nan-publish", "qdiv0-publish", "release-binary"]) {
    assert.match(jobBlock(text, job), /npm dist-tag add/, `${job} promotes canary`);
  }
});

// The promotion is only honest when the run actually published. Before this
// guard, a push run whose gate skipped (committed version already on the
// registry) still executed `npm dist-tag add … canary`: run 41547545135
// (2026-11-02T23:43Z) rewrote `canary` from 5.0.0-canary.20261102.1 back to
// 4.10.0 on all three packages, orphaning the canary build.
test("the canary promotion is gated on the publish decision", () => {
  const text = read(PUBLISH);
  for (const job of ["schema-publish", "crate-publish", "pi-publish", "nan-publish", "qdiv0-publish"]) {
    const block = jobBlock(text, job);
    const step = block.slice(block.indexOf("- name: Point the canary dist-tag at the stable release"));
    assert.ok(step, `${job} must carry the promotion step`);
    assert.match(
      step.slice(0, 200),
      /\n\s+if: steps\.version\.outputs\.publish == 'true'/,
      `${job} moves the tag on a skipped publish — a run that published nothing must never rewrite \`canary\``,
    );
  }
  const binary = jobBlock(text, "release-binary");
  const binaryStep = binary.slice(binary.indexOf("- name: Point the canary dist-tag at the stable release"));
  assert.match(binaryStep.slice(0, 200), /if: steps\.platform-version\.outputs\.publish == 'true'/, "the platform promotion is gated on its own publish decision");
});

// The canary release body is GitHub's too: same rule as the stable cut, one
// renderer removed for both channels. A pre-release is still recorded, and its
// notes name the pulls between the previous release and this tag.
test("cut + canary opens the GitHub pre-release with generated notes", () => {
  const block = jobBlock(read(PUBLISH), "cut-prerelease");
  assert.match(block, /gh release create "v\$V"[^\n]*--prerelease[^\n]*--generate-notes/);
  assert.doesNotMatch(block, /release\.ts release-notes/, "the renderer is gone from both channels");
  assert.doesNotMatch(block, /--notes-file/);
  const create = block.indexOf("gh release create");
  assert.ok(create !== -1, "opens the pre-release");
});

// Run 46754848784 (2026-12-01): a canary cut ran after the stable train had
// consumed every changeset, so `publish-plan` emitted zero rows — and the
// availability wait, gated on `hashFiles(...)` (an existing-but-empty file has a
// hash), failed the job with a usage error. An empty cut is a legitimate state:
// it publishes nothing, waits for nothing, tags nothing, and reports green.
test("an empty canary cut is a no-op, never a failure (run 46754848784)", () => {
  const block = jobBlock(read(PUBLISH), "cut-prerelease");
  const waitStep = block.slice(block.indexOf("- name: Wait for npm tarball availability"));
  assert.ok(waitStep.length > 0, "the wait step exists");
  assert.doesNotMatch(
    waitStep.slice(0, 200),
    /hashFiles\(/,
    "hashFiles() cannot tell an empty plan from an absent one — that gate is what failed the job",
  );
  const recordStep = block.slice(block.indexOf("- name: Record the cut as a tag and a GitHub pre-release"));
  assert.match(recordStep.slice(0, 400), /-s publish-plan\.tsv|-s \"\$PLAN\"/, "the tag step tests the plan for CONTENT, not existence");
  assert.match(recordStep.slice(0, 600), /nothing declared/, "the empty cut says so instead of failing");
});

// The 2026-11-09 canary (run 42638128017): `npm publish` succeeded, but the
// schema tarball 404'd for ~10 minutes while the tag, the pre-release and the
// canary dist-tag were already visible — so an install during the window failed.
// The invariant (issue #481): a publish signal is emitted only after every
// published tarball is downloadable AND matches its packument shasum. Every npm-
// publishing job therefore carries the availability wait between its publish and
// its signal.
test("every npm-publishing job waits for tarball availability before it signals the release", () => {
  const text = read(PUBLISH);
  assert.equal(
    [...text.matchAll(/npm-availability-wait\.ts/g)].length,
    7,
    "one wait call per npm-publishing job: cut-prerelease + the five *-publish jobs + release-binary",
  );

  const cut = jobBlock(text, "cut-prerelease");
  const publishChannel = cut.indexOf("- name: Publish the channel");
  const cutWait = cut.indexOf("- name: Wait for npm tarball availability");
  const record = cut.indexOf("- name: Record the cut as a tag and a GitHub pre-release");
  assert.ok(publishChannel !== -1 && cutWait !== -1 && record !== -1, "the three cut steps exist");
  assert.ok(publishChannel < cutWait && cutWait < record, "release visible = installable: wait between publish and the tag/pre-release");
  assert.match(
    cut.slice(cutWait, record),
    /npm-availability-wait\.ts[\s\S]*--plan publish-plan\.tsv/,
    "the cut waits for every row of publish-plan.tsv",
  );

  for (const job of ["schema-publish", "crate-publish", "pi-publish", "nan-publish", "qdiv0-publish"]) {
    const block = jobBlock(text, job);
    const publish = block.indexOf("- name: Publish to npm (Trusted Publishing — no token)");
    const wait = block.indexOf("- name: Wait for npm tarball availability");
    const tag = block.indexOf("- name: Point the canary dist-tag at the stable release");
    assert.ok(publish !== -1 && wait !== -1 && tag !== -1, `${job}: publish, wait and dist-tag steps exist`);
    assert.ok(publish < wait && wait < tag, `${job}: the dist-tag never moves to a version the CDN cannot serve`);
    assert.match(block.slice(wait, tag), /"\$NAME@\$VERSION"/, `${job} names the exact pair it published`);
  }
  const binary = jobBlock(text, "release-binary");
  const binaryPublish = binary.indexOf("- name: Publish the platform package to npm");
  const binaryWait = binary.indexOf("- name: Wait for the platform tarball to be available");
  const binaryTag = binary.indexOf("- name: Point the canary dist-tag at the stable release");
  assert.ok(binaryPublish !== -1 && binaryWait !== -1 && binaryTag !== -1, "release-binary: publish, wait and dist-tag steps exist");
  assert.ok(binaryPublish < binaryWait && binaryWait < binaryTag, "release-binary: the dist-tag follows the availability wait");
});

test("the publish jobs run only on mode: publish (no push publishes anything)", () => {
  const text = read(PUBLISH);
  assert.doesNotMatch(text, /^\s{2}push:/m, "the workflow must not trigger on push");
  for (const job of ["schema-publish", "crate-publish", "pi-publish", "nan-publish", "qdiv0-publish"]) {
    const block = jobBlock(text, job);
    assert.match(
      block,
      /if: github\.event_name == 'workflow_dispatch' && inputs\.mode == 'publish'/,
      `${job} must answer to the publish mode and nothing else`,
    );
  }
});

test("the release entry point is manual: no push trigger, and `mode` offers publish", () => {
  const text = read(PUBLISH);
  const on = text.slice(text.indexOf("\non:"), text.indexOf("\npermissions:"));
  assert.ok(!/^\s{2}push:/m.test(on), "a push trigger means a merge can publish a release nobody asked for");
  assert.match(on, /^\s{2}workflow_dispatch:/m, "the operator's dispatch is the only entry");
  const modes = [...on.matchAll(/^\s{10}- (\w+)$/gm)].map((m) => m[1]);
  assert.ok(modes.includes("suggest") && modes.includes("cut") && modes.includes("publish"), `mode must offer suggest, cut and publish (got ${modes.join(", ")})`);
  assert.doesNotMatch(on, /skills\//, "skills/ is package content, never a trigger path (AC-08)");
});

test("the stable cut requests the publish of the commit it pushed", () => {
  const block = jobBlock(read(PUBLISH), "cut");
  assert.match(block, /gh workflow run publish\.yml --ref main -f mode=publish/, "one dispatch must release: the cut asks for its own publish run");
  assert.match(block, /actions: write/, "the request needs the actions scope");
  const push = block.indexOf("git push");
  const request = block.indexOf("gh workflow run");
  assert.ok(push !== -1 && request !== -1 && push < request, "the commit must be pushed before its publish is requested");
});

test("publish jobs chain in dependency order: pi waits for schema AND crate (D-40-10); the companion waits for its peer (issue #502)", () => {
  const text = read(PUBLISH);
  const piBlock = jobBlock(text, "pi-publish");
  assert.match(piBlock, /needs:\s*\[schema-publish, crate-publish\]/);
  const nanBlock = jobBlock(text, "nan-publish");
  assert.match(nanBlock, /needs:\s*\[pi-publish\]/, "the companion peer-depends on the pi package — it publishes after pi-publish");
  const qdiv0Block = jobBlock(text, "qdiv0-publish");
  assert.match(qdiv0Block, /needs:\s*\[pi-publish\]/, "the qdiv0 companion peer-depends on the pi package — it publishes after pi-publish");
});

// The qdiv0 companion is the mirror of nan-publish (#1124 S6): same shape, its
// own working directory, the never-publish-red gate, the exact-version skip,
// the provenance publish and the publish-gated canary promotion.
test("the qdiv0 companion publishes on the same shape as nan-publish", () => {
  const block = jobBlock(read(PUBLISH), "qdiv0-publish");
  assert.match(block, /working-directory: packages\/pi-qdiv0-agentic-workflow/, "the job runs in the qdiv0 companion's own directory");
  assert.match(block, /if: github\.event_name == 'workflow_dispatch' && inputs\.mode == 'publish'/, "the job publishes on the publish mode and nothing else");
  assert.match(block, /run: bun run test/, "the package's own gate runs before any publish");
  assert.match(block, /npm-version-gate\.ts/, "the exact-version skip guards the publish");
  assert.match(block, /npm publish --access public --provenance --tag "latest"/, "the publish is provenance-tagged and never red");
  assert.match(block, /npm dist-tag add/, "the canary dist-tag is promoted to the stable release");
});

// The crate-publish gate must run the suite the way its contract runs it:
// the package's own `bun run test` (via scripts/run-root-suite.ts), which
// injects the fixture identity the machine-ledger/telemetry suites commit
// with — the Actions runner resolves no identity, so a direct `bun test test/`
// there is red in the exact shape it was on publish run 46712738110.
test("each package has its own node-compat leg and version gate (never publish red)", () => {
  const text = read(PUBLISH);
  const crate = jobBlock(text, "crate-publish");
  assert.match(crate, /run: bun run test/, "the crate gate goes through run-root-suite, never a bare bun test — the runner carries no git identity and the machine-ledger suites commit real fixture repos");
  assert.doesNotMatch(crate, /run: bun test test\//, "no direct bun test invocation bypasses the gate's fixture-identity env");

  // The node compatibility legs were retired with the AOT binary (1011 S1):
  // the runner corpus runs once under bun, and the release workflow never
  // carries a node leg of its own.
  const localGate = read(LOCAL_GATE);
  for (const id of ["crate-suite-bun", "root-suite"]) {
    assert.match(localGate, new RegExp(`id: "${id}"`), `${id} belongs to the local gate`);
    assert.doesNotMatch(text, new RegExp(`^\\s{2}${id}:`, "m"), `${id} must not stay in the release workflow`);
  }
  assert.equal([...text.matchAll(/npm-version-gate\.ts/g)].length, 7, "5 publish jobs + release-binary + the cut-prerelease loop");
});

test("the release workflow's trigger names no package tree, because it has none", () => {
  const text = read(PUBLISH);
  const on = text.slice(text.indexOf("\non:"), text.indexOf("\npermissions:"));
  assert.doesNotMatch(on, /paths:/, "a release is dispatched, never inferred from a path");
  assert.doesNotMatch(on, /packages\//, "no package tree triggers the release workflow");
});

test("the pi job keeps its mutation and tarball gates (the #164 publish-time guards)", () => {
  const block = jobBlock(read(PUBLISH), "pi-publish");
  assert.match(block, /bun run mutation/);
  assert.match(block, /Tarball carries the skill bundle/);
});

// Owner decision 2026-12-02: one body source for both channels — GitHub's
// generated notes. No script renders a release body any more.
test("no workflow step renders a release body", () => {
  const text = read(PUBLISH);
  assert.doesNotMatch(text, /release-notes/, "the renderer mode is gone from the workflow");
  assert.doesNotMatch(text, /--notes-file/, "no rendered body file survives");
  for (const job of ["cut", "cut-prerelease"]) {
    assert.match(
      jobBlock(text, job),
      /--generate-notes/,
      `${job} asks GitHub for the body`,
    );
  }
});

// External-verify blocker B1 (2026-12-02): the renderer that used to carry
// feature 40's AC-10 marker went away with the body itself and nothing put the
// marker back, so a forced cut's GitHub release body stopped showing
// `Version forced by operator: X.Y.Z` while AC-10 still reads "visible in
// `gh release view X.Y.Z`". GitHub's own contract — gh 2.46.0,
// `gh release create --help`: "Additional release notes can be prepended to
// automatically generated notes by using the `--notes` flag" — lets one step
// prepend that line; one line is not a renderer, and it re-plans nothing.
test("the forced-operator marker reaches the GitHub release body on both channels", () => {
  const text = read(PUBLISH);
  const cut = jobBlock(text, "cut");
  const stableRelease = cut.slice(cut.indexOf("- name: Tag, fast-forward stable"));
  assert.match(stableRelease, /gh release create "v\$VERSION"[^\n]*--generate-notes/, "the stable body stays GitHub-generated");
  assert.match(stableRelease, /FORCE_VERSION:\s*\$\{\{ inputs\.version \}\}/, "the release step must see the forced version");
  assert.match(
    stableRelease,
    /--notes "Version forced by operator: \$FORCE_VERSION"/,
    "AC-10: `gh release view vX.Y.Z` shows the marker on a forced stable cut",
  );
  const pre = jobBlock(text, "cut-prerelease");
  const record = pre.slice(pre.indexOf("- name: Record the cut as a tag"));
  assert.match(record, /gh release create "v\$V"[^\n]*--generate-notes/, "the canary body stays GitHub-generated");
  assert.match(record, /VERSION:\s*\$\{\{ inputs\.version \}\}/, "the record step must see the forced base");
  assert.match(record, /--notes "Canary base forced by operator: /, "a forced canary names the base it forced");
  assert.doesNotMatch(text, /--notes-file/, "still no rendered body file: one line of marker is not a body");
});

// Least privilege: the workflow baseline is contents: read and each job
// elevates only what it needs — the read-only suggest job and the node-compat
// gates never carry contents: write or the npm OIDC identity.
test("least privilege: each job elevates only the permissions it needs", () => {
  const text = read(PUBLISH);
  assert.match(text.slice(text.indexOf("permissions:"), text.indexOf("concurrency:")), /contents: read/);
  const suggest = jobBlock(text, "suggest");
  assert.doesNotMatch(suggest, /id-token/);
  assert.doesNotMatch(suggest, /contents: write/);
  const cut = jobBlock(text, "cut");
  assert.match(cut, /contents: write/, "the cut job commits, tags and opens the release");
  assert.doesNotMatch(cut, /id-token/, "the cut job never publishes to npm");
  const pre = jobBlock(text, "cut-prerelease");
  assert.match(pre, /contents: write/, "the channel cut is recorded as a tag");
  assert.match(pre, /id-token: write/, "the channel publish needs npm OIDC");
  for (const job of ["schema-publish", "crate-publish", "pi-publish", "nan-publish", "qdiv0-publish"]) {
    const b = jobBlock(text, job);
    assert.match(b, /id-token: write/, `${job} publishes via Trusted Publishing`);
    assert.match(b, /contents: read/);
    assert.doesNotMatch(b, /contents: write/, `${job} never mutates the repo`);
  }
  const binary = jobBlock(text, "release-binary");
  assert.match(binary, /id-token: write/, "release-binary publishes platform packages via Trusted Publishing");
  assert.match(binary, /contents: write/, "release-binary uploads the GitHub Release assets");
  // The runtime legs validate the tree rather than publishing, and they live in
  // the local-first gate now: still read-only there, and still no OIDC token.
  const gateText = read(LOCAL_GATE);
  for (const id of ["crate-suite-bun", "root-suite"]) {
    const step = gateText.slice(gateText.indexOf(`id: "${id}"`), gateText.indexOf("},", gateText.indexOf(`id: "${id}"`)));
    assert.ok(step.length > 0, `${id} is a local-gate step`);
    assert.doesNotMatch(step, /npm publish|id-token/, `${id} is a test gate, not a publisher`);
  }
  // The workflow itself keeps the least-privilege baseline it had as five jobs.
  const gateWorkflow = read(ROOT_SUITE);
  assert.match(gateWorkflow, /^permissions:\n  contents: read$/m, "the manual gate reads the tree and nothing else");
  assert.doesNotMatch(gateWorkflow, /id-token/, "the gate never carries an OIDC identity");
});


test("the dispatch version input is shape-checked and never expanded unquoted into the shell", () => {
  // F12: the operator-supplied `version` input reached the command line through
  // an intermediate string variable (`ARGS="--version $FORCE_VERSION"` then
  // `... $ARGS`), so the shell split/globbed it BEFORE release.ts's own
  // semver check ran. The contract now: validate the shape in the job, and pass
  // the value as one quoted argument.
  const text = read(PUBLISH);
  for (const job of ["suggest", "cut"]) {
    const block = jobBlock(text, job);
    assert.match(
      block,
      /\[\[ ! "\$FORCE_VERSION" =~ \^\[0-9\]\+\\.\[0-9\]\+\\.\[0-9\]\+\$ \]\]/,
      `${job} checks the version shape before running the script`,
    );
    assert.doesNotMatch(block, /ARGS="--version \$FORCE_VERSION"/, `${job} builds no interpolated argument string`);
    assert.doesNotMatch(block, /release\.ts \w+ \$ARGS/, `${job} never expands an argument string unquoted`);
    assert.match(block, /--version "\$FORCE_VERSION"/, `${job} passes the value as one quoted argument`);
  }
});

// ---------------------------------------------------------------------------
// The root gate's trigger — the same contract class, one workflow over.
// Owner decision 2026-11-04: the gate is local-first, so the workflow carries
// no push and no pull-request trigger and no path filter, and it delegates to
// `scripts/local-gate.ts` instead of transcribing the step list. The cases
// below bind the two facts that matter: nothing runs on a push, and no check
// that a job used to carry disappears with it. The rule itself lives in
// `AGENTS.md` → Verification → "Where the gate runs".
// ---------------------------------------------------------------------------

test("the root gate is manual-only: nothing here runs on a push or a pull request", () => {
  const on = read(ROOT_SUITE).slice(read(ROOT_SUITE).indexOf("\non:"), read(ROOT_SUITE).indexOf("\npermissions:"));
  assert.match(on, /workflow_dispatch:/, "a branch is checked by dispatching the gate on it");
  assert.doesNotMatch(on, /^\s{2}(push|pull_request):/m, "a push/PR trigger spends runner minutes on a tree the author could check for free");
  assert.doesNotMatch(on, /paths-ignore|paths:/, "a manual dispatch has no path filter to keep in sync");
});

test("the remote gate delegates to the local one instead of transcribing it", () => {
  const gate = read(ROOT_SUITE);
  assert.match(gate, /node scripts\/local-gate\.ts/, "the job runs the same script a contributor runs");
  // A second copy of the step list is the drift the decision exists to prevent.
  const job = jobBlock(gate, "local-gate");
  assert.doesNotMatch(job, /bun run test|run-root-suite\.mjs|version-parity-gate\.mjs|dependency-advisory-pass/,
    "the workflow carries no step of its own — it calls the local gate");
});

test("every former remote check survives as a step of the local gate", () => {
  const local = read(LOCAL_GATE);
  const ids = [...local.matchAll(/^\s{4}id: "([a-z-]+)",$/gm)].map((match) => match[1]);
  assert.deepEqual(ids, [
    "workspace-install",
    "schema-build",
    "crate-build",
    "typecheck",
    "crate-suite-bun",
    "root-suite",
    "version-parity-content",
    "docs-generated-projection",
    "corpus-delta-check",
    "unit-lineage",
    "test-economy-diet",
    "skill-context-budgets",
    "journal-carrier-check",
    "log-immutability",
    "push-identity",
    "identity-resolved",
    "secret-scan",
    "temp-hygiene",
    "tmp-gc",
    "worktree-guard",
    "rigidity-review",
    "dimension-regression",
    "pi-compat-guard",
    "dependency-pin-gate",
    "machine-ledger-commit",
    "dependency-advisories",
    "site-doctor",
  ], "a check that disappears with the job that carried it is the defect this list prevents");
  for (const needle of ["--frozen-lockfile", "run-root-suite.ts", "version-parity-gate.ts", "--content", "--pins", "dependency-advisory-pass", "scripts/site-doctor.mjs"]) {
    assert.ok(local.includes(needle), `${LOCAL_GATE} still runs ${needle}`);
  }
});

test("the local-first decision names its owner in the workflow and the guide", () => {
  const header = read(ROOT_SUITE).slice(0, read(ROOT_SUITE).indexOf("\non:"));
  assert.match(header, /AGENTS\.md/, "the rule's owner is named where the wiring lives");
  assert.match(header, /pre-push|local-gate\.ts/, "the header says how a branch is checked before a merge");
  assert.match(read("AGENTS.md"), /### Where the gate runs/, "the guide owns the rule");
});

test("every workflow installs the bun channel the pinned stable line (latest)", () => {
  const dir = path.join(repoRoot, ".github/workflows");
  const workflows = fs.readdirSync(dir).filter((name) => name.endsWith(".yml")).sort();
  assert.ok(workflows.length > 0, "the workflows exist");
  const checked = [];
  for (const name of workflows) {
    const lines = read(`.github/workflows/${name}`).split("\n");
    for (let i = 0; i < lines.length; i += 1) {
      if (!lines[i].includes("oven-sh/setup-bun")) continue;
      checked.push(name);
      const indent = /^(\s*)/.exec(lines[i])![1].length;
      let block = "";
      for (let j = i + 1; j < lines.length; j += 1) {
        const line = lines[j];
        const lineIndent = /^(\s*)/.exec(line)![1].length;
        if (line.trim() !== "" && lineIndent < indent) break;
        block += `${line}\n`;
      }
      // `latest` is the pinned stable line (1.5.0, the .bun-version floor) —
      // the old floating `canary` channel moved underneath a cut on 2026-12-29
      // (the 1.5.1 canary dropped the linux-aarch64 native target and
      // `compile bun-linux-arm64` failed, run 52587245738).
      assert.match(
        block,
        /bun-version:\s*latest/u,
        `${name}:${i + 1} installs the pinned stable line, never a floating channel`,
      );
    }
  }
  assert.ok(checked.length >= 4, "the pin check saw every workflow that sets up bun");
  assert.match(read(".bun-version").trim(), /^\d+\.\d+/u, "the committed pin names a version");
});

test("every workflow file parses as YAML — an unparseable workflow loses its name and its Run button (#1047/#1046 follow-up)", async () => {
  // The failure this pins: a step `name:` carrying a literal `: ` left
  // publish.yml unparseable — GitHub registered the workflow under its file
  // path, failed every trigger in 0s with zero jobs, and hid the dispatch
  // form. The parse import is the pinned yaml package the workspace already
  // declares (deep path: the root workspace installs it under the pi package).
  const { parse } = await import("../node_modules/.bun/yaml@2.9.1/node_modules/yaml/dist/index.js");
  for (const file of fs.readdirSync(path.join(repoRoot, ".github/workflows")).filter((f) => f.endsWith(".yml"))) {
    const text = read(`.github/workflows/${file}`);
    assert.doesNotThrow(() => parse(text), `${file} must parse as YAML (a parse failure loses the workflow's name and its manual dispatch)`);
  }
});

test("no step name carries an unquoted colon-space — the compact-mapping breaker (#1047)", () => {
  for (const file of fs.readdirSync(path.join(repoRoot, ".github/workflows")).filter((f) => f.endsWith(".yml"))) {
    read(`.github/workflows/${file}`).split("\n").forEach((line, index) => {
      const match = /^\s*- name: (.*)$/u.exec(line);
      if (!match) return;
      // A literal `: ` inside a plain (unquoted) YAML scalar is a parse error;
      // the same text quoted is legal. So: colon-space demands an opening quote.
      assert.ok(
        !match[1].includes(": ") || /^["']/u.test(match[1]),
        `${file}:${index + 1}: a step name containing ": " must be quoted — unquoted it breaks the YAML parse: ${match[1]}`,
      );
    });
  }
});

test("the journal workflow prefers the JOURNAL_PR_TOKEN secret so its PR triggers the carrier check", () => {
  const workflow = read(".github/workflows/agentic-workflow-journal.yml");
  const merge = workflow.split("- name: ").find((step) => step.startsWith("Merge the batch PR"));
  assert.ok(merge, "the merge step exists");
  assert.match(
    merge,
    /GH_TOKEN:\s*\$\{\{\s*secrets\.JOURNAL_PR_TOKEN\s*\|\|\s*github\.token\s*\}\}/u,
    "the PR create/merge step reads the optional secret and falls back to the default token",
  );
  assert.match(workflow, /recursion|GITHUB_TOKEN|journal-carrier/u, "the workflow states why the default token's PR gets no workflow runs");
});

/* ── fix 1149 P5 — the stable matrix job branches per payload mode ─────── */

test("the stable matrix job carries the row's payload mode, so a js row never compiles a binary (AC5)", () => {
  const block = jobBlock(read(PUBLISH), "release-binary");
  assert.match(block, /MODE:\s*\$\{\{\s*matrix\.row\.mode\s*\}\}/u, "the row's mode reaches the job env from the one matrix owner");
  const compile = block.slice(block.indexOf("- name: Compile the target through scripts/compile-surface.ts"), block.indexOf("- name: Derive the SHA-256 sidecar beside the asset"));
  assert.match(compile, /if:\s*.*MODE\s*!=\s*'js'/u, "the compile step is skipped on a js row");
  const smoke = block.slice(block.indexOf("- name: smoke the compiled binary before it can publish"), block.indexOf("- name: Upload the target binary and its .sha256 sidecar to the GitHub Release"));
  assert.match(smoke, /if:\s*.*MODE\s*!=\s*'js'/u, "the binary smoke only runs when a binary was compiled");
});

test("a js stable row stages the JS payload at bin/cli.mjs, never a compiled binary, and keeps its npm package (AC2/AC5)", () => {
  const block = jobBlock(read(PUBLISH), "release-binary");
  const stage = block.slice(block.indexOf("- name: Stage the compiled binary into its npm platform package"), block.indexOf("- name: Skip when the platform package version is already published"));
  assert.match(stage, /release-binary\.ts stage-js/u, "the js row stages its JS payload through the one release contract");
  assert.match(stage, /if:\s*.*MODE\s*==\s*'js'/u, "the js staging route runs only on a js row");
  assert.match(stage, /release-binary\.ts stage\s+--target/u, "the binary staging route stays for the binary rows");
});

test("a js stable row uploads its JS payload asset and sidecar like a binary row (D12)", () => {
  const block = jobBlock(read(PUBLISH), "release-binary");
  const sidecar = block.slice(block.indexOf("- name: Derive the SHA-256 sidecar beside the asset"), block.indexOf("- name: smoke the compiled binary before it can publish"));
  assert.doesNotMatch(sidecar, /if:\s*.*MODE\s*!=\s*'js'/u, "the sidecar is derived for every row — js rows publish an asset too");
  const asset = block.slice(block.indexOf("- name: Upload the target binary and its .sha256 sidecar to the GitHub Release"), block.indexOf("- name: Stage the compiled binary into its npm platform package"));
  assert.doesNotMatch(asset, /MODE\s*!=\s*'js'/u, "the asset upload runs for every row — the js row uploads its payload instead of a binary");
  const jsAsset = block.slice(block.indexOf("- name: Derive the SHA-256 sidecar beside the asset"), block.indexOf("- name: Skip when the platform package version is already published"));
  assert.match(jsAsset, /release-out\/\$ASSET|\$ASSET/u, "the js payload is written to the same asset path the sidecar and upload read");
});

test("the stable matrix job bundles the JS payload as the release asset and stages that bundle (P5)", () => {
  const block = jobBlock(read(PUBLISH), "release-binary");
  const asset = block.slice(block.indexOf("- name: Stage the JS payload as the release asset on a js row"), block.indexOf("- name: Derive the SHA-256 sidecar beside the asset"));
  assert.match(asset, /release-binary\.ts bundle-js --cli .* --outfile "release-out\/\$ASSET"/u, "the js asset is a self-contained bundle, not the no-bundle dist transpile");
  assert.ok(asset.indexOf("bundle-js") !== -1, "the bundle command runs before the sidecar derives from the asset");
  const stage = block.slice(block.indexOf("- name: Stage the JS payload into its npm platform package"), block.indexOf("- name: Skip when the platform package version is already published"));
  assert.match(stage, /stage-js --target "\$TARGET" --cli "release-out\/\$ASSET"/u, "the npm payload is the asset's bundle");
});

test("the module CLI exposes `stage-js --target <t> --cli <path>` for a js row and refuses a binary row (P5)", async () => {
  const { runCli } = await import("../scripts/release-binary.ts");
  const dir = fs.mkdtempSync(path.join(tmpdir(), "release-js-cli-"));
  try {
    const pkgDir = path.join(dir, "packages", "agentic-workflow-linux-x64-musl");
    fs.mkdirSync(pkgDir, { recursive: true });
    fs.writeFileSync(path.join(pkgDir, "package.json"), JSON.stringify({ name: "@gtrabanco/agentic-workflow-linux-x64-musl", version: "1.0.0" }));
    const cli = path.join(dir, "agentic-workflow-cli.js");
    fs.writeFileSync(cli, "#!/usr/bin/env node\n");
    const ok = runCli(["stage-js", "--target", "bun-linux-x64-musl", "--cli", cli, "--root", dir]);
    assert.equal(ok.status, 0, `expected exit 0:\n${ok.stderr}`);
    assert.equal(JSON.parse(ok.stdout).mode, "js");
    assert.ok(fs.existsSync(path.join(pkgDir, "bin", "cli.mjs")), "the payload lands at bin/cli.mjs");
    const refused = runCli(["stage-js", "--target", "bun-linux-x64", "--cli", cli, "--root", dir]);
    assert.notEqual(refused.status, 0, "a binary row never stages a JS payload");
    assert.match(refused.stderr, /mode|js|aot/u);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
