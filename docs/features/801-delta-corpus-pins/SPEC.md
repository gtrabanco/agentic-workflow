---
# Uncomment and set the keys the unit needs; until type/scope are set, the readers fall back to the folder
# (type) and to the requirement count (scope).
type: feature
scope: standard
ac-hash: a2deac5d596f9137b7491109808ccdf5af3489fd0b2c244137b06c82bac8b5d8
# ac-hash: <sha256 of the ## Acceptance criteria section — the design step writes it>
# roadmap_summary: <one line shown in the roadmap's Summary/Notes cell; unset falls back to the One-line>
---

# 801 — delta-corpus-pins

> The findings-corpus re-pin stops conflicting on concurrent units: corpus changes become declared per-unit deltas in disjoint per-event files, and the frozen count in the pin test becomes a computed expectation (`base + Σ deltas`) the push gate verifies against the scanner's own measurement.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi 1.8.0","model":{"name":"nan","version":"glm5.3-flash"}}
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

Requirements, each numbered `S#` and quoting the requester's own words verbatim between the quote markers. Source: forge issue [#799](https://github.com/gtrabanco/agentic-workflow/issues/799) (`--from-issue #799`), read via `runner forge-read issue 799 --comments` (0 comments).

**S1 — Per-event delta carrier.**
> A per-event delta carrier (new files under `.agentic-workflow/`), closed fields fail-closed (unit, event: persist/fold/review, per-counter deltas, measured-at sha, row digests, the provenance rationale the comment blocks carry today).

**S2 — Computed pin test.**
> The pin test reads `base + Σ deltas` at runtime instead of hardcoding the count; the review-provenance comment blocks move into the delta files' owned rationale.

**S3 — Push-gate delta check.**
> A gate check (local-gate pre-push step, sibling of `docs-generated-projection`) that refuses: a declared delta the scanner does not confirm (exact delta mismatch, wrong sha, wrong digests) and a scanned corpus change with no declared delta.

**S4 — Red-first sibling suite with obligation tags.**
> The red-first sibling suite for the new scripts (IR4), with obligation tags.

**S5 — Documented base compaction procedure.**
> A one-time documented **base compaction** procedure (absorb accumulated deltas into a new frozen `base` value) as deliberate single-unit work only.

**S6 — Re-pin of current counts as the first data point.**
> Re-pin of the current frozen counts as the first data point (main measures findings 1197, reviewMarks 201 at the open head).

**S7 — Relay packet home becomes product state; the crate names it (owner re-scope 2026-12-03).**
> ".agentic-workflow/relays/<unit> y hacemos re-scope pero abordar este cambio también en packages/agentic-workflow. No tiene sentido mantener rutas que no son propias y añaden vendor locking innecesario."

## Acceptance criteria

Induced from the issue's own acceptance criteria (quoted verbatim below; the numbers are the issue's — S6's `reviewMarks 201` consults the test's current frozen arithmetic at E-line time, since the pin test measures `209` at the current head, reading `b201 + this branch's marks`).

- **AC1** — "Two concurrent units each declaring their own delta produce disjoint files — zero conflicting hunks in `scripts/findings-corpus.test.mjs`; post-merge, the test computes the joined expectation and the push gate passes with **no edits to the test file**."
- **AC2** — "A delta declaring `+3` where the scanner measures `+2` fails the push gate with a message naming both numbers (declared vs measured) and the delta file."
- **AC3** — "A real corpus change with no declared delta fails the same gate (the exact-equal property is preserved — it only becomes computed instead of frozen)."
- **AC4** — "A delta file missing any closed field, citing an unresolvable sha, or holding digests that do not match the named carrier rows fails closed (suite covers each)."
- **AC5** — "The legacy comment chain's provenance survives: each delta file records the unit, the event, and the rationale text today's re-pin blocks carried."
- **AC6** — (owner addition 2026-12-03, S7) The crate's relay packet home is the product state `.agentic-workflow/relays/<unit-slug>/` — no shipped product surface cites a `.pi-web/relays` packet path (rg sweep over `packages/agentic-workflow/src` → 0; the pi-web session machinery in `pi-web.mjs` — the data dir and the presence check — is the integration seam, not the packet home, and stays untouched); this unit's relay legs run from that product path, viewed in pi-web only through a local symlink.

## Impact

