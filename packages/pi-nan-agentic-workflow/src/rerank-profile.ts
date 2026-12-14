// src/rerank-profile.ts
// The NaN rerank profile (issue #941 S3) — the donor issue #911's crate-side
// query-funnel seam consumes.
//
// A reranker is not an index provider: nothing is written to a project's
// `.agentic-workflow/index.json`, so this profile is not a `ProviderConfig`. It
// is the four facts a consumer needs to address the provider's rerank model and
// stay inside the limits the provider states, and it is registered on the
// provider-preset seam beside `NAN_EMBED_PROFILE`.
//
// The values derive from the recorded catalog snapshot
// (`catalog/nan-catalog-2026-12.jsonc`, provenance in its header):
//
//   model             ← the `rerank` entry's `slug`          rerank
//                       (Qwen3-Reranker-8B, cost 0 — no credits)
//   path              ← the same entry's `endpoints`         /rerank
//                       (it publishes `/v1/rerank` and `/v2/rerank`; the profile
//                       carries the path relative to the base URL, which already
//                       ends in `/v1`)
//   pacing.requestsPerMinute ← `rate_limits.rerank_rpm`      1000
//
// Two values are this preset's own decision, not catalog rows:
//
//   pool  — how many candidate documents the funnel may rank per query. The
//           provider publishes no per-request document ceiling, so the pool is
//           the caller's choice; 100 keeps one query's prompt context small
//           (≈ 100 short chunks) while being a wide enough net to rank a real
//           retrieval set.
//   top_n — how many rows one query asks back. 20 ranks a whole page of the
//           retrieval funnel, and `top_n ≤ pool` holds by construction (the
//           seam refuses a profile where it does not).
//
// `top_n ≤ pool` and the cap are **declared** here as profile data; the runtime
// enforcement belongs to #911's seam, never to this package.

import type { RerankProfile } from "@gtrabanco/pi-agentic-workflow/dist/config/presets.js";

export const NAN_RERANK_PROFILE = Object.freeze({
  model: "rerank",
  path: "/rerank",
  top_n: 20,
  pool: 100,
  pacing: { requestsPerMinute: 1000 },
  // `satisfies` (not an annotation) so the literal is checked against the
  // seam's shape — an unknown key or a wrong value type fails this build.
} satisfies RerankProfile);
