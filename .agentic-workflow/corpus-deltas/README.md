# corpus-deltas — the declared corpus pin

The findings corpus (`docs/**` SPEC `## Findings` tables and legacy
`review-findings.md` ledgers) used to be pinned by a frozen exact-equal block
inside `scripts/findings-corpus.test.mjs`: every unit that persisted, folded or
reviewed findings edited the same four numbers, so two units in flight rewrote
the same lines and every integration resolved the same conflict.

The pin is now **data plus arithmetic**:

```text
expected(counter) = base.counts[counter] + Σ deltas[*].counts[counter]
```

`scripts/corpus-delta-check.mjs` verifies it on every push, and
`scripts/findings-corpus.test.mjs` asserts it at runtime. Neither file mentions a
count: a corpus-moving event is declared once, in its own file, and the number
follows.

## Layout

```text
.agentic-workflow/corpus-deltas/
  base.json                                        the frozen starting point
  deltas/<YYYYMMDD>-<unit>-<event>-<n>.json        one file per event
```

`base.json` is the only place a literal count lives, and it exists once: the base
re-freezes through deliberate unit work, never edits. A unit moves it for one of
the sanctioned reasons — a declared event whose range precedes the frozen sha,
or a compaction (below). Both rewrite `sha` to a commit whose counts the scanner
measured and record the why beside the change; the deltas' own `before`s must
stay inside the base for the range rule to accept them.

A merge does not re-freeze it. A commit that entered the range from a lineage cut
**before** the frozen sha never saw those counts, so the sweep judges it against
the corpus at its own **divergence point** (`git merge-base`) rather than against
the base, and counts it in `swept.offLineage` — measured and reported, never
refused for a movement it could not have made. A real movement inside that branch
still refuses, against that same baseline, cancelling pair included. What still
requires a re-freeze is exactly the sanctioned pair above: a declared event whose
range precedes the frozen sha, or a compaction.

```json
{ "contract": "corpus-delta@1", "sha": "<full commit sha>", "counts": { "findings": 1197, "reviewMarks": 209 } }
```

## Declaring a delta

When a unit's work persists a finding row, folds one, or records a review mark,
write **one new file** — never edit the base, never edit another unit's file:

```json
{
  "contract": "corpus-delta@1",
  "unit": "801-delta-corpus-pins",
  "event": "persist",
  "before": "<sha of the commit before your event>",
  "after": "<sha of the commit that carries your event>",
  "counts": { "findings": 2, "reviewMarks": 1 },
  "rowDigests": [{ "file": "docs/features/801-delta-corpus-pins/SPEC.md", "digest": "<12-hex row digest>" }],
  "rationale": "why the corpus moved — the unit, the event and the evidence"
}
```

The closed sets, all fail-closed at the gate (a missing, unknown or mistyped
field is a `CORPUS DELTA REJECTION` naming the file and the field):

