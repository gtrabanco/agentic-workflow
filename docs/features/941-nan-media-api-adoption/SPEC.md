---
# type/scope pending triage's verdict — this doc was born from issue #941.
# type: feature
# scope: standard
ac-hash: 7594b05cbce311600d9beb921c212582f6eb229d0a7c28344137e7a9dd5625f7
---

# 941 — nan-media-api-adoption

> One-line: adopt `@gtrabanco/pi-nan-provider`'s typed programmatic media API (`nanEmbedRaw`/`nanRerankRaw`) where the preset's surfaces can genuinely consume it — the rerank donation profile — while keeping the crate's vendor-neutral embeddings client intact; the issue's transport-swap mechanism is refused by this unit's design evidence and routed to the owner.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.2
schema: @gtrabanco/agentic-workflow-schema@5.0.2
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"GLM","version":"5.3 Flash"},"reasoning_effort":"max"}
```

```text
retention-declaration@1
path | disposition
TASKS.md | trimmable · legacy carrier
PLAN.md | trimmable
progress.md | trimmable · legacy carrier
ACCEPTANCE.md | trimmable · legacy carrier
testing.md | trimmable
CHECKLIST.md | trimmable
BRIEF.md | trimmable
pr-body.md | trimmable
external-verify.md | trimmable
review-findings.md | trimmable
planning-findings.md | trimmable
SPEC.md | kept
decisions.md | kept
known-issues.md | kept
planning-obligations.md | kept
planning-evidence.md | kept
architecture-notes.md | kept
sources.md | kept
research.md | kept
```

## Issue

Issue [#941](https://github.com/gtrabanco/agentic-workflow/issues/941) (M, triaged promote) — the typed-media-API adoption. Blocked-by upstream [pi-nan-provider#107](https://github.com/gtrabanco/pi-nan-provider/issues/107), **CLOSED** and verified shipped (tarball read, 2026-12-13).

## Specs

Requirements quoted verbatim from the issue's own words.

**S1 — Bump the provider dep to the release shipping the typed exports.**
> **Bump the provider dep** to the release that ships `nanEmbedRaw`/`nanRerankRaw` (pin + lock + re-derive verdict at the new pin, per this repo's `fix(deps)` precedent #875).

**S2 — Embeddings write-path swap.**
> the crate's embeddings client keeps owning batch/pacing/backoff/store; its POST+parse against `/embeddings` is replaced by the provider's `nanEmbedRaw` (keep `fetchImpl` injection for tests at both ends; byte-identical request shape so the catalog-parity and sync tests stay honest). The duplicate transport logic is deleted (IR6: the provider surface it duplicated now exists).

**S2a — the owner's redirect (correction, 2026-12-13).**
> "But it wouldn't mean replacing the embeddings part in @gtrabanco/agentic-workflow but rather in @gtrabanco/pi-nan-agentic-workflow so it uses them natively as tools, because I understand that's the better option. … I don't know whether that's possible today, whether it'd be better to do this after another feature/issue, or whether the embeddings implementation and something in agentic-workflow would need to be modified." (owner, translated from Spanish)

Resolves per D1: the swap's home is the **preset**; the lane's feasibility findings decide what lands here — the preset-side write path is not reachable today (INV-012), so the crate-side seam is promoted to its own feature ([#953](https://github.com/gtrabanco/agentic-workflow/issues/953), owner option (b)), and **this unit delivers only the S3 rerank donor + the S1/S4/S5 verdicts**. The native-tools half needs nothing: the provider has registered `nan_embed`/`nan_rerank` as pi tools since 1.9.2.

**S3 — Rerank adoption seam #911-side.**
> with the preset riding the new pin, register the NaN rerank donation beside the embed profile (model `rerank`, `top_n ≤ pool`, per-query request cap) so #911's crate-side seam has a donor to consume — #911 itself owns the query-funnel seam; this unit only ships the preset-side profile/export.

**S4 — The capability record re-derive at the new pin.**
> **The capability record re-derive** at the new pin (materiality rule decides quiet-pin vs re-cut, stated not assumed).

**S5 — Version recheck at implementation start (drive-to-latest, source-of-truth first).**
> When work starts — and again if the upstream PR has moved since the last look — query the registry (`npm view @gtrabanco/pi-nan-provider version` / its `time` map) and adopt **the registry's current latest**, re-reading the release window since the last pinned hop (CHANGELOG + tarball facts) re-derived from the published artifact, never from a remembered state. If new releases landed after #107's ship, fold their surfaces into this unit's adoption scope … rather than deferring them to a third unit. The pin, the re-derive verdict and any capability adoption all name the same version.

## Impact

**What consumes this unit's deliverables**

- **#911 (the doc-index rerank opt-in)** consumes S3's donor: a registered rerank profile it can read through the provider-preset seam and a `nanRerankRaw` primitive already published upstream. Without S3, #911 has no donor; with S3 alone, #911's query-funnel seam has nothing wired yet — by design.
- **The capability record consumers** (`phase-batching.ts` reading `model-capabilities.generated.ts`) consume S4's verdict: at a quiet-pin, no byte moves; the 18 routed models' cells stay as generated at 1.10.1.

**What this unit consumes from others**

- **Upstream 1.10.1** (pi-nan-provider#107, closed): the two typed exports, verified from the published tarball — `nanEmbedRaw` (`src/nan-tools.ts:473`, returns the parsed `{data:[{embedding}], usage}` payload with `fetchImpl`/`signal` passthrough) and `nanRerankRaw` (`src/nan-tools.ts:542`, returns typed `NanRerankRow[]`), re-exported from `src/index.ts:169-171`.
- **The existing provider pin** — already `1.10.1` via unit #942 (`packages/pi-nan-agentic-workflow/package.json:56`), so S1 resolves as "verify current, not bump": the registry recheck (2026-12-13) shows `1.10.1` still latest.

**What stops being true when the change lands**

- S3 adds a second profile shape to the preset registration — the `embedProfile`-only shape of `ProviderPreset` (pi-agentic-workflow `src/config/presets.ts`) gains a sibling the settings console does not render yet (the console row is #911's surface, not this unit's).
- Nothing else stops being true: S1 is a no-op at the current pin, S4 is a quiet-pin verdict, and the issue's S2 transport swap is redirected, not landed — the crate-side swap is refused (INV-008..013), the preset-side one is not reachable today (INV-012), and the seam that would enable it is promoted to [#953](https://github.com/gtrabanco/agentic-workflow/issues/953). The crate's client, its tests, and its vendor-neutral gate all stay as they are.

**What must be asked before touching something live on the other side**

- Nothing: no live surface is consumed from the other side. The refused S2 would have touched the crate's live embeddings client — that refusal is the ask itself (Q1).

## Surfaces

- packages/pi-nan-agentic-workflow
- packages/pi-agentic-workflow
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|---------------------------|--------|
| `ProviderPreset` (pi-agentic-workflow `src/config/presets.ts`) | adds the `rerankProfile` slot to the preset interface + registration validation (additive, optional) | planned (P2) |
| The NaN preset registration (`packages/pi-nan-agentic-workflow/src/extension.ts`) | registers `rerankProfile: NAN_RERANK_PROFILE` beside `embedProfile: NAN_EMBED_PROFILE` | planned (P3) |
| `getEmbedProfiles()` analogue — `getRerankProfiles()` | exported alongside for the future consumer (#911's seam) | planned (P2) |
| #911's crate-side query-funnel seam | **n/a this unit** — the donor is registered; the consumer is #911's | n/a (by scope) |
| The owner's embeddings-via-preset redirect (#953, the promoted feature) | **n/a this unit** — not reachable today (INV-012: the write path runs in the spawned runner process); filed as [#953](https://github.com/gtrabanco/agentic-workflow/issues/953) with this unit's receipts | n/a (promoted to #953) |
| Settings console embed-profile action | **n/a this unit** — the rerank console row is #911's surface | n/a (by scope) |
| `nanEmbedRaw`/`nanRerankRaw` consumption in the crate | **n/a this unit** — refused by design (Q1) | n/a (refused) |

## Non-functional requirements

The charter carries no `Standing requirements` slot (`runner charter state` → both slots absent, 2026-12-13), so this section answers from the request alone:

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| security-by-default | the rerank profile rides the existing key/base-URL resolution (NAN_API_KEY, NAN_BASE_URL validated upstream) | covered — no new credential surface, no new transport |
| error states | profile validation fails registration loudly (mirrors `embedProfile`'s `registerProviderPreset` refusal) | covered — P2 validator |
| observability | n/a — no new runtime surface ships | n/a |
| a11y / i18n-and-copy | n/a — no UI ships | n/a |

## Retirements

**Nothing is retired.** The unit is strictly additive: the only transport logic the issue called a duplicate (`makeOpenAIProvider`) is this repo's *generic* client — vendor-neutral by feature 388's recorded extraction, consumed by every OpenAI-compatible provider, and not a NaN copy (evidence: Q1's sources). The preset's `NAN_EMBED_PROFILE` stays; no surface, token or narrative is removed. `runner residual-classify --inventory --base main` will report the added surface (the `rerankProfile` slot) with its planned consumer (#911) recorded in `decisions.md` `residual-promise@1`.

## Non-goals

From the issue, binding:

- The crate's query-funnel rerank seam and its config key — **#911** owns it; this unit only makes the donor available.
- Batching/pacing inside pi-nan-provider — consumed as-is (#107's contract).
- Freezing the pin at the exact release that answered #107 — the recheck (S5) runs at implementation start; 1.10.1 is still latest as of 2026-12-13.
- `label`/`rank` model annotation — provider-package follow-up, wrong owner here (IR11).
- Any change to the tool summaries/discarding behavior — #107's scope.

Added by this unit's design (the refusal's scope boundary): the crate's embeddings client, its error contract, and its vendor-neutrality are **not** touched — that is Q1's resolution.

## Risk tier

- **Tier** — `standard` · **Task Size** — `understood · contained · resumable`
- **Named high-risk item** — none — not a high-tier unit

(Verdict: `runner ceremony tier classify` → standard, empty-change fail-closed on the pre-implementation tree; the real change is contained code in two packages with no escalating path. Pasted verbatim in Evidence at triage paste time.)

## Future

- **2026-12-13 — open** — When #911 lands its query-funnel seam, the settings console's "Doc index embedding profile" action may gain a rerank-profile sibling (mirror the #541 S4/S7 action). Deferred there; this unit ships only the registration.
- **2026-12-13 — open** — If the owner accepts routing a transport swap differently (Q1's outcome), a follow-up could propose an upstream `nanEmbedRaw` change (machine-readable error contract) as a pi-nan-provider issue. Not filed by this unit.

## Future cost

| Rule | Binds |
|------|-------|
| The `rerankProfile` slot shape is additive — a preset omitting it keeps the pre-#941 behaviour | every future `ProviderPreset` implementation and its tests |
| The rerank profile's values must be re-derived from the provider catalog when the catalog refreshes (the `derive:model-facts` discipline) | future catalog-refresh units touching `packages/pi-nan-agentic-workflow` |
| #911 owns the crate-side seam — a unit touching `packages/agentic-workflow/src/doc/query.mjs` for rerank must reconcile with the donor shape registered here | the unit that lands #911 |

## Applicable tests

- `packages/pi-agentic-workflow/test/provider-presets.test.mjs` — the seam's shape tests, extended for the rerank slot (P2); the ten `rerankProfile` cases live here since fold F1 (the file AC-S3 names)
- `packages/pi-nan-agentic-workflow/test/embed-profile.test.mjs` — the profile-shape pattern, mirrored for the rerank profile (P3)
- `packages/pi-nan-agentic-workflow/test/registration.test.mjs` — the registration path with the new slot (P3)
- `packages/pi-nan-agentic-workflow/test/model-facts.test.mjs` + `check:model-facts` — the capability record verdict at the pin (P4)

## Known pre-existing issues

- `runner memory probe` reports `session-ambiguity` degraded (20 findings, doctor-error) — **does-not-affect**: recorded at unit start; memory writes proceed per MEMORY.md.
- The worktree's doc-index store is empty (`0 files/0 chunks`) — **does-not-affect**: no test or task consumes the live store; suites use fixtures.

## Acceptance criteria

- **AC-S1** — The provider pin is the registry's current latest at implementation start, named identically in the pin, the re-derive verdict and any adoption. Check: `npm view @gtrabanco/pi-nan-provider version` output recorded in Evidence, and `packages/pi-nan-agentic-workflow/package.json`'s devDependency matches it (`1.10.1` unless a newer release landed).
- **AC-S2** — *(rewritten by design — see Q1/D1: the transport swap is refused; the AC becomes the refusal's own evidence)* The crate's embeddings client keeps its OpenAI-compatible shape, its machine-readable error contract and its vendor neutrality after this unit. Check: `bun test packages/agentic-workflow/test/doc.embeddings.test.mjs` exits 0 unchanged, and `rg -in "\bnan\b" packages/agentic-workflow/src/` adds no hit.
- **AC-S3** — The NaN rerank donation is registered beside the embed profile: a `rerankProfile` slot on `ProviderPreset` (optional, validated at registration like `embedProfile`), the NaN preset registering it with model `rerank`, `top_n ≤ pool`, and a per-query request cap, and a `getRerankProfiles()` reader for the #911 consumer. Check: `bun test packages/pi-agentic-workflow/test/provider-presets.test.mjs` and `bun test packages/pi-nan-agentic-workflow/test/` exit 0 with the new cases.
- **AC-S4** — The capability record verdict at the settled pin is derived, not assumed: the materiality rule runs against 1.10.1's release surface, and the verdict (quiet-pin) is stated in Evidence with its reason. Check: `bun run check:model-facts` (in `packages/pi-nan-agentic-workflow`) exits 0 and the Evidence row names the verdict.
- **AC-S5** — The pre-spec precedes every verdict and the triage block is pasted verbatim. Check: this folder carries `pre-spec.md` dated 2026-12-13 and the `## Triaged steps` section carries the runner's block.

## Tasks

- P1 — Re-check the registry at implementation start and record the pin verdict (drive-to-latest, S5) (validator: `npm view @gtrabanco/pi-nan-provider version` exits 0 and its output matches the pin in `packages/pi-nan-agentic-workflow/package.json`)
  (Implements: S1, S5)
  - Relevant files: packages/pi-nan-agentic-workflow/package.json
- P2 — RED-first: the `rerankProfile` slot tests (seam shape, registration validation, `getRerankProfiles` reader) observed failing on the current tree, in their own commit (validator: `bun test packages/pi-agentic-workflow/test/provider-presets.test.mjs` exits 1 pre-implementation, 0 after)
  (Implements: S3)
  - Relevant files: packages/pi-agentic-workflow/test/provider-presets.test.mjs
- P3 — Implement the `rerankProfile` slot (interface + registration validation + `getRerankProfiles()`), then the NaN rerank profile data + registration, observed green (validator: `bun test packages/pi-agentic-workflow/test/provider-presets.test.mjs packages/pi-nan-agentic-workflow/test/embed-profile.test.mjs packages/pi-nan-agentic-workflow/test/registration.test.mjs` exit 0)
  (Implements: S3)
  - Relevant files: packages/pi-agentic-workflow/src/config/presets.ts, packages/pi-nan-agentic-workflow/src/rerank-profile.ts, packages/pi-nan-agentic-workflow/src/extension.ts
