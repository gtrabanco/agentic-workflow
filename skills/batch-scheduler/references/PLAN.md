# The plan grammar — `batch-plan@4`

The batch scheduler's machine envelope: one fixed JSON document, produced only
by `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") batch-scheduler` and validated against the schema package's
`agentic-workflow/batch-plan` contract before printing. The inventory below is
the document's closed field set (grammar `table:batch-fields@1`, pinned in the
guide's normative-surfaces inventory); the schema package owns the closed
vocabularies and the validator. v2 added the lifecycle delta and
the triage/soft-dep signals; v3 adds `label_blocked[]` with its
summary count and the `file-overlap`/`stale-claim` findings; v4
publishes `claimed_surface` as a non-empty array of surface keys — the field
addition bumps the version, which is the rule its first landing missed. Two
vocabularies were extended without replacing the token already found; a
cross-lane file-overlap pair is
serialized instead — a cross-lane file-overlap pair is serialized (one member waits a
batch with the `file-overlap` reason) instead of being presented parallel beside
its own finding, and the finding keeps the in-flight pair the planner cannot
move. The `lane-probe` finding: every co-live pair of live lane
branches is rehearsed with headless `git merge-tree`, and a conflict names the
partners, the paths and the recommended merge order — vocabulary only, so the
token stays `batch-plan@4`.

## The field inventory — batch-fields@1

| object | field |
|---|---|
| batch-plan | contract |
| batch-plan | version |
| batch-plan | schema |
| batch-plan | source_revision |
| batch-plan | degraded |
| batch-plan | batches |
| batch-plan | blocked |
| batch-plan | launched |
| batch-plan | label_blocked |
| batch-plan | findings |
| batch-plan | new_issues |
| batch-plan | closed_since |
| batch-plan | summary |
| batch | n |
| batch | lanes |
| lane | surface |
| lane | occupied_by |
| lane | size_hint |
| lane | issues |
| issue | number |
| issue | title |
| issue | lane |
| issue | worktree |
| issue | command |
| issue | reason |
| reason | kind |
| reason | detail |
| issue | size_hint |
| issue | claimed |
| issue | triaged |
| issue | claimed_surface |
| blocked | number |
| blocked | blockers |
| blocked | reason |
| launched | number |
| launched | evidence |
| label_blocked | number |
| label_blocked | labels |
| finding | code |
| finding | numbers |
| finding | detail |
| summary | open_issues |
| summary | batched |
| summary | blocked |
| summary | launched |
| summary | findings |
| summary | batches |
| summary | label_blocked |

## The fields

