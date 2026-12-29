#!/usr/bin/env node
/**
 * release.ts — the deterministic release pipeline (feature 40, issue #180).
 *
 * Consumes the accumulated `.changeset/*.md` intent files (changesets FILE
 * FORMAT, not the tool — see scripts/lint-changeset.ts) and computes one
 * release plan:
 *
 *   stable  — the unified version train: ALL packages carry the train version
 *             (SPEC AC-03 / D-40-2), companion CHANGELOG rows are written, each
 *             package's own pi.changelogPath section is written beside them
 *             (issue #694), and the `vX.Y.Z` git tag + `stable` branch push are
 *             planned at the release commit (#156: downstream tools pin a
 *             stable ref). The
 *             npm dist-tag stable publishes under stays `latest` — npm's
 *             vocabulary, not a channel of this pipeline.
 *   canary  — a prerelease of the NEXT train: the base is the version the
 *             stable plan computes from the same changesets (last stable + the
 *             highest bump), never below the base of a canary already cut, so
 *             `@canary` never hands a consumer a tree older than `latest`.
 *             Shape: `<base>-canary.<yyyymmdd>.<n>`
 *             (Bun-style, D-40-3), deterministic at the same state (AC-12);
 *             the cut is a FULL train — every workspace package receives the
 *             same canary version, so the canary dist-tags and the in-cut
 *             package pins never diverge (owner decision 2026-12-02,
 *             superseding feature 40's AC-08 package filter: with the unified
 *             train D-40-14 a partial canary is an inconsistency, not a
 *             saving); never moves `latest` (PE-003) and never consumes the
 *             changesets. A cut with no intent (no changesets and no forced
 *             version) publishes nothing.
 *
 * Promotion: the stable suggestion is max(changeset-derived version, the
 * base of the highest canary already cut). Once a canary named the next
 * train (e.g. 5.0.0-canary.*), the stable cut lands on that base — a pure
 * promotion when no changesets are pending, the canary plus the newly
 * accumulated changes otherwise — and stable, `latest` and `canary` all
 * point at the same version until the next cut.
 *
 * The channel set is CLOSED (owner decision, post-#180 follow-up): stable +
 * canary, nothing else. The old manual promotion channels (alpha/beta/rc)
 * were removed, and the former `latest` channel name is retired — `--channel
 * latest` fails with a pointer to `stable`.
 *   --version OVERRIDE — force the version (marketing override, D-40-4): the
 *             stable train version, or the canary base (`X.Y.Z` → the
 *             `X.Y.Z-canary.<date>.<n>` prerelease). The cut is marked
 *             "Version forced by operator: X.Y.Z" — this script prints it on
 *             the plan and the workflow prepends it to the release body
 *             (AC-10) — and the version must not collide with an existing tag.
 *   --base X.Y.Z — pin the base literally (no changeset bump). The tests and
 *             an operator reconstructing a past cut use it; normal cuts omit
 *             it and let the plan compute the next train.
 *
 * Modes: `plan` (default, read-only — `--dry-run` is an accepted alias),
 * `apply` (writes package.json versions + CHANGELOG companion rows + each
 * declared package changelog section for the
 * stable channel, stamps every skill's SKILL.md frontmatter with the
 * train version (D-40-14), then deletes the consumed `.changeset/*.md` files
 * so the next cut carries only new intent), `publish-plan` (read-only TSV for
 * the channel publish job) and `publish-stage` (the same TSV plus the temp
 * channel versions and pins written for publishing — restored by the job;
 * never committed). git/npm/gh
 * commands are always PRINTED, never executed — an operator or workflow runs
 * them, and no changeset body ever rides a command line: bodies are third-party
 * data, and a body is never interpolated into a command.
 *
 * The release BODY is not this script's job (owner decision 2026-12-02, after
 * runs 46745895533 and 46754848784). GitHub generates it from the merged pulls
 * (`gh release create --generate-notes`); the renderer that used to own it cost
 * a second plan resolution after the train had been applied, and a cut died on
 * a version it had already released. The changeset intent still rides the
 * release pull request, which the cut job fills from `.changeset/*.md` before
 * apply consumes them.
 *
 * Dependency-free (node: builtins only — the node-compat rule, AC-01).
 *
 * Usage:
 *   node scripts/release.ts [plan|apply] [--channel stable|canary]
 *        [--version X.Y.Z] [--base X.Y.Z] [--date YYYY-MM-DD] [--summary "..."]
 *        [--root DIR]
 *   node scripts/release.ts publish-plan|publish-stage --channel canary --date YYYY-MM-DD
 *
 * Exit codes: 0 = plan produced / applied, 1 = failure, 2 = usage error.
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { reboundContentHashes } from "../packages/pi-agentic-workflow/scripts/projection.ts";
import { splitSections } from "../packages/agentic-workflow/src/runner/unit-doc-phases.ts";
import { parseChangeset } from "./lint-changeset.ts";
import type { ChangesetEntry } from "./lint-changeset.ts";
import { PLATFORM_PACKAGES } from "./release-binary.ts";

const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// The channel set is closed: the stable train and canary. `latest` is npm's
// dist-tag for the stable train, never a channel name here.
const CHANNELS = ["stable", "canary"];
const LEVELS = ["patch", "minor", "major"];

type Channel = "stable" | "canary";
type Mode = "plan" | "apply" | "publish-plan" | "publish-stage";

interface Args {
  mode: Mode;
  channel: Channel;
  version: string | null;
  base: string | null;
  date: string | null;
  summary: string | null;
  root: string;
  dryRun?: boolean;
  help?: boolean;
}

interface PackageRow {
  name: string;
  dirName: string;
  version: string;
  path: string;
}

interface ChangesetRow {
  file: string;
  entries: ChangesetEntry[];
  body: string[];
}

interface ReleasePlan {
  forced: boolean;
  gitRepo: boolean;
  canaryFloor: string | null;
  base: string;
  baseNote: string;
  level: string | null;
  version: string;
  canaryBase: string | null;
}

interface CompanionRow {
  name: string;
  dirName: string;
  version: string;
  date: string;
  level: string;
  summary: string;
}

interface ChangelogWrite {
  version: string;
  date: string;
  summary: string;
}

function usage() {
  return [
    "usage: bun scripts/release.ts [plan|apply] [--channel stable|canary]",
    "                     [--version X.Y.Z] [--base X.Y.Z] [--date YYYY-MM-DD]",
    "                     [--summary \"...\"] [--root DIR]",
    "       node scripts/release.ts publish-plan|publish-stage --channel canary --date YYYY-MM-DD",
    "",
    "Deterministic release pipeline for the unified version train (issue #180).",
    "Every package carries the same train version on every channel — the canary cut is a full train (owner decision 2026-12-02).",
    "`plan` (default) is read-only; `apply` writes package versions + CHANGELOG",
    "companion rows for the stable channel and consumes the applied changesets.",
    "`publish-stage` writes the temp canary versions + pins for the publish job",
    "(restored after publishing, never committed).",
    "--version forces the stable train version, or the canary base; --base pins",
    "the base literally. The stable suggestion promotes the highest canary base",
    "when it sits above the changeset bump. git/npm/gh commands are printed,",
    "never executed; the release body is GitHub's, generated from the merged",
    "pulls (`gh release create --generate-notes`).",
  ].join("\n");
}

function parseArgs(argv: string[]): Args {
  const args: Args = { mode: "plan", channel: "stable", version: null, base: null, date: null, summary: null, root: DEFAULT_ROOT };
  for (let i = 0; i < argv.length; i++) {
    const a: string = argv[i];
    if (a === "plan" || a === "apply" || a === "publish-plan" || a === "publish-stage") args.mode = a as Mode;
    else if (a === "--channel") args.channel = argv[++i] as Channel;
    else if (a === "--version") args.version = argv[++i];
    else if (a === "--base") args.base = argv[++i];
    else if (a === "--date") args.date = argv[++i];
    else if (a === "--summary") args.summary = argv[++i];
    else if (a === "--dry-run") args.dryRun = true;
    else if (a === "--root") args.root = path.resolve(argv[++i]);
    else if (a === "--help" || a === "-h") args.help = true;
    else throw new Error(`unknown argument: ${a}`);
  }
  return args;
}

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

/**
 * A changeset body (or an operator --summary) is third-party data that lands
 * inside a markdown table cell — a raw pipe would break out of the cell and
 * shift every column after it. Markdown-escape it; never trust it as markup.
 */
