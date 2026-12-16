# decisions.md — 865-batch-cohesion-lanes

open-questions@1
id | date | type | question | blocks | search-receipt | options | route
(none — the pre-spec's checklist closed every row from the request, the tree and the recorded #837 probe receipt; the one placement choice the issue leaves open — inside `assignBatches()` vs its own module beside it — is the issue-constrained design step's decision, not an open question: the issue itself pins "one module, one suite, IR11", so the design pass decides it under that constraint)

## Decisions

See the `decision` rows appended above when the design pass records them (newest last).

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | packages/agentic-workflow-schema/test/batch-scheduler.test.mjs | P1 | 2026-12-16 | execute-phase | AC1's red-first pair sets live in the planner's own suite (the surface the unit's Obligation OB4 and Task P1 name). P1 appends the cohesion cases before any implementation exists: the disjoint-token split, the `cohesion-split` row, the hub serialization with the hub named, and the probe's 2-wave batch-1 form. No existing case is edited or relaxed.
```

## Review coercion (relay leg 4, coherence review attempt 1)

- **Attempt 1 — BLOCKER (B1): the cohesion colouring is inverted; a provably disjoint lane never splits and a colliding pair shares one sub-group lane.**
  - Evidence (reproducible, `packages/agentic-workflow/src/batch-scheduler/index.mjs:1651`): `const bucket = buckets.find((group) => group.every((peer) => !shared(number, peer))) ?? buckets[0]` — a member that collides with every open bucket joins `buckets[0]` instead of opening its own; and because the first member joins an empty list, `buckets.find` is always satisfied by the peer-free case, so **new buckets are never created from a collision**. Consequence: with no hub token in the lane, `colour(free)` returns exactly **one** bucket, `groups.length < 2` fires the `continue`, and the lane stays whole — S1 ("token sets are provably disjoint → the plan adds one reason row per subgroup") is not delivered. Reproduced on four disjoint `docs` token-sets (`#10–#13`, no hub): output stays `docs(10,11,12,13)` with kinds `satisfied-inputs,surface-conflict×3`. With a hub present the hub bucket exists, so the lane splits into hub + one fused free bucket — and a **colliding** free pair (`#13,#14` sharing `docs/k.md`) lands in one `docs#2` lane presented as parallel (the very thing S1 forbids). Reproduced: `docs#1(10,11,12) docs#2(13,14,15)` with `#13,#14` sharing a file.
  - Why it slipped: the red-first suite (X1–X4) only covers a lane that **has** a hub or a disjoint free set observed through the hub's split, never a hub-less disjoint lane nor a colliding free pair.
  - Direction (for the correction leg): the colouring must open a new bucket when a member collides with every open one (drop the `?? buckets[0]` fallback, or test buckets in order and push a fresh bucket when none accepts), and the suite must gain a case proving a disjoint lane with no hub still splits and a colliding pair is never placed in one sub-group lane. The `hubCollidesOutside` guard (hub claimant colliding with a free member → lane stays whole) is a separate intended default-off boundary, not the bug.
  - Status: review attempt 1 of at most 3; no correction applied (independence — left to the correction leg).

## Review coercion — correction (relay leg 5, after attempt 1's B1)

- **B1 corrected at `2ea1cb460` (colour A → colour C).** The colouring now joins the first open sub-group a member **COLLIDES** with (that pair serializes inside the lane, ordered) and a member colliding with none opens its own — provably disjoint members land in separate parallel sub-groups (S1). Reproduced: four disjoint `docs` tokens → `docs#1`…`docs#4`; the #837 hub form → `docs#1`(hub) + `docs#2`/`docs#3` singletons.
  - **The blocker's literal direction (`?? buckets[0]` dropped, open a bucket per collision) over-corrects**: it splits a whole hub-less same-surface lane into one bucket per **colliding** member too, renaming the surface `skills/alpha#1`/`#2` and flipping the pre-existing #449/S5 contract (`S5: two issues sharing one surface share one lane`, `D3: soft-ordered`, the `size_hint` aggregate, `B3/S9` tree-root). Verified red on those five before the guard landed. So the correction keeps a **2-member hub-less guard** (`members.length < 3 && untokenizable.length === 0 && hubs.length === 0` → no split), reinstating the whole-lane serial shape for a same-surface pair; a lane with a hub or ≥3 members still splits.
  - **X6's first assertion was wrong and was corrected at `9f6262638` (still red on colour A, before the implementation commit)**: `assert.notEqual(left.lane, right.lane)` demands the colliding pair occupy **different** lanes — but `parallelPairs` presents two same-batch lanes in parallel and would emit a `file-overlap` finding for the pair that shares `docs/k.md` (#854/#509: "a same-lane pair already serializes, so it is never a finding"). The true invariant: a colliding free pair shares ONE serial sub-group lane (ordered), and a disjoint free member is never fused beside them (stands in its own lane). Kept as a red-first correction (suite commit alone observed red on colour A both at `c6ad84f48` and at `9f6262638`) — no assertion weakened.
  - **`parallelPairs` compares a sub-group key by its base surface** (`docs#5` → `docs`): with more sub-groups the old key compare (`docs#5` ≠ an in-flight unit's `docs`) re-presented in-flight units as parallel to a colliding batch-1 lane (file-overlap findings 1 → 5 live, all in-flight vs `docs#3`/`docs#5`). Base-surface compare brings it to 0 and is semantically right (a split lane's sub-groups are provably disjoint and a sub-group shares the declared surface with an in-flight unit).
  - **Documentation currency**: `docs/workflow/TIER_COST.md` § Measured evidence re-measured at `2ea1cb460` (4 waves / 22 batched both sides; 14-member `docs` lane → `docs#5`(5, hub claimants of `GATE_INVENTORY.md`) + 8 collision-free sub-groups; batch-1 widest lane 14 → 5). Live plan `validateBatchPlan` `{ok:true,errors:[]}`, two runs byte-identical, the one remaining finding `prose-native-mismatch` #613 (pre-existing, not this unit).
  - Status: review attempt 1 of 3 used; the correction is landed; **review attempt 2 is the post-correction review re-checking B1 only (plus changed evidence)**.

## Review coercion — attempt 2 (relay leg 6, post-correction review of B1)

- **Attempt 2 — APPROVED at `0c184a4b6`**: the B1 correction is confirmed and no concrete, evidence-backed in-scope blocker remains. Re-checked B1 only, plus changed evidence — not a fresh expanding audit.
  - Colouring (B1): four hub-less disjoint `docs` tokens → `docs#1`…`docs#4` (no finding); a colliding free pair shares one serial sub-group lane, a disjoint free member stands alone; hub-less 2-member disjoint stays whole (`surface-conflict`, the reinstated #449/S5 contract, not a regression); a member colliding mid-bucket joins the bucket it collides with; input order reversed → the same lanes; hub claimants still named in the hub sub-group's detail.
  - Live plan at the tip (`runner batch-scheduler --no-state --json-only`, via the repo's own CLI): `validateBatchPlan` `{ok:true,errors:[]}`, two runs byte-identical, 4 batches / 22 batched, batch-1 widest lane 5 vs pre-pass `51e77ff53` 14 (re-measured with the pre-pass module), **0 `file-overlap` findings**, the only finding `prose-native-mismatch` #613 (pre-existing). 74 `cohesion-split` rows; sub-group keys contiguous; every `#` lane row `cohesion-split` and `lane === row.lane`; the hub sub-group names `docs/workflow/GATE_INVENTORY.md` (its 3 body claimants #972/#1012/#1013 gate the sub-group; untokenizable #838/#891 join it by design — never dropped).
  - Checks at the tip: batch-scheduler suite 120 pass · 0 fail; schema package 1233 pass · 0 fail; `agentic-workflow` package 192 suites pass; `bun scripts/red-first.mjs` PASS; `bun scripts/local-gate.mjs --jobs 2` PASS 23 steps in 346s; `unit-doc validate` `ok:true`; `phase-lint` PASS 6/6; `tests/tier-cost.test.mjs` 22 pass. No test line removed across the unit diff — additive only.
  - Note on the detail wording (not a blocker): a sub-group lane holding a colliding pair says `token-disjoint from the other lanes in this batch` — true across sub-groups (inter-lane disjointness is what S1 claims) and the intra-lane serialization is declared (`serializes after #N`); a hub-less colliding pair is serialized by its own file collision, not by a hub token, so no hub name applies.
  - Status: **review budget 2 of 3 attempts used; attempt 2 APPROVED** — sustain the result, no correction round.

## Assumptions

- assumed 2026-12-16 — P3's module placement: the sub-grouping pass lives beside the #854 overlap pass as its own module boundary in the planner file (`packages/agentic-workflow/src/batch-scheduler/index.mjs`), one module + one suite as the issue pins; splitting it into a separate file under `src/batch-scheduler/` remains available to the executor if the pass exceeds the file's budget — the diff guard judges it at phase time.

## Design/plan journal (fused pass — decision points tagged design (D-*) / plan (P-*))

| point | stage | verdict | evidence |
|---|---|---|---|
| D-placement | design | beside the overlap pass, one module + one suite (issue-constrained; recorded as the dated assumption above) | INV-001, INV-002, CLAIM-002 |
| D-substrate | design | the CANONICAL fixture gains the file-token surface as structured fields the schema validates (AC5), not prose findings — this is what makes the substrate a real cohesion fixture | INV-006, INV-005 |
| D-untokenizable | design | an issue with no file tokens is held to its lane key (serial in its lane), never dropped, never silently parallel — the probe's conservative rule becomes the planner's rule | INV-007, CLAIM-006 |
| D-scope-retirements | design | strictly additive; zero inventory rows at base main; no retirement tasks; no `residual-promise@1` rows needed (every added surface's consumer lands in this same unit) | INV-010 |
| P-order | plan | P1 (red-first suite, observed failing) → P2 (schema vocab + fixture + README) → P3 (planner + probe graduation) → P4 (measured run → TIER_COST) → P5 (#837 comment + status row) → P6 (gate green) — topological: the suite's vocabulary case needs the schema entry only at green time, but the red commit must precede all implementation, so P1 leads | CLAIM-009, INV-013 |
| P-probe-graduation | plan | the #837 probe graduates into `scripts/cohesion-probe.mjs` with its sibling suite in this unit (AC2's condition "if graduating" — the probe reproduced the lift, so it graduates) | INV-007, AC2 |
