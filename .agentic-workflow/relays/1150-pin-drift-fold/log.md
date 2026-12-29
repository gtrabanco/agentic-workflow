# Log — 1150-pin-drift-fold

## Bootstrap

2026-12-29 — the conductor session cut the unit doc, ran the design ask
(D1 host-peer lock refresh to 1.12.0; D2 the seventh drift line folds in as
S12), registered the roadmap row, pasted the triage block, and asked the owner
Q3; the owner answered **relay legs**. Packet seeded: `State: Draft — awaiting
approval`, `Legs: none → 1`, `Phase: P2` (the first unfinished phase). The
transport resolves through `relay.transport: auto`.

- transport line: pending leg 1's dispatch (recorded at dispatch time)

## Leg 1 — P2 (done 2026-12-29)

Leg 1 ran phase P2: the four exact pins moved and the workspace lock refreshed
onto the host peer 1.12.0 (D1). Commits: `7a4f41b9d` (pins + lock),
`67c2891f` (O9 literal + declaration-shim provenance), `98114eb2b` (unit doc:
P2 evidence in the Log + the AC5 plan repair).

- Manifest pins: `typebox` 1.4.10 → 1.4.13 (crate deps), `ajv` 8.20.0 → 8.21.0
  (schema devDep), `@gtrabanco/pi-nan-provider` 1.10.9 → 1.11.0 (NaN preset
  devDep), `pi-qdiv0-unlimited` 1.11.4 → 1.12.0 (qdiv0 preset devDep, D2/S12).
- Lock: the host tree moved 1.10.0 → 1.12.0 inside the floor `>=1.1.0`
  (single `@earendil-works/pi-coding-agent` entry, as every prior host
  refresh); the three peer-declaring importer entries keep `>=1.1.0`; every
  Pi-package manifest peer line byte-unchanged. Lock diff also carries the
  transitives the moves bring: fast-deep-equal 3.1.5 (ajv), semver 7.8.6 +
  minimatch 11.0.13 under the host, pi-provider-core 1.12.1 + marked 18.4.5
  (qdiv0 1.12.0).
- **Plan repair (recorded in the unit doc Log, P2a)**: AC5's
  `rg -c 'pi-coding-agent@1\.12\.0' bun.lock` ≥3 literal was born
  unsatisfiable — a bun lock holds one host entry (peer via bun auto-install,
  `pin-watch.ts:27-36`; prior refresh `98963a86f` shows one entry). AC5 restated
  as the checkable reality (≥1 host at 1.12.0, 0 at 1.10.0, three importers at
  `>=1.1.0`, peer lines unchanged). The `ac-hash:` line was also born wrong
  (a trimmed-body digest); recomputed with the runner's own `section-hash` op
  → `da54990b…`; `scaffold-contract authoring` → `acceptance.state: match`.
- Checks at the head: `bun install --frozen-lockfile` exit 0 (611 packages);
  `bun scripts/version-parity-gate.ts --pins` exit 0 PASS; `bun scripts/pin-watch.ts
  --check` exit 0, no `drift:` line, VERDICT PASS (degraded — pi-core registry
  E404 only); `unit-doc 1150-pin-drift-fold validate` ok:true; `phase-lint` PASS;
  `docs-generate --check` PASS; `relay check` PASS.
- Generator verdicts: `derive-model-facts --check` in both pi-nan (immaterial —
  matches 1.11.0) and pi-qdiv0 (immaterial) — the recorded artifacts untouched,
  their pins still the release that first asserted the facts (1.10.2 / 1.11.4).

No next slice named (relay: handoff leaves slice selection to leg 2). Remaining
phases: P3 (release intent), P4 (gates + differentials), P5 (docs/state, PR
`Closes #1150`), coherence review.

## Leg 2 — P3 (done 2026-12-29)

Leg 2 ran phase P3: the release intent shipped with the windows' materiality
records. Commits: `fcd304f4f` (`.changeset/1150-pin-drift-fold.md`),
`4d0481896` (unit doc: E10/E11 + the Next pointer to P4).

