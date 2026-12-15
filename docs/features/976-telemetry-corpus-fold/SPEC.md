---
type: feature
scope: medium
ac-hash: f836c93ba313997540b06029deadcc997fb95fb86a7cf00552853dcdb7572f44
roadmap_summary: the telemetry corpus family folds into one shared design pass with three slices — telemetry-sample@3 per-phase attribution, usage-corpus backfill through the #624 merge, and the elapsed-time rollup carrier + retention decision
---

# 976 — telemetry-corpus-fold

> One-line: the telemetry corpus family (#946/#948/#949) folds into one shared design pass with three slices landing in order — per-phase attribution, usage-corpus backfill, the elapsed-time rollup carrier.

<!-- The fenced block below is the document provenance stamp. Its optional line
     after `grammars:` is the thinking-provenance placeholder: the lane replaces
     it with the host's own stamp when the unit doc is drafted (omit any key the
     host did not report — an absent key degrades like an unset frontmatter
     key). The field set and its shape are owned by
     `packages/agentic-workflow-schema/src/doc-provenance.ts` (`doc-provenance@1`);
     cite that owner, never restate the shape here. -->

```text
doc-provenance@1
written_by: agentic-workflow@5.0.2
schema: @gtrabanco/agentic-workflow-schema@5.0.2
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"GLM","version":"5.3 Flash"},"reasoning_effort":"high"}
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

## Specs

One requirement per slice clause, cut from the fold's landing order and quoting
each slice issue's own in-scope statement verbatim (the umbrella #976 names the
order and the shared pass; the slices name the work).

**S1 — Per-phase attribution (slice 1, #946).**
> The accumulator's emission boundary gains a phase transition: a settled run that ends in a different phase than the last written row emits its own row (the session's `source` identity carries the phase discriminator).

**S2 — `telemetry-sample@3` additive widening (slice 1, #946).**
> The `telemetry-sample` vocabulary widens in place (`telemetry-sample@3`), additive at the row level — every earlier ledger grammar stays a prefix.

**S3 — Per-phase query answers (slice 1, #946).**
> `telemetry query`/`export` answer per-phase rows without schema change (the filters already name `phase`).

**S4 — Declared-column rule keeps holding (slice 1, #946).**
> The `tier-cost@3` grammar's declared-column rule keeps refusing a sample that cannot fill every published column: a per-phase row fills the same columns with its own phase's values.

**S5 — Per-cell transcript honesty (slice 2, #948).**
> The design pass answers the evidence question per cell: `subcommands` and `skills` from the transcript's command records; `tools`/`mcps` from the tool-event names if the transcript preserves them (the `mcp__<server>__<tool>` parse rides the same rule).

**S6 — Backfill through the #624 merge (slice 2, #948).**
> The backfill lands through the #624 merge (dedup by session id), same as the reconstruction: a second run adds nothing, and a live row the session already wrote is never overwritten.

**S7 — Absence stays absence (slice 2, #948).**
> Absence stays absence: a cell the transcript cannot honestly yield stays `null` in the merged row.

**S8 — Rollup carrier + retention decided before first write (slice 3, #949).**
> The design pass decides the carrier (a derived projection under `docs/generated/`, a machine-ledger class, or a named view the query answers) and its retention policy before the first write lands.

**S9 — The aggregate names its derivation (slice 3, #949).**
> The aggregate names its derivation: the window (earliest start → latest end), the member count, and the sample set it was computed from — a consumer can re-derive and agree.

**S10 — Never a second truth (slice 3, #949).**
> The rollup never becomes a second truth: a sample change that moves the window re-derives the rollup on the next build (or the design chooses read-time-only and this unit shrinks to naming the aggregate).

**S11 — Red-first suites beside each change (the family's shared clause).**
> The suite set beside each change, red-first.

## Acceptance criteria

Induced from the four issues' own acceptance criteria (the request's cut, each command-verified):

- **AC1** — the shared design pass records its three decisions with receipts: D1 the per-phase row discriminator, D2 the backfill's write policy, D3 the rollup carrier + retention (`decisions.md`).
- **AC2** — a session that ran two unit-scoped commands in different phases emits two rows, each carrying its own phase's counts; a session that ran one emits exactly one row byte-identical in shape to today (accumulator suite, red-first — #946 AC1+AC2).
- **AC3** — `telemetry query --phase <p>` on a per-phase corpus answers only that phase's rows; a group's sum counts only what that phase's rows measured (query suite, red-first — #946 AC3).
- **AC4** — the backfill merges historical rows whose derivable cells carry values and whose non-derivable cells stay `null`; a second run is a no-op; a live session's row is never overwritten (reconstruction suite, red-first — #948 AC2+AC3, D2's idempotent fill).
- **AC5** — the named elapsed aggregate is answerable for a unit/PR group and agrees with the read-time derivation within the same corpus, carrying its provenance (window, member count, sample set); absent windows roll up as absent, never zero (query suite, red-first — #949 AC2, D3 read-time).
- **AC6** — `TELEMETRY_NULLABLE_FIELDS` and the config `disabledStats` vocabulary keep rejecting the three spine fields; no sample schema change from slice 3 (schema + grammar suites — #946 AC4, #949 AC3).
- **AC7** — all existing suites pass; `bun scripts/local-gate.mjs` exits 0 at close (all four issues' final AC).

## Impact

- **Consumes**: #855's merged `telemetry-sample@2` sample, the #624 reconstruction merge (dedup by session id), the accumulator's `lastWritten` guard, the `AG_WF_PHASE`/`PHASE_LABELS` phase vocabulary, #947's landed attribution rule (rows already carry units).
- **Produces for consumers**: per-phase rows a `telemetry query --phase` report reads; a backfilled usage corpus; the named elapsed aggregate (or the read-time shrink) a report cites; a re-pinned `docs/workflow/TIER_COST.md` (the repo's own ledger) whose grammar carries the per-phase contract.
- **Stops being true**: "one row per session" as the sink's identity contract; "a reconstructed row's corpus cells are null" as an invariant; "elapsed is read-time-only" as the sole answer to the rollup ask.
- **Ask-first surfaces**: the sink ledger's identity-key change touches existing `tier-cost@2` ledgers — the change is prefix-compatible by construction, but the repo's own `TIER_COST.md` re-pin must not be read as schema drift; the design pass records the ledger-identity decision before the emission code lands.

## Surfaces

- packages/pi-agentic-workflow
- packages/agentic-workflow-schema
- packages/agentic-workflow
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `telemetry query` / `telemetry export` consumers | the engine reads per-phase rows with no schema change (S3) — filters already name `phase`; sums count only the matched rows | landed (P3/P4 — verified, no engine change) |
| `docs/workflow/TIER_COST.md` readers (the repo's own tier-cost ledger) | the ledger block re-pinned for the per-phase row contract and, if the design moves the sink identity key, the identity rule | landed (P7 — re-pinned: per-phase row contract, corpus derivation + fill, rollup) |
| `docs/generated/telemetry` schema projection | regenerated by `bun scripts/telemetry-report.mjs --schema` if the sample contract version moves (S2) — never hand-edited | landed (P2 — `telemetry-sample@3`, `docs/telemetry/schema.json` regenerated) |
| reconstructed-row consumers (unit attribution reports) | backfilled corpus cells merge into reconstructed rows idempotently; live rows untouched (S6) | landed (P5/P6 — `fillJsonlCorpus`, live-row guard, `source_disagreements` receipt) |
| `.agentic-workflow/journal/` + `docs/LOGS.md` | session journal records the design pass and the phases (log-session contract) | landed (journal fragment `docs/LOGS.md`, 2026-12-14-976-telemetry-corpus-fold.md) |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| security-by-default | the backfill reads local session transcripts only; no transcript content leaves the machine; no token content is recorded in receipts beyond what attribution already records | covered — same posture as #947's reconstruct path |
| error states | a non-derivable corpus cell stays `null`; a refused per-phase split stays one row; the merge never crashes on a malformed transcript | covered — reconstruct module's existing refusal receipts extended |
| observability | the emission boundary, the backfill and the named aggregate all print their attribution receipts (stderr) with stdout as the machine receipt | covered — FEEDBACK.md contract |
| a11y, i18n-and-copy | n/a — no UI surface; committed artifacts English-only (IR9) | n/a |

## Retirements

Strictly additive at the row level: no surface, token or contract is removed. The one identity change (the sink dedup key, if the design moves it) supersedes the session-only key inside the same `ledger.mjs` writer — the old key is deleted in the same change that supersedes it (IR6), and `tier-cost@1`/`@2` ledgers keep appending because the writer reads the row's own source spelling, not a stored version. Planned added surfaces (functions in the telemetry modules, the aggregate name) get their inventory receipt from `runner residual-classify --inventory --base <rev>` at review time.

## Non-goals

- No Web UI over the data layer (#855's kept-deferred Future row; restated by all three slices).
- No git-history attribution registration (separate soft follow-up per #976).
- No historical backfill of per-phase rows from transcripts (per-phase backfill is outside all three slices; slice 2 owns corpus cells only).
- No live-session corpus semantics change (the accumulator's corpus observation is slice 2's unchanged input).
- No sample schema change from slice 3 (the rollup is an aggregate over rows, not a column).
- Findings discovered during implementation never expand scope.

## Risk tier

The unit's ceremony is proportional to risk, and the tier is **computed, never
chosen**: `runner ceremony tier classify` reads the change's paths and
contents and emits `passive | standard | high` (owner:
`skills/execute-phase/references/risk-tiers.md`, block `risk-tier-verdict@1`).
Copy the verdict below verbatim; a tier written from memory is not a tier.

- **`passive`** — documentation, images, comments, prose with no executable
  effect. This unit doc is **not created at all**: the readback lives in
  `docs/passive/<id>.md` (block `passive-record@1`: id, tier, paths, readback,
  gate), and the project's deterministic gate is the whole verification.
- **`standard`** — the ceremony this document describes.
- **`high`** — this document **plus** the named high-risk item from the
  verdict's `signals[]`, quoted in `## Impact`, plus the full review pass.