function escapeCell(text: unknown): string {
  return String(text).replaceAll("|", "\\|");
}

// --- semver helpers ---------------------------------------------------------

const SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)$/;

function bumpVersion(version: string, level: string): string {
  const m = SEMVER_RE.exec(version);
  if (!m) fail(`base must be a stable X.Y.Z version, got: ${version}`);
  let [major, minor, patch] = m.slice(1).map(Number);
  if (level === "major") { major += 1; minor = 0; patch = 0; }
  else if (level === "minor") { minor += 1; patch = 0; }
  else patch += 1;
  return `${major}.${minor}.${patch}`;
}

/** Numeric stable-version comparator: > 0 when a is newer than b. */
function compareStable(a: string, b: string): number {
  const [a1, a2, a3] = a.split(".").map(Number);
  const [b1, b2, b3] = b.split(".").map(Number);
  return a1 - b1 || a2 - b2 || a3 - b3;
}

// --- repo state -------------------------------------------------------------

function git(root: string, args: string[]): string | null {
  const r = spawnSync("git", ["-C", root, ...args], { encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : null;
}

function isGitRepo(root: string): boolean {
  return git(root, ["rev-parse", "--is-inside-work-tree"]) === "true";
}

function stableTags(root: string): string[] {
  const out = git(root, ["tag", "-l", "v*"]) ?? "";
  return out.split("\n").filter((t) => SEMVER_RE.test(t.slice(1)));
}

function channelTagCounter(root: string, base: string, stamp: string, channel: string): number {
  const out = git(root, ["tag", "-l", `v${base}-${channel}.${stamp}.*`]) ?? "";
  const counters = out
    .split("\n")
    .filter(Boolean)
    .map((t) => Number(t.split(".").pop()))
    .filter(Number.isFinite);
  return counters.length > 0 ? Math.max(...counters) : 0;
}

/** The runner contract's pin file and the only pattern that rewrites it. */
const RUNNER_PIN_FILE = "skills/runner-contract/references/RUNNER.md";
/** `@gtrabanco/agentic-workflow@<version>` — the scoped name, never the schema sibling. */
const RUNNER_PIN_RE = /(@gtrabanco\/agentic-workflow@)[0-9A-Za-z][0-9A-Za-z.\-]*/u;

/**
 * Skills carry the train version (D-40-14): every `skills/<name>/SKILL.md`
 * frontmatter is stamped with it at apply time — by code, from the
 * accumulated changesets, never by a per-skill prose bump. A skill without
 * a `version:` line gains one right after the opening fence. Returns the
 * number of files stamped.
 */
function stampSkillVersions(root: string, version: string): number {
  const dir = path.join(root, "skills");
  if (!fs.existsSync(dir)) return 0;
  let stamped = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const skillPath = path.join(dir, entry.name, "SKILL.md");
    if (!fs.existsSync(skillPath)) continue;
    const content = fs.readFileSync(skillPath, "utf8");
    const updated = /^version: \d+\.\d+\.\d+$/m.test(content)
      ? content.replace(/^version: \d+\.\d+\.\d+$/m, `version: ${version}`)
      : content.replace(/^---\n/, `---\nversion: ${version}\n`);
    if (updated !== content) {
      fs.writeFileSync(skillPath, updated);
      stamped += 1;
    }
  }
  return stamped;
}

/**
 * The unit-doc templates carry a `doc-provenance@1` stamp whose forensic half
 * names the train version (issue #462). Stamped by code at apply time for the
 * same reason skill frontmatter is: a version literal maintained by hand is the
 * defect the stamp exists to remove.
 *
 * Only the two forensic lines move. `format` and `grammars` are the content
 * axes — a re-cut owns them, never a release. A template without a stamp, or a
 * tree without the templates (every target project), is a clean zero; the
 * repository's own parity gate refuses a missing template stamp.
 */
function stampTemplateProvenance(root: string, version: string): number {
  const templates = [
    "docs/features/_TEMPLATE/SPEC.md",
    "docs/fix/_TEMPLATE/SPEC.md",
    "template/docs/features/_TEMPLATE/SPEC.md",
    "template/docs/fix/_TEMPLATE/SPEC.md",
  ];
  let stamped = 0;
  for (const relative of templates) {
    const file = path.join(root, relative);
    if (!fs.existsSync(file)) continue;
    const before = fs.readFileSync(file, "utf8");
    if (!before.includes("doc-provenance@1")) continue;
    const after = before
      .replace(/^written_by: agentic-workflow@\d+\.\d+\.\d+$/mu, `written_by: agentic-workflow@${version}`)
      .replace(
        /^schema: @gtrabanco\/agentic-workflow-schema@\d+\.\d+\.\d+$/mu,
        `schema: @gtrabanco/agentic-workflow-schema@${version}`,
      );
    if (after !== before) {
      fs.writeFileSync(file, after);
      stamped += 1;
    }
  }
  return stamped;
}

/** The runner pin (feature 91, issue #352): `skills/runner-contract/references/RUNNER.md`
 * carries the repository's ONLY runner version literal. Stamping it here is what
 * makes a release a one-line diff instead of a sweep across every skill that
 * cites a command, and `tests/normative-drift.test.mjs` recomputes the pin
 * against the crate's own manifest so a missed stamp fails the gate instead of
 * shipping a mismatched pair.
 *
 * Returns 1 when the file was rewritten, 0 when it already carried the version
 * (so a re-run is a no-op), and 0 when the repository has no such file.
 */
function stampRunnerPin(root: string, version: string): number {
  const file = path.join(root, RUNNER_PIN_FILE);
  if (!fs.existsSync(file)) return 0;
  const before = fs.readFileSync(file, "utf8");
  const after = before.replace(RUNNER_PIN_RE, `$1${version}`);
  if (after === before) return 0;
  fs.writeFileSync(file, after);
  return 1;
}

/** The committed manifest whose digests bind the bytes the projection removes
 *  (`packages/pi-agentic-workflow/scripts/projection.ts` enforces them at
 *  bundle time, fail-closed). */
const PROJECTION_MANIFEST_FILE = "packages/pi-agentic-workflow/projection-manifest.json";

/**
 * The stamp just rewrote bytes a projection rule hash-binds (issue #723): the
 * runner pin lives inside the pointerized invocation section, so every stamp —
 * the stable train's committed one, the canary's staged one — moves the exact
 * span the bundle's rule binds by digest. The binding is re-derived from the
 * projection engine itself (the same digests its hash-mismatch refusal prints,
 * never a hand-computed value) and the manifest is rewritten beside the pin it
 * tracks. A rule whose section the stamped bytes can no longer locate raises:
 * that stays a human re-verify, exactly as the bundle's refusal says.
 *
 * Returns the number of digests that actually moved (0 rewrites nothing).
 */
function rebindProjectionManifest(root: string): number {
  const manifestPath = path.join(root, PROJECTION_MANIFEST_FILE);
  if (!fs.existsSync(manifestPath)) return 0;
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const next = { ...manifest, rules: (manifest.rules as { id: string; source: string; contentHash: string }[]).map((rule) => ({ ...rule })) };
  const groups = new Map<string, { id: string; source: string; contentHash: string; [key: string]: unknown }[]>();
  for (const rule of next.rules) {
    if (!groups.has(rule.source)) groups.set(rule.source, []);
    groups.get(rule.source)!.push(rule);
  }
  let rebound = 0;
  for (const [source, rules] of groups) {
    const sourcePath = path.join(root, source);
    if (!fs.existsSync(sourcePath)) {
      throw new Error(`projection rebind: rule "${rules[0].id}" names a missing source: ${source}`);
    }
    for (const settled of reboundContentHashes(fs.readFileSync(sourcePath, "utf8"), rules as never, source)) {
      const bound = next.rules.find((rule: { id: string }) => rule.id === settled.id);
      if (bound!.contentHash !== settled.contentHash) {
        bound!.contentHash = settled.contentHash;
        rebound += 1;
      }
    }
  }
  if (rebound > 0) {
    fs.writeFileSync(manifestPath, `${JSON.stringify(next, null, 2)}\n`);
  }
  return rebound;
}

/** The docs site's version manifest: the stable tag, the canary ref and the
 *  archive tags (owner: `apps/site/README.md` § Versions).
 *
 *  A stable cut rotates it as part of the release train: `stable` moves to the
 *  tag being cut and the previous stable becomes an archive entry. Doing it
 *  here — inside the release commit the cut's pull request carries — means the
 *  tag pushed at the end of the cut is self-consistent: `site-deploy` checks
 *  that tag out and builds a site whose manifest already names it as stable,
 *  with no hand edit and no second commit. The canary cut never rotates (a
 *  prerelease is not a stable announcement). A repo that ships no docs site is
 *  a clean zero; a re-run that finds the manifest already aligned writes
 *  nothing (idempotent, like every other stamp step).
 *
 *  Returns "rotated" when the manifest changed, "aligned" when it already
 *  named the cut version with the previous stable archived, and "absent" when
 *  the repo has no site manifest.
 */
const SITE_VERSIONS_FILE = path.join("apps", "site", "versions.json");

function rotateSiteVersions(root: string, version: string): "rotated" | "aligned" | "absent" {
  const siteVersionsPath = path.join(root, SITE_VERSIONS_FILE);
  if (!fs.existsSync(siteVersionsPath)) return "absent";
  const manifest = JSON.parse(fs.readFileSync(siteVersionsPath, "utf8")) as { stable?: unknown; canary?: unknown; archive?: unknown };
  if (typeof manifest.stable !== "string" || !Array.isArray(manifest.archive)) {
    throw new Error(`${SITE_VERSIONS_FILE} must declare a string "stable" and an "archive" array — refusing to rotate a shape this release does not recognize`);
  }
  const tag = `v${version}`;
  const previous = manifest.stable;
  if (previous === tag) return "aligned"; // re-dispatch after a partial failure: already aligned
  const archive = manifest.archive
    .map((entry) => (typeof entry === "string" ? entry : null))
    .filter((entry): entry is string => entry !== null && entry !== tag);
  if (previous !== "" && !archive.includes(previous)) archive.push(previous);
  const next = { ...manifest, stable: tag, archive };
  fs.writeFileSync(siteVersionsPath, `${JSON.stringify(next, null, 2)}\n`);
  return "rotated";
}

/** Highest stable v-tag, or null when the repo has none / is not a repo. */
function lastStableTag(root: string): string | null {
  const tags = stableTags(root);
  if (tags.length === 0) return null;
  tags.sort((a, b) => compareStable(b, a));
  return tags[0].slice(1);
}

/**
 * The highest canary BASE recorded in the channel tags (v<X.Y.Z>-canary.*),
 * or null. A canary cut never tags a stable version and never consumes the
 * changesets, so these tags are the only durable record that the next train
 * was already named — the stable suggestion must never land below it, and a
 * later canary stays on that base (a prerelease of an older train would sort
 * BELOW what `@canary` already handed out).
 */
function lastCanaryBase(root: string): string | null {
  const out = git(root, ["tag", "-l", "v*-canary.*"]) ?? "";
  const bases = out
    .split("\n")
    .map((t) => /^v(\d+\.\d+\.\d+)-canary\./.exec(t)?.[1])
    .filter((value): value is string => Boolean(value));
  return bases.length > 0 ? bases.sort(compareStable).at(-1) as string : null;
}

function readPackages(root: string): PackageRow[] {
  const dir = path.join(root, "packages");
  if (!fs.existsSync(dir)) fail(`no packages/ directory under ${root}`);
  const packages: PackageRow[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const pkgPath = path.join(dir, entry.name, "package.json");
    if (!fs.existsSync(pkgPath)) continue;
    const json = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
    // A private workspace package is internal (embedded into its hosts): it
    // carries no publish surface, so it is never bumped, planned or published.
    if (json.private === true) continue;
    packages.push({ name: json.name, dirName: entry.name, version: json.version, path: pkgPath });
  }
  const platformOrder = new Map(PLATFORM_PACKAGES.map((pkg, index) => [pkg.name, index]));
  packages.sort((left, right) => {
    const leftRank = platformOrder.get(left.name);
    const rightRank = platformOrder.get(right.name);
    if (leftRank !== undefined && rightRank !== undefined) return leftRank - rightRank;
    if (leftRank !== undefined) return -1;
    if (rightRank !== undefined) return 1;
    return left.dirName.localeCompare(right.dirName);
  });
  return packages;
}

/**
 * The unified train's whole promise — one version across every workspace
 * package at a publish — only holds for references the train can rewrite: its
 * exact X.Y.Z local pins. A range on a local package escapes the rebind and
 * resolves whatever the registry holds (the 5.0.3 canary incident: a
 * peerDependency `@gtrabanco/pi-core: ">=5.0.3"` survived the canary stage and
 * pulled the stale stable 5.0.3, whose pins named crates never published).
 * Every reference to a workspace package (private ones included) in any
 * dependency section must therefore be an exact version; anything else stops
 * the cut at every mode.
 */
function assertLocalSpecsExact(root: string): void {
  const dir = path.join(root, "packages");
  if (!fs.existsSync(dir)) return;
  const localNames = new Set<string>();
  const manifests = new Map<string, Record<string, unknown>>();
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const pkgPath = path.join(dir, entry.name, "package.json");
    if (!fs.existsSync(pkgPath)) continue;
    const json = JSON.parse(fs.readFileSync(pkgPath, "utf8")) as Record<string, unknown>;
    if (typeof json.name !== "string") continue;
    localNames.add(json.name);
    manifests.set(json.name, json);
  }
  for (const [name, json] of manifests) {
    for (const section of ["dependencies", "optionalDependencies", "peerDependencies", "devDependencies"]) {
      const deps = json[section];
      if (deps === null || typeof deps !== "object") continue;
      for (const [dep, spec] of Object.entries(deps as Record<string, unknown>)) {
        if (!localNames.has(dep)) continue;
        // An exact pin, stable or prerelease (a staged channel tree carries the
        // train's exact prerelease). Anything else (^, ~, >=, *, latest) is a range.
        if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(String(spec).trim())) {
          fail(
            `local-package reference must be an exact version: ${name} ${section}.${dep} = "${spec}" — ` +
              `the unified train rewrites exact local pins only; a range on a local package escapes the train ` +
              `and resolves a stale registry version. Pin it exactly (e.g. "5.0.3").`,
          );
        }
      }
    }
  }
}

