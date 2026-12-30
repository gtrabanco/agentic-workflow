---
type: fix
scope: standard
ac-hash: f49c45478d37e6dba281ba4af8bfbba49caf76f5e384acad46ea5a04d8112d08
---
# fix/1116-identity-guard-ordinary-commits

> Fix specification — one single unit document. The unit repairs the identity
> pre-commit shim's package-runner resolution, verifies the published bin runs
> under node and bun, and reconciles the recorded distribution-shape decision.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"DeepSeek V4-Flash","version":"deepseek-v4-flash"}}
```

```text
retention-declaration@1
path | disposition
SPEC.md | kept
decisions.md | kept
planning-evidence.md | kept
planning-obligations.md | kept
```

## Issue

`#1116` — tracked issue in the project's forge. The PR closes it via
`Closes #1116` in the body.

## Specs

**S1 — defect 1: the identity shim cannot resolve a package-runner invocation.**
> 1. **The identity shim cannot resolve a package-runner invocation.**
>    `.agentic-workflow/hooks/git-identity-check.sh` (and its published mirror `template/.agentic-workflow/hooks/git-identity-check.sh`) resolves only `AGENTIC_WORKFLOW_BIN` or a global `agentic-workflow` on PATH, then `exec "$bin" git-identity-check "$@"`. A value with spaces (`bunx -y @gtrabanco/agentic-workflow`) is treated as ONE filename and fails (`No such file or directory`). The CLI's own usage line recommends `bunx @gtrabanco/agentic-workflow@<pin>` — the shim does not support the transport the package documents. Fix: resolution order env var → checkout-local bin (dev) → PATH → `bunx -y` → `npx -y` (→ `pnpm dlx`) with a pinned package version; keep fail-closed on total absence. Owner: `docs/workflow/GIT_IDENTITY_HARDENING.md` §Install wording updates with it.

**S2 — defect 2: the published bin is TypeScript source behind a node shebang.**
> 2. **The published bin is TypeScript source behind a node shebang — the node fallback crashes on modern node.**
>    `packages/agentic-workflow` `bin` points at `bin/agentic-workflow.ts` (source TS, `#!/usr/bin/env node`, per AGENTS.md "shebangs stay env node — the portable fallback"). `bunx` therefore runs node, and node ≥26 refuses type-stripping from node_modules: `ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING` (reproduced with `bunx -y @gtrabanco/agentic-workflow@canary git-identity-check`, node 26.13.0). The portable fallback is broken in fact. Fix within the current packaging model: point `bin` at the tsc-compiled JS in `dist/` (export shape already contract-owned), keeping sources in the package; the shebang/graph decision is defect 3's.

