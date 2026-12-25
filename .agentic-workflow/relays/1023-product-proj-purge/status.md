# Baton — 1023-product-proj-purge

State: Active
Legs: 2 → 3
Phase: P3
Location: branch `fix/1023-product-proj-purge` @ ab61e942f
Progress: leg 2 closed P2 — the purge pass over the distributable set
(33 distributable skills + the pi package's `prompts/*.md`; the 7
`metadata.internal: true` skills untouched): N1 rehomed to the pi package README
(`skills/init-workspace/references/PERMISSIONS.md`), N2 digest step cites
`runner unit-doc <slug> section-hash`, N3 40 dev-tree refs → published owning
surfaces (`runner <subcommand>` / npm name), N4 369 bare `#N` → owner-doc
citations; fenced blocks untouched. Commits `5385eee03`, `c157bce44`,
`4d19640ed`, `a4f5b9058`, `780ba17c6`, `ab61e942f`; SPEC Log E5/E6/P3.
Collateral the purge intentionally invalidated, re-pointed to the new citation
form in the same change: 5 pinned-prose suites + tests/review-pack-preamble
hash, GATE_INVENTORY's ask-dont-infer heading ref, the pi projection manifest
hash (`reboundContentHashes`), the reading-coverage row for the unit's own
pre-spec, budgets re-pinned downward (`SKILL_CONTEXT_BUDGETS.json`), generated
units projection + roadmap row synced (`runner docs-generate`).
Evidence: `docs/fix/1023-product-proj-purge/SPEC.md` · its `## Log` `E` lines, never copied here
Gaps: P3 leak-pattern check in `scripts/skill-lint.ts` red-first (simulated
leaks per pattern → check walking the distributable set with the documented
exceptions → CHECKS.md row; `tests/skill-lint.test.ts`); P4 changeset-policy
materialization (`docs/workflow/PACKAGES.md` + `scripts/lint-changeset.ts`
marker shape red-first + detection-only historical companion-row scan; the
unit's own changeset carries `doc-provenance: internal — no user-facing
outcome`); P5 verification close (ac-hash, evidence rows, gate PASS,
residual-classify inventory); then the coherence review leg.
Checks: `runner skill-context` PASS (40 skills) · `--routes` PASS (15 routes) ·
`--documents` PASS (9 docs) · `bun scripts/skill-lint.ts` PASS · `bun
scripts/run-root-suite.ts` exit 1 — only `tests/bench-aot.test.ts` red (the
compiled binary at `packages/agentic-workflow/dist-compile/` is absent in a
fresh worktree; environmental, pre-existing) · crate suite exit 0 · pi suite
exit 0 · schema suite exit 0 (1283 pass) · `runner docs-generate --check` PASS ·
`bun scripts/invocation-drift.ts` PASS · `runner restatement-sweep` PASS ·
`runner unit-doc validate` ok · `phase-lint` PASS (fingerprint unchanged) ·
`runner unit-doc 1023-product-proj-purge section-hash` =
`867c2151…` (matches frontmatter)
Review: pending
Blockers: none
Note: the repo's telemetry pre-commit hook stages `docs/workflow/TIER_COST.md`
and races with concurrent commits sharing `.git`; commit with
`AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1` and stage only your own paths. The
reading-coverage ledger (`docs/fix/646-docs-skills-reconciliation/second-read.md`)
needs a row for any new `docs/pre-spec/<date>-…md` file — this leg added the
unit's own.
