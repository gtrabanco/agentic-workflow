# fold-clean unit doc — fixture (#819 clean fold)

> The regression baseline for the fold-claim recompute: a fold whose claims
> are true and recomputable passes unchanged — no false positive on a clean
> fold. Every recital reproduces against the corpus the recital fixtures read,
> and the exit recital names a surface that is present at the head.

## Log

- **F1** — 2026-12-04 · folded the counted row whose declared count reproduces at the head — `grep -c "stale-form" scripts/fixtures/promise-coherence/fold-claims-corpus.md` = 4, the reader's count.
- **F2** — 2026-12-04 · folded the presence row — `test -f scripts/fixtures/promise-coherence/fold-claims-corpus.md` exits 0, the corpus the claims cite is present.
