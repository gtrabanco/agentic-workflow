# decisions.md — 812-review-system-fold

Append-only. The `open-questions@1` block is the file's readable span (the
marker row opens the first block, before any prose). Decision rows land newest
last, one per question closed, each carrying its scope cell (`decision-scope@1`).

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
Q1 | 2026-12-16 | open-question | Which carrier does the ceremony re-measure report live at (S1)? | every other slice's evidence feeds it and its cadence rule is the fold's standing obligation | sources.md INV-003/004/023/026; greps over packages/agentic-workflow-schema/src/{telemetry,gate-receipt}.ts and docs/workflow/TIER_COST.md | a `runner` subcommand (deterministic, envelope-typed, recomputed per run — matches the crate's sensor family; costs a schema/vocabulary addition) · a docs/research report refreshed per cycle (cheapest to land, matches #814/#836's report-only shape; drifts from the ledger bytes between cycles) · Decide for me · Explain the options | design
Q2 | 2026-12-16 | open-question | Which route does judge-immunity take (S2): a soft-by-design IR row, or a materialization? | the rule's shape decides whether the review step's policy read changes (merge-base) or a finding route is added | sources.md INV-007/012/020; `gh issue view 748` (state OPEN); #809's own three candidates priced; the owner asked for the options explained in practical terms (2026-12-16, ask c1697494) — re-asked with the explanation; the owner reported the explanation did not land (ask a4e00971) — re-asked with a from-scratch concrete explanation in the form | soft-by-design IR row (honest: no offline check separates a legitimate policy change from a self-favoring one today; costs nothing to run) · materialized merge-base policy read (stronger invariant; costs a review-step read change and a receipt field) · materialized `self-supervising-diff` mandatory finding (deterministic detector; costs a scope scan in the review step) · Decide for me · Explain the options | design
Q3 | 2026-12-16 | open-question | Where does the batch-triage wave condition live (S5): skill prose reading the corpus op, or a runner op emits the wave? | the trigger's machine source decides whether triage-issue gains a step or the runner gains an op | sources.md INV-015/016; the findings-corpus run (1215 findings, machine-readable); ISSUE_PROCESS.md step 7's existing per-block grammar; the owner asked for the options explained in practical terms (2026-12-16, ask c1697494) — re-asked with the explanation; the owner reported the explanation did not land (ask a4e00971) — re-asked with a from-scratch concrete explanation in the form | skill prose reading `runner findings-corpus` output (one owner surface — ISSUE_PROCESS.md; no new op; the session judges the wave) · a runner op `triage-wave` (deterministic detection, envelope-typed; costs a crate surface + suite for a heuristic the owner may want to tune) · Decide for me · Explain the options | design
Q4 | 2026-12-16 | open-question | Does slice 8 (capability-keyed profiles, S10) land adopted, and with which capability vocabulary source? | #1003's hard blocker either way; the vocabulary decides what "capability class" means at every future bootstrap | sources.md INV-005/006; #436 (merged ceremony-profile@1); the #1002 evidence comment's executor-floor = qwen4-35b-a3b per #942 | adopt with a new `model-capability` closed vocabulary in the schema package (executor/reviewer floors as rows; exact, machine-checkable, matches the vocabularies.ts family) · adopt reusing an existing capability notion (no new vocabulary — but none exists that fits role×capability; a loose fit fails closed worse) · decline slice 8 dated (delays #1003, contradicts the experiment's own conclusion) · Decide for me · Explain the options | design
Q5 | 2026-12-16 | open-question | Does the 402 `model_credit_limit_reached` fallback fall to the next profile, or stay fatal? | the fallback shape decides whether the pi package's profileFallback config and the runner's profile resolution both change | sources.md INV-006; issue comment's observed-live opus death mid-ceremony; profileFallback@feature 63 | fall to the next profile (the comment's own proposal; converts a killed run into a degraded-but-completing one) · stay fatal with a typed report line (smaller change; keeps the run's cost profile honest) · Decide for me · Explain the options | design
Q6 | 2026-12-16 | open-question | Which side(s) of #954 close the loop (S9): consumer (A), producer (B), or both? | the touch set and the merge standard's strength both depend on it | sources.md INV-007/008/009/010; audit-pr-gate's receiptGateOutcome (missing → fail unconditional); #954 §Suggested fixes ("either side closes the loop; doing both keeps the receipt the merge standard") | A only (consumer branch — unblocks rqe.es today; absence stays common for new installs) · B only (producer emit — absence becomes exceptional going forward; existing handshake-less projects stay blocked) · both (the issue's own stated best — A unblocks today, B makes A exceptional; two surfaces, one PR) · Decide for me · Explain the options | design
Q7 | 2026-12-16 | open-question | Do slices 7+8 (S7 A/B axes, S8 adversarial binding) share one measurement campaign or run separately? | one campaign halves the cost and the issues name each other Related (soft); separate runs keep the evidence chains clean per paper | sources.md INV-011/019; both issues' "Related (soft): … the same instrument can carry both measurements if the units align" lines | shared campaign (one harness config carrying both entry classes; two decision records, one measured dataset) · separate runs (cleaner attribution per paper; two full harness passes) · Decide for me · Explain the options | design
D1 | 2026-12-16 | decision | Q1 | human-owner | ask c1697494-2258-474f-b927-8521cae688d0 (browser form) | the ceremony re-measure report is a `runner` subcommand — the crate's sensor family, recomputed per run, envelope-typed | the docs/research report carrier — discarded: it drifts from the ledger bytes between cycles and has no machine consumer | unit-only
D2 | 2026-12-16 | decision | Q4 | human-owner | ask c1697494 (browser form) | slice 8 lands adopted with a new `model-capability` closed vocabulary in the schema package (executor/reviewer floors as rows) | reusing an existing capability notion — discarded: none fits role×capability and a loose fit fails closed worse; declining — discarded: it delays #1003 against the experiment's own conclusion | unit-only
D3 | 2026-12-16 | decision | Q5 | human-owner | ask c1697494 (browser form, custom answer) | the 402 `model_credit_limit_reached` fallback falls to the next profile as the DEFAULT, and the behaviour is configurable through the pi-agentic-workflow config file — a new config key entering per `docs/workflow/CONFIG.md` §"Adding a config key to a feature" (the four questions answered before it enters) | stay-fatal — discarded: the owner chose the degraded-but-completing default; hard-coding the fallback without a config key — discarded by the owner's own addition | unit-only
D4 | 2026-12-16 | decision | Q6 | human-owner | ask c1697494 (browser form) | both sides of #954 close the loop: the consumer branch (A, audit-pr-gate reads the declared absence) and the producer emit (B, init-workspace proposes the handshake script consent-gated) — one PR | A-only — discarded: absence stays common for new installs; B-only — discarded: existing handshake-less projects stay blocked | unit-only
D5 | 2026-12-16 | decision | Q7 | human-owner | ask c1697494 (browser form) | slices 7+8 share one measurement campaign — one harness config carrying both entry classes, two decision records, one measured dataset | separate runs — discarded: both issues name each other Related (soft), both bind to the same instrument, and one dataset halves the cost | unit-only
D6 | 2026-12-16 | decision | handoff (relay-seam: ask) | human-owner | ask a4e00971 (browser form) | the unit's 11 phases execute as Relay legs — packet at .agentic-workflow/relays/812-review-system-fold/, one phase per leg, 12 legs = 11 phases + 1 coherence review | inline /execute-phase — discarded: the owner chose fresh-context legs for a 9-slice unit at budget strong; orchestrate — discarded: not offered as chosen, the owner picked relay directly | unit-only
D7 | 2026-12-16 | decision | Q2 | human-owner | ask 24fb06ee (browser form, custom answer) | judge-immunity lands MATERIALIZED, never soft: the deterministic `self-supervising-diff` detector — a diff touching the declared supervisory surface emits a mandatory typed finding in the review findings table — with its red-first suite, a GATE_INVENTORY row, and the IR row recording `materialized:` state; the owner's principle recorded verbatim (translated from Spanish): "Everything we add through prose the model can skip, and we do not want that" | soft-by-design IR row — discarded by the owner: a prose rule is skippable; the merge-base policy read — discarded as the more invasive route for the same protection class (the detector is additive, zero new reading machinery) | unit-only
D8 | 2026-12-16 | decision | Q3 | human-owner | ask 24fb06ee (browser form) | the batch-triage wave condition lives in skill prose (ISSUE_PROCESS.md) reading `runner findings-corpus` output — the session judges the wave from machine-readable numbers | the runner op triage-wave — discarded: the criterion needs live tuning first; the deterministic op lands when the runner-server needs it, with the threshold validated | unit-only
D7a | 2026-12-16 | decision | Q2 (correction of D7) | human-owner | owner follow-up message after ask 24fb06ee | D7 is VOID — the owner's custom answer was a QUESTION ("can it be verified via code without prose, or with the least prose possible, so that it is not a soft rule?", translated from Spanish), never a decision; the lane mis-recorded it as one. Q2 stays OPEN pending the feasibility answer and the owner's confirmation | D7's materialized-recording — voided: it answered a question the owner had not decided | unit-only
D7b | 2026-12-16 | decision | Q2 | human-owner | owner chat confirmation ("Yes", translated from Spanish) after the feasibility answer | judge-immunity closes MATERIALIZED: the `self-supervising-diff` detector — a declared supervisory-surface list living in code (self-verifying: a stale path fails the check), the deterministic scan emitting the mandatory typed finding itself (emit-don't-render — the model is never asked to generate it), the red-first suite, the GATE_INVENTORY row, and the IR row in `materialized:` state; the merge-base policy read is NOT in this unit — it can open as its own unit later if the corpus justifies it | soft-by-design — discarded by the owner's standing principle (prose is skippable); merge-base read — deferred out of this unit by the owner's confirmation of the detector-only scope | unit-only
```

## Assumptions

- 2026-12-16 — slice landing order proposed at the pre-spec (audit → 954 → A/B → batch-triage → judge-immunity → slice-8 → recall → report; #813 last or declined) — a cheap-to-change default correctable at the design ask; the design's D6 confirms or reorders.

## Campaign design (P5 — slices 7+8 of the issue: A/B read-only axes #836, risk-tier adversarial #839)

D5 fixed that slices 7+8 share one campaign; the rows below are lane design
decisions within the frozen plan, recorded where the plan left the campaign's
shape to the executor ("the S8 ladder edit cites its measurement, the S7
adoption only inside tolerance").

- **D9** — 2026-12-16: **the campaign reuses the existing harness on the
  existing GT units (`U1`, `U2`)** rather than inventing a new `U3`. The shared
  instrument is `docs/research/2026-11-28-review-on-slices-ab/harness/`; the
  campaign adds the delegate-vs-solo and parallel-vs-solo arms as job classes
  on the two committed defect ledgers, because a `U3` (the 812 fold's own
  delta) has no defect ledger yet (the review is P12) and therefore can carry
  no ground truth. Reusing the two GT units measures the reader shape against a
  real answer key with no new ground truth invented.
- **D10** — 2026-12-16: **S7 delegate-vs-solo grid** — the four prose-reading
  axes (`review-seo`, `review-a11y`, `review-brand`, `review-design`) on a
  cheap unlimited model vs the strong solo reviewer on the same GT ids; adoption
  only inside the harness's scoring tolerance at the cost drop, **non-adoption a
  valid outcome recorded with the measured numbers**.
- **D11** — 2026-12-16: **S8 parallel-vs-solo grid** — the same units, N=1
  (single reviewer) vs N=2 (two independent reviewers unioned), to confirm or
  refute 2612.02313's parallel-form lift before any ladder flip. Nothing
  auto-runs; the ladder prose flip itself is P12's close-out.

## Capability profile design (P8 — slice 10, issue #812)

D2 fixed the vocabulary source and D3 the 402 default; the rows below are the
design details the plan left to the executor (the role×capability matrix shape
and the config key's four policy answers).

- **D12** — 2026-12-17: **the capability vocabulary is `floor | mid | frontier`**
  (`MODEL_CAPABILITIES`), with the role floors `{ executor: floor, reviewer: mid }`
  (`MODEL_CAPABILITY_ROLE_FLOORS`). The matrix is expressed in the profile through
  three keys over the same vocabulary: `model-capability` (the executing class)
  and the optional `executor-capability` / `reviewer-capability` lists that
  override a role's floor. A declared class not granted a role declines that
  role's pieces (the catalogue's `rolePieces`: executor → docs-step / test-policy
  / publish-gate, reviewer → review-passes); an unknown class (outside the
  vocabulary) grants nothing and declines nothing — the full ceremony stands.
  Unknown/empty capability values are typed refusals (`unknown-capability`,
  `empty-capability`), never an optimistic read.
- **D13** — 2026-12-17: **`profileFallback.onCreditLimit`** answers the four
  config-policy questions: (1) configurable — the operator's fall-vs-fatal choice
  on a 402 is policy, not derivable; (2) section: the pi package extension
  (`pi-agentic-workflow`), beside `profileFallback`'s other keys (feature 63);
  (3) schema first — the type, the enum (`fall-to-next | stop`, default
  `fall-to-next`) and the descriptor live in `src/config/{types,schema,extension}.ts`
  and the committed `agentic-workflow.config.json`, both pinned; (4) docs — the
  pi README's `profileFallback` bullet names it; the `.changeset` is owed with the
  unit's release step (P12). The 402 `model_credit_limit_reached` is detected on
  the turn-start throw (`dispatch.ts`, `isCreditLimitError`); `fall-to-next` picks
  the first usable candidate below the one that ran out and re-sends, `stop`
  keeps the fatal refusal.

## Path protection (records)

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | tests/triage-rescope.test.mjs | P6 | 2026-12-16 | execute-phase | The S5 wave-condition slice adds four ADDED assertions to the triage router's suite (findings-corpus census as the trigger source, per-issue isolation / no-poisoning, the dump-refusal, and the batch-scheduler distinction) — landed observed RED before any prose is touched; no existing assertion is relaxed, skipped, narrowed or deleted.
justification | packages/agentic-workflow-schema/test/vocabulary-parity.test.mjs | P8 | 2026-12-17 | execute-phase | The S10 capability slice publishes the `MODEL_CAPABILITIES` and `MODEL_CAPABILITY_ROLE_FLOORS` consts through the ceremony-profile runtime and extends the existing parity pin (issue #436 F22 pattern) to those two new exports — an ADDED assertion only; the ceremony-profile refusal-reachability corpus in `ceremony-profile.test.mjs` gains one input per new published refusal (`unknown-capability`, `empty-capability`) so the no-phantom-value test still holds; no existing assertion is relaxed, skipped, narrowed or deleted.
justification | packages/agentic-workflow/test/charter.test.mjs | P8 | 2026-12-17 | execute-phase | The S10 interview slot adds the `CAP-01` capability-keyed ceremony question to the shipped bank (the bank's own twenty-row pin moves to twenty-one — a legitimate new correct count, not a weakended assertion; the eight-cell contract, both layers, the area breakdown and the slot-coverage cases all remain), so the exact-count literals `20`/`twenty` move to `21`/`twenty-one` and the area map gains the `CAP-` row; no existing assertion is relaxed, skipped, narrowed or deleted.
justification | packages/agentic-workflow/test/review-loop-discipline.test.mjs | P8 | 2026-12-17 | execute-phase | The S10 interview slot adds `Model capability` to the template guide's charter, so the raw template prints 26 charter slots instead of 25; the exact-count literal and its explanatory comment move to 26 (the count-follows-the-template property is unchanged, not weakened), and no existing assertion is relaxed, skipped, narrowed or deleted.
justification | packages/agentic-workflow/test/review-convergence-cap.test.mjs | P12 | 2026-12-17 | execute-phase | The AC-NG pin (unit 974's cap adds no schema-published verdict vocabulary) filtered the schema exports with a bare `CAP` substring, which the sanctioned S10 publication `MODEL_CAPABILITIES` / `MODEL_CAPABILITY_ROLE_FLOORS` (README table row, D2) now matches — a name collision, not a cap vocabulary. The filter is narrowed to the cap's own words (`CONVERGENCE|REVIEW.*CAP`) so the same assertion keeps judging what it was written to judge; the empty-set assertion itself is untouched, no weakening.
```
