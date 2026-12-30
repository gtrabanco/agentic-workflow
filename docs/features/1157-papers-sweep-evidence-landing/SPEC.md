# 1157 — papers-sweep-evidence-landing

> One-line: land the 2026-12-29 papers-sweep prose evidence across skills, workflow docs and the package README, with attribution rows and budget-passing citations.

```text
doc-provenance@1
written_by: agentic-workflow@5.1.0-canary.20261227.2
schema: @gtrabanco/agentic-workflow-schema@5.1.0-canary.20261227.2
format: unit-doc@1
grammars: {"obligations":1,"unit-doc":1}
```

## Objective

Land the fifth papers sweep (2026-12-29) as prose-only citations and rules at their declared landing sites, with the ATTRIBUTION ledger rows and a changeset in the same PR.

## Why

Sixteen SEGURO/POSIBLE papers from the sweep lacked their measured evidence at the surfaces that rely on it; the issue specifies one citation sentence plus rule per paper and one attribution row per paper.

## User outcome

A reader of the touched skills and workflow docs finds each measured base rate and rule beside the passage it governs, and `docs/research/ATTRIBUTION.md` records where each paper landed; all context budgets stay within their ceilings.

## Acceptance criteria

1. Each of the 16 paper ids resolves in exactly one landing surface, with ATTRIBUTION rows in the same PR: `rg -l` over the landing surfaces reports one file per id.
2. Every touched doc and skill passes its declared context budget: `skill-context --documents`, `skill-context --routes` and `skill-context` exit 0.
3. `test-impact --base origin/main` reports `empty` (0 executable paths); the deterministic docs/wording gates (`skill-lint`, `lint-changeset`, `docs-generate --check`, `docs-language`) exit 0.

## Impact

Prose-only: skills (`review-change`, `verification-contract`, `unit-lane` references), workflow docs, the crate README, the criteria template, `ATTRIBUTION.md` and the release-intent changeset. No executable code, vocabulary or grammar cell changes.

## Non-goals

P5, P6, P10 and P16 remain on #1071; the P3 machine-half materialization check is a candidate comment on #1050, not a new issue or gate here; no new vocabulary or schema field.

## Future

none

## Future cost

none

## Applicable tests

`n/a — no tests step for this unit` (`test-impact` answered `empty`; prose-only change).

## Known pre-existing issues

- `docs/ROADMAP.md` carries a duplicate `## Fixes` row for issue `1156`, present identically at `origin/main`; `packages/agentic-workflow/test/index-document.test.ts` fails on it in the full suite. does-not-affect: this unit's diff (no roadmap row authored or edited).
- `apps/site/dist` is a gitignored pre-build artifact; the first `local-gate` run failed `site-doctor` until `bun run --cwd apps/site build` built it. does-not-affect: this unit's prose diff.

## Tasks

- P1 — land the 16 paper citations/rules and ATTRIBUTION rows across the declared prose surfaces; verify the 16 single-file greps and all context budgets.
  Relevant files: docs/workflow/GATE_INVENTORY.md, skills/unit-lane/references/TESTS.md, docs/research/2026-11-28-review-on-slices-ab/VERIFICATION.md, docs/workflow/VERIFICATION_CRITERIA.md, template/docs/workflow/VERIFICATION_CRITERIA.md, skills/verification-contract/SKILL.md, docs/workflow/FEATURE_WORKFLOW.md, skills/unit-lane/references/ELICITATION.md, skills/unit-lane/references/DESIGN.md, skills/review-change/SKILL.md, docs/workflow/GOLDEN_FIXTURE.md, skills/review-change/references/ADVERSARIAL_SETUP.md, packages/agentic-workflow/README.md, docs/workflow/SKILL_AUTHORING.md, docs/research/ATTRIBUTION.md

## Evidence

| AC | What was run | Exit / digest | Output (≤2 lines) | Verified-by |
|---|---|---|---|---|
| AC1 | per-id `rg -l` over the landing surfaces | 1 file per id | all 16 ids report `1` | executor |
| AC2 | `runner skill-context --documents`, `--routes`, all skills | exit 0 | 9 documents · 15 routes · 40 skills PASS | executor |
| AC3 | `runner test-impact --base origin/main` + lints/docs checks | exit 0 | `empty`, 0 executable; skill-lint/lint-changeset/docs-generate/docs-language PASS | executor |

## Progress log

- **E1** — 2026-12-30, `runner dimension-regression --base origin/main` · exit 0 · `dimension-regression@1` clean (22 dimensions unchanged; the three touchable review surfaces have their receipt recorded here).
- **P1** — 2026-12-30, prose batch applied in `17eed2070` and `7c8744e35`; passive readback recorded in `624489f7d` — next: owner external verification and PR.

## Next

Push the branch and open the PR with `Closes #1157`; the owner verifies the diff.

## References

Issue [#1157](https://github.com/gtrabanco/agentic-workflow/issues/1157); sweep `docs/research/papers-sweep-2026-12-29.md`.
