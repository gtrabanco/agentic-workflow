# Anti-pattern detectors — the mechanical rules

Read by `skills/performance-patterns/SKILL.md`. Every row is **mechanical**: a
regular expression over source text, applied by
`bun scripts/perf-benchmarks.mjs --scan <paths…>`, which is why the rules carry
no judgment and no "looks suspicious". The catalogue each rule points at is
[`PATTERNS.md`](PATTERNS.md), and the numbers live there, never here.

`signal` is this catalogue's own advisory label (`Warning`, `Info`) and is **not**
the review pack's `Sev` ladder — those tokens (`BLOCKER`, `CRITICAL`, `WARNING`,
`SUGGESTION`) stay owned by `skills/review-implementation/references/CLASSIFY.md`,
and a finding a reviewer raises uses the ladder, never this column.

`bun scripts/perf-benchmarks.mjs --check` compiles every detector below: a rule
that does not compile fails the push, so a broken sweep cannot pass for a clean
one. Compiling is not the whole contract: a cell that excludes a form must not
report it, and a cell that names a shape must see that shape — the suite pins
both behaviours beside the compilation.

**What a hit means.** Every detector is a text pattern, so R1–R3 report the
occurrence wherever it appears — a regex cannot tell a hot path from a cold one,
a three-element array from a 200 000-element one, or a nested loop from a
top-level line. Those qualifiers in the request's table are the half a sweep
cannot answer; the reviewer applies them against the catalogue before anything is
changed. A hit is where to look, never a verdict.

| rule | detector | signal | what to do |
|---|---|---|---|
| R1 | `/readFileSync\([^)]*,\s*["']utf8["']\)/u` | Warning | the UTF-8 read is measured *faster* than the Buffer form on this repository's runtimes (P10) — keep it, and measure before switching |
| R2 | `/\.forEach\(/u` | Info | the indexed loop measured 3–8× faster on JSC and 17× on V8 at 200 000 elements (P2); below ~1 000 the difference is inside the noise band, so measure the real size |
| R3 | `/\.includes\(/u` | Warning | linear membership against a Set's O(1) (P1); the ratio is a function of the collection size, so cite the size or change the structure |
| R4 | `/\w\s*\+=\s*["']/u` | Info | string `+=` in a loop is **not** slower here: it measured faster than `push` + `join` on both engines at 20 000 chunks (P3) — the rule flags the spot for a measurement, not a rewrite |
| R5 | `/^export const [A-Z][A-Z0-9_]*\s*=(?!\s*Object\.freeze)/mu` | Info | an exported constant a caller could mutate; `Object.freeze` is a correctness affordance, not a measured speed win — the cell excludes the frozen form itself |
| R6 | `/\.map\([^;\n]*\)\.filter\(/u` | Info | an eager pipeline allocates the whole intermediate array; when the consumer stops early the iterator form measured hundreds of times faster (P9) — the pattern reads past one level of nested parens, so an arrow callback counts too |

## What the detectors cannot see

Three rules the issue's own table lists are **not** mechanical, so they are not
rows above. They are judged in review, against the catalogue, never by a sweep —
and saying so is the honest answer, not a gap:

- **J1 — an unmemoized pure function called repeatedly.** Needs a call graph and
  a purity decision; the measured win when it applies is the largest in the
  catalogue (P4), so a reviewer asks "is this call site hot and is the function
  pure?" instead of a regex guessing.
- **J2 — mixed-type arrays in a hot path.** Needs type inference over the whole
  flow, which a text sweep cannot do; P7 measures why the element type matters
  on one engine and not the other.
- **J3 — dynamic property addition in a constructor.** The issue lists it as a
  warning; the measurement demotes it — adding three properties after the literal
  showed no reliable penalty on either engine (P5). Treat it as a shape
  preference (one literal keeps the intent readable), not a performance defect.

## Running the sweep

```bash
bun scripts/perf-benchmarks.mjs --scan <changed paths…>   # advisory, always exits 0
bun scripts/perf-benchmarks.mjs --check                   # the gate: rules compile, catalogue and bench agree
```

The scan is **advisory by design** (the issue's own recommendation): it prints one
line per hit with the file and line, then a tally, and exits 0 whatever it found.
It never rewrites, and it reads only the paths it is given.
