---
type: fix
scope: small
roadmap_summary: Issue [#882](https://github.com/gtrabanco/agentic-workflow/issues/882) triaged fix-now 2026-12-09 (medium severity) — the corpus-delta real-tree case's wall clock scales with the swept range's distinct `docs` trees, so on a host running other sessions' gates it died at its per-test budget and blocked every push; the measurement cache moves to the clone's common checkout so every worktree shares it, is namespaced by the corpus reader's own source digest, merges-and-renames on write, and `resolveCommit` no longer reads a transient `git rev-parse` failure as an absent commit.
ac-hash: cd28081cf456d4751631256f7cf5ddacd0efa9715501d802ea064a57aefa33dd
---

# fix/882-corpus-delta-timeout-bound

> One-line: the corpus-delta pin re-measures every commit of its range on every
> push. That cost is real behaviour under test, but its wall clock was paid per
> checkout and per session — the failing host ran two to five other gates from
> sibling worktrees — and one transient git read killed the whole sweep. The
> measurement now lives once per clone, is discarded when the reader's own code
> moves, and a commit the object store still answers for is never reported
> absent.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash"},"reasoning_effort":"high"}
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

`#882` — tracked issue in the project's forge. The PR closes it via
`Closes #882`. Applied through the owner's local, unpublished workflow: the
planning ledgers are frozen in this document at cut, no
`review-change`/`audit-pr`/fold cycle runs on this change, and the only
machinery this unit runs is the repository's deterministic gate (owner
instruction, `## Log` L1).

## Specs

The issue's own text, verbatim. S1 is its "What fails" paragraph, S2 the
secondary symptom it records, S3 its "Expected behaviour" block, S4 the
discipline it binds the fix to.

**S1 — the real-tree case blows its per-test budget under concurrent suites and blocks every push.**
> `scripts/corpus-delta-check.test.mjs`'s real-tree case (`check: the real tree passes at HEAD and its carrier is the declared one`) blows its per-test budget whenever the host runs other suites concurrently, which stops `bun scripts/local-gate.mjs` at `root-suite` and therefore blocks every `git push` through the pre-push hook.

**S2 — a transient `rev-parse` failure reads as an absent commit and aborts the sweep.**
> Secondary symptom seen twice behind the timeout: `the sweep failed: <sha> does not resolve to a commit` for a sha that answers `git cat-file -t → commit` on demand and sits inside the swept range — `resolveCommit` uses `git rev-parse --verify --quiet`, which returns empty while another session is rewriting the shared object store.

**S3 — the expected behaviour, both commands.**
> ```text
> bun scripts/local-gate.mjs        → exit 0 on a host with 2–5 concurrent suites
> bun test scripts/corpus-delta-check.test.mjs → exit 0 standalone AND under the gate's worker pool
> ```

**S4 — re-measured, never widened to taste, and no assertion weakened.**
> The allowlist's own rule holds: the bound is **re-measured, never widened to taste**, and the row's `measured` cell records the conditions. Whatever the lane picks — a re-measure under declared load, memoizing more aggressively than the per-docs-tree cache already does, or dropping the per-commit archive cost from the assertion path — no assertion may be weakened to pass (IR3).

## Acceptance criteria

Frozen at the cut; the `ac-hash:` frontmatter line is this section's SHA-256.
One criterion per requirement, each naming the check that proves it.

1. **(S1) A sibling worktree's sweep scans nothing a checkout already measured.**
   `bun test scripts/corpus-delta-check.test.mjs` exits 0 with a case that runs
   the shipped check in a linked worktree of a fixture repository (cold cache,
   `scans` non-empty) and then in the fixture's own checkout, whose result
   carries `scans: []` — the same corpus, measured once for the whole clone.
2. **(S1) A cache the current reader did not write is never trusted.**
   `bun test scripts/corpus-delta-check.test.mjs` exits 0 with a case that seeds
   a measurement file under a different reader digest and asserts the loaded
   entry set is empty, so a branch that moves the reader's code cannot confirm a
   delta from the sibling branch's numbers.
3. **(S2) A commit the object store answers for resolves even when `rev-parse`
   answers nothing.** `bun test scripts/corpus-delta-check.test.mjs` exits 0 with
   a case that puts a `git` shim on `PATH` failing exactly
   `rev-parse --verify --quiet <full-sha>^{commit}` while delegating every other
   invocation, and asserts the shipped check passes (today: `the sweep failed:
   <sha> does not resolve to a commit`).
4. **(S3, S4) The real-tree case holds its declared budget in the documented
   failing condition.** `bun test scripts/corpus-delta-check.test.mjs` run six
   times concurrently on this box exits 0 with the real-tree case inside its
   declared `timeout`, the allowlist row's `timeoutMs` equals the case's own
   declaration, and the row's `measured` cell carries the fresh loaded
   measurements beside the quiet one.
5. **(S4) Nothing is weakened.** The suite's pre-existing cases are unchanged
   (no assertion edited, no case deleted or narrowed) and still exit 0, and a
   `bun scripts/corpus-delta-check.mjs --check` run leaves the working tree clean
   (`git status --porcelain` prints nothing) — the cache is ignored state, never
   a committed artifact.

