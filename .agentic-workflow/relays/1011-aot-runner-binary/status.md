# Baton — 1011-aot-runner-binary

State: Active
Legs: 10 → 11
Phase: F1–F4 folded, gate green at the folded head — the integration leg next
Location: branch `feat/1011-aot-runner-binary` @ dd34770e3
Progress: P1–P8 executed and committed (legs 1–8); leg 9 ran the coherence
review (REVIEW-FAIL, F1–F4); **leg 10 folded F1–F4** and the gate is green at the
folded head (G9).

The fold (`route fold`, four deterministic repairs, all landed):

- **F1 (BLOCKER)** — `src/runner/ceremony/review.mjs` `topologyCatalogPath()`
  now answers `shippedResourcePath("../catalog.json", …)`: the bundled module URL
  resolves the embedded catalog instead of escaping `$bunfs`. Red-first suite
  `packages/agentic-workflow/test/aot-compiled-parity.test.mjs` (cases D1) —
  a bundled-mode case compiles the catalog into a bundle-root dir and the read
  answers it byte-for-byte. Real-binary check: a freshly `bun build --compile`
  binary answers `ceremony review topology 1011-aot-runner-binary` exit 0
  (was exit 2 `review-topology-catalog-unreadable`).
- **F2 (CRITICAL)** — `src/crate-entry.mjs` is the one owner of the crate-entry
  argv: `crateEntryArgv` / `crateEntryRest` / `crateEntryLine` /
  `spawnCrateEntry`, with `isEmbeddedProcess()` answering by the process's own
  executable stem (`bun`/`node` are runtimes → `[execPath, binPath, subcommand…]`;
  a compiled binary is itself the entry → `[execPath, subcommand…]`). The five
  named seams (`audit-pr-gate/index.mjs` gateReceiptGate,
  `unit-lineage/index.mjs` rederiveTriage+verifyLegacyReceipt,
  `promise-coherence/index.mjs` measurements+runnerCommand,
  `ceremony/plan.mjs` lint, `ceremony/unit.mjs` runUnitRoute) plus
  `forge-read/shim.mjs` `defaultRunner` and `doctor/checks.mjs` mergeInstaller
  route through it. Real-binary check: the fixed compiled binary answers
  `ceremony plan lint --slug 1011-aot-runner-binary` exit 0 (it spawns
  phase-lint through the seam) and `gate-receipt verify --root .` exit 0 with
  `status: current` — the end-to-end gate run the F2 verdict owed.
- **F3 (CRITICAL)** — `publish.yml`'s `release-binary` job carries
  `defaults: run: shell: bash` (its compile/smoke/upload steps also spell
  `shell: bash`), so the two windows matrix rows parse (GitHub's default Windows
  shell is pwsh). New `tests/release-binary.test.mjs` cases observed red on the
  pre-fix workflow.
- **F4 (WARNING)** — `.bun-version` bumped `1.4.4 → 1.5.0` (the compile floor
  line, the one committed pin every workflow reads via `bun-version-file`), so
  the release job's `bun-version-file: .bun-version` installs a floor-meeting
  bun. The workflow-wide pin rule (`tests/release-workflows.test.mjs`: every
  `setup-bun` reads the committed file, no step hardcodes a version) stays
  green. DEBT-1's re-trigger stands: a floor-meeting bun release must exist
  upstream at the pin value; re-run the compile smoke then clear the pending note.

Fold bookkeeping: the four `## Findings` rows left the table as `## Log` F lines
(`ceremony findings update --folded true`), a corpus delta
(`20261217-1011-aot-runner-binary-fold-1.json`, findings −4) declares the change,
E19 records the repairs and G9 is the fold's gate mark.

Commits (leg 10):
  `f24f174bb` red-first parity suite · `d80429282` F3/F4 red-first case lines ·
  `82ecce2e9` F3/F4 workflow repair · `01864efc1` F1/F2 source repair ·
  `b2d0a78bc` fold lines + E19 · `28a359658` corpus delta ·
  `cdb6afac1` `.bun-version` 1.5.0 + F4 case re-word · `dd34770e3` G9 + E19 wording.
