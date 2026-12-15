# Sources — unit 953

One row per claim the design rests on. Provenance classes: `repository`,
`version-pinned doc`, `owner answer`, `model memory`.

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| INV-001 | An in-process injection seam exists on the write path — `runDocOp`'s `ctx.embedder` overrides the resolved provider (`embedder !== undefined ? embedder : pacedProvider(...)`) — but it never crosses the process boundary: `/aw-index` spawns the runner child, which has no channel to receive a callable | `packages/agentic-workflow/src/doc/retrieval.mjs:89`, `:138` | repository | confirmed |
| INV-002 | The read path resolves its own provider with no seam (`realProviderOrNull`) — the query funnel is #911's surface, not this unit's | `packages/agentic-workflow/src/doc/query.mjs:378-385` | repository | confirmed |
| INV-003 | `nanEmbedRaw({input, fetchImpl, signal})` passes `fetchImpl` and `signal` through to `nanRequest`; one POST per call; the caller owns batching, pacing and retries | `@gtrabanco/pi-nan-provider@1.10.1` tarball `src/nan-tools.ts:473-498` (installed pin, read 2026-12-14) | version-pinned doc | confirmed |
| INV-004 | `nanRequest` rethrows non-AbortError errors intact — only the AbortError branch is rewritten — so a preset-side `fetchImpl` can throw the crate's machine-readable error shape (`{status, retryAfter, body}`) for a non-ok response and the contract crosses `nanRequest` untouched | same tarball `src/nan-tools.ts:130-190` | version-pinned doc | confirmed |
| INV-005 | `nanRequest` reads its timeout from `options.timeoutMs ?? timeoutMs()` and honors a caller `signal` — the crate's resolved `fetchTimeoutMs` can reach the transport as a construction parameter of the seam contract | same tarball lines | version-pinned doc | confirmed |
| INV-006 | The crate's retry/rejection ladder branches on machine-readable error fields: `isRetryable` (status), `isRejected` (4xx minus 408/429), `retryAfter`, `AbortSignal.timeout(fetchTimeoutMs)`; a status-less error is retryable, a non-rate-limit 4xx is a rejection | `packages/agentic-workflow/src/doc/embeddings.mjs` (`isRetryable()`, `isRejected()`, `responseBodyExcerpt()`, `BODY_EXCERPT_LIMIT`) | repository | confirmed |
| INV-007 | The runner child inherits the pi host's full environment: both spawn sites pass no `env` option (`spawn(program, argv, {cwd, stdio, timeout})`; `spawnSync(program, argv, {cwd, encoding, timeout, maxBuffer})`) | `packages/pi-agentic-workflow/src/extension/workflow-tools.ts:186-206`; `packages/pi-agentic-workflow/src/extension/aw-index-command.ts:131-139` | repository | confirmed |
| INV-008 | The preset's extension runs in the pi host at load and can set `process.env` entries the child later inherits (the donation side of INV-007's channel) | `packages/pi-nan-agentic-workflow/src/extension.ts` (module scope, `registerProviderPreset` + `applyEmbedDefaultOn` at load) | repository | confirmed |
| INV-009 | The crate's provider resolution is a fixed precedence: CLI > direct env (`AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*`) > config `index.json` `provider` block > default (none ⇒ keyword-only) | `packages/agentic-workflow/src/doc/embeddings.mjs` (`DIRECT_ENV`, `PACING_ENV`, `resolveEmbedConfig`), `config.mjs` | repository | confirmed |
| INV-010 | The `index.json` `provider` block is open — unknown keys are left alone — but it is committed, shared, cross-machine data | `packages/agentic-workflow/src/doc/config.mjs:204-208` | repository | confirmed |
| INV-011 | The preset package ships compiled `dist/` (`files: ["dist", …]`, `pi.extensions: ./dist/extension.js`) — the TS-source-only concern applies to `pi-nan-provider` and the crate's dependencies, not to what the preset publishes | `packages/pi-nan-agentic-workflow/package.json` | repository | confirmed |
| INV-012 | The preset already donates config data through the committed `index.json` `provider` block (`applyEmbedDefaultOn` fills absent keys only; the crate validates the candidate before a byte is written) | `packages/pi-agentic-workflow/src/config/embed-profile.ts:1-30`; `packages/pi-nan-agentic-workflow/src/extension.ts:66` | repository | confirmed |
| INV-013 | The crate carries no provider dependency and no vendor name — the vendor-neutral gate is `packages/pi-agentic-workflow/test/vendor-neutral.test.mjs` (AC1: no provider id in the main package's src and README) | `packages/pi-agentic-workflow/test/vendor-neutral.test.mjs:45,56,62`; INV-009 of #941's sources | repository | confirmed |
| INV-014 | The crate dynamically imports modules today only for its own workspace packages (schema, doctor, typebox) — no operator-named module import surface exists in `src/doc/` | `rg -rn "import\(|createRequire" packages/agentic-workflow/src` → workspace-internal paths only; `src/doc/structure-schema.mjs` imports typebox | repository | confirmed |
| INV-015 | Blocker #941 is CLOSED (PR #956 MERGED) — the donor surface (`ProviderPreset.rerankProfile`, `getRerankProfiles()`, the NaN rerank profile) is shipped; the dependency is met | `gh issue view 941` → CLOSED; `gh pr view 956` → MERGED (2026-12-14) | repository (forge state) | confirmed |
| INV-016 | #911 is OPEN — the read-funnel seam (rerank over `doc_search` top-K) is unmet soft order; its shape is a compatibility input for this unit's contract, never a merge blocker | `gh issue view 911` → OPEN | repository (forge state) | confirmed |
| INV-017 | The charter's `Active objective`/`Standing requirements` slots are absent — the headlight read degrades and the section degrades to `manual:` | `runner charter state --guide AGENTS.md --slots "Active objective,Standing requirements"` (INV-019 of #941's sources; the slots are still absent 2026-12-14) | repository (tool verdict) | confirmed |
| INV-018 | `runDocOp`'s `ctx.embedder` counts as configured even without a config provider (`providerConfigured = ctx.embedder !== undefined || embedCfg.configured`) — the in-process seam already sets the precedent that an injected transport satisfies the configured state | `packages/agentic-workflow/src/doc/retrieval.mjs:138-139` | repository | confirmed |
| INV-019 | The preset's embed profile is a frozen data literal typed against the crate's `ProviderConfig`; a transport is code, not data — the donation surface must differ in kind | `packages/pi-nan-agentic-workflow/src/embed-profile.ts` | repository | confirmed |
| INV-020 | `nanRequest` reads the key from `NAN_API_KEY` env-only (owner decision D-85-11) and validates the base URL itself — the preset-side transport needs no credential surface of its own | tarball `src/nan-tools.ts:137-141` (env-only auth) | version-pinned doc | confirmed |

