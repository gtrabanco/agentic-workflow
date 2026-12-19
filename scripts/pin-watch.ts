#!/usr/bin/env node
/**
 * pin-watch.ts — dependency-pin drift watch (feature 67 P3, AC2, issue #219
 * decision D1's addendum; obligation O3).
 *
 * The Pi package's `dependencies` are exact pins on purpose (AGENTS.md →
 * Packages: a fresh install must reproduce the lockfile byte-for-byte), and the
 * PR-time `--pins` half of `version-parity-gate.ts` already fails a pin whose
 * registry target has published a newer version. That gate only sees a PR.
 * This is the scheduled early warning in front of it: it looks at every package
 * under `packages/` — runtime AND development pins, because the compiler and the
 * typings are devDependencies and their majors are exactly what a weekly watch
 * is for — and when one has drifted it files **one issue** naming the package and
 * both versions, so the upgrade lands as a deliberate human `fix(deps)` PR and
 * never as a side effect. A pin whose target is a local package under
 * `packages/` is judged against that package's own version, read from the
 * manifest: the same rule and the same evaluator the PR gate applies, so the
 * watch cannot disagree with the gate — a pin ahead of it is drift, a pin
 * behind it is a notice (#489).
 *
 * A **partial** pin (`7`, `7.0`) names a range the committed lock resolves and
 * the registry moves inside, so the PR gate has nothing to compare: drift there
 * means the lock fell behind the newest release inside that range. A newer major
 * outside the range is a notice, never drift — taking a major is an owner
 * decision. Nightlies are never news.
 *
 * A **peer dependency** (issue #800) is the same shape one layer out: the Pi
 * peers enter through bun peer auto-install, so they never appear in the lock
 * pins above — which is exactly how `@earendil-works/pi-coding-agent@1.8.0`
 * landed with no filed issue. A peer declares a floor, never a version, so the
 * version that matters is the one the committed lock resolves: drift is that
 * resolution falling behind the newest release the floor admits, judged inside
 * the lock's own major (a major is an owner decision, the partial-pin rule). A
 * peer with no single floor (`*`, a compound range) is skipped with its reason,
 * never guessed — and a peer is never a manifest bump: its floor is a range the
 * host resolves.
 *
 * A second half (issue #321) watches `serena-agent` on PyPI — installed vs
 * published — and files the same kind of drift issue. `serena-agent` is a tool
 * installed on the operator's machine (`uv tool install serena-agent`), not a
 * manifest pin, so "drift" here means the machine's install is behind PyPI.
 * The installed version is read from the tool itself (`serena --version`,
 * then `uv tool list`, then `pip show`): the uv-tool venv `pip show` cannot
 * see is the install route this repo documents. A machine without it
 * contributes a skipped entry, never an error.
 *
 * What it deliberately does NOT do: it never bumps a pin on the schedule, and
 * it never edits a manifest outside an explicit `--file-pr` dispatch — the
 * upgrade cadence stays a human decision (PE-005), which is why the bump PR is
 * dispatched by hand and not wired to the cron.
 *
 * Two filing shapes, one core — both deliberate actions, never schedule work:
 *   --check        print the report; exit 1 on drift, 0 clean or degraded.
 *   --file-issues  as --check, then open (or reuse) the tracking issue per
 *                  drifted dependency. Exits 1 only when a NEW issue was
 *                  opened — a weekly job that re-files a known drift must stay
 *                  green, or the alert becomes the noise it was meant to avoid.
 *   --file-pr      as --check, then turn the drifted exact pins into ONE
 *                  commit on ONE branch and open ONE PR (`fix(deps): ...`) for
 *                  the operator to review and merge. A partial pin is noted,
 *                  never rewritten — its fix is the lock refresh, not a spec
 *                  edit — and a PyPI drift is noted too: an installed tool is
 *                  the installer's decision. The lockfile is refreshed with
 *                  `bun install --lockfile-only` (no lifecycle scripts run) and
 *                  rides the same commit; a failure there only warns, and the
 *                  PR opens without it. Exits 1 when the PR was opened — the
 *                  operator must look — and both filing flags refuse each
 *                  other. The SCHEDULE never runs this mode: a cron that edits
 *                  manifests would turn deliberate pins into side effects
 *                  (PE-005); `pr` exists only behind an explicit dispatch.
 *
 * Degraded, never failed, when the registry cannot be reached: a network blip
 * must not redden a scheduled run no commit caused (the same rule the PR-time
 * gate's `--pins` half follows).
 *
 * Exit codes: 0 = PASS (clean or degraded), 1 = drift actioned or pending, 2 =
 * usage/IO error. Node builtins only; `npm`, `gh`, `git` and `bun` are spawned
 * CLIs, and all are injectable for the offline suite.
 *
 * Usage:
 *   node scripts/pin-watch.ts [--check|--file-issues|--file-pr] [--json] [--repo <owner/name>]
 */

import { spawnSync } from "node:child_process";
import type { SpawnSyncReturns } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import {
  evaluatePins,
  localPackageVersions,
  newestMatching,
  packageDirs,
  semverGt,
  specKind,
} from "./version-parity-gate.ts";
import type { PinDegraded, PinNotice, PinSkip } from "./version-parity-gate.ts";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// The lock reader is the crate's (issue #553): the shipped dependency advisory
// pass reads a target project's lock with the same rule this watch uses.
import { lockFileFor, parseLock, resolvedVersion } from "../packages/agentic-workflow/src/dependency/lock.ts";
import type { ResolvedVersionInput } from "../packages/agentic-workflow/src/dependency/lock.ts";

export { lockFileFor, parseLock, resolvedVersion };
const REPO = "gtrabanco/agentic-workflow";

/** One package the watch inspects, read from its manifest. */
export interface WatchedPackage {
  name: string;
  dir: string;
  dependencies: Record<string, string>;
  peers: Record<string, string>;
}

/** One watched Python package. */
export interface WatchedPyPI {
  name: string;
  binary: string;
  expectedVersion: string | null;
}

/** One drift finding, from either the manifest half or the PyPI half. */
export interface DriftFinding {
  package?: string;
  dir?: string;
  dependency?: string;
  pin?: string;
  latest?: string;
  localVersion?: string;
  resolved?: string;
  kind?: string;
  registry?: string;
  name?: string;
  installed?: string;
  repoUrl?: string | null;
}

export interface DegradedEntry {
  package?: string;
  name?: string;
  message: string;
}

