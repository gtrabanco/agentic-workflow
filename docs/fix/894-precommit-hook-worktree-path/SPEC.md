---
type: fix
scope: small
roadmap_summary: Issue [#894](https://github.com/gtrabanco/agentic-workflow/issues/894) (S): the pre-commit identity gate resolves the project store from git's common directory, so a linked worktree — where `.agentic-workflow/hooks/` does not exist — commits *through* the guard instead of dying on a missing file and falling back to `--no-verify`; one hook body, three carriers parity-pinned, and the guard's absence still refuses the commit.
ac-hash: 776d1e004ddd90c861ff9a3626c5ab9b4f52dc14301fd20e6e3aec25c9acb302
---

# fix/894-precommit-hook-worktree-path

> One-line: the pre-commit identity gate was anchored at the *worktree* root, and
> the store it execs lives only in the main checkout — so every worktree commit
> died before the gate ran and sessions committed with `--no-verify`. The gate now
> derives the store from git's common directory (the worktree root stays a
> fallback), refuses by name when neither holds the shim, and the body is pinned
> across its three carriers by a suite that installs it in a real linked worktree.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"2026-12-09"},"reasoning_effort":"high"}
```

```text
retention-declaration@1
path | disposition
TASKS.md | trimmable · legacy carrier
PLAN.md | trimmable
progress.md | trimmable · legacy carrier
ACCEPTANCE.md | trimmable · legacy carrier
testing.md | trimmable
CHECKLIST.md | trimmable
BRIEF.md | trimmable
pr-body.md | trimmable
external-verify.md | trimmable
review-findings.md | trimmable
planning-findings.md | trimmable
SPEC.md | kept
decisions.md | kept
known-issues.md | kept
planning-obligations.md | kept
planning-evidence.md | kept
architecture-notes.md | kept
sources.md | kept
research.md | kept
```

## Issue

`#894` — tracked issue in the project's forge. The PR closes it via
`Closes #894`. Applied through the owner's local inline workflow: the planning
ledgers are frozen in this document at cut, no `review-change`/`audit-pr`/fold
cycle runs on this change, and the only machinery this unit runs is the
repository's deterministic gate (owner instruction, `## Log` L1).

## Specs

The requester's words, verbatim: S1 is the owner's instruction, S2–S6 are the
issue's own sections in its order. The issue's "Evidence" and "Severity" prose
are the failure evidence for these asks, not additional requirements.

**S1 — apply the tracked issue to this repository.**
> Apply to this repository: issue #894

