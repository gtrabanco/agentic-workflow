/**
 * Embeddings write path for the `doc` retrieval index (unit 65, P6; resilience
 * by issue #443 S3).
 *
 * D10 provider resolution: CLI flag > direct pi-style environment variables
 * > the config-named env var + config file > default (none ⇒ keyword-only,
 * never a hard failure). Vectors are float32-LE blobs behind a format tag
 * (D4) with the producing model pinned per row and in the store meta — a
 * model mismatch fails closed: nothing re-embeds and no cross-model store
 * can form (AC18); `--rebuild` under the new model is the documented path.
 *
 * Incrementalism (AC16): embedding runs only over chunks with no stored
 * vector, so a warm sync makes 0 API calls (AC19's write half) and changing
 * one file re-embeds exactly that file's chunks.
 *
 * Resilience (issue #443 S3/S9, decisions D4/D5): one request carries at most
 * `batchSize` texts, request starts are paced at `requestsPerMinute`, and a
 * retryable failure (429, 5xx, a network error, a named `Retry-After`) is
 * retried with exponential backoff before the pass aborts. Every landed batch
 * commits its rows and — on the first one — pins the store's model, so a run
 * that stops part-way resumes from the store's own pending predicate instead of
 * re-embedding what already landed.
 *
 * The transport is a hole (feature 953, S1): `resolveTransport` is the one
 * place the write path decides what turns texts into vectors — an injected
 * transport named by `TRANSPORT_ENV` (a preset's donation, validated against
 * the contract below before the pass spends), else the configured generic
 * OpenAI-compatible client, else keyword-only. Batch, pacing, backoff and the
 * store never leave this module.
 *
 * Bounded requests and rejection containment (fix #540 S2/S4/S5): a request
 * never carries more characters than the request budget, so a batch cannot
 * outgrow the provider's input window; and a provider that *rejects* a request
 * (a non-rate-limit 4xx: input too large, unknown model, bad credentials) ends
 * that batch's future, never the pass. The rejected chunks stay pending, the
 * rest embed, and the result names every skipped chunk together with the
 * provider's status and body excerpt. The provider being down — a retryable
 * failure whose ladder is exhausted, or a transport error — still stops the
 * pass: that is a different diagnosis and a different degradation.
 */

export const VECTOR_TAG = "awkvec-f32le1";

import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";

import { openDatabase } from "./sqlite.mjs";
import { storePath } from "./store.mjs";
import { DEFAULT_KEYWORD_ONLY, loadConfig, resolveMaxRequestChars, DEFAULT_PACING } from "./config.mjs";

/** Re-exported from the config owner (issue #541): the pacing defaults are the
 *  shipped values of a config key, and the validation that reads them lives
 *  there too. */
export { DEFAULT_PACING };

const DIRECT_ENV = {
  baseUrl: "AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL",
  model: "AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MODEL",
  apiKey: "AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY",
};

/** The pacing/write-policy defaults (owner: `config.mjs` `DEFAULT_PACING`) —
 *  the provider's published limits (`32 texts/batch`, `60 requests/min`) plus a
 *  bounded retry ladder, every one overridable (issue #443 S10). */

const PACING_ENV = Object.freeze({
  batchSize: "AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BATCH_SIZE",
  requestsPerMinute: "AGENTIC_WORKFLOW_DOC_EMBEDDINGS_REQUESTS_PER_MINUTE",
  maxAttempts: "AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MAX_ATTEMPTS",
  baseDelayMs: "AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_DELAY_MS",
  maxDelayMs: "AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MAX_DELAY_MS",
  fetchTimeoutMs: "AGENTIC_WORKFLOW_DOC_EMBEDDINGS_FETCH_TIMEOUT_MS",
});

/** A pacing parameter, or a named refusal — a zero/NaN pace is never accepted. */
function positiveInteger(value, name) {
  const parsed = typeof value === "number" ? value : Number(String(value).trim());
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(
      `invalid pacing parameter ${name}: ${JSON.stringify(value)} (expected a positive integer; ` +
        `set it in index.json provider.pacing or ${PACING_ENV[name]})`,
    );
  }
  return parsed;
}