- `.changeset/1150-pin-drift-fold.md` declares the four consuming packages
  `patch` — `@gtrabanco/agentic-workflow`, `@gtrabanco/agentic-workflow-schema`,
  `@gtrabanco/pi-nan-agentic-workflow`, `@gtrabanco/pi-qdiv0-agentic-workflow`
  — and records, per window, what moved upstream and why the consuming surface
  does not reach it: typebox 1.4.11–1.4.13 (the two crate modules reach only
  plain `Type.*` + `Compile`), ajv 8.21.0 (the schema tests' runner dep, 0 hits
  in `src/`), pi-nan-provider 1.11.0 (facts data whitespace-only; GPU tool
  family not surfaced through `NAN_MODEL_FACTS`), qdiv0-unlimited 1.12.0 (two
  catalog-only models, none of the 15 routed cells moves), and the lock-only
  host peer 1.12.0 (D1 — no code adoption, #1119 keeps that window; the semver
  ReDoS fix counts toward moving it).
- **Checks**: `bun scripts/lint-changeset.ts .changeset/1150-pin-drift-fold.md`
  exit 0 `ok`; `bun scripts/version-parity-gate.ts --content --base 27826f00e`
  exit 0 `VERDICT: PASS` (all four triggered packages `changeset-intent`, the
  same against the local `origin/main`); `bun run check:model-facts` in pi-qdiv0
  exit 0 `immaterial` and its `bun run test` exit 0 (`77 pass`); pi-nan
  `check:model-facts` exit 0 `immaterial`; `pin-watch --check` exit 0 no
  `drift:`; `version-parity-gate --pins` exit 0 PASS; `unit-doc validate`
  ok:true; `phase-lint` PASS; `docs-generate --check` PASS.
- **Evidence**: the qdiv0 1.11.4→1.12.0 tarball diff run in a `mktemp -d` (two
  added catalog-only models, the runtime restructured) — the materiality record
  for AC10/S12 — then the temp dir removed.
- Branch point confirmed at `27826f00e` (the local `origin/main` ref has since
  advanced; `git diff 27826f00e --name-only` names exactly the declared set).

No next slice named (relay: handoff leaves slice selection to leg 3). Remaining
phases: P4 (gates + differentials), P5 (docs/state, PR `Closes #1150`),
coherence review.

## Leg 3 — P4 (done 2026-12-29)

Leg 3 ran phase P4: the reproducers and both gate halves re-run green, the
capability records' immateriality proven for both presets, the O9 and
provenance-pin companions verified, and the per-package differentials run.
Commit: `8d79db8bd` (unit doc: E12–E15 + the Next pointer to P5).

- **Reproducers + gate halves (E12)**: `bun install --frozen-lockfile` exit 0
  (`Checked 638 installs across 747 packages (no changes)`); `pin-watch
  --check` exit 0, no `drift:` line, `VERDICT: PASS (degraded)` — the pi-core
  registry E404 notice only (O9, AC11); `version-parity-gate --pins` exit 0 ·
  `exact pins checked: 4` · `VERDICT: PASS` (AC1); `lint-changeset` exit 0
  `ok`; `version-parity-gate --content --base 27826f00e` exit 0 PASS
  (`changeset-intent` on all four); `git diff --name-only 27826f00e...HEAD`
  names only the declared set (AC11).
- **Capability records + companions (E13)**: `check:model-facts` pi-nan exit 0
  `immaterial — … matches @gtrabanco/pi-nan-provider@1.11.0`; `git diff
  --exit-code` on that artifact silent; `rg -c '1\.10\.9'` pi-nan test +
  src/pi-nan-provider.d.ts → 0 hits; `check:model-facts` pi-qdiv0 exit 0
  `immaterial` (O6, O8, O11, AC9, AC10).
- **Per-package differentials (E14/E15)**: schema 1287 pass / 0 fail (ajv
  8.21.0); pi-agentic-workflow 1054 pass / 0 fail (81 files) + `pass: 87
  names`; pi-nan 139 pass / 0 fail; pi-qdiv0 77 pass / 0 fail; crate typecheck
  exit 0 (`No type errors in 452 files`); crate suite 213 suites PASS on
  typebox 1.4.13; `tests/pin-watch.test.ts` + `tests/workspace-lock-policy
  .test.ts` 71 pass.
