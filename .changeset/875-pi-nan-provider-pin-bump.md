---
"@gtrabanco/pi-nan-agentic-workflow": patch
---

fix(deps): NaN provider 1.7.2 → 1.9.2 (issue #875)

The scheduled pin watch's drift, landed as one deliberate `fix(deps)` unit: the
preset's `@gtrabanco/pi-nan-provider` `devDependencies` pin moves to the
registry's latest, the workspace lock rides the same commit, and the generated
capability record is re-derived from the new facts instead of being carried
over.

The registry published twice inside this unit's window, so the move has two
hops and they are not the same kind of change. **`1.8.3` is the release that
moved this preset's recorded cells** — the artifact names it, because the
materiality rule records the release that first asserted them. **`1.9.0`–`1.9.2`
move nothing this preset records** — `bun run check:model-facts` answers
`immaterial` at `1.9.2`, so the pin advances and the record does not.

## The window (S4) — what changed, and what reaches this preset

**Upstream publishes no GitHub release objects for this window** — the `releases`
API answers `[]` (tags `v1.8.0`…`v1.9.2` exist without release entries) — so the
window is read from the provider's committed `CHANGELOG.md` plus the facts its
tarball exports. Seven releases, `2026-12-03` → `2026-12-10`.

- **1.8.0** — baseline realign to pi 1.8.0 / pi-ai 1.8.0; no `src/` change, the
  catalog's provider-consumed fields identical (13 ids, capability fields and the
  zero-cost pin unchanged); `supportsMidConvoSystemMessages` explicitly **not**
  adopted. **Does not reach this preset**: nothing this package reads moved.
- **1.8.1** — mid-conversation system messages sent in place (a `compat` flag
  plus a kill-switch and a self-repairing 400 guard). **Does not reach this
  preset**: the record reads `toolCalling`, `cacheMode` and `contextWindow`;
  the release's own provenance change lands on the `compat` cell, which is not
  one of the three recorded cells.
- **1.8.2** — `qwen4-35b-a3b` added to the catalog. **Does not reach this
  preset at the cut**: the drift this unit clears was measured against the
  eleven-model fleet the package routed then, and `qwen4-35b-a3b` was not one
  of them — a provider model the preset does not route is not recorded, which
  is what keeps an immaterial release from lighting a package. (It entered the
  preset afterwards, through #907's December re-cut merged into this branch —
  the external verification caught the earlier wording claiming otherwise.)
- **1.8.3** — the performance release (per-turn serialization tax, `/nan-debug`
  indexing, the bounded sidecar writer, the served-set read path), the
  reasoning-only breaker, native base64 for image edits, and two catalog
  decisions. **This is the one that reaches this preset**, through the catalog
  half only:
  - **the provider's snapshot now records the gateway's own numbers** —
    `hy4`/`hy4-flash` `1,000,000 / 64,000`, `qwen3.8-flash` `1,000,000`,
    `qwen4-max` `131,000` — so `hy4` and `qwen3.8-flash` move from `1048576` to
    `1000000` in the record. **No phase count changes**: `largeContextWindow`
    is a `1_000_000` band **floor**, so `hy4` keeps 4 phases and
    `qwen3.8-flash` keeps 1 (its harness is XML, not the executor's `tools`).
  - **models.dev leaves the catalog chain** — the provider's own
    `manual-overrides.ts` table is now the single source and its generator fails
    instead of guessing — so the three cells that were sourced from the mirror
    (`qwen3.6`, `gemma4`,
    `mimo-v2.6-flash`) report their context window's provenance as `override`
    instead of `models.dev`.
  - **the provider's stated generation input changed with it**, which the
    record's provenance cell follows: it is composed from
    `NAN_MODEL_FACTS_META.source` and the package URL, never from a hard-coded
    copy of an upstream path — the copy is what silently went stale here.
  - **What does not reach this preset**: the transport optimizations (nothing
    this package observes), the reasoning ladder (`thinkingLevelMap`, not a
    recorded cell), the `/v1/models` live overlay (a runtime read, not a
    recorded fact). The `qwen4-*` entries reached the preset through #907's
    December re-capture merged into this branch, not through this window.
- **1.9.0** — baseline realign to pi 1.9.0 / pi-ai 1.9.0, measured on the real
  tarballs: every runtime file the package touches is byte-identical, no `src/`
  change, the catalog's provider-consumed fields unchanged. **Does not reach this
  preset.**
- **1.9.1** — a correction batch (the token-estimate memo's cache validation, the
  Google-allowance guard suite, unit ledgers tracked by default). **Does not
  reach this preset**: no catalog or facts change.
- **1.9.2** — native media tools registered through the host (`nan_tts`,
  `nan_stt`, `nan_embed`, `nan_rerank`, `nan_voices`) replace the community
  `nan-mcp-server` bridge, which is removed with its weekly pin check. **Does
  not reach this preset**: an extension-surface change with no catalog or facts
  move — verified rather than assumed: the generator's `--check` answers
  `immaterial` at `1.9.2` and the record is byte-identical, so the pin advances
  while the record keeps `1.8.3` as the release that first asserted its cells.

The preset's shipped dependency surface is untouched: the provider is a
`devDependency` reached only by `bun run derive:model-facts`, and no `src/` file
imports it — a runtime install carries the generated record, not the provider.

Closes #875
