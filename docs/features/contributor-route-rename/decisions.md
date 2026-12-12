# Decisions — contributor-route-rename (owner-directed rename unit, no issue)

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | packages/pi-agentic-workflow/test/prompt-templates.test.mjs | P1 | 2026-12-12 | execute-phase | The rename's red-first case lines (two new name pins in `EXPECTED`, the renameGaps counter-cases) land in the suite the 890 red commit created; the assertions are new name-pins, never relaxations of existing cases.
justification | scripts/contributor-route.test.mjs | P1 | 2026-12-12 | execute-phase | The token tables (OWNER_ONLY, REQUIRED_TOKENS, SCOPED_ROOTS, UNIT_FILES) must carry the renamed command strings or the guide pins go stale on rename day; the 910 branch-scoping keeps the case on its own unit's branch, so the edit is judged only here.
justification | packages/pi-agentic-workflow/test/alias-coverage.test.mjs | P1 | 2026-12-12 | execute-phase | The AC15 fixture's fixture filename and expected shipped-command strings carry the renamed names; the pin's set grows with the rename, never relaxes.
justification | packages/pi-agentic-workflow/test/runner-prose.test.mjs | P1 | 2026-12-12 | execute-phase | The scan's prompt template list names the renamed files; an additive rename in the file list, no assertion touched.
```
