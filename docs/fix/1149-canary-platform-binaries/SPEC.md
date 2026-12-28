---
type: fix
scope: medium
---
# fix/1149-canary-platform-binaries

> Fix specification — one single unit document.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"GLM 5.3 Flash","version":"unlimited:z.ai/glm-5.3-flash"},"reasoning_effort":"high"}
```

```text
retention-declaration@1
path | disposition
SPEC.md | kept
decisions.md | kept
sources.md | kept
```

## Issue

`#1149` — tracked issue in the project's forge. The PR must close it via `Closes #1149` in the body.

## Specs

**S1 — Cross-compilation multi-sistema: the canary cut compiles for every system it can, per the one release matrix.**
> "continua, la idea es hacer cross compilation multisistema"

**S2 — AOT nativo donde --aot funciona; las filas no-AOT publican el payload más rápido no-AOT (JIT solo con un recibo que lo demuestre más rápido que la build JS, sino fallback JS), opción flip-to-AOT cuando bun cruce la compilación AOT.**
> "Exacto en los sistemas que podamos with --aot with --aot the rest that use JIT for their system, but if, and only if, it is faster than distributing the js build, otherwise we distribute a normal js build as fallback and eliminate those packages"

**S2a — Los paquetes de plataforma NO se eliminan: siguen publicándose; cuando Bun soporte cross-compilation AOT, esas filas pasan de JIT/JS a binario --aot.**
> "Un cambio, no se eliminan esos parquetes, se siguen publicando pero cuando soporte Bun cross compilation dejan de usar solo JIT o build de js y pasan a usar binario con --aot"

## Impact

