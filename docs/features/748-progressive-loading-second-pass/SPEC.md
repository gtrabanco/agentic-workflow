---
type: feature
scope: medium
ac-hash: e2e3941d43ded1031f1a35aecda7166f13d1c5eff5a5ff4b17bba6a3f68effb3
# roadmap_summary: <one line shown in the roadmap's Summary/Notes cell; unset falls back to the One-line>
---

# 748 — progressive loading, second pass

> One-line: slim the four fattest skill entrypoints by moving mass behind `references/` — move-only byte relocation plus owner-backed restatement removal, zero function change.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"glm5.3-flash"}}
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

Requirements cut from forge-read issue #748 (owner request, verbatim quotes; the
read ran through `runner forge-read issue 748`, exit 0, on 2026-12-18).

**S1 — Slim `fold-findings`.**
> "A **second progressive-loading pass** over the four fattest entrypoints: same contract, zero function change, level-2 mass moved behind `references/`." (fold-findings is the first of the four target rows; 6,882 est tokens measured in the issue body, 7,722 re-measured on this tree at creation.)

**S2 — Slim `init-workspace`.**
> "their procedure detail lives in the always-loaded body with *less* behind references than smaller skills keep there" — init-workspace is "one of the two anti-patterns" (7,402 est in the issue, 8,197 re-measured here); "`Unit document conventions` (33 lines) duplicates the unit-doc template and can become a named pointer".

**S3 — Slim `execute-phase`.**
> same pass goal, third target row (5,606 est in the issue, 5,725 re-measured here).

**S4 — Slim `log-session`.**
> same pass goal, fourth target row (3,175 est in the issue, 3,286 re-measured here); it is the entrypoint keeping 0 references behind it.

**S5 — Re-pin the context budgets.**
> "Budget re-pins in `SKILL_CONTEXT_BUDGETS.json`; the checker's PASS line must keep naming 33 skills with lowered totals."

**S6 — Land a changeset.**
> "`.changeset/`." (an intent file covering the slimming release)

**S7 — Non-negotiables binding every requirement.**
> "1. Every moved line keeps exactly one owner; the body names the reference one hop deep, never a link chain. 2. Total function surface unchanged: any statement dropped outright must name an existing owner surface (IR11) or not be dropped. 3. `check-skill-context.mjs` PASS both before and after, with the four targets strictly lower and no other skill higher."

## Impact

- **Consumers of the deliverables:** agent sessions that load the four entrypoints (the 33-skill installs); the staged pi package bundle (`packages/pi-agentic-workflow/skills/`, rebuilt at test/pack time — must be re-staged so parity suites read the slimmed tree); `docs/workflow/SKILL_CONTEXT_BUDGETS.json` (ceilings move down).
- **What this unit consumes:** the suite lock map recorded in this folder's `decisions.md` (which body literals are suite-pinned and immovable); the owner surfaces of every deduped restatement (issue #748 names templates, LEDGERS.md, TESTS.md; the sweep carried each one further: `FOLDING.md`, `BOOTSTRAP_DISCOVERY.md`/`BOOTSTRAP_WRITE.md`, `TURN_CONTRACT.md`).
- **What stops being true:** the four SKILL.md bodies stop carrying the moved sections; `runner skill-context` totals for the four skills drop; the manifest's skill ceilings drop with them.
- **Ask-before-touching:** `skills/execute-phase/references/EXECUTION_CONTRACT.md` and `skills/fold-findings/references/FOLD_PROCESS.md` grow (moved bytes inbound) — both carry reference ceilings in the manifest that re-pin in the same change.

## Surfaces

- `skills/fold-findings`
- `skills/init-workspace`
- `skills/execute-phase`
- `skills/log-session`
- `docs/workflow/TIER_COST.md`
- `skills/audit-docs` (cross-reference checks)

The last two resolve as verification-only surfaces (D5): no TIER_COST sample row
is rewritten by this unit (its rows are dated campaign measurements), and
audit-docs is the drift protection the issue names, run — not edited.

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `docs/workflow/SKILL_CONTEXT_BUDGETS.json` | ceilings re-pinned with declared sources (S5) | P5 |
| staged pi package skills bundle | re-staged by the crate's test/build step so parity reads the slimmed tree | P6 |
| `skills/audit-docs` cross-reference checks | run as drift protection over the moved pointers | P6 |
| `docs/workflow/TIER_COST.md` | no edit — its rows are dated campaign measurements, none cites the four entrypoints' token totals | n/a — the surface appears in #748 §Surfaces as a verification target only (D5) |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| docs-language (IR9, English-only committed artifacts) | every touched file | edit-time rule; `doc-discipline.test.mjs` (docs-language) validates |
| skill context budgets | the four skills + grown references | AC2/AC5; `runner skill-context` validates |

The charter's `Standing requirements` slot: the slot carries no standing list for
this repo beyond the boundary rows recorded in `## Project charter`
(`AGENTS.md`); no additional row applies. Nothing here builds a UI, ships a
network surface, or touches production data (`n/a` rows collapsed into the two
above).

## Retirements

Strictly additive on files, subtractive on prose, with each deletion owner-backed
(D2):

- `skills/fold-findings/SKILL.md` sweep-declaration restatement → owner
  `skills/execute-phase/references/FOLDING.md` (`sweep-declaration@1`, the
  normative-surfaces owner). Negative-capability pin: `rg -c "swept: /" skills/fold-findings/SKILL.md` → 0 after P1.
- `skills/init-workspace/SKILL.md` unit-document-conventions detail → owner the
  unit-doc templates (`docs/features/_TEMPLATE/SPEC.md` +
  `docs/fix/_TEMPLATE/SPEC.md`). Pin: `rg -c "fourteen fixed sections|14 sections" skills/init-workspace/SKILL.md` → 0 after P2.
- `skills/init-workspace/SKILL.md` charter-round restatement detail → owners
  `skills/init-workspace/references/BOOTSTRAP_DISCOVERY.md` §Charter interview +
  `references/BOOTSTRAP_WRITE.md` step 4. Pin inside P2's validator.
- `skills/log-session/SKILL.md` writer-command detail → its new landing
  `skills/log-session/references/JOURNAL.md` (move-only; the body keeps the
  invocation one-liners).
- No retirement applies to `execute-phase` beyond the claim-loop detail move
  (move-only, no deletion); an empty remainder states its reason: the file's fat
  is suite-locked contract blocks (turn contract, gates, closing blocks), which
  must stay.

## Non-goals

From #748, verbatim:

- No wording/behavior change of any contract (this unit is byte-relocation +
  pointerization, not a rewrite — the GOLDEN_FIXTURE question stays
  `prose-only, empty test impact`).
- No review-* set change, no template change, no package code change.

Plus: no suite edit of any kind (IR3 — the suite pins recorded in decisions.md
D1 decide which sections stay in-body); no skill `version:` bumps (the train
stamps them at cut); no new gate, detector or script.

## Risk tier

Computed, never chosen — `runner ceremony tier classify` on the unit's declared
paths, run 2026-12-18 (Evidence E2):

- **Tier** — `standard` · **Task Size** — understood / contained / resumable-from-diff (`task_size.ceremony = unit-doc`, `verification = gates`)
- **Named high-risk item** — none — not a high-tier unit (`signals: []`)

## Future

none — the request deferred nothing; the ~60% ratio shortfall (if the suite pins
hold it above target) is recorded in decisions.md D4, never as a Future row (it
is a standing constraint, not deferred work).

## Future cost

- The manifest's skill ceilings for the four targets sit at their new lower
  values; every future growth to these four bodies pays a declared re-basis with
  its source named (binds future units touching these files).