export interface SkippedEntry {
  package?: string;
  dir?: string;
  name?: string;
  message?: string;
  reason?: string;
}

export interface NoticeEntry {
  package?: string;
  name?: string;
  message: string;
}

/** The manifest half of the report. */
export interface DriftResult {
  ok: boolean;
  findings: DriftFinding[];
  degraded: DegradedEntry[];
  skipped: SkippedEntry[];
  notices: NoticeEntry[];
  checked: number;
}

/** The PyPI half of the report. */
export interface PyPIDriftResult {
  ok: boolean;
  findings: DriftFinding[];
  degraded: DegradedEntry[];
  skipped: SkippedEntry[];
  checked: number;
}

export interface CollectedReport {
  ok: boolean;
  findings: DriftFinding[];
  degraded: DegradedEntry[];
  skipped: SkippedEntry[];
  notices: NoticeEntry[];
  checked: number;
}

/** One bump a `--file-pr` dispatch applies: `dependency` moves from `from` to `to`. */
export interface Bump {
  package: string;
  dir: string;
  dependency: string;
  from: string;
  to: string;
}

export interface IssuePlan {
  title: string;
  body: string;
  name?: string;
  registry?: string;
  installed?: string;
  latest?: string;
  package?: string;
  dependency?: string;
  pin?: string;
}

export interface Issue {
  number: number;
  title: string;
}

export interface ParseArgsResult {
  error?: string;
  exit?: number;
  unknown?: string[];
  mode?: string;
  json?: boolean;
  repo?: string;
}

type Runner = (args: string[], options?: Record<string, unknown>) => SpawnSyncReturns<string>;
type SpawnFn = (command: string, args: string[], options?: Record<string, unknown>) => SpawnSyncReturns<string>;
type Probe = (bin: string, args: string[]) => string | null;

/**
 * The packages whose pins are watched: every package under `packages/`, derived
 * from the tree — the same census the PR gate takes, so a new package is watched
 * by existing. A package that declares no pin contributes nothing rather than
 * erroring.
 */
export function watchedPackages({ root = REPO_ROOT }: { root?: string } = {}): WatchedPackage[] {
  const packages: WatchedPackage[] = [];
  // Derived from the tree: a new package is watched by existing, and a package
  // the census forgets is exactly where a stale pin hides.
  for (const dir of packageDirs(root)) {
    const manifest = path.join(root, dir, "package.json");
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(fs.readFileSync(manifest, "utf8"));
    } catch {
      continue; // A package that is not there is not this script's problem to report.
    }
    // Runtime AND development pins: the compiler and the typings are
    // devDependencies, and their versions are exactly what a weekly watch is
    // for (a major that shows up outside a partial pin is news, not drift).
    // Peers are carried in their own cell, never merged into the pin set: they
    // are ranges the host resolves, so they are judged against the lock's
    // resolution (issue #800) rather than against a spec the watch could bump.
    packages.push({
      name: typeof parsed.name === "string" ? parsed.name : dir,
      dir,
      dependencies: {
        ...((parsed.dependencies ?? {}) as Record<string, string>),
        ...((parsed.optionalDependencies ?? {}) as Record<string, string>),
        ...((parsed.devDependencies ?? {}) as Record<string, string>),
      },
      peers: { ...((parsed.peerDependencies ?? {}) as Record<string, string>) },
    });
  }
  return packages;
}

/**
 * Python packages whose PyPI versions are watched. Each entry names the PyPI
 * package and the version expected on the operator's machine (read from the
 * installed version at check time). Drift is reported when PyPI has a newer
 * version.
 *
 * S5: extend pin-watch to check serena-agent on PyPI (installed vs latest).
 */
export function watchedPyPI(): WatchedPyPI[] {
  return [
    // `expectedVersion` is null: the installed version is read from the machine
    // at check time (see `installedVersion`), never pinned in this file.
    // `binary` is the PATH shim `uv tool install` exposes for the package —
    // the first source `installedVersion` asks.
    { name: "serena-agent", binary: "serena", expectedVersion: null },
  ];
}

/** The committed lock, parsed. `bun.lock` is JSONC (trailing commas). */


/** The newest of a version list, or null. */
function newestOf(versions: string[] | null | undefined): string | null {
  let best: string | null = null;
  for (const version of versions ?? []) if (best === null || semverGt(version, best)) best = version;
  return best;
}

/** Releases only: a nightly is not the news a weekly watch reports. */
const stableOnly = (versions: string[] | null | undefined): string[] => (versions ?? []).filter((v) => !String(v).includes("-"));

/** `a` at or above `b`. Versions are normalized `x.y.z`, so equality is enough. */
const semverGte = (a: string, b: string): boolean => a === b || semverGt(a, b);

/**
 * The single lower bound a peer spec declares, or null (issue #800).
 *
 * A peer is a range the host resolves, so the only version this watch can judge
 * is a floor: `>=1.1.0`, `^1.1.0`, `~1.1.0` and a bare `1.1.0` each name one.
 * `*`, `x`, `latest` and a compound range (`>=1 <2 || >=3`) name none — picking
 * the first comparator there would be exactly the silent pass this watch exists
 * to prevent, so the entry is skipped with its reason instead.
 */
export function peerFloor(spec: unknown): string | null {
  const value = String(spec ?? "").trim();
  if (value === "" || /^(?:\*|x|latest)$/iu.test(value)) return null;
  const match = /^(?:>=|\^|~|=)?\s*v?(\d+\.\d+\.\d+)$/u.exec(value);
  return match ? match[1] : null;
}

/**
 * Collect drift across every watched package.
 *
 * `fetchLatest(name)` returns the registry's latest version or throws (the CLI
 * wires it to `npm view`; the suite injects fakes, so no test touches the
 * network), and `fetchVersions(name)` returns every published version — the
 * input a partial pin needs. `localVersions` is the local sibling census the
 * CLI reads from the tree: a pin on a package that lives in this repository is
 * judged against that package's own version, the same rule the PR gate applies.
 *
 * An **exact** pin is decided by `evaluatePins` — the PR gate's own evaluator,
 * not a second implementation of the same rule. A **partial** pin (`7`, `7.0`)
 * is judged against the registry's newest release *inside the range it
 * accepts*, compared with the version the committed lock resolves — the spec
 * names a range, so "behind" means the lock has fallen out of date, not that a
 * new major exists. A newer major outside the range is a notice, never drift:
 * taking it is an owner decision. A spec that is not a pin at all is reported,
 * not skipped, so one cannot hide in a package with no manifest test.
 */
