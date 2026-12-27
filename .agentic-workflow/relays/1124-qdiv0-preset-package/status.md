# Baton — 1124-qdiv0-preset-package

State: Active
Legs: 5 → 6
Phase: review-done
Location: branch `feat/1124-qdiv0-preset-package` @ 7fe01f785 (base `origin/main`
= 53f8ba5f3, clean fast-forward basis; `git status` clean)
Progress: P1–P5 all landed (legs 1–4, E7–E15) AND the relay's fresh-context
final review is DONE (leg 5): the `aw-review` external verify ran read-only at
base 53f8ba5f3 · head 04f970e89 and returned **VERIFIED** — 0 blockers · 0 new
advisories. All S1–S9 resolved, AC1–AC6 verified (AC5 partial per the recorded
D3/#1138 delivery condition, carried unchanged), obligations O-1–O-12 all
`verified` (leg 5 re-ran O-8's vendor-neutral validator green and closed its
row). Receipt persisted: `docs/features/1124-qdiv0-preset-package/external-verify.md`;
review run recorded as R1 + E16 in the unit doc's `## Log`; commit `7fe01f785`.
The two `Known` rows (never re-report them): (1) SPEC.md:276 cites
`scripts/derive-model-facts.ts` un-rooted so `runner verify` refuses
`cited-path-missing` — the file exists at
`packages/pi-qdiv0-agentic-workflow/scripts/derive-model-facts.ts`, the
validator anchors green; repairable with the PR's own docs commit (cite the
rooted path) — cosmetic, the PR does not block on it; (2) the pre-existing
bench-aot environment gap (absent gitignored compiled binary, reproduced at
base — not this change).
Checks (leg 5, all re-run green at head 7fe01f785 tree): qdiv0 72 pass ·
nan 139 · pi-core 429 · pi-agentic 1054 · release-workflows 38 · vendor-neutral
3 · seam suites 44 · normative-drift 24 · release 72 · scaffold-guide 9 ·
gate-producer-drift 13 · typescript-patterns 19 · `version-parity-gate
--content --base origin/main` PASS (spot check, matches E14) ·
`docs-generate --check` PASS · `lint-changeset 1124-qdiv0-preset-package.md`
ok · `restatement-sweep` 0 findings · typecheck clean across all six packages ·
`unit-doc validate` ok · ac-hash section-hash still equals the frontmatter
(`0071fa8b…`) · rendered count 14 re-verified against the 14-member tree.
Independent probes (fresh-context, writer-independent — the fresh-review
gate's substance): colon-grammar refuse matrix via `parseConfigFile` · seam
no-double-prefix synthetic run (`provider:profile` → chain `provider.profile`;
bare/dot/unknown pinned) · qdiv0 ladder closed-map + premium-ban +
no-counter-end probe · freeChain 4 all-free · unknown-selection → default ·
bare fold · donation NAME-only/shadow/fail-closed/idempotent · base-vs-head
matcher proof in scratch (removed). All clean.
Gaps: the delivery ladder — everything is committed locally, nothing is
pushed yet; the remote branch and the PR do not exist. For leg 6: push
`feat/1124-qdiv0-preset-package` to origin, open the PR against `main` with
`Closes #1124`, include the receipt pointer in the PR body, and note there
that the changeset trains all four touched packages (nan **major** — the
breaking `nan:*` rename, IR6; qdiv0 **minor** — first release; pi-core /
pi-agentic minor). Inside that same PR, the one-line docs repair: cite
`packages/pi-qdiv0-agentic-workflow/scripts/derive-model-facts.ts` with its
package root at SPEC.md:276 (clears the `runner verify` refusal; re-run it and
record exit 0 in the receipt). Then the PR per project policy: `audit-pr` /
release gate is the owner's — an agent never merges, never pushes to `main`,
and #1124 carries a native `blocked-by` on #1138 which the merge gate reads.
AC5 stays partial until #1138's pi-core consumer lands (D3) — record, do not
block. Optional: a fifth npm Trusted-Publisher record on npmjs.com before the
first `qdiv0-publish` run is an owner portal action (flagged in publish.yml).
Blockers: none for the push/PR leg. The PR creation itself needs `gh` forge
access from the leg-6 session (available in this environment historically).
Review attempt ledger: attempt 1 of 3 used — VERIFIED, so the review gate is
closed for this result; a material change to the reviewed diff (the PR's docs
repair line) needs neither a new full review nor a delta verdict by the relay
runner skill (one line, prose-only, in the unit's own carrier) — record the
repaired citation in the log and treat the gate as still closed unless the PR
diff grows beyond that line.
