# Charter — 748 progressive-loading second pass

## Goal

Execute unit doc `docs/features/748-progressive-loading-second-pass/SPEC.md` to
done: slim the four fattest skill entrypoints (`fold-findings`, `init-workspace`,
`execute-phase`, `log-session`) by moving mass behind `references/` — move-only
byte relocation plus owner-backed restatement removal, zero function change —
per forge issue [#748](https://github.com/gtrabanco/agentic-workflow/issues/748).

## Finish line

The unit doc's `## Acceptance criteria` section (AC1–AC8), hashed at triage as
`ac-hash: c431c48c0faa68b3e8ced8733b8b77fd5cfb56d371d36f3c7c4c9b47f2894085`
stale-by-design → re-frozen `e2e3941d43ded1031f1a35aecda7166f13d1c5eff5a5ff4b17bba6a3f68effb3`
(see SPEC frontmatter — the authoritative line lives there). A changed AC is a
plan repair, never a review edit.

## Authoritative plan and evidence

- Phases P1–P14 and their validators: the unit doc's `## Tasks`.
- Triage block (authoritative step list, tiers, relay legs 15 = 14 phases + 1
  coherence review): the unit doc's `## Triaged steps`.
- Evidence carrier: the unit doc's `## Log` (`E`/`P`/`G`/`R` lines).
- Decisions binding every leg: the unit folder's `decisions.md` (D1 suite lock
  map — suite-pinned body literals stay byte-in-place; D2 restatement ledger;
  D3 new reference files; D4 target-vs-pins honesty; D5 TIER_COST/audit-docs
  verification-only). A leg that contradicts D1/D2 is out of contract.

## Scope boundaries

The unit doc's `## Non-goals`, referenced, not restated: no wording/behavior
change of any contract, no review-* set change, no template change, no package
code change, no suite edit (IR3), no version bumps, no new gate.
