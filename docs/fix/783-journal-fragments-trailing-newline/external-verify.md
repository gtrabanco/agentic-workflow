# External verify — fix/783-journal-fragments-trailing-newline

## 2026-12-02

EXTERNAL VERIFY — base: ade43d0dd · head: 599d2dd2a
Blockers: 3 —
- B1 · `docs/fix/783-journal-fragments-trailing-newline/SPEC.md:179-183` (AC1 check) and `:238` (O1 required-evidence) — reproducer: `git diff --numstat origin/main..HEAD -- .agentic-workflow/journal` → 3 rows: the two repaired files at `1 1` each (as claimed) **plus** `.agentic-workflow/journal/20261202T155513Z-fix-783-journal-fragments-trailing-newline-narrative-01a23764-….md` at `6 0`, added in `f9517aca9` — the same commit that recorded E6's "two rows … and nothing else". Base-vs-head: the claim text froze at `d3dd1fff5` and reproduced before `f9517aca9`; at head it no longer reproduces ("exactly those two files" is false), and the third row is this change's own session fragment (stability: fires only on this change's carrier diff, never on adjacent code). Smallest action: re-scope AC1/O1's numstat sentence to the two repaired files plus this unit's own session fragment; one text edit + recheck — route to `/aw-local-apply`.
- B2 · `docs/fix/783-journal-fragments-trailing-newline/SPEC.md:197` (P1 validator) — reproducer: `bun scripts/local-gate.mjs --only planning-ledger-shape --skip-network` → exit 2, `local-gate: unknown step planning-ledger-shape`. The id is a GATE_INVENTORY script gate (`docs/workflow/GATE_INVENTORY.md:92`) carried by `scripts/pre-execution-quality.test.mjs` (2 pass / 1 skip / 0 fail here), not a local-gate step (`--list` has no such id); no other unit doc uses this invocation. Base-vs-head: the command text is new in this branch and never exited 0 anywhere; the ledger-shape substance is green under the real carrier. Smallest action: replace the validator string with the real carrier — one line.
- B3 · `docs/fix/783-journal-fragments-trailing-newline/SPEC.md:212` (P6 validator) — reproducer: `bun scripts/local-gate.mjs --skip-network` (the cell's exact argv) → exit 1 `FAILED at root-suite`, with `log-immutability: exit 0` — the cell claims the gate "reports the single disclosed `log-immutability` red and nothing else"; both halves fail (the transient red resolved on publication per this unit's own PE-004, and root-suite is red on the disclosed base set). Base-vs-head: the cell froze at cut and was already contradicted by G1 (two reds) in the same doc; deterministic at head. Smallest action: amend the cell to the observed head outcome — one text edit.
Advisories: 3 —
- A1 · `docs/generated/code.md:9-12` — the four package-version rows `5.0.0 → 5.0.1` are an undeclared consequence of P5's projection re-emit (`SPEC.md:211` names only `docs/ROADMAP.md` + `docs/generated/units.md`; the Impact table omits `code.md`). Why advisory: the projection was already stale at base (`ade43d0dd` `package.json` = 5.0.1 vs `code.md` = 5.0.0; source `packages/agentic-workflow/src/docs-generate/index.mjs:300-310`), the refresh is generator-owned and required for O9's `--check` to pass. Smallest action: list `docs/generated/code.md` in P5's relevant files.
- A2 · `scripts/red-first.test.mjs:200` — the live-history case times out (>5000 ms under `bun test`) because `bun scripts/red-first.mjs` takes 27.6 s at head / 42.6 s at base; fails identically at `ade43d0dd` in scratch (1 fail / 8 pass both sides). The tool itself verdicts `PASS`, 0 findings at both heads, so the IR4 ordering of this unit (suite `3addbce0e` before impl `d869986f0`) holds. Why advisory: base-identical, not change-caused; undisclosed in the unit's Known pre-existing issues (G2 recorded only two red suites).
- A3 · `scripts/normative-drift.test.mjs:967` + `scripts/workflow-doctor.test.mjs` — the disclosed root-suite reds reproduce byte-identically at base in scratch: normative-drift 20 pass / 4 fail and workflow-doctor 21 pass / 2 fail at both `ade43d0dd` and `599d2dd2a`. Why advisory: base-preexisting (E11/G2 confirmed by this run).
Sibling sweep: clean — `rg -i` over `docs/workflow`, `README.md`, `skills/`, `packages/*/README.md`, `AGENTS.md` finds no surviving present-tense claim that no PR-time carrier exists; the three old-truth mentions are this change's own past-tense text (`.github/workflows/journal-carrier.yml:5` "Until this workflow", `scripts/journal-carrier-ci.test.mjs:7` "used to be", SPEC's dated "Sweep at cut"); the two repaired fragment names appear only on this unit's surfaces; `docs/workflow/GATE_INVENTORY.md:144` now reads "…fails its own PR" (true post-change); `scripts/reading-coverage.test.mjs` 6/0 green with 646's new row.
Completeness: S1–S4 resolved | open ids: none — S1/S4 → P4, S2 → P3, S3 → P5 (validators re-ran green here); P2's red reproduced at `3addbce0e` in scratch (1 pass / 5 fail, `ENOENT … journal-carrier.yml`, CI-5 green before the fix); obligations O1–O10 all `verified`, O2–O10 re-ran as declared (O2 43/0, O3–O6 6/0, O7 exit 0, O8 empty, O9 PASS, O10 exit 1 naming the two fragments), O1's validator green with its evidence stale (B1).
Spot check: `bun packages/agentic-workflow/bin/agentic-workflow.mjs journal aggregate --check` → match (E2 byte-identical: `{"ok":true,"checked":29,"refusals":[],"journalDir":".agentic-workflow/journal"}` exit 0).
Verdict: NEEDS-DECISION (3 open blockers)