## Impact

- `scripts/corpus-delta-check.mjs` — `resolveCommit`, the measurement cache
  (`loadCache`/`saveCache` become one namespaced, merge-on-write pair claimed by
  one session at a time), and the measurer that owns them.
- `scripts/corpus-delta-check.test.mjs` — three new cases plus the real-tree
  case's declared `timeout`; no existing case is touched.
- `scripts/test-timeout-allowlist.json` — the corpus row's `timeoutMs` and
  `measured` cells (S4).
- `.agentic-workflow/corpus-deltas/README.md` — the cache's location, its
  sharing across worktrees and its reader-digest namespace.
- `docs/ROADMAP.md` — the `## Fixes` row for this unit. The `docs-generate`
  emitter appends no fix row (`packages/agentic-workflow/src/docs-generate/index.mjs:409`
  — "Fix rows are never appended — the Fixes lifecycle removes a row after its
  merge"), so the row's key and status are registered by hand and the emitter
  owns its Notes cell from this document's `roadmap_summary:`; `runner
  docs-generate` regenerated it and `--check` passes afterwards.
- `docs/generated/units.md` — the projection, written only by
  `runner docs-generate`.
- Consumers of both: the pre-push hook's range-bound step
  (`bun scripts/corpus-delta-check.mjs --check --base <rev> --remote <name>`),
  the gate registry entry, and every suite that imports the measurer's exports.

## Surfaces

- `scripts`
- `docs`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| The pre-push hook's range-bound step (`corpus-delta-check --check --base …`) | reads the shared cache through the same measurer; no flag, no usage-string change | n/a — unchanged call surface |
| `scripts/findings-corpus.test.mjs` and the `findings-corpus` command | n/a — they read the carrier, never the cache | n/a |
| Sibling worktrees of this clone | the cache path resolves through `git rev-parse --path-format=absolute --git-common-dir`, so one checkout measures and every worktree reuses | landed in `scripts/corpus-delta-check.mjs` |

## Non-functional requirements

The charter's `Standing requirements` list names none for this repository, so the
section degrades to one recorded `manual:` obligation, answered from the request
and the project guide.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| error states | the cache reader/writer | `n/a` by design: the cache is an optimization, so a missing, unreadable or foreign file reads as an empty cache and the measurement runs; a write that cannot land is swallowed and the run still answers — never a gate failure |
| performance | the real-tree case and every range-bound push | covered: O1, O4 — the clone measures a corpus once, and the budget is re-measured under the declared loaded condition |
| observability | the check's envelope | `n/a` — the verdict block's `scanned`/`files` cells do not change shape; the cache is invisible by design |
| security-by-default | the shared cache path | covered: the path is derived from `git rev-parse`, never from an environment variable; entries are keyed by object ids, and a foreign namespace is discarded rather than parsed |
| i18n-and-copy | n/a | `manual:` — the repository declares no i18n surface (charter, domain layer) |

## Retirements

Strictly additive: no surface is removed. `loadCache`/`saveCache` are the same
two responsibilities under the same file, now one merge-on-write pair; their
`rg -c` over the tree is `2` before and after, both call sites inside the
measurer this unit already rewrites.

## Non-goals

- No change to the delta grammar, the carrier, the counters or the sweep's
  assertion set — S4 forbids it.
- No `--ci`/`--refreeze` behaviour change: those flags keep their contract.
- No base compaction in this unit: the carrier's base stays where unit 859 left
  it (`7b99be6`), and the cost is answered where it is paid.
- No extension of the cache to the working-tree measurement: the tree being
  judged is always read fresh.

## Risk tier

- **Tier** — `standard` · **Task Size** — understood / contained-risk / resumable-from-diff
- **Named high-risk item** — none — not a high-tier unit

`bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony tier classify 882-corpus-delta-timeout-bound --base origin/main` reports `standard` at the branch point (`reason_kind: executable-content`, one path: this unit folder); the re-run over the landed diff is recorded in `## Log`.

## Future

none

## Future cost

- The cache is machine- and clone-local state: a test that asserts *which*
  corpus was measured must read the measurer's own tally (`scans`), never the
  cache file — the file is an optimization and may be absent, partial or shared.
- A change to the corpus reader's source (its import closure under
  `packages/agentic-workflow/src`) invalidates every cached measurement by
  construction; nothing else needs to be bumped with it.

## Applicable tests

- `bun test scripts/corpus-delta-check.test.mjs` — the carrier's own suite (the
  three new cases and the real-tree case).
- `bun scripts/corpus-delta-check.mjs --check` — the shipped check on the real
  tree, the same entry the pre-push hook's range-bound step runs.
- `bun test scripts/run-root-suite.test.mjs` and
  `bun test scripts/local-gate.test.mjs` — the allowlist readers that consume the
  row this unit re-measures.

## Known pre-existing issues

- `the sweep failed: <sha> does not resolve to a commit` under a concurrent
  object-store rewrite — **affects** this unit: it is S2, and O3 is its repair.
- The carrier's base drifts with every landed unit, so the swept range grows
  again after each compaction — **does not affect** this unit's verdict: the
  cost is answered by one clone-wide measurement claimed by one session, not by
  making the sweep cheaper per tree, and a future re-crossing is the carrier
  README's own compaction trigger, not a regression of this fix.
