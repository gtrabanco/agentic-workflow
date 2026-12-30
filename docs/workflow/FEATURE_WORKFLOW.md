# Feature workflow — the adaptive lane (end-to-end)

The lane replaces the old fixed pipeline (`design-feature` → `review-spec` →
`plan-feature` → `review-plan` → `execute-phase` → `review-change` →
`audit-pr`). Every unit is now **one `SPEC.md`** under
`docs/features/<NN>-<slug>/` containing a closed 14-section list, and the steps
a unit needs are decided by a triage pass against a catalog of closed steps
(research, design, plan, implement, tests, evidence, review, docs, release).

```
unit doc → triage → catalog steps (order depends on unit scope)
  → evidence → review → release
```

## The unit document

Every NEW unit (feature or fix) produces exactly one `SPEC.md` with these
mandatory sections:

1. **Objective** — what this unit delivers and why
2. **Why** — the problem or gap
3. **User outcome** — from the user's perspective
4. **Acceptance criteria** — numbered, scenario-induced list
5. **Non-goals** — what this unit is NOT
6. **Future cost** — standing obligations on future work
7. **Applicable tests** — triage-decided; `n/a` when no tests step
8. **Known pre-existing issues** — each marked `affects` / `does-not-affect`
9. **Tasks** — P1…Pn with stable IDs
10. **Evidence** — what was run, exit status, observed output, verified-by
11. **Progress log** — dated `YYYY-MM-DD HH:MM` entries per step
12. **Next** — the single next action
13. **References** — issues, roadmap rows, related material

Legacy multi-file units (separate PLAN/TASKS/ACCEPTANCE) remain as-is — new units
use the single-file format only.

**SPEC boundary.** SPEC.md carries intent and acceptance criteria;
implementation detail lives in the trimmable Tasks section, not the
specification. arXiv 2608.25202 measured 470,795 spec files across 73,030
repositories: implementation detail helps agents and accelerates spec decay,
and spec-code checks happen mostly at change completion, not continuously —
our push-gate docs-currency plus `audit-docs` drift checks are the
continuous-check answer. If the benefit is partly cognitive forcing, telemetry
#855 is the arbiter, not faith.

## Stage 0 — Triage

The triage step reads the unit's scope from the first-pass SPEC content and
returns a deterministic ordered list of steps the unit needs.

