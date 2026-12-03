---
# Uncomment and set the keys the unit needs; until type/scope are set, the readers fall back to the folder
# (type) and to the requirement count (scope).
type: feature
scope: standard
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

## Acceptance criteria

Induced from the issue's own acceptance criteria (quoted verbatim below; the numbers are the issue's — S6's `reviewMarks 201` consults the test's current frozen arithmetic at E-line time, since the pin test measures `209` at the current head, reading `b201 + this branch's marks`).

- **AC1** — "Two concurrent units each declaring their own delta produce disjoint files — zero conflicting hunks in `scripts/findings-corpus.test.mjs`; post-merge, the test computes the joined expectation and the push gate passes with **no edits to the test file**."
- **AC2** — "A delta declaring `+3` where the scanner measures `+2` fails the push gate with a message naming both numbers (declared vs measured) and the delta file."
- **AC3** — "A real corpus change with no declared delta fails the same gate (the exact-equal property is preserved — it only becomes computed instead of frozen)."
- **AC4** — "A delta file missing any closed field, citing an unresolvable sha, or holding digests that do not match the named carrier rows fails closed (suite covers each)."
- **AC5** — "The legacy comment chain's provenance survives: each delta file records the unit, the event, and the rationale text today's re-pin blocks carried."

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
- No changes to `packages/agentic-workflow` (the crate's `findings-corpus` reader is consumed as-is), the skills tree, `template/`, or `.github/`.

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

## Tasks

Cut at plan (plan step appends the `P1…Pn` bullets with validators, `Implements:` links and the phase split).

### Planning evidence

One row per Engineering claim (the closed column order and vocabularies are owned by `skills/pre-execution-review/references/LEDGERS.md`). Embedded here for XS/S units; for M/L the ledger lives in the unit folder's `planning-evidence.md` and this section names it instead — never both.

### Obligations

One row per normative behaviour, compatibility invariant, affected use case, and required failure state. Embedded here for XS/S units; for M/L the ledger lives in the unit folder's `planning-obligations.md` and this section names it — never both. Rows are appended at plan.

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

## Log

- **L1** — 2026-12-03, the request, verbatim:
  ```
  --from-issue #799
  ```
- **E1** — 2026-12-03, `runner forge-read issue 799 --comments` · exit 0 · issue "NEW FEATURE: declared-delta corpus pins …", labels `promoted,feature`, 0 comments.
- **E2** — 2026-12-03, `runner memory probe` · exit 0 · `MEMORY PROBE — degraded` (session-ambiguity down — recorded as a known pre-existing issue, kept working).
- **E3** — 2026-12-03, `runner ceremony tier classify` · exit 0 · tier `standard` (verbatim in § Risk tier).
- **E4** — 2026-12-03, `runner unit-route --triage 801-delta-corpus-pins` · exit 0 · the Triaged steps block above (pasted verbatim).
- **P1** — 2026-12-03, unit opened: pre-spec, unit doc, decisions.md, triage pasted · <commit sha>.

## Next

Triage: paste the catalog's triaged steps block, then run the fused design/plan pass.

## References

- Issue [#799](https://github.com/gtrabanco/agentic-workflow/issues/799) — the request (the PR closes it via `Closes #799`).
- Roadmap: `docs/ROADMAP.md` § Features, row 801 (`delta-corpus-pins`) — registered to this unit; its issue cell corrected to `#799` at the docs step (see Known pre-existing issues).
- Pre-spec: `docs/pre-spec/2026-12-03-799-declared-delta-corpus-pins.md`.
- Issue [#437](https://github.com/gtrabanco/agentic-workflow/issues/437) — the findings corpus and its mechanics (the counters being pinned; dependency).
- Cited only (no coupling): #498 / #630 — the shared-merge class registry is deliberately NOT extended; disjoint new files need no driver.