- `packages/agentic-workflow/test/doc.structure.test.mjs` crosses its declared
  `suiteTimeoutMs` (360000) on a box at load 14-19, with every assertion inside
  passing — **does not affect** this unit: the suite reads the doc index and the
  phase contract, neither of which this change touches, and it passes standalone
  on the same box in 368.7s (`G1`). It is the class that row already records
  ("the bound rides the box"), and widening another suite's bound is its own
  unit's decision, never this one's.
- `docs-generate` appends no fix row — **does not affect** this unit: the row is
  hand-registered by design and the generator owns its Notes cell.

## Tasks

- P1 — Freeze the RED cases before any implementation: the cross-worktree reuse case, the foreign-digest guard case and the transient-`rev-parse` shim case, each observed failing against the unchanged module (validator: `bun test scripts/corpus-delta-check.test.mjs` exits 1 with the three new cases named)
  (Implements: S1, S2)
  - Relevant files: scripts/corpus-delta-check.test.mjs
- P2 — One measurement cache per clone: resolve it through the git common dir, namespace every entry by the corpus reader's own source digest, merge on write and rename atomically (validator: `bun test scripts/corpus-delta-check.test.mjs` exits 0 with the reuse and foreign-digest cases)
  (Implements: S1)
  - Relevant files: scripts/corpus-delta-check.mjs, .agentic-workflow/corpus-deltas/README.md
- P3 — `resolveCommit` stops reading an unreadable object as an absent one: peel by name through `git cat-file --batch-check`, then retry once, before answering `null` (validator: `bun test scripts/corpus-delta-check.test.mjs` exits 0 with the shim case; `bun scripts/corpus-delta-check.mjs --check` exits 0)
  (Implements: S2)
  - Relevant files: scripts/corpus-delta-check.mjs
