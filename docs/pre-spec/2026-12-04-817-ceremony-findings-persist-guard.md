# pre-spec 817 — route review-change's persist appends through `runner ceremony findings append`

```text
pre-spec@1
id: 2026-12-04-817-ceremony-findings-persist-guard
request: "--from-issue #817 (unit-lane), dispatching forge issue 817: `ceremony findings still block — review-change's persist step hand-writes ledger rows, bypassing the workflow-cannot-block guard`"
shape: fix
elicitor: glm5.3-flash
implementer: glm5.3-flash
same-family: solo-owner authoring session on one host runtime — the lane wrote the checklist and every later step on this same host family, recorded here rather than silently accepted
questions: none — the issue names the failure class (#698 S3), the field data (PR #805 commits), the guard machine's exact refusal path, and a prioritized fix direction; the one discretionary item (adding a corpus-level gate) is explicitly marked "optionally" by the issue itself, so it records as deferred rather than earning a pre-spec question
```

## Checklist

| field | value | provenance | receipt |
|---|---|---|---|
| reproducer | Persist step as written: `skills/review-change/references/PERSIST_AND_DECIDE.md` step 11 says "append a row (create the file with the header row when missing)" with no `runner ceremony findings` citation — so a `workflow`-class or off-vocabulary row lands in the carrier hand-written; the machine path refuses it at once (`runner ceremony findings append --class workflow --impact blocking` → `workflow-cannot-block`; `--class product,nonexistent` → `unknown-vocabulary`). Field data: PR #805 unit `801-delta-corpus-pins` persisted ceremony rows `fix-now · blocking` across two cycles (commits `1edc5fcc9`, `117ab6172`) | repository | `skills/review-change/references/PERSIST_AND_DECIDE.md` step 11, `packages/agentic-workflow/src/runner/ceremony/findings.mjs` (`requireWorkflowIsReportOnly`, `requireVocabulary`), issue #817 body §Field data |
| expected-behaviour | Every fix-now persist append routes through `runner ceremony findings append --slug <unit>` (read first for dedupe, then append → spliced table + machine-validated vocabulary and the `workflow-cannot-block` carve-out enforced at the only write); step 11 states at the write point the owning-stage vocabulary (`product/plan/source/environment/runtime/workflow` — including `workflow`) and the `workflow · report-only` carve-out whose authority chain already lives in `CLASSIFY.md` and `fold-findings` S8; the legacy side file stays read-only for the writer exactly as the CLI already refuses it; blocking verdict behaviour for source/plan findings unchanged | request | issue #817 body §Fix direction, first two bullets |
| blast-radius | enumerated from the tree: `skills/review-change/references/PERSIST_AND_DECIDE.md` (step 11's write point — the bypass), `skills/review-implementation/references/CLASSIFY.md` (cited authority, unchanged — the write point cites it instead of restating it, `IR11`), `skills/fold-findings/SKILL.md` S8 (unchanged), `packages/agentic-workflow/src/runner/ceremony/findings.mjs` (unchanged — the machine already exists and is correct); no script gains a second grammar; skill-context budgets re-checked (the persist reference is budgeted) | repository | `rg -n "append a row" skills/review-change/references/PERSIST_AND_DECIDE.md` |
| lane-collision | the batch planner ran (exit 0, head 07a80234ed86): #817 reports `surface-conflict` only at lane granularity — the `docs` lane is occupied by the open PR #805 / `feat/799-declared-delta-corpus-pins`; at file level 799's branch touches only `skills/execute-phase/SKILL.md` + `skills/unit-lane/references/RELAY.md`, while this unit touches `skills/review-change/**` (+ no ceremony script edits): zero file overlap, the lane is free for its own branch | repository | `rg -n '817' docs/ROADMAP.md`, `git worktree list` |
| non-goals | no change to the CLI or its refusal codes (they are the authority, not the repair); no new corpus-level gate or scanner in this unit — the issue names it "optionally", so it records as a `## Future` row for the owner, not silent scope growth; no change to the blocking verdict formula or `fold-findings` semantics; no backward-compat surface per `IR6` (the legacy side file prose stays exactly as read-only as the machine says) | request | issue #817 body §Fix direction, third bullet ("Optionally") |
| reversibility | yes — the change is prose-only in one reference file (citation + write-point vocabulary) plus the accompanying unit docs; reverting its own diff restores today's routing byte-for-byte | repository | `rg -c 'ceremony findings' skills/review-change/references/PERSIST_AND_DECIDE.md` |

## The scheduler verdict

Batch plan (2026-12-04, exit 0, head 07a80234ed86): #817's `surface-conflict` is lane-granular (`docs` lane, occupied by the open PR #805 / `feat/799`); file-level overlap with the in-flight 799 branch is zero (`processed above`), so the lane proceeds on its own branch without a serialization wait that file reality does not require.