| field | meaning |
|---|---|
| `contract` / `version` / `schema` | `agentic-workflow/batch-plan` · `4` · `batch-plan@4` |
| `source_revision` | the git revision the plan was computed at |
| `degraded[]` | what could not be read, `unavailable-<source>-<cause>`; the plan still prints. Second family: `surface-unknown-issue-<n>` — every source *was* read but the issue still declares no surface. Third family: the content guard's decisions — `excluded-forge-content-<source>-<id>-<reason>` (untrusted/unknown author, so no title/body) and `stripped-forge-content-<source>-<id>-<kind>-<count>` (the source was read and the layer reduced it). Fourth: `unavailable-launch-evidence-diff-issue-<n>-<cause>` — a live branch's diff against the trunk could not be computed, so its coverage is unknown rather than empty. Fifth: `unavailable-surface-vocabulary-<cause>` — the project config that carries the vocabulary was refused, so the shipped roots answer alone and no tree is discovered. Sixth: `unavailable-git-rehearsal-<cause>` — the co-live lane rehearsal could not run: `no-repository`, or a pair-named `no-rehearsal-issue-<a>-issue-<b>-tip-issue-<n>-<cause>` when a branch tip does not resolve, or `merge-tree-issue-<a>-issue-<b>-<cause>` when the call fails. All six are declared. |
| `batches[].n` | 1 = runnable now; N+1 when batch N completes |
| `lanes[].surface` | one lane per touched surface — a key from the project's surface vocabulary (see *The surface vocabulary*), or `general` when nothing resolved. Keys come from the issue body, then the unit doc. A lane the cohesion pass split carries the sub-group key `<surface>#<k>` (e.g. `docs#1`, `docs#2`); an unsplit lane keeps the bare surface key |
| `lanes[].occupied_by` | the **evidence** of the in-flight unit on the surface (`branch fix/1-x + unit-doc docs/fix/1-x`), or `null` |
| `lanes[].issues[]` | the issues serialized in the lane, in run order |
| `issue.worktree` | `<feat\|fix>/<issue>-<slug>` — reported, never created. Slug falls back to `unit` when the title is empty (an excluded title, below) |
| `issue.title` | the guarded title. **Empty** — and only ever empty — when the guard excluded the issue's text: the plan carries no title rather than a placeholder it invented, and `degraded[]` names that issue, the source and the role. |
| `issue.command` | `/unit-lane --from-issue <N>` |
| `issue.reason.kind` | `satisfied-inputs` · `surface-conflict` (after the previous occupant) · `soft-ordered` · `untriaged` (no triage anywhere; provisional) · `soft-deps-open` (soft deps not delivered strictly first: other lane, later in the lane, unbatched, or `state unknown`) · `file-overlap` (the row waits a batch because its file claims intersect an earlier lane's; the detail names the partner and the paths) · `cohesion-split` (the lane's token-disjoint occupants split into collision-free sub-groups instead of serializing whole; the detail names the sub-group, and any residual serial pair names the hub token that gated it) — the cohesion-split kind, vocabulary only |
| `issue.triaged` | `false` when the roadmap fix row reads `pending` or `idea` — *registered, not triaged*, the meaning `docs/ROADMAP.md` § Fix status legend owns — **and** the body carries no verdict (`fix-now`, `postponed`, `promoted`, `wontfix`). `planned`+ is triaged, and a body verdict outranks the row |
| `issue.size_hint` | `light` / `mixed` / `heavy` — the declared `(S)`/`(M)`/`(L)`/`(XL)` token, else the distinct-surface count (1, 2, ≥3). A parenthesised letter outside that set — a body's `[A(X) U(Y) M(Z) D(W)]` git status codes — is prose, so the count decides |
| `lane.size_hint` | the max of its issues' hints — a fact, never a lane-count policy |
| `issue.claimed` | `true` only for a **live** claim on this exact `(issue, lane)` pair: another lane's claim never marks it, an expired one never does |
| `issue.claimed_surface` | the declared surfaces the issue's **live** branch leaves uncovered, as a non-empty array of surface keys — the only cause worth a row, because a merge conflict is still possible. Absent when the issue has no branch (nothing to verify), when its branch already merged (its own trunk diff is empty by construction, and a merged branch cannot conflict), and when the diff could not be computed (that is the `degraded[]` entry above). A declared parent covers its children: `skills` is verified by any `skills/<name>` file, independent of what a sibling row declares. |
| `blocked[]` | issues gated by open native `blocked-by` relations, with the blockers and the reason. |
| `launched[]` | issues running now, on evidence: an `OPEN` PR or an unmerged `fix\|feat/<n>-*` branch, named in `evidence`. A unit doc corroborates, never decides. Excluded from every batch |
| `label_blocked[]` | issues a hold label keeps unlaunchable (`postponed`, `backlog`, `human-revision-needed`) with those labels — never batched |
| `new_issues[]` / `closed_since[]` | the lifecycle delta — first seen; closed since with the last known row. |
| `findings[]` | `cycle` (a wait no batch can satisfy; a wait behind an in-flight unit is a state, direct or transitive, while a genuine loop and its downstream stay cycles) · `orphaned-soft-dep` (a target neither open, in flight, label-blocked, closed-since nor indexed) · `prose-native-mismatch` (a `hard` row without a native `blocked-by`) · `file-overlap` (the pairs the planner cannot serialize — a unit in flight beside another, or beside batch 1 — whose files intersect) · `stale-claim` (a claim that no longer stands, keyed) · `blind-spot` (a batch with two or more issues that declare no surface — it runs serially) · `lane-probe` (a co-live pair of in-flight lane branches whose `git merge-tree` rehearsal conflicts — the detail names the partners, the conflicting paths and the recommended merge order, lower issue first) |
| `summary` | the totals: `open_issues`, `batched`, `blocked`, `launched`, `findings`, `batches`, `label_blocked` |

