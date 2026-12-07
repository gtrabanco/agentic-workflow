# 834 — skill-lint SL-09: the intent-only-smell check (report-only) · SPEC

Issue: [#834](https://github.com/gtrabanco/agentic-workflow/issues/834) — closed 2026-12-07 by the owner after the live probe; the unit landed the check the issue designed, red-first, on the owner's `go`.

## Summary

`SL-09 intent-only-smell` joins the screen's published set as the ninth check: a `must`/`may`/`never`/`always` sentence whose own line carries no anchor (backtick, heading, table, code fence, machine-owner token, sentence-leading modal) is reported as a **report-only warning** — `REPORT` lines in the block, a separate `warnings` pane in `--json`, `report: true` on the finding — and it never flips a verdict or an exit code. The fold routes them as `fix-now (delete)` candidates per the issue's own contract.

## Requirements

- **S1** — the check set grows to nine (`SL-09 intent-only-smell`) in the crate's frozen `SKILL_SCREEN_CHECKS`; both suite pins and the CLI header/count follow, exactly the SL-08 precedent (issue #726 addendum). `(Implements: S1)`
- **S2** — the detector is line-scoped v1: modal + ≥16 chars, no backtick on the line, not a heading/table/fence line, no machine-owner token (`IR\d+`, `GATE_INVENTORY`, `CHECKS.md`, `TESTS.md`, contract `@<n>` tokens…), not sentence-leading. Sentence-assembly is the measured follow-up, never smuggled into v1. `(Implements: S2)`
- **S3** — report-only semantics: the tree-level lane splits hard findings from report-only warnings; the verdict/exit stay keyed on the hard pane only, so the shipped-skills-clean pins (crate + scripts suites) keep their meaning while the live tree reports its warnings. `(Implements: S3)`
- **S4** — the CLI prints `REPORT <id> <name> <file>:<line> — <detail>` lines interleaved in path/line order, one `warnings: N (report-only — they never fail the verdict)` line when warnings exist, and the byte-stable block is otherwise unchanged (a warnings-free scan prints exactly what it printed before). `(Implements: S4)`

## Acceptance criteria

- [x] Red-first: the suite landed alone (`a846b429f`, observed red: crate 10/4, scripts 21/4), implementation next, observed green.
- [x] Closed-set pins updated on both suites; schem package untouched (no closed vocabulary exported — the check id lives in the engine's frozen array, owned by CHECKS.md).
- [x] Both suites green after the implementation (crate 14/0, scripts 25/0, CLI contract 11/0).
- [x] CHECKS.md owns the SL-09 row with its allowance + report-only semantics (this file never rewords the engine).
- [x] The check runs on `skills discover`'s consent screen unconfigured-free — a warning cannot block a candidate.

## Evidence

| id | what proves the claim | where |
|---|---|---|
| E1 | red observed before the implementation: crate suite `10 pass / 4 fail`, scripts suite `21 pass / 4 fail` — the count pins and the new cases, nothing old | commit `a846b429f` (runs in the session log, 2026-12-07) |
| E2 | green after the implementation: crate `14 pass / 0 fail`, scripts `25 pass / 0 fail`, CLI contract `11 pass / 0 fail` | run in-session, post `85d19220a`-family edit (this commit) |
| E3 | live-tree measurement: `bun scripts/skill-lint.mjs` over the shipped `skills/` prints the warnings pane and stays `PASS` | the validation log below |
| E4 | the model-judged precision audit the owner ordered (one subagent, `nan/qwen4-35b-a3b:off`) scoring a stratified sample of the live warnings + allowance-family negatives | the validation log below |

## Log

- `E1` — 2026-12-07 — red observed at `a846b429f` (suite-only commit).
- `E2` — 2026-12-07 — green observed; two defects fixed before green: the sentence-leading-modal guard lacked `/i` (the fixture's own clean-skill line named it), and the mixed-tree CLI fixture was missing its hidden comment (the test's intent existed in its assertions).
- `E3` — 2026-12-07 — live-tree scan recorded in the session log (deterministic count).
- `E4` — 2026-12-07 — the owner-ordered validation: one subagent (`nan/qwen4-35b-a3b:off`) scored a seeded sample; results recorded in the session log and the PR description.