export function collectDrift({
  packages,
  fetchLatest,
  fetchVersions,
  localVersions = {},
  resolveVersion = resolvedVersion,
  root = REPO_ROOT,
}: {
  packages: WatchedPackage[] | null | undefined;
  fetchLatest: (name: string) => string;
  fetchVersions: (name: string) => string[];
  localVersions?: Record<string, string>;
  resolveVersion?: (input: ResolvedVersionInput) => string | null;
  root?: string;
}): DriftResult {
  const findings: DriftFinding[] = [];
  const degraded: DegradedEntry[] = [];
  const skipped: SkippedEntry[] = [];
  let checked = 0;

  const notices: NoticeEntry[] = [];

  for (const pkg of packages ?? []) {
    const exact: Record<string, string> = {};
    const partial: [string, string][] = [];
    for (const [name, spec] of Object.entries(pkg.dependencies ?? {})) {
      const kind = specKind(spec);
      if (kind === "exact") exact[name] = spec;
      else if (kind === "partial") partial.push([name, spec]);
      // A floating spec is not a pin: the evaluator reports it as skipped with
      // its reason, and the report prints every skipped entry as a notice.
    }

    const result = evaluatePins({
      packageName: pkg.name,
      dependencies: pkg.dependencies ?? {},
      fetchLatest,
      localVersions,
    });
    checked += Object.keys(exact).length;
    const partialNames = new Set(partial.map(([name]) => name));
    skipped.push(
      ...result.skipped
        .filter((entry) => !partialNames.has(entry.name))
        .map((entry) => ({ ...entry, package: pkg.name, dir: pkg.dir })),
    );
    degraded.push(...result.degraded.map((entry) => ({ ...entry, package: pkg.name })));
    // The evaluator's notices surface too: a local sibling's pin that is behind
    // is not drift (#489) but it is still something the owner should see.
    notices.push(...result.notices.map((entry) => ({ ...entry, package: pkg.name })));
    for (const violation of result.violations) {
      findings.push({
        package: pkg.name,
        dir: pkg.dir,
        dependency: violation.name,
        pin: violation.pin,
        latest: violation.latest,
        localVersion: violation.localVersion,
      });
    }

    for (const [name, spec] of partial) {
      let versions: string[];
      try {
        versions = fetchVersions(name);
      } catch (err) {
        degraded.push({ package: pkg.name, name, message: `registry unreachable for ${name}: ${String((err as Error)?.message ?? err).split("\n")[0]}` });
        continue;
      }
      checked += 1;
      const stable = stableOnly(versions);
      const newest = newestMatching(stable, spec);
      const resolved = resolveVersion({ root, dir: pkg.dir, dependency: name });
      if (newest === null) {
        degraded.push({ package: pkg.name, name, message: `the registry lists no ${name} release inside the partial pin "${spec}" — nothing to compare` });
        continue;
      }
      if (resolved === null) {
        notices.push({
          package: pkg.name,
          message: `${name}: partial pin "${spec}" but the lock carries no resolved version — the watch cannot tell whether the pin has moved (run bun install and commit the lock)`,
        });
        continue;
      }
      if (semverGt(newest, resolved)) {
        findings.push({ package: pkg.name, dir: pkg.dir, dependency: name, pin: spec, resolved, latest: newest, kind: "partial" });
      } else {
        notices.push({
          package: pkg.name,
          message: `${name}: partial pin "${spec}" is current (lock ${resolved}; newest in range ${newest})`,
        });
      }
      const newestOverall = newestOf(stable);
      if (newestOverall !== null && semverGt(newestOverall, newest)) {
        notices.push({
          package: pkg.name,
          message: `${name}: ${newestOverall} is published outside the partial pin "${spec}" — a major upgrade is an owner decision, not drift`,
        });
      }
    }

    for (const [name, spec] of Object.entries(pkg.peers ?? {})) {
      const floor = peerFloor(spec);
      if (floor === null) {
        skipped.push({
          package: pkg.name,
          dir: pkg.dir,
          name,
          reason: `peer \`${name}\` declares no floor (\`${spec}\`) — a compound or unbounded range leaves no single lower bound to judge`,
        });
        continue;
      }
      let versions: string[];
      try {
        versions = fetchVersions(name);
      } catch (err) {
        degraded.push({
          package: pkg.name,
          name,
          message: `registry unreachable for ${name}: ${String((err as Error)?.message ?? err).split("\n")[0]}`,
        });
        continue;
      }
      checked += 1;
      const stable = stableOnly(versions);
      // The `@gtrabanco/*` peer is a workspace sibling: its truth is the local
      // package's own version, the same rule the pins already apply (#489), so
      // a peer bun never resolved into the lock is still judged rather than
      // reported blind.
      const resolved = resolveVersion({ root, dir: pkg.dir, dependency: name }) ?? localVersions[name] ?? null;
      if (resolved === null) {
        notices.push({
          package: pkg.name,
          message: `${name}: peer floor "${spec}" but the lock carries no resolved version — the watch cannot tell whether the host has moved (run bun install and commit the lock)`,
        });
        continue;
      }
      const admitted = stable.filter((version) => semverGte(version, floor));
      const newestAdmitted = newestOf(admitted);
      const resolvedMajor = String(resolved).split(".")[0];
      const newestInMajor = newestOf(admitted.filter((version) => String(version).split(".")[0] === resolvedMajor));
      // A resolved version under its own declared floor is drift whatever the
      // registry holds; otherwise only a newer release inside the lock's major
      // counts, so a major bump stays an owner decision.
      if (!semverGte(resolved, floor)) {
        if (newestAdmitted !== null) {
          findings.push({ package: pkg.name, dir: pkg.dir, dependency: name, pin: spec, resolved, latest: newestAdmitted, kind: "peer" });
        }
        continue;
      }
      if (newestInMajor !== null && semverGt(newestInMajor, resolved)) {
        findings.push({ package: pkg.name, dir: pkg.dir, dependency: name, pin: spec, resolved, latest: newestInMajor, kind: "peer" });
      } else {
        notices.push({
          package: pkg.name,
          message: `${name}: peer floor "${spec}" is current (lock ${resolved}; newest in range ${newestInMajor ?? resolved})`,
        });
      }
      if (newestAdmitted !== null && (newestInMajor === null || semverGt(newestAdmitted, newestInMajor))) {
        notices.push({
          package: pkg.name,
          message: `${name}: ${newestAdmitted} is published outside the peer floor "${spec}" — a major upgrade is an owner decision, not drift`,
        });
      }
    }
  }

  return { ok: findings.length === 0, findings, degraded, skipped, notices, checked };
}