## The standing constraints

1. **Hard blockers gate**, batch N+1 after the last blocker's; closed blockers
   never gate, an in-flight one gates and is named as in flight. A wait behind
   an in-flight unit is that state, directly or transitively — never a `cycle`;
   a genuine loop, and anything downstream of it, stays one.
2. **Soft deps order, never gate.** Resolution is the forge's: a target the
   previous plan saw open and the forge no longer lists is closed and resolved;
   an open undelivered one is named; with an unreadable open set the state is
   `unknown` — never assumed resolved, never invented as an orphan.
3. **One lane per surface**, soft-ordered inside the lane; a token that is a
   strict prefix of another row's key joins that row's lanes, so a broad issue
   never runs beside the concrete lane it covers — whatever the vocabulary.
4. **In flight is evidence** (rule 5's `launched[]`): a merged or parked unit
   doc is not an in-flight unit, and the unit occupies every surface it declares.
5. **A hold label wins** over every other status (`label_blocked[]`).
6. **Parallel means no shared file — so the plan serializes the pair.** Two
   issues of one batch whose file claims intersect never stay on different lanes
   of that batch: the higher-numbered member waits one batch, its `reason.kind`
   becomes `file-overlap` and its `detail` names the partner and the shared
   paths, and the assignment is re-derived so a dependent of the moved issue
   follows it. A `file-overlap` finding survives only for the pair the planner
   cannot serialize — a unit already in flight beside another — because work
   that is running cannot be moved. Claims are the paths the body declares plus
   the ones the branch rewrites; a directory or a glob claims nothing. A batched
   issue with no branch contributes only what it declares — an overlap on a file
   nobody declared is invisible, a declared limit, not a guess. **Cohesion
   refines the lane**: when a lane's occupants' file tokens are
   provably disjoint, the lane splits into collision-free sub-groups instead of
   serializing whole — each sub-group is its own lane row `<surface>#<k>` and
   each member's `reason.kind` is `cohesion-split` naming that sub-group, while a
   hub token claimed by three or more lane-mates keeps its claimants serialized
   in one sub-group whose detail names that hub. An untokenizable issue (no file
   claims) is held to its lane key, never dropped.
7. **Silence about a surface is a bug**: the row is
   `surface-unknown-issue-<n>`; two or more in one batch are a `blind-spot`, and
   that batch never reads as verified.
8. **Size hints are facts**; the lane count is the consumer's.
9. **A claimed surface is a live risk, never a census**: the field
   exists to say "the branch is thinner than the declaration, a merge conflict is
   possible". A no-branch issue has nothing to verify, a merged branch cannot
   conflict, and a diff that could not be computed is declared in `degraded[]` —
   none of the three becomes a `claimed_surface` row.
10. **Co-live lanes are rehearsed, never silently skipped**: every
    pair of live lane branches is merged headlessly with `git merge-tree` and the
    result is reported per pair — a conflict is one `lane-probe` finding naming
    both partners, the conflicting paths and the recommended merge order (the
    lower-numbered issue first), a clean merge is reported in the human summary,
    and a pair that cannot be rehearsed degrades by name. Findings only: the
    probe never writes a branch, never commits and never calls a model.

## The surface vocabulary

A lane key is a *path* the project really has, never a folder name this
workflow ships with. One owner decides which paths are lanes — the vocabulary the `runner
batch-scheduler` service publishes — and every
reader goes through it: the declared side, the branch-diff side and
`--infer-surfaces`. Three layers, in order:

1. **The shipped roots** — `skills/<name>`, `packages/<name>`, `scripts`,
   `docs`, `template`, `.github`. Always recognized, so a project that declares
   extra trees and a declaration written before this vocabulary existed both
   keep resolving exactly as they did.
2. **The project's declared roots** — `batchScheduler.surfaces` in
   `.pi/agentic-workflow` config, one project-relative directory per entry
   (`["src/pages","src/shared","migrations"]`). Authoritative: a directory the
   list omits resolves to nothing rather than quietly opening a lane. An empty
   list means *undeclared*, never "no lanes". Writer and offer:
   [`init-workspace`](../../init-workspace/references/CONFIG.md).
3. **The project's own tree**, only while nothing is declared: its top-level
   directories and each of their children, hidden directories and
   `node_modules` never lanes, deepest match wins — so
   `src/pages/api/ledger.ts` is `src/pages`. That is what keeps a foreign tree
   schedulable before anyone configures it: real lanes, batched together,
   instead of one `general` lane, a `blind-spot` and serial runs.

A config the resolver refuses degrades by name
(`unavailable-surface-vocabulary-<cause>`) and leaves the shipped roots alone:
a broken file is never read as "this project declares nothing". The vocabulary is
data, not a contract change — no envelope field, no `surface` enumeration.

## Where the surfaces come from

The body's `## Surfaces` (exclusive when present; backticks optional), then the
body's `## Where`/`## In scope` union, then the unit doc (`## Surfaces`, then its
tasks' `Relevant files:`), then nothing: `surface-unknown-issue-<n>`, and a
`blind-spot` when two rows of one batch share that state. A body whose sections
name no lane key — or that has no section at all — is its own source: every
backticked path in it counts, read per line with fences inert.

## The dependency parser (fail-closed, with a recovery pass)

`extractProseDependencies` parses **only** the declared table
(`| Depends on | Kind | Why |`); any other shape is refused and declared
(`unavailable-prose-dependencies-issue-<n>-<parsed>-of-<total>-rows-…`).
Beside it `extractPartialDependencies` recovers what the table still
attributes: a row contributes only when a cell is *exactly* a kind token
(`soft`, `hard`, `blocked`, `block`, `blocked-by`, `blocks`, `depends on`) and
the deps are the `#\d+` in its other cells. A row naming no kind contributes
nothing, so the roadmap's `| Feature | Issue |` tables still parse to zero.

## The state file (the single write path)

`.agentic-workflow/batches.json` (under `--root`; untracked, durable).
**Version 3** keys every claim by `(issue, lane)`:

```json
{
  "version": 3,
  "written_at": "<ISO instant>",
  "source_revision": "<sha>",
  "claimed": {
    "487|scripts": { "batch": 1, "lane": "scripts", "first_seen": "…", "last_seen": "…", "worktree": "fix/487-deterministic-secret-scanning" }
  },
  "seen": {
    "<issue-number>": { "title": "…", "batch": 1, "lane": "skills/x", "first_seen": "…", "last_seen": "…" }
  }
}
```

A claim is live only for the pair it was made in: an issue in four lanes and
claimed in `scripts` reads unclaimed in the other three. A claim that no longer
stands is reported once as `stale-claim` and pruned in the same run on any of: a
pre-v3 bare-number key (no migration — a guessed lane is the bug); a
`MERGED`/`CLOSED` PR or merged branch; an issue closed since; a `launched_at`
claim whose lane has no worktree, branch or PR left; or a `last_seen` older than
**48 hours** against the run instant. A dormant claim keeps its old `last_seen`,
so it ages out and never resurrects a stale pair.

`seen` is the last-seen open-issue set, and it is what makes a soft-dep target
*closed* rather than merely absent. `--mark-launched <n>` records an out-of-band
launch under the lane the issue was already claimed in (else `general`); it is
mutually exclusive with `--no-state` (exit 2). The document carries **no
timestamp**: the 48-hour rule is decided against the run instant the CLI
supplies, so the same inputs produce a byte-identical envelope.

## CLI

```
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") batch-scheduler [--root <dir>] [--issues-file <json>]
                                [--state <path> | --no-state]
                                [--remote <url>] [--mark-launched <n>] [--json-only]
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") batch-scheduler --infer-surfaces <n> [--issues-file <json>]
```

`node` is the fallback. `--remote <url>` names the forge for the three reads
(issues, relations, PRs). `--infer-surfaces <n>` is triage's emitter (issue
): the `## Surfaces` block to paste, `- surface-unknown` when nothing
resolves, no write at all. It resolves the body through the same vocabulary the
plan reads, so the keys triage pastes are the keys the plan will
use; when the keys came from the project's tree rather than a declaration it
says so once on stderr and names the `config set` line that would pin them.
stdout stays the paste block alone. Exit codes: `0` printed (degradations are
reported, not fatal); `1` the document failed `batch-plan@4` validation or the
issue is unreadable; `2` usage error. One call per dimension, never per issue.