- P4 — Re-measure the real-tree case under the documented failing condition (six concurrent suite runs on this box) and declare the measured bound in both carriers: the case's own `timeout` and the allowlist row's `timeoutMs`/`measured` (validator: `bun test scripts/corpus-delta-check.test.mjs` exits 0 with the case inside its declared budget under six concurrent runs, and `bun test scripts/run-root-suite.test.mjs` exits 0 on the row's shape)
  (Implements: S3, S4)
  - Relevant files: scripts/corpus-delta-check.test.mjs, scripts/test-timeout-allowlist.json
- P5 — Documentation and state: the carrier README's cache contract, this unit's evidence and log rows, the roadmap `## Fixes` row appended by hand because the emitter owns features only (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0)
  (Implements: S3)
  - Relevant files: .agentic-workflow/corpus-deltas/README.md, docs/ROADMAP.md, docs/fix/882-corpus-delta-timeout-bound/SPEC.md
- P6 — Verification: the suite, the pre-existing cases unchanged, a clean tree after a real run, and the repository gate (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: scripts/corpus-delta-check.test.mjs, scripts/corpus-delta-check.mjs
- P7 — Bound the claim takeover: a claim entry that exists, is stale and cannot be removed is taken over once or measured around, never recursed into (validator: `bun test scripts/corpus-delta-check.test.mjs` exits 0 with `failure-path: a claim entry the filesystem refuses never stalls the sweep` named)
  (Implements: S3)
  - Relevant files: scripts/corpus-delta-check.mjs, .agentic-workflow/corpus-deltas/README.md
- P8 — Documentation currency for the budget row and the case's own comment: the row's `reason` cell names the measurement the shipped check performs, and the comment keeps the re-measure-not-widen rule (validator: `bun test scripts/corpus-delta-check.test.mjs` exits 0 with `contract: the budget row's reason cell names the measurement the check performs` named, and `rg -q "never widened to taste" scripts/corpus-delta-check.test.mjs` exits 0)
  (Implements: S4)
  - Relevant files: scripts/test-timeout-allowlist.json, scripts/corpus-delta-check.test.mjs

### Planning evidence

One row per Engineering claim this change rests on. Sampled rows were run on this
box against the pinned tool; a claim carried from memory is `unknown`, never a
citation.

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | sampled | `git cat-file --batch-check` answers `<sha>^{commit}` with the peeled commit oid (`<oid> commit <size>`) and answers `missing` for an absent object — no checkout needed | `git 2.47.3` on this box, 2026-12-09: `printf 'c8dac7aa5\nc8dac7aa5^{commit}\n0000…\n' \| git cat-file --batch-check` → `… commit 11722`, `… commit 11722`, `… missing` | fresh | O3 |
| PE-002 | sampled | `git rev-parse --path-format=absolute --git-common-dir` answers the clone's common `.git` from a linked worktree, so one path serves every worktree | `git 2.47.3` in this worktree, 2026-12-09 → `/home/agent/projects/agentic-workflow/.git` | fresh | O1 |
| PE-003 | sampled | `.agentic-workflow/` ignores every entry but the negated ones, so a `cache/` subdirectory never dirties a checkout | `git check-ignore -v .agentic-workflow/cache/corpus-measurements.json` → `.agentic-workflow/.gitignore:14:/*` | fresh | O6 |
| PE-004 | source-read | the corpus counters are a pure function of the file set the reader parses, which is why a measurement keyed by content (the pair of `docs` trees) may be reused across commits and checkouts | `packages/agentic-workflow/src/findings-corpus/index.mjs:586` (`buildCorpus`) and the module's own tree-keyed cache, `scripts/corpus-delta-check.mjs:743` | fresh | O1, O2 |
| PE-005 | sampled | at `c8dac7aa5` the real-tree case costs 704ms quiet and 7.3-8.2s at six concurrent suite runs beside two CPU hogs (load 2.7) against the 10000 ms bound, and six concurrent cold `--check` runs complete in 13.7-14.9s — the case is a function of how many sessions measure the same history at once | this session, 2026-12-09: six parallel `bun test scripts/corpus-delta-check.test.mjs` runs in this worktree and in a `mktemp` worktree at `origin/main`, real-tree case timed per run | fresh | O4 |
| PE-006 | source-read | the sweep resolves one commit per graph node through `resolveCommit`, and a `null` there aborts the whole leg with `the sweep failed: <sha> does not resolve to a commit` | `scripts/corpus-delta-check.mjs:1006` (`sweepRange.compare` → `measure.commit`) and `:144` (`resolveCommit`) | fresh | O3 |
| PE-007 | sampled | the cache is read before any measurement, keyed by the pair of directory trees the reader walks, so a second run over the same history scans nothing | `scripts/corpus-delta-check.mjs:766`–`:800` (`measurer.hit`/`remember`) and a warm `--check` run: 1.68 s against 1.80 s cold on a 99-commit range | fresh | O1 |

### Obligations

One row per normative behaviour, invariant, use case and required failure state.
Every row is `planned` at the cut and flips only on a foreground validator run
whose receipt lands where `required-evidence` says.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 · PE-002 · PE-004 · PE-007 | **The frozen failure's shared-cost leg:** a corpus measured in one worktree is the measurement every sibling worktree of the same clone reuses — the documented failing host runs two to five other gates from sibling worktrees | P2 | P2 | direct application (this session) | `bun test scripts/corpus-delta-check.test.mjs` exits 0 with `contract: a measurement made in one worktree answers the repository's sibling checkout` | the `E` line naming the case, the worktree run's scan tally and the sibling's `scans: []` | verified |
| O2 | S1 · S4 · PE-004 | A measurement recorded under a different corpus-reader digest is discarded, never trusted: the cache is shared by worktrees of *different branches*, so a branch that moves the reader's code must not confirm or refuse a delta from the sibling branch's numbers | P2 | P2 | direct application (this session) | `bun test scripts/corpus-delta-check.test.mjs` exits 0 with `contract: measurements from another reader digest are discarded, never trusted` | the `E` line naming the case and the loaded entry count (0) | verified |
| O3 | S2 · PE-001 · PE-006 | **The frozen failure's transient-read leg:** a commit whose `rev-parse --verify --quiet` answers nothing but whose object store answers `commit` by name resolves, so the sweep runs instead of failing `the sweep failed: <sha> does not resolve to a commit` | P3 | P3 | direct application (this session) | `bun test scripts/corpus-delta-check.test.mjs` exits 0 with `failure-path: a rev-parse that answers nothing for a present commit never reads as absent` | the `E` line naming the case and the passing verdict under the shim | verified |
| O4 | S3 · S4 · PE-005 | The real-tree case holds its declared budget inside the gate's pool under the documented failing condition, and the two carriers that declare that budget agree (the case's `timeout` and the allowlist row's `timeoutMs`) | P4 | P4 | direct application (this session) | `bun test scripts/corpus-delta-check.test.mjs` exits 0 under six concurrent runs, and `bun test scripts/run-root-suite.test.mjs` exits 0 | the `E` lines: the six concurrent runs' per-case times and the row-agreement assertion | verified |
| O5 | S1 · S4 | **No assertion is weakened:** every pre-existing case keeps its assertions and its expectations, and the check's verdicts on a clean tree and on each existing refusal are the ones they answered before | P1 | P1 | direct application (this session) | `git diff origin/main -- scripts/corpus-delta-check.test.mjs` touches no pre-existing case, and `bun test scripts/corpus-delta-check.test.mjs` exits 0 with 32 pre-existing cases still named | the `E` line with the case count and the diff's added-only hunks | verified |
| O6 | S1 · PE-003 | A check run is inert on the tree it judges: the cache lands in ignored state, so the pre-push hook never turns a clean checkout dirty | P2 | P2 | direct application (this session) | `bun scripts/corpus-delta-check.mjs --check` exits 0 and `git status --porcelain` prints nothing afterwards | the `E` line with both commands and exit 0 | verified |
| O7 | external-verify A2 · S3 | **Bounded claim takeover:** a claim entry that exists, is stale and cannot be removed (a stray file where the directory belongs) never stalls or crashes the check — the run answers, because coordination is an optimization and never a gate failure | P7 | P7 | direct application (this session) | `bun test scripts/corpus-delta-check.test.mjs` exits 0 with `failure-path: a claim entry the filesystem refuses never stalls the sweep` named | the `E` lines: the RED run (exit 1, the case killed at its 20000 ms spawn timeout) and the GREEN run (the case under 1 s) | verified |
| O8 | external-verify A1 · S4 | The budget row's `reason` cell describes the measurement the shipped check performs — no retired `git archive`-per-tree claim survives beside this unit's README, which says the opposite | P8 | P8 | direct application (this session) | `bun test scripts/corpus-delta-check.test.mjs` exits 0 with `contract: the budget row's reason cell names the measurement the check performs` named | the `E` line with the RED and the GREEN run | verified |
| O9 | external-verify A3 · S4 | The real-tree case's comment keeps the budget rule's qualifiers — the bound is re-measured with the row, never widened to taste, over the range every landed unit holds | P8 | P8 | direct application (this session) | `rg -q "never widened to taste" scripts/corpus-delta-check.test.mjs` exits 0 | the `E` line with both exit codes | verified |

## Triaged steps

> Pasted from `runner unit-route --triage 882-corpus-delta-timeout-bound` after
> the unit doc existed; the machine's block is authoritative and the lane never
> re-derives it.

```text
TRIAGE — 882-corpus-delta-timeout-bound (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/882-corpus-delta-timeout-bound
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/882-corpus-delta-timeout-bound/ (charter → docs/fix/882-corpus-delta-timeout-bound/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 882-corpus-delta-timeout-bound P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/882-corpus-delta-timeout-bound/status.md then dispatch_relay(packet: ".agentic-workflow/relays/882-corpus-delta-timeout-bound", leg: "1") as the final action · legs: 7 = 6 phases + 1 coherence review
```

The `relay-seam` question the block leaves open is answered by the owner's own
instruction for this change (L1): local, inline, no relay packet — the lane runs
the phases directly and hands the diff back (D1).

## Findings

No OPEN row: this unit runs no `review-change`/`audit-pr` cycle (owner
instruction, `## Log` L1); the owner is the external verifier and every finding
it reports comes back as one correction batch.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only. `L1` is the request verbatim; every later line carries one kind
token from `log-kind@1`.

- **L1** — 2026-12-09, the owner's instruction, verbatim:

  ```
  Apply to this repository: issue #882

  This is a **local, unpublished** workflow for changing agentic-workflow itself. The failure it prevents: the workflow judging its own surgery (unit fix-258 burned 12 review→fold cycles that way). Follow this order, every step:
  …
  ```

  The instruction's body is the caller's own protocol text, quoted in the
  session record; this line carries its operative clauses: resolve the intent
  from state before acting, freeze the ledgers before the first line of code,
  work inline (no `review-change`/`audit-pr`/fold cycle), fixtures before the
  real tree, RED before implementation, docs in the same change, and hand the
  diff back to the owner as the external verifier.
- **D1** — 2026-12-09, the owner's own instruction: this change is local and
  unpublished, so no relay packet is bootstrapped and the lane runs inline —
  `relay-seam: inline`, and the phases run directly in this session.
- **P1** — 2026-12-09, the unit was cut in `012a9927c` with the planning
  ledgers frozen (six obligations, seven evidence rows, five acceptance
  criteria), and the three reproducers were added alone in `c13547b1c`.
- **E1** — 2026-12-09, the RED run at `c13547b1c`: `bun test
  scripts/corpus-delta-check.test.mjs` · exit 1 · `0 pass`, `1 fail`, `1 error`
  — `SyntaxError: Export named 'measurementCachePath' not found`. The suite
  landed before the implementation it judges (IR4).
- **E2** — 2026-12-09, the frozen failure's shared-cost leg reproduced on the
  unchanged module (`c8dac7aa5`, in a `mktemp -d` scratch tree that was removed
  afterwards): the shipped check run in a linked worktree and then in the
  fixture's own checkout reported `worktree-scans=2 own-scans=2` and
  `cache-in-worktree=false` — the sibling re-measured the whole history, and the
  cache landed in the worktree, so no other checkout could ever reuse it.
- **E3** — 2026-12-09, the transient-read leg reproduced on the same module and
  the same kind of scratch tree, with a `git` shim answering nothing for exactly
  `rev-parse --verify --quiet <sha>^{commit}`: `bun scripts/corpus-delta-check.mjs
  --check --root <fixture> --base <rev>` · exit 1 ·
  `the sweep failed: ddc09cf… does not resolve to a commit` while
  `git cat-file -t ddc09cf…` answered `commit` — the issue's own symptom (S2).
- **E4** — 2026-12-09, `bun test scripts/corpus-delta-check.test.mjs` · exit 0 ·
  `35 pass · 0 fail`; the three new cases report
  `contract: a measurement made in one worktree answers the repository's sibling checkout`
  (own run: `scans: []`), `contract: measurements from another reader digest
  are discarded, never trusted` (loaded entries: 0) and `failure-path: a
  rev-parse that answers nothing for a present commit never reads as absent`
  (`verdict: PASS` under the shim). The 32 pre-existing cases are untouched
  (`git diff origin/main -- scripts/corpus-delta-check.test.mjs` shows added
  hunks only).
- **E5** — 2026-12-09, the loaded re-measure, cold and alternating `origin/main`
  (`c8dac7aa5`, in a `mktemp` worktree) against this branch in the same window
  at load 8-16, real-tree case timed per run: base `5388ms`, `8084ms`, `7452ms`;
  branch `3786ms`, `3604ms`, `2926ms` once a sibling had measured — and no
  measurable cold win when six sessions start together (shipped `--check`: base
  `13731-14869ms`, branch `14330-15915ms`). The issue's cost is redundancy plus
  contention, so the sharing alone is not enough.
- **E6** — 2026-12-09, the differential of the shipped check's machine payload,
  base versus head: `bun scripts/corpus-delta-check.mjs --json` on both sides ·
  exit 0 · `contract`, `ok`, `base`, `counts`, `files`, `failures` and the scan
  tallies identical; only `range.to` and `swept.to` moved, because this
  branch's own commits extend the range. No unrequested difference.
- **E7** — 2026-12-09, the issue's failing condition, six concurrent suite runs
  beside two CPU hogs with the clone's cache cleared first: before the claim,
  every run was killed at exactly the `10000ms` bound (`10000.17`, `10001.18`,
  `10002.66`, `10007.17`, `10009.19`, `10011.76` — six failures); with the claim
  (one session measures, the rest wait for the entries it publishes) the same
  protocol lands at `8809ms`, `9180ms`, `9299ms`, `9396ms`, `9449ms` — and no
  kill. Redundancy is gone; the winner's own cold sweep under six-way
  contention is what is left.
- **E8** — 2026-12-09, the cold-clone leg: shared cache removed, five CPU hogs
  (load 9.5-12), single run ×3 → `2588ms`, `1976ms`, `2112ms`, `35 pass · 0
  fail` each time.
- **E9** — 2026-12-09, the budget readers: `bun test
  scripts/run-root-suite.test.mjs` · exit 0 · `60 pass · 0 fail`;
  `bun test scripts/local-gate.test.mjs` · exit 0 · `71 pass · 0 fail`.
- **E10** — 2026-12-09, `bun scripts/corpus-delta-check.mjs --check` · exit 0 ·
  `verdict: PASS` at `7b99be6..c13547b` (101 commits swept), `findings 1205 ·
  reviewMarks 228` both measured and expected.
- **E11** — 2026-12-09, `bun packages/agentic-workflow/bin/agentic-workflow.mjs
  docs-generate --check` · exit 0 · `verdict: DRIFT` (`docs/ROADMAP.md: stale`,
  `docs/generated/units.md: stale`) because the hand-registered Fixes row's
  Notes cell is the emitter's: `runner docs-generate` rewrote it from
  `roadmap_summary:` and the projection gained this unit's row; the re-run of
  `--check` answered `PASS`.
- **E12** — 2026-12-09, the bound re-measured under E7's protocol (load 13.8,
  shared cache cleared, two CPU hogs, six concurrent runs): the real-tree case
  at `9798ms`, `10000ms`, `10050ms`, `10689ms`, `10923ms`, `11003ms`, every run
  `35 pass · 0 fail`, the suite `35.1s` inside its shared 120s wall. The
  declared bound moves to `30000ms` in both carriers — 2.7x the worst measure,
  the family standard for the spawn-per-case suites — and no assertion changed.
- **E13** — 2026-12-09, after the budget change: `bun test
  scripts/corpus-delta-check.test.mjs` · exit 0 · `35 pass · 0 fail`, suite
  `8.06s`; `bun test scripts/run-root-suite.test.mjs` · exit 0 · `60 pass`;
  `bun test scripts/local-gate.test.mjs` · exit 0 · `71 pass`.
- **E14** — 2026-12-09, the run's own footprint: the clone's cache directory
  holds `corpus-measurements.json` and nothing else (the claim is released), and
  this worktree carries no `.agentic-workflow/cache/` — the cache is the clone's,
  and neither checkout is dirtied by it.
- **E15** — 2026-12-09, the inertness receipt on a committed tree: `rm -rf
  <clone>/.agentic-workflow/cache` then `bun scripts/corpus-delta-check.mjs
  --check` · exit 0 · `verdict: PASS` at `7b99be6..4d0aae2` (105 commits), then
  `git status --porcelain` printed nothing and the cache directory held
  `corpus-measurements.json` alone — the claim released, no checkout dirtied.
- **P5** — 2026-12-09, `git push -u origin fix/882-corpus-delta-timeout-bound`
  rejected by the pre-push hook at `pi-node-compat`:
  `packages/pi-agentic-workflow/test/embed-profile-e2e.test.mjs` failed under
  the node leg because this shell exports `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*`
  and `NAN_API_KEY` — open issue #885's own defect (the suite passes `3 pass ·
  0 fail` with those five variables unset under `node --test`). Re-pushed with
  them removed so the gate's verdict is a function of the change, never of the
  host: the offline gate answered `PASS — 21 step(s) in 1505s` and the branch
  landed. The ambient-environment defect is #885's, recorded here so it is not
  rediscovered.
- **D3** — 2026-12-09, the PR was opened as
  [#903](https://github.com/gtrabanco/agentic-workflow/pull/903) with
  `Closes #882`; the roadmap row moves to `done · #903` (the merge gate and the
  row's removal stay the owner's).
