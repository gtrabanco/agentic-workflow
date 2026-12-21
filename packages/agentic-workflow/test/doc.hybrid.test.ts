/**
 * Tests for the hybrid query mode behind the judge gate (unit 65, P7 —
 * AC15, AC17, AC18 query half, AC19).
 *
 * RRF fusion over the FTS5 and vector top-K; the keyword-only degradation
 * when no key exists and the provider-down degradation with its cause
 * declared (AC17); the model-mismatch degradation at query time (AC18); the
 * AC15 judge fixture (query shares no terms with the doc: hybrid top-3
 * returns it while keyword does not — no delta ⇒ hybrid does not ship);
 * the JS-cosine kNN runs over D4's float32-LE BLOBs (decision D11: no
 * second vec0 store).
 *
 * The S1 block (975) is the optimized full-pool funnel's red-first suite:
 * result-identity vs the shipped cosine scan (statement-mirrored baseline),
 * fetch-column minimality, the consumed row shape, the fused-path metadata
 * carry, vector-only decorrelation through the query path, and the
 * malformed-BLOB fail-closed path. Red until P3 lands the rewritten
 * vectorTopK (column-minimal fetch, bounded top-K) behind these cases.
 */

// test-obligation: protects=packages/agentic-workflow/src/doc/query.ts,packages/agentic-workflow/src/doc/embeddings.ts obligations=contract,boundary,failure-path

import { describe, it, before, after } from "node:test";
import { strictEqual, deepStrictEqual, ok, throws } from "node:assert";
import { mkdtempSync, rmSync, existsSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

import { parseDocArgs } from "../src/doc/grammar.ts";
import { queryIndex } from "../src/doc/query.ts";
import { syncIndex } from "../src/doc/sync.ts";
import { embedPendingChunks, encodeVector, decodeVector } from "../src/doc/embeddings.ts";
import { openDatabase } from "../src/doc/sqlite.ts";
import { storePath } from "../src/doc/store.ts";
import { runDocOp } from "../src/doc/retrieval.ts";
import type { DocEnvelope } from "../src/doc/envelope.ts";
import type { RetrievalArgs } from "../src/doc/grammar.ts";

/** The retrieval branch's parse answer (`--query`/`--sync`/`--status`/`--rebuild`). */
const retrieval = (argv: string[]): RetrievalArgs => parseDocArgs(argv) as RetrievalArgs;

/** The envelope's `results` row. */
interface ResultRow { path: string; section: string | null; lines: [number, number]; score: number; meta: Record<string, unknown> }

/** The `store` record the sync/rebuild envelopes carry (typed at the seam). */
interface StoreRecord {
  path: string;
  present: boolean;
  files: number;
  chunks: number;
  pending: number;
  model: string | null;
  embedded?: number;
  lastSync: { files_scanned: number; files_changed: number; files_deleted: number; embedded: number };
  rejected?: { count: number; failures: Array<{ status: number; message: string }>; chunks: string[] };
}

/** Narrow the envelope's `store` to the record the assertions read. */
const storeOf = (env: DocEnvelope): StoreRecord => env.store as StoreRecord;

/** A typed view of the `queryIndex` answer (its result rows). */
type QueryEnvelope = { ok: boolean; results: ResultRow[]; degradations: string[] };

let root: string;

function git(args: string[]): string {
  return execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", ...args], { cwd: root, encoding: "utf8" });
}

// Deterministic "semantic" embedder — F49: a STATIC concept table, written
// as fixture data (word → meaning axis) and NOT derived from the fixture's
// query pattern. The previous form derived vectors from per-branch regexes
// keyed to the exact query/doc words the judge asserts on — the delta was
// asserted into existence. Here the query and the paraphrased doc share NO
// word; they share only the axis the table assigns them, and the AC15 delta
// is measured by the production cosine + RRF path over this table.
function semanticEmbedder(model = "judge-1"): { model: string; state: { calls: number }; embed(texts: string[]): Promise<number[][]> } {
  const state = { calls: 0 };
  const CONCEPT_AXES = Object.freeze({
    reliability: ["transient", "failure", "handling", "backoff", "retryable", "retry", "errors", "exponential", "delays", "jitter"],
    gardening: ["rose", "pruning", "soil", "acidity", "frost"],
  });
  const AXIS_VECTORS = Object.freeze({ reliability: [1, 0, 0], gardening: [0, 1, 0] });
  const UNKNOWN = [0, 0, 1]; // orthogonal: an all-unknown text matches nothing
  const vectorFor = (text: string): number[] => {
    const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
    let sum = [0, 0, 0];
    let known = 0;
    for (const w of words) {
      for (const [axis, members] of Object.entries(CONCEPT_AXES)) {
        if (members.includes(w)) {
          const v = AXIS_VECTORS[axis as keyof typeof AXIS_VECTORS];
          sum = [sum[0] + v[0], sum[1] + v[1], sum[2] + v[2]];
          known += 1;
          break;
        }
      }
    }
    return known === 0 ? UNKNOWN : sum.map((s) => s / known);
  };
  return {
    model,
    state,
    async embed(texts: string[]): Promise<number[][]> {
      state.calls += 1;
      return texts.map(vectorFor);
    },
  };
}

before(async () => {
  root = mkdtempSync(join(tmpdir(), "doc-hybrid-"));
  git(["init", "-q"]);
  writeFileSync(
    join(root, "retry.md"),
    "# Resilience\n\nThe backoff policy for retryable errors uses exponential delays with jitter.\n",
  );
  writeFileSync(
    join(root, "garden.md"),
    "# Gardening\n\nRose pruning schedules depend on soil acidity and frost dates.\n",
  );
  git(["add", "-A"]);
  git(["commit", "-qm", "fixture"]);
  await syncIndex(root);
  await embedPendingChunks(root, semanticEmbedder());
});

after(() => {
  if (root && existsSync(root)) rmSync(root, { recursive: true, force: true });
});

// ── Grammar: --mode ──────────────────────────────────────────────────────

describe("hybrid grammar", () => {
  it("parses --mode hybrid on a query", () => {
    deepStrictEqual(retrieval(["--query", "t", "--mode", "hybrid"]).mode, "hybrid");
    deepStrictEqual(retrieval(["--mode", "keyword", "--query", "t"]).mode, "keyword");
  });

  it("leaves the mode absent so the query path resolves it (S2/D2), and rejects the flag elsewhere or with an unknown value", () => {
    // Issue #443 D2: the grammar stops DEFAULTING the mode; an absent flag is
    // `undefined` (auto at query time), never `"keyword"`.
    strictEqual(retrieval(["--query", "t"]).mode, undefined);
    strictEqual(retrieval(["--query", "t", "--mode", "keyword"]).mode, "keyword");
    throws(() => parseDocArgs(["--query", "t", "--mode", "quantum"]), /usage/i);
    throws(() => parseDocArgs(["--sync", "--mode", "hybrid"]), /usage/i);
    throws(() => parseDocArgs(["--query", "t", "--mode"]), /usage/i);
  });
});

// ── S2 — auto resolution at query time (issue #443, decision D1) ─────────

/** A throwaway git repo carrying `files` (path → markdown), synced but un-embedded. */
function autoFixture(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), "doc-auto-"));
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "init", "-q"], { cwd: dir });
  for (const [rel, body] of Object.entries(files)) writeFileSync(join(dir, rel), body);
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "add", "-A"], { cwd: dir });
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "commit", "-qm", "fixture"], { cwd: dir });
  return dir;
}

