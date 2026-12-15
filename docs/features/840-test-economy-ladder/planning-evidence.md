# planning-evidence.md — 840-test-economy-ladder

<!-- One row per Engineering claim (the closed column order and vocabularies are owned by
     skills/pre-execution-review/references/LEDGERS.md). The provenance rows behind each
     claim live in sources.md (INV-*/CLAIM-*); this table is the Engineering half's receipt. -->

| id | claim | provenance | source-receipt | verification |
|---|---|---|---|---|
| PE-001 | The derived product-test set is 78 suites: 100 touch crate `src|dist` paths, minus 14 gate-machinery dual-layer suites (own `protects=scripts/`), minus the 8 documented CLI-integration suites | sources.md INV-009/011 + the union census run 2026-12-15 | `rg` union: crates' src readers ∪ from-importers − scripts-protecting − integration | P1's census file re-derives it; `census-recount.mjs` exit 0 |
| PE-002 | The ceiling's numerator/denominator are the unit diff's added test LOC and added production LOC over test-impact's derived file set | sources.md CLAIM-001/002 (issue words + git numstat) | owner answer + repository | P2/P3's suite asserts the arithmetic on fixtures |
| PE-003 | The trend table's surfaces are the tree's own residency classes (`scripts/`, `packages/<name>/test/`) — no new vocabulary | sources.md CLAIM-003 | repository (inferred) | P2's suite pins the surface keys against the tree |
| PE-004 | `runner test-budget` (D1) needs registry + help + README parity; the closed set is `src/runner/registry.mjs` + `src/runner/help.mjs` + the README usage line | sources.md CLAIM-004 | repository | P3's `cli.surface.test.mjs` green run |
| PE-005 | The wall report derives from data the gate already collects (per-step `duration_ms`, per-suite `ms`); it adds no bound and widens no allowlist row | sources.md CLAIM-005/006 + INV-005/017 | repository + owner answer | P6's suite cases assert the report lines |
| PE-006 | Moved suites need import-path fixes and ROOT-depth re-derivation (`scripts/x.test.mjs` → `../..`; `packages/<pkg>/test/x.test.mjs` → `../../..`) | sources.md CLAIM-007 | repository | P4's per-suite green runs |
| PE-007 | `structural-sibling-pins.test.mjs` scans patterns over SCRIPTS/RUNNER/CRATE_COMMANDS, not a per-suite map; the migration updates it only where a pin breaks | sources.md CLAIM-008 | repository | P4's pin-suite green run |
| PE-008 | The docs home is the repo guide's verification area + `template/AGENTS.md`'s testing-strategy guidance — one rule statement each, no third copy (IR11) | sources.md CLAIM-009 | repository | P5's `rg -c` count (2) |
| PE-009 | The plan stage binds a plan snapshot with the ledgers beside the doc; this lane records receipts as Log E/G lines per the re-cut shape (#308), as 947 did | sources.md CLAIM-010 | repository | the snapshot build after this plan freezes |
