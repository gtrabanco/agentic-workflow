# External verify — fix/882-corpus-delta-timeout-bound

Date: 2026-12-09 · base `c8dac7aa5` (`origin/main`, merge-base) · head `9b9262850` ·
first receipt for this unit — no prior `EXTERNAL VERIFY` block or review verdict in the
unit dir, so this is a **full verdict, once**.

Read-only run: no `git commit`, `git push`, branch creation, forge mutation or code edit.
The only file written is this receipt. Every command under review that can write — the
shipped `--check`, which publishes the clone's measurement cache, and the suite whose
real-tree case runs it — executed in a `mktemp -d` clone (`/tmp/ev882-a9ZM7o`, with its
own `.git`, removed after the run), never against the live worktree: `git status --porcelain`
on the live worktree was empty before and after, and the clone's
`.agentic-workflow/cache/corpus-measurements.json` (mtime 09:07, before this session)
was not touched. Base-side proofs ran against a `git archive c8dac7aa5` copy in the same
scratch. No mutation path introduced by the change was executed outside scratch.

```text
EXTERNAL VERIFY — base: c8dac7aa5 · head: 9b9262850
Blockers: 0 — none; every S# re-runs green here and both defects found are pre-existing at base or unreachable in normal operation (A1, A4 / A2 below)
Advisories: 4 — A1 scripts/test-timeout-allowlist.json:83 the row's `reason` cell still says the real-tree case "pays one 'git archive | tar' per distinct docs tree", the mechanism #896 retired before this base; same text at base → pre-existing, but this change edited the row's other two cells and rewrote the README to say the opposite (scripts/corpus-delta-check.mjs:409) — smallest action: refresh that one sentence to the ls-tree/cat-file measurement. A2 scripts/corpus-delta-check.mjs:777-795 `claim()`'s stale-takeover recurses without a bound when the claim entry exists, is older than CLAIM_STALE_MS and cannot be rmdir'd (file / dangling symlink / non-empty dir at `<cache>/corpus-measurements.json.claim`): unmodified bytes under bun hang (exit 124 at 60s, no output), an fs-hook trace under node shows ~7 700 futile mkdir/stat/rmdir cycles and a debug copy surfaced `the sweep failed: Maximum call stack size exceeded` (exit 1) — change-caused (base has 0 `claim` matches) but the trigger state is produced by no shipped code or normal workflow, so advisory not blocker; smallest action: attempt the takeover once and fall through to measuring when rmdir fails, never recurse. A3 scripts/corpus-delta-check.test.mjs:652-665 the rewritten real-tree comment drops the qualifiers "the bound is re-measured with the row, never widened to taste" and "the range is every landed unit"; the rule itself survives in SPEC S4 and the allowlist `measured` cell → prose. A4 packages/agentic-workflow/test/cli.help.test.mjs:153 the full gate's red (`config's closed registry failure…` expected exit 2, got 1) — standalone 18 pass · 0 fail at head, and base reproduces the same class under the same loaded condition (4 concurrent suite runs + 2 CPU hogs: base 15-16 pass / 2-3 fail, head 15-16 pass / 2-3 fail, overlapping case names) → pre-existing load sensitivity, not change-caused.
Sibling sweep: 1 surviving mention — scripts/test-timeout-allowlist.json:83 (A1, present at base); clean elsewhere: `loadCache`/`saveCache` survive only in this unit's own retrospective prose (base tree 2 / head tree 2 per name, the Retirements claim reproduces), the README and the script now state "no temp tree and no `git archive`", `timeout: 10000` survives only in an unrelated suite, no per-worktree cache claim survives.
Completeness: S1–S4 resolved — S1 → P1/P2/P3/P6, S2 → P1/P3/P6, S3 → P4/P5/P6, S4 → P4/P6, each with a validator re-run here; obligations O1–O6 all `verified` and re-run green (O1/O2/O3 by the suite plus the independent probes below, O4 by six concurrent runs + `run-root-suite.test.mjs`, O5 by the added-only diff and the 32→35 case count, O6 by `--check` + empty porcelain + `check-ignore`); open ids: none. P6's full-gate validator reds only on A4 (recorded disposition: G1, the unit's Known pre-existing issues, and A4's base-side run above); the three package-compat steps the bail never reached (`pi-node-compat`, `pi-compat-guard`, `schema-node-compat`) cover packages this diff does not touch, and `pi-node-compat`'s ambient-env class is issue #885 (P5).
Spot check: bun test scripts/corpus-delta-check.test.mjs → match (35 pass · 0 fail, exit 0 — the same counts E4/E13 report; the second reported command, G2's gate subset, also matches: `local-gate: PASS — 13 step(s) in 585s` against the reported 597s)
Verdict: VERIFIED
```

## Declared commands re-run (command → observed)

| command | observed |
|---|---|
| `bun test scripts/corpus-delta-check.test.mjs` | exit 0 · `35 pass · 0 fail` · suite 5.2–9.2 s (E4/E13 match) |
| `bun scripts/corpus-delta-check.mjs --check` | exit 0 · `verdict: PASS` · `swept: 109 commit(s) 7b99be6..9b92628`; afterwards `git status --porcelain` empty and the only new bytes are the ignored `cache/corpus-measurements.json` (O6/E15; `git check-ignore` → `.agentic-workflow/.gitignore:14:/*`) |
| `bun test scripts/run-root-suite.test.mjs` | exit 0 · `60 pass · 0 fail` (E9) |
| `bun test scripts/local-gate.test.mjs` | exit 0 · `71 pass · 0 fail` (E9/E13) |
| `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` | exit 0 · `verdict: PASS` (3 files, roadmap unchanged — P5/E11) |
| `bun scripts/red-first.mjs` | exit 0 · `43 pair(s) · 0 finding(s)` (D2) |

## Own probes (derived from the S# wording, not the change's own cases)

Each ran against head and against the `git archive c8dac7aa5` copy, in scratch:

- **S2** — my own fixture plus a `git` shim failing exactly
  `rev-parse --verify --quiet <full-sha>^{commit}` for a commit `git cat-file -t`
  answers `commit` for: head → `exit 0 · verdict: PASS`; base → `exit 1 ·
  CORPUS DELTA REJECTION — the sweep failed: e567adcd… does not resolve to a commit`
  (the issue's own symptom). Base side proves the repair is change-caused.
- **S1/AC1** — my own fixture (two corpora, one declared delta) run in a linked
  worktree and then in the fixture's own checkout: head → worktree `scans = 2`,
  own checkout `scans = 0`, cache file in the clone's checkout and none in the
  worktree; base → own checkout `scans = 2` (it re-measures) and a per-worktree
  cache file. The scan tally is the measurer's own, not the cache file.
- **AC2/O2** — my own probe: a cache seeded with a foreign reader's namespace
  carrying `findings 999 · reviewMarks 999` → head `verdict: PASS` (never
  trusted) while the foreign entry survives on disk beside this reader's own entry
  (merge-on-write keeps the sibling namespace).
- **S3/AC4/O4** — six concurrent `bun test scripts/corpus-delta-check.test.mjs`
  with the clone cache cleared, on this 6-CPU box at load 6–8 (sibling sessions'
  gates): 6/6 `exit 0`, `35 pass · 0 fail` each, real-tree case
  `5599/5899/7089/5974/6239/6955 ms` inside the declared `30000`, suite walls
  `26.8–27.1 s` inside the shared 120 s wall; allowlist `timeoutMs` 30000 equals
  the case's own `timeout` 30000 (AC4's agreement clause). The box's own load,
  not artificial hogs, was the loaded condition — recorded here as run.
- **S4/AC5/O5** — `git diff origin/main -- scripts/corpus-delta-check.test.mjs`
  removes only the `timeout: 10000` declaration line and comment lines (no
  assertion edited, no case deleted or narrowed); case count `32` at base → `35`
  at head (3 new); `--check` on a committed tree leaves it clean.
- **Negative probe** — `--base 0000…0000` still refuses (`exit 1`, naming the
  sha): no explicit option is silently accepted, and no refusal was weakened.
- **Machine payload differential** — `--check --json` on one fixture, base vs
  head: identical key set, only `scans` differs (base `1`, head `0`) — the
  intended change, no unrequested output movement.
- **Frozen criteria** — `ac-hash` re-derives (`sha256` of the `## Acceptance
  criteria` body + trailing newline) → `cd28081c…` matches the frontmatter.

## Gate (P6's validator)

- G2's recorded subset command → `local-gate: PASS — 13 step(s) in 585s`
  (reported `597s`) — match, suites this change touches green inside the pool.
- Full `bun scripts/local-gate.mjs` (env scrubbed per P5): steps 1–17 `exit 0`,
  including `root-suite: exit 0 in 672s` (157 script suites) and
  `doc.structure` passing at `233.9s` (G1's disclosed red did not recur); red at
  `crate-suite-bun` on `packages/agentic-workflow/test/cli.help.test.mjs`
  (A4). The bail left `pi-node-compat`, `pi-compat-guard` and `schema-node-compat`
  unrun — disclosed above, packages untouched by this diff.
- Method note: two of my own early scratch runs reported reds that were my
  scaffolding, not the change — `local-gate.test.mjs`'s three `--jobs`/`--json`
  cases because untracked `node_modules` *symlinks* (git ignores the directory
  pattern only) were counted as shipped content by `version-parity-content`, and
  `typescript-patterns` for a missing pinned `tsc`. Both were scratch wiring
  defects, fixed with real (gitignored) directories; the suites then answered
  `71 pass` and `17 pass`. No live-tree command was executed at any point.

Findings that need code are routed to `/aw-local-apply` (A1–A4 above, each with
its smallest action); this receipt is the only file this verification wrote.

---

## Addendum — 2026-12-09, correction batch (request verbatim: "triage and fix those that deserve to fix but understand the context before fix and check you haven't broke another different thing")

Triage of the four advisories: **A1–A3 fixed**, **A4 dispositioned `wontfix`**
(`D4` in the unit doc — pre-existing, base-reproduced under load, another
suite's class, not this unit's corpus). Commits: `eb67eb738` (the RED tests
alone) → `b627c99da` (the implementation and the prose).

- RED, in a `mktemp -d` clone of the branch (removed afterwards): `bun test
  scripts/corpus-delta-check.test.mjs` · exit 1 · `35 pass · 2 fail` — the claim
  case killed its child at the 20000 ms spawn timeout behind a stale file at the
  claim path, the reason-cell case failed on the `git archive` match, and
  `rg -q "never widened to taste" scripts/corpus-delta-check.test.mjs` · exit 1.
- GREEN, same scratch: · exit 0 · `37 pass · 0 fail`, the claim case at `307ms`.
- Differential: `bun scripts/corpus-delta-check.mjs --check --json` on one
  fixture, head vs a `git archive c8dac7aa5` copy · exit 0 both · identical key
  sets, no differing values.
- Foreground re-runs in the worktree: corpus suite `37/0`; `--check` · exit 0 ·
  `verdict: PASS` at `7b99be6..b627c99` (111 commits); `run-root-suite.test`
  `60/0`; `local-gate.test` `71/0`; `invocation-drift.test` `13/0`;
  `docs-generate --check` · `verdict: PASS`; `unit-lineage` · `obligations
  declared (9)`; gate subset `local-gate: PASS — 13 step(s) in 657s`
  (`root-suite: exit 0 in 657s`); `red-first` · `0 finding(s)`.

Obligations `O7`–`O9` flipped `verified` on those runs (`E16`–`E19`, `F1`–`F3`,
`D4`, `G3` in the unit doc's `## Log`). The verdict above stands as the
receipt's full verdict for base `c8dac7aa5` / head `9b9262850`; this batch is the
delta on top of it, awaiting the owner's delta re-verify at `b627c99da`.
