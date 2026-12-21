#!/usr/bin/env node
/**
 * perf-benchmarks.ts — the measurer behind `skills/performance-patterns`
 * (issue #870 S2/S5/S6).
 *
 * Why this file exists: a published performance multiple is evidence or it is
 * noise. The issue that asked for the skill carried `16x`, `7.7x` and `2x` with
 * no source; the owner resolved that with "measure them here". This program is
 * the measurement, so the catalogue can cite a number the repository produced.
 *
 * Three jobs, one contract each:
 *
 *   run (default)        measure every case on this host and print a fixed table
 *                        (or `--json`). The exit code is always 0: a root suite
 *                        cannot assert wall-clock time without being flaky, so
 *                        the numbers are reported, never gated
 *                        (owner: AGENTS.md §Working rules, anti-flakiness).
 *   --check              the deterministic gate: the catalogue's pattern rows and
 *                        this file's cases must name each other, the catalogue
 *                        carries at least MIN_PATTERNS rows, and every detector
 *                        the rules file publishes compiles. Exit 1 on drift.
 *   --scan <paths…>      apply the rules file's detectors to source files and
 *                        print one advisory line per hit. Exit 0 always: the
 *                        issue's own recommendation is "advisory warnings first".
 *
 * Usage
 *   bun scripts/perf-benchmarks.ts [--json] [--smoke] [--case <id>]
 *                                   [--samples <n>] [--warmup <n>] [--scale <n>]
 *   bun scripts/perf-benchmarks.ts --list
 *   bun scripts/perf-benchmarks.ts --check [--catalogue <path>] [--rules <path>]
 *   bun scripts/perf-benchmarks.ts --scan <path>…
 *
 * exit: 0 ok (run, list, scan) · 1 drift (check) · 2 usage error.
 *
 * Read-only: it reads the catalogue, the rules file and the paths `--scan` is
 * given. It writes nothing, calls no network, and holds no state between runs.
 * Sibling suite: `tests/perf-benchmarks.test.ts` — which is why the cases
 * carry stable ids: the catalogue cites them.
 */

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import process from "node:process";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CATALOGUE = path.join(ROOT, "skills", "performance-patterns", "references", "PATTERNS.md");
const RULES = path.join(ROOT, "skills", "performance-patterns", "references", "RULES.md");
/** The floor S8's "at least 15 documented patterns" names; the check refuses below it. */
const MIN_PATTERNS = 15;
/** A delta inside this band is noise, never a win (the issue's 10ms threshold, in ratio form). */
const NOISE_BAND = 0.05;
const DEFAULT_SAMPLES = 7;
const DEFAULT_WARMUP = 2;
const SMOKE_SCALE = 0.02;
/** The wall-clock budget of one sample, in milliseconds (see calibratedReps). */
const TARGET_SAMPLE_MS = 50;
/** The sample the file-read case measures: a file this repository already ships. */
const SAMPLE_FILE = path.join(ROOT, "packages", "agentic-workflow-schema", "src", "vocabularies.ts");
const SCAN_EXTENSIONS = new Set([".mjs", ".js", ".cjs", ".mts", ".ts"]);
const SCAN_SKIP = new Set(["node_modules", ".git", "dist", "coverage"]);

type Mode = "run" | "list" | "check" | "scan";

interface Options {
  mode: Mode;
  json: boolean;
  smoke: boolean;
  case: string | null;
  samples: number;
  warmup: number;
  scale: number;
  catalogue: string;
  rules: string;
  scan: string[];
}

interface VectorQuery {
  term: string;
  vector: Float32Array | number[];
}

interface DimFunnelInput {
  vectors: Float32Array[];
  ids: string[];
  queries: VectorQuery[];
  keyword: (term: string) => number[];
  dataset: string;
  querySource?: string;
  scratch: [Float64Array, Float64Array];
  db?: DatabaseSync | null;
}

interface CaseEntry {
  id: string;
  title: string;
  baselineLabel: string;
  candidateLabel: string;
  analysis?: boolean;
  make(scale: number): any;
  baseline(input: any): unknown;
  candidate(input: any): unknown;
  analyze?(input: any): any;
}

interface CaseRow {
  id: string;
  title: string;
  baseline: string;
  candidate: string;
  baselineMs: number | null;
  candidateMs: number | null;
  ratio: number | null;
  verdict: string;
  samples: number;
  skipped?: string;
  disagreementRate?: number;
  disagreement?: string;
  dataset?: string;
  querySource?: string;
  threshold?: number;
  perQuery?: unknown;
}

interface CatalogueRow {
  id: string;
  evidence: string;
}

interface RuleRow {
  id: string;
  source: string;
  severity: string;
  regex?: RegExp | null;
}

interface DbRow {
  rid: number;
  chunk_id: string;
  path: string;
  section: string;
  embedding: Buffer;
}

/** Deterministic pseudo-randomness: the same input every run, so a delta is the code's. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const WORDS = Array.from({ length: 4096 }, (_, index) => `word-${index.toString(36)}`);

/**
 * The D4 dimensionality A/B fixture (issue #975 S4, decisions.md D4).
 *
 * `dim-funnel-ab` is a measurement, not a timing ratio: it asks whether the
 * 4096→512 dimension cut keeps the fused top-K ranking this repository's own
 * retrieval probes see. The fixture is declared here, beside the bench it
 * runs in, and consists of three parts:
 *
 *   - the store: the live doc index, resolved through the crate's own
 *     `storePath` (env `PERF_DIM_FUNNEL_STORE`, the checkout's configured
 *     store, or, from a worktree, the main checkout's store). Absent a store
 *     the case builds a deterministic
 *     synthetic corpus shaped like the live store (rows×dims from the same
 *     seeded generator the other cases use) so the smoke run stays runnable
 *     and the verdict is never confused for a live-store one (`dataset` names
 *     which pool was measured);
 *   - the query set: this repository's own retrieval probes — the natural
 *     language questions its docs answer. Their vectors come from a cache
 *     (`PERF_DIM_FUNNEL_INPUT` or `<store dir>/dim-funnel-queries.json`, a
 *     JSON `{ queries: [{ term, vector }] }` the one-off embed step writes,
 *     because this program calls no network); absent a cache the queries are
 *     a deterministic subsample of the store's own chunk vectors (still this
 *     corpus, still no network);
 *   - the metric: the fused top-K rank agreement of the 4096-dim pool vs the
 *     512-dim (prefix-truncated) pool, both RRF-fused with the FTS keyword
 *     rows exactly as `doc query --mode hybrid` fuses them (invariant INV-005:
 *     fusion consumes ranks, sims are discarded). Disagreement = the share of
 *     the top-10 fused slots the two dims do not share; S4 ships at ≤5% else
 *     the measured negative is recorded (AC6).
 */
