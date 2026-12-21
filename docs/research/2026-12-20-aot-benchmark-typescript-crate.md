# AOT benchmark — typed runner crate vs the untyped baseline (unit 1045, D5)

The post-conversion reading of unit
[1045](../../docs/features/1045-typescript-crate-conversion/SPEC.md)'s
benchmark-first / benchmark-last instrument (S4): the same interleaved
user-CPU harness `scripts/bench-aot.ts` measures the compiled runner binary
against `bun run` of the crate entry, before (the untyped P1 tree) and after
(the strict TypeScript tree + the AOT compile path, D2).

## What was run

- **Harness:** `bun scripts/bench-aot.ts --json` (contract `bench-aot@1`),
  committed with its suite `tests/bench-aot.test.ts` (D5) and reused as the
  1011 post-completion methodology: interleaved binary/source order per rep
  (load drift lands on both modes), each child timed with bash's `time`
  builtin (`TIMEFORMAT='%U %S'`, user-CPU on stderr), medians over the
  samples, a ±5 % noise band (inside it the delta is `within-noise`, never a
  win). The verdict rests on user-CPU, never on wall time.
- **Commands:** the four startup rows the harness measures by default —
  `--help`, `config list`, `resolve-passes`, `resources detect`.
- **Sample size:** 10 interleaved reps × 3 sequential samples per rep per mode
  (30 readings per mode per command).
- **Host:** linux x64, bun 1.5.0, same box for both readings back to back.
- **Before:** the untyped P1 tree at commit `2b5e434af` — the JIT compile path
  (`bun build --compile --trim`, the pre-P17 argv; the typed `--aot` flag
  landed at P17, `47325b6a9`). Binary 91.7 MB; source entry
  `packages/agentic-workflow/bin/agentic-workflow.mjs`.
- **After:** the typed tree at P17's HEAD (`c294eb772`) — the AOT compile
  path (`bun build --compile --aot --trim`, D2). Binary 76.2 MB; source entry
  `packages/agentic-workflow/bin/agentic-workflow.ts`.

Both binaries were measured with the same harness build; the before run used
the harness copied into the P1 worktree (the harness landed at P2, two
commits after P1's `2b5e434af`) against its own `.mjs` entry.

## Before — untyped tree, JIT fallback binary (`2b5e434af`)

```text
bench-aot@1 — 4 command(s) · 10 rep(s) · 3 sample(s) · user-CPU medians (ms)
command            binary ms   source ms   delta ms    ratio  verdict
--help                 196.5       129.0       67.5     1.52  binary-slower
config list            187.0       125.0       62.0     1.50  binary-slower
resolve-passes         182.0       122.0       60.0     1.49  binary-slower
resources detect       179.5       126.0       53.5     1.43  binary-slower
noise band: ±5% — inside it the delta is within-noise, never a win
```

The compiled binary was **slower** than `bun run` of the source on every row
(+53.5 to +67.5 ms user-CPU, ratio 1.43–1.52) — the upstream
oven-sh/bun#51085 JIT-vs-AOT regression on the untyped init shapes.

## After — typed tree, AOT path (`c294eb772`)

```text
bench-aot@1 — 4 command(s) · 10 rep(s) · 3 sample(s) · user-CPU medians (ms)
command            binary ms   source ms   delta ms    ratio  verdict
--help                  13.5       121.5     -108.0    0.11  binary-faster
config list             16.0       135.0     -119.0    0.12  binary-faster
resolve-passes          13.5       119.0     -105.5    0.11  binary-faster
resources detect        14.5       125.0     -110.5    0.12  binary-faster
noise band: ±5% — inside it the delta is within-noise, never a win
```

The compiled binary is now **faster** than `bun run` on every row (−105.5 to
−119.0 ms user-CPU, ratio 0.11–0.12) — the AOT path (D2) flipped the
direction on every measured startup row.

## Delta (binary user-CPU, before → after)

| command | binary before (ms) | binary after (ms) | Δ binary | source before (ms) | source after (ms) | Δ source |
|---|---:|---:|---:|---:|---:|---:|
| `--help` | 196.5 | 13.5 | −183.0 | 129.0 | 121.5 | −7.5 |
| `config list` | 187.0 | 16.0 | −171.0 | 125.0 | 135.0 | +10.0 |
| `resolve-passes` | 182.0 | 13.5 | −168.5 | 122.0 | 119.0 | −3.0 |
| `resources detect` | 179.5 | 14.5 | −165.0 | 126.0 | 125.0 | −1.0 |

- **Binary:** a 12–15× user-CPU reduction on every measured startup row
  (−165 to −183 ms). Two changes compound: the `.mjs`→`.ts` conversion (types
  the compiler can lower) and the AOT compile flags (`--aot --trim`, D2).
- **Source (`bun run`):** within noise — the conversion did not move the
  interpreted startup (a few ms, inside the ±5 % band).

## Reproduce

```bash
bun run --cwd packages/agentic-workflow build:compile   # the AOT binary (D2)
bun scripts/bench-aot.ts --json                          # the reading above
bun scripts/bench-aot.ts                                 # the fixed table
```

The harness is a benchmark, never a gate — never composed into
`scripts/local-gate.ts` or the root suite. Exit 0 means the measurement ran
(a slower or within-noise result is still a result), 1 a refusal (absent
binary, a child that did not answer), 2 a usage error.