- **P2** — 2026-12-09, the clone-wide, reader-namespaced, atomic cache and the
  `resolveCommit` repair landed in `4688fe3c3`; the claim that serializes six
  simultaneous sessions onto one measurement landed in `8f9fbc2f8`.
- **D2** — 2026-12-09, the red-first case-line rule counted the edited `test(…)`
  declaration (the budget moved from 10000 to 30000) as an added case line in a
  commit that also touched the implementation, so the pair failed. The commit was
  re-cut locally, before any push, into the implementation (`8f9fbc2f8`) and the
  budget declaration beside its suite (`fb09e4e67`) — the split the rule asks
  for; `bun scripts/red-first.mjs` answers `0 finding(s)` on the new history. The
  rewritten commits were never published (§IR2 governs published history, and
  nothing here left this worktree).
- **P4** — 2026-12-09, the budget re-measured and declared at `30000ms` in both
  carriers (the case's `timeout` and the allowlist row's `timeoutMs`), with the
  loaded conditions in the row's `measured` cell (`fb09e4e67`).
- **G1** — 2026-12-09, `bun scripts/local-gate.mjs` · exit 1 · FAILED at
  `crate-suite-bun`: `packages/agentic-workflow/test/doc.structure.test.mjs`
  `SUITE TIMEOUT` at its own declared `360000ms` suite bound (360.5s) with every
  assertion inside passing — the row's own recorded class ("the bound rides the
  box", re-measured on the 2026-12-04/05 loaded box past 240s twice). Measured on
  the same box: the suite standalone in this worktree 368.7s at load 18.6 (`19
  pass · 0 fail`), and the same suite at `origin/main` in a `mktemp` worktree
  291.6s at load 13 (`19 pass · 0 fail`, exit 0) — it is the load, and this unit
  touches nothing the suite reads.