function readChangesets(root: string): ChangesetRow[] {
  const dir = path.join(root, ".changeset");
  if (!fs.existsSync(dir)) return [];
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md") && f !== "README.md")
    .sort();
  const parsed: ChangesetRow[] = [];
  for (const file of files) {
    const content = fs.readFileSync(path.join(dir, file), "utf8");
    const result = parseChangeset(content);
    if (!result.ok) fail(`malformed changeset ${file}: ${result.error}`);
    parsed.push({ file, entries: result.entries, body: result.body });
  }
  return parsed;
}

function highestLevel(changesets: ChangesetRow[]): string | null {
  const seen = new Set(changesets.flatMap((c) => c.entries.map((e) => e.level)));
  for (const level of [...LEVELS].reverse()) if (seen.has(level)) return level;
  return null;
}

/**
 * The version this cut ships, resolved once for every mode that needs it: the
 * plan prints it, a release-notes render names it, apply writes it. Same
 * inputs (tree + args + date) always give the same answer, so a canary body
 * rendered before the cut names the exact tag that cut will push.
 */
function resolveReleasePlan({ root, args, packages, changesets }: { root: string; args: Args; packages: PackageRow[]; changesets: ChangesetRow[] }): ReleasePlan {
  const forced = args.version !== null;
  const gitRepo = isGitRepo(root);
  const canaryFloor = gitRepo ? lastCanaryBase(root) : null;

  // Resolve the base: the last stable v-tag, else the highest package version
  // (the first release — deterministic and printed, never guessed in silence).
  // A forced latest release needs no base to compute from — the operator named
  // the exact version (D-40-4); the base is then display-only.
  let base = args.base ?? lastStableTag(root);
  let baseNote = "";
  // The train never cuts below what is already published: a stale v-tag (or
  // its absence) must not downgrade the train below a package version npm
  // would refuse to walk back.
  const pkgVersions = packages.map((p) => p.version).filter((v) => SEMVER_RE.test(v));
  const newer = (a: string, b: string): number => compareStable(b, a);
  const highestPkg = [...pkgVersions].sort(newer)[0];
  if (!args.base && highestPkg && (!base || newer(base, highestPkg) > 0)) {
    base = highestPkg;
    baseNote = baseNote || (stableTags(root).length === 0
      ? " (highest package version — no stable v-tag)"
      : " (highest package version — above the stale v-tag)" );
  } else if (!base) {
    if (pkgVersions.length > 0) {
      base = highestPkg;
      baseNote = " (highest package version — no stable v-tag)";
    }
  }
  if (!base && forced && args.channel === "stable") base = args.version;
  if (!base) fail("no --base given and neither a stable v* tag nor a package version provides one");
  if (!SEMVER_RE.test(base)) fail(`base must be a stable X.Y.Z version, got: ${base}`);

  let version: string | null = null;
  const level = highestLevel(changesets);
  // A canary is a prerelease of the NEXT train, not of the last stable: a
  // prerelease built on the published stable sorts BELOW it, so `@canary`
  // would hand a consumer an older tree than `latest`. The default base is the
  // next train this plan computes — the changeset bump, raised to the base of
  // any canary already cut (the operator flow: force 5.0.0 as the canary base
  // and every later canary stays 5.0.0-canary.<date>.<n>). `--version` forces
  // that base (D-40-4) and `--base` pins it literally (the AC-07 replay path).
  const derivedStable = level ? bumpVersion(base, level) : null;
  const nextTrain = ([derivedStable, canaryFloor] as (string | null)[]).filter((value): value is string => value !== null).sort(compareStable).at(-1) ?? base;
  const canaryBase = args.channel === "canary"
    ? args.version ?? (args.base !== null ? base : nextTrain)
    : null;
  if (args.channel === "stable") {
    if (forced) {
      version = args.version;
    } else {
      // Promotion: a canary base above the changeset-derived version IS the
      // stable suggestion — the canary was already handed out under that
      // version and the stable cut moves stable, `latest` and `canary` onto
      // it, with the pending changesets folded in (or none — a pure
      // promotion). Without a canary the intent is the changesets, as before.
      const promoted = canaryFloor !== null && (derivedStable === null || compareStable(canaryFloor, derivedStable) > 0);
      if (derivedStable === null && !promoted) {
        fail(`no changeset intent in ${path.join(root, ".changeset")}, no canary to promote and no --version override — no release intent`);
      }
      version = promoted ? canaryFloor : derivedStable;
    }
    if (gitRepo && stableTags(root).includes(`v${version}`)) {
      fail(!forced && canaryFloor !== null && version === canaryFloor
        ? `the canary base ${canaryFloor} is already the stable tag v${canaryFloor} — nothing left to promote; add changesets or pass --version`
        : `version ${version} collides with the existing tag v${version} — versions are immutable`);
    }
  }

  return { forced, gitRepo, canaryFloor, base, baseNote, level, version: version as string, canaryBase };
}

