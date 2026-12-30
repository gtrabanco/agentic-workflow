# Baton — 1180-docs-site-content-gaps

State: Active
Legs: 1 → 2
Phase: P1 done → P2
Location: branch `feat/1180-docs-site-content-gaps` @ cb4aa9fb9, unpushed
Progress: P1 closed — `guides/choosing-your-ceremony.md` cut (the shipped
ceremony levels, computed tier, compressed lane, ceremony profile, the
init-workspace-skip table) and `guides/install.md` gained the After-install
pointers to ceremony / config / forge-text / doc-index / presets. P2–P7 open.
Evidence: `docs/features/1180-docs-site-content-gaps/SPEC.md` · its
`## Evidence` row AC5 (P1 rg probes read 2 and 5, both over threshold) + the
`## Progress log` P1 entry
Gaps: P2 (three en reference pages), P3 (two preset pages), P4 (nav rows +
what's-new changeset), P5 (es mirrors + parity sweep), P6 (stable packages.md
gap), P7 (full verification); receipt boundary (push/PR/`Closes #1180`/review
receipt/`relay check` PASS) owed at the review leg.
Checks: P1 rg probes 2 and 5 (both hold) · site-doctor runner-commands PASS ·
site-doctor site-coverage FAILS on the new page's missing sidebar entry —
expected until P4 wires the nav rows (the P1 page exists without an owner
row); site build not run for P1 (the derived pages/skills are emitted by the
versioner only in the full `bun run --cwd apps/site build`, P7's validator).
Review: pending
Blockers: none
