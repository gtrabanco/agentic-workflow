/**
 * scope-manifest — the deterministic affecting-surface tool (fix/286).
 *
 * One executable recipe for the scope binding #182's amendment specified and
 * issue #286 tracks: the review receipt freezes the affecting-path manifest
 * beside the reviewed head sha, so a head delta whose changed paths are all
 * non-affecting (foreign session-log / agent toolstate commits on a shared
 * checkout) keeps the receipt current, and any affecting-path delta voids it.
 *
 * Two commands, the `pre-execution-snapshot.mjs` pattern:
 *
 *   sign   --base <ref> [--head <sha>] [--root <repo>]
 *            Emit the manifest: contract, base/head revisions, the sorted
 *            affected paths (branch delta vs base, minus the non-affecting
 *            classes) with the SHA-256 of each path's git blob at the head,
 *            and one scope digest over the deterministic manifest object.
 *   verify --base <ref> --head <sha> --scope <64-hex> [--since <sha>] [--root <repo>]
 *            Re-derive the manifest at the head and compare scope digests.
 *            Exit 0 fresh · 4 stale (naming appeared/disappeared/changed
 *            paths when `--since` names the reviewed revision) · 1 error.
 *
 * Design rules it shares with its sibling receipt runtimes:
 *
 * - Digests come from `@gtrabanco/agentic-workflow-schema` (`sha256HexSync`) —
 *   never a second hash implementation (#182 amendment: one CLI family, the
 *   schema package's digest functions).
 * - The classification is a closed vocabulary owned here and imported by every
 *   consumer (`runner review-receipt`), never re-stated: the session log
 *   (`docs/LOGS.md`) and the agent toolstate/memory dirs (`.engram/`, `.pi/`,
 *   `.serena/`). Fail closed: a path matching no named class is affecting.
 * - Diagnostics to stderr, machine report to stdout as JSON, fail closed on
 *   anything ambiguous (a malformed scope, an unresolvable revision).
 */

import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

// Inside the crate the schema package is the dependency (issue #553): the
// repo-relative `packages/agentic-workflow-schema/dist` path has no meaning in a
// target project, and the package name is what both entry points resolve.
import { sha256HexSync } from "../digest.ts";

/** One affected path: its repository-relative path and git blob digest. */
export interface ScopePathRow {
  path: string;
  digest: string;
}

/** The manifest the scope digest is computed over. */
export interface ScopeManifest {
  base: string;
  head?: string;
  paths: readonly ScopePathRow[];
}

/** The git runner a caller hands in — `(...args) => stdout buffer | null` on failure. */
export type GitRun = (...args: string[]) => Buffer | null;

/** The scope-manifest options a dispatcher may hand in (`main`'s second arg). */
export interface ScopeManifestOptions {
  root?: string;
}

/** One drifted path class a `verify` names when `--since` is known. */
export interface ScopeDrift {
  appeared: string[];
  disappeared: string[];
  changed: string[];
}

/** The one contract version this tool emits and its consumers read. */
export const SCOPE_MANIFEST_CONTRACT = "scope-manifest-v1";

/**
 * The closed non-affecting vocabulary (#182 Expected behaviour 1, via #286):
 * the session log, the workflow's own ceremony-journal surfaces (the
 * session-log fragment carrier `.agentic-workflow/journal/` — a log-session
 * push after a review must not void the review's receipt, observed on PR
 * #1048 — and the relay packet home `.agentic-workflow/relays/`, product
 * state the lane commits, issue #963), and the agent toolstate/memory
 * directories. Security-relevant: extending this list is a reviewed, tested
 * change in this file — never inline in a consumer.
 */
export const NON_AFFECTING_PATHS = Object.freeze(["docs/LOGS.md"]);
export const NON_AFFECTING_DIRS = Object.freeze([
  ".agentic-workflow/journal/",
  ".agentic-workflow/relays/",
  ".engram/",
  ".pi/",
  ".serena/",
]);