/** `<base>-canary.<stamp>.<n>` — the channel version, from the tag counter. */
function canaryVersion(root: string, canaryBase: string, stamp: string, channel: string, gitRepo: boolean): string {
  const n = gitRepo ? channelTagCounter(root, canaryBase, stamp, channel) + 1 : 1;
  return `${canaryBase}-canary.${stamp}.${n}`;
}

function parseCanaryTag(tag: string): { base: string; stamp: string; n: number } | null {
  const m = /^v(\d+\.\d+\.\d+)-canary\.(\d{8})\.(\d+)$/.exec(tag);
  return m ? { base: m[1], stamp: m[2], n: Number(m[3]) } : null;
}

/** Every canary tag reachable from HEAD, newest first — the cut history. */
function canaryTags(root: string): { tag: string; parsed: { base: string; stamp: string; n: number } }[] {
  const out = git(root, ["tag", "-l", "--merged", "HEAD", "v*-canary.*"]) ?? "";
  return out
    .split("\n")
    .filter(Boolean)
    .map((tag) => ({ tag, parsed: parseCanaryTag(tag) as { base: string; stamp: string; n: number } }))
    .filter((entry) => entry.parsed !== null)
    .sort((a, b) =>
      compareStable(b.parsed!.base, a.parsed!.base) ||
      b.parsed!.stamp.localeCompare(a.parsed!.stamp) ||
      b.parsed!.n - a.parsed!.n);
}