const DIM_FUNNEL_QUERIES = Object.freeze([
  "how does the doc index query retrieve chunks",
  "workflow-status sensor forge reads",
  "release changeset version parity gate",
  "journal fragment carrier",
  "secret scan allowlist",
  "test impact verdict",
  "relay handoff baton",
  "retention trim matrix",
  "telemetry attribution unit evidence",
  "skill context budget",
]);
const DIM_FUNNEL_TOP = 10;
const DIM_FUNNEL_POOL = 200;
const DIM_FUNNEL_DIMS = 4096;
const DIM_FUNNEL_CUT = 512;
const DIM_FUNNEL_THRESHOLD = 0.05;
const RRF_K = 60;
const VECTOR_TAG = "awkvec-f32le1";

/** The live store the fixture measures, or null when no store is present. The
 *  path comes from the crate's own resolver (`storePath` in `src/doc/store.ts`),
 *  never a literal here: the store location has one owner, and the entry-point
 *  single-store guard (unit 65 AC25) sees no second copy of it in this script. */
function resolveDimFunnelStore(): string | null {
  const explicit = process.env.PERF_DIM_FUNNEL_STORE;
  if (explicit && existsSync(explicit)) return explicit;
  const storeOf = (root: string): string | null => {
    try {
      return storePath(root);
    } catch {
      return null;
    }
  };
  const own = storeOf(ROOT);
  if (own && existsSync(own)) return own;
  const dotGit = path.join(ROOT, ".git");
  if (existsSync(dotGit)) {
    let text = "";
    try {
      text = readFileSync(dotGit, "utf8");
    } catch {
      return null;
    }
    const match = /^gitdir:\s*(.+)$/mu.exec(text);
    if (match) {
      const mainRoot = path.resolve(path.dirname(match[1].trim()), "..", "..");
      const main = storeOf(mainRoot);
      if (main && existsSync(main)) return main;
    }
  }
  return null;
}

/** The cached query vectors for the fixture, or null when no cache was written. */
function readDimFunnelQueries(storeFile: string | null): VectorQuery[] | null {
  const candidates: string[] = [];
  const explicit = process.env.PERF_DIM_FUNNEL_INPUT;
  if (explicit) candidates.push(explicit);
  if (storeFile) candidates.push(path.join(path.dirname(storeFile), "dim-funnel-queries.json"));
  for (const file of candidates) {
    if (!existsSync(file)) continue;
    try {
      const parsed = JSON.parse(readFileSync(file, "utf8"));
      const queries = Array.isArray(parsed?.queries) ? parsed.queries : [];
      if (queries.length > 0 && queries.every((q: { term?: unknown; vector?: unknown }) => typeof q?.term === "string" && Array.isArray(q?.vector))) return queries as VectorQuery[];
    } catch {
      // An unreadable cache is the same as no cache — the fixture falls back
      // to the store's own chunk vectors, never to an invented answer.
    }
  }
  return null;
}

/** One vector from a tagged float32-LE BLOB; the tag/shape checks fail closed. */
function dimFunnelVector(blob: Buffer, dims: number): Float32Array {
  const bytes = Buffer.isBuffer(blob) ? blob : Buffer.from(blob);
  if (bytes.length < VECTOR_TAG.length || bytes.subarray(0, VECTOR_TAG.length).toString("binary") !== VECTOR_TAG) {
    throw new Error("embedding blob is missing the format tag — refusing to guess the layout");
  }
  const payload = bytes.length - VECTOR_TAG.length;
  const n = payload >> 2;
  if (dims !== undefined && n !== dims) throw new Error(`vector dimension mismatch: ${n} vs ${dims}`);
  const out = new Float32Array(n);
  const view = new DataView(bytes.buffer, bytes.byteOffset + VECTOR_TAG.length, n * 4);
  for (let i = 0; i < n; i++) out[i] = view.getFloat32(i * 4, true);
  return out;
}

/** Cosines of `query` against every row of `vectors`, truncated to `dims`. */
function dimFunnelScore(vectors: Float32Array[], query: Float32Array | number[], dims: number, out: Float64Array): Float64Array {
  let qNorm = 0;
  for (let i = 0; i < dims; i++) qNorm += query[i] * query[i];
  qNorm = Math.sqrt(qNorm);
  for (let r = 0; r < vectors.length; r++) {
    const v = vectors[r];
    let dot = 0;
    let na = 0;
    for (let i = 0; i < dims; i++) {
      dot += v[i] * query[i];
      na += v[i] * v[i];
    }
    out[r] = na === 0 || qNorm === 0 ? 0 : dot / (Math.sqrt(na) * qNorm);
  }
  return out;
}

/** Top-K index order by sim desc, rowid asc (the shipped comparator's tie-break). */
function dimFunnelTopK(sims: Float64Array, k: number): number[] {
  return Array.from(sims, (sim, index) => ({ index, sim }))
    .sort((a, b) => b.sim - a.sim || a.index - b.index)
    .slice(0, k)
    .map((entry) => entry.index);
}

