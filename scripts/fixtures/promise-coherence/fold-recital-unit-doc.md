# fold-recital unit doc — fixture (#819 field data, F17)

> The fixture unit doc for a fold line whose recital does not reproduce.
> Field data (PR #805, cycle 2 F17): the fold commit broadcast that a recited
> run "whose output matches" had landed, while the row it named was untouched
> and the recited validator still returned 4 where the recital said 0. The
> first F line carries the same defect against a corpus that is committed and
> byte-stable: the recital declares 0, the reader returns 4. The second line's
> recital reproduces at the head — one failing claim and one passing claim
> over the same corpus. A suite-runner recital rides the third line: this pass
> never executes a suite, so a recital naming one stays a disclosed skip,
> refused by name.

## Log

- **F1** — 2026-12-04 · folded one row: the reviewed head sits 4 matches past the recital's declaration — `grep -c "stale-form" scripts/fixtures/promise-coherence/fold-claims-corpus.md` = 0, the recital never re-derived after the write.
- **F2** — 2026-12-04 · folded the sibling row whose declared count reproduces — `grep -c "declared-event" scripts/fixtures/promise-coherence/fold-claims-corpus.md` = 2, the reader's count, compared against the tree it names.
- **F3** — 2026-12-04 · folded a row whose recital names the suite itself — `bun test scripts/fixtures/promise-coherence/fold-claims-corpus.test.mjs` exits 0, and the pass refuses the suite by name rather than executing a second gate for it.
