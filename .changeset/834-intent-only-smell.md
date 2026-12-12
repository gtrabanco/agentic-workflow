---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
---

feat(834): SL-09 intent-only-smell — unanchored rule sentences report as warnings

`packages/agentic-workflow/src/skills/screen.mjs` gains the ninth published check, `SL-09 intent-only-smell` (issue #834, evidence 2610.04832 — rule sentences carrying exact anchors gain compliance): a line carrying `must`/`may`/`never`/`always` whose own line has no anchor — no backticked command, path or grammar id; not a heading, a table row or a fenced code line; no machine owner named in the same line (the Governance-Decay scoping, 2606.22528: a check the machine owns stays prose); not a sentence-leading modal (`"Never — …"` is the narration shape this repo's skill prose uses for directions); and not under 16 characters — is reported as a warning. Any line carrying a backtick is admitted whether or not the backtick anchors it. The check is **report-only**: warnings print as `REPORT` lines, carry `report: true` in `--json`, live in a separate `warnings` pane beside `findings`, and never flip a verdict or an exit code — the fold routes them as `fix-now (delete)` candidates. The nine-check set updates the closed-set pins (crate + CLI suites), CHECKS.md's row, the CLI header/count and the engine's docstring.