/**
 * Resolve the pacing/write policy once: `cli` > environment > config
 * `provider.pacing` > the shipped defaults (D4). Every value is validated, so
 * no loop downstream can pace on `NaN`.
 */
export function resolvePacing({ config = {}, env = {}, cli = {} } = {}) {
  const own = config.provider?.pacing ?? {};
  const resolved = {};
  for (const name of Object.keys(DEFAULT_PACING)) {
    const envName = PACING_ENV[name];
    const raw = cli[name] ?? (envName ? env[envName] : undefined) ?? own[name] ?? DEFAULT_PACING[name];
    resolved[name] = positiveInteger(raw, name);
  }
  return resolved;
}

/** A failure worth another attempt: a rate limit, a server fault, a timeout, or no status at all (network). */
function isRetryable(error) {
  const status = error?.status;
  if (status === undefined || status === null) return true;
  return status === 408 || status === 429 || (status >= 500 && status < 600);
}

/**
 * A request the provider answered with a refusal: a non-rate-limit 4xx (input
 * too large, an unknown model, bad credentials). Retrying cannot help — the same
 * request produces the same refusal — and the pass must skip it rather than
 * report the provider as down (fix #540 S2). A status-less error is *not* a
 * rejection: it is a transport failure, which the retry policy owns.
 */
function isRejected(error) {
  const status = error?.status;
  if (typeof status !== "number") return false;
  return status >= 400 && status < 500 && status !== 408 && status !== 429;
}

/** Encode a float vector as the tagged little-endian float32 blob. */
export function encodeVector(vector) {
  const header = Buffer.from(VECTOR_TAG, "binary");
  const payload = Buffer.alloc(vector.length * 4);
  for (let i = 0; i < vector.length; i++) payload.writeFloatLE(vector[i], i * 4);
  return Buffer.concat([header, payload]);
}

/** Decode a tagged float32-LE blob; refuses blobs without the format tag. */
export function decodeVector(blob) {
  const bytes = Buffer.isBuffer(blob) ? blob : Buffer.from(blob);
  if (bytes.length < VECTOR_TAG.length || bytes.subarray(0, VECTOR_TAG.length).toString("binary") !== VECTOR_TAG) {
    throw new Error("embedding blob is missing the format tag — refusing to guess the layout");
  }
  const payload = bytes.subarray(VECTOR_TAG.length);
  const out = new Array(payload.length / 4);
  for (let i = 0; i < out.length; i++) out[i] = payload.readFloatLE(i * 4);
  return out;
}

/**
 * Resolve the embedding provider config (D10):
 * `cli` > direct pi-style env vars > the config file (with the key read
 * from the config-named env var) > default (none). Returns
 * `{configured: true, baseUrl, model, apiKey}` or `{configured: false}`.
 */
export function resolveEmbedConfig({ config = {}, env = {}, cli = {} } = {}) {
  const provider = config.provider ?? {};
  const pick = (cliValue, envName, configValue) =>
    cliValue ?? (envName ? env[envName] : undefined) ?? configValue ?? null;
  const baseUrl = pick(cli.baseUrl, DIRECT_ENV.baseUrl, provider.baseUrl);
  const model = pick(cli.model, DIRECT_ENV.model, provider.model);
  const apiKey = pick(cli.apiKey, DIRECT_ENV.apiKey, provider.envVar ? env[provider.envVar] : undefined);
  if (!baseUrl || !model || !apiKey) return { configured: false };
  return { configured: true, baseUrl, model, apiKey };
}

/**
 * OpenAI-compatible embeddings provider. One POST per batch; `fetchImpl`
 * is injectable for tests. A failed call throws — it never silently
 * returns junk vectors — and the error carries the machine-readable pieces
 * the retry policy branches on (`status`, and `retryAfter` when the provider
 * names one), never a message a caller has to parse.
 *
 * The provider's own diagnosis is carried too (fix #540 S4): a failed response's
 * body is read once, bounded, and folded into the error's message. The text is
 * the only place a provider says *why* it refused (`Context length exceeded for
 * model … maximum context length is 32768 tokens`), and discarding it left the
 * operator with a `provider down` label and no way to reach the cause.
 *
 * Every request is bounded (issue #718 S3): `fetchTimeoutMs` (the pacing knob's
 * default, overridable through `provider.pacing.fetchTimeoutMs`) becomes the
 * `AbortSignal.timeout` on the call, so a socket that accepts the request and
 * never answers aborts instead of holding the pass open forever. The abort is a
 * status-less error, which is exactly what the retry ladder already owns.
 */