// --- apply (stable channel) -------------------------------------------------

function setPackageVersion(pkgPath: string, version: string): void {
  const json = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
  json.version = version;
  fs.writeFileSync(pkgPath, JSON.stringify(json, null, 2) + "\n");
}

/**
 * Dependency closure (owner-directed, feature 40 follow-up): every exact
 * pin a package holds on ANOTHER local package must equal the train version —
 * the parity gate's --pins half fails a pin whose target has published a
 * newer version, and npm refuses to walk a version back. Non-exact ranges
 * (peer/^/~) and foreign packages are never touched.
 */
function rewriteLocalPins(root: string, packages: PackageRow[], version: string): { pkg: string; changed: boolean }[] {
  const local = new Map(packages.map((p) => [p.name, p]));
  const rewrites: { pkg: string; changed: boolean }[] = [];
  for (const pkg of packages) {
    const json = JSON.parse(fs.readFileSync(pkg.path, "utf8"));
    let changed = false;
    for (const field of ["dependencies", "optionalDependencies"]) {
      const deps = json[field];
      if (deps === undefined || deps === null || typeof deps !== "object") continue;
      for (const [dep, spec] of Object.entries(deps)) {
        if (!local.has(dep) || !SEMVER_RE.test(String(spec)) || spec === version) continue;
        deps[dep] = version;
        changed = true;
        console.log(`pin: ${pkg.name} ${dep} ${spec} → ${version}`);
      }
    }
    if (changed) fs.writeFileSync(pkg.path, JSON.stringify(json, null, 2) + "\n");
    rewrites.push({ pkg: pkg.name, changed });
  }
  return rewrites;
}

/**
 * Stage a channel cut in the worktree: the cut is a FULL train (owner decision
 * 2026-12-02), so every package in the set carries the prerelease version and
 * every exact pin a package holds on a local sibling rebinds with it — pinning
 * a sibling at a version no package published would be the defect. The state
 * is temporary: the publish job restores it with
 * `git checkout -- packages/<member>/package.json` after `npm publish`.
 */
