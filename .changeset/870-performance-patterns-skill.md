---
"@gtrabanco/pi-agentic-workflow": patch
---

feat(870): the internal performance-patterns skill and its measured catalogue

`skills/performance-patterns/` is the repository's own, repo-only performance
reference (`metadata.internal: true`, so the `skills` CLI never offers it to a
target project — the stack-agnostic rule applies to what a project installs, not
to this repository's maintenance tools).

It carries sixteen patterns, and every number in them was measured here rather
than copied from the request: `references/PATTERNS.md` publishes the per-runtime
ratios (bun 1.4.6 / node 26.13.0) with the workload each one needs, four
corrections the measurement forced (string `+=` is *faster* than `push` + `join`,
the UTF-8 `readFileSync` beats the Buffer form, hoisting a property read buys
nothing, and `16x` for `forEach` is true only at the size it was measured),
`references/RULES.md` publishes six mechanical detectors plus the three rules that
are deliberately review-judged, and `scripts/perf-benchmarks.mjs` is the measurer
with a deterministic `--check` gate (catalogue ↔ bench parity, every detector
compiles) and an advisory `--scan`.

The integration is a citation, never a copy: `execute-phase` gains
`references/PERFORMANCE.md` in its required-reference list, `review-perf` cites the
catalogue where it used to answer `n/a — no declared perf commands`, `skill-lint`
records why the perf scan stays outside its eight blocking checks, and
`unit-lane`'s design step refuses an optimisation planned without a measurement.
No timing assertion enters the gate: the suite pins the contract, the numbers stay
reported.
