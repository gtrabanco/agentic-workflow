# 806-red-first-in-file-additions — decisions

Each row is a decision this unit's plan rests on (`decision-scope@1`). `D1` is
`cross-unit`: its statement is promoted to the owner doc the row names, and this
folder links it. `D2`–`D4` are `unit-only`.

| id | decision | scope | ground |
|---|---|---|---|
| D1 | **The case rule runs from its own introducing commit forward.** The case cutoff is derived by pickaxe over `scripts/red-first.mjs` (`git log -S<marker>`), exactly as the pair rule derives its cutoff from the gate's own file add, so no SHA is stored and no baseline artifact is frozen. Retroactive enforcement was rejected on evidence: replaying the rule over the 4076 commits after the pair cutoff `839c2f1` yields **99** (commit, script) hits, so a retroactive gate would print 99 findings and hold the shipped tree red on hashes nobody may rewrite (`IR2`). The alternative considered and rejected — the same rule plus a frozen baseline of those 99 pairs — was refused because a SHA-frozen inventory is voided by any history rewrite and buys no detection the cutoff does not already give. | cross-unit → `AGENTS.md` (the `IR4` statement and the working-rules bullet that owns the sibling rule) | S4 ("the design is the lane's to decide"), S6 ("the gate blindness, not the historical instance"); `PE-001`, `PE-002`, `PE-003`, `PE-008`; `IR2` |
| D2 | **The case-line pattern is not narrowed to the issue's two shapes.** The issue offers `/^(test\(\|\s*assert\.)/`; the repository's suites also declare cases with `it(` and `describe(` and assert through bare `assert(`, so the accepted pattern is `/^(test\(\|it\(\|describe\(\|\s*assert[.(])/`. A pattern covering only the issue's two shapes would leave the rule blind to most of its own corpus. | unit-only | S4; `PE-005` |
| D3 | **Unit 801's F12 cannot close on the machine gate, and is not reopened.** By `D1` the instance (`ef18cdd40`) sits before the case cutoff, so the gate keeps reporting `PASS` for it; the re-judgment S5 owes is that the row stays closed by its persisted upstream routing (`report-only`, `workflow` class, routed to this issue), never by a gate verdict that would require rewriting published history. | unit-only | S5, S6, `PE-008`; `IR2` |
| D4 | **The report names both cutoffs.** The header gains `case rule from <sha>` so the block never hides which half of the timeline is enforced — a gate whose own report is silent about its scope repeats the blindness one level up. The field is a declared output change, pinned by the suite, not a silent diff. | unit-only | S1, S4; `PE-001` |
| D5 | **The case rule exempts commits already published on `origin/main`.** The working-rules bullet already grandfathers "published history (`IR2`)": the first main merge made that clause load-bearing — main's `051b657` (13:31) and `f38564013` (13:28) each touched a script's implementation and grew its sibling suite in one commit, committed before the case cutoff's timestamp (15:48) on main's line, so they enter `4a147b492..HEAD` only when merged; main never ran the case rule, and `IR2` forbids rewriting those commits. The exemption reads the live `origin/main` ref — never a stored baseline, so D1's no-frozen-SHA rule holds — and a tree without the ref (every fixture) exempts nothing, leaving the corpus untouched. Trade-off recorded: a commit pushed straight to main after the merge is exempt too, which is the bullet's own "published history" wording; branch work stays fully judged and agents never push to main (`IR2`). | unit-only | batch S11, S4; `PE-014`; the push refusal `local-gate: FAILED at root-suite` |

## The cut-time measurement behind D1

```text
# 2026-12-05, main @ 360e897cc, pair cutoff 839c2f1 — replay the case rule over
# every commit after the pair cutoff: a commit that touches scripts/<x>.mjs and
# adds a case line to scripts/<x>.test.mjs.
cutoff 839c2f1 · 4076 commits after · 99 case-level hits
```

The hit list opens with the reported instance (`ef18cdd scripts/corpus-delta-check.mjs +10`)
and continues across the tree (`scripts/release.mjs`, `scripts/local-gate.mjs`,
`scripts/run-root-suite.mjs`, …). Every one of them is published history.
