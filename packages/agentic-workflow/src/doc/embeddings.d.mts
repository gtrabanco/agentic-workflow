/**
 * embeddings.d.mts — the type projection of `embeddings.mjs`, the managed
 * doc-index embedding engine (issue #859 P3).
 *
 * Same rule as every twin: a projection of what the module exports, compared
 * against the module by `test/runner.exports.test.mjs`, never a second
 * contract. The provider shapes are structural: they name the fields callers
 * branch on, never the store's private geometry.
 */

/** The blob header that marks a tagged little-endian float32 vector. */
export declare const VECTOR_TAG: string;

/**
 * Re-exported from the config owner (issue #541): the pacing defaults are the
 * shipped values of a config key. Every field is a validated positive integer
 * (`resolvePacing` answers the same keys).
 */
export declare const DEFAULT_PACING: {
  readonly batchSize: number;
  readonly fetchTimeoutMs: number;
  readonly requestsPerMinute: number;
};

/** The resolved pacing/write policy: `cli` > environment > config > shipped defaults (D4). */
export interface ResolvedPacing {
  batchSize: number;
  fetchTimeoutMs: number;
  requestsPerMinute: number;
}

/** A provider the caller configured, or the closed not-configured answer. */
export type ResolvedEmbedConfig = { configured: false } | { configured: true; baseUrl: string; model: string; apiKey: string };

/** Validated per name — every knob is a positive integer, no downstream loop paces on `NaN`. */
export declare function resolvePacing(inputs?: {
  config?: object;
  env?: Record<string, string | undefined>;
  cli?: Record<string, unknown>;
}): ResolvedPacing;

/** Encode a float vector as the tagged little-endian float32 blob. */
export declare function encodeVector(vector: number[] | Float32Array): Buffer;

/** Decode a tagged little-endian float32 blob back into a float vector. */
export declare function decodeVector(blob: Buffer): number[];

/** `cli` > direct env vars > the config file (resolved env var) > none. */
export declare function resolveEmbedConfig(inputs?: {
  config?: object;
  env?: Record<string, string | undefined>;
  cli?: Record<string, unknown>;
}): ResolvedEmbedConfig;

/**
 * OpenAI-compatible embeddings provider. One POST per batch; `fetchImpl` is
 * injectable; errors carry `status` (and `retryAfter` when the provider names
 * one), so callers branch on machine-readable pieces. The request is bounded
 * through `AbortSignal.timeout(fetchTimeoutMs)` (issue #718 S3).
 */
export declare function makeOpenAIProvider(options: {
  baseUrl: string;
  apiKey: string;
  model: string;
  fetchImpl?: (url: string, init: RequestInit) => Promise<Response>;
  fetchTimeoutMs?: number;
}): { model: string; embed: (texts: string[]) => Promise<{ model: string; vectors: number[][] }> };

/** The paced provider the write and read paths share; null when unconsented/unconfigured. */
export declare function pacedProvider(embedCfg: ResolvedEmbedConfig | null | undefined, pacing: ResolvedPacing): ReturnType<typeof makeOpenAIProvider> | null;

/**
 * The environment variable naming an injected transport module (feature 953,
 * D1). Generic by construction: the crate names no provider.
 */
export declare const TRANSPORT_ENV: string;

/** What an injected transport's factory receives: the resolved provider config and the resolved pacing. */
export interface EmbedTransportFactoryArgs {
  baseUrl: string | null;
  model: string | null;
  apiKey: string | null;
  pacing: ResolvedPacing;
}

/** What an injected transport must be: a model id and the texts→vectors call. */
export interface EmbedTransport {
  model: string;
  embed: (texts: string[]) => Promise<number[][]>;
}

/**
 * The embedder-injection seam (feature 953, S1): the injected transport from
 * `TRANSPORT_ENV`, else `pacedProvider`'s product, else `null` (keyword-only).
 * The product's shape is validated — non-empty `model`, callable `embed` — and
 * resolution bills nothing: the machine-readable error contract is read at the
 * point of failure, where a numeric `status` drives the retry/rejection ladder
 * and a status-less failure degrades the pass to keyword-only. A shape refusal
 * throws naming the module.
 */
export declare function resolveTransport(inputs?: {
  embedCfg?: ResolvedEmbedConfig | null;
  env?: Record<string, string | undefined>;
  pacing?: ResolvedPacing;
}): Promise<EmbedTransport | null>;

/**
 * A pass that no longer owns the store's `doc_lease` row (issue #718 S5): it
 * must stop writing and spending, answered with the pass' declared cause.
 */
export declare class LeaseLostError extends Error {}

/** Heartbeat the lease row: true when this pass still owns it. */
export declare function heartbeatLease(db: object, owner: string, at: number): boolean;

/**
 * Own the store's pending set with an advisory lease (issue #718 S5); answer
 * the lease grant or the declared `leaseHeld` refusal, or null when the store
 * has nothing pending.
 */
export declare function openEmbedLease(
  root: string,
  pacing: ResolvedPacing,
): Promise<{ owner: string; release: () => void } | null>;

/** The closed `keyword_only` list shape — a null reads as "not a private index". */
export declare function resolveKeywordOnly(keywordOnly: null | boolean | string[]): string[] | null;

/** The share of the store a keyword-only store may return vectors for. */
export declare function pendingWhere(keywordOnly: string[] | null): { sql: string; params: unknown[] };

/** The same counts the sync/status envelopes answer, root-based and billable AC5. */
export declare function embeddingStats(
  root: string,
  model?: string | null,
): Promise<{
  embedded: number;
  foreign: number;
  pending: number;
  total: number;
  model: string | null;
  keyword_only: string[] | null;
}>;

/** The same counts over a connection the caller already holds (fix #718 cycle 1). */
export declare function storeStatsOn(
  db: object,
  model?: string | null,
  keywordOnly?: string[] | null,
): {
  embedded: number;
  foreign: number;
  pending: number;
  total: number;
  model: string | null;
  keyword_only: string[];
};

/**
 * Embed every pending chunk with the resolved provider, paced and retry-safe,
 * the advisory lease held and heartbeated per request.
 */
export declare function embedPendingChunks(
  root: string,
  provider: ReturnType<typeof makeOpenAIProvider> | null,
  opts?: {
    maxRequestChars?: number;
    pacing?: Partial<ResolvedPacing>;
    acquiredLease?: { owner: string; release: () => void };
    onProgress?: (done: number, total: number) => void;
    env?: Record<string, string | undefined>;
  },
): Promise<{ embedded: number; calls: number; model: string; rejected: number; leaseHeld?: boolean }>;

/** The store's pinned embedding model (null before the first embed). */
export declare function storedEmbeddingModel(root: string): Promise<string | null>;
