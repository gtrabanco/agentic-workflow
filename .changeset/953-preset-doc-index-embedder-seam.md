---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-nan-agentic-workflow": minor
---

feat(953): the embedder-injection seam for the doc-index write path

`packages/agentic-workflow/src/doc/embeddings.mjs` gains `resolveTransport`
and `TRANSPORT_ENV` — the one place the write path resolves what turns texts
into vectors. Resolution order: an injected transport named on
`AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT` (a module whose default export is
`createEmbedTransport({baseUrl, model, apiKey, pacing}) -> {model, embed}`) >
the configured generic OpenAI-compatible client > keyword-only. The injected
transport is validated at construction (non-empty `model`, callable `embed`,
numeric `status` on its failures) and `pacing.fetchTimeoutMs` reaches the
factory; with the variable unset the answer is `pacedProvider`'s product
byte-for-byte. `retrieval.mjs`'s `embedPass` resolves through the seam once
before the scan.

`@gtrabanco/pi-nan-agentic-workflow` fills the hole: `src/embed-transport.ts`
ships a `nanEmbedRaw`-backed transport (the provider's `fetchImpl` maps a
non-ok response to the crate's machine-readable error shape and applies
`AbortSignal.timeout(pacing.fetchTimeoutMs)`, since `nanEmbedRaw` takes no
timeout option), and the extension sets the seam's env var at load to that
compiled module's absolute path — never overwriting an operator's own value.
Batch, pacing, backoff and the store stay in the crate. Both READMEs document
the hole and the donation.
