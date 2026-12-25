# Baton — 1023-product-proj-purge

State: Active
Legs: 3 → 4
Phase: P4
Location: branch `fix/1023-product-proj-purge` @ 514735436
Progress: leg 3 closed P3 — the forward prose-leak check `SL-10`
(`scripts/skill-lint.ts`) lands red-first: the suite cases alone observed red
(`231f8923f`), the check-count pin in its own suite commit (`3e670cacc`), then
the check (`740d1cb67`) walking the **distributable** set (every shipped skill
without `metadata.internal: true` plus the pi package's `prompts/*.md`; a
fenced block excluded) for a bare forge citation, a dev-tree path or a
repo-escaping href, admitting the internal skill, the product-surface citation
and the declared exemption shapes (`cli/cli #10821`, `docs#1`, `the #1 …`, a
backticked receipt row). `skills/skill-lint/references/CHECKS.md` gained the
SL-10 row + the ten-check scope; `skills/skill-lint/SKILL.md` the count.
The sweep's own findings purged the eight citations P2's census missed
(`scripts/normative-drift.test.mjs` in TURN_CONTRACT/POLICY/RUNNER/SKILL,
`scripts/pre-execution-{attribution,sensor}.test.mjs` in SNAPSHOT,
`scripts/vocabulary-parity.test.mjs` in CLASSIFY, and
`batch-scheduler/references/PLAN.md`'s `../../../docs/workflow/CONFIG.md`
href) — none of those named files exist on the tree; each replaced by the
published owning surface per S3. A pre-existing P2 regression was repaired:
`runner promise-coherence` was BLOCKED (15 underived ceilings — P2's re-pin
narrations wrote `<value> = ceil(<basis> x 1.10)` where the check reads
`ceil(<basis> x 1.10) = <value>`, and four ceilings were float-rounded) →
`a6a2420ef`, now PASS (67 claims). Commits `231f8923f`, `3e670cacc`,
`740d1cb67`, `d7a1da1d2`, `a6a2420ef`, `514735436`; SPEC Log E7/E8/P4.
Evidence: `docs/fix/1023-product-proj-purge/SPEC.md` · its `## Log` `E` lines, never copied here
Gaps: P4 changeset-policy materialization (`docs/workflow/PACKAGES.md` rule;
`tests/lint-changeset.test.ts` cases red-first — a marker-less internal
changeset refused, a bad shape refused, a well-formed one passes; then the
check in `scripts/lint-changeset.ts`; the detection-only historical
companion-row scan with its result in Evidence; the unit's own changeset
`.changeset/product-proj-purge.md` carries `doc-provenance: internal — no
user-facing outcome` and must stay accepted); P5 verification close (ac-hash,
evidence rows, gate PASS, residual-classify inventory); then the coherence
review leg.
Checks (at this head): `bun scripts/skill-lint.ts` exit 0 · PASS (0 findings,
134 files, 10 checks) · `bun test tests/skill-lint.test.ts` 33 pass / 0 fail ·
`bun scripts/red-first.ts` exit 0 · PASS · `runner promise-coherence` exit 0 ·
PASS (67 claims) · `bun test packages/agentic-workflow/test/promise-coherence.test.ts`
47 pass / 0 fail · crate suite exit 0 · `runner skill-context` PASS (40 skills) ·
`--routes` PASS (15 routes) · `runner unit-doc 1023-product-proj-purge validate`
ok · `phase-lint` PASS (fingerprint `8d81667b…` unchanged) · `section-hash`
`867c2151…` matches the frontmatter · `runner docs-generate --check` PASS
(leg 2's run, unchanged since). NOT re-run this leg: the full root suite (leg 2
ran it; only `tests/bench-aot.test.ts` was red — environmental, the compiled
binary is absent in a fresh worktree).
Review: pending
Blockers: none
Note: the repo's telemetry pre-commit hook stages `docs/workflow/TIER_COST.md`
and races with concurrent commits sharing `.git`; commit with
`AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1` and stage only your own paths (a
concurrent `chore(telemetry): machine ledger rows` commit landed mid-leg —
that is not yours). The `red-first` gate counts any changed suite line that
matches `^\s*(test\(|it\(|describe\(|assert[.(])` as a case line, so a
count-pin edit to an existing assertion must land in its own suite-only
commit or the pair rule refuses the implementation commit.
