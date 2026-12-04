---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
---

feat(816): per-path keyword-only embedding degradation for the doc index

New `index.json` key `index.keyword_only` (array of path prefixes, same match
and validation semantics as `index.excludes`): chunks under a keyword-only
prefix stay in the corpus — keyword/FTS search, the `doc query` filters and the
log-entry metadata keep answering from them — while the embed pass never sends
them to the provider. Every reported pending count is the billable one (one
shared `pendingWhere` predicate read by the sync envelope, `--status`' `/aw-index`
cap input and the embed pass' scan), so a store whose journal regains chunks at
every session reports `pending: 0` again and auto-mode keeps resolving `hybrid`.

Shipped default: `["docs/LOGS.md"]` — the session journal is every install's
highest-churn corpus (4,022/15,493 pending measured 2026-12-04, 1,579 of them
under `docs/LOGS.md`). An explicit array replaces the default entirely, `[]`
disables, and keyword-only paths keep whatever vectors an earlier pass stored
(no destructive migration; `--rebuild` drops them with everything else under the
same predicate).

Also records the agent retrieval-routing rule (embeddings for prose retrieval,
`rg` for exact strings and regex, LSP for symbols) in the crate README, the
self-documenting-cli retrieval page and the root guide's tool-choice rule.
