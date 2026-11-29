# 758 — flow-loop-semantics · planning obligations

One row per normative behaviour, compatibility invariant, affected use case and
required failure state. Nine-column shape owned by
`skills/pre-execution-review/references/LEDGERS.md` §2. This unit is a decision
record — its obligations assert the record's own integrity and the forge side of
S3; the decided loop policy itself is normative only for the follow-up unit
([#766](https://github.com/gtrabanco/agentic-workflow/issues/766)), which owns its
own ACs. Every row below reproduces with the `## Log` line named in
`required-evidence`.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, AC-S1 | the three loop-policy options (a) status quo, (b) `--loop` flag, (c) session-mode composition are documented with their trade-offs and one owner decision is recorded among them | research | research | execute-phase | `rg -c 'Option \(a\)\|Option \(b\)\|Option \(c\)' SPEC.md` ≥ 3 and `rg -c 'D3' SPEC.md` ≥ 1 | counts 5/4 in `E1` | verified |
| O2 | S2, AC-S2 | the design analysis covers each option against the four #669 boundaries (turn-commit discipline, execution-phase routing, Relay/orchestrate seams, token savings) | design | design | execute-phase | `rg -c 'Turn-commit discipline\|Execution phases\|Relay/orchestrate seams\|Token savings' SPEC.md` ≥ 4 | count 9 in `E1` | verified |
| O3 | S3, D3 | the decision names the per-option contract for each of the four session modes in `flow-session-modes@1`, so the follow-up unit derives ACs mechanically | design | design | execute-phase | `rg -c 'single-session.*auto-continues\|phase-per-turn.*hand-off\|orchestrate.*hand-off\|relay.*continuity' SPEC.md` ≥ 3 | count 8 in `E1` | verified |
| O4 | S1, D3 | the owner decision (c) is the owner's recorded authority, drifted nowhere: the SPEC's D3 and the forge issue #758 body carry the same per-mode contract | design | design | execute-phase | the forge issue body re-read carries the decision | R1 forge re-check (issue body read), D3 line | verified |
| O5 | S3, AC-S3 | the follow-up unit exists on the forge, open, with ACs derived from D3 and a native `blocked-by: #758` relationship | forge | forge | execute-phase | `gh api graphql … issue(766){number,state}` open and `blockedBy → [#758]` | GraphQL re-read in `E4` and `F1`/`V1` (folded finding: `addBlockedBy` mechanism) | verified |
| O6 | AC integrity | the acceptance-criteria section is exactly the one frozen at triage — `ac-hash: dc1b2f7c0035f6e405a2723e7efd3487ec0a1f0edbee69bf7574936c8c595190` recomputes `match` | plan | plan (triage) | execute-phase | `acceptanceState(SPEC.md)` → `state: match` | `E4` and `E5` runs | verified |
| O7 | doc verification | the unit doc verifies against the frozen schemas in the `spec-by-reference` shape and carries a closed findings table | plan | plan | execute-phase | `agentic-workflow verify SPEC.md` exit 0 | `VERIFY PASS` in `E4`/`E5` | verified |
| O8 | release | the roadmap row points at this unit's PR and the index reads `done · [#767]` at the PR opening | release | release | execute-phase | `roadmap check SPEC.md --json` → no violations and `roadmap-settle` verdict PASS | `E5` | verified |
| O9 | Non-goals | this unit ships no implementation: the branch delta is docs-only, and the decided loop policy lands in #766, never here | non-goals | release | review | `git diff --name-only main…` names only unit, roadmap, generated, journal and change files | R1 axes-noted docs-only diff, `E5` | verified |
