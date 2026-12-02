---
type: fix
scope: small
roadmap_summary: Two failed cuts of 2026-12-01 — no step re-plans after the train is applied, an empty canary is a no-op, and GitHub generates the release body on both channels
---

# fix/784-publish-cut-robustness

> Fix specification — one single unit document. Fix unit (no Product half): its
> authority is reproduction, root cause, regression scope, and the affected use
> case.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
```

## Issue

#784 — tracked issue in the project's forge. The PR must close it via
`Closes #784` in the body.

Ground (owner-requested, 2026-12-02): two publish runs failed and both failures
were a step re-deriving state the run had already resolved.

- **Run [46745895533](https://github.com/gtrabanco/agentic-workflow/actions/runs/46745895533)** —
  `mode: cut`, `channel: stable`. The job applied the train, committed it and
  merged its release PR (#782, `ade43d0dd`, versions at 5.0.1), then died in
  `Generate release notes`:

  ```
  error: the canary base 5.0.0 is already the stable tag v5.0.0 — nothing left to promote; add changesets or pass --version
  ```

  `release-notes` re-resolves the plan against the tree at that moment; `apply`
  had already consumed the changesets, so the plan fell back to the canary base
  and refused. No `v5.0.1` tag, no `stable` fast-forward, no GitHub Release, no
  `mode: publish` dispatch.

- **Run [46754848784](https://github.com/gtrabanco/agentic-workflow/actions/runs/46754848784)** —
  `mode: cut`, `channel: canary`. No pending changesets (the stable cut consumed
  them), so `publish-plan` printed zero rows. The availability wait was gated on
  `hashFiles('publish-plan.tsv') != ''` — an existing but EMPTY file has a hash —
  and `scripts/npm-availability-wait.mjs` treated an empty plan as a usage error:

  ```
  npm-availability-wait: no package@version to wait for
  Process completed with exit code 2
  ```

## Branch

`fix/publish-cut-robustness`, cut from `origin/main` (`ade43d0dd`).

## Depends on

None.

## Root cause

Two shapes of the same mistake: a component that re-derives state instead of
consuming the value the pipeline already resolved.

1. **The release body re-planned the train.** `release-notes` was a planner
   wearing a renderer's name: it called `resolveReleasePlan` again to learn the
   version it was about to describe. `apply` consumes the changesets, so the
   second resolution is not a repeat of the first — it is a different question
   against a different tree. On 2026-12-01 the answer was 5.0.0 for a run that
   had just released 5.0.1.
2. **An empty plan was read as malformed input.** `hashFiles()` answers "the
   file exists", not "the file has rows"; the script's zero-package branch
   conflated "no argument at all" with "a plan that declares nothing". A canary
   with no pending changeset is a legitimate cut, and the record step already
   tested the plan for content (`-s`) — the wait step was the outlier.

## Scope

### In scope

1. **Stable cut names the version the commit step recorded.** `release.mjs
   release-notes` is removed; the `cut` job opens its release with `gh release
   create "v$VERSION" --generate-notes`, reading the `$VERSION` the commit step
   exported. No step after `apply` resolves the plan.
2. **GitHub generates the release body on both channels.** The `cut-prerelease`
   job asks for the same generated notes instead of rendering a backlog.
3. **The changeset intent still reaches a reader.** The `cut` job copies
   `.changeset/*.md` into `$RUNNER_TEMP/release-pr-body.md` before `apply`
   consumes them, and creates its release PR with `--body-file`. The applied
   summaries remain in `CHANGELOG.md` and each declared package's changelog.
4. **An empty canary plan is a no-op.** `npm-availability-wait.mjs` exits 0 with
   a stderr note when a plan it read declares no package, and still exits 2 for
   an unreadable plan or a bare invocation. The workflow drops the
   `hashFiles()` gate.
5. **The removal is total** (IR6): the renderer, its exported helpers, its
   `release-notes` mode, its tests, and the workflow steps that ran it are gone
   in this change; the surviving tests pin the new contract.
6. **Docs currency**: `docs/workflow/PACKAGES.md` owns the release-body rule and
   the changeset-format bullet's notes clause.

### Out of scope

- Publishing anything. No npm command and no workflow dispatch runs from this
  unit; the branch is verified by the root gate only.
- Back-filling the `v5.0.0` release body or the `canary` dist-tag of the three
  packages published by hand — owner-run repairs, not code.

## Regression scope

- `scripts/release.mjs`: plan/apply/publish-plan/publish-stage unchanged in
  behaviour; only the notes mode and its helpers are removed, and the printed
  release command changes shape.
- `scripts/npm-availability-wait.mjs`: an empty plan changes from exit 2 to
  exit 0; every other verdict (available, timeout WARNING, FATAL, usage) is
  unchanged.
- `.github/workflows/publish.yml`: `suggest`, the four `*-publish` jobs and
  every gate in `cut`/`cut-prerelease` keep their steps and their order.

## Non-goals

Widening the gate, changing the channel set, changing the version arithmetic, or
replacing `gh release create` with a release-drafter style flow.

## Risk tier

- **Tier** — `standard` · **Task Size** — Understood + Contained risk +
  Resumable-from-diff
- **Named high-risk item** — none — not a high-tier unit

## Future

none

## Future cost

A release body is now GitHub's, so a note that the generated list cannot express
(a manual timeline rewrite, a hand-published package) is corrected in the GitHub
release UI, never in the repository. Recorded here so a later unit does not
re-add a renderer to "fix" it.

## Applicable tests

- `scripts/release.test.mjs` — the printed command asks GitHub for the notes; a
  third-party body never reaches a command line; the removed mode is refused.
- `scripts/release-workflows.test.mjs` — the two run reproducers, the
  capture-before-apply ordering, and the both-channels `--generate-notes` rule.
- `scripts/npm-availability-wait.test.mjs` — an empty plan is a no-op (run
  46754848784).

## Known pre-existing issues

- **`journal-carrier-check` refuses two fragments** — `20261201T195334Z-main-narrative-…`
  and `…195339Z-…` on `main` are not newline-terminated, so
  `agentic-workflow journal aggregate --check` exits 2 and the crate's
  `journal.surfaces.test.mjs` S15 fails with it. Tracked as issue #783, with a
  branch of its own — `does-not-affect` this unit (no file here touches the
  carrier).
- **`doc.query` / `doc.hybrid` degradation drift** — the two crate suites expect
  `unavailable-embeddings-not-configured` where the tree now answers
  `unavailable-embeddings-not-indexed` (both are published
  `DOC_DEGRADATIONS` values). Reproduces unchanged on `origin/main` with a clean
  `XDG_DATA_HOME` — `does-not-affect` this unit (no doc or embedding surface is
  touched here), and no issue is filed yet.
- **The 5.0.1 train left two copied versions behind** — `AGENTS.md`'s
  `rendered-facts@1` row still named `bunx @gtrabanco/agentic-workflow@5.0.0`
  while the packages carried 5.0.1, and `scripts/workflow-doctor.test.mjs`
  hardcoded `5.0.0` for the crate version it derives from the manifest. Both went
  red without any behaviour changing. `does-not-affect` this unit's behaviour,
  but it is the same failure class (a version that traveled and a second copy
  that did not), so it is repaired here: the literal is re-pinned and the suite
  derives the value.

## Tasks

- P1 — Pin the two run reproducers and the new body contract in the three
  sibling suites, observed red (validator: `bun test scripts/release.test.mjs`
  exits non-zero before the implementation) (Implements: S1, S2, S4, S5)
  - Relevant files: scripts/release.test.mjs, scripts/release-workflows.test.mjs, scripts/npm-availability-wait.test.mjs
- P2 — Make an empty plan a no-op and keep every other verdict (validator:
  `bun test scripts/npm-availability-wait.test.mjs` exits 0) (Implements: S4)
  - Relevant files: scripts/npm-availability-wait.mjs
- P3 — Remove the renderer and its mode from the script; the printed release
  command becomes `--generate-notes` (validator:
  `bun test scripts/release.test.mjs` exits 0) (Implements: S1, S5)
  - Relevant files: scripts/release.mjs
- P4 — Rewire the workflow: capture the changesets into the release PR, drop the
  notes step, generate both bodies, drop the `hashFiles()` gate (validator:
  `bun test scripts/release-workflows.test.mjs` exits 0) (Implements: S1, S2, S3, S4)
  - Relevant files: .github/workflows/publish.yml
- P5 — Docs currency and the changeset linter's justification (validator:
  `bun scripts/check-skill-context.mjs --documents` exits 0) (Implements: S6)
  - Relevant files: docs/workflow/PACKAGES.md, scripts/lint-changeset.mjs
- P6 — Root gate green up to the two pre-existing reds recorded above
  (validator: `bun scripts/local-gate.mjs --no-bail`) (Implements: S1, S2, S3, S4, S5, S6)

## Log

- **L1** — 2026-12-02, the owner's request, verbatim:
  ```
  El CI de publicación falla, tanto al publicar ramas estables como canary. Necesito que hagas debug y necesitamos un approach distinto para el lanzamiento de versiones para evitar que falle pero sin perder las comprobaciones.
  Necesito también que elimines la parte de template para las notas de la versión, quiero cambiar y que use las notas generadas por GitHub.
  ```
- **E1** — 2026-12-02, `bun test scripts/release-workflows.test.mjs` · exit 1 · 6 assertions red against the unmodified workflow (the two run reproducers included).
- **E2** — 2026-12-02, `bun test scripts/release.test.mjs` · exit 1 · 2 assertions red (generated notes, removed mode); `bun test scripts/npm-availability-wait.test.mjs` · exit 1 · the empty-plan case.
- **P1** — 2026-12-02, the red commit · `304fc2e7a`.
- **P2** — 2026-12-02, empty plan is a no-op; the other verdicts unchanged · observed `exit 0` on an empty and a blank plan, `exit 2` on a bare invocation and an unreadable plan.
- **P3** — 2026-12-02, renderer and `release-notes` mode removed; the printed command asks GitHub for the notes.
- **P4** — 2026-12-02, workflow rewired: changesets captured into the release PR before `apply`, both releases `--generate-notes`, the `hashFiles()` gate dropped.
- **E3** — 2026-12-02, `bash -n` over every `run:` script of `publish.yml` · 22 scripts parse · the YAML parses and keeps its 7 jobs.
- **E4** — 2026-12-02, `bun scripts/run-root-suite.mjs --jobs 4` · exit 0 · every root suite green.
- **E5** — 2026-12-02, `bun scripts/local-gate.mjs --no-bail` · red on `journal-carrier-check` (#783) and the three crate doc/journal cases recorded above; every other step green.
- **D1** — 2026-12-02, owner: GitHub generates the release body on both channels, and no step re-plans after the train is applied.

## Next

Open the PR against `main`; no dispatch of `publish.yml` runs from this unit.

## References

- Runs 46745895533, 46754848784; issue #784.
- `docs/workflow/PACKAGES.md` — the release-body rule and the changeset format.
- Related history: #375 (the renderer this unit removes), #679 (staged-tree tag),
  #710 (skill stamps), #723 (projection rebind).

## Triaged steps

`n/a — owner-requested fix unit, single lane; the tasks above are the step list.`