describe("S2 auto mode — resolution at query time (D1)", () => {
  it("S2: no --mode runs hybrid when a provider is configured and the store is embedded under the pinned model", async () => {
    const env = await queryIndex(root, "transient failure handling", {}, { embedder: semanticEmbedder() });
    ok(env.results.length >= 1, JSON.stringify(env.results));
    // The AC15 judge fixture holds through the new default path.
    strictEqual(env.results[0].path, "retry.md");
    deepStrictEqual(env.degradations, []);
  });

  it("S2: an auto query with no provider configured stays keyword and declares unavailable-embeddings-not-configured", async () => {
    const env = await queryIndex(root, "transient failure handling", {}, {});
    strictEqual(env.ok, true);
    deepStrictEqual(env.results, []);
    deepStrictEqual(env.degradations, ["unavailable-embeddings-not-configured"]);
  });

  it("S2: a store holding no embedded rows declares unavailable-embeddings-not-indexed", async () => {
    const bare = autoFixture({ "a.md": "# Alpha\nalpha body\n" });
    try {
      await syncIndex(bare);
      const env = await queryIndex(bare, "alpha", {}, { embedder: semanticEmbedder() });
      strictEqual(env.ok, true);
      deepStrictEqual(env.degradations, ["unavailable-embeddings-not-indexed"]);
      ok(env.results.some((r) => r.path === "a.md")); // keyword still answered
    } finally {
      rmSync(bare, { recursive: true, force: true });
    }
  });

  it("S2: a configured model that differs from the store pin declares embeddings-model-mismatch", async () => {
    const env = await queryIndex(root, "backoff", {}, { embedder: semanticEmbedder("judge-2") });
    strictEqual(env.ok, true);
    deepStrictEqual(env.degradations, ["embeddings-model-mismatch"]);
    ok(env.results.some((r) => r.path === "retry.md"));
  });

  it("S2: a provider that is down during the auto pass declares unavailable-embeddings-provider-down", async () => {
    const dead = {
      model: "judge-1",
      async embed() {
        throw new Error("ECONNREFUSED");
      },
    };
    const env = await queryIndex(root, "backoff", {}, { embedder: dead });
    strictEqual(env.ok, true);
    deepStrictEqual(env.degradations, ["unavailable-embeddings-provider-down"]);
    ok(env.results.some((r) => r.path === "retry.md"));
  });

  it("S2: an explicit --mode keyword still forces keyword and declares nothing", async () => {
    const env = await queryIndex(root, "transient failure handling", {}, { mode: "keyword", embedder: semanticEmbedder() });
    deepStrictEqual(env.results, []);
    deepStrictEqual(env.degradations, []);
  });

  it("S9: an auto query with a configured provider makes exactly one provider call (the query embedding)", async () => {
    const e = semanticEmbedder();
    await queryIndex(root, "transient failure handling", {}, { embedder: e });
    strictEqual(e.state.calls, 1);
  });
});

// ── S4 — the query path stays read-only (issue #443 decision 3) ──────────

