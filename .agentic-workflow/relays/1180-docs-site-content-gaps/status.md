# Baton — 1180-docs-site-content-gaps

State: Active
Legs: 3 → 4
Phase: done
Location: branch `feat/1180-docs-site-content-gaps` @ e1cb97345 (baton refresh), unpushed
Progress: P1–P7 closed.

- P1–P2: the six en pages (guides/choosing-your-ceremony, reference/forge-text-trust,
  reference/doc-index, reference/config) + guides/install.md after-install pointers.
- P3: reference/presets/nan.md and reference/presets/qdiv0.md.
- P4: astro.config.mjs sidebar rows (+ es translations) and the changeset.
- P5: six es mirrors at the same relative paths + es/guides/install.md
  "Después de instalar" section; `docs/features/1180-docs-site-content-gaps/parity-sweep.sh`
  (14 green / 0 red over the whole es tree).
- P6: settled by code (D3) — the v5.0.0 snapshot does NOT reproduce a generator
  defect (qdiv0 package absent at the tag; canary lists both presets); generator
  untouched.
- P7: `bun run --cwd apps/site build` exit 0; `site-doctor` PASS 5/5; parity
  sweep green; local gate green except `test-economy-diet` (5 pre-existing
  normative-drift schema cases, also red on main) and `bench-aot` (needs
  `bun run --cwd packages/agentic-workflow build:compile`; green once built).
  Gate repairs: triage block re-pasted from `unit-route --triage`, obligations
  closed (OB6 n/a D3), `docs-generate` projection re-run, reading-coverage
  ledger row for this unit's pre-spec.

Evidence: `docs/features/1180-docs-site-content-gaps/SPEC.md` `## Evidence`
rows AC1–AC7 (AC6 twice: P4 site-doctor and P5 parity sweep) + `## Progress log`
P1–P7 entries. ac-hash `64e899f5…` unchanged. `unit-doc validate` ok:true,
`unit-lineage` LINEAGE OK (obligations closed 7), `docs-generate --check` PASS.
Decisions: `docs/features/1180-docs-site-content-gaps/decisions.md` (D1 page
shape, D2 relay legs, D3 P6 verdict).

Gaps: the receipt boundary — push the branch, open the PR with `Closes #1180`
and the unit doc as verification record, post the `/review-change` receipt at
the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, run
`agentic-workflow relay check 1180-docs-site-content-gaps` to PASS, then write
`State: Complete`. Final review is pending: the implementation is complete and
a fresh leg must review the whole relay result against the charter (AC1–AC8)
before completing.
Checks: build exit 0 · site-doctor PASS 5/5 · parity sweep PASS · local gate
green except the two pre-existing/main failures named above · ac-hash
`64e899f5…` · unit-lineage LINEAGE OK.
Blockers: none
