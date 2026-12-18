/**
 * Canonical manifest for the `doc` retrieval index (unit 65, D4/D5).
 *
 * The manifest is the freshness surface: per-file sha256 over the tracked
 * markdown corpus plus the git HEAD. It is a canonical JSON document —
 * sorted keys at every level, no timestamps — so AC12's byte-for-byte
 * determinism assertion compares two `collectManifest` runs' exports
 * directly. `manifestHash` is the store's freshness fingerprint.
 *
 * D20 repo identification: `repoId()` returns the commit object SHA
 * (`git rev-parse HEAD^{commit}`), a stable 40-char identifier that is
 * identical across worktrees, renames, and clones of the same repo (but
 * differs across branches because the HEAD commit differs).
 *
 * D21 file exclusion: `collectManifest` filters out files whose repo-relative
 * path starts with any exclusion prefix (default: `.agentic-workflow/`,
 * `node_modules/`). An explicit list overrides the defaults.
 */

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/** One manifest file row: its project-relative path, content hash and byte length. */
export interface ManifestRow {
  path: string;
  sha256: string;
  bytes: number;
}

/** The manifest document: key-sorted file rows, git HEAD and version 1. */
export interface ManifestDoc {
  files: Record<string, { sha256: string; bytes: number }>;
  head: string;
  version: number;
}

/** Options for `collectManifest`: the exclusion-prefix list, or null for the defaults. */
export interface CollectManifestOptions {
  exclusions?: readonly string[] | null;
}

/** Recursively JSON-stringify with object keys sorted — the canonical form. */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record).sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(record[k])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

export function manifestHash(manifest: unknown): string {
  return createHash("sha256").update(canonicalJson(manifest)).digest("hex");
}

/**
 * Build the manifest document. `files` rows arrive in any order; the output
 * is key-sorted. Rows carry exactly `{sha256, bytes}` — no mtimes, no
 * timestamps anywhere (AC2/AC12).
 */
export function buildManifest({ head, files }: { head: string; files: ManifestRow[] }): ManifestDoc {
  const sorted = [...files].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const entries = Object.fromEntries(
    sorted.map((f) => [f.path, { sha256: f.sha256, bytes: f.bytes }]),
  );
  return { files: entries, head, version: 1 };
}

/** Tracked markdown corpus: `git ls-files '*.md'` under `root`. */
export function corpusFiles(root: string): string[] {
  const out = execFileSync("git", ["ls-files", "--", "*.md"], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  return out.split("\n").map((s) => s.trim()).filter((s) => s !== "");
}

/**
 * Default file exclusion prefixes — paths that are irrelevant for the index.
 * `.agentic-workflow/` covers the store, the journal fragments and every
 * runtime artifact; `node_modules/` covers vendored installs in target
 * projects.
 */
export const DEFAULT_EXCLUSIONS: readonly string[] = Object.freeze([".agentic-workflow/", "node_modules/"]);

/**
 * Collect the manifest over the live repo at `root`: git HEAD plus one
 * sha256 per tracked markdown file, filtered by exclusion prefixes.
 * Deterministic for an unchanged corpus (AC12): same files, same bytes, same
 * HEAD ⇒ byte-identical canonical form.
 *
 * D21: `opts.exclusions` is the exclusion-prefix list; `null`/`undefined`
 * resolves to `DEFAULT_EXCLUSIONS`, and an explicit array replaces the
 * defaults entirely (the caller re-lists the defaults if it wants them).
 */
export function collectManifest(root: string, opts: CollectManifestOptions = {}): ManifestDoc {
  const exclusions = opts.exclusions == null ? DEFAULT_EXCLUSIONS : opts.exclusions;
  const head = execFileSync("git", ["rev-parse", "HEAD"], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 1024 * 1024,
  }).trim();
  const files: ManifestRow[] = corpusFiles(root).map((rel) => {
    // D21: skip excluded paths
    if (exclusions.some((exc) => rel.startsWith(exc))) return null;

    const abs = join(root, rel);
    let bytes: Buffer;
    try {
      bytes = readFileSync(abs);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") {
        // File deleted in working tree but not yet committed — skip it
        // (AC11: treat as deletion, sync.mjs will reap it)
        return null;
      }
      throw e;
    }
    return {
      path: rel,
      sha256: createHash("sha256").update(bytes).digest("hex"),
      bytes: bytes.length,
    };
  }).filter((f): f is ManifestRow => f !== null); // drop missing/excluded files
  return buildManifest({ head, files });
}

/**
 * Return the repository's unique commit-object SHA: `git rev-parse HEAD^{commit}`.
 * This is a stable 40-char hex string, identical across worktrees, renames,
 * and clones of the same repo (because it resolves the commit object, not the
 * ref). Differs across branches because the HEAD commit differs.
 *
 * Returns `null` when git is unavailable (the caller decides the fallback).
 */
export function repoId(root: string): string | null {
  try {
    return execFileSync("git", ["rev-parse", "HEAD^{commit}"], {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 1024 * 1024,
    }).trim();
  } catch {
    return null;
  }
}
