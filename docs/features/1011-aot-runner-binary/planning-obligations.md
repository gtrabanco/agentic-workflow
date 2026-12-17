# 1011 — runner-aot-binary · planning obligations

One row per normative behaviour, compatibility invariant, affected use case and
required failure state. Nine-column shape owned by
`skills/pre-execution-review/references/LEDGERS.md` §2; every row `planned` at cut
time and `verified` only with its validator run and its evidence recorded where
`required-evidence` says.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 | the runner corpus runs once under bun — no node gate leg remains | P3 | P3 | execute-phase | `bun scripts/local-gate.mjs` exits 0; `rg -c "crate-suite-node\|schema-node-compat\|pi-node-compat" scripts .github` → 0 | gate exit + grep counts in the `## Log` `E` lines | in-progress — E13 (grep exit 1 verified; full gate exit blocked by two base-commit reds outside this unit's diff: `reading-coverage`, `unit-lineage`) |
| O2 | S2 | the trim receipt names only the declared exception (extensions dynamic import); any other blocker turns the compile suite red | P4 | P4, P7 | execute-phase | `bun check --aot --explain=trim` output reviewed in P7; compile suite red on a non-declared blocker | trim receipt block in the `## Log` `E` line | planned |
| O3 | S2 | `bun check --aot --explain=trim`'s report shape is sampled from the primary source, never a secondary citation | P7 | P7 | execute-phase | P7's run of `bun check --aot --explain=trim` exits 0 with the receipt | raw receipt (≤2 lines) in the `## Log` `E` line | planned |
| O4 | S1 | smoke commands answer through the compiled binary on the host target | P4 | P4 | execute-phase | compiled `config list`, `--help`, `journal write` each exit 0 | three exit codes in the `## Log` `E` line | planned |
| O5 | S4 | every release target smoke-tests before its asset publishes | P5 | P5 | execute-phase | release workflow job runs the smoke step per target | workflow YAML row + lint exit in the `## Log` `E` line | planned |
| O6 | S4 | every published binary carries a SHA-256 sidecar | P5 | P5 | execute-phase | workflow generates `<binary>.sha256` beside each asset | workflow step name + lint exit in the `## Log` `E` line | planned |
| O7 | S5 | a dev-install compile below the bun floor refuses with an install hint, never a corrupt build | P4 | P4 | execute-phase | `bun --version` guard branch test exits 0 | test name + exit code in the `## Log` `E` line | planned |
| O8 | S1 | the pi package spawns the compiled binary; the bun→node resolution for spawning the runner is deleted, not deprecated | P3 | P3 | execute-phase | `rg -c "runtimeBin\|detectRuntime" packages/pi-agentic-workflow/src` → 0 for runner-spawn call sites; `runtime.test.mjs` gone | grep counts + deleted-file receipt in the `## Log` `E` lines | verified — E13 (grep exit 1; `runtime.test.mjs` deleted) |
| O9 | S7 | #1015's reproducer table passes through the compiled binary — no silent exit 0 on any subcommand through the standard install path | P7 | P7 | execute-phase | each reproducer row's command exits non-zero (or its expected code) through the binary | reproducer results in the `## Log` `E` line | planned |
| O10 | S3 | hook-installer rewrites keep the hook contract's files the same shape on disk (`writer-driver-contract@1` intact) | P2 | P2 | execute-phase | `bun test packages/agentic-workflow/test/` exits 0 incl. the hook-install suites | suite exit in the `## Log` `E` line | planned |
| O11 | S3 | embedded resources (catalog, manifest version, README snippet) answer identically in compiled and source mode | P7 | P7 | execute-phase | P7's compiled-vs-source comparison exits 0 | comparison receipt in the `## Log` `E` line | planned |
| O12 | S6 | the invocation contract's runner-set@1/runner-bin rows name the compiled binary first and the package-installer fallback (D2) — one owner file, no second copy | P6 | P6 | execute-phase | `runner skill-context` + `guide-bytes` exit 0; runner-contract references resolve | gate exits in the `## Log` `E` lines | planned |
| O13 | S2 | `node:sqlite` branch and `runtimeName()` cannot return | P2 | P2 | execute-phase | `rg -c "node:sqlite\|runtimeName" packages/agentic-workflow/src` → 0 | grep count in the `## Log` `E` line | planned |
| O14 | S7 | the argv-resolve main-detection pattern cannot return | P2 | P2 | execute-phase | `rg -c "resolve(process.argv\[1\])" packages/agentic-workflow/bin` → 0 | grep count in the `## Log` `E` line | planned |
| O15 | S1 | the declared `test:node` scripts cannot return (all four packages, incl. pi-nan) | P3 | P3 | execute-phase | `rg -c "test:node" packages/*/package.json` → 0 | grep count in the `## Log` `E` line | verified — E13 (grep exit 1) |
| O16 | S1 | `portability-subset.json` and its local-gate reader cannot return | P3 | P3 | execute-phase | `rg -c "portability-subset" scripts packages .github` → 0 | grep count in the `## Log` `E` line | verified — E13 (grep exit 1) |