export function makeOpenAIProvider({ baseUrl, apiKey, model, fetchImpl, fetchTimeoutMs = DEFAULT_PACING.fetchTimeoutMs } = {}) {
  const doFetch = fetchImpl ?? ((url, init) => fetch(url, init));
  const timeoutMs = positiveInteger(fetchTimeoutMs, "fetchTimeoutMs");
  return {
    model,
    async embed(texts) {
      const response = await doFetch(`${baseUrl.replace(/\/$/, "")}/embeddings`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model, input: texts }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) {
        const excerpt = await responseBodyExcerpt(response);
        const error = new Error(
          `embeddings provider ${response.status} ${response.statusText ?? ""}${excerpt ? `: ${excerpt}` : ""}`.trim(),
        );
        error.status = response.status;
        if (excerpt) error.body = excerpt;
        const retryAfter = response.headers?.get?.("retry-after");
        const seconds = Number(retryAfter);
        if (retryAfter && Number.isFinite(seconds) && seconds >= 0) error.retryAfter = seconds;
        throw error;
      }
      const data = await response.json();
      return data.data.map((d) => d.embedding);
    },
  };
}

/**
 * The paced provider the write and read paths share (issue #718 S3): one place
 * builds it, so the query's single call and the pass' requests are bounded by the
 * same resolved knob and cannot drift apart.
 */
export function pacedProvider(embedCfg, pacing) {
  return embedCfg?.configured ? makeOpenAIProvider({ ...embedCfg, fetchTimeoutMs: pacing.fetchTimeoutMs }) : null;
}

/**
 * The names the seam's transport module may publish its factory under. The
 * default export is the contract; the named spelling is accepted because a
 * module built from TypeScript (or emitted by a bundler that drops a lone
 * default) still reads as a module to its author.
 */
const TRANSPORT_FACTORY_NAMES = Object.freeze(["default", "createEmbedTransport"]);

/**
 * The channel an injected transport arrives on (feature 953, decision D1):
 * an environment variable naming the module, set by whatever preset occupies
 * the host process. The spawned runner child inherits the host environment, so
 * this is the one mechanism both sides already share — and it is generic by
 * construction, so the crate names no provider (AC4).
 */
export const TRANSPORT_ENV = "AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT";

/** One refusal the seam states, naming the module and what the contract wants. */
function transportRefusal(modulePath, detail) {
  return new Error(`${TRANSPORT_ENV}: ${modulePath} — ${detail}`);
}

/**
 * Prove the error contract before the pass spends anything (feature 953 D2,
 * S5): a transport whose failure carries no numeric `status` cannot drive the
 * retry ladder (`isRetryable` reads it, `isRejected` reads it), so it would
 * silently turn every provider refusal into a status-less transport error and
 * report the provider as down. Probing once at construction refuses that
 * transport up front instead of discovering it mid-pass with money spent.
 *
 * A transport whose probe *succeeds* is still a valid transport: the probe is
 * a refusal detector, never a smoke test — a provider with a healthy endpoint
 * answers vectors and the result is discarded.
 */
async function probeTransportContract(transport, modulePath) {
  try {
    await transport.embed([]);
    return;
  } catch (error) {
    if (typeof error?.status === "number" && Number.isFinite(error.status)) return;
    throw transportRefusal(
      modulePath,
      `its transport threw a failure carrying no numeric status (got ${JSON.stringify(error?.status)}), ` +
        `so the retry ladder and rejection containment cannot read it — throw an error with a numeric \`status\` ` +
        `(and \`retryAfter\` when the provider names one)`,
    );
  }
}

/**
 * Validate one constructed transport against the seam's contract (feature 953
 * D2): a non-empty `model` string and a callable `embed(texts)` answering the
 * vectors, which is the whole shape `embedPendingChunks` reads.
 */
