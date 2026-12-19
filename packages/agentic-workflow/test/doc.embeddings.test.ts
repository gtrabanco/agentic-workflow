/**
 * Tests for the embeddings write path (unit 65, P6 — AC16, AC18, and the
 * write half of AC19/AC17).
 *
 * Provider config with pi-style precedence (CLI > environment > config >
 * default, D10), float32-LE vectors behind a format tag with a pinned model
 * column, re-embedding only the chunks of a changed file asserted by mock
 * API call counts (AC16), zero API calls on a warm sync (AC19's write half),
 * and the model-mismatch fail-closed rule (no cross-model store, AC18's
 * write half — the query side degrades in P7).
 */

import { describe, it, before, after } from "node:test";
import { strictEqual, deepStrictEqual, ok, throws, rejects } from "node:assert";
import { mkdtempSync, mkdirSync, rmSync, existsSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

import {
  encodeVector,
  decodeVector,
  VECTOR_TAG,
  resolveEmbedConfig,
  makeOpenAIProvider,
  embedPendingChunks,
  storedEmbeddingModel,
  resolvePacing,
  DEFAULT_PACING,
  type EmbedTransport,
  type ResolvedPacing,
} from "../src/doc/embeddings.ts";
import { syncIndex } from "../src/doc/sync.ts";
import { storePath } from "../src/doc/store.ts";
import { openDatabase } from "../src/doc/sqlite.ts";

let root: string;

function git(args: string[]): string {
  return execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", ...args], { cwd: root, encoding: "utf8" });
}

function mockEmbedder(model: string, dim = 3): { model: string; state: { calls: number; batches: number[] }; embed: EmbedTransport["embed"] } {
  const state = { calls: 0, batches: [] as number[] };
  return {
    model,
    state,
    async embed(texts) {
      state.calls += 1;
      state.batches.push(texts.length);
      return texts.map((_, i) => Array.from({ length: dim }, (_, j) => (i + 1) * 0.1 + j * 0.01));
    },
  };
}

before(() => {
  root = mkdtempSync(join(tmpdir(), "doc-embed-"));
  git(["init", "-q"]);
  writeFileSync(join(root, "a.md"), "# Alpha\nalpha body\n\n## Alpha two\nmore\n");
  writeFileSync(join(root, "b.md"), "# Beta\nbeta body\n");
  git(["add", "-A"]);
  git(["commit", "-qm", "fixture"]);
});

after(() => {
  if (root && existsSync(root)) rmSync(root, { recursive: true, force: true });
});

// ── Vector encoding (D4: float32-LE behind a format tag) ─────────────────

describe("vector encoding", () => {
  it("roundtrips float32 values through the tagged little-endian blob", () => {
    const v = [1.5, -2.25, 0.000001, 12345.678];
    const blob = encodeVector(v);
    ok(blob instanceof Uint8Array);
    strictEqual(blob.subarray(0, VECTOR_TAG.length).toString("binary"), VECTOR_TAG);
    const back = decodeVector(blob);
    strictEqual(back.length, v.length);
    for (let i = 0; i < v.length; i++) ok(Math.abs(back[i] - v[i]) < 1e-3, `slot ${i}: ${back[i]} vs ${v[i]}`); // float32 precision
  });

  it("refuses to decode a blob without the format tag (never guess the layout)", () => {
    throws(() => decodeVector(new Uint8Array([1, 2, 3, 4])), /tag/i);
  });

  it("encodes little-endian deterministically", () => {
    const a = encodeVector([0.5]);
    const b = encodeVector([0.5]);
    deepStrictEqual([...a], [...b]);
    // 0.5 float32 LE = 00 00 00 3f after the tag
    const payload = a.subarray(VECTOR_TAG.length);
    deepStrictEqual([...payload], [0, 0, 0, 0x3f]);
  });
});

// ── Provider resolution (D10 precedence) ─────────────────────────────────

describe("embed config resolution", () => {
  const CONFIG = { provider: { baseUrl: "cfg-url", model: "cfg-model", envVar: "MINE" } };

  it("resolves from config + the config-named env var for the key", () => {
    const c = resolveEmbedConfig({ config: CONFIG, env: { MINE: "env-key" } });
    deepStrictEqual(c, { configured: true, baseUrl: "cfg-url", model: "cfg-model", apiKey: "env-key" });
  });

  it("direct pi-style env vars override the config fields", () => {
    const c = resolveEmbedConfig({
      config: CONFIG,
      env: {
        MINE: "env-key",
        AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL: "env-url",
        AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MODEL: "env-model",
      },
    });
    deepStrictEqual(c, { configured: true, baseUrl: "env-url", model: "env-model", apiKey: "env-key" });
  });

  it("CLI beats environment beats config (D10 order)", () => {
    const c = resolveEmbedConfig({
      config: CONFIG,
      env: { MINE: "env-key", AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MODEL: "env-model" },
      cli: { baseUrl: "cli-url", model: "cli-model", apiKey: "cli-key" },
    });
    deepStrictEqual(c, { configured: true, baseUrl: "cli-url", model: "cli-model", apiKey: "cli-key" });
  });

  it("absent everywhere ⇒ not configured (never a hard failure, AC17's root)", () => {
    deepStrictEqual(resolveEmbedConfig({ config: { provider: null }, env: {} }).configured, false);
    deepStrictEqual(resolveEmbedConfig({ config: CONFIG, env: {} }).configured, false); // key missing
    deepStrictEqual(resolveEmbedConfig({ config: {}, env: {} }).configured, false);
  });
});

// ── Write path: incremental embeddings (AC16) ────────────────────────────

describe("embeddings write path", () => {
  it("absent provider ⇒ sync embeds nothing and exits clean", async () => {
    const r = await syncIndex(root);
    const { db } = await openDatabase(storePath(root));
    const embedded = db.prepare("select count(*) as n from chunks where embedding is not null").get()!.n;
    db.close();
    strictEqual(embedded, 0);
    ok(r.filesScanned >= 2);
  });

  it("first embed batches per file and stores tagged blobs under the pinned model", async () => {
    const e = mockEmbedder("mock-1");
    const r = await embedPendingChunks(root, e);
    // two files with chunks → one call per file (batches, not per chunk)
    strictEqual(r.model, "mock-1");
    ok(r.calls >= 1 && r.calls <= 2, `calls=${r.calls}`);
    strictEqual(await storedEmbeddingModel(root), "mock-1");
    const { db } = await openDatabase(storePath(root));
    const rows = db.prepare("select embedding, emb_model from chunks where embedding is not null").all();
    db.close();
    ok(rows.length >= 3);
    for (const row of rows as Array<Record<string, any>>) {
      strictEqual(row.emb_model, "mock-1");
      // byte-wise tag check (bun returns plain Uint8Array, not Buffer)
      ok(
        VECTOR_TAG.split("").every((ch, i) => row.embedding[i] === ch.charCodeAt(0)),
      );
      ok(decodeVector(row.embedding).length > 0);
    }
  });

  it("warm sync makes 0 API calls (AC19's write half)", async () => {
    const e = mockEmbedder("mock-1");
    const r = await embedPendingChunks(root, e);
    strictEqual(r.calls, 0);
    strictEqual(r.embedded, 0);
  });

  it("changing one file re-embeds only that file's chunks (AC16)", async () => {
    const before = await chunkEmbeddings(root);
    const e = mockEmbedder("mock-1");
    writeFileSync(join(root, "b.md"), "# Beta\nbeta body changed\nnew section here\n");
    git(["add", "-A"]);
    git(["commit", "-qm", "change b"]);
    await syncIndex(root); // no embedder: pure content sync
    const r = await embedPendingChunks(root, e);
    strictEqual(r.calls, 1); // one batch — b.md's chunks only
    strictEqual(r.embedded, 1); // b.md's single section chunk
    const after = await chunkEmbeddings(root);
    // untouched file's vectors are byte-identical
    for (const [id, blob] of Object.entries(before)) {
      if (id.startsWith("a.md")) deepStrictEqual([...after[id]], [...(blob as Uint8Array)]);
    }
    // changed file's chunks got fresh vectors
    ok(after["b.md#beta"].length > 0);
  });

  it("model mismatch fails closed: no re-embed, no cross-model store (AC18 write half)", async () => {
    const e2 = mockEmbedder("mock-2");
    const r = await embedPendingChunks(root, e2);
    strictEqual(r.skipped, true);
    strictEqual(r.reason, "embeddings-model-mismatch");
    strictEqual(e2.state.calls, 0); // never called
    const { db } = await openDatabase(storePath(root));
    const models = db.prepare("select distinct emb_model from chunks where embedding is not null").all();
    db.close();
    deepStrictEqual(models.map((m) => m.emb_model), ["mock-1"]); // old model only, consistent
  });

  it("a store rebuilt under the new model embeds everything under it", async () => {
    const { rebuildIndex } = await import("../src/doc/sync.ts");
    const e3 = mockEmbedder("mock-3");
    await rebuildIndex(root);
    const r = await embedPendingChunks(root, e3);
    ok(r.embedded >= 3);
    ok(r.calls >= 1);
    strictEqual(await storedEmbeddingModel(root), "mock-3");
    const { db } = await openDatabase(storePath(root));
    const models = db.prepare("select distinct emb_model from chunks where embedding is not null").all();
    db.close();
    deepStrictEqual(models.map((m) => m.emb_model), ["mock-3"]);
  });
});

async function chunkEmbeddings(root: string): Promise<Record<string, any>> {
  const { db } = await openDatabase(storePath(root));
  const rows = db.prepare("select chunk_id, embedding from chunks where embedding is not null").all();
  db.close();
  return Object.fromEntries(rows.map((r: Record<string, any>) => [r.chunk_id, r.embedding]));
}

// makeOpenAIProvider is exercised for shape only — no network in tests.
describe("openai-compatible provider", () => {
  it("builds a provider with the pinned model and a batched embed function", async () => {
    const p = makeOpenAIProvider({ baseUrl: "http://127.0.0.1:9", apiKey: "k", model: "m", fetchImpl: async () => { throw new Error("offline"); } });
    strictEqual(p.model, "m");
    await rejects(() => p.embed(["x"]), /offline/); // dead endpoint throws, never silently returns junk
  });
});

// ── S3/S9/S10 — sync resilience: pacing, retry, resume (issue #443) ───────
//
// The defects these cover: `embedPendingChunks` called `provider.embed` with no
// try/catch, no retry, no pacing and no batch cap, and wrote the pinned-model
// meta only after the whole pass — one 429 aborted the run and left the store
// 38 % embedded and unpinned (issue #443 background).

/** A throwaway git repo carrying `files` (path → markdown). */
function resilienceFixture(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), "doc-pace-"));
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "init", "-q"], { cwd: dir });
  for (const [rel, body] of Object.entries(files)) writeFileSync(join(dir, rel), body as string);
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "add", "-A"], { cwd: dir });
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "commit", "-qm", "fixture"], { cwd: dir });
  return dir;
}

