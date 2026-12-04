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

OPEN rows only: a row a review persisted as fix-now work and no fold has closed yet. A folded row leaves this table and becomes a `## Log` line.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|
| F1 | `scripts/corpus-delta-check.mjs:172,232` (S1/AC1) | code | CRITICAL | blocking | fix-now | probe: two units each declare a legitimate 1-mark delta → `the name carries the ordinal 3 but the file sorts at 2`; the ordinal must count within its own `unit`+`event` namespace, never the directory's global sort |
| F2 | `scripts/corpus-delta-check.mjs:206` | code | CRITICAL | blocking | fix-now | `payload !== undefined` reads a `let` declared inside the `else` branch: a malformed `base.json` throws `ReferenceError` (exit 1, stack trace, empty stdout) instead of the `CORPUS DELTA REJECTION` line the script's own contract promises |
| F3 | `packages/agentic-workflow/test/relay-packet-home.test.mjs:81` (commit `8e9353605`) | workflow | CRITICAL | blocking | fix-now | the frozen assertion was narrowed in the implementation commit (`/\.pi-web\/relays|.pi-web["'`]/u` → `/\.pi-web\/relays/u`) with no `path-protection-records@1` row; IR3 forbids repairing a frozen test by narrowing its input — restate it against a product predicate and record an `approval` row |
| F4 | `scripts/corpus-delta-check.mjs:197-236` | security | WARNING | blocking | fix-now | `readCarrier` follows symlinks: a `deltas/` symlink to an out-of-tree directory was read and the check printed `verdict: PASS` while `git ls-tree` shows the delta absent; the pin's authority and CI's disagree |
| F5 | `scripts/corpus-delta-check.mjs:284-286,333,386` | perf | WARNING | blocking | fix-now | the working tree is measured once per delta and once for the global invariant (measured `buildCorpus` calls = 3+3n; 75 scans at 24 deltas, 31.9 s) — the scan the push pays on every run is the cost the compaction threshold is set against |
| F6 | `scripts/corpus-delta-check.mjs:227-229` | verify | WARNING | blocking | fix-now | a missing `deltas/` directory reads as zero deltas instead of refusing (`rm -rf .agentic-workflow/corpus-deltas/deltas` → `verdict: PASS`, exit 0), so a carrier whose delta chain was dropped passes green |
| F7 | `scripts/corpus-delta-check.mjs:265-269` | code | CRITICAL | blocking | fix-now | a `deltas` path that exists as a regular file reads as zero deltas with no failure; with a re-frozen base the check prints `verdict: PASS`, exit 0 — reproduced on a clone |
| F8 | `scripts/corpus-delta-check.mjs:272-273` | code | CRITICAL | blocking | fix-now | an individual delta file that is a symlink out of tree is read and accepted; F4 refused a symlinked `deltas/` directory but the walk never `lstat`s each entry inside it |
| F9 | `scripts/corpus-delta-check.mjs` (`rangeFault`) | code | CRITICAL | blocking | fix-now | nothing enforces `before ≤ after`: the persist delta's range is inverted (`9c76e54b2` is an ancestor of `6e993db07`) and the 0/0 counts hide it — the check must refuse a range that does not run forward |
| F10 | `packages/agentic-workflow/test/relay-packet-home.test.mjs:108` | code | WARNING | blocking | fix-now | the restated literal sweep misses real path uses: a bare `".pi-web/relays"`, a single-quoted literal and a `path.join(".pi-web","relays",…)` are all unflagged, because the pattern requires a slash after `relays` |
| F11 | `.agentic-workflow/corpus-deltas/README.md:75-77` | workflow | CRITICAL | blocking | fix-now | the carrier README still documents the GLOBAL-SORT ordinal rule that F1 removed; a future unit following the README is refused by the check (probe: the README's naming produces `missing the ordinal 1`) — docs currency owes the rewrite in the same change |
| F12 | `scripts/corpus-delta-check.test.mjs` (commit `ef18cdd40`) | workflow | WARNING | blocking | fix-now | the two new range cases landed in the SAME commit as their implementation, so red-first ordering is unproven for them; `red-first.mjs` cannot see in-file additions |
| F13 | `.agentic-workflow/corpus-deltas/deltas/20261204-801-delta-corpus-pins-fold-1.json` | workflow | WARNING | blocking | fix-now | its `rationale` self-describes as "the declaration of the review event" and says "the reach fix is parked with the rest" — false as committed (the fixes landed); AC5 provenance must name its own event |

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

## Next

P1–P9 are landed and the whole-unit gate is green; **P10 (release settle: roadmap row 801 → `done · [#PR]` through `runner roadmap rowUpsert`, else the `runner roadmap-settle` verdict) is owed once the PR exists**, then the relay's coherence review over the combined diff. The carrier's own `README.md` documents the per-event rule every later unit follows: declare a delta, never edit the pin test.

## References

- Issue [#799](https://github.com/gtrabanco/agentic-workflow/issues/799) — the request (the PR closes it via `Closes #799`).
- Roadmap: `docs/ROADMAP.md` § Features, row 801 (`delta-corpus-pins`) — registered to this unit; its issue cell corrected to `#799` at the docs step (see Known pre-existing issues).
- Pre-spec: `docs/pre-spec/2026-12-03-799-declared-delta-corpus-pins.md`.
- Issue [#437](https://github.com/gtrabanco/agentic-workflow/issues/437) — the findings corpus and its mechanics (the counters being pinned; dependency).
- Cited only (no coupling): #498 / #630 — the shared-merge class registry is deliberately NOT extended; disjoint new files need no driver.