describe("S4 read-only query path", () => {
  it("S4: a stale store is re-chunked by the inline sync but never re-embedded", async () => {
    const dir = autoFixture({ "retry.md": "# Resilience\n\nThe backoff policy for retryable errors uses exponential delays with jitter.\n" });
    try {
      await syncIndex(dir);
      await embedPendingChunks(dir, semanticEmbedder());
      // New content lands (staged, so it is part of the tracked corpus) and the
      // query must refresh the chunks without paying for a vector.
      writeFileSync(join(dir, "fresh.md"), "# Fresh\n\ntransient failure handling notes\n");
      execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "add", "-A"], { cwd: dir });
      const e = semanticEmbedder();
      const env = await queryIndex(dir, "transient failure handling", {}, {}).catch(() => null);
      // auto with no injected provider: keyword + declared cause, and still 0 calls
      deepStrictEqual(env!.degradations, ["unavailable-embeddings-not-configured"]);
      const hybrid = await queryIndex(dir, "transient failure handling", {}, { embedder: e });
      strictEqual(e.state.calls, 1, "only the query embedding may hit the provider");
      ok(hybrid.ok);
      const { db } = await openDatabase(storePath(dir));
      const fresh = db.prepare("select embedding from chunks where path = 'fresh.md'").all();
      db.close();
      ok(fresh.length > 0, "the inline sync must have chunked the new file");
      for (const row of fresh) strictEqual(row.embedding, null, "the query path must never embed");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// ── AC15 — the judge fixture (ship / no-ship) ────────────────────────────

describe("judge fixture (AC15)", () => {
  it("keyword mode returns NOTHING for the no-shared-terms query", async () => {
    const env = await queryIndex(root, "transient failure handling", {}, { mode: "keyword" });
    deepStrictEqual(env.results, []);
  });

  it("hybrid mode returns the paraphrased doc in the top-3 — the delta that ships P2", async () => {
    const env = await queryIndex(root, "transient failure handling", {}, {
      mode: "hybrid",
      embedder: semanticEmbedder(),
    });
    ok(env.results.length >= 1, JSON.stringify(env.results));
    ok(env.results.slice(0, 3).some((r) => r.path === "retry.md"), JSON.stringify(env.results));
    // the unrelated doc does not beat the paraphrase — unconditional top-1
    // pin (F49/VF-43: the conditional form could pass without measuring it)
    strictEqual(env.results[0].path, "retry.md");
    // the measured delta, for Evidence: keyword results = 0, hybrid top-3 = retry.md
    deepStrictEqual(env.degradations, []);
  });

  it("fused rows stay envelope-valid: path,section,lines,score,meta", async () => {
    const env = await queryIndex(root, "transient failure handling", {}, {
      mode: "hybrid",
      embedder: semanticEmbedder(),
    });
    for (const r of env.results) {
      deepStrictEqual(Object.keys(r), ["path", "section", "lines", "score", "meta"]);
      ok(Number.isFinite(r.score));
    }
  });
});

// ── AC17 — degrade, never break ──────────────────────────────────────────

describe("hybrid degradation (AC17)", () => {
  it("no key ⇒ unavailable-embeddings-not-configured, keyword still answers, exit-0 ok", async () => {
    const env = await queryIndex(root, "backoff", {}, { mode: "hybrid", embedder: null });
    strictEqual(env.ok, true);
    deepStrictEqual(env.degradations, ["unavailable-embeddings-not-configured"]);
    // keyword mode still answers: the term literally exists in retry.md
    ok(env.results.some((r) => r.path === "retry.md"), JSON.stringify(env.results));
  });

  it("provider down ⇒ unavailable-embeddings-provider-down, keyword results survive", async () => {
    const dead = {
      model: "judge-1",
      async embed() {
        throw new Error("ECONNREFUSED");
      },
    };
    const env = await queryIndex(root, "backoff", {}, { mode: "hybrid", embedder: dead });
    strictEqual(env.ok, true);
    deepStrictEqual(env.degradations, ["unavailable-embeddings-provider-down"]);
    ok(env.results.some((r) => r.path === "retry.md"));
  });

  it("an unparseable provider error maps into the declared cause, never a crash", async () => {
    const dead = {
      model: "judge-1",
      async embed() {
        throw new Error("429 too many requests");
      },
    };
    const env = await queryIndex(root, "backoff", {}, { mode: "hybrid", embedder: dead });
    deepStrictEqual(env.degradations, ["unavailable-embeddings-provider-down"]);
  });
});

// ── AC18 query half — model mismatch degrades, never ranks cross-model ───

describe("hybrid model mismatch (AC18)", () => {
  it("configured model differs from the pinned store model ⇒ declared degradation, keyword answers", async () => {
    const env = await queryIndex(root, "backoff", {}, {
      mode: "hybrid",
      embedder: semanticEmbedder("judge-2"),
    });
    strictEqual(env.ok, true);
    deepStrictEqual(env.degradations, ["embeddings-model-mismatch"]);
    ok(env.results.some((r) => r.path === "retry.md")); // keyword path intact
  });
});

// ── AC19 — cost bound (write half is P6's 0-calls pin; timing in Evidence)

describe("hybrid cost", () => {
  it("hybrid makes exactly one provider call per query (the query embedding)", async () => {
    const e = semanticEmbedder();
    await queryIndex(root, "transient failure handling", {}, { mode: "hybrid", embedder: e });
    strictEqual(e.state.calls, 1);
  });
});

// ── Vector integrity fails closed (F39/F40) ─────────────────────────────

// ── Sync-side degradation regressions (F45: F26/F27 folded without tests) ──

describe("sync-side degradations (F45 — the AC17/AC18 sync half)", () => {
  const ENV_KEY = "DOC65_FOLD_TEST_KEY";
  function syncFixture() {
    const cfgRoot = mkdtempSync(join(tmpdir(), "doc-syncdegr-"));
    execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "init", "-q"], { cwd: cfgRoot });
    writeFileSync(join(cfgRoot, "a.md"), "# Alpha\nalpha body\n");
    mkdirSync(join(cfgRoot, ".agentic-workflow"), { recursive: true });
    writeFileSync(
      join(cfgRoot, ".agentic-workflow", "index.json"),
      JSON.stringify({
        version: 1,
        store: { path: ".agentic-workflow/index/index.db" },
        provider: { baseUrl: "http://127.0.0.1:1", model: "m1", envVar: ENV_KEY },
      }),
    );
    execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "add", "-A"], { cwd: cfgRoot });
    execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "commit", "-qm", "fixture"], { cwd: cfgRoot });
    return cfgRoot;
  }

  it("provider down during --sync ⇒ ok:true, declared cause, embedded: 0 (AC17 sync half)", async () => {
    const cfgRoot = syncFixture();
    const prev = process.env[ENV_KEY];
    process.env[ENV_KEY] = "k";
    try {
      const env = await runDocOp({ op: "sync" }, { rootDir: cfgRoot });
      strictEqual(env.ok, true);
      deepStrictEqual(env.degradations, ["unavailable-embeddings-provider-down"]);
      deepStrictEqual(storeOf(env).lastSync, {
        files_scanned: 1,
        files_changed: 1,
        files_deleted: 0,
        embedded: 0,
      });
    } finally {
      if (prev === undefined) delete process.env[ENV_KEY];
      else process.env[ENV_KEY] = prev;
      rmSync(cfgRoot, { recursive: true, force: true });
    }
  });

  it("model mismatch during --sync keeps the frozen lastSync key set and declares the cause (AC18 sync half)", async () => {
    const cfgRoot = syncFixture();
    const prev = process.env[ENV_KEY];
    process.env[ENV_KEY] = "k";
    try {
      // seed a store pinned to a foreign model, then sync under provider m1
      const { db } = await openDatabase(join(cfgRoot, ".agentic-workflow", "index", "index.db"));
      db.exec("create table if not exists meta (key text primary key, value text)");
      db.prepare("insert or replace into meta (key, value) values ('emb_model', 'other')").run();
      db.close();
      const env = await runDocOp({ op: "sync" }, { rootDir: cfgRoot });
      strictEqual(env.ok, true);
      deepStrictEqual(env.degradations, ["embeddings-model-mismatch"]);
      deepStrictEqual(Object.keys(storeOf(env).lastSync), ["files_scanned", "files_changed", "files_deleted", "embedded"]);
      strictEqual(storeOf(env).lastSync.embedded, 0);
    } finally {
      if (prev === undefined) delete process.env[ENV_KEY];
      else process.env[ENV_KEY] = prev;
      rmSync(cfgRoot, { recursive: true, force: true });
    }
  });

  // ── S8/D3 — the sync envelope the native command renders (issue #443) ──

  it("S8: a successful sync reports pending 0 and the pinned model inside store, lastSync intact", async () => {
    const cfgRoot = syncFixture();
    const prev = process.env[ENV_KEY];
    process.env[ENV_KEY] = "k";
    try {
      const env = await runDocOp({ op: "sync" }, { rootDir: cfgRoot, embedder: semanticEmbedder("m1") });
      deepStrictEqual(env.degradations, []);
      strictEqual(storeOf(env).pending, 0);
      strictEqual(storeOf(env).model, "m1");
      deepStrictEqual(Object.keys(storeOf(env).lastSync), ["files_scanned", "files_changed", "files_deleted", "embedded"]);
      ok(storeOf(env).lastSync.embedded > 0);
    } finally {
      if (prev === undefined) delete process.env[ENV_KEY];
      else process.env[ENV_KEY] = prev;
      rmSync(cfgRoot, { recursive: true, force: true });
    }
  });

  it("S8: a sync whose provider is down reports every chunk pending and a null pin", async () => {
    const cfgRoot = syncFixture();
    const prev = process.env[ENV_KEY];
    process.env[ENV_KEY] = "k";
    try {
      const dead = {
        model: "m1",
        async embed() {
          throw new Error("ECONNREFUSED");
        },
      };
      const env = await runDocOp({ op: "sync" }, { rootDir: cfgRoot, embedder: dead });
      deepStrictEqual(env.degradations, ["unavailable-embeddings-provider-down"]);
      strictEqual(storeOf(env).model, null);
      strictEqual(storeOf(env).pending, storeOf(env).chunks);
      ok(storeOf(env).pending > 0);
    } finally {
      if (prev === undefined) delete process.env[ENV_KEY];
      else process.env[ENV_KEY] = prev;
      rmSync(cfgRoot, { recursive: true, force: true });
    }
  });
});

