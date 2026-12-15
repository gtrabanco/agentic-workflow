---
# type: feature
# scope: medium
ac-hash: e28cc678a3d6cec14ed0385e85dde3e85b7f7cc72472a62857af727cbd2fae9d
roadmap_summary: Issue [#953](https://github.com/gtrabanco/agentic-workflow/issues/953) (M) — the crate-side embedder-injection seam from #941's D1 redirect: the doc-index write path's transport becomes an explicit, validated hole in `packages/agentic-workflow/src/doc/embeddings.mjs` (the generic OpenAI-compatible client stays the default and every existing suite passes byte-identically), the NaN preset supplies the `nanEmbedRaw`-backed transport through it, batch/pacing/backoff/store stay in the crate, and the vendor-neutral gate plus the machine-readable error contract (`status`/`retryAfter`/`fetchTimeoutMs`) hold unchanged.
---

# 953 — preset-doc-index-embedder-seam

> One-line: a crate-side embedder-injection seam — the doc-index write path's
> transport becomes an explicit, validated hole with the shipped generic
> OpenAI-compatible client as its unchanged default, and the NaN preset supplies
> the `nanEmbedRaw`-backed transport through it; batch/pacing/backoff/store stay
> in the crate, the vendor-neutral gate stays green, and the machine-readable
> error contract (`status`/`retryAfter`/`fetchTimeoutMs`) survives the seam.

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

Issue [#953](https://github.com/gtrabanco/agentic-workflow/issues/953) (M,
triaged postpone 2026-12-14) — promoted from #941's D1 redirect. Blocked-by
#941 — **CLOSED** (PR #956 MERGED, 2026-12-13); the donor surface is shipped.
Soft order: #911 (the read-funnel seam) — still OPEN; its shape is a design
input this contract stays compatible with, never a merge blocker.

## Specs

Requirements quoted verbatim from the issue's own words.

**S1 — The crate-side embedder-injection seam.**
> "A **crate-side embedder-injection seam** — an explicit, documented hole in
> `packages/agentic-workflow/src/doc/embeddings.mjs` where the transport is
> supplied, with the shipped generic OpenAI-compatible client as its default so
> no existing behaviour moves."

**S2 — The preset side that fills it.**
> "The **preset side** that fills it: `@gtrabanco/pi-nan-agentic-workflow`
> supplying the `nanEmbedRaw`-backed transport through that seam, keeping
> batch/pacing/backoff/store in the crate (where they already are)."

**S3 — The vendor-neutral gate stays green.**
> "The vendor-neutral gate stays green: the crate names no vendor, and the
> preset owns every NaN-shaped detail."

**S4 — No TS-source-only dependency in the crate.**
> "**No TS-source-only dependency in the crate.** The provider ships TS source
> and no `dist`; the crate is pure JS with no build. Any adoption must keep
> that."

**S5 — No loss of the machine-readable error contract.**
> "**No loss of the machine-readable error contract.** `status`, `retryAfter`
> and `fetchTimeoutMs` drive the crate's retry ladder and rejection containment
> (fix #540, #718). `nanRequest` throws plain `Error`s, so the seam's contract
> is part of the design, not an afterthought."

## Impact

- **What consumes this unit's deliverables:** the doc-index embed pass
  (`sync`/`rebuild` through `runDocOp`) gains its transport through the seam;
  the NaN preset's `extension.ts` gains the donation; the existing provider
  resolution chain (`resolveEmbedConfig` → `pacedProvider`) stays as the
  default producer of that transport.
- **What this unit consumes:** #941's shipped donor surface (the
  provider-preset seam — `ProviderPreset.rerankProfile` pattern); the preset's
  existing registration flow (INV-014); #911's funnel-seam shape as a
  compatibility input (soft order).
- **What stops being true:** nothing observable by default — the shipped
  generic client stays the default transport, so every existing envelope,
  fixture and suite is byte-identical in its absence (the seam's absence is
  unobservable). The old claim "the write path's transport is constructed only
  inside `pacedProvider` and cannot be replaced" is retired by this unit.
- **What must be asked before touching something live on the other side:**
  nothing — no live surface on the other side; the seam is additive and
  opt-in-by-construction.

## Surfaces

- packages/agentic-workflow
- packages/pi-nan-agentic-workflow
- packages/pi-agentic-workflow
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `packages/agentic-workflow` — the embed pass | the transport hole: a named, validated seam whose default resolves exactly today's `pacedProvider` behaviour | planned (P1–P2) |
| `@gtrabanco/pi-nan-agentic-workflow` — the NaN preset | the donation: a `nanEmbedRaw`-backed transport supplied through the seam at registration | planned (P3) |
| `packages/pi-agentic-workflow` — the extension host | the path the preset's donation reaches the runner child through (the design step decides the channel: config-named, export-named, or both) | planned (P2–P3) |
| `docs/workflow/` + package READMEs | the seam's documentation (the "explicit, documented hole") | planned (P4) |

## Non-functional requirements

The charter's standing-requirements slot is **absent** (INV-019 in #941's
sources; re-verified 2026-12-14) — the section degrades to the recorded
`manual:` obligation below, and each row answers from the request alone or `n/a`.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| (manual: the charter names no standing list) | — | recorded |
| error states | the embed pass and the seam's contract surface | covered — S5's machine-readable contract is the requirement itself; validated at the seam, not trusted |
| observability | the embed pass's envelope | covered — rejections and degradations keep their declared shape (`embeddings-request-rejected`, `unavailable-embeddings-*`); nothing new is invented |
| security-by-default | the crate | covered — no vendor name, no new credential surface (the key variable the preset already owns stays the only one) |
| a11y / i18n-and-copy | — | n/a — no user-facing UI surface; committed artifacts are English-only (IR9) |