function stageChannelVersions(root: string, packages: PackageRow[], declared: Set<string>, version: string): number {
  let staged = 0;
  for (const pkg of packages) {
    if (!declared.has(pkg.name)) continue;
    const json = JSON.parse(fs.readFileSync(pkg.path, "utf8"));
    json.version = version;
    for (const field of ["dependencies", "optionalDependencies"]) {
      const deps = json[field];
      if (deps === undefined || deps === null || typeof deps !== "object") continue;
      for (const [dep, spec] of Object.entries(deps)) {
        if (!declared.has(dep) || !SEMVER_RE.test(String(spec)) || spec === version) continue;
        deps[dep] = version;
      }
    }
    fs.writeFileSync(pkg.path, JSON.stringify(json, null, 2) + "\n");
    staged += 1;
  }
  return staged;
}

function insertCompanionRow(changelogPath: string, { name, dirName, version, date, level, summary }: CompanionRow): void {
  const changelog = fs.readFileSync(changelogPath, "utf8");
  const rowStart = companionRowStart(changelog, { name, dirName });
  const row = `| ${version} | ${date} | ${level} | ${escapeCell(summary)} |`;
  fs.writeFileSync(changelogPath, changelog.slice(0, rowStart) + row + "\n" + changelog.slice(rowStart));
}

/**
 * The header a package changelog is created with. The file is a projection of
 * the cut, not a hand-written page: Pi reads it to show an extension's "What's
 * New", and the section body is the same summary the root companion row carries.
 */
const PACKAGE_CHANGELOG_HEADER = [
  "# Changelog",
  "",
  "Release notes for this package, newest first. Written by `scripts/release.ts apply`",
  "at cut time — the same step that writes the repository's companion row — never by hand.",
  "The whole train's history, including the other packages, is in the repository's",
  "[`CHANGELOG.md`](../../CHANGELOG.md).",
  "",
  "",
].join("\n");

/**
 * The file `pi.changelogPath` names, or `null` for a package that declares none
 * (issue #694): the declaration IS the surface, so only a declaring package gets
 * a file written. Validated before any write — Pi resolves the path inside the
 * package root and refuses anything else, and an unpublished file reads as an
 * absent one, so a path that escapes is a release-stopping defect, not a warning.
 */
function packageChangelogTarget(pkg: PackageRow): string | null {
  let json;
  try {
    json = JSON.parse(fs.readFileSync(pkg.path, "utf8"));
  } catch (error) {
    return fail(`${pkg.name}: package.json is unreadable (${(error as Error).message})`);
  }
  const declared = json.pi?.changelogPath;
  if (declared === undefined) return null;
  if (typeof declared !== "string" || declared.trim() === "") {
    return fail(`${pkg.name}: pi.changelogPath must be a non-empty string, got ${JSON.stringify(declared)}`);
  }
  const dir = path.dirname(pkg.path);
  const target = path.resolve(dir, declared);
  const relative = path.relative(dir, target);
  if (relative === "" || relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    fail(`${pkg.name}: pi.changelogPath ${JSON.stringify(declared)} resolves outside the package — Pi refuses to read it and the tarball would not carry it`);
  }
  if (fs.existsSync(target) && !fs.statSync(target).isFile()) {
    fail(`${pkg.name}: pi.changelogPath ${JSON.stringify(declared)} is not a file`);
  }
  return target;
}

/**
 * The version a package-changelog section heading names (`## [1.2.3] - <date>`).
 * Read off the heading text `splitSections` already extracted, never off the raw
 * document: the shared reader owns the heading grammar, so this file keeps no
 * section reader of its own.
 */
const SECTION_SEMVER = /\[(\d+)\.(\d+)\.(\d+)\]/u;

function sectionVersion(heading: string): string | null {
  const match = SECTION_SEMVER.exec(heading);
  return match === null ? null : `${match[1]}.${match[2]}.${match[3]}`;
}

/**
 * Write one versioned section into a package's own changelog (newest first).
 * A re-run for the version already at the head REPLACES that section instead of
 * stacking a second one — one section per version, and a failed step resumed by
 * re-running `apply` must not leave two notes for one release.
 */
function writePackageChangelog(target: string, { version, date, summary }: ChangelogWrite): string {
  const section = `## [${version}] - ${date}\n\n${summary}\n`;
  if (!fs.existsSync(target)) {
    fs.writeFileSync(target, `${PACKAGE_CHANGELOG_HEADER}${section}`);
    return "created";
  }
  const text = fs.readFileSync(target, "utf8");
  const { preamble, sections } = splitSections(text);
  const headVersion = sections.length === 0 ? null : sectionVersion(sections[0].heading);
  if (headVersion === version) {
    const rest = sections.slice(1).map((entry) => entry.raw).join("");
    fs.writeFileSync(target, `${preamble}${section}${rest === "" ? "" : `\n${rest}`}`);
    return "replaced";
  }
  const body = sections.map((entry) => entry.raw).join("");
  fs.writeFileSync(target, `${preamble}${section}\n${body}`);
  return sections.length === 0 ? "appended" : "prepended";
}

/**
 * Locate the insert position for a package's companion row — the first line
 * under the package's own table grid (newest row first). Fails closed: a missing
 * anchor or a grid-less table must never be written into (an indexOf(-1)
 * once landed the row at offset 1, silently corrupting the file).
 *
 * The search is bounded to THIS table's block and the grid must be the line
 * directly under the header row. Reading `"|---|"` anywhere forward let a grid
 * belonging to a later table — or the `|---|` inside a row's prose — satisfy the
 * requirement, and the row landed in the wrong table.
 */
