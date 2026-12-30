# Relay charter — 1161 ceremony-carriers-fold

Unit doc: [`docs/fix/1161-ceremony-carriers-fold/SPEC.md`](../../../docs/fix/1161-ceremony-carriers-fold/SPEC.md)
Acceptance criteria: the SPEC's `## Specs` S1–S5 (ac-hash `f419bbdc05b684bc2e5996c6856d99c5dc6ac83d98f472a99158f3d9d6a22e39` at triage) plus its Tasks P1–P7 validators; the finish line is the issue's five acceptance repros (a)–(e) green at the head, `phase-lint` PASS, and the root suite green.
Goal (one line): land #1161's five ceremony-carrier slices S1→S2→S3→S4→S5 (+S4b budget graduation) on branch `fix/1161-ceremony-carriers-fold` — one commit per slice, red-first suites green, then the coherence-review leg closes the ladder: push, PR (`Closes #1161`), receipt current, `runner relay check` PASS before `State: Complete`.
Scope boundaries: the SPEC's `## Non-goals` (no backfill migration, no review-skills changes, no receipt scope manifests, no consumer upgrades) — referenced, never restated.
Phases: P1 (S1 relay cursor) → P2 (S2 journal git-base) → P3 (S3 session-close idempotency) → P4 (S4 readers + budget) → P5 (S5 checkout lease) → P6 (docs) → P7 (verification) → coherence-review leg → Complete.
Order rationale: the issue's soft order (S1 before S5; S2/S3/S4 independent; each phase's commit = its slice's).
Final duty: push the branch, open the PR with `Closes #1161` and the unit doc as verification record, post the `/review-change` receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run `runner relay check 1161-ceremony-carriers-fold` to PASS before writing `State: Complete`.
