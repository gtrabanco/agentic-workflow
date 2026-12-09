---
"@gtrabanco/agentic-workflow": patch
---

fix(journal): a correction can name a fragment written under the shared `local` slug

`--supersedes` refused every fragment that carries the shared slug twice over — the flag demands an explicit `--session`, and then demands that session be a conversation, which `local` is not — while the writer happily accepted unflagged writes under that same slug. A stale shared entry therefore had no sanctioned door at all: it appended to `docs/LOGS.md` as current text forever, beside whatever corrected it (10 of 56 fragments on this repository when this was written).

A correction is still a conversation's act — the shared slug never corrects anything — but it may now name a shared entry, scoped to its own branch and kind so an unrelated unit's newer entry never blocks it. The aggregator drops a superseded shared fragment instead of keeping it unconditionally, and the carrier lint accepts the link instead of calling it a dangling bracket. `packages/agentic-workflow/test/journal.write.test.mjs` and `journal.test.mjs` pin the door, the chain order, the branch scoping and the aggregation outcome.