function assertTransportShape(transport, modulePath) {
  if (transport === null || typeof transport !== "object") {
    throw transportRefusal(modulePath, "its factory answered no transport object");
  }
  if (typeof transport.model !== "string" || transport.model.trim() === "") {
    throw transportRefusal(modulePath, "its transport carries no non-empty `model` string");
  }
  if (typeof transport.embed !== "function") {
    throw transportRefusal(modulePath, "its transport carries no callable `embed(texts)`");
  }
}

/**
 * The embedder-injection seam (feature 953, S1): the one place the write path
 * resolves the transport it will embed through, so the hole is explicit,
 * documented and beside the default it replaces.
 *
 * Resolution order (D1): **the injected transport > the configured generic
 * client > keyword-only**. With `TRANSPORT_ENV` unset the answer is
 * `pacedProvider`'s product byte-for-byte, so the seam's absence is
 * unobservable (AC1); with it set, the named module's factory is called with
 * the resolved provider config and the resolved pacing — `pacing.fetchTimeoutMs`
 * included, because the transport owns its own request timeout and must bound
 * it from the crate's single knob (AC6) — and its product is validated before
 * the pass sees it (AC3, O2).
 *
 * Batch, pacing, backoff and the store stay here, in `embedPendingChunks`: a
 * transport only turns texts into vectors or throws (S2).
 */
export async function resolveTransport({ embedCfg, env = {}, pacing } = {}) {
  const modulePath = env?.[TRANSPORT_ENV];
  if (!modulePath) return pacedProvider(embedCfg, pacing);

  let module;
  try {
    module = await import(pathToFileURL(modulePath).href);
  } catch (error) {
    throw transportRefusal(modulePath, `the module could not be loaded (${error.message})`);
  }
  const factoryName = TRANSPORT_FACTORY_NAMES.find((name) => typeof module[name] === "function");
  if (factoryName === undefined) {
    throw transportRefusal(modulePath, `the module publishes no factory (expected a default export or ${TRANSPORT_FACTORY_NAMES.join("/")})`);
  }
  const factory = module[factoryName];

  let transport;
  try {
    transport = await factory({
      baseUrl: embedCfg?.baseUrl ?? null,
      model: embedCfg?.model ?? null,
      apiKey: embedCfg?.apiKey ?? null,
      pacing,
    });
  } catch (error) {
    throw transportRefusal(modulePath, `its factory threw (${error.message})`);
  }
  assertTransportShape(transport, modulePath);
  await probeTransportContract(transport, modulePath);
  return transport;
}

/** The longest provider body excerpt an error message carries — a diagnosis, not a payload. */
const BODY_EXCERPT_LIMIT = 400;

/** The lease row's name: one embed pass owns a store's pending set (issue #718 S5). */
const LEASE_NAME = "embed";

/**
 * A pass that no longer owns the store's `doc_lease` row (issue #718 S5, review F1):
 * the row was taken over or released under it, so it must stop writing and
 * spending. Thrown where the loss is observed and answered with the pass'
 * declared cause, never left as a silent no-op that keeps paying the provider.
 */
export class LeaseLostError extends Error {
  constructor() {
    super("the embed lease is no longer held by this pass");
    this.name = "LeaseLostError";
  }
}

/**
 * How long a lease survives without a heartbeat: one request's worst case —
 * every attempt's fetch timeout — plus a minute of slack. Derived from the
 * resolved pacing, never a second knob to tune: a pass that is genuinely slow is
 * never stolen, and a killed one stops fencing the store.
 */
function leaseTtlMs(pacing) {
  return pacing.fetchTimeoutMs * pacing.maxAttempts + 60_000;
}

/** The lease table, created on first use inside an existing store. */
function ensureLeaseTable(db) {
  db.exec("create table if not exists doc_lease (name text primary key, owner text not null, heartbeat integer not null)");
}

/**
 * Take the lease in one statement, so two processes can never both read "free"
 * and then both write: the `where` leaves a live row untouched and the
 * statement's own `changes` says which happened (1 = taken, 0 = held).
 */
function acquireLease(db, owner, ttlMs, at) {
  const { changes } = db
    .prepare(
      "insert into doc_lease (name, owner, heartbeat) values (?, ?, ?) " +
        "on conflict(name) do update set owner = excluded.owner, heartbeat = excluded.heartbeat " +
        "where doc_lease.heartbeat <= ?",
    )
    .run(LEASE_NAME, owner, at, at - ttlMs);
  return changes === 1;
}