Checks this leg:
  - `bun test packages/agentic-workflow/test/aot-compiled-parity.test.mjs`
    6 pass / 0 fail (red first: 6 fail at `f24f174bb`).
  - `bun test packages/agentic-workflow/test/ceremony-unit-plan.test.mjs`
    18 pass / 0 fail (the seam change left ceremony delegation green; an early
    regression — `isEmbeddedProcess()` read `process.versions.bun`, undefined
    under node — was caught here and fixed to read the executable stem).
  - `bun test tests/release-binary.test.mjs tests/release-workflows.test.mjs
    tests/update-dev-tools.test.mjs tests/pin-watch.test.mjs` 128 pass / 0 fail.
  - `bun test packages/agentic-workflow/test/` 3805 pass / 1 fail — the known
    single-process registry pollution in `runner.extensions.test.mjs` (passes
    per file; the same fail exists at the base commit, E12).
  - `bun scripts/corpus-delta-check.mjs --check` PASS (findings 1215 ·
    reviewMarks 241).
  - `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc
    1011-aot-runner-binary validate` ok `violations: []`; `phase-lint` PASS 8/8.
  - `bun scripts/local-gate.mjs --jobs 4` PASS (20 steps, 497 s) and the gate
    receipt run PASS (20 steps, 343 s) at HEAD cdb6afac1 — G9 (manifest
    c0a8b474036ed989429b2537859aef8123f4870c725e563335501af03fe8bf54).
  - `gate-receipt run` re-run after the G9 doc edit → PASS at dd34770e3;
    `gate-receipt verify` through the fixed compiled binary → `status: current`,
    `verdict: pass`.
Gaps remaining to the finish line:
  - **The integration leg (leg 11, next)**: merge `origin/main` into this branch
    — `docs/ROADMAP.md` is the one real conflict (keep BOTH sides: row 1011 slug
    `aot-runner-binary`, origin's new rows, the fixes-table rows); then
    `runner docs-generate`, the full local gate, `runner relay check`. Owner
    instruction recorded in `decisions.md` §"Owner instruction (2026-12-17,
    later)".
  - **The coherence review re-run (leg 12)**: attempt 2 of the relay's 3-attempt
    review budget, at the integrated head (leg 9's verdict binds HEAD a60f6d882,
    which moved). Cycle 2 of the 2-cycle cap — a third cycle never starts
    without an explicit user instruction.
  - The close-out ladder after a green re-review: docs, release; the PR does
    not exist yet (gh pr list → empty; the roadmap `done · [#N](<pr-url>)` write
    and the merge-gate receipt stay PR-open steps).
  - AC5's budget verdict rides the fold leg's diff (`runner test-budget --base
    <merge-base>`); the per-phase over verdicts are already carried as the
    ladder's justification asks in the SPEC's Log (E11, P4).
  - O3 / AC2's trim receipt and DEBT-1's toolchain bump await a bun ≥1.5
    release that does not exist upstream (recorded n/a with its reason; never
    claimed). `.bun-version` now names 1.5.0 (the floor line) — the pin exists
    ahead of the release it names, per F4.
Evidence: `docs/features/1011-aot-runner-binary/SPEC.md` — `## Log` E19, F1–F4
fold lines, G9 · `planning-obligations.md` (15 verified; O3 `n/a: <reason>`
inline) · `.agentic-workflow/corpus-deltas/deltas/20261217-1011-aot-runner-binary-fold-1.json`.
Review: 1 of the relay's 3-attempt review budget spent · REVIEW-FAIL at leg 9 ·
the four findings are folded (leg 10); attempt 2 = the re-review at the
integrated head (cycle 2 of the 2-cycle cap — bounded).
Blockers: none.
Manual checks owed after the fold (from the classifier): windows matrix rows on
a real runner; the live trim receipt (bun ≥1.5); the full 8-target release
end-to-end; darwin/musl target runs; the no-runtime consumer scenario per
platform.

## Tier routing

- execute (P1–P8 legs + the fold leg + the integration leg): tier cheap · model `nan/deepseek-v4-flash` · thinking off · source `commands.execute-phase`
- coherence-review (final leg + the bounded re-review): tier strong · model `qdiv0/unlimited:z.ai/glm-5.3-flash` · thinking high · source `commands.review-change`
- resolved by `runner relay tiers 1011-aot-runner-binary --global ~/.pi/agent/pi-agentic-workflow.json` (verdict PASS); the conductor passes these as `model`/`thinkingLevel` on each dispatch.
