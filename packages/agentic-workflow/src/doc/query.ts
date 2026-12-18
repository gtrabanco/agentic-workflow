/**
 * Keyword query core for the `doc` retrieval index (unit 65, P5).
 *
 * Every query answers after the freshness invariant (AC9: `ensureFresh`),
 * fully offline — no network, no API key (AC13). FTS5 keyword search with
 * result rows `{path, section, lines, score, meta}` in the frozen D3
 * ordering (score desc → path asc → section asc → lines[0] asc; `score` is
 * the negated FTS5 bm25 rank, higher is better).
 *
 * The structured session-log filter (AC14) narrows to `docs/LOGS.md`
 * entries — `log-session` owns that entry shape and the index consumes it
 * as-is: the `## <ISO timestamp> — <branch> — mode` heading and the
 * `- **Files:**` cell become queryable metadata, never an index-side edit.
 */

import { join } from "node:path";
import type { Database, Statement } from "bun:sqlite";
import { VECTOR_TAG } from "./embeddings.mjs";
import { openDatabase } from "./sqlite.ts";
import { storePath, storePresent } from "./store.ts";
import { ensureFresh } from "./sync.ts";
import { storedEmbeddingModel, resolveEmbedConfig, embeddingStats, resolvePacing, storeStatsOn, resolveKeywordOnly, pacedProvider } from "./embeddings.mjs";
import { buildEnvelope, buildResultRow } from "./envelope.ts";
import type { EnvelopeInput } from "./envelope.ts";
import { loadConfig } from "./config.ts";

const LOGS_PATH = "docs/LOGS.md";
const MAX_RESULTS = 20;
const MATCH_POOL = 200; // candidate pool before filters and the top-K cut

/** One parsed `docs/LOGS.md` entry: its heading stamp, branch, mode and Files cell. */
export interface LogEntry {
  timestamp: string;
  branch: string;
  mode: string;
  files: string | null;
}

/** The structured session-log filter (AC14). */
export interface QueryFilters {
  since?: string | null;
  until?: string | null;
  file?: string | null;
}

/** One raw store row surfaced by the keyword scan or the vector top-K. */
export interface StoreRow {
  chunk_id: string;
  path: string;
  section: string | null;
  line_start: number;
  line_end: number;
  meta: string;
  body?: string;
  rank?: number;
  fusedScore?: number;
  sim?: number;
  rid?: number | bigint;
}

/** One scored row of the vector top-K: the row's identity plus its similarity. */
export interface VectorRow {
  chunk_id: string;
  path: string;
  section: string | null;
  line_start: number;
  line_end: number;
  meta: string;
  sim: number | undefined;
}

/** The `store` record the envelope carries. */
export interface StoreRecord {
  path: string;
  present: boolean;
  files: number;
  chunks: number;
  pending?: number;
  model?: string | null;
}

/** The resolved query mode and the degradations its probe declared. */
export interface AutoMode {
  mode: string;
  degradations: string[];
}

/** The options `queryIndex` accepts. */
export interface QueryOptions {
  mode?: string | null;
  embedder?: ReturnType<typeof pacedProvider> | null;
}

/** One provider shape the query path reads: its model and one embed call. */
export interface QueryProvider {
  model: string;
  embed: (texts: string[]) => Promise<number[][]>;
}

/** One scored row inside the top-K selection: its rowid and similarity. */
interface ScoredRow {
  rid: number | bigint;
  sim: number;
}

/** One fused candidate: the row plus its reciprocal-rank score. */
interface FusedRow {
  row: StoreRow;
  score: number;
}

/** Result row input before `buildResultRow` freezes its key order. */
type ResultRowInput = Parameters<typeof buildResultRow>[0];
type ResultRow = ReturnType<typeof buildResultRow>;

/** Quote every token as an FTS5 phrase and AND them — hyphens stay literal. */
export function ftsQueryFor(term: string): string | null {
  const tokens = String(term).split(/\s+/).map((t) => t.trim()).filter((t) => t !== "");
  if (tokens.length === 0) return null;
  return tokens.map((t) => `"${t.replace(/"/g, '""')}"`).join(" AND ");
}

