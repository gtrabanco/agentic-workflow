# Charter — 812-review-system-fold

Goal: execute the unit doc's plan — the review-system fold (issue #812, folds
#809 #813 #814 #830 #833 #836 #839 #954 + slice 8 from the issue comment) —
through its 12 triaged phases, one Relay leg per phase.

Unit doc: `docs/features/812-review-system-fold/SPEC.md` (the authoritative
plan, requirements, acceptance criteria, findings and log).

Finish line: the unit doc's `## Acceptance criteria` section (AC1–AC12), hashed
at triage as `ac-hash: 1cab85c57f483dfcbbc5d23faadf695f3f6d1325090aa3ca9c5695bc85ba388a`.

Scope boundaries: the unit doc's `## Non-goals` section (referenced, never
restated here).

Design decisions binding every leg: D1–D8 + D7b in the unit folder's
`decisions.md` — notably D6 (execution is this Relay), D7b (judge-immunity
lands materialized — the `self-supervising-diff` detector, never soft prose),
D2+D3 (slice 8 adopted with the `model-capability` vocabulary; the 402
fallback falls to the next profile as default, configurable via the pi
package config), D4 (#954 both sides), D5 (slices 7+8 share one campaign).

Owner decisions recorded in the unit doc's `## Log` D rows are final for their
scope; a leg never re-opens one.
