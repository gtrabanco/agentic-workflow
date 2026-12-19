# Decisions — 753-review-on-slices

open-questions@1
id | date | type | question | blocks | search-receipt | options | route
Q1 | 2026-11-30 | open-question | Do the four sketch acceptance criteria (AC1 task-boundary parity, AC2 failed-assessment fail-closed, AC3 typed sensor-consumable verdict, AC4 the B3-3 ban enforced by a check) become this unit's acceptance criteria as written? | everything downstream — tasks, validators, the AC-hash freeze — hangs on the answered criteria set | user request (#753 §Acceptance criteria), design provenance search (sources.md INV-001), no repo surface pre-answers a modified set | Accept the sketch as written (recommended — it is the owner's own wording, test-enforced, and the 2026-11-28 A/B supports the enforcement-behind-shadow row) | Amend (state which AC and how) | Decide for me | Explain the options | design
Q2 | 2026-11-30 | open-question | Adopt the recorded tier→cadence mapping — high: progressive review at each task boundary; standard: on demand (user asks or the boundary explicitly selects lenses), otherwise one pass at close; passive: never — as a fixed table cut at plan time? | the mapping is the WHEN axis' product decision; both downstream vocab and executor wiring derive from it | docs/research/2026-11-28-review-on-slices-ab/README.md §integration contract; #753 evaluation-verdict comment (ESEM 2025 conditionality + gentle-ai v4.1 medium retreat converge on tier-conditional); sources.md INV-002 | Adopt the recorded mapping (recommended — measured support at every strength, strong models nearly saturate mono on standard so slicing there is spend without priced return) | Progressive for every non-passive tier (more spend, weak evidence at standard monos saturation) | Mapping keyed on model strength instead of tier (second axis already owned by the #388 amendment; risks two masters) | Decide for me | Explain the options | design
Q3 | 2026-11-30 | open-question | Where does the verdict computation live in the ceremony CLI? | typed machine surface (AC3) must name its subcommand in normative-surfaces@1; the value belongs to exactly one vocabulary owner | packages/agentic-workflow/src/runner/ceremony/index.mjs (REGISTRY — object/op shape; a `review` object exists); research contract wording "ceremony review-due <unit>"; sources.md INV-003 | `ceremony review due <unit>` — an op appended to the existing `review` object (recommended — no new top-level family member, reuses the object's resolveUnit plumbing) | New object `ceremony review-due <unit>` (closer to the research wording; bigger registry surface) | Decide for me | Explain the options | design
Q4 | 2026-11-30 | open-question | What shape does the verdict carry? | AC2 + AC3: machine-readable degradation AND machine-readable due state with a closed vocabulary | #566 B3 clauses 1–2 (Specs S3/S4); refusal-vocabulary precedent (WRITER_REFUSAL_REASONS, DOC_DEGRADATIONS); sources.md INV-004 | `{kind: due|not_due, reasons[]}` closed vocabulary + a typed unavailability receipt that names the missing assessment (recommended — one carrier, clause-2 preserved, sensor-readable) | Boolean `review_due` only (cheapest; loses the named degradation AC2 demands) | Three-state kind with an `assessable:false` state (named states grow, clause 2 preserved; vocabulary larger) | Decide for me | Explain the options | design
Q5 | 2026-11-30 | open-question | Which carrier does the AC4 ban check use? | AC4 refuses the B3-3 sentence "by a check, not only by memory" — the carrier choice decides where the allowlist lives | this session's scan: the only `under_budget` hits are the #566 record, the research report, ROADMAP and this unit's own S5 citation; IR13's narrow-allowlist rule; sources.md INV-006 | A suite beside the change in `packages/agentic-workflow/test/` scanning committed surfaces for the verbatim sentence with a narrow allowlist for the known-bug citations (#566's record, the research report, this unit's S5) (recommended — repo suite conventions, runs in the root gate) | The `secret-scan`-style guard inventory (a sibling allowlist file; greps outside suites — weaker locality) | Decide for me | Explain the options | design
Q6 | 2026-11-30 | open-question | Name the sensor projection field the verdict reads into (AC3's "consumed by the sensor"). | the envelope field is pinned (`sensor-envelope-fields@1`), so the name, once published, stays | SENSOR_CORE.md:98-103 precedent `detail.risk_tier`; sources.md INV-005 | `detail.review_due: {kind, reasons}` mirroring the precedent (recommended — one classifier, one field family) | `detail.pending_review` (names the state, not the verdict; less literal for AC3) | Decide for me | Explain the options | design
```text
The answers (`decision` rows, D#) land here when the owner closes each question.

Search receipts: every Q cites where the repository was searched — the greps in
sources.md (INV-001…INV-006), the ceremony family's registry file, the schema
vocabularies file, the sensor core reference, and the #566/#753 issue texts.
```

## Decisions (Stage 4)

```text
decision-scope@1
scope | owner | date
D1 | human-owner | 2026-11-30
Q1 | human-owner | form 2026-11-30 — AC sketch accepted as written (AC1 parity, AC2 fail-closed, AC3 typed verdict, AC4 the B3-3 ban enforced by a check); what was discarded: unused
Q2 | human-owner | form 2026-11-30, superseded by D2 below — 'adopt_recorded' selected, then revised same session by the owner's cross-question note + D2 | scope: unit-only
Q3 | human-owner | form 2026-11-30 + confirmation form — `ceremony review due <unit>` op on the existing `review` object in the ceremony registry (packages/agentic-workflow/src/runner/ceremony/); what was discarded: a new top-level `review-due` object (larger registry surface for the same computation)
Q4 | human-owner | form 2026-11-30 — `{kind: due|not_due, reasons[]}` closed vocabulary (schema-published) + a typed unavailability receipt naming the missing assessment (a refusal receipt, clause-2 preserved); what was discarded: a boolean-only verdict (loses the named degradation AC2 demands)
Q5 | human-owner | form 2026-11-30 — a suite beside the change in `packages/agentic-workflow/test/` scanning committed surfaces for the verbatim B3-3 sentence, with a narrow allowlist for the known-bug citations (#566's record, the research report, this unit's own S5 quote); what was discarded: the secret-scan-style guard inventory (greps outside suites — weaker locality)
Q6 | human-owner | form 2026-11-30 — sensor field `detail.review_due` carrying `{kind, reasons}`, mirroring the `detail.risk_tier` precedent (one classifier, one field family); what was discarded: `detail.pending_review`
D2 | human-owner | 2026-11-30 — cadence (Q7): slice review is the DEFAULT for non-passive tiers; `review_due` computed at each task boundary and the pending slice brought to review when it fires; the plan-time downgrade 'normal review is enough' (one monolithic pass at close) is the recorded exception, applied when the reviewer tier is strong (the A/B's near-saturation range) or the unit/triage says so — never the reverse. The recorded tier→cadence mapping (E7) was adopted in form Q2 and is revised by this row. What was discarded: progressive-for-every-tier (more spend at standard's mono saturation), strength-keyed cadence (a second master). scope: unit-only (the cadence table ships as this unit's deliverable; runtime behavior is code, never a promoted prose rule)
D3 | human-owner | 2026-11-30 — plan slot (merged into the plan-cut stage): the executor slices by the P-task boundary set read from the unit doc's ## Tasks; a slice = the diff of the tasks in one phase against the branch base (or the previous review). scope: unit-only
D-753-4 | guard-owned exception (recorded by the lane, never forced) | 2026-11-30 — diff-guard BREACH over the accumulated unit diff (P1–P3 against 38400fd17): `DIFF-GUARD BREACH — Lines: 731 > 400 · Files: 7 > 8`, exit 1. The honest split does not exist: the phase's suite and its implementation are one behavior (splitting them would park a green suite on a red head), and the doc/schema evidence commits are already isolated — so nothing is shrunk, the block is reported verbatim in the unit doc's ## Log, and `--max-lines` was never raised (raising is forcing the number, fix 356's own rule). scope: unit-only
D-753-5 | lane | 2026-11-30 — P6's `must-name` cells answer `yes` for both rows, the `risk-tier-vocabulary` trio's row shape (the verdict is what the executor chooses review on; the drift gate's `schema-export` declaration home satisfies the machine → text direction, `scripts/normative-drift.test.mjs` §namedBy). scope: unit-only
D-753-6 | lane | 2026-11-30 — the per-PR release-notes route is a `.changeset/753-review-on-slices.md` intent naming the op (D-40-14's changesets convention, linted by `scripts/lint-changeset.mjs`, exit 0): CHANGELOG.md is stamped by `scripts/release.mjs apply` at cut and its version rows carry the equals-each rendered-fact pin, so a hand-appended in-flight row would disagree with the published train. The intent's body becomes the CHANGELOG release note at the next cut. scope: unit-only
```

```text
Search receipts for every closure live in the corresponding rows above (the same
greps `sources.md` INV-001…INV-012 recorded).
```

## Computation semantics (task P3, recorded by leg 3)

The plan names the inputs but not the arithmetic, so leg 3 fixed it deterministically
and pinned it in `packages/agentic-workflow/test/ceremony-review-due.test.mjs`:

- **Assessment input** — the row-97 classifier's verdict as the unit records it in
  its `## Risk tier` block, read by the same reader `ceremony tier read` uses. No
  section → `assessment_missing` (state receipt `missing`); a section whose bytes
  resolve no tier token → `assessment_failed`. Either way kind stays `not_due` and
  the boundary accounting does not run (#566 clause 2, AC2).
- **Boundary accounting** — the `## Log`'s own `P<n>` phase and `R<n>` review entries;
  a pending boundary is a phase the last review has not covered. `standard` fires
  `budget_threshold` (the D2 progressive-by-default cadence: one completed unreviewed
  boundary crosses the allowance); `high` fires `escalation_line` (the tier's declared
  escalation — the receipt names the tier's line, never the boundary event); `passive`
  fires only on the explicit ask.
- **`--ask`** — the clause-1 caller ground, over any tier state and any pending count;
  when the assessment is degraded beside it, the receipt still reports the missing
  proof and the reasons name the ask, never the degraded input.
- The plan-time downgrade ("normal review is enough", D2) is an executor-consumption
  concern (P5), not a verdict input: the CLI computes the deterministic state, the
  executor reads its unit's plan before acting on a `due`. No per-unit downgrade
  grammar was invented here.

## Normative pin (task P6, recorded by leg 6)

The task named the surfaces but not the drifting-gate claim route, so leg 6 fixed
these and pinned them:

- **`must-name: yes` (D-753-5).** Both AGENTS.md rows mirror the `risk-tier-vocabulary`
  trio, which owns the sibling surface (`risk-tier-verdict@1`) the executor reads:
  the review-due verdict is what the executor chooses review on, so every published
  kind and reason must be nameable. The drift gate's `schema-export` branch already
  accepts the declaration-home rule ("a schema-export surface is the declaration
  home of its vocabulary, and must-name: yes is satisfied by that declaration"), so
  no prose re-declaration was written. The closed-set pin in the drift suite's
  header and the `machine → text` deepEqual gained "review-due-kind" and
  "review-due-reason" in the same order the suite asserts the rest.
- **Gate-inventory claim.** Two declared-but-unclaimed surface ids are the
  `uncited-surface` refusal, so the `normative-surface-grammar` row's surfaces cell
  gained both ids in the schema-vocabulary cluster beside `size-tier-vocabulary`.
- **Release-notes route (D-753-6).** The op's name rides the `.changeset/` intent
  file, never a hand-appended CHANGELOG row.
- **Budget re-pin.** The guide's machine region moved 242 -> 244 (the two rows),
  lines 794 -> 796 and estimate 17,504 -> 17,575; all three re-pinned to the exact
  boundary with the hand-edit source row recorded in `SKILL_CONTEXT_BUDGETS.json`
  (the fix #571 precedent). `GATE_INVENTORY.md` stays inside its ceilings (196/101/10,237).
- **Prose-only faces stay prose.** The P5 cadence section and the P4 sensor rows
  gained no new versioned grammar block: their tokens are already bound here and by
  the `sensor-fields@1` rows; a second block would be a restatement (IR11).

## Coherence review (relay leg 8, R1 — dispositions)

- **Verdict PASS, cycle 1.** No new findings were raised; the F1/F2 rows stand
  as recorded. Disposition of each at review time: F1 (strictness family,
  WARNING/report-only/product owner) and F2 (journal carrier, WARNING/report-only)
  are pre-existing at the plan base `38400fd17`, outside this unit's scope and
  unfixable by an agent — optional upstream repairs, never in-scope blockers
  (`relay` review rule: unrelated pre-existing shortcomings do not block
  completion).
- **Watch at merge time (F2).** The full local gate re-run over the branch after
  an integration will still report `journal-carrier-check` red until main's
  `d6a2b76cf` is present in the merge — that is the recorded finding, not a
  regression to re-raise. No agent-side carrier edit is legal (`log-immutability`).
- **Re-review budget:** none consumed beyond cycle 1; the approval stands unless
  the result materially changes.