## Neighbourhood rechecks (evidence-staleness@1)

| claim | citation | neighbourhood | recheck |
|---|---|---|---|
| "the embed pass runs in the crate's own process" (#941 INV-012) | docs/features/941-nan-media-api-adoption/sources.md | re-read this session: `retrieval.mjs:89` `runDocOp`'s embed pass + `aw-index-command.ts:131` spawnSync — the write path still spawns | agree |
| "the crate names no vendor" (#941 INV-009) | docs/features/941-nan-media-api-adoption/sources.md | `rg -in '\bnan\b' packages/agentic-workflow/src/` re-run at plan time (P2's own receipt) — rechecked before the seam lands | agree (pending re-run) |

## Precondition closure (#433)

| prerequisite | outcome | receipt |
|---|---|---|
| The donor surface #953's blocked-by names | exists (path:line) | PR #956 MERGED; `packages/pi-agentic-workflow/src/config/presets.ts` carries `rerankProfile`/`getRerankProfiles()` (INV-015) |
| A way for code in the host process to affect the runner child | exists (path:line) | INV-007: the child inherits `process.env` — both spawn sites pass no `env` option |
| A mechanism for the crate to load an operator-named module | exists (path:line) | `import()` is a JS runtime primitive; the crate already uses dynamic import for its own packages (INV-014) — the seam adds the first operator-named one, which is exactly the "explicit, documented hole" the issue asks for |
| The provider's typed embed export at the pinned version | exists (path:line) | INV-003: `nanEmbedRaw` re-exported from the package root at 1.10.1 |
| A machine-readable error path from the preset side | exists (path:line) | INV-004: `nanRequest` rethrows non-AbortError intact — the preset's `fetchImpl` throws the contract shape |

No confirmed-absent prerequisite — every operational prerequisite exists.