/** RRF fusion over the keyword ids and one vector list, in the fused order. */
function dimFunnelFuse(keywordIds: string[], vectorIds: string[]): string[] {
  const fused = new Map<string, number>();
  keywordIds.forEach((id, i) => fused.set(id, 1 / (RRF_K + i + 1)));
  vectorIds.forEach((id, i) => {
    const contribution = 1 / (RRF_K + i + 1);
    fused.set(id, (fused.get(id) ?? 0) + contribution);
  });
  return [...fused.entries()].sort((a, b) => b[1] - a[1]).map((entry) => entry[0]);
}

/** The FTS keyword candidate ids for one probe term, exactly as the query path reads them. */
function dimFunnelKeywordIds(db: DatabaseSync, term: string): string[] {
  const tokens = String(term ?? "").trim().split(/\s+/u).filter(Boolean);
  if (tokens.length === 0) return [];
  const match = tokens.map((w) => `"${w.replace(/"/gu, '""')}"`).join(" OR ");
  const rows = db
    .prepare(
      `select c.chunk_id from chunks_fts join chunks c on c.rowid = chunks_fts.rowid where chunks_fts match ? order by bm25(chunks_fts), c.path, c.section, c.line_start limit ${DIM_FUNNEL_POOL}`,
    )
    .all(match);
  return (rows as { chunk_id: string }[]).map((row) => row.chunk_id);
}

/** Deterministic synthetic store-shaped corpus for the smoke run (no live store). */
function dimFunnelSynthetic(scale: number, rowsWanted: number = 2000): DimFunnelInput {
  const random = seeded(0x975);
  const rows = Math.max(40, Math.round(rowsWanted * scale));
  const vectors: Float32Array[] = [];
  const ids: string[] = [];
  for (let r = 0; r < rows; r++) {
    const vec = new Float32Array(DIM_FUNNEL_DIMS);
    for (let d = 0; d < DIM_FUNNEL_DIMS; d++) vec[d] = (random() - 0.5) * 2;
    vectors.push(vec);
    ids.push(`doc-${r}.md#section-${r}`);
  }
  const queries = Array.from({ length: DIM_FUNNEL_QUERIES.length }, (_, i) => ({
    term: DIM_FUNNEL_QUERIES[i],
    vector: vectors[Math.floor((i * 37 + 3) % rows)],
  }));
  return { vectors, ids, queries, keyword: () => [], dataset: "synthetic", scratch: [new Float64Array(rows), new Float64Array(rows)] };
}

/**
 * One case: `make(scale)` builds the input once, then `baseline(input)` and
 * `candidate(input)` do the same work two ways. `ratio` is baseline ÷ candidate,
 * so a value above 1 means the candidate is faster.
 */