**Task Size = Understood + Contained risk + Resumable-from-diff.** File counts
never decide.

- **Tier** — `standard` · **Task Size** — `understood` (verdict recorded in `## Log` E2; computed 2026-12-14 on the unit's planned paths and on the empty-diff baseline — both `standard`; the same verdict #947 recorded for the sibling telemetry unit)
- **Named high-risk item** — `none — not a high-tier unit`

## Future

- 2026-12-14 · open — *Web UI over the telemetry data layer* — carried from #855's kept-deferred Future row; restated by #946/#948/#949 §Out of scope.
- 2026-12-14 · open — *Per-phase backfill of historical rows from transcripts* — outside all three slices: #946 §Out of scope names it owned by the corpus backfill, and the corpus backfill owns cells, not rows (census finding INV-009).
- 2026-12-14 · open — *Git-history attribution registration as its own unit* — #976 §Out of scope: "separate soft follow-up".

## Future cost

- The per-phase row contract binds every future telemetry writer: a new sink or export surface must fill every published column per row (the declared-column rule, S4) — binds the schema package's vocabulary owners.
- The corpus-honesty verdicts bind future reconstruction work: a cell the transcript cannot honestly yield stays `null`; the honesty table in `decisions.md` is the standing answer — binds anyone touching `packages/agentic-workflow/src/telemetry/reconstruct.mjs`.
- The rollup carrier decision binds its own future: whoever names or rebuilds the aggregate follows the recorded retention policy (D3: read-time, nothing retained) — binds the query module's maintainers.

## Applicable tests

- `packages/pi-agentic-workflow/test/session-telemetry.test.mjs` — the accumulator's emission boundary and per-phase counts (slice 1).
- `packages/agentic-workflow-schema/test/telemetry-grammar.test.mjs` — the sample vocabulary and the per-phase row contract (slice 1).
- `packages/agentic-workflow/test/telemetry-query.test.mjs` — per-phase filtering, sums, and the named aggregate (slices 1 and 3).
- `packages/agentic-workflow/test/telemetry-reconstruct.test.mjs` — corpus backfill, merge idempotence, live-row preservation, absence stays null (slice 2).
- `scripts/telemetry-coverage.test.mjs` — the generated schema projection stays in sync.
- `bun scripts/local-gate.mjs` — the repo gate at close (all slices' ACs).

## Known pre-existing issues

- The 947 relay packet's budget check fails (`1907 > 1200` est) — pre-existing fault in `.agentic-workflow/relays/947-telemetry-unit-attribution/`; does-not-affect this unit (its packet, if created, is written within budget; 947's is read-only precedent).
- `crate-suite-node` SUITE TIMEOUT under contention in `local-gate` runs — pre-existing flake, passes standalone; affects gate runs only (retry `--jobs 1` per the recorded workaround).
- Reconstructed rows in the live store carry `unit: null`/corpus `null` from before #947/#948 — does-not-affect; this unit's backfill fills cells going forward per the merge policy (D2).

## Tasks

Landing order is the fold's: slice 1 (P1–P4) → slice 2 (P5–P6) → slice 3 (P7) → gate + release (P8–P9). Suites land red-first (`IR4`): each suite commit alone, observed failing, then its implementation observed green.

- P1 — the red-first suite for slice 1: per-phase emission cases in `packages/pi-agentic-workflow/test/session-telemetry.test.mjs` — a session that ran two unit-scoped commands in different phases emits two rows each carrying its own phase's counts; a session that ran one emits exactly one row byte-identical in shape to today; the source spelling `pi:session=<id>#<phase>` is the row's identity (D1) and the phase column equals the suffix; the spine fields stay non-nullable and non-disableable in the widened `telemetry-sample@3` schema (validator: `bun test packages/pi-agentic-workflow/test/session-telemetry.test.mjs` exits 1 red on the missing boundary)
  (Implements: S1, S2, S4, S11)
  - Relevant files: packages/pi-agentic-workflow/test/session-telemetry.test.mjs, packages/agentic-workflow-schema/test/telemetry.test.mjs, packages/agentic-workflow/test/telemetry-grammar.test.mjs
- P2 — implement the emission boundary: `session-telemetry.ts` slices its counters at the phase transition and `emit()` writes one row per phase, source-spelled `pi:session=<id>#<phase>`; `telemetry-wiring.ts` already carries the transitions (INV-004); the schema package's sample contract moves to `telemetry-sample@3` in place, additive at the row level, and `bun scripts/telemetry-report.mjs --schema` regenerates `docs/telemetry/schema.json` (validator: `bun test packages/pi-agentic-workflow/test/session-telemetry.test.mjs` exits 0 green; `bun test packages/agentic-workflow-schema/test/telemetry-grammar.test.mjs` exits 0)
  (Implements: S1, S2, S4)
  - Relevant files: packages/pi-agentic-workflow/src/session-telemetry.ts, packages/pi-agentic-workflow/src/extension/telemetry-wiring.ts, packages/agentic-workflow-schema/src/telemetry.ts, packages/agentic-workflow-schema/src/index.ts, docs/telemetry/schema.json, packages/pi-agentic-workflow/test/telemetry-wiring.test.mjs, packages/pi-agentic-workflow/test/telemetry-attribution.test.mjs, packages/pi-agentic-workflow/test/telemetry-extension.test.mjs, packages/pi-agentic-workflow/test/telemetry-jsonl-sink.test.mjs
- P3 — the red-first suite for per-phase query answers in `packages/agentic-workflow/test/telemetry-query.test.mjs` — `--phase <p>` on a per-phase corpus answers only that phase's rows; a group's sum counts only what that phase's rows measured; the declared-column rule still refuses a sample that cannot fill every published column (validator: `bun test packages/agentic-workflow/test/telemetry-query.test.mjs` exits 1 red on the missing answers)
  (Implements: S3, S4)
  - Relevant files: packages/agentic-workflow/test/telemetry-query.test.mjs
- P4 — verify the query engine answers per-phase rows without schema change (the filters already name `phase` — INV-007's engine): any gap found lands in the same change set; the suite green (validator: `bun test packages/agentic-workflow/test/telemetry-query.test.mjs` exits 0 green)
  (Implements: S3, S4)
  - Relevant files: packages/agentic-workflow/src/telemetry/query.mjs
- P5 — the red-first suite for slice 2's corpus backfill in `packages/agentic-workflow/test/telemetry-reconstruct.test.mjs` — per-cell honesty verdicts (tools derived from executed toolCall/toolResult names; mcps refuse — catalog mentions are offers, not observations; subcommands from persisted runner-door calls; skills from the first-message skill tag); the merge fills an existing reconstructed row's null corpus cells in place idempotently (D2), a live row is never touched, a second run is a no-op, absence stays `null`, a partial set never reads as complete (validator: `bun test packages/agentic-workflow/test/telemetry-reconstruct.test.mjs` exits 1 red on the missing derivation)
  (Implements: S5, S6, S7, S11)
  - Relevant files: packages/agentic-workflow/test/telemetry-reconstruct.test.mjs
- P6 — implement the corpus derivation + merge fill in `reconstruct.mjs`: derive the honest cells at record build, fill only null cells of existing reconstructed rows (D2), keep the honesty table in the module's receipt; the honesty verdicts and the census evidence are the design record (validator: `bun test packages/agentic-workflow/test/telemetry-reconstruct.test.mjs` exits 0 green)
  (Implements: S5, S6, S7)
  - Relevant files: packages/agentic-workflow/src/telemetry/reconstruct.mjs
- P7 — slice 3, read-time shrink (D3): name the elapsed aggregate as a first-class query answer in `query.mjs` — `telemetry query --rollup unit|pr` returns one row per group with its provenance (window: earliest start → latest end, member count, sample set); absent windows roll up as absent, never zero; the red-first case lands with P3's suite where possible, else its own commit (validator: `bun test packages/agentic-workflow/test/telemetry-query.test.mjs` exits 0 green; the named aggregate's value equals the read-time derivation within the same corpus)
  (Implements: S8, S9, S10)
  - Relevant files: packages/agentic-workflow/src/telemetry/query.mjs
- P8 — verification: the full local gate (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S11)
- P9 — release settle: after the PR exists, settle the roadmap row via the crate's writer (`runner roadmap rowUpsert`, status `done · [#N](<pr-url>)`, every other cell preserved) and re-pin the doc carriers the unit touched (`docs/workflow/TIER_COST.md` re-measured if its columns changed, `packages/agentic-workflow/README.md`'s telemetry paragraphs, `.changeset/`) (validator: `runner roadmap-settle --root .` exits 0 with `violations: 0`)
  (Planned consumer: docs/ROADMAP.md § Features row 976)
  - Relevant files: docs/ROADMAP.md, docs/workflow/TIER_COST.md, packages/agentic-workflow/README.md

