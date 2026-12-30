# external-verify — 1116-identity-guard-ordinary-commits

```text
EXTERNAL VERIFY — base: cc589a4325d59dd918f9cd70799334357bbf5452 · head: e7c25af3539d5093986e03d661f197be9cb1cf58
Blockers: 0
Advisories: 1 — template/.agentic-workflow/hooks/git-identity-check.sh:108-116 (checkout-local bin branch): in a partial/sparse checkout of a fork where packages/agentic-workflow/bin/agentic-workflow.ts is present but src/ and dist/bin are absent, the branch execs the .ts under node and the child crashes (ERR_MODULE_NOT_FOUND, node traceback, exit 1) instead of the shim's own refusal message — fail-closed but mis-shaped; proven in a mktemp scratch with the .ts copied and src/ removed (base never reaches this branch: same situation exits 1 with the shim message); the root family is #1042 SPEC V4 (the .ts bin under node), recorded there for index-sync.sh only
Known: 0 — no defect re-reported; #1042 V4 already owns the .ts-bin-under-node root family (docs/fix/1042-bun-150-migration-d9/SPEC.md V4 — advisory A1 is the new exposure in a different file, not an aggravation of a recorded defect)
Sibling sweep: clean — grep sweep over every removed/rewritten surface's old truth (base shim single-token `exec "$bin"`; annex "PATH or AGENTIC_WORKFLOW_BIN" comment; hooks README "one line in every shim except index-sync"; AGENTS "The shebangs stay"; 1042 SPEC "Deferred with measured evidence"): template/.agentic-workflow/hooks/README.md and both GIT_IDENTITY_HARDENING annexes name the new order; MIGRATION.md:168-177 is a dated 2026-11-17 record of unit 554 (historical prose, not a current-truth assertion); no surviving mention asserts an old truth
Completeness: S1,S2,S3,S4,S5,S6,S7,S8 — each resolves to a P1–P6 task with its validator re-run green here (identity-hook-install 11/11; hook-shims 23/23; git-identity shell 31/31; identity/parity/shim bun suites 95/95 + 19/19; pack-bin 2/2 incl. node 26.13 + bun 1.5.0 launcher runs; red-first PASS 0 findings with the cases-commit preceding the impl commit and observed red in a scratch extraction at 9dbfc786d — 4 of the 5 new resolution cases failing there; node/bun scratch launcher `git-identity-check --help` exit 0; unit-doc validate ok:true; docs-generate --check PASS; lint-changeset ok; version-parity --content PASS; guide-bytes ok; docs-language valid; unit-doc 1042 validate ok; local-gate 9-step PASS; red-first/order and src-diff-empty validators reproduced)
Spot check: bash template/.agentic-workflow/hooks/tests/test-git-identity-check.sh → 31 case(s), 0 failure(s) — matches the SPEC E8 receipt (“E8” — 31 case(s), 0 failure(s))
Verdict: VERIFIED
```

Read-only session: no commit, no push, no branch, no forge mutation; the only write is
this receipt. Probes of the change's own behavior (spaced-override tokenization
including a nonexistent first token, total-absence with bare env, package-runner
fallthrough with stub PATHs, the real e2e commit flow through the installed gate —
approved identity passes, wrong identity refuses, `<pin>` resolved at runtime from
the pi manifests first with checkout manifests after) ran in `mktemp -d` scratch
and were removed; the live tree and any shared worktree were never mutated.