const CASES: CaseEntry[] = [
  {
    id: "array-lookup",
    title: "membership: Array.includes vs Set.has",
    baselineLabel: "Array.includes",
    candidateLabel: "Set.has",
    make(scale) {
      const size = Math.max(16, Math.round(20_000 * scale));
      const list = Array.from({ length: size }, (_, index) => `id-${index}`);
      const set = new Set(list);
      return { list, set, target: "id-absent" };
    },
    baseline(input) {
      return input.list.includes(input.target);
    },
    candidate(input) {
      return input.set.has(input.target);
    },
  },
  {
    id: "indexed-loop",
    title: "sum: forEach vs indexed for",
    baselineLabel: "Array.forEach",
    candidateLabel: "indexed for",
    make(scale) {
      const size = Math.max(32, Math.round(200_000 * scale));
      const values = Array.from({ length: size }, (_, index) => index % 97);
      return { values };
    },
    baseline(input) {
      let total = 0;
      input.values.forEach((value: number) => {
        total += value;
      });
      return total;
    },
    candidate(input) {
      let total = 0;
      const { values } = input;
      for (let index = 0; index < values.length; index += 1) total += values[index];
      return total;
    },
  },
  {
    id: "string-build",
    title: "string assembly: += in the loop vs push + join",
    baselineLabel: "+= per chunk",
    candidateLabel: "push + join",
    make(scale) {
      const size = Math.max(16, Math.round(20_000 * scale));
      return { chunks: Array.from({ length: size }, (_, index) => WORDS[index % WORDS.length]) };
    },
    baseline(input) {
      let text = "";
      for (const chunk of input.chunks) text += chunk;
      return text;
    },
    candidate(input) {
      const parts = [];
      for (const chunk of input.chunks) parts.push(chunk);
      return parts.join("");
    },
  },
  {
    id: "memoize",
    title: "pure call: recomputed vs memoized",
    baselineLabel: "recompute",
    candidateLabel: "memoized",
    make() {
      const memo = new Map();
      const fib = (n: number): number => (n < 2 ? n : fib(n - 1) + fib(n - 2));
      const memoFib = (n: number): number => {
        if (memo.has(n)) return memo.get(n) as number;
        const value: number = n < 2 ? n : memoFib(n - 1) + memoFib(n - 2);
        memo.set(n, value);
        return value;
      };
      return { fib, memoFib, n: 18 };
    },
    baseline(input) {
      return input.fib(input.n);
    },
    candidate(input) {
      return input.memoFib(input.n);
    },
  },
  {
    id: "object-shape",
    title: "object creation: properties added after the literal vs one literal shape",
    baselineLabel: "added after",
    candidateLabel: "literal shape",
    make(scale) {
      return { count: Math.max(16, Math.round(40_000 * scale)) };
    },
    baseline(input) {
      let total = 0;
      for (let index = 0; index < input.count; index += 1) {
        const shape: { a: number; b?: number; c?: number } = { a: index };
        shape.b = index + 1;
        shape.c = index + 2;
        total += shape.a + (shape.b ?? 0) + (shape.c ?? 0);
      }
      return total;
    },
    candidate(input) {
      let total = 0;
      for (let index = 0; index < input.count; index += 1) {
        const shape = { a: index, b: index + 1, c: index + 2 };
        total += shape.a + shape.b + shape.c;
      }
      return total;
    },
  },
  {
    id: "property-hoist",
    title: "hot loop: nested property read vs a hoisted local",
    baselineLabel: "obj.prop per iteration",
    candidateLabel: "hoisted local",
    make(scale) {
      return { count: Math.max(64, Math.round(1_000_000 * scale)), box: { value: 3 } };
    },
    baseline(input) {
      let total = 0;
      for (let index = 0; index < input.count; index += 1) total += input.box.value;
      return total;
    },
    candidate(input) {
      let total = 0;
      const { value } = input.box;
      for (let index = 0; index < input.count; index += 1) total += value;
      return total;
    },
  },
  {
    id: "typed-array",
    title: "numeric sum: plain Array vs Float64Array",
    baselineLabel: "Array",
    candidateLabel: "Float64Array",
    make(scale) {
      const size = Math.max(64, Math.round(500_000 * scale));
      const plain = Array.from({ length: size }, (_, index) => ((index * 37) % 1000) / 7);
      return { plain, typed: Float64Array.from(plain) };
    },
    baseline(input) {
      let total = 0;
      const { plain } = input;
      for (let index = 0; index < plain.length; index += 1) total += plain[index];
      return total;
    },
    candidate(input) {
      let total = 0;
      const { typed } = input;
      for (let index = 0; index < typed.length; index += 1) total += typed[index];
      return total;
    },
  },
  {
    id: "group-by",
    title: "grouping: manual reduce vs Object.groupBy",
    baselineLabel: "reduce into an object",
    candidateLabel: "Object.groupBy",
    make(scale) {
      const size = Math.max(32, Math.round(20_000 * scale));
      const random = seeded(7);
      const kinds = ["alpha", "beta", "gamma", "delta"];
      const records = Array.from({ length: size }, (_, index) => ({
        id: index,
        kind: kinds[Math.floor(random() * kinds.length)],
      }));
      return { records };
    },
    baseline(input) {
      return input.records.reduce((groups: Record<string, unknown[]>, record: { kind: string }) => {
        (groups[record.kind] ??= []).push(record);
        return groups;
      }, {});
    },
    candidate(input) {
      const groupBy = (Object as unknown as { groupBy: (items: unknown[], key: (item: { kind: string }) => string) => Record<string, unknown[]> }).groupBy;
      return groupBy(input.records, (record) => record.kind);
    },
  },
  {
    id: "iterator-helper",
    title: "pipeline: eager map+filter+slice vs lazy iterator + take",
    baselineLabel: "eager map + filter + slice",
    candidateLabel: "iterator map + filter + take",
    make(scale) {
      const size = Math.max(64, Math.round(200_000 * scale));
      return { values: Array.from({ length: size }, (_, index) => index) };
    },
    baseline(input) {
      return input.values.map((value: number) => value * 2).filter((value: number) => value % 3 === 0).slice(0, 10);
    },
    candidate(input) {
      return input.values
        .values()
        .map((value: number) => value * 2)
        .filter((value: number) => value % 3 === 0)
        .take(10)
        .toArray();
    },
  },
  {
    id: "vector-funnel",
    title: "vector kNN: full sort vs bounded top-K heap (decode+cosine in one walk)",
    baselineLabel: "decode + cosine + full sort",
    candidateLabel: "one-walk cosine + top-K heap",
    make(scale) {
      // Sized so one sample clears the 50ms measurement band (#975's bench
      // note: at 4k×96 the whole case sat inside the noise band — the ratio
      // flipped sign run to run, which this catalogue must never publish).
      const rows = Math.max(16, Math.round(20_000 * scale));
      const dims = 256;
      const embeddings = Array.from({ length: rows }, (_, row) => {
        const buf = Buffer.alloc(dims * 4);
        for (let d = 0; d < dims; d++) buf.writeFloatLE(((row * 7 + d * 13) % 19) / 19, d * 4);
        return buf;
      });
      const query = new Array(dims).fill(0).map((_, d) => ((d * 11) % 17) / 17);
      return { embeddings, query, dims, pool: 200 };
    },
    baseline(input) {
      const { embeddings, query, dims, pool } = input;
      const rows = embeddings.map((bytes: Buffer, rid: number) => {
        const vec = new Array(dims);
        for (let i = 0; i < dims; i++) vec[i] = bytes.readFloatLE(i * 4);
        return { rid, sim: cosineMirror(vec, query, dims) };
      });
      rows.sort((a: { sim: number; rid: number }, b: { sim: number; rid: number }) => b.sim - a.sim || a.rid - b.rid);
      return rows.slice(0, pool).length;
    },
    candidate(input) {
      const { embeddings, query, dims, pool } = input;
      const heap = [];
      for (let rid = 0; rid < embeddings.length; rid++) {
        const view = new DataView(embeddings[rid].buffer, embeddings[rid].byteOffset, dims * 4);
        let dot = 0;
        let na = 0;
        let nb = 0;
        for (let i = 0; i < dims; i++) {
          const v = view.getFloat32(i * 4, true);
          const q = query[i];
          dot += v * q;
          na += v * v;
          nb += q * q;
        }
        const denom = Math.sqrt(na) * Math.sqrt(nb);
        const sim = denom === 0 ? 0 : dot / denom;
        if (heap.length < pool) {
          heap.push(sim);
          let i = heap.length - 1;
          while (i > 0) {
            const p = (i - 1) >> 1;
            if (heap[i] >= heap[p]) break;
            [heap[i], heap[p]] = [heap[p], heap[i]];
            i = p;
          }
        } else if (sim > heap[0]) {
          heap[0] = sim;
          for (let i = 0; ; ) {
            const l = i * 2 + 1;
            const r = l + 1;
            let m = i;
            if (l < heap.length && heap[l] < heap[m]) m = l;
            if (r < heap.length && heap[r] < heap[m]) m = r;
            if (m === i) break;
            [heap[i], heap[m]] = [heap[m], heap[i]];
            i = m;
          }
        }
      }
      return heap.length;
    },
  },
  {
    id: "file-read",
    title: "file read: readFileSync(path, 'utf8') vs the Buffer form",
    baselineLabel: "readFileSync(path, 'utf8')",
    candidateLabel: "readFileSync(path).toString('utf8')",
    make() {
      const bytes = statSync(SAMPLE_FILE).size;
      return { file: SAMPLE_FILE, bytes };
    },
    baseline(input) {
      return readFileSync(input.file, "utf8").length;
    },
    candidate(input) {
      return readFileSync(input.file).toString("utf8").length;
    },
  },
  {
    id: "dim-funnel-ab",
    title: "dimension cut A/B: 4096-dim vs 512-dim fused top-K rank agreement (issue #975 S4, D4)",
    baselineLabel: "4096-dim cosine top-200",
    candidateLabel: "512-dim cosine top-200",
    analysis: true,
    make(scale) {
      const store = resolveDimFunnelStore();
      if (!store) return dimFunnelSynthetic(scale);
      // A store that cannot be opened or read (a corrupt image, or a hot
      // rollback journal blocking a read-only open) is the same "no live store"
      // the absent-store path already handles: the smoke run stays runnable and
      // the synthetic corpus names itself in `dataset` so the verdict is never
      // confused for a live-store one.
      let db = null;
      let records = null;
      try {
        db = new DatabaseSync(store, { readOnly: true });
        records = db
          .prepare("select rowid as rid, chunk_id, path, section, embedding from chunks where embedding is not null")
          .all();
      } catch {
        try {
          db?.close();
        } catch {
          // the failed open leaves nothing to close
        }
        return dimFunnelSynthetic(scale);
      }
      if (records.length === 0) {
        db.close();
        return dimFunnelSynthetic(scale);
      }
      const keep = scale < 1 ? Math.max(40, Math.round(records.length * scale)) : records.length;
      const picked = keep < records.length ? records.filter((_, i) => i % Math.ceil(records.length / keep) === 0) : records;
      const vectors: Float32Array[] = [];
      const ids: string[] = [];
      for (const record of picked) {
        vectors.push(dimFunnelVector(record.embedding as Buffer, DIM_FUNNEL_DIMS));
        ids.push(String(record.chunk_id));
      }
      const cached = readDimFunnelQueries(store);
      let queries;
      let querySource;
      if (cached !== null) {
        queries = cached.map((q) => ({ term: q.term, vector: Float32Array.from(q.vector) }));
        querySource = "cached-probe-queries";
      } else {
        // Deterministic subsample of the store's own chunk vectors — still
        // this corpus, still offline, when the one-off embed cache is absent.
        const step = Math.max(1, Math.floor(vectors.length / DIM_FUNNEL_QUERIES.length));
        queries = DIM_FUNNEL_QUERIES.map((term, i) => ({ term, vector: vectors[Math.min(vectors.length - 1, i * step)] }));
        querySource = "chunk-vector-queries";
      }
      return { vectors, ids, queries, db, dataset: "live-store", querySource, scratch: [new Float64Array(vectors.length), new Float64Array(vectors.length)] };
    },
    analyze(input) {
      const { vectors, ids, queries } = input;
      const keywordIds = (term: string): string[] => (input.db ? dimFunnelKeywordIds(input.db, term) : input.keyword(term));
      const s4096 = new Float64Array(vectors.length);
      const s512 = new Float64Array(vectors.length);
      let disagree = 0;
      let slots = 0;
      const perQuery = [];
      try {
        for (const query of queries) {
          dimFunnelScore(vectors, query.vector, DIM_FUNNEL_DIMS, s4096);
          dimFunnelScore(vectors, query.vector, DIM_FUNNEL_CUT, s512);
          const v4096 = dimFunnelTopK(s4096, DIM_FUNNEL_POOL).map((i) => ids[i]);
          const v512 = dimFunnelTopK(s512, DIM_FUNNEL_POOL).map((i) => ids[i]);
          const keyword = keywordIds(query.term);
          const fused4096 = dimFunnelFuse(keyword, v4096).slice(0, DIM_FUNNEL_TOP);
          const fused512 = dimFunnelFuse(keyword, v512).slice(0, DIM_FUNNEL_TOP);
          const shared = fused4096.filter((id) => fused512.includes(id)).length;
          disagree += Math.min(DIM_FUNNEL_TOP, fused4096.length) - shared;
          slots += Math.min(DIM_FUNNEL_TOP, fused4096.length);
          perQuery.push({ term: query.term, agreement: shared, top: Math.min(DIM_FUNNEL_TOP, fused4096.length) });
        }
      } finally {
        if (input.db) input.db.close();
      }
      const disagreementRate = slots === 0 ? 0 : disagree / slots;
      return { disagreementRate, disagree, slots, perQuery, queries: queries.length };
    },
    baseline(input) {
      return dimFunnelScore(input.vectors, input.queries[0].vector, DIM_FUNNEL_DIMS, input.scratch[0]).length;
    },
    candidate(input) {
      return dimFunnelScore(input.vectors, input.queries[0].vector, DIM_FUNNEL_CUT, input.scratch[1]).length;
    },
  },
];