/**
 * Parse a `docs/LOGS.md` entry chunk body into queryable metadata
 * `{timestamp, branch, mode, files}` — null when the chunk is not a log
 * entry (the shape is log-session's; consumed as-is, D-log).
 */
export function parseLogEntry(body: string): LogEntry | null {
  const lines = String(body).split(/\r?\n/);
  const heading = lines[0]?.match(/^##\s+(\S+)\s+—\s+(\S+)\s+—\s+(.+)$/);
  if (!heading) return null;
  let files = null;
  for (const line of lines.slice(1)) {
    const f = line.match(/^-\s+\*\*Files:\*\*\s+(.+)$/);
    if (f) {
      files = f[1].trim();
      break;
    }
  }
  return { timestamp: heading[1], branch: heading[2], mode: heading[3].trim(), files };
}

function logEntryMatches(entry: LogEntry, filters: QueryFilters): boolean {
  if (filters.since !== undefined && filters.since !== null) {
    if (entry.timestamp < filters.since) return false;
  }
  if (filters.until !== undefined && filters.until !== null) {
    if (entry.timestamp > filters.until) return false;
  }
  if (filters.file !== undefined && filters.file !== null) {
    const cell = (entry.files ?? "").replace(/`/g, "");
    if (!cell.includes(filters.file)) return false;
  }
  return true;
}

/**
 * The store's `record` for the envelope: path, presence, files, chunks —
 * tolerant of an absent store and of one whose `chunks` table has not been
 * created yet (AC11). Exported for the sync pass' fenced path, which reads it
 * without scanning (issue #718, the pre-scan fence). `withPending` adds the
 * embedding counts the same connection already answers, so a status read opens
 * the store once instead of twice (review-change fix/718 cycle 1).
 */
export async function storeValue(root: string, { withPending = false }: { withPending?: boolean } = {}): Promise<StoreRecord> {
  if (!storePresent(root)) {
    return { path: storePath(root), present: false, files: 0, chunks: 0 };
  }
  const { db } = await openDatabase(storePath(root));
  try {
    // Check if the chunks table exists (AC11: schema-less store is not an error —
    // it just means sync hasn't run yet, so the table is missing).
    const tableExists = Number(
      db
        .prepare(
          "select count(*) as n from sqlite_master where type='table' and name='chunks'",
        )
        .get()?.n ?? 0,
    );
    if (tableExists === 0) {
      return { path: storePath(root), present: true, files: 0, chunks: 0 };
    }
    const files = Number(db.prepare("select count(distinct path) as n from chunks").get()?.n ?? 0);
    const chunks = Number(db.prepare("select count(*) as n from chunks").get()?.n ?? 0);
    const record = { path: storePath(root), present: true, files, chunks };
    if (!withPending) return record;
    // The pending answer is the billable one (AC4/AC5): a status or envelope
    // read resolves the project's keyword-only list through the shared
    // predicate, so the session journal's churn never re-enters a pending
    // count it can never meet — `/aw-index`' spawn cap is sized from what the
    // next sync would actually spend on.
    const keywordOnly = resolveKeywordOnly(loadConfig(root).index?.keyword_only ?? null);
    const stats = storeStatsOn(db, null, keywordOnly);
    return { ...record, pending: stats.pending, model: stats.model } as StoreRecord;
  } finally {
    db.close();
  }
}

/**
 * Run one query. `filters` carries the optional AC14 structured filter
 * `{since, until, file}`; when any is present, results narrow to matching
 * `docs/LOGS.md` entries. `opts.mode` is `"keyword"`, `"hybrid"`, or absent —
 * **absent means auto** (issue #443 S2, decision D1): the mode is resolved at
 * query time from the configured provider and the store's own embeddings, and
 * a shape that cannot run hybrid answers keyword with its cause declared.
 * `opts.embedder` overrides the resolved provider for tests (an explicit `null`
 * stands for "no provider configured"). Returns the canonical query envelope —
 * degraded hybrid answers keyword-only with the cause declared (AC17/AC18),
 * exit-0 ok throughout.
 */
export async function queryIndex(
  root: string,
  term: string,
  filters: QueryFilters = {},
  opts: QueryOptions = {},
): Promise<ReturnType<typeof buildEnvelope>> {
  const requested = opts.mode ?? null;
  const providerOf = (): QueryProvider | null => (opts.embedder !== undefined ? (opts.embedder as QueryProvider | null) : realProviderOrNull(root));

  await ensureFresh(root);
  const store = await storeValue(root);

  const match = ftsQueryFor(term);
  const keywordRows: StoreRow[] = [];
  if (match !== null) {
    const { db } = await openDatabase(storePath(root));
    const rows = db
      .prepare(
        `select c.chunk_id, c.path, c.section, c.line_start, c.line_end, c.meta, c.body, bm25(chunks_fts) as rank
         from chunks_fts join chunks c on c.rowid = chunks_fts.rowid
         where chunks_fts match ?
         order by rank, c.path, c.section, c.line_start
         limit ${MATCH_POOL}`,
      )
      .all(match) as unknown as StoreRow[];
    db.close();
    keywordRows.push(...rows);
  }

  const hasLogFilters = filters.since != null || filters.until != null || filters.file != null;

  // D1: one probe, five branches. A partially embedded store is S2's own case
  // ("has chunks embedded") and runs hybrid; keyword carries the remainder.
  let mode = requested ?? "keyword";
  let autoDegradations: string[] = [];
  if (requested === null) {
    const auto = await resolveAutoMode(root, providerOf());
    mode = auto.mode;
    autoDegradations = auto.degradations;
  }

  if (mode === "hybrid") {
    const provider = providerOf();
    if (provider === null) {
      // AC17: no key ⇒ declared degradation, keyword still answers.
      return buildEnvelope({
        command: "query",
        results: toResults(keywordRows, hasLogFilters, filters),
        degradations: ["unavailable-embeddings-not-configured"],
        store,
      });
    }
    const pinned = await storedEmbeddingModel(root);
    if (pinned !== null && pinned !== provider.model) {
      // AC18: never rank across models.
      return buildEnvelope({
        command: "query",
        results: toResults(keywordRows, hasLogFilters, filters),
        degradations: ["embeddings-model-mismatch"],
        store,
      });
    }
    const { db } = await openDatabase(storePath(root));
    const embeddedCount = Number(db.prepare("select count(*) as n from chunks where embedding is not null").get()?.n ?? 0);
    if (embeddedCount === 0) {
      db.close();
      return buildEnvelope({
        command: "query",
        results: toResults(keywordRows, hasLogFilters, filters),
        degradations: ["unavailable-embeddings-not-indexed"],
        store,
      });
    }
    // F39: the store-wide pin is not enough — a row embedded under a foreign
    // model (or left unmodelled by an older schema) must fail closed too.
    const foreignRows = Number(
      db
        .prepare(
          "select count(*) as n from chunks where embedding is not null and (emb_model is null or emb_model is not ?)",
        )
        .get(provider.model)?.n ?? 0,
    );
    if (foreignRows > 0) {
      db.close();
      return buildEnvelope({
        command: "query",
        results: toResults(keywordRows, hasLogFilters, filters),
        degradations: ["embeddings-model-mismatch"],
        store,
      });
    }
    try {
      const [queryVector] = await provider.embed([term]);
      const vectorRows = vectorTopK(db, queryVector, MATCH_POOL);
      const fused = fuseRrf(keywordRows, vectorRows);
      // F46: chunk bodies are huge (≈9 MB across this repo's corpus) and are
      // needed only for log-entry rows (the AC14 metadata). Fetch them for the
      // fused candidates that can reach a result row — never for the whole scan.
      for (const r of fused) {
        if (r.path === LOGS_PATH && r.body === undefined) {
          r.body = (db.prepare("select body from chunks where chunk_id = ?").get(r.chunk_id) as { body?: string } | null)?.body ?? "";
        }
      }
      const results = toResults(
        fused.map((r) => ({ ...r, rank: -(r.fusedScore ?? 0) })),
        hasLogFilters,
        filters,
      );
      return buildEnvelope({ command: "query", results, degradations: [], store });
    } catch (e) {
      // F40: a stored vector whose dimensionality differs from the query
      // vector is corrupt or foreign-shaped — degrade, never truncate-and-rank.
      if (e instanceof VectorShapeMismatch) {
        return buildEnvelope({
          command: "query",
          results: toResults(keywordRows, hasLogFilters, filters),
          degradations: ["embeddings-model-mismatch"],
          store,
        });
      }
      // AC17: provider down ⇒ declared cause, keyword results survive.
      return buildEnvelope({
        command: "query",
        results: toResults(keywordRows, hasLogFilters, filters),
        degradations: ["unavailable-embeddings-provider-down"],
        store,
      });
    } finally {
      db.close();
    }
  }

  const results = toResults(keywordRows, hasLogFilters, filters);
  return buildEnvelope({ command: "query", results, degradations: autoDegradations, store });
}

/**
 * The auto-resolution probe (issue #443 S2, decision D1). `provider` is the
 * resolved provider or `null` when none is configured; every branch but the
 * last answers `keyword` with the cause the caller must declare.
 */
async function resolveAutoMode(root: string, provider: QueryProvider | null): Promise<AutoMode> {
  if (provider === null) return { mode: "keyword", degradations: ["unavailable-embeddings-not-configured"] };
  const stats = await embeddingStats(root, provider.model);
  if (stats.model === null) return { mode: "keyword", degradations: ["unavailable-embeddings-not-indexed"] };
  if (stats.model !== provider.model) return { mode: "keyword", degradations: ["embeddings-model-mismatch"] };
  if (stats.embedded === 0) return { mode: "keyword", degradations: ["unavailable-embeddings-not-indexed"] };
  if (stats.foreign > 0) return { mode: "keyword", degradations: ["embeddings-model-mismatch"] };
  return { mode: "hybrid", degradations: [] };
}

/** Map ranked store rows to result rows, applying the AC14 log filters. */
function toResults(rows: StoreRow[], hasLogFilters: boolean, filters: QueryFilters): ReturnType<typeof buildResultRow>[] {
  const results: ReturnType<typeof buildResultRow>[] = [];
  for (const r of rows) {
    let meta: Record<string, unknown> = {};
    try {
      meta = JSON.parse(r.meta);
    } catch {
      meta = {};
    }
    const isLog = r.path === LOGS_PATH;
    if (isLog) {
      const entry = r.body === undefined ? null : parseLogEntry(r.body); // F46: parsed once per row
      if (hasLogFilters) {
        if (entry === null || !logEntryMatches(entry, filters)) continue;
        meta = entry as unknown as Record<string, unknown>;
      } else if (entry !== null) {
        meta = entry as unknown as Record<string, unknown>;
      }
    } else if (hasLogFilters) {
      continue; // structured filters narrow to log entries by definition
    }
    const score = r.fusedScore !== undefined ? r.fusedScore : -(r.rank ?? 0);
    results.push(
      buildResultRow({
        path: r.path,
        section: r.section,
        lines: [r.line_start, r.line_end],
        score,
        meta,
      }),
    );
    if (results.length >= MAX_RESULTS) break;
  }
  return results;
}

/** Status reporting — informational, never syncs. */
export async function statusIndex(root: string): Promise<ReturnType<typeof buildEnvelope>> {
  // Issue #718 S4: the pending count is the input `/aw-index` sizes its spawn cap
  // from, and it is answered by the crate's own write-path stat — never by a
  // second SQLite reader in another package. Additive inside the open `store`
  // record, and only where a store exists, so the absent-store shape stays put;
  // both read from one open of the store (review-change fix/718 cycle 1).
  const store = await storeValue(root, { withPending: storePresent(root) });
  return buildEnvelope({ command: "status", results: [], store });
}

// ── Hybrid mode (P7) ───────────────────────────────────────────────────

const RRF_K = 60;

/** A stored vector's dimensionality differs from the query vector (F40). */
class VectorShapeMismatch extends Error {}

function cosine(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    // F40: truncating to the shorter vector ranked confidently on garbage;
    // a shape mismatch is a corrupt or foreign-model vector — fail closed.
    throw new VectorShapeMismatch(`vector dimension mismatch: ${a.length} vs ${b.length}`);
  }
  let dot = 0;
  let na = 0;
  let nb = 0;
  const n = a.length;
  for (let i = 0; i < n; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  return denom === 0 ? 0 : dot / denom;
}

/**
 * JS-cosine kNN over D4's float32-LE BLOBs (decision D11 — no second vec0 store).
 *
 * The optimized full-pool funnel (issue #975 S1, D1's answer B):
 *  - the scan fetches rowid + embedding alone — metadata for the top-K rows
 *    is read back by rowid, never for the whole pool (fetch-column minimality);
 *  - decode + score run in one walk over a DataView on the payload bytes: no
 *    per-row `Array` allocation and no `readFloatLE` per element;
 *  - the score math mirrors `cosine()` term for term — the query norm is
 *    hoisted (it recomputed the same `sum(q*q)` every row), the denominator
 *    stays `sqrt(na) * sqrt(nb)`, so the ranking is bit-identical;
 *  - a bounded top-K readback (the k-th sim is a min-heap boundary) answers
 *    the pool without sorting the whole scored set, and the path tie-break is
 *    resolved over the boundary ties exactly as the shipped comparator did;
 *  - the malformed-BLOB / shape-mismatch fail-closed path (F40) is unchanged.
 */
export function vectorTopK(db: Database, queryVector: number[], pool: number): VectorRow[] {
  // F46: the scan scores vectors — never drags chunk bodies; nor any metadata
  // column: the fused path reads those for the top-K rows alone.
  const rows = db
    .prepare("select rowid as rid, embedding from chunks where embedding is not null")
    .all() as { rid: number | bigint; embedding: Uint8Array }[];
  const dims = queryVector.length;
  // `nb = sum(q*q)` is the same every row — the shipped cosine recomputed it
  // per row; it is hoisted once with the same arithmetic.
  let nb = 0;
  for (let i = 0; i < dims; i++) nb += queryVector[i] * queryVector[i];
  const queryNorm = Math.sqrt(nb);
  const scored: ScoredRow[] = new Array(rows.length);
  for (let i = 0; i < rows.length; i++) {
    scored[i] = { rid: rows[i].rid, sim: cosineIntoQuery(rows[i].embedding, queryVector, dims, queryNorm) };
  }
  if (pool <= 0 || scored.length === 0) return [];
  const kthSim = topKSim(scored, pool);
  if (kthSim === null) return [];
  // The survivor set: every row strictly above the boundary, then the
  // boundary ties in the shipped reported-key order (path asc → rowid asc),
  // up to `pool` rows exactly. The tie readback is one more indexed statement
  // over the tied rowids only.
  const above: ScoredRow[] = [];
  const atBoundary: ScoredRow[] = [];
  for (const r of scored) {
    if (r.sim > kthSim) above.push(r);
    else if (r.sim === kthSim) atBoundary.push(r);
  }
  if (atBoundary.length > 0 && above.length < pool) {
    const tieRows = db
      .prepare(
        `select rowid as rid from chunks where rowid in (${atBoundary.map(() => "?").join(",")}) order by path asc, rowid asc limit ?`,
      )
      .all(...atBoundary.map((r) => r.rid), pool - above.length) as { rid: number | bigint }[];
    for (const t of tieRows) above.push({ rid: t.rid, sim: kthSim });
  }
  const byRid = new Map(above.map((r) => [r.rid, r]));
  const cols = db
    .prepare(
      `select rowid as rid, chunk_id, path, section, line_start, line_end, meta from chunks where rowid in (${above.map((r) => r.rid).map(() => "?").join(",")})`,
    )
    .all(...above.map((r) => r.rid)) as (Omit<VectorRow, "sim"> & { rid: number | bigint })[];
  const out: VectorRow[] = cols.map((c) => ({
    chunk_id: c.chunk_id,
    path: c.path,
    section: c.section,
    line_start: c.line_start,
    line_end: c.line_end,
    meta: c.meta,
    sim: byRid.get(c.rid)?.sim,
  }));
  out.sort((a, b) => (b.sim ?? 0) - (a.sim ?? 0) || (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  return out;
}

/** Decode `blob` and cosine it against `query`, in one pass
 *  over the payload bytes — no per-row Array, no per-element call. The score
 *  math mirrors `cosine()` term for term so the ranking stays bit-identical;
 *  the format tag and dimensionality checks stay the F40 fail-closed path. */
function cosineIntoQuery(blob: Uint8Array | ArrayBuffer, query: number[], dims: number, queryNorm: number): number {
  const bytes = Buffer.isBuffer(blob) ? blob : Buffer.from(blob as Uint8Array);
  const tagLen = VECTOR_TAG.length;
  if (bytes.length < tagLen || bytes.subarray(0, tagLen).toString("binary") !== VECTOR_TAG) {
    throw new Error("embedding blob is missing the format tag — refusing to guess the layout");
  }
  const payloadLen = bytes.length - tagLen;
  const n = payloadLen >> 2;
  if (n !== dims) throw new VectorShapeMismatch(`vector dimension mismatch: ${n} vs ${dims}`);
  let dot = 0;
  let na = 0;
  const view = new DataView(bytes.buffer, bytes.byteOffset + tagLen, n * 4);
  for (let i = 0; i < n; i++) {
    const v = view.getFloat32(i * 4, true);
    const q = query[i];
    dot += v * q;
    na += v * v;
  }
  const denom = Math.sqrt(na) * queryNorm;
  return denom === 0 ? 0 : dot / denom;
}

/** Start of the bounded selection: the k-th largest `sim` among `items` (or
 *  null when nothing was scored). A min-heap of size k does it in O(n log k)
 *  — no full sort, and the boundary value is all the caller needs to group
 *  strict-above from ties. */
function topKSim(items: ScoredRow[], k: number): number | null {
  if (k <= 0 || items.length === 0) return null;
  const heap: number[] = [];
  const siftUp = (i: number) => {
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[i] >= heap[p]) break;
      [heap[i], heap[p]] = [heap[p], heap[i]];
      i = p;
    }
  };
  const siftDown = (i: number) => {
    const n = heap.length;
    while (true) {
      let l = i * 2 + 1;
      let r = l + 1;
      let m = i;
      if (l < n && heap[l] < heap[m]) m = l;
      if (r < n && heap[r] < heap[m]) m = r;
      if (m === i) break;
      [heap[i], heap[m]] = [heap[m], heap[i]];
      i = m;
    }
  };
  for (const it of items) {
    if (heap.length < k) {
      heap.push(it.sim);
      siftUp(heap.length - 1);
    } else if (it.sim > heap[0]) {
      heap[0] = it.sim;
      siftDown(0);
    }
  }
  return heap.length < k ? 0 : heap[0];
}

/** Reciprocal-rank fusion over the keyword and vector lists. */
function fuseRrf(keywordRows: StoreRow[], vectorRows: VectorRow[]): (StoreRow & { fusedScore: number })[] {
  const fused = new Map<string, FusedRow>();
  keywordRows.forEach((r, i) => {
    fused.set(r.chunk_id, { row: r, score: 1 / (RRF_K + i + 1) });
  });
  vectorRows.forEach((r, i) => {
    const contribution = 1 / (RRF_K + i + 1);
    const existing = fused.get(r.chunk_id);
    if (existing) existing.score += contribution;
    else fused.set(r.chunk_id, { row: r as unknown as StoreRow, score: contribution });
  });
  return [...fused.values()]
    .sort(
      (a, b) =>
        b.score - a.score ||
        (a.row.path < b.row.path ? -1 : a.row.path > b.row.path ? 1 : 0) ||
         (a.row.section ?? "").localeCompare(b.row.section ?? "") ||
        (a.row.line_start as number) - (b.row.line_start as number),
    )
    .map((e) => ({ ...e.row, fusedScore: e.score }));
}

function realProviderOrNull(root: string): QueryProvider | null {
  const config = loadConfig(root);
  const cfg = resolveEmbedConfig({ config, env: process.env });
  // Issue #718 S3: a query's provider round-trip is bounded by the same pacing
  // knob a sync reads — a stalled socket must never hold a query open either.
  return pacedProvider(cfg, resolvePacing({ config, env: process.env })) as QueryProvider | null;
}