/** `count` single-section files — one chunk each, so one batch each. */
function manyFiles(count: number): Record<string, string> {
  const files: Record<string, string> = {};
  for (let i = 0; i < count; i += 1) files[`f${String(i).padStart(3, "0")}.md`] = `# File ${i}\nbody ${i}\n`;
  return files;
}

/** A virtual clock so a paced run is measured without waiting. */
function virtualClock(): { sleeps: number[]; now: () => number; sleep: (ms: number) => Promise<void> } {
  let t = 0;
  const sleeps: number[] = [];
  return {
    sleeps,
    now: () => t,
    sleep: async (ms: number) => {
      sleeps.push(ms);
      t += ms;
    },
  };
}

/** A provider that records every batch it was handed. */
interface RecordingState {
  calls: number;
  batches: string[][];
}

function recordingEmbedder(model = "mock-1"): { model: string; state: RecordingState; embed: EmbedTransport["embed"] } {
  const state: RecordingState = { calls: 0, batches: [] };
  return {
    model,
    state,
    async embed(texts) {
      state.calls += 1;
      state.batches.push([...texts]);
      return texts.map((_, i) => [i + 1, i + 2, i + 3]);
    },
  };
}

/** A 429/500 carrying the machine-readable status the retry policy branches on. */
function providerError(status: number, message?: string): Error & { status: number; retryAfter?: number } {
  const error = new Error(message ?? `embeddings provider ${status}`) as Error & { status: number; retryAfter?: number };
  error.status = status;
  return error;
}