- The moved procedure blocks live one hop deep; a future editor of a moved rule
  edits the reference, not the body (binds future fold/log/bootstrap editors).

## Applicable tests

n/a — no tests step for this unit

(prose-only change; the issue's own verdict — "the GOLDEN_FIXTURE question stays
`prose-only, empty test impact`". The suites that read the four files stay
green as implement-phase validators: `review-loop-discipline`, `journal.surfaces`,
`relevant-files`, `risk-tier-ceremony`, `doc-discipline`, `normative-drift`,
`skill-lint`, `invocation-drift`, `promise-coherence`, `check-skill-context`.)

## Known pre-existing issues

- Engram `session-ambiguity` degraded (`ambiguous_active_runtime_sessions` 1
  finding + `sync_target_closed_space` 20 findings; HTTP/mcp-runner/binary/
  sync-staleness/instance-id all ok) — `runner memory probe` exit 0, verdict
  `degraded`. **Affects** this unit's memory boundaries only: saves proceed
  under the degraded-not-blocking rule, the mirror marked pending. Does not
  affect the change itself.
- bun pin: `.bun-version` requires 1.5.0; this worktree provisioned bun 1.5.0
  canary (`bun upgrade --canary`) to satisfy `runner setup-env --check` — the
  same channel CI cites (188b1b98c). **Does not affect** the change (toolchain
  only).

## Acceptance criteria

Induced from forge-read issue #748 §Acceptance criteria, §Non-negotiables and
§In scope, on the owner scenario "an agent session loads one of the four
entrypoints and pays fewer always-loaded tokens for the same contract":

- **AC1** — Strictly-lower targets: after the pass, `runner skill-context`
  reports each of the four entrypoints strictly lower than its 2026-12-18
  baseline (fold-findings 7,722 · init-workspace 8,197 · execute-phase 5,725 ·
  log-session 3,286 est tokens). The ~60% reduction is the issue's declared
  target this measurement records, never a gate — the achievable ratio per skill
  is capped by the suite-pinned contract blocks (D1) and each resulting ratio is
  recorded in Evidence.
- **AC2** — No regression elsewhere: `runner skill-context` exits 0 over every
  discoverable skill (the PASS line keeps naming all skills), with no other
  skill's estimate higher than its pre-pass value.
- **AC3** — One landing, one hop: every moved block lands in exactly one
  `references/` file — the new `skills/fold-findings/references/FOLD_DELETE.md`,
  `skills/fold-findings/references/FOLD_CLAIMS.md`,
  `skills/log-session/references/JOURNAL.md`, plus the grown
  `FOLD_PROCESS.md`/`EXECUTION_CONTRACT.md` — each named by its body's
  progressive-loading route or step pointer exactly once, and every moved
  procedure reachable from the body in ≤1 hop.
- **AC4** — Zero function change: every moved section keeps its procedure
  observable elsewhere at equal strength; restatement removals only where an
  owner surface exists (each removal row recorded in decisions.md D2); the
  reading suites (listed in Applicable tests) stay green.
- **AC5** — Honest re-pin: `docs/workflow/SKILL_CONTEXT_BUDGETS.json` re-pins the
  four skills' ceilings downward and any grown reference's ceiling with the
  growth/shrink source declared in its `sources`; `runner skill-context` and
  `runner skill-context --routes --json` report zero failures, and
  `runner skill-context --documents` stays PASS.
- **AC6** — Dry-run route check: the fold queue, the bootstrap route, the
  upgrade route and the log route each reach their moved procedure through the
  named reference — quoted as route blocks in Evidence — without loading the
  whole body.
- **AC7** — `.changeset/` intent file present for the slimming;
  `bun scripts/lint-changeset.mjs` exits 0.
- **AC8** — Project gate green at close: `bun scripts/local-gate.mjs` exit 0,
  run as the producer in the receipt stage.

## Tasks

- P1 — Slim `fold-findings` (delete-row split): create `references/FOLD_DELETE.md` holding the fix-now (delete) row moved from the body, then name it one hop from the body (validator: `runner skill-context --skill fold-findings` exit 0; `bun test packages/agentic-workflow/test/review-loop-discipline.test.mjs` exits 0)
  (Implements: S1, S7)
  - Relevant files: skills/fold-findings/SKILL.md, skills/fold-findings/references/FOLD_DELETE.md
- P2 — Slim `fold-findings` (claims split): create `references/FOLD_CLAIMS.md` holding the claim-evidence loop detail moved from the body, named one hop (validator: `bun test packages/agentic-workflow/test/review-loop-discipline.test.mjs` exits 0)
  (Implements: S1, S7)
  - Relevant files: skills/fold-findings/references/FOLD_CLAIMS.md
- P3 — Slim `fold-findings` (body reduction + dedup): move Step 0's findings-carrier schema detail and the six guardrail narration paragraphs (sweep inversion, net narration, defect identity, per-file review state) into `references/FOLD_PROCESS.md`; dedup the in-body sweep-declaration restatement to its `FOLDING.md` owner pointer (D2 rows 1–3); leave the suite-pinned REPAIR-RECEIPT, freeze-batch, closing-block and decision-input blocks byte-in-place (D1) (validator: `runner skill-context --skill fold-findings` main estimate < 7,722; `rg -c "swept: /" skills/fold-findings/SKILL.md` exits 1 — the negative-capability pin; `bun test tests/invocation-drift.test.mjs` exits 0)
  (Implements: S1, S7)
  - Relevant files: skills/fold-findings/SKILL.md, skills/fold-findings/references/FOLD_PROCESS.md, skills/execute-phase/references/FOLDING.md
- P4 — Slim `init-workspace` (conventions pointer): turn `Unit document conventions` into a named pointer to the two unit-doc templates (`docs/features/_TEMPLATE/SPEC.md`, `docs/fix/_TEMPLATE/SPEC.md`), keeping the lane-history sentence and the consent-rule rows the suites pin byte-in-place (D1) (validator: `runner skill-context --skill init-workspace` main estimate < 8,197; `bun test packages/agentic-workflow/test/journal.surfaces.test.mjs` exits 0)
  (Implements: S2, S7)
  - Relevant files: skills/init-workspace/SKILL.md
- P5 — Slim `init-workspace` (charter + guardrails condense): condense the §Charter restatement to the two owner references (BOOTSTRAP_DISCOVERY §Charter interview, BOOTSTRAP_WRITE step 4) keeping the blocking-identity rule one hop; condense consent/seam/journal/secrets/permission-layer guardrail bullets to their owner pointers where the owner exists; trim §Consent's duplicated dispatch order to the canonical TURN_CONTRACT pointer (validator: `runner skill-context --skill init-workspace` exit 0; `bun test packages/agentic-workflow/test/charter.test.mjs packages/agentic-workflow/test/needs-input.test.mjs packages/agentic-workflow/test/substrate.test.mjs` exit 0)
  (Implements: S2, S7)
  - Relevant files: skills/init-workspace/SKILL.md
- P6 — Slim `execute-phase` (claim-loop split): move the claim-evidence loop detail (ledger, reproduction, loop, admission rule, row shape) to `references/EXECUTION_CONTRACT.md`, the body keeping the S5 pointer (validator: `runner skill-context --skill execute-phase` main estimate < 5,725; `bun test packages/agentic-workflow/test/relevant-files.test.mjs` exits 0)
  (Implements: S3, S7)
  - Relevant files: skills/execute-phase/SKILL.md, skills/execute-phase/references/EXECUTION_CONTRACT.md
