---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
---

refactor(layout): the distributable journal action moves to `actions/journal`

The repository's first distributable GitHub Action lived at `./journal/`,
addressed as `uses: gtrabanco/agentic-workflow/journal@<tag>`. Distributable
actions now have one home, `actions/<name>/` with an `actions/README.md`
stating the directory's contract, so the next action lands beside it instead
of claiming a new root directory. The action's address changes accordingly:
`uses: gtrabanco/agentic-workflow/actions/journal@<tag>`. No consumers are
known to pin the old path yet, so the URL moves without a compatibility shim.
The crate's headless writer (`journal headless`) is unchanged; only the
action's checkout path and its adapter's relative import moved with it.