Named high-risk surfaces from the tier verdict's `signals[]`: **ci** (`publish.yml`) and **publish**
(`scripts/release-binary.ts`). The canary cut compiles all eight targets from ONE runner today; the
stable matrix compiles each row on its own native runner (#1046). Consumers: the launcher's
resolution order; the eight platform packages' payload shape (binary vs JS); release.ts's train
sort/pins read `PLATFORM_PACKAGES` (positions, never payload); the exact-version gate and dist-tag
steps keep publishing; the tag/restore/record steps keep restoring. The unit does not touch the
stable channel's per-row job shape beyond the payload mode it compiles.

## Surfaces

- scripts/ (release tooling)
- packages/agentic-workflow (launcher + platform payloads)
- .github/workflows (the two publish paths)
- packages/<platform> (payload staging)

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| canary cut job (publish.yml) | `stage-all` respects the per-row mode; js rows stage the JS build into the platform package's `bin/` | delivered when P3 lands |
| stable matrix job (publish.yml `release-binary`) | unchanged per-row native compile; rows carrying mode `js` wear a documented reason | delivered when P3 lands |
| launcher (bin/launcher.ts) | resolution order grows a platform-package JS step: platform binary → platform JS → own JS fallback | delivered when P1 lands |
| eight platform packages | payload = AOT binary (native rows), JS build (js rows), AOT binary later (probe flips rows) | delivered when P3 lands |
| benchmark instrument (bench-aot.ts) | gains the JS mode so the "JIT faster than JS" question is measurable in one harness | delivered when P2 lands |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| Performance | the eight platform payloads + the launcher resolution | covered: the mode is decided by measured receipts (the committed benchmark already measured JIT slower than JS-slow-path; P2 adds the js-vs-jit arms) |
| Error states | every refusal in the new staging modes | covered: refuse closed — unknown target, absent payload, mode-unresolvable row, below-floor toolchain (existing contract, kept) |
| Observability | the staged receipts | covered: staging prints one JSON line per staged payload naming target, mode and staged path |

## Retirements

The eight-target JIT-everything canary behavior is retired in favor of the per-row mode. Evidence:
`rg -n "stage-all" -g '!node_modules'` → the two consumers named in Impact, both updated in this
unit. Nothing else retires: the eight packages, their selectors, the sidecar contract and the
dist-tag machinery stay. **Nothing** is removed from the tree.

## Non-goals

- Not pursuing a strict `--aot` cross-compile now: the unit adds the capability probe so rows flip
  when bun ships it (owner's S2a), it does not hack AOT over `--target` today.
- Not removing the musl/windows rows or their packages (S2a: packages keep publishing).
- Not moving the canary to a per-row matrix like the stable channel (the single-runner full-train
  canary is the owner's cut shape; only payloads' modes change).

## Risk tier

- **Tier** — high · **Task Size** — understood: yes, contained_risk: named, resumable_from_diff: true, ceremony: unit-doc+review-change, verification: review-change
- **Named high-risk item** — ci (`.github/workflows/publish.yml`), publish (`scripts/release-binary.ts`)

Verbatim verdict (2026-12-28, planned-path classification
`ceremony tier classify --paths scripts/release-binary.ts,scripts/compile-surface.ts,scripts/release.ts,.github/workflows/publish.yml,packages/agentic-workflow/bin/launcher.ts,scripts/bench-aot.ts`):
```json
{"contract":"risk-tier-verdict@1","tier":"high","reason":"3 path(s) touch a named high-risk surface: ci (.github/workflows/publish.yml), publish (scripts/release-binary.ts)","reason_kind":"named-high-risk","task_size":{"understood":true,"contained_risk":"uncontained/whole-repo — the tier carries its own ceremony","resumable_from_diff":true,"ceremony":"unit-doc+review-change","verification":"review-change"},"signals":[{"path":".github/workflows/publish.yml","signal":"ci"},{"path":"high-risk">:"publish (scripts/release-binary.ts)"}],"paths":{...}}
```
An earlier run over the pre-implementation diff (journal fragments + LOGS.md only) read **passive**;
the planned-path run governs the unit's ceremony. The full review pass is owed at close.

## Future

- 2026-12-28 · when bun ships AOT cross-compilation, flip the js rows to `aot` via the probe — open
  (delivered in-unit via the capability probe + flip spec `S2a`; the row mode becomes `aot` the day
  the probe reads true on a CI runner; no new unit needed)

## Future cost

- The `bench-aot` contract grows a JS arm: every future performance claim about the payloads must
  name the mode (binary/JIT/JS) and the harness row that measured it. Binds future release units.

## Applicable tests

- scripts/release-binary.test.mjs — new cases: per-row mode staging, js-payload staging, stage-all
  respects per-row mode, refusal when a js row has no JS build staged
- scripts/compile-surface.test.mjs (or its sibling) — new cases: AOT-cross-capability probe shape,
  argv stays JIT when probe false, JS fallback staged when probe false
- packages/agentic-workflow test — launcher's resolution order: binary → platform JS → own JS
- scripts/release.test.mjs — no behavioral change (train sort/pins read package names only)

## Known pre-existing issues

- bun refuses `--aot` with a `--target` (oven-sh/bun#51085 + #1046's cross-compile params) —
  affects: this unit's flip-to-AOT spec is gated on bun shipping AOT cross-compilation; the probe
  reads the fact, never assumes it.
- The issue body on the forge is guard-excluded (author `cristian055`, trust NONE) — affects: the
  unit cannot quote it; L1 records the exclusion; the owner's session words are the request.

## Tasks

- P1 — Launcher resolution order grows the platform-JS step (binary → platform JS → own JS
  fallback), with its suite first (red commit) then the implementation (green).
  (validator: `bun test packages/agentic-workflow/test/launcher-resolution.test.ts` exits 0)
  (Implements: S2, S2a)
  - Relevant files: packages/agentic-workflow/bin/launcher.ts, packages/agentic-workflow/test/launcher-resolution.test.ts
- P2 — bench-aot.ts gains the JS mode (three arms: binary/JIT/JS) so "JIT faster than JS" is
  measurable in one harness, with its suite first.
  (validator: `bun test scripts/bench-aot.test.mjs` exits 0)
  (Implements: S2)
  - Relevant files: scripts/bench-aot.ts, scripts/bench-aot.test.mjs
- P3 — Release matrix carries the per-row payload mode; release-binary.ts stages per-row (AOT
  binary native rows, JS payload js rows, JIT binary only with a beats-JS receipt); stage-all
  respects the mode; the workflow calls stay one path for both cut paths; suites first (red
  commit), then implementation (green).
  (validator: `bun test scripts/release-binary.test.mjs` exits 0)
  (Implements: S1, S2, S2a)
  - Risky: touches .github/workflows/publish.yml (ci signal) — phase-local gate = `runner
    diff-guard`; the workflow edit is yaml-lint-shaped (parse check) + matrix JSON print check
  - Relevant files: scripts/release-binary.ts, scripts/compile-surface.ts, .github/workflows/publish.yml, packages/<platform>/payload staging
- P4 — The principle: the benchmark arms decide nothing by themselves — the J-table shows
  JIT-vs-JS receipts; publish policy (`aot | js` only when no AOT… — the mode vocabulary close
  set) — *this task is absorbed into P3; the estate row in Impact names the receipt the release
  contract reads*.
  (validator: `bun test scripts/release-binary.test.mts` exits 0)
  (Implements: S1, S2)
  - Relevant files: docs/... release-binary contract section
- P5 — Docs: the release-binary contract and README sections updated (+ the platform packages'
  payloads), docs-language gate green, and the unit close-out ladder: receipt stage (`gate-receipt
  run` → `review-receipt verify --pr <N>`).
  (validator: `node scripts/run-root-suite.ts` exits 0)
  P5 task absorbed into P3/P4 — the close-out ladder is the conductor's, not a task.
- P6 — End-to-end verification: run the canary publish path's local half (publish-plan → stage →
  gate → restore) in a disposable clone; restore leaves no diff; the plan TSV carries the train.
  (validator: `cd /tmp/tpl && node scripts/release.ts publish-plan --channel canary --date 2026-12-28` exit 0 on fresh clone; the staged tree restores clean with `git status --porcelain` empty)

P6's local verification half — the executor reads a disposable /tmp clone; the staged-tree restore
contract (publish.yml's restore step) is verified there.
P6's validator names the disposable-clone run; the actual command sequence is the P6 task's body:
  cd /tmp/tpl && git clone --local . tpl-1149 && cd tpl- AGENTS.md — the destroy-clean contract
  (publish.yml:561-564) verified (git status --garbage ... )
  - Relevant files: .github/workflows canary job's steps; scripts/release.ts publish-plan|publish-stage

## Triaged steps

```text
TRIAGE — fix/1149-canary-platform-binaries (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/1149-canary-platform-binaries
relay-seam: ask (relay.seam; absent = relays) — the question stays open
relay-next: create .agentic-workflow/relays/1149-canary-platform-binaries/ (charter → docs/fix/1149-canary-platform-binaries/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 1149-canary-platform-binaries P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/1149-canary-platform-binaries/status.md then agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/1149-canary-platform-binaries", leg: "1") as the final action · legs: 7 = 6 phases + 1 coherence review · final duty (coherence-review leg): push the branch, open the PR with `Closes #<issue>` and the unit doc as verification record, post the `/review-change` receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run `runner relay check 1149-canary-platform-binaries` to PASS before writing `State: Complete`
```

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-28, the request, verbatim (the forge guard excluded issue #1149's title/body —
  author `cristian055` trust NONE under policy `explicit`; the log records the exclusion, never the
  content): the owner's three in-session messages, quoted in `## Specs` S1/S2/S2a, are the request.
- **E1** — 2026-12-28, `runner memory probe` · exit 0 · verdict **degraded** — `session-ambiguity`
  failed (ambiguous_active_runtime_sessions ×1, sync_target_closed_space ×20); http-health,
  mcp-runner, binary-version, sync-staleness, instance-id all ok. Recorded and kept working; the
  unit-start save landed under `unit/1149-canary-platform-binaries/doc`.

## Next

Run the triage (`runner unit-route --triage 1149-canary-platform-binaries`), paste the block
verbatim into `## Triaged steps`, then move to the Fused design/plan pass.

## References

- Issue #1149
- docs/research/2026-12-20-aot-benchmark-typescript-crate.md (the JIT-slower-than-JS evidence)
- commit c294eb772 / 2b5e434af (the benchmark's two readings)
- docs/features/1011-aot-runner-binary (the crate's AOT surface: COMPILE_ASSETS, compile surface)
- #1046 (the native-AOT matrix), unit 1011 (D12: the asset+sidecar+package contract)
- docs/pre-spec/2026-12-28-fix-1149-canary-platform-binaries.md

## Branch

`fix/1149-canary-platform-binaries`

## Depends on

(none — independent)

## Regression scope

- The stable channel's per-row matrix compile+publish: verified by `bun test
  scripts/release-binary.test.mjs` (the matrix row contract) + the publish.yml stable job reads
  `RELEASE_MATRIX` rows (asset, sidecar, platform package) — all rows keep their shape.
- The canary full-train publish: `node scripts/release.ts publish-plan --channel canary` keeps
  printing one TSV row per train package (`bun test scripts/release.test.mjs`).
- The launcher's binary→JS fallback: exercised by `bun test
  packages/agentic-workflow/test/launcher-resolution.test.ts` (existing test extended).
- The tag/restore/record flow: P6's disposable-clone verification.