## Retirements

Strictly additive: the unit adds a seam and a donation, and retires one
narrative — the claim that the write path's transport cannot be replaced
without editing the crate. `runner residual-classify --inventory --base <rev>`
at plan time is the computed inventory receipt. Nothing can be *removed*: the
shipped generic client is the seam's default and stays.

## Non-goals

- **No vendor literal in the crate.** `vendor-neutral.test.mjs` keeps failing
  any `nan` spelling that creeps in (S3).
- **No TS-source-only dependency in the crate.** The crate stays pure JS with
  no build (S4).
- **No loss of the machine-readable error contract** (S5) — the seam's
  contract is validated, not trusted.
- **No read-path (query funnel) change.** The query side's provider
  resolution (`realProviderOrNull`, `query.mjs:378-385`) is #911's surface;
  this unit touches the write path only.
- **No change to batch/pacing/backoff/store** — they stay in the crate where
  they already are (S2's own words).
- **No provider package change** (`@gtrabanco/pi-nan-provider`) — its surface
  is consumed as published at the unit's cut pin (1.10.1 at the cut; the pin
  later moved to 1.10.2 through fix/989-pin-drift-alerts).

> **Errata (2026-12-15, fix/no-issue-989-verify-advisories).** The pin the
> receipts below quote (O9, E17, E22, E25, E27) is the **cut pin, 1.10.1** —
> each names what was true when this unit closed. The intentional pin moved to
> 1.10.2 in fix/989-pin-drift-alerts with its own receipts (E-line and the
> `pin 1.10.2` generator verdict there); an edit of these frozen values would
> falsify dated evidence, so per `IR11` the errata line, not a re-cut, is the
> currency repair.

## Risk tier

- **Tier** — `standard` · **Task Size** — `{understood: true, contained_risk:
  "contained", resumable_from_diff: true, ceremony: "unit-doc", verification:
  "gates"}`
- **Named high-risk item** — none — not a high-tier unit
- Verdict: `runner ceremony tier classify` (2026-12-14, fail-closed empty-change
  before paths existed): `standard`, no signals, `reason_kind:
  empty-change`. Re-run at the first implement phase with `--paths`.

## Acceptance criteria

Induced from the operator scenario (the actor: an operator whose project has
the NaN preset installed; the observation: the embed pass runs over the
donated transport with the vendor gate green). Each cites what induced it.

- **AC1 — Absence is unobservable.** With no transport injected (the env var
  unset), every envelope, fixture and suite output is byte-identical to
today's: the three existing embeddings suites pass unchanged and the default
  resolution is exactly `pacedProvider`'s product. (Induced from S1's own
  words — "no existing behaviour moves"; scenario: the operator who never
  opts in.)