- **Pre-existing timing flake, recorded not blocking (E15)**: the full
  213-suite crate pool under load hit `doc.docops.test.ts` once (the S11
  option-grammar case compares exact `stderr` bytes; the 250ms feedback
  `start`/`done` lines leak onto it) — the root gate's own solo retry turned
  it green, 3 standalone runs green, crate `src/` untouched by this unit. Also
  one `TEST TIMEOUT` solo retry (`review-due-ban.test.ts`) and one suite-bound
  solo retry (`doc.structure.test.ts`), both green in the retry.
- **Prose sweep clean**: no surviving claim that a pin is the older version;
  the `@1.11.4`/`@1.10.2` mentions name the first-asserting release (generated
  artifact, catalog header, README provenance row), by design — the 1102
  precedent.
- **Derived set**: `runner test-impact --base 27826f00e` verdict `targeted`
  (18 suites), covered by the above.
- **Packet note**: the relay packet is gitignored here and was not committed
  by legs 1–3 (the 1011/1053 precedents force-add it); the baton and log live
  on disk.

No next slice named (relay: handoff leaves slice selection to leg 4). Remaining
phases: P5 (docs/state, PR `Closes #1150`), coherence review.
- 2026-12-29 — Leg 4 dispatched on transport: pi-web (auto: bridge present)

## Leg 4 — P5 and the close-out ladder (done 2026-12-29)

Leg 4 ran the last phase and the close-out ladder. Commits `a5975db3b` (unit doc
E16 + `## Next` reading `complete`), `d5b140bfc` (the reading-coverage ledger
row the pre-spec owes), `a1292d2d7`, `9a58cee02`, `1679ebcd1` (the two
`origin/main` integrations and both projection re-emissions), `1fffc9fef` +
`1407d6ac5` (packet).

- **Two `origin/main` integrations** (23875eba5, de8b5f058), both resolving the
  single emitter-owned `docs/generated/units.md` conflict by re-running
  `runner docs-generate`, never by hand. No force push.
- **The reading-coverage ledger row**
  (`docs/fix/646-docs-skills-reconciliation/second-read.md`): the gate named
  `docs/pre-spec/2026-12-28-1150-pin-drift-fold.md` unrowed; the row was added —
  the same repair every prior unit's pre-spec row records, no assertion
  weakened (`tests/reading-coverage.test.ts` 6 pass).
- **The full local gate** at the head `a5975db3b`: **PASS — 22 step(s) in
  791s**. The gate needs gitignored build output on a fresh worktree:
  `apps/site/dist` for `site-doctor`, the crate's emitted CLI + compiled binary
  for `bench-aot`; the first runs failed on those two by absence, not by this
  unit's change.
- **Pushed** the branch (twice; the push hook's offline gate passed each time)
  and opened **PR #1160** `Closes #1150` with this unit doc as the verification
  record.
- **The review receipt** was emitted at each pushed head:
  `runner review-receipt emit --pr 1160 --head
  1679ebcd10134a264c899870b5e94a3d7b578294 --scope-base origin/main` (exit 0)
  and then at `a5975db3bafc398e02b9e8b7c0b7ee46f63bb88d` (exit 0 — `receipt
  current at a5975db3bafc398e02b9e8b7c0b7ee46f63bb88d`). The baton records that
  line and `runner relay check 1150-pin-drift-fold` answers `verdict: PASS`.
- **The `State: Complete` flip**: written directly, `runner relay check
  1150-pin-drift-fold` reads `state: Complete · legs: 4 → 5 · phase: P5 ·
  dispatch: none — no pending leg · verdict: PASS` (fingerprint
  `b7a2fe610d162e69`). The flip is the last operation: the completion is the
  record's, and the checker's own PASS is its rubric.

No next slice — the finish line is met and the relay ends.