describe("vector integrity fail-closed (F39/F40)", () => {
  it("a mixed-model store degrades instead of ranking across models (F39)", async () => {
    // corrupt ONE row's model pin under the fixture provider's own model
    const { db } = await openDatabase(storePath(root));
    const row = db.prepare("select chunk_id from chunks where embedding is not null order by chunk_id limit 1").get() as { chunk_id: string };
    db.prepare("update chunks set emb_model = 'judge-OLD' where chunk_id = ?").run(row.chunk_id);
    try {
      const env = await queryIndex(root, "backoff", {}, {
        mode: "hybrid",
        embedder: semanticEmbedder(),
      });
      strictEqual(env.ok, true);
      deepStrictEqual(env.degradations, ["embeddings-model-mismatch"]);
      ok(env.results.some((r) => r.path === "retry.md")); // keyword path intact
    } finally {
      db.prepare("update chunks set emb_model = 'judge-1' where chunk_id = ?").run(row.chunk_id);
      db.close();
    }
  });

  it("a dimension-mismatched stored vector degrades instead of silently truncating (F40)", async () => {
    const { db } = await openDatabase(storePath(root));
    const row = db.prepare("select chunk_id from chunks where embedding is not null order by chunk_id limit 1").get() as { chunk_id: string };
    const good = (db.prepare("select embedding from chunks where chunk_id = ?").get(row.chunk_id) as { embedding: unknown }).embedding;
    // 5-float vector under the SAME model pin — a corrupt/foreign-shape vector
    db.prepare("update chunks set embedding = ? where chunk_id = ?").run(encodeVector([1, 2, 3, 4, 5]), row.chunk_id);
    try {
      const env = await queryIndex(root, "backoff", {}, {
        mode: "hybrid",
        embedder: semanticEmbedder(), // 3-dim query vector
      });
      strictEqual(env.ok, true);
      deepStrictEqual(env.degradations, ["embeddings-model-mismatch"]);
      ok(env.results.some((r) => r.path === "retry.md")); // keyword path intact
    } finally {
      db.prepare("update chunks set embedding = ? where chunk_id = ?").run(good as never, row.chunk_id);
      db.close();
    }
  });
});