- P7 — Slim `execute-phase` (pointer condense): condense the orchestrate-path paragraph to its `ORCHESTRATE.md` owner pointer and the memory-boundary post-step to the MEMORY.md protocol pointer; trim descope and red-gate prose to the owner references; keep the suite-pinned tokens (`runner relevant-files`, read set, forward-propagation, `phase-contract`, `references/risk-tiers.md`) byte-in-place (validator: `runner skill-context --skill execute-phase` exit 0; `bun test tests/risk-tier-ceremony.test.mjs` exits 0)
  (Implements: S3, S7)
  - Relevant files: skills/execute-phase/SKILL.md
- P8 — Create `skills/log-session/references/JOURNAL.md` holding the writer-command detail the P9 reduction moves out of the body (validator: `bun test packages/agentic-workflow/test/session-close.test.mjs packages/agentic-workflow/test/log.render.test.mjs packages/agentic-workflow/test/log.publish.test.mjs` exit 0)
  (Implements: S4, S7)
  - Relevant files: skills/log-session/references/JOURNAL.md
- P9 — Reduce the `log-session` body: move Process steps 2–5's writer-command detail (render flags, fragment-carrier invocation, staleness `--supersedes` recipe, session-close contract) into `references/JOURNAL.md` (P8's file) and keep the two-doors flow, the status-words-verified rule, the invocation one-liners, the JOURNAL.md pointer and the closing block (validator: `runner skill-context --skill log-session` main estimate < 3,286; `bun test packages/agentic-workflow/test/journal.surfaces.test.mjs` exits 0)
  (Implements: S4, S7)
  - Relevant files: skills/log-session/SKILL.md
- P10 — Re-pin `docs/workflow/SKILL_CONTEXT_BUDGETS.json`: four skill ceilings to
  the measured new totals with the shrink source declared; FOLD_PROCESS and
  EXECUTION_CONTRACT reference ceilings re-pinned for the moved bytes in; routes
  re-checked and re-pinned if any `--routes --json` failure appears (validator: `runner skill-context` exit 0 PASS over all skills with no other skill higher; `runner skill-context --routes --json` failures empty; `bun test packages/agentic-workflow/test/check-skill-context.test.mjs` exits 0)
  (Implements: S5, S7)
  - Relevant files: docs/workflow/SKILL_CONTEXT_BUDGETS.json
- P11 — Write `.changeset/748-progressive-loading-second-pass.md` covering the slimming release (validator: `bun scripts/lint-changeset.mjs` exits 0)
  (Implements: S6, S7)
  - Relevant files: .changeset/748-progressive-loading-second-pass.md
- P12 — Drift-protection sweep: run the cross-reference/drift checks over the changed trees (`runner docs-generate --check`, `bun scripts/skill-lint.mjs`, `bun test tests/reading-coverage.test.mjs` for touched rows, staged-bundle parity `bun test packages/agentic-workflow/test/skill-parity.test.mjs` after re-staging, `runner skill-context --documents`) (validator: `runner docs-generate --check` exits 0; named suites exit 0)
  (Implements: S7)
  - Relevant files: docs/features/748-progressive-loading-second-pass/SPEC.md
- P13 — Verification close: full `runner skill-context` PASS scan (AC1/AC2 numbers into Evidence) and the four route dry-run quotes (AC6) pasted into Evidence (validator: `runner skill-context` exit 0 over all skills)
  (Implements: S7)
  - Relevant files: docs/features/748-progressive-loading-second-pass/SPEC.md
- P14 — Receipt close: diff guard over the unit pasted verbatim (a breach re-triages, recording an exception), then the gate receipt as producer (AC8) (validator: `runner gate-receipt run` exit 0; `runner diff-guard --base <first-unit-commit> --unit 748` block pasted)
  (Implements: S7)
  - Relevant files: docs/features/748-progressive-loading-second-pass/SPEC.md

### Planning evidence

Ledger frozen as the unit folder's `planning-evidence.md` (M unit — the sizing
rule's separate-file home; never both).

### Obligations

Ledger frozen as the unit folder's `planning-obligations.md` (M unit — never
both).

## Triaged steps

```text
TRIAGE — 748-progressive-loading-second-pass (feature)
Steps: research, design, plan, implement, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: tests: tests n/a
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .agentic-workflow/relays/748-progressive-loading-second-pass
relay-seam: ask (relay.seam; absent = relays) — the question stays open
relay-next: create .agentic-workflow/relays/748-progressive-loading-second-pass/ (charter → docs/features/748-progressive-loading-second-pass/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 748-progressive-loading-second-pass P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/748-progressive-loading-second-pass/status.md then agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/748-progressive-loading-second-pass", leg: "1") as the final action · legs: 15 = 14 phases + 1 coherence review
```

> Run 2026-12-18 against the filled SPEC (post-seed-commit `4a938bac5`); legs 15 = 14 phases + 1 coherence review. The relay line routes the execution hand-off: the owner decides relay legs vs inline before phase P1 (decisions.md D7, §Next).

## Findings

OPEN rows only; appended by `review-change` and `triage-issue` (`findings-table@1`).

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-18, the request, verbatim:
  ```
  REFACTOR: second progressive-loading pass — slim the four fattest entrypoints (fold-findings 6.9k, init-workspace 7.4k, execute-phase 5.6k, log-session 3.2k est. tokens) by moving mass behind references, zero function change
  ```