/** The stable token an issue title carries, so a later run recognises its own issue. */
export function driftMarker(packageName: string, dependency: string): string {
  return `${packageName}/${dependency}`;
}

/** The issue a PyPI finding would file. */
export function pypiIssueFor(finding: DriftFinding, { repo = REPO }: { repo?: string } = {}): IssuePlan {
  return {
    name: finding.name,
    registry: "pypi.org",
    installed: finding.installed,
    latest: finding.latest,
    title: `chore(deps): pin drift in ${finding.name} (PyPI)`,
    body: [
      `\`${finding.name}\` is at **${finding.installed}** on this machine,`,
      `but pypi.org published **${finding.latest}**.`,
      "",
      "Reported by the scheduled pin watch (`scripts/pin-watch.ts`; the PyPI half",
      "was added by issue #321). Upgrading should be a deliberate manual step",
      "never a side effect of other work.",
      "",
      "Resolve by running the appropriate installer (uv/pipx) and closing this issue.",
      `Repository: ${repo}`,
    ].join("\n"),
  };
}

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");

/** The issue a finding would file, naming the package and both versions. */
export function issueFor(finding: DriftFinding, { repo = REPO }: { repo?: string } = {}): IssuePlan {
  const marker = driftMarker(finding.package as string, finding.dependency as string);
  return {
    package: finding.package,
    dependency: finding.dependency,
    pin: finding.pin,
    latest: finding.latest,
    title: `chore(deps): pin drift in ${marker}`,
    body: [
      finding.kind === "partial"
        ? `\`${finding.package}\` pins \`${finding.dependency}\` with the deliberate partial pin **${finding.pin}**;`
        : finding.kind === "peer"
          ? `\`${finding.package}\` declares \`${finding.dependency}\` with the peer floor **${finding.pin}**;`
          : `\`${finding.package}\` pins \`${finding.dependency}\` at **${finding.pin}**,`,
      finding.kind === "partial"
        ? `the committed lock resolves **${finding.resolved}**, and the registry has **${finding.latest}** inside that range.`
        : finding.kind === "peer"
          ? `the committed lock resolves **${finding.resolved}**, and the registry has **${finding.latest}** admitted by that floor.`
          : finding.localVersion
          ? `but the local package in this repository carries **${finding.localVersion}**.`
          : `but the registry published **${finding.latest}**.`,
      "",
      "Reported by the scheduled pin watch (`scripts/pin-watch.ts`, feature 67",
      "AC2 / issue #219). The PR-time `version-parity-gate.ts --pins` half fails",
      "the same drift once it reaches a PR; this is the early warning in front of it.",
      "",
      "**The fix is a deliberate `fix(deps)` PR**: bump the pin and the package",
      "version together, with the CHANGELOG companion row — the rule lives in",
      "`docs/workflow/PACKAGES.md` (Version bumps).",
      "Nothing is bumped automatically — dependency upgrades are never side effects",
      "of other work.",
      "",
      finding.repoUrl ? `Release notes: ${finding.repoUrl}` : null,
      "Read the release notes that cover this window before bumping, and record in",
      "the PR which changes matter here and which do not: the watch names the",
      "version that moved, not what it changed.",
      "",
      `Watched manifest: \`${finding.dir}/package.json\``,
      `Resolve by closing this issue from that PR (a \`Closes\` footer keeps the trace).`,
      `Repository: ${repo}`,
    ]
      .filter((line) => line !== null)
      .join("\n"),
  };
}

/**
 * Decide what to file. An open issue whose title carries the same marker is
 * reused — including when the published version moved again, because the
 * operator is already tracking that dependency and a second issue is noise.
 */
export function planIssues({
  findings,
  openIssues = [],
}: {
  findings: DriftFinding[] | null | undefined;
  openIssues?: Issue[] | null;
}): { open: IssuePlan[]; reuse: { finding: DriftFinding; issue: Issue }[] } {
  const open: IssuePlan[] = [];
  const reuse: { finding: DriftFinding; issue: Issue }[] = [];
  for (const finding of findings ?? []) {
    const marker = driftMarker(finding.package as string, finding.dependency as string);
    const existing = (openIssues ?? []).find((issue) => new RegExp(escapeRegExp(marker), "u").test(issue.title ?? ""));
    if (existing) reuse.push({ finding, issue: existing });
    else open.push(issueFor(finding));
  }
  return { open, reuse };
}

const plural = (count: number, one: string, many: string = `${one}s`): string => `${count} ${count === 1 ? one : many}`;

/**
 * The dispatch-time bump plan. Only exact pins are bumpable from a manifest:
 * a partial pin's fix is the lock refresh the operator runs by hand, and a
 * PyPI finding names an installed tool, not a manifest entry — both are
 * carried as body notes so the single PR states what it deliberately does
 * NOT do. A local-sibling drift bumps to the local version (the merge
 * publishes it); a registry drift bumps to the registry's latest.
 */
export function planBumps({ findings }: { findings: DriftFinding[] | null | undefined }): { bumps: Bump[]; notes: string[] } {
  const bumps: Bump[] = [];
  const notes: string[] = [];
  for (const finding of findings ?? []) {
    if (finding.registry === "pypi.org") {
      notes.push(
        `${finding.name} (PyPI): installed ${finding.installed}, latest ${finding.latest} — an installed tool, bumped with the operator's installer (\`uv tool upgrade\`), never from a manifest.`,
      );
      continue;
    }
    if (finding.kind === "partial") {
      notes.push(
        `${finding.dependency} carries the deliberate partial pin \`${finding.pin}\` and the lock (\`${finding.resolved}\`) fell behind the range (newest inside it: ${finding.latest}) — refresh the lock with \`bun install\` and commit it; the spec stays a deliberate range.`,
      );
      continue;
    }
    if (finding.kind === "peer") {
      notes.push(
        `${finding.dependency} carries the deliberate peer floor \`${finding.pin}\` and the lock (\`${finding.resolved}\`) fell behind the host (newest admitted: ${finding.latest}) — refresh the lock with \`bun install\` and commit it; a peer floor is a range the host resolves, so the spec is never rewritten here.`,
      );
      continue;
    }
    // A finding that names a local sibling carries the LOCAL version: it is the
    // one the merge publishes, and — for the ahead rule the gate now owns — the
    // only version that can exist. The registry's latest is the fallback for a
    // foreign dependency, where it is the target.
    const to = finding.localVersion ?? finding.latest;
    if (!to) {
      notes.push(`${finding.package}/${finding.dependency}: drift detected without a target version — bump it by hand.`);
      continue;
    }
    bumps.push({ package: finding.package as string, dir: finding.dir as string, dependency: finding.dependency as string, from: finding.pin as string, to });
  }
  return { bumps, notes };
}

