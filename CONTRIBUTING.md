# Contributing

> This repository ships agent skills and a documentation scaffold. Changes arrive
> as pull requests against `main`. This page says what you need to know before
> your first one, and — more usefully — what you can land **without** waiting for
> the owner.

The rules themselves have one owner each: the guide
([`AGENTS.md`](AGENTS.md)) for how work is done here, the inviolable laws for
what no session may do, and the linked pages for the mechanics. This page is the
on-ramp; it cites them rather than restating them.

## What you can land without me

| Kind of change | How it lands |
|---|---|
| A documentation fix — a wrong path, a stale sentence, a broken link | A PR. No issue needed if the diff is the argument. |
| A wording or formatting repair in a shipped guide or reference | A PR, with the reason in one line: what was wrong, what is right. |
| A small fix with an evidenced defect — a reproducer, the failing check, the repair | Open an issue first, then a PR. The issue is where the triage that decides the route happens; the reproducer is what makes the fix reviewable. |
| A test that pins a behaviour nobody pinned | A PR. It needs the justification line and the obligation tag the tests reference requires. |

Every one of those goes through the same gates as an owner's change. There is no
"contributor mode": the gate is the gate.

## What always lands with me

These are not review preferences — they are the authority boundary, and an agent
in this repository may not cross it on its own initiative either:

| Surface | Why it is owner-only |
|---|---|
| **Merging** a pull request | The merge is the owner's decision; `audit-pr` reports `MERGE-READY`, it never merges. |
| Removing the `human-revision-needed` label | Law `IR5`: the label means a plan is waiting for a human, an agent may apply it and must then stop, and only a human removes it. |
| Rewriting published history — force-push, amend-then-push, ref delete and re-push | Law `IR2`: an agent never rewrites published history; the owner does, and the PR records why the hashes moved. |
| Pushing to `main` | Every change arrives through a PR. The one exception is an owner-applied inline batch, which is the owner's own act — never an agent's. |