const CASE_IDS = CASES.map((entry) => entry.id);

/** The shipped scan's cosine, mirrored: the vector-funnel case compares the
 *  full-sort baseline with the bounded-selection candidate. */
function cosineMirror(a: ArrayLike<number>, b: ArrayLike<number>, n: number): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < n; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  return denom === 0 ? 0 : dot / denom;
}

const USAGE = `usage: bun scripts/perf-benchmarks.ts [--json] [--smoke] [--case <id>] [--samples <n>] [--warmup <n>] [--scale <n>]
       bun scripts/perf-benchmarks.ts --list
       bun scripts/perf-benchmarks.ts --check [--catalogue <path>] [--rules <path>]
       bun scripts/perf-benchmarks.ts --scan <path>…

  --list        print every case id, sorted
  --check       refuse a catalogue and bench that name different things; exit 1 on drift
  --scan        apply the rules file's detectors to the given paths (advisory, exit 0)
  --json        the run as machine data
  --smoke       a tiny workload with one sample (a shape check, never a measurement)
`;

// The bench is bun-only: its live-store resolver reaches `bun:sqlite` through
// `store.ts`. Refuse a bare `node` invocation before that module resolves — a
// static import crashes the ESM loader with ERR_UNSUPPORTED_ESM_URL_SCHEME
// before any refusal can print. The import below stays lazy for the same reason.
if (!process.versions.bun) {
  const forwarded = process.argv.slice(2).map((arg) => ` ${arg}`).join("");
  process.stderr.write(
    `perf-benchmarks: bare \`node\` is refused — the bench requires bun (its live-store resolver imports \`bun:sqlite\`).\n` +
      `Run: \`bun scripts/perf-benchmarks.ts${forwarded}\`.\n\n${USAGE}`,
  );
  process.exit(2);
}
const { storePath } = await import("../packages/agentic-workflow/src/doc/store.ts");