## Triaged steps

```text
TRIAGE — 976-telemetry-corpus-fold (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: none
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .agentic-workflow/relays/976-telemetry-corpus-fold
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/976-telemetry-corpus-fold/ (charter → docs/features/976-telemetry-corpus-fold/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 976-telemetry-corpus-fold P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/976-telemetry-corpus-fold/status.md then dispatch_relay(packet: ".agentic-workflow/relays/976-telemetry-corpus-fold", leg: "1") as the final action · legs: 10 = 9 phases + 1 coherence review
```

Paste record: block pasted verbatim from `runner unit-route --triage 976-telemetry-corpus-fold` (2026-12-14, re-run after the unit doc was filled — the empty-template run had returned scope=trivial); the relay hand-off question routes to the owner at the plan→execute boundary.

### Obligations

Ledger embedded (S unit-sized shape; the closed column order is owned by `skills/pre-execution-review/references/LEDGERS.md`):

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 (issue #946 §In scope) | a settled run ending in a new phase emits that phase's own row; the row's counts are its phase's only | P2 | P2 | execute-phase | `bun test packages/pi-agentic-workflow/test/session-telemetry.test.mjs` exits 0 | the suite's two-phases-two-rows case (red-first E-line, discriminated-at) | verified |
| O2 | S1 + D1 | the row's identity is its source spelling `pi:session=<id>#<phase>`; the sink dedup never collapses two phases; suffix == phase column | P2 | P2 | execute-phase | same suite exits 0 asserting suffix == column and distinct dedup keys | the suite's identity/suffix case | verified |
| O3 | S2 (issue #946 §In scope) | `telemetry-sample@3` widens additively at the row level; every earlier ledger grammar stays a prefix; the 27 fields are unchanged | P2 | P2 | execute-phase | `bun test packages/agentic-workflow-schema/test/telemetry-grammar.test.mjs` exits 0 + `scripts/telemetry-coverage.test.mjs` exit 0 | the grammar suite's @3 row-level cases | verified |
| O4 | S4 (issue #946 §In scope) | `TELEMETRY_NULLABLE_FIELDS` and `disabledStats` keep rejecting the three spine fields | P2 | P2 | execute-phase | `bun test packages/agentic-workflow-schema/test/telemetry-grammar.test.mjs` exits 0 | the spine-refusal cases | verified |
| O5 | S3 (issue #946 §AC3) | `--phase <p>` answers only that phase's rows; a group's sum counts only that phase's rows | P4 | P4 | execute-phase | `bun test packages/agentic-workflow/test/telemetry-query.test.mjs` exits 0 | the per-phase filter/sum cases | verified |
| O6 | S5 + census INV-009 (issue #948's honesty bar) | mcps stays `null` (catalog mentions are offers, not observations); tools derive from executed names; subcommands/skills derive where the evidence persists; a partial set never reads as complete | P6 | P6 | execute-phase | `bun test packages/agentic-workflow/test/telemetry-reconstruct.test.mjs` exits 0 | the per-cell honesty cases | verified |
| O7 | S6 + D2 | the merge fills an existing reconstructed row's null corpus cells idempotently; a live row is never touched; a second run is a no-op | P6 | P6 | execute-phase | same suite exits 0 (second-run no-op case + live-row case) | the idempotence/live-row cases | verified |
| O8 | S7 (issue #948 §In scope) | absence stays absence: a non-derivable cell stays `null` | P6 | P6 | execute-phase | same suite exits 0 | the absence-stays-null case | verified |
| O9 | S8–S10 + D3 (issue #949) | the named aggregate answers per unit/PR with provenance (window, member count, sample set), agrees with the read-time derivation, absent windows roll up absent (never zero), nothing persists | P7 | P7 | execute-phase | `bun test packages/agentic-workflow/test/telemetry-query.test.mjs` exits 0 | the named-aggregate cases (agreement + absent-window) | verified |
| O10 | S11 (`IR4`, the family's shared clause) | every suite lands red-first: the red commit alone, observed failing, then the green commit; the Log records both SHAs | P1–P7 | each | execute-phase | `bun scripts/red-first.mjs` (gate step) exit 0 | the gate's red-first-ordering step | verified |

## Findings

OPEN rows only, appended by `review-change` and `triage-issue` (`findings-table@1`); a folded row leaves for a `## Log` line.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

### Planning evidence

Ledger embedded (S unit-sized): the design claims live in the unit folder's `sources.md` (INV-001…015); this table carries only the plan's delta claims.

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| PE-001 | The emission boundary is a single site: `emit()` at the settled run with the `lastWritten` dedup guard — the phase slice composes there, not across the wiring | `packages/pi-agentic-workflow/src/session-telemetry.ts` (INV-003) | repository | confirmed |
| PE-002 | The wiring already knows every transition (`AG_WF_PHASE`, `noteCommand` on `UNIT_COMMANDS`) — slice 1 adds no lifecycle event | `packages/pi-agentic-workflow/src/telemetry-wiring.ts` (INV-004) | repository | confirmed |
| PE-003 | The corpus cells' null writers are two lines in the reconstruct record build — the backfill replaces exactly those, the rest of the module untouched | `packages/agentic-workflow/src/telemetry/reconstruct.mjs:462-465` (INV-008) | repository | confirmed |
| PE-004 | The query engine's filters already name `phase` and derive `elapsed_ms` at read time — slice 1's query AC is a verification task, not a build; slice 3 is a naming task | `packages/agentic-workflow/src/telemetry/query.mjs` (INV-007) | repository | confirmed |

## Log

- **E8** — 2026-12-14, P3/P4 (relay leg 2): `bun test packages/agentic-workflow/test/telemetry-query.test.mjs` 14 pass — the three per-phase cases green with no change to `query.mjs` (the engine already names `phase` in its filters and sums only the matched rows: PE-004 confirmed); `bun test packages/agentic-workflow/test/telemetry-reconstruct.test.mjs` red `0eea67aa5` on the missing `source_disagreements` field → green `4310df8b3` 30 pass; `bun test packages/agentic-workflow/test/telemetry-*.test.mjs` 67 pass; `bun scripts/red-first.mjs` PASS (44 pairs, 0 findings).
- **P3** — 2026-12-14, relay leg 2 — the red-first suite for per-phase query answers landed alone (`0eea67aa5`): `--phase <p>` on a per-phase corpus (two phases of one session + a second session's execute-phase row + an un-suffixed reconstructed row) answers only the named phase's rows and the un-suffixed row is `(unnamed)`, never folded into a phase; `--by phase` sums each phase's own counts (the session's other phase's row is never folded in); the CSV export carries one line per row; the same-phase group's `tool_ms_sum` is `null` when its row never measured it; `--phase` + `--by unit` intersect. Added to the same commit: the reconstruction suite's `source_disagreements` red cases (`telemetry-reconstruct.test.mjs`).
- **P4** — 2026-12-14, relay leg 2 — verification: the engine answered every P3 case with no change to `query.mjs` (the `phase` filter and `summarise`'s measured-only sums were already the contract). The one gap found and closed in the same change set (`4310df8b3`): a live per-phase row (`pi:session=<id>#<phase>`) and a reconstruction of the same session (`pi:reconstruct=<id>`) are two ledger keys under `sessionKeyOf` (#623 S6 / #638), so the merge appends beside the live row — the write receipt now names that disagreement in a top-level `source_disagreements` list (`{session, existing, incoming}`) so the operator sees the collision before merging. The per-destination `jsonl`/`ledger` blocks stay the shape their cases pin; rows are never overwritten. O5 `verified`.
- **P4 discovery** — `decisions.md` gained **D6**: the receipt carries the disagreement at the top level, never inside the destination blocks (their `deepEqual` shape is pinned by existing cases); the merge policy stays D2's (live rows never touched) and the reconstruction keeps the session-id-only spelling (a per-phase reconstruction is out of scope, the unit's Future row).

- **E9** — 2026-12-14, P5–P7 (relay leg 3): `bun test packages/agentic-workflow/test/telemetry-reconstruct.test.mjs` red `430de8f70` on the missing `corpusHonesty` export (0 pass, 1 error) → green `b196fe309` 31 pass → 33 pass (`c073540ca`); `bun test packages/agentic-workflow/test/telemetry-query.test.mjs` red `3c59f967e` on the four rollup cases (14 pass, 4 fail) → green `53b9ecc14` 18 pass; `bun test packages/agentic-workflow/test/telemetry-*.test.mjs` 74 pass; `bun scripts/red-first.mjs` PASS (44 pairs, 0 findings); `bun test packages/agentic-workflow/test/runner.exports.test.mjs` 8 pass after the type twins (`e6da85257`); `bun scripts/local-gate.mjs --jobs 2` PASS — 22 steps in 818s.
- **P5** — 2026-12-14, relay leg 3 — the red-first suite for slice 2 landed alone (`430de8f70`): a `session-corpus.jsonl` fixture (the runner door's two subcommands, bash/edit tool calls and toolResults, the first-message `<skill name="unit-lane">` tag, a catalog mention of `mcp__serena__find_symbol`); `tools` derives `agentic_workflow_run,bash,edit`, `subcommands` `diff-guard,phase-lint`, `skills` `unit-lane`, `mcps` stays `null`; a transcript with no tools/no skill answers absence; the `corpusHonesty()` table's four verdicts (`tools` honest · `subcommands`/`skills` partial · `mcps` refused with its reason); the in-place fill case (null corpus cells filled, a null `unit` untouched), the second-run no-op case, the live-row guard, and the filled-cell rule (`c073540ca`).
- **P6** — 2026-12-14, relay leg 3 — the corpus derivation + merge fill (`b196fe309`): `reconstructRecord` derives `tools` from the executed `toolCall`/`toolResult` names, `subcommands` from the `agentic_workflow_run` call's `subcommand` argument, `skills` from the first user message's `<skill name>` tag, and leaves `mcps` `null` (census INV-009); `corpusHonesty()` is the exported verdict table; `fillJsonlCorpus` fills an existing reconstructed row's null corpus cells in place through a staged rename, never touching a live row or a cell a prior run filled, and a store with nothing to fill is not written. The two pre-existing `session-full.jsonl` pins updated for the derived `tools: "bash"` (the fixture's own toolResult names it) and the `invented` list narrowed to `mcps`. D7 recorded (`decisions.md`): the write receipt's `jsonl` block carries `filled` beside `added`.
- **P7** — 2026-12-14, relay leg 3 — slice 3's read-time shrink (`3c59f967e` suite, `53b9ecc14` implementation): `telemetry query --rollup unit|pr` answers `ROLLUP_KEYS` groups with `window` (`started_at`, `ended_at`, `elapsed_ms`), `members`, `sample_set`, `tokens_sum`, `turns_sum`; an absent window answers `window: null`/`elapsed_ms: null`, never a zero; `--rollup` also names the group key as `by` so the answer reads like `--by`'s; an unknown key refuses `--rollup accepts unit, pr`; nothing is persisted (the `.pi/.telemetry` directory keeps only the store the read named). `query.d.mts`/`index.mjs`/`index.d.mts` re-export `ROLLUP_KEYS`/`rollupBy`/`TelemetryRollupGroup`; `packages/agentic-workflow/README.md` and `docs/workflow/TIER_COST.md` re-pinned (the per-phase row contract, the corpus derivation + fill, the rollup).
- **P8** — 2026-12-14, relay leg 3 — `bun scripts/local-gate.mjs --jobs 2` PASS — 22 steps in 818s. The two gate repairs: `reconstruct.d.mts` gained the `corpusHonesty`/`fillJsonlCorpus` twins the export test requires (`e6da85257`), and the one case pinning the `jsonl` receipt block was widened for the new `filled` field (shape-compatible: the receipt gained a key, nothing lost).
- **E10** — 2026-12-15, P9 (relay leg 4): branch pushed `feat/976-telemetry-corpus-fold` — the pre-push gate's own run `local-gate: PASS — 21 step(s) in 1055s` (root-suite 431s · crate-suite-bun 222s · crate-suite-node PASS); PR opened [#979](https://github.com/gtrabanco/agentic-workflow/pull/979); `ceremony roadmap row-upsert --slug 976-telemetry-corpus-fold --status "done · [#979](https://github.com/gtrabanco/agentic-workflow/pull/979)"` → `upserted: true`; `runner docs-generate` regenerated `docs/generated/units.md`; `runner roadmap-settle --root .` → `verdict: PASS · violations: 0`; `unit-doc validate` → `{"ok": true, "violations": []}`.
- **P9** — 2026-12-15, relay leg 4 — the release settle: the branch is pushed and PR #979 exists, so the roadmap row moved through the crate's writer to `done · [#979](https://github.com/gtrabanco/agentic-workflow/pull/979)` (every other cell preserved) and the projection followed (`1ddff6f7d`). The `.changeset/` carries `.changeset/976-telemetry-per-phase-attribution.md`; the doc carriers `docs/workflow/TIER_COST.md` and `packages/agentic-workflow/README.md` were re-pinned in P7. `runner roadmap-settle` PASS · `violations: 0`.

- **L1** — 2026-12-14, the request, verbatim:
  ```
  /unit-lane --from-issue 976 — telemetry corpus fold: one unit carrying the telemetry follow-up family (#855's registered follow-ups) as one shared design pass with three sub-slices (#946 per-phase attribution, #948 usage-corpus backfill, #949 elapsed-time rollup), landing order 946→948→949 (issue #976, read via gh issue view; slices' bodies via gh issue view 946/948/949)
  ```
- **E1** — 2026-12-14, `runner ceremony tier classify` · exit 0 · `tier: standard`, ceremony `unit-doc`, signals `[]` (run twice: on the empty diff and on the unit's three telemetry paths — both `standard`)
- **E2** — 2026-12-14, `runner unit-route --triage 976-telemetry-corpus-fold` · exit 0 · 9 steps, none skipped, budget strong, design+plan fused; relay bootstrap-needed (packet absent) — block pasted verbatim into Triaged steps
- **E3** — 2026-12-14, transcript census over `~/.pi/agent/sessions/*.jsonl` (onetime read, no token content recorded) · exit 0 · 373 transcripts: slash dispatches not persisted; `agentic_workflow_run` toolCalls carry subcommand+args (35 calls); toolCall/toolResult names derivable (bash 5912, read 570, edit 876, codemode 74/75, workflow_result 111); `mcp__` never an executed name — all 133 mentions in system-section catalogs; skill tag in first user message 13/373 (unit-lane 10) — receipts in sources.md INV-009/015
- **E4** — 2026-12-14, `runner needs-input docs/features/976-telemetry-corpus-fold` (after decisions recorded) — Q1/D1, Q2/D2, Q3/D3 all closed (see the D rows)
- **E5** — 2026-12-14, P1/P2 (relay leg 1): `bun test packages/pi-agentic-workflow/test/session-telemetry.test.mjs` · red `02cc4ed05` on the missing `TELEMETRY_PHASE_SOURCE_DISCRIMINATOR` export (suite 0 pass, 1 error) → green `20335391c` 37 pass; `bun test packages/agentic-workflow-schema/test/telemetry.test.mjs` 17 pass; `bun test packages/agentic-workflow/test/telemetry-grammar.test.mjs` 10 pass (sessionKeyOf per-phase identity + two-phase append); `bun test scripts/telemetry-coverage.test.mjs` 6 pass (schema projection regenerated as `telemetry-sample@3`; the committed JSON Schema byte-equal); `bun scripts/red-first.mjs` PASS (44 pairs, 0 findings); `bun test packages/agentic-workflow-schema/test` 997 pass; `bun test packages/agentic-workflow/test/telemetry-*.test.mjs` 62 pass.
- **E6** — 2026-12-14, P2 diff-guard: `runner diff-guard --base afdb9a790 --unit 976-telemetry-corpus-fold` · exit 1 · `DIFF-GUARD BREACH — 976-telemetry-corpus-fold` `Lines: 293 > 400 · Files: 12 > 8` — lines under the bound, files over it; exception recorded in `decisions.md` D4, nothing shrunk, `--max-lines` never raised; relevant-files discovered files logged in P1/P2 `Relevant files:`
- **E7** — 2026-12-14, slice-1 gate state: `bun scripts/local-gate.mjs --jobs 1` · steps before `crate-suite-node` PASS (workspace-install, schema-build, crate-suite-bun, version-parity-content, docs-generated-projection after the regeneration commit `fb13d34f7`); `crate-suite-node` FAILS on the pre-existing `runner.ceremony-p1p2.test.mjs` SUITE TIMEOUT (the SPEC's known pre-existing flake; passes standalone under node in 89.7s, passes under bun with a 30s per-test budget) — the box was at load average 35; `bun scripts/run-root-suite.mjs --dir scripts --test-timeout 60` 160 suites PASS; `bun run --cwd packages/agentic-workflow test:node` PASS. The full gate is owed at P8/close. After the `main` merge (`f258630f0`) the same `diff-guard --base afdb9a790` reads whole-leg 3363 lines / 68 files (the merged `main` commits ride the range; the guard's own scope is the unit's base) — the slice-1 change itself stays the 293 lines / 12 files of E6.
- **D1** — 2026-12-14, owner decision (chat, after the diagram explanation) — **Q1: A**, source spelling `pi:session=<id>#<phase>`; dedup guard untouched; suite pins suffix == phase column (authority: issue #946 §In scope + ask_user form 78993f45)
- **D2** — 2026-12-14, owner decision (ask_user form 78993f45, "A_in_place_fill") — **Q2: A**, in-place idempotent fill of reconstructed rows' null corpus cells; live rows never touched; cell verdicts: tools honest · mcps `null` · subcommands/skills partial
- **D3** — 2026-12-14, owner decision (chat, after the diagram explanation) — **Q3: A**, read-time shrink: the rollup is a named query answer with provenance; nothing persists; retention "nothing retained" (authority: issue #949's sanctioned shrink + ask_user form 78993f45)
- **P1** — 2026-12-14, relay leg 1 — the red-first suite for slice 1 landed alone (`02cc4ed05`): per-phase emission cases in `session-telemetry.test.mjs` (two phases two rows with each phase's own counts, one phase one row, `#<phase>` suffix == phase column, disabled spine field keeps its identity), the `telemetry-sample@3` + spine-refusal cases in the schema suite, and the ledger's per-phase identity/dedup cases in `telemetry-grammar.test.mjs`. Observed red on the missing `TELEMETRY_PHASE_SOURCE_DISCRIMINATOR` export.
- **P2** — 2026-12-14, relay leg 1 — implementation landed (`20335391c`): schema `TELEMETRY_PHASE_SOURCE_DISCRIMINATOR` + `telemetryPhaseFromSource` (`$id telemetry-sample@3`), the accumulator slices its counters at a phase transition (`notePhase`) and spells the row's `source` with the discriminant, the wiring notes the transition, `docs/telemetry/schema.json` regenerated. The usage corpus stays session-wide (D5). Suites green; the four pre-existing pi suites whose `source` pins followed the contract change were updated, not weakened. Diff-guard exception D4 recorded (files 12 > 8, lines 293 < 400).
- **P2 discovery** — the unit's `docs/features/976-telemetry-corpus-fold/decisions.md` gained D4 (the diff-guard exception) and D5 (the usage corpus stays session-wide across a phase slice), and the unit doc's P1/P2 `Relevant files:` lines absorbed the files this leg discovered.
- **P2 gate repair** — `main` had moved ahead of the branch point (`f400aebb9` → `fc83f725d`); `git merge main` landed clean (`f258630f0`), then the sanctioned `runner docs-generate` regenerated `docs/ROADMAP.md` (the 976 summary cell from `roadmap_summary:`) and `docs/generated/units.md` (`fb13d34f7`), and the unit's own pre-spec got its reading-coverage ledger row (`docs/fix/646-docs-skills-reconciliation/second-read.md`, `10abe48cc`) — each a gate step the merge made due, nothing hand-written.

## Next

Ask the owner the relay-or-inline question (the triage block's relay-next line: relay legs via a packet at `.agentic-workflow/relays/976-telemetry-corpus-fold/`, or inline `/execute-phase 976-telemetry-corpus-fold P1`) and stop for the answer.

## References

Issues, roadmap rows, related material. The PR closes absorbed issues via `Closes #N`. `none` if empty.

- PR: [#979](https://github.com/gtrabanco/agentic-workflow/pull/979) — the fold's single PR (closes #976; slices #946/#948/#949 ride it, their own rows read `folded → 976`)
- Roadmap row: `docs/ROADMAP.md` § Features `976 telemetry-corpus-fold` — `done · [#979](https://github.com/gtrabanco/agentic-workflow/pull/979)`