/**
 * Keep the row fresh while the pass runs, so only a dead pass ever expires.
 * Runs on a connection that already holds the store's writes (the embed pass'
 * own open, or the scan's — exported for `syncIndex`'s per-file seam): a
 * heartbeat from a *second* connection inside another connection's open
 * transaction is a same-process lock against the caller's own stack and dies
 * at the busy timeout.
 *
 * Answers whether this pass still owns the row (issue #718 S5, review F1): the
 * statement is owner-scoped, so a row taken over by another pass matches zero
 * rows — and a caller that ignored that used to keep embedding beside the new
 * owner, paying the provider twice for the same chunks. The prepared statement
 * is cached per connection, so a per-file or per-request heartbeat allocates
 * nothing.
 */
export function heartbeatLease(db, owner, at) {
  let statement = heartbeatStatements.get(db);
  if (statement === undefined) {
    statement = db.prepare("update doc_lease set heartbeat = ? where name = ? and owner = ?");
    heartbeatStatements.set(db, statement);
  }
  return statement.run(at, LEASE_NAME, owner).changes === 1;
}

/** The heartbeat statement, prepared once per store connection. */
const heartbeatStatements = new WeakMap();

/** The store's granted write patience, shared by every connection that waits on it. */
const STORE_BUSY_TIMEOUT_MS = 5000;

/**
 * Let a second writer wait for the store's lock instead of failing with
 * `SQLITE_BUSY` — the patience the lease connections take, stated once.
 */
function patientStore(db) {
  db.exec(`pragma busy_timeout = ${STORE_BUSY_TIMEOUT_MS}`);
}

/** Give the store back: the owner's row only, never a row someone took over. */
function releaseLease(db, owner) {
  db.prepare("delete from doc_lease where name = ? and owner = ?").run(LEASE_NAME, owner);
}

/**
 * The pass-level lease (issue #718 S5 — the pre-scan fence, external-verify
 * 2026-11-27 A4/A5): one connection that takes the store's lease row before
 * `--sync`'s scan writes a byte, so a fenced pass never contends for the scan
 * lock and a late re-chunk cannot land beside an embedded store. Returns
 * `{ owner, release }` when acquired and `null` when a live pass owns the
 * store. Heartbeats come from the writers themselves — the scan's per-file
 * seam on its own connection (PE-019) and every provider request — so this
 * row's only other life is the release the caller performs in its `finally`;
 * a crashed pass leaves the row to the TTL takeover. Rebuild cannot
 * span a lease — its discard deletes the store file — so it keeps the
 * embed-stage acquisition `embedPendingChunks` does for itself.
 */
export async function openEmbedLease(root, pacing) {
  const { db } = await openDatabase(storePath(root));
  try {
    patientStore(db);
    ensureLeaseTable(db);
    const owner = `${process.pid}-${randomUUID()}`;
    if (!acquireLease(db, owner, leaseTtlMs(pacing), Date.now())) {
      db.close();
      return null;
    }
    return {
      owner,
      release: () => {
        releaseLease(db, owner);
        db.close();
      },
    };
  } catch (error) {
    db.close();
    throw error;
  }
}

/** A failed response's body, bounded and whitespace-collapsed; "" when it cannot be read. */
async function responseBodyExcerpt(response) {
  if (typeof response.text !== "function") return "";
  try {
    const text = await response.text();
    return String(text).replace(/\s+/g, " ").trim().slice(0, BODY_EXCERPT_LIMIT);
  } catch {
    // A consumed or broken stream is not the diagnosis: the status still is.
    return "";
  }
}

/** D4: the keyword-only list resolves once — a `null`/absent value (a raw
 *  config body before `loadConfig` merged its default) resolves to the shipped
 *  default; an explicit array is the whole list (`[]` disables). The predicate
 *  and every stats caller read the resolved shape. */
export function resolveKeywordOnly(keywordOnly) {
  return keywordOnly ?? DEFAULT_KEYWORD_ONLY;
}

