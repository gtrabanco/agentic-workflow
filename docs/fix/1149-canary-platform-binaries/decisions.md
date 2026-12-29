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
D3 | 2026-12-28 | decision | none (design stage, cheap-to-undo) | human-owner (decide-for-me, cheap default recorded) | decisions.md ## Assumptions | a js row stages the crate's JS CLI into its platform package as bin/cli.mjs; launcher gains platform-binary → platform-js → own-fallback resolution | discards: a separate node-bundle build per js row (duplicates INV-005's emitted CLI for no measured gain) | unit-only
D5 | 2026-12-28 | decision | none (leg 2, evidence-driven correction of D3's first reading) | human-owner (D3's own scope, corrected by measurement) | SPEC ## Log E10 | the js payload is a BUNDLED single file (bun build --target=node, bundleJsPayload): the no-bundle dist/bin/agentic-workflow-cli.js imports siblings that do not resolve inside a platform package's bin/, so staging a raw copy shipped a payload that could not load | discards: staging the raw dist CLI copy (unrunnable: Cannot find module '../index-document.js'); discards the workspace-symlink platform-package fixture that greened the pack-bin js case off a stale workspace binary | unit-only
D6 | 2026-12-28 | decision | none (leg 2, forced by D5's bundle under plain node) | human-owner (corrects load-time failure found in the P6 e2e) | SPEC ## Log E10 | src/doc/sqlite.ts imports bun:sqlite lazily inside openDatabase (type-only top-level import): a top-level bun:sqlite import makes the bundled js payload unloadable under plain node; lazy keeps --help and sqlite-free commands serving and fails only when a command opens the index | discards: declaring the js payload bun-only and dropping the node route (AC3 pins --help under plain node) | unit-only
D4 | 2026-12-28 | decision | none (plan phase split, recorded here) | human-owner (decide-for-me, per owner's S1/S2 ordering) | SPEC ## Tasks | phases: P1 AOT-cross probe in compile-surface, P2 bench-aot js-arm, P3 per-row matrix modes + payload staging, P4 launcher platform-js step, P5 workflow wiring + suites, P6 docs + disposable-clone e2e | discards: none | unit-only
D7 | 2026-12-28 | decision | none (leg 3, the carrier's own clause fired) | human-owner (carrier README, corpus-delta@1) | SPEC ## Log E12/E13 | the carrier base is compacted on this branch at HEAD 1e153dc (findings 1161 · reviewMarks 266) absorbing the 26 deltas the threshold carried, because the two triggers the README names fired on this branch (26 > 24 deltas; the 2299-commit sweep outran the 180 s real-tree bound at 5 m 52 s) and the sweep cannot pass without it | discards: leaving the red to its own unit (the README says a unit that finds the threshold crossed records it in its doc and takes the compaction as a task — the 1040 and 1138 precedents took it the same way); discards adopting 1138's 907ce843e base (that sha is not reachable from this branch's history) | unit-only
```