/**
 * The manifest fields a pin may live in, in the order `watchedPackages` merges
 * them — the bump rewrites exactly the field that carries the dependency.
 */
const PIN_FIELDS = ["dependencies", "optionalDependencies", "devDependencies"];

/**
 * Apply the bumps to the manifests under `root`, writing each file back in its
 * own shape (2-space JSON, trailing newline — the shape every package.json in
 * this repository carries). Returns the repo-relative paths that changed. A
 * bump whose manifest no longer carries the dependency throws before any
 * write: drift collected minutes ago may name a pin a newer commit moved, and
 * shipping half a bump is not an option.
 */
export function applyBumps({ root, bumps }: { root: string; bumps: Bump[] | null | undefined }): string[] {
  const changed: string[] = [];
  for (const bump of bumps ?? []) {
    const file = path.join(root, bump.dir, "package.json");
    const text = fs.readFileSync(file, "utf8");
    const manifest: Record<string, Record<string, string>> = JSON.parse(text);
    const field = PIN_FIELDS.find((name) => manifest[name] && bump.dependency in manifest[name]);
    if (!field) {
      throw new Error(`pin-watch: ${bump.dir}/package.json no longer carries ${bump.dependency} — the drift is stale, bump it by hand`);
    }
    if (manifest[field][bump.dependency] === bump.to) continue;
    manifest[field][bump.dependency] = bump.to;
    fs.writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
    changed.push(`${bump.dir}/package.json`);
  }
  return changed;
}

/**
 * The single PR the bump opens: every bump named `from → to`, the notes after
 * it, and the working order for the reviewer. `null` both ways when there is
 * nothing to open — an empty PR is never the answer.
 */
export function prFor({ bumps, notes, repo = REPO }: { bumps: Bump[] | null | undefined; notes: string[]; repo?: string }): { title: string | null; body: string | null } {
  if ((bumps ?? []).length === 0) return { title: null, body: null };
  const title = `fix(deps): bump drifted pins watched by pin-watch`;
  const body = [
    "The scheduled pin watch found pins behind their target. This PR bumps every",
    "drifted **exact** pin it can address from a manifest; it changes nothing else.",
    "",
    ...(bumps ?? []).map(
      (bump) => `- \`${bump.package}/${bump.dependency}\`: ${bump.from} → ${bump.to} (\`${bump.dir}/package.json\`)`,
    ),
    "",
    ...notes.map((note) => `- ${note}`),
    "",
    "The lockfile rides the same commit (refreshed with `bun install --lockfile-only`,",
    "no lifecycle scripts run); the package versions themselves move on the release",
    "train, never here. Review, then merge — or apply `unit-lane` to the PR if the",
    "upgrade needs code adaptation.",
    "",
    "---",
    "Automated writed using a AI",
    `Repository: ${repo}`,
  ].join("\n");
  return { title, body };
}

/**
 * Refresh the lockfile without installing: `bun install --lockfile-only`
 * regenerates `bun.lock` and runs no lifecycle script, so build scripts cannot
 * touch unrelated files. A failure is reported, never thrown — the PR opens
 * without a lock refresh and the body's note tells the reviewer why.
 */
export function refreshLockfile({
  cwd = REPO_ROOT,
  runner = spawnLockfileRunner,
}: { cwd?: string; runner?: Runner } = {}): { ok: boolean; message?: string } {
  const result = runner(["install", "--lockfile-only"], { cwd });
  if (!result || result.status !== 0) {
    const message = (result?.stderr || result?.error?.message || "bun install --lockfile-only failed").trim().split("\n")[0];
    return { ok: false, message: lockfileFallback(message) };
  }
  return { ok: true };
}

/** An absent `bun` degrades to a reproducible instruction instead of an error code. */
function lockfileFallback(message: string): string {
  if (/spawn|ENOENT/u.test(message)) return "bun is not on PATH — run `bun install --lockfile-only` by hand and commit the lock";
  return message;
}

function spawnLockfileRunner(args: string[], { cwd }: { cwd?: string } = {}): SpawnSyncReturns<string> {
  return spawnSync("bun", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 120_000 }) as SpawnSyncReturns<string>;
}

function spawnGit(args: string[]): SpawnSyncReturns<string> {
  return spawnSync("git", args, { cwd: REPO_ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 60_000 });
}

function spawnGh(args: string[]): SpawnSyncReturns<string> {
  return spawnSync("gh", args, { cwd: REPO_ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 60_000 });
}

/**
 * Open the bump PR: one branch, one commit carrying exactly the changed
 * files, one push, one `gh pr create`. Every spawned runner is injectable so
 * the offline suite proves the sequence without touching a repository.
 */
export function publishPr({
  repo,
  title,
  body,
  changes,
  branch,
  base = "main",
  git = spawnGit,
  gh = spawnGh,
}: {
  repo: string;
  title: string;
  body: string;
  changes: string[];
  branch: string;
  base?: string;
  git?: Runner;
  gh?: Runner;
}): string {
  const run = (runner: Runner, args: string[]): SpawnSyncReturns<string> => {
    const result = runner(args);
    if (!result || result.status !== 0) {
      throw new Error((result?.stderr || result?.error?.message || `git ${args[0]} failed`).trim().split("\n")[0]);
    }
    return result;
  };
  run(git, ["checkout", "-b", branch]);
  run(git, ["add", ...changes]);
  run(git, ["commit", "-m", title]);
  run(git, ["push", "-u", "origin", branch]);
  const created = run(gh, ["pr", "create", "--repo", repo, "--base", base, "--title", title, "--body", body]);
  return (created.stdout ?? "").trim().split("\n")[0];
}

/** A branch name two runs an hour apart cannot collide on. */
function bumpBranch(): string {
  const stamp = new Date().toISOString().replace(/[-:TZ]/gu, "").slice(0, 12); // yyyymmddhhmm
  return `fix/deps-pin-bump-${stamp}`;
}

