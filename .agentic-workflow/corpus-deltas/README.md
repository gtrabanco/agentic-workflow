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

For each delta the check measures the scanner at both of its commits
(`git archive <sha> docs` into a temp tree → `buildCorpus`) and requires the
measured difference to equal the declared counts — a declared `+3` where the
scanner measures `+2` is refused naming the counter, the delta file and both
numbers. It then requires `base + Σ deltas` to equal the measured tree at `HEAD`:
a counted corpus change with no declared delta is refused the same way, which
keeps the exact-equal property the frozen block held, now computed.

A delta commits and pushes in the same breath as the event it declares: a delta
whose `before` commit your branch left out is refused, because the scanner
cannot reproduce an event whose history the push does not carry.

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

## Non-goals

This carrier generalizes nothing. Other exact-equal pins (context budgets,
tier-cost tables) keep their own pin until their own unit moves them, and the
shared-merge class registry is deliberately not extended — disjoint new files need
no merge driver.