- **AC2 — Injection works end-to-end.** With
  `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT` pointing at the preset's
  compiled transport module, the crate's seam loads it, validates it against
  the contract, and the write path embeds through it — batch/pacing/backoff/store
  behaviour unchanged. (Induced from S2; scenario: the operator with the
  preset installed.)
- **AC3 — The error contract survives.** An injected transport's non-ok
  response produces the machine-readable error the ladder branches on
  (`status`, `retryAfter` when named, bounded body excerpt), so the
  retry/rejection behaviour (retryable 5xx/429/timeout retried; non-rate-limit
  4xx ends that batch, chunks stay pending, the pass reports them) is
  identical whether the transport was injected or built-in. (Induced from S5;
  scenario: the operator whose provider refuses a request.)
- **AC4 — Vendor neutrality holds.** After the change,
  `rg -in '\bnan\b' packages/agentic-workflow/src/` adds no hit beyond the
  pre-existing `NaN` literals, and
  `bun test packages/pi-agentic-workflow/test/vendor-neutral.test.mjs` exits 0.
  (Induced from S3; scenario: the maintainer of the vendor-neutral gate.)
- **AC5 — The crate stays dependency-clean.**
  `rg -n "pi-nan-provider" packages/agentic-workflow/package.json` → no match;
  the crate's dependency set is unchanged and it stays pure JS with no build
  step. (Induced from S4.)
- **AC6 — Timeout bounded through the seam.** The injected transport's
  requests are bounded by the crate's resolved `fetchTimeoutMs` pacing value —
  a stalled socket aborts instead of holding the pass open. (Induced from S5
  and #718 S3's standing contract; scenario: the operator whose provider
  hangs.)

## Future

none — nothing was deferred by the requester; #911's read-funnel seam is its
own tracked issue, not a deferred row of this unit.

## Future cost

- Every future transport a preset donates must satisfy the seam's validated
  contract (the machine-readable error shape) — binds preset authors and the
  crate's seam maintainer.
- The vendor-neutral gate's sweep scope grows to include the seam's default
  resolution path — binds whoever extends the crate's doc surface next.

## Applicable tests

`doc.embeddings.test.mjs`, `doc.embed-lease.test.mjs`,
`doc.embed-rejection.test.mjs` (crate — must pass unchanged), the new crate
seam suite, the new preset donation suite, `vendor-neutral.test.mjs`,
`packages/pi-nan-agentic-workflow/test/embed-profile.test.mjs`,
`registration.test.mjs`, `embed-default-on.test.mjs` (preset — regression
surface), plus `bunx tsc` in both TS packages.

## Known pre-existing issues