/**
 * The pending predicate (AC5, D4): one SQL `where` fragment plus its parameter
 * list, owned here and read wherever a pending count or a pending scan happens
 * — the embed pass' scan and the stored stats' count — so the two answers
 * cannot disagree. `keywordOnly` is the **resolved** prefix list: `null`
 * answers the unfiltered predicate (the raw pending count), and `[]` — the
 * mechanism disabled — is the same no-op, so a caller that resolved nothing
 * filters nothing. A populated list keeps exactly the paths it prefixes out of
 * *pending*, with the same `startsWith` rule (D1) the manifest applies to
 * `excludes`: `substr` against the prefix's own length, never `LIKE`, so no
 * prefix character can play a matching wildcard on either side.
 */
export function pendingWhere(keywordOnly) {
  if (!Array.isArray(keywordOnly) || keywordOnly.length === 0) {
    return { where: "embedding is null", params: [] };
  }
  const guard = keywordOnly.map(() => "substr(path, 1, length(?)) <> ?").join(" and ");
  return {
    where: `embedding is null and (${guard})`,
    params: keywordOnly.flatMap((prefix) => [prefix, prefix]),
  };
}

/**
 * Counts the write path and the native report need, over one store: embedded
 * rows, pending rows (no vector), rows embedded under a foreign model, and the
 * store's pinned model. A store without the chunks/meta tables (never synced)
 * answers zeros instead of throwing — the caller is asking a question, not
 * proving a table exists.
 *
 * Pending goes through the shared predicate (AC5): the project's config is
 * resolved here, so a root-based caller answers the *billable* pending — the
 * count the embed pass would actually spend on — and keyword-only churn never
 * re-enters a sync or status envelope as pending. `embedded` and `foreign` are
 * unfiltered by design (D3: keyword-only paths keep whatever vectors they
 * already carry, and a stored vector's existence never depends on the
 * keyword-only list).
 */
export async function embeddingStats(root, model = null) {
  const keywordOnly = loadConfig(root).index?.keyword_only;
  const { db } = await openDatabase(storePath(root));
  try {
    return storeStatsOn(db, model, resolveKeywordOnly(keywordOnly));
  } finally {
    db.close();
  }
}

/**
 * The same counts over a connection the caller already holds, so a caller that
 * needs the store's record and its embedding counts answers both from one open
 * instead of two (review-change fix/718 cycle 1). The pending answer goes
 * through the shared predicate (AC5): pass the project's resolved list as the
 * third parameter, or leave it `null` to read the raw pending count — a
 * direct caller that already holds the connection answers the store itself,
 * and the root-based paths (this file's `embeddingStats`) resolve the config
 * first, so the sync/status envelopes and the embed pass' scan say the same
 * thing.
 */
export function storeStatsOn(db, model = null, keywordOnly = null) {
  const tables = new Set(
    db.prepare("select name from sqlite_master where type = 'table'").all().map((row) => row.name),
  );
  if (!tables.has("chunks")) return { embedded: 0, pending: 0, foreign: 0, model: null };
  const columns = db.prepare("pragma table_info(chunks)").all().map((row) => row.name);
  if (!columns.includes("embedding")) return { embedded: 0, pending: 0, foreign: 0, model: null };
  const embedded = db.prepare("select count(*) as n from chunks where embedding is not null").get().n;
  const { where: wherePending, params: paramsPending } = pendingWhere(keywordOnly);
  const pending = db.prepare(`select count(*) as n from chunks where ${wherePending}`).get(...paramsPending).n;
  const foreign =
    model === null
      ? 0
      : db
          .prepare(
            "select count(*) as n from chunks where embedding is not null and (emb_model is null or emb_model is not ?)",
          )
          .get(model).n;
  const pinned = tables.has("meta") ? db.prepare("select value from meta where key = 'emb_model'").get() : null;
  return { embedded, pending, foreign, model: pinned ? pinned.value : null };
}

