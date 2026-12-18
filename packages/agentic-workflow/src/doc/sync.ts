/**
 * Incremental sync engine for the `doc` retrieval index (unit 65, P4).
 *
 * Change detection is hash-based (per-file sha256 from the canonical
 * manifest, AC10): only files whose hash changed — or that disappeared —
 * are reprocessed. Deletions reap every chunk of the removed file, and the
 * external-content FTS5 table is kept in step by triggers, so no orphan
 * chunk or ghost row survives (AC11). Determinism (AC12): the canonical
 * manifest export written per sync is byte-identical for an unchanged
 * corpus — sorted keys, git HEAD, no timestamps.
 *
 * Freshness invariant (AC9): `ensureFresh` compares the stored manifest
 * (hashes + git HEAD) against the live corpus on every call; a stale store
 * gets an inline incremental sync before the caller answers.
 *
 * D20 chunk limit (issue #470): `syncIndex` accepts `opts.maxChunkChars`;
 * chunk bodies exceeding it are automatically truncated (never skipped) and
 * the count lands in the result's `truncated`.
 *
 * The limit is part of the chunking contract (fix #540 S6): it is recorded in
 * the store's `meta` (`chunk_limit`) and the re-chunk predicate compares it, so
 * lowering or raising it re-chunks every stored file on the next pass instead
 * of leaving chunks the current limit would have shaped differently. A caller
 * that names no limit keeps the store's own recorded contract — a
 * query-triggered freshness sync therefore never re-expands chunks the
 * operator's limit truncated.
 *
 * D21 file exclusion: `syncIndex` accepts `opts.exclusions`; the manifest
 * filters these prefix paths before chunking. The chunker version is bumped
 * so existing stores rescan and excluded files' chunks are reaped (AC11).
 */

import { readFileSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import type { Database } from "bun:sqlite";
import { openDatabase } from "./sqlite.ts";
import { storePath, storePresent, manifestExportPath } from "./store.ts";
import { loadConfig } from "./config.ts";
import { collectManifest, canonicalJson } from "./manifest.ts";
import type { ManifestDoc } from "./manifest.ts";
import { scanChunks } from "./chunks.ts";
import { heartbeatLease, LeaseLostError } from "./embeddings.mjs";

/** One per-file progress report the scan forwards to the caller's channel. */
type ProgressCallback = (done: number, total: number, path: string) => void;

/** The options `syncIndex`, `ensureFresh` and `rebuildIndex` accept. */
export interface SyncOptions {
  exclusions?: readonly string[] | null;
  leaseOwner?: string | null;
  onProgress?: ProgressCallback;
  maxChunkChars?: number;
}

/** The counts one sync pass answers. */
export interface SyncResult {
  filesScanned: number;
  filesChanged: number;
  filesDeleted: number;
  chunks: number;
  truncated: number;
}

/** The freshness answer: whether the store was fresh and whether a pass ran. */
export interface FreshnessResult {
  fresh: boolean;
  synced: boolean;
}

/** A rebuild answers the sync counts plus the rebuild marker. */
export interface RebuildResult extends SyncResult {
  rebuilt: true;
}

/** A stored manifest row's shape when read back from the `meta` table. */
interface StoredManifest {
  files?: Record<string, { sha256?: string }>;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS chunks (
  chunk_id TEXT UNIQUE NOT NULL,
  path TEXT NOT NULL,
  section TEXT,
  line_start INTEGER NOT NULL,
  line_end INTEGER NOT NULL,
  meta TEXT NOT NULL,
  body TEXT NOT NULL,
  embedding BLOB,
  emb_model TEXT
);
CREATE INDEX IF NOT EXISTS chunks_path ON chunks(path);
CREATE VIRTUAL TABLE IF NOT EXISTS chunks_fts USING fts5(body, content='chunks', content_rowid='rowid');
CREATE TRIGGER IF NOT EXISTS chunks_ai AFTER INSERT ON chunks BEGIN
  INSERT INTO chunks_fts(rowid, body) VALUES (new.rowid, new.body);
END;
CREATE TRIGGER IF NOT EXISTS chunks_ad AFTER DELETE ON chunks BEGIN
  INSERT INTO chunks_fts(chunks_fts, rowid, body) VALUES ('delete', old.rowid, old.body);
END;
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`;

/** Read the manifest persisted in the store's meta table (null if absent). */
export function storedManifest(db: Database): ManifestDoc | null {
  try {
    const row = db.prepare("select value from meta where key = 'manifest'").get();
    return row ? JSON.parse(String(row.value)) : null;
  } catch {
    return null;
  }
}

/**
 * The chunker's own version. Bump it whenever `scanChunks` produces different
 * chunks for unchanged input: change detection is a per-file content hash, so
 * without this an existing store would keep serving rows the current scanner no
 * longer produces (S14/A6). The value lives in the store's `meta` table and
 * never in the canonical manifest — AC12 pins that export's bytes.
 */
export const CHUNKER_VERSION = 5; // bumped for D21: exclusion filtering reshapes the corpus

/** The chunker version stamped in this store, or null when it carries none. */
function storedChunkerVersion(db: Database): string | null {
  try {
    const row = db.prepare("select value from meta where key = 'chunker'").get();
    return row ? String(row.value) : null;
  } catch {
    return null;
  }
}

/** The chunk limit this store was chunked under, or null when it carries none. */
function storedChunkLimit(db: Database): string | null {
  try {
    const row = db.prepare("select value from meta where key = 'chunk_limit'").get();
    return row ? String(row.value) : null;
  } catch {
    return null;
  }
}

/** Counts for `--status`: `{files, chunks}` over the store at `root`. */
export async function storeStats(root: string): Promise<{ files: number; chunks: number }> {
  const { db } = await openDatabase(storePath(root));
  const files = Number(db.prepare("select count(distinct path) as n from chunks").get()?.n ?? 0);
  const chunks = Number(db.prepare("select count(*) as n from chunks").get()?.n ?? 0);
  db.close();
  return { files, chunks };
}

/**
 * One incremental sync pass over the tracked markdown corpus at `root`.
 * Returns `{filesScanned, filesChanged, filesDeleted, chunks, truncated}`.
 *
 * D20: `opts.maxChunkChars` limits chunk body length; chunks exceeding it are
 * automatically truncated (never skipped).
 * D21: `opts.exclusions` is the file exclusion-prefix list; the manifest
 * filters these paths before chunking.
 *
 * Issue #424: `opts.onProgress(done, total, path)` is called once per file the
 * pass reaps or re-chunks, so a CLI can report where the scan is. It is a plain
 * callback with no channel knowledge: a caller that passes none pays nothing.
 *
 * Issue #718 (the pre-scan fence): `opts.leaseOwner` is the owner token of a
 * lease the caller holds across this scan. Each per-file report heartbeats that
 * row **on this connection** — the one whose transaction is open — so a long
 * cold scan never expires its own pass' lease; a caller that passes none pays
 * nothing. The heartbeat also answers ownership (review F1): a row that another
 * pass took over stops this scan instead of letting it write chunk rows beside
 * the new owner, and the loss surfaces as `LeaseLostError` for the caller to
 * answer with its declared cause.
 */
export async function syncIndex(root: string, opts: SyncOptions = {}): Promise<SyncResult> {
  const exclusions = opts.exclusions;
  const leaseOwner = opts.leaseOwner ?? null;
  const onProgress = typeof opts.onProgress === "function" ? opts.onProgress : null;
  loadConfig(root); // config errors surface here too (usage/IO), even in sync
  const manifest = collectManifest(root, { exclusions });
  const { db } = await openDatabase(storePath(root));
  db.exec(SCHEMA);

  // Published freshness, taken where no transaction is open: a passive read from
  // another process sees these (a write inside the scan's own transaction does
  // not reach it before COMMIT), so a scan whose manifest pass is long — or
  // which changes nothing at all — still shows a live owner.
  const beat = () => {
    if (leaseOwner !== null && !heartbeatLease(db, leaseOwner, Date.now())) throw new LeaseLostError();
  };
  beat();

  const stored = storedManifest(db);
  const previousLimit = storedChunkLimit(db);
  // An unnamed limit keeps the store's own contract; a named one replaces it.
  const maxChunkChars = opts.maxChunkChars ?? (previousLimit === null ? 0 : Number(previousLimit));
  const sameChunker =
    storedChunkerVersion(db) === String(CHUNKER_VERSION) && previousLimit === String(maxChunkChars);
  const oldFiles: Record<string, { sha256?: string }> = stored?.files ?? {};
  const changed = [];
  const deleted = [];
  for (const [path, info] of Object.entries(manifest.files)) {
    if (!sameChunker || oldFiles[path] === undefined || oldFiles[path].sha256 !== info.sha256) changed.push(path);
  }
  for (const path of Object.keys(oldFiles)) {
    if (manifest.files[path] === undefined) deleted.push(path);
  }

  const reap = db.prepare("DELETE FROM chunks WHERE path = ?");
  const insert = db.prepare(
    "INSERT INTO chunks (chunk_id, path, section, line_start, line_end, meta, body) VALUES (?, ?, ?, ?, ?, ?, ?)",
  );
  // F51: one transaction for the whole reap/insert pass. Per-row autocommit
  // paid one fsync per chunk on the cold path (~9.6x measured); a single
  // BEGIN/COMMIT — with rollback on throw so a mid-pass failure leaves the
  // previous store state intact — is the fix, never a weakening of the
  // per-file error semantics (the ENOENT-as-deletion branch still throws
  // non-ENOENT errors out of the pass).
  const total = changed.length + deleted.length;
  let processed = 0;
  const report = (path: string): void => {
    if (onProgress !== null || leaseOwner !== null) {
      processed += 1;
      beat();
      if (onProgress !== null) onProgress(processed, total, path);
    }
  };
  db.exec("BEGIN");
  try {
    for (const path of deleted) {
      reap.run(path);
      report(path);
    }
    let truncated = 0;
    for (const path of changed) {
      const src = join(root, path);
      try {
        // Reap existing chunks for this path before re-inserting (original
        // reap.run(path) before the read — preserved for the non-ENOENT path).
        reap.run(path);
        const result = scanChunks(readFileSync(src, "utf8"), path, maxChunkChars);
        truncated += result.truncated;
        for (const c of result.chunks) {
          insert.run(c.id, c.path, c.section, c.lines[0], c.lines[1], JSON.stringify(c.meta), c.body);
        }
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code === "ENOENT") {
          // File deleted in working tree but not yet committed → reap
          // (AC11: treat as deletion).
          reap.run(path);
          deleted.push(path);
        } else throw e;
      }
      report(path);
    }
    db.exec("COMMIT");
    // The scan's own writes just became visible, so this heartbeat publishes a
    // live owner to anyone reading the row from another process.
    beat();

    // Persist + export the canonical manifest (AC12's compared artifact), and stamp
    // the scanner that produced these rows so a future scanner change re-scans.
    db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('manifest', ?)").run(canonicalJson(manifest));
    db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('chunker', ?)").run(String(CHUNKER_VERSION));
    db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('chunk_limit', ?)").run(String(maxChunkChars));
    db.close();
    writeFileSync(manifestExportPath(root), `${canonicalJson(manifest)}\n`);

    const stats = await storeStats(root);
    return {
      filesScanned: Object.keys(manifest.files).length,
      filesChanged: changed.length,
      filesDeleted: deleted.length,
      chunks: stats.chunks,
      truncated,
    };
  } catch (e) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // the transaction may already be rolled back by the driver
    }
    // A lost lease must not leave the store connection behind: the caller answers
    // the declared cause and a later pass re-opens its own.
    db.close();
    throw e;
  }
}

/**
 * Freshness invariant (AC9): manifest hashes + git HEAD checked against the
 * store; stale or missing ⇒ inline incremental sync before answering.
 * Returns `{fresh, synced}`.
 */
export async function ensureFresh(root: string, opts: SyncOptions = {}): Promise<FreshnessResult> {
  const current = collectManifest(root, { exclusions: opts.exclusions });
  if (storePresent(root)) {
    const { db } = await openDatabase(storePath(root));
    const stored = storedManifest(db);
    const sameChunker = storedChunkerVersion(db) === String(CHUNKER_VERSION);
    db.close();
    if (sameChunker && stored !== null && canonicalJson(stored) === canonicalJson(current)) {
      return { fresh: true, synced: false };
    }
  }
  await syncIndex(root, opts);
  return { fresh: false, synced: true };
}

/**
 * `--rebuild`: discard the disposable cache entirely (db + WAL/SHM + the
 * manifest export) and resync from scratch. Returns the fresh sync counts
 * with `rebuilt: true`.
 */
export async function rebuildIndex(root: string, opts: SyncOptions = {}): Promise<RebuildResult> {
  const base = storePath(root);
  rmSync(base, { force: true });
  rmSync(`${base}-wal`, { force: true });
  rmSync(`${base}-shm`, { force: true });
  rmSync(manifestExportPath(root), { force: true });
  const r = await syncIndex(root, opts);
  return { rebuilt: true, ...r };
}