describe("S10 pacing resolution (D4)", () => {
  it("S10: resolves the provider's published limits as defaults", () => {
    deepStrictEqual(resolvePacing({}), { ...DEFAULT_PACING });
    strictEqual(DEFAULT_PACING.batchSize, 32);
    strictEqual(DEFAULT_PACING.requestsPerMinute, 60);
  });

  it("S10: a config value overrides its default and leaves the rest alone", () => {
    const pacing = resolvePacing({ config: { provider: { pacing: { batchSize: 8, requestsPerMinute: 120 } } } });
    strictEqual(pacing.batchSize, 8);
    strictEqual(pacing.requestsPerMinute, 120);
    strictEqual(pacing.maxAttempts, DEFAULT_PACING.maxAttempts);
  });

  it("S10: an environment override wins over the config, per parameter", () => {
    const pacing = resolvePacing({
      config: { provider: { pacing: { batchSize: 8 } } },
      env: {
        AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BATCH_SIZE: "5",
        AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MAX_ATTEMPTS: "2",
      },
    });
    strictEqual(pacing.batchSize, 5);
    strictEqual(pacing.maxAttempts, 2);
  });

  it("S10: a non-positive or unparseable value is refused by name, never paced as NaN", () => {
    for (const value of ["0", "-1", "abc", ""]) {
      throws(
        () => resolvePacing({ env: { AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BATCH_SIZE: value } }),
        /AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BATCH_SIZE|batchSize/,
        `accepted ${JSON.stringify(value)}`,
      );
    }
    throws(() => resolvePacing({ config: { provider: { pacing: { requestsPerMinute: 1.5 } } } }), /requestsPerMinute/);
  });
});

