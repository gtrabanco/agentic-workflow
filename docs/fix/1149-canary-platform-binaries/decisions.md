# decisions — fix/1149-canary-platform-binaries

## Assumptions

| date | assumption | correction |
|---|---|---|
| 2026-12-28 | The staging contract's payload vocabulary is closed in the release contract (D12 amendment): payload modes are `aot | jit | js`; `jit` requires a recorded beats-JS receipt; non-native rows default `js` | correctable by owner |

## Residual promises

```text
residual-promise@1
surface | consumer | date | owner
bench-aot.js-arm | scripts/bench-aot.ts gains the JS mode arms so the beats-JS receipts are measurable; consumer = the release matrix's per-row mode decision + future release units citing a receipt (row:phase P2) | 2026-12-28 | unit:fix/1149-canary-platform-binaries
aot-cross-probe | compile-surface gains the measured AOT-cross probe the staging path reads; consumer = row:phase P3 staging + the flip-to-AOT owner message (S2a) | 2026-12-28 | unit:fix/1149-canary-platform-binaries
```

## Questions and decisions

```text
open-questions@1
none — no questions: the design's tier-2 candidates all resolved at tier 0 (owner messages, tree, the committed benchmark) or as cheap dated assumptions in ## Assumptions above
D1 | 2026-12-28 | decision | none (owner session messages, no Q row) | human-owner | owner messages in this session + SPEC ## Specs | payload modes close as aot|jit|js; jit legal only with a recorded beats-JS receipt; non-native rows default js | discards: the 1042-D12 standing JIT cross-compile for windows/musl rows (owner's newest words supersede it); discards removing the platform packages (S2a reversed that) | unit-only
D2 | 2026-12-28 | decision | none (design stage, cost verdict cheap) | human-owner (decide-for-me authorized by owner's S2a flip clause) | decisions.md ## Residual promises (aot-cross-probe row) | the AOT-cross flip is a measured compile probe at staging time, never a flag-help read; probe-pass compiles AOT, probe-fail stages js | discards: pinning the flip to a bun version number (a version is data that rots; the compiler's own behavior is the fact) | unit-only
D3 | 2026-12-28 | decision | none (design stage, cheap-to-undo) | human-owner (decide-for-me, cheap default recorded) | decisions.md ## Assumptions | a js row stages the crate's already-emitted dist/bin/agentic-workflow-cli.js (sources.md INV-005) into its platform package as bin/cli.mjs; launcher gains platform-binary → platform-js → own-fallback resolution | discards: a separate node-bundle build per js row (duplicates INV-005's emitted CLI for no measured gain) | unit-only
D4 | 2026-12-28 | decision | none (plan phase split, recorded here) | human-owner (decide-for-me, per owner's S1/S2 ordering) | SPEC ## Tasks | phases: P1 AOT-cross probe in compile-surface, P2 bench-aot js-arm, P3 per-row matrix modes + payload staging, P4 launcher platform-js step, P5 workflow wiring + suites, P6 docs + disposable-clone e2e | discards: none | unit-only
```
