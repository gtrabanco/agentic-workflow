# Pre-spec — 953 crate-side embedder-injection seam

- date: 2026-12-14
- issue: #953
- questions: none — the request names the actor (the operator of a project with
  the NaN preset installed), the observation (the vendor-neutral gate stays
  green; the crate-side seam suite and the preset-side donation suite), and the
  non-goals (no vendor literal, no TS-source dep in the crate, no loss of the
  machine-readable error contract); the seam's own contract shape is explicitly
  design-tier per the issue ("the seam's contract is part of the design, not an
  afterthought"), so it routes to the design step, not to the owner.

## Intent (verbatim)

> "**Promoted from #941's D1 redirect (owner, 2026-12-13).** The owner asked
> whether the doc-index embedding write path can be swapped to
> `@gtrabanco/pi-nan-provider`'s typed API *in the preset package* rather than
> in `@gtrabanco/agentic-workflow`. Unit #941 answered what is reachable today;
> this issue is the half that is not.
>
> A **crate-side embedder-injection seam** — an explicit, documented hole in
> `packages/agentic-workflow/src/doc/embeddings.mjs` where the transport is
> supplied, with the shipped generic OpenAI-compatible client as its default so
> no existing behaviour moves. The **preset side** that fills it:
> `@gtrabanco/pi-nan-agentic-workflow` supplying the `nanEmbedRaw`-backed
> transport through that seam, keeping batch/pacing/backoff/store in the crate
> (where they already are). The vendor-neutral gate stays green: the crate names
> no vendor, and the preset owns every NaN-shaped detail."

## Reading (checklist-filled, FEA/ANY rows)

- **FEA-01 user-scenario — `request`.** The actor is the operator of a project
  where the NaN preset is installed: after this unit, the doc-index embed pass
  runs over the preset's donated transport instead of the crate's generic
  OpenAI-compatible client, without the operator editing the crate or the
  preset's code.
- **FEA-02 non-goals — `request`.** Three, verbatim from the issue: no vendor
  literal in the crate (`vendor-neutral.test.mjs` keeps failing any `nan`
  spelling); no TS-source-only dependency in the crate (the crate stays pure
  JS, no build); no loss of the machine-readable error contract (`status`,
  `retryAfter`, `fetchTimeoutMs` drive the retry ladder — fix #540, #718).
- **FEA-03 observation — `repository`.** The validators are executable: the
  crate's existing embeddings suites must pass unchanged with the shipped
  default; a new crate-side seam suite exercises the injected-transport
  contract (including the error contract); a preset-side suite exercises the
  donation; `vendor-neutral.test.mjs` stays green.
- **ANY-01 lane-collision — `repository`.** #911 (open, soft order) occupies
  the *read* funnel (`packages/agentic-workflow/src/doc/query.mjs`); this unit
  owns the *write* path (`embeddings.mjs` + `retrieval.mjs`'s embed pass) and
  the preset. The issue's own dependency note: #911's seam should define its
  shape first "so the two seams agree rather than each inventing its own" —
  soft order, recorded as a design input, not a blocker.
- **ANY-02 reversibility — `repository`.** The seam is additive behind a
  default: the shipped generic client stays the default transport, so reverting
  the diff restores today's behaviour byte-for-byte.

## Feasibility evidence gathered (repository, verified 2026-12-14)

| id | fact | source |
|---|---|---|
| F-1 | An in-process injection seam already exists on the write path — `runDocOp`'s `ctx.embedder` overrides the resolved provider (`embedder !== undefined ? embedder : pacedProvider(...)`) — but it never crosses the process boundary: `/aw-index` spawns the runner child, which has no channel to receive a callable | `packages/agentic-workflow/src/doc/retrieval.mjs:89`, `:138`; INV-012 |
| F-2 | The read path resolves its own provider with no seam at all (`realProviderOrNull`) — out of this unit's scope (the issue scopes to the write path; #911 owns the read funnel) | `packages/agentic-workflow/src/doc/query.mjs:378-385` |
| F-3 | `nanEmbedRaw({input, fetchImpl, signal})` passes `fetchImpl` and `signal` through to `nanRequest`; `nanRequest` **rethrows non-AbortError errors intact** — so a preset-side `fetchImpl` can throw the crate's machine-readable error shape (`{status, retryAfter, body}`) for a non-ok response and the contract crosses `nanRequest` untouched, with no message parsing | `pi-nan-provider@1.10.1` (then-latest) `src/nan-tools.ts:473-498` (passthrough), `:130-190` (the catch rethrows non-AbortError as-is) |
| F-4 | `nanRequest` has its own timeout knob (`options.timeoutMs ?? timeoutMs()`) and honors a caller `signal` — the crate's `fetchTimeoutMs` pacing value can reach the transport as a construction/call parameter of the seam contract | same tarball lines |
| F-5 | The preset package ships compiled `dist/` (`files: ["dist", …]`, `pi.extensions: ./dist/extension.js`) — INV-004's TS-source concern applies to `pi-nan-provider` and to the *crate's* dependencies, not to what the preset itself publishes; a preset-side donation can be a resolvable runtime module | `packages/pi-nan-agentic-workflow/package.json` |
| F-6 | The preset already donates config data through a committed `.agentic-workflow/index.json` `provider` block (`applyEmbedDefaultOn` fills absent keys only; the crate validates the candidate before a byte is written) — the existing donation channel is config-shaped, not code-shaped | `packages/pi-agentic-workflow/src/config/embed-profile.ts:1-30`; `packages/pi-nan-agentic-workflow/src/extension.ts:66` |
| F-7 | Blocker #941 is CLOSED (PR #956 MERGED) — the donor surface (`ProviderPreset.rerankProfile`, `getRerankProfiles()`, the NaN rerank profile) is shipped; the dependency is met | `gh issue view 941` → CLOSED; `gh pr view 956` → MERGED |
| F-8 | #911 is still OPEN — the soft-order relation is unmet; its funnel seam shape is a design input this unit's contract must stay compatible with, not a merge blocker | `gh issue view 911` → OPEN |

## Deliverables (S#) — seed for the unit doc

- S1 — the crate-side seam: an explicit, documented hole where the embed
  transport is supplied, with the shipped generic OpenAI-compatible client as
  the unchanged default.
- S2 — the machine-readable error contract survives the seam: an injected
  transport's failures carry what the retry ladder branches on, by the seam's
  own declared contract (validated, not trusted).
- S3 — the preset side: `@gtrabanco/pi-nan-agentic-workflow` supplies the
  `nanEmbedRaw`-backed transport through the seam; batch/pacing/backoff/store
  stay in the crate.
- S4 — the vendor-neutral gate stays green and every existing suite passes
  byte-identically with the default transport.

## Route evidence

- Tier: `runner ceremony tier classify` → **standard** (no paths named yet —
  fail-closed upward; the unit-doc ceremony applies). Verdict 2026-12-14.
- One-shot: fails S1 (three packages + docs) and S3 (the schema package may
  gain a vocabulary; suites consume the seam) → **not one-shot**; the lane runs.
