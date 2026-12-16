# External verify — 807-host-byte-ceiling

```text
EXTERNAL VERIFY — base: 91eb6210d33a5bfcfa3d1a10a8cb3a433a58d877 · head: 1cde725d09f1a5854f82fcc1c9bd104a1add99b3
Blockers: 0
Advisories: 1 — packages/agentic-workflow/src/guide-bytes/index.mjs:100 — the split-marker scan searches for the bare token `host-byte-split`, so a guide whose prose merely mentions the token once (e.g. a usage note) would be measured as a 20-byte "split-prefix" and silently pass at exit 0 despite a 38 KB whole-file body. Reproduced in mktemp scratch (38,250 B probe guide → verdict ok, exit 0). Attribution is scope-limited: the marker convention the unit declares is a real HTML comment (`<!-- host-byte-split: … -->`, per LOADING.md/init-workspace/BOOTSTRAP_WRITE) and every real consumer carries the comment form, so realistic current inputs stay measured correctly. Smallest action: compare against the delimiters of the declared comment form (`<!-- host-byte-split` … `-->`) instead of the bare token, or count only occurrences the comment form bounds.
Known: 0
Sibling sweep: clean — no surviving mention asserts the template guide is a 45 KB monolith or that nothing measures guide bytes; the 45,223 B figures live only in the unit's own frozen at-cut records (planning-evidence PE-001, decisions D2); guide-prefix working rules, the IR laws block and Verification are byte-identical to base; the charter moved intact below the declared `host-byte-split` marker (AGENTS.md:410 marker, :412 charter).
Completeness: S1→P3, S2→P1+P2+P5, S3→P4, S4→P2+P5, S5→P6 — all validators re-run green here; obligations O1–O12 verified.
Spot check: runner guide-bytes --root . --guide template/AGENTS.md --guide AGENTS.md → match (verdict ok, exit 0; template 32,052 B whole-file, repo guide 32,756 B split-prefix — head bytes include the later anchor-fix commit 02f1a592b, E4 predates it)
Verdict: VERIFIED
2026-12-16 — full verdict (no prior EXTERNAL VERIFY receipt existed).
```

Note: `bunx @gtrabanco/agentic-workflow@canary` published `5.1.0-canary.20261216.2`, which does not yet carry `guide-bytes` (the change's own new command); the resolved-pin route was verified (`runner resolve --json` answered) and the declared validators ran the head crate bin, matching the unit doc's recorded commands.
