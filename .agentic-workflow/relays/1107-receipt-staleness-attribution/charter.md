# Charter — fix/1107-receipt-staleness-attribution

Goal: complete issue #1107 — receipt staleness attribution. When a review or
gate receipt goes stale, the stale block must attribute each changed path:
its origin (`main`-integrated vs `branch`), its introducing commit (short
sha + subject), whether a merge commit resolved it against both parents
(`conflict-resolved`), and its closed class (`non-affecting` /
`ceremony-bookkeeping` / `affecting`) — grouped in one readable line — while
**every verdict, exit code and marker stays byte-identical** (attribution
explains, never exempts).

Unit doc: `docs/fix/1107-receipt-staleness-attribution/SPEC.md` — its
`## Acceptance criteria` (the S1/S2 requirements, the failure-state and
grouped-summary obligations O1–O6) is the finish line. Non-goals: the unit
doc's `## Non-goals` (no inert-class extension — #1055; no verdict/exit-code
change; scope-manifest behaviour unchanged).
