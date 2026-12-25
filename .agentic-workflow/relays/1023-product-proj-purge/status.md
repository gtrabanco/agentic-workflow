# Baton — 1023-product-proj-purge

State: Active
Legs: 1 → 2
Phase: P1 done · next P2
Location: branch `fix/1023-product-proj-purge` @ ed90d3349
Progress: leg 1 closed P1 — the `unit-doc <slug> section-hash [<section>]` op
landed red-first (suite `49f4cb5d8` 0/5 red → op `b2c8cae0e`, 5/5 green; crate
`bun run test` exit 0, 213 suites; `bun check -p tsconfig.json` exit 0); the
ac-hash re-pinned to the op's digest (`867c2151…`) because the doc-cut value
`d6e2eb1a…` never re-derived (`scaffold-contract authoring` reported STALE →
now `SCAFFOLD OK`); `.changeset/product-proj-purge.md` written with the internal
marker and accepted by `lint-changeset`; SPEC Log E3/E4/P2 + `## Next` updated
(`ed90d3349`). `unit-doc validate` ok, `phase-lint` PASS (fingerprint unchanged).
Evidence: `docs/fix/1023-product-proj-purge/SPEC.md` · its `## Log` `E` lines, never copied here
Gaps: P2 purge pass (N1 dead href `skills/init-workspace/references/PERMISSIONS.md:1`;
N2 recipe `skills/unit-lane/references/DESIGN.md:1` → cite the op; N3 ~87 dev-tree
citation lines; N4 ~399 bare `#N` occurrences — purge-allowlist + owner-docs
policies in decisions.md OQ3/OQ4; budgets re-pin), P3 leak check (`scripts/skill-lint.ts`
red-first), P4 changeset policy (PACKAGES.md + `scripts/lint-changeset.ts` marker
shape — the literal in this unit's changeset is `doc-provenance: internal — no
user-facing outcome`), P5 close (ac-hash from the op, evidence rows, gate PASS,
residual-classify).
Checks: `unit-doc 1023-product-proj-purge validate` exit 0 · `phase-lint` PASS ·
`scaffold-contract authoring 1023-product-proj-purge` SCAFFOLD OK ·
`unit-doc 1023-product-proj-purge section-hash` = `867c2151…` (byte-equal to the
retired inline recipe)
Review: pending
Blockers: none
Note: the repo's telemetry pre-commit hook stages `docs/workflow/TIER_COST.md`
and races with concurrent commits sharing `.git`; commit with
`AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1` and stage only your own paths.