- **Consumes:** the findings-corpus scanner (`scripts/findings-corpus.mjs`, unchanged — the counters it measures are the pinned subject), the local gate's step registry (`scripts/local-gate.mjs`, gaining one pre-push step beside `docs-generated-projection`), the frozen pin block in `scripts/findings-corpus.test.mjs` (rewritten once, from exact-equal to computed).
- **Consumers:** every future unit that persists, folds or reviews findings in this repository's own ceremony writes one delta file instead of re-pinning the assert block; `fix/769` is the recorded precedent of the conflict class (pin re-pinned 1191/194 — memory mirror, `unit/769-findings-corpus-repin/doc`); relay legs delivering units touching findings are the primary beneficiaries.
- **What stops being true:** the exact-equal asserts pinned to `1197`/`209` and their ~60-line provenance comment chain; "re-pin the count" as the per-event ceremony (replaced by "declare the delta"); the issue-101-style merge-conflict resolution sessions for concurrent findings units.
- **Ask before touching live:** the shared-merge class registry (`packages/agentic-workflow-schema` `shared-merge*`) is deliberately NOT extended — disjoint files need no driver; extending it is out of scope (issue-cited, #498/#630).

## Surfaces

- scripts
- .agentic-workflow (unit state, docs)

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `.agentic-workflow/corpus-deltas/` (new delta carrier files) | registers the closed-field grammar the delta files carry | planned — P-phase cut at plan |
| `scripts/local-gate.mjs` pre-push steps | adds the delta-corpus gate step beside `docs-generated-projection` | planned — P-phase cut at plan |
| `scripts/findings-corpus.test.mjs` pin block | computes `base + Σ deltas` from the delta corpus | planned — P-phase cut at plan |
| docs (`docs/ROADMAP.md` row 801, gate inventory) | registers the gate's carrier and this unit's row status | planned — docs step |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| Fail-closed machine boundaries (charter API posture) | every delta read, gate refusal and suite assertion | covered — refused rows print a typed refusal naming the delta file and both numbers |
| English-only committed artifacts (IR9) | docs, delta files, scripts | covered — all surfaces English |
| bun-first with node fallback (charter tooling) | new scripts and their suites | covered — shebang `#!/usr/bin/env node`, bun-first invocation in prose |
| stderr-only feedback (IR12) | any new CLI reports through the feedback channel | n/a — no long-running new CLI surface; the gate step is a check |

## Retirements

Strictly additive on the file level (new delta carrier, new gate step) plus one in-place retirement: the frozen count asserts and their ~60-line provenance comment chain in `scripts/findings-corpus.test.mjs` are replaced by the computed expectation — the replacement lands in the same commit that adds the delta corpus's first data point, and `rg -c "assert.equal(corpus.findings.length," scripts/findings-corpus.test.mjs` drops by exactly the removed pins. Nothing else is orphaned; the crate's `runner findings-corpus` reader stays (out of scope to change).

## Non-goals

What this unit is NOT. Findings discovered during implementation never expand scope.

- No union-style merge drivers over skill/package prose (non-unionable content keeps its textual conflict; review layer stays `normative-drift`, `published-vocabulary-parity`, `rendered-facts@1`, `check-skill-context`; `product-audit` sweeps stay person-run).
- No generalization of the pattern to other exact-equal pins (budgets, tier-cost) — each later file is its own unit.
- No changes to `packages/agentic-workflow` **beyond the S7 re-scope (owner decision 2026-12-03: the relay packet home moves to product state and the crate names it) — the `findings-corpus` reader and its logic stay consumed as-is**, the skills tree, `template/`, or `.github/`.

## Risk tier

- **Tier** — `standard` · **Task Size** — `understood: true · contained_risk: contained · resumable_from_diff: true · ceremony: unit-doc · verification: gates`
- **Named high-risk item** — `none — not a high-tier unit`

Verbatim verdict (`runner ceremony tier classify`, 2026-12-03; reason_kind `empty-change` — the branch's own diff read before the unit doc existed):

```text
{ "contract": "risk-tier-verdict@1", "tier": "standard", "reason": "the change names no path, so nothing proves it inert — fail closed upward", "reason_kind": "empty-change", "task_size": { "understood": true, "contained_risk": "contained", "resumable_from_diff": true, "ceremony": "unit-doc", "verification": "gates" }, "signals": [], "paths": { "changed": [], "escalating": [] } }
```

## Future

Ideas the user deferred ("down the road I'd like…"), captured verbatim with a date and a status: `open`, `planned`, or `discarded <YYYY-MM-DD>`. This unit never implements, specs, or tasks a row here. Write `none` when nothing was deferred.

- none

## Future cost

Standing obligations this unit imposes on future work. Each row: the rule + who it binds.

- Every unit that changes the findings corpus (persist/fold/review events) declares one delta file with the measured-at sha and row digests — binds every future unit lane and relay leg working in this repo.
- Base compaction happens only as deliberate single-unit work when the accumulated delta chain crosses its size/readability threshold — binds unit-lane and the owner.

## Applicable tests

The tests this unit will run (triage-decided):

- red-first sibling suite for the new gate/verifier scripts (IR4; obligation-tagged) — cut at plan
- `bun scripts/findings-corpus.test.mjs` (the rewritten pin test itself)
- the local gate (`bun scripts/local-gate.mjs` / `node scripts/run-root-suite.mjs`)

## Known pre-existing issues

Each: `<issue/observation>` + explicit `affects` or `does-not-affect` this unit.

- Roadmap row 801's issue cell cites `#800` (the pi-delta feature) instead of `#799` (this unit's issue): the rows 799–801 were recorded with one off-by-one pairing on 801 (`workflow-event-core→#803` at row 799 and `deferred-cli-tools→#802` at row 800 pair correctly). **Fix owed in this unit's roadmap registration:** row 801's issue cell corrected to `#799`. Affects this unit (its row's link is wrong until corrected).
- Memory mirror degraded (`MEMORY PROBE — degraded`, session-ambiguity findings) — does-not-affect: the lane's carriers are on disk (unit doc, decisions.md); mirror marked pending per the memory protocol.

## Path protection

The protected set this unit authors (`**/*.test.*` is a frozen class in the shipped policy).
Freezing after P1 is the anti-gaming half of the red-first order: the implementation
phase may not edit the assertion it must satisfy (IR3).

```text
path-protection-plan@1
freeze-after: P1
kind | path | justification
created | scripts/corpus-delta-check.test.mjs | P1's red-first suite: the closed-field delta grammar, base/deltas parsing, the Σ arithmetic and both failure paths (declared-vs-measured, undeclared), frozen the moment it lands so P2 repairs the code it judges rather than the test
created | packages/agentic-workflow/test/relay-packet-home.test.mjs | P7's red-first suite for the product-owned packet home (post-freeze create — its justification row lands in decisions.md `path-protection-records@1` beside the change, unit 798's precedent)
```

## Tasks

Plan cut 2026-12-03 (D3–D6 closed; claims in `sources.md`). Dependency-topological, smallest within a ready set; red-first per IR4 — each new script ships with its sibling suite, the suite commit lands observed red before the implementation lands green. Reuse: `packages/agentic-workflow/src/findings-corpus/index.mjs` bindings (INV-002/INV-006), archive/cat-file measurement (INV-005), the gate registry shape (`scripts/local-gate.mjs:239-260`, INV-004), the fold resolver's sha pattern (`index.mjs:394-463`).

- P1 — red commit: `scripts/corpus-delta-check.test.mjs` (obligation tag: `protects=scripts/corpus-delta-check.mjs obligations=contract,failure-path`) lands alone, observed failing on the missing module — the closed-field delta grammar (unit, event persist|fold|review, counters findings/reviewMarks only (D3), before/after shas, row digests, rationale), `base.json` parsing, Σ-deltas arithmetic, the two failure paths (declared-vs-measured mismatch naming both numbers, undeclared change via the global invariant), sha resolution (`git cat-file`) and per-delta verification against a fixture tree (validator: `bun test scripts/corpus-delta-check.test.mjs` exits non-zero before P2, exits 0 after P2)
  (Implements: S1, S3, S4)
  - Relevant files: scripts/corpus-delta-check.test.mjs
- P2 — implement `scripts/corpus-delta-check.mjs`: `--check [--base <ref>]` — parse `base.json` + `deltas/`, validate closed fields fail-closed, verify each declared delta by measuring the scanner at its two shas (`git archive <sha> docs` → `buildCorpus`), verify the global invariant `base + Σ deltas == measured_now` (which catches a counted corpus change with no declared delta), refuse with `CORPUS DELTA REJECTION —` naming declared vs measured and the file (validator: `bun test scripts/corpus-delta-check.test.mjs` exits 0 and `bun scripts/corpus-delta-check.mjs --check` exits 0 on the real tree)
  (Implements: S1, S3, S4)
  - Relevant files: scripts/corpus-delta-check.mjs, scripts/corpus-delta-check.test.mjs
- P3 — carrier exemption: `.agentic-workflow/.gitignore` gains the `!corpus-deltas/` negation beside `!index.json`, so the delta carrier commits like the journal carrier does (validator: `git check-ignore .agentic-workflow/corpus-deltas/base.json` exits 1 — tracked, not ignored · `rg -c "corpus-deltas" .agentic-workflow/.gitignore` ≥ 1)
  (Planned consumer: .agentic-workflow/corpus-deltas/)
  - Relevant files: .agentic-workflow/.gitignore
- P4 — first data point (the data): write `.agentic-workflow/corpus-deltas/base.json` (findings 1197, reviewMarks 209, legacyLedgers 56, foldAnnotated 229, units 316, pinned to the branch sha) plus the two declared delta files measured from this branch's own diff (the pin-test rewrite delta b, the review mark reviewMarks +1), each carrying the legacy chain's provenance text as its `rationale` (AC5, O8) (validator: `bun scripts/corpus-delta-check.mjs --check` exits 0 — the declared deltas reproduce and the sum matches the measured tree)
  (Implements: S1, S6)
  - Relevant files: .agentic-workflow/corpus-deltas/
- P5 — carrier `README.md`: the delta grammar summary, the per-unit disjointness rule (AC1, O4: one file per event, the unit slug owns its namespace) and the base-compaction procedure with its absorbed threshold (D4: absorb when `deltas/` exceeds 24 files; a gate-step seconds-budget breach also triggers — one ordinary unit, never maintenance) (validator: `rg -c "compaction" .agentic-workflow/corpus-deltas/README.md` matches ≥ 1 — the threshold stated)
  (Implements: S5)
  - Relevant files: .agentic-workflow/corpus-deltas/README.md
- P6 — rewrite the pin block to the computed form — the test reads `base.json` + the deltas at runtime and asserts `base + Σ deltas` — and delete the frozen exact-equal asserts and the ~60-line comment chain (its provenance already moved into P4's delta files) (validator: `bun scripts/findings-corpus.test.mjs` exits 0 · `rg -c "assert.equal(corpus.(findings.length|reviewMarks)," scripts/findings-corpus.test.mjs` = 0)
  (Implements: S2)
  - Relevant files: scripts/findings-corpus.test.mjs
- P7 — re-scope (S7, D6): the product-owned packet home — `RELAY_ROOT = ".agentic-workflow/relays"` in `packages/agentic-workflow/src/runner/unit-route.mjs`, the default packet path in `packages/agentic-workflow/src/relay/Packet.mjs`, and the gate-receipt walker's skip set gaining the product dir; the shipped surfaces stop citing `.pi-web/relays` (pi-web's session machinery in `pi-web.mjs` — the data dir and the presence check — stays untouched: it is the integration seam, not the packet home); sibling suite lands red-first at `packages/agentic-workflow/test/relay-packet-home.test.mjs`; the promoted convention lands in `packages/agentic-workflow/README.md` (the owner doc D6 cites) (validator: `bun run test` in `packages/agentic-workflow` exits 0 · `rg -n "\.pi-web/relays" packages/agentic-workflow/src` = 0 hits)
  (Implements: S7)
  - Relevant files: packages/agentic-workflow/src/runner/unit-route.mjs, packages/agentic-workflow/src/relay/Packet.mjs, packages/agentic-workflow/test/relay-packet-home.test.mjs, packages/agentic-workflow/README.md
- P8 — register the gate step `corpus-delta-check` beside `docs-generated-projection` in `scripts/local-gate.mjs` (offline, `tests: false`, `pushBase: true`, reason comment like its siblings) + the deps-map row (validator: `rg -n "corpus-delta-check" scripts/local-gate.mjs` prints the step row and its deps row — ≥ 2 matches)
  (Implements: S3)
  - Relevant files: scripts/local-gate.mjs
- P9 — whole-unit verification: the local gate runs green with the new step (validator: `bun scripts/local-gate.mjs` exits 0) — proves S1+S2+S3+S6 end-to-end on the real tree
  (Implements: S1, S2, S3, S6)
  - Relevant files: scripts/local-gate.mjs
- P10 — release settle: after the PR exists, `runner roadmap rowUpsert` (row 801 → `done · [#PR]`, the issue cell corrected to `#799` (D1), every other cell preserved) (validator: `runner roadmap-settle` exits 0)
  (Implements: S7)
  - Relevant files: docs/ROADMAP.md

### Planning evidence

One row per Engineering claim (the closed column order and vocabularies are owned by `skills/pre-execution-review/references/LEDGERS.md`). Embedded here for XS/S units; for M/L the ledger lives in the unit folder's `planning-evidence.md` and this section names it instead — never both.

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| PE-001 | the findings-corpus pin is a frozen exact-equal assert block at `:476-479` with its provenance arithmetic as a ~60-line comment chain inside the test body | `scripts/findings-corpus.test.mjs:476-479,180-475` | repository | confirmed |
| PE-002 | the scanner's counters (`findings`/`reviewMarks`/`legacyLedgers`/`foldAnnotated`/`units`) measured at this head equal the frozen pin — the computed form produces the same values on day one | E5 receipt | repository | confirmed |
| PE-003 | measuring the scanner at any historical sha is exact and cheap for the docs scope (`git archive <sha> docs` → `buildCorpus`; `git cat-file -p <sha>:<file>` resolves carrier rows for digests) | E6 receipt | repository | confirmed |
| PE-004 | the counters move only through the events the delta grammar declares (persist/fold/review) | `packages/agentic-workflow/src/findings-corpus/index.mjs` (harvest/admit) + the chain's per-event arithmetic | repository | confirmed |
| PE-005 | the gate registry accepts an offline `tests: false` / `pushBase: true` step with a deps-map entry, like its `docs-generated-projection` sibling | `scripts/local-gate.mjs:239-260,459` | repository | confirmed |
| PE-006 | the crate owns the packet home in exactly two src constants — `RELAY_ROOT` (`unit-route.mjs:564`) and `Packet.mjs:118`'s default — while the pi-web session machinery (`pi-web.mjs:44-48`, presence + data dir) is the integration seam and not the packet home | `packages/agentic-workflow/src/runner/unit-route.mjs:564`, `src/relay/Packet.mjs:118`, `src/runner/pi-web.mjs:44-48` | repository | confirmed |
| PE-007 | the compaction threshold (24 delta files or the gate step's seconds budget) is the owner-adapted default; its cost base stays unmeasured until real deltas accumulate | D4; `sources.md` INV-013 | owner answer | inferred |

### Obligations

Planning obligations ledger (9-column shape owned by `skills/pre-execution-review/references/LEDGERS.md` §2): this unit is relay-delivered, so the table lives in the unit folder's [`planning-obligations.md`](planning-obligations.md) (the crate's `relay obligations` mode reads exactly that file) — the embedded slot above stays empty by this M-home choice, never both.
| O1 | S1 (AC4) | a delta file with a missing/unknown field, event or counter key refuses closed | P2 | P2 | execute-phase (the suite's authoring) | `bun test scripts/corpus-delta-check.test.mjs` exits 0 with the grammar refusal cases | the suite's refusal cases | planned |
| O2 | S3 (AC2) | a declared-vs-measured mismatch refuses naming both numbers and the delta file | P2 | P2 | execute-phase | the suite's refusal case asserting the message names declared, measured and file | the suite case row | planned |
| O3 | S3 (AC3) | a counted corpus change with no declared delta refuses (`base + Σ deltas != measured`) | P2 | P2 | execute-phase | the suite's sum-mismatch case; `bun scripts/corpus-delta-check.mjs --check` exits 0 at head | the suite case + the head run | planned |
| O4 | S1 (AC1) | two concurrent units write disjoint per-event delta files; the pin test file is not edited post-merge | P4 | P4 | execute-phase | the delta file names carry `<unit-slug>-<event>`; the pin test's computed block is untouched by later delta additions | the delta files' names in Evidence | planned |
| O5 | S2 (AC1) | the pin test computes `base + Σ deltas` at runtime; no frozen exact-equal assert remains | P6 | P6 | execute-phase | `rg -c "assert.equal(corpus.(findings.length|reviewMarks)," scripts/findings-corpus.test.mjs` = 0 · `bun scripts/findings-corpus.test.mjs` exits 0 | the rg count in Evidence | planned |
| O6 | S5 (D4) | base compaction is documented one-time, deliberate, single-unit work with the absorbed threshold | P5 | P5 | execute-phase (the carrier README) | `rg -c "compaction" .agentic-workflow/corpus-deltas/README.md` ≥ 1 with the threshold stated | the README section | planned |
| O7 | S7 (AC6, D6) | the crate names the product-owned packet home; no shipped surface cites `.pi-web/relays` | P7 | P7 | execute-phase (packages/agentic-workflow) | `rg -n "\.pi-web/relays" packages/agentic-workflow/src` = 0 hits · `bun run test` in the crate exits 0 | the rg sweep + the suite in Evidence | planned |
| O8 | S6 (AC5) | the legacy comment chain's provenance survives into the delta files' `rationale` | P4 | P4 | execute-phase | each delta file carries a `rationale` naming unit, event and evidence | the delta files in Evidence | planned |

## Triaged steps

> Pasted verbatim from `runner unit-route --triage 801-delta-corpus-pins` (2026-12-03) — authoritative; the lane never re-derives or reorders it.

```text
TRIAGE — 801-delta-corpus-pins (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: release: small scope
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
```

Relay addendum at triage (pi-web session): `relay: bootstrap-needed` — no packet at `.pi-web/relays/801-delta-corpus-pins`; `relay-seam: ask`. The relay-vs-inline ask is bundled with the design step's gap interview, then the run stops for the owner's answers.

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed yet. A folded row leaves this table and becomes a `## Log


- **L1** — 2026-12-03, the request, verbatim:
  ```
  --from-issue #799
  ```
- **E1** — 2026-12-03, `runner forge-read issue 799 --comments` · exit 0 · issue "NEW FEATURE: declared-delta corpus pins …", labels `promoted,feature`, 0 comments.
- **E2** — 2026-12-03, `runner memory probe` · exit 0 · `MEMORY PROBE — degraded` (session-ambiguity down — recorded as a known pre-existing issue, kept working).
- **E3** — 2026-12-03, `runner ceremony tier classify` · exit 0 · tier `standard` (verbatim in § Risk tier).
- **E4** — 2026-12-03, `runner unit-route --triage 801-delta-corpus-pins` · exit 0 · the Triaged steps block above (pasted verbatim).
- **E5** — 2026-12-03, `buildCorpus(ROOT, { resolveFold: () => null })` via bun one-liner · exit 0 · `{findings:1197, reviewMarks:209, legacyLedgers:56, foldAnnotated:229, units:316, unparsable:0}` — equals the frozen pin.
- **E6** — 2026-12-03, `git archive HEAD docs → buildCorpus(/tmp)` · exit 0 · 1197/209 reproduced; `git cat-file -p <sha>:docs/features/801-delta-corpus-pins/SPEC.md` resolves (D4's measurement basis confirmed; temp tree removed).
- **D6** — Q4 closed (relay legs, product-owned packet home, S7 re-scope) — decisions.md.
- **P1** — 2026-12-03, unit opened: pre-spec, unit doc, decisions.md, triage pasted · ec2ecf1c8.
- **E8** — 2026-12-03, `runner phase-lint docs/features/801-delta-corpus-pins/SPEC.md` · exit 0 · `verdict PASS` (P1–P10, 6/6 each) after three BLOCKED iterations were repaired (task splits, validator outcome anchors).
- **P2** — 2026-12-03, design/plan fused pass done (sources.md, decisions.md D3–D6, Tasks P1–P10, both planning ledgers cut, path protection) · 9ddd9a516.

- **E9** — 2026-12-03 (relay leg 1), `bun test scripts/corpus-delta-check.test.mjs` · RED first: exit 1, `Cannot find module './corpus-delta-check.mjs'` (the suite committed alone at 492c453f0) · GREEN after P2: 12 pass / 0 fail (4.19s).
- **E10** — 2026-12-03 (relay leg 1), `bun scripts/corpus-delta-check.mjs --check` · exit 0 · `corpus-delta@1 — declared-delta corpus pins / base: 6e993db / deltas: 1 / expectation: findings 1197 · reviewMarks 209 / measured: findings 1197 · reviewMarks 209 / verdict: PASS`.
- **E11** — 2026-12-03 (relay leg 1), P3 carrier exemption · `git check-ignore -v .agentic-workflow/corpus-deltas/base.json` → exit 1 (tracked, not ignored) · `rg -c "corpus-deltas" .agentic-workflow/.gitignore` → 1.
- **E12** — 2026-12-03 (relay leg 1), P6 the computed pin · `bun test scripts/findings-corpus.test.mjs` → 17 pass / 0 fail · `node --test` same · `rg -c "assert.equal\(corpus.(findings.length|reviewMarks)," scripts/findings-corpus.test.mjs` → 0 (the two remaining hits are the fixture's `1`/`0` asserts at :180-181) · the frozen 1197/56/229/209 block and its ~60-line chain are gone (the diff deletes 292 lines).
- **E13** — 2026-12-03 (relay leg 1), P7 re-scope · `bun test test/relay-packet-home.test.mjs` in `packages/agentic-workflow` → RED first (1 pass / 5 fail, the suite committed alone at 447f19390) then 6 pass / 0 fail · `rg -n "\.pi-web/relays" packages/agentic-workflow/src` → 0 hits · `bun run test` in the crate → exit 0, 94/94 suites (run with this session's `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*`/`NAN_API_KEY` env unset — set, `doc.query`/`doc.hybrid` fail identically on an unmodified tree, so the leak is the session's, not the unit's).
- **E14** — 2026-12-03 (relay leg 1), P8 gate registration · `bun test scripts/local-gate.test.mjs` → 66 pass / 0 fail · `rg -n "corpus-delta-check" scripts/local-gate.mjs` → 2 (the step row and the DEPS row) · `scripts/release-workflows.test.mjs` 32 pass after the id joined its list.
- **E15** — 2026-12-03 (relay leg 1), P9 whole-unit gate · `bun scripts/local-gate.mjs` → `local-gate: PASS — 21 step(s) in 507s`, the new `corpus-delta-check` step included. Two reds found and repaired before the green: the guide-inventory budget (machineLines 101 → 102, the exact boundary the row spends) and the reading-coverage ledger (this unit's pre-spec row).
- **P3** — 2026-12-03 (relay leg 1), P1–P9 landed: 492c453f0 (red suite) · 6e993db07 (the check) · 9f83cfd0f (carrier + README) · 4599a6474 (computed pin) · fd63fcd02 (gate step) · 8e9353605 (packet home, crate) · f3789eca6 (workspace surfaces + fixtures) · 681a68590 (inventory/roadmap/changeset/projections) · 4d0fe51c5 (the journal original the 798 correction chain names, cherry-picked from `origin/docs/audit-docs-fixes` — the carrier lint refused without it on this head).
- **P4** — 2026-12-03 (relay leg 1), relay packet `status.md` refreshed and a log entry appended before hand-off.
- **V1** — 2026-12-03 (relay leg 2), the relay's final coherence review, attempt 1 of 3: five isolated passes (`review-code`, `review-security`, `review-perf`, `review-verify`, `review-workflow`) over `git diff 9ca159af7...7a3e74d729`; `review-spec-drift` lost to a provider 401 and its coverage work done here; design/a11y/brand/seo skipped as inapplicable. Verdict **FAIL**, six confirmed findings (F1–F6 above), one candidate refuted (the verify pass's claim that E9 described a run that only passes on a populated tree — `bun test scripts/corpus-delta-check.test.mjs` in a fresh `git clone --no-local` at `9f83cfd0f` → 12 pass / 0 fail in 3.34 s, so E9 stands).
- **E16** — 2026-12-03 (relay leg 2), `bun test scripts/corpus-delta-check.test.mjs` · RED first: `SyntaxError: Export named 'measureRange' not found` under bun, the same module failure under `node --test` (the six new cases committed alone at `8841b5b94`) · the intended green is **not recorded**: the implementation is parked unverified, see P5.
- **V2** — 2026-12-03 (relay leg 2), the delta re-review (attempt 2 of 3) over `8841b5b94..111a45a2c`: `review-code` FAIL (4 findings: F7 deltas-as-a-file passes, F8 a symlinked delta file is read, F9 an inverted range is accepted, F10 the literal sweep evades three shapes), `review-workflow` FAIL (3 findings: F11 the carrier README still teaches the global-sort rule, F12 the two new cases share their implementation commit, F13 the fold delta's rationale is false), `review-verify` still running when the leg recorded this. Every finding reproduced independently in-leg before being written down (the inverted range by `git merge-base`, F7 by cloning and swapping `deltas/` for a file).
- **E20** — 2026-12-03 (relay leg 2), the corrections at `ef18cdd40` + F3 at `111a45a2c` · suite 19/19 on both runtimes, crate 94/94, gate PASS 21 steps in 474s (E17–E19) · the re-review still refused the result, so E17–E19 do **not** close F7–F13: they are new, narrower defects in the corrections themselves.
- **E17** — 2026-12-03 (relay leg 2, second attempt), the corrections · `bun test scripts/corpus-delta-check.test.mjs` → **19 pass / 0 fail** under bun and **19 pass / 0 fail** under `node --test` · `bun scripts/corpus-delta-check.mjs --check` → **PASS**, `expectation findings 1203 · reviewMarks 209 = measured` · `bun scripts/corpus-delta-check.test.mjs`'s two earlier reds were the leg's own test data, not the code: the off-branch fixture put `before` inside the push range (the rule needs BOTH endpoints unreachable), and the persist delta was measured from `ec2ecf1c8`, a commit BEFORE the carrier base, which the fixed range rule correctly refused.
- **E18** — 2026-12-03 (relay leg 2), F3 restated (owner decision) · `bun test test/relay-packet-home.test.mjs` in `packages/agentic-workflow` → 6 pass / 0 fail · the assertion now walks a two-tree fixture through the receipt's real `buildManifest` (a carrier is signed, neither `.pi-web/**` nor `.agentic-workflow/**` is) and parses only string literals that are host packet paths · **proof it strengthened rather than narrowed**: reintroducing the defect (`.pi-web/relays` back in `Packet.mjs`) fails **two** assertions, restored after the probe.
- **E19** — 2026-12-03 (relay leg 2), whole-unit gate after the corrections · `bun scripts/local-gate.mjs` → **`local-gate: PASS — 21 step(s) in 474s`** · crate suite `bun run test` → 94/94 suites, exit 0 (embedding env unset, as leg 1 recorded).
- **P5** — 2026-12-03 (relay leg 2), the six fixes are written and **parked unverified** in `git stash stash@{0}`: the carrier walk through `readJson` with symlink and binary refusal, the `lstatSync` directory check, the per-namespace ordinal + `ordinalFault`, `measureCommitAt`/`measureWorktree` behind a memoizing measurer, and `rangeFault`. Verification stopped because this session's `spawnSync` output is inconsistent between process shapes (the same unmodified function returns a fault string from `bun <script>` and `null` from `bun test`; `git merge-base --is-ancestor HEAD HEAD` returns 128 from `spawnSync` in this checkout and 0 from the shell) — a green run here would not be evidence, and bending the product to satisfy a sandbox probe is the wrong repair. Relay baton set to `Needs help`.

- **F1** — 2026-12-04 · fold `ef18cdd40` — the per-namespace ordinal: `ordinalFault` numbers each delta inside its own `unit`+`event` sequence (no hole, no duplicate, never the directory's global sort), and the carrier's delta files were renamed to their own ordinals (`abe213234`, `70d6771a6`). The suite case (`missing the ordinal 2`, `duplicate`) pins the sequence.
- **F2** — 2026-12-04 · fold `ef18cdd40` — the carrier read walks `readJson`: a malformed `base.json` or delta produces one `CORPUS DELTA REJECTION — …: not JSON` line on stdout (exit 1), never a `ReferenceError`; the suite case asserts `run.stderr === ""` with a verdict line on stdout.
- **F3** — 2026-12-04 · fold `111a45a2c` — the owner-decided restatement of the frozen packet-home assertion against `buildManifest`'s real walk over a two-tree fixture (neither `.pi-web/**` nor `.agentic-workflow/**` signed, a real carrier signed) plus a literal path-parse predicate; proven stronger by reintroducing the defect (two assertions fail). The `approval` row is `decisions.md` `path-protection-records@1`.
- **F4** — 2026-12-04 · fold `ef18cdd40` — `readCarrier` refuses a symlinked `base.json`/`deltas` before reading (the carrier is committed content, never a pointer outside the tree); the suite's out-of-tree symlink case fails the check instead of satisfying it.
- **F5** — 2026-12-04 · fold `ef18cdd40` — the memoizing `measurer`: each distinct commit scanned once via `git archive` into a temp tree, the working tree once per run; the suite case pins one scan per delta endpoint and one worktree read.
- **F6** — 2026-12-04 · fold `ef18cdd40` — a missing `deltas/` directory is a refusal (`the delta directory is missing — an empty carrier is declared, never missing`), never a silent zero-delta pass.
- **F7** — 2026-12-04 · fold `bec55449b` — a `deltas` path that is a regular file refuses (`is not a directory — an empty carrier is declared, never missing`) instead of reading as zero deltas and passing.
- **F8** — 2026-12-04 · fold `bec55449b` — the walk `lstat`s each entry inside `deltas/`: a symlinked individual delta file is refused by name and skipped, never read.
- **F9** — 2026-12-04 · fold `bec55449b` — `rangeFault` enforces the range runs forward (`before` must be an ancestor of `after`); the persist delta's inverted shas were re-ranged onto the re-frozen base (`c2d3ec0ad`), where the declaration is 0/0 and both endpoints measure 1197/209.
- **F10** — 2026-12-04 · fold `38b8ab11b` — the packet-path sweep's predicate is per-line: one line citing both the host root and the `relays` segment is a path use regardless of spelling, so a bare `".pi-web/relays"` literal, a single-quoted string and a `path.join(".pi-web", "relays", …)` call are all offenders (red first at `f64319f9b`); the shipped tree still cites none.
- **F11** — 2026-12-04 · fold `c2d3ec0ad` — the carrier README's disjointness section teaches its own per-`unit`+`event` namespace ordinal rule (the global-sort wording is deleted); the folded rows stay tracked by the sweep declaration in `P6`'s entry.
- **F13** — 2026-12-04 · fold `c2d3ec0ad` — the fold-1 delta's own rationale names its own event: the declaration of the fold, 0/0 because the fold's rows stay open until their own fold-2 delta declares them; the false "parked" sentence is gone.

- **E21** — 2026-12-04 (fold), the corrections and folds run: `bun test scripts/corpus-delta-check.test.mjs` → 22 pass / 0 fail; `bun scripts/corpus-delta-check.mjs --check` → `verdict: PASS` (4 deltas, 1210/209); `bun test scripts/findings-corpus.test.mjs` → 17 pass / 0 fail; `node --test` on all three → same; `bun test test/relay-packet-home.test.mjs` (crate) → 7 pass / 0 fail. Red-first runs observed: `47a69d95d` (signed counts, `not a non-negative integer`), `f64319f9b` (sweep shapes, 1 fail).

- **P6** — 2026-12-04 (fold), the relay's hand-off decision was taken in this lane: complete the fix-now rows in place — F1–F11 and F13 folded (the rows above), F12 `BLOCKED` on an owner decision (re-cut `ef18cdd40`'s in-file additions into a test-first commit while the branch is unpushed, IR2 consent needed — or file the ceremony defect upstream). Carrier fixed forward: `base.json` re-frozen at `9ca159af7` (counts measured there, unchanged), persist-1 re-ranged, the re-review's 7 rows declared (`review-2`), the README rewrites landed — then next: fold-2 delta populates this fold's own event.
- **D7** — 2026-12-04 (owner decision, in-session): F12's disposition is **file the ceremony defect upstream** — issue [#806](https://github.com/gtrabanco/agentic-workflow/issues/806) reports the `red-first.mjs` in-file-additions blindness (the gate derives each pair's evidence from the files' introducing commits only, so a suite grown inside its implementation commit verifies PASS). The in-place re-cut of `ef18cdd40` is declined: the branch is published and IR2 forbids an agent rewriting it without explicit consent. The F12 row stays OPEN until #806's correction lands — then this unit's row closes citing it.

swept: /position among the sorted delta filenames/ → expected 0 in .agentic-workflow/corpus-deltas/**

- **E22** — 2026-12-04 (fold), `runner dimension-regression --base 9ca159af7f3caacfdafb1e46712d03e3a50161b0` · exit 0 · `base | 9ca159a · 22 dimensions · head | 22 dimensions · changed review surfaces 1 (docs/workflow/GATE_INVENTORY.md, this unit's own row) · verdict | clean` — the review-surface edit this unit's gate inventory row made re-verifies with no dimension drift.
- **E23** — 2026-12-04 (close-out), the pre-push gate over the fold range: two wiring defects found and repaired red-first (the `pushBase` step refusing the gate's `--remote` flag — red `cc6b48e03`, green `3ab7b8614`) and the dimension-regression evidence line (E22) — then the push landed the branch (`5d078d81f`) and PR [#805](https://github.com/gtrabanco/agentic-workflow/pull/805) opened with `Closes #799`.
- **E24** — 2026-12-04 (P10), `runner roadmap rowUpsert` row 801 → `done · [#805](https://github.com/gtrabanco/agentic-workflow/pull/805)` (the issue cell stays `#799`, the known-issue off-by-one pairing closed with it) · receipt pass · `runner docs-generate --check` exit 0 · `runner roadmap-settle` → `verdict: PASS · violations: 0`.
- **E25** — 2026-12-04 (close-out), the second push-gate repair: the hook's update-push base is the remote tip, and the check bound every delta's shim leg to it — every already-published delta refused (`already inside the integrated base`). The shim leg now binds to the carrier's own base; the push range is reported, never binding (red `f203bbcbe` → green, suite 24/0 both runtimes; `--check --base <remote-tip>` → PASS).

- **V3** — 2026-12-04 (review-change cycle 1 at HEAD ec2f1dddbf9883e935d9d2542640c4391ee3b38d), the final review-change run the lane owes: five isolated subagent passes (review-code / review-security / review-perf / review-verify / review-brand, spawn `inline` per `resolve-passes@1` floor) over `git diff main...HEAD` (51 files, reviewed HEAD ec2f1ddd) plus the inline api-ergonomics axis (no finding; design/a11y/seo n/a — no UI/web surface), the verify pass's table was not retrievable from its runner after completion so its checks re-ran inline at the orchestrator model (that route's limit). Confirmed candidates persisted as rows above: **F13** CRITICAL perf — the real-tree case's bun run timed out twice at review HEAD (`[5015.69ms]`, `[5020.17ms]`, 23 pass / 1 fail; `node --test` passes the same case in ~9.4s) and `scripts/test-timeout-allowlist.json` has no row for the file despite the measured cost (the gate's step runs the suite bun-first, so the red state is the primary runtime's); **F14** WARNING workflow — the SPEC's O5 obligation recites a count the delivered code no longer produces (`rg -c "assert.equal\(corpus.(findings.length|reviewMarks)," scripts/findings-corpus.test.mjs` = 4 at review HEAD, not the recited 0 — `:199-200` are the computed-expectation asserts, which the pattern cannot distinguish from the pinned-literal class it means to refuse). SEV pair routing: fix-now rows F13 (fold: declare the measured allowance in `scripts/test-timeout-allowlist.json`) and F14 (fold: repair the O5 recital or the predicate) → **REVIEW-FAIL** (2 fix-now rows open), fold both then re-run `/review-change` on the changed head before `/audit-pr`.
## Log

- **L1** — 2026-12-03, the request, verbatim:
  ```
  --from-issue #799
  ```
- **E1** — 2026-12-03, `runner forge-read issue 799 --comments` · exit 0 · issue "NEW FEATURE: declared-delta corpus pins …", labels `promoted,feature`, 0 comments.
- **E2** — 2026-12-03, `runner memory probe` · exit 0 · `MEMORY PROBE — degraded` (session-ambiguity down — recorded as a known pre-existing issue, kept working).
- **E3** — 2026-12-03, `runner ceremony tier classify` · exit 0 · tier `standard` (verbatim in § Risk tier).
- **E4** — 2026-12-03, `runner unit-route --triage 801-delta-corpus-pins` · exit 0 · the Triaged steps block above (pasted verbatim).
- **E5** — 2026-12-03, `buildCorpus(ROOT, { resolveFold: () => null })` via bun one-liner · exit 0 · `{findings:1197, reviewMarks:209, legacyLedgers:56, foldAnnotated:229, units:316, unparsable:0}` — equals the frozen pin.
- **E6** — 2026-12-03, `git archive HEAD docs → buildCorpus(/tmp)` · exit 0 · 1197/209 reproduced; `git cat-file -p <sha>:docs/features/801-delta-corpus-pins/SPEC.md` resolves (D4's measurement basis confirmed; temp tree removed).
- **D6** — Q4 closed (relay legs, product-owned packet home, S7 re-scope) — decisions.md.
- **P1** — 2026-12-03, unit opened: pre-spec, unit doc, decisions.md, triage pasted · ec2ecf1c8.
- **E8** — 2026-12-03, `runner phase-lint docs/features/801-delta-corpus-pins/SPEC.md` · exit 0 · `verdict PASS` (P1–P10, 6/6 each) after three BLOCKED iterations were repaired (task splits, validator outcome anchors).
- **P2** — 2026-12-03, design/plan fused pass done (sources.md, decisions.md D3–D6, Tasks P1–P10, both planning ledgers cut, path protection) · 9ddd9a516.

- **E9** — 2026-12-03 (relay leg 1), `bun test scripts/corpus-delta-check.test.mjs` · RED first: exit 1, `Cannot find module './corpus-delta-check.mjs'` (the suite committed alone at 492c453f0) · GREEN after P2: 12 pass / 0 fail (4.19s).
- **E10** — 2026-12-03 (relay leg 1), `bun scripts/corpus-delta-check.mjs --check` · exit 0 · `corpus-delta@1 — declared-delta corpus pins / base: 6e993db / deltas: 1 / expectation: findings 1197 · reviewMarks 209 / measured: findings 1197 · reviewMarks 209 / verdict: PASS`.
- **E11** — 2026-12-03 (relay leg 1), P3 carrier exemption · `git check-ignore -v .agentic-workflow/corpus-deltas/base.json` → exit 1 (tracked, not ignored) · `rg -c "corpus-deltas" .agentic-workflow/.gitignore` → 1.
- **E12** — 2026-12-03 (relay leg 1), P6 the computed pin · `bun test scripts/findings-corpus.test.mjs` → 17 pass / 0 fail · `node --test` same · `rg -c "assert.equal\(corpus.(findings.length|reviewMarks)," scripts/findings-corpus.test.mjs` → 0 (the two remaining hits are the fixture's `1`/`0` asserts at :180-181) · the frozen 1197/56/229/209 block and its ~60-line chain are gone (the diff deletes 292 lines).
- **E13** — 2026-12-03 (relay leg 1), P7 re-scope · `bun test test/relay-packet-home.test.mjs` in `packages/agentic-workflow` → RED first (1 pass / 5 fail, the suite committed alone at 447f19390) then 6 pass / 0 fail · `rg -n "\.pi-web/relays" packages/agentic-workflow/src` → 0 hits · `bun run test` in the crate → exit 0, 94/94 suites (run with this session's `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*`/`NAN_API_KEY` env unset — set, `doc.query`/`doc.hybrid` fail identically on an unmodified tree, so the leak is the session's, not the unit's).
- **E14** — 2026-12-03 (relay leg 1), P8 gate registration · `bun test scripts/local-gate.test.mjs` → 66 pass / 0 fail · `rg -n "corpus-delta-check" scripts/local-gate.mjs` → 2 (the step row and the DEPS row) · `scripts/release-workflows.test.mjs` 32 pass after the id joined its list.
- **E15** — 2026-12-03 (relay leg 1), P9 whole-unit gate · `bun scripts/local-gate.mjs` → `local-gate: PASS — 21 step(s) in 507s`, the new `corpus-delta-check` step included. Two reds found and repaired before the green: the guide-inventory budget (machineLines 101 → 102, the exact boundary the row spends) and the reading-coverage ledger (this unit's pre-spec row).
- **P3** — 2026-12-03 (relay leg 1), P1–P9 landed: 492c453f0 (red suite) · 6e993db07 (the check) · 9f83cfd0f (carrier + README) · 4599a6474 (computed pin) · fd63fcd02 (gate step) · 8e9353605 (packet home, crate) · f3789eca6 (workspace surfaces + fixtures) · 681a68590 (inventory/roadmap/changeset/projections) · 4d0fe51c5 (the journal original the 798 correction chain names, cherry-picked from `origin/docs/audit-docs-fixes` — the carrier lint refused without it on this head).
- **P4** — 2026-12-03 (relay leg 1), relay packet `status.md` refreshed and a log entry appended before hand-off.
- **V1** — 2026-12-03 (relay leg 2), the relay's final coherence review, attempt 1 of 3: five isolated passes (`review-code`, `review-security`, `review-perf`, `review-verify`, `review-workflow`) over `git diff 9ca159af7...7a3e74d729`; `review-spec-drift` lost to a provider 401 and its coverage work done here; design/a11y/brand/seo skipped as inapplicable. Verdict **FAIL**, six confirmed findings (F1–F6 above), one candidate refuted (the verify pass's claim that E9 described a run that only passes on a populated tree — `bun test scripts/corpus-delta-check.test.mjs` in a fresh `git clone --no-local` at `9f83cfd0f` → 12 pass / 0 fail in 3.34 s, so E9 stands).
- **E16** — 2026-12-03 (relay leg 2), `bun test scripts/corpus-delta-check.test.mjs` · RED first: `SyntaxError: Export named 'measureRange' not found` under bun, the same module failure under `node --test` (the six new cases committed alone at `8841b5b94`) · the intended green is **not recorded**: the implementation is parked unverified, see P5.
- **V2** — 2026-12-03 (relay leg 2), the delta re-review (attempt 2 of 3) over `8841b5b94..111a45a2c`: `review-code` FAIL (4 findings: F7 deltas-as-a-file passes, F8 a symlinked delta file is read, F9 an inverted range is accepted, F10 the literal sweep evades three shapes), `review-workflow` FAIL (3 findings: F11 the carrier README still teaches the global-sort rule, F12 the two new cases share their implementation commit, F13 the fold delta's rationale is false), `review-verify` still running when the leg recorded this. Every finding reproduced independently in-leg before being written down (the inverted range by `git merge-base`, F7 by cloning and swapping `deltas/` for a file).
- **E20** — 2026-12-03 (relay leg 2), the corrections at `ef18cdd40` + F3 at `111a45a2c` · suite 19/19 on both runtimes, crate 94/94, gate PASS 21 steps in 474s (E17–E19) · the re-review still refused the result, so E17–E19 do **not** close F7–F13: they are new, narrower defects in the corrections themselves.
- **E17** — 2026-12-03 (relay leg 2, second attempt), the corrections · `bun test scripts/corpus-delta-check.test.mjs` → **19 pass / 0 fail** under bun and **19 pass / 0 fail** under `node --test` · `bun scripts/corpus-delta-check.mjs --check` → **PASS**, `expectation findings 1203 · reviewMarks 209 = measured` · `bun scripts/corpus-delta-check.test.mjs`'s two earlier reds were the leg's own test data, not the code: the off-branch fixture put `before` inside the push range (the rule needs BOTH endpoints unreachable), and the persist delta was measured from `ec2ecf1c8`, a commit BEFORE the carrier base, which the fixed range rule correctly refused.
- **E18** — 2026-12-03 (relay leg 2), F3 restated (owner decision) · `bun test test/relay-packet-home.test.mjs` in `packages/agentic-workflow` → 6 pass / 0 fail · the assertion now walks a two-tree fixture through the receipt's real `buildManifest` (a carrier is signed, neither `.pi-web/**` nor `.agentic-workflow/**` is) and parses only string literals that are host packet paths · **proof it strengthened rather than narrowed**: reintroducing the defect (`.pi-web/relays` back in `Packet.mjs`) fails **two** assertions, restored after the probe.
- **E19** — 2026-12-03 (relay leg 2), whole-unit gate after the corrections · `bun scripts/local-gate.mjs` → **`local-gate: PASS — 21 step(s) in 474s`** · crate suite `bun run test` → 94/94 suites, exit 0 (embedding env unset, as leg 1 recorded).
- **P5** — 2026-12-03 (relay leg 2), the six fixes are written and **parked unverified** in `git stash stash@{0}`: the carrier walk through `readJson` with symlink and binary refusal, the `lstatSync` directory check, the per-namespace ordinal + `ordinalFault`, `measureCommitAt`/`measureWorktree` behind a memoizing measurer, and `rangeFault`. Verification stopped because this session's `spawnSync` output is inconsistent between process shapes (the same unmodified function returns a fault string from `bun <script>` and `null` from `bun test`; `git merge-base --is-ancestor HEAD HEAD` returns 128 from `spawnSync` in this checkout and 0 from the shell) — a green run here would not be evidence, and bending the product to satisfy a sandbox probe is the wrong repair. Relay baton set to `Needs help`.

- **F1** — 2026-12-04 · fold `ef18cdd40` — the per-namespace ordinal: `ordinalFault` numbers each delta inside its own `unit`+`event` sequence (no hole, no duplicate, never the directory's global sort), and the carrier's delta files were renamed to their own ordinals (`abe213234`, `70d6771a6`). The suite case (`missing the ordinal 2`, `duplicate`) pins the sequence.
- **F2** — 2026-12-04 · fold `ef18cdd40` — the carrier read walks `readJson`: a malformed `base.json` or delta produces one `CORPUS DELTA REJECTION — …: not JSON` line on stdout (exit 1), never a `ReferenceError`; the suite case asserts `run.stderr === ""` with a verdict line on stdout.
- **F3** — 2026-12-04 · fold `111a45a2c` — the owner-decided restatement of the frozen packet-home assertion against `buildManifest`'s real walk over a two-tree fixture (neither `.pi-web/**` nor `.agentic-workflow/**` signed, a real carrier signed) plus a literal path-parse predicate; proven stronger by reintroducing the defect (two assertions fail). The `approval` row is `decisions.md` `path-protection-records@1`.
- **F4** — 2026-12-04 · fold `ef18cdd40` — `readCarrier` refuses a symlinked `base.json`/`deltas` before reading (the carrier is committed content, never a pointer outside the tree); the suite's out-of-tree symlink case fails the check instead of satisfying it.
- **F5** — 2026-12-04 · fold `ef18cdd40` — the memoizing `measurer`: each distinct commit scanned once via `git archive` into a temp tree, the working tree once per run; the suite case pins one scan per delta endpoint and one worktree read.
- **F6** — 2026-12-04 · fold `ef18cdd40` — a missing `deltas/` directory is a refusal (`the delta directory is missing — an empty carrier is declared, never missing`), never a silent zero-delta pass.
- **F7** — 2026-12-04 · fold `bec55449b` — a `deltas` path that is a regular file refuses (`is not a directory — an empty carrier is declared, never missing`) instead of reading as zero deltas and passing.
- **F8** — 2026-12-04 · fold `bec55449b` — the walk `lstat`s each entry inside `deltas/`: a symlinked individual delta file is refused by name and skipped, never read.
- **F9** — 2026-12-04 · fold `bec55449b` — `rangeFault` enforces the range runs forward (`before` must be an ancestor of `after`); the persist delta's inverted shas were re-ranged onto the re-frozen base (`c2d3ec0ad`), where the declaration is 0/0 and both endpoints measure 1197/209.
- **F10** — 2026-12-04 · fold `38b8ab11b` — the packet-path sweep's predicate is per-line: one line citing both the host root and the `relays` segment is a path use regardless of spelling, so a bare `".pi-web/relays"` literal, a single-quoted string and a `path.join(".pi-web", "relays", …)` call are all offenders (red first at `f64319f9b`); the shipped tree still cites none.
- **F11** — 2026-12-04 · fold `c2d3ec0ad` — the carrier README's disjointness section teaches its own per-`unit`+`event` namespace ordinal rule (the global-sort wording is deleted); the folded rows stay tracked by the sweep declaration in `P6`'s entry.
- **F13** — 2026-12-04 · fold `c2d3ec0ad` — the fold-1 delta's own rationale names its own event: the declaration of the fold, 0/0 because the fold's rows stay open until their own fold-2 delta declares them; the false "parked" sentence is gone.

- **E21** — 2026-12-04 (fold), the corrections and folds run: `bun test scripts/corpus-delta-check.test.mjs` → 22 pass / 0 fail; `bun scripts/corpus-delta-check.mjs --check` → `verdict: PASS` (4 deltas, 1210/209); `bun test scripts/findings-corpus.test.mjs` → 17 pass / 0 fail; `node --test` on all three → same; `bun test test/relay-packet-home.test.mjs` (crate) → 7 pass / 0 fail. Red-first runs observed: `47a69d95d` (signed counts, `not a non-negative integer`), `f64319f9b` (sweep shapes, 1 fail).

- **P6** — 2026-12-04 (fold), the relay's hand-off decision was taken in this lane: complete the fix-now rows in place — F1–F11 and F13 folded (the rows above), F12 `BLOCKED` on an owner decision (re-cut `ef18cdd40`'s in-file additions into a test-first commit while the branch is unpushed, IR2 consent needed — or file the ceremony defect upstream). Carrier fixed forward: `base.json` re-frozen at `9ca159af7` (counts measured there, unchanged), persist-1 re-ranged, the re-review's 7 rows declared (`review-2`), the README rewrites landed — then next: fold-2 delta populates this fold's own event.
- **D7** — 2026-12-04 (owner decision, in-session): F12's disposition is **file the ceremony defect upstream** — issue [#806](https://github.com/gtrabanco/agentic-workflow/issues/806) reports the `red-first.mjs` in-file-additions blindness (the gate derives each pair's evidence from the files' introducing commits only, so a suite grown inside its implementation commit verifies PASS). The in-place re-cut of `ef18cdd40` is declined: the branch is published and IR2 forbids an agent rewriting it without explicit consent. The F12 row stays OPEN until #806's correction lands — then this unit's row closes citing it.

swept: /position among the sorted delta filenames/ → expected 0 in .agentic-workflow/corpus-deltas/**

- **E22** — 2026-12-04 (fold), `runner dimension-regression --base 9ca159af7f3caacfdafb1e46712d03e3a50161b0` · exit 0 · `base | 9ca159a · 22 dimensions · head | 22 dimensions · changed review surfaces 1 (docs/workflow/GATE_INVENTORY.md, this unit's own row) · verdict | clean` — the review-surface edit this unit's gate inventory row made re-verifies with no dimension drift.
- **E23** — 2026-12-04 (close-out), the pre-push gate over the fold range: two wiring defects found and repaired red-first (the `pushBase` step refusing the gate's `--remote` flag — red `cc6b48e03`, green `3ab7b8614`) and the dimension-regression evidence line (E22) — then the push landed the branch (`5d078d81f`) and PR [#805](https://github.com/gtrabanco/agentic-workflow/pull/805) opened with `Closes #799`.
- **E24** — 2026-12-04 (P10), `runner roadmap rowUpsert` row 801 → `done · [#805](https://github.com/gtrabanco/agentic-workflow/pull/805)` (the issue cell stays `#799`, the known-issue off-by-one pairing closed with it) · receipt pass · `runner docs-generate --check` exit 0 · `runner roadmap-settle` → `verdict: PASS · violations: 0`.
- **E25** — 2026-12-04 (close-out), the second push-gate repair: the hook's update-push base is the remote tip, and the check bound every delta's shim leg to it — every already-published delta refused (`already inside the integrated base`). The shim leg now binds to the carrier's own base; the push range is reported, never binding (red `f203bbcbe` → green, suite 24/0 both runtimes; `--check --base <remote-tip>` → PASS).

## Next

P1–P9 landed, the review findings folded (F1–F11 + F13; F12's root — the `red-first.mjs` in-file-additions blindness — filed upstream as [#806](https://github.com/gtrabanco/agentic-workflow/issues/806) per the owner's D7 disposition), the roadmap row settled to `done · [#805]`. **Owed: `/review-change 801-delta-corpus-pins`** — the PR's review receipt does not exist yet (the relay's review passes were evidence, not the SHA-bound `review-change` receipt), and `/audit-pr` is the terminal merge gate only once that receipt verifies current at the PR head.

## References

- Issue [#799](https://github.com/gtrabanco/agentic-workflow/issues/799) — the request (the PR closes it via `Closes #799`).
- Roadmap: `docs/ROADMAP.md` § Features, row 801 (`delta-corpus-pins`) — registered to this unit; its issue cell corrected to `#799` at the docs step (see Known pre-existing issues).
- Pre-spec: `docs/pre-spec/2026-12-03-799-declared-delta-corpus-pins.md`.
- Issue [#437](https://github.com/gtrabanco/agentic-workflow/issues/437) — the findings corpus and its mechanics (the counters being pinned; dependency).
- Cited only (no coupling): #498 / #630 — the shared-merge class registry is deliberately NOT extended; disjoint new files need no driver.
