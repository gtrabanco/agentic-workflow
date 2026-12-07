# 870 — performance-patterns-skill · decisions

The unit's own decision record, append-only. A `cross-unit` decision is promoted to
its permanent owner doc and cited here; nothing in this file is a second copy of a
rule that already has an owner.

## D1 — the skill is repo-only, and that is what makes it lawful

**Owner decision 2026-12-07 (S10, answer `interna`).** The skill carries
`user-invocable: false` + `metadata.internal: true`, the class `skill-lint` already
occupies. The `skills` CLI excludes that class from discovery and the pi bundle test
requires it absent, so the catalogue never reaches a target project's stack; the
"stack/architecture agnostic" rule keeps its full force for every shipped skill
(PE-001). No rule is amended.

## D2 — the numbers are measured, never copied

**Owner decision 2026-12-07 (S10, answer `medir`).** Every multiple in the catalogue
is produced by `scripts/perf-benchmarks.mjs` on this head, or is marked as a probe of
a runtime fact. Where the issue's own number differs from the measurement, the
measurement wins and the row says so — the issue's `16x` / `7.7x` / `2x` are
reproducible only at a declared input size, which is exactly what the row publishes
(PE-012).

## D3 — the bench is repository tooling under `scripts/`, not a runner subcommand

`scripts/` is gate-only tooling (owner: `AGENTS.md` §Working rules), and the
invocation-route rule bans a *shipped* skill from citing a script path. Both hold:
the file lives where this repository's own tools live, and only the internal skill
class may cite it (PE-001, PE-013). A `runner` subcommand would put a
repository-specific measurement into the distributable crate, which is the very
coupling the rule prevents.

## D4 — timings are reported, never gated

The root suite runs under a 120s wall-clock killer with a 10s per-test default
(PE-010), so a wall-clock assertion is flaky by construction. The bench therefore
exits 0 on any measured ratio and prints the delta; the *gate* is the
catalogue↔bench parity check, which is deterministic. `scripts/local-gate.mjs`
composes no bench step, and the suite pins that fact.

## D5 — the catalogue and the bench are one artifact in two places

A pattern row's `evidence` cell names `bench:<case-id>` or `probe:<id>`; the check
refuses a row whose case does not exist and a case no row cites. That is what makes
"at least 15 documented patterns with benchmark evidence" verifiable instead of a
count a reviewer re-does by eye.

## D6 — integration is a citation, never a second copy

`review-perf` owns the performance checklist, `execute-phase` owns its reference
set, `skill-lint` owns its eight blocking checks (`IR11`). This unit adds one pointer
sentence to each and one new reference file; it restates no table and weakens no
check.

## Path-protection records

Append-only escapes for this unit's protected paths (`path-protection-records@1`,
owner: `skills/orchestration-envelope/references/TURN_CONTRACT.md` §path-protection).

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | scripts/perf-benchmarks.test.mjs | P2 | 2026-12-07 | execute-phase | the suite first lands red alone and then gains the fixture repairs its own red run needs (the smoke-run argv), each recorded as a P2 `## Log` E line at the same phase — no assertion is relaxed
justification | scripts/cli-coverage.test.mjs | P6 | 2026-12-07 | execute-phase | one header sentence carried a tree claim this unit falsifies ("exactly one such skill exists at cut" for the `metadata.internal` class); the sentence is repaired and the scan's own `if (skill.internal) continue;` exemption is untouched — no assertion is relaxed
```

## Open questions

None. The two questions this unit asked were answered by the owner on 2026-12-07
(`interna`, `medir`) and are recorded as D1 and D2.
