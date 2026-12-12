# 859-cli-extension-registry — obligations ledger

One row per normative behaviour, compatibility invariant, affected use case and
required failure state. Shape owned by
`skills/pre-execution-review/references/LEDGERS.md` §2; statuses start `planned`
and become `verified` (or an evidenced `n/a`) at execution and review.

```text
obligations@1
obligation-id | authority-source | affected-use-case-or-invariant | phase |
task | implementation-owner | validator | required-evidence | status
```

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| AC-1 | SPEC §Acceptance criteria 1 (S1, S3) | a demo extension answers through the standard envelope; a name-collision refusal is typed and shipped-first | implement | P2 | execute-phase | registry suite exits 0 (`bun test packages/agentic-workflow/test/*.test.mjs` — collision + envelope cases) | test names in the phase's Evidence row | verified |
| AC-2 | SPEC §Acceptance criteria 2 (S1) | absent consent = declared inert naming the consent file; malformed extension degrades declared once per session | implement | P2 | execute-phase | registry suite consent + malformed cases exit 0 | test names in Evidence | verified |
| AC-3 | SPEC §Acceptance criteria 3 (S2) | exports map pins public API at the train version; superseded deep paths deleted in the same change (IR6) | implement | P3 | execute-phase | exports/parity suite exits 0; `rg .gtrabanco/agentic-workflow/src` external-consumer sweep matches 0 | suite output in Evidence | verified |
| AC-4 | SPEC §Acceptance criteria 4 (S1) | an `outputSchema` extension answers as a deferred tool through #802's factory with no factory-side change | implement | P4 | execute-phase | factory-composition suite exits 0 | suite output in Evidence | verified |
| AC-5 | SPEC §Acceptance criteria 5 (S1, S3) | the registry contract has exactly one owner doc; new vocabularies join normative-surfaces exactly once | docs | P5 | execute-phase | `bun scripts/normative-drift.test.mjs` exits 0; claim-staleness green | gate output in Log | verified |
| AC-6 | SPEC §Acceptance criteria 6 (S3) | shipped-command receipts byte-identical with and without a loaded extension | tests | P6 | execute-phase | receipt byte-identity test exits 0 | test name in Evidence | verified |
| AC-7 | SPEC §Acceptance criteria 7 (S3) | one dispatch seam resolves shipped + future shipped + project extensions; derived enumerations generated (no second hand-listed copy) | implement | P1 | execute-phase | seam suite exits 0; `rg -n "\|"` sweep of the deleted bin literal matches 0 occurrences | suite output + sweep receipt in Evidence | verified |
| AC-8 | SPEC §Acceptance criteria 8 (S4) | descriptor carries an explicit contract version; unknown/too-new = typed refusal; TS resolves real declarations through exports, plain JS reads JSDoc | implement | P3 | execute-phase | unknown-version refusal test; scratch project `tsc --noEmit` exit 0 + `node -e "import(...)"` exit 0 against the pinned train | test names + scratch receipts in Evidence | verified |
| O-census | SPEC §Impact (parallel #858) | extensions resolve against the project root, never a checkout-local path — the single-repo-leak census holds with 858's resolver route | implement | P2 | execute-phase | census sweep named in the phase's validator | sweep output in Evidence | verified |
| O-batch | SPEC §Surfaces | the 858/859 lane pair is batch-scheduler-ordered before either implementation phase starts | plan | P1 | unit-lane | `runner batch-scheduler` names no parallel lane on the shared files | batch output in Log | n/a — 858 landed (ef4b44a8e) before this unit's implementation, so the pair's ordering question cannot recur; the run is in Log E37 |