The laws, their owners and how each is enforced are the guide's
[`## Inviolable rules`](AGENTS.md#inviolable-rules) block. Read it before your
first PR; it is short, and each row names the machine that checks it.

## Set up a checkout

Two dependencies, both already assumed by every script here:

```sh
bun --version      # bun first: scripts and suites run bun-first
node --version     # the documented fallback; every script also runs under node
```

Install the workspace and confirm the toolchain the project expects — it checks
every tool the workflow needs and names the ones it cannot find, so a failure
here is a setup problem, not a test failure:

```sh
bun install --frozen-lockfile
runner setup-env --check
```

`runner` is the project's one invocation route — it is resolved for you inside
an authoring pi session (the tool mapping, `RUNNER.md` §runner-mapping@1; not
a shell executable). From a checkout that has not installed the released
package, the same entry point is
`bun packages/agentic-workflow/bin/agentic-workflow.ts <subcommand>`; from a
plain shell outside an agent session the same check is
`bunx -y @gtrabanco/agentic-workflow@latest setup-env --check`. The contract is
owned by
[`skills/runner-contract/references/RUNNER.md`](skills/runner-contract/references/RUNNER.md).

Then run the gate once, before you change anything, so you know what green looks
like on your machine:

```sh
bun scripts/local-gate.ts
```

### Work in a worktree, never on `main`

```
git worktree add .worktrees/<flat-name> -b <type>/<slug>
```

- Worktrees live under `.worktrees/` at the repository root, one flat leaf: the
  branch name with `/` replaced by `-`.
- They **never** live under `.git/worktrees/`. That is git's private
  administration namespace and `git worktree prune` deletes entries there
  recursively — with the working tree and its uncommitted work inside it
  (law `IR8`).

The branch naming table, the ordered steps and the failure modes are owned by
[`docs/workflow/WORKTREES.md`](docs/workflow/WORKTREES.md).

## Pick your route

Two ways to make a change here, and the choice is about who verifies it:

1. **The minimal mode** — for a one-file fix, a prose repair, an evidenced small
   change: `/aw-apply` applies it directly with the planning ledgers
   frozen first and the tests red before the code, and `/aw-review` returns
   the external verdict. Both commands ship with the pi package; the contract is
   [`docs/workflow/LOCAL_MODE.md`](docs/workflow/LOCAL_MODE.md).
2. **The lane** — for anything that needs a spec, phases, cross-cutting wiring or
   a scaffold write: `/draft` plans and stops, `/flow` drives it. The entries are
   owned by [`docs/workflow/LIFECYCLE.md`](docs/workflow/LIFECYCLE.md).

A contributing session is welcome to either. What neither route permits is
letting the workflow review its own diff: the reviewer must not be the writer.

### The two commands inside this repository

`/aw-apply` and `/aw-review` are **repo-internal skills**, not distributed
surfaces: `npx skills add` / `bunx skills add` never install them (both
frontmatters carry `metadata.internal: true`), and the pi package's
`prompts/aw-apply.md` / `aw-review.md` are the portable projection for other
repositories, not the copy this repository runs. Inside a clone of this
repository the two skills load through the committed project settings:
`.pi/settings.json` names the two canonical files (`../skills/aw-apply/SKILL.md`,
`../skills/aw-review/SKILL.md`, resolved relative to `.pi/`), so a fresh clone
exposes `/aw-apply` and `/aw-review` to the agent session with no install step —
the only contract is the one under `skills/`. If your host does not read the
committed settings, invoking by reference works identically: read
[`skills/aw-apply/SKILL.md`](skills/aw-apply/SKILL.md) or
[`skills/aw-review/SKILL.md`](skills/aw-review/SKILL.md) and follow it.

## Write the change

- **Conventional Commits.** `feat(skills): …`, `fix(scripts): …`,
  `docs(workflow): …`. The scope names the surface, not the author's mood.
- **English only**, permanently, in every committed artifact — no translated
  sibling (law `IR9`). Reply in whatever language you like; the tree stays
  English.
- **Tests first.** A new script, or a new case line in an existing suite, lands in
  its own commit before the code it judges — red first, observed (law `IR4`). A
  failing test is repaired by changing the code it judges, never by weakening,
  deleting or skipping the assertion (law `IR3`).
- **A suite declares what it protects.** The obligation tag at its head names the
  surface and the obligation kinds; the justification line on a new case names the
  independent obligation it covers. Owner:
  [`skills/unit-lane/references/TESTS.md`](skills/unit-lane/references/TESTS.md).
- **Documentation ships with the change.** The README describing a surface you
  changed is updated, and its superseded prose deleted, in the same PR.
- **One unit of work, one PR.** Never stack them; never work on `main`.

## Open the pull request

- Target `main`. Body: what changed, why, and `Closes #<issue>` when an issue
  tracks it.
- The PR template asks for the verification you actually ran — paste the commands
  and their observed results, not a claim that they passed.
- A red gate is never excused by an unrecorded issue. If a check fails for a
  reason already present on `main`, say so and name it.
- Do not push again to fix a review comment on a merged PR; open a follow-up.

## What review asks

The review pack composes the applicable axes — code, security, performance,
tests, docs, and the project-specific passes the criteria catalogue declares.
What "done" means per surface, including the acceptance criteria a review reads
and the evidence it expects, is
[`docs/workflow/VERIFICATION_CRITERIA.md`](docs/workflow/VERIFICATION_CRITERIA.md).
A finding is classified before it is acted on: `fix-now` work is repaired, a
plan-level finding routes back to the plan, and a product decision routes to the
owner. The classification ladder is owned by
[`skills/review-implementation/references/CLASSIFY.md`](skills/review-implementation/references/CLASSIFY.md).

## When you are stuck

Open an issue. `/triage-issue` verifies the claim against the current code and
answers one of a closed set of routes, so a well-written issue with a reproducer
is a complete contribution on its own. If a behaviour surprises you in a way the
docs do not explain, that is a documentation defect: say where you looked and
what you expected.

## Questions of scope

If your change grows past what the issue says — a second surface, a new command,
a configuration key — stop and say so on the issue. Widening a PR past its
declared scope is how a review turns into a negotiation; the project would rather
split it into two units than merge one with a footnote.
