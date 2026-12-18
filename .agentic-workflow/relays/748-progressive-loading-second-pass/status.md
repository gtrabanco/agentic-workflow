# Baton — 748-progressive-loading-second-pass

State: Active
Legs: 11 → 12
Phase: P12
Location: branch `feat/748-progressive-loading-second-pass` @ 35f5beee8
Progress: leg 11 executed P11 (changeset intent) —
`.changeset/748-progressive-loading-second-pass.md` landed with
`"@gtrabanco/agentic-workflow": minor` + `"@gtrabanco/pi-agentic-workflow": minor`
(one package entry covers the four slimmed skills as that package's content
source, D-440-5b). Body narrates the four entrypoints' slims and the manifest
re-base, naming the suite-pinned blocks that stay byte-in-place. Commit
`74949fdd9` (changeset) + `35f5beee8` (unit log E19). The
`version-parity-content` failure that trailed every prior leg is gone: the
content gate now takes the changeset-intent route.
All four AC1 targets are under baseline (fold-findings 6,359 · init-workspace
7,573 · execute-phase 5,327 · log-session 2,755 est); ceilings re-pinned (P10).
Evidence: `docs/features/748-progressive-loading-second-pass/SPEC.md` · its
`## Log` `E` lines, never copied here (E9 = P1 … E18 = P10, E19 = P11)
Gaps: P12–P14 unexecuted; AC2/AC3/AC4/AC5/AC6/AC8 open; review receipt pending.
Checks: `bun scripts/lint-changeset.mjs` · exit 0 (all intent files ok) · `bun
scripts/version-parity-gate.mjs --content` · exit 0 VERDICT PASS · `runner
unit-doc 748-progressive-loading-second-pass validate` · ok:true violations [] ·
`runner phase-lint` · PASS (14 phases, fingerprint fd94dc21) · `runner
skill-context` · exit 0 PASS 39 skills · `runner skill-context --routes --json`
· exit 0 failures [] · `runner skill-context --documents` · exit 0 PASS ·
`runner docs-generate --check` · exit 0 PASS. Remaining known-red: the
pre-existing `tests/perf-benchmarks.test.mjs` environment failure (recorded in
`## Known pre-existing issues`, not this unit's), and `bun scripts/local-gate.mjs`
still fails `root-suite` on one measured-load timeout —
`tests/corpus-delta-check.test.mjs` (90s budget; 113.9s in the pool, 98s once
alone, then 72.7s alone on retry here, against 36s at main on this same box).
The same suite passes alone, so the red is measurement cost on a loaded 6-CPU
box, not a code failure (P14's receipt hangs on it).
Review: pending (final review leg not yet reached)
Blockers: none
