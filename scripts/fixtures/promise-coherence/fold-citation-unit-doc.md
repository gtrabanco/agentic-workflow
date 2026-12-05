# fold-citation unit doc — fixture (#819 field data, F18, template)

> The fixture unit doc for a `· fold <commit>` citation recomputed as "this
> commit's diff contains the cited target's change". The template carries
> `@SHA_A@` / `@SHA_B@` / `@SHA_MISSING@` placeholders: the suite builds a
> two-commit scratch repository (a guard surface landed in the first commit,
> a docs-only persist edit in the second), substitutes the real shas, and
> runs the pass with the scratch as the repository root — so the commit-diff
> containment is provable at any head without citing objects outside that
> scratch's history. Field data (PR #805, cycle 2 F18): the fold lines cited
> the persist commit, a docs-only commit whose diff contains no repair, when
> the actual repair landed in the fold commit that followed it.

## Log

- **F1** — 2026-12-04 · the true citation: the repair landed in the surface the finding named · fold @SHA_A@ in `src/guard.md` — the commit's diff contains the target's change.
- **F2** — 2026-12-04 · the false citation: the row claims its repair landed, but the cited commit is the docs-only persist edit · fold @SHA_B@ in `src/guard.md` — a persist diff contains no guard change, and the claim refuses instead of passing on prose.
- **F3** — 2026-12-04 · the unrecomputable citation: the sha it names is in no history · fold @SHA_MISSING@ in `src/guard.md` — no diff can be read, so the claim fails closed with its reason, never a silent pass and never a zero-examination green.
- **F4** — 2026-12-04 · one fold line, two claims: the citation is true because the commit did touch the target · fold @SHA_A@ in `src/guard.md` — and the counted recital riding it is wrong: `grep -c "stale-form" docs/notes.md` = 1 where the note carries every stale marker the fixture wrote.