/** The fixed human report. */
export function renderReport(result: CollectedReport | DriftResult | PyPIDriftResult, { repo = REPO }: { repo?: string } = {}): string {
  const lines = [`PIN-WATCH — ${repo}`, `pins checked: ${result.checked}`];
  for (const entry of result.skipped) {
    // A skipped entry carries either `message` (the evaluator's own shape) or
    // `reason` (the peer path's); printing only one of them renders the other
    // as `undefined`, which is the differential bug the PyPI pin already paid
    // for once (issue #321). The label keeps the pre-existing shape — package,
    // else name — for every `message` entry, so those lines stay byte-stable;
    // a `reason` entry (a peer) names its package and its dependency.
    const detail = entry.message ?? entry.reason ?? "skipped with no stated reason";
    const label =
      entry.message !== undefined
        ? entry.package ?? entry.name
        : entry.package
          ? `${entry.package} · ${entry.name ?? "?"}`
          : entry.name ?? "?";
    lines.push(`notice: ${label}: ${detail}`);
  }
  for (const entry of ("notices" in result ? result.notices ?? [] : [])) lines.push(`notice: ${entry.package ? `${entry.package}: ` : ""}${entry.message}`);
  for (const entry of result.degraded) lines.push(`::warning::${entry.message} — watch degraded, not failed`);
  for (const finding of result.findings) {
    if (finding.registry === "pypi.org") {
      lines.push(`drift: ${finding.name} ${finding.installed} → ${finding.latest} (pypi.org)`);
    } else if (finding.kind === "partial") {
      lines.push(
        `drift: ${finding.package} · ${finding.dependency} ${finding.resolved} → ${finding.latest} ` +
          `(inside the partial pin \`${finding.pin}\`; the lock has fallen behind the range)`,
      );
    } else if (finding.kind === "peer") {
      lines.push(
        `drift: ${finding.package} · ${finding.dependency} ${finding.resolved} → ${finding.latest} ` +
          `(peer floor \`${finding.pin}\`; the lock has fallen behind the host)`,
      );
    } else if (finding.localVersion) {
      lines.push(
        `drift: ${finding.package} · ${finding.dependency} ${finding.pin} → ${finding.localVersion} (local package version)`,
      );
    } else {
      lines.push(`drift: ${finding.package} · ${finding.dependency} ${finding.pin} → ${finding.latest}`);
    }
  }
  if (result.findings.length === 0) {
    lines.push(
      `no drift — every exact pin matches the registry's latest or its local package version, ` +
        `every partial pin matches the newest release in its range, ` +
        `and every peer floor matches the version the lock resolves ` +
        `(+${plural(result.degraded.length, "degraded entry", "degraded entries")})`,
    );
    lines.push(`VERDICT: PASS${result.degraded.length > 0 ? " (degraded)" : ""}`);
  } else {
    lines.push(
      `drift: ${plural(result.findings.length, "pin")} out of parity — ` +
        `fix with a deliberate \`fix(deps)\` PR (bump the pin + the package version + its CHANGELOG row)`,
    );
    lines.push("VERDICT: DRIFT");
  }
  return lines.join("\n");
}

// ---------------------------------------------------------------------------
// CLI wiring (spawned CLIs — never called by the suite)
// ---------------------------------------------------------------------------

/**
 * PyPI as the registry fetcher; throws on any failure (the degraded path).
 * PyPI's JSON API via `curl` first — it needs no Python tooling on PATH,
 * which matters because the machine this watch exists for installs
 * `serena-agent` through `uv tool` and may have no pip binary at all.
 * `pip index versions` (pip ≥ 21.2) is the fallback.
 */
export function pypiLatest(name: string): string {
  const viaApi = spawnSync("curl", ["-fsS", `https://pypi.org/pypi/${name}/json`], {
    cwd: REPO_ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    timeout: 30_000,
  });
  if (viaApi.status === 0 && viaApi.stdout) {
    const fromApi = parsePypiLatest(viaApi.stdout);
    if (fromApi !== null) return fromApi;
  }
  const result = spawnSync("pip", ["index", "versions", name], {
    cwd: REPO_ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    timeout: 30_000,
  });
  if (result.error || result.status !== 0) {
    throw new Error(
      (result.stderr || result.error?.message || "pip index versions failed").trim().split("\n")[0],
    );
  }
  // Output: "serena-agent (2.1.0)\nAvailable versions: 2.0.0, 1.7.0, ...\n  INSTALLED: 1.7.0"
  const line = result.stdout.trim().split("\n")[0];
  const match = /^.+ \(([^)]+)\)/u.exec(line);
  if (!match) throw new Error("pip index versions returned unexpected format");
  return match[1];
}

/** The version PyPI's JSON API payload reports, or null. Pure; the suite tests this. */
export function parsePypiLatest(jsonText: string): string | null {
  try {
    const parsed = JSON.parse(jsonText);
    const version = parsed?.info?.version;
    return typeof version === "string" && version !== "" ? version : null;
  } catch {
    return null;
  }
}

/**
 * Read the installed version of a watched Python package from the machine.
 * Most-specific source first:
 *
 *   1. the tool's own binary on PATH (`serena --version`) — the shim
 *      `uv tool install` exposes, i.e. the install route this repo documents;
 *   2. `uv tool list` — names uv-managed tools even when the shim is off PATH;
 *   3. `pip show` — a pip-managed install (the legacy fallback).
 *
 * A machine with none of the three returns null: `collectPyPIDrift` records a
 * skipped entry, never an error. `probe(bin, args)` returns the command's
 * stdout or null when the CLI is absent or fails; injectable so the offline
 * suite never touches the system.
 */
export function installedVersion(entry: WatchedPyPI & { name?: string } | null | undefined, { probe = spawnProbe }: { probe?: Probe } = {}): string | null {
  const name = entry?.name;
  if (!name) return null;
  if (entry.binary) {
    for (const flag of ["--version", "-V"]) {
      const out = probe(entry.binary, [flag]);
      if (out !== null) {
        const match = /(\d+(?:\.\d+)+)/u.exec(out);
        if (match) return match[1];
      }
    }
  }
  const uv = probe("uv", ["tool", "list"]);
  if (uv !== null) {
    const match = new RegExp(`^${escapeRegExp(name)}\\s+v?(\\S+)`, "mu").exec(uv);
    if (match) return match[1];
  }
  const pip = probe("pip", ["show", name]);
  if (pip !== null) {
    const match = /^Version:\s*(\S+)/mu.exec(pip);
    if (match) return match[1];
  }
  return null;
}

