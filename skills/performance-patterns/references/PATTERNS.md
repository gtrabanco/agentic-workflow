# Performance patterns — the measured catalogue

Read by `skills/performance-patterns/SKILL.md`. Sixteen patterns this repository
uses, and for each one the evidence that keeps the advice honest: a bench case
that was actually run, or a runtime probe that was actually executed.

**How to read a row.** `evidence` is the contract the check enforces
(`bun scripts/perf-benchmarks.mjs --check`):

- `bench:<case-id>` — the case exists in `scripts/perf-benchmarks.mjs` and its
  measured ratio is in the table below. The case id is stable; the number is a
  snapshot of one host, so re-run the command before quoting it.
- `probe:<what>` — a runtime or language fact, not a timing claim: it is proved
  by the probe next to the support matrix, never by a stopwatch.

`where` says where the pattern belongs, so a reader knows whether a hit is in
scope. A row with no honest evidence does not exist: that is the whole point.

## The measured table

Measured on 2026-12-08 at this head, three full runs per runtime, `--samples
7`, load average 0.5–1.2 — so the **range** is the claim and the digit is not.
`ratio` is baseline ÷ candidate: above 1 means the catalogue's *candidate* is
faster. A range that no longer holds at a re-measure is republished, never kept
beside the old digit (F3, triaged #870 2026-12-08).

| case id | workload | bun 1.4.6 (JSC) | node 26.13.0 (V8) |
|---|---|---|---|
| array-lookup | 20 000 ids, one absent key | 3 441–3 980× faster | 2 133–2 389× faster |
| indexed-loop | 200 000 numbers summed | 3.5–3.6× faster | 14.2–16.7× faster |
| string-build | 20 000 chunks concatenated | 0.28–0.49× — `+=` faster | 0.24× — `+=` faster |
| memoize | `fib(18)` called in a loop | 949–1 152× faster | 1 180–1 607× faster |
| object-shape | 40 000 three-field objects | no reliable direction | no reliable direction |
| property-hoist | 1 000 000 pooled reads | no reliable direction | no reliable direction |
| typed-array | 500 000 floats summed | 1.43–1.48× faster | no reliable direction |
| group-by | 20 000 records, four keys | no reliable direction | no reliable direction |
| iterator-helper | 200 000 values, first 10 kept | 479–580× faster | 2 246–2 354× faster |
| vector-funnel | 20 000 × 256-dim vectors, top 200 kept | 2.0–3.3× faster | 1.7–4.4× faster |
| file-read | one 33 678-byte file | 0.75–0.82× — UTF-8 form faster | 0.76–0.88× — UTF-8 form faster |
| dim-funnel-ab | 15 053 × 4 096-dim vectors, fused top-10 rank agreement 4 096 vs 512 dims | measured negative — 18% disagreement (probe queries) / 7% (chunk-vector queries); scoring 6.3× faster | not re-measured (bun-only receipt) |

`vector-funnel` (P17) is the one row measured at a later date: 2026-12-16,
five runs per runtime at this head (`--case vector-funnel --samples 9`) on a
loaded box (load average 2.6–4.6) — the ratio is a range because the box is
shared. The shape is the doc-index query funnel's own (issue #975 S1): the
shipped scan decodes each BLOB into an `Array` and sorts every row; the
candidate walks the payload bytes through a `DataView` and keeps the top-K in
a min-heap. The 4 000 × 96-dim shape was tried first and refused: the whole
case sat inside the noise band and the ratio flipped sign run to run.

`dim-funnel-ab` (P18) is a ranking trade, not a speed ratio: cutting the doc
index's embeddings 4 096 → 512 dims was measured 2026-12-16 on the live
15 053-vector store (bun 1.4.5) at **18% fused top-10 disagreement** with the
probe query set (7% with chunk-vector queries) — above the 5% ship bar, so the
cut is a measured negative (issue #975 S4, D4). The row's `ratio` is the
scoring speed win, not the pattern's value.

"No reliable direction" is a published result, not a missing one: the three runs
disagreed on the sign (or the range straddled 1.0), so nothing about that pattern
is defensible on this host, and the advice below says so.

## What the measurements changed

The issue that asked for this skill carried `2x`, `7.7x` and `16x` with no
source. Measuring them produced four corrections, and a catalogue that repeats
the folklore would be worse than no catalogue:

1. **`+=` in a loop is not the slow form.** Both engines measured `push` + `join`
   1.4–4.5× *slower* at 20 000 chunks: the extra array and the final join cost
   more than the engine's own rope building. Rewrite only when a measurement says
   so, and never for a loop under ten chunks.
2. **`readFileSync(path, 'utf8')` beats the Buffer form** on this file
   (0.44–0.86×), the opposite of the issue's "2x faster". A larger file may flip
   it — which is exactly why the rule is "measure your file", not "always Buffer".
3. **Hoisting `obj.prop` out of a hot loop buys nothing** on either engine: the
   JIT already does it. The pattern stays in the catalogue as a *readability*
   choice, and its row says so.
4. **`16x` is true only where it was measured.** `forEach` against an indexed loop
   is 17× on V8 at 200 000 elements and 3–8× on JSC; the same comparison on 200
   elements is inside the noise band. A multiple without its size is a rumour.

## Catalogue

| id | pattern | evidence | where |
|---|---|---|---|
| P1 | membership: `Set.has` for repeated lookups, `Array.includes` for one or two | bench:array-lookup | a loop or a hot path that tests membership more than a handful of times |
| P2 | iteration: indexed `for` over a large array, `forEach` when the body is the point | bench:indexed-loop | numeric hot loops above ~1 000 elements |
| P3 | string assembly: keep `+=` for small loops, measure before `push` + `join` | bench:string-build | building a string inside a loop |
| P4 | memoize a pure function that a hot path calls repeatedly | bench:memoize | repeated pure calls with the same arguments |
| P5 | one object literal shape per record, declared together | bench:object-shape | per-iteration allocations in a loop |
| P6 | hoist a property read into a local only when the loop body reads it many times | bench:property-hoist | tight numeric loops whose readability improves |
| P7 | `Float64Array` for numeric buffers — for the memory and overflow contract | bench:typed-array | large numeric data, or a buffer handed to another subsystem |
| P8 | `Object.groupBy` for readability, not for speed | bench:group-by | grouping records by a key |
| P9 | iterator helpers + `take` when the consumer stops early | bench:iterator-helper | a pipeline that keeps a bounded prefix |
| P10 | `readFileSync(path, 'utf8')` for a one-shot read, cached when repeated | bench:file-read | reading a file once per process |
| P11 | `WeakMap` for a cache keyed by object identity | probe:weakmap-lifetime | a cache whose keys should not be retained |
| P12 | `using` / `await using` for deterministic cleanup | probe:using | a resource with `Symbol.dispose` |
| P13 | `import type` for every type-only import | probe:type-only-import | every `.ts` module, stripped or built |
| P14 | no `enum`, no parameter properties, no value namespace | probe:erasable-syntax | `.ts` run without a build step |
| P15 | the `.ts` extension on a relative import, or `rewriteRelativeImportExtensions` | probe:import-extension | `.ts` run directly by Node |
| P16 | `as const`, `satisfies` and `const` type parameters instead of casts | probe:type-level | literal types that must not widen |
| P17 | one-walk decode+score over a `DataView`, bounded top-K heap instead of a full sort | bench:vector-funnel | a numeric scan over a large row pool where only the top-K is reported |
| P18 | do not cut the doc index's embedding dims to 512 on this corpus — fused top-K ranking disagrees >5% (issue #975 S4, measured negative: 18% probe queries, 7% chunk-vector) | bench:dim-funnel-ab | deciding a dimensionality-reduction trade on a ranking metric; re-measure when the corpus or model changes |

## Before and after

Membership (P1) — the structural fix, not a micro-optimisation:

```js
// before: O(n) per test, inside the loop
for (const id of wanted) if (allIds.includes(id)) hits.push(id);

// after: one O(n) build, O(1) per test
const known = new Set(allIds);
for (const id of wanted) if (known.has(id)) hits.push(id);
```

An early-stopping pipeline (P9) — the win is the work that never happens:

```js
// before: transforms all 200 000 values, then keeps ten
const first = values.map(scale).filter(isEven).slice(0, 10);

// after: stops at the tenth kept value
const first = values.values().map(scale).filter(isEven).take(10).toArray();
```

## Support matrix — TypeScript and the runtime

Probed on 2026-12-07 against the runtime this repository pins (Node 26.13.0), not
recalled: `node file.ts` runs a type-only `.ts` directly, `enum` is refused with
`ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`, `--experimental-transform-types` is a bad
option (it is gone), and a relative import must carry the `.ts` extension or raise
`ERR_MODULE_NOT_FOUND`. The upstream contract — stripping is the default,
`--no-strip-types` disables it, Node ignores `tsconfig.json`, and the recommended
TS 5.8+ settings are `erasableSyntaxOnly`, `verbatimModuleSyntax` and
`rewriteRelativeImportExtensions` — is
[`nodejs.org/api/typescript.html`](https://nodejs.org/dist/v26.13.0/docs/api/typescript.html).

| feature | on 26.13.0 | an older runtime |
|---|---|---|
| `.ts` execution (stripping) | yes, default | `--experimental-strip-types` (22.6+), and the flag was experimental |
| `--experimental-transform-types` | **absent** | existed briefly; do not depend on it — avoid the syntax instead |
| `import type` / type-only exports | yes | yes |
| `.ts` relative import extension | required | required |
| iterator helpers | yes | absent before 22 |
| `Object.groupBy` / `Map.groupBy` | yes | absent before 21 |
| `Promise.withResolvers` | yes | absent before 22 |
| `RegExp.escape` | yes | absent before 24 |
| `Array.fromAsync` | yes | absent before 22 |
| `using` / `await using` | yes | absent before 24 |
| `WeakRef` / `FinalizationRegistry` | yes | 14.6+ |

The right-hand column is a floor to check, never a number to trust: a project on an
older runtime re-runs the probe (`node -e` lines in the skill's §Runtime facts)
and believes its own answer.

## Type stripping or pre-compilation

| situation | run `.ts` directly | pre-compile with `tsc` |
|---|---|---|
| a script or a one-off task | yes — no build step, no source map | no value |
| a package that publishes types | **no** — declarations cannot be stripped | yes: `declaration: true` is the product |
| a CLI invoked many times per minute | measure: cold start per process | often the choice; measure before claiming |
| tests | yes — the suite runs the source | not needed |
| a codebase using `enum`, namespaces or parameter properties | no — those are refused | yes, or migrate the syntax first |

This repository does both, deliberately: `scripts/` and the crate run `.mjs`, while
`packages/agentic-workflow-schema` publishes `.d.ts` and therefore builds with
`tsc`. Neither mode is "the modern one" — they answer different requirements.

## Sibling work (not shipped here)

- Issue `gtrabanco/agentic-workflow/issues/867` — "Performance
  optimizations for workflow-status and doc query": **folded into unit 975**
  (its arms land through that unit's slices; P17 is the query funnel's pattern),
  closed not-planned with the fold.
- Issue `gtrabanco/agentic-workflow/issues/868` — "sqlite-vec
  extension for vector search acceleration": **open, unstarted**, and orthogonal — it
  changes the retrieval substrate, not the loops around it.

## Re-measuring

```bash
bun scripts/perf-benchmarks.mjs                      # this runtime's table
bun scripts/perf-benchmarks.mjs --json               # the same, machine data
bun scripts/perf-benchmarks.mjs --case array-lookup  # one case
node scripts/perf-benchmarks.mjs                     # node fallback — the other runtime, same argv
```

A re-measurement that changes a direction rewrites the row that quotes it in the
same commit — a stale number is a false claim with a command next to it.
