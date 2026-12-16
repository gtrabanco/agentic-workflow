# Changelog

Release notes for this package, newest first. Written by `scripts/release.mjs apply`
at cut time — the same step that writes the repository's companion row — never by hand.
The whole train's history, including the other packages, is in the repository's
[`CHANGELOG.md`](../../CHANGELOG.md).

## [5.0.3] - 2026-12-15

Unified train bump — no @gtrabanco/pi-nan-agentic-workflow-specific change declared

## [5.0.2] - 2026-12-12

Unified train bump — the #926 shared-merge fix lands in the crate this train carries; no @gtrabanco/pi-nan-agentic-workflow-specific change declared

## [5.0.1] - 2026-12-01

Unified train bump — no @gtrabanco/pi-nan-agentic-workflow-specific change declared

## [5.0.0] - 2026-12-01

feat(388)!: extract the NaN vendor coupling into the optional @gtrabanco/pi-nan-agentic-workflow companion · feat(514): guard git identity and signing before a commit or a push lands · feat(doc-index): a provider preset ships the embedding profile and the console materializes it (issue #541) · feat: model-aware phase batching policy (issue #632) · feat(pi): retire the picker filter reimplementation and adopt the 1.2→1.6 host surfaces · feat(nan-preset): derive the phase-batching capability record from the provider's exported model facts · feat(pi): resolve a preset's doc-index embedding profile by default, and expose the index as a tool · feat(config): read JSON5, resolve configs by stem, create `.json5` (issue #740) · feat(pi): re-pin the verified baseline to Pi 1.7.0 and declare the dialogs' blocked kind (issue #752)

## [4.10.1] - 2026-11-23

**Train alignment (D-40-14):** hotfix 01b0a976e published `@gtrabanco/agentic-workflow` alone at 4.10.1, leaving `@gtrabanco/pi-nan-agentic-workflow` at 4.10.0 — the one-train assertion in `packages/agentic-workflow-schema/test/unit-doc-contract.test.mjs` failed and `packages/pi-agentic-workflow`'s exact pin resolved the mis-versioned member from a stale registry tarball. This row restores the uniform 4.10.1 train; no content change — its own post-4.10.0 changes ride the pending changesets at the next cut.
