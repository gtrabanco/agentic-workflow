# Baton — 1011-aot-runner-binary

State: Active
Legs: 9 → 10
Phase: coherence review ran (REVIEW-FAIL, F1–F4 open) — fold leg next
Location: branch `feat/1011-aot-runner-binary` @ 57d6d9d00
Progress: P1–P8 executed and committed (legs 1–8); leg 9 ran the final coherence
review (tier strong, `commands.review-change`, cycle 1 of the 2-cycle cap,
attempt 1 of the relay's 3-attempt review budget) and returned **REVIEW-FAIL**
with four confirmed fix-now findings, all persisted to the unit doc's `##
Findings` table and signed (V5–V8):

- **F1 (BLOCKER, class source, route fold)** — `ceremony review topology
  <unit>` exits 2 (`review-topology-catalog-unreadable`) through the compiled
  binary while exiting 0 through source: `src/runner/ceremony/review.mjs:329-333`
  reads `../catalog.json` via a raw `new URL(...)` instead of the
  `shipped-resource` helper the change introduced (S3 lists
  `src/runner/catalog.json`; AC3 requires catalog lookups to answer identically
  in compiled mode). Reproducer: `packages/agentic-workflow/dist-compile/agentic-workflow
  ceremony review topology 1011-aot-runner-binary` → exit 2; the same command
  through `bun packages/agentic-workflow/bin/agentic-workflow.mjs` → exit 0.
- **F2 (CRITICAL, class source, route fold)** — the crate's internal self-spawn
  seams construct `spawnSync(process.execPath, [BIN, ...])` with `BIN` resolved
  from `import.meta.url`; inside the compiled binary BIN is a virtual `$bunfs`
  path, so the child treats it as a subcommand and refuses. Sites:
  `src/audit-pr-gate/index.mjs:39+535` (the gate-receipt judge behind the merge
  gate), `src/unit-lineage/index.mjs:78+381+399`, `src/promise-coherence/index.mjs:127+1198`,
  `src/runner/ceremony/plan.mjs:114+118`, `src/runner/ceremony/unit.mjs:27+76`.
  Reproduced with the seam's exact argv through the host binary (EDIT REFUSAL,
  exit 2); in source the same argv runs the bin script. Fix: a compiled-aware
  entry resolver (or answer the binary itself when embedded) so internal spawns
  launch the crate entry without a script path; add a compiled-vs-source
  self-spawn comparison to the P7 verification surface. Owed at fold: an
  end-to-end gate run through a binary containing the fix (the differential
  baseline the classifier's verdict names).
- **F3 (CRITICAL, class source, route fold)** — `publish.yml`'s new
  `release-binary` job's `run:` steps (~lines 930-947: `$TARGET`/`$ASSET`
  expansion, the `BIN="release-out/$ASSET"` smoke block) use bash syntax with no
  `shell:` directive; on the job's windows rows the runner's default shell is
  pwsh (GitHub changelog 2019-10-17), where those do not parse — AC6's
  8-target publish is broken by construction on the two windows rows. Manual
  check after the fix: the windows matrix rows execute green on a real runner.
- **F4 (WARNING, class source, route fold)** — the release job installs bun
  from the committed `.bun-version` pin = 1.4.4, below the compile floor 1.5.0
  (`scripts/compile-surface.mjs` `MIN_COMPILE_BUN_VERSION`; D5/S4 say the
  release workflow pins bun 1.5.x): every release-binary row dies at the
  compile step's below-floor refusal even once a floor-meeting bun ships.
  Foldable now: give the job its own `bun-version:` pin (or bump
  `.bun-version`) and record the pending bump. Debt item DEBT-1 (re-trigger: a
  bun release ≥ 1.5.0 exists upstream — as of this leg the latest is bun-v1.4.5,
  the floor release does not exist; then bump the pin, re-run the compile
  smoke, clear the pending-bump note).

Checks this leg:
  - Isolated review-verify pass: relocated all validators green — the AOT/trim
    suites 41/0, the compiled-surface suites 13/0, all five negative-capability
    pins exit 1, `unit-doc validate --ac-hash` ok, `phase-lint` PASS 8/8, the
    full `bun scripts/local-gate.mjs --jobs 4` PASS (20 steps, ~330 s),
    compiled-artifact smoke `--help`/`config list` exit 0, phase-button samples
    (run-root-suite 71, local-gate 87, release-workflows 34) green.
  - The review's own gate run (`runner gate-receipt run`) → PASS (20 steps, 588
    s) at HEAD 21723e9a41b09b979779d4d4f8cbf562402d0990, manifest
    dc4aca85803a4b9c6501f734071def7788aec08815a357530789c7f190e58184 (G8).
  - The verifier's pre-existing 3 violations confirmed base-state, not this
    leg's: the canary-version provenance stamp (`malformed-version`), R3's
    external citation `docs/compiler/index.mdx`, P3's citation of the retired
    `scripts/portability-subset.json` — all present at the committed HEAD
    before leg 9's drafting; report-only notes here, never folded.
  - The classifier verdict: axis coverage complete (code, security, verify,
    perf ran; design/a11y/brand/seo correctly skipped — no UI/web surface);
    adversarial recommendation checklist: the change is L and touches CI
    config (F3 lives there) — the report surfaces the `--adversarial 2`
    recommendation; the verdict stands REVIEW-FAIL regardless.
Commits: `a60f6d882` (F1–F4 rows + V5–V8 marks), `21723e9a4` (corpus delta
persist-1), `09904e18e` (G8 + R2 marks), `57d6d9d00` (corpus delta review-1).
Corpus deltas: both declared through the README's own grammar
(`20261217-1011-aot-runner-binary-persist-1.json`, `…-review-1.json`);
`corpus-delta-check --check` PASS at each step.
Gaps remaining to the finish line:
  - **The fold leg** (next): repair F1–F4 (route fold; four deterministic
    repairs: the review.mjs catalog read, the internal-spawn entry resolver,
    the job-level `shell: bash` + re-pinned bun for the release job), green
    gate, then the bounded re-review (delta cycle 2 of 2) per the classifier's
    routes. Files the fold's own corpus deltas.
  - The close-out ladder after a green re-review: docs, release; the PR does
    not exist yet (gh pr list → empty; the roadmap `done · [#N](<pr-url>)`
    write and the merge-gate receipt stay PR-open steps).
  - AC5's budget verdict rides the fold leg's diff (`runner test-budget --base
    <merge-base>`); the per-phase over verdicts are already carried as the
    ladder's justification asks in the SPEC's Log (E11, P4).
  - O3 / AC2's trim receipt and DEBT-1's toolchain bump await a bun ≥1.5
    release that does not exist upstream (recorded n/a with its reason; never
    claimed).
Evidence: `docs/features/1011-aot-runner-binary/SPEC.md` — `## Findings` (the
four open rows), `## Log` V5–V8, G8, R2 · `planning-obligations.md` (15
verified; O3 `n/a: <reason>` inline).
Review: 1 of the relay's 3-attempt review budget spent · REVIEW-FAIL ·
attempt 2 = the fold leg's delta re-review after concrete corrections (cycle 2
of the 2-cycle cap — bounded; a third cycle never starts without an explicit
user instruction).
Blockers: none — the fold repairs are all foldable now (F3/F4 are file edits;
F1/F2 are crate source fixes with the in-unit precedent at
`unit-route.mjs:852`).
Manual checks owed after the fold (from the classifier): windows matrix rows on
a real runner; the live trim receipt (bun ≥1.5); the full 8-target release
end-to-end; darwin/musl target runs; the no-runtime consumer scenario per
platform.

## Tier routing

- execute (P1–P8 legs + the fold leg): tier cheap · model `nan/deepseek-v4-flash` · thinking off · source `commands.execute-phase`
- coherence-review (final leg + the bounded re-review): tier strong · model `qdiv0/unlimited:z.ai/glm-5.3-flash` · thinking high · source `commands.review-change`
- resolved by `runner relay tiers 1011-aot-runner-binary --global ~/.pi/agent/pi-agentic-workflow.json` (verdict PASS); the conductor passes these as `model`/`thinkingLevel` on each dispatch.
