# Decisions — 816 doc-index-keyword-only

```text
decision-scope@1
choice | scope | what it decides
D1 | unit-only | the key's validation, name and semantics (mirrors excludes)
D3 | unit-only | existing vectors on keyword-only paths are not reaped
```

## D1 — Shape and semantics of `index.keyword_only` (unit-only, this unit refines #816's issue sketch)

The key mirrors `index.excludes` in shape and match semantics — what a valid value is (an array of corpus file-path prefixes, or `null`/absent), how it matches (the same prefix rule the manifest applies to `excludes`, `rel.startsWith(prefix)`), and what it replaces (an explicit array is the entire list; `[]` disables). The names name the disposition: `excludes` is full corpus removal (keyword too); `keyword_only` keeps the corpus and removes only the provider bill.

- Match semantics: the same prefix-match the manifest applies to `excludes` (`rel.startsWith(prefix)`).
- Validation refuses the same bad shapes with a message that names the key: `index.json index.keyword_only must be an array or null (got …)` / `…must be a string`.
- Explicit array replaces the entire default; `[]` disables (matches `excludes`' "explicit array replaces" contract).

## D2 — The shipped default carries `docs/LOGS.md` (owner decision 2026-12-04, #816)

The journal is every install's highest-churn corpus: log-session appends at every
session, so without the default the embed pass pays the provider for churn noise
on every sync (measured: 4,022/15,493 pending, 1,579 under `docs/LOGS.md`). The
owner asked for the degradation directly; shipped as the default, explicit key
overrides it. The shipped default may become mandatory — that is the charter's
own posture.

**Config-policy answers (the four AGENTS.md questions):**

- *What happens by default:* `docs/LOGS.md` chunks stay keyword-findable and never embed (S1).
- *Who overrides it and how:* an explicit `index.keyword_only` array (or `[]` to disable) in `.agentic-workflow/index.json`; the value is committed, like the file itself.
- *What is refused and how:* non-array, non-string elements — named usage error at load (AC1).
- *Where docs carry it:* the crate README's config table (same PR), and this document records the first row's rationale.

## D3 — No destructive migration of existing keyword-only vectors (unit-only)

A path that becomes keyword-only keeps whatever vectors its chunks already store:
they are consistent with the pinned model, cost nothing at query time, and the
predicate only governs *pending* chunks. `doc --rebuild` remains the documented
way to drop them (and re-embed everything except the keyword-only paths — the
rebuild's embed pass runs through the same predicate).

## D4 — The pending predicate lives in `embeddings.mjs` and both readers import it (unit-only, IR11)

The embed pass' pending scan and the store-stats pending count are one predicate
(the SQL fragment + its own parameter list), owned by `embeddings.mjs`; neither
the sync envelope nor auto-mode re-derives it in a second copy.

```text
path-protection-records@1
justification | .worktrees/feat-816-doc-index-keyword-only/packages/agentic-workflow/test/doc.store.test.mjs | P2 | 2026-12-04 | execute-phase | the unit's own test task: keyword-only config validation cases land here (red-first commit) and P7 re-runs the suite
justification | .worktrees/feat-816-doc-index-keyword-only/packages/agentic-workflow/test/doc.embeddings.test.mjs | P3 | 2026-12-04 | execute-phase | the unit's own test task: the embed-skip, pending-agreement and FTS-access cases land here (red-first commit)
```