/**
 * The flags each mode declares. A flag outside this set is a usage error, never
 * a silent drop: `--check --json` used to exit 0 and print no JSON, which is the
 * "accepted and ignored" defect the feedback contract refuses (external verify B3).
 * `--debug`/`--profile` are accepted everywhere — every runner subcommand takes
 * them and this program has no tiers.
 */
const MODE_FLAGS = Object.freeze({
  run: ["--json", "--smoke", "--case", "--samples", "--warmup", "--scale"],
  list: ["--list"],
  check: ["--check", "--catalogue", "--rules"],
  scan: ["--scan"],
});
const MODE_LABEL = Object.freeze({ run: "the run", list: "--list", check: "--check", scan: "--scan" });

/** A usage error: one line on stderr, the usage block, exit 2. */
function usage(message: string): never {
  process.stderr.write(`perf-benchmarks: ${message}\n\n${USAGE}`);
  process.exit(2);
}

function parseArgs(argv: string[]): Options {
  const options: Options = {
    mode: "run",
    json: false,
    smoke: false,
    case: null,
    samples: DEFAULT_SAMPLES,
    warmup: DEFAULT_WARMUP,
    scale: 1,
    catalogue: CATALOGUE,
    rules: RULES,
    scan: [],
  };
  const seen: string[] = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg: string = argv[index];
    seen.push(arg);
    if (arg === "--help" || arg === "-h") {
      process.stdout.write(USAGE);
      process.exit(0);
    } else if (arg === "--list") {
      options.mode = "list";
    } else if (arg === "--check") {
      options.mode = "check";
    } else if (arg === "--json") {
      options.json = true;
    } else if (arg === "--smoke") {
      options.smoke = true;
    } else if (arg === "--case") {
      options.case = argv[++index] ?? usage("--case needs an id");
      if (!CASE_IDS.includes(options.case)) usage(`unknown case ${options.case}`);
    } else if (arg === "--samples" || arg === "--warmup" || arg === "--scale") {
      const value = Number(argv[++index]);
      if (!Number.isFinite(value) || value < 0) usage(`${arg} expects a non-negative number`);
      (options as unknown as Record<string, unknown>)[arg.slice(2)] = value;
    } else if (arg === "--catalogue") {
      options.catalogue = path.resolve(argv[++index] ?? usage("--catalogue needs a path"));
    } else if (arg === "--rules") {
      options.rules = path.resolve(argv[++index] ?? usage("--rules needs a path"));
    } else if (arg === "--scan") {
      options.mode = "scan";
      index += 1;
      while (index < argv.length && !argv[index].startsWith("--")) {
        options.scan.push(path.resolve(argv[index]));
        index += 1;
      }
      index -= 1;
      if (options.scan.length === 0) usage("--scan needs at least one path");
    } else if (arg === "--debug" || arg === "--profile") {
      // Accepted by every subcommand of the runner; this program has no tiers.
    } else {
      usage(`unknown flag ${arg}`);
    }
  }
  const allowed = new Set([...(MODE_FLAGS as Record<string, string[]>)[options.mode], "--debug", "--profile"]);
  for (const flag of seen) {
    if (!allowed.has(flag)) usage(`${flag} does not apply to ${(MODE_LABEL as Record<string, string>)[options.mode]}`);
  }
  if (options.smoke) {
    options.scale = options.samples === DEFAULT_SAMPLES ? SMOKE_SCALE : options.scale;
    options.samples = 1;
    options.warmup = 0;
  }
  return options;
}

/** The fastest sample: the least scheduler-contaminated estimate of the engine's own cost. */
function fastest(values: number[]): number {
  return Math.min(...values);
}

/** Milliseconds per operation: `reps` calls, averaged. */
function measureOnce(run: () => unknown, reps: number): number {
  const start = performance.now();
  for (let index = 0; index < reps; index += 1) run();
  return (performance.now() - start) / reps;
}

/**
 * Repetitions that make one sample cost about TARGET_SAMPLE_MS, calibrated per
 * side: a baseline and a candidate rarely cost the same per call, and equal
 * *time* per sample is what makes the two medians comparable. A timer that sees
 * 0.0002 ms of work is measuring the clock, not the code — the empirical reason
 * the first cut of this file reported ratios that moved 3x between runs.
 */