/**
 * Embed every chunk that has no stored vector. The store's pinned model (meta
 * `emb_model`) fails closed on mismatch (AC18): the new provider is never
 * called, the old vectors stay consistent, and the caller degrades —
 * `--rebuild` re-embeds under the new model. Returns
 * `{embedded, calls, model, rejected}` or `{skipped: true, reason}`.
 *
 * `rejected` is one entry per refused request — `{status, message, chunks}`,
 * where `chunks` names every chunk that batch carried by `path`/`section`. Those
 * chunks stay pending (never invented, never partially written); the pass goes
 * on. An empty array means nothing was refused.
 *
 * Resilience (issue #443 S3/S9, D4/D5): `opts` carries the seams a test owns —
 * `pacing` (a partial merged over the resolved policy), `maxRequestChars` (the
 * request budget), `sleep`, `now` and `random`; production resolves the policy
 * and the budget from the config + environment and sleeps for real.
 * `leaseOwner` (additive, issue #718) hands in the owner token of a lease the
 * caller already holds through `openEmbedLease`: this call then heartbeats that
 * row and never acquires or releases it — only a lease it took for itself is
 * released in the `finally`.
 *
 * `onProgress(done, total)` — optional callback invoked after each batch
 * completes and at the end with the final totals, so callers can report
 * progress over the wall-clock duration of the embed pass.
 *
 * One pass owns the store's pending set (issue #718 S5): the advisory
 * `doc_lease` row is taken before the pending rows are read — or handed down
 * from `--sync`'s pre-scan acquisition — heartbeated per request, and released
 * when the pass ends. A pass that finds a live lease embeds nothing, returns
 * `{leaseHeld: true}` and leaves the chunks pending — concurrent runs are
 * idempotent on the rows but not on the provider bill. A pass that loses the row
 * mid-flight (another pass took it over, review F1) stops spending and answers
 * the same declared shape with what it had already landed, so the two passes
 * never keep paying for the same chunks.
 */