function companionRowStart(changelog: string, { name, dirName }: { name: string; dirName: string }): number {
  const anchor = `#### [\`${name}\`](packages/${dirName}/)`;
  const idx = changelog.indexOf(anchor);
  if (idx === -1) {
    fail(`CHANGELOG.md has no "Companion npm packages" table for ${name} (expected ${anchor})`);
  }
  const blockStart = changelog.indexOf("\n", idx) + 1;
  const rest = changelog.slice(blockStart);
  const blockEnd = rest.search(/^#{2,4} /m);
  const scoped = blockEnd === -1 ? rest : rest.slice(0, blockEnd);
  const lines = scoped.split("\n");
  const headerAt = lines.findIndex((line) => /^\|\s*Version\s*\|/.test(line));
  const grid = /^\|(?:\s*:?-{2,}:?\s*\|)+$/;
  if (headerAt === -1 || !grid.test(lines[headerAt + 1] ?? "")) {
    fail(
      `CHANGELOG.md companion table for ${name} has no "|---|" grid directly under its header row — repair the table before applying`,
    );
  }
  const through = lines.slice(0, headerAt + 2).join("\n").length + 1; // past the grid's newline
  return blockStart + through; // newest row first
}

// --- main ---------------------------------------------------------------------

function main(): void {
  let args: Args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (e) {
    console.error(`error: ${(e as Error).message}\n${usage()}`);
    process.exit(2);
  }
  if (args.help) {
    console.log(usage());
    process.exit(0);
  }
  if (!CHANNELS.includes(args.channel)) {
    fail(
      (args.channel as string) === "latest"
        ? "--channel must be one of stable, canary — `latest` was renamed `stable` (the npm dist-tag for stable remains latest)"
        : `--channel must be one of ${CHANNELS.join(", ")} — the channel set is closed`,
    );
  }
  if ((args.mode === "publish-plan" || args.mode === "publish-stage") && args.channel === "stable") {
    fail(`${args.mode} is for canary — channel stable cuts the train with apply`);
  }
  if (args.dryRun && args.mode !== "plan") {
    fail("--dry-run plans only — drop it to run apply");
  }
  if (args.version !== null && !SEMVER_RE.test(args.version)) {
    fail(`--version must be a stable X.Y.Z version, got: ${args.version}`);
  }
  const root = args.root;
  const date = args.date ?? new Date().toISOString().slice(0, 10);
  const stamp = date.replaceAll("-", "");
  const packages = readPackages(root);
  assertLocalSpecsExact(root);
  const changesets = readChangesets(root);

  const declared = new Set(changesets.flatMap((c) => c.entries.map((e) => e.pkg)));
  const plan = resolveReleasePlan({ root, args, packages, changesets });
  const { forced, gitRepo, canaryFloor, base, baseNote, level, canaryBase } = plan;
  const version = plan.version;

  const human = args.mode !== "publish-plan" && args.mode !== "publish-stage"; // machine modes print TSV only
  if (human) {
    const baseLine = args.channel === "canary"
      ? `${base}${baseNote} → canary base: ${canaryBase}`
      : `${base}${baseNote}`;
    console.log(`release plan — channel: ${args.channel}, mode: ${args.mode}, base: ${baseLine}, date: ${date}`);
  }
  if (human && forced) {
    console.log(args.channel === "stable"
      ? `Version forced by operator: ${version}`
      : `Canary base forced by operator: ${canaryBase}`);
  }
  if (human && args.channel === "stable" && !forced && canaryFloor !== null && version === canaryFloor) {
    console.log(`note: stable version ${version} is the canary base — this cut promotes the canary train (stable, latest and canary all point at it), with the pending changesets folded in`);
  }

  if (changesets.length > 0 && human) {
    console.log(`changesets (${changesets.length}):`);
    for (const c of changesets) {
      for (const e of c.entries) {
        console.log(`  ${c.file}: ${e.pkg}=${e.level} — ${c.body[0] ?? ""}`);
      }
    }
  }
  if (args.channel === "stable") {
    // The changelog row summary IS the release note: the accumulated changeset
    // bodies (first line each, file order), unless the operator names one.
    const SKILLS_CONTENT_PACKAGE = "@gtrabanco/pi-agentic-workflow"; // skills ship only inside the pi bundle (D-40-8/D-40-14)

    // Per-package attribution (D-40-16): the scoped key IS the routing key —
    // each package's companion row carries the changesets that declare it, a
    // skill-declaring changeset rides the skills-content package's row (named
    // from the entries, never from prose), and a train-bumped package with
    // nothing declared says so explicitly. --summary overrides every row.
    const summaryFor = (pkgName: string): string => {
      if (args.summary !== null) return args.summary;
      const parts = [];
      for (const c of changesets) {
        const declares = c.entries.some((e) => e.pkg === pkgName);
        const skillRide = pkgName === SKILLS_CONTENT_PACKAGE && c.entries.some((e) => e.kind === "skill");
        if (!declares && !skillRide) continue;
        const skills = c.entries.filter((e) => e.kind === "skill").map((e) => e.pkg);
        parts.push(c.body[0] + (skills.length && pkgName === SKILLS_CONTENT_PACKAGE ? ` (skills: ${skills.join(", ")})` : ""));
      }
      return parts.length > 0 ? parts.join(" · ") : `Unified train bump — no ${pkgName}-specific change declared`;
    };
    console.log(`train version: ${version} (highest bump: ${level ?? "n/a — forced"}); unified train: all packages carry it`);
    for (const pkg of packages) {
      console.log(`${pkg.name}: ${pkg.version} → ${version} (packages/${pkg.dirName}/)`);
    }
    if (args.mode === "apply") {
      // Pre-flight before ANY write: every package's companion table must
      // carry its anchor + grid, and every declared package changelog must
      // resolve inside its package — a failed apply leaves zero writes.
      const changelog = fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8");
      for (const pkg of packages) companionRowStart(changelog, { name: pkg.name, dirName: pkg.dirName });
      const packageChangelogs = packages.map((pkg) => ({ pkg, target: packageChangelogTarget(pkg) }));
      for (const [index, pkg] of packages.entries()) {
        const summary = summaryFor(pkg.name);
        setPackageVersion(pkg.path, version);
        insertCompanionRow(path.join(root, "CHANGELOG.md"), {
          name: pkg.name, dirName: pkg.dirName, version,
          date, level: level ?? "patch", summary,
        });
        const { target } = packageChangelogs[index];
        if (target !== null) writePackageChangelog(target, { version, date, summary });
      }
      const declaredChangelogs = packageChangelogs.filter((entry) => entry.target !== null).length;
      if (declaredChangelogs > 0) {
        console.log(`package changelogs: ${declaredChangelogs} section(s) written for the packages that declare pi.changelogPath`);
      }
      rewriteLocalPins(root, packages, version);
      const stamped = stampSkillVersions(root, version);
      console.log(`skills: ${stamped} SKILL.md frontmatter(s) stamped with the train version (D-40-14 — the skill version IS the ecosystem version)`);
      const stampedTemplates = stampTemplateProvenance(root, version);
      console.log(`templates: ${stampedTemplates} unit-doc provenance stamp(s) stamped with the train version`);
      const stampedRunner = stampRunnerPin(root, version);
      console.log(`runner: ${RUNNER_PIN_FILE} ${stampedRunner ? "stamped with the train version" : "already carried it (no diff)"}`);
      // Issue #723: the stamp (or its no-op) may land inside bytes a projection
      // rule hash-binds — re-derive the binding now, before the release commit.
      const reboundStable = rebindProjectionManifest(root);
      console.log(`projection: ${reboundStable > 0 ? `rebound ${reboundStable} contentHash(es) in ${PROJECTION_MANIFEST_FILE}` : "nothing to rebind"} — the stamp never leaves a rule bound to bytes it did not write (issue #723)`);
      // The docs site's version manifest rotates with the train: stable names
      // the tag being cut, the previous stable joins the archive. Part of the
      // release commit, so the tag pushed at the end of the cut builds a site
      // whose manifest already names it (site-deploy checks out the tag).
      const siteRotation = rotateSiteVersions(root, version);
      console.log(siteRotation === "absent"
        ? "docs site: no versions.json — no rotation"
        : siteRotation === "aligned"
          ? `docs site: versions.json already names v${version} as stable (no diff)`
          : `docs site: versions.json rotated — stable: v${version}, previous stable archived`);
      // Consume the intent that was just applied — the changesets-tool
      // behavior this format adopted. Without the deletion the files ride
      // into the next cut, whose bump level and notes then re-apply stale
      // intent. The release commit (git add -A in the cut job) records it.
      for (const c of changesets) fs.unlinkSync(path.join(root, ".changeset", c.file));
      console.log(`consumed: removed ${changesets.length} applied changeset file(s) from .changeset/`);
      console.log("note: exact pins moved with the train — run `bun install` at the repository root to refresh the workspace lock before committing");
      console.log(`applied: ${packages.length} package.json version(s) + ${packages.length} CHANGELOG companion row(s)`);
    }
    // Third-party bodies are DATA, never command text: a body is never
    // interpolated into a printed command, so pasting the plan can never
    // execute one and an agent reading it never sees a body inside an
    // instruction. GitHub generates the release body from the merged pulls,
    // so no body is printed here at all (owner decision 2026-12-02).
    if (forced) console.log(`Version forced by operator: ${version}`);
    console.log("commands (run at the release commit):");
    console.log(`  git tag v${version}`);
    console.log(`  git push origin v${version}`);
    console.log(`  git push origin HEAD:refs/heads/stable`);
    console.log(`  gh release create v${version} --title "v${version}" --generate-notes`);
  } else {
    // canary — the only prerelease channel: a prerelease of the base that
    // never touches the latest dist-tag and never consumes the changesets.
    // The cut is a FULL train (owner decision 2026-12-02, superseding feature
    // 40's AC-08 package filter): the unified train (D-40-14) means the
    // dist-tags must never diverge across the ecosystem, so every package
    // carries the same canary version and its pins rebind with it — the
    // changesets only decide the bump and ride the release notes. A cut with
    // no intent (no changesets and no forced version) is still a legitimate
    // no-op: it publishes nothing, tags nothing (run 46754848784).
    const hasIntent = forced || changesets.length > 0;
    const prerelease = canaryVersion(root, canaryBase as string, stamp, args.channel, gitRepo);
    const listed = hasIntent ? packages : [];
    // Machine-readable plan for the publish workflow's channel job: one TSV
    // line per declared package (name, dir, version, dist-tag).
    if (args.mode === "publish-plan" || args.mode === "publish-stage") {
      if (args.mode === "publish-stage") {
        const stagedTargets = new Set(listed.map((p) => p.name));
        const staged = stageChannelVersions(root, packages, stagedTargets, prerelease);
        // The runner pin is part of the staged tree for the same reason the
        // manifests are: the published canary must cite its own version. Both
        // are restored by the same checkout, so the committed pin stays stable.
        const stagedRunner = stampRunnerPin(root, prerelease);
        // The skill frontmatter is the third stamped family (D-40-14), and the
        // stable path has always written it — the canary path skipped it, so a
        // tag recorded the skills of the train before the one it published
        // (issue #710 S2). Same helper, same one-line transform: the field a
        // consumer reads must name the train that ships it.
        const stagedSkills = stampSkillVersions(root, prerelease);
        // #723 and same reason as the stamps above: the pin may live inside the
        // span a projection rule hash-binds, so the rebind rides the same
        // staging — and the same restore — as the version stamp itself.
        const rebound = rebindProjectionManifest(root);
        console.error(`staged: ${staged} package.json version(s) + ${stagedRunner} runner pin(s) + ${stagedSkills} skill frontmatter(s) + ${rebound} projection hash(es) rebound at ${prerelease} — the publish job restores them, nothing is committed`);
      }
      for (const pkg of listed) {
        console.log(`${pkg.name}\t${pkg.dirName}\t${prerelease}\t${args.channel}`);
      }
      process.exit(0);
    }
    console.log(`version: ${prerelease}`);
    for (const pkg of listed) {
      console.log(`${pkg.name}: ${pkg.version} → ${prerelease} (packages/${pkg.dirName}/)`);
    }
    console.log(`full train: ${listed.length} package(s) at the canary version${hasIntent ? "" : " — no intent (no changesets, no forced version), nothing is cut"}`);
    console.log("commands (the channel publish job's path):");
    console.log(`  node scripts/release.ts publish-stage --channel ${args.channel} --date ${date}`);
    for (const pkg of listed) {
      console.log(`  cd packages/${pkg.dirName} && npm publish --tag ${args.channel} --ignore-scripts --provenance`);
    }
    console.log(`  git checkout -- packages/*/package.json ${PROJECTION_MANIFEST_FILE} ${RUNNER_PIN_FILE} skills/*/SKILL.md`);
    console.log("note: canary never moves the latest dist-tag; --ignore-scripts is required because `publish-stage` writes the temp versions (the gate ran on the committed tree, and `prepublishOnly` would re-run it against the prerelease)");
  }

  if (args.mode === "plan") console.log("plan only — nothing written");
  process.exit(0);
}

// Run only as a program: the sibling suite drives the CLI, never imports it.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
