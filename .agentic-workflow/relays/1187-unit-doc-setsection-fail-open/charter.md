# Relay charter — 1187 unit-doc-setsection-fail-open

Unit doc: [`docs/fix/1187-unit-doc-setsection-fail-open/SPEC.md`](../../../docs/fix/1187-unit-doc-setsection-fail-open/SPEC.md)
Acceptance criteria: the SPEC's `## Acceptance criteria` AC1–AC6 (ac-hash
`0ea6524358a20828111f0edc733ce40668b993886a12e8064fcb08dc24adae6c`, frozen at
P0) plus its Tasks P1–P5 validators; the finish line is the issue's two faces
repaired at the head (line-anchored fence-safe splices + validate-before-write
+ exit-by-verdict on every unit-doc editing op), the sibling suite
`packages/agentic-workflow/test/unit-doc.setsection.test.ts` red-first and
green, `phase-lint` PASS, and the committed `edit.test.ts` family still green.
Goal (one line): close #1187's fail-open seam on branch `fix/1187-unit-doc-setsection-fail-open` — one commit per phase (SPEC/red suite/implementation/exit wiring/docs/close-out), the four unit-doc editing writers refuse a body their validator rejects and never print `Receipt: fail` with exit 0; PR with `Closes #1187` and the review receipt current before `State: Complete`.
Scope boundaries: the SPEC's `## Non-goals` (no manifest/changelog arms, no `section` service, no vocabulary, no template changes) — referenced, never restated. Narrow scope recorded in `decisions.md` D1/D2.
Phases: P1 (red-first suite) → P2 (seam implementation) → P3 (exit wiring) → P4 (docs) → P5 (close-out) → coherence-review leg → Complete.
Order rationale: red-first (IR4) before the implementation; the CLI wiring lands after the writer so the seam is judged at both faces before the exit carries it.
Final duty: push the branch, open the PR with `Closes #1187` and the unit doc as the verification record, post the `/review-change` receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run `bun packages/agentic-workflow/bin/agentic-workflow.ts relay check 1187-unit-doc-setsection-fail-open` to PASS before writing `State: Complete`.
