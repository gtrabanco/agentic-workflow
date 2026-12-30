# Baton — 1180-docs-site-content-gaps

State: Active
Legs: 2 → 3
Phase: P5
Location: branch `feat/1180-docs-site-content-gaps` @ 242bd7ed8, unpushed
Progress: P1–P4 closed — the six en pages are cut and owned by the nav:

- `guides/choosing-your-ceremony.md` (P1) + `guides/install.md` after-install pointers
- `reference/forge-text-trust.md`, `reference/doc-index.md`, `reference/config.md` (P2)
- `reference/presets/nan.md`, `reference/presets/qdiv0.md` (P3)
- `astro.config.mjs` sidebar rows (+ es translations) and `.changeset/1180-site-content-gaps.md` (P4)

P5–P7 open.
Evidence: `docs/features/1180-docs-site-content-gaps/SPEC.md` `## Evidence` rows
AC1, AC2, AC4 (leg 2) · AC5 (leg 1) · AC3, AC6 (leg 2); `## Progress log` P1–P4
entries. Every AC probe holds; `bun scripts/site-doctor.mjs --check site-coverage`
and `--check runner-commands` both exit 0 (verdict PASS over all five checks
except the two expected site-freshness findings, which need the full build).
Gaps: P5 (six hand-authored es mirrors + `docs/features/1180-docs-site-content-gaps/parity-sweep.sh`),
P6 (stable `packages.md` gap — close only if the v5.0.0 snapshot reproduces it),
P7 (full build + local gate + es parity sweep in the evidence section); receipt
boundary (push / PR `Closes #1180` / review receipt / `relay check` PASS) owed
at the review leg. The nav rows now claim every en page; P5 adds the es twins
at the same relative paths — `site-doctor` passes today because the es pages
are optional to it, but the parity sweep is P5's validator.
Checks: `site-doctor --check site-coverage` PASS · `--check runner-commands`
PASS · `unit-doc validate` ok · ac-hash `64e899f5…` unchanged · `config list`
= 94 rows (reference/config.md stays bounded to the crate's key set)
Blockers: none