function calibratedReps(run: () => unknown, options: Options): number {
  if (options.smoke) return 1;
  const perOp = measureOnce(run, 1);
  return Math.max(1, Math.min(2_000_000, Math.round(TARGET_SAMPLE_MS / Math.max(perOp, 1e-7))));
}

/** Warm up, then sample both sides of one case and answer its row. */
function measureCase(entry: CaseEntry, options: Options): CaseRow {
  const row: CaseRow = {
    id: entry.id,
    title: entry.title,
    baseline: entry.baselineLabel,
    candidate: entry.candidateLabel,
    baselineMs: null,
    candidateMs: null,
    ratio: null,
    verdict: "skipped",
    samples: options.samples,
  };
  let input;
  try {
    input = entry.make(options.scale);
  } catch (error) {
    row.skipped = `input unavailable: ${(error as Error).message}`;
    return row;
  }
  let analysis: { disagreementRate: number; disagree: number; slots: number; perQuery: unknown; queries: number } | null = null;
  if (entry.analysis === true) {
    try {
      analysis = (entry.analyze as (input: unknown) => { disagreementRate: number; disagree: number; slots: number; perQuery: unknown; queries: number })(input);
    } catch (error) {
      row.skipped = `analysis unavailable on this runtime: ${(error as Error).message}`;
      return row;
    }
  }
  const baselineRun = () => entry.baseline(input);
  const candidateRun = () => entry.candidate(input);
  const baselineSamples: number[] = [];
  const candidateSamples: number[] = [];
  try {
    const baselineReps = calibratedReps(baselineRun, options);
    const candidateReps = calibratedReps(candidateRun, options);
    for (let index = 0; index < options.warmup; index += 1) {
      measureOnce(baselineRun, baselineReps);
      measureOnce(candidateRun, candidateReps);
    }
    for (let index = 0; index < options.samples; index += 1) {
      baselineSamples.push(measureOnce(baselineRun, baselineReps));
      candidateSamples.push(measureOnce(candidateRun, candidateReps));
    }
  } catch (error) {
    row.skipped = `case unavailable on this runtime: ${(error as Error).message}`;
    return row;
  }
  row.baselineMs = fastest(baselineSamples);
  row.candidateMs = fastest(candidateSamples);
  row.ratio = row.candidateMs === 0 ? Number.POSITIVE_INFINITY : row.baselineMs / row.candidateMs;
  const ratio = row.ratio;
  if (analysis !== null) {
    // An analysis case answers its own verdict from the measured rate (D4:
    // ship at ≤5% disagreement, else record the measured negative) — the
    // timing ratio stays the row's ratio, never its decision.
    row.verdict = analysis.disagreementRate <= DIM_FUNNEL_THRESHOLD ? "ship" : "measured-negative";
    row.disagreementRate = analysis.disagreementRate;
    row.disagreement = `${analysis.disagree}/${analysis.slots} top-${DIM_FUNNEL_TOP} fused slots disagree across ${analysis.queries} queries (${(analysis.disagreementRate * 100).toFixed(1)}%)`;
    row.dataset = input.dataset ?? "unknown";
    row.querySource = input.querySource ?? "synthetic";
    row.threshold = DIM_FUNNEL_THRESHOLD;
    row.perQuery = analysis.perQuery;
  } else {
    row.verdict =
      ratio > 1 + NOISE_BAND
        ? "candidate-faster"
        : ratio < 1 - NOISE_BAND
          ? "baseline-faster"
          : "within-noise";
  }
  return row;
}

/** The fixed table: one header, one line per case, a skipped case saying why. */
function renderTable(rows: CaseRow[], options: Options): string {
  const width = Math.max(...rows.map((row) => row.id.length), 4);
  const lines = [
    `perf-benchmarks — ${rows.length} cases · ${process.versions.bun ? `bun ${process.versions.bun}` : `node ${process.versions.node}`} · ${options.samples} samples · scale ${options.scale}`,
    `${"case".padEnd(width)}  ${"baseline".padEnd(26)}  ${"candidate".padEnd(28)}  ${"base ms".padStart(9)}  ${"cand ms".padStart(9)}  ${"ratio".padStart(7)}  verdict`,
  ];
  for (const row of rows) {
    if (row.skipped !== undefined) {
      lines.push(`${row.id.padEnd(width)}  ${row.skipped}`);
      continue;
    }
    lines.push(
      `${row.id.padEnd(width)}  ${row.baseline.slice(0, 26).padEnd(26)}  ${row.candidate.slice(0, 28).padEnd(28)}  ${(row.baselineMs as number).toFixed(4).padStart(9)}  ${(row.candidateMs as number).toFixed(4).padStart(9)}  ${(row.ratio as number).toFixed(2).padStart(6)}x  ${row.verdict}`,
    );
    if (row.disagreement !== undefined) {
      lines.push(`  ${row.disagreement} · dataset ${row.dataset} · queries ${row.querySource} · threshold ≤${Math.round((row.threshold as number) * 100)}%`);
    }
  }
  lines.push(`noise band: ±${Math.round(NOISE_BAND * 100)}% — anything inside it is reported as within-noise, never as a win`);
  return `${lines.join("\n")}\n`;
}

/** The catalogue's pattern rows: id plus the evidence cell that must name a case or a probe. */
function parseCatalogue(text: string): CatalogueRow[] {
  const rows: CatalogueRow[] = [];
  for (const line of text.split("\n")) {
    if (!/^\|\s*\*{0,2}P\d+\*{0,2}\s*\|/u.test(line)) continue;
    const cells = line.split("|").slice(1, -1).map((cell: string) => cell.trim());
    rows.push({ id: cells[0].replace(/\*/gu, ""), evidence: cells[2] ?? "" });
  }
  return rows;
}