/** One spawned probe: stdout, or null when the CLI is absent or fails. */
function spawnProbe(bin: string, args: string[]): string | null {
  const result = spawnSync(bin, args, {
    cwd: REPO_ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    timeout: 30_000,
  });
  if (result.error || result.status !== 0) return null;
  return result.stdout ?? "";
}

/**
 * Collect drift for PyPI packages. Each entry carries the installed version
 * (read at runtime by `installedVersion`) and the latest from PyPI.
 * Drift = latest > installed. `readInstalled` is injectable so the offline
 * suite never touches the system.
 */
export function collectPyPIDrift({
  packages,
  fetchLatest,
  readInstalled = installedVersion,
}: {
  packages: WatchedPyPI[] | null | undefined;
  fetchLatest: (name: string) => string;
  readInstalled?: (entry: WatchedPyPI) => string | null;
}): PyPIDriftResult {
  const findings: DriftFinding[] = [];
  const degraded: DegradedEntry[] = [];
  const skipped: SkippedEntry[] = [];
  let checked = 0;

  for (const entry of packages ?? []) {
    try {
      const installed = readInstalled(entry);
      if (installed === null) {
        skipped.push({ name: entry.name, message: "not installed on this machine" });
        continue;
      }
      const latest = fetchLatest(entry.name);
      checked += 1;
      // Compare: latest > installed → drift
      // Simple semver compare: split into parts and compare numerically
      const latestParts = latest.split(".").map((p) => parseInt(p, 10) || 0);
      const installedParts = installed.split(".").map((p) => parseInt(p, 10) || 0);
      let isDrift = false;
      for (let i = 0; i < Math.max(latestParts.length, installedParts.length); i++) {
        const lp = latestParts[i] ?? 0;
        const ip = installedParts[i] ?? 0;
        if (lp > ip) { isDrift = true; break; }
        if (lp < ip) { break; } // installed is newer (unlikely)
      }
      if (isDrift) {
        findings.push({
          name: entry.name,
          registry: "pypi.org",
          installed,
          latest,
        });
      }
    } catch (error) {
      degraded.push({ name: entry.name, message: `PyPI check degraded: ${(error as Error).message}` });
    }
  }

  return { ok: findings.length === 0, findings, degraded, skipped, checked };
}

