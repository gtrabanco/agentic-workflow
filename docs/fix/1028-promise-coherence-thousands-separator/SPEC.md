---
type: fix
scope: small
roadmap_summary: Issue [#1028](https://github.com/gtrabanco/agentic-workflow/issues/1028) (S): promise-coherence's budget-narration formula reader strips thousands separators before exact ceil arithmetic, so a comma-formatted re-basis such as `ceil(7,976 x 1.10) = 8,774` derives its entry's ceiling instead of failing `formula-mismatch`.
---

# fix/1028-promise-coherence-thousands-separator

> One-line: the promise-coherence formula extractor accepts the prose thousands
> separator spelling of its own `ceil(<A> x 1.10) = <B>` narration and strips the
> group separators before the exact decimal ceiling, so the declared ceiling is a
> number the entry's narration derives again.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"deepseek-v4-flash"},"reasoning_effort":"medium"}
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

## Issue

`#1028` — tracked issue in the project's forge, label `bug`. The PR closes it via
`Closes #1028`. The request came through the owner's local inline applying
workflow; the owner is the external verifier.

## Specs

**S1 — Accept the prose thousands-separator spelling in the formula reader.**
> the promise-coherence extractor's formula regex (`ceil(<digits> x <ratio>) = <digits>`, `packages/agentic-workflow/src/promise-coherence/index.mjs:237`, `FORMULA`) has no thousands-separator tolerance, so a manifest narration that states its re-basis in the project's own prose convention (`ceil(7,976 x 1.10) = 8,774`) parses as nothing: the derived-values set never contains the entry's declared ceiling and every `*EstimateMax` check fails `formula-mismatch`.

**S2 — The derived-values reader sees the same formula and its declared ceiling.**
> Either accept the comma form in `FORMULA` (strip `[,_\u00a0 ]` group separators before `Number`), or add a prose-gate case pinning the bare-digit convention so a narration that deviates fails closed with a named reason instead of `formula-mismatch`.

**S3 — Land the change and open the PR.**
> Apply to this repository: issue #1028 and create PR when finish the implementation

## Impact

- `packages/agentic-workflow/src/promise-coherence/index.mjs` — the single formula
  grammar (`FORMULA`) and the paired ceiling scan carry one grouped-integer token
  and strip `[,_\u00a0 ]` before `Number`/`exactCeil`; the derived-estimate and
  derived-line sets consume the normalized values. Claim text and reason codes
  stay unchanged.
- `packages/agentic-workflow/test/promise-coherence.test.mjs` — the frozen
  failure corpus for the issue: a comma-formatted estimate re-basis derives its
  `mainEstimateMax`, a paired comma-formatted re-basis derives `mainLinesMax`,
  and a wrong comma-formatted result still fails `formula-mismatch` observed at
  the recomputed value.
- `scripts/fixtures/promise-coherence/manifest-formula-comma.json` — the fixture
  carrying the issue's `ceil(7,976 x 1.10) = 8,774` narration, an older bare-digit
  formula beside it (the shape that produced `derived by the entry: …8774 absent…`),
  and the paired line-ceiling narration.
- `packages/agentic-workflow/README.md` — the `promise-coherence` command row
  states that a budget-narration formula reads grouped integer operands
  (`thousands separators` stripped) through the same exact ceiling.
- `.changeset/fix-1028-promise-coherence-thousands-separator.md` — the crate
  patch release intent.
- `docs/ROADMAP.md` `## Fixes` row through `ceremony roadmap row-upsert` and the
  generated projection through `runner docs-generate`.
- Consumers: `docs/workflow/SKILL_CONTEXT_BUDGETS.json` is the affected narration
  source; its bare-digit and prose-comma spellings both derive their declared
  ceilings after this change, so no manifest rewrite is needed and no existing
  reason code is added.

## Surfaces

- packages/agentic-workflow
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `promise-coherence` manifest formula extraction (`FORMULA`, paired ceiling scan) | one grouped-integer token grammar normalizes the integer operands before `Number` and feeds both derived sets | delivered |
| `docs/workflow/SKILL_CONTEXT_BUDGETS.json` narration | comma-formatted `ceil(7,976 x 1.10) = 8,774` and paired `ceil(1,217 x 1.10) = 1,339` derive their entry's ceilings; bare-digit entries keep passing | delivered |
| package README `promise-coherence` row | states the grouped integer operand grammar the command accepts | delivered |
| release intent and roadmap/projection | changeset lints clean, the fixes row is written by its writer, `docs-generate --check` stays green | delivered |

## Non-functional requirements

The charter names no standing requirements list for this slot; each row answers
the request and the repository's inviolable rules (IR3, IR9, IR11, IR12).

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| error states | formula mismatch | covered — a wrong comma-formatted value still returns `formula-mismatch` with the recomputed ceiling as `observed`, never a silent skip |
| observability | promise-coherence block | covered — the fixed report block and per-claim `claim:`/`observed:` lines are unchanged |
| security-by-default | document-derived formula strings | covered — only `[,_\u00a0 ]` grouping separators are stripped from the integer token; no new execution surface, no new input path |
| performance | manifest scan | covered — the change is one character-class extension in two existing regexes and one string replace per formula token, linear in the narration |
| i18n-and-copy | committed artifacts | covered — English-only (IR9) |
| one-owner (IR11) | formula grammar | covered — one `FORMULA` source and one token normalizer; the paired ceiling scan reuses the same pattern rather than keeping a second bare-digit copy |

## Retirements

None — strictly additive: every existing claim kind, reason code, block shape,
and bare-digit formula spelling keeps its current behavior; no command, flag or
document section is removed.

## Non-goals

- Do not choose the alternative of pinning only the bare-digit convention; this
  unit accepts the comma form the issue names as the smallest parser repair.
- Do not rewrite `docs/workflow/SKILL_CONTEXT_BUDGETS.json` narrations to remove
  commas; both conventions derive their ceilings after this change.
- Do not change the exact decimal arithmetic, the closed `CLAIM_KINDS` /
  `REASON_CODES` vocabularies, or any other claim kind's extraction.
- Do not add a new command, flag, JSON field or report-block line.

## Risk tier

The tier is computed, never chosen: `ceremony tier classify` over the planned
paths answered `standard`, `reason_kind: executable-content`, `signals: []`,
`task_size: {understood: true, contained_risk: contained, resumable_from_diff: true, ceremony: unit-doc, verification: gates}`.

- **Tier** — `standard` · **Task Size** — `understood + contained + resumable` (ceremony: unit-doc, verification: gates)
- **Named high-risk item** — none — not a high-tier unit

Computed at cut with
`bun /home/agent/.bun/install/cache/@gtrabanco/agentic-workflow@5.1.0-16d1849f14294493@@@1/bin/agentic-workflow.mjs ceremony tier classify --paths packages/agentic-workflow/src/promise-coherence/index.mjs,packages/agentic-workflow/test/promise-coherence.test.mjs,scripts/fixtures/promise-coherence/manifest-formula-comma.json,packages/agentic-workflow/README.md,.changeset/fix-1028-promise-coherence-thousands-separator.md,docs/fix/1028-promise-coherence-thousands-separator/SPEC.md,docs/ROADMAP.md`:
`tier standard`, `reason_kind executable-content`, `signals []`.

## Future

none — nothing deferred.

## Future cost

| Standing obligation | Who it binds |
|---|---|
| A budget-narration integer operand may carry `,`, `_`, `\u00a0` or space grouping separators; it is normalized to a bare integer before `Number`/`exactCeil` | every future reader of the budget-narration formula grammar |
| The paired line-ceiling scan reuses the one `FORMULA` source rather than spelling a second bare-digit regex | every future promise-coherence formula change |

## Applicable tests

- `packages/agentic-workflow/test/promise-coherence.test.mjs` — the guard's suite:
  the new comma-separator corpus plus every pre-existing claim-kind and
  report-block case (including the default run over this repository's head).
- `packages/agentic-workflow` package suite (`bun run test`) — the package-level
  regression gate.
- The repository deterministic gate (`bun scripts/local-gate.mjs`) and the
  differential against the base commit in scratch.

## Known pre-existing issues

None observed at the cut — the base suite and the manifest head run are green
before this change; no pre-existing red excuses any validator below.

## Tasks

- P1 — Cut this unit doc with its embedded planning ledgers, acceptance criteria and computed risk tier; add the crate changeset and write the `## Fixes` row through the roadmap writer (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/1028-promise-coherence-thousands-separator/SPEC.md` prints `verdict PASS`)
  (Implements: S1, S2, S3)
  - Relevant files: docs/fix/1028-promise-coherence-thousands-separator/SPEC.md, .changeset/fix-1028-promise-coherence-thousands-separator.md, docs/ROADMAP.md
- P2 — Land the RED comma-separator corpus alone (fixture plus suite cases) and observe it fail against the current parser (validator: `bun test packages/agentic-workflow/test/promise-coherence.test.mjs` exits 1 with the new case names failing)
  (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow/test/promise-coherence.test.mjs, scripts/fixtures/promise-coherence/manifest-formula-comma.json
- P3 — Implement the grouped-integer formula token and normalized exact ceiling path, sharing the one pattern across estimate and line derivations; the RED corpus turns green (validator: `bun test packages/agentic-workflow/test/promise-coherence.test.mjs` exits 0)
  (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow/src/promise-coherence/index.mjs
- P4 — Documentation and state: update the package README `promise-coherence` row with the grouped-integer grammar, record the evidence/log lines and regenerate the generated projection (validator: `bun scripts/lint-changeset.mjs .changeset/fix-1028-promise-coherence-thousands-separator.md` exits 0 AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0)
  (Implements: S1, S2, S3)
  - Relevant files: packages/agentic-workflow/README.md, docs/fix/1028-promise-coherence-thousands-separator/SPEC.md, docs/generated/units.md
- P5 — Verify the unit: run the obligation validators in the foreground, the differential against the base commit in `mktemp -d` scratch, the package suite and the repo gate; then open the PR closing `#1028` (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 1028-promise-coherence-thousands-separator validate docs/fix/1028-promise-coherence-thousands-separator/SPEC.md` exits 0 AND `bun test packages/agentic-workflow/test/promise-coherence.test.mjs` exits 0)
  (Implements: S1, S2, S3)
  - Relevant files: docs/fix/1028-promise-coherence-thousands-separator/SPEC.md

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | repository | the formula reader's `FORMULA` regex requires bare `\d+` for the basis and derived value, and the paired line-ceiling scan repeats the same bare-digit pattern, so a narration such as `ceil(7,976 x 1.10) = 8,774` never enters either derived set | `packages/agentic-workflow/src/promise-coherence/index.mjs` (`FORMULA` at line 237, paired scan in `manifestClaims`) at base `9a4bc4549` | current at `9a4bc4549` | O1, O2, O3, O4 |
| PE-002 | measurement | the issue's reproducer fails at base: a throwaway manifest entry with older `ceil(7000 x 1.10) = 7700` and current `ceil(7,976 x 1.10) = 8,774` against `mainEstimateMax: 8774` answers `BLOCKED: formula-mismatch` with `observed: derived by the entry: 7700` | the probe recorded in E1 | current at `9a4bc4549` | O1, O3 |
| PE-003 | repository | `exactCeil` uses exact decimal integer arithmetic (`1.10` is 110/100, never the float that rounds 3330 × 1.10 to 3664), so the parser must normalize each integer token before calling it; the existing F26 case pins that arithmetic | `packages/agentic-workflow/src/promise-coherence/index.mjs` (`exactCeil`) and `packages/agentic-workflow/test/promise-coherence.test.mjs` (F26 case) at base `9a4bc4549` | current at `9a4bc4549` | O3, O4 |
| PE-004 | repository | the existing suite pins the closed `CLAIM_KINDS` / `REASON_CODES` sets, bare-digit formulas, report-block byte stability and the repository head coherence run, so the fix must not add a vocabulary item or change the block shape | `packages/agentic-workflow/test/promise-coherence.test.mjs` at base `9a4bc4549` | current at `9a4bc4549` | O4 |
| PE-005 | tool-behaviour | the resolved canary CLI answered `5.1.0-canary.20261217.2` and `ceremony tier classify` over this unit's planned paths returned `tier: standard`, `reason_kind: executable-content`, `signals: []` | `bun /home/agent/.bun/install/cache/@gtrabanco/agentic-workflow@5.1.0-16d1849f14294493@@@1/bin/agentic-workflow.mjs ceremony tier classify --paths …` (read this session) | current at `9a4bc4549` | O5, O6 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, S2, PE-001, PE-002 | a comma-formatted estimate re-basis parses and its normalized value enters the entry's derived-estimate set, so `mainEstimateMax: 8774` with `ceil(7,976 x 1.10) = 8,774` passes | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/promise-coherence.test.mjs` exits 0 and the `#1028` comma estimate case passes | E line naming the case and the pass verdict | verified |
| O2 | S1, S2, PE-001 | the paired line-ceiling scan reads the same comma-formatted spelling, so `ceil(7,976 x 1.10) = 8,774 / ceil(1,217 x 1.10) = 1,339` adds 1339 to the derived-line set and `mainLinesMax: 1339` passes | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/promise-coherence.test.mjs` exits 0 and the `#1028` comma line-ceiling case passes | E line naming the case and the pass verdict | verified |
| O3 | S1, S2, PE-003 | a comma-formatted formula whose declared result is wrong still fails closed with `formula-mismatch` and `observed` at the exact recomputed ceiling, never silently skipped | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/promise-coherence.test.mjs` exits 0 and the `#1028` wrong comma result case reports `formula-mismatch` observed `8774` | E line naming the failure-path case and observed value | verified |
| O4 | S1, PE-003, PE-004 | every pre-existing claim kind, reason code, bare-digit formula, report-block line and the repository-head coherence run keep their previous behavior | P3 | P2, P3, P5 | execute-phase | `bun test packages/agentic-workflow/test/promise-coherence.test.mjs` exits 0 with every pre-existing case unchanged AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs promise-coherence` exits 0 | E line with the suite readout, the head command exit and the differential table | verified |
| O5 | S1, S2, S3 | documentation currency and release intent ship in the same change: the package README row states the grouped-integer grammar, the changeset lints clean and the generated projection stays current | P4 | P4 | execute-phase | `bun scripts/lint-changeset.mjs .changeset/fix-1028-promise-coherence-thousands-separator.md` exits 0 AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 | E line with the lint output, a `rg` readout for `thousands separators` in the README row and the projection verdict | verified |
| O6 | S3, PE-005 | repository state ships through its writers: the `## Fixes` row is written by `ceremony roadmap row-upsert`, `roadmap-settle` passes, and the branch lands as a PR whose body closes `#1028` | P5 | P1, P5 | execute-phase | `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle` prints `verdict PASS` AND `gh pr view --json body` contains `Closes #1028` | E line with the roadmap-settle verdict and the PR number/body closure | verified |

## Acceptance criteria

- **AC1 (S1, S2)** — a comma-formatted estimate re-basis parses: the fixture
  entry with `mainEstimateMax: 8774` and narration
  `ceil(7,976 x 1.10) = 8,774` reports no `formula-mismatch` and its ceiling
  claim passes; the new `#1028` suite case in
  `packages/agentic-workflow/test/promise-coherence.test.mjs` exits 0 (O1).
- **AC2 (S2)** — the paired line-ceiling spelling parses: the same fixture's
  `ceil(7,976 x 1.10) = 8,774 / ceil(1,217 x 1.10) = 1,339` derives
  `mainLinesMax: 1339` and its line-ceiling claim passes in the same suite run
  (O2).
- **AC3 (S1)** — comma acceptance never waives arithmetic: the wrong-result
  fixture case fails `formula-mismatch` with `observed` naming the exact
  recomputed `8774`, and the same suite exits 0 only when that failure is the
  expected assertion (O3).
- **AC4 (regression)** — every pre-existing promise-coherence case (closed
  vocabularies, bare-digit formulas, head-manifest coherence, byte-stable block,
  all claim kinds) stays green, the package suite passes, and the base-versus-
  change differential in scratch reports no unintended stdout/stderr/exit delta
  (O4).
- **AC5 (S3)** — documentation and repository state are current: the package
  README names the grouped-integer grammar, the changeset lints clean, the unit
  doc validates and phase-lints, the `## Fixes` row is written by its writer,
  `docs-generate --check` passes, and the PR body carries `Closes #1028` (O5,
  O6).

## Triaged steps

```text
TRIAGE — 1028-promise-coherence-thousands-separator (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/1028-promise-coherence-thousands-separator
relay-seam: ask (relay.seam; absent = relays) — the question stays open
relay-next: create .agentic-workflow/relays/1028-promise-coherence-thousands-separator/ (charter → docs/fix/1028-promise-coherence-thousands-separator/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 1028-promise-coherence-thousands-separator P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/1028-promise-coherence-thousands-separator/status.md then agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/1028-promise-coherence-thousands-separator", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review
```

## Findings

No OPEN row: this unit runs the owner's local inline apply workflow (no
`review-change`, no `audit-pr`); the owner is the external verifier.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-17, the issue, verbatim (source: `gh issue view 1028 --json body`):
  ```
  ## Summary

  The promise-coherence extractor's formula regex (`ceil(<digits> x <ratio>) = <digits>`, `packages/agentic-workflow/src/promise-coherence/index.mjs:237`, `FORMULA`) has no thousands-separator tolerance, so a manifest narration that states its re-basis in the project's own prose convention (`ceil(7,976 x 1.10) = 8,774`) parses as nothing: the derived-values set never contains the entry's declared ceiling and every `*EstimateMax` check fails `formula-mismatch`.

  ## Evidence (this branch's push gate, 2026-12-16)

  - `docs/workflow/SKILL_CONTEXT_BUDGETS.json` (issue #807's re-pin, commit e7963cd13) carried `mainEstimateMax: 8774` with narration `ceil(7,976 x 1.10) = 8,774` → sensor: `BLOCKED: formula-mismatch` on `init-workspace.mainEstimateMax = 8774`, observed `derived by the entry: …8774 absent…`.
  - Watchdog: base 91eb6210d green (44/44), branch red (41/44) in `packages/agentic-workflow/test/promise-coherence.test.mjs`; the shipped manifest itself was the failing input.
  - Reproducer bytes: `rg -o "ceil\\([0-9,]+ x 1\\.10\\) = [0-9,]+" docs/workflow/SKILL_CONTEXT_BUDGETS.json` finds several comma-formatted formulas across main's own rows; only the ones matching the manifest's dominant bare-digit convention survive.

  ## Current posture (this branch)

  Worked around in the narration (`ceil(7976 x 1.10) = 8774`, commit 6dd863027) — the manifest's dominant convention, so not a tree red today. The parser still refuses every prose-comma spelling, i.e. the "manifests' own convention" is implicit and undocumented anywhere machine-checked.

  ## Smallest fix

  Either accept the comma form in `FORMULA` (strip `[,_\\u00a0 ]` group separators before `Number`), or add a prose-gate case pinning the bare-digit convention so a narration that deviates fails closed with a named reason instead of `formula-mismatch`.

  ## Dependencies

  None. Risk: standard (one module + suite). Related surfaces: `docs/workflow/SKILL_CONTEXT_BUDGETS.json` (the affected consumer), issue #305 (the guard's owner), issue #840 (the budget ladder's wall).

  Automated written using a AI


  ## Surfaces

  - `docs`
  - `packages/agentic-workflow`
  ```
- **L2** — 2026-12-17, the owner's request, verbatim:
  `Apply to this repository: issue #1028 and create PR when finish the implementation`
- **E1** — 2026-12-17, the issue reproducer at base `9a4bc4549` in a `mktemp -d` scratch manifest: an `init-workspace` entry with `mainEstimateMax: 8774` and narrations `ceiling re-based to ceil(7000 x 1.10) = 7700` plus `ceiling re-based to ceil(7,976 x 1.10) = 8,774` answers `verdict BLOCKED: formula-mismatch`, exit 1, claim `init-workspace.mainEstimateMax = 8774` observed `derived by the entry: 7700` — the issue's failure reproduced.
- **D1** — 2026-12-17, routing decision recorded before any target-surface byte: `local-minimal` — the resolved canary's `ceremony tier classify` answered `tier: standard`, the change is a focused parser repair the owner ordered inline, and the owner is the external verifier; no design decision is pending.

- **E2** — 2026-12-17, the RED corpus before implementation: `bun test packages/agentic-workflow/test/promise-coherence.test.mjs` · exit 1 · 44 pass, 3 fail — `#1028 a comma-formatted estimate re-basis derives the entry's declared ceiling` and `#1028 a paired comma-formatted line re-basis derives the entry's line ceiling` answered `BLOCKED: formula-mismatch` derived 7700, and `#1028 a comma-formatted formula with a wrong result still fails formula-mismatch` answered `BLOCKED: no-claims` (O1–O3).
- **P2** — 2026-12-17, the comma-separator fixture and three suite cases landed alone, observed red · `53eca6447`.
- **P3** — 2026-12-17, the one grouped-integer formula grammar (`FORMULA_SOURCE`/`FORMULA`) and `groupedInt` normalization landed, shared by the estimate and paired line-ceiling scans · `daf5a2703`.
- **E3** — 2026-12-17, P3 green: `bun test packages/agentic-workflow/test/promise-coherence.test.mjs` · exit 0 · 47 pass, 0 fail — all three `#1028` cases and every pre-existing case green (O1–O4).
- **E4** — 2026-12-17, differential against base `9a4bc4549` in `mktemp -d` scratch (removed after): 32 shared inputs (all pre-existing promise-coherence fixtures, `docs/workflow/SKILL_CONTEXT_BUDGETS.json`, `README.md`, `AGENTS.md`) byte-identical in stdout/stderr/exit; the only two deltas are the intended new fixtures — `manifest-formula-comma.json` `BLOCKED: formula-mismatch` → `PASS`, `manifest-formula-comma-wrong.json` `BLOCKED: no-claims` → `BLOCKED: formula-mismatch` observed 8774 (O4).
- **E5** — 2026-12-17, documentation and release validators: `bun scripts/lint-changeset.mjs .changeset/fix-1028-promise-coherence-thousands-separator.md` · exit 0 · `ok fix-1028-promise-coherence-thousands-separator.md`; `rg -c 'thousands separators' packages/agentic-workflow/README.md` → `1`; `bun /home/agent/.bun/install/cache/@gtrabanco/agentic-workflow@5.1.0-16d1849f14294493@@@1/bin/agentic-workflow.mjs docs-generate --check` · exit 0 · `verdict: PASS`; package suite `bun run test` in `packages/agentic-workflow` · exit 0 · 195 suites PASS, 0 FAIL; `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 1028-promise-coherence-thousands-separator validate docs/fix/1028-promise-coherence-thousands-separator/SPEC.md` · exit 0 · `{"ok": true, "violations": []}`; `bun packages/agentic-workflow/bin/agentic-workflow.mjs promise-coherence` · exit 0 · `verdict PASS` (O4, O5).

- **P4** — 2026-12-17, documentation currency and evidence recorded: package README row, unit-doc evidence, roadmap projection regenerated · `b98e9b591`.
- **E6** — 2026-12-17, repository validators in the foreground: `bun /home/agent/.bun/install/cache/@gtrabanco/agentic-workflow@5.1.0-16d1849f14294493@@@1/bin/agentic-workflow.mjs docs-generate --check` · exit 0 · `verdict: PASS`; same CLI `roadmap-settle` · exit 0 · `verdict: PASS` (382 unit docs); `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 1028-promise-coherence-thousands-separator validate docs/fix/1028-promise-coherence-thousands-separator/SPEC.md` · exit 0 · `{"ok": true, "violations": []}`; `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/1028-promise-coherence-thousands-separator/SPEC.md` · exit 0 · `verdict PASS` (5/5 phases) — O5, O6.
- **E7** — 2026-12-17, repository gate: `bun scripts/local-gate.mjs --skip-network --jobs 2` ran the 20-step selection and failed at `crate-suite-bun` on one timing-sensitive pre-existing `packages/agentic-workflow/test/doc.docops.test.mjs` feedback-threshold assertion under host load (36 pass / 1 fail); the isolated re-run `bun test packages/agentic-workflow/test/doc.docops.test.mjs` · exit 0 · 37 pass / 0 fail; the remaining local-gate steps (`--only crate-suite-node,schema-node-compat,pi-node-compat,corpus-delta-check,temp-hygiene,tmp-gc,worktree-guard,rigidity-review,dimension-regression,identity-resolved,push-identity,machine-ledger-commit --skip-network --jobs 2`) · exit 0 · `local-gate: PASS — 8 step(s) in 107s`; the pre-push gate (`git push -u origin HEAD`) · exit 0 · `local-gate: PASS — 22 step(s) in 571s` including crate bun/node suites, root suite, docs projection, unit lineage, skill budgets, secret scan, worktree guard and schema/pi node compat — O4.
- **P5** — 2026-12-17, branch pushed and PR #1033 opened against `main` with `Closes #1028`; the `## Fixes` row stays `in-progress` until the owner verifies — O6.
## Next

The owner's external verification of PR #1033. Every obligation row is verified on a foreground run; no row is deferred, and the diff is not self-approved.

## References

- Issue `#1028` — `Closes #1028` in the PR.
- Related unit `docs/fix/807-host-byte-ceiling/SPEC.md` (the budget narration whose re-basis exposed the parser).
- Guard owner issue `#305` and the formula's existing suite `packages/agentic-workflow/test/promise-coherence.test.mjs`.

## Branch

`fix/1028-promise-coherence-budget-narration`

## Depends on

none

## Regression scope

| Scenario | Verification |
|---|---|
| bare-digit formulas such as `ceil(3330 x 1.10) = 3663` still parse and derive their ceilings, and `ceil(3330 x 1.10) = 3664` still fails `formula-mismatch` observed `3663` | `packages/agentic-workflow/test/promise-coherence.test.mjs` pre-existing F26 case and head manifest case |
| every existing claim kind (`validator`, `formula`, `measure`, `surface`, `removed-phrase`, `section-length`, `prerequisite`, `contradiction`, `sweep`, `fold`) and closed reason vocabulary is unchanged | the same suite's pre-existing cases, including the vocabulary and report-block stability cases |
| the repository head remains coherent and the default pass still discloses its skipped closed units | `#305 the repository's own head is coherent, and the default set is disclosed` in the same suite |
| the CLI `promise-coherence` block and exit contract stay byte-stable | `#305 the CLI prints the block and exits 1 on a failure, 0 on the head` in the same suite |