- **G2** — 2026-12-09, `bun scripts/local-gate.mjs --only
  root-suite,corpus-delta-check,docs-generated-projection,unit-lineage,dimension-regression,skill-context-budgets,journal-carrier-check,log-immutability,secret-scan,temp-hygiene,tmp-gc,worktree-guard,version-parity-content,push-identity,identity-resolved,machine-ledger-commit,rigidity-review`
  · exit 0 · `root-suite: exit 0 in 597s`, `local-gate: PASS — 13 step(s) in
  597s` — the suites this change touches and their readers, with the corpus
  suite inside the same 4-worker pool that failed before this unit.

- **E16** — 2026-12-09, the correction batch's RED corpus, observed in a
  `mktemp -d` clone of this branch (removed afterwards): `bun test
  scripts/corpus-delta-check.test.mjs` · exit 1 · `35 pass · 2 fail` — the new
  `failure-path: a claim entry the filesystem refuses never stalls the sweep`
  case killed its child at the 20000 ms spawn timeout (the shipped `claim()`
  hung behind a stale file at the claim path) and `contract: the budget row's
  reason cell names the measurement the check performs` failed on the
  `git archive` match; `rg -q "never widened to taste"
  scripts/corpus-delta-check.test.mjs` · exit 1 — A3's reproducer.
