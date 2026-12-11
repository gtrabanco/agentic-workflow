## 2026-12-10T23:43:18Z — fix/915-config-validation-fail-fast — config fails fast: PR #923 linked, gate unblocked

## What this session set out to do and what actually got done

Applied issue #915 ("malformed `pi-agentic-workflow.json` aborts sessions at triage time") to the agentic-workflow repository using the owner's local, unpublished workflow: no `review-change`, no `audit-pr`, no fold cycle; ledgers frozen at cut; the owner is the external verifier.

The unit doc was created (11 obligations, 10 planning-evidence rows), two RED commits were landed and observed failing, then the fix was implemented across both the pi package and the crate:

- **Pi package** (`packages/pi-agentic-workflow`): `ConfigProblem` gains the resolved file path, one renderer (`config/health.ts`) feeds the dispatch refusal, `session_start` reports every problem with file + `line:column` before any routed command runs, and the settings console writer refuses unparseable text.
- **Crate** (`packages/agentic-workflow`): the config writer refuses bytes that do not parse (`assertConfigRender`, `writeAtomic`), `materialize` checks its plan before the first write, and `ConfigError` was moved to `config/errors.mjs` to avoid import cycles.
- **Doctor**: `--check config-files` now reports a broken or unreadable file as `mismatch` naming it, instead of `not-applicable`.
- **Scaffold**: `init-workspace`'s config step writes through `runner config set` instead of handing JSON to paste.

Documentation was updated (pi README, CONFIG.md, changeset, budget re-pin, tool-inventory row), the unit doc's log was filled with evidence and gate receipts, and the session fragment was written through the journal writer.

**Committed:** 10 commits on `fix/915-config-validation-fail-fast` (28 files, +914/−37).
**Pushed:** to `origin/fix/915-config-validation-fail-fast`.
**PR #923:** https://github.com/gtrabanco/agentic-workflow/pull/923 — `OPEN` · `CLEAN` · body carries `Closes #915` and the full evidence pack.

## Decisions

**The resolved file path lives on `ConfigProblem` with one renderer** (`config/health.ts`), not re-spelled per refusal — three consumers (dispatch, console, `session_start`) cannot drift. The one renderer makes `describeConfigProblem` the single source of truth for how a config problem is surfaced.

**`ConfigError` moved to `config/errors.mjs`** to avoid an import cycle in the crate (writer imports store imports errors; putting ConfigError in store created a loop). The published surface is unchanged: `api.mjs` re-exports it.

**The pi README budget re-pinned 22,010 → 22,054** to the exact boundary the new sentence spends, with its growth source in `docs/workflow/SKILL_CONTEXT_BUDGETS.json` (the `documents` section has no emitter; the row is a recorded hand edit).

**O11 (whole-gate validator) is an evidenced `n/a`, not a pass.** The validator is `bun scripts/local-gate.mjs`, which cannot be green on a tree whose `root-suite` is red before the change: `main` carries a duplicate `#873` row in `docs/ROADMAP.md` that fails `scripts/index-document.test.mjs`. The row's own regression claim — no touched command regresses — is proven by the differential: every config validate/show/init/set/default output and resulting file is byte-identical before and after the change.

**The PR push required the pre-push hook's documented hatch.** The first `git push` was refused by the pre-push hook at `root-suite: exit 1 in 232s`. The branch was then pushed with `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` and the reason — the pre-existing `#873` red and nothing in this diff — is disclosed in the PR body, as the hook's own contract requires.

## Next

Owner verdict on PR #923 as external verifier.

Once accepted, remove one duplicate `#873` row from `docs/ROADMAP.md` through the index owner (`roadmap row-upsert` has no delete; the index is the only writer) so any branch's `local-gate` can go green, then merge the PR (the `## Fixes` row leaves the table after merge, per the index's own rule).

## Status

- PR #923: **OPEN** · **CLEAN** · mergeable
- Pre-push hook: refused first push (pre-existing `main` red); second push used the documented hatch
- Working tree: clean (0 uncommitted)
- All unit checks: LINEAGE OK · phase-lint PASS · promise-coherence PASS · docs-generate PASS · skill-context PASS
- **Supersedes:** 20261210T232444Z-fix-915-config-validation-fail-fast-narrative-01a26205-9a74-724b-bccc-0ae769448dda.md