- **E1** — 2026-12-18, `runner setup-env --check` · exit 1 first run (serena-cache, schema-dist, pi-crate-modules, dogfooding-vehicle missing in the fresh worktree; bun 1.4.4 behind the 1.5.0 pin) → `bun install` + `bun upgrade --canary` (1.5.0) + `runner setup-env` · exit 0 → re-check · exit 0 PASS (vehicle armed to this worktree's bin).
- **E2** — 2026-12-18, `runner ceremony tier classify --paths skills/fold-findings,skills/init-workspace,skills/execute-phase,skills/log-session` · exit 0 · tier `standard`, reason `executable-content`, `signals: []`, task_size understood/contained/resumable, ceremony `unit-doc` — the Risk tier section's verdict.
- **E3** — 2026-12-18, `runner memory probe` · exit 0 · `degraded` (session-ambiguity: `ambiguous_active_runtime_sessions` 1 finding + `sync_target_closed_space` 20 findings; all other checks ok) — recorded, said once, row in Known pre-existing issues.
- **E4** — 2026-12-18, `runner skill-context --skill fold-findings --skill init-workspace --skill execute-phase --skill log-session` · exit 0 · fold-findings 7,722 est / 496 lines / 3 refs · init-workspace 8,197 / 520 / 10 · execute-phase 5,725 / 423 / 9 · log-session 3,286 / 246 / 0 — the AC1 baselines (issue body's 2026-11-27 numbers: 6,882 / 7,402 / 5,606 / 3,175 — the tree has grown since).
- **E5** — 2026-12-18, `elicitation` — pre-spec written
  (`docs/pre-spec/2026-12-18-748-progressive-loading-second-pass.md`), `questions: none`; the design step's D1–D5 derive from the suite lock map and owner surfaces, no ask earned beyond the relay seam (whose question is asked once, routed to the owner).
- **E6** — 2026-12-18, `runner scaffold-contract authoring <unit-doc>` · first run verdict SCAFFOLD DEFECT (ac-hash stale — my first hash summed a different section slice) → re-computed with the crate's own `sectionText` slice rule · ACCEPTANCE MATCH · SCAFFOLD OK.
- **E7** — 2026-12-18, `runner unit-doc 748-progressive-loading-second-pass validate` · ok:true, violations [] (after the obligations ledger statuses moved `open → planned` per LEDGERS.md §2's closed vocabulary).
- **E8** — 2026-12-18, `runner phase-lint <unit-doc>` · verdict PASS, 14 phases (P1–P14), fingerprint `fd94dc2128cd75d989d04c165dc600a29766d61d97b49a84a634fbe7a63b4b31`. En route: three lint repairs, all plan-shape, never gate-dodging — P-numbers must be bare (`P1a` is unparseable by `UNIT_DOC_BULLET`), one atomic concern per phase (P8's file creation split from P9's move), and no standalone `or` in task text (P14's branch wording).
- **E9** — 2026-12-18, Phase P1 landed: `skills/fold-findings/references/FOLD_DELETE.md` created (24 lines, the `fix-now (delete)` row's three bounding rules moved verbatim) and `skills/fold-findings/SKILL.md`'s section reduced to a one-hop pointer. `runner skill-context --skill fold-findings` · exit 0 · 7,463 est / 479 lines / 4 refs (was 7,722 / 496 / 3; ceiling 8,495 / 546, unchanged). `bun test packages/agentic-workflow/test/review-loop-discipline.test.mjs` · exit 0 (fold-findings suite-pinned literals intact). One-hop: `rg -n FOLD_DELETE skills/fold-findings/SKILL.md` → 1 hit at line 81.
- **E10** — 2026-12-18, Phase P2 landed: `skills/fold-findings/references/FOLD_CLAIMS.md` created (45 lines — the `## Claim-evidence loop (S5)` section's ledger, reproduction, loop-until-green, admission rule, `## Claim-evidence table` output shape and the `evidence-row@1` grammar paragraph moved verbatim, plus the one sentence FOLD_PROCESS's receipt note used to import from the body) and `skills/fold-findings/SKILL.md`'s section reduced to a one-hop pointer; `FOLD_PROCESS.md`'s receipt note now names the `FOLD_CLAIMS.md` owner instead of a back-reference into the body. `runner skill-context --skill fold-findings` · exit 0 · 7,138 est / 450 lines / 5 refs (was 7,463 / 479 / 4; ceiling unchanged). `bun test packages/agentic-workflow/test/review-loop-discipline.test.mjs` · exit 0 · `bun test tests/invocation-drift.test.mjs` · exit 0 · `bun scripts/skill-lint.mjs --skill fold-findings` · verdict PASS. One-hop: `rg -c FOLD_CLAIMS skills/fold-findings/SKILL.md` → 1. En route: the root suite's `tests/reading-coverage.test.mjs` failed `unrowed` on the two P1/P2 reference files and on this unit's pre-spec — the 646 ledger (`docs/fix/646-docs-skills-reconciliation/second-read.md`) gained three rows; suite back to exit 0.
- **E11** — 2026-12-18, Phase P3 landed: `skills/fold-findings/SKILL.md`'s Step 0 findings-carrier schema detail (the legacy and migrated row grammars plus the `VERDICT: BLOCKED` reconstruction recipe) moved to `FOLD_PROCESS.md` §Findings carrier, the four guardrail procedure paragraphs (skip default inversion S9, net narration diff S10, defect identity S4, per-file review state S16) moved to `FOLD_PROCESS.md` §Guardrail procedure, and the in-body sweep-declaration grammar deduped to its `sweep-declaration@1` owner in `skills/execute-phase/references/FOLDING.md` (D2 rows 1–3). The suite-pinned REPAIR-RECEIPT, freeze-batch, closing-block and decision-input blocks stay byte-in-place (D1). `runner skill-context --skill fold-findings` · exit 0 · 6,359 est / 402 lines / 5 refs (was 7,138 / 450 / 5; baseline 7,722 / 496) — AC1 target beaten for this skill. Negative-capability pin: `rg -c "swept: /" skills/fold-findings/SKILL.md` · exit 1 (0 hits). `bun test packages/agentic-workflow/test/review-loop-discipline.test.mjs tests/invocation-drift.test.mjs` · exit 0 (13 pass) · `bun scripts/skill-lint.mjs --skill fold-findings` · verdict PASS · `runner skill-context` · exit 0 PASS over 39 skills · `runner skill-context --routes --json` · exit 0 · `runner unit-doc 748-progressive-loading-second-pass validate` · ok:true · `runner phase-lint` PASS. Manifest re-pinned early (the grown reference breaches the default): `fold-findings` ceilings 8,495/546 → 6,995/442, reference ceilings 3,473 → 4,472 with `referenceLinesMax` 262, both sources declared in the manifest (P10 finishes the manifest pass).
- **E12** — 2026-12-18, Phase P4 landed: `skills/init-workspace/SKILL.md`'s `## Unit document conventions (the adaptive lane)` body reduced to a named pointer — the `spec-by-reference` section list and `Tasks`/`Findings` grammars now point at the two unit-doc templates (`docs/features/_TEMPLATE/SPEC.md`, `docs/fix/_TEMPLATE/SPEC.md`), and the six AGENTS.md lane conventions point at `template/docs/workflow/WORKFLOW_CONVENTIONS.md` §Adaptive lane; the legacy-14-section sentence and the pre-lane-install sentence kept (D2 row 4). Move-only + owner-backed dedup, zero function change. `runner skill-context --skill init-workspace` · exit 0 · 8,007 est / 508 lines / 10 refs (was 8,197 / 520 / 10; baseline E4 8,197 / 520) — AC1 target beaten for this skill. `bun test packages/agentic-workflow/test/journal.surfaces.test.mjs` · exit 0 (14 pass) · `bun test packages/agentic-workflow/test/charter.test.mjs packages/agentic-workflow/test/needs-input.test.mjs packages/agentic-workflow/test/substrate.test.mjs` · exit 0 (100 pass) · `bun test packages/agentic-workflow/test/promise-coherence.test.mjs` · exit 0 (47 pass) · `bun test packages/agentic-workflow/test/doc-discipline.test.mjs tests/invocation-drift.test.mjs` · exit 0 · `bun scripts/skill-lint.mjs --skill init-workspace` · verdict PASS · `runner skill-context` · exit 0 PASS over 39 skills · `runner skill-context --routes --json` · exit 0 failures [] · `runner docs-generate --check` · exit 0 PASS. En route: a P3 manifest arithmetic defect surfaced (`ceil(402 x 1.10)` was written 442; promise-coherence recomputes 443) — `mainLinesMax` 442 → 443 and its source sentence corrected in the same unit commit (8a1e36c0f); promise-coherence back to 47 pass.
- **E13** — 2026-12-18, Phase P5 landed: `skills/init-workspace/SKILL.md`'s §Charter condensed to its two owner pointers — the identity-layer question list and its ceremony-profile seed now name `references/BOOTSTRAP_DISCOVERY.md` §Charter interview, the layer-3 question list (objectives, Active objective, Standing requirements, the six technical areas) and the deterministic writer (`charter state` / `charter land` / `charter check`) now name `BOOTSTRAP_DISCOVERY.md` §Charter interview + `BOOTSTRAP_WRITE.md` step 4, and the materialization bullet drops the feature-map/`Evidence driver` restatement (`MATERIALIZATION.md` + `audit-docs` check 17 own it, D2 row 5); the consent seam-hooks bullet drops the two-gate narration (`@gtrabanco/pi-agentic-workflow` README owns it, D2 row 6); the Serena guardrail bullet drops the LSP-verification limits (`SERENA.md` owns them, D2 row 6); §Consent's dispatch sentence now names `TURN_CONTRACT.md` §Open questions as the owner of the question shape and dispatch order (D2 row 6). Move-only + owner-backed dedup, zero function change; the suite-pinned literals (journal.surfaces triple, promise-coherence zero-prerequisite) stay byte-in-place. `runner skill-context --skill init-workspace` · exit 0 · 7,573 est / 484 lines / 10 refs (was 8,007 / 508 / 10; baseline E4 8,197 / 520) — AC1 target beaten for this skill. `bun test packages/agentic-workflow/test/charter.test.mjs packages/agentic-workflow/test/needs-input.test.mjs packages/agentic-workflow/test/substrate.test.mjs` · exit 0 (100 pass) · `bun test packages/agentic-workflow/test/journal.surfaces.test.mjs` · exit 0 (14 pass) · `bun test packages/agentic-workflow/test/promise-coherence.test.mjs` · exit 0 (47 pass) · `bun test packages/agentic-workflow/test/doc-discipline.test.mjs tests/invocation-drift.test.mjs` · exit 0 (34 pass) · `bun scripts/skill-lint.mjs --skill init-workspace` · verdict PASS · `runner skill-context` · exit 0 PASS over 39 skills · `runner skill-context --routes --json` · exit 0 failures [] · `runner docs-generate --check` · exit 0 PASS · `runner unit-doc 748-progressive-loading-second-pass validate` · ok:true · `runner phase-lint` docs/features/748-progressive-loading-second-pass/SPEC.md · verdict PASS (14 phases). Manifest check: the init-workspace ceilings (8,928 / 568) carry headroom over the measured 7,573 / 484, so P5 needed no re-pin (P10 finishes the manifest pass). `bun scripts/local-gate.mjs` still fails `version-parity-content` (changeset lands at P11) and the pre-existing `tests/perf-benchmarks.test.mjs` env failure.

- **E14** — 2026-12-18, Phase P6 landed: `skills/execute-phase/SKILL.md`'s
  `### 5. Claim-evidence loop (S5 — before post-step)` body reduced to a one-hop
  pointer — the claim ledger, mandatory reproduction, loop-until-green, the
  admission rule, the `evidence-row@1` row shape and the S13/S14 bounded
  checkpoint moved verbatim into `skills/execute-phase/references/EXECUTION_CONTRACT.md`
  § Claim-evidence loop (35 lines). Move-only, zero function change (D2 row 8).
  Commit `68b59159c`.
  `runner skill-context --skill execute-phase` · exit 0 · 5,418 est / 396 lines /
  9 refs (was 5,725 / 423 / 9; baseline E4 5,725 / 423) — AC1 target beaten for
  this skill. One-hop: `rg -n "EXECUTION_CONTRACT" skills/execute-phase/SKILL.md`
  → 1 pointer at `### 5` (plus the Required references list entry).
  `bun test packages/agentic-workflow/test/relevant-files.test.mjs` · exit 0 ·
  `bun test tests/risk-tier-ceremony.test.mjs tests/invocation-drift.test.mjs
  packages/agentic-workflow/test/doc-discipline.test.mjs` · exit 0 (53 pass) ·
  `bun test packages/agentic-workflow/test/promise-coherence.test.mjs
  packages/agentic-workflow/test/check-skill-context.test.mjs
  packages/agentic-workflow/test/relevant-files.test.mjs` · exit 0 (58 pass) ·
  `bun scripts/skill-lint.mjs --skill execute-phase` · verdict PASS · `runner
  skill-context` · exit 0 PASS over 39 skills · `runner skill-context --routes
  --json` · exit 0 failures [] · `runner skill-context --documents` · exit 0 PASS ·
  `runner docs-generate --check` · exit 0 PASS · `runner unit-doc
  748-progressive-loading-second-pass validate` · ok:true · `runner phase-lint`
  PASS (14 phases, fingerprint fd94dc21). Manifest: EXECUTION_CONTRACT.md is
  loaded by every `execute-phase:*` route and grew 35 → 218 lines, so all eight
  route ceilings re-based by the checker's own arithmetic — six-file routes
  16,558 / 1,208 → ceilings 18,214 / 1,329, descope 17,208 / 1,253 → 18,929 /
  1,379, final-pr 17,070 / 1,232 → 18,777 / 1,356 — each with the issue #748
  source declared; the execute-phase skill ceilings (5,868 / 436) carry headroom
  over the measured 5,418 / 396 (P10 finishes the manifest pass). `bun
  scripts/local-gate.mjs` still fails `version-parity-content` (changeset lands
  at P11); the pre-existing `tests/perf-benchmarks.test.mjs` env failure stays.
- **E15** — 2026-12-18, Phase P7 landed: four `skills/execute-phase/SKILL.md`
  restatements condensed to their owners (D2 row 9) — the Orchestrate path
  paragraph to `unit-lane/references/ORCHESTRATE.md` (delegate brief, `resources
  admit`, model resolution, verify-by-running), the post-step memory boundary to
  `unit-lane/references/MEMORY.md` §1–§5/§7 (probe verdict, payload, topic key,
  degradation), and the descope guard to `execute-phase/references/DESCOPE.md`
  (the two classes, the dated `## References` row, the linked-amendment rule);
  the red-gate prose kept its exit-code/failing-test recording and
  `--max-attempts 3` default and points its no-red-commit rule at the Guardrails
  section. Owner-backed dedup, zero function change. The suite-pinned tokens
  (`runner relevant-files`, `read set`, `forward-propagat`, `phase-contract`,
  `references/risk-tiers.md`, the TURN_BOX triple, `n/a — <the receipt
  verbatim>`, `staged-verification run --stage fast` / `GATE-RAN`) stay
  byte-in-place. Commit `b35a4c9e1`.
  `runner skill-context --skill execute-phase` · exit 0 · 5,327 est / 392 lines /
  9 refs (was 5,418 / 396 / 9; baseline E4 5,725 / 423) — AC1 target beaten.
  `bun test tests/risk-tier-ceremony.test.mjs` · exit 0 (19 pass) · `bun test
  packages/agentic-workflow/test/relevant-files.test.mjs
   tests/risk-tier-ceremony.test.mjs` · exit 0 (29 pass) · `bun test
  packages/agentic-workflow/test/doc-discipline.test.mjs
  tests/invocation-drift.test.mjs
  packages/agentic-workflow/test/promise-coherence.test.mjs
  packages/agentic-workflow/test/staged-verification-consumers.test.mjs
  packages/agentic-workflow/test/ceremony-profile.test.mjs` · exit 0 (98 pass) ·
  `bun test tests/reading-coverage.test.mjs` · exit 0 (6 pass) · `bun
  scripts/skill-lint.mjs --skill execute-phase` · verdict PASS · `runner
  skill-context` · exit 0 PASS over 39 skills · `runner skill-context --routes
  --json` · exit 0 failures [] · `runner skill-context --documents` · exit 0 PASS ·
  `runner docs-generate --check` · exit 0 PASS · `runner unit-doc
  748-progressive-loading-second-pass validate` · ok:true · `runner phase-lint`
  PASS (14 phases, fingerprint fd94dc21). Manifest: the execute-phase ceilings
  (5,868 / 436) carry headroom over the measured 5,327 / 392; no re-pin needed
  (P10 finishes the manifest pass).
- **E16** — 2026-12-18, Phase P8 landed: `skills/log-session/references/JOURNAL.md`
  created (75 lines) holding the writer-command detail — the render invocation,
  the two carriers (`docs/LOGS.md` append vs the fragment writer), the
  `--supersedes` stale-entry recipe and the `session-close close` contract,
  moved verbatim out of the body (D2 row 7), and `skills/log-session/SKILL.md`
  Process step 4 gained its one-hop pointer so the reference is reachable
  (the checker refuses an unreachable reference). Commit `81fb47375`. The 646
  reading ledger gained the file's row.
  `runner skill-context --skill log-session` · exit 0 · 3,337 est / 249 lines /
  1 ref (was 3,286 / 246 / 0; baseline E4 3,286 / 246) — the pointer added 51 est
  of its own, so the body sits just above the baseline until P9's move cuts it.
  `bun test packages/agentic-workflow/test/session-close.test.mjs
  packages/agentic-workflow/test/log.render.test.mjs
  packages/agentic-workflow/test/log.publish.test.mjs` · exit 0 (58 pass) · `bun
  test packages/agentic-workflow/test/journal.surfaces.test.mjs
  packages/agentic-workflow/test/journal.write.test.mjs
  packages/agentic-workflow/test/review-loop-discipline.test.mjs` · exit 0 (52
  pass) · `bun test packages/agentic-workflow/test/doc-discipline.test.mjs
  tests/invocation-drift.test.mjs
  packages/agentic-workflow/test/promise-coherence.test.mjs
  packages/agentic-workflow/test/check-skill-context.test.mjs
  packages/pi-agentic-workflow/test/vendor-neutral.test.mjs` · exit 0 (85 pass) ·
  `bun scripts/skill-lint.mjs --skill log-session` · verdict PASS · `bun
  scripts/reading-coverage.mjs` · verdict covered (326 files, 0 findings) ·
  `runner skill-context` · exit 0 PASS over 39 skills · `runner skill-context
  --routes --json` · exit 0 failures [] · `runner skill-context --documents` ·
  exit 0 PASS · `runner docs-generate --check` · exit 0 PASS · `runner unit-doc
  748-progressive-loading-second-pass validate` · ok:true · `runner phase-lint`
  PASS (14 phases, fingerprint fd94dc21). Manifest: the log-session ceilings
  (3,452 / 269) carry headroom over the measured 3,337 / 249, and JOURNAL.md at
  75 lines sits under the default reference ceilings (2,200 / 280); no re-pin
  needed (P10 finishes the manifest pass). `bun scripts/local-gate.mjs` still
  fails `version-parity-content` (changeset lands at P11) and the pre-existing
  `tests/perf-benchmarks.test.mjs` env failure.
- **E17** — 2026-12-18, Phase P9 landed: `skills/log-session/SKILL.md`'s
  Process steps 4–5 reduced to the two-doors flow plus the one-hop pointer —
  the render invocation block, the fragment-writer invocation block, the
  `already registered` refusal narration, the `--supersedes` stale-entry recipe
  and the `session-close close` refusal/exit narration now live in
  `references/JOURNAL.md` (P8's file, which already carried them), while the
  body keeps the rule that the writer is the sanctioned door, the grammar owner
  names (`journal-fragment-grammar@1` + `journal-write-grammar@1` in
  `@gtrabanco/agentic-workflow`'s README), the `--decisions`/`--next` omission
  rule, the `exit 0/2/1` one-liner and the never-`git add -A` boundary. The
  three suite-pinned assertions on the body survive (`--supersedes`,
  `stale entry`, `journal write`, the grammar id, `@gtrabanco/agentic-workflow`).
  Commit `7a9fcafc4`. `runner skill-context --skill log-session` · exit 0 ·
  2,755 est / 203 lines / 1 ref (was 3,337 / 249 / 1; baseline E4 3,286 / 246)
  — AC1 target beaten for this skill. `bun test
  packages/agentic-workflow/test/journal.surfaces.test.mjs
  packages/agentic-workflow/test/journal.write.test.mjs
  packages/agentic-workflow/test/session-close.test.mjs
  packages/agentic-workflow/test/review-loop-discipline.test.mjs` · exit 0 (82
  pass) · `bun test packages/agentic-workflow/test/doc-discipline.test.mjs
  tests/invocation-drift.test.mjs
  packages/agentic-workflow/test/promise-coherence.test.mjs
  packages/agentic-workflow/test/check-skill-context.test.mjs
  packages/pi-agentic-workflow/test/vendor-neutral.test.mjs` · exit 0 (85 pass) ·
  `bun scripts/skill-lint.mjs --skill log-session` · verdict PASS (12 SL-09
  report-only warnings, all on JOURNAL.md prose that carries rules without
  anchors) · `bun scripts/reading-coverage.mjs` · verdict covered (326 files, 0
  findings) · `runner skill-context` · exit 0 PASS over 39 skills · `runner
  skill-context --routes --json` · exit 0 failures [] · `runner skill-context
  --documents` · exit 0 PASS (9 budgeted documents) · `runner docs-generate
  --check` · exit 0 PASS · `runner unit-doc 748-progressive-loading-second-pass
  validate` · ok:true · `runner phase-lint` · PASS (14 phases, fingerprint
  fd94dc21). Manifest: the log-session ceilings (3,452 / 269) carry headroom
  over the measured 2,755 / 203 — P10 does the re-pin.
- **E18** — 2026-12-18, Phase P10 landed: `docs/workflow/SKILL_CONTEXT_BUDGETS.json`
  re-pinned downward by the manifest's own arithmetic, `ceil(measured x 1.10)`
  over the measured rows and each with its shrink source declared in the row's
  `sources` (C4: the `skills` section has no emitter, recorded hand edit).
  Skill ceilings: `execute-phase` 5,868/436 → 5,860/432; `init-workspace`
  8,928/568 → 8,331/533; `log-session` 3,452/269 → 3,031/224; `fold-findings`
  6,995/443 unchanged (P3 already re-pinned it at its measured 6,359/402).
  Reference ceilings: `execute-phase` 3,232 → 3,216 with the missing
  `referenceLinesMax` 241 added (P6 measured EXECUTION_CONTRACT.md at 2,917 est /
  218 lines → 3,209/240; `PREFLIGHT.md` measures 219 lines, so the row answers
  241); `init-workspace` 6,572/366 → 6,699/372 — its largest reference is
  `BOOTSTRAP_WRITE.md` (6,090 est / 338 lines, untouched by this pass), so the
  row is a declaration of the stale ceiling rather than a shrink;
  `fold-findings` 4,472/262 unchanged; `log-session` declares none (JOURNAL.md
  at 864/75 sits inside the 2,200/280 defaults). Route ceilings: every
  `execute-phase:*` route re-measured because P7's trim post-dated P6's
  re-base — descope 18,929/1,379 → 17,117/1,249 → ceilings 18,829/1,374,
  six-file routes 18,214/1,329 → 18,114/1,325, final-pr 18,777/1,356 →
  18,677/1,351 — each carrying the issue #748 P10 source row; `review-change:*`
  and `audit-pr:*` measured unchanged and their ceilings stand. Commit
  `8d544e317`. `runner skill-context` · exit 0 · PASS context budgets: 39
  skills, no other skill higher than its pre-pass value · `runner skill-context
  --routes --json` · exit 0 failures [] (14 routes, every ceiling at or above
  its `ceil(measured x 1.10)` floor) · `runner skill-context --routes` · exit 0
  PASS route budgets: 14 routes · `runner skill-context --documents` · exit 0
  PASS context documents: 9 budgeted documents · `runner skill-context
  --manifest-only` · exit 0 PASS context manifest: 39 discovered skills; 23
  explicit overrides; reference depth 1 · `bun test
  packages/agentic-workflow/test/check-skill-context.test.mjs` · exit 0 (1
  pass) · `bun test packages/agentic-workflow/test/promise-coherence.test.mjs`
  · exit 0 (47 pass) · `runner docs-generate --check` · exit 0 PASS (3 files,
  0 stale) · `runner unit-doc 748-progressive-loading-second-pass validate` ·
  ok:true, violations [] · `runner phase-lint` · PASS (14 phases, fingerprint
  fd94dc21).

- **E19** — 2026-12-18, Phase P11 landed: `.changeset/748-progressive-loading-second-pass.md`
  written — the slimming release intent, `"@gtrabanco/agentic-workflow": minor` +
  `"@gtrabanco/pi-agentic-workflow": minor` (the skills are that package's content
  source, so one package entry covers all four slims per D-440-5b). Body covers
  all four entrypoints (fold-findings FOLD_DELETE/FOLD_CLAIMS/FOLD_PROCESS split
  + sweep-declaration pointer, init-workspace template pointer + §Charter and
  guardrail owner pointers, execute-phase EXECUTION_CONTRACT move + orchestrate/
  memory/descope trims, log-session JOURNAL.md writer-command move) and the
  manifest re-base, naming the suite-pinned blocks that stay byte-in-place.
  Commit `74949fdd9`. `bun scripts/lint-changeset.mjs` · exit 0 (every intent
  file `ok`, the new one included) · `bun scripts/version-parity-gate.mjs
  --content` · exit 0 · VERDICT PASS (changeset-intent route taken for
  `@gtrabanco/pi-agentic-workflow`, the pre-existing `version-parity-content`
  gate failure cleared). Every cited repo path resolves.

- **E20** — 2026-12-18, Phase P12 landed: the drift-protection sweep over the
  changed trees, all green at this head. `runner docs-generate --check` · exit 0 ·
  PASS (3 files checked · 0 missing · 0 stale · 0 orphaned; roadmap unchanged) ·
  `bun scripts/skill-lint.mjs` · exit 0 · PASS (0 findings; 1,100 SL-09
  report-only warnings, report-only and never a verdict) · `bun test
  tests/reading-coverage.test.mjs` · exit 0 (6 pass; the 646 ledger covers the
  three new reference files) · `bun scripts/reading-coverage.mjs` · verdict
  covered (326 in scope · 120 full · 215 scanned · 0 findings) · `bun run
  bundle:skills` in `packages/pi-agentic-workflow` re-staged the bundle (32
  skills, 119 files, 25 projected) then `bun test test/skill-parity.test.mjs` ·
  exit 0 (8 pass — every bundled file equals its declared projection; the
  slimmed bodies are what parity reads) · `runner skill-context --documents` ·
  exit 0 · PASS (9 budgeted documents) · `runner skill-context` · exit 0 · PASS
  context budgets: 39 skills · `runner skill-context --routes --json` · exit 0 ·
  failures []. The four AC1 targets re-measured: fold-findings 6,359 est / 402
  lines / 5 refs · init-workspace 7,573 / 484 / 10 · execute-phase 5,327 / 392 /
  9 · log-session 2,755 / 203 / 1 — each strictly under its E4 baseline
  (7,722 / 8,197 / 5,725 / 3,286). One-hop landing check: `rg -c` names each
  new reference exactly once from its body (FOLD_DELETE.md 1, FOLD_CLAIMS.md 1,
  JOURNAL.md 1; grown FOLD_PROCESS.md 6, EXECUTION_CONTRACT.md 2) and no other
  SKILL.md body names them. Negative-capability pins hold: `rg -c "swept: /"
  skills/fold-findings/SKILL.md` exit 1 (0 hits); `rg -c "fourteen fixed
  sections|14 sections" skills/init-workspace/SKILL.md` exit 1 (0 hits).
  `runner unit-doc 748-progressive-loading-second-pass validate` · ok:true ·
  `runner phase-lint` · PASS (14 phases, fingerprint fd94dc21). Not re-run here:
  `bun scripts/local-gate.mjs` (P14's producer receipt) — the last measured red
  is the corpus-delta-check 90s wall-clock under pool load, a measurement cost
  on this box, not a code failure.

- **E21** — 2026-12-18, Phase P13 landed: the verification close at this head.
  `runner skill-context` · exit 0 · `PASS context budgets: 39 skills` (all
  discoverable skills named, every one under its ceiling) · `runner skill-context
  --json` · exit 0 · `failures: []`. AC1 numbers (measured head vs the pre-pass
  baseline re-measured on the base tree `424c5f969` with the same skill-context
  code path: 39 skills both sides, so the comparison is like-for-like):
  fold-findings 7,722 → 6,359 est (−1,363, −17.7%) · init-workspace 8,197 →
  7,573 (−624, −7.6%) · execute-phase 5,725 → 5,327 (−398, −7.0%) · log-session
  3,286 → 2,755 (−531, −16.2%) — every target strictly lower. AC2: over the
  whole 39-skill set, zero skills higher than pre-pass (diff of every `skill`
  row, both directions) and zero missing. AC3 one-hop re-confirmed: `rg -c`
  names each new reference exactly once from its body (FOLD_DELETE.md 1,
  FOLD_CLAIMS.md 1, JOURNAL.md 1; grown FOLD_PROCESS.md 6,
  EXECUTION_CONTRACT.md 2); the other bodies name none of them. Negative-capability
  pins hold: `rg -c "swept: /" skills/fold-findings/SKILL.md` exit 1 (0 hits);
  `rg -c "fourteen fixed sections|14 sections" skills/init-workspace/SKILL.md`
  exit 1 (0 hits). `runner skill-context --routes --json` · exit 0 · `failures:
  []` (14 routes). `runner unit-doc 748-progressive-loading-second-pass
  validate` · ok:true · violations [] · `runner phase-lint` · PASS (14 phases,
  fingerprint fd94dc21).
- **E22** — 2026-12-18, AC6 route dry-run quotes (each route reaches its moved
  procedure through the named reference, quoted verbatim from the body, never
  loading the whole body):
  - **fold queue → FOLD_PROCESS.md / FOLD_POLICY.md** (`skills/fold-findings/SKILL.md`
    `## Progressive loading — fold queue`): `The allowlist is exactly these two
    paths; read both, in order, before changing code or the ledger: 1. [frozen
    classification, definition of fixed, and forbidden actions](references/FOLD_POLICY.md)
    2. [per-finding fold process](references/FOLD_PROCESS.md). Both are normative
    and one hop from this file.`
  - **delete row → FOLD_DELETE.md** (`skills/fold-findings/SKILL.md`
    `## The fix-now (delete) row`): `A row typed fix-now (delete) is executed, not
    repaired: the fold deletes the test the row names, and nothing else. Its three
    bounding rules … live in [the fix-now (delete) row reference](references/FOLD_DELETE.md),
    one hop from here.`
  - **claims loop → FOLD_CLAIMS.md** (`skills/fold-findings/SKILL.md`
    `## Claim-evidence loop (S5)`): `Before committing the fold fix, run the
    claim-evidence loop: the claim ledger, the mandatory reproduction, the
    loop-until-green and the admission rule live in [the claim-evidence loop
    reference](references/FOLD_CLAIMS.md), one hop from here.`
  - **bootstrap route → BOOTSTRAP_DISCOVERY.md / BOOTSTRAP_WRITE.md**
    (`skills/init-workspace/SKILL.md` reference allowlist): `Bare/foreign
    repository: read [bootstrap discovery](references/BOOTSTRAP_DISCOVERY.md),
    complete its interview … then read [bootstrap write](references/BOOTSTRAP_WRITE.md).`
  - **upgrade route → UPGRADE.md** (`skills/init-workspace/SKILL.md`): `Existing
    agentic-workflow scaffold: read [upgrade](references/UPGRADE.md) only. Its
    additive-only rule is absolute; do not replay bootstrap.`
  - **log route → JOURNAL.md** (`skills/log-session/SKILL.md` Process step 4):
    `Render and write the entry — the mechanical facts … are computed for you.
    The writer's detail lives one hop deep in [the journal writer
    reference](references/JOURNAL.md).`
  - **execute-phase claim loop → EXECUTION_CONTRACT.md**
    (`skills/execute-phase/SKILL.md` `### 5`): `Before running post-step, run the
    claim-evidence loop over every claim the step's repair introduces: … are owned
    one hop deep by [EXECUTION_CONTRACT.md](references/EXECUTION_CONTRACT.md)
    § Claim-evidence loop.`

- **E23** — 2026-12-18, Phase P14 (receipt close) — diff guard over the unit.
  `runner diff-guard --base 4a938bac5 --unit 748` · exit 1 · block pasted
  verbatim:
  ```text
  DIFF-GUARD BREACH — 748
  Lines: 1635 > 400 · Files: 20 > 8
  Anti-gaming: NEVER shrink a diff by deleting comments, blank lines, docs or
  tests. One honest split attempted? If the unit still cannot fit, stop and
  report the real count with an exception flag — never force the number.
  → Next: re-triage the unit (/unit-lane <NN> re-triage) or record an exception
  ```
  Exception recorded (the unit 855 precedent): the breach measures the unit's
  whole accumulated diff against the seed base, and 1,220 of its 2,081 lines /
  9 of its 22 files are ceremony records — the relay packet (426), the unit
  doc plus ledgers (794) — never product. The product surface itself (skills +
  `SKILL_CONTEXT_BUDGETS.json` + changeset) is 809 lines / 11 files, and every
  phase commit landed separately within its own phase scope (one phase per
  leg). No diff was shrunk to fit (no comment/blank/docs/test deletion).
- **E24** — 2026-12-18, Phase P14 — the gate receipt as producer, at HEAD
  `fd76980b3` (the P13 unit-log commit; `.agentic-workflow/gate/gate-receipt.json`
  manifest digest `b15919ce…`, `gate_command` = `bun scripts/local-gate.mjs
  --json …`): `runner gate-receipt run` · exit 1 · verdict `fail`, `checks: 17
  passed, 1 failed, 2 skipped`. The single red is `root-suite`, and its fragment
  is the known measurement-cost timeout: `(fail) check: the real tree passes at
  HEAD and its carrier is the declared one` — `tests/corpus-delta-check.test.mjs`
  at its declared 90,000 ms per-test bound under pool load ~10–15 on this shared
  6-CPU box (three other sessions' gates running concurrently). Reproduced it is
  **not** this unit's code: the same suite passes 43/43 solo at 112s with a 300s
  timeout, and the base tree reproduces the identical 90s kill under the same
  load. `runner gate-receipt verify` · status `current`, verdict `fail`, route
  `re-run runner gate-receipt run`. AC8 stays **open** (environment-blocked, not
  code): the receipt is recorded at this head and the producer gate command is
  `bun scripts/local-gate.mjs`; a quiet box clears the one red with no code
  change.
- **G1** — 2026-12-18, gate receipt (AC8, P14): `runner gate-receipt run` ·
  exit 1 · verdict fail (17 passed, 1 failed, 2 skipped) at HEAD `fd76980b3` ·
  manifest digest `b15919ce…` · single red `root-suite` (corpus-delta-check 90s
  measurement timeout under load). Recorded, not hidden.
- **G2** — 2026-12-18, leg 14 — AC8 closed at the final head `e8096eec4`: after
  a quiet-box window (5-min load 3.45) the gate re-ran as producer twice with
  the same code — first `--jobs 1` (exit 0, all 20 steps PASS, corpus-delta
  solo-retry green at 89.8s) for evidence, then the receipt route with default
  jobs: `runner gate-receipt run` · exit 0 · **verdict `pass`** (20 passed, 0
  failed, 0 skipped), `gate-receipt verify` exit 0 status current. The one red
  G1 recorded cleared with **no code change** — the environment-blocked
  diagnosis held. En-route finding (kept, not fixed here): the receipt route
  marks any `--` passthrough as a filtered run (`partial-gate-selection`,
  verdict capped at `degraded`, never merge evidence), so the `--jobs 1` self-
  bound attempt is unusable as close evidence; the default-jobs run is the
  receipt. Coherence-review leg findings: all seven remaining checkpoints
  green (AC5 ceiling floors re-derived, AC6 one-hop counts 1·1·1, negative-
  capability pins hold, routes `failures: []`, phase-lint PASS
  fingerprint `fd94dc21`, changeset lint exit 0, package references resolve).
  No blocker remains to AC1–AC8.

- **R1** — 2026-12-18, leg 15 — the relay's fresh-context final coherence review of the whole slimming result, at HEAD `875519f935b9725b9871ecd0383393ed6f989c9f`:

```text
REVIEW-VERDICT: PASS
- Findings: 0 material, 2 report-notes
- Evidence reproduced: yes
- AC integrity: unchanged from triage
```

  - What the review did (checklist a–d of RELAY.md §Coherence review, run at
    the head the PR opens with): (a) the log/Progress entries match the diff —
    the 44-commit range since `424c5f969` is the four slimmed skills, the five
    reference files (three new, two grown), the manifest re-base, the changeset,
    the unit doc and packet, with no unrecorded substantive change; (b) D1's
    suite lock map, D2's restatement ledger and D3's new reference files hold
    against the tree — the suite-pinned blocks stay byte-in-place; (c) the
    Evidence rows reproduce at this head: `runner skill-context` over the four
    targets 6,359 / 7,573 / 5,327 / 2,755 est (all strictly under the E4
    baselines 7,722 / 8,197 / 5,725 / 3,286), `--routes --json` failures [],
    `runner unit-doc 748-progressive-loading-second-pass validate` ok:true
    (violations []), `runner scaffold-contract authoring` ACCEPTANCE MATCH /
    SCAFFOLD OK, `runner phase-lint` PASS (14 phases, fingerprint `fd94dc21`),
    `runner relay check` PASS (`85b569c2f9beb235`); (d) the AC-section hash
    re-derived with the owner `sectionText` slice rule equals the `ac-hash:`
    frontmatter line — untouched since triage.
  - Report-notes (class `workflow`, report-only): (a) the baton's leg-14 note
    stands — the in-repo 5.0.3 crate answered `gate-receipt run` while the
    installed canary no-ops, so close evidence came from the default-jobs run
    (verdict `pass`, 20/20 checks at `e8096eec4`); (b) the ~60% reduction target
    is not reached per skill (17.7% / 7.6% / 7.0% / 16.2%) — the achievable ratio
    is capped by the suite-pinned contract blocks (D1), recorded per AC1 as
    measured, never forced past the pins.

## Next

P1–P14 executed; AC1–AC8 all satisfied — AC8 closed at leg 14 (G2: gate
receipt `pass`, 20 checks, current at `e8096eec4`). The coherence review R1
PASSED at leg 15 (0 material, 2 report-notes, evidence reproduced, AC integrity
unchanged). Remaining: the lane's close-out ladder — PR against `main`,
push, the review-change receipt at the PR head, then `runner relay closeout`.

## References

- Issue: [#748](https://github.com/gtrabanco/agentic-workflow/issues/748)
- Pre-spec: `docs/pre-spec/2026-12-18-748-progressive-loading-second-pass.md`
- Soft-order related: #646 (the general IR11 restatement sweep — no dependency;
  this pass relieves the same pressure manually), #717 (surfaces reclassification)
- Model this pass replicates: `skills/unit-lane` (5,589 est tokens, 14 references / 2,109 lines behind it — the in-repo progressive-loading shape)