/** Fail closed: only a named class is non-affecting; everything else binds. */
export function isNonAffecting(relPath: unknown): boolean {
  const rel = String(relPath ?? "").replace(/^\.\//, "");
  return (NON_AFFECTING_PATHS as readonly string[]).includes(rel)
    || NON_AFFECTING_DIRS.some((dir) => rel.startsWith(dir));
}

/**
 * The ceremony-bookkeeping class (issue #698 S4/S6): the carrier files a fold,
 * a review or a receipt writes about a unit, and nothing a unit's feature owns.
 * It is a **separate** closed class from `NON_AFFECTING_*` on purpose: an
 * unrelated commit must not invalidate a signature, but a bookkeeping commit
 * must still be provable as bookkeeping — that is the difference between "the
 * gate was not re-run" and "the gate signed bytes nobody changed meaningfully".
 *
 * The repair receipt consumes this matcher; the scope digest does not, so no
 * published scope rotates when the class grows (a new carrier extends these
 * frozen lists in the same change as its test).
 */
export const CEREMONY_BOOKKEEPING_PATHS = Object.freeze([
  "docs/LOGS.md",
  "docs/ROADMAP.md",
  "CHANGELOG.md",
]);
export const CEREMONY_BOOKKEEPING_DIRS = Object.freeze([
  ".agentic-workflow/",
  "docs/generated/",
]);
/** A unit folder's every file is its own record: carrier, ledgers, log, receipts. */
export const CEREMONY_BOOKKEEPING_UNIT_ROOT = /^docs\/(?:fix|features)\/[0-9][^/]*\//u;

/** Is this path the workflow's own bookkeeping about a unit? Fail closed: no. */
export function isCeremonyBookkeeping(relPath: unknown): boolean {
  const rel = String(relPath ?? "").replace(/^\.\//, "");
  return (CEREMONY_BOOKKEEPING_PATHS as readonly string[]).includes(rel)
    || CEREMONY_BOOKKEEPING_DIRS.some((dir) => rel.startsWith(dir))
    || CEREMONY_BOOKKEEPING_UNIT_ROOT.test(rel);
}

/** The manifest the scope digest is computed over — key order is the contract.
 * The `head` is deliberately NOT part of the digested object: binding the head
 * into the scope digest would re-create the head-bound defect (any commit — a
 * foreign one included — would rotate the digest). The head is recorded beside
 * the digest for attribution; freshness is judged on the affecting surface. */
function manifestObject({ base, paths }: ScopeManifest): { contract: string; base: string; paths: { path: string; digest: string }[] } {
  return {
    contract: SCOPE_MANIFEST_CONTRACT,
    base,
    paths: paths.map((row) => ({ path: row.path, digest: row.digest })),
  };
}

/** One scope digest over the deterministic manifest serialization. */
export function scopeDigestOf(manifest: ScopeManifest): string {
  return sha256HexSync(JSON.stringify(manifestObject(manifest)));
}

const SHA1_RE = /^[0-9a-f]{40}$/;
const SHA256_RE = /^[a-f0-9]{64}$/;

const gitAt = (root: string): GitRun => (...args: string[]) => {
  const result = spawnSync("git", args, { cwd: root, encoding: "buffer", maxBuffer: 64 * 1024 * 1024 });
  if (result.status !== 0 || result.error) return null;
  return result.stdout;
};
const gitLine = (gitRun: GitRun, ...args: string[]): string | null => {
  const out = gitRun(...args);
  return out === null ? null : out.toString("utf8").trim();
};

/**
 * SHA-256 digest of raw bytes — used for git blob digests where the input is
 * binary (not necessarily UTF-8). The schema package's `sha256HexSync(data: string)`
 * coerces its argument via `TextEncoder.encode()` → UTF-8 with U+FFFD replacement;
 * two binary blobs differing only in invalid UTF-8 bytes would collide.
 * The schema package has no `sha256HexBytes` export, so we use the node:
crypto primitive directly — one shared hash core, no second implementation.
 */
function blobSha256Hex(buffer: Buffer): string {
  return createHash("sha256").update(buffer).digest("hex");
}

/**
 * The merge-base of `base` and `head`, or `null` when git cannot answer.
 */
export function mergeBase(gitRun: GitRun, base: string, head: string): string | null {
  const out = gitLine(gitRun, "merge-base", base, head);
  return out === null ? null : out;
}

/**
 * The branch delta's changed paths between two revisions (`git diff --name-only
 * from..to`, `--no-renames` so R100 moves report both paths), sorted.
 * `null` when git cannot answer (unresolvable revision) — callers fail closed
 * on `null`, never invent "nothing changed".
 */
export function changedPathsBetween(gitRun: GitRun, fromSha: string, toSha: string): string[] | null {
  const out = gitLine(gitRun, "diff", "--no-renames", "--name-only", `${fromSha}..${toSha}`);
  if (out === null) return null;
  return out === "" ? [] : out.split("\n").filter(Boolean).sort();
}

/** Read multiple git blobs via a single `git cat-file --batch` call. Returns
 * Map<index, buffer> or null when git fails. Specs are built internally as
 * `<head>:<rel>` and existence is checked with `cat-file -e` per path (cheap,
 * O(1)). Outputs are ordered: the N-th parsed blob corresponds to the N-th
 * surviving spec. Correlates by index to preserve the original path order. */
function batchBlobs(gitRun: GitRun, head: string, relPaths: readonly string[]): Map<number, Buffer> | null {
  // Filter to specs that exist at head (cheap O(1) each).
  const existing: { index: number; spec: string }[] = [];
  for (let i = 0; i < relPaths.length; i++) {
    if (gitRun("cat-file", "-e", `${head}:${relPaths[i]}`) !== null) {
      existing.push({ index: i, spec: `${head}:${relPaths[i]}` });
    }
  }
  if (existing.length === 0) return new Map();

  // `git cat-file --batch` reads specs from stdin, one per line.
  const specsStr = existing.map((e) => e.spec).join("\n") + "\n";
  const result = spawnSync("git", ["cat-file", "--batch"], {
    input: Buffer.from(specsStr, "utf8"),
    maxBuffer: 64 * 1024 * 1024,
  });
  if (result.status !== 0) return null;

  // Parse batch output: each entry is `sha type size\ndata\n`.
  const blobs = new Map<number, Buffer>(); // index → buffer
  let pos = 0;
  let specIdx = 0;
  while (pos < result.stdout.length && specIdx < existing.length) {
    const nl1 = result.stdout.indexOf(0x0a, pos); // \n = 0x0a
    if (nl1 === -1) break;
    const line = result.stdout.subarray(pos, nl1).toString("ascii");
    pos = nl1 + 1;
    const parts = line.split(" ");
    if (parts.length !== 3) break;
    const size = Number(parts[2]);
    if (pos + size > result.stdout.length) break;
    blobs.set(existing[specIdx].index, result.stdout.subarray(pos, pos + size));
    pos += size + 1; // data + trailing LF
    specIdx++;
  }
  return blobs;
}

/**
 * The affecting surface at `head`: the branch delta vs `base`, minus the
 * non-affecting classes, each path's SHA-256 over its git blob at `head`
 * (blob, not worktree — the manifest must be re-derivable at any revision, and
 * a shared checkout's worktree is exactly the thing foreign commits move).
 * Uses `createHash("sha256")` on the raw blob bytes so binary blobs that differ
 * only in invalid UTF-8 do not collide (the schema package's `sha256HexSync`
 * coerces its argument via `TextEncoder.encode()` → UTF-8 replacement).
 * `null` when git cannot answer.
 *
 * Uses one `git cat-file --batch` for all blobs (F9/F15 fix) instead of one
 * `git show` per path — reduces N spawn invocations to one.
 */
export function affectingPathsAt(gitRun: GitRun, base: string, head: string): ScopePathRow[] | null {
  const changed = changedPathsBetween(gitRun, base, head);
  if (changed === null) return null;
  const blobPaths: string[] = [];
  for (const rel of changed) {
    if (isNonAffecting(rel)) continue;
    blobPaths.push(rel);
  }
  if (blobPaths.length === 0) return [];

  const blobMap = batchBlobs(gitRun, head, blobPaths);
  if (blobMap === null) return null;

  const rows: ScopePathRow[] = [];
  for (let i = 0; i < blobPaths.length; i++) {
    const blob = blobMap.get(i);
    if (blob) rows.push({ path: blobPaths[i], digest: blobSha256Hex(blob) });
  }
  return rows.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}

interface ParsedArgs {
  base?: string;
  head?: string;
  scope?: string;
  since?: string;
  root?: string;
  [key: string]: string | undefined;
}

function parseArgs(argv: readonly string[]): ParsedArgs | null {
  const opts: ParsedArgs = {};
  const valueFlags = new Set(["--base", "--head", "--scope", "--since", "--root"]);
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (valueFlags.has(token)) {
      opts[token.slice(2)] = argv[i + 1];
      i += 1;
      continue;
    }
    process.stderr.write(`scope-manifest: unknown flag ${token}\n`);
    process.exitCode = 1;
    return null;
  }
  return opts;
}

export function main(argv: readonly string[] = process.argv.slice(2), options: ScopeManifestOptions = {}): void {
  const command = argv[0];
  const USAGE = `usage: scope-manifest <command> [options]

  sign   --base <ref> [--head <sha>] [--root <repo>]    emit the manifest JSON
  verify --base <ref> --head <sha> --scope <64-hex> [--since <sha>] [--root <repo>]
`;
  if (!command || command === "--help" || command === "-h") {
    process.stdout.write(USAGE);
    return;
  }
  const opts = parseArgs(argv.slice(1));
  if (opts === null) return;
  const root = opts.root ? path.resolve(opts.root) : path.resolve(options.root ?? process.cwd());
  const gitRun = gitAt(root);

  if (command === "sign") {
    const baseArg = opts.base ?? "";
    const head = opts.head ?? gitLine(gitRun, "rev-parse", "HEAD");
    const exists = head && SHA1_RE.test(String(head)) && gitRun("cat-file", "-e", `${head}^{commit}`) !== null;
    if (!exists) {
      process.stderr.write("scope-manifest: --head must be a resolvable commit SHA\n");
      process.exitCode = 1;
      return;
    }
    // Use the merge-base of base and head so that `--scope-base main` works
    // even when `main` has advanced past the branch point (two-dot diff would
    // include files that exist on main but not on the branch).
    const baseRef = mergeBase(gitRun, baseArg, head) ?? baseArg;
    const paths = affectingPathsAt(gitRun, baseRef, head);
    if (paths === null) {
      process.stderr.write("scope-manifest: git could not resolve the delta (check --base/--head)\n");
      process.exitCode = 1;
      return;
    }
    const manifest: ScopeManifest = { base: baseArg, head, paths };
    // `head` is emitted for attribution beside the scope digest, but is NOT part
    // of the digested object (see manifestObject) — the surface binds, not the head.
    process.stdout.write(`${JSON.stringify({ ...manifestObject(manifest), head, scope: scopeDigestOf(manifest) }, null, 2)}\n`);
    return;
  }

  if (command === "verify") {
    const verifyFlags: readonly [string, RegExp, string][] = [
      ["--head", SHA1_RE, "a resolvable commit SHA"],
      ["--scope", SHA256_RE, "a 64-hex scope digest"],
    ];
    for (const [flag, re, what] of verifyFlags) {
      if (!re.test(String(opts[flag.slice(2)] ?? ""))) {
        process.stderr.write(`scope-manifest: ${flag} must be ${what}\n`);
        process.exitCode = 1;
        return;
      }
    }
    const verifyBase = opts.base ?? "";
    const verifyHead = opts.head ?? "";
    const headRef = mergeBase(gitRun, verifyBase, verifyHead) ?? verifyBase;
    const paths = affectingPathsAt(gitRun, headRef, verifyHead);
    if (paths === null) {
      process.stderr.write("scope-manifest: git could not resolve the delta (check --base/--head)\n");
      process.exitCode = 1;
      return;
    }
    const observed = scopeDigestOf({ base: verifyBase, head: verifyHead, paths });  // head not digested (see manifestObject)
    if (observed === opts.scope) {
      process.stdout.write(`${JSON.stringify({ fresh: true, head: opts.head, scope: observed, reason: "the affecting surface is byte-identical to the signed manifest" }, null, 2)}\n`);
      return;
    }
    // Name the drift when the reviewed revision is known: derive both manifests
    // and diff their bound paths.
    const drift: ScopeDrift = { appeared: [], disappeared: [], changed: [] };
    if (opts.since) {
      const sincePaths = affectingPathsAt(gitRun, verifyBase, opts.since);
      if (sincePaths !== null) {
        const before = new Map(sincePaths.map((row) => [row.path, row.digest]));
        const after = new Map(paths.map((row) => [row.path, row.digest]));
        for (const [p, d] of after) if (!before.has(p)) drift.appeared.push(p);
        else if (before.get(p) !== d) drift.changed.push(p);
        for (const p of before.keys()) if (!after.has(p)) drift.disappeared.push(p);
      }
    }
    process.stdout.write(`${JSON.stringify({ fresh: false, head: opts.head, scope: observed, recorded: opts.scope, reason: "the affecting surface moved since the manifest was signed", drift }, null, 2)}\n`);
    process.exitCode = 4;
    return;
  }

  process.stderr.write(`scope-manifest: unknown command "${command}"\n\n${USAGE}`);
  process.exitCode = 1;
}

// Importable without side effects, like its sibling receipt runtimes.