- The telemetry findings F1–F5 in the sensor output (reopened provenance rows
  on unit 20's carrier) — **does-not-affect** this unit (a different unit's
  fold marker; not this branch's surface).
- The memory layer is degraded this session (`session-ambiguity`) —
  **does-not-affect** the unit; recorded in Evidence.

## Tasks

- P1 — Settle the seam's contract in the unit's `sources.md` and
  `decisions.md` before any code: the injected transport's shape, the
  machine-readable error contract (validated, not trusted), and the resolution
  order (injected > configured generic client > keyword-only) (validator:
  `rg -c "D[0-9]" docs/features/953-preset-doc-index-embedder-seam/decisions.md` exits 0 with the contract rows present)
  (Implements: S1, S5)
  - Relevant files: docs/features/953-preset-doc-index-embedder-seam/
- P2 — Implement the crate-side seam in `embeddings.mjs` (the red-first suite
  lands first as its own commit): the hole where the transport is supplied, the
  contract validation, the unchanged default, and the write-path wiring through
  `retrieval.mjs`'s `embedPass`; every existing suite passes byte-identically
  (validator: `bun test packages/agentic-workflow/test/doc.embeddings.test.mjs
  packages/agentic-workflow/test/doc.embed-lease.test.mjs
  packages/agentic-workflow/test/doc.embed-rejection.test.mjs` exits 0, plus
  the new seam suite)
  (Implements: S1, S4, S5)
  - Relevant files: packages/agentic-workflow/src/doc/embeddings.mjs,
    packages/agentic-workflow/src/doc/retrieval.mjs,
    packages/agentic-workflow/test/doc.embeddings.test.mjs
- P3 — Implement the preset side: the `nanEmbedRaw`-backed transport in
  `@gtrabanco/pi-nan-agentic-workflow` satisfying the crate's validated
  contract (the `fetchImpl` that throws the machine-readable shape for non-ok
  responses, the timeout passed through), supplied through the seam's declared
  channel; the vendor-neutral gate stays green (validator:
  `bun test packages/pi-nan-agentic-workflow/test/` exits 0 and
  `bun test packages/pi-agentic-workflow/test/vendor-neutral.test.mjs` exits 0)
  (Implements: S2, S3, S4, S5)
  - Relevant files: packages/pi-nan-agentic-workflow/src/,
    packages/pi-nan-agentic-workflow/test/,
    packages/pi-agentic-workflow/test/vendor-neutral.test.mjs
- P4 — Document the seam: the "explicit, documented hole" prose in the
  crate's README doc surface and the preset README's donation section (the
  crate-side doc names the hole and its contract; the preset README names the
  donation and its env var) (validator: `bun scripts/local-gate.mjs --jobs 4 --steps docs-language,doc-currency` exits 0)
  (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow/README.md,
    packages/pi-nan-agentic-workflow/README.md
- P5 — Verification: the whole gate green on the branch (`bun
  scripts/local-gate.mjs --jobs 4` PASS), every named suite green, the
  vendor-neutral gate green, `bunx tsc` clean in both TS packages (validator:
  `bun scripts/local-gate.mjs --jobs 4` exits 0)
  (Implements: S1, S2, S3, S4, S5)

### Obligations

M scope — the ledger lives in this unit folder's
[`planning-obligations.md`](planning-obligations.md) (10 rows, O1–O10, all
`planned` at cut time); this section names it and stays empty here.

### Planning evidence

M scope — the ledger lives in this unit folder's
[`planning-evidence.md`](planning-evidence.md) (13 rows, PE1–PE13); this
section names it and stays empty here.

## Triaged steps

```text
TRIAGE — 953-preset-doc-index-embedder-seam (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: release: small scope
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .agentic-workflow/relays/953-preset-doc-index-embedder-seam
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/953-preset-doc-index-embedder-seam/ (charter → docs/features/953-preset-doc-index-embedder-seam/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 953-preset-doc-index-embedder-seam P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/953-preset-doc-index-embedder-seam/status.md then dispatch_relay(packet: ".agentic-workflow/relays/953-preset-doc-index-embedder-seam", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review
```

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|
| F1 | `packages/agentic-workflow/src/doc/embeddings.mjs:254` (`probeTransportContract`) | correctness / cost | medium | the seam's contract probe calls `transport.embed([])` — a real, billed HTTP request through the donated transport on every seam resolution (`runDocOp`), while `packages/agentic-workflow/README.md:557-559` tells the operator a refusal happens "before the pass spends anything". Measured: a donated transport's `embed([])` reaches the wire and returns vectors (`1 wire call`), and a repo-backed `sync` with the env var set fired `2` `embed()` calls (1 probe + 1 batch) where the batch alone is the work. The probe's cost contradicts the prose that justifies it. | fix-now | folded — the probe is removed (`43924882b`); resolution validates the shape only and bills nothing; the README/decisions prose corrected (`7f4f863cc`); pinned by the seam suite's no-bill case (`1523e7bad`) |
| F2 | `packages/agentic-workflow/src/doc/embeddings.mjs:252-266` | correctness | medium | the probe treats a status-less failure as a contract violation and refuses the transport, so a **transient** network failure at seam resolution (`TypeError: fetch failed`, DNS blip, connection reset) kills the whole run with a `TRANSPORT_ENV: … threw a failure carrying no numeric status (got undefined)` refusal — where the pass's own retry ladder would have retried the identical failure and degraded to keyword-only (`unavailable-embeddings-provider-down`). Measured: `resolveTransport` with a transport whose `embed` throws `TypeError` refuses. The probe cannot distinguish "this transport does not speak the contract" from "the provider is unreachable right now". | fix-now | folded — same root as F1: with no probe the error contract is read at the point of failure, so a status-less failure degrades the pass exactly like the built-in client's; pinned by the seam suite's transient case (`1523e7bad`) |

## Log

- **L1** — 2026-12-14, the request, verbatim:
  ```
  **Promoted from #941's D1 redirect (owner, 2026-12-13).** The owner asked
  whether the doc-index embedding write path can be swapped to
  `@gtrabanco/pi-nan-provider`'s typed API *in the preset package* rather than
  in `@gtrabanco/agentic-workflow`. Unit #941 answered what is reachable today;
  this issue is the half that is not.
  ```
- **E1** — 2026-12-14, `runner setup-env --check` (after provisioning) · exit 0
  · `VERDICT: PASS` — 13 checks ok.
- **E2** — 2026-12-14, `runner memory probe` · exit 0 · `MEMORY PROBE —
  degraded` (session-ambiguity failed; recorded, keep working).
- **E3** — 2026-12-14, `runner ceremony tier classify` · exit 0 · `standard` /
  `empty-change` (fail-closed upward, no paths named yet).
- **E4** — 2026-12-14, `runner unit-route 953` · exit 0 · `route:
  plan-from-issue`, `next: /unit-lane --from-issue 953`, read-set
  `docs/ROADMAP.md`, fingerprint `2ebb0d08…`.
- **E5** — 2026-12-14, `gh issue view 941` · exit 0 · `CLOSED`; `gh pr view
  956` · exit 0 · `MERGED` — the blocked-by dependency is met.
- **E6** — 2026-12-14, `gh issue view 911` · exit 0 · `OPEN` — the soft-order
  relation is unmet; recorded as a design input, not a blocker.
- **E7** — 2026-12-14, `runner unit-doc 953-preset-doc-index-embedder-seam validate`
  · exit 0 · `{"ok": true, "violations": []}`.
- **E8** — 2026-12-14, `runner unit-route --triage 953-preset-doc-index-embedder-seam`
  · exit 0 · Steps: research, design, plan, implement, tests, evidence, review,
  docs · Fused: design + plan · relay: bootstrap-needed (legs 6 = 5 phases + 1
  coherence review) — pasted verbatim above.
- **P1** — 2026-12-14 02:50, pre-spec + unit doc created from the issue;
  ledgers cut (10 obligations, 13 evidence rows); triage pasted verbatim ·
  commit (this one).
- **E9** — the relay leg 1 (2026-12-14), P1 settled: the seam's contract is
  the frozen `decisions.md` D1–D7 (channel = env-named module, contract =
  factory producing `{model, embed}` with the error shape probed at
  construction, seam = `resolveTransport`). `rg -c "D[0-9]"
  docs/features/953-preset-doc-index-embedder-seam/decisions.md` → 8 rows.
- **E10** — P2 red commit `d37b9544a`,
  `bun test packages/agentic-workflow/test/doc.embed-seam.test.mjs` · exit 1 ·
  `SyntaxError: Export named 'resolveTransport' not found in module …
  embeddings.mjs` (1 fail, 1 error) — the suite fails on the missing hole.
- **E11** — P2 green commit `866da833b`,
  `bun test doc.embed-seam.test.mjs doc.embeddings.test.mjs
  doc.embed-lease.test.mjs doc.embed-rejection.test.mjs
  runner.exports.test.mjs` (cwd `packages/agentic-workflow`) · exit 0 ·
  `75 pass / 0 fail` — O1, O2, O6 and O7's contract cases green, the three
  pre-existing embeddings suites unchanged and green.
- **E12** — O5 receipts: `rg -n "pi-nan-provider"
  packages/agentic-workflow/package.json` → no match (exit 1); the crate's
  dependency set is unchanged and it stays pure JS with no build.
- **E13** — AC4 receipt: `rg -in '\bnan\b' packages/agentic-workflow/src/`
  filtered to non-`NaN` spellings → no hit, so the seam adds no vendor
  literal. `bun test packages/agentic-workflow/test/doc.query.test.mjs
  doc.sync.test.mjs doc.docops.test.mjs` · exit 0 · `70 pass / 0 fail`.
- **E14** — `bun test packages/agentic-workflow/test/runner.exports.test.mjs`
  · exit 0 · `8 pass / 0 fail` — the `embeddings.d.mts` twin projects the
  three new exports (`TRANSPORT_ENV`, `EmbedTransport`, `resolveTransport`)
  and EXP-4 reports no drift.
- **E15** — O5's whole-suite receipt:
  `bun ../../scripts/run-root-suite.mjs --dir packages/agentic-workflow/test
  --cwd packages/agentic-workflow --test-timeout 30` (cwd
  `packages/agentic-workflow`) · exit 0 · 109 PASS, 0 FAIL.

- **E16** — P3 red commit `217285cc0`,
  `bun test packages/pi-nan-agentic-workflow/test/embed-transport.test.mjs` ·
  exit 1 · `Cannot find module '../dist/embed-transport.js'` (0 pass, 1 fail,
  1 error) — the donation suite fails on the missing preset-side transport.
- **E17** — P3 green,
  `bun test packages/pi-nan-agentic-workflow/test/embed-transport.test.mjs` ·
  exit 0 · `12 pass / 0 fail` — O3 (the factory answers `{model, embed}`, the
  batch goes through `nanEmbedRaw`), O10 (the machine-readable error shape for
  a non-ok response: `status`, `retryAfter`, bounded body; a status-less
  failure keeps no invented status), AC6 (an injected `fetchTimeoutMs` bounds
  the transport's own request), the extension's donation (sets the env var to
  its compiled dist path; never overwrites an operator's own value), O9 (the
  provider pin stays 1.10.1).
- **E18** — O3's whole-suite receipt:
  `bun test packages/pi-nan-agentic-workflow/test/` · exit 0 · `137 pass / 0
  fail` across 11 files.
- **E19** — O4 receipt: `bun test
  packages/pi-agentic-workflow/test/vendor-neutral.test.mjs` · exit 0 · `3
  pass / 0 fail`; `rg -in '\bnan\b' packages/agentic-workflow/src/` filtered to
  non-`NaN` spellings → no hit.
- **E20** — AC2 end-to-end: `resolveTransport({embedCfg, env: {
  AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT: <dist/embed-transport.js>},
  pacing})` · ACCEPTED `qwen3-embedding`; then `embedPendingChunks` over a
  loopback embeddings server · exit 0 · `embedded: 1, calls: 1, rejected: 0` —
  the crate's seam loads, validates and embeds through the donated transport.
- **E21** — AC1 receipt: `bun test doc.embed-seam.test.mjs
  doc.embeddings.test.mjs doc.embed-lease.test.mjs
  doc.embed-rejection.test.mjs` (cwd `packages/agentic-workflow`) · exit 0 ·
  `67 pass / 0 fail` — the default resolution is unchanged; the three
  pre-existing embeddings suites still pass unchanged.
- **E22** — `bun scripts/derive-model-facts.mjs --check` (cwd
  `packages/pi-nan-agentic-workflow`) · exit 0 · the generated facts still
  match `@gtrabanco/pi-nan-provider@1.10.1`; `tsc` exit 0 in
  `packages/pi-nan-agentic-workflow` with the provider declaration shim
  (`src/pi-nan-provider.d.ts`) and the tsconfig `paths` entry that keeps the
  provider's own TS sources out of this package's typecheck.

- **E23** — P4 validators: `bun test scripts/doc-discipline.test.mjs` · exit 0
  · `21 pass / 0 fail`; `bun test scripts/ceremony-docs.test.mjs` · exit 0 ·
  `15 pass / 0 fail`; `bun test
  packages/pi-nan-agentic-workflow/test/docs-parity.test.mjs
  catalog-parity.test.mjs` · exit 0 · `19 pass / 0 fail`; `bun test
  packages/pi-agentic-workflow/test/vendor-neutral.test.mjs` · exit 0 · `3
  pass / 0 fail`; `bun packages/agentic-workflow/bin/agentic-workflow.mjs
  docs-generate --check` → PASS (the roadmap summary cell + the units
  projection row synced by the emitter).
- **E24** — P5: `bun scripts/local-gate.mjs --jobs 4` · exit 0 ·
  `local-gate: PASS — 22 step(s) in 1063s` — the whole gate, the vendor-neutral
  gate and both TS packages' `tsc` (`packages/pi-nan-agentic-workflow` exit 0,
  `packages/pi-agentic-workflow` exit 0) green on the branch head.
- **E25** — O8 receipt: `git diff main...HEAD --
  packages/agentic-workflow/src/doc/query.mjs` → 0 lines (empty — the read
  path is untouched). O9 receipt: `rg -n "\"@gtrabanco/pi-nan-provider\""
  packages/pi-nan-agentic-workflow/package.json` → `"@gtrabanco/pi-nan-provider":
  "1.10.1"`.
- **E26** — release intent: `bun scripts/version-parity-gate.mjs --content` ·
  exit 0 · `VERDICT: PASS` (the changeset
  `.changeset/953-preset-doc-index-embedder-seam.md` declares both touched
  packages: `@gtrabanco/agentic-workflow` and
  `@gtrabanco/pi-nan-agentic-workflow`).
- **E27** — coherence review attempt 1 (relay leg 3), 2026-12-15, whole relay
  result re-checked at branch head `9d37f44e1`: AC receipts independently
  reproduced (`bun test` crate embeddings 67/0, preset 137/0, vendor-neutral
  3/0; `tsc --noEmit` exit 0 in `packages/pi-nan-agentic-workflow`; `git diff
  c7b348973..HEAD -- packages/agentic-workflow/src/doc/query.mjs` 0 lines; the
  provider pin 1.10.1). Two `fix-now` findings (F1, F2) recorded against the
  seam's contract probe: the probe bills a real `embed([])` request per seam
  resolution (F1 — contradicts `packages/agentic-workflow/README.md`'s "before
  the pass spends anything") and refuses a transport on a status-less
  *transient* failure (F2 — measured: `TypeError: fetch failed` refuses where
  the ladder would retry and degrade). Review attempt 1 of at most 3;
  corrections land in a fresh leg, then a post-correction review.
- **E28** — correction leg (relay leg 4), 2026-12-15, F1/F2 corrected at
  `43924882b` (probe removed; shape validated at resolution; the error contract
  read at failure) + `7f4f863cc` (README and `decisions.md` D2 prose). Red
  `1523e7bad`: `bun test test/doc.embed-seam.test.mjs` (cwd
  `packages/agentic-workflow`) · exit 1 · 2 fail (no-bill `actual: 1, expected:
  0`; transient refusal) · green `43924882b` · exit 0 · 17 pass / 0 fail.
  Whole crate suite `bun scripts/run-root-suite.mjs --dir
  packages/agentic-workflow/test --cwd packages/agentic-workflow
  --test-timeout 60` · exit 0 · 109/109 PASS; preset `bun test test/` · exit 0
  · 137/0; `bunx tsc --noEmit` · exit 0; `bun test
  packages/pi-agentic-workflow/test/vendor-neutral.test.mjs` · exit 0 · 3/0.
  `bun scripts/red-first.mjs` · exit 0 · `red-first: 0 finding(s)` · verdict
  PASS.
- **E29** — the coherence review at `8d04f2a20` had persisted F1/F2 without a
  corpus delta, which reds the root suite's `findings-corpus` pin
  (`CORPUS DELTA REJECTION` on all 7 commits from `8d04f2a20` on). Delta
  `.agentic-workflow/corpus-deltas/deltas/20261215-953-preset-doc-index-embedder-seam-persist-1.json`
  declared at `5d282bb1b` (findings +2, reviewMarks 0, both row digests);
  `bun scripts/corpus-delta-check.mjs` · exit 0 · verdict PASS; `bun test
  scripts/findings-corpus.test.mjs` · exit 0 · 18/0. Whole gate `bun
  scripts/local-gate.mjs --jobs 2` · exit 0 · `local-gate: PASS — 22 step(s)
  in 1268s` (the `--jobs 4` run hit the 120 s suite bound on three unrelated
  suites — `flow`, `journal.write`, `runner.ceremony-p1p2` — from worker
  contention; each passes alone under node and under bun, verified).
- **E30** — coherence review attempt 2 (relay leg 5), 2026-12-15, whole relay
  result re-checked at branch head `89dc2eaa1`: the two folded findings
  independently reproduced — F1's no-bill through the real write path
  (`runDocOp sync` with the env var set, a counting donated transport: `1`
  `embed` call, `embedded: 1`, where attempt 1 measured `2`), F2's degrade
  (`TypeError: fetch failed` at the first request → `ok: true`, degradations
  `["unavailable-embeddings-provider-down"]`, never a seam refusal). AC1–AC6
  re-reproduced: crate embeddings 68/0, seam suite 17/0, preset 137/0,
  vendor-neutral 3/0, `tsc --noEmit` exit 0, AC4 grep no hit, AC5 no
  `pi-nan-provider` in `packages/agentic-workflow/package.json`, AC6 stall
  abort bounded; O8 `git diff c7b348973..HEAD -- query.mjs` 0 lines, O9 pin
  `1.10.1`; `red-first` PASS, `corpus-delta-check` PASS (1215/231),
  `unit-doc validate` ok. Three stale prose sites still described the removed
  probe — the shipped public type declaration's `resolveTransport` doc
  (`embeddings.d.mts`), the seam suite's header comment, and the changeset's
  "numeric `status` on its failures" phrase — corrected; a comment-only test
  edit, `red-first` still PASS (0 case lines added). Whole gate `bun
  scripts/local-gate.mjs --jobs 2` · exit 0 · PASS 22 step(s) in 1029 s. No
  blocker: review attempt 2 of at most 3 approves the corrected result.

## Next

The relay result is complete: coherence review attempt 1 (relay leg 3) raised
F1 and F2 against the seam's contract probe, both folded in `43924882b` /
`7f4f863cc` with the red suite `1523e7bad` (E28), the review's corpus delta
declared (`5d282bb1b`, E29), and the post-correction review attempt 2
(E30) approves the corrected result with no blocker. AC1–AC6 hold at the
branch head, O1–O10 are closed, and the whole gate is green.

Release: PR [#970](https://github.com/gtrabanco/agentic-workflow/pull/970)
opened and the roadmap row settled to it. The lane's receipt stage follows:
`runner gate-receipt run` binds this head, then `runner review-receipt verify
--pr 970` decides the closing block.

## References

- Closes #953
- PR: https://github.com/gtrabanco/agentic-workflow/pull/970
- Branch: feat/953-embedder-injection-seam
- Commit: 52bcca34d
- Issue [#953](https://github.com/gtrabanco/agentic-workflow/issues/953) — the
  request (Closes #953 at merge).
- Pre-spec: `docs/pre-spec/2026-12-14-953-embedder-injection-seam.md`.
- #941's unit folder: `docs/features/941-nan-media-api-adoption/` — D1 (the
  redirect), `sources.md` (INV-003/004/008/009/010/011/012/013/014), PR #956
  (the donor surface, MERGED).
- #911 — the read-funnel seam (soft order; its shape is a design input).
- fix #540, #718 — the machine-readable error contract's owners.
- Feature 388 — the vendor-neutral invariant and its gate.

## Log (continued)

- **D1** — 2026-12-14, the fused design+plan pass: decisions D1–D7 cut in
  `decisions.md` (channel = env-named transport module; contract = factory
  producing `{model, embed}`; seam = `resolveTransport` in `embeddings.mjs`;
  preset donation = compiled dist module wrapping `nanEmbedRaw`; vendor
  neutrality named per D5). AC section frozen with
  `ac-hash: e28cc678…`. Phase-lint PASS (5/5 phases). Snapshots: spec
  `f5f5355e…`, plan `1ed0b17f…`.

- **P2 (relay leg 1)** — 2026-12-14, phase P2 landed: the seam
  (`resolveTransport`, `TRANSPORT_ENV`) in `embeddings.mjs` with its red-first
  suite (`doc.embed-seam.test.mjs`, 16 cases), wired through `retrieval.mjs`'s
  `embedPass` (the transport resolves once before the scan, so a seam refusal
  fails the run rather than reading as keyword-only), and the `embeddings.d.mts`
  twin. Red `d37b9544a` → green `866da833b`. O1, O2, O5, O6, O7 met (E10–E15).
  P1's validator (D rows in `decisions.md`) was already satisfied by the
  frozen plan.
- **P2** — 2026-12-14 03:05, relay leg 1 dispatched (session 01a274ef-0562-76f8,
  model nan/deepseek-v4-flash per the tier routing) — phase P1 is the leg's
  work; the packet went `Draft — awaiting approval` → `Active` on the owner's
  relay answer before dispatch.
