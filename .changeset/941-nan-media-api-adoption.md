---
"@gtrabanco/pi-agentic-workflow": minor
"@gtrabanco/pi-nan-agentic-workflow": minor
---

feat(941): the provider preset carries a rerank profile beside the embed profile

`ProviderPreset` gains an additive, optional `rerankProfile` slot, validated at
registration like the embed profile (`top_n` positive and ≤ `pool`, a non-empty
`model` and `path`, a `pacing` block carrying a request cap — an invalid profile
is refused loudly, naming the provider), plus a `getRerankProfiles()` reader
beside `getEmbedProfiles()`. The NaN preset registers `NAN_RERANK_PROFILE` —
model `rerank`, path `/rerank`, `top_n` 20 within a pool of 100,
`pacing.requestsPerMinute` 1000, each value derived from the provider's catalog —
declared beside `NAN_EMBED_PROFILE` in `packages/pi-nan-agentic-workflow`'s
extension registration.

The slot is the donor #911 consumes: its doc-index rerank opt-in reads the
registered profile through the preset seam and calls the provider's published
`nanRerankRaw` primitive (`@gtrabanco/pi-nan-provider` 1.10.1). The crate-side
query-funnel seam and the runtime enforcement of the profile's caps stay #911's;
this unit ships only the preset-side registration and its reader. No crate file
changes: the embeddings client keeps its OpenAI-compatible shape, its
machine-readable error contract and its vendor neutrality (the vendor-neutral
gate and the embeddings suites pass unchanged). The capability record is a quiet
pin at 1.10.1 — the media exports are transport primitives, not routed models,
so no cell moves. The related write-path seam the owner redirected out of #941
is filed as its own feature (issue #953).

Closes #941
