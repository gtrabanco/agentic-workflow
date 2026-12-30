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

↳ triaged 2026-12-30 (owner request — receipts: this receipt + the correction batch's handoff; re-verified against HEAD `cb80bca26`):

- **T1 — partial-checkout launcher exec crash** (`git-identity-check.sh` checkout-local launcher branch):多元; reproducer re-run in scratch at HEAD — a checkout-local launcher that cannot load its graph (deps absent) still crashes with a node traceback, fail-closed exit 1. Criteria provenance: workflow-generic. VERDICT: fix-now (new, product-code bug of this unit's own fix; exceeds O8's frozen scope; smallest action: a graph-presence guard before exec-ing either checkout-local candidate). Route: next unit (upstream issue to file on owner consent) or one owner-consented inline batch.
- **T2 — index-sync.sh `.ts`-override crash under node** (the #1042 V4 class, recorded `docs/fix/1042-bun-150-migration-d9/SPEC.md` V4): re-read; no open issue owns it (forge search 2026-12-30 empty); the hook-robustness unit that record names was never filed. VERDICT: fix-now (known-and-recorded; postponed by its record; route: file the upstream hook-robustness unit).
- **T3 — checkout prerequisites** (bench-aot needs the gitignored `dist-compile/` binary — recorded `docs/fix/1042-…/SPEC.md`; site-doctor needs `apps/site/dist/`; schema `dist/` build): VERDICT: wontfix-as-issues (known, recorded in-tree; repo-tooling prereqs, not product bugs).
- **T4 — the `SKIP_LOCAL_GATE` annex paragraph living only in `docs/`**: re-verified — the template mirror never carried it (the 763 unit's Surfaces were `docs`-only; the paragraph names the workflow repo's own pre-push hook, a repo-internal mechanism a target project never installs). VERDICT: disputed-and-closed (project-domain divergence by design, IR7 — not a defect; reclassified from the 2026-12-29 Spanish list).
- **T5 — the AGENTS budgets re-pin gap** (missed at P4 under `/aw-local-apply`, caught by the crate `check-skill-context` suite at push, re-pinned `cb80bca26`): VERDICT: process gap of the local-minimal route, not a product bug; the class matches open issue #1161 family 4 (budgets calibration). No further unit owed.

Blockers carried from this receipt: still 0. T1 is the one open fix-now.