Supplementary observations (not part of the verdict block): the behavioral
change verifies — base bytes refuse with exit 2 naming both fragments, head
exits 0, repair diffs are terminator-only, the workflow parses (js-yaml probe:
`pull_request` on `.agentic-workflow/journal/**`, `contents: read`, six steps,
gate argv under `pipefail` + `$GITHUB_STEP_SUMMARY`, no `|| true`,
`continue-on-error`, `pull_request_target` or secrets), and a real base
fragment refuses (exit 2) until the terminator is appended (exit 0). `O10`'s
authorized red (`--base fd5985cc9`) still exits 1 as declared; the gate's own
`log-immutability` step is green post-publication (PE-004's transient
resolved). Receipt left uncommitted per the read-only mandate.

### 2026-12-02 — correction batch (§9) + recheck

Owner request (SPEC `L3`, verbatim): `Apply to this repository: triage and fix
those that deserve to fix but understand the context before fix and check you
haven't broke another different thing, if you have done, start the loop again
until you fixed full symbol/related stuff`.

- **Folded at `ab8069a64`**: B1 (AC1 `:183` + O1 `:238`), B2 (P1 `:197`), B3
  (P6 `:212` + the Known-issues log-immutability bullet), A1 (P5 `:211`).
- **In-batch loop (S2)**: `phase-lint` — never run by the cut or the verify —
  showed P2 **and** P6 `box-8` BLOCKED pre-batch; B3's rewrite cleared P6, and
  P2's validator was fixed in the same batch (pre/post captured; pre-existing,
  no regression from the batch). `phase-lint` now verdict PASS (6/6).
- **Not folded**: A2 (`test-timeout-allowlist.json` owns the standalone
  red-first timeout as pre-existing, measured at `f349d7b5`; the case is green
  inside the root-suite runner) and A3 (the disclosed base-red suites are other
  units' surfaces, byte-identical at `ade43d0dd`).

Recheck (foreground, all run after the batch):
- `git diff --numstat origin/main..HEAD -- .agentic-workflow/journal` → 3 rows, matching AC1/O1's amended text
- `bun test scripts/pre-execution-quality.test.mjs` → exit 0 (2 pass, 1 skip, 0 fail)
- `bun scripts/local-gate.mjs --skip-network` → exit 1, exactly `local-gate: FAILED at root-suite`, `log-immutability` exit 0, `machine-ledger-commit` clean — matches P6's amended cell
- `phase-lint <SPEC>` → exit 0 verdict PASS · `promise-coherence <SPEC>` → PASS · `bun scripts/docs-generate.mjs --check` → PASS · `bun test scripts/journal-carrier-ci.test.mjs` → 6/6 · `reading-coverage` / `unit-doc-contract` / `relevant-files` → 0 fail · `journal aggregate --check` → exit 0, `checked:29`
- differential: `bun scripts/run-root-suite.mjs` → 149 pass / 2 fail, FAIL set identical to the pre-edit baseline (`normative-drift`, `workflow-doctor`); gate shape identical to the pre-edit run (4 network steps skipped by flag, no new failed step)

Blockers open after the batch: **0**. Advisories open: 2 (A2, A3 — report-only,
not folded). Ready for the owner's delta re-verify.
