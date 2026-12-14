# Pre-spec — 941 nan typed media API adoption

- date: 2026-12-13
- issue: #941
- questions: none

## Intent (verbatim)

"Adopt `@gtrabanco/pi-nan-provider`'s typed programmatic media API
(`nanEmbedRaw`/`nanRerankRaw`, pi-nan-provider#107) in this preset once it
ships, so the doc-index embeddings/rerank surfaces consume the provider's
primitives instead of this repo's hand-rolled HTTP POST + parse, and the
retrieval surface gains the rerank donation path."

## Reading

- Upstream **pi-nan-provider#107 is CLOSED** and the release is verified
  first-hand from the published tarball (2026-12-13, this session): 1.10.1
  ships `nanEmbedRaw` (`src/nan-tools.ts:473`, returns the parsed
  `{ data: [{ embedding }], usage }` payload, `fetchImpl`/`signal` pass
  through) and `nanRerankRaw` (`src/nan-tools.ts:542`, returns typed
  `NanRerankRow[]`), both re-exported from `src/index.ts:169-171`. The
  blocker is gone; the unit starts.
- **The pin is already current.** Unit #942 (merged 2026-12-12) moved
  `packages/pi-nan-agentic-workflow` to `1.10.1`, and the drive-to-latest
  registry recheck this session confirms `1.10.1` is still `npm` latest
  (time map read: 1.9.3→1.10.1 all landed 2026-12-11/12; nothing newer).
  In-scope item 1 (bump + pin) is therefore satisfied at unit start; the
  recheck duty reduces to re-stating it at implementation start per the
  issue's rule, naming 1.10.1 for pin, verdict and adoption alike.
- The swap target is the **crate's** client,
  `packages/agentic-workflow/src/doc/embeddings.mjs` — the issue's
  `pi-nan-agentic-workflow` attribution resolves there (the preset's
  embed profile drives the crate's client; the crate owns the POST/parse
  the issue says to delete). `NAN_API_KEY`/base-URL resolution stays with
  the provider's `nanRequest`; this repo keeps batch/pacing/backoff/store.
- The rerank half is preset-side only: register the donation profile
  beside the embed profile (model `rerank`, `top_n ≤ pool`, per-query cap)
  as #911's donor. #911 owns the crate-side query-funnel seam — not this
  unit.

## Route evidence

- `runner unit-route 941` → `route: plan-from-issue`, status pending
  (fingerprint c5906671…).
- `runner ceremony tier classify` → `standard` (empty-change fail-closed;
  the change is code in two packages, so the tier holds on the real diff).
- One-shot (six conditions): fails S1 — the change crosses two packages
  plus the capability record; fails S3 — the embeddings/sync/parity test
  surfaces consume what changes. → full lane, tier standard.

## Deliverables (S#)

- S1 — the crate's embeddings write-path POST+parse replaced by the
  provider's `nanEmbedRaw` (batch/pacing/backoff/store preserved,
  `fetchImpl` injection kept at both ends, request shape byte-identical,
  duplicated transport deleted per IR6).
- S2 — the NaN rerank donation registered beside the embed profile
  (model `rerank`, `top_n ≤ pool`, per-query request cap) as #911's donor.
- S3 — the capability record re-derived at the settled pin 1.10.1,
  materiality rule deciding quiet-pin vs re-cut, stated not assumed.

## Non-goals (from the issue, binding)

#911's query-funnel seam and config key; batching/pacing inside the
provider; freezing at an older release than the registry latest;
`label`/`rank` annotation; any change to tool summaries/discarding.