// ── Sync-side rejection containment and rebuild embedding (fix #540) ─────

describe("sync rejection containment (S3/S4) and --rebuild embedding (S6)", () => {
  const ENV_KEY = "DOC540_REJECT_KEY";

  /** A repo with a configured provider and `count` single-chunk files. */
  function rejectionFixture(count = 3): string {
    const dir = mkdtempSync(join(tmpdir(), "doc-540-"));
    execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "init", "-q"], { cwd: dir });
    for (let i = 0; i < count; i += 1) writeFileSync(join(dir, `f${i}.md`), `# File ${i}\nbody ${i}\n`);
    mkdirSync(join(dir, ".agentic-workflow"), { recursive: true });
    writeFileSync(
      join(dir, ".agentic-workflow", "index.json"),
      JSON.stringify({
        version: 1,
        store: { path: ".agentic-workflow/index/index.db" },
        provider: { baseUrl: "http://127.0.0.1:1", model: "m1", envVar: ENV_KEY },
      }),
    );
    execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "add", "-A"], { cwd: dir });
    execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "commit", "-qm", "fixture"], { cwd: dir });
    return dir;
  }

  async function withKey<T>(fn: () => Promise<T>): Promise<T> {
    const prev = process.env[ENV_KEY];
    process.env[ENV_KEY] = "k";
    try {
      return await fn();
    } finally {
      if (prev === undefined) delete process.env[ENV_KEY];
      else process.env[ENV_KEY] = prev;
    }
  }

  it("S3/S4: a sync whose provider rejects a batch declares embeddings-request-rejected, keeps the survivors and exposes the status/body", async () => {
    const dir = rejectionFixture(3);
    try {
      await withKey(async () => {
        let calls = 0;
        const rejecting = {
          model: "m1",
          async embed(texts: string[]): Promise<number[][]> {
            calls += 1;
            if (calls === 2) {
              const error = new Error("embeddings provider 400 Bad Request: Context length exceeded for model 'm1'") as Error & { status?: number };
              error.status = 400;
              throw error;
            }
            return texts.map((_: string, i: number) => [i + 1, i + 2, i + 3]);
          },
        };
        const env = await runDocOp({ op: "sync" }, { rootDir: dir, embedder: rejecting });
        strictEqual(env.ok, true);
        deepStrictEqual(env.degradations, ["embeddings-request-rejected"]);
        strictEqual(storeOf(env).lastSync.embedded, 2, "the survivors are counted, never zeroed");
        strictEqual(storeOf(env).rejected!.count, 1);
        strictEqual(storeOf(env).rejected!.failures[0].status, 400);
        ok(/Context length exceeded/.test(storeOf(env).rejected!.failures[0].message), storeOf(env).rejected!.failures[0].message);
        strictEqual(storeOf(env).rejected!.chunks.length, 1);
        ok(storeOf(env).rejected!.chunks[0].startsWith("f1.md#"), JSON.stringify(storeOf(env).rejected!.chunks));
        strictEqual(storeOf(env).pending, 1, "the rejected chunk stays pending");
      });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("S6: --rebuild embeds the pending chunks in the same pass and reports pending/model/embedded", async () => {
    const dir = rejectionFixture(2);
    try {
      await withKey(async () => {
        const embedder = {
          model: "m1",
          state: { calls: 0 },
          async embed(texts: string[]): Promise<number[][]> {
            this.state.calls += 1;
            return texts.map((_: string, i: number) => [i + 1, i + 2, i + 3]);
          },
        };
        const env = await runDocOp({ op: "rebuild" }, { rootDir: dir, embedder });
        strictEqual(env.ok, true);
        deepStrictEqual(env.degradations, []);
        strictEqual(storeOf(env).pending, 0, "a rebuild never leaves the store keyword-only silently");
        strictEqual(storeOf(env).model, "m1");
        strictEqual(storeOf(env).embedded, 2);
        ok(embedder.state.calls >= 1);
      });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("S6: a --rebuild with no provider configured says so instead of leaving it unsaid", async () => {
    const dir = mkdtempSync(join(tmpdir(), "doc-540-kw-"));
    try {
      execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "init", "-q"], { cwd: dir });
      writeFileSync(join(dir, "a.md"), "# Alpha\nalpha body\n");
      execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "add", "-A"], { cwd: dir });
      execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "commit", "-qm", "fixture"], { cwd: dir });
      const env = await runDocOp({ op: "rebuild" }, { rootDir: dir });
      deepStrictEqual(env.degradations, ["unavailable-embeddings-not-configured"]);
      strictEqual(storeOf(env).embedded, 0);
      strictEqual(storeOf(env).model, null);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// ── The embed stage's progress (issue #718 S2) ────────────────────────────

describe("embed pass progress (issue #718 S2)", () => {
  /** The feedback channel's seam, recorded instead of written (issue #424). */
  interface ProgressRow { done: number; total: number; unit: string; detail?: string }
  interface FeedbackEvents { stages: string[]; progress: ProgressRow[]; details: string[] }
  type ProgressFeedback = {
    events: FeedbackEvents;
    start: () => void;
    stage: <T>(name: string, fn: () => T | Promise<T>) => T | Promise<T>;
    progress: (row: ProgressRow) => void;
    detail: (line: string) => void;
  };
  function progressFeedback(): ProgressFeedback {
    const events: FeedbackEvents = { stages: [], progress: [], details: [] };
    return {
      events,
      start: () => {},
      stage: async <T>(name: string, fn: () => T | Promise<T>): Promise<T> => {
        events.stages.push(name);
        return fn();
      },
      progress: (row: ProgressRow) => events.progress.push(row),
      detail: (line: string) => events.details.push(line),
    };
  }

  /** A throwaway repo with `count` one-chunk files and no provider configured. */
  function progressFixture(count: number): string {
    const dir = mkdtempSync(join(tmpdir(), "doc-718-progress-"));
    const gitArgs = ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false"];
    execFileSync("git", [...gitArgs, "init", "-q"], { cwd: dir });
    for (let i = 0; i < count; i += 1) {
      writeFileSync(join(dir, `p${String(i).padStart(2, "0")}.md`), `# Page ${i}\nbody ${i}\n`);
    }
    execFileSync("git", [...gitArgs, "add", "-A"], { cwd: dir });
    execFileSync("git", [...gitArgs, "commit", "-qm", "fixture"], { cwd: dir });
    return dir;
  }

  it("S2: --sync reports one chunks progress row per landed batch and a final total", async () => {
    const dir = progressFixture(3);
    try {
      const feedback = progressFeedback();
      const env = await runDocOp({ op: "sync" }, { rootDir: dir, embedder: semanticEmbedder("m1"), feedback });
      deepStrictEqual(env.degradations, []);
      const rows = feedback.events.progress.filter((row) => row.unit === "chunks");
      ok(rows.length >= 4, `one row per batch plus the final total, got ${JSON.stringify(rows)}`);
      const last = rows.at(-1)!;
      strictEqual(last.done, last.total, "the pass ends with its own total");
      ok(last.total > 0);
      deepStrictEqual(feedback.events.stages, ["scan", "embed", "stats"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("S2: --rebuild reports the same progress — it embeds the same pending set", async () => {
    const dir = progressFixture(2);
    try {
      const feedback = progressFeedback();
      const env = await runDocOp({ op: "rebuild" }, { rootDir: dir, embedder: semanticEmbedder("m1"), feedback });
      deepStrictEqual(env.degradations, []);
      const rows = feedback.events.progress.filter((row) => row.unit === "chunks");
      ok(rows.length >= 2, `a rebuild waits on the same pass, got ${JSON.stringify(rows)}`);
      strictEqual(rows.at(-1)!.done, rows.at(-1)!.total);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// ── The keyword-only sync declaration (issue #718 S6) ─────────────────────

describe("keyword-only sync declaration (issue #718 S6)", () => {
  function keywordFixture(): string {
    const dir = mkdtempSync(join(tmpdir(), "doc-718-kw-"));
    const gitArgs = ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false"];
    execFileSync("git", [...gitArgs, "init", "-q"], { cwd: dir });
    writeFileSync(join(dir, "a.md"), "# Alpha\nalpha body\n");
    writeFileSync(join(dir, "b.md"), "# Beta\nbeta body\n");
    // A provider block whose key is absent and an explicit chunk limit: the
    // limit is provider-independent, so a pass with and a pass without the
    // injected embedder chunk identically and the second one has nothing pending.
    mkdirSync(join(dir, ".agentic-workflow"), { recursive: true });
    writeFileSync(
      join(dir, ".agentic-workflow", "index.json"),
      JSON.stringify({
        version: 1,
        provider: { baseUrl: "http://127.0.0.1:1", model: "m1", envVar: "AGENTIC_WORKFLOW_DOC_718_TEST_KEY", chunk_limit: 90000 },
      }),
    );
    execFileSync("git", [...gitArgs, "add", "-A"], { cwd: dir });
    execFileSync("git", [...gitArgs, "commit", "-qm", "fixture"], { cwd: dir });
    return dir;
  }

  it("S6: a sync that had pending chunks with no provider declares unavailable-embeddings-not-configured", async () => {
    const dir = keywordFixture();
    try {
      const env = await runDocOp({ op: "sync" }, { rootDir: dir });
      deepStrictEqual(env.degradations, ["unavailable-embeddings-not-configured"]);
      strictEqual(storeOf(env).lastSync.embedded, 0);
      ok(storeOf(env).pending > 0, "the keyword-only corpus is stated, never silent");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("S6: a warm keyword-only sync (nothing pending) stays silent", async () => {
    const dir = keywordFixture();
    try {
      const embedded = await runDocOp({ op: "sync" }, { rootDir: dir, embedder: semanticEmbedder("m1") });
      strictEqual(storeOf(embedded).pending, 0);
      const warm = await runDocOp({ op: "sync" }, { rootDir: dir });
      deepStrictEqual(warm.degradations, [], "nothing is pending, so there is nothing to declare");
      strictEqual(storeOf(warm).pending, 0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// ── S1 — the optimized vector funnel (975; red until P3) ─────────────────
// The fixture is purpose-built and warranted by matrix: six families × ten
// docs over 24 dims, hash-pivot injectivity on the word → dim axis, the
// biggest family heavier than every smaller one by construction — every
// warranted answer below is deterministic. RED until P3 exports the seam and
// lands the rewritten scan: the direct funnel cases fail today on the
// un-exported `vectorTopK`, and the fetch-minimality case fails on the
// shipped statement, which still drags path/section/lines/meta for every
// scanned row. Red shape expected: 3 failures, not a crash of the file.

describe("S1 vector funnel — result identity + fetch minimality (975)", () => {
  const DIMS = 24;
  const ROWS = 60;
  const POOL = 48;
  const QUERY = "payload-007 alpha-f1";

  /** The embedder's own deterministic vector: word → FNV-1a → dim pivot. */
  function s1VectorOf(text: string): number[] {
    const out = new Array(DIMS).fill(0);
    const words = String(text).toLowerCase().match(/[a-z0-9]+/g) ?? [];
    for (const w of words) {
      let h = 2166136261;
      for (let k = 0; k < w.length; k++) {
        h ^= w.charCodeAt(k);
        h = Math.imul(h, 16777619);
      }
      out[Math.abs(h) % DIMS] += 1;
    }
    return out;
  }

  function s1Embedder(model = "s1funnel"): { model: string; state: { calls: number }; embed(texts: string[]): Promise<number[][]> } {
    const state = { calls: 0 };
    return {
      model,
      state,
      async embed(texts: string[]): Promise<number[][]> {
        state.calls += 1;
        return texts.map(s1VectorOf);
      },
    };
  }

  /** The shipped similarity, mirrored statement for statement (query.mjs's
   *  cosine minus the F40 throw this fixture never hits): JS float
   *  arithmetic is spec-ordered, so the mirrored loop is float-identical. */
  function cosineMirror(a: number[], b: number[]): number {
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

  /** The shipped scan, verbatim: the baseline P3's rewrite is pinned against.
   *  Reads the same columns the shipped vectorTopK reads today. */
  interface BaselineRow { chunk_id: string; path: string; section: string | null; line_start: number; line_end: number; meta: string; embedding: unknown; sim: number }
  async function baselineRows(qv: number[]): Promise<BaselineRow[]> {
    const { db } = await openDatabase(storePath(s1root));
    try {
      const rows = db
        .prepare("select chunk_id, path, section, line_start, line_end, meta, embedding from chunks where embedding is not null")
        .all() as unknown as BaselineRow[];
      const scored = rows.map((r) => ({ ...r, sim: cosineMirror(decodeVector(r.embedding as Buffer), qv) }));
      scored.sort((a, b) => b.sim - a.sim || (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
      return scored.slice(0, POOL);
    } finally {
      db.close();
    }
  }

  /** The documented observation channel: capture every SQL statement the
   *  funnel prepares through the same prepare path every caller uses. */
  function instrumented(db: { prepare: (...args: any[]) => any }): string[] {
    const statements: string[] = [];
    const orig = db.prepare.bind(db);
    db.prepare = (sql: string, ...rest: unknown[]) => {
      statements.push(String(sql));
      return orig(sql, ...rest);
    };
    return statements;
  }

  let s1root: string;
  before(async () => {
    s1root = mkdtempSync(join(tmpdir(), "doc-s1funnel-"));
    execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "init", "-q"], { cwd: s1root });
    for (let i = 0; i < ROWS; i++) {
      const family = `f${i % 6}`;
      writeFileSync(join(s1root, `d${String(i).padStart(3, "0")}.md`), `# Doc ${i} ${family}\n\npayload-${String(i).padStart(3, "0")} alpha-${family} shard-${String(i).padStart(3, "0")}\n`);
    }
    execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "add", "-A"], { cwd: s1root });
    execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "commit", "-qm", "fixture"], { cwd: s1root });
    // The injected embedder writes locally with no network; the pass-level
    // pacing interval is the only real delay, so it is paused here via the
    // test seam `opts.pacing` — the provider-shaped defaults are for provider
    // round-trips this fixture never makes.
    await syncIndex(s1root);
    await embedPendingChunks(s1root, s1Embedder(), { pacing: { requestsPerMinute: 60000 } });
  });
  after(() => {
    if (s1root && existsSync(s1root)) rmSync(s1root, { recursive: true, force: true });
  });

  it("S1: vectorTopK returns the shipped cosine scan's pool with order and row metadata intact (result identity)", async () => {
    const qv = s1VectorOf(QUERY);
    const expected = (await baselineRows(qv)).map((r) => [r.chunk_id, r.path, r.section, r.line_start, r.line_end, r.meta]);
    ok(expected.length === POOL, `baseline answers ${expected.length}, wanted the pinned pool ${POOL}`);
    // Dynamic: the seam is P3's export — red on the missing name, never a
    // link-time failure that kills the file.
    const { vectorTopK } = await import("../src/doc/query.ts");
    const { db } = await openDatabase(storePath(s1root));
    try {
      const got = await vectorTopK(db, qv, POOL);
      const gotT = got.map((r) => [r.chunk_id, r.path, r.section, r.line_start, r.line_end, r.meta]);
      deepStrictEqual(gotT, expected);
    } finally {
      db.close();
    }
  });

  it("S1: the scan statement fetches the vector alone — no path/section/lines/meta/body columns per scanned row (fetch-column minimality)", async () => {
    const { vectorTopK } = await import("../src/doc/query.ts");
    const { db } = await openDatabase(storePath(s1root));
    try {
      const statements = instrumented(db);
      await vectorTopK(db, s1VectorOf(QUERY), POOL);
      ok(statements.length >= 1, "vectorTopK never prepared a statement — the funnel writes its read inline or per row, unobservable");
      const scans = statements.filter((sql) => /\bembedding\b/.test(sql));
      ok(scans.length >= 1, `no statement fetches the vector column: ${JSON.stringify(statements)}`);
      for (const sql of scans) {
        ok(!/\b(path|section|line_start|line_end|meta|body)\b/i.test(sql), `the scan drags metadata per scanned row: ${sql}`);
      }
    } finally {
      db.close();
    }
  });

  it("S1: the funnel's rows still carry every key the fused path consumes (consumed row shape unchanged)", async () => {
    const { vectorTopK } = await import("../src/doc/query.ts");
    const { db } = await openDatabase(storePath(s1root));
    try {
      const got = await vectorTopK(db, s1VectorOf(QUERY), POOL);
      ok(got.length >= 1 && got.length <= POOL);
      for (const key of ["chunk_id", "path", "section", "line_start", "line_end", "meta"]) {
        ok(key in got[0], `the rewritten funnel dropped ${key} — fuseRrf/toResults consume it`);
      }
    } finally {
      db.close();
    }
  });

  it("S1: fused candidates keep envelope-valid result rows through the query path (metadata preserved)", async () => {
    const env = await queryIndex(s1root, QUERY, {}, { mode: "hybrid", embedder: s1Embedder() });
    deepStrictEqual(env.degradations, []);
    ok(env.results.length >= 1);
    for (const r of env.results) deepStrictEqual(Object.keys(r), ["path", "section", "lines", "score", "meta"]);
  });

  it("S1: vector-only decorrelation — a query sharing no corpus term still ranks hybrid results (34% counter-example)", async () => {
    const e = s1Embedder();
    const env = await queryIndex(s1root, "unseen corpus shard relevant", {}, { mode: "hybrid", embedder: e });
    deepStrictEqual(env.degradations, []);
    ok(env.results.length >= 1, "vector-only candidates must reach the fused answer");
    strictEqual(e.state.calls, 1);
  });

  it("S1: a fake-shape embedded vector degrades with embeddings-model-mismatch — the rewritten scan fails closed too (fail-closed decode)", async () => {
    const { db: raw } = await openDatabase(storePath(s1root));
    const row = raw.prepare("select chunk_id, embedding from chunks where embedding is not null order by chunk_id limit 1").get() as { chunk_id: string; embedding: unknown };
    const good = row.embedding;
    raw.prepare("update chunks set embedding = ? where chunk_id = ?").run(encodeVector([1, 2, 3]), row.chunk_id);
    try {
      const env = await queryIndex(s1root, QUERY, {}, { mode: "hybrid", embedder: s1Embedder() });
      deepStrictEqual(env.degradations, ["embeddings-model-mismatch"]);
      ok(env.results.some((r) => r.path.startsWith("d0")), "keyword results survive");
    } finally {
      raw.prepare("update chunks set embedding = ? where chunk_id = ?").run(good as never, row.chunk_id);
      raw.close();
    }
  });
});
