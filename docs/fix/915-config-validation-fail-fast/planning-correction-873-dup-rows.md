# planning-correction-873-dup-rows.md — external-verify correction batch (2026-12-10)

One correction batch on the EXTERNAL VERIFY (2026-12-10) follow-up (a): the
duplicate `#873` rows in `docs/ROADMAP.md`'s `## Fixes` table red
`scripts/index-document.test.mjs` at every branch head, blocking root-suite
locally and on the forge. The dup is a merge artifact: `c58121749` (merge of
`ff747a68a` into the 910 line) re-inserted a row `ff747a68a` had already
settled, leaving two identical rows — readers keep the last (`Roadmap.mjs`,
issue #514 D10), so the collapsed state is the one-row table.

## Obligations (correction rows)

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| C1 | external-verify.md 2026-12-10, follow-up (a) | `docs/ROADMAP.md` carries exactly one `## Fixes` row keyed `#873`; `scripts/index-document.test.mjs` answers 10 pass / 0 fail at this branch's head | P1 | P1 | execute-phase | `bun test scripts/index-document.test.mjs` exits 0 | E1: `bun test scripts/index-document.test.mjs` → 10 pass / 0 fail | verified |
| C2 | IR6-adjacent prose rule (no stale sibling) | no other doc or prose asserts two `#873` rows exist or that the table is otherwise fine | P1 | P1 | execute-phase | `rg -n 'nan-fleet-billing-recut' docs/ROADMAP.md` matches 1 line | E2: `rg -n "nan-fleet-billing-recut" docs/ROADMAP.md` → 1 line | verified |
| C3 | correction-bounds (§9) | nothing outside `docs/ROADMAP.md` changed: the batch touches only the duplicated row line | P1 | P1 | execute-phase | `git show --stat HEAD` lists one file, `_1_ file changed` with 1 deletion | E3: commit `dbe220e54` — `1 file changed, 1 deletion(-)` | verified |

## Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|----|----------------|-------|--------|-----------|---------------------------------|
| CE-001 | repository | the dup was born in merge `c58121749` (parents: 1 row each; result: 2 rows), re-inserting what `ff747a68a` had settled | `git show c58121749 -- docs/ROADMAP.md`; per-revision `rg -c '^\| \[#873\]'` counts (ff747a68a: 1, c58121749: 2) | current | C1 |
| CE-002 | repository | the duplicate-NN collapse behaviour already exists and is pinned for `rowUpsert` (edit.test.mjs O18 corpus); this correction is data repair, not a mechanism change | `packages/agentic-workflow/test/edit.test.mjs:202-244` | current | C1 |
| CE-003 | repository | precedent: sibling fix/885 removed the identical trailing dup row by hand in its own correction batch (`efe56e3a8`) | `git show efe56e3a8 --stat` | current | C1 |
