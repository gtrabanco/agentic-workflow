# Sources — unit 941

One row per claim the design rests on. Provenance classes: `repository`, `version-pinned doc`, `owner answer`, `model memory`.

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| INV-001 | Upstream pi-nan-provider#107 is closed and its typed exports shipped | `gh issue view 107 --repo gtrabanco/pi-nan-provider` → state CLOSED (2026-12-13) | version-pinned doc (forge state) | confirmed |
| INV-002 | `nanEmbedRaw` returns the parsed embeddings payload with `fetchImpl`/`signal` passthrough | `@gtrabanco/pi-nan-provider@1.10.1` tarball `src/nan-tools.ts:473-498` (npm pack 2026-12-13) | version-pinned doc | confirmed |
| INV-003 | `nanRerankRaw` returns typed rows `{index, relevance_score}` with the same options | tarball `src/nan-tools.ts:542-560`; re-exported `src/index.ts:169-171` | version-pinned doc | confirmed |
| INV-004 | The provider package ships TS source only — `main: ./src/index.ts`, no dist/ | tarball `package.json` `main` field; `find package -name '*.js'` → only scripts/ | version-pinned doc | confirmed |
| INV-005 | This repo's provider pin is already 1.10.1 (devDependency of the preset package) | `packages/pi-nan-agentic-workflow/package.json:56` | repository | confirmed |
| INV-006 | 1.10.1 is the registry's current latest; releases 1.9.3→1.10.1 all landed 2026-12-11/12 | `npm view @gtrabanco/pi-nan-provider version` → 1.10.1; `time` map read (2026-12-13) | version-pinned doc (registry) | confirmed |
| INV-007 | The capability record is generated at 1.10.1 with 18 routed-model rows | `packages/pi-nan-agentic-workflow/src/model-capabilities.generated.ts` header (Version: 1.10.1; Fleet: 18) | repository | confirmed |
| INV-008 | The crate's embeddings client is the vendor-neutral generic OpenAI-compatible client — feature 388's product, not a NaN copy | `packages/agentic-workflow/src/doc/embeddings.mjs` (`makeOpenAIProvider({baseUrl, apiKey, model, fetchImpl, fetchTimeoutMs})` — config-shaped, config-resolved); docs/features/388-extract-nan-vendor-coupling/SPEC.md S1/S2/AC1 | repository | confirmed |
| INV-009 | The crate carries no provider dependency and no vendor name — its deps are schema/mdast/typebox only; zero `\bnan\b` literals in src | `packages/agentic-workflow/package.json:172-176`; `rg -in '\bnan\b' packages/agentic-workflow/src/` → only `NaN` literals | repository | confirmed |
| INV-010 | `nanEmbedRaw`'s transport (`nanRequest`) throws plain `Error`s — no `error.status`, no `Retry-After` capture, no injectable timeout knob | tarball `src/nan-tools.ts:137-189` (error path: `throw new Error(capText(...))`; abort → generic Error) | version-pinned doc | confirmed |
| INV-011 | The crate's retry/rejection ladder branches on machine-readable error fields: `isRetryable` (status), `isRejected` (4xx minus 408/429), `retryAfter`, and `AbortSignal.timeout(fetchTimeoutMs)` | `packages/agentic-workflow/src/doc/embeddings.mjs` — `isRetryable()`, `isRejected()`, `responseBodyExcerpt()`, `fetchTimeoutMs` contract (issue #718 S3) | repository | confirmed |
| INV-012 | The embed pass runs in the crate's own process — `/aw-index` spawns the runner (`runGateTool` → `spawnScript`), so preset-side injection cannot reach the write path | `packages/pi-agentic-workflow/src/extension/aw-index-command.ts` (spawnSync/derived timeout); `workflow-tools.ts` `runGateTool` | repository | confirmed |
| INV-013 | A literal swap would put a vendor name into the crate (IR9/388's gate), a TS-only dep into a no-build pure-JS package, and drop the error contract the ladder branches on — all three defects from one change | derived from INV-004, INV-008, INV-009, INV-010, INV-011 | inferred (from confirmed rows) | confirmed |
| INV-014 | The provider-preset seam carries an optional `embedProfile` today; a rerank sibling slot is additive and unconsumed until #911 lands | `packages/pi-agentic-workflow/src/config/presets.ts` (`ProviderPreset.embedProfile`, `getEmbedProfiles()`, registration validation) | repository | confirmed |
| INV-015 | The rerank model on NaN is `rerank` (Qwen3-Reranker-8B), cost 0, `rerank_rpm: 1000`, no concurrency limit | `packages/pi-nan-agentic-workflow/catalog/nan-catalog-2026-12.jsonc:113-132, 636-645` | repository | confirmed |
| INV-016 | The preset's embed profile is a literal data block typed against the crate's `ProviderConfig` | `packages/pi-nan-agentic-workflow/src/embed-profile.ts` | repository | confirmed |
| INV-017 | #911's donor contract: preset-side profile + export; crate-side seam/config/console owned by #911; the vendor-neutral gate must stay green | issue #911 body — In scope (Preset bullet) + Out of scope + AC5 | owner answer (issue) | confirmed |
| INV-018 | #941's own out-of-scope already reserves the label/rank annotation and any tool-behavior change for the provider package | issue #941 body — Out of scope | owner answer (issue) | confirmed |
| INV-019 | The charter's objective/standing-requirements slots are absent | `runner charter state --guide AGENTS.md --slots "Active objective,Standing requirements"` → absent 2 (2026-12-13) | repository (tool verdict) | confirmed |
| INV-020 | The memory layer is degraded this session (session-ambiguity, 20 findings) | `runner memory probe` → MEMORY PROBE — degraded (2026-12-13) | repository (tool verdict) | confirmed |

## Neighbourhood rechecks (evidence-staleness@1)

| claim | citation | neighbourhood | recheck |
|---|---|---|---|
| "the crate is provider-neutral — no nan provider id may appear" (388 AC1) | docs/features/388-extract-nan-vendor-coupling/SPEC.md | `rg -in '\bnan\b' packages/agentic-workflow/src/` → no provider-literal hits; `vendor-neutral.test.mjs` still in the suite | agree |
| "the provider package ships TS source only" | tarball package.json `main` | the lock's tarball hash resolves to that artifact (bun.lock:136) | agree |
| "the preset's embed profile is the literal provider block" | embed-profile.ts header | `NAN_EMBED_PROFILE satisfies ProviderConfig` in the same file | agree |