**S3 — defect 3: decision required — distribution shape.**
> 3. **DECISION REQUIRED (owner): distribution shape — compiled binary per platform vs compiled JS.**
>    The compiled-runner direction (enabled by #1045/#1011) assumed "bun compile --trim, bun-only". Serving the AOT binary through npm needs platform `optionalDependencies` + cross-compile CI. **This directly revisits #1042 finding 4 (D3/D4), which recorded DEFER with measured evidence (~70 MB/platform, ×6 install size, host resolves bun-else-node today)** — and AGENTS.md's "shebangs stay env node" line if adopted. One of the two records must be amended in the same PR that lands the choice; this unit does not guess which. Minimum regardless of the decision: the published surface must run under both bun and node without a type-stripping crash (defect 2 is the floor, not the ceiling).

**S4 — BUG-1 acceptance.**
> - BUG-1: committing with only `bunx`/`npx` available (no global install, no env var) passes the identity guard; suite covers the shim (both copies) with package-runner resolution and total-absence refusal unchanged.

**S5 — BUG-2 acceptance.**
> - BUG-2: `bunx -y @gtrabanco/agentic-workflow git-identity-check` runs under node ≥26 (no ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING) and under bun.

**S6 — BUG-3 acceptance.**
> - BUG-3: a recorded owner decision amends #1042 D3/D4 or cites it as unchanged; exactly one distribution shape documented, with AGENTS.md consistency.

**S7 — red-first acceptance.**
> - The three commits follow red-first (sibling suites land before implementations).

**S8 — dependencies.**
> Blocked by #1042 only for defect 3's decision record (D3/D4 amendment lives in that audit's disposition). Defects 1 and 2 are independent, are the urgent half, and may land before #1042 resolves. No other blockers.

## Acceptance criteria

Frozen at the cut; the `ac-hash:` frontmatter line is this section's hash.

1. **S1, S4 — the identity shim resolves the documented transports and keeps fail-closed.** `bun test tests/identity-hook-install.test.ts` exits 0 with cases proving a spaced `AGENTIC_WORKFLOW_BIN` is tokenized, the checkout-local bin precedes PATH, PATH is used when no local bin exists, `bunx -y`, `npx -y` and `pnpm dlx` each resolve the pinned package, and total absence still exits 1 naming the missing CLI; `bash template/.agentic-workflow/hooks/tests/test-hook-shims.sh` exits 0.
2. **S2, S5 — the published bin runs under node ≥26 and bun.** `node --version` reports a version ≥26 and the packed crate's `dist/bin/agentic-workflow.js git-identity-check --help` exits 0 under both `node` and `bun` with no `ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`; `bun test tests/pack-bin.test.ts` exits 0.
3. **S3, S6 — one distribution shape is recorded and AGENTS.md is consistent.** `docs/fix/1116-identity-guard-ordinary-commits/decisions.md` carries D1 citing the recorded owner decision `docs/fix/1042-bun-150-migration-d9/decisions.md` D12; `docs/fix/1042-bun-150-migration-d9/SPEC.md`'s Non-goals D3/D4 line names D12 as superseding the deferral; `AGENTS.md` names the AOT platform binary plus the Node-compatible JS launcher fallback in its runtime convention.
4. **S7 — the suite commit precedes the implementation commit.** The shim-resolution cases land in their own commit before the shim implementation commit, both observed (`bun test tests/identity-hook-install.test.ts` red before, green after), and `bun scripts/red-first.ts` exits 0 with 0 findings.
5. **S8 — the dependency is honored without touching #1042's implementation.** The diff contains no change to `packages/agentic-workflow/src/` or to any #1042 implementation surface; the only #1042 change is its D3/D4 record line, amended to cite D12.

## Impact

- `template/.agentic-workflow/hooks/git-identity-check.sh` (and the installed
  copy in `.agentic-workflow/hooks/` copied from it) gains the resolution order
  env var → checkout-local bin → PATH → `bunx -y` → `npx -y` → `pnpm dlx` at a
  pinned package version. The check itself remains in the crate module
  `src/guard/git-identity.ts`; the shim never learns a rule.
- `docs/workflow/GIT_IDENTITY_HARDENING.md` and its mirror
  `template/docs/workflow/GIT_IDENTITY_HARDENING.md` §Install wording change
  with it; `template/.agentic-workflow/hooks/README.md` states the same
  resolution and degradation.
- The published bin route is already the `dist/bin/agentic-workflow.js`
  launcher plus `dist/bin/agentic-workflow-cli.js` fallback (base commits
  `dab184d77`, `04e322f9b`, and the platform-payload commits of fix 1149);
  this unit verifies the node ≥26 and bun behavior and does not re-route it.
- `docs/fix/1042-bun-150-migration-d9/SPEC.md` Non-goals D3/D4 and `AGENTS.md`
  §Runtime convention stop contradicting `docs/fix/1042-bun-150-migration-d9/decisions.md`
  D12 (owner clarification 2026-12-22): compiled AOT platform binary selected by
  the npm launcher, with the bundled JS CLI fallback under node.
- Consumers: the pre-commit gate body (reads the shim), `init-workspace`'s
  identity-hardening consent path (copies the shim), `hook-shims`/identity hook
  suites, and `tests/pack-bin.test.ts`'s published-surface proof.

## Surfaces

- `docs`
- `packages/agentic-workflow`
- `template`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `template/.agentic-workflow/hooks/git-identity-check.sh` | env-var tokenization, checkout-local bin, PATH, package-runner fallback (`bunx -y` → `npx -y` → `pnpm dlx`) with fail-closed absence | delivered at P2 |
| `docs/workflow/GIT_IDENTITY_HARDENING.md` + `template/docs/workflow/GIT_IDENTITY_HARDENING.md` | §Install wording states the resolution order and package-runner fallback | delivered at P2 |
| `template/.agentic-workflow/hooks/README.md` | resolution paragraph and degradation row stay current | delivered at P2 |
| `docs/fix/1042-bun-150-migration-d9/SPEC.md` | Non-goals D3/D4 cites D12 supersession | delivered at P4 |
| `AGENTS.md` | runtime convention names the AOT platform binary and the JS launcher fallback consistently | delivered at P4 |
| `docs/ROADMAP.md` + `docs/generated/units.md` | fix row and projection rendered through their writers | delivered at P4/P5 |

## Non-functional requirements

The charter names no separate Standing requirements list beyond its domain
policies; each row answers from the request or `n/a`.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| security-by-default | the identity guard's fail-closed contract | covered: the shim still refuses a commit when no CLI resolves; it never weakens the profile or signing rule |
| error states | total absence, bad env override, missing package runner | covered: absence exits 1 with the existing message; env override is tokenized; absent runners fall through fail-closed |
| observability | the shim's stderr refusal | n/a — no new receipt; the existing message is unchanged |
| performance | resolution order | covered: checkout-local bin and PATH are checked before spawning a package runner; the pinned package runner is only a fallback |
| a11y, i18n-and-copy | committed artifacts | `n/a` — no user-facing UI; every committed artifact is English (IR9) |

## Retirements

No surface retires: the shim keeps its contract (resolve, exec, forward exit)
and gains the missing resolution branches. The old single-token env-var
assumption is replaced within the same file; `rg -n 'exec "\$bin"' template/.agentic-workflow/hooks/git-identity-check.sh` still matches the single-binary path, and its shell suite stays green. Nothing else is removed.

## Non-goals

- Not re-deciding the distribution shape: `docs/fix/1042-bun-150-migration-d9/decisions.md` D12 (owner clarification 2026-12-22) already chose compiled AOT platform packages + launcher + JS fallback; this unit cites it and reconciles the stale record.
- Not touching `#1042`'s implementation surfaces or the platform packages.
- Not changing the identity profile vocabulary, signing policy, or rule implementation.
- Not generalizing the package-runner resolution to other hooks; the issue names `git-identity-check.sh` only.
- Not adding a second runner version literal to `template/`; the pin is read from the installed package manifest/pin sources at runtime (owner: `fix 718` D6).

## Risk tier

Computed by the crate's own classifier, pasted verbatim, never chosen.

- **Cut verdict** — `standard` (`reason_kind: executable-content` — 2 path(s) carry executable content) · **Task Size** — `understood: true`, `contained_risk: contained`, `resumable_from_diff: true`, `ceremony: unit-doc`, `verification: gates` · **signals** — `[]`
- **Named high-risk item** — none — not a high-tier unit

```json
{"contract":"risk-tier-verdict@1","tier":"standard","reason":"2 path(s) carry executable content: template/.agentic-workflow/hooks/git-identity-check.sh, tests/identity-hook-install.test.ts","reason_kind":"executable-content","task_size":{"understood":true,"contained_risk":"contained","resumable_from_diff":true,"ceremony":"unit-doc","verification":"gates"},"signals":[]}
```

## Future

none — nothing was deferred.

## Future cost

| Standing obligation | Who it binds |
|---|---|
| The template ships no second runner version literal; package-runner resolution reads the installed pin at runtime, so a version move stays a release stamp, never a template edit | future edits to `template/.agentic-workflow/hooks/` |
| The identity shim never re-implements the profile rule; all decision logic stays in `packages/agentic-workflow/src/guard/git-identity.ts` | future hook changes |

## Applicable tests

- `tests/identity-hook-install.test.ts` — new resolution cases (spaced env override, checkout-local bin before PATH, PATH, `bunx -y`, `npx -y`, `pnpm dlx`, total absence unchanged) and the annex/mirror install wording.
- `packages/agentic-workflow/test/hook-shims.test.ts` — existing shim shape remains green.
- `template/.agentic-workflow/hooks/tests/test-hook-shims.sh` — existing forwarding, exit code and degradation cases remain green.
- `tests/identity-hook-parity.test.ts`, `packages/agentic-workflow/test/git-identity.hook.test.ts`, `packages/agentic-workflow/test/git-identity-inprocess.test.ts` — identity rule regression.
- `tests/pack-bin.test.ts` — published launcher under plain node 26 and the emitted JS graph.
- `tests/identity-hook-install.test.ts` also carries the docs resolution assertion.

## Known pre-existing issues

- **Defect 2 is already fixed in the base tree** by `#1042` commits `dab184d77` (JS bin emit/repoint) and `04e322f9b` (platform launcher + JS fallback). **does-not-affect** this unit's deliverable: P3 verifies it with node ≥26 and bun; no bin source is changed here.
- **Defect 3's decision record already exists** as `docs/fix/1042-bun-150-migration-d9/decisions.md` D12 (2026-12-22). The stale contradiction in that unit's SPEC Non-goals D3/D4 and `AGENTS.md`'s runtime paragraph is amended at P4. **does-not-affect** defects 1 and 2.
- **The root gate's shell suites and `pack-bin` need the schema `dist/` build** (gitignored); `bun run --cwd packages/agentic-workflow-schema build` prepares it. **does-not-affect** the shim cases; recorded for reproducibility.
- **`tests/bench-aot.test.ts` needs the gitignored `dist-compile/agentic-workflow` binary** (the same pre-existing checkout issue #1042 recorded); the full gate bails there when it is absent. **does-not-affect** this unit's steps; the selected 9-step offline gate is green.
- **`site-doctor` needs the gitignored `apps/site/dist` build**; it reports missing assembled dist files on a clean checkout. **does-not-affect** this unit's steps; the affected gate steps are green.

## Tasks

- P1 — Cut the unit doc with the frozen ledgers, paste the triage block, register the `## Fixes` row through the writer, and commit the doc baseline before any code.
  (validator: `bunx -y @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 unit-doc 1116-identity-guard-ordinary-commits validate` exits 0)
  (Implements: S1, S2, S3, S4, S5, S6, S7, S8)
  - Relevant files: docs/fix/1116-identity-guard-ordinary-commits/SPEC.md, docs/fix/1116-identity-guard-ordinary-commits/planning-evidence.md, docs/fix/1116-identity-guard-ordinary-commits/planning-obligations.md, docs/fix/1116-identity-guard-ordinary-commits/decisions.md
- P2 — Defect 1: add the red suite cases in their own commit, then implement the shim resolution order (env var, checkout-local bin, PATH, `bunx -y`, `npx -y`, `pnpm dlx`) with the pin read at runtime, plus the annex, mirror and hooks README wording.
  (validator: `bun test tests/identity-hook-install.test.ts` exits 0 and `bash template/.agentic-workflow/hooks/tests/test-hook-shims.sh` exits 0)
  (Implements: S1, S4, S7)
  - Relevant files: template/.agentic-workflow/hooks/git-identity-check.sh, template/.agentic-workflow/hooks/README.md, docs/workflow/GIT_IDENTITY_HARDENING.md, template/docs/workflow/GIT_IDENTITY_HARDENING.md, tests/identity-hook-install.test.ts
- P3 — Defect 2: prove the published launcher's `git-identity-check` help path under node ≥26 and bun from a packed/installed copy; no bin implementation change is expected because the base carries #1042 D11/D12.
  (validator: `bun test tests/pack-bin.test.ts` exits 0 and the scratch packed copy's `node dist/bin/agentic-workflow.js git-identity-check --help` and `bun dist/bin/agentic-workflow.js git-identity-check --help` exit 0)
  (Implements: S2, S5)
  - Relevant files: packages/agentic-workflow/package.json, packages/agentic-workflow/bin/launcher.ts, tests/pack-bin.test.ts
- P4 — Defect 3 documentation: record D1 citing #1042 D12, amend `#1042`'s Non-goals D3/D4 and `AGENTS.md`, and ship the changeset.
  (validator: `rg -n 'Superseded by .*D12' docs/fix/1042-bun-150-migration-d9/SPEC.md` matches 1, `rg -n 'D12' docs/fix/1116-identity-guard-ordinary-commits/decisions.md` matches ≥1, `bun scripts/lint-changeset.ts .changeset/1116-identity-guard-ordinary-commits.md` exits 0)
  (Implements: S3, S6, S8)
  - Relevant files: docs/fix/1116-identity-guard-ordinary-commits/decisions.md, docs/fix/1042-bun-150-migration-d9/SPEC.md, AGENTS.md, .changeset/1116-identity-guard-ordinary-commits.md
- P5 — State surfaces through their writers: render the generated projection and record the session journal fragment; the roadmap row moves through the fixrow writer.
  (validator: `bunx -y @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 docs-generate --check` exits 0 and `bunx -y @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 unit-doc 1116-identity-guard-ordinary-commits validate` exits 0)
  (Implements: S8)
  - Relevant files: docs/ROADMAP.md, docs/generated/units.md, .agentic-workflow/journal/
- P6 — Close the obligations: run every validator foreground, record the evidence lines, flip rows to verified, run the gates and hand the diff to the owner as external verifier.
  (validator: `bunx -y @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 unit-doc 1116-identity-guard-ordinary-commits validate` exits 0 and `bun scripts/red-first.ts` prints `verdict: PASS`)
  (Implements: S7, S8)
  - Relevant files: docs/fix/1116-identity-guard-ordinary-commits/SPEC.md, docs/fix/1116-identity-guard-ordinary-commits/planning-obligations.md

## Triaged steps

> Pasted verbatim from `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 unit-route --triage 1116-identity-guard-ordinary-commits`; the owner's `aw-apply` invocation chose the local-minimal route, so the relay lines are recorded as the generator's state, not dispatched.

```text
TRIAGE — 1116-identity-guard-ordinary-commits (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/1116-identity-guard-ordinary-commits
relay-seam: ask (relay.seam; absent = relays) — the question stays open
relay-next: create .agentic-workflow/relays/1116-identity-guard-ordinary-commits/ (charter → docs/fix/1116-identity-guard-ordinary-commits/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 1116-identity-guard-ordinary-commits P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/1116-identity-guard-ordinary-commits/status.md then agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/1116-identity-guard-ordinary-commits", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review · final duty (coherence-review leg): push the branch, open the PR with `Closes #<issue>` and the unit doc as verification record, post the `/review-change` receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run `runner relay check 1116-identity-guard-ordinary-commits` to PASS before writing `State: Complete`
```

## Findings

No OPEN row at the cut: nothing has been persisted by `review-change` or
`triage-issue` yet.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-29, the issue, verbatim (the forge body as read at
  `fix/1116-identity-guard-shim`):

  ```
  ## Summary

  Three chained defects block ordinary commits in this checkout — the identity pre-commit guard refuses or crashes on every path that should be the default. Together they force `--no-verify` or a manual env var, which the hooks exist to avoid. Evidence reproduced live 2026-12-22.

  ## The three defects (one unit, one fix set)

  1. **The identity shim cannot resolve a package-runner invocation.**
     `.agentic-workflow/hooks/git-identity-check.sh` (and its published mirror `template/.agentic-workflow/hooks/git-identity-check.sh`) resolves only `AGENTIC_WORKFLOW_BIN` or a global `agentic-workflow` on PATH, then `exec "$bin" git-identity-check "$@"`. A value with spaces (`bunx -y @gtrabanco/agentic-workflow`) is treated as ONE filename and fails (`No such file or directory`). The CLI's own usage line recommends `bunx @gtrabanco/agentic-workflow@<pin>` — the shim does not support the transport the package documents. Fix: resolution order env var → checkout-local bin (dev) → PATH → `bunx -y` → `npx -y` (→ `pnpm dlx`) with a pinned package version; keep fail-closed on total absence. Owner: `docs/workflow/GIT_IDENTITY_HARDENING.md` §Install wording updates with it.

  2. **The published bin is TypeScript source behind a node shebang — the node fallback crashes on modern node.**
     `packages/agentic-workflow` `bin` points at `bin/agentic-workflow.ts` (source TS, `#!/usr/bin/env node`, per AGENTS.md "shebangs stay env node — the portable fallback"). `bunx` therefore runs node, and node ≥26 refuses type-stripping from node_modules: `ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING` (reproduced with `bunx -y @gtrabanco/agentic-workflow@canary git-identity-check`, node 26.13.0). The portable fallback is broken in fact. Fix within the current packaging model: point `bin` at the tsc-compiled JS in `dist/` (export shape already contract-owned), keeping sources in the package; the shebang/graph decision is defect 3's.

  3. **DECISION REQUIRED (owner): distribution shape — compiled binary per platform vs compiled JS.**
     The compiled-runner direction (enabled by #1045/#1011) assumed "bun compile --trim, bun-only". Serving the AOT binary through npm needs platform `optionalDependencies` + cross-compile CI. **This directly revisits #1042 finding 4 (D3/D4), which recorded DEFER with measured evidence (~70 MB/platform, ×6 install size, host resolves bun-else-node today)** — and AGENTS.md's "shebangs stay env node" line if adopted. One of the two records must be amended in the same PR that lands the choice; this unit does not guess which. Minimum regardless of the decision: the published surface must run under both bun and node without a type-stripping crash (defect 2 is the floor, not the ceiling).

  ## Dependencies

  Blocked by #1042 only for defect 3's decision record (D3/D4 amendment lives in that audit's disposition). Defects 1 and 2 are independent, are the urgent half, and may land before #1042 resolves. No other blockers.

  ## Acceptance

  - BUG-1: committing with only `bunx`/`npx` available (no global install, no env var) passes the identity guard; suite covers the shim (both copies) with package-runner resolution and total-absence refusal unchanged.
  - BUG-2: `bunx -y @gtrabanco/agentic-workflow git-identity-check` runs under node ≥26 (no ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING) and under bun.
  - BUG-3: a recorded owner decision amends #1042 D3/D4 or cites it as unchanged; exactly one distribution shape documented, with AGENTS.md consistency.
  - The three commits follow red-first (sibling suites land before implementations).



  ## Surfaces

  - `docs`
  - `packages/agentic-workflow`
  - `template`
  ```
- **E1** — 2026-12-29, `PATH="$HOME/.bun/bin:/usr/bin:/bin" env -u AGENTIC_WORKFLOW_BIN bash template/.agentic-workflow/hooks/git-identity-check.sh --root <scratch>` on the base shim · exit 1 · `agentic-workflow git identity: the agentic-workflow CLI is not installed, so the identity cannot be verified and the commit is refused; install @gtrabanco/agentic-workflow or set AGENTIC_WORKFLOW_BIN` — the frozen defect-1 reproducer (bunx on PATH is not used by the base shim).
- **E2** — 2026-12-29, `bun test packages/agentic-workflow/test/hook-shims.test.ts tests/identity-hook-install.test.ts tests/identity-hook-parity.test.ts packages/agentic-workflow/test/git-identity.hook.test.ts` at the cut · exit 0 · `66 pass, 0 fail` — baseline identity/hook suites green.
- **E3** — 2026-12-29, `bash template/.agentic-workflow/hooks/tests/test-hook-shims.sh` at the cut · exit 0 · `23 case(s), 0 failure(s)` — baseline shell shim corpus green.
- **E4** — 2026-12-29, `bun test tests/identity-hook-install.test.ts` at red commit `9dbfc786d` · exit 1 · `6 pass · 5 fail` (the five new resolution cases failed on the base shim; every pre-existing case passed).
- **E5** — 2026-12-29, `bun test tests/identity-hook-install.test.ts` at `f3585327c` · exit 0 · `11 pass · 0 fail` — shim resolution, commit with only bunx, and docs wording cases green.
- **E6** — 2026-12-29, `bash template/.agentic-workflow/hooks/tests/test-hook-shims.sh` at `f3585327c` · exit 0 · `23 case(s), 0 failure(s)` — shim shape, forwarding, exit-code and degradation cases unchanged.
- **E7** — 2026-12-29, `bun test tests/identity-hook-parity.test.ts packages/agentic-workflow/test/git-identity.hook.test.ts packages/agentic-workflow/test/git-identity-inprocess.test.ts packages/agentic-workflow/test/hook-shims.test.ts` · exit 0 · `95 pass · 0 fail`.
- **E8** — 2026-12-29, `bash template/.agentic-workflow/hooks/tests/test-git-identity-check.sh` · exit 0 · `31 case(s), 0 failure(s)`.
- **E9** — 2026-12-29, `bun test tests/pack-bin.test.ts` · exit 0 · `2 pass · 0 fail` (packed launcher under plain node 26).
- **E10** — 2026-12-29, `bun -e` spawning `node v26.13.0` and `bun 1.5.0` on `packages/agentic-workflow/dist/bin/agentic-workflow.js git-identity-check --help` · exit 0 · both `status: 0`, no `ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`.
- **E11** — 2026-12-29, `rg -c 'checkout-local bin' docs/workflow/GIT_IDENTITY_HARDENING.md template/docs/workflow/GIT_IDENTITY_HARDENING.md template/.agentic-workflow/hooks/README.md` · exit 0 · `1` each.
- **E12** — 2026-12-29, `rg -n 'Superseded by .*D12' docs/fix/1042-bun-150-migration-d9/SPEC.md` matches 1, `rg -n 'D12' docs/fix/1116-identity-guard-ordinary-commits/decisions.md` matches 1, `rg -n 'JS launcher|fallback' AGENTS.md` matches 10.
- **E13** — 2026-12-29, `bun scripts/lint-changeset.ts .changeset/1116-identity-guard-ordinary-commits.md` exit 0 (`ok`), `bun scripts/version-parity-gate.ts --content --base origin/main` exit 0 (`VERDICT: PASS`), `bunx -y @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 docs-generate --check` exit 0 (`verdict: PASS`).
- **E14** — 2026-12-29, `bun scripts/red-first.ts` · exit 0 · `red-first: 0 finding(s)`, `verdict: PASS`.
- **E15** — 2026-12-29, `bunx -y @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 unit-doc 1116-identity-guard-ordinary-commits validate` · exit 0 · `{"ok": true, "violations": []}`; `unit-doc 1042-bun-150-migration-d9 validate` · exit 0 · `ok: true`; `ceremony docs check-docs-language .` · exit 0 · `{"valid": true, "es-files": []}`; `guide-bytes --root . --json` · exit 0 · `verdict: ok`.
- **E16** — 2026-12-29, `bunx -y @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 journal write --kind narrative ...` · exit 0 · `.agentic-workflow/journal/20261229T212612Z-fix-1116-identity-guard-shim-narrative-local.md` (1,100 bytes).
- **C1** — 2026-12-29, the correction batch on `external-verify.md` 2026-12-29's Advisory 1 (route: local-minimal, tier re-classified `standard` `executable-content` at `ceremony tier classify --paths …`): red `1f5079f0b` pins two cases — the checkout-local launcher precedes the dev `.ts` bin, and a partial checkout whose `.ts` bin cannot load refuses with the shim message, never a node traceback (both observed failing at the base shim, 11 pass / 2 fail) — green `5451aebe2` lands the resolution (launcher `packages/agentic-workflow/dist/bin/agentic-workflow.js` first, the dev `.ts` through `bun` when present, skipped when not) plus the annex/mirror/hooks-README wording naming that order; `bun test tests/identity-hook-install.test.ts` · exit 0 · `13 pass · 0 fail`.
- **E17** — 2026-12-29, `bash template/.agentic-workflow/hooks/tests/test-hook-shims.sh` · exit 0 · `23 case(s), 0 failure(s)`; `bash template/.agentic-workflow/hooks/tests/test-git-identity-check.sh` · exit 0 · `31 case(s), 0 failure(s)` — shim shape, argv forwarding and identity-rule cases unchanged by the batch.
- **E18** — 2026-12-29, `bun test tests/identity-hook-parity.test.ts packages/agentic-workflow/test/git-identity.hook.test.ts packages/agentic-workflow/test/git-identity-inprocess.test.ts packages/agentic-workflow/test/hook-shims.test.ts` · exit 0 · `95 pass · 0 fail`; `bun test tests/pack-bin.test.ts` · exit 0 · `2 pass · 0 fail` — the identity/parity and published-surface regression ring stays green.
- **E19** — 2026-12-29, `bun scripts/red-first.ts` · exit 0 · `red-first: 0 finding(s)`, `verdict: PASS`; `bun scripts/lint-changeset.ts .changeset/1116-identity-guard-ordinary-commits.md` ok; `bun scripts/version-parity-gate.ts --content --base origin/main` · `VERDICT: PASS`; `docs-generate --check` · PASS · roadmap unchanged; `guide-bytes --root . --json` · `"verdict": "ok"`; `ceremony docs check-docs-language .` · valid `[]`.
- **C2** — 2026-12-30, the owner-ordered findings repair (both triaged code findings): red `ae9cec78a` pins five cases (three for the checkout-local bins — the launcher skipped when the crate graph is unfetched or node is absent, the dev `.ts` skipped under a graph-less bun; two for `index-sync.sh` — a `.ts` override runs through bun and a host-unusable override falls through to PATH) — green `3ab21e2f6` lands the guards (`graph_resolves` beside the target bin; launcher needs `node`; the dev bin needs `bun`; `index-sync.sh`'s `override_runs` keys the crate's own bins, a `.ts` override runs via `bun`, an unusable override falls through exactly like a stale pin — the #1042 V4 class closes in-tree) and green `5452d9be8` scopes that guard to the crate bins only (a PATH wrapper stays direct), fixing AC24's fixture shape; the annex, its mirror and the hooks README name the guards (`1dc282826`). Evidence: `bun test tests/identity-hook-install.test.ts` 16 pass · 0 fail; shell corpora 26/26 + 31/31; the identity/parity ring 111 pass · 0 fail; `bun test test/doc-discipline.test.ts` 21/21 with `AGENTIC_WORKFLOW_BIN` exported to the dev `.ts` (the V4 recheck shape now creates the store via the PATH fall-through) — E20–E22.
- **E20** — 2026-12-30, `bun test tests/identity-hook-install.test.ts` · exit 0 · `16 pass · 0 fail` (three new checkout-local guard cases + two fall-through/bun cases green at the red corpus's six); `bash template/.agentic-workflow/hooks/tests/test-hook-shims.sh` · exit 0 · `26 case(s), 0 failure(s)` (the two .ts-override cases + the unfetched-graph fall-through); `bash template/.agentic-workflow/hooks/tests/test-git-identity-check.sh` · exit 0 · `31 case(s), 0 failure(s)`.
- **E21** — 2026-12-30, `bun test tests/identity-hook-parity.test.ts packages/agentic-workflow/test/git-identity.hook.test.ts packages/agentic-workflow/test/git-identity-inprocess.test.ts packages/agentic-workflow/test/hook-shims.test.ts tests/pack-bin.test.ts` · exit 0 · `113 pass · 0 fail` (with doc-discipline under the same gate env: `bun test packages/agentic-workflow/test/doc-discipline.test.ts` · exit 0 · `21 pass · 0 fail`, re-run WITH `AGENTIC_WORKFLOW_BIN=$PWD/bin/agentic-workflow.ts` exported — the V4 recheck shape — also `21 pass · 0 fail`: the store is created through the PATH fall-through).
- **E22** — 2026-12-30, `bun scripts/red-first.ts` · exit 0 · `red-first: 0 finding(s)`, `verdict: PASS`; `bun scripts/local-gate.ts --skip-network --jobs 4` · exit 0 · `local-gate: PASS — 18 step(s) in 319s` (the slowest steps named against the gate's wall note, none this unit's).
- **G1** — 2026-12-29, `bun scripts/local-gate.ts --skip-network --only docs-generated-projection,version-parity-content,journal-carrier-check,log-immutability,secret-scan,unit-lineage,skill-context-budgets,identity-resolved,worktree-guard` · exit 0 · `local-gate: PASS — 9 step(s) in 4s`. Full `bun scripts/local-gate.ts --skip-network --jobs 4` exited 1 on pre-existing checkout prerequisites (`tests/bench-aot.test.ts` absent `dist-compile/` binary; `site-doctor` absent `apps/site/dist/`), not on this unit's surfaces — cleared at E22 after the budgets re-pin.

## Next

The owner is the external verifier for `fix/1116-identity-guard-shim`: review the diff and run `/aw-review docs/fix/1116-identity-guard-ordinary-commits`; no further phase is pending.

## References

- Issue [#1116](https://github.com/gtrabanco/agentic-workflow/issues/1116)
- `docs/fix/1042-bun-150-migration-d9/decisions.md` D12 — the recorded distribution-shape decision
- `docs/workflow/GIT_IDENTITY_HARDENING.md` — the identity annex §Install
- `skills/runner-contract/references/RUNNER.md` — the pin and launcher contract
- `docs/fix/718-embedding-pass-improvements/SPEC.md` D6 — the no-second-version-literal rule

## Branch

`fix/1116-identity-guard-shim`

## Depends on

none — #1042 is closed and its D12 decision is recorded; no open blocker.

## Regression scope

| Scenario | Verified by |
|---|---|
| The identity rule and profile behavior stay unchanged in both carriers | `bun test tests/identity-hook-parity.test.ts` and `bun test packages/agentic-workflow/test/git-identity.hook.test.ts` exit 0 |
| The existing shim shape, argv forwarding and total-absence refusal stay intact | `bash template/.agentic-workflow/hooks/tests/test-hook-shims.sh` exits 0 |
| The published launcher keeps serving node ≥26 | `bun test tests/pack-bin.test.ts` exits 0 |
| The roadmap row and generated projection stay writer-owned | `bunx -y @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 docs-generate --check` exits 0 |
