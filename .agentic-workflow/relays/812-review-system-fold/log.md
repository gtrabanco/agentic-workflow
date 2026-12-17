# Log — 812-review-system-fold

## Leg bootstrap

- 2026-12-16 — packet bootstrapped by the lane session after the owner approved
  Relay legs (D6, ask a4e00971): charter → the unit doc pointer; baton →
  `State: Draft — awaiting approval`, `Legs: none → 1`, `Phase: P2` (P1, the
  design pass, closed at ce56d706b before the packet existed). `relay tiers`
  resolved: execute legs cheap (nan/deepseek-v4-flash, thinking off),
  coherence-review strong (qdiv0/unlimited:z.ai/glm-5.3-flash, thinking high).
  Next: owner approval of the packet, then dispatch leg 1 (P2, the audit table).

## Leg 1 — P2 (slice 6, prose-to-machine audit)

- 2026-12-16 — Leg 1 took P2 (slice 6): the prose-to-machine audit table.
  `docs/features/812-review-system-fold/research.md` enumerates the review/findings
  checklist corpus (99 rows: 85 across the eight `## Checklist` passes + 6
  `review-debt` transform items + 4 `ADVERSARIAL_RECOMMENDATION` boxes + 4
  `CLASSIFY` blocking-gate rows) and audits its **35 mechanical rows**: 11 cite an
  existing producer, 3 filed as child issues, 18 rejected judgment-needed, 1
  over-engineered, 1 by the file's own contract. #1002 slice A's four measured
  rows are cross-referenced (A.1–A.4), not duplicated — S6's amendment.
- Two child issues filed for real (the audit's graduations): **#1012**
  `runner reference-trace` (changed symbols → un-updated callers; `review-code`
  L57) and **#1013** diff skip-marker + placeholder scan (`review-verify` L75 +
  `review-brand` L47). Both carry the IR4 red-first pin.
- Commits: `fe108636d` (audit table), `e8cf190b4` (unit-doc `## Log` E6/E7/E8 +
  the P3 design-pass P-line + the `P2 work` P-line + O9/O10 `verified`),
  `64f16cdb0` (the discovered-file log line). `test-impact --base HEAD` → `empty`
  (E6) — prose-only, no suite invented.