/** The repository URL a finding's release notes live under, or null. */
function npmRepoUrl(name: string): string | null {
  const r = spawnSync("npm", ["view", name, "repository.url", "homepage", "--json"], {
    cwd: REPO_ROOT,
    encoding: "utf8",
    stdio: ["pipe", "pipe", "pipe"],
    timeout: 30_000,
  });
  if (r.status !== 0 || r.error) return null;
  try {
    const info = JSON.parse(r.stdout);
    const repo = typeof info?.["repository.url"] === "string" ? info["repository.url"] : "";
    const url = repo.replace(/^git\+/u, "").replace(/\.git$/u, "");
    if (/^https?:\/\//u.test(url)) return `${url}/releases`;
    return typeof info?.homepage === "string" && info.homepage !== "" ? info.homepage : null;
  } catch {
    return null;
  }
}

/** `npm view <name> versions --json` as the in-range fetcher; throws on failure. */
function npmVersions(name: string): string[] {
  const r = spawnSync("npm", ["view", name, "versions", "--json"], {
    cwd: REPO_ROOT,
    encoding: "utf8",
    stdio: ["pipe", "pipe", "pipe"],
    timeout: 30_000,
  });
  if (r.status !== 0 || r.error) {
    throw new Error((r.stderr || r.error?.message || "npm view versions failed").trim().split("\n")[0]);
  }
  const parsed = JSON.parse(r.stdout);
  return Array.isArray(parsed) ? parsed.map(String) : [String(parsed)];
}

/** npm view as the registry fetcher; throws on any failure (the degraded path). */
export function npmLatest(name: string): string {
  const result = spawnSync("npm", ["view", name, "version"], {
    cwd: REPO_ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    timeout: 30_000,
  });
  if (result.error || result.status !== 0) {
    throw new Error((result.stderr || result.error?.message || "npm view failed").trim().split("\n")[0]);
  }
  return result.stdout.trim();
}

/** Every open issue's number and title — what the dedupe reads. */
function openIssues(repo: string): Issue[] {
  const result = spawnSync(
    "gh",
    ["issue", "list", "--repo", repo, "--state", "open", "--limit", "200", "--json", "number,title"],
    { cwd: REPO_ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 30_000 },
  );
  if (result.error || result.status !== 0) {
    throw new Error((result.stderr || result.error?.message || "gh issue list failed").trim().split("\n")[0]);
  }
  try {
    const parsed = JSON.parse(result.stdout);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    throw new Error("gh issue list did not return JSON");
  }
}

function createIssue(repo: string, issue: IssuePlan): string {
  const result = spawnSync("gh", ["issue", "create", "--repo", repo, "--title", issue.title, "--body", issue.body], {
    cwd: REPO_ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    timeout: 30_000,
  });
  if (result.error || result.status !== 0) {
    throw new Error((result.stderr || result.error?.message || "gh issue create failed").trim().split("\n")[0]);
  }
  return (result.stdout ?? "").trim();
}

/**
 * The argument contract, parsed once and testable without spawning anything.
 * A rejection carries the exit code `main` must return (2 — usage), and the
 * two filing modes refuse each other: an invocation that asks for both a
 * tracking issue and a bump PR asked one question twice, and guessing a
 * preference would be a silent choice.
 */
export function parseArgs(argv: string[]): ParseArgsResult {
  const args = argv.slice(2);
  const fileIssues = args.includes("--file-issues");
  const filePr = args.includes("--file-pr");
  const json = args.includes("--json");
  const repoIndex = args.indexOf("--repo");
  const repo = repoIndex === -1 ? REPO : (args[repoIndex + 1] ?? REPO);
  const unknown = args.filter(
    (arg: string, index: number) =>
      !["--check", "--file-issues", "--file-pr", "--json", "--repo"].includes(arg) && args[index - 1] !== "--repo",
  );
  if (fileIssues && filePr) {
    return { error: "--file-issues and --file-pr are mutually exclusive — one invocation, one filing mode", exit: 2 };
  }
  if (unknown.length > 0) return { unknown };
  return { mode: filePr ? "pr" : fileIssues ? "issues" : "check", json, repo };
}

function main(argv: string[]): number {
  const parsed = parseArgs(argv);
  if (parsed.error) {
    process.stderr.write(`pin-watch: ${parsed.error}\n`);
    process.stderr.write("usage: bun scripts/pin-watch.ts [--check|--file-issues|--file-pr] [--json] [--repo <owner/name>]\n");
    return parsed.exit as number;
  }
  if ((parsed.unknown?.length ?? 0) > 0) {
    process.stderr.write(`pin-watch: unknown argument: ${parsed.unknown?.[0]}\n`);
    process.stderr.write("usage: bun scripts/pin-watch.ts [--check|--file-issues|--file-pr] [--json] [--repo <owner/name>]\n");
    return 2;
  }
  const mode = parsed.mode as string;
  const json = parsed.json === true;
  const repo = parsed.repo as string;
  const fileIssues = mode === "issues";
  const filePr = mode === "pr";

  const npmResult = collectDrift({
    packages: watchedPackages(),
    fetchLatest: npmLatest,
    fetchVersions: npmVersions,
    localVersions: localPackageVersions(),
  });
  const pypiResult = collectPyPIDrift({ packages: watchedPyPI(), fetchLatest: pypiLatest });
  // Merge: both must pass for overall clean
  const allFindings = [...npmResult.findings, ...pypiResult.findings];
  const allDegraded = [...npmResult.degraded, ...pypiResult.degraded];
  const allSkipped = [...npmResult.skipped, ...pypiResult.skipped];
  const checked = npmResult.checked + pypiResult.checked;
  const allNotices = [...(npmResult.notices ?? [])];
  const result: CollectedReport = { ok: allFindings.length === 0, findings: allFindings, degraded: allDegraded, skipped: allSkipped, notices: allNotices, checked };
  if (json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  else process.stdout.write(`${renderReport(result, { repo })}\n`);

  if (!fileIssues && !filePr) return result.ok ? 0 : 1;

  if (filePr) {
    // The bump PR: successful registry reads only — a degraded run cannot say
    // what the registry publishes, so it never edits a manifest on a guess.
    if (allDegraded.length > 0) {
      process.stdout.write(`::warning::registry degraded (${allDegraded.length} entr${allDegraded.length === 1 ? "y" : "ies"}) — pr mode bumps nothing on a partial read; re-run when the registry answers\n`);
      return result.ok ? 0 : 1;
    }
    const { bumps, notes } = planBumps({ findings: result.findings });
    if (bumps.length === 0) {
      if (notes.length > 0) {
        process.stdout.write(`::warning::drift present but nothing is bumpable from a manifest (${notes.length} note${notes.length === 1 ? "" : "s"}) — use issues mode for the non-manifest drift\n`);
        return 1;
      }
      return 0;
    }
    try {
      const changes = applyBumps({ root: REPO_ROOT, bumps });
      const lock = refreshLockfile();
      const full = lock.ok ? [...changes, "bun.lock"] : changes;
      if (!lock.ok) process.stdout.write(`::warning::${lock.message} — the PR opens without a lock refresh\n`);
      const pr = prFor({ bumps, notes, repo });
      const url = publishPr({ repo, title: pr.title as string, body: pr.body as string, changes: full, branch: bumpBranch() });
      process.stdout.write(`opened ${url}\n`);
    } catch (error) {
      process.stdout.write(`::warning::bump PR failed: ${(error as Error).message}\n`);
      return 1;
    }
    // A new PR is the actionable signal — the operator must look, the same
    // rule that makes a freshly filed issue worth a red run.
    return 1;
  }

  // A finding names the version that moved; where it moved from is what the
  // reader needs next, so the issue carries the release-notes URL when the
  // registry knows one. Best effort: an unreachable registry leaves it out.
  for (const finding of result.findings) {
    if (finding.registry !== "pypi.org" && finding.repoUrl === undefined) {
      finding.repoUrl = npmRepoUrl(finding.dependency as string);
    }
  }

  if (result.findings.length === 0 && pypiResult.findings.length === 0) return 0;

  // The open-issue list is fetched once and feeds both halves' dedupe: the
  // npm marker match and the PyPI title match read the same list.
  let issues: Issue[];
  try {
    issues = openIssues(repo);
  } catch (error) {
    // Filing is best-effort on a network host: report the drift loudly and let
    // the exit code carry the signal rather than crashing on a gh hiccup.
    process.stdout.write(`::warning::issue planning failed: ${(error as Error).message}\n`);
    return 1;
  }

  // Only npm findings go through the marker-based dedupe: a PyPI finding has
  // no package/dependency pair, and feeding it to planIssues would corrupt the
  // marker match. PyPI findings are filed in their own pass below.
  const plan = planIssues({ findings: npmResult.findings, openIssues: issues });

  for (const { finding, issue } of plan.reuse) {
    const dep = finding.dependency ?? finding.name;
    process.stdout.write(`reused open issue #${issue.number} for ${dep}\n`);
  }
  let opened = 0;
  try {
    for (const issue of plan.open) {
      process.stdout.write(`opened ${createIssue(repo, issue)}\n`);
      opened += 1;
    }
  } catch (error) {
    process.stdout.write(`::warning::issue creation failed: ${(error as Error).message}\n`);
    return 1;
  }

  // PyPI findings are filed separately (they don't use driftMarker dedup).
  // Reuse is based on the issue title matching the package name.
  const pypiFindings = allFindings.filter((f) => f.registry === "pypi.org");
  if (pypiFindings.length > 0) {
    try {
      for (const pyFinding of pypiFindings) {
        const existing = issues.find(
          (issue) => issue.title && issue.title.includes(pyFinding.name as string),
        );
        if (existing) {
          process.stdout.write(`reused open issue #${existing.number} for ${pyFinding.name} (PyPI)\n`);
        } else {
          const pyIssue = pypiIssueFor(pyFinding);
          process.stdout.write(`opened ${createIssue(repo, pyIssue)}\n`);
          opened += 1;
        }
      }
    } catch (error) {
      process.stdout.write(`::warning::PyPI issue creation failed: ${(error as Error).message}\n`);
      return 1;
    }
  }

  // A weekly job that re-files a known drift stays green; only a genuinely new
  // drift reddens the schedule, which is what makes the alert worth reading.
  return opened > 0 ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv);
}
