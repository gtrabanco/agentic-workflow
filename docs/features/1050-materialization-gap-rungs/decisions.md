# decisions.md — unit 1050 materialization-gap-rungs

Append-only decision and open-question record (the unit folder's `decisions.md`
carrier; `open-questions@1` rows appended by the lane, resolved in place with
their answer — never rewritten to silently adopt one).

The ask backlog closed empty — every claim was settled by provenance (the
issue's own words, the tree, the docs) or by a dated assumption; no question
blocks. The `open-questions@1` ledger stands with zero rows:

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
```

Resolutions:

| Asked | Resolution |
|---|---|
| none — no questions: every claim was settled by provenance or research | — the issue answers the mechanism, the vocabulary owner and the local rungs; the design residuals below are cheap-to-change defaults recorded as D-rows with their reasons |

## Decisions

- **D1 (2026-12-23) — unit folder name.** The branch names the slug
  (`feat/1050-materialization-gap-rungs`); the folder follows it
  (`docs/features/1050-materialization-gap-rungs/`). Authority: the lane's
  folder-table convention + the worktree the owner created.
- **D2 (2026-12-23) — shape `spec-by-reference`, `scope: medium`.** The issue's
  scope (schema bump + new crate surface + skill/docs revision + fixture
  suites) prices above `small`'s compressed lane and below `large`'s multi-wave
  shape. Authority: the lane's size table; the pre-spec's non-goals bound it.
- **D3 (2026-12-23) — questions: none at pre-spec.** Every checklist row is
  answered by the request's own words, the tree or the docs (receipts in the
  pre-spec); the rung-modeling decision is design-tier, resolved by D5 below;
  nothing else survived the provenance tier. Authority:
  `references/ELICITATION.md` boundary. *unit-only*
- **D4 (2026-12-23) — command name `materialize-audit`.** The issue's own
  example, adopted: `materialize` is taken by the verification-materialization
  service (help.ts `materialize:`), the sweep is a distinct *audit-shaped*
  read-only sensor, and `materialize-audit` composes the two without colliding
  with any closed-table key (checked against `runner-commands.ts`'s dispatch
  order). The runner grammar is the closed table; the name lands there, in
  help.ts and the crate README row in the same change. *unit-only*
- **D5 (2026-12-23) — rung modeling: a new candidate field, kinds unchanged.**
  The rung is an *attribute of a candidate* ("which cheapest-sufficient
  mechanism would carry it"), not a new kind of candidate;
  `MATERIALIZATION_CANDIDATE_KINDS` (4 values, published) stays untouched and
  `MATERIALIZATION_RUNGS` ships as its own closed const — R1
  `existing-gate`, R2 `published-vocabulary`, R3 `new-suite-gate`, R4
  `soft-by-design-prose` — with the candidate table gaining a `rung` cell.
  `skipped` composes: a skipped row carries no rung (admission precedes
  classification). Authority: the issue's S4 wording ("a published
  `MATERIALIZATION_RUNGS` schema-export **+ candidate field**"), IR1/IR11
  (one vocabulary, one owner), and `normative-surfaces@1` (schema-export rows
  are the machine surface). *unit-only*
- **D6 (2026-12-23) — prose-sourcing declaration home: the target's own agent
  guide, config-free.** A target declares where its convertible prose lives and
  where carriers land in its `AGENTS.md` using the slots the guide already
  owns: the documentation map names the prose sources; the charter's
  `Architectural boundaries` slot and `Working rules` name carrier
  destinations. The sweep reads those declared slots and reports the honest
  `n/a` when nothing is materially declared. No new config key: a key whose
  only consumer is one sensor is not config (CONFIG.md "Adding a config key"
  question 1). Non-negotiable 1 is enforced by the suite: a declared-nothing
  fixture → the `n/a` receipt; a declared fixture → swept. *unit-only*
- **D7 (2026-12-23) — shrinking-only baseline lives in the sweep receipt,
  not a second gate.** The baseline is a declared receipt section (`baseline:`
  rows), and the failing state — a baseline entry that no longer violates its
  rule — is reported by the sweep's own run, never a new gate class (the
  no-second-receipt rule #808's report set follows). *unit-only*
- **D8 (2026-12-23) — relay seam answer owed to the owner.** The packet is
  bootstrapped and valid; `.pi/agentic-workflow.jsonc` sets
  `relay.seam: "ask"`, so the question — **relay legs** (recommended: the
  branch's own history runs relays — 947, 963, 1045) or **inline
  `/execute-phase 1050-materialization-gap-rungs P1`** — goes to the owner at
  this turn's close, and the turn stops for the answer. *unit-only*

- **D9 (2026-12-23) — relay seam answered: relay legs.** The owner selected
  relay (ask `58d03be5-8e6b-46fb-9f62-c61a95901dae`, 1 of 1 answered) — the
  packet at `.agentic-workflow/relays/1050-materialization-gap-rungs/` moves
  `State: Active`, leg 1 = P1 (schema vocabulary), 5 legs total = 4 phases + 1
  coherence review, the final leg carrying the close-out ladder per the
  relay-next line. Authority: the owner's answer at the `ask` seam (RELAY.md
  §Bootstrap step 4). *unit-only*

## residual-promise@1 (the scaffold tasks' planned consumers)

```text
residual-promise@1
surface | consumer | date | owner
materialize-audit candidate table | follow-up conversion unit (filed from AC1 output at acceptance) | 2026-12-23 | unit/1050-materialization-gap-rungs
MATERIALIZATION_RUNGS vocabulary | product-audit sweep section + the sweep receipt (P2/P3) | 2026-12-23 | unit/1050-materialization-gap-rungs
Enforced-by back-pointer convention | later conversion units (P3 declares it; the follow-up's conversions adopt it) | 2026-12-23 | unit/1050-materialization-gap-rungs
```

Note on D4's early draft: an earlier D4 wrote a `*AA conversions*` reference in
the promised-consumer row; corrected above to "the follow-up's conversions" —
no other unit abbreviation exists.

- **D11 (2026-12-23) — review attempt 1's correction mode for `--guide`: refuse, never honor.** The blocker named two smallest actions (honor the named guide or refuse it); D6 already fixes the declaration home to the target's own `AGENTS.md`, so honoring an alternate path would contradict the unit's own decision — the sweep refuses an explicit `--guide` with exit 2 and a named refusal, and the flag is un-advertised everywhere it was listed (module usage line + `USAGE`, help.ts flags, the crate README row, the RUNNER.md row). The review's pointer2 independence advisory (an R4 row with no bound carrier repeats the rung name as its second pointer) is **not carried** in this batch: carrying it would stop admitting soft-by-design rows entirely and rewrite the AC1 live tally — an admission-contract change the review itself scoped as "if the owner wants it". Recorded as an open advisory for the owner; the delta review judges the blocker correction only. *unit-only*