/** The rules file's detector rows: id, the backticked `/pattern/flags`, the severity. */
function parseRules(text: string): RuleRow[] {
  const rows: RuleRow[] = [];
  for (const line of text.split("\n")) {
    if (!/^\|\s*R\d+\s*\|/u.test(line)) continue;
    const cells = line.split("|").slice(1, -1).map((cell: string) => cell.trim());
    const idiom = /`([^`]+)`/u.exec(cells[1] ?? "");
    rows.push({ id: cells[0], source: idiom === null ? "" : idiom[1], severity: cells[2] ?? "" });
  }
  return rows;
}

/** A detector's `/pattern/flags` text → a RegExp, or null when it does not compile. */
function compileDetector(source: string): RegExp | null {
  if (!source.startsWith("/")) return null;
  const last = source.lastIndexOf("/");
  if (last <= 0) return null;
  try {
    return new RegExp(source.slice(1, last), source.slice(last + 1));
  } catch {
    return null;
  }
}

/** The deterministic gate. One printed line per finding, then the verdict. */
function check(options: Options): number {
  const findings: string[] = [];
  let catalogueText = "";
  let rulesText = "";
  try {
    catalogueText = readFileSync(options.catalogue, "utf8");
  } catch {
    findings.push(`no-catalogue ${path.relative(ROOT, options.catalogue)}`);
  }
  try {
    rulesText = readFileSync(options.rules, "utf8");
  } catch {
    findings.push(`no-rules ${path.relative(ROOT, options.rules)}`);
  }
  const rows = catalogueText === "" ? [] : parseCatalogue(catalogueText);
  const rules = rulesText === "" ? [] : parseRules(rulesText);

  if (catalogueText !== "" && rows.length < MIN_PATTERNS) findings.push(`too-few-rows ${rows.length}`);
  const cited = new Set();
  for (const row of rows) {
    const token = row.evidence.split(/\s+/u)[0] ?? "";
    const match = /^(bench|probe):([a-z0-9][a-z0-9-]*)$/u.exec(token);
    if (match === null) {
      findings.push(`missing-evidence ${row.id}`);
      continue;
    }
    if (match[1] === "bench") {
      if (!CASE_IDS.includes(match[2])) findings.push(`unknown-case ${match[2]}`);
      else cited.add(match[2]);
    }
  }
  for (const id of CASE_IDS) if (!cited.has(id)) findings.push(`uncited-case ${id}`);
  for (const rule of rules) {
    if (compileDetector(rule.source) === null) findings.push(`bad-detector ${rule.id}`);
  }

  for (const finding of findings) process.stdout.write(`${finding}\n`);
  process.stdout.write(`catalogue: ${rows.length} rows · bench: ${CASE_IDS.length} cases · rules: ${rules.length}\n`);
  if (findings.length > 0) {
    process.stdout.write("verdict: FAIL\n");
    return 1;
  }
  process.stdout.write("verdict: PASS\n");
  return 0;
}

/** Every source file under the given paths, sorted, skipping the vendored trees. */
function collectFiles(targets: string[], out: string[] = []): string[] {
  for (const target of targets) {
    let info;
    try {
      info = statSync(target);
    } catch {
      continue;
    }
    if (info.isDirectory()) {
      for (const entry of readdirSync(target, { withFileTypes: true }).sort((left, right) => left.name.localeCompare(right.name))) {
        if (entry.isDirectory()) {
          if (!SCAN_SKIP.has(entry.name)) collectFiles([path.join(target, entry.name)], out);
        } else if (SCAN_EXTENSIONS.has(path.extname(entry.name))) {
          out.push(path.join(target, entry.name));
        }
      }
    } else if (SCAN_EXTENSIONS.has(path.extname(target))) {
      out.push(target);
    }
  }
  return out;
}

/** Apply every detector to every file; advisory only, so the exit is always 0. */
function scan(options: Options): number {
  const rules = parseRules(readFileSync(options.rules, "utf8"))
    .map((rule) => ({ ...rule, regex: compileDetector(rule.source) }))
    .filter((rule) => rule.regex !== null);
  const files = collectFiles(options.scan);
  let hits = 0;
  for (const file of files) {
    let text;
    try {
      text = readFileSync(file, "utf8");
    } catch {
      continue;
    }
    const relative = path.relative(ROOT, file) || file;
    const lines = text.split("\n");
    const reported = new Set<string>();
    for (const rule of rules) {
      (rule.regex as RegExp).lastIndex = 0;
      for (const match of text.matchAll(new RegExp((rule.regex as RegExp).source, (rule.regex as RegExp).flags.includes("g") ? (rule.regex as RegExp).flags : `${(rule.regex as RegExp).flags}g`))) {
        const line = text.slice(0, match.index).split("\n").length;
        const key = `${rule.id}:${line}`;
        if (reported.has(key)) continue;
        reported.add(key);
        hits += 1;
        process.stdout.write(`${rule.severity} ${rule.id} ${relative}:${line} — ${lines[line - 1]?.trim().slice(0, 100) ?? ""}\n`);
      }
    }
  }
  process.stdout.write(`scan: ${files.length} files · ${hits} hits\n`);
  return 0;
}

const options = parseArgs(process.argv.slice(2));

if (options.mode === "list") {
  process.stdout.write(`${[...CASE_IDS].sort().join("\n")}\n`);
  process.exit(0);
}
if (options.mode === "check") process.exit(check(options));
if (options.mode === "scan") process.exit(scan(options));

const selected = options.case === null ? CASES : CASES.filter((entry) => entry.id === options.case);
const rows = selected.map((entry) => measureCase(entry, options));
if (options.json) {
  process.stdout.write(
    `${JSON.stringify(
      {
        schema: "perf-benchmarks@1",
        runtime: process.versions.bun ? `bun ${process.versions.bun}` : `node ${process.versions.node}`,
        samples: options.samples,
        scale: options.scale,
        cases: rows,
      },
      null,
      2,
    )}\n`,
  );
} else {
  process.stdout.write(renderTable(rows, options));
}
process.exit(0);
