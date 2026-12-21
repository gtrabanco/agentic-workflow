
/**
 * batch-scheduler — the deterministic batch planner (issue #449).
 *
 * One pass over the live work graph that emits the fixed `batch-plan@4`
 * document (schema package: `agentic-workflow/batch-plan`): which open issues
 * can run together now (batch 1), which come next (batch N+1…), which surface
 * each lane occupies, and which spots are unresolvable — always findings,
 * never silent omissions.
 *
 * Standing constraints, enforced mechanically:
 *   - hard blockers (native `blocked-by`, authoritative per the #442 contract)
 *     gate an issue into a later batch;
 *   - soft dependencies (the prose `## Dependencies` rows) order issues within
 *     and across batches without ever gating batch membership;
 *   - one lane per touched surface — issues sharing a surface serialize in
 *     that lane (surface-conflict), disjoint surfaces run in disjoint lanes;
 *   - an issue is in flight only on evidence (an open PR or an unmerged
 *     `fix|feat/<n>-*` branch): a unit doc on disk corroborates, it never
 *     decides (issue #509, S3);
 *   - two issues of one batch on different lanes whose file claims intersect
 *     never run together: the higher-numbered one waits a batch with a
 *     `file-overlap` reason, and the finding survives only for the pair the
 *     planner cannot move — a unit already in flight (issues #509 S4, #854);
 *   - a persisted claim is keyed `(issue, lane)` and expires on its evidence
 *     or its age, reported as `stale-claim` instead of honored (issue #509,
 *     S2/S5);
 *   - measured-size hints are reported per issue and per lane; the lane-count
 *     decision is the consumer's.
 *
 * The planner is not an orchestrator: it never spawns sessions, never creates
 * worktrees, never launches units. `worktree` and `command` are reported
 * strings. The single write path is its own state file
 * (`.agentic-workflow/batches.json` by default — untracked and durable, so a
 * re-run recognizes lanes already claimed/launched); `--no-state` reads pure.
 *
 * Relations and surfaces are read from where they live — forge (native
 * `blocked-by` + issue bodies), `docs/ROADMAP.md`, unit docs on disk — through
 * the same shared parsers `workflow-status.ts` uses. Nothing is re-declared
 * here. The launch evidence is read from the same two places it really lives:
 * the local git plumbing (branches, worktrees, the diff against the trunk) and
 * one `gh pr list` (issue #509). No decision model exists anywhere in the path
 * (#444 adds the optional signal layer over this deterministic half).
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { readRoadmapIndex, roadmapTableRows } from "../index-document.ts";
// Third-party forge text is untrusted by construction (issue #470): every title
// and body this planner ingests goes through the content guard, and the guard's
// output is the only form a caller ever sees.
import {
  collectAssociations,
  guardForgeContent,
  readContentGuardPolicy,
} from "../content-guard.ts";

import {
  closesFence,
  headingBoundsAll,
  openFence,
  parseUnitDocPhases,
} from "../runner/unit-doc-phases.ts";
// The lane vocabulary is the project's, not this repository's (issue #716): one
// module owns the rule that turns a path into a lane key, and every reader here
// goes through it — the declared side, the branch-diff side and the emitter.
import {
  resolveSurfaceVocabulary,
  sanitizeCause,
  SHIPPED_VOCABULARY,
  surfaceKey as vocabularyKey,
} from "./vocabulary.ts";
import type { SurfaceEntry, SurfaceVocabulary } from "./vocabulary.ts";

export { resolveSurfaceVocabulary, SHIPPED_SURFACE_ROOTS } from "./vocabulary.ts";

/** The state file's name, under `<root>/.agentic-workflow/` (untracked, durable). */
export const STATE_FILE_NAME = "batches.json";

/**
 * How long a persisted claim stays live without being re-planned (issue #509,
 * S5). Wall-clock against the run instant the CLI supplies — never a timestamp
 * inside the envelope, which must stay byte-identical for identical inputs.
 */
export const CLAIM_TTL_MS = 48 * 60 * 60 * 1000;

/** The state file's version: 3 keys claims by `(number, lane)` (issue #509, S2). */
const STATE_VERSION = 3;

/**
 * The labels that make an issue unlaunchable (issue #509, S11) — the published
 * set, imported rather than restated (`vocabulary-residency@1`): `postponed` and
 * `backlog` as the issue names them, plus `human-revision-needed` because this
 * workflow's guide holds it as "nothing is planned, implemented, committed or
 * merged", and recommending a launch would violate that hold.
 */
import { BATCH_BLOCKING_LABELS } from "@gtrabanco/agentic-workflow-schema";

export { BATCH_BLOCKING_LABELS };

/** The explicit triage verdicts a body may state (issue #509, S12, decision D12). */
const BODY_TRIAGE_RE = /\b(fix-now|postponed|promoted|wontfix)\b/iu;
/** The claim-key separator: `<number>|<lane>`, the issue's own example. */
const CLAIM_SEPARATOR = "|";
/** A v3 claim key; anything else is a pre-v3 bare-number key or foreign data. */
const CLAIM_KEY_RE = /^(\d+)\|(.+)$/u;

/** The persisted claim key for one issue in one lane (issue #509, S2). */
export function claimedKey(number: number, lane: string): string {
  return `${number}${CLAIM_SEPARATOR}${lane}`;
}
const SIZE_ORDER: Record<string, number> = { light: 0, mixed: 1, heavy: 2 };
const SIZE_FROM_TOKEN: Record<string, string> = { S: "light", M: "light", L: "heavy", XL: "heavy" };
const REVISION_RE = /^[0-9a-f]{7,40}$/u;
const ZERO_REVISION = "0000000000000000000000000000000000000000";

/** One normalized issue row the planner reads. */
export interface NormalizedIssue {
  number: number;
  title: string;
  body: string;
  blockedBy: number[];
  labels: string[];
}

/** The issue collection's answer: the rows, degradations and which facts are known. */
export interface CollectedIssues {
  issues: NormalizedIssue[];
  degradations: string[];
  relationsKnown: boolean;
  openSetKnown: boolean;
}

/** One issue's launch evidence: its branches, PR state, worktree and touched files. */
export interface LaunchSlot {
  branches: { name: string; merged: boolean }[];
  pr: { number: number; state: string } | null;
  worktree: string | null;
  files: string[];
  filesKnown: boolean;
}

/** One launchable issue's derived model row the planner works from. */
export interface IssueModel {
  issue: NormalizedIssue;
  surfaces: string[];
  softAll: number[];
  proseHard: number[];
  size: string;
  roadmapStatus: string | undefined;
  triaged: boolean;
  soft: number[];
  softOrphans: number[];
}

/** One lane row inside a batch. */
export interface LaneRow {
  number: number;
  title: string;
  lane: string;
  worktree: string;
  command: string;
  reason: { kind: string; detail: string };
  size_hint: string;
  triaged?: boolean;
  claimed_surface?: string[];
  claimed?: boolean;
}

/** One cohesion sub-group entry: its members, label, hubs and index. */
export interface CohesionEntry {
  members: number[];
  groupLabel: string;
  hubs: string[];
  subIndex: number;
}

/** The shared arguments `buildLaneRows` and its callers thread through. */
export interface LaneArgs {
  batchOf: Map<number, number>;
  documentBatchOf: Map<number, number>;
  documentBatch: number;
  openNumbers: Set<number>;
  launchedNumbers: Set<number>;
  openSetKnown: boolean;
  overlapDefers: Map<number, { partners: Set<number>; files: Set<string> }>;
}

/** The public batch-plan document the CLI prints and validates. */
export interface BatchPlanDocument {
  contract: string;
  version: number;
  schema: string;
  source_revision: string;
  degraded: string[];
  batches: { n: number; lanes: Lane[] }[];
  blocked: { number: number; blockers: number[]; reason: string }[];
  launched: { number: number; evidence: string }[];
  label_blocked: { number: number; labels: string[] }[];
  findings: { code: string; numbers: number[]; detail: string }[];
  new_issues: { number: number; title: string }[];
  closed_since: { number: number; title: string; batch: number | null; lane: string | null; last_seen: string }[];
  summary: Record<string, number>;
}

/** One batch lane: its surface, occupant, size hint and issue rows. */
export interface Lane {
  surface: string;
  occupied_by: string | null;
  size_hint: string;
  issues: LaneRow[];
}

// ── forge collection ───────────────────────────────────────────────────────

/**
 * Collect the open issues. Offline-first: `--issues-file <json>` injects a
 * previously fetched array (the tests' fixture path and an operator's cache);
 * the live path is one `gh issue list` call plus one GraphQL call for the
 * native `blocked-by` relations. Any failure degrades declared
 * (`unavailable-<source>-<cause>`), never crashes into a silent empty plan.
 *
 * @returns {Promise<{issues: Array<{number:number,title:string,body:string,blockedBy:number[],labels:string[]}>, degradations: string[]}>}
 */
export async function collectIssues({ issuesFile, ghBin = "gh", remote = null, root = process.cwd() }: { issuesFile?: string | null; ghBin?: string; remote?: string | null; root?: string } = {}): Promise<CollectedIssues> {
  const guard = loadGuardPolicy(root);
  const degradations: string[] = [...guard.degradations];
  if (issuesFile) {
    let raw: unknown = null;
    try {
      raw = JSON.parse(fs.readFileSync(issuesFile, "utf8"));
      if (!Array.isArray(raw)) throw new Error("issues fixture is not a JSON array");
    } catch (cause) {
      degradations.push(`unavailable-forge-issues-file-${sanitizeCause(cause)}`);
      return { issues: [], degradations, relationsKnown: false, openSetKnown: false };
    }
    // A fixture that carries associations is what the policy decides on; one that
    // does not (a plain `gh issue list` export) takes the live read, best-effort —
    // never an assumption that everybody is trusted.
    const declared = fixtureAssociations(raw as Record<string, unknown>[]);
    const associations = declared.size === 0 && (raw as unknown[]).length > 0
      ? await fetchAssociations({ ghBin, remote, degradations })
      : declared;
    // A cache that carries the native relations needs no forge call; one that
    // does not fetches them live, best-effort.
    const hasRelations = (raw as unknown[]).every((i) => i !== null && typeof i === "object" && Array.isArray((i as { blockedBy?: unknown }).blockedBy));
    const issues = normalizeIssues(raw as Record<string, unknown>[], { associations, policy: guard.policy, degradations });
    if (hasRelations) return { issues, degradations, relationsKnown: true, openSetKnown: true };
    const relations = await fetchRelations({ ghBin, remote, degradations });
    return {
      issues: issues.map((issue) => ({ ...issue, blockedBy: relations.get(issue.number) ?? [] })),
      degradations,
      relationsKnown: relations.size > 0 || degradations.length === 0,
      openSetKnown: true,
    };
  }
  return collectIssuesLive({ ghBin, remote, policy: guard.policy, degradations });
}

/** The effective author policy, read once per collection. A broken config fails closed. */
function loadGuardPolicy(root: string): { policy: unknown; degradations: string[] } {
  const resolved = readContentGuardPolicy({ projectDir: root });
  return {
    policy: resolved.policy,
    degradations: resolved.degradations.map((code) => `content-guard-policy-${code}`),
  };
}

/**
 * The associations a fixture declares, keyed by issue number. A plain export
 * carries none and takes the live read instead.
 */
function fixtureAssociations(raw: Record<string, unknown>[]): Map<number, { association: unknown; login: string; pullRequest: boolean }> {
  const associations = new Map<number, { association: unknown; login: string; pullRequest: boolean }>();
  for (const item of raw) {
    if (item === null || typeof item !== "object" || typeof item.number !== "number") continue;
    if (typeof item.authorAssociation !== "string") continue;
    const author = typeof item.author === "string" ? item.author : (item.author as { login?: unknown } | undefined)?.login;
    associations.set(item.number, {
      association: item.authorAssociation,
      login: typeof author === "string" ? author : "",
      pullRequest: false,
    });
  }
  return associations;
}

async function collectIssuesLive({ ghBin, remote, policy, degradations }: { ghBin: string; remote: string | null; policy: unknown; degradations: string[] }): Promise<CollectedIssues> {
  // The documented scratch-origin case: a clone whose `origin` is a local path
  // cannot tell `gh` which repository to read, so `--remote` names it for BOTH
  // sources — the issue list and the relations call.
  const origin = remote ?? gitOriginUrl();
  const parsed = origin !== null ? parseOrigin(origin) : null;
  const repoArgs = parsed === null ? [] : ["-R", `${parsed.owner}/${parsed.name}`];
  let listed: Record<string, unknown>[] | null = null;
  try {
    const run = spawnSync(
      ghBin,
      ["issue", "list", ...repoArgs, "--state", "open", "--limit", "200", "--json", "number,title,body,labels"],
      { encoding: "utf8", timeout: 30000 },
    );
    if (run.error) throw run.error;
    if (run.status !== 0) throw new Error((run.stderr || "gh issue list failed").trim().split("\n")[0]);
    listed = JSON.parse(run.stdout);
  } catch (cause) {
    degradations.push(`unavailable-forge-issue-list-${sanitizeCause(cause)}`);
    return { issues: [], degradations, relationsKnown: false, openSetKnown: false };
  }

  const relations = await fetchRelations({ ghBin, remote, degradations });
  const associations = await fetchAssociations({ ghBin, remote, degradations });
  const issues = normalizeIssues(listed as Record<string, unknown>[], { associations, policy, degradations })
    .map((issue) => ({ ...issue, blockedBy: relations.get(issue.number) ?? [] }));
  return { issues, degradations, relationsKnown: relations.size > 0 || issues.length === 0, openSetKnown: true };
}

/**
 * One forge read for the open issues' author associations. A failure degrades
 * declared and leaves the map empty: the guard then excludes those titles and
 * bodies as `unknown-author` — the fail-closed answer, never a silent assumption
 * that everybody is trusted.
 */
async function fetchAssociations({ ghBin, remote, degradations }: { ghBin: string; remote: string | null; degradations: string[] }): Promise<Map<number, { association: unknown; login: string; pullRequest: boolean }>> {
  const origin = remote ?? gitOriginUrl();
  const parsed = origin !== null ? parseOrigin(origin) : null;
  if (parsed === null) {
    degradations.push("unavailable-forge-associations-no-remote");
    return new Map();
  }
  const { associations, degradation } = collectAssociations({ ghBin, owner: parsed.owner, name: parsed.name } as unknown as Parameters<typeof collectAssociations>[0]) as { associations: Map<number, { association: unknown; login: string; pullRequest: boolean }>; degradation: string | null };
  if (degradation !== null) degradations.push(degradation);
  return associations;
}

/**
 * One GraphQL call for the native `blocked-by` relations of the open issues.
 * Failures push a degradation and return an empty map — the plan then skips
 * the prose/native agreement check (it needs native data) and says so.
 */