Invoke `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") unit-route --triage <NN>` (the symbolic form — the launcher and
the pin are the [runner contract](../../skills/runner-contract/references/RUNNER.md)'s) to get:
- **Steps** the unit needs (from the closed catalog)
- **Skipped** steps and why
- **Budget** tier (`strong` or `cheap`)

Example outputs:
- Docs-only change → `[docs, evidence]` — no tests, no code review, no plan
- Trivial fix (color change) → `[implement, evidence]` — no tests, no review
- Core-logic feature → full ordered list including `tests` and `review`

**Triage rules** (from `packages/agentic-workflow/src/runner/catalog.json`):

| Unit condition                     | Steps returned                                                        | Skipped reason(s)                               |
|------------------------------------|-----------------------------------------------------------------------|-------------------------------------------------|
| `type:docs`                        | `docs, evidence`                                                      | research, design, plan, implement, tests, review, release (docs/chore/unit) |
| `type:chore`                       | `implement, evidence`                                                 | research, design, plan, tests, review, docs, release (not code unit / chore) |
| `scope:trivial` (feature/fix/chore)| `implement, evidence`                                                 | research, design, plan, tests, review, docs, release (trivial scope) |
| `feature` + non-trivial + small/standard | `research, design, plan, implement, tests, evidence, review, docs` | release (small scope)                           |
| `fix` + non-trivial                | `plan, implement, tests, evidence, review, docs` (or `implement, tests, evidence, review, docs` if scope trivial) | research, design, release (not a feature) |
| `feature` + medium/large/xlarge    | all 9 steps (research → release)                                      | none                                            |

Execution order: research → design → plan → implement → tests → evidence →
review → docs → release. The catalog returns a filtered, ordered subset.

A new script and its sibling suite land red-first. The obligation and the
evidence shape are the guide's ([`AGENTS.md`](../../AGENTS.md) § Working rules)
and the mechanism is `execute-phase`'s
([`TEST_IMPACT.md`](../../skills/execute-phase/references/TEST_IMPACT.md)): this
page cites them, and adds nothing to either.

## Stage 1 — Catalog steps

Each step in the triage-decided order is a bounded phase:

| Step | What it does |
|---|---|
| **research** | Domain research for new features (non-trivial only) |
| **design** | Capability closure, expectation sweep (non-trivial features only) |
| **plan** | Architecture impact, phased plan (code units, non-trivial) |
| **implement** | Write the code/tests (every non-docs unit) |
| **tests** | Write and run tests (core-logic units) |
| **docs** | Documentation updates (docs units, non-trivial code units) |
| **evidence** | Verify each acceptance criterion with run evidence |
| **review** | Independent review pass (code units, non-trivial) |
| **release** | Release preparation (medium+ features) |

Each step runs as an atomic gate/commit. If a step's diff exceeds its budget
(defined per step in the catalog), the unit is expelled for re-triage.

### Diff-size guard

`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") diff-guard` measures `git diff --stat` at phase boundaries. If the
diff exceeds the phase budget, the unit is flagged for mandatory re-triage.

**Anti-gaming rule (code):** "NEVER shrink a diff by deleting comments, blank
lines, docs or tests."

## Stage 2 — Evidence

After all catalog steps complete, the unit gathers evidence for each acceptance
criterion: what was run, exit status/digest, observed output, and who verified.
Evidence is verified, not claimed — a reviewer re-runs it.

## Stage 3 — Review

The lane's review step runs only the reviews that apply to the unit. Findings
are classified (fix-now / replan-in-unit / decision-required / proposal /
ignore) and either folded into the current phase or surfaced for user triage.

## Stage 4 — Release

For medium+ features, the release step handles version bumps, changelog entries,
migration notes, and deprecation notices. For XS/small units, this step is
skipped by triage.

### The release pipeline (feature 40, issue #180)

Versioning is a **deterministic pipeline**, not per-PR hand bookkeeping:

1. **In the PR** — create the changeset intent file by running
   `bun scripts/changeset-create.ts` (it derives the affected packages and
   skills from the modified files, the semver from the branch's conventional
   commits, and the file name PR-first). One file per PR, as many entries as
   the change needs — the highest severity wins the train and each change
   lands in the changelog's right section at cut time. `scripts/lint-changeset.ts`
   lints intent files in CI; a valid intent file declaring a package
   satisfies the version-parity gate's content half in place of a manual
   package.json bump. The `skill-lint` helper lints the authoring rules and
   runs the skill content checks (`bun scripts/skill-lint.ts`) before committing.
2. **Skill edits** — no per-skill bookkeeping: the changeset IS the change
   record. Skills carry the unified train version, stamped by
   `scripts/release.mjs apply` at cut time (D-40-14).
3. **At release time** — launch **`publish.yml`** with `mode: cut`:
   `channel: stable` applies the train (all package.json versions + the exact
   local pins, CHANGELOG rows from the changeset bodies, the skills' stamped
   `version:` lines, lockfiles), lands ONE
   release commit through its own release pull request merged into `main` (the
   branch ruleset refuses a direct push by the bot; that route adds no approval
   requirement), tags `vX.Y.Z`, fast-forwards `stable`, opens the
   GitHub Release, and the push fires the publish jobs (schema → crate → pi)
   that publish npm (dist-tag `latest`). `channel: canary` instead publishes
   every package at the same canary version — a full train (owner decision
   2026-12-02, superseding feature 40's AC-08 package filter: the unified
   train forbids divergent dist-tags, so the changesets rule the bump while
   the cut covers the whole ecosystem): it installs the
   workspace, gates every package on its own test suite against the
   committed tree, stages the channel versions plus the pins pointing at a
   sibling cut in the same canary (`scripts/release.mjs publish-stage`),
   snapshots the staged tree for the tag (`scripts/canary-tag.ts`), publishes
   with lifecycle scripts off, restores the worktree, and records the cut as a
   git tag on that staged tree + a GitHub **pre-release** (never `latest` on
   either surface), so a skills install at the tag cites the crate it shipped
   with. The repo is untouched, the changesets are NOT consumed (only the
   stable train consumes them), and canaries are grouped by you. `mode: suggest`
   is the read-only preview (stable + canary suggestions + every changeset's
   semver annotation).
4. **Channels** — the channel set is CLOSED: `stable` (the train, npm
   dist-tag `latest`) + `canary` (never moves `latest`; deterministic
   `<base>-canary.<yyyymmdd>.<n>`). The old `latest` channel name is retired
   (`stable` replaced it) and the manual promotion channels (alpha/beta/rc)
   are gone. Skills install via git refs: `#main`
   (canary-equivalent), `#stable`, `#vX.Y.Z` (hard pin).
5. **Dependency closure and publish order (D-40-10)** — pi-agentic-workflow
   pins the runner crate and the schema exactly, so `apply` rewrites those
   pins to the train version (run `bun install` at the repository root
   before committing — apply reminds you; one workspace lock, and a member
   resolves its siblings from the folder, so the pins install before they are
   published), and the publish workflow runs in
   dependency order: schema → runner crate → pi → the nan companion, chained
   with `needs:` (`pi-publish` waits for both upstream publish jobs; the
   companion waits for its peer) so a pin never
   resolves to an unpublished version. A canary rebinds every local pin with
   the cut (the full train carries one version — an undeclared sibling keeps
   no old pin behind). Nothing publishes
   "alone": every train release moves the four packages together.
6. **Single entry point (D-40-13)** — one workflow, `publish.yml`, owns the
   whole pipeline: `mode: suggest` (read-only), `mode: cut` + `channel`
   (stable = train cut; canary = full-train prerelease cut),
   `version` input for the forced override, and the
   push-triggered publish jobs. `scripts/release.mjs` always runs in CI —
   no release step is done by hand.
7. **Force-version** — `bun scripts/release.mjs plan --version X.Y.Z`
   overrides the computation for marketing campaigns: on `stable` it forces the
   train version, on `canary` it forces the canary base
   (`<X.Y.Z>-canary.<date>.<n>` — the channel accepts `X.Y.Z` only and refuses
   anything else). The forced cut is marked in the release body:
   `Version forced by operator: X.Y.Z` on stable and
   `Canary base forced by operator: X.Y.Z` on canary (feature 40 AC-10),
   prepended by `gh` to GitHub's own generated notes. A cut
   consumes the changesets it applied, so the next cut carries only new
   intent.

**Rollback (AC-13):** a broken stable release is rolled back by
fast-forwarding the `stable` branch back to the last good commit
(`git push --force origin <good-sha>:refs/heads/stable`) — the next
`npx skills add gtrabanco/agentic-workflow#stable` resolves to the old
version. npm versions are immutable; republish a fixed version instead of
un-publishing.

## Diff-size guard bite example

If a phase produces a 200-line diff against a 50-line budget:
1. The guard detects the overflow at the phase boundary
2. The unit is expelled from the light path
3. Mandatory re-triage: `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") unit-route --triage <NN>`
4. The triage may route to a new set of steps or flag for `replan`

## Worked example

```
# New feature unit: docs/features/62-some-feature/SPEC.md (complete, 14 sections)
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") unit-route --triage 62
  → Steps: design, implement, tests, evidence, review
  → Skipped: research (not a new domain), plan (not code unit), docs (not docs unit), release (small scope)
  → Budget: strong

# Run catalog steps in order:
# design → implement → tests → evidence → review
# Each step: atomic gate + commit

# When complete:
# PR opens, roadmap row → done
```

## What was removed (feature 61 P8)

The old fixed pipeline is retired. These skills are no longer standalone commands:

- `design-feature` → absorbed into the `design` catalog step
- `plan-feature` / `plan-feature-scaffold` / `plan-feature-from-issue` → absorbed into the `plan` catalog step
- `plan-fix` → absorbed into the lane's fix mode
- `review-spec` / `review-plan` → absorbed into the lane's `review` catalog step
- `planning-preflight` / `replan-findings` → absorbed into triage and replan logic
- `implementation-discovery` / `evidence-grounding` → absorbed into the evidence step

The functionality survives as catalog steps within the lane. `unit-lane` is the
conductor; `execute-phase` remains the executor.

## Context hygiene

- End of a unit or phase → `/log-session`, then a NEW conversation.
- Hand-offs to review → always a fresh conversation.
- Compact only mid-phase when you hold unpersisted state you cannot afford to lose.