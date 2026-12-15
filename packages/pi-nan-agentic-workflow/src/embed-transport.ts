// src/embed-transport.ts
// The NaN preset's donation into the crate's embedder-injection seam
// (feature 953, P3; decision D4 in the unit's decisions.md).
//
// The crate's doc-index write path resolves its transport through one hole
// (`packages/agentic-workflow/src/doc/embeddings.mjs`, `resolveTransport`): an
// env-named module whose default export is a factory
//
//   createEmbedTransport({baseUrl, model, apiKey, pacing}) -> {model, embed}
//
// and whose thrown failures carry the machine-readable shape the crate's retry
// ladder branches on (`status`, optionally `retryAfter` and a bounded `body`).
// This module is that module for the NaN provider: it delegates the POST to
// `nanEmbedRaw`, so the provider owns the endpoint, the model slug and the
// credential variable (env-only, `NAN_API_KEY`), while batch, pacing, backoff
// and the store stay in the crate (S2).
//
// Two things the provider's typed call cannot do for us:
//
//   - `nanEmbedRaw` takes no `timeoutMs`, so it cannot bound a request. The
//     transport applies the crate's resolved `pacing.fetchTimeoutMs` as the
//     fetch's own `AbortSignal`, which is the signal `nanEmbedRaw` forwards to
//     `fetch` (AC6: a stalled socket aborts instead of holding the pass open).
//   - `nanRequest` rewrites a non-ok response into a plain `Error` whose
//     message carries the status as text, and the crate's ladder reads a
//     numeric `error.status`. A `fetchImpl` therefore answers the response for
//     an ok call and *throws the contract shape* for a non-ok one — an error
//     `nanRequest` rethrows intact (it only rewrites `AbortError`), which is
//     how the machine-readable contract survives the provider's wrapper (O10).

import { nanEmbedRaw } from "@gtrabanco/pi-nan-provider";

/** The seam's published channel name (feature 953 D1/D5) — generic by
 *  construction, so the crate names no provider and neither does the var. */
export const EMBED_TRANSPORT_ENV = "AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT";

/** The longest upstream body excerpt an error carries — a diagnosis, not a payload. */
const BODY_EXCERPT_LIMIT = 400;

/** The provider's model slug, as `nanEmbedRaw` sends it and the profile pins it. */
const PROVIDER_MODEL = "qwen3-embedding";

/** The default request bound when the crate hands none: the seam always passes
 *  one, and a caller that omits it gets the provider's own documented default. */
const DEFAULT_FETCH_TIMEOUT_MS = 180_000;

/** A non-ok response's body, bounded and whitespace-collapsed; "" when unreadable. */
async function responseBodyExcerpt(response: Response): Promise<string> {
  if (typeof response.text !== "function") return "";
  try {
    const text = await response.text();
    return String(text).replace(/\s+/g, " ").trim().slice(0, BODY_EXCERPT_LIMIT);
  } catch {
    // A consumed or broken stream is not the diagnosis: the status still is.
    return "";
  }
}

/** The contract-shaped failure for a non-ok upstream response (S5, O10): the
 *  numeric `status` the crate's ladder reads, `retryAfter` when the provider
 *  named one (seconds, non-negative), and the bounded body excerpt. */
function upstreamFailure(status: number, statusText: string, excerpt: string, retryAfterHeader: string | null): Error {
  const message = `embeddings provider ${status} ${statusText ?? ""}${excerpt ? `: ${excerpt}` : ""}`.trim();
  const error = new Error(message) as Error & { status: number; body?: string; retryAfter?: number };
  error.status = status;
  if (excerpt) error.body = excerpt;
  const seconds = Number(retryAfterHeader);
  if (retryAfterHeader && Number.isFinite(seconds) && seconds >= 0) error.retryAfter = seconds;
  return error;
}

/** The request bound the crate resolved, validated the way the crate validates
 *  it: a positive integer, never a zero/NaN pace. */
function resolveFetchTimeoutMs(value: number | undefined): number {
  const parsed = value ?? DEFAULT_FETCH_TIMEOUT_MS;
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(
      `invalid pacing parameter fetchTimeoutMs: ${JSON.stringify(value)} (expected a positive integer; ` +
        "set it in index.json provider.pacing or AGENTIC_WORKFLOW_DOC_EMBEDDINGS_FETCH_TIMEOUT_MS)",
    );
  }
  return parsed;
}

/**
 * The NaN provider's embed transport (feature 953 S2, decision D4).
 *
 * `model` is the crate's declared model when it resolved one (the store pins
 * it, so a mismatch fails closed in the crate), else the provider's slug the
 * `nanEmbedRaw` call really sends. `fetchImpl` is injectable for the suite;
 * production uses a fetch bounded by `AbortSignal.timeout(fetchTimeoutMs)`.
 */
export default function createEmbedTransport(args: {
  baseUrl?: string | null;
  model?: string | null;
  apiKey?: string | null;
  pacing?: { fetchTimeoutMs?: number } | null;
  fetchImpl?: typeof fetch;
}): { model: string; embed(texts: string[]): Promise<number[][]> } {
  const model = typeof args?.model === "string" && args.model.trim() !== "" ? args.model : PROVIDER_MODEL;
  const timeoutMs = resolveFetchTimeoutMs(args?.pacing?.fetchTimeoutMs);

  // The bound applies to every request the transport makes — injected or not,
  // because the provider's typed call takes no timeout option (AC6).
  const doFetch: typeof fetch = args.fetchImpl ?? ((input, init) => fetch(input, init));

  return {
    model,
    async embed(texts: string[]): Promise<number[][]> {
      // The provider's own wrapper throws a plain `Error` with the status as
      // text for a non-ok response; this fetch answers the ok call and throws
      // the contract shape for the rest, which `nanRequest` rethrows intact.
      const contractFetch: typeof fetch = async (input, init) => {
        const signal = AbortSignal.any([
          AbortSignal.timeout(timeoutMs),
          ...(init?.signal ? [init.signal] : []),
        ]);
        const response = await doFetch(input, { ...init, signal });
        if (!response.ok) {
          const excerpt = await responseBodyExcerpt(response);
          throw upstreamFailure(response.status, response.statusText ?? "", excerpt, response.headers?.get?.("retry-after") ?? null);
        }
        return response;
      };

      const payload = await nanEmbedRaw({ input: texts, fetchImpl: contractFetch });
      return (payload.data ?? []).map((row) => row.embedding);
    },
  };
}

/**
 * The module path the seam should import for this package's donation: the
 * compiled sibling of this very file, resolved absolutely from
 * `import.meta.url` so the spawned runner child finds it whatever its cwd.
 * The extension sets this at load when the operator has not chosen a
 * transport themselves.
 */
export function embedTransportModulePath(from: string = import.meta.url): string {
  return new URL("./embed-transport.js", from).pathname;
}