async function fetchRelations({ ghBin, remote, degradations }: { ghBin: string; remote: string | null; degradations: string[] }): Promise<Map<number, number[]>> {
  const relations = new Map<number, number[]>();
  const origin = remote ?? gitOriginUrl();
  const parsed = origin !== null ? parseOrigin(origin) : null;
  if (parsed === null) {
    degradations.push("unavailable-forge-blocked-by-no-origin");
    return relations;
  }
  try {
    const query =
      'query{repository(owner:"' + parsed.owner + '",name:"' + parsed.name + '"){'
      + "issues(first:100,states:OPEN){nodes{number blockedBy(first:20){nodes{number}}}}}}";
    const run = spawnSync(ghBin, ["api", "graphql", "-f", `query=${query}`], { encoding: "utf8", timeout: 30000 });
    if (run.error) throw run.error;
    if (run.status !== 0) throw new Error((run.stderr || "gh api failed").trim().split("\n")[0]);
    const payload = JSON.parse(run.stdout) as { data: { repository: { issues: { nodes: { number: number; blockedBy: { nodes: { number: number }[] } }[] } } } };
    for (const node of payload.data.repository.issues.nodes) {
      relations.set(node.number, node.blockedBy.nodes.map((n) => n.number));
    }
  } catch {
    degradations.push("unavailable-forge-blocked-by-graphql-error");
  }
  return relations;
}

function gitOriginUrl(root: string = process.cwd()): string | null {
  const run = spawnSync("git", ["-C", root, "remote", "get-url", "origin"], { encoding: "utf8", timeout: 10000 });
  if (run.status !== 0) return null;
  return run.stdout.trim() || null;
}

/** `git@host:owner/repo.git` or `https://host/owner/repo.git` → {owner, name}. */
function parseOrigin(url: string): { owner: string; name: string } | null {
  const ssh = /^git@[^:]+:([^/]+)\/(.+?)(?:\.git)?$/u.exec(url);
  if (ssh) return { owner: ssh[1], name: ssh[2] };
  const https = /^https?:\/\/[^/]+\/([^/]+)\/(.+?)(?:\.git)?$/u.exec(url);
  if (https) return { owner: https[1], name: https[2] };
  return null;
}

function normalizeIssues(raw: Record<string, unknown>[], { associations = new Map(), policy, degradations = [] }: { associations?: Map<number, { association: unknown; login: string; pullRequest?: boolean }>; policy?: unknown; degradations?: string[] } = {}): NormalizedIssue[] {
  return raw
    .filter((i) => typeof i?.number === "number")
    .map((i) => {
      const author = associations.get(i.number as number) ?? null;
      const ingress = {
        id: i.number,
        author: author?.login ?? null,
        association: author?.association ?? null,
        policy,
      };
      const title = guardForgeContent({
        ...ingress,
        source: "issue-title",
        text: typeof i.title === "string" ? i.title : "",
      } as unknown as Parameters<typeof guardForgeContent>[0]) as { text: string | null; degradations: string[] };
      const body = guardForgeContent({
        ...ingress,
        source: "issue-body",
        text: typeof i.body === "string" ? i.body : "",
      } as unknown as Parameters<typeof guardForgeContent>[0]) as { text: string | null; degradations: string[] };
      // Every decision is reported: an exclusion names its source, id and role,
      // a removal names its kind and count.
      degradations.push(...title.degradations, ...body.degradations);
      return {
        number: i.number as number,
        title: title.text ?? "",
        body: body.text ?? "",
        blockedBy: Array.isArray(i.blockedBy) ? (i.blockedBy as unknown[]).filter((n) => typeof n === "number") : [],
        labels: Array.isArray(i.labels)
          ? (i.labels as unknown[]).map((l) => (typeof l === "string" ? l : (l as { name?: unknown } | undefined)?.name)).filter((l) => typeof l === "string")
          : [],
      };
    })
    .sort((a, b) => a.number - b.number);
}

/**
 * Read one issue — from the injected fixture when there is one, else the forge
 * (issue #574, S2). The triage step's `--infer-surfaces` path is its only
 * caller: everything it returns is either the issue or a named reason, never an
 * empty body a caller could mistake for "declares nothing".
 *
 * @returns {{issue: object} | {error: string}}
 */
function readOneIssue(number: number, { issuesFile, remote = null, ghBin = "gh", policy = undefined, degradations = [] }: { issuesFile?: string | null; remote?: string | null; ghBin?: string; policy?: unknown; degradations?: string[] } = {}): { issue?: NormalizedIssue; error?: string } {
  if (issuesFile) {
    let raw: unknown;
    try {
      raw = JSON.parse(fs.readFileSync(issuesFile, "utf8"));
    } catch (cause) {
      return { error: `the issues fixture is unreadable (${sanitizeCause(cause)})` };
    }
    if (!Array.isArray(raw)) return { error: "the issues fixture is not a JSON array" };
    // When the fixture carries authorAssociation at the top level, build an
    // associations Map from it so normalizeIssues can pass the author through
    // the content guard without falling back to unknown-author (issue #470).
    const associations = new Map();
    for (const item of raw as Record<string, unknown>[]) {
      if (item !== null && typeof item === "object" && typeof item.number === "number") {
        associations.set(item.number as number, {
          login: ((item.author as { login?: string } | undefined)?.login) ?? `user-${item.number}`,
          association: item.authorAssociation ?? null,
        });
      }
    }
    // The plan's collection path passes both halves of the guard's decision
    // (the policy and the author map); this emitter path must answer the same
    // verdict for the same body — a live `--infer-surfaces` that excludes a
    // trusted body as `unknown-author` degrades every triage to the silent
    // unknown (observed live on issue #940, 2026-12-12).
    const found = normalizeIssues(raw as Record<string, unknown>[], { associations, policy, degradations }).find((issue) => issue.number === number);
    return found === undefined ? { error: "the issues fixture does not carry it" } : { issue: found };
  }
  const origin = remote ?? gitOriginUrl();
  const parsed = origin === null ? null : parseOrigin(origin);
  const repoArgs = parsed === null ? [] : ["-R", `${parsed.owner}/${parsed.name}`];
  const run = spawnSync(ghBin, ["issue", "view", String(number), ...repoArgs, "--json", "number,title,body"], {
    encoding: "utf8",
    timeout: 30000,
  });
  if (run.error) return { error: `gh is unavailable (${sanitizeCause(run.error)})` };
  if (run.status !== 0) return { error: `the forge refused the read (${sanitizeCause(run.stderr || "gh issue view failed")})` };
  // The author data arrives the way the plan's list read fetches it: one REST
  // lookup for the one issue (`collectAssociations` walks the same endpoint
  // for the whole list). A failure degrades declared and leaves the map empty —
  // the guard then excludes the body as `unknown-author`, the fail-closed
  // answer, never an assumed trust.
  const associations = parsed === null ? new Map() : readOneIssueAssociations({ ghBin, owner: parsed.owner, name: parsed.name, number, degradations });
  try {
    return { issue: normalizeIssues([JSON.parse(run.stdout) as Record<string, unknown>], { associations, policy, degradations })[0] ?? { error: "issue" } } as { issue?: NormalizedIssue; error?: string };
  } catch (cause) {
    return { error: `the forge answered with unreadable JSON (${sanitizeCause(cause)})` };
  }
}

/**
 * The one issue's author association, from the same REST source
 * `collectAssociations` paginates for the list read. A failure degrades
 * declared and returns an empty map: the guard then excludes as
 * `unknown-author`, the fail-closed answer.
 */
function readOneIssueAssociations({ ghBin, owner, name, number, degradations }: { ghBin: string; owner: string | null; name: string | null; number: number; degradations: string[] }): Map<number, { association: unknown; login: string; pullRequest: boolean }> {
  const associations = new Map<number, { association: unknown; login: string; pullRequest: boolean }>();
  if (typeof owner !== "string" || owner === "" || typeof name !== "string" || name === "") {
    degradations.push("unavailable-forge-associations-no-remote");
    return associations;
  }
  const run = spawnSync(
    ghBin,
    ["api", `repos/${owner}/${name}/issues/${number}`, "--jq", '.author_association + " " + (.user.login // "")'],
    { encoding: "utf8", timeout: 30_000 },
  );
  if (run.error !== undefined && run.error !== null) {
    degradations.push(`unavailable-forge-associations-${sanitizeCause(run.error)}`);
    return associations;
  }
  if (run.status !== 0) {
    const stderr = String(run.stderr ?? "");
    degradations.push(`unavailable-forge-associations-${sanitizeCause(stderr.trim().split("\n")[0] ?? "error")}`);
    return associations;
  }
  const [association, login] = String(run.stdout ?? "").trim().split(" ");
  if (typeof association === "string" && association !== "") {
    associations.set(number, { association, login: login ?? "", pullRequest: false });
  }
  return associations;
}

// ── launch evidence (issue #509, S3) ──────────────────────────────────────

/** A unit branch: `fix/<issue>-<slug>` / `feat/<issue>-<slug>`. */
const BRANCH_RE = /^(?:fix|feat)\/(\d+)-/u;

/** The evidence slot of one issue: the sources that describe its lifecycle. */
function evidenceSlot(evidence: Map<number, LaunchSlot>, number: number): LaunchSlot {
  if (!evidence.has(number)) evidence.set(number, { branches: [], pr: null, worktree: null, files: [], filesKnown: false });
  return evidence.get(number) as LaunchSlot;
}

/**
 * Gather what actually says an issue is in flight (issue #509, S3): the local
 * git plumbing (branches, the worktrees that hold them, the diff against the
 * trunk) and one `gh pr list` mapped from the PR head branch back to its issue.
 *
 * A unit doc is **not** evidence — it survives a merge and a park, which is the
 * defect the issue reports. Every unreadable source degrades declared
 * (`unavailable-<source>-<cause>`) and leaves the rest of the plan standing;
 * the caller never falls back to unit-doc existence.
 *
 * @returns {Promise<{evidence: Map<number, {branches: Array<{name:string,merged:boolean}>, pr: {number:number,state:string}|null, worktree: string|null, files: string[], filesKnown: boolean}>, degradations: string[]}>}
 */
