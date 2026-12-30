---
title: Doc index
description: "The retrieval index for a project's markdown: what it stores, how a query resolves hybrid or keyword, and how the companions apply an embedding profile by default."
---

`agentic-workflow` ships a **retrieval index** for the project's documentation:
one gitignored SQLite store under `.agentic-workflow/index/`, a corpus of tracked
`*.md` files, FTS5 for keyword search and float32 vectors for the semantic half.
An agent asks it a question and gets ranked sections instead of re-reading the
tree.

This is the site page for that capability; the contract's owner is
[`packages/agentic-workflow/README.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/agentic-workflow/README.md)
§`doc` (block `doc-retrieval@1`), and the companion surfaces live in
[`packages/pi-agentic-workflow/README.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/pi-agentic-workflow/README.md).

## What a query does

```sh
agentic-workflow doc --query <term> [--since <ISO>] [--until <ISO>] [--file <path>] [--mode keyword|hybrid] [--json-only]
```

- **Freshness is synced on every query.** The corpus is chunked incrementally
  and the pending chunks are embedded when a provider is configured.
- **Mode is resolved at query time.** With no `--mode`, the query is `hybrid`
  when a provider is configured **and** the store holds chunks embedded under
  the pinned model; otherwise it is `keyword` with the declared cause. An
  explicit `--mode` always wins.
- **Exactly one provider call per hybrid query** (the query embedding). The
  read path never embeds: the inline freshness sync chunks and never calls the
  provider.
- **A query never pays write cost.** Vectors catch up on the next explicit sync
  — a freshness hook, `/aw-index`, or `doc --sync` — and until then the hybrid
  pass ranks the chunks that do have vectors while keyword answers the rest.

The state is one store (`doc --status`): `path`, `present`, `files`, `chunks`,
`pending` and `model`, never a sync. A `pending` count above zero means the
store is partly embedded and the next sync embeds the remainder.

**Experimental.** Discovery only: no gate reads the index.

## What it embeds, and what it does not

The corpus is the tracked `*.md` files minus the `index.excludes` path prefixes
(defaults `.agentic-workflow/` and `node_modules/`), and an explicit array
replaces the defaults entirely. `index.keyword_only` (default `docs/LOGS.md`)
keeps a prefix in the corpus for FTS and the log-entry metadata while the embed
pass never sends it to the provider, so the billable pending count stays zero.

`index.provider` is the one block that turns embedding on:

```jsonc
{
  "version": 1,
  "provider": {
    "baseUrl": "https://api.nan.builders/v1",
    "model": "qwen3-embedding",
    "envVar": "NAN_API_KEY",
    "chunk_limit": 6000,
    "pacing": { "batchSize": 6, "requestsPerMinute": 60 }
  }
}
```

- `null` or absent means **keyword-only** — the whole block is the crate's
  schema, validated at load (a positive `chunk_limit` at or below the request
  budget, every present pacing knob a positive integer).
- `provider.chunk_limit` truncates an oversized chunk to fit rather than
  skipping it, and a changed value re-chunks every stored file on the next
  `--sync`.
- `provider.pacing` is the rate and retry ladder (`batchSize`,
  `requestsPerMinute`, `maxAttempts`, `baseDelayMs`, `maxDelayMs`,
  `fetchTimeoutMs`), overridable per knob through
  `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_<PARAM>`.
- `store.share` moves the store to a user-level directory keyed by the repo's
  commit SHA, so worktrees of one repo share an index.

The **transport** — the thing that turns texts into vectors — is an explicit,
documented hole: `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT` is a path to a JS
module whose default export is a factory
`createEmbedTransport({baseUrl, model, apiKey, pacing}) -> {model, embed(texts)}`.
The crate keeps the batch, pacing, backoff and store; a preset or an operator
names the provider.

## The companion preset wires it by default

Installing a preset package (NaN, QDivZero) that carries an **embed profile**
fills the provider block for you. The pi package's `ProviderPreset.embedProfile`
is the literal `provider` block the companion wants a project to use — data,
never provider logic — and the extension resolves it **at load**:

- **An absent block plus a present key.** With `NAN_API_KEY` present, the three
  `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` variables and the profile's measured
  request budget are exported into the session process, so `doc --sync`,
  `doc --query` and the `doc_search` tool resolve the provider env-only with no
  `index.json` written.
- **Your block always wins.** A `provider` block — complete or partial — withholds
  the default wholesale and stays byte-identical.
- **No key, nothing changes.** Keyword-only behaviour is untouched.

The settings console `/agentic-workflow-settings` → `Doc index embedding
profile` is the one route that writes a block — it shows per key whether the
value came from the preset, from you, or from the crate's default, and writes
only after you answer yes.

## The pi surfaces

- **`/aw-index`** — the write path, one sync, no model decision. It spawns
  `doc --sync --json-only` and renders the report (`files`, `chunks`,
  `pending`, `model`, `last sync`, `rejected`, `degradations`, `next`).
  Progressive and idempotent: a run killed part-way resumes from the remainder.
- **`doc_search`** — the workflow tool that queries the store (`doc --query`),
  the read path an agent uses in a session.
- **`doc --sync`** — the same sync outside the pi command, with the declared
  degradations (`unavailable-embeddings-not-configured`,
  `unavailable-embeddings-not-indexed`, `unavailable-embeddings-provider-down`,
  `embeddings-request-rejected`, `embeddings-model-mismatch`, `chunk-too-large`,
  and the `unavailable-embeddings-<cause>` family).
- **`doc --rebuild`** — discards the store, resyncs and embeds the pending
  chunks in the same pass: the one step an operator needs after a model or
  limit change.

The full surface — the embed profile, the rerank profile, the default-on
resolution, the `/aw-index` command — is owned by
[`packages/pi-agentic-workflow/README.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/pi-agentic-workflow/README.md);
the presets that ship a profile are
[NaN](/reference/presets/nan/) and [QDiv0](/reference/presets/qdiv0/).

## Where to go next

- [Forge-text trust](/reference/forge-text-trust/) — the sibling trust surface.
- [Configuration](/reference/config/) — the unified config and its sections.
- [Packages reference](/reference/packages/) — the companion packages.
