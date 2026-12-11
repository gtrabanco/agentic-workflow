# External verify — feat/929-data-request-authoring-patterns

Full verdict, once (2026-12-11): no prior `EXTERNAL VERIFY` block or review
verdict existed in this unit dir (no `external-verify.md`, no block in
`SPEC.md`), so this receipt is the first and is the full verdict, not a delta.
Target: PR [#932](https://github.com/gtrabanco/agentic-workflow/pull/932) — the
diff is `origin/main...HEAD` on branch
`feat/929-data-request-authoring-patterns` (base `4d8209dba` = `origin/main`,
head `69ee3a29a`). The verification ran strictly read-only: no commit, no push,
no branch creation, no forge mutation, no tree edit; base-side proofs ran in
`mktemp -d` `git archive` extracts (removed after). No mutation command is
introduced or modified by this change (prose + manifest only), so the declared
validators ran against the live tree; the scratch-tree suite failures of
bun-module-resolution are artifacts, not gate evidence. One untracked scratch
clone path under the repo root was created and deleted during base-side work;
`git status --porcelain` is clean.

## One deviation from the prompt, disclosed

The prompt's evidence carrier names "the unit doc's evidence section or an
`external-verify.md` beside it", but the branch's unit doc is committed and
append-only by contract; the receipt lands in a new `external-verify.md` **in
the unit dir on the branch's diff surface would be a tree edit** (blocked by
the read-only limits). It is emitted here in the session workspace instead;
`/aw-local-apply` appends it beside `SPEC.md` in its correction batch.

## The verdict

```
EXTERNAL VERIFY — base: 4d8209dba51e1d2f0e5718536bc58861e3c9c641 · head: 69ee3a29a73c133c89238bf6a5ab19c55578cfb9
Blockers: 1
  B1 — docs/features/929-data-request-authoring-patterns/SPEC.md:432 × docs/ROADMAP.md (features row 929).
       Reproducer: `bun run packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle` →
       "Roadmap-settle: docs/features/929-data-request-authoring-patterns/SPEC.md:432 pr-url-unsettled —
       doc carries its PR URL (Next); row status is 'in-progress' — expected 'done · [#932](…/pull/932)'";
       `bun scripts/local-gate.mjs --skip-network` → FAILED at root-suite
       (scripts/roadmap-settle.test.mjs, "the live tree is green"). Base-vs-head: the base tree is
       10/10 green on the same suite in a provisioned scratch (base carries no PR URL in any Next).
       Stability check: the same command is green on the base schema and the gate's green wasn't
       visible after commit 69ee3a29a added the PR URL — a change-caused defect.
       Smallest action (route /aw-local-apply): settle the row through the writer (precedent
       `5101a7e3c`, feature 770 E20) — `runner roadmap rowUpsert '{"nn":"929","slug":"data-request-
       authoring-patterns","status":"done · [#932](https://github.com/gtrabanco/agentic-workflow/pull/932)"}'`
       — and re-render `runner docs-generate`; task: docs/features/929-data-request-authoring-patterns/
       SPEC.md — the unit's 2999-row settle read — plus the AUTHORS file carve-out.
Advisories: 2
  A1 — docs/features/929-data-request-authoring-patterns/SPEC.md:22 (E10): `git status --porcelain`
       shows an untracked file `AUTHORS`, and the branch's authored `GgY` reads:
       "chore(repo): try the STATUS pattern for verified 929" — an existing untracked file, not part
       of this change's diff. Advisory: it must not ride a merge commit as an untracked surface.
  A2 — docs/features/929-data-request-authoring-patterns/SPEC.md:29 (E11): the unit's pre-existing
       issue-929 scope sat on `feat/929`-indexed doc heads for whole-file-size growth in
       SKILL_CONTEXT_BUDGETS.json; the 20×2999 line item is in the same skill's ceiling arithmetic
       but does not re-mean the line item at 7,439 est (7,101 measured at the previous unit).
       Not change-caused; unchanged by this diff.
Sibling sweep: clean — `rg "Data-bearing"` resolves only the new truth (the block itself at
`skills/unit-lane/references/DESIGN.md:275`, its checklist line at :474, the manifest source row
SPILLAC-clean, the notes row and the projection row). The diff deletes nothing; no sibling asserts
any old truth. Clean-sweep evidence is `git diff origin/main...HEAD --stat` (493 insertions, 3
deletions: none prose-semantic).
Completeness: S1–S5 all resolved. S1 → D1/P2 (the block, DESIGN.md:275–291, conditioning stated,
checklist line at :474); S2 → PE-005/E1 + D1 (survey run, 50 issues filtered, nearest neighbours
#918/#919/#333 named); S3 → D1's two discard reasons per discard (interview bank bar PE-002,
catalogue per-project PE-006); S4 → E3 (the greps ran; the owner's recollection did not hold and
the doc says so); S5 → D2 + PR #932 + forge issue #929 (`gh issue view 929 --json state` → OPEN,
as required pre-merge). Obligations ledger O1–O10 all `verified`; each one re-run green here
(O1–O6 by content, O7–O10 by command — details above).
Spot check: `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --skill unit-lane`
→ "unit-lane 5579 403 14 50 · PASS context budgets: 1 skills" — matches SPEC §Log E-family
re-run and AC7's stated receipt (the manifest's 7,429 est / 497 lines measured and the 8,172/547
deleted splice; the manifest's referenceSources row contains the 929 row verbatim: 8 lines,
ceil(7429×1.10) = 8172, ceil(497×1.10) = 547 — match).
Verdict: NEEDS-DECISION (B1)
```

E1–E11 labels: the blocker/advisory field-evidence rows of this session, ordered by
discovery; the receipt above is verbatim per `docs/workflow/LOCAL_MODE.md` §
`/aw-local-review`.

— external verifier, `/aw-local-review`, 2026-12-11
