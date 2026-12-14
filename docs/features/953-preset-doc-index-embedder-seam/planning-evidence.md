# Planning evidence — 953 preset-doc-index-embedder-seam

One row per Engineering claim (shape owner:
`skills/pre-execution-review/references/LEDGERS.md` §1).

| claim-id | stage | claim | source (path:line / command) | provenance | certainty |
|---|---|---|---|---|---|
| PE1 | spec | An in-process injection seam already exists on the write path (`ctx.embedder`) but never crosses the process boundary | `packages/agentic-workflow/src/doc/retrieval.mjs:89`, `:138` | repository | confirmed |
| PE2 | spec | The read path resolves its own provider with no seam (`realProviderOrNull`) — out of this unit's scope | `packages/agentic-workflow/src/doc/query.mjs:378-385` | repository | confirmed |
| PE3 | spec | `nanEmbedRaw({input, fetchImpl, signal})` passes `fetchImpl`/`signal` through to `nanRequest` | `@gtrabanco/pi-nan-provider@1.10.1` `src/nan-tools.ts:473-498` | version-pinned doc | confirmed |
| PE4 | spec | `nanRequest` rethrows non-AbortError errors intact — a preset-side `fetchImpl` can carry the machine-readable error shape through it | `@gtrabanco/pi-nan-provider@1.10.1` `src/nan-tools.ts:130-190` | version-pinned doc | confirmed |
| PE5 | spec | `nanRequest` honors a caller timeout (`options.timeoutMs ?? timeoutMs()`) — the crate's `fetchTimeoutMs` can reach the transport as a parameter | same tarball lines | version-pinned doc | confirmed |
| PE6 | spec | The preset package ships compiled `dist/` — the TS-source concern applies to `pi-nan-provider` and the crate's deps, not the preset's own published surface | `packages/pi-nan-agentic-workflow/package.json` (`files: ["dist", …]`) | repository | confirmed |
| PE7 | spec | The preset's existing donation channel is config-shaped (`applyEmbedDefaultOn` fills absent keys of the committed `index.json` `provider` block; the crate validates before a write) | `packages/pi-agentic-workflow/src/config/embed-profile.ts:1-30`; `packages/pi-nan-agentic-workflow/src/extension.ts:66` | repository | confirmed |
| PE8 | spec | Blocker #941 is CLOSED (PR #956 MERGED) — the donor surface is shipped | `gh issue view 941` → CLOSED; `gh pr view 956` → MERGED (2026-12-14) | repository (forge state) | confirmed |
| PE9 | spec | #911 is OPEN — the soft-order relation is unmet; its funnel-seam shape is a design input, not a blocker | `gh issue view 911` → OPEN | repository (forge state) | confirmed |
| PE10 | spec | The crate's retry/rejection ladder branches on machine-readable error fields (`isRetryable`, `isRejected`, `retryAfter`, `AbortSignal.timeout`) | `packages/agentic-workflow/src/doc/embeddings.mjs` (`isRetryable()`, `isRejected()`, `responseBodyExcerpt()`) | repository | confirmed |
| PE11 | plan | The crate's embeddings suites are `doc.embeddings.test.mjs` (31 cases), `doc.embed-lease.test.mjs`, `doc.embed-rejection.test.mjs` (10 cases) — the regression surface the default-unobservable claim is judged on | `ls packages/agentic-workflow/test/` + #941 PR's AC-S2 receipt | repository | confirmed |
| PE12 | plan | The vendor-neutral gate is `packages/pi-agentic-workflow/test/vendor-neutral.test.mjs` (AC1/AC4 cases over src + README) | `packages/pi-agentic-workflow/test/vendor-neutral.test.mjs:45,56,62` | repository | confirmed |
| PE13 | plan | The seam's channel into the spawned runner child is the design step's open decision (config-named, export-named, or both) — recorded in `decisions.md` before any code | triage block's design step; `aw-index-command.ts` spawnSync path (INV-012) | repository | open (design owns it) |
