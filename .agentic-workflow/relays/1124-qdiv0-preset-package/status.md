# Baton — 1124-qdiv0-preset-package

State: Active
Legs: 4 → 5
Phase: done
Location: branch `feat/1124-qdiv0-preset-package` @ fbf6340ba
Progress: P1–P5 all landed. P4 (leg 4) shipped the host-side surfaces:
`publish.yml` gained the `qdiv0-publish` job chained `needs: [pi-publish]`
(mirror of nan-publish, plus the `tests/release-workflows.test.ts` rows and a
`[-a-z0-9]` job-name matcher widening so the digit-bearing job name matches), the
`.changeset/1124-qdiv0-preset-package.md` intent (qdiv0 minor, nan major,
pi-core minor, pi-agentic minor), the CHANGELOG.md companion row +
`packages/pi-qdiv0-agentic-workflow/CHANGELOG.md`, the rendered counts 13 → 14
(README.md:30 + docs/workflow/README.md:36), PACKAGES.md's six-source-package
prose + publish chain, CAPABILITIES.md, CONFIG.md phase-batching companion
coverage, MIGRATION.md's "what is new" paragraph, the regenerated
`docs/generated/` projection + ROADMAP row, `scripts/local-gate.ts`
(TYPECHECK_PACKAGES + `pi-qdiv0-suite-bun` step + selection wiring) and
`tests/typescript-patterns.test.ts` PACKAGES list. P5 (leg 4) ran the full
verification (E15). Evidence: unit doc `## Log` E13 (red) / E14 (green P4) /
E15 (P5); obligations O-9/O-10 now verified; Integration surfaces and `## Next`
refreshed.
Checks (leg 4): release-workflows 38 pass · normative-drift 24 pass ·
typescript-patterns 19 pass · local-gate/version-parity-gate 142 pass ·
settings-console 76 pass · qdiv0 72 pass (`derive-model-facts: identical`) ·
nan 139 pass · pi-core 429 pass · pi-agentic 1054 pass · vendor-neutral 3 pass ·
capability-inventory 15 pass · `bun check` pi-qdiv0 0 errors · `local-gate
--only typecheck,version-parity-content,docs-generated-projection,unit-lineage`
PASS · secret-scan/temp-hygiene/rigidity-review PASS · `version-parity-gate
--content` PASS · `docs-generate --check` PASS · `lint-changeset` ok ·
`red-first` PASS (0 findings) · `phase-lint` PASS · `unit-lineage --stage plan`
LINEAGE OK · `unit-doc validate` ok.
Decisions recorded in the code (no new decisions.md row needed):
- the `qdiv0-publish` job copies `nan-publish`'s shape (permissions, the
  Trusted-Publisher step, the never-publish-red `bun run test` gate, the
  exact-version skip, the availability wait, the publish-gated canary
  promotion);
- the `tests/release-workflows.test.ts` job-name matcher widened from
  `\S[-a-z]+-publish` to `\S[-a-z0-9]+-publish` — the old class could not see a
  digit-bearing job name (`qdiv0-publish`) so the suite would have read the
  job as absent; the parity assertions still require a job per published member;
- the `.changeset/1124-qdiv0-preset-package.md` declares nan as **major** (the
  breaking `nan:*` rename, IR6) and qdiv0 as **minor** (new package, first
  release).
Gaps: AC5 remains partial until #1138's pi-core consumer lands (D3) — record the
partial delivery, do not block on it. Pre-existing environment gap (not this
change): `root-suite` bails at `tests/bench-aot.test.ts` on the absent
gitignored `packages/agentic-workflow/dist-compile/agentic-workflow` binary
(reproduced at base with an uncommitted-free tree).
Review: pending — the relay's fresh-context final review of the whole result is
the remaining gate (leg 4 finished implementation + the implementation-complete
record; it did NOT review). Also still undone: the delivery ladder (push the
branch, open the PR with `Closes #1124`, the `/review-change` receipt at the PR
head, package-count/docs already done). The unit's `## Next` and the
`AC5 partial` note carry the remaining details.
Blockers: none.