**S2 — the hook dies before the gate runs in a worktree.**
> The installed `pre-commit` hook resolves the repository root with `git rev-parse --show-toplevel` and then execs the identity guard from it:
>
> ```sh
> root="$(git rev-parse --show-toplevel)" || exit 1
> exec bash "$root/.agentic-workflow/hooks/git-identity-check.sh"
> ```
>
> In a worktree checkout `--show-toplevel` is the **worktree** root, and `.agentic-workflow/hooks/` ships only in the main checkout — so every `git commit` inside a worktree dies with `No such file or directory` **before the gate runs**. Every worktree session therefore commits with `--no-verify`: the pre-commit subset never executes there, and the push-range identity check (issue #763) is the only guard left standing.

**S3 — the reproducer.**
> 1. `git worktree add .worktrees/<any>` — or take any existing worktree of this repo.
> 2. `ls .agentic-workflow/hooks/` inside it → `No such file or directory` (the main checkout has the directory).
> 3. `git commit -m "test"` without `--no-verify` → the hook exits on the missing script; the identity guard never runs.

**S4 — the surfaces this fix names.**
> - `.git/hooks/pre-commit` (installed additively by `init-workspace` upgrade mode)
> - `.agentic-workflow/hooks/git-identity-check.sh` (main checkout only)
> - `scripts/local-gate.mjs` `--install-hook` (the sibling writer)

**S5 — ordering: the hook-path fix lands before #813, not behind it.**
> - #813 — the off/observe/enforce commit gate lives in the same machinery; a hook-path fix should land before it, not wait behind a low-priority feature.

**S6 — severity: a whole class of checkouts runs without its pre-commit gate.**
> medium (functional but degraded — a whole class of checkouts runs without its pre-commit gate; mitigated at push time)

```text
spec-requirement@1
kind | shape | what it orders
requirement | **S<n>[a-z]? — <title>.** | one requirement; the id is what a task links and a finding cites
quote | > <the requester's words, verbatim> | the requirement's own text, unedited apart from a marked elision
correction | **S<n><letter> — <title>.** | an appended amendment to requirement S<n>; never an edit of it
```

## Acceptance criteria

Frozen at the cut; the `ac-hash:` frontmatter line is this section's SHA-256.
One criterion per requirement, each naming the check that proves it.

1. **(S2, S3) A linked worktree commits *through* the guard, never over it.**
   `bun test scripts/identity-hook-install.test.mjs` exits 0 with the case
   `a linked worktree commit is judged by the guard, not killed by a missing file`:
   in a fixture whose store exists only in the main checkout, a worktree commit
   with a leaked identity is refused with the guard's own identity verdict, and
   the same commit with the approved identity succeeds.
2. **(S2) The store is derived from git's common directory.**
   The same suite's case `the documented body resolves the store from git's
   common directory` reads the body out of its owner and asserts it asks
   `rev-parse --git-common-dir` and nowhere roots the store at
   `--show-toplevel` alone; the body's three carriers are asserted byte-equal,
   so no carrier can drift back to the root-relative form.
3. **(S3) The documented reproducer is the corpus, and it is red on the base.**
   Case 1's fixture *is* the issue's three steps: store in the main checkout
   only, a linked worktree, `git commit` without `--no-verify`. Reverted against
   the pre-fix body it fails with `No such file or directory`; against this
   change it fails only when the identity is wrong.
4. **(S4) A missing guard still refuses the commit, by name.**
   The suite's case `a checkout with no guard refuses the commit and names the
   missing path` asserts a non-zero exit whose stderr names
   `.agentic-workflow/hooks/git-identity-check.sh`, so the fix never turns a
   broken install into a silent pass.
5. **(S4, S5) The sibling writer's own resolution is unchanged and green.**
   `bun test scripts/local-gate.test.mjs` exits 0 — `--install-hook` still finds
   the hooks directory with `git rev-parse --git-path hooks` in a worktree, so
   the pre-push half keeps the behaviour it shipped with.
6. **(S1, S6) This checkout's installed hook is the fixed body, live.**
   `rg -c 'rev-parse --git-common-dir' "$(git rev-parse --git-path hooks)/pre-commit"`
   matches 1 and a `git commit` in this worktree runs the guard (the unit's own
   commits are the receipt; the body was verified in scratch first).

## Impact

What the fix touches beyond its own lines:

- **The installed hook body.** Three carriers hold it — `docs/workflow/GIT_IDENTITY_HARDENING.md`
  (owner), its scaffold mirror `template/docs/workflow/GIT_IDENTITY_HARDENING.md`,
  and the store README `template/.agentic-workflow/hooks/README.md`. All three
  stop teaching the root-relative form.
- **`scripts/local-gate.mjs --install-hook`.** Unchanged: it already resolves
  the hooks directory through `git rev-parse --git-path hooks` (`hooksDir()`).
  The suite pins that it stays so; no edit is needed and none is made.
- **The guard shim** (`template/.agentic-workflow/hooks/git-identity-check.sh`)
  is unchanged: it resolves the CLI, not a root. The fix is the *finder*, not the
  shim.
- **This checkout's live hook** (`.git/hooks/pre-commit`, gitignored, not a
  tracked surface) is rewritten to the fixed body after the body is verified in
  scratch — the reason the issue exists is the local gate, not only the docs.
- **Mentions that stop being true:** none; no doc claims the hook is
  worktree-safe today.

## Surfaces

- docs
- scripts
- template

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `.git/hooks/pre-commit` (installed by consent) | the fixed body, installed in this checkout after the scratch verification | `docs/fix/894-precommit-hook-worktree-path/SPEC.md` `## Log` `E4` |
| `docs/workflow/GIT_IDENTITY_HARDENING.md` §Install the pre-commit hook | the canonical body, plus the "where the hooks live" line a linked worktree answers | in the same change |
| `template/docs/workflow/GIT_IDENTITY_HARDENING.md` | the same body, parity-pinned against its owner | in the same change |
| `template/.agentic-workflow/hooks/README.md` | cites the annex instead of carrying a second copy of the body | in the same change |
| `scripts/local-gate.mjs --install-hook` | `n/a` — already worktree-safe (`hooksDir()` uses `--git-path hooks`), pinned by its own suite | `n/a` |

## Non-functional requirements

The charter declares no `Standing requirements` slot; the project's standing
requirements are the guide's `## Verification` block. This unit answers them:

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| error states | the hook with no guard, no readable `git`, or no approved identity | refuse by name, never a silent pass (`O4`) |
| observability | a refused commit | the guard's own stderr verdict, unchanged |
| security-by-default | the identity gate in every checkout class | the gate now runs in linked worktrees instead of being bypassed (`O1`) |
| a11y, i18n-and-copy | n/a | `n/a` — a shell hook and its prose annex, no user-facing surface |

## Retirements

Strictly additive in tracked code (one suite, one doc body, one README pointer).
The one surface it **retires** is the root-relative install form itself: the
`root="$(git rev-parse --show-toplevel)"` + `exec bash "$root/.agentic-workflow/hooks/git-identity-check.sh"`
body, and the relative `.agentic-workflow/hooks/git-identity-check.sh || exit 1`
chain line. Their consumer count after the change (the unit's own doc excluded,
because it quotes the retired form to name it):

```sh
rg -c 'exec bash "\$root/\.agentic-workflow/hooks' docs template skills -g '!docs/fix/894-*'
rg -c 'git-identity-check\.sh \|\| exit 1' docs template skills -g '!docs/fix/894-*'
```

Both answer no match — 0 files, `rg` exit 1. No other surface names them; the
replacement is the common-dir body (`O1`, `O2`).

## Non-goals

- Not a new `runner` subcommand or a hook installer: installation stays the
  documented `cat > "$(git rev-parse --git-path hooks)/…"` flow, and the sibling
  writer keeps its unchanged pre-push contract.
- Not a change to the guard's decision (`src/guard/git-identity.mjs`), its
  profile resolution, or the shim's CLI resolution.
- Not #813 (the off/observe/enforce commit gate): S5 only orders this fix
  *before* it.
- Not a store-per-worktree design: the store stays a main-checkout artifact.

## Risk tier

- **Tier** — `standard` · **Task Size** — `understood: yes · contained_risk: contained · resumable_from_diff: yes`
- **Named high-risk item** — `none — not a high-tier unit`

The change is a shell hook, a documentation annex and one suite; it runs no
mutating path outside a fixture, and the verdict above is
`runner ceremony tier classify`'s own (`## Log` `E1`).

## Future

none

## Future cost

- A future installer command must compose this body instead of writing a fourth
  copy: the suite pins three carriers byte-equal, so a new writer joins the
  parity set or is refused by `scripts/identity-hook-install.test.mjs`. Binds
  whoever adds the writer.

## Applicable tests

`bun test scripts/identity-hook-install.test.mjs` (new — the Red-first corpus:
the issue's reproducer, the body's resolution, the carriers' parity, and the
fail-closed refusal), plus the preserved suites:
`bun test scripts/local-gate.test.mjs`, `bun test scripts/identity-hook-parity.test.mjs`,
`bun test packages/agentic-workflow/test/git-identity.hook.test.mjs`.

## Known pre-existing issues

- **The tracked scripts under `scripts/` have no writer for the pre-commit
  hook** — `scripts/local-gate.mjs --install-hook` writes only `pre-push`.
  Does not affect this unit: it repairs the body and pins it; it does not add a
  writer (declared in `## Non-goals`).
- **`.agentic-workflow/` is gitignored in this repository** (`/*`), so a fresh
  worktree has no store at all. Affects this unit — it is the failure — and the
  fix resolves it by reading the main checkout's store through the common
  directory rather than by tracking the store.
- **The scaffold ships its store as committed files** (no store `.gitignore` in
  `template/`), so a target project has the guard in every worktree. Does not
  affect the fix; the fallback order (main first, then the worktree root) keeps
  both layouts correct.
- **`scripts/corpus-delta-check.test.mjs` is red on this base** — the case
  `check: the real tree passes at HEAD and its carrier is the declared one`
  sweeps the carrier's range (64 commits; the carrier's base `39ac3095` is 59
  commits behind `origin/main`) and times out at its own 30 s bound. Reproduced
  on the untouched base commit `3370b7650` in a throwaway worktree: same case,
  same 30 s timeout, 30 pass / 1 fail (`## Log` `E8`). Affects the gate's
  `root-suite` verdict, not this unit's code; recorded, never excused.
  **Owner decision 2026-12-09 (`decisions.md` `D7`): this row is the carrier the
  owner chose over amending O8.** The bound's repair belongs to its own unit —
  issue [#882](https://github.com/gtrabanco/agentic-workflow/issues/882)
  (`fix-now`, open) — so O8 stays `planned` until that unit lands and the literal
  validator is green, and the frozen cell is never reworded to the differential.
- **`scripts/setup-env.test.mjs` is red on this host** — the `.engram/`
  protection and the serena `--doctor` cases each exceed their 5 s bound on a
  real subprocess run at the repository root. Reproduced on the untouched base
  commit `3370b7650` (`## Log` `E8`). Affects the gate's `root-suite` verdict;
  recorded, never excused.
- **Two suites are load-flaky under the 4-worker pool** —
  `scripts/pre-execution-sensor.test.mjs` (`RS13: a plan receipt whose Product
  lineage moved…`) and `scripts/roadmap-settle.test.mjs` (`the live tree is
  green…`) hit their 10 s per-test clock in the pooled run and pass standalone
  on this branch (25 pass / 31.6 s; 10 pass / 6.0 s) and on the base commit
  (`## Log` `E9`). No relation to this change: neither suite reads the hook body,
  the annex or the store README.

## Tasks

P1…P4, dependency-topological, smallest within a ready set.

- [x] P1 — Cut the unit doc and both planning ledgers embedded, and register the
  `## Fixes` row state (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 894-precommit-hook-worktree-path validate` exits 0)
  (Implements: S1, S2, S3, S4, S5, S6)
  - Relevant files: docs/fix/894-precommit-hook-worktree-path/SPEC.md, docs/ROADMAP.md
- [x] P2 — RED: land the suite alone and observe it fail on the base body
  (validator: `bun test scripts/identity-hook-install.test.mjs` exits 1 with the
  worktree case failing on the missing-file error the issue reports)
  (Implements: S2, S3)
  - Relevant files: scripts/identity-hook-install.test.mjs
- [x] P3 — The canonical body and its three carriers, the README reduced to a
  pointer, and this checkout's live hook rewritten after the scratch run
  (validator: `bun test scripts/identity-hook-install.test.mjs` exits 0)
  (Implements: S2, S3, S4, S6)
  - Relevant files: docs/workflow/GIT_IDENTITY_HARDENING.md, template/docs/workflow/GIT_IDENTITY_HARDENING.md, template/.agentic-workflow/hooks/README.md, .git/hooks/pre-commit
- [x] P4 — Verification: the declared suites, the sibling writers' suites and the
  full gate in the foreground
  (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S4, S5, S6)
  - Relevant files: scripts/

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

### Planning evidence

Column order and vocabularies are owned by
`skills/pre-execution-review/references/LEDGERS.md` §1; this is the S carrier,
so the embedded table below **is** the ledger.

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | known (measured this session) | in a linked worktree `git rev-parse --git-common-dir` answers the main checkout's absolute `.git`, while in the main checkout it answers the relative `.git` — so the main root is `dirname(dirname(common))` only after the relative form is anchored at `--show-toplevel` | probe in this worktree: `git rev-parse --git-common-dir` → `/home/agent/projects/agentic-workflow/.git`; main checkout → `.git`; `git --version` → 2.47.3; measured 2026-12-09 | current | O1, O2 |
| PE-002 | known (read this session) | the store is gitignored in this repository (`.agentic-workflow/.gitignore` starts with `/*`), so a linked worktree has no `.agentic-workflow/` at all — `ls .agentic-workflow/hooks` in this worktree answers `No such file or directory` | `.agentic-workflow/.gitignore:14`; `ls` in this worktree 2026-12-09 | current | S2, S3, O1 |
| PE-003 | known (read this session) | the scaffold ships the store as committed files (`template/.agentic-workflow/` carries no `.gitignore`), so a target project has the shim in every worktree; the fix must stay correct for both layouts, which is why the worktree root is the second candidate, never the only one | `ls -a template/.agentic-workflow/` → no `.gitignore`; `git ls-files template/.agentic-workflow/hooks` → shipped; read 2026-12-09 | current | O1, O2 |
| PE-004 | known (read this session) | the guard reads the profile from the checkout root (`git rev-parse --show-toplevel`), and `.pi/agentic-workflow.jsonc` is tracked — so once the hook finds the store, the worktree commit is judged against the same approved identity | `packages/agentic-workflow/src/guard/git-identity.mjs:458`; `git ls-files .pi` → `agentic-workflow.jsonc`, `pi-agentic-workflow.jsonc`; read 2026-12-09 | current | O1, O3 |
| PE-005 | known (read this session) | the sibling writer already resolves the hooks directory with `git rev-parse --git-path hooks` (`hooksDir()`), which is worktree-safe and returns the main checkout's directory from a linked worktree | `scripts/local-gate.mjs:1120-1128`; probe: `git rev-parse --git-path hooks` in this worktree → `/home/agent/projects/agentic-workflow/.git/hooks`; measured 2026-12-09 | current | S4, O5 |
| PE-006 | known (read this session) | the hook bodies are documented in exactly three carriers, and only the annex carries the full body today; the store README duplicates a shortened form of the same chain line | `rg -l 'hooks/pre-commit' docs template skills` → `docs/workflow/GIT_IDENTITY_HARDENING.md`, `template/docs/workflow/GIT_IDENTITY_HARDENING.md`, `template/.agentic-workflow/hooks/README.md`; read 2026-12-09 | current | S4, O2 |
| PE-007 | known (measured this session) | the installed hook of this checkout execs `$root/.agentic-workflow/hooks/git-identity-check.sh` with `root` from `--show-toplevel`, and the store is absent here, so a `git commit` in this worktree dies before the guard — the reproducer, reproduced | `.git/hooks/pre-commit` (main checkout, gitignored); `ls .agentic-workflow/hooks` in this worktree → absent; measured 2026-12-09 | current | S2, S3, O1, O3 |
| PE-008 | known (read this session) | the shim forwards to the CLI and is fail-closed on an absent CLI, so the fix must not weaken it; the only new failure state it introduces is "no guard anywhere", which refuses with the path named | `template/.agentic-workflow/hooks/git-identity-check.sh:1-40`; `template/.agentic-workflow/hooks/README.md` §Degradation; read 2026-12-09 | current | O4 |

### Obligations

One row per normative behaviour, invariant, use case and required failure state.
Every row is `planned` at the cut and flips only on a foreground validator run
whose receipt lands where `required-evidence` says.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S2 · S3 · PE-001 · PE-002 · PE-007 | **The frozen failure (issue #894's reproducer):** a commit in a linked worktree, whose store exists only in the main checkout, runs the identity guard — a leaked identity is refused with the guard's verdict, an approved one commits | P3 | P3 | direct application (this session) | `bun test scripts/identity-hook-install.test.mjs` exits 0 with the case `a linked worktree commit is judged by the guard, not killed by a missing file` | the `E` line naming the case and its exit | verified |
| O2 | S2 · PE-001 · PE-003 · PE-006 | The hook body resolves the store from git's common directory (worktree root as the second candidate) and never roots it at `--show-toplevel` alone; the owner body and its scaffold mirror are byte-equal | P3 | P3 | direct application (this session) | `bun test scripts/identity-hook-install.test.mjs` exits 0 with the cases `the documented body resolves the store from git's common directory` and `every carrier holds the same body` | the `E` line naming both cases | verified |
| O3 | S3 | The issue's three steps are the corpus: `git worktree add`, the store absent inside it, `git commit` without `--no-verify` — and the outcome is a judged commit, not a dead hook | P3 | P3 | direct application (this session) | the same suite exits 0 with the reproducer case, and against the reverted body it fails with `No such file or directory` | the `E` line with both runs (red on the base body, green on the fix) | verified |
| O4 | S4 · PE-008 | A checkout with no guard at all refuses the commit and names the missing path — the fix never converts a broken install into a silent pass | P3 | P3 | direct application (this session) | `bun test scripts/identity-hook-install.test.mjs` exits 0 with the case `a checkout with no guard refuses the commit and names the missing path` | the `E` line naming the case | verified |
| O5 | S4 · S5 · PE-005 | No regression in the sibling writer: `--install-hook` still finds the hooks directory through `git rev-parse --git-path hooks` and still writes an executable `pre-push` | P4 | P4 | direct application (this session) | `bun test scripts/local-gate.test.mjs` exits 0 with the cases `--install-hook writes an executable pre-push that runs the offline subset` and `--install-hook is idempotent` | the `E` line with the suite exit and both case names | verified |
| O6 | S4 · PE-004 · PE-006 | The existing guard carriers keep their behaviour: the shim and the engineering half of the guard are untouched, and their suites stay green | P4 | P4 | direct application (this session) | `bun test scripts/identity-hook-parity.test.mjs` exits 0 AND `bun test packages/agentic-workflow/test/git-identity.hook.test.mjs` exits 0 | the `E` line with both exits | verified |
| O7 | S1 · S6 | This checkout's installed hook carries the fixed body, so the unit's own commits run the gate in the worktree | P3 | P3 | direct application (this session) | `rg -c 'rev-parse --git-common-dir' "$(git rev-parse --git-path hooks)/pre-commit"` matches 1 | the `E` line with the count and the scratch run that preceded the install | verified |
| O8 | S1 · S4 | No regression of the whole gate: the repository's deterministic gate is green in the foreground with the new suite in it | P4 | P4 | direct application (this session) | `bun scripts/local-gate.mjs` exits 0 | the `G` line with the gate verdict | planned |

**O8 is deferred by the owner (2026-12-09, `decisions.md` `D7`).** Its validator's
red is issue [#882](https://github.com/gtrabanco/agentic-workflow/issues/882)'s
corpus-delta bound, tracked under `## Known pre-existing issues`; the owner chose
to wait for that unit rather than amend the frozen cell, so the row stays
`planned` and this unit does not claim a green full gate. It flips `verified`
the day `bun scripts/local-gate.mjs` exits 0, with that `G` line as its receipt.

## Triaged steps

> Pasted from `runner unit-route --triage 894-precommit-hook-worktree-path` after
> this document existed; the machine's block is authoritative and the lane never
> re-derives it.

```text
TRIAGE — 894-precommit-hook-worktree-path (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/894-precommit-hook-worktree-path
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/894-precommit-hook-worktree-path/ (charter → docs/fix/894-precommit-hook-worktree-path/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 894-precommit-hook-worktree-path P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/894-precommit-hook-worktree-path/status.md then dispatch_relay(packet: ".agentic-workflow/relays/894-precommit-hook-worktree-path", leg: "1") as the final action · legs: 5 = 4 phases + 1 coherence review
```

The relay seam is answered by the owner's own instruction (`## Log` `L1`): this
change is applied inline, no packet is created, and no leg dispatches.

## Findings

No OPEN row: this change is applied inline under the owner's local workflow
(owner instruction, `## Log` L1), so no `review-change`/`audit-pr` cycle runs on
it. The 2026-12-09 external verify's four blockers live in `external-verify.md`:
B2–B4 were fixed by the owner-ordered correction batch (`## Log` L2, E10), and
B1 stays open as obligation O8 pending the owner's decision (`decisions.md` D5).

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-09, the owner's instruction and the tracked issue, verbatim:
  ```
  Apply to this repository: issue #894
  ```
  The issue text is quoted in full under `## Specs` (S2–S6).

- **E1** — 2026-12-09, `bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony tier classify --base HEAD` · exit 0 · `tier: standard`, `reason_kind: executable-content` (2 escalating paths), `task_size: understood / contained / resumable`.
- **E2** — 2026-12-09, RED · `bun test scripts/identity-hook-install.test.mjs` · exit 1 · 1 pass / 4 fail; the worktree case's stderr is the issue's own failure: `.git/hooks/pre-commit: line 3: .agentic-workflow/hooks/git-identity-check.sh: No such file or directory`.
- **E3** — 2026-12-09, GREEN · `bun test scripts/identity-hook-install.test.mjs` · exit 0 · 5 pass; `node --test scripts/identity-hook-install.test.mjs` · exit 0 · 5 pass (both runtimes: the suite is not runtime-bound).
- **E4** — 2026-12-09, the preserved suites · `bun test scripts/local-gate.test.mjs` exit 0 (70 pass) · `bun test scripts/identity-hook-parity.test.mjs` exit 0 (15 pass) · `bun test packages/agentic-workflow/test/git-identity.hook.test.mjs` exit 0 (27 pass) · `git diff --stat scripts/local-gate.mjs` empty (the sibling writer is untouched).
- **E5** — 2026-12-09, the retired forms · `rg -c 'exec bash "\$root/\.agentic-workflow/hooks' docs template skills -g '!docs/fix/894-*'` → no match (0 files) · `rg -c 'git-identity-check\.sh \|\| exit 1' docs template skills -g '!docs/fix/894-*'` → no match (0 files).
- **E6** — 2026-12-09, the live gate in this worktree · the body was read out of its owner doc and written to `$(git rev-parse --git-path hooks)/pre-commit` (the previous body is recorded verbatim in `decisions.md` `D4`) · `rg -c 'rev-parse --git-common-dir'` → 1 · a probe commit with a leaked identity is refused with `agentic-workflow git identity: the resolved author is not the approved identity` (exit 1), so the worktree now commits *through* the guard.
- **E7** — 2026-12-09, the plan validators · `phase-lint docs/fix/894-precommit-hook-worktree-path/SPEC.md` → `verdict PASS` (P1–P4, 6/6 each) · `unit-doc 894-precommit-hook-worktree-path validate` → `ok: true`, no violations · `docs-generate --check` → `verdict: PASS`.
- **P1** — 2026-12-09 00:35, the unit doc, its embedded ledgers and the triage block · `036c7743`.
- **P2** — 2026-12-09 00:36, the Red-first suite alone (observed red at `E2`) · `2070dee3`.
- **P3** — 2026-12-09 00:36, the canonical body in its three carriers, plus the live install · `8cb2ccc9`.
- **P4** — 2026-12-09 00:37, the `## Fixes` row status and the projection · `9df72387`.
- **E8** — 2026-12-09, the base differential (`/tmp` worktree at `3370b7650`, removed after) · `bun test scripts/corpus-delta-check.test.mjs` FAIL (30 pass / 1 fail, the same 30 s timeout) · `bun test scripts/setup-env.test.mjs` FAIL (the same two 5 s cases) · `bun test scripts/pre-execution-sensor.test.mjs` PASS · `bun test scripts/roadmap-settle.test.mjs` PASS.
- **E9** — 2026-12-09, the same four suites standalone on this branch · `corpus-delta-check` FAIL (pre-existing) · `setup-env` FAIL (two 5 s cases, pre-existing) · `pre-execution-sensor` exit 0 (25 pass, 31.6 s) · `roadmap-settle` exit 0 (10 pass, 6.0 s).
- **G1** — 2026-12-09, `bun scripts/local-gate.mjs --no-bail` · exit 1 · 22 of 23 steps green (`workspace-install`, `schema-build`, `version-parity-content`, `docs-generated-projection`, `corpus-delta-check`, `unit-lineage`, `skill-context-budgets`, `journal-carrier-check`, `log-immutability`, `push-identity`, `identity-resolved`, `secret-scan`, `temp-hygiene`, `tmp-gc`, `worktree-guard`, `rigidity-review`, `dimension-regression`, `dependency-pin-gate`, `machine-ledger-commit`, `dependency-advisories`); `root-suite` red on the four pre-existing/load-bound suites recorded under `## Known pre-existing issues` (`E8`, `E9`) — the new suite is green inside that same run — and 5 dependent steps skipped by the no-bail graph (`crate-suite-bun`, `crate-suite-node`, `schema-node-compat`, `pi-node-compat`, `pi-compat-guard`).
- **P5** — 2026-12-09, PR [#898](https://github.com/gtrabanco/agentic-workflow/pull/898) opened against `main` with `Closes #894` (6 commits at open, `MERGEABLE`); the push-range identity check passed and the offline pre-push gate was stood down by `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` for `G1`'s pre-existing `root-suite` red · the commit that carries this line.

- **L2** — 2026-12-09, the owner's correction instruction (the authority for the
  `external-verify.md` batch; `decisions.md` D6), verbatim:
  ```
  Apply to this repository: triage and fix those that deserve to fix but understand the context before fix and check you haven't broke another different thing, if you have done, start the loop again until you fixed full symbol/related stuff
  ```

- **E10** — 2026-12-09, the correction batch's recheck (blockers B2–B4 of
  `external-verify.md`; RED before the batch: O7's cell `rg` exit 1 · AC6's
  literal `<(…)` form `rg` exit 2 · the shim's retired forms matched at `:16,:18`
  · unit 880's old-truth claim matched at `:294,:297` with PE-012 `current`) —
  GREEN after: `rg -c 'rev-parse --git-common-dir' "$(git rev-parse --git-path hooks)/pre-commit"` → exit 0, `1` (both the AC6 command and O7's cell) ·
  `rg --hidden -n 'git-identity-check\.sh \|\| exit 1|ln -s \.\./\.\./\.agentic-workflow/hooks/git-identity-check\.sh' docs template skills -g '!docs/fix/894-*'` → exit 1, no
  match · `rg -n 'Repaired by #894 \(2026-12-09\)' docs/fix/880-fold-path-guard/SPEC.md`
  → exit 0, `:301`, PE-012 freshness `current` → `stale` · suites: install 5
  pass exit 0 · parity 15 pass exit 0 · local-gate 70 pass exit 0 · hook-shims 19
  pass exit 0 plus the shell corpus `bash
  template/.agentic-workflow/hooks/tests/test-hook-shims.sh` 23 cases 0 failures
  exit 0 · git-identity.hook 27 pass exit 0 · `unit-doc 894-… validate` ok ·
  `scaffold-contract authoring 894-…` → `ACCEPTANCE MATCH` (`ac-hash` re-derived
  with the same reader, `776d1e00…`) · `phase-lint` PASS · `docs-generate --check`
  PASS. The batch is prose and comment only — `git diff` carries no executable
  byte, and the shim edit is the one file O6's invariant calls "untouched"
  (comment block only; both of O6's validators re-ran green above).

- **G2** — 2026-12-09, the batch head's gate runs · `bun scripts/local-gate.mjs`
  (O8's literal validator) · **exit 1** · 16 steps exit 0, `root-suite` red on
  `corpus-delta-check` (`check: the real tree passes at HEAD…`, 30010 ms — its
  own 30 s bound; base-identical per `E8` and the verify run, and load-dependent:
  the same suite answers PASS at 53.0 s in the full standalone run below), with
  3 in-flight suites killed by the step's hardcoded `--bail`
  (`scripts/local-gate.mjs:245`) and 5 dependents skipped ·
  `bun scripts/local-gate.mjs --no-bail` · exit 1 · the same red, every other
  dispatched step green · full `node scripts/run-root-suite.mjs` (fail-fast off)
  · 156 suites · **154 pass / 2 fail** — `roadmap-settle` (the known 10 s
  load-flaky, `E9`) and `skill-lint` (issue #895's node/bun sweep divergence,
  pre-existing; this branch changed no `skills/` byte); `corpus-delta-check`,
  `setup-env`, `pre-execution-sensor`, `identity-hook-install`,
  `identity-hook-parity`, `local-gate`, `lane-era-lineage`, `ledger-provenance`
  and `docs-generate` all PASS. O8's validator therefore still exits 1: the row
  stays `planned` for the owner (D5/D6).

- **E11** — 2026-12-09, the five steps `root-suite`'s red skips, run directly ·
  `bun run test` (packages/agentic-workflow) · exit 0 · 100 pass / 0 fail ·
  `bun run test:node` (same package) · exit 0 · 100 pass / 0 fail ·
  `bun run test:node` (packages/agentic-workflow-schema) · exit 0 ·
  `bun run test:node` (packages/pi-agentic-workflow) · exit 1 under this box's
  ambient env (6 `embed-profile`/#719 failures) — pre-existing and documented
  (`docs/LOGS.md`: "red on main (6 fail, 719 provider tests), byte-identical on
  this branch", and the ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*`
  contradiction), with `git diff --stat 3370b7650..HEAD -- packages/` empty —
  then the documented CI shape `env -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL
  -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MAX_REQUEST_CHARS -u
  AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY -u
  AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MODEL -u NAN_API_KEY bun run test:node` ·
  exit 0 · 1279 pass / 0 fail · `pi-compat-guard` (the step's own code,
  `STEPS[…].run`) · exit 0 · both `tsc --noEmit` legs clean.

- **E12** — 2026-12-09, the push · three clean `git push` attempts each stopped
  in the pre-push hook at `root-suite`'s red `corpus-delta-check`
  (`check: the real tree passes at HEAD…`, 30047–30162 ms against its 30 s
  bound; the `git archive`/`does not resolve` sweep noise appears only under the
  hook's 4-worker load and `git archive <sha>` answers clean by hand) · the same
  suite standalone at the batch head · `bun test scripts/corpus-delta-check.test.mjs`
  · **exit 0 · 31 pass** (real-tree case 24.8 s) · base-identical per `E8` and
  the verify run — the sweep grows with the landed range and the carrier
  README's compaction trigger owns the bound, so the repair belongs to the
  carrier's own unit, never to this one (`IR3`: the bound is never widened to
  pass). The push therefore stands down the offline gate with the hook's own
  documented escape hatch `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1`, recorded here
  as the hook asks (and as `P5` did for the same pre-existing red); attribution
  is not stood down — the push-range identity check ran first and approved.

- **L3** — 2026-12-09, the owner's two answers to the triage batch of this
  session (given in Spanish; recorded here in translation, `decisions.md` `D7`
  and `D8`): on O8 — *option B: wait for #882, record it as a known issue for
  now*; on the gate's `--bail` plumbing — *do it*, i.e. fix it inside this unit
  rather than as its own unit.

- **E13** — 2026-12-09, the `--bail` plumbing, red-first (`IR4`, `D8`) · the
  red commit `cedea4f59` carries the case alone ·
  `bun test scripts/local-gate.test.mjs` · **70 pass / 1 fail**, the failure the
  new case (`--no-bail reaches the root suite's own pool, so one red cannot hide
  the rest`: `stepArgv` did not exist yet) · the implementation commit adds
  `stepArgv` and the `bailFlag` marker, and drops the table's baked `--bail` ·
  the same command · **71 pass / 0 fail** · probe of the composed argv ·
  `stepArgv(rootSuite, { bail: true })` →
  `["scripts/run-root-suite.mjs","--bail"]`,
  `stepArgv(rootSuite, { bail: false })` →
  `["scripts/run-root-suite.mjs"]` · both step call sites now pass
  `options.bail`, so the inner pool obeys the gate's own fail-fast decision
  instead of a constant.

## Next

The 2026-12-09 external verify already ran on this PR (receipt:
`external-verify.md` — `NEEDS-DECISION`, 4 blockers); its correction batch landed
under the owner's instruction (`## Log` L2, E10, `decisions.md` D6) and fixed
B2–B4. **O8 is the one open row** (`decisions.md` `D5`): the full gate is red on
suites that are red on the untouched base or pass standalone — you decide whether
the row's validator is amended to the differential or the recorded environment
reds are accepted. Nothing else in the unit is open; the next verify is a delta
re-check of that row, and merging the PR closes `#894`.

## References

- Issue [#894](https://github.com/gtrabanco/agentic-workflow/issues/894) · roadmap `## Fixes` row.
- [`docs/workflow/GIT_IDENTITY_HARDENING.md`](../../workflow/GIT_IDENTITY_HARDENING.md) §Install the pre-commit hook — the body's owner.
- Issue [#763](https://github.com/gtrabanco/agentic-workflow/issues/763) (the push-range check that carried the load), [#813](https://github.com/gtrabanco/agentic-workflow/issues/813) (ordered after this fix by S5).
- `docs/fix/880-fold-path-guard/SPEC.md` `PE-012` — the earlier unit that paid this failure as a known issue.

## Branch

`fix/894-hook-identity-guard-path`

## Depends on

none

## Regression scope

- **A main-checkout commit is judged exactly as before.** `bun test scripts/identity-hook-install.test.mjs` exits 0 with the case `the main checkout still judges a commit`.
- **The guard's decision is untouched.** `bun test packages/agentic-workflow/test/git-identity.hook.test.mjs` exits 0.
- **The push-range checker and its corpus are untouched.** `bun test scripts/identity-hook-parity.test.mjs` exits 0.
- **The pre-push writer is untouched.** `bun test scripts/local-gate.test.mjs` exits 0.

- **E14** — 2026-12-09, the pool's own receipts at the batch head · the same
  gate command `E13` made honest · `bun scripts/local-gate.mjs --no-bail`
  (TMPDIR `/tmp/gate-nobail.out`) · **exit 1** · 23 steps, fail-fast off, 17
  dispatched, `root-suite` **exit 1 in 213s** — and, unlike `G1`/`G2`, the
  runner did not bail: it reported **156 suites, 155 PASS / 1 FAIL**
  (`scripts/corpus-delta-check.test.mjs`, its real-tree case at 30194 ms against
  the 30 s bound — issue #882's row, `## Known pre-existing issues`). The
  `roadmap-settle`, `setup-env` and `skill-lint` reds the earlier runs carried
  are gone at this head (the first was this unit's own unsettled row, repaired
  above; the other two are runtime/load conditions, and `skill-lint`'s is #895's
  open unit). The 5 dependents behind `root-suite` stay skipped by the gate's
  own graph; `E11` runs them directly.