- P4 — The capability-record materiality verdict at the settled pin: derive against 1.10.1's release surface (media exports add no routed-model row), record quiet-pin vs re-cut with the reason (validator: `bun run check:model-facts` exits 0 in `packages/pi-nan-agentic-workflow`)
  (Implements: S4, S1)
  - Relevant files: packages/pi-nan-agentic-workflow/src/model-capabilities.generated.ts, packages/pi-nan-agentic-workflow/scripts/derive-model-facts.mjs
- P5 — Docs currency: the two packages' READMEs state the rerank-profile slot where they describe the embed profile; #911's donor contract named where the donor is declared (validator: `runner skill-context --documents` exits 0 and the README cross-references resolve)
  (Implements: S3)
  - Relevant files: packages/pi-nan-agentic-workflow/README.md, packages/pi-agentic-workflow/README.md
- P6 — The S2 redirect record: the promoted seam feature filed and linked (issue #953, blocked-by edges declared twice — the forge relationship and the `## Dependencies` comment), the SPEC citing it as S2's resolution (validator: `gh issue view 953 --json number,state` exits 0 with state open)
  (Implements: S2)
  - Relevant files: docs/features/941-nan-media-api-adoption/SPEC.md
- P7 — Base compaction of the corpus carrier, as D3 records: re-freeze `base.json` at `e5a06c499` with the counts the scanner measures there and absorb the three declared deltas, so the per-commit sweep stops paying a 450-commit range on every push (validator: `bun scripts/corpus-delta-check.mjs --check` exits 0 printing `deltas: 0` and a swept range under 20 commits, and `bun test scripts/corpus-delta-check.test.mjs scripts/findings-corpus.test.mjs` exits 0)
  (Implements: — (no S requirement: a delivery precondition, the carrier README's seconds-budget trigger))
  - Relevant files: .agentic-workflow/corpus-deltas/base.json, .agentic-workflow/corpus-deltas/deltas/

### Planning evidence

| id | claim | evidence | confidence | effect if wrong |
|---|---|---|---|---|
| PE-01 | The provider pin is 1.10.1 and still registry latest | INV-005 + INV-006 (package.json:56; `npm view` 2026-12-13) | high | S1 becomes a real bump: re-derive lock + verdict at the newer pin — same tasks, different version number |
| PE-02 | A rerank-profile slot on `ProviderPreset` is additive and compiles without touching the crate | INV-014 (presets.ts shape; optional field + a getter beside `getEmbedProfiles`) | high | The slot lands as a breaking interface change — replan the seam change into its own phase |
| PE-03 | The rerank profile's values derive from the committed catalog (model `rerank`, rpm 1000, no concurrency cap) | INV-015 (catalog jsonc:113-132, 636-645) | high | The profile numbers are wrong against the provider's real limits — re-derive from a fresh catalog snapshot |
| PE-04 | The capability record is quiet at 1.10.1: the media exports add no routed-model row | INV-007 (18 routed rows at 1.10.1; the exports are primitives, not models) | high | A row must be added/edited — the re-cut task replaces the verdict row |
| PE-05 | `nanRequest`'s errors carry no `status`/`retryAfter`, so any crate-side adoption would break the ladder | INV-010 + INV-011 (tarball error path vs the crate's `isRetryable`/`isRejected`) | high | Q1's refusal reasoning weakens — re-open the swap decision with the owner |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| OB-01 | #388 AC1 (vendor-neutral lock-in) | the crate keeps zero vendor literals after this unit | P3 | P2, P3 | pi-agentic-workflow | `bun test packages/pi-agentic-workflow/test/vendor-neutral.test.mjs` exits 0 | E12 | verified |
| OB-02 | fix #540 + #718 (error contract) | the embed pass's machine-readable errors (`status`, `retryAfter`, timeout) stay intact | P3 | — (no crate change lands) | agentic-workflow (unchanged) | `bun test packages/agentic-workflow/test/doc.embed-rejection.test.mjs` exits 0 unchanged | E11 | verified |
| OB-03 | #541 S4/S7 (registration validation) | a preset with an invalid `rerankProfile` is refused at registration, loudly | P2, P3 | P2, P3 | pi-agentic-workflow + preset | the new provider-presets cases (invalid profile → TypeError) exit 0 | E14, E15 | verified |
| OB-04 | #911 donor contract (AC5) | the vendor-neutral gate stays green with the donor registered; the donor carries no crate-side wiring | P3 | P3 | pi-nan-agentic-workflow | `bun test packages/pi-agentic-workflow/test/vendor-neutral.test.mjs` exits 0 | E12 | verified |
| OB-05 | IR4 (red-first) | every new test case lands before its implementation, observed | P2 | P2 | lane | the red commit precedes the green commit in the branch history | E13 | verified |
| OB-06 | #941 S5 (drive-to-latest) | pin, re-derive verdict and adoption name the same version | P1 | P1 | lane | the Evidence row naming one version across all three | E6 (pin `1.10.1` at the registry's latest) + E8 (`identical … @1.10.1`) | verified |

## Triaged steps

> Paste of `runner unit-route --triage 941-nan-media-api-adoption` (2026-12-13, exit 0, post-D1 scope) — verbatim:

```text
TRIAGE — 941-nan-media-api-adoption (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: release: small scope
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .agentic-workflow/relays/941-nan-media-api-adoption
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/941-nan-media-api-adoption/ (charter → docs/features/941-nan-media-api-adoption/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 941-nan-media-api-adoption P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/941-nan-media-api-adoption/status.md then dispatch_relay(packet: ".agentic-workflow/relays/941-nan-media-api-adoption", leg: "1") as the final action · legs: 7 = 6 phases + 1 coherence review
```

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-13, the request, verbatim:
  ```
  /unit-lane --from-issue #941  (issue: NEW FEATURE: adopt pi-nan-provider's typed media API (nanEmbedRaw/nanRerankRaw) for the doc-index write path and #911's rerank donor)
  ```
- **E1** — 2026-12-13, `npm pack @gtrabanco/pi-nan-provider@1.10.1` + tarball read · exit 0 · `nanEmbedRaw`/`nanRerankRaw` exported (src/index.ts:169-171); `nanRequest` errors carry no status/retryAfter (src/nan-tools.ts:137-189).
- **E2** — 2026-12-13, `npm view @gtrabanco/pi-nan-provider version` · exit 0 · `1.10.1` (still registry latest; time map read — releases 1.9.3→1.10.1 landed 2026-12-11/12).
- **E3** — 2026-12-13, feasibility imports (bun 1.4.6, node 26.13.0) · bun resolves the TS-source package only inside its own install tree (`PIENV-NODE OK function` under `/home/agent/.pi/agent/npm/node_modules/`); node 26.13.0 refuses TS stripping under `node_modules` (`ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`) — receipts for INV-004/INV-012's verdicts.
- **E4** — 2026-12-13, `runner needs-input docs/features/941-nan-media-api-adoption` · exit 0 after the ledger fix · Q1 printed with options, Decision: open.
- **D2** — 2026-12-13, decision — relay-seam — the owner selected **inline** and then superseded it in the next turn with **relay legs**: the phases run as Relay legs from `.agentic-workflow/relays/941-nan-media-api-adoption/` (see `decisions.md` D2, updated); no inline hand-off.
- **E5** — 2026-12-13, `bunx agentic-workflow relay check/budget/tiers/obligations 941-nan-media-api-adoption` · check exit 0 (verdict: PASS, fingerprint f40470a19212f747, dispatch: leg 1 · tier cheap · model nan/deepseek-v4-flash · thinking off); budget exit 0 (measured 394 est / 19 lines vs ceilings 1200/120); tiers exit 0 (execute → cheap/deepseek-v4-flash/off; coherence-review → strong/glm-5.3-flash/high); obligations exit 1 at stage `close` — open: 6 (OB-01..OB-06 `planned`), the pre-execution state the legs close row by row.
- **D1** — 2026-12-13, decision — Q1 — the owner redirected the swap's home to the preset and asked whether it is possible today; the lane's feasibility findings answer: the preset-side rerank donor is (INV-014), the preset-side embeddings write-path is not (INV-012 — the write path runs in the spawned runner process and needs a crate-side embedder-injection seam, filed as its own feature), and the native-tools half already exists (provider 1.9.2+). Scope: rerank donor + pin/capability verdicts here; the embeddings redirect promoted to its own issue; scope `cross-unit`.
- **E6** — 2026-12-13 (relay leg 1, P1), the registry recheck **at implementation start** (S5/AC-S1): `npm view @gtrabanco/pi-nan-provider version` · exit 0 · `1.10.1`; `npm view … time --json` · exit 0 · the release window still ends at `1.10.1` (2026-12-12T06:16:15Z) with nothing published after it. Pin match: `packages/pi-nan-agentic-workflow/package.json:56` = `1.10.1` and the workspace lockfile resolves the same version (`bun.lock`). **No new release landed since #107 shipped**, so S1 stays a verify-current hop and the unit's adoption scope does not grow — the same version is named by the pin, the verdict and P2/P3's adoption.
- **E7** — 2026-12-13 (relay leg 1, P1), the release window re-read from the artifacts, never from memory: `npm pack @gtrabanco/pi-nan-provider@1.10.1` + tarball read · exit 0 · the provider root exports `nanEmbedRaw`/`nanRerankRaw` and their types (`src/index.ts:161-181`), `nanRerankRaw` posts `{model:"rerank", query, documents, top_n?}` to `/rerank` with `fetchImpl`/`signal` passthrough and returns the typed rows (`src/nan-tools.ts:536-560`) — the donor #911 consumes. The upstream CHANGELOG's `1.10.1` entry names the same two exports as the release's added surface.
- **E8** — 2026-12-13 (relay leg 1, P1), the capability-record verdict at the settled pin re-derived, not carried over (AC-S4): `bun run check:model-facts` in `packages/pi-nan-agentic-workflow` · exit 0 · `derive-model-facts: identical — src/model-capabilities.generated.ts matches @gtrabanco/pi-nan-provider@1.10.1.` **Quiet pin**: no recorded cell moves, so the 18 routed rows stay as generated and no re-cut is owed.
- **E9** — 2026-12-13 (relay leg 1, P1), the package suite on the P1 tree: `bun test test/*.test.mjs` in `packages/pi-nan-agentic-workflow` · exit 0 · `121 pass / 0 fail` across 9 files (after `bunx tsc` and `bun install --frozen-lockfile`, which the fresh worktree required — it carried no `node_modules`).
- **E10** — 2026-12-13 (relay leg 1, P1), a **refuted hypothesis**, recorded so no later leg re-opens it: the record's `1.10.1` pin was suspected of being a wrong attribution, on the reading that the 18 rows arrived through the `1.10.0` merge while the pin advanced to `1.10.1`. The artifacts refute it — `1.10.0` and `1.10.1` export byte-identical routed cells (both tarballs read: the 54 `contextWindow`/`toolCalling`/`cacheMode` cells compared, zero diffs; `src/model-facts.ts` is byte-identical between the two releases), which is what 1.10.1's own CHANGELOG states (“a differential against 1.10.0 … differs in zero lines”). The pin is therefore a true attribution and `model-facts.test.mjs`'s “the pin names the release that first asserted this record” is accurate as written. The probe commit `757d7afc8` and its generator change are reverted (`b8977f173`); no drift verdict was shipped.

- **P2** — 2026-12-13 (relay leg 2), the RED-first `rerankProfile` slot cases: `packages/pi-agentic-workflow/test/rerank-profile.test.mjs` lands alone and is observed failing on the current tree — `SyntaxError: Export named 'getRerankProfiles' not found in … dist/config/presets.js`, 0 pass / 1 fail. **`c7979d8e6`** (the suite alone, no implementation).
- **E13** — 2026-12-13 (relay leg 2, P2/OB-05), the red-first ordering observed in the branch history: `git log --oneline` shows `c7979d8e6` (the failing suite alone) before `43cd6f50d` (the implementation) — the RED run above is the recorded observation, so IR4's ordering holds.
- **P3** — 2026-12-13 (relay leg 2), the slot, the reader and the NaN profile: `ProviderPreset.rerankProfile` + its registration refusal in `packages/pi-agentic-workflow/src/config/presets.ts`, `getRerankProfiles()` beside `getEmbedProfiles()`, the new `packages/pi-nan-agentic-workflow/src/rerank-profile.ts` (`NAN_RERANK_PROFILE`), its registration in `src/extension.ts`, and `packages/pi-nan-agentic-workflow/test/rerank-profile.test.mjs`. **`43cd6f50d`**.
- **E14** — 2026-12-13 (relay leg 2, P3/OB-03/AC-S3), the seam's suite: `bun test packages/pi-agentic-workflow/test/rerank-profile.test.mjs` · exit 0 · **10 pass / 0 fail** — the additive slot, the reader, and six refusal cases (`top_n` above `pool`, a non-positive `top_n`/`pool`, an empty `model`/`path`, a `pacing` block absent or without a cap), each refused as a `TypeError` naming the provider and staying out of the registry.
- **E15** — 2026-12-13 (relay leg 2, P3/OB-03/AC-S3), the preset side: `bun test test/*.test.mjs` in `packages/pi-nan-agentic-workflow` · exit 0 · **125 pass / 0 fail** across 10 files (the 4 new `rerank-profile` cases included); the profile's `model`/`path`/`pacing.requestsPerMinute` are asserted against the recorded catalog snapshot (`catalog-parity`'s JSONC reading), `top_n ≤ pool` holds, and `bunx tsc` exits 0 in both packages.
- **P4** — 2026-12-13 (relay leg 2), the materiality verdict is **quiet-pin**, and it needed no code: `derive-model-facts.mjs` keys the record on `NAN_MODELS` (the routed fleet, `Object.keys(NAN_MODELS)`), and the media exports are transport primitives, not catalog models — so no routed row can be added or moved by this unit's adoption. `git diff main -- …/model-capabilities.generated.ts` is empty and `bun run check:model-facts` still answers `identical … @1.10.1` (E8 re-confirmed); the 18 recorded rows stand as generated. No E line of its own — E8 is the verdict and this line states its reason (AC-S4).
- **E11** — 2026-12-13 (relay leg 2, P3/OB-02/AC-S2), the crate untouched: `bun test packages/agentic-workflow/test/doc.embed-rejection.test.mjs` · exit 0 · **10 pass / 0 fail** (unchanged — no crate file is in this leg's diff); `bun test packages/agentic-workflow/test/doc.embeddings.test.mjs` · exit 0 · **31 pass / 0 fail**.
- **E12** — 2026-12-13 (relay leg 2, P3/OB-01/OB-04), the vendor-neutral gate with the donor registered: `bun test packages/pi-agentic-workflow/test/vendor-neutral.test.mjs` · exit 0 · **3 pass / 0 fail**; `rg -n "\bnan\b" packages/agentic-workflow/src/` · **0 hits** (the 5 case-insensitive matches are JavaScript's `NaN`, not the vendor) — AC-S2's literal check holds.
- **P5** — 2026-12-13 (relay leg 2), docs currency: `packages/pi-agentic-workflow/README.md` states the `rerankProfile` slot and `getRerankProfiles()` beside the embed profile, and the config section names it; `packages/pi-nan-agentic-workflow/README.md` gains **The rerank profile** — its five values with the catalog source of each, the `top_n ≤ pool` rule and the fact that the cap is declared, never enforced here. **`2a5066d01`**.
- **E16** — 2026-12-13 (relay leg 2, P5), the docs validators: `bun test test/docs-parity.test.mjs` in `packages/pi-nan-agentic-workflow` · exit 0 · **4 pass / 0 fail**; `agentic-workflow skill-context --documents` · exit 0 · `PASS context documents: 8 budgeted documents`.
- **P6** — 2026-12-13 (relay leg 2), the S2 redirect record completed: issue **#953** was open with a real `blocked-by` edge to #941 but a placeholder title (`Dependencies declaration`) and a one-line body; it now carries its promoted contract — the INV-012 gap, the three deliverables, the three explicit non-goals (#388's vendor-neutral gate, no TS-only dep, the #540/#718 error contract) and its evidence — titled `feat(preset): crate-side embedder-injection seam for the doc-index write path (from #941 D1)`. The forge relationship (the authoritative declaration) is unchanged and correct.
- **E17** — 2026-12-13 (relay leg 2, P6), the redirect record verified: `gh issue view 953 --json number,state` · exit 0 · `{"number":953,"state":"OPEN"}`; `gh api graphql` reads `blockedBy.nodes = [{number: 941, state: OPEN}]` — the edge this unit's SPEC already cites.
- **P7** — 2026-12-13 (relay leg 4), the corpus carrier compacted (D3): `.agentic-workflow/corpus-deltas/base.json` re-frozen at `e5a06c4997cbe64fadcf1bb4dde0cbe2d90cbbf1` — `main`'s tip, at or after every absorbed event — with the counts the scanner measures there, findings **1213** · reviewMarks **230**, and the three declared deltas absorbed (885 `persist-1` +3 findings, 855 `review-1` +1 reviewMark, 942 `persist-1` +5 findings); `deltas/` keeps its `.gitkeep`. Why: the carrier README's seconds-budget trigger fired — the base had not moved since 2026-12-09 and the real-tree case swept 450 commits, measuring 24.2 s standalone against its own 30 s budget and >31 s in the gate's worker pool, which killed `scripts/corpus-delta-check.test.mjs` on every `--jobs` the push hook's `auto` mode runs.
- **E18** — 2026-12-13 (relay leg 4, P7), the compaction measured, before and after on the same box: `bun scripts/corpus-delta-check.mjs --check` · exit 0 · before `swept: 451 commit(s) 1dfd872..434caa6` in **24.2 s**; after `deltas: 0`, `swept: 18 commit(s) e5a06c4..434caa6`, expectation = measured `1213 · 230`, verdict PASS in **0.6 s**. `bun test scripts/corpus-delta-check.test.mjs scripts/findings-corpus.test.mjs` · exit 0 · **61 pass / 0 fail** in 11.5 s. The counts were measured at the new sha by the shipped scanner (`measureCommitAt(root, "e5a06c499")` → `{findings: 1213, reviewMarks: 230}`), never carried from the old base.
- **E19** — 2026-12-13 (relay leg 4, the gate receipt), `bun scripts/local-gate.mjs --jobs 4` · exit 0 · **`local-gate: PASS — 22 step(s) in 679s`**, zero `(fail)` lines and no step red. The three steps this unit first opened are green in it: `version-parity-content` (the `.changeset/941-nan-media-api-adoption.md` intent covers both pi packages), `docs-generated-projection` (`docs/generated/units.md` carries the 941 row), `root-suite` (the corpus case inside its budget after P7). `dependency-advisories` reports two pre-existing advisories report-only — `ws 8.22.0 → 8.23.0` (high) and `minimatch 11.0.9 → 11.0.10` (low); this unit adds and updates no dependency, so the review scope owns them, and the gate classifies them as non-fatal by contract.
- **R1** — 2026-12-13, REVIEW-RAN · HEAD 87de1edce4c4157558f6fb150593d3fc4a54cfb7 · review-change cycle 1 — the lane's own delivery receipt for PR #956 (leg 3's relay coherence review was a separate, earlier review; this one is the review-receipt emitter's). Axes RUN: review-code, review-security, review-perf, API/usage-docs in ONE fused session (review-topology@1: tier standard, mode fused-inline) plus review-verify in its own isolated session. Axes SKIPPED: design, a11y, brand, SEO — a two-package library/CLI change with no UI, web or user-facing copy surface. Verdict REVIEW-FAIL: 1 fix-now (F1 spec-drift, docs-only) + 4 report-notes. Evidence: 141 suite cases green across 6 suites, check:model-facts identical @1.10.1, registry latest 1.10.1, gate receipt consumed current+pass, AC-section ac-hash re-derived 7594b05c…
- **G1** — 2026-12-13, GATE-RAN · HEAD 87de1edce4c4157558f6fb150593d3fc4a54cfb7 · the review consumed the identical-head green receipt instead of re-running · GATE-RAN | HEAD 87de1edce4c4157558f6fb150593d3fc4a54cfb7 | bun packages/agentic-workflow/bin/agentic-workflow.mjs gate-receipt run | exit 0 | manifest ef428fcbe5bdd9c15f80ec6056f27882ae00459010549c2c0bf4e9a6522db3be · 22 passed / 0 failed / 0 skipped (leg 4's producer run; gate-receipt verify → current + pass at this head before the ledger append)
- **V1** — 2026-12-13, V · HEAD 87de1edce4c4157558f6fb150593d3fc4a54cfb7 · VF-1 | S3 · docs/features/941-nan-media-api-adoption/SPEC.md:175 · reviewer review-change (the isolated review-verify pass raised it; confirmed here against the reviewed head's bytes) · recheck: direct read + git diff --stat + rg — AC-S3's cited check names packages/pi-agentic-workflow/test/provider-presets.test.mjs, which this branch does not modify (git diff main...HEAD --stat -- that path → empty) and which carries 0 'rerank' hits, while the 10 seam cases live in the new test/rerank-profile.test.mjs; a probe that removes top_n ≤ pool from presets.ts fails one of those cases, so the cases assert and the citation is what fails
- **F1** — 2026-12-13 · fold `a2d99e612` in `packages/pi-agentic-workflow/test/provider-presets.test.mjs` — the ten `rerankProfile` seam cases land in the file AC-S3's check names, moved verbatim from the deleted `test/rerank-profile.test.mjs` (assertions unchanged, names adapted to the host file's vocabulary: `FIXTURE_RERANK`→`RERANK_FIXTURE`, `presetWith`→`presetWithRerank`, `assertRefused`→`assertRerankRefused`, the `PROVIDER` const risen to the host); the merged suite answers 24 pass / 0 fail, and `bun test packages/pi-agentic-workflow/test/provider-presets.test.mjs` — the AC's own check command — is now the check AC-S3 names. `bun test packages/pi-nan-agentic-workflow/test/` green (4 rerank cases of its own). Repaired: F1. swept: /test\/rerank-profile\.test\.mjs/ → expected 0 in packages/pi-agentic-workflow/{src,test}/** (the deleted file's path survives only in this unit doc's historical log lines, which record where the cases were flighted) · fold-diff: 2 files, +127/−143 (net narration ≤ 0).

## Next

Dispatched as Relay legs (D2, superseding the earlier inline note). **Leg 1 (P1) landed** the registry recheck and the pin/capability verdicts (E6–E10). **Leg 2 (P2–P6) landed** the adoption itself: the RED-first seam cases (P2/`c7979d8e6`), the `rerankProfile` slot + `getRerankProfiles()` + the NaN rerank profile (P3/`43cd6f50d`), the quiet-pin verdict stated with its reason (P4, no code — E8), both READMEs (P5/`2a5066d01`), and #953's real body (P6). All six obligation rows are `verified`.

**No phase remains.** What is left is the lane's close-out: the whole-unit coherence review (leg 3 — this leg's own work needs a fresh context), then the receipt and `/audit-pr`. AC-S5's checks hold: `pre-spec.md` is in the folder and `## Triaged steps` carries the runner's block.

**Leg 3 reviewed the whole unit — attempt 1 of 3, APPROVE, no blockers** — bound to `6b279f5b5`; it re-executed every AC check in a fresh context instead of trusting the baton. **Leg 4 closed the ladder:** the release intent (`.changeset/941-nan-media-api-adoption.md`, both pi packages at `minor` — the gate's `version-parity-content` refusal), the units projection row, the corpus carrier's compaction (P7/D3/E18 — a repo-wide push blocker the sweep's budget breach had made), the **gate receipt `local-gate: PASS — 22 step(s) in 679s`** (E19), the branch pushed and the PR opened.

The unit's own remaining step is the delivery gate: `/audit-pr` on the opened PR with leg 3's review as precedent. AC-S5's checks hold: `pre-spec.md` is in the folder and `## Triaged steps` carries the runner's block.

## References

- Issue [#941](https://github.com/gtrabanco/agentic-workflow/issues/941) — the request
- Upstream [pi-nan-provider#107](https://github.com/gtrabanco/pi-nan-provider/issues/107) — the typed API (CLOSED; shipped 1.10.x, verified from the tarball)
- [#911](https://github.com/gtrabanco/agentic-workflow/issues/911) — the rerank consumer (owns the crate-side seam)
- [#953](https://github.com/gtrabanco/agentic-workflow/issues/953) — the promoted embedder-injection seam feature (this unit's D1 redirect, owner option (b)); blocked-by #941
- Feature [388](docs/features/388-extract-nan-vendor-coupling/SPEC.md) — the vendor-neutrality extraction the refused swap would have crossed
- Fix [875](docs/fix/875-pi-nan-provider-pin-drift/SPEC.md) — the `fix(deps)` pin precedent S1 cites
- Pre-spec: [pre-spec.md](./pre-spec.md) (2026-12-13)