export async function embedPendingChunks(root, provider, opts = {}) {
  const config = loadConfig(root);
  const pacing = { ...resolvePacing({ config, env: process.env }), ...(opts.pacing ?? {}) };
  for (const name of Object.keys(DEFAULT_PACING)) pacing[name] = positiveInteger(pacing[name], name);
  const maxRequestChars =
    opts.maxRequestChars ?? resolveMaxRequestChars({ config, env: process.env });
  const sleep = opts.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  const now = opts.now ?? (() => Date.now());
  const random = opts.random ?? Math.random;
  const onProgress = typeof opts.onProgress === "function" ? opts.onProgress : null;

  const { db } = await openDatabase(storePath(root));
  let leaseOwner = null;
  let selfHeld = false;
  // Counted outside the `try` so a lost lease still answers what it landed.
  let calls = 0;
  let embedded = 0;
  const rejected = [];
  try {
    ensureEmbeddingColumns(db);
    const pinned = db.prepare("select value from meta where key = 'emb_model'").get();
    if (pinned && pinned.value !== provider.model) {
      return { skipped: true, reason: "embeddings-model-mismatch", model: provider.model, stored: pinned.value };
    }

    patientStore(db);
    if (opts.leaseOwner != null) {
      // The pass-level lease already owns the store (issue #718 — the pre-scan
      // fence): heartbeat the caller's row per request; acquire and release
      // stay the caller's.
      leaseOwner = opts.leaseOwner;
    } else {
      ensureLeaseTable(db);
      leaseOwner = `${process.pid}-${randomUUID()}`;
      if (!acquireLease(db, leaseOwner, leaseTtlMs(pacing), now())) {
        return { embedded: 0, calls: 0, model: provider.model, rejected: [], leaseHeld: true };
      }
      selfHeld = true;
    }

    const pin = () =>
      db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('emb_model', ?)").run(provider.model);

    const pendingPredicate = pendingWhere(resolveKeywordOnly(config.index?.keyword_only));
    const pending = db
      .prepare(
        `select rowid, path, section, body from chunks where ${pendingPredicate.where} order by path, rowid`,
      )
      .all(...pendingPredicate.params);
    if (pending.length === 0) {
      pin();
      if (onProgress) onProgress(0, 0);
      return { embedded: 0, calls: 0, model: provider.model, rejected: [] };
    }

    const totalPending = pending.length;
    let lastStart = null;

    // Pacing: two request starts are never closer than the configured interval.
    const pace = async () => {
      if (lastStart !== null) {
        const interval = 60000 / pacing.requestsPerMinute;
        const elapsed = now() - lastStart;
        if (elapsed < interval) await sleep(interval - elapsed);
      }
      lastStart = now();
    };

    // One request, retried on a retryable failure with bounded exponential
    // backoff (and `Retry-After` when the provider named one).
    const request = async (texts) => {
      for (let attempt = 1; ; attempt += 1) {
        await pace();
        // Still ours? A row taken over mid-pass answers no rows (review F1): stop
        // before the request rather than pay for chunks the new owner is also
        // sending.
        if (!heartbeatLease(db, leaseOwner, now())) throw new LeaseLostError();
        calls += 1;
        try {
          return await provider.embed(texts);
        } catch (error) {
          if (!isRetryable(error) || attempt >= pacing.maxAttempts) throw error;
          const backoff = Math.min(pacing.maxDelayMs, pacing.baseDelayMs * 2 ** (attempt - 1));
          const jitter = Math.floor(random() * backoff * 0.25);
          const named = error?.retryAfter === undefined ? 0 : error.retryAfter * 1000;
          await sleep(Math.max(named, backoff + jitter));
        }
      }
    };

    let batch = [];
    let batchChars = 0;
    const flush = async () => {
      if (batch.length === 0) return;
      const carrying = batch;
      batch = [];
      batchChars = 0;
      let vectors;
      try {
        vectors = await request(carrying.map((c) => c.body));
      } catch (error) {
        // A refusal ends the batch's future, never the pass (fix #540 S2): the
        // chunks stay pending and the caller reports them with the provider's
        // own status and body. Anything else is the provider being down.
        if (!isRejected(error)) throw error;
        rejected.push({
          status: error.status ?? null,
          message: error.message,
          chunks: carrying.map((c) => ({ path: c.path, section: c.section })),
        });
        return;
      }
      if (!Array.isArray(vectors) || vectors.length !== carrying.length) {
        throw new Error(
          `embeddings provider returned ${vectors?.length ?? 0} vectors for ${carrying.length} texts`,
        );
      }
      // D5: the pin names the model that produced the first stored vector, so a
      // pass that stops part-way can never leave an unpinned, mixed store.
      if (embedded === 0) pin();
      for (let i = 0; i < carrying.length; i++) {
        db.prepare("update chunks set embedding = ?, emb_model = ? where rowid = ?").run(
          encodeVector(vectors[i]),
          provider.model,
          carrying[i].rowid,
        );
        embedded += 1;
      }
      if (onProgress) onProgress(embedded, totalPending);
    };

    let currentPath = null;
    for (const chunk of pending) {
      if (currentPath !== null && chunk.path !== currentPath) await flush();
      currentPath = chunk.path;
      // The provider refuses more text than its input window holds; the budget,
      // the batch cap and the file boundary are all respected, and a chunk that
      // alone crosses the budget gets its own request (so it is dropped alone,
      // never dragging well-sized chunks with it — fix #540 S2a/S5).
      if (batch.length > 0 && batchChars + chunk.body.length > maxRequestChars) await flush();
      batch.push(chunk);
      batchChars += chunk.body.length;
      // The provider refuses more texts than its batch cap; the cap, never the
      // file boundary, is what a request must respect (D4).
      if (batch.length >= pacing.batchSize) await flush();
    }
    await flush();

    pin();
    if (onProgress) onProgress(embedded, totalPending);
    return { embedded, calls, model: provider.model, rejected };
  } catch (error) {
    if (error instanceof LeaseLostError) {
      // Another pass owns the store now (review F1): report the declared cause
      // with what landed, so the caller never reads a healthy partial pass.
      return { embedded, calls, model: provider.model, rejected, leaseHeld: true };
    }
    throw error;
  } finally {
    if (selfHeld) releaseLease(db, leaseOwner);
    db.close();
  }
}

/** The store's pinned embedding model (null before the first embed). */
export async function storedEmbeddingModel(root) {
  const { db } = await openDatabase(storePath(root));
  try {
    const row = db.prepare("select value from meta where key = 'emb_model'").get();
    return row ? row.value : null;
  } finally {
    db.close();
  }
}

function ensureEmbeddingColumns(db) {
  const cols = db.prepare("pragma table_info(chunks)").all().map((c) => c.name);
  if (!cols.includes("embedding")) db.exec("ALTER TABLE chunks ADD COLUMN embedding BLOB");
  if (!cols.includes("emb_model")) db.exec("ALTER TABLE chunks ADD COLUMN emb_model TEXT");
}