export async function collectLaunchEvidence({ root, ghBin = "gh", remote = null, gitBin = "git" }: { root: string; ghBin?: string; remote?: string | null; gitBin?: string } = { root: process.cwd() }): Promise<{ evidence: Map<number, LaunchSlot>; degradations: string[] }> {
  const degradations: string[] = [];
  const evidence = new Map<number, LaunchSlot>();
  const git = (args: string[]) => spawnSync(gitBin, ["-C", root, ...args], { encoding: "utf8", timeout: 30000 });
  if (git(["rev-parse", "--git-dir"]).status !== 0) {
    // A scratch directory with no repository carries no lifecycle evidence at
    // all — declared, never invented.
    degradations.push("unavailable-launch-evidence-no-repository");
    return { evidence, degradations };
  }

  const worktreeOfBranch = new Map<string, string>();
  const worktrees = git(["worktree", "list", "--porcelain"]);
  if (worktrees.status === 0) {
    let path = null;
    for (const line of worktrees.stdout.split("\n")) {
      if (line.startsWith("worktree ")) path = line.slice("worktree ".length).trim();
      else if (line.startsWith("branch ") && path !== null) {
        worktreeOfBranch.set(line.slice("branch ".length).trim().replace(/^refs\/heads\//u, ""), path);
        path = null;
      }
    }
  } else {
    degradations.push(`unavailable-launch-evidence-worktree-list-${sanitizeCause(worktrees.stderr)}`);
  }

  const refs = git(["for-each-ref", "--format=%(refname:short)", "refs/heads"]);
  if (refs.status !== 0) {
    degradations.push(`unavailable-launch-evidence-branch-list-${sanitizeCause(refs.stderr)}`);
    return { evidence, degradations };
  }
  const branches: string[] = refs.stdout
    .split("\n")
    .map((line) => line.trim())
    .filter((name) => BRANCH_RE.test(name))
    .sort();

  // The trunk is only needed to tell a landed branch from a live one, so it is
  // resolved lazily and its absence only degrades when it is actually needed.
  const trunk = branches.length === 0 ? null : resolveTrunk(git);
  if (branches.length > 0 && trunk === null) degradations.push("unavailable-launch-evidence-no-trunk");

  const diffComputed = new Set<number>();
  const diffFailed = new Set<number>();

  for (const name of branches) {
    const number = Number((BRANCH_RE.exec(name) as RegExpExecArray)[1]);
    const slot = evidenceSlot(evidence, number);
    const merged = trunk !== null && git(["merge-base", "--is-ancestor", name, trunk]).status === 0;
    slot.branches.push({ name, merged });
    if (worktreeOfBranch.has(name)) slot.worktree = worktreeOfBranch.get(name) as string;
    // A merged branch's own diff against the trunk is empty by construction (its
    // tip is reachable from the trunk), so reading it would report "this branch
    // touched nothing": the merged case is decided by `merged`, never by a diff.
    if (trunk === null || merged) continue;
    // What the branch actually rewrites: the overlap evidence the lane derivation
    // cannot see, and the surface verification's only input (issue #621).
    const diff = git(["diff", "--name-only", `${trunk}...${name}`]);
    if (diff.status !== 0) {
      // A diff that could not be computed is not "no files": it is a declared
      // degradation naming the issue, and the slot stays not-known so no surface
      // is called unverified on the strength of a failed read.
      degradations.push(`unavailable-launch-evidence-diff-issue-${number}-${sanitizeCause(diff.stderr || "git diff failed")}`);
      diffFailed.add(number);
      continue;
    }
    diffComputed.add(number);
    for (const file of diff.stdout.split("\n").map((line) => line.trim())) {
      if (file !== "" && !slot.files.includes(file)) slot.files.push(file);
    }
  }

  for (const [branch, pr] of await collectPrStates({ root, ghBin, remote, degradations })) {
    const match = BRANCH_RE.exec(branch);
    if (match === null) continue;
    evidenceSlot(evidence, Number(match[1])).pr = pr;
  }
  for (const slot of evidence.values()) slot.files.sort((a, b) => a.localeCompare(b));
  for (const [number, slot] of evidence) slot.filesKnown = diffComputed.has(number) && !diffFailed.has(number);
  return { evidence, degradations };
}

/** One pair of co-live lane branches and the rehearsal result (issue #866). */
export interface LaneRehearsalPair {
  left: number;
  right: number;
  left_branch: string;
  right_branch: string;
  status: "clean" | "conflict";
  paths: string[];
}

/** The rehearsal result one run collected: every co-live pair and what could not be rehearsed. */
export interface LaneRehearsal {
  pairs: LaneRehearsalPair[];
  degradations: string[];
}

/**
 * Rehearse the merge of every co-live pair of lane branches (issue #866).
 *
 * One headless `git merge-tree --write-tree --name-only --no-messages <a> <b>`
 * per pair: it computes the combined result of two branch tips without creating
 * working-tree state, moving a ref or touching a commit, and names the
 * conflicting paths. Findings only — the probe never writes a branch and never
 * merges anything, and it calls no model.
 *
 * Every pair has exactly three outcomes: a `conflict` row with its paths, a
 * `clean` row, or a pair-named `unavailable-git-rehearsal-<cause>` degradation.
 * Each tip is resolved with `rev-parse` before the merge, because `merge-tree`
 * exits 1 both for a conflict and for a ref it cannot resolve — an unresolved
 * tip would otherwise read as a fabricated conflict.
 */
export function collectLaneRehearsal({ root, evidence, gitBin = "git" }: { root: string; evidence: Map<number, LaunchSlot>; gitBin?: string }): LaneRehearsal {
  const pairs: LaneRehearsalPair[] = [];
  const degradations: string[] = [];
  // The co-live lanes: issues with in-flight evidence (an open PR or a live
  // branch, no terminal PR) — the same predicate `inFlightEvidence` uses.
  const lanes: { number: number; branch: string | null; tip: string | null; cause: string | null }[] = [];
  for (const number of [...evidence.keys()].sort((a, b) => a - b)) {
    const slot = evidence.get(number) as LaunchSlot;
    const pr = slot.pr ?? null;
    if (pr !== null && pr.state !== "OPEN") continue;
    const live = (slot.branches ?? []).filter((branch) => !branch.merged);
    if (pr === null && live.length === 0) continue;
    lanes.push({ number, branch: live[0]?.name ?? null, tip: null, cause: live.length === 0 ? "no-live-branch" : null });
  }
  if (lanes.length < 2) return { pairs, degradations };

  const git = (args: string[]) => spawnSync(gitBin, ["-C", root, ...args], { encoding: "utf8", timeout: 30000 });
  if (git(["rev-parse", "--git-dir"]).status !== 0) {
    degradations.push("unavailable-git-rehearsal-no-repository");
    return { pairs, degradations };
  }
  for (const lane of lanes) {
    if (lane.branch === null) continue;
    const run = git(["rev-parse", "--verify", "--quiet", `${lane.branch}^{commit}`]);
    if (run.error) lane.cause = `tip-error-${sanitizeCause(run.error)}`;
    else if (run.status !== 0) lane.cause = "tip-unresolved";
    else lane.tip = run.stdout.trim();
  }

  for (let i = 0; i < lanes.length; i += 1) {
    for (let j = i + 1; j < lanes.length; j += 1) {
      const left = lanes[i];
      const right = lanes[j];
      const leftBranch = left.branch;
      const rightBranch = right.branch;
      const missing = [left, right].find((lane) => lane.tip === null);
      if (missing !== undefined || leftBranch === null || rightBranch === null) {
        const cause = missing?.cause ?? "no-live-branch";
        degradations.push(
          `unavailable-git-rehearsal-no-rehearsal-issue-${left.number}-issue-${right.number}-tip-issue-${(missing ?? left).number}-${cause}`,
        );
        continue;
      }
      // The resolved commit SHAs go to merge-tree, so a ref that moves between
      // the two calls cannot change which tips were rehearsed.
      const run = git(["merge-tree", "--write-tree", "--name-only", "--no-messages", left.tip as string, right.tip as string]);
      if (run.error) {
        degradations.push(
          `unavailable-git-rehearsal-merge-tree-issue-${left.number}-issue-${right.number}-${sanitizeCause(run.error)}`,
        );
        continue;
      }
      const lines = run.stdout.split("\n").map((line) => line.trim()).filter((line) => line !== "");
      if (run.status === 0) {
        pairs.push({ left: left.number, right: right.number, left_branch: leftBranch, right_branch: rightBranch, status: "clean", paths: [] });
        continue;
      }
      if (run.status === 1 && lines.length > 1) {
        pairs.push({
          left: left.number,
          right: right.number,
          left_branch: leftBranch,
          right_branch: rightBranch,
          status: "conflict",
          paths: lines.slice(1).sort((a, b) => a.localeCompare(b)),
        });
        continue;
      }
      const cause = sanitizeCause(run.stderr.trim() || `exit-${run.status}`);
      degradations.push(`unavailable-git-rehearsal-merge-tree-issue-${left.number}-issue-${right.number}-${cause}`);
    }
  }
  return { pairs, degradations };
}

/** `origin/main` when the clone has it, else `main` — the merge baseline. */
function resolveTrunk(git: (args: string[]) => { status: number | null }): string | null {
  for (const candidate of ["origin/main", "main"]) {
    if (git(["rev-parse", "--verify", "--quiet", `${candidate}^{commit}`]).status === 0) return candidate;
  }
  return null;
}

/** One forge call: the PR state per head branch, `OPEN` beating the rest. */
async function collectPrStates({ root, ghBin, remote, degradations }: { root: string; ghBin: string; remote: string | null; degradations: string[] }): Promise<Map<string, { number: number; state: string }>> {
  const byBranch = new Map<string, { number: number; state: string }>();
  const origin = remote ?? gitOriginUrl(root);
  const parsed = origin !== null ? parseOrigin(origin) : null;
  if (parsed === null) {
    degradations.push("unavailable-forge-pr-list-no-origin");
    return byBranch;
  }
  try {
    const run = spawnSync(
      ghBin,
      ["pr", "list", "-R", `${parsed.owner}/${parsed.name}`, "--state", "all", "--limit", "200", "--json", "number,headRefName,state"],
      { encoding: "utf8", timeout: 30000 },
    );
    if (run.error) throw run.error;
    if (run.status !== 0) throw new Error((run.stderr || "gh pr list failed").trim().split("\n")[0]);
    for (const row of JSON.parse(run.stdout) as { headRefName?: unknown; number?: unknown; state?: unknown }[]) {
      if (typeof row?.headRefName !== "string" || typeof row?.number !== "number") continue;
      const state = String(row.state ?? "").toUpperCase();
      if (!["OPEN", "MERGED", "CLOSED"].includes(state)) continue;
      const prior = byBranch.get(row.headRefName);
      if (prior === undefined || (prior.state !== "OPEN" && state === "OPEN")) {
        byBranch.set(row.headRefName, { number: row.number, state });
      }
    }
  } catch (cause) {
    degradations.push(`unavailable-forge-pr-list-${sanitizeCause(cause)}`);
  }
  return byBranch;
}

/**
 * The evidence string that marks an issue in flight, or null when nothing
 * establishes it. The forge is authoritative: an `OPEN` PR is in flight and a
 * `MERGED`/`CLOSED` one is terminal, whatever the local branch says. Without a
 * PR, an unmerged branch is the evidence; a unit doc only corroborates it.
 *
 * An issue with a local worktree is flagged with `[worktree]` so the consumer
 * can distinguish a remote PR from a truly-local work-in-progress.
 */
function inFlightEvidence(slot: LaunchSlot | null, unitDir: string | undefined): string | null {
  const pr = slot?.pr ?? null;
  if (pr !== null && pr.state !== "OPEN") return null;
  const live = (slot?.branches ?? []).filter((branch) => !branch.merged);
  if (pr === null && live.length === 0) return null;
  const parts = pr !== null ? [`PR #${pr.number} open`] : [];
  for (const branch of live) {
    const bt = slot?.worktree ? ` [worktree]` : "";
    parts.push(`branch ${branch.name}${bt}`);
  }
  if (unitDir !== undefined) parts.push(`unit-doc ${unitDir}`);
  return parts.join(" + ");
}

// ── surfaces, dependencies, sizes (all read from where they live) ─────────

/**
 * The section names an issue declares its surfaces in, in precedence order
 * (issue #574, decision D3). `## Surfaces` is the declaration the four issue
 * forms, the four SPEC templates and the triage step publish; `## Where` and
 * `## In scope` are the prose sections the planner has always read, and they
 * keep the union they had so no existing issue changes lanes.
 */
const SURFACE_SECTIONS = ["Surfaces", "Where", "In scope"];

/** What triage writes when its own inference found nothing (issue #574, D5). */
export const SURFACE_UNKNOWN_TOKEN = "surface-unknown";

/**
 * The backticked tokens of a body's prose, with fenced code blocks inert.
 *
 * Per line, deliberately (issue #574, decision D7): pairing backticks across a
 * whole document let one fenced block desynchronise every later span — `#504`
 * declares `packages/pi-agentic-workflow/` and resolved to no surface at all,
 * while its file claims harvested the fence's own contents
 * (`bash\nbun test packages/pi-agentic-workflow/test/telemetry-coverage.test.mjs`). A fence is code, so
 * nothing inside one is a declaration, and an unmatched backtick can now spoil
 * only its own line.
 *
 * @param {string} text
 * @returns {string[]}
 */
function proseTokens(text: string): string[] {
  const tokens: string[] = [];
  let fence: { char: string; length: number } | null = null;
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (fence !== null) {
      if (closesFence(trimmed, fence)) fence = null;
      continue;
    }
    const opened = openFence(trimmed);
    if (opened !== null) {
      fence = opened;
      continue;
    }
    for (const match of line.matchAll(/`([^`]+)`/gu)) tokens.push(match[1]);
  }
  return tokens;
}

/**
 * The declared surface sections present in a body, fence-aware and at any
 * heading level: an issue form renders its field labels at level 3, a hand-typed
 * body at level 2, and both are the same declaration (decision D3).
 *
 * @param {string} body
 * @returns {Array<{name: string, text: string}>}
 */
function declaredSections(body: string): { name: string; text: string }[] {
  const sections: { name: string; text: string }[] = [];
  for (const name of SURFACE_SECTIONS) {
    for (const bounds of headingBoundsAll(body, name)) sections.push({ name, text: body.slice(bounds.start, bounds.end) });
  }
  return sections;
}

/**
 * Map one file path to its surface key — the same rule the declared side uses
 * (owner: `vocabulary.mjs`). A file inside a lane tree resolves to that lane, so
 * a branch diff and a body declaration can never disagree about which surface a
 * path belongs to (issue #716, S4).
 */
function surfaceKeyFor(file: string, vocabulary: SurfaceVocabulary): string | null {
  return vocabularyKey(file, vocabulary);
}

/**
 * Whether a branch's actual surface keys cover a declared one: the key itself, or
 * any child of it. A declared parent — the bare `skills` a careless author writes
 * — is covered by `skills/alpha`, so the plan never reports as unverified a
 * surface the diff does cover, independent of what a sibling row happens to
 * declare (issue #621 §6.3: the parent→children expansion only reads siblings).
 */
function surfaceCovered(surface: string, actual: Set<string>): boolean {
  if (actual.has(surface)) return true;
  const prefix = `${surface}/`;
  for (const key of actual) if (key.startsWith(prefix)) return true;
  return false;
}

/** The lane keys one text declares (see `vocabulary.mjs`).
 *
 * `bare` adds the list-item form a human types without backticks — `- scripts`
 * — because a declared section is a list of lane keys whose punctuation is never
 * the point (issue #574, S1/S2: the field must work for a careless author). It
 * is deliberately off for the whole-body inference, where only a backticked
 * token is evidence that the word names a path.
 */
function surfaceKeys(text: string, { bare = false, vocabulary = SHIPPED_VOCABULARY }: { bare?: boolean; vocabulary?: SurfaceVocabulary } = {}): Set<string> {
  const surfaces = new Set<string>();
  for (const token of proseTokens(text)) {
    const key = vocabularyKey(token, vocabulary);
    if (key !== null) surfaces.add(key);
  }
  if (!bare) return surfaces;
  let fence = null;
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (fence !== null) {
      if (closesFence(trimmed, fence)) fence = null;
      continue;
    }
    const opened = openFence(trimmed);
    if (opened !== null) {
      fence = opened;
      continue;
    }
    const item = /^[-*+]\s+(.+)$/u.exec(trimmed);
    if (item === null) continue;
    const [head] = item[1].split(/[\s,;:(]/u);
    const key = vocabularyKey(head.replace(/^`+|`+$/gu, ""), vocabulary);
    if (key !== null) surfaces.add(key);
  }
  return surfaces;
}

/**
 * The surfaces a body declares, and whether it declared any.
 *
 * A `## Surfaces` section is exclusive when present (S3, decision D3): a
 * declaration beats the prose beside it, and an empty one is a declaration of
 * unknown — never an invitation to infer from the prose it sits next to.
 * Without it, `## Where` and `## In scope` keep the union the planner has always
 * read; when those name no lane key the body is its own inference source, the
 * same rule a body with no section at all follows.
 *
 * @returns {{surfaces: Set<string>, declared: boolean}}
 */
function resolveBodySurfaces(body: string, vocabulary: SurfaceVocabulary = SHIPPED_VOCABULARY): { surfaces: Set<string>; declared: boolean } {
  const sections = declaredSections(body);
  const explicit = sections.filter((section) => section.name === "Surfaces");
  if (explicit.length > 0) {
    const surfaces = new Set<string>();
    for (const section of explicit) for (const key of surfaceKeys(section.text, { bare: true, vocabulary })) surfaces.add(key);
    return { surfaces, declared: true };
  }
  if (sections.length > 0) {
    const surfaces = new Set<string>();
    for (const section of sections) for (const key of surfaceKeys(section.text, { bare: true, vocabulary })) surfaces.add(key);
    if (surfaces.size > 0) return { surfaces, declared: true };
  }
  return { surfaces: surfaceKeys(body, { vocabulary }), declared: false };
}

/**
 * The concrete files an issue's body claims — the `## Where` / `## In scope`
 * sections when they declare, else the whole body (issue #509's rule; issue
 * #574's Non-goal keeps claims what the body declares: a `## Surfaces`
 * section names lane keys and never narrows them).
 *
 * A token qualifies only when it names a file — an extension, no wildcard — so
 * a directory or a glob claims nothing: expanding a directory into its children
 * would make one issue match every sibling's files, the false findings the
 * #460 prose parser already refused once (decision D5).
 *
 * @returns {string[]} the sorted, unique file paths
 */
export function extractFileClaims(body: string): string[] {
  const prose = declaredSections(body).filter((section) => section.name !== "Surfaces");
  const sources = prose.length > 0 ? prose.map((section) => section.text) : [body];
  const files = new Set<string>();
  for (const text of sources) {
    for (const token of proseTokens(text)) {
      const file = fileToken(token);
      if (file !== null) files.add(file);
    }
  }
  return [...files].sort((a, b) => a.localeCompare(b));
}

/** One declared token as a file path, or null when it names a directory/glob. */
function fileToken(token: unknown): string | null {
  const clean = String(token).trim().replace(/^\.\//u, "").replace(/(?:\/)+$/u, "");
  if (clean === "" || /[*?]/u.test(clean)) return null;
  const last = clean.slice(clean.lastIndexOf("/") + 1);
  return /^[^/]+\.[A-Za-z][A-Za-z0-9]{0,9}$/u.test(last) && !last.startsWith(".") ? clean : null;
}

/**
 * The surfaces one issue body declares (see `resolveBodySurfaces`).
 *
 * The default vocabulary is the shipped roots — the behaviour a caller that
 * knows no project gets. The planner passes the project's resolved vocabulary,
 * so a foreign tree resolves there and here identically (issue #716, S4).
 */
export function extractSurfaces(body: string, vocabulary: SurfaceVocabulary = SHIPPED_VOCABULARY): Set<string> {
  return resolveBodySurfaces(body, vocabulary).surfaces;
}

/**
 * Where an issue's surfaces come from, in the order the plan trusts them
 * (issue #574, S3, decisions D3/D4).
 *
 * The body is the forge's own word and wins. When it declares nothing — or
 * declares `surface-unknown`, which triage writes when its inference failed —
 * the unit doc the lane cut is the next source: its `## Surfaces` section, then
 * the `Relevant files:` read sets its tasks already carry. When neither says
 * anything, the answer is *nothing*, which the plan reports as
 * `surface-unknown-issue-<n>` instead of hiding behind the `general` lane.
 *
 * @returns {{surfaces: Set<string>, source: "declared"|"inferred"|"unit-doc"|"declared-unknown"|"unknown"}}
 */
function resolveSurfaces(root: string, issue: NormalizedIssue, unitDir: string | undefined, vocabulary: SurfaceVocabulary): { surfaces: Set<string>; source: string } {
  const body = resolveBodySurfaces(issue.body ?? "", vocabulary);
  if (body.surfaces.size > 0) return { surfaces: body.surfaces, source: body.declared ? "declared" : "inferred" };
  const fromDoc = unitDir === undefined ? null : unitDocSurfaces(root, unitDir, vocabulary);
  if (fromDoc !== null && fromDoc.size > 0) return { surfaces: fromDoc, source: "unit-doc" };
  return { surfaces: new Set(), source: body.declared ? "declared-unknown" : "unknown" };
}

/**
 * The surfaces a unit doc declares: its `## Surfaces` section, else the union of
 * its `## Tasks` `Relevant files:` cells (the grammar `runner relevant-files`
 * reads, never a second parser). An absent or unreadable doc declares nothing.
 *
 * @returns {Set<string>|null} null when the doc cannot be read at all
 */
function unitDocSurfaces(root: string, unitDir: string, vocabulary: SurfaceVocabulary): Set<string> | null {
  let text: string;
  try {
    text = fs.readFileSync(path.join(root, unitDir, "SPEC.md"), "utf8");
  } catch {
    return null;
  }
  const declared = new Set<string>();
  for (const bounds of headingBoundsAll(text, "Surfaces")) {
    for (const key of surfaceKeys(text.slice(bounds.start, bounds.end), { bare: true, vocabulary })) declared.add(key);
  }
  if (declared.size > 0) return declared;
  const { phases } = parseUnitDocPhases(text);
  const surfaces = new Set<string>();
  for (const phase of phases) {
    for (const entry of String(phase.relevantFiles ?? "").split(",")) {
      const trimmed = entry.trim();
      const key = trimmed === "" ? null : vocabularyKey(trimmed, vocabulary);
      if (key !== null) surfaces.add(key);
    }
  }
  return surfaces;
}

/**
 * Parse the prose `## Dependencies` table (the #442 contract's soft rows and
 * prose-declared hard rows) out of an issue body — fail-closed (issue #460,
 * S5): only the declared table form (`| Depends on | Kind | Why |`) is parsed;
 * any other table shape in the section is refused (`malformed: true`) instead
 * of harvesting `#\d+` from arbitrary columns, so a non-conforming issue can
 * never produce false findings. A section with no table at all parses as no
 * dependencies — there is nothing to refuse.
 *
 * @returns {{soft: number[], proseHard: number[], malformed: boolean}}
 */
export function extractProseDependencies(body: string): { soft: number[]; proseHard: number[]; malformed: boolean } {
  const idx = body.indexOf("## Dependencies");
  if (idx === -1) return { soft: [], proseHard: [], malformed: false };
  const rest = body.slice(idx + "## Dependencies".length);
  const end = rest.indexOf("\n## ");
  const section = end === -1 ? rest : rest.slice(0, end);
  const tableLines = section.split("\n").filter((line) => line.trim().startsWith("|"));
  if (tableLines.length === 0) return { soft: [], proseHard: [], malformed: false };
  // The declared form's header row names its columns; anything else is refused.
  const header = tableLines[0].split("|").map((c) => c.trim());
  const declared = header[1] === "Depends on" && header[2] === "Kind" && header[3] === "Why";
  if (!declared) return { soft: [], proseHard: [], malformed: true };
  const soft: number[] = [];
  const proseHard: number[] = [];
  for (const line of tableLines.slice(1)) {
    const cells = line.split("|").map((c) => c.trim());
    if (cells.length < 4) continue;
    const depCell = cells[1];
    const kindCell = cells[2];
    if (depCell === "Depends on" || /^:?-{2,}:?$/.test(depCell)) continue;
    const kind = kindCell.toLowerCase();
    for (const match of depCell.matchAll(/#(\d+)/g)) {
      const dep = Number(match[1]);
      if (kind.includes("hard") || kind.includes("block")) {
        if (!proseHard.includes(dep)) proseHard.push(dep);
      } else if (!soft.includes(dep)) {
        soft.push(dep);
      }
    }
  }
  return { soft, proseHard, malformed: false };
}

/** A cell that names a dependency's kind — the recovery pass's only anchor (S10). */
const KIND_CELL_RE = /^(soft|hard|blocked|block|blocked-by|blocks|depends on)$/iu;

/**
 * Partial extraction from a `## Dependencies` table the declared-form parser
 * refuses (issue #509, S10).
 *
 * The declared form (`| Depends on | Kind | Why |`) stays the only *strict*
 * shape — #460's twelve false findings came from harvesting `#\d+` out of
 * arbitrary columns. The recovery is narrower than a free scan: a row
 * contributes only when one of its cells is exactly a kind token, so the
 * `| Feature | Issue |` tables that caused those findings still contribute
 * nothing. The counts are what a degradation can report honestly.
 *
 * @returns {{soft: number[], proseHard: number[], parsed: number, total: number}}
 */
export function extractPartialDependencies(body: string): { soft: number[]; proseHard: number[]; parsed: number; total: number } {
  const empty = { soft: [], proseHard: [], parsed: 0, total: 0 };
  const idx = body.indexOf("## Dependencies");
  if (idx === -1) return empty;
  const rest = body.slice(idx + "## Dependencies".length);
  const end = rest.indexOf("\n## ");
  const section = end === -1 ? rest : rest.slice(0, end);
  const lines = section.split("\n").filter((line) => line.trim().startsWith("|"));
  if (lines.length < 2) return empty;
  const soft: number[] = [];
  const proseHard: number[] = [];
  let parsed = 0;
  let total = 0;
  for (const line of lines.slice(1)) {
    const cells = line.split("|").map((cell) => cell.trim());
    if (cells.every((cell) => cell === "" || /^:?-{2,}:?$/u.test(cell))) continue; // the separator row
    total += 1;
    const kindAt = cells.findIndex((cell) => KIND_CELL_RE.test(cell));
    if (kindAt === -1) continue; // no kind named: not a dependency row, never harvested
    const deps = [];
    for (let index = 0; index < cells.length; index += 1) {
      if (index === kindAt) continue;
      for (const match of cells[index].matchAll(/#(\d+)/gu)) deps.push(Number(match[1]));
    }
    if (deps.length === 0) continue; // a kind with no dependency is not a dependency
    parsed += 1;
    const hard = /^(hard|block)/iu.test(cells[kindAt]);
    for (const dep of deps) {
      if (hard) {
        if (!proseHard.includes(dep)) proseHard.push(dep);
      } else if (!soft.includes(dep)) {
        soft.push(dep);
      }
    }
  }
  return { soft, proseHard, parsed, total };
}

/** Measured-size hint: declared `(S)/(M)/(L)/(XL)` token first, then surface count. */
export function sizeHint(issue: { title: string; body: string }, surfaces: Set<string>): string {
  // The published token set is S/M/L/XL. An alternation, not a character class:
  // `(X)` is a git status code in plenty of issue bodies on a forge, and a
  // single-letter class also made `(XL)` unreachable.
  const token = /\((XL|S|M|L)\)/u.exec(issue.title) ?? /\((XL|S|M|L)\)/u.exec(issue.body.slice(0, 400));
  if (token) return SIZE_FROM_TOKEN[token[1]];
  if (surfaces.size >= 3) return "heavy";
  if (surfaces.size === 2) return "mixed";
  return "light";
}

/**
 * Triage readiness from the roadmap fix-row status (issue #460, S3, decision
 * D3/D4): a unit is executable only once the lane's triage produced its Tasks
 * (`planned`+), so a row below `planned` marks the issue untriaged. A missing
 * row carries no triage signal — the issue stays unmarked. In practice the
 * only reachable untriaged status is `idea`: `defined`+ implies a unit doc on
 * disk, which makes the issue launched (excluded from every lane).
 *
 * The cell often carries a PR annotation after the status (`done · [#475](…)`,
 * the fix index's own rendering), so the value read is the token before it.
 */
function isTriaged(status: string | undefined, body: string = ""): boolean {
  // An explicit triage decision in the body is the more specific signal (issue
  // #509, S12): a manual `fix-now (high)` verdict outranks a roadmap row that
  // still reads `pending`, and a row at `planned`+ still counts on its own.
  if (BODY_TRIAGE_RE.test(body)) return true;
  if (status === undefined) return true;
  const token = status.split("·")[0].trim();
  return ["planned", "in-progress", "done"].includes(token);
}

/**
 * The roadmap state a lane row's `untriaged` note names (issue #921). The old
 * note said "below planned", which misread the fixes legend's own token:
 * `pending` is *registered, not triaged*, not a row that fell short of a
 * threshold. The note names what the row actually says.
 */
function triageState(status: string | undefined): string {
  const token = String(status ?? "").split("·")[0].trim();
  if (token === "pending") return "roadmap status 'pending' (registered, not triaged)";
  if (token === "") return "no roadmap row";
  return `roadmap status '${token}' (untriaged)`;
}

function slugify(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48).replace(/-+$/, "") || "unit";
}

function worktreeFor(issue: { labels: string[]; number: number; title: string }): string {
  const prefix = issue.labels.includes("bug") ? "fix" : "feat";
  return `${prefix}/${issue.number}-${slugify(issue.title)}`;
}

// ── claims (issue #509, S2/S5) ─────────────────────────────────────────

/**
 * Why a persisted claim no longer stands, or null while it does.
 *
 * The same predicate decides the plan's `claimed` flag and the state's prune,
 * so a reported claim is exactly a dropped one. Every arm is a fact of the
 * inputs: a pre-v3 key names no lane (S2), terminal PR/branch evidence says the
 * unit landed (S3), a closed issue cannot be claimed, and an entry older than
 * `CLAIM_TTL_MS` against the run instant the caller supplies expired (S5).
 *
 * @param {string} key the persisted claim key
 * @param {object} entry the persisted claim
 * @param {{now?: string|number|null, openNumbers?: Set<number>|null, evidence?: Map<number, object>|null}} context
 *   `now` null disables the age arm (a call with no run instant stays
 *   clock-free and byte-identical); `openNumbers` null disables the closure arm.
 * @returns {string|null}
 */
function staleClaimReason(key: string, entry: Record<string, unknown> | null | undefined, { now = null, openNumbers = null, evidence = null }: { now?: string | number | null; openNumbers?: Set<number> | null; evidence?: Map<number, LaunchSlot> | null } = {}): string | null {
  const match = CLAIM_KEY_RE.exec(key);
  if (match === null) return `claim key ${key} is not a v3 (number|lane) key — pre-v3 per-issue claims name no lane`;
  const number = Number(match[1]);
  const slot = evidence?.get(number) ?? null;
  const pr = slot?.pr ?? null;
  if (pr !== null && pr.state !== "OPEN") return `unit landed (PR #${pr.number} ${pr.state})`;
  const branches = slot?.branches ?? [];
  if (pr === null && branches.length > 0 && branches.every((branch) => branch.merged)) {
    return `unit landed (branch ${branches[0].name} merged)`;
  }
  if (openNumbers !== null && !openNumbers.has(number)) return "issue closed since the claim";
  // A claim the operator marked launched whose lane has nothing left on disk is
  // the deleted-worktree case (issue #509, S8): the worktree, its branch and its
  // PR are all gone, so the claim cannot describe a running lane anymore.
  if (entry?.launched_at !== undefined) {
    const openPr = pr !== null && pr.state === "OPEN";
    if (slot?.worktree === null || slot?.worktree === undefined) {
      if (branches.length === 0 && !openPr) {
        return `launched lane has no worktree, branch or open PR left (${entry.worktree ?? "unknown worktree"})`;
      }
    }
  }
  if (now !== null) {
    const nowMs = typeof now === "number" ? now : Date.parse(now);
    const lastSeen = Date.parse(typeof entry?.last_seen === "string" ? entry.last_seen : "");
    if (Number.isFinite(nowMs) && Number.isFinite(lastSeen) && nowMs - lastSeen > CLAIM_TTL_MS) {
      return `last seen ${String(entry?.last_seen)} is older than the ${CLAIM_TTL_MS / 3600000}h claim TTL`;
    }
  }
  return null;
}

/** The issue number a claim key names, or null for foreign data. */
function claimKeyNumber(key: string): number | null {
  const match = CLAIM_KEY_RE.exec(key);
  if (match !== null) return Number(match[1]);
  return /^\d+$/u.test(key) ? Number(key) : null;
}

// ── the plan (pure) ────────────────────────────────────────────────────────

/**
 * Build the batch plan. Pure given its inputs; deterministic for identical
 * inputs (no wall clock anywhere in the document — a run instant, when one is
 * supplied, is an input like any other).
 *
 * @param {{
 *   issues: Array<object>,
 *   root: string,
 *   head: string,
 *   previous?: object | null,
 *   degraded?: string[],
 *   launchEvidence?: Map<number, object> | null,
 *   now?: string | number | null,
 *   openSetKnown?: boolean,
 * }} input
 */
export function buildBatchPlan({
  issues,
  root,
  head,
  previous = null,
  degraded = [],
  relationsKnown = true,
  launchEvidence = null,
  rehearsal = null,
  now = null,
  openSetKnown = true,
}: {
  issues: NormalizedIssue[];
  root: string;
  head: string;
  previous?: Record<string, unknown> | null;
  degraded?: string[];
  relationsKnown?: boolean;
  launchEvidence?: Map<number, LaunchSlot> | null;
  rehearsal?: LaneRehearsal | null;
  now?: string | number | null;
  openSetKnown?: boolean;
}): Record<string, unknown> {
  const degradations: string[] = [...degraded, ...(rehearsal?.degradations ?? [])];
  const openNumbers = new Set<number>(issues.map((i) => i.number));
  const byNumber = new Map<number, NormalizedIssue>(issues.map((i) => [i.number, i]));
  // The project's lane vocabulary, resolved once per run (issue #716): the
  // declared roots from the project config, the shipped ones always, and the
  // project's own tree only while nothing is declared. A config the resolver
  // refuses is a declared degradation, never a silent "undeclared".
  const vocabulary = resolveSurfaceVocabulary({ root });
  degradations.push(...vocabulary.degradations);

  // ── where things live: roadmap state + unit docs on disk ──
  let roadmapText = null;
  try {
    const index = readRoadmapIndex(root);
    roadmapText = index?.text ?? null;
  } catch {
    roadmapText = null;
  }
  if (roadmapText === null) degradations.push("unavailable-roadmap-missing");
  const knownNumbers = new Set<number>();
  /** The roadmap fix-row status per issue number — the triage signal (issue #460, S3). */
  const fixStatusByNumber = new Map<number, string>();
  if (roadmapText !== null) {
    for (const row of roadmapTableRows(roadmapText, "fix")) {
      for (const match of (row[0] ?? "").matchAll(/#(\d+)/g)) knownNumbers.add(Number(match[1]));
      const issueMatch = /#(\d+)/.exec(row[0] ?? "");
      if (issueMatch) fixStatusByNumber.set(Number(issueMatch[1]), (row[2] ?? "").trim());
    }
  }
  const unitDirByIssue = new Map<number, string>();
  for (const dir of listUnitDirs(root)) {
    const match = /(\d+)-/.exec(path.basename(dir));
    if (match) unitDirByIssue.set(Number(match[1]), dir);
  }

  // A target the previous plan saw open and the forge no longer lists is closed
  // — resolved, not an orphan (issue #509, S9). The persisted seen set is the
  // only forge-state evidence available without a call per dependency.
  const closedNumbers = new Set(
    Object.keys(previous?.seen ?? {})
      .map(Number)
      .filter((number) => Number.isInteger(number) && !openNumbers.has(number)),
  );

  const launched: { number: number; evidence: string }[] = [];
  const launchedSurfaces = new Map<number, Set<string>>();
  const launchable: NormalizedIssue[] = [];
  const labelBlocked: { number: number; labels: string[] }[] = [];
  for (const issue of issues) {
    // A hold label wins over every other status (issue #509, S11): the issue is
    // reported as its own category, never batched, never presented as running.
    const labels = BATCH_BLOCKING_LABELS.filter((label) => issue.labels.some((carried) => carried.toLowerCase() === label));
    if (labels.length > 0) {
      labelBlocked.push({ number: issue.number, labels });
      continue;
    }
    const unitDir = unitDirByIssue.get(issue.number);
    // Evidence decides, the unit doc corroborates (issue #509, S3): a merged or
    // parked unit doc on disk is not an in-flight unit.
    const evidenceText = inFlightEvidence(launchEvidence?.get(issue.number) ?? null, unitDir);
    if (evidenceText !== null) {
      launched.push({ number: issue.number, evidence: evidenceText });
      launchedSurfaces.set(issue.number, extractSurfaces(issue.body, vocabulary));
    } else {
      launchable.push(issue);
    }
  }
  labelBlocked.sort((a, b) => a.number - b.number);
  launched.sort((a, b) => a.number - b.number);
  const launchedNumbers = new Set(launched.map((entry) => entry.number));
  const blockedNumbers = new Set(labelBlocked.map((entry) => entry.number));

  // The file claim of every issue: what its body declares, plus what its own
  // branch actually rewrites (issue #509, S4). A directory or a glob claims
  // nothing — expansion is refused (decision D5).
  const fileClaims = new Map<number, string[]>();
  for (const issue of issues) {
    const claims = [
      ...new Set([...extractFileClaims(issue.body), ...(launchEvidence?.get(issue.number)?.files ?? [])]),
    ].sort((a, b) => a.localeCompare(b));
    if (claims.length > 0) fileClaims.set(issue.number, claims);
  }

  const model = new Map<number, IssueModel>();
  // The issues whose surfaces nothing declares (issue #574, S3): the lane they
  // land in is a guess, so the plan says so twice — one degradation per issue
  // and, when a batch carries two or more, one `blind-spot` finding.
  const surfaceUnknown = new Set<number>();
  for (const issue of launchable) {
    const resolved = resolveSurfaces(root, issue, unitDirByIssue.get(issue.number), vocabulary);
    if (resolved.surfaces.size === 0) {
      surfaceUnknown.add(issue.number);
      degradations.push(`surface-unknown-issue-${issue.number}`);
    }
    const surfaceSet = resolved.surfaces.size > 0 ? resolved.surfaces : new Set(["general"]);
    let prose = extractProseDependencies(issue.body);
    if (prose.malformed) {
      // The declared shape is refused (issue #460, S5); what a row still
      // attributes is recovered and the shortfall is declared with its counts
      // (issue #509, S10). Nothing is harvested from a row that names no kind.
      const partial = extractPartialDependencies(issue.body);
      degradations.push(
        `unavailable-prose-dependencies-issue-${issue.number}-${partial.parsed}-of-${partial.total}-rows-undeclared-table-shape`,
      );
      prose = { soft: partial.soft, proseHard: partial.proseHard, malformed: true };
    }
    model.set(issue.number, {
      issue,
      surfaces: [...surfaceSet].sort((a, b) => a.localeCompare(b)),
      softAll: prose.soft,
      proseHard: prose.proseHard,
      size: sizeHint(issue, surfaceSet),
      roadmapStatus: fixStatusByNumber.get(issue.number),
      triaged: isTriaged(fixStatusByNumber.get(issue.number), issue.body),
      soft: [],
      softOrphans: [],
    });
  }
  // A tree-root declaration names every declared child of that tree: it joins
  // their lanes instead of opening a lane of its own, so a broad issue can never
  // run beside the concrete lane it covers (S5, "one lane per surface"). The
  // rule reads the run's own declarations rather than a fixed pair of folder
  // names (issue #716, D6): any key that is a strict prefix of another key is a
  // parent, whatever the project's vocabulary is, and the closure is applied
  // transitively so a grandparent joins its grandchildren too.
  const declaredKeys = new Set<string>();
  for (const row of model.values()) for (const surface of row.surfaces) declaredKeys.add(surface);
  for (const surfaces of launchedSurfaces.values()) for (const surface of surfaces) declaredKeys.add(surface);
  const expand = (surface: string, seen: Set<string> = new Set<string>()): string[] => {
    if (seen.has(surface)) return [surface];
    const children = new Set<string>();
    for (const other of declaredKeys) {
      if (!other.startsWith(`${surface}/`)) continue;
      for (const leaf of expand(other, new Set([...seen, surface]))) children.add(leaf);
    }
    return children.size === 0 ? [surface] : [...children];
  };
  for (const row of model.values()) {
    row.surfaces = [...new Set(row.surfaces.flatMap((surface) => expand(surface)))].sort((a, b) => a.localeCompare(b));
  }
  for (const [number, surfaces] of launchedSurfaces) {
    launchedSurfaces.set(number, new Set([...surfaces].flatMap((surface) => expand(surface))));
  }
  for (const row of model.values()) {
    row.soft = row.softAll.filter((n) => model.has(n));
    // Without a trustworthy open set an absent target is indistinguishable from a
    // closed one, so no orphan is claimed — the shortfall is already degraded
    // (issue #509, S9, decision D9).
    row.softOrphans = openSetKnown
      ? row.softAll.filter(
        (n) => !model.has(n) && !launchedNumbers.has(n) && !blockedNumbers.has(n) && !closedNumbers.has(n) && !knownNumbers.has(n),
      )
      : [];
  }

  // ── claimed surfaces: a live branch's partial coverage (issue #621) ───────
  // The field reports one cause: a branch exists, its diff against the trunk was
  // computed (`filesKnown`), and that diff leaves a declared surface without a
  // file — the case where a merge conflict is still possible. An issue with no
  // branch has nothing to verify, a merged branch cannot conflict, and a diff
  // that could not be computed already degraded; none of those is a row here.
  const filesBySurface = new Map<number, Set<string>>();
  for (const [number, slot] of launchEvidence ?? []) {
    for (const file of slot.files ?? []) {
      const key = surfaceKeyFor(file, vocabulary);
      if (key === null) continue;
      if (!filesBySurface.has(number)) filesBySurface.set(number, new Set<string>());
      (filesBySurface.get(number) as Set<string>).add(key);
    }
  }
  const claimedSurfaceMap = new Map<number, string[]>();
  for (const [number, row] of model) {
    // Nothing was declared → nothing can be reported uncovered: the `general`
    // lane is the guess the `surface-unknown-issue-<n>` degradation already
    // names, never a surface a branch could fail to cover (external verify
    // 2026-11-17, blocker B1).
    if (surfaceUnknown.has(number)) continue;
    if (launchEvidence?.get(number)?.filesKnown !== true) continue;
    const actual = filesBySurface.get(number) ?? new Set();
    const unverified = row.surfaces.filter((surface) => !surfaceCovered(surface, actual));
    if (unverified.length > 0) claimedSurfaceMap.set(number, unverified);
  }

  const findings: { code: string; numbers: number[]; detail: string }[] = [];
  for (const [number, row] of model) {
    const native = byNumber.get(number)?.blockedBy ?? [];
    if (relationsKnown) {
      // The #442 agreement check needs the native relations; without them a
      // mismatch would be indistinguishable from missing data, so the check
      // skips and the degradation above says so.
      for (const target of row.proseHard) {
        if (native.includes(target)) continue;
        findings.push({
          code: "prose-native-mismatch",
          numbers: [number],
          detail: `prose row declares #${target} hard but no native blocked-by exists (the #442 agreement check); the native relation is authoritative`,
        });
      }
    }
    if (row.softOrphans.length > 0) {
      findings.push({
        code: "orphaned-soft-dep",
        numbers: [number],
        detail: `soft dep targets ${row.softOrphans.map((n) => `#${n}`).join(", ")}, which is neither open nor in the location index`,
      });
    }
  }

  // ── batches: hard blockers gate; soft deps only order (after the layers) ──
  const batchOf = new Map<number, number>();
  const unmetByIssue = new Map<number, number[]>();
  const inFlightByIssue = new Map<number, number[]>();
  const ready: number[] = [];
  for (const [number, row] of model) {
    const native = byNumber.get(number)?.blockedBy ?? [];
    // A blocker whose unit doc is on disk is open and in flight: it gates the
    // issue but no batch will ever contain it, so it is a state to report —
    // never an unresolvable wait (S7).
    const inFlight = native.filter((b) => launchedNumbers.has(b));
    const unmet = native.filter((b) => openNumbers.has(b) && !launchedNumbers.has(b) && b !== number);
    inFlightByIssue.set(number, inFlight);
    unmetByIssue.set(number, unmet);
    if (unmet.length === 0 && inFlight.length === 0) ready.push(number);
  }
  /** The earliest batch an issue may occupy — raised by the overlap pass (#854). */
  const floors = new Map<number, number>();
  /** Why an issue waits a batch: the partners and the files its claims intersect. */
  const overlapDefers = new Map<number, { partners: Set<number>; files: Set<string> }>();

  /**
   * Re-derive `batchOf` from the hard-blocker layers, the floors and both
   * ordering fixpoints (issue #854).
   *
   * A floor is the earliest batch an issue may occupy; the overlap pass raises
   * one when a colliding pair cannot run together. Both orderings are then
   * applied over the resulting batch numbers — a dependent never lands in the
   * same batch as its hard blocker and never before a soft-dep target — so a
   * deferral drags its dependants along instead of leaving them ahead of it.
   * Any new batch-assignment rule belongs here: mutating `batchOf` after this
   * point breaks those two invariants silently.
   */
  const assignBatches = () => {
    batchOf.clear();
    // Longest-path layering: a batch is one step after its last hard blocker.
    const layerOf = new Map<number, number>();
    let current: number[] = [...ready];
    let level = 0;
    while (current.length > 0) {
      level += 1;
      for (const number of current) layerOf.set(number, level);
      const next: number[] = [];
      for (const [number, unmet] of unmetByIssue) {
        if (layerOf.has(number)) continue;
        if ((inFlightByIssue.get(number) ?? []).length > 0) continue;
        if (unmet.every((b) => layerOf.has(b))) next.push(number);
      }
      current = next;
    }
    for (const [number, layer] of layerOf) batchOf.set(number, Math.max(layer, floors.get(number) ?? 0));
    // Both orderings, to a fixpoint over the gross batch numbers.
    let moved = true;
    let guard = 0;
    while (moved && guard < 1000) {
      moved = false;
      guard += 1;
      for (const [number, row] of model) {
        if (!batchOf.has(number)) continue;
        let needed = batchOf.get(number) as number;
        for (const blocker of unmetByIssue.get(number) ?? []) {
          const blockerBatch = batchOf.get(blocker);
          if (blockerBatch !== undefined && blockerBatch >= needed) needed = blockerBatch + 1;
        }
        for (const target of row.soft ?? []) {
          const targetBatch = batchOf.get(target);
          if (targetBatch !== undefined && targetBatch > needed) needed = targetBatch;
        }
        if (needed !== batchOf.get(number)) {
          batchOf.set(number, needed);
          moved = true;
        }
      }
    }
  };
  assignBatches();

  // A wait behind an in-flight unit is a state, not a cycle (issue #866): the
  // unit is already running, so no batch can contain it and the issue it gates
  // cannot be layered now. Every issue waiting on it — directly or
  // transitively — inherits that state instead of reading as an unresolvable
  // wait. A genuine loop, and anything downstream of it, still reaches no
  // in-flight unit, so it stays `cycle`: nothing here suppresses cycles while
  // work is in flight.
  const deferred = new Set<number>(
    [...inFlightByIssue.entries()].filter(([, inFlight]) => inFlight.length > 0).map(([number]) => number),
  );
  let grew = true;
  while (grew) {
    grew = false;
    for (const [number, unmet] of unmetByIssue) {
      if (deferred.has(number) || batchOf.has(number)) continue;
      if (unmet.length > 0 && unmet.every((blocker) => deferred.has(blocker))) {
        deferred.add(number);
        grew = true;
      }
    }
  }
  const unresolvable = [...model.keys()].filter((number) => !batchOf.has(number) && !deferred.has(number)).sort((a, b) => a - b);
  if (unresolvable.length > 0) {
    findings.push({
      code: "cycle",
      numbers: unresolvable,
      detail: "cyclic (or cycle-downstream) blocked-by wait — no batch can ever satisfy it",
    });
  }

  // ── cross-lane file overlap serializes (issue #854) ───────────────────
  // #449's condition is a collision-free *plan*, so a pair the plan presents as
  // parallel lanes cannot simply be reported beside that presentation: one
  // member waits one batch. The pass reads exactly what `parallelPairs` reads —
  // batch membership, lane disjointness (`model[].surfaces`) and `fileClaims` —
  // and the higher-numbered member is the one that waits, so a newly filed issue
  // never displaces a row an earlier plan already published (decision D2).
  // Overlap with a unit already in flight is deliberately NOT serialized: the
  // planner cannot move work that is running, so `parallelPairs` keeps reporting
  // those pairs as `file-overlap` findings.
  const sharesNoSurface = (left: number, right: number): boolean => {
    const rightSurfaces = new Set<string>(model.get(right)?.surfaces ?? []);
    return !(model.get(left)?.surfaces ?? []).some((surface: string) => rightSurfaces.has(surface));
  };
  for (let round = 0; ; round += 1) {
    const byBatch = new Map<number, number[]>();
    for (const [number, batch] of batchOf) {
      if (!byBatch.has(batch)) byBatch.set(batch, []);
      (byBatch.get(batch) as number[]).push(number);
    }
    const collisions = [];
    for (const members of [...byBatch.values()].map((numbers) => numbers.sort((a, b) => a - b))) {
      for (let i = 0; i < members.length; i += 1) {
        for (let j = i + 1; j < members.length; j += 1) {
          const [left, right] = [members[i], members[j]];
          if (!sharesNoSurface(left, right)) continue;
          const shared = (fileClaims.get(left) ?? []).filter((file) => (fileClaims.get(right) ?? []).includes(file));
          if (shared.length > 0) collisions.push({ left, right, shared });
        }
      }
    }
    // Each round raises a floor by at least one batch, so the pass terminates;
    // the guard is the honest stop for a cascade longer than the work graph, and
    // a pair it cannot settle stays a `file-overlap` finding below.
    if (collisions.length === 0 || round > model.size) break;
    for (const { left, right, shared } of collisions) {
      const victim = right;
      floors.set(victim, Math.max(floors.get(victim) ?? 0, (batchOf.get(victim) as number) + 1));
      const entry = overlapDefers.get(victim) ?? { partners: new Set(), files: new Set() };
      entry.partners.add(left);
      for (const file of shared) entry.files.add(file);
      overlapDefers.set(victim, entry);
    }
    assignBatches();
  }

  // ── cohesion-aware lane refinement (issue #865) ───────────────────────
  // #449's lane model presents one lane per surface, so every occupant of a
  // surface serializes even when its file tokens are disjoint. The cohesion
  // pass refines each lane into the collision-free sub-groups its token sets
  // prove out: members whose claims never intersect may run in the same wave,
  // each sub-group in its own lane row. A token claimed by three or more
  // lane-mates is a hub (issue #865's threshold) — its claimants keep one
  // serial lane with the hub named, because the probe's measured lift came
  // from serializing the hub and splitting off the rest. An issue with no
  // file claims (untokenizable) is held to its lane key: never split, never
  // dropped. Determinism (S4): token sets are the same `fileClaims` the
  // overlap pass reads and nothing here calls an LLM or the network.
  const cohesionSplit = refineLanesByCohesion({ model, batchOf, fileClaims, overlapDefers });

  // ── lifecycle delta vs the previous plan (issue #460, S2) ────────────
  // The state file's `seen` map is the last-seen open-issue set; every run
  // reports what changed, so a closed blocker or a fresh issue is never
  // silent. A state file from before v2 carries no `seen` — the first run
  // then reports every open issue as newly seen (a declared, honest delta).
  const previousSeen = (previous?.seen ?? {}) as Record<string, Record<string, unknown>>;
  const new_issues = issues
    .filter((issue) => previousSeen[String(issue.number)] === undefined)
    .map((issue) => ({ number: issue.number, title: issue.title }));
  const closed_since = Object.entries(previousSeen)
    .filter(([key]) => !openNumbers.has(Number(key)))
    .map(([key, entry]) => ({
      number: Number(key),
      title: typeof entry?.title === "string" && entry.title !== "" ? entry.title : `#${key}`,
      batch: Number.isInteger(entry?.batch) ? entry.batch : null,
      lane: typeof entry?.lane === "string" && entry.lane !== "" ? entry.lane : null,
      last_seen: typeof entry?.last_seen === "string" && entry.last_seen !== "" ? entry.last_seen : "unknown",
    }))
    .sort((a, b) => a.number - b.number);

  const numbersByBatch = new Map<number, number[]>();
  for (const number of [...batchOf.keys()].sort((a, b) => a - b)) {
    const batch = batchOf.get(number) as number;
    if (!numbersByBatch.has(batch)) numbersByBatch.set(batch, []);
    (numbersByBatch.get(batch) as number[]).push(number);
  }
  const normalized = [...numbersByBatch.entries()].sort((a, b) => a[0] - b[0]);
  // The document renumbers batches 1..N; the caveat strings must name the
  // document's batch numbers, so map the internal batch ids onto them.
  const documentBatchOf = new Map<number, number>(normalized.map(([original], index) => [original, index + 1]));
  const batches = normalized.map(([original, numbers], index) => ({
    n: index + 1,
    lanes: buildLanes(numbers, model, launched, launchedSurfaces, claimedSurfaceMap, {
      batchOf,
      documentBatchOf,
      documentBatch: index + 1,
      openNumbers,
      launchedNumbers,
      openSetKnown,
      overlapDefers,
      cohesionSplit,
    }),
  }));

  const blocked: { number: number; blockers: number[]; reason: string }[] = [];
  for (const number of [...unmetByIssue.keys()].sort((a, b) => a - b)) {
    const unmet = unmetByIssue.get(number) as number[];
    const inFlight = inFlightByIssue.get(number) ?? [];
    if (unmet.length === 0 && inFlight.length === 0) continue;
    const blockers = [...new Set([...unmet, ...inFlight])].sort((a, b) => a - b);
    const inFlightNote = inFlight.length > 0 ? ", unit in flight" : "";
    blocked.push({ number, blockers, reason: `blocked-by ${blockers.join(", ")} (open${inFlightNote})` });
  }

  findings.sort((a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : a.numbers[0] - b.numbers[0]));

  // Claimed lanes from the previous run's persisted state, keyed `(issue, lane)`
  // and honored only while the claim still stands (issue #509, S2/S5). Every
  // claim that does not stand is reported, so a stale entry is visible once
  // instead of silently coloring the plan.
  const previousClaims = (previous?.claimed ?? {}) as Record<string, Record<string, unknown>>;
  const liveClaims = new Set<string>();
  for (const [key, entry] of Object.entries(previousClaims)) {
    const reason = staleClaimReason(key, entry, { now, openNumbers, evidence: launchEvidence });
    if (reason !== null) {
      const number = claimKeyNumber(key);
      if (number !== null) findings.push({ code: "stale-claim", numbers: [number], detail: `claim ${key}: ${reason}; the claim is dropped` });
      continue;
    }
    liveClaims.add(key);
  }
  // A batch whose issues declare no surface cannot be shown parallel-safe
  // (issue #574, S3, decision D8): two or more blind rows in one batch are the
  // finding, because the plan is presenting lanes it never verified.
  for (const batch of batches) {
    const blind = [...new Set<number>(batch.lanes.flatMap((lane) => lane.issues.map((row: LaneRow) => row.number)))].filter((number) =>
      surfaceUnknown.has(number),
    );
    if (blind.length < 2) continue;
    findings.push({
      code: "blind-spot",
      numbers: blind.sort((a, b) => a - b),
      detail: `batch ${batch.n} carries ${blind.length} issues that declare no surface — the batch cannot be shown parallel-safe; run them serially`,
    });
  }
  // File-level overlap across the pairs the plan presents as running in
  // parallel (issue #509, S4): two rows of one batch on different lanes, two
  // in-flight units on disjoint surfaces, and an in-flight unit beside a
  // batch-1 lane. A same-lane pair already serializes, so it is never a
  // finding; a batched issue contributes what its body declares, an in-flight
  // unit what its branch actually rewrites. A row the overlap pass deferred is
  // paired like a batch-1 row: nothing sequences its new batch after work
  // already running, so leaving it out would let the deferral hide a real
  // overlap instead of serializing it (external verify 2026-12-06, B1).
  for (const [left, right, where] of parallelPairs(batches, launched, launchedSurfaces, overlapDefers)) {
    const leftFiles = fileClaims.get(left) ?? [];
    const rightFiles = fileClaims.get(right) ?? [];
    const shared = leftFiles.filter((file) => rightFiles.includes(file));
    if (shared.length === 0) continue;
    const named = shared.slice(0, 5).join(", ");
    const rest = shared.length > 5 ? ` (+${shared.length - 5} more)` : "";
    findings.push({
      code: "file-overlap",
      numbers: [left, right].sort((x, y) => x - y),
      detail: `both modify: ${named}${rest} — ${where}`,
    });
  }
  // ── co-live lane rehearsal (issue #866) ────────────────────────────────
  // Every co-live pair of live lane branches was rehearsed with headless
  // `git merge-tree`; a pair whose branches genuinely conflict is one
  // `lane-probe` finding naming both partners, the conflicting paths and the
  // recommended merge order (the lower-numbered issue lands first — the
  // direction the overlap pass serializes, so a newly filed issue never
  // displaces a published row). Findings only: nothing here writes a branch.
  for (const pair of rehearsal?.pairs ?? []) {
    if (pair.status !== "conflict") continue;
    if (!launchedNumbers.has(pair.left) || !launchedNumbers.has(pair.right)) continue;
    const numbers = [pair.left, pair.right].sort((a, b) => a - b);
    const named = pair.paths.slice(0, 5).join(", ");
    const rest = pair.paths.length > 5 ? ` (+${pair.paths.length - 5} more)` : "";
    findings.push({
      code: "lane-probe",
      numbers,
      detail: `branches ${pair.left_branch} and ${pair.right_branch} conflict on ${named}${rest} — recommended merge order: #${numbers[0]} before #${numbers[1]}`,
    });
  }
  findings.sort(
    (a, b) =>
      (a.code < b.code ? -1 : a.code > b.code ? 1 : 0)
      || a.numbers[0] - b.numbers[0]
      || (a.numbers[1] ?? 0) - (b.numbers[1] ?? 0)
      || (a.detail < b.detail ? -1 : a.detail > b.detail ? 1 : 0),
  );

  const plan = {
    contract: "agentic-workflow/batch-plan",
    version: 4,
    schema: "batch-plan@4",
    source_revision: head,
    degraded: degradations.sort((a, b) => a.localeCompare(b)),
    batches,
    blocked,
    launched,
    label_blocked: labelBlocked,
    findings,
    new_issues,
    closed_since,
    summary: {
      open_issues: issues.length,
      batched: batchOf.size,
      blocked: blocked.length,
      launched: launched.length,
      findings: findings.length,
      batches: batches.length,
      label_blocked: labelBlocked.length,
    },
  };
  for (const lane of (plan.batches as { lanes: { issues: { number: number; lane: string; claimed?: boolean }[] }[] }[]).flatMap((batch) => batch.lanes)) {
    for (const row of lane.issues) {
      if (liveClaims.has(claimedKey(row.number, row.lane))) row.claimed = true;
    }
  }
  return plan;
}

/** Group one batch's issues into lanes — one lane per surface, soft-ordered. */
/**
 * The hub threshold (issue #865): a file token claimed by three or more
 * lane-mates keeps its claimants serialized in one lane with the hub named.
 */
const COHESION_HUB_THRESHOLD = 3;

/**
 * Refine each `(batch, surface)` lane group into its collision-free sub-groups
 * (issue #865). Two lane-mates whose file claims never intersect run in the
 * same wave, so the group splits into the sub-groups its token sets prove out
 * instead of serializing whole.
 *
 * The group's hub tokens — a file claimed by three or more lane-mates — keep
 * their claimants as one serial sub-group with the hub named; the members that
 * claim no hub form their own sub-groups, greedily coloured so no sub-group
 * lane holds a colliding pair. An untokenizable issue (no file claims) is held
 * to the lane key and joins the hub's sub-group (or the first sub-group when
 * there is no hub) — never dropped. A group with nothing to split stays whole,
 * so the change is strictly additive.
 *
 * Deterministic (S4): the same `fileClaims` the overlap pass reads, an ordered
 * greedy walk, no LLM and no network.
 *
 * @returns {Map<number, object[]>} batch id → refined lane entries
 */
function refineLanesByCohesion({ model, batchOf, fileClaims, overlapDefers }: {
  model: Map<number, IssueModel>;
  batchOf: Map<number, number>;
  fileClaims: Map<number, string[]>;
  overlapDefers: Map<number, { partners: Set<number>; files: Set<string> }>;
}): Map<number, { surface: string; entries: CohesionEntry[] }[]> {
  const byBatch = new Map<number, number[]>();
  for (const [number, batch] of batchOf) {
    if (!byBatch.has(batch)) byBatch.set(batch, []);
    (byBatch.get(batch) as number[]).push(number);
  }
  const refined = new Map<number, { surface: string; entries: CohesionEntry[] }[]>();
  for (const [batch, numbers] of byBatch) {
    // A row the overlap pass deferred left the batch's lane group, so it is
    // never part of the cohesion colouring — it is presented in its own lane
    // with its `file-overlap` reason and its own position.
    const material = new Set<number>(numbers.filter((n: number) => !overlapDefers?.has(n)));
    if (material.size < 2) continue;
    for (const surface of new Set<string>([...material].flatMap((n: number) => model.get(n)?.surfaces ?? []))) {
      const members = [...material].filter((n: number) => (model.get(n)?.surfaces ?? []).includes(surface)).sort((a: number, b: number) => a - b);
      if (members.length < 2) continue;
      const claimsOf = (number: number): string[] => fileClaims.get(number) ?? [];
      const shared = (left: number, right: number): boolean => {
        const rightFiles = new Set<string>(claimsOf(right));
        return claimsOf(left).some((file) => rightFiles.has(file));
      };
      const tokenizable = members.filter((n: number) => claimsOf(n).length > 0);
      const untokenizable = members.filter((n: number) => claimsOf(n).length === 0);
      // Hub tokens: claimed by three or more lane-mates (issue #865's threshold).
      const claimantsByFile = new Map<string, Set<number>>();
      for (const number of tokenizable) {
        for (const file of claimsOf(number)) {
          if (!claimantsByFile.has(file)) claimantsByFile.set(file, new Set<number>());
          (claimantsByFile.get(file) as Set<number>).add(number);
        }
      }
      const hubs = [...claimantsByFile.entries()]
        .filter(([, claimants]) => claimants.size >= COHESION_HUB_THRESHOLD)
        .map(([file]) => file)
        .sort((a, b) => a.localeCompare(b));
      const hubMembers = tokenizable.filter((n: number) => claimsOf(n).some((file: string) => hubs.includes(file)));
      const free = tokenizable.filter((n: number) => !hubMembers.includes(n));
      // A hub claimant that collides with a non-hub member outside the hub set
      // cannot be serialized in the hub sub-group without presenting a
      // colliding pair: that case is out of the automatic split (hub-dropping
      // is default-off, S3), so the lane stays whole.
      const hubCollidesOutside = hubMembers.some((claimant: number) => free.some((other: number) => shared(claimant, other)));
      if (hubCollidesOutside) continue;
      const groups: number[][] = [];
      if (hubMembers.length > 0) groups.push([...hubMembers]);
      // Greedy colouring: a member joins the first open sub-group it COLLIDES
      // with (that pair serializes inside one lane, ordered, so it is never a
      // file-overlap finding); a member that collides with no open sub-group
      // opens its own, so provably disjoint members land in separate parallel
      // sub-groups instead of being fused into one serial lane (#865 S1, B1).
      const colour = (pool: number[]): number[][] => {
        const buckets: number[][] = [];
        for (const number of pool) {
          const bucket = buckets.find((group) => group.some((peer) => shared(number, peer)));
          if (bucket === undefined) buckets.push([number]);
          else bucket.push(number);
        }
        return buckets;
      };
      groups.push(...colour(free));
      // Untokenizable issues have no claims to prove them apart: they join the
      // hub sub-group when the lane has hubs, else the first sub-group.
      if (groups.length === 0) groups.push([...untokenizable]);
      else for (const number of untokenizable) groups[0].push(number);
      // Strictly additive: a cohesion split only earns lane rows when it holds
      // two or more sub-groups. A single sub-group that is today's whole lane is
      // never re-labelled — the lane stays exactly as it was. A two-member
      // disjoint lane (no hub, no untokenizable member) is today's whole lane
      // in its serial form (#449 S5), so it never splits: the lift the probe
      // measured needs a hub or a third member to break a serial chain.
      if (groups.length < 2) continue;
      if (members.length < 3 && untokenizable.length === 0 && hubs.length === 0) continue;
      const entries = groups.map((group) => {
        const sorted = [...group].sort((a, b) => a - b);
        const carriesHub = hubs.length > 0 && hubMembers.some((n: number) => sorted.includes(n));
        return { members: sorted, groupLabel: "", hubs: carriesHub ? hubs : [], subIndex: 0 };
      });
      // Deterministic presentation: by the sub-group's lowest issue number.
      entries.sort((a, b) => a.members[0] - b.members[0]);
      entries.forEach((entry, index) => {
        entry.groupLabel = groupLabel(surface, index);
        entry.subIndex = index;
      });
      if (!refined.has(batch)) refined.set(batch, []);
      (refined.get(batch) as { surface: string; entries: CohesionEntry[] }[]).push({ surface, entries });
    }
  }
  return refined;
}

/** A sub-group's stable surface key: the declared surface plus its ordered index. */
function groupLabel(surface: string, index: number): string {
  return `${surface}#${index + 1}`;
}

/**
 * One lane row per sub-group: a split lane's `surface` carries the sub-group
 * index (`docs#1`, `docs#2`), so every lane row in the wave is distinguishable
 * and the row's `lane` names its sub-group. The schema's surface-key regex
 * admits it. The cross-lane `file-overlap` pairs stay checked against the
 * sub-group the members actually occupy (never the whole group).
 */
function buildSplitLanes(surface: string, entries: CohesionEntry[], model: Map<number, IssueModel>, claimedSurfaceMap: Map<number, string[]>, args: LaneArgs): Lane[] {
  const lanes: Lane[] = [];
  for (const entry of entries) {
    const ordered = entry.members.slice().sort((a: number, b: number) => {
      if ((model.get(a)?.soft ?? []).includes(b)) return 1;
      if ((model.get(b)?.soft ?? []).includes(a)) return -1;
      return a - b;
    });
    const rows = buildLaneRows(entry.groupLabel, ordered, model, claimedSurfaceMap, {
      ...args,
      cohesion: {
        groupLabel: entry.groupLabel,
        subIndex: entry.subIndex,
        total: entries.length,
        hubs: entry.hubs,
      },
    });
    lanes.push({ surface: entry.groupLabel, occupied_by: rows.occupiedBy, size_hint: rows.sizeHint, issues: rows.issues });
  }
  return lanes;
}

function buildLanes(
  numbers: number[],
  model: Map<number, IssueModel>,
  launched: { number: number; evidence: string }[],
  launchedSurfaces: Map<number, Set<string>>,
  claimedSurfaceMap: Map<number, string[]>,
  { batchOf, documentBatchOf, documentBatch, openNumbers, launchedNumbers, openSetKnown, overlapDefers, cohesionSplit }: {
    batchOf: Map<number, number>;
    documentBatchOf: Map<number, number>;
    documentBatch: number;
    openNumbers: Set<number>;
    launchedNumbers: Set<number>;
    openSetKnown: boolean;
    overlapDefers: Map<number, { partners: Set<number>; files: Set<string> }>;
    cohesionSplit: Map<number, { surface: string; entries: CohesionEntry[] }[]>;
  },
): Lane[] {
  const bySurface = new Map<string, number[]>();
  for (const number of numbers) {
    const row = model.get(number);
    if (!row) continue;
    for (const surface of row.surfaces) {
      // An issue spanning several surfaces serializes in each of them — one
      // lane per surface, so a multi-surface issue blocks both lanes.
      if (!bySurface.has(surface)) bySurface.set(surface, []);
      (bySurface.get(surface) as number[]).push(number);
    }
  }
  const lanes: Lane[] = [];
  for (const [surface, occupants] of [...bySurface.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const unique = [...new Set(occupants)];
    const args = { batchOf, documentBatchOf, documentBatch, openNumbers, launchedNumbers, openSetKnown, overlapDefers };
    const batch = batchOf.get(unique[0] as number) as number;
    const split = cohesionSplit?.get(batch)?.find((entry) => entry.surface === surface);
    if (split !== undefined) {
      lanes.push(...buildSplitLanes(surface, split.entries, model, claimedSurfaceMap, args).map((lane) => ({
        ...lane,
        occupied_by: laneOccupiedBy(surface, launched, launchedSurfaces),
      })));
      continue;
    }
    const rows = buildLaneRows(surface, unique.slice().sort((a, b) => {
      if ((model.get(a)?.soft ?? []).includes(b)) return 1;
      if ((model.get(b)?.soft ?? []).includes(a)) return -1;
      return a - b;
    }), model, claimedSurfaceMap, args);
    lanes.push({
      surface,
      occupied_by: laneOccupiedBy(surface, launched, launchedSurfaces),
      size_hint: rows.sizeHint,
      issues: rows.issues,
    });
  }
  return lanes;
}

function buildLaneRows(surface: string, unique: number[], model: Map<number, IssueModel>, claimedSurfaceMap: Map<number, string[]>, { batchOf, documentBatchOf, documentBatch, openNumbers, launchedNumbers, openSetKnown, overlapDefers, cohesion }: {
  batchOf: Map<number, number>;
  documentBatchOf: Map<number, number>;
  documentBatch: number;
  openNumbers: Set<number>;
  launchedNumbers: Set<number>;
  openSetKnown: boolean;
  overlapDefers: Map<number, { partners: Set<number>; files: Set<string> }>;
  cohesion?: { groupLabel: string; subIndex: number; total: number; hubs: string[] } | undefined;
}): { issues: LaneRow[]; sizeHint: string; occupiedBy: string | null } {
  const issues: LaneRow[] = unique.map((number, index) => {
    const row = model.get(number) as IssueModel;
    const softTarget = (row.soft ?? []).find((t) => unique.includes(t) && unique.indexOf(t) < index);
    // Cross-lane soft-dep caveat (issue #460, S4, decision D2): an open
    // soft dep the plan does not deliver strictly before this issue —
    // same-batch other-lane, same-batch later in the lane, or unbatched —
    // is an input the issue starts without.
    const undelivered = [];
    for (const target of row.softAll) {
      if (target === number) continue;
      if (!openSetKnown) {
        // The open set is unavailable, so no target can be called resolved: the
        // issue's inputs are unverified, not satisfied (issue #509, S9).
        undelivered.push(`#${target} (state unknown — the open set is unavailable)`);
        continue;
      }
      if (!openNumbers.has(target)) continue;
      const targetDocumentBatch = batchOf.get(target) !== undefined ? documentBatchOf.get(batchOf.get(target) as number) : undefined;
      if (targetDocumentBatch !== undefined && targetDocumentBatch < documentBatch) continue;
      if (targetDocumentBatch === documentBatch) {
        const targetIndex = unique.indexOf(target);
        if (targetIndex !== -1 && targetIndex < index) continue;
      }
      const state = launchedNumbers.has(target)
        ? "in flight"
        : targetDocumentBatch !== undefined
          ? `batch ${targetDocumentBatch}`
          : "blocked";
      undelivered.push(`#${target} (${state})`);
    }
    const parts = [];
    if (index > 0) {
      // A cohesion sub-group already states its serial order inside the group;
      // the surface-share clause stays for every unsplit lane as before.
      if (cohesion !== undefined) {
        if (softTarget !== undefined) parts.push(`soft dep on #${softTarget} in the same lane`);
      } else {
        parts.push(
          softTarget !== undefined
            ? `soft dep on #${softTarget} in the same lane`
            : `shares the ${surface} lane; serializes after #${unique[index - 1]}`,
        );
      }
    }
    if (!row.triaged) {
      parts.push(`no triage yet (${triageState(row.roadmapStatus)}) — scope undetermined; co-scheduling provisional until the lane's triage runs`);
    }
    if (undelivered.length > 0) parts.push(`open soft deps: ${undelivered.join(", ")}`);
    // A row the overlap pass moved says so (issue #854): the plan never
    // presents a deferral as if the issue had always belonged here.
    const overlap = overlapDefers?.get(number);
    if (overlap !== undefined) {
      const partners = [...overlap.partners].sort((a, b) => a - b).map((n) => `#${n}`);
      const files = [...overlap.files].sort((a, b) => a.localeCompare(b));
      const named = files.slice(0, 5).join(", ");
      const rest = files.length > 5 ? ` (+${files.length - 5} more)` : "";
      parts.push(`serialized across batches — the file claims intersect ${partners.join(", ")} on ${named}${rest}`);
    }
    // A row a cohesion sub-group carries says so (issue #865): the split names
    // the sub-group, and a hub sub-group names the hub token that gated it.
    const group = cohesion;
    let cohesionReason;
    if (group !== undefined) {
      if (group.hubs.length > 0) {
        cohesionReason = `hub ${group.hubs.slice(0, 5).join(", ")} — serialized in sub-group ${group.groupLabel}`;
        if (index > 0) cohesionReason += `, in order after #${unique[index - 1]}`;
      } else {
        cohesionReason = `sub-group ${group.groupLabel} — token-disjoint from the other lanes in this batch`;
        if (index > 0) cohesionReason += `; serializes after #${unique[index - 1]}`;
      }
    }
    let reason;
    if (overlap !== undefined) {
      // The deferral is why this row sits where it does: it left batch 1
      // because its file claims intersect an earlier lane's, so that cause is
      // the kind whatever else the row also notes — an undetermined scope
      // (`triaged: false`) or an open soft dep stays in the detail, which is
      // the half that keeps nothing hidden (external verify 2026-12-06, B2).
      reason = { kind: "file-overlap", detail: parts.join("; ") };
    } else if (cohesionReason !== undefined && group !== undefined) {
      // A cohesion sub-group row declares the split first; the rest of the
      // row's caveats stay in the detail so nothing is hidden.
      const detail = [cohesionReason, ...parts].filter((part) => part !== "").join("; ");
      reason = { kind: "cohesion-split", detail };
    } else if (!row.triaged && index === 0) {
      reason = { kind: "untriaged", detail: parts.join("; ") };
    } else if (undelivered.length > 0) {
      reason = { kind: "soft-deps-open", detail: parts.join("; ") };
    } else if (!row.triaged) {
      reason = { kind: "untriaged", detail: parts.join("; ") };
    } else if (index === 0) {
      reason = { kind: "satisfied-inputs", detail: "no open blockers; surface free" };
    } else if (softTarget !== undefined) {
      reason = { kind: "soft-ordered", detail: parts.join("; ") };
    } else {
      reason = { kind: "surface-conflict", detail: parts.join("; ") };
    }
    return {
      number,
      title: row.issue.title,
      lane: surface,
      worktree: worktreeFor(row.issue),
      command: `/unit-lane --from-issue ${number}`,
      reason,
      size_hint: row.size,
      ...(row.triaged ? {} : { triaged: false }),
      ...(claimedSurfaceMap.has(number) ? { claimed_surface: claimedSurfaceMap.get(number) } : {}),
    };
  });
  const laneHint = issues.reduce((max, issue) => Math.max(max, SIZE_ORDER[issue.size_hint]), 0);
  return { issues, sizeHint: Object.keys(SIZE_ORDER)[laneHint], occupiedBy: null };
}

/** The in-flight unit dir of a launched issue whose surfaces overlap this lane's. */
function laneOccupiedBy(surface: string, launched: { number: number; evidence: string }[], launchedSurfaces: Map<number, Set<string>>): string | null {
  for (const entry of launched) {
    const surfaces = launchedSurfaces.get(entry.number) ?? new Set();
    if (surfaces.has(surface) || (surface === "general" && surfaces.size === 0)) return entry.evidence;
  }
  return null;
}

/**
 * The pairs the plan presents as running in parallel (issue #509, S4): two rows
 * of one batch on different lanes, two in-flight units, an in-flight unit beside
 * batch 1's lanes, and an in-flight unit beside a row the overlap pass deferred
 * past batch 1 (issue #854). A pair sharing a surface is excluded — one lane
 * already serializes it, and `occupied_by` names the occupant.
 *
 * @returns {Array<[number, number, string]>} `[left, right, where]`, deduped
 */
function parallelPairs(batches: { n: number; lanes: Lane[] }[], launched: { number: number; evidence: string }[], launchedSurfaces: Map<number, Set<string>>, overlapDefers: Map<number, { partners: Set<number>; files: Set<string> }>): [number, number, string][] {
  const surfacesOf = new Map<number, Set<string>>();
  const add = (number: number, surface: string): void => {
    if (!surfacesOf.has(number)) surfacesOf.set(number, new Set<string>());
    (surfacesOf.get(number) as Set<string>).add(surface);
  };
  // A cohesion sub-group lane key (`docs#2`, issue #865) is the declared
  // surface plus the sub-group index: the occupant's declared surface is the
  // base key, so a sub-group lane still shares its surface with an in-flight
  // unit on that surface (the pair is not presented parallel) and two
  // sub-groups of one split lane are provably disjoint (the split proved it)
  // — neither is a file-overlap finding.
  const baseSurface = (surface: string): string => {
    const cut = surface.lastIndexOf("#");
    return cut > 0 ? surface.slice(0, cut) : surface;
  };
  for (const batch of batches) {
    for (const lane of batch.lanes) for (const row of lane.issues) add(row.number, baseSurface(lane.surface));
  }
  for (const entry of launched) {
    const surfaces = launchedSurfaces.get(entry.number) ?? new Set();
    if (surfaces.size === 0) add(entry.number, "general");
    else for (const surface of surfaces) add(entry.number, surface);
  }
  const sharesSurface = (a: number, b: number): boolean => {
    const right = surfacesOf.get(b) ?? new Set(["general"]);
    return [...(surfacesOf.get(a) ?? new Set(["general"]))].some((surface) => right.has(surface));
  };

  const pairs: [number, number, string][] = [];
  const seen = new Set<string>();
  const push = (a: number, b: number, where: string): void => {
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (seen.has(key) || sharesSurface(a, b)) return;
    seen.add(key);
    pairs.push([a, b, where]);
  };
  for (const batch of batches) {
    for (let i = 0; i < batch.lanes.length; i += 1) {
      for (let j = i + 1; j < batch.lanes.length; j += 1) {
        for (const left of batch.lanes[i].issues) {
          for (const right of batch.lanes[j].issues) {
            push(left.number, right.number, `lanes ${batch.lanes[i].surface} and ${batch.lanes[j].surface} run in parallel in batch ${batch.n}`);
          }
        }
      }
    }
  }
  for (let i = 0; i < launched.length; i += 1) {
    for (let j = i + 1; j < launched.length; j += 1) {
      push(launched[i].number, launched[j].number, "both units are in flight on disjoint surfaces");
    }
  }
  const first = batches[0];
  if (first !== undefined) {
    for (const entry of launched) {
      for (const lane of first.lanes) {
        for (const row of lane.issues) {
          push(entry.number, row.number, `the unit in flight and batch 1's ${lane.surface} lane run in parallel`);
        }
      }
    }
  }
  // A deferred row left batch 1, so the loop above no longer reaches it — but a
  // later batch still runs beside work already in flight, and the finding it had
  // at batch 1 does not stop being true because the plan moved the row
  // (external verify 2026-12-06, B1).
  if (overlapDefers !== undefined && overlapDefers.size > 0) {
    for (const batch of batches) {
      for (const lane of batch.lanes) {
        for (const row of lane.issues) {
          if (!overlapDefers.has(row.number)) continue;
          for (const entry of launched) {
            push(
              entry.number,
              row.number,
              `the unit in flight and batch ${batch.n}'s ${lane.surface} lane run in parallel — #${row.number} was deferred there by the file-overlap pass`,
            );
          }
        }
      }
    }
  }
  return pairs;
}

// ── state (the single write path) ────────────────────────────────────────

/** Open unit dirs under docs/fix/ and docs/features/ (relative paths). */
function listUnitDirs(root: string): string[] {
  const dirs: string[] = [];
  for (const base of ["docs/fix", "docs/features"]) {
    let entries: fs.Dirent[] = [];
    try {
      entries = fs.readdirSync(path.join(root, base), { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (entry.isDirectory() && !entry.name.startsWith("_")) dirs.push(`${base}/${entry.name}`);
    }
  }
  return dirs.sort((a, b) => a.localeCompare(b));
}

// ── state (the single write path) ──────────────────────────────────────────

/**
 * Merge this run's lanes into the persisted state (issue #509, S2/S5).
 *
 * Claims are keyed `<issue>|<lane>`, so a lane is claimed on its own. A claim
 * that no longer stands — pre-v3 key, terminal evidence, closed issue, aged past
 * the TTL — is **pruned**, not carried: the plan reported it as `stale-claim`
 * this run, and reporting it once is the point. A claim that merely lies dormant
 * (its lane absent this run, no expiry evidence yet) is carried with its old
 * `last_seen`, so it keeps ageing and still cannot resurrect without a live pair.
 *
 * The state also carries the last-seen open-issue set (`seen`, issue #460) —
 * every open issue of this run, batched or not, so the next run can diff the
 * work graph's lifecycle. `openIssues` (the collected issue list) supplies the
 * titles for issues outside the batches; without it the plan's own rows are the
 * source and the closure arm of the expiry rule stays off (it cannot be judged).
 */
export function updateState(
  plan: { batches: { n: number; lanes: Lane[] }[]; blocked: { number: number }[]; launched: { number: number }[] },
  previous: Record<string, unknown> | null,
  { now, head, openIssues = null, evidence = null }: { now: string; head: string; openIssues?: { number: number; title: string | null }[] | null; evidence?: Map<number, LaunchSlot> | null } = { now: new Date().toISOString(), head: "" },
): Record<string, unknown> {
  const previousClaims = ((previous?.claimed ?? {}) as Record<string, Record<string, unknown>>);
  const openNumbers = openIssues === null ? null : new Set<number>(openIssues.map((issue) => issue.number));
  const liveKeys = new Set<string>();
  for (const batch of plan.batches) {
    for (const lane of batch.lanes) {
      for (const row of lane.issues) liveKeys.add(claimedKey(row.number, row.lane));
    }
  }

  const claimed: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(previousClaims)) {
    if (liveKeys.has(key)) continue; // rewritten below with this run's stamps
    if (staleClaimReason(key, entry, { now, openNumbers, evidence }) !== null) continue; // pruned
    claimed[key] = { ...entry };
  }
  for (const batch of plan.batches) {
    for (const lane of batch.lanes) {
      for (const row of lane.issues) {
        const key = claimedKey(row.number, row.lane);
        // Only a claim that still stands keeps its first sighting; a resurrected
        // pair (its old claim expired) starts its own history.
        const prior = liveKeys.has(key) ? (previousClaims[key] as Record<string, unknown> | undefined) : undefined;
        claimed[key] = {
          batch: prior?.batch ?? batch.n,
          lane: row.lane,
          first_seen: prior?.first_seen ?? now,
          last_seen: now,
          worktree: row.worktree,
        };
      }
    }
  }
  const previousSeen = (previous?.seen ?? {}) as Record<string, Record<string, unknown>>;
  // Batch/lane come from the plan's own rows (blocked, launched and
  // unresolvable issues never batched → null); `openIssues` supplies the
  // titles and the issues the plan's rows cannot see (cycle members).
  const planInfo = new Map<number, { batch: number; lane: string }>();
  for (const batch of plan.batches) {
    for (const lane of batch.lanes) {
      for (const row of lane.issues) planInfo.set(row.number, { batch: batch.n, lane: row.lane });
    }
  }
  const seen: Record<string, unknown> = {};
  const open = openIssues ?? [
    ...plan.batches.flatMap((batch) => batch.lanes.flatMap((lane) => lane.issues.map((row) => ({ number: row.number, title: row.title })))),
    ...plan.blocked.map((row) => ({ number: row.number, title: null })),
    ...plan.launched.map((row) => ({ number: row.number, title: null })),
  ];
  for (const entry of open) {
    const prior = previousSeen[String(entry.number)];
    const info = planInfo.get(entry.number) ?? { batch: null, lane: null };
    seen[String(entry.number)] = {
      title: entry.title ?? prior?.title ?? `#${entry.number}`,
      batch: info.batch,
      lane: info.lane,
      first_seen: prior?.first_seen ?? now,
      last_seen: now,
    };
  }
  return {
    version: STATE_VERSION,
    written_at: now,
    source_revision: head,
    claimed,
    seen,
  };
}

export function loadState(statePath: string): Record<string, unknown> | null {
  try {
    return JSON.parse(fs.readFileSync(statePath, "utf8")) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function saveState(statePath: string, state: unknown): void {
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, `${JSON.stringify(state, null, 2)}\n`, "utf8");
}

// ── CLI ────────────────────────────────────────────────────────────────────

function usage() {
  process.stderr.write(
    "usage: agentic-workflow batch-scheduler [--root <dir>] [--issues-file <json>] [--state <path> | --no-state]\n"
      + "                           [--remote <url>] [--mark-launched <n>] [--json-only]\n"
      + "       agentic-workflow batch-scheduler --infer-surfaces <n> [--issues-file <json> | --remote <url>]\n",
  );
}

/** A usage error: the fixed exit 2 and the usage block, never a stack trace. */
function fail(message: string): never {
  process.stderr.write(`${message}\n`);
  usage();
  process.exit(2);
}

export async function main(argv: string[] = process.argv.slice(2), options: Record<string, unknown> = {}): Promise<void> {
  const args: { root: string; jsonOnly: boolean; noState: boolean; markLaunched: number | null; statePath: string | null; issuesFile: string | null; remote: string | null; inferSurfaces: number | null } = { root: process.cwd(), jsonOnly: false, noState: false, markLaunched: null, statePath: null, issuesFile: null, remote: null, inferSurfaces: null };
  const valueAt = (flag: string, index: number): string => {
    const value = argv[index];
    if (value === undefined) fail(`${flag} needs a value`);
    return value;
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--root") args.root = path.resolve(valueAt(arg, ++i));
    else if (arg === "--issues-file") args.issuesFile = path.resolve(valueAt(arg, ++i));
    else if (arg === "--state") args.statePath = path.resolve(valueAt(arg, ++i));
    else if (arg === "--no-state") args.noState = true;
    else if (arg === "--mark-launched") args.markLaunched = Number(valueAt(arg, ++i));
    else if (arg === "--json-only") args.jsonOnly = true;
    else if (arg === "--remote") args.remote = valueAt(arg, ++i);
    else if (arg === "--infer-surfaces") args.inferSurfaces = Number(valueAt(arg, ++i));
    else fail(`unknown argument: ${arg}`);
  }
  if (args.noState && args.markLaunched !== null) {
    fail("--mark-launched writes the state file, so it cannot be combined with --no-state (a pure read writes nothing)");
  }
  if (argv.includes("--mark-launched") && (!Number.isInteger(args.markLaunched) || (args.markLaunched as number) <= 0)) {
    fail("--mark-launched needs a positive issue number");
  }
  if (argv.includes("--infer-surfaces")) {
    if (!Number.isInteger(args.inferSurfaces) || (args.inferSurfaces as number) <= 0) fail("--infer-surfaces needs a positive issue number");
    if (args.markLaunched !== null) fail("--infer-surfaces prints a declaration; it never marks a lane launched");
  }
  const statePath = args.statePath ?? path.join(args.root, ".agentic-workflow", STATE_FILE_NAME);
  const head = readHead(args.root);

  if (args.inferSurfaces !== null) {
    // The triage step's emitter (issue #574, S2, decision D6): the block to paste
    // into the issue body, and nothing else — no state, no forge write. A model
    // hand-writing lane keys is the drift this replaces.
    //
    // It reads the same vocabulary the plan reads (issue #716, D5): re-parsing
    // the body through a closed list of this repository's own folders was the
    // reason the emitter could only ever print `surface-unknown` on a foreign
    // tree, and triage's "never hand-typed" contract was unfulfillable there.
    const vocabulary = resolveSurfaceVocabulary({ root: args.root });
    const guard = loadGuardPolicy(args.root);
    const degradations = [...guard.degradations];
    const issue = readOneIssue(args.inferSurfaces, { issuesFile: args.issuesFile, remote: args.remote, policy: guard.policy, degradations });
    if (issue.error !== undefined) {
      process.stderr.write(`cannot read issue #${args.inferSurfaces}: ${issue.error}\n`);
      process.exit(1);
    }
    for (const degradation of degradations) process.stderr.write(`degraded: ${degradation}\n`);
    const { surfaces } = resolveBodySurfaces((issue.issue as NormalizedIssue).body ?? "", vocabulary);
    const keys = [...surfaces].sort((a: string, b: string) => a.localeCompare(b));
    const lines = keys.length === 0 ? [SURFACE_UNKNOWN_TOKEN] : keys;
    for (const degradation of vocabulary.degradations) process.stderr.write(`degraded: ${degradation}\n`);
    // One advisory, and only when discovery answered: the keys are real, but they
    // follow the tree, so a renamed directory silently moves a lane. Naming the
    // key is what turns the honest answer into a stable one. stdout stays the
    // paste block alone (the feedback channel's stderr-only invariant).
    const discovered = new Set(vocabulary.discoveredRoots().map((entry: SurfaceEntry) => entry.path.join("/")));
    if (keys.some((key: string) => discovered.has(key))) {
      process.stderr.write(
        `advisory: ${keys.length} key(s) resolved from this project's tree because no batchScheduler.surfaces is declared; `
          + `record them with runner config set batchScheduler.surfaces '[${keys.map((key) => `"${key}"`).join(",")}]' --scope project\n`,
      );
    }
    console.log(["## Surfaces", "", ...lines.map((key) => `- \`${key}\``)].join("\n"));
    return;
  }

  if (args.markLaunched !== null) {
    // Manual operator mark after launching a lane outside the sensor. The only
    // other write this tool performs is the plan's own state save below.
    const state = (loadState(statePath) ?? { version: STATE_VERSION, written_at: null, source_revision: head, claimed: {} }) as { version: number; claimed: Record<string, Record<string, unknown>>; [k: string]: unknown };
    // The mark is a claim, so it carries a lane (issue #509, S2): the lane this
    // issue was already claimed in, when exactly one exists, else `general`.
    const priorKeys = Object.keys(state.claimed ?? {}).filter(
      (key) => claimKeyNumber(key) === args.markLaunched && CLAIM_KEY_RE.test(key),
    );
    const lane = priorKeys.length === 1 ? (CLAIM_KEY_RE.exec(priorKeys[0]) as RegExpExecArray)[2] : "general";
    const now = new Date().toISOString();
    const key = claimedKey(args.markLaunched as number, lane);
    const prior = state.claimed[key];
    state.claimed[key] = {
      batch: (prior?.batch as number | undefined) ?? 0,
      lane,
      first_seen: (prior?.first_seen as string | undefined) ?? now,
      last_seen: now,
      launched_at: now,
    };
    state.version = STATE_VERSION;
    saveState(statePath, state);
    console.log(JSON.stringify({ marked: args.markLaunched, lane, state: statePath }));
    return;
  }

  const runInstant = new Date().toISOString();
  const [collected, launch, schema] = await Promise.all([
    collectIssues({ issuesFile: args.issuesFile, remote: args.remote, root: args.root }),
    collectLaunchEvidence({ root: args.root, remote: args.remote }),
    loadSchemaRuntime(),
  ]);
  const rehearsal = collectLaneRehearsal({ root: args.root, evidence: launch.evidence });
  const previous = args.noState ? null : loadState(statePath);
  const plan = buildBatchPlan({
    issues: collected.issues,
    root: args.root,
    head,
    previous,
    degraded: [...collected.degradations, ...launch.degradations],
    relationsKnown: collected.relationsKnown,
    openSetKnown: collected.openSetKnown !== false,
    launchEvidence: launch.evidence,
    rehearsal,
    now: runInstant,
  });

  const check = (schema.validateBatchPlan as (doc: unknown) => { ok: boolean; errors: string[] })(plan);
  if (!check.ok) {
    process.stderr.write(`BATCH-PLAN REJECTED — the produced document violates ${schema.BATCH_PLAN_SCHEMA}:\n${check.errors.map((e) => `  - ${e}`).join("\n")}\n`);
    process.exit(1);
  }

  if (!args.noState) {
    const state = updateState(plan as { batches: { n: number; lanes: Lane[] }[]; blocked: { number: number }[]; launched: { number: number }[] }, previous, { now: runInstant, head, openIssues: collected.issues, evidence: launch.evidence });
    saveState(statePath, state);
  }

  if (!args.jsonOnly) {
    printHumanSummary(plan as unknown as BatchPlanDocument, undefined, rehearsal);
    console.log("");
  }
  console.log(JSON.stringify(plan, null, 2));
}

function readHead(root: string): string {
  try {
    const run = spawnSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8", timeout: 10000 });
    const head = run.stdout.trim();
    return REVISION_RE.test(head) ? head : ZERO_REVISION;
  } catch {
    return ZERO_REVISION;
  }
}

/**
 * The human summary the CLI prints above the envelope, one line per fact. The
 * sink is injectable so the suite can read the block without spawning a process
 * (issue #621's summary rule).
 */
export function printHumanSummary(plan: BatchPlanDocument, write: (line: string) => void = (line: string) => console.log(line), rehearsal: LaneRehearsal | null = null): void {
  write(`# Batch plan (${plan.source_revision.slice(0, 12)}) — ${plan.summary.batches} batch(es), ${plan.summary.batched} batched, ${plan.summary.blocked} blocked, ${plan.summary.launched} launched, ${plan.summary.label_blocked} label-blocked, ${plan.summary.findings} finding(s)`);
  for (const batch of plan.batches) {
    write(`\n## Batch ${batch.n}`);
    for (const lane of batch.lanes) {
      const occupied = lane.occupied_by ? ` (occupied: ${lane.occupied_by})` : "";
      write(`  lane ${lane.surface} [${lane.size_hint}]${occupied}`);
      for (const issue of lane.issues) {
        write(`    #${issue.number} ${issue.title} — ${issue.reason.kind}${issue.claimed ? " · claimed" : ""} · ${issue.command}`);
      }
    }
  }
  for (const row of plan.blocked) write(`\nblocked #${row.number}: ${row.reason}`);
  if (plan.label_blocked.length > 0) {
    write(`\nlabel-blocked: ${plan.label_blocked.map((row) => `#${row.number} (${row.labels.join(", ")})`).join(", ")}`);
  }
  const untriaged = plan.batches
    .flatMap((batch) => batch.lanes)
    .flatMap((lane) => lane.issues)
    .filter((row) => row.triaged === false);
  if (untriaged.length > 0) {
    write(
      `\nuntriaged: ${untriaged.map((row) => `#${row.number}`).join(", ")} — scope undetermined; co-scheduling provisional until their lane triage runs`,
    );
  }
  // Claimed surfaces: the declared surfaces a live branch does not cover. The
  // producer emits only that one cause, so this section lists what is actionable
  // and nothing else — one labeled line per flagged issue (O11/P3), deduplicated
  // because the same issue appears per lane.
  const seenClaimed = new Set<number>();
  const claimedIssues: string[] = [];
  for (const batch of plan.batches) {
    for (const lane of batch.lanes) {
      for (const row of lane.issues) {
        if (!row.claimed_surface || row.claimed_surface.length === 0 || seenClaimed.has(row.number)) continue;
        seenClaimed.add(row.number);
        claimedIssues.push(`#${row.number}: ${row.claimed_surface.join(", ")}`);
      }
    }
  }
  for (const entry of claimedIssues) {
    write(`\nclaimed surfaces (unverified — merge conflict possible): ${entry}`);
  }
  // One line per co-live rehearsal pair (issue #866): the pair's result is
  // reported whether it conflicted or merged clean, so no probed pair is silent.
  for (const pair of rehearsal?.pairs ?? []) {
    const result = pair.status === "conflict" ? `conflict on ${pair.paths.join(", ")}` : "clean merge";
    write(`\nrehearsal #${pair.left} × #${pair.right}: ${result}`);
  }
  for (const finding of plan.findings) write(`finding ${finding.code}: ${finding.numbers.map((n: number) => `#${n}`).join(", ")} — ${finding.detail}`);
  for (const d of plan.degraded) write(`degraded: ${d}`);
}

// The schema runtime is imported lazily (issue #553): the pure functions stay
// importable without it, and the command reads the package it ships with.
async function loadSchemaRuntime() {
  return import("@gtrabanco/agentic-workflow-schema");
}