- Packet validated: `runner relay check 812-review-system-fold` PASS (the
  `dispatch` line reads `unresolved — the cheap tier's route is not configured`,
  a packet-level reading, not this leg's). Next leg: 2, phase P3.

## Leg 2 — P3 (slice 9, audit-pr declared-absence consumer side)

- 2026-12-16 — Leg 2 took P3 (slice 9 consumer side): `receiptGateOutcome`
  reads the producer's recorded absence on `missing` and answers `n/a`.
  Red first: the three new cases in `packages/agentic-workflow/test/audit-pr-receipt.test.mjs`
  committed alone (`4346c0ac3`), observed red on the missing `declaredGateAbsence`
  export. Green (`139e0907c`): `declaredGateAbsence({root, unit})` reads the
  governing unit doc's `## Log` `G` entries and returns `{unit, phase}` only for
  a mark with no `manifest <sha>` slot that names the absence ("no handshake
  gate"); `receiptGateOutcome(result, {absence})` turns `missing` into
  `{outcome: "n/a", reason: "no handshake gate declared (absence recorded at
  <unit>/<phase>)"}` — `stale-manifest`/`invalid`/`degraded` stay `fail`;
  `gateReport` admits `n/a`; `auditVerdict` no longer blocks on it;
  `gateReceiptGate({root, unit})` + the CLI `--unit` thread the unit through.
  The caller's `--gates-json` closed set (`assertGateValues`) still refuses
  `n/a` — the absence must be recorded, never passed in.
- Docs currency (IR6): `skills/audit-pr/SKILL.md`, `references/01_MERGE_GATES.md`
  and `packages/agentic-workflow/README.md` state the `n/a` branch and the
  unconditional `missing → BLOCKER` route is gone; `docs/workflow/SKILL_CONTEXT_BUDGETS.json`
  re-based (audit-pr main 4154/285, both routes 13739/819, growth source named).
- Checks: `bun test …audit-pr-receipt.test.mjs` → 41 pass / 0 fail (E9); CLI
  end-to-end both directions (E10); the 10-suite impact set green; `docs-generate
  --check` PASS (emitter re-synced the 812 row summary + units.md); `skill-context`
  and `--routes` PASS; `phase-lint` PASS; `unit-doc validate` ok; `verify` names
  only the P4–P12 planned obligations. `skill-parity.test.mjs` needed
  `bun run bundle:skills` after the SKILL.md edit (gitignored build output).
- Unit doc: Log E9/E10 + `P3 work` line, `## Next` → P4; O13 flipped to
  `verified` (`2804d7d31`). Next leg: 3, phase P4 (slice 9 producer side).

## Leg 3 — P4 (slice 9 producer side, init-workspace handshake emit)

- 2026-12-16 — Leg 3 took P4 (slice 9 producer side): `init-workspace` offers
  the gate-receipt handshake script consent-gated. BOOTSTRAP_WRITE.md gains step
  17 — the yes/no offer to emit `scripts/local-gate.<ext>` speaking the
  `--json <path>` handshake (writing a `local-gate-result@1` document: `schema:`
  plus per-step `steps[]` rows with `id`, `status`, `exit_code`, `duration_ms`,
  bounded `stdout_tail`/`stderr_tail`) and amend the guide's `gate receipt` line
  in §Commands — a no keeping the recorded absence `gate receipt | none`, an
  existing owner script never overwritten (report step renumbered to 18).
  UPGRADE.md step 6 gains the additive counterpart; SKILL.md §Guardrails gains
  the consent-gated bullet. The six-field producer rule stays owned by
  `LEDGERS.md` §The producer, never restated (IR11).
- Docs currency: `docs/workflow/SKILL_CONTEXT_BUDGETS.json` re-based for
  init-workspace main (8116 est / 516 lines → 8928 / 568) and references
  (BOOTSTRAP_WRITE.md 5974 est / 332 lines → 6572 / 366), growth source = slice
  9-B, recorded hand edit (no emitter).
- Checks: `runner test-impact --base HEAD` → `targeted` (6 suites, one
  executable path = the JSON manifest; prose-only edit invents no suite) —
  `check-skill-context` 1, `promise-coherence` 44, `shared-doc-merge` 18,
  `skill-parity` 8, `guide-split` 17, `gate-producer-drift` 13, all green;
  `skill-lint` PASS 0 findings; `docs-generate --check` PASS; `skill-context`
  + `--routes` PASS; `phase-lint` PASS; `unit-doc validate` ok; `verify` names
  only the P5–P12 planned obligations. Commits `d93845195` (slice), `9ac44ae13`
  (SPEC Log E11/E12 + `P4 work` + Next → P5). The version-parity
  `shipped-content-version` FAIL and the `ceremony-re-measure` roadmap slug
  mismatch are unchanged pre-existing P12 debts.
- Packet validated: `runner relay check 812-review-system-fold` PASS. Next leg:
  4, phase P5 (slices 7+8 shared campaign).

## Leg 4 — P5 (slices 7+8 shared measurement campaign)

- 2026-12-16 — Leg 4 took P5 (slices 7+8): the shared A/B measurement campaign
  on the 2026-11-28 harness's two committed GT units (`U1`, `U2`), one dataset
  for both questions (D5). Added `harness/campaign.json` (four job classes:
  `mono-delegate`, `mono-solo`, `parallel-n1`, `parallel-n2` + `union_runs`)
  and `harness/campaign.mjs` (contexts → run → score; the axis-restricted
  delegate prompt carries the strict-JSON contract; the N=2 union of two
  independent reviewers). 32 calls, `results/campaign-2026-12-16.csv` (37
  rows), the report `docs/research/2026-12-16-review-campaign.md`.
- Measured honestly: **S7** delegate (cheap unlimited, four prose-reading axes)
  best 2/8 GT ids on U1 vs solo 7–8/8, 0–2/9 on U2 vs solo 6–7/9 — delta −5 to
  −7 ids, far outside the ±1-id tolerance → **non-adoption recorded** in
  `docs/workflow/TIER_COST.md` §Attribution. **S8** N=1 vs N=2 unioned: no
  recall lift in any cell at ~2× tokens (U1 glm 8 vs 8, deepseek 7 vs 7; U2
  deepseek 7 vs 7, glm 6 vs 6 with one run errored) → **the flip is NOT
  measured in**, the adversarial default stays opt-in; the ladder edit
  (`skills/review-change/references/ADVERSARIAL_RECOMMENDATION.md`) adds the
  `risk-tier-verdict` binding box and the measure-first paragraph citing the
  campaign. D9–D11 recorded in `decisions.md`; O11/O12 flipped `verified`.
- Honest hole recorded in the campaign report §Honest limits: the committed
  `gt.json` has 0 prose-reading-axis ids (axes are code/perf/security/
  spec-drift/usage-docs/workflow), so the delegate arm could not match them —
  the S7 delta is partly a GT-axis-mix property; a cleaner S7 GT would need a
  unit whose ledger carries a prose-reading-axis defect (none exists yet, the
  same hole slice 4's recall corpus has to fill). `qwen4-35b-a3b` declined
  every call (`[]`); 4 of 32 calls failed to parse (the delegate prompt was
  fixed mid-run to carry the JSON contract).
- Checks: 6-suite test-impact set green after `bun run bundle:skills` in the pi
  package (E14: check-skill-context 1, promise-coherence 44, shared-doc-merge
  18, skill-parity 8, guide-split 17) · `skill-lint` PASS 0 findings ·
  `docs-generate --check` PASS · `skill-context` 39 + `--routes` 14 PASS
  (review-change routes re-based, re-basis #19, growth source named) ·
  `phase-lint` PASS · `unit-doc validate` ok · `doc-discipline` 39 +
  `tier-cost` 34 + `inviolable-rules` 49 green · `tier-cost read` exit 0
  (the Attribution rows are prose bullets, not a table — the reader owns the
  first table after the grammar block and a second table there would be read
  as sample rows) · `verify` names only the P6–P12 planned obligations.
  Commits `42ded21d1` (slice + campaign + report + ATTRIBUTION + ladder edit
  + budgets + decisions + obligations). The version-parity FAIL and the
  `ceremony-re-measure` roadmap slug mismatch are unchanged pre-existing P12
  debts.
- Packet validated: `runner relay check 812-review-system-fold` PASS. Next
  leg: 5, phase P6 (slice 5 batch triage).

## Leg 5 — P6 (slice 5, batch triage default)

- 2026-12-16 — Leg 5 took P6 (slice 5 batch triage): the wave condition landed
  in skill prose (D8: the session reads the findings-corpus census, no new
  runner op). `skills/triage-issue/references/ISSUE_PROCESS.md` step 2 gains
  the **Wave check** — batched by default at **at least two** same-class
  pending issues, the census read from the findings-corpus repeat-class rows
  never from feel, a **cost policy** with a stated trigger not a format
  change, **per-issue isolation** (one failed verification never poisons the
  batch's other blocks), the **dump-classification** refusal, and the
  batch-scheduler distinction (the planner schedules execution lanes; this
  waves triage sessions). `docs/workflow/ISSUE_WORKFLOW.md` gains the
  relationship row: the wave check + the distinction, pointing at the
  ISSUE_PROCESS.md owner (never restating it, IR11).
- Red first (IR4): four ADDED cases in `tests/triage-rescope.test.mjs` — the
  suite is protected (`**/*.test.*`), so a `path-protection-records@1`
  justification row landed in `decisions.md` before the edit (P6, additions
  only, no existing assertion relaxed). Red commit `f95acf422` observed 20
  pass / 4 fail; green `e645e6733` 24 pass / 0 fail (E15).
- Docs currency: `docs/workflow/SKILL_CONTEXT_BUDGETS.json` re-bases
  triage-issue's reference ceilings to ceil(6166 × 1.10) = 6783 /
  ceil(369 × 1.10) = 406, growth source = #812 S5, the same arithmetic the
  #704 entry used; the missing-comma JSON trap was fixed before commit and
  re-validated by the checker.
- Checks (E17): `test-impact --base HEAD` → `targeted` (6 suites from the JSON
  manifest, one executable path) — the 5-suite set green after
  `bun run bundle:skills` in the pi package (88 pass); `skill-context` 39 +
  `--routes` 14 + `--documents` 9 PASS; `docs-generate --check` PASS;
  `skill-lint` PASS 0 findings; `restatement-sweep` PASS 0 findings;
  `phase-lint` PASS; `unit-doc validate` ok; `delivery-conditions` 32,
  `inviolable-rules` 18, `secret-scan` 54, `workflow-docs-index` 5 pass.
  Pre-existing debts unchanged: the version-parity `shipped-content-version`
  FAIL (a `.changeset` is owed at P12), the `ceremony-re-measure` roadmap slug
  mismatch (emitter re-slug at P12). `local-gate.test.mjs` fails its
  `--jobs auto` case through the version-parity step — the same debt, not
  this slice.
- Unit doc: Log E15/E16/E17 + `P6 work`, O7/O8 flipped `verified`, Next → P7
  (commit `5b874bb44`). Next leg: 6, phase P7 (slice 2 `self-supervising-diff`
  detector — the declared supervisory-surface list in code, the deterministic
  scan emitting the typed finding itself, the red-first suite, the
  GATE_INVENTORY row, the `materialized:` IR row).

## Leg 6 — first attempt stalled, owner-ordered restart (same packet)

- 2026-12-16 14:40 → 14:47 — Leg 6 landed the red-first suite alone (`d5ee9114a`)
  and implemented the detector on disk (module + runner wiring + GATE_INVENTORY
  + README + RUNNER rows + the REVIEW_PROCESS `self-supervising-diff@1` section
  + the adversarial-verdict `changedLines` DRY refactor + the 4 review-change
  ceilings re-basis). At 14:47 its JSON parse-check launched an open-ended
  `bun -e` scanner and the host never killed it — the leg hung 13 h with no
  Needs-help mark, killed by the owner at 03:56 2026-12-17.
- 2026-12-17 — the conductor (lane session) reconciled the stalled tree: the two
  trailing commas the stall left in `SKILL_CONTEXT_BUDGETS.json`'s re-basis
  sources are fixed (JSON parses; ceilings verified 31774/28339/28339/28813 =
  ceil(measured × 1.10)); 72 tests over the detector-adjacent suites PASS;
  `inviolable-rules` 18, `tool-choice-parity` 4, `cli-coverage` 11,
  `runner-launcher-drift` PASS.
- The baton carries the restart state and five stall guards (bounded diagnostics,
  per-command timeouts, no open-ended scanners, parse-verify after every JSON
  edit, green-committed immediately). The owner's order: restart the relay on
  the same packet — execute-phase is idempotent, the fresh leg reconciles the
  disk state into its evidence and finishes P7 (the AGENTS.md IR row
  `materialized:`, SPEC Log lines, O3 verified, the green commit). Next:
  dispatch leg `"6"` again.

## Leg 6 — P7 (slice 2 judge-immunity), restarted attempt

- 2026-12-17 — Leg 6 (restart) finished P7. The stalled tree was already green
  (detector 12 pass, impact set green); the gaps were closed here: the guide's
  laws table gains `IR15-judge-immunity` (`materialized: self-supervising-diff`,
  `inviolable-rules@1` 18 → 19 lines, pin re-based; guide 854 / 257 / 597 /
  19,090 est), the SPEC `## Log` gains E18/E19 + the `P7 work` line and `## Next`
  reads P8, O3 flipped `verified`. Commits `c20e11149` (detector + IR row + pins)
  and `8712b3257` (evidence + O3).
- Two defects the stall left were repaired: `prose-gate-inventory` FAILed
  `missing-token` (the GATE_INVENTORY row's token `self-supervising-diff
  finding —` was not a literal in its sibling suite — the assertion now names
  the emit line, so the gate reads it) and GATE_INVENTORY `machineLines` pinned
  105 against a measured 106 (re-based with the growth source recorded).
- Checks: `self-supervising-diff.test.mjs` 12 pass; the 13-suite test-impact set
  (`--base 5b874bb44`) green after `bun run bundle:skills`; `prose-gate-inventory`,
  `inviolable-rules` (15 rows), `red-first` (44 pairs), `skill-context` 39 +
  `--routes` 14 + `--documents` 9, `skill-lint`, `restatement-sweep`,
  `docs-generate --check`, `phase-lint`, `unit-doc validate` PASS. Pre-existing
  debts unchanged: version-parity `shipped-content-version` FAIL (the
  `.changeset` owed at P12), the `ceremony-re-measure` roadmap slug mismatch,
  the secret-scan 5 s per-test timeout under load (54 pass at the gate budget).
- Next: leg 7, phase P8 (slice 10 schema — the `model-capability` vocabulary,
  the role×capability matrix in `ceremony-profile@1`, the 402 fallback, the
  init-workspace interview slot, red-first; O14/O15 owed there).

## Leg 7 — P8 (slice 10 capability-keyed ceremony profiles)

- 2026-12-17 — Leg 7 finished P8: the `model-capability` closed vocabulary
  (`MODEL_CAPABILITIES` = `floor | mid | frontier`) and
  `MODEL_CAPABILITY_ROLE_FLOORS` (`{executor: floor, reviewer: mid}`) in the
  schema package; the `ceremony-profile@1` role×capability matrix keys
  (`model-capability`, `executor-capability`, `reviewer-capability`) with the
  two new typed refusals (`unknown-capability`, `empty-capability`); the crate's
  `.mjs` mirror and the router (`unit-route.mjs`) honour a declared class below
  a role floor (`capabilityRank`/`capabilityRoles`, the catalogue's `rolePieces`,
  fail-closed: an unknown class keeps the full ceremony); the pi package's
  `profileFallback.onCreditLimit` (`fall-to-next` default, `stop` configurable —
  the D3 answer) with the 402 `model_credit_limit_reached` fall-to-next in
  `dispatch.ts`; the `init-workspace` interview slot `CAP-01` and the template's
  `Model capability` charter slot. Commits `6091eabc3` (code + tests),
  `6bd6efc10` (evidence + O14/O15), `d7b9e1bf1` (obligation tag).
- Design decisions: D12 (the capability vocabulary + role×capability matrix
  shape) and D13 (the config key's four config-policy answers) in `decisions.md`.
- Checks: schema `bun run test` 1233 pass (the new `model-capability` suite);
  pi `bun run test` 1365 pass (the new `profile-credit-limit` suite, the
  `config-extension` byte-parity re-pinned, `runner-subcommands.generated.ts`
  regenerated — the P7 `self-supervising-diff` leaf); crate
  `ceremony-profile.test.mjs` 13 pass; `charter.test.mjs` 37 pass;
  `review-loop-discipline.test.mjs` exit 0; `test-impact --base HEAD` 23-suite
  set green; `test-obligation-tags` PASS; `red-first` 44 pairs PASS;
  `normative-drift` 24; `prose-gate-inventory`; `restatement-sweep`;
  `docs-generate --check`; `phase-lint`; `unit-doc validate` PASS.
- Pre-existing debts unchanged: `version-parity-gate --content` names
  `agentic-workflow`, `agentic-workflow-schema` (newly in the set),
  `pi-agentic-workflow` as `shipped-content-version` (the `.changeset` owed at
  P12); the `ceremony-re-measure` roadmap slug mismatch (emitter re-slug at P12).
- Next: leg 8, phase P9 (slice 4 recall eval — research-graded).

## Leg 8 — P9 (slice 4 review-recall eval)

- 2026-12-17 — Leg 8 took P9 (slice 4): the review-recall eval. Corpus
  `docs/research/2026-12-16-review-recall-eval/harness/corpus.json` — 8
  revert-named commits (4 replayable + 4 excluded with reasons), 7 REVIEW-FAIL
  unit records (RF-1..RF-7), the #1002 seeded contrast pair (CM-1). Harness
  `recall.mjs`: the context prompt consumes the shipped `review-change` skill AS
  A SKILL — its default reading order read verbatim from SKILL.md §Progressive
  loading (SKILL → REVIEW_PROCESS → ADVERSARIAL_RECOMMENDATION →
  PERSIST_AND_DECIDE → OUTPUT_AND_GUARDRAILS), the skill's own charter and
  applicability matrix; the run is three separate layers (raw → post-verify →
  final), scored per layer by answer-key keyword overlap.
- Measured: 3 × 22 = 66 nan calls; raw 20/22 key hits (137 findings,
  748,285 tokens), post-verify 21/22 (139, 751,971), final 21/22 (140,
  744,986); one parse error per layer (REV-7 glm5.3-flash — raw JSON unescaped
  escape), recorded. Results `results/recall-2026-12-16.csv` (67 lines), report
  `report.md`, 66 raw call records under `harness/out-recall/`.
- Report-only: the shipped skill was not edited (S4 non-goal). Commits
  `84ec732c0` (slice), `883c91a6b` (SPEC Log E23–E25 + `P9 work` + Next → P10;
  O5/O6 `verified`). `test-impact --base HEAD` → `empty` (prose + research
  harness only — the research-graded verdict); `domain-separation` 6,
  `guide-split` 17, `corpus-delta-check` 43 pass; `unit-doc validate` ok;
  `phase-lint` PASS. Pre-existing debts unchanged (version-parity
  `shipped-content-version`, the `ceremony-re-measure` slug mismatch).
- Packet validated: `runner relay check 812-review-system-fold` PASS. Next leg:
  9, phase P10 (slice 1 re-measure report subcommand, red-first).

- 2026-12-17 — Leg 9 took P10 (slice 1): the ceremony re-measure report. The
  `ceremony-re-measure` runner subcommand
  (`packages/agentic-workflow/src/ceremony-re-measure/index.mjs`) joins the
  telemetry rows (`readTelemetry` — the `tier-cost@N` ledger or the session
  JSONL), the `gate-receipt@1` machine receipt
  (`.agentic-workflow/gate/gate-receipt.json`) and the guide's declared
  `ceremony-profile@1` per-piece costs (through the shared
  `readCeremonyProfile`). Every published ceremony piece answers one cell — a
  `keep`/`retune`/`drop` candidate or the literal `not-measured` — never
  omitted; the cadence key is the model generation the rows measured
  (`--previous <file>` reads the previous run's envelope; a changed generation
  answers `due`, the same `current`); the report is advisory only
  (`advisory_only`, no owner verdict); a project with neither a telemetry store
  nor a receipt is refused by name (exit 2), and so is a missing guide.
- Red-first: the suite `packages/agentic-workflow/test/ceremony-re-measure.test.mjs`
  landed alone observed failing on the missing module (red commit `9644eb715`),
  then the implementation landed green (`9833f451e`).
- Registered in the runner dispatch table + help registry; the closed
  dispatch-table pin (`runner.dispatch.test.mjs`) grew its new row and the crate
  README usage line + table row, the `RUNNER.md` row and the `GATE_INVENTORY`
  row follow; the pi runner-subcommands leaf was regenerated to 84 names.
- Checks: `ceremony-re-measure.test.mjs` 11 pass · `runner.dispatch.test.mjs` 7 ·
  `cli.help.test.mjs` 25 · `ceremony-profile.test.mjs` 13 ·
  `telemetry-query`/`telemetry-grammar` 28 · pi `bun run test` 1365 pass ·
  schema `bun run test` 1233 pass · `skill-context` 39 + `--routes` 14 PASS ·
  `docs-generate --check` PASS · `prose-gate-inventory` 100 rows PASS ·
  `restatement-sweep` 0 findings · `inviolable-rules` 15 rows · `red-first` 44
  pairs PASS · `test-obligation-tags` 77 suites PASS · `phase-lint` PASS
  (`b50bfde0…`) · `normative-drift` 24 pass · `doc-discipline` 21 pass ·
  `unit-doc validate` ok. A pre-existing two-file-process coupling
  (`runner.extensions.test.mjs` fails on HEAD under a shared process) is
  unrelated. Commits `9833f451e` (slice), `b7466d9a8` (evidence E26–E28 + `P10
  work` + Next → P11; O1/O2 `verified`). Noticed at P10: the shipped
  `telemetry query` reads this repo's TIER_COST.md as zero sample rows (the
  `tier-cost-compare@1` block sits before the samples table) — the report is
  honest (`not-measured`), it does not invent around it.
- Packet validated: `runner relay check 812-review-system-fold` PASS. Next leg:
  10, phase P11 (slice 3 commit-stamp disposition).

- 2026-12-17 — Leg 10 took P11: the slice 3 (commit verification stamps, #813)
  disposition. The audit table's ruling is **declined — owner-declared low
  priority**: the plan's P11 line names this route as the alternative to
  delivering the trailer writer + gate ("the decline with the owner's
  low-priority reason when nobody consumes the surface (the issue's own
  words)"), and issue #813's own text is that verdict ("could be declined
  without controversy if nobody consumes it" — roadmap row 813 names the owner
  verdict on record; the pre-spec says the same). Zero consumers was measured,
  not asserted: five bounded greps (`how-verified`, `verification stamp`,
  `commit-stamp`, `commit stamp`, `verified-by trailer`) over `skills/`,
  `template/`, `packages/`, `scripts/`, `docs/workflow/`,
  `docs/architecture/` return 0 files each (E29). The merge-time proof already
  lives in `gate-receipt@1` (`gate-receipt run|verify`) plus `audit-pr`'s
  SHA-bound comment.
- The disposition landed in `docs/features/812-review-system-fold/research.md`
  (new `## Slice 3 disposition — commit verification stamps (P11, 2026-12-17)`
  section: the row with its existing-producer column, the owner's low-priority
  verdict, the zero-consumer evidence, and what the surface would have been —
  kept for the record, never built); `planning-obligations.md` row O4 flipped
  to `verified`. Roadmap row 813 is untouched (its `idea` status and summary
  stay — the decline lives in this unit's audit table).
- Checks: `rg -n "commit stamp" …/research.md` exit 0 (the P11 validator) ·
  `test-impact --base HEAD` `empty` (3 prose files, 0 executable — no test
  invented) · `phase-lint` PASS 12 phases (`b50bfde0…`) · `unit-doc validate`
  ok · `docs-generate --check` PASS · `restatement-sweep` 0 · `skill-context`
  39 PASS · `prose-gate-inventory` PASS · `test-obligation-tags` 77 PASS ·
  `inviolable-rules` 18 pass · `red-first` 20 pass (60 s timeout run — the 5 s
  per-test budget times the whole-tree scan out under load, re-run green) ·
  `doc-discipline` 21 pass · `normative-drift` 24 pass · `relay check` PASS.
- Commit `f98b08376` (the disposition + the obligations flip + the SPEC log
  lines E29/P11 work + `## Next` → P12). Baton saved: state Active, legs 10 → 11,
  phase P12. Noticed at P10 and still true: the shipped `telemetry query` reads
  this repo's TIER_COST.md as zero sample rows — the report is honest.
- Packet validated: `runner relay check 812-review-system-fold` PASS. Next leg:
  11, phase P12 (close-out).

## Leg 11 — P12 (close-out)

- 2026-12-17 — Leg 11 took P12 (close-out): the two carried debts closed, the
  three root-suite reds repaired at their owners, the gate green, the evidence
  lines E30–E33 + G1 written, the review verdict R1 written, O16/O17 flipped to
  `verified`.
- Debts: `.changeset/812-review-system-fold.md` (create --level minor, four
  packages + four skills; lint ok; version-parity --content PASS; release plan
  5.1.0 plan-only, E30). Roadmap row 812 re-slugged by the crate writer
  (`roadmap read --nn 812` → `rowUpsert --expect`; receipt pass, `812f2034 →
  8e3175f0`; roadmap-settle PASS; docs-generate --check PASS, E31).
- Gate reds repaired (E32/E33): self-supervising-diff suite commits with
  `git -c` (git-config-writes PASS); the reading ledger gains 3 exclusion
  directives for the harness raw-run dirs + 5 rows for the slice-4/7/8 files
  (reading-coverage covered); unit 974's AC-NG pin narrows its bare `CAP` filter
  to `CONVERGENCE|REVIEW.*CAP` (justification row in decisions.md) so the
  sanctioned `MODEL_CAPABILITY*` exports don't collide.
- Gate (G1): `gate-receipt run` exit 0, receipt verdict pass, 23/23 checks;
  `local-gate: PASS — 23 step(s) in 304s`; receipt manifest digest `e0fe2b39…`
  binds `8c0f736ee`.
- Review verdict R1 in the unit doc: `REVIEW-VERDICT: PASS`, 0 material / 3
  report-notes, evidence reproduced, AC hash re-derived `1cab85c5…` = frozen,
  non-goals sweep O16 recorded. The REVIEW-VERDICT block had to be unindented at
  column 0 for `reviewVerdictOf`'s four-line grammar (fixed in e5ba463a5).
- Commits: ab98a3282 (debts), 529c11912 (root-suite repairs), 8c0f736ee (AC-NG
  pin + decisions justification), 10399df08 (E30–E33 + G1 + R1 + O16/O17),
  e5ba463a5 (REVIEW-VERDICT block grammar).
- `relay check` PASS. Next leg: 12 — the **relay coherence review** (a fresh
  runner performs the final review of the whole relay result; attempts used
  0/3). The release step (PR open + review-receipt post) is a forge action left
  for the owner/PR stage.

## Leg 12 — the relay coherence review (final review)

- 2026-12-17 — Leg 12 performed the relay's fresh-context final review (the
  leg-11 baton's only remaining gap) against the charter (AC1–AC12) and the
  project guidance, at HEAD `475b1cd6d` before the corrections.
- Verified: AC section hash re-derived with the owner reader `sectionText` →
  `1cab85c5…` = the `ac-hash:` frozen at P3; AC1–AC12 walked row by row
  (decisions receipts, ceremony-re-measure output, the single IR15 row, the
  #813 declined row, the recall eval, the Wave check, the audit table's #1002
  cross-references, the campaign report, the 2612.02313 paragraph,
  `declaredGateAbsence`, `MODEL_CAPABILITIES`/`onCreditLimit`); `unit-doc
  validate` ok, `phase-lint` PASS, `roadmap-settle` PASS, `docs-generate
  --check` PASS.
- **Material gap found and repaired:** `corpus-delta-check` FAILed at leg-12
  HEAD — the R1 review-mark line (10399df08) landed after the gate receipt was
  bound to 8c0f736ee, so `reviewMarks` measured 237 against a carrier
  accounting for 236. Declared delta `20261217-812-review-system-fold-review-1.json`
  (review, 8c0f736ee → 10399df08, findings 0, reviewMarks 1). The R2 review node
  moved the counter again → `…-review-2.json` (475b1cd6d → a37bd2ee6, findings 0,
  reviewMarks 1). `corpus-delta-check --check` PASS (1215/238, 646 commits swept).
  The stale receipt was re-bound: `gate-receipt run` → pass 23/23 at HEAD
  `4e0655179` (digest d6bf130c…), `gate-receipt verify` → status current, pass.
  `local-gate: PASS — 23 step(s) in 370s`.
- Report-notes: E30's "four packages + four skills" wording corrected to "the
  three shipped packages + the five skills" (prose only); the release step (PR
  open + review-receipt post) stays the owner/PR stage — no PR on this branch
  yet, so the machine review receipt is not emitted here.
- Commits: `475b1cd6d` (R1 corpus delta), `a37bd2ee6` (R2 + E30 wording + the
  R1-delta record), `7afcc3d68` (R2 corpus delta), `4e0655179` (log-session
  entry). Baton: state **Complete**, legs 12 → done, review PASS (1/3 attempts
  used), blocks none. No successor dispatched — the finish line is met.

## Leg 12 (cont.) — the main integration (owner-directed by the user's "resuelve el conflicto")

- 2026-12-17 — PR #1031 reported `mergeable: CONFLICTING` (main 258 commits
  ahead of the merge base 5f2469a3a). Merged origin/main into the branch — a
  normal merge, no rewrite, no force (`2430d6221`).
- Six conflicted files resolved by union: the runner usage line and dispatch
  table keep both sides' commands (`self-supervising-diff`,
  `ceremony-re-measure` beside main's `guide-bytes`); the second-read ledger
  unions both sides' pre-spec rows; ROADMAP's six duplicated main rows
  (1018–1023) deduped; the 812 row's slug reverted by the checkout was
  re-applied through the roadmap writer (CAS receipt pass `56a55f8d →
  e1280466`); the budgets manifest's document ceilings re-pinned with recorded
  growth sources (AGENTS.md 855/598/20,756; GATE_INVENTORY machineLines 108;
  batch-scheduler 3604/4470 + the #865 sources; performance-patterns 3333 +
  the #975 source); schema dist rebuilt.
- The merge pushed the guide's split prefix to 33,136 B over the 32,768 B host
  ceiling (the IR15 row is the growth) — compressed the hook prose and layout
  comments back under (`8e29e3bec`), `guide-bytes` 10 pass,
  `skill-context --documents` PASS.
- Checks: `local-gate --push-base <merge-base>` PASS 26 steps; after the merge
  23-step receipt run PASS 344s; `roadmap-settle` PASS (382 docs, 0
  violations); `docs-generate --check` PASS; `corpus-delta-check --check` PASS
  (1215/242, 16 deltas); `runner.dispatch` + `ceremony-re-measure` +
  `self-supervising-diff` suites green; `runner.extensions` 17 pass.
- Pushed `e38bce5f1..8e29e3bec` (hook gate PASS); PR #1031 → `MERGEABLE /
  CLEAN`; `review-receipt emit --pr 1031 --head 8e29e3bec --scope-base
  origin/main` → current + posted. `gate-receipt verify` → current.
- Baton: Review line at the new head, Blockers none. The relay's remaining
  item is the owner's merge decision on the now-clean PR.