- **E17** — 2026-12-09, the GREEN run in the same scratch after the batch:
  `bun test scripts/corpus-delta-check.test.mjs` · exit 0 · `37 pass · 0 fail`,
  the claim case at `307ms`.
- **E18** — 2026-12-09, the differential and the shared readers in scratch:
  `bun scripts/corpus-delta-check.mjs --check --json` on one fixture against
  head and against a `git archive c8dac7aa5` copy · exit 0 both · identical key
  sets and no differing values; `bun test scripts/run-root-suite.test.mjs` ·
  `60 pass · 0 fail`; `bun test scripts/local-gate.test.mjs` · `71 pass · 0
  fail`; `bun test scripts/invocation-drift.test.mjs` · `13 pass · 0 fail`.
- **F1** — 2026-12-09, external-verify A1 folded in `b627c99da`: the row's
  `reason` cell now names the `ls-tree` + `cat-file` measurement instead of the
  retired `git archive`-per-tree mechanism, and the new case pins it (the
  `measured` cell keeps its dated history; the corpus row's `reason` answers 0
  `git archive` matches).
- **F2** — 2026-12-09, external-verify A2 folded in `b627c99da`: `claim()`'s
  takeover is one bounded attempt — take over a stale claim once, and measure
  around an entry the filesystem will not hand over — instead of an unbounded
  recursion, so a stray file at the claim path can no longer hang the run under
  bun or overflow the stack under node; the carrier README's Claim bullet states
  the bounded takeover.
- **F3** — 2026-12-09, external-verify A3 folded in `b627c99da`: the real-tree
  case's comment carries the qualifiers again — "the range is every landed unit"
  and "re-measured with the row, never widened to taste" — beside the #882
  measurements.
