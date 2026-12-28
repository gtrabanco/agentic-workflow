---
type: fix
scope: standard
# ac-hash: written by the design step
# roadmap_summary: one-shot and relay inline routes keep plan/implement/review across at least two distinct models
---

# fix/1136-model-discipline-one-shot-relay

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"GLM 5.3 Flash","version":"zai/glm-5.3-flash"},"reasoning_effort":"high"}
```

```text
retention-declaration@1
path | disposition
SPEC.md | kept
decisions.md | kept
```

## Issue

`#1136` — tracked issue in the project's forge. The PR closes it via `Closes #1136`.

## Specs

**S1 — One-shot keeps ceremony-reduction but never model-collapse.**
> "si bien un triage puede determinar que un fix o una feature es one-shot, eso no significa que use el mismo modelo para todo, simplemente debe continuar la sesión porque no compensa un contexto limpio pero debe respetar la disciplina de modelos. Puede requerir menos ceremonia pero sigue habiendo un plan, implementación y revisión aunque haya menos ceremonia"

**S2 — At least two distinct models per unit of work, exception recorded.**
> "debe hacerse todo con al menos dos modelos distintos salvo que el usuario haya pedido o configurado otra cosa"

**S3 — Relay inline/degraded routes comply with the same discipline.**
> "He encontrado un bug en los relays y en el one-shot" (the relay inline hand-off — seam values `inline`/`never` and the `relay: unavailable` degradation — reads as plan+implement+review on the conductor's own model)

## Impact

- The one-shot route (`skills/triage-issue/references/ISSUE_PROCESS.md`) keeps its six conditions, owner consent and tier disqualification; its "no review pass" sentence becomes a review that shrinks but never disappears and never runs on the implementer's own model.
- The independence table (`skills/pre-execution-review/references/POLICY.md`) states "a different model is not [required]" as the *default shape* rationale only; the cross-model floor for judge passes lives at one home (`ORCHESTRATE.md`) and is cited, never restated.
- Relay's inline/degraded hand-off and seam table state the same floor for the review step.
- `docs/workflow/ISSUE_WORKFLOW.md`'s one-shot row (restates the route) gains the same clause.
- Compressed-lane's fused review (`risk-tiers.md`) keeps one review pass, on a distinct model.
- `quality-metrics` honest labelling: a review recorded on the implementer's own model is labelled `same-model` and is a recorded owner exception or a defect, never silent.

## Surfaces

- skills/triage-issue
- skills/unit-lane
- skills/execute-phase
- skills/aws
- docs/workflow
- packages/agentic-workflow

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `tests/triage-rescope.test.ts` | red-first: the one-shot record sentences are pinned including the two-model clause | planned → P1 |
| `packages/agentic-workflow/test/relay-packet-check.test.ts` (tiers visibility) | red-first: a same-model advisory when both leg kinds resolve one model | planned → P2 |
| `runner relay tiers` / `relay check` output | print the same-model advisory line under the block | planned → P2 |
| `relay-seam` config prose (`RELAY.md`) | the distinctness floor for inline hand-offs | planned → P1 |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| error states | the advisory is a `+` line under the block and advisory family (`+` prefix, exit 0) | planned → P2 |
| observability | the one-shot record names both models in the issue's dated closing comment | planned → P1 |
| i18n-and-copy | English-only committed artifacts (IR9) | covered — all edits are English |

## Retirements

Nothing is removed: the "no review pass" sentence is superseded, never left as a second copy that says the opposite. `rg -c "pays no review pass|no review pass" skills/ docs/` returns only `fix/405`, `fix/374`, `docs/features/107` (units that ran no review *in their own execution* — different fact, untouched) and the retired passive-tier table rows, which keep their meaning ("no *review pass for the carrier*") with a clarifying clause.

## Non-goals

- No change to the six eligibility conditions, owner consent, tier disqualification, or the one-shot record's receipt set (gate receipt + passive + closing comment).
- No change to the review-authority rule's wording ("never weaker than the author"); distinctness is added beside it, never re-wording it.
- No new config key: the owner's exception is recorded in prose (issue comment / config file the operator already owns), never a new tunable.
- No change to the schema package's vocabularies (no new verdict, no new tier); the advisory is text output, not a new envelope field.
- No pi-web/relay-runner skill edits (upstream owns their inherit-by-default wording; our seam supersedes it for our packets, already written in RELAY.md).

## Risk tier

Computed at P0 cut: `runner ceremony tier classify` — the skill+doc scope answers `passive` ("tier: passive · reason: every changed path is documentation, an image or prose: no executable effect", E2), and P2's crate advisory makes the whole unit `standard` (fail-closed upward kept): this doc is the ceremony that runs.

**Task Size = Understood + Contained risk + Resumable-from-diff.**

- **Tier** — `standard` (skill scope `passive`, E2; P2 executable scope raises the unit, never lowers it) · **Task Size** — understood · contained · resumable-from-diff
- **Named high-risk item** — none — not a high-tier unit

## Future

none

## Future cost

Every future review pass surface (a new review skill, a new fused-review variant) inherits the floor by citing `ORCHESTRATE.md`; the "home" stays single.

## Applicable tests

- `bun test tests/triage-rescope.test.ts` (the one-shot prose pins, extended red-first)
- `bun test packages/agentic-workflow/test/relay-*.test.ts` (the same-model advisory, red-first)

## Known pre-existing issues

- The deployed pi host's runner-bin pins 5.0.3 while HEAD src targets `.ts` — known (#1053 family); does-not-affect this unit's skill-prose surface, but the crate test runs from source.
- The crate suites redden when `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` variables are set — unset them for every gate run (798's learned rule).

## Tasks

- P0 — cut the unit folder, the pre-spec decision record (`decisions.md`) and the tier verdict (validator: `runner ceremony tier classify --paths skills/triage-issue/references/ISSUE_PROCESS.md skills/unit-lane/references/ORCHESTRATE.md skills/unit-lane/references/RELAY.md skills/pre-execution-review/references/POLICY.md skills/execute-phase/references/risk-tiers.md` exits 0)
  (Implements: S1, S2, S3)
  - Relevant files: docs/fix/1136-model-discipline-one-shot-relay/SPEC.md
- P1 — skill-prose fixes (one-shot record, ORCHESTRATE home, POLICY cite, RELAY inline/seam, ISSUE_WORKFLOW row, risk-tiers compressed clarification, aw-apply box) with the red-first prose pins in `tests/triage-rescope.test.ts` and a new `tests/model-discipline-docs.test.ts` for the non-triage surfaces (validator: `bun test tests/triage-rescope.test.ts tests/model-discipline-docs.test.ts` exits 0)
  (Implements: S1, S2, S3)
  - Relevant files: skills/triage-issue/references/ISSUE_PROCESS.md, skills/unit-lane/references/ORCHESTRATE.md, skills/unit-lane/references/RELAY.md, skills/pre-execution-review/references/POLICY.md, skills/execute-phase/references/risk-tiers.md, skills/aw-apply/SKILL.md, docs/workflow/ISSUE_WORKFLOW.md
- P2 — the crate advisory: when both relay leg kinds resolve the same model reference, `relay tiers`/`relay check` print a `+ model-discipline:` advisory line (distinctness for execute vs coherence-review legs), red-first in `packages/agentic-workflow/test/relay-*.test.ts` (validator: `bun test packages/agentic-workflow/test/relay-config-text.test.ts packages/agentic-workflow/test/relay-packet-check.test.ts` exits 0)
  (Implements: S2, S3)
  - Relevant files: packages/agentic-workflow/src/relay/Packet.ts, packages/agentic-workflow/src/relay/dispatch.ts
- P3 — docs currency (README/pack docs citing one-shot's record) + budgets re-pin + changeset (validator: `bun scripts/local-gate.ts` exits 0)
  (Implements: S1, S2, S3)
  - Relevant files: docs/workflow/ISSUE_WORKFLOW.md, docs/workflow/SKILL_CONTEXT_BUDGETS.json, .changeset/, packages/agentic-workflow/README.md

The link grammar (`task-spec-link@1`): every task bullet names the requirements
it delivers on its own `(Implements: …)` line.

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

```text
citation-closure@1
kind | shape | what it orders
planned-consumer-cell | (Planned consumer: <surface, surface…>) | a scaffold task's citation; the named surfaces resolve against the unit folder's decisions.md residual-promise@1 rows, and an unresolved or quarantined surface refuses by name
requirement-skip-marker | (skip: <reason>) | a criterion served by no task records its skip; the reason must be present — a reasoned skip closes the refusal, an empty reason refuses
```

### Planning evidence

See `planning-evidence.md` (M/L: ledger beside the doc).

### Obligations

See `planning-obligations.md` (M/L: ledger beside the doc).

## Triaged steps

> Pasted verbatim from `unit-route --triage 1136-model-discipline-one-shot-relay` at P0 (2026-12-27). Never re-derived.

```text
TRIAGE — 1136-model-discipline-one-shot-relay (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
```

`risk-tier-verdict@1` (P0, scoped to the skill+doc paths — the unit-doc ceremony is what this unit runs, so the tier routes the **change enforcement** prose): `passive` — every changed path is documentation or prose, `signals: []`, verification readback. P2's crate advisory is executable surface: its own red-first suite is the enforcement, and the unit keeps the standard ceremony this doc declares.

## Diff-guard exception (2026-12-27)

`runner diff-guard --base main --unit 1136` at review start: **BREACH — 1212 lines / 41 files (budget 400 / 8).** The accumulated delta carries the unit's full contract (doc surfaces + the crate advisory + red-first suites + this unit doc), which landed across the prior session's P0–P2 (7217a2af8 → 9e5ae8137) and this session's P3 — the branches are those recorded splits, so no honest split of the remaining close-out shrinks it below the budget. Nothing was deleted to fit (no comment, test or doc touched to shrink a line count); recorded as the exception per the guard's stop-and-report rule — the unit's triaged step list is fully executed.

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-27, the issue, verbatim:
  ```
  He encontrado un bug en los relays y en el one-shot, si bien un triage puede determinar que un fix o una feature es one-shot, eso no significa que use el mismo modelo para todo, simplemente debe continuar la sesión porque no compensa un contexto limpio pero debe respetar la disciplina de modelos. Puede requerir menos ceremonia pero sigue habiendo un plan, implementación y revisión aunque haya menos ceremonia y debe hacerse todo con al menos dos modelos distintos salvo que el usuario haya pedido o configurado otra cosa.
  ```
- **D1** — 2026-12-27, owner decision from the request: one-shot keeps its six conditions/consent/tier-disqualification and no unit doc; the session continues; plan, implementation and review stay; the review runs on a model distinct from the implementer's at the author's tier or stronger; the general floor is two distinct models per unit of work with the owner's recorded exception. Authority: the issue request (#1136), principles IR6 (no shim language).
- **E1** — 2026-12-27, `packages/agentic-workflow/dist/bin/agentic-workflow.js unit-route --triage 1136-model-discipline-one-shot-relay` · exit 0 · the block pasted under `## Triaged steps` (steps, tiers, skipped, budget).
- **E2** — 2026-12-27, `… ceremony tier classify --paths <skill+doc set>` · exit 0 · `tier: passive · reason_kind: no-executable-effect · signals: []` (P2's crate scope raises the unit to standard, never lowers it).
- **E3** — 2026-12-27, `bun test tests/triage-rescope.test.ts tests/model-discipline-docs.test.ts` · exit 0 · 32 pass / 0 fail (was 2 red + 5 red at 7217a2af8).
- **E4** — 2026-12-27, `bun test packages/agentic-workflow/test/relay-packet.test.ts` · exit 0 · 27 pass / 0 fail (was 2 red at 7217a2af8); advisory printed on both tiers and check, verdict stays PASS.
- **E5** — 2026-12-27, `runner skill-context` · exit 0 · PASS 40 skills after the re-pin (ISSUE_PROCESS.md measured 6870 est / 413 lines; ceil computed exactly = 7557 / 455 per F26 in d188241ff); lane suites re-observed 32 + 86 pass after the aw-apply clause.
- **E6** — 2026-12-27, `bun scripts/skill-lint.ts` · exit 0 · verdict PASS, 0 findings after stripping the seven `issue #1136` forge citations P1 had leaked into distributable prose (SL-10, 93a4c4562) — the citations are records in the unit folder, never in the shipped skills.
- **E7** — 2026-12-27, `bun scripts/local-gate.ts` (embeddings vars unset) · exit 0 · `local-gate: PASS — 21 step(s) in 426s` (root-suite 94s, crate-suite-bun 306s). Two environmental repairs first: the worktree's dangling `node_modules/.aw-link` symlink (prior session's hand-linking) crashed `packageDirectories`' bare `statSync` in `setup-env --doctor` — reproduced on main with the link injected, repaired by removing it (the test is correct, the environment was not); and merged unit 1125's PR #1134 had not settled its roadmap row (`roadmap-settle` red; row settled `done · [#1134]`, projection regenerated).
- **E8** — 2026-12-27, review cycle: topology receipt `fused-inline` (review-verify isolated) · isolated verify FAIL (1 blocker: the gate receipt was stale at the reviewed head — two docs-only commits landed after it) · fused finders: code FAIL (4 findings: missing doc currency for the advisory, changeset 7558 vs exact 7557, the count guard's dereference risk, one catalog read per check), security PASS, perf PASS. All four code findings folded in one batch (e30c5585d); the suite's `relay-dispatch@1` grammar pin extended to the six-row block with the advisory's live behavior pinned both ways.
- **E9** — 2026-12-27, `bun /home/agent/projects/agentic-workflow/packages/agentic-workflow/bin/agentic-workflow.ts gate-receipt run` (the producer, embeddings vars unset) at e266f29f6 · exit 0 · `GATE RECEIPT — verdict: pass, 21 passed / 0 failed / 0 skipped`; `gate-receipt verify` → status current, exit 0 (the producer ate two load-driven reds first: the box's OOM kills under load average 9–12 redode the crate suite's long tail; the same suites pass standalone, `corpus-delta-check` included — 43/43, and the shipped tree's corpus sweep PASSes with 25 declared deltas).

## Next

**Owner stopped the prior session (2026-12-27) report-only; this session ran P3 + gate.** P1/P2 landed (7217a2af8 red → 9e5ae8137); P3 done (aw-apply clause, budgets re-pin, changeset — 8f9dbf86c); gate green (E7). Remaining: review step, close-out ladder (PR).

## Implementation state (2026-12-27, session stop)

- Tests red-first landed as `7217a2af8`: triage-rescope (2 cases), model-discipline-docs (6 cases, new suite), relay-packet (2 cases) — observed red before implementation.
- Implementation observed green, working tree (uncommitted): ORCHESTRATE (floor home), POLICY (cite + same-model exception), ISSUE_PROCESS (one-shot record corrected), ISSUE_WORKFLOW row, RELAY.md (seam + degradation), risk-tiers + STEPS + both _TEMPLATE twins (fused review), Packet.ts (`modelDisciplineAdvisories` in tiers + check).
- Observed green: `bun test tests/triage-rescope.test.ts tests/model-discipline-docs.test.ts` 32/32 · `bun test packages/agentic-workflow/test/relay-packet.test.ts` 27/27.
- Remaining per tasks: P1/P2 green commits, P3 docs-currency + budgets + changeset, local gate, review, close-out.

## REVIEW-VERDICT (2026-12-27)

```
REVIEW-VERDICT: PASS
- Findings: 4 material (folded, e30c5585d), 1 performance report-note (folded, same batch), 0 report-notes open
- Evidence reproduced: yes (E1–E9; isolated verify re-ran the suites, the advisory both ways, and the E-row validators; the stale receipt was repaired at the receipt stage and re-verified current)
- AC integrity: unchanged from triage (Specs section digest 934ec5670a9d… = the triage-cut bytes; the ## Acceptance-criteria carrier is the S1–S3 set)
```

## References

- Closes #1136
- PR: https://github.com/gtrabanco/agentic-workflow/pull/1139
- Branch: `fix/1136-model-discipline`
- Commit: 74a29caff714a665f0df6a44056cecf5298ca1cc
- #1130 precedent worktree layout
- Review receipt: `review-change:pass` sha=74a29caff714a665f0df6a44056cecf5298ca1cc (verify --pr 1139 exit 0)

## Branch

`fix/1136-model-discipline`

## Depends on

none

## Regression scope

| Scenario | Verified by |
|---|---|
| one-shot still refuses without owner consent; tier disqualification still holds | `bun test tests/triage-rescope.test.ts` |
| relay tiers fail-closed chain unchanged (absent/inherit/malformed refusals) | `bun test packages/agentic-workflow/test/relay-config-text.test.ts` |
| the advisory never blocks a dispatch (exit 0, text-only) | `bun test packages/agentic-workflow/test/relay-packet-check.test.ts` |
| relay budget/packet-write guards unchanged | `bun test packages/agentic-workflow/test/relay-packet.test.ts` |
