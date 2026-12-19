# Decisions — 953 preset-doc-index-embedder-seam

Append-only. Open questions route back to their owning stage (`design`,
`plan`, `unit-lane`, `init-workspace:<class>`).

open-questions@1
id | date | type | question | blocks | search-receipt | options | route

```text
none — no questions: every claim was settled by provenance or research
(the channel decision is the research step's owner-directed verdict D1 below;
the issue itself delegates the seam's contract shape to the design step —
"the seam's contract is part of the design, not an afterthought" — and the
pre-spec's `questions: none` recorded that delegation).
```

## Decision log (legacy pre-grammar table, kept verbatim)

| id | date | kind | topic | source | statement | scope |
|---|---|---|---|---|---|---|
| D1 | 2026-12-14 | decision | the channel that carries the injected transport across INV-012's process boundary | research.md (this unit's research step; owner-delegated) | **Env-named transport module** — the preset's extension sets `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT=<absolute path>` in the host `process.env` at load; the spawned runner child inherits it; the crate's seam imports the path, validates the module against the contract, and calls its factory. Resolution order becomes: injected transport (env) > configured generic client > keyword-only. | unit-only |
| D1a | 2026-12-14 | decision | why not config-named or argv-named | research.md options B/C | Config-named (`index.json provider.transport`) refused: a committed file naming executable code is machine-specific or resolution-fragile, breaks the donation channel's idempotency rule, and opens a supply-chain surface committed data must not. Argv-named (`--embedder <module>`) refused: couples the extension's spawn seam to the embeddings surface, leaks in logs, and serves only the `/aw-index` route while the env channel serves both spawn routes. | unit-only |
| D2 | 2026-12-14 | decision | the seam's contract shape | DESIGN.md stage 4; the issue delegates it ("the seam's contract is part of the design") | A transport module default-exports a **factory** `createEmbedTransport({baseUrl, model, apiKey, pacing}) -> {model, embed(texts) -> Promise<string[]>}`; the crate validates the returned object (callable `embed`, non-empty string `model`) and **the error contract, not the happy path**: an injected transport's thrown errors must carry `status` (number) and optionally `retryAfter` (non-negative number). `fetchTimeoutMs` reaches the factory as `pacing.fetchTimeoutMs`; the transport owns its own timeout application. **Revised by the coherence review (F1/F2, 2026-12-15):** the error contract is not probed at construction — a probe bills a real `embed([])` request and cannot tell a broken contract from a transient outage. Resolution validates the shape only (non-empty `model`, callable `embed`); the error contract is read at the point of failure, where a numeric-status failure drives the retry/rejection ladder and a status-less failure degrades the pass to keyword-only (`unavailable-embeddings-provider-down`) exactly like the built-in client. | unit-only |
| D3 | 2026-12-14 | decision | where the seam lives and what it refuses | embeddings.mjs structure | The seam is `resolveTransport({config, env, cli, pacing})` exported from `embeddings.mjs` beside `resolveEmbedConfig`/`pacedProvider`: when `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT` is set it dynamic-imports the path, validates, and returns the transport; otherwise it returns `pacedProvider(...)`'s product exactly as today. `embedPendingChunks` and `embedPass` are unchanged in behaviour — the transport object they consume keeps the `{model, embed(texts)}` shape `makeOpenAIProvider` already returns, so the write path's body never learns about the seam. | unit-only |
| D4 | 2026-12-14 | decision | the preset-side donation surface | INV-003/004/005, INV-011 | `@gtrabanco/pi-nan-agentic-workflow` ships the transport as a compiled JS module in its `dist/` (the package already publishes dist) with a factory that wraps `nanEmbedRaw`'s underlying HTTP: its `fetchImpl` maps a non-ok response to the crate's error shape (`status`, `retryAfter` when the header names one, the bounded body excerpt), applies `AbortSignal.timeout(pacing.fetchTimeoutMs)`, and delegates the POST to the provider's `nanEmbedRaw` (which passes `fetchImpl`/`signal` through — INV-004/005). The extension sets the env var at load. Batch/pacing/backoff/store stay in the crate (S2). | unit-only |
| D5 | 2026-12-14 | decision | vendor neutrality of the seam's naming | INV-013; feature 388 | The env var name, the seam's exports and the crate's docs name no provider: the variable is `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT` (generic), the contract vocabulary is "transport", and every NaN-shaped detail (endpoint suffix, model id, key variable, error mapping) lives in the preset. The vendor-neutral gate must stay green. | unit-only |
| D6 | 2026-12-14 | decision | #911 compatibility | INV-016 | The seam's contract is cut so a rerank transport can reuse it (a sibling env name `AGENTIC_WORKFLOW_DOC_RERANK_TRANSPORT` under the same module contract is the natural extension), but this unit wires only the embed side — #911 owns its own seam when it runs. Recorded as a design input for that unit, not a promise this unit delivers. | unit-only |
| D7 | 2026-12-14 | decision | third-party before homemade (#340) | INV-003/004 | No new library: the seam is glue over two surfaces the workspace already owns (the crate's provider object shape; the provider's `nanEmbedRaw`). A transport-validation library would solve a problem the seam's 20-line validator closes; justification recorded here. | unit-only |
| D8 | 2026-12-14 | decision | how the preset builds against the provider's TS-source-only package | INV-003/INV-011 (P3) | A stated declaration shim `src/pi-nan-provider.d.ts` names exactly the surface this package consumes (`nanEmbedRaw`, its request options and its `{data:[{embedding}]}` payload), and the preset's `tsconfig.json` maps `@gtrabanco/pi-nan-provider` to it via `paths`. Reason: the provider ships TS source and no declarations, so a bare import pulls its own sources into this package's `tsc` run, which then fails on errors that are not this package's to fix (and would re-run on every provider upgrade). The mapping only affects type lookup — the emitted JS keeps the real package import — and keeps the check on the call site (option names, the payload shape). The crate is untouched: no provider dependency there (S4/O5). | unit-only |

## Path-protection records

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | packages/pi-nan-agentic-workflow/test/embed-transport.test.mjs | P3 | 2026-12-14 | execute-phase | P3 requires the preset donation suite (O3/O10) as a new test file; the suite lands red first and its implementation (src/embed-transport.ts + the extension donation) lands in the following commit
```

## Residual promises

```text
residual-promise@1
surface | consumer | date | owner
```

## Residual promises (legacy pre-grammar table, kept verbatim)

| surface | consumer | date | owner |
|---|---|---|---|
| the seam (transport module contract + env channel) | unit:P3 (the preset donation lands against it in the same unit) | 2026-12-14 | unit-lane |

## Snapshot receipts

| stage | digest | built |
|---|---|---|
| spec | `f5f5355e222a3065b86ce72faf400b5ee3b7200966771546d236552495319c73` | 2026-12-14 (sourceRevision 09e94c893) |
| plan | `1ed0b17ff02d3415de6e502229f05bfe297f2e2675205c1be73a4785d4bc98b7` | 2026-12-14 (parent = spec digest) |