describe("S3/S9 sync resilience (D5)", () => {
  it("S3: survives a provider that 429s every 20th batch — the run completes, everything is embedded, the pin is written", async () => {
    const dir = resilienceFixture(manyFiles(20));
    try {
      await syncIndex(dir);
      const clock = virtualClock();
      const inner = recordingEmbedder("mock-retry");
      const flaky: EmbedTransport = {
        model: inner.model,
        async embed(texts) {
          inner.state.calls += 1;
          if (inner.state.calls % 20 === 0) throw providerError(429, "429 too many requests");
          inner.state.batches.push([...texts]);
          return texts.map((_, i) => [i + 1, i + 2, i + 3]);
        },
      };
      const result = await embedPendingChunks(dir, flaky, { sleep: clock.sleep, now: clock.now, random: () => 0 });
      strictEqual(result.embedded, 20);
      strictEqual(inner.state.calls, 21, "the 20th request is retried once");
      strictEqual(await storedEmbeddingModel(dir), "mock-retry");
      const { db } = await openDatabase(storePath(dir));
      const pending = db.prepare("select count(*) as n from chunks where embedding is null").get()!.n;
      db.close();
      strictEqual(pending, 0);
      ok(clock.sleeps.length >= 1, "the retry must back off before it re-sends");

      // AC19 bound unchanged: a warm store makes 0 API calls.
      const warm = recordingEmbedder("mock-retry");
      const again = await embedPendingChunks(dir, warm, { sleep: clock.sleep, now: clock.now, random: () => 0 });
      strictEqual(again.calls, 0);
      strictEqual(warm.state.calls, 0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("S3: one request never carries more texts than batchSize (the provider's 32-text cap)", async () => {
    const sections = Array.from({ length: 40 }, (_, i) => `## Section ${i}\nbody ${i}\n`).join("\n");
    const dir = resilienceFixture({ "big.md": `# Big\nintro\n\n${sections}` });
    try {
      await syncIndex(dir);
      const clock = virtualClock();
      const e = recordingEmbedder("mock-cap");
      await embedPendingChunks(dir, e, { sleep: clock.sleep, now: clock.now, random: () => 0, pacing: { batchSize: 32 } });
      ok(e.state.batches.length >= 2, `batches=${e.state.batches.length}`);
      for (const batch of e.state.batches) ok(batch.length <= 32, `batch of ${batch.length}`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("S3: requests are paced at the configured rate — the recorded waits respect the interval", async () => {
    const dir = resilienceFixture(manyFiles(3));
    try {
      await syncIndex(dir);
      const clock = virtualClock();
      const e = recordingEmbedder("mock-pace");
      await embedPendingChunks(dir, e, { sleep: clock.sleep, now: clock.now, random: () => 0, pacing: { requestsPerMinute: 60 } });
      strictEqual(e.state.calls, 3);
      deepStrictEqual(clock.sleeps, [1000, 1000]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("S9: a run that stops part-way is resumed — the re-run embeds only the remainder", async () => {
    const dir = resilienceFixture(manyFiles(6));
    try {
      await syncIndex(dir);
      const clock = virtualClock();
      // Batch 3 exhausts its ladder on a retryable 503 — the provider is down, so
      // the pass stops (issue #540 narrowed this to retryable failures only).
      // Batches 1-2 landed and are committed, so the store's own pending
      // predicate is the resume point.
      const failing: EmbedTransport & { calls: number } = {
        model: "mock-resume",
        calls: 0,
        async embed(texts) {
          this.calls += 1;
          if (this.calls === 3) throw providerError(503, "503 service unavailable");
          return texts.map((_, i) => [i + 1, i + 2, i + 3]);
        },
      };
      await rejects(() => embedPendingChunks(dir, failing, { sleep: clock.sleep, now: clock.now, random: () => 0, pacing: { maxAttempts: 1 } }), /503/);
      const { db } = await openDatabase(storePath(dir));
      const landed = db.prepare("select chunk_id, body from chunks where embedding is not null order by chunk_id").all();
      const pending = db.prepare("select chunk_id, body from chunks where embedding is null order by path, rowid").all();
      db.close();
      strictEqual(landed.length, 2, "the two landed batches stay committed");
      strictEqual(pending.length, 4);

      const resumed = recordingEmbedder("mock-resume");
      const result = await embedPendingChunks(dir, resumed, { sleep: clock.sleep, now: clock.now, random: () => 0 });
      strictEqual(resumed.state.calls, pending.length, "one request per remaining chunk, none re-sent");
      strictEqual(result.embedded, pending.length);
      // The already-embedded rows were never part of a re-sent batch.
      const resent = new Set(resumed.state.batches.flat());
      for (const row of landed as Array<Record<string, any>>) strictEqual(resent.has(row.body), false, "an embedded chunk was re-sent");
      for (const row of pending as Array<Record<string, any>>) strictEqual(resent.has(row.body), true, "a pending chunk was skipped");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("S3: a partially successful pass pins the model that produced the stored vectors", async () => {
    const dir = resilienceFixture(manyFiles(4));
    try {
      await syncIndex(dir);
      const clock = virtualClock();
      const failing: EmbedTransport & { calls: number } = {
        model: "mock-pin",
        calls: 0,
        async embed(texts) {
          this.calls += 1;
          if (this.calls >= 2) throw providerError(500, "500 server error");
          return texts.map((_, i) => [i + 1, i + 2, i + 3]);
        },
      };
      await rejects(() => embedPendingChunks(dir, failing, { sleep: clock.sleep, now: clock.now, random: () => 0, pacing: { maxAttempts: 2 } }));
      strictEqual(await storedEmbeddingModel(dir), "mock-pin", "the first landed batch must pin the store");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("S3: a non-retryable provider error is not retried and never aborts the pass (issue #540 S2)", async () => {
    const dir = resilienceFixture(manyFiles(2));
    try {
      await syncIndex(dir);
      const clock = virtualClock();
      const bad: EmbedTransport & { calls: number } = {
        model: "mock-bad",
        calls: 0,
        async embed() {
          this.calls += 1;
          throw providerError(401, "401 unauthorized");
        },
      };
      const result = await embedPendingChunks(dir, bad, {
        sleep: clock.sleep,
        now: clock.now,
        random: () => 0,
        // A backoff would spend 7000 ms before a second attempt, so `sleeps`
        // below isolates the pacing interval from a retry.
        pacing: { baseDelayMs: 7000, requestsPerMinute: 60 },
      });
      strictEqual(result.embedded, 0);
      strictEqual(result.rejected.length, 2, "one rejected batch per file");
      strictEqual(bad.calls, 2, "one attempt per batch: a 401 is never retried");
      deepStrictEqual(clock.sleeps, [1000], "only the pacing interval (60 rpm) — no backoff was spent; " + JSON.stringify(clock.sleeps));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("S3: Retry-After is honoured when the provider names it", async () => {
    const dir = resilienceFixture(manyFiles(2));
    try {
      await syncIndex(dir);
      const clock = virtualClock();
      const provider: EmbedTransport & { calls: number } = {
        model: "mock-after",
        calls: 0,
        async embed(texts) {
          this.calls += 1;
          if (this.calls === 1) {
            const error = providerError(429, "429 too many requests");
            error.retryAfter = 3;
            throw error;
          }
          return texts.map((_, i) => [i + 1, i + 2, i + 3]);
        },
      };
      await embedPendingChunks(dir, provider, { sleep: clock.sleep, now: clock.now, random: () => 0, pacing: { requestsPerMinute: 60000 } });
      strictEqual(provider.calls, 3); // one 429 + one retry + the second file
      ok(clock.sleeps.includes(3000), `sleeps=${JSON.stringify(clock.sleeps)}`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// ── Bounded provider requests (issue #718 S3) ─────────────────────────────

describe("S3 bounded provider requests (issue #718)", () => {
  it("S3: the fetch timeout is a pacing knob, defaulting to 30000 ms", () => {
    strictEqual(DEFAULT_PACING.fetchTimeoutMs, 30000);
    strictEqual(resolvePacing({}).fetchTimeoutMs, 30000);
    strictEqual(
      resolvePacing({ config: { provider: { pacing: { fetchTimeoutMs: 2500 } } } }).fetchTimeoutMs,
      2500,
    );
    strictEqual(
      resolvePacing({ env: { AGENTIC_WORKFLOW_DOC_EMBEDDINGS_FETCH_TIMEOUT_MS: "7000" } }).fetchTimeoutMs,
      7000,
    );
    throws(
      () => resolvePacing({ env: { AGENTIC_WORKFLOW_DOC_EMBEDDINGS_FETCH_TIMEOUT_MS: "0" } }),
      /fetchTimeoutMs/,
    );
  });

  it("S3: the provider's POST carries an AbortSignal that fires at the configured timeout", async () => {
    let seen: RequestInit | null = null;
    const provider = makeOpenAIProvider({
      baseUrl: "http://provider.test/v1",
      apiKey: "k",
      model: "m",
      fetchTimeoutMs: 25,
      fetchImpl: (url: string, init: RequestInit) => {
        seen = init;
        return new Promise((_, reject) => {
          init.signal!.addEventListener("abort", () => reject(init.signal!.reason));
        });
      },
    });
    await rejects(
      () => provider.embed(["x"]),
      (error) => (error as Error & { status?: number }).name === "TimeoutError" && (error as Error & { status?: number }).status === undefined,
      "a stalled socket aborts instead of hanging the pass",
    );
    ok(seen!.signal instanceof AbortSignal);
  });

  it("S3: a timed-out request rides the retry ladder and the pass completes", async () => {
    const dir = resilienceFixture({ "a.md": "# A\nbody a\n", "b.md": "# B\nbody b\n" });
    try {
      await syncIndex(dir);
      const clock = virtualClock();
      let calls = 0;
      const provider = makeOpenAIProvider({
        baseUrl: "http://provider.test/v1",
        apiKey: "k",
        model: "mock-timeout",
        fetchTimeoutMs: 10,
        fetchImpl: ((url: string, init: RequestInit) => {
          calls += 1;
          if (calls === 1) {
            return new Promise((_, reject) => {
              init.signal!.addEventListener("abort", () => reject(init.signal!.reason));
            });
          }
          return Promise.resolve({ ok: true, json: async () => ({ data: [{ embedding: [1, 0, 0] }] }) });
        }) as unknown as (url: string, init: RequestInit) => Promise<Response>,
      });
      const result = await embedPendingChunks(dir, provider, {
        sleep: clock.sleep,
        now: clock.now,
        random: () => 0,
        pacing: { maxAttempts: 2, requestsPerMinute: 60000 },
      });
      strictEqual(calls, 3, "the stalled request is retried once, then the next file is one more request");
      strictEqual(result.embedded, 2, "every chunk landed");
      ok(clock.sleeps.some((ms) => ms >= 1000), "the ladder backed off before re-sending");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// ── Keyword-only paths (issue #816) ──────────────────────────────────────

describe("keyword-only paths (issue #816)", () => {
  let kwRoot: string;

  function git2(args: string[]): string {
    return execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", ...args], { cwd: kwRoot, encoding: "utf8" });
  }

  /** A keyword-only fixture: a normal file plus the shipped-default journal. */
  before(async () => {
    kwRoot = mkdtempSync(join(tmpdir(), "doc-keyword-only-"));
    git2(["init", "-q"]);
    mkdirSync(join(kwRoot, "docs"), { recursive: true });
    writeFileSync(join(kwRoot, "a.md"), "# Alpha\nalpha body brief\n\n## Alpha two\nmore brief notes\n");
    writeFileSync(join(kwRoot, "docs", "LOGS.md"), "# Session log\n\n- brief entry one\n\n## Entry two\n\n- brief entry two\n");
    git2(["add", "-A"]);
    git2(["commit", "-qm", "fixture"]);
    await syncIndex(kwRoot);
  });

  after(() => {
    if (kwRoot && existsSync(kwRoot)) rmSync(kwRoot, { recursive: true, force: true });
  });

  it("the shipped default embeds everything except the journal, and reports pending 0", async () => {
    const e = mockEmbedder("mock-816");
    const r = await embedPendingChunks(kwRoot, e);
    strictEqual(r.model, "mock-816");
    ok(r.embedded >= 2, `embedded=${r.embedded}`);

    const { db } = await openDatabase(storePath(kwRoot));
    const kwChunks = db.prepare("select body, embedding from chunks where path like 'docs/LOGS.md'").all();
    ok(kwChunks.length >= 2, `journal chunks=${kwChunks.length}`);
    for (const row of kwChunks) {
      strictEqual(row.embedding, null, "a keyword-only chunk is never sent to the provider");
    }
    const others = db.prepare("select embedding from chunks where path not like 'docs/LOGS.md'").all();
    ok(others.length >= 2);
    for (const row of others) ok(row.embedding !== null, "non-keyword-only chunks were embedded");

    const { resolveKeywordOnly, storeStatsOn } = await import("../src/doc/embeddings.ts");
    const { loadConfig } = await import("../src/doc/config.ts");
    const resolved = resolveKeywordOnly(loadConfig(kwRoot).index?.keyword_only ?? null);
    deepStrictEqual(resolved, ["docs/LOGS.md"], "absent config resolves to the shipped default");
    const filtered = storeStatsOn(db, null, resolved);
    strictEqual(filtered.pending, 0, "the journal is never pending");
    // the raw count without the filter proves the predicate does real work here
    ok(storeStatsOn(db).pending === kwChunks.length + 0 && storeStatsOn(db).pending > 0, "the journal's chunks stay in the corpus");
    db.close();
  });

  it("the journal stays keyword-findable through FTS (the corpus keeps it)", async () => {
    const { queryIndex } = await import("../src/doc/query.ts");
    const e = mockEmbedder("mock-816");
    const envelope = await queryIndex(kwRoot, "brief", {}, { embedder: e });
    deepStrictEqual(envelope.degradations, [], "auto-mode resolves hybrid — keyword-only paths are not pending");
    ok(envelope.results.some((row) => row.path === join("docs", "LOGS.md").replaceAll("\\", "/")), "the keyword-only chunk answers keyword rows");
  });

  it("an explicit list hands the bill back and narrows by prefix", async () => {
    const tmp = mkdtempSync(join(tmpdir(), "doc-keyword-only-list-"));
    try {
      execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "init", "-q"], { cwd: tmp, encoding: "utf8" });
      mkdirSync(join(tmp, "docs", "x"), { recursive: true });
      writeFileSync(join(tmp, "b.md"), "# Beta\nbeta brief body\n");
      writeFileSync(join(tmp, "docs", "LOGS.md"), "# Log\n- log line\n");
      writeFileSync(join(tmp, "docs", "x", "c.md"), "# Gamma\ngamma brief body\n");
      execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "add", "-A"], { cwd: tmp, encoding: "utf8" });
      execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "commit", "-qm", "fixture"], { cwd: tmp, encoding: "utf8" });
      mkdirSync(join(tmp, ".agentic-workflow"));
      writeFileSync(join(tmp, ".agentic-workflow", "index.json"), JSON.stringify({ version: 1, index: { keyword_only: ["docs/"] } }));
      await syncIndex(tmp);
      const e = mockEmbedder("mock-816-list");
      const r = await embedPendingChunks(tmp, e);
      const { db } = await openDatabase(storePath(tmp));
      const underDocs = db.prepare("select count(*) as n from chunks where path like 'docs/%' and embedding is not null").get()!.n;
      const inside = db.prepare("select count(*) as n from chunks where path like 'b.md%' and embedding is not null").get()!.n;
      db.close();
      strictEqual(underDocs, 0, "docs/ prefix chunks stay out of the provider bill");
      ok((inside as number) >= 1, `b.md embedded (${inside})`);
      ok(r.embedded >= 1);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