- **D4** — 2026-12-09, external-verify A4 dispositioned `wontfix` here (the
  receipt's own authority): `packages/agentic-workflow/test/cli.help.test.mjs:153`
  is pre-existing — standalone `18 pass · 0 fail` at head, and a `git archive
  c8dac7aa5` copy fails the same class under the same loaded condition (four
  concurrent suite runs beside two CPU hogs: base `15-16 pass / 2-3 fail`, head
  the same, overlapping case names), so it is the crate suite's load class on
  this box, not this unit's corpus; route = its own unit if the owner wants it.
- **E19** — 2026-12-09, the batch's foreground verification in the worktree:
  `bun test scripts/corpus-delta-check.test.mjs` · exit 0 · `37 pass · 0 fail`;
  `bun scripts/corpus-delta-check.mjs --check` · exit 0 · `verdict: PASS` at
  `7b99be6..b627c99` (111 commits swept); `bun test
  scripts/run-root-suite.test.mjs` · `60 pass · 0 fail`; `bun test
  scripts/local-gate.test.mjs` · `71 pass · 0 fail`; `bun test
  scripts/invocation-drift.test.mjs` · `13 pass · 0 fail`; `rg -q "never widened
  to taste" scripts/corpus-delta-check.test.mjs` · exit 0; `bun
  packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` ·
  exit 0 · `verdict: PASS` (the suite's real-tree case publishes the clone's
  ignored cache, the pre-existing behaviour O6 pins).
- **G3** — 2026-12-09, `bun scripts/local-gate.mjs --only
  root-suite,corpus-delta-check,docs-generated-projection,unit-lineage,dimension-regression,skill-context-budgets,journal-carrier-check,log-immutability,secret-scan,temp-hygiene,tmp-gc,worktree-guard,version-parity-content,push-identity,identity-resolved,machine-ledger-commit,rigidity-review`
  · exit 0 · `root-suite: exit 0 in 657s`, `local-gate: PASS — 13 step(s) in
  657s`, and `unit-lineage` re-read the unit doc as `obligations declared (9)` —
  the suites this change touches and their readers, after the correction batch.
- **G4** — 2026-12-09, the delivered head pushed: five `git push` attempts
  through the pre-push hook (box load 2–18, sibling sessions running their own
  gates). Four attempts red on suites this diff does not touch —
  `doc.structure.test.mjs` `SUITE TIMEOUT` at its own 360 s bound ×3,
  `journal.write.test.mjs` node leg 120.5 s vs 120 s ×1,
  `cli.help.test.mjs` ×1, `roadmap-settle.test.mjs` ×1 (the corpus step itself
  green in every attempt once the quiet window came) — and the fifth, at load
  ≤ 3 with `AGENTIC_WORKFLOW_GATE_JOBS=1` and the #885 env scrub, answered
  `local-gate: PASS — 21 step(s) in 1113s` and landed
  `9b9262850..53d41bb99`. Every red is base-identical and standalone-green;
  the four are routed to #840's Constraint 2 (triage comments posted on #882,
  #840 and #885, 2026-12-09).
- **P9** — 2026-12-09, the push landed and the branch is current with its
  remote: `9b9262850..53d41bb99  fix/882-corpus-delta-timeout-bound ->
  fix/882-corpus-delta-timeout-bound`, fast-forward, linear, no rebase, no
  merge commit; `origin/main` had not moved, so no integration was needed.

## Next

The correction batch on the 2026-12-09 EXTERNAL VERIFY — A1-A3 folded, A4
dispositioned by D4 — landed in `eb67eb738` + `b627c99da` and is **pushed**
(`53d41bb99`, G4/P9). It awaits the owner's
**delta re-verify** on [#903](https://github.com/gtrabanco/agentic-workflow/pull/903).
The four sibling-suite budget reds observed while pushing are triaged and
cross-referenced: their home is #840's Constraint 2 (push-gate wall), not this
unit; #885's ambient-env trigger was re-confirmed on this box the same day.

## References

- Issue [#882](https://github.com/gtrabanco/agentic-workflow/issues/882) — the
  request this unit closes.
- `scripts/findings-corpus.test.mjs` and `scripts/corpus-delta-check.mjs` — the
  pin and the check (issues #799, #818).
- `.agentic-workflow/corpus-deltas/README.md` — the carrier's own contract,
  including the base-compaction trigger the issue cites.

## Branch

`fix/882-corpus-delta-timeout-bound`

## Depends on

Empty — independent.

## Regression scope

What previously-working behaviour must NOT break.

| Scenario | Verified by |
|---|---|
| A delta whose declared counts the scanner does not reproduce still refuses, naming both numbers | `bun test scripts/corpus-delta-check.test.mjs` (`a declared delta that the tree confirms passes, and the same tree without it fails`, the digests case, the net-zero pair case) |
| The per-commit sweep still refuses a movement no delta declared, at the commit that made it | `bun test scripts/corpus-delta-check.test.mjs` (`a net-zero undeclared pair between the endpoints is refused, naming the commit`) |
| A carrier the walk cannot read still refuses closed instead of escaping | `bun test scripts/corpus-delta-check.test.mjs` (`a carrier the walk cannot read refuses closed instead of escaping`) |
| The gate's `pushBase` shape (`--root`, `--base`, `--remote`) still parses | `bun test scripts/corpus-delta-check.test.mjs` (`the gate's pushBase shape parses`) |
| The allowlist reader still refuses a malformed row | `bun test scripts/run-root-suite.test.mjs` |
