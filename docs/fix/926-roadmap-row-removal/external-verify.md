# External verify — 2026-12-14

```text
EXTERNAL VERIFY — base: 72d17a928dedfe9511b586355373e514247fb18a · head: 59a3d77a2 (worktree tip, fix/926-roadmap-row-removal)
Blockers: 0
Advisories: 1 — docs/fix/940-pre-push-hook-tree-state/940-push-range-tree-state/SPEC.md:190,398: two surviving sentences assert "a row removal has no writer (issue #926)"; frozen dated prose of a settled unit's record (each cites the issue), not a routing surface — the record already owns it, no rewrite demanded by this verdict.
Known: 0
Sibling sweep: clean — the five routing surfaces the change names (skills/aw-apply/SKILL.md, skills/aw-review/SKILL.md, docs/workflow/LOCAL_MODE.md, prompts/aw-apply.md, prompts/aw-review.md) carry no surviving "no writer" prose; `rg 'row removal has no writer|no writer'` over all five returns nothing; crate README:65 and the writer-driver list carry the new ops.
Completeness: S1, S2, S3, S4 resolved — P1–P5 all carry (Implements: S#) with validators re-run green here; obligations O1–O5 all verified with reproducing validators.
Spot check: bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261214.1 ceremony roadmap row-upsert --status 'done oops [#977](https://x)' → bad-status refusal, exit 1, document byte-identical (sha before == sha after) — MATCH with E4's reported behavior.
Verdict: VERIFIED
```

Probes run this session (scratch copy in `mktemp -d`, removed after; no live-tree or shared-tree writes; no commits, pushes, branches or forge mutations):

- `unit-doc validate docs/fix/926-roadmap-row-removal/SPEC.md` (pinned 5.1.0-canary.20261214.1, full form `unit-doc 926-roadmap-row-removal validate …`) → `violations: []`, exit 0.
- `phase-lint docs/fix/926-roadmap-row-removal/SPEC.md` → `verdict PASS`, exit 0.
- `bun test packages/agentic-workflow/test/edit.test.mjs` → 53 pass / 0 fail; `node --test` → 53 pass / 0 fail. `runner.ceremony-p1p2.test.mjs` → 28 pass / 0 fail. `prompt-templates.test.mjs` → 13 pass / 0 fail. `scripts/roadmap-settle.test.mjs` → 14/14; `scripts/index-document.test.mjs` → 10/10.
- `ceremony roadmap row-remove --slug 926-roadmap-row-removal --expect <sha>` on the scratch copy → `removed: true`, exactly the keyed row spliced (git diff shows only the one `-` line), exit 0; absent row → refusal without a byte moving; `--expect deadbeef` → `stale-read` block, exit 2, byte-identical; duplicate-key row → both coincident `[#926]` rows removed in one call; `--slug 999999-notreal` → `unknown-slug`, exit 1; fix arm (`--slug 882-… --issue 882 --expect <sha>`) → fix row removed, exit 0.
- `row-upsert --status 'done · [#977](https://github.com/gtrabanco/agentic-workflow/pull/977)'` → `upserted: true`, exit 0; malformed `done oops [#977](https://x)` → `bad-status` pre-write, byte-identical; malformed with stale `--expect` → `bad-status` again (status guard first, no byte moved).
- `bun scripts/lint-changeset.mjs .changeset/roadmap-row-removal.md` → `ok`, exit 0; `rg -c 'row-remove' packages/agentic-workflow/README.md` → 1 (matches O4's claim).
- Live-tree `roadmap-settle` → 365 docs, `verdict: PASS`, `violations: 0`; `docs-generate --check` → `verdict: PASS`.
- Pin trait observed, not a blocker: the published canary pin's `roadmap` op catalog does not yet carry `row-remove` (answers `unknown-op`), so all mutation probes ran against the branch's own crate binary — the published surface picks the op up at the wire of this changeset; the branch's own tests (28 ceremony cases) cover the pin path.
