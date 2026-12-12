---
"@gtrabanco/pi-agentic-workflow": minor
---

feat(890): the minimal authoring mode ships as two prompt templates

The mode the owner already authored through — `/aw-local-apply` and
`/aw-local-review` — lived only in one host's prompt directory, so a fresh
clone, a contributor and a target project inherited nothing from it. Both now
ship with the package under `prompts/`, declared by `pi.prompts` and carried by
`files`, verbatim from their source: the apply template quotes the intent
verbatim, freezes the planning ledgers before the first line of code, validates
a new mechanic on a scratch copy first, keeps the live-tree guard, implements in
red-first slices, and hands the diff to the owner as the external verifier under
its correction bounds; the review template is read-only by mechanics — no
commit, no push, no branch, no forge mutation — and returns a blocker-versus-base
verdict, the sibling sweep, a spot check and a SHA-bound `EXTERNAL VERIFY`
receipt.

The package's README command pin grows the third documented command surface
(`alias-coverage` AC15 now compares the README against catalogue + code doors +
templates, with a counter-case proving an undocumented template still fails),
and `runner-prose`'s file list covers the new root, so a shipped prompt that
teaches a launcher is caught like any other package file.