| Field | Contract |
|---|---|
| `contract` | exactly `corpus-delta@1` |
| `unit` | the unit slug that owns the event |
| `event` | one of `persist`, `fold`, `review` |
| `before` / `after` | the two commits the event spans; both must resolve |
| `counts` | exactly `findings` and `reviewMarks`; each an integer — for a `persist` or `review` event non-negative, for a `fold` event negative on the counter whose rows leave the pin (the base's own counts stay absolute, never signed) |
| `rowDigests` | optional; `{ file, digest }` pairs, each digest a row of that file at `after` |
| `rationale` | non-empty prose — the unit, the event and why the counters moved |

The counters are the two the pin asserts (D3): the scanner measures more, but a
delta declares only what it pins. An event that moves neither counter still
declares — a `0`/`0` delta records the event.

### Disjoint by construction

The filename owns the event: `<YYYYMMDD>-<unit>-<event>-<n>.json`. Two units
never collide because the unit slug is in the name, and one unit's two events of
the same kind are separate files because of the ordinal. The check refuses a name
that disagrees with the delta's own `unit`, `event` or sort position.

`n` is the delta's **1-based ordinal within its own `unit`+`event` namespace** —
every first persist is `1`, every later one the next integer, with no hole and
no repeat. Another unit's earlier-sorting file never renumbers yours: the
ordinal is counted inside the namespace the unit slug and the event own, never
against the directory's global sort. The check refuses a name that disagrees
with the delta's own `(unit, event, ordinal)` sequence; declare an event by
creating the next file, and adding a file never renames or edits an existing
one.

### How verification works

For each delta the check measures the scanner at both of its commits — the two
directories the reader walks are listed once and every file it opens is fetched
in one `cat-file` batch, so no temp tree and no `git archive` are involved — and
requires the measured difference to equal the declared counts — a declared `+3`
where the scanner measures `+2` is refused naming the counter, the delta file and
both numbers. It then requires `base + Σ deltas` to equal the measured tree at
`HEAD`: a counted corpus change with no declared delta is refused the same way,
which keeps the exact-equal property the frozen block held, now computed.

Two endpoints are not enough, so the check also
sweeps every commit of its verification range (issue #818). At each commit it
asks the same arithmetic the head leg asks — `base.counts` plus every declared
delta whose `after` that commit already carries — and refuses the commit whose
scanner measurement is not that number:

```text
1edc5fc: the scanner measures findings 1197 · reviewMarks 209 but the carrier
accounts for findings 1198 · reviewMarks 209 at this commit (the base plus every
declared delta realized by it) — a corpus movement no delta declared
```

That is the leg the endpoint comparisons cannot reach: a `persist` commit that
drops a row (`−1`) and a `fold` commit that re-lands it (`+1`) cancel out of
both `base + Σ deltas` and the deltas' own intervals, yet the corpus did move
twice and owed two declarations. The sweep refuses the dip where it happened and
names the commit. The range starts at the later of the push base (`--base`, the
value the pre-push hook hands every range-bound step) and the carrier's own
`base.sha`: a commit the frozen base already counts is the base's own history,
never an event a later push owes.

A refusal also names the **authoring path** (issue #884). Beside the commit and
the two counters, a refused commit's line lists the carrier file(s) whose
open-finding count moved between that commit and its parent, and how many rows
each gained or lost:

```text
1bf5a74: the scanner measures findings 5 · reviewMarks 1 but the carrier
accounts for findings 2 · reviewMarks 1 at this commit (…) — a corpus movement
no delta declared; the authoring path: docs/features/801-fixture/SPEC.md +3
(open finding rows at this commit vs its parent)
```

so the refusal points at the `## Findings` table that owes the declaration
instead of leaving the unit to guess which edit caused it. The attribution is
best-effort and additive: a movement it cannot attribute — an unresolvable
parent, or a review-marks-only move — keeps the plain text, and the pass path
(emitting no refusal) prints nothing new.

The sweep costs one scanner run per **distinct `docs` tree**, never per commit:
the tree id (`git rev-parse <sha>:docs`) is the whole input the scanner reads, so
a commit that leaves the documentation alone — or a merge that lands on a tree
already measured — is answered from the memo. A range that starts at the carrier
base therefore costs the same or less than the compaction threshold it feeds.

A delta commits and pushes in the same breath as the event it declares: a delta
whose `before` commit your branch left out is refused, because the scanner
cannot reproduce an event whose history the push does not carry.

## The measurement cache

A push re-measures the same history every time, and the reader's answer is a
function of the files it parsed, so the measurements are cached — one file per
clone, not per worktree (issue #882: the failing host ran two to five other gates
from sibling worktrees, and each of them paid the same sweep cold).

- **Location.** The clone's own checkout, never the worktree's: the common
directory git reports (`git rev-parse --path-format=absolute --git-common-dir`),
with `.agentic-workflow/cache/corpus-measurements.json` beside it. That directory
is ignored (`.agentic-workflow/.gitignore`), so a run is inert on the tree it
judges and a linked worktree answers from what a sibling already measured.
- **Namespace.** Every entry is keyed by the corpus reader's own source digest —
its relative import closure under `packages/agentic-workflow/src`. A worktree on
a branch that moves the reader's grammar therefore keeps its own numbers, never
answering another branch's measurement; a namespace this reader did not produce
is left on disk for its own runs and never read.
- **Write.** The writer re-reads what is on disk, adds its own entries and renames
the file into place, so concurrent sessions neither discard each other's entries
nor read a torn file. A cache that cannot be read or written is a cold cache,
never a gate failure: the measurement is the truth, the cache is the shortcut.
- **Claim.** Sessions that start together would still measure the same trees
beside each other, so a sweep takes a claim (`corpus-measurements.json.claim`, an
atomic directory) before it measures: the first session measures and publishes,
the rest wait for the entries instead of repeating the sweep. A claim older than
five minutes belongs to a session that died and is taken over, and a wait longer
than 45 seconds measures anyway — coordination is an optimization, never a
refusal. The takeover itself is bounded: a claim entry the filesystem will not
hand over — a stray file where the directory belongs — is measured around rather
than waited on, so a claim can never stall a run.

The cache is disposable — deleting it costs the next run one sweep and changes no
verdict.

## Base compaction

Compaction is the one deliberate mutation: absorb the accumulated deltas into a
new `base.json` — measure once at the chosen commit, write its counts and sha,
delete the absorbed delta files — so `deltas/` starts empty again.

**When.** Compact when `deltas/` exceeds **24 files**, or when the gate step's own
run time exceeds its seconds budget on a developer machine (the check measures two
trees per delta). The count is the mechanical trigger; the timing is the one that
fires first on a slow box.

**How, and by whom.** Compaction is ordinary unit work, never maintenance of a
passing unit: one unit, one PR, its own evidence (`base.json` before and after,
the absorbed delta list, the gate run), and its own decision when the threshold
disagrees with reality. A unit that finds the threshold crossed records it in its
doc and takes the compaction as a task — it never folds the counts into the base
silently inside an unrelated change.

**Where the base sits.** A compaction's `base.sha` must be a commit **at or after**
every event it absorbs, carrying the counts the scanner measures there. The deltas
absorbed are evidence of movements that already happened; freezing a base at an
earlier commit with the later counts states a starting point that was never a
state — and the per-commit sweep refuses it at that very sha
(`the scanner measures … but the carrier accounts for … at this commit`).
`b357c08a5` compacted 18 deltas into `sha = e9e552671` with counts measured at
`HEAD`, which is the shape this rule forbids; unit 818 re-froze the base at
`360e897cc`, the commit after every absorbed event, with the same counts.

## Non-goals

This carrier generalizes nothing. Other exact-equal pins (context budgets,
tier-cost tables) keep their own pin until their own unit moves them, and the
shared-merge class registry is deliberately not extended — disjoint new files need
no merge driver.
