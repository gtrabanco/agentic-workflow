# migration-census.md — 840-test-economy-ladder (P1)

> Derived, never copied: `bun docs/features/840-test-economy-ladder/census-recount.mjs`
> re-derives every count from the tree (`scripts/*.test.mjs` imports + test-obligation
> `protects=` headers). Re-run it after any suite lands or moves.

## Reconciliation with the issue's count

| day | count the record claims | tree answers |
|---|---|---|
| issue #840 §Constraint 3 (2026-12-09) | 64 product suites to migrate | **79** (2026-12-15) |
| design note (2026-12-15, pre-census) | 78 | **79** |
| research R1 (2026-12-15) | 111 suites name package paths | 115 by any path mention |

The issue's 64 and the design's 78 both drifted; the tree is authoritative.

The derived rule (`census-recount.mjs`):

1. **integration** — the 8 documented CLI-integration suites stay in `scripts/`.
2. **gate** — a suite whose own `protects=` names `scripts/` (gate machinery; its sibling-suite keeps it in `scripts/`).
3. **move** — a suite that protects `packages/*` code or imports it, minus the two stay sets above.
4. **stay** — no package read and no scripts protects: gate/tooling suites that stay in `scripts/` under the residency rule's own wording.

The four buckets partition the 160 `scripts/*.test.mjs` suites:

| bucket | count |
|---|---|
| move → packages/*/test/ | 79 |
| integration (stay) | 8 |
| gate (stay) | 47 |
| stay (unclassified, gate/tooling) | 26 |
| **total** | **160** |

## Destination packages (the move set)

| destination | suites |
|---|---|
| `packages/agentic-workflow/test/` | 70 |
| `packages/agentic-workflow-schema/test/` | 8 |
| `packages/pi-agentic-workflow/test/` | 1 |
| **total moved** | **79** |

## The 8 integration suites that stay in scripts/

| suite | protects |
|---|---|
| `scripts/capabilities.test.mjs` | `packages/agentic-workflow/src/runner/capabilities.mjs` |
| `scripts/ceremony-profile.test.mjs` | `packages/agentic-workflow/src/runner/ceremony-profile.mjs` |
| `scripts/delivery-conditions.test.mjs` | `packages/agentic-workflow/src/delivery-conditions/index.mjs` |
| `scripts/gate-receipt.test.mjs` | `packages/agentic-workflow/src/gate-receipt/index.mjs` |
| `scripts/path-protection.test.mjs` | `packages/agentic-workflow/src/path-policy.mjs` |
| `scripts/pre-execution-timeline.test.mjs` | `packages/agentic-workflow-schema/src/pre-execution.ts` |
| `scripts/relay-packet.test.mjs` | `packages/agentic-workflow/src/relay/Packet.mjs` |
| `scripts/review-receipt.test.mjs` | `packages/agentic-workflow/src/review-receipt/index.mjs` |

## The 47 gate-machinery suites that stay in scripts/ (own protects names scripts/)

| suite | protects |
|---|---|
| `scripts/canary-tag.test.mjs` | `scripts/canary-tag.mjs` |
| `scripts/changeset-create.test.mjs` | `scripts/changeset-create.mjs` |
| `scripts/check-changelog-row.test.mjs` | `scripts/check-changelog-row.mjs` |
| `scripts/cli-coverage.test.mjs` | `skills,template,packages/agentic-workflow/README.md,skills/runner-contract/references/RUNNER.md,packages/agentic-workflow/src/runner/cli.mjs,scripts/local-gate.mjs` |
| `scripts/corpus-delta-check.test.mjs` | `scripts/corpus-delta-check.mjs` |
| `scripts/dependency-gate.test.mjs` | `scripts/local-gate.mjs` |
| `scripts/discriminated-at.test.mjs` | `scripts/discriminated-at.mjs` |
| `scripts/forge-read-drift.test.mjs` | `scripts/forge-read-drift.mjs` |
| `scripts/gate-producer-drift.test.mjs` | `scripts/gate-producer-drift.mjs,skills/pre-execution-review/references/LEDGERS.md` |
| `scripts/git-config-writes.test.mjs` | `scripts/git-config-writes.mjs` |
| `scripts/git-env.test.mjs` | `scripts/git-env.mjs` |
| `scripts/golden-fixture.test.mjs` | `scripts/fixtures/golden-fixture,docs/workflow/GOLDEN_FIXTURE.md` |
| `scripts/identity-hook-parity.test.mjs` | `scripts/push-identity-check.mjs,scripts/git-config-writes.mjs` |
| `scripts/identity-resolved.test.mjs` | `scripts/identity-resolved.mjs` |
| `scripts/invocation-drift.test.mjs` | `scripts/invocation-drift.mjs` |
| `scripts/lint-changeset.test.mjs` | `scripts/lint-changeset.mjs` |
| `scripts/local-gate.test.mjs` | `scripts/local-gate.mjs` |
| `scripts/log-immutability.test.mjs` | `scripts/log-immutability.mjs` |
| `scripts/npm-availability-wait.test.mjs` | `scripts/npm-availability-wait.mjs` |
| `scripts/npm-version-gate.test.mjs` | `scripts/npm-version-gate.mjs` |
| `scripts/perf-benchmarks.test.mjs` | `scripts/perf-benchmarks.mjs,skills/performance-patterns/references/PATTERNS.md,skills/performance-patterns/references/RULES.md` |
| `scripts/pi-durable-spike.test.mjs` | `scripts/pi-durable-spike.mjs` |
| `scripts/pin-watch.test.mjs` | `scripts/pin-watch.mjs` |
| `scripts/published-refs.test.mjs` | `scripts/published-refs.mjs` |
| `scripts/push-identity-check.test.mjs` | `scripts/push-identity-check.mjs` |
| `scripts/reading-coverage.test.mjs` | `docs/fix/646-docs-skills-reconciliation/second-read.md,scripts/reading-coverage.mjs` |
| `scripts/red-first.test.mjs` | `scripts/red-first.mjs` |
| `scripts/release.test.mjs` | `scripts/release.mjs` |
| `scripts/retention-declaration.test.mjs` | `scripts/retention-declaration.mjs` |
| `scripts/rigidity-review.test.mjs` | `scripts/rigidity-review.mjs` |
| `scripts/run-root-suite.test.mjs` | `scripts/run-root-suite.mjs` |
| `scripts/skill-lint.test.mjs` | `scripts/skill-lint.mjs` |
| `scripts/skill-surface-counts.test.mjs` | `AGENTS.md,scripts/skill-surface-counts.mjs` |
| `scripts/structural-sibling-pins.test.mjs` | `scripts/structural-sibling-pins.mjs` |
| `scripts/telemetry-report.test.mjs` | `scripts/telemetry-report.mjs` |
| `scripts/temp-hygiene.test.mjs` | `scripts/temp-hygiene.mjs` |
| `scripts/temp-root.test.mjs` | `scripts/temp-root.mjs` |
| `scripts/tier-cost.test.mjs` | `scripts/tier-cost.mjs` |
| `scripts/tmp-gc.test.mjs` | `scripts/tmp-gc.mjs` |
| `scripts/typescript-patterns.test.mjs` | `skills/typescript-patterns,scripts/fixtures/typescript-patterns` |
| `scripts/unit-cycle.test.mjs` | `scripts/unit-cycle.mjs` |
| `scripts/update-dev-tools.test.mjs` | `scripts/update-dev-tools.mjs` |
| `scripts/update-tools.test.mjs` | `scripts/update-tools.mjs` |
| `scripts/version-parity-gate.test.mjs` | `scripts/version-parity-gate.mjs` |
| `scripts/vocabulary-probe.test.mjs` | `scripts/vocabulary-probe.mjs` |
| `scripts/worktree-guard.test.mjs` | `scripts/worktree-guard.mjs` |
| `scripts/worktree-prune-guard.test.mjs` | `scripts/worktree-prune-guard.mjs` |

## The move set (79 suites)

| # | suite | → destination package | what it reads |
|---|---|---|---|
| 1 | `scripts/activity-fusion.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/runner/catalog.json` |
| 2 | `scripts/adversarial-verdict.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/adversarial-verdict/index.mjs` |
| 3 | `scripts/audit-pr-receipt.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/review-receipt/index.mjs` |
| 4 | `scripts/batch-scheduler.test.mjs` | `packages/agentic-workflow-schema/test/` | `packages/agentic-workflow/src/batch-scheduler/index.mjs` |
| 5 | `scripts/catalog.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/runner/catalog.json` |
| 6 | `scripts/ceremony-docs.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/runner/ceremony/docs.mjs` |
| 7 | `scripts/ceremony-findings-ledger.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/runner/ceremony/findings.mjs` |
| 8 | `scripts/ceremony-passive.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/runner/ceremony/passive.mjs` |
| 9 | `scripts/ceremony-unit-plan.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/runner/ceremony/unit.mjs` |
| 10 | `scripts/ceremony-workspace.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/runner/ceremony/workspace.mjs` |
| 11 | `scripts/ceremony.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/runner/ceremony/index.mjs` |
| 12 | `scripts/check-skill-context.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/skill-context/index.mjs` |
| 13 | `scripts/config-guards-doc.test.mjs` | `packages/agentic-workflow-schema/test/` | `docs/workflow/CONFIG.md` |
| 14 | `scripts/content-guard-discipline.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/content-guard.mjs` |
| 15 | `scripts/continuation-discipline.test.mjs` | `packages/agentic-workflow/test/` | `docs/workflow/REPOSITORY_STATE.md` |
| 16 | `scripts/correction-budget.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/correction-budget/index.mjs` |
| 17 | `scripts/coverage-gap.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/coverage-gap/index.mjs` |
| 18 | `scripts/decision-promotion.test.mjs` | `packages/agentic-workflow-schema/test/` | `packages/agentic-workflow/src/decision-promotion/index.mjs` |
| 19 | `scripts/dependency-advisory-pass.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/dependency-advisory-pass/index.mjs` |
| 20 | `scripts/diff-guard.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/runner/sensors/diff-guard.mjs` |
| 21 | `scripts/differential-baseline.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/differential-baseline/index.mjs` |
| 22 | `scripts/dimension-regression.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/dimension-regression/index.mjs` |
| 23 | `scripts/doc-discipline.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/doc` |
| 24 | `scripts/docs-generate.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/docs-generate/index.mjs` |
| 25 | `scripts/docs-generated-merge.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/docs-generated-merge/index.mjs` |
| 26 | `scripts/findings-corpus.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/findings-corpus/index.mjs` |
| 27 | `scripts/index-document.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/index-document.mjs` |
| 28 | `scripts/journal-corpus.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/journal-corpus/index.mjs` |
| 29 | `scripts/knowledge-honesty-contract.test.mjs` | `packages/agentic-workflow/test/` | `skills/unit-lane/references/RESEARCH.md` |
| 30 | `scripts/lane-era-lineage.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/runner/unit-route.mjs` |
| 31 | `scripts/ledger-ownership.test.mjs` | `packages/agentic-workflow/test/` | `skills/pre-execution-review/references/LEDGERS.md` |
| 32 | `scripts/ledger-provenance.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/runner/sensors/ledger-provenance.mjs` |
| 33 | `scripts/local-config-contract.test.mjs` | `packages/agentic-workflow-schema/test/` | `packages/agentic-workflow-schema/src/config.ts` |
| 34 | `scripts/machine-ledger-policy.test.mjs` | `packages/agentic-workflow/test/` | `skills/pre-execution-review/references/LEDGERS.md` |
| 35 | `scripts/needs-input.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/runner/sensors/needs-input.mjs` |
| 36 | `scripts/next-recommendations.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/runner/sensors/workflow-status.mjs` |
| 37 | `scripts/next-step-ranking.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/index-document.mjs` |
| 38 | `scripts/normative-drift.test.mjs` | `packages/agentic-workflow-schema/test/` | `AGENTS.md` |
| 39 | `scripts/obligations-invocation.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/bin/agentic-workflow.mjs` |
| 40 | `scripts/phase-lint.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/runner/sensors/phase-lint.mjs` |
| 41 | `scripts/pre-execution-attribution.test.mjs` | `packages/agentic-workflow-schema/test/` | `packages/agentic-workflow/src/runner/sensors/pre-execution-snapshot.mjs` |
| 42 | `scripts/pre-execution-receipt-parent.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/runner/sensors/pre-execution-contract.mjs` |
| 43 | `scripts/pre-execution-sensor.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/runner/sensors/pre-execution-snapshot.mjs` |
| 44 | `scripts/pre-execution-wording-only-manifest.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/index-document.mjs` |
| 45 | `scripts/product-audit-surplus.test.mjs` | `packages/agentic-workflow/test/` | `skills/product-audit/references/AUDIT_DIMENSIONS.md` |
| 46 | `scripts/promise-coherence.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/promise-coherence/index.mjs` |
| 47 | `scripts/prose-gate-inventory.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/prose-gate-inventory/index.mjs` |
| 48 | `scripts/relay-route.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/relay` |
| 49 | `scripts/relevant-files.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/relevant-files/index.mjs` |
| 50 | `scripts/repair-receipt.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/repair-receipt/index.mjs` |
| 51 | `scripts/repository-state.test.mjs` | `packages/agentic-workflow/test/` | `docs/workflow/REPOSITORY_STATE.md` |
| 52 | `scripts/residual-classify.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/residual-classify/index.mjs` |
| 53 | `scripts/restatement-sweep.test.mjs` | `packages/agentic-workflow/test/` | `skills/audit-docs/references/RESTATEMENT.md` |
| 54 | `scripts/retention-debt.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/retention-debt/index.mjs` |
| 55 | `scripts/review-loop-discipline.test.mjs` | `packages/agentic-workflow/test/` | `skills/execute-phase/references/FOLDING.md` |
| 56 | `scripts/review-state.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/review-state/index.mjs` |
| 57 | `scripts/risk-tier-classifier.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/runner/risk-tiers.mjs` |
| 58 | `scripts/roadmap-settle.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/roadmap-settle/index.mjs` |
| 59 | `scripts/scope-manifest.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/scope-manifest/index.mjs` |
| 60 | `scripts/session-close.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/session-close/index.mjs` |
| 61 | `scripts/setup-env.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/setup-env/index.mjs` |
| 62 | `scripts/shared-doc-merge.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/shared-merge/index.mjs` |
| 63 | `scripts/single-repo-leaks.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/single-repo-leaks/index.mjs` |
| 64 | `scripts/spec-by-reference.test.mjs` | `packages/agentic-workflow/test/` | `docs/features/_TEMPLATE/SPEC.md` |
| 65 | `scripts/substrate.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/runner/sensors/substrate.mjs` |
| 66 | `scripts/telemetry-coverage.test.mjs` | `packages/pi-agentic-workflow/test/` | `packages/pi-agentic-workflow/src/extension/log-session-command.ts` |
| 67 | `scripts/test-impact.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/test-impact/index.mjs` |
| 68 | `scripts/test-obligation-tags.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/test-obligation-tags/index.mjs` |
| 69 | `scripts/test-route.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/test-route/index.mjs` |
| 70 | `scripts/tool-choice-parity.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/tool-choice/policy.mjs` |
| 71 | `scripts/triage-setup-defect.test.mjs` | `packages/agentic-workflow/test/` | `skills/triage-issue/references/ISSUE_PROCESS.md` |
| 72 | `scripts/turn-contract-grammar.test.mjs` | `packages/agentic-workflow/test/` | `skills/orchestration-envelope/references/TURN_CONTRACT.md` |
| 73 | `scripts/unit-doc-contract.test.mjs` | `packages/agentic-workflow-schema/test/` | `docs/features/_TEMPLATE/SPEC.md` |
| 74 | `scripts/unit-route.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/runner/unit-route.mjs` |
| 75 | `scripts/vocabulary-parity.test.mjs` | `packages/agentic-workflow-schema/test/` | `packages/agentic-workflow-schema/src/vocabularies.ts` |
| 76 | `scripts/workflow-doctor.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/workflow-doctor/index.mjs` |
| 77 | `scripts/workflow-status-compact.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/runner/sensors/workflow-status.mjs` |
| 78 | `scripts/workflow-status-pre-execution.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/runner/sensors/pre-execution-contract.mjs` |
| 79 | `scripts/workflow-status-sensor.test.mjs` | `packages/agentic-workflow/test/` | `packages/agentic-workflow/src/runner/sensors/workflow-status.mjs` |

## The 26 stay (unclassified) suites

| suite | protects |
|---|---|
| `scripts/capability-inventory.test.mjs` | `docs/CAPABILITIES.md,skills/init-workspace/references/BOOTSTRAP_DISCOVERY.md` |
| `scripts/contributor-route.test.mjs` | `CONTRIBUTING.md,docs/workflow/LOCAL_MODE.md,template/docs/workflow/LOCAL_MODE.md,AGENTS.md` |
| `scripts/domain-separation.test.mjs` | `template/` |
| `scripts/guide-split.test.mjs` | `AGENTS.md,docs/workflow/SKILL_CONTEXT_BUDGETS.json` |
| `scripts/identity-hook-install.test.mjs` | `docs/workflow/GIT_IDENTITY_HARDENING.md,template/.agentic-workflow/hooks/git-identity-check.sh` |
| `scripts/internal-skills-loader.test.mjs` | `.pi/settings.json,skills/aw-apply,skills/aw-review` |
| `scripts/inviolable-rules.test.mjs` | `AGENTS.md,docs/workflow/GATE_INVENTORY.md` |
| `scripts/journal-carrier-ci.test.mjs` | `.github/workflows` |
| `scripts/pr-evidence-pack.test.mjs` | `template/.github/PULL_REQUEST_TEMPLATE.md,skills/audit-pr/SKILL.md` |
| `scripts/pre-execution-quality.test.mjs` | `skills/pre-execution-review/references/LEDGERS.md,skills/pre-execution-review/references/POLICY.md` |
| `scripts/precondition-closure.test.mjs` | `skills/unit-lane/references/DESIGN.md` |
| `scripts/product-audit-rescope.test.mjs` | `skills/product-audit/SKILL.md` |
| `scripts/release-workflows.test.mjs` | `.github/workflows` |
| `scripts/residue-dimensions.test.mjs` | `AGENTS.md,skills/product-audit/references/AUDIT_DIMENSIONS.md` |
| `scripts/review-pack-preamble.test.mjs` | `skills/review-implementation/references/FINDER_CONTRACT.md,skills/review-code/SKILL.md,skills/review-verify/SKILL.md` |
| `scripts/review-topology.test.mjs` | `skills/review-change/SKILL.md,skills/review-change/references/REVIEW_PROCESS.md,skills/review-change/references/ADVERSARIAL_SETUP.md,skills/unit-lane/references/STEPS.md,AGENTS.md` |
| `scripts/risk-tier-ceremony.test.mjs` | `skills/execute-phase/references/risk-tiers.md` |
| `scripts/roadmap-moved.test.mjs` | `docs/ROADMAP.md` |
| `scripts/runner-launcher-drift.test.mjs` | `skills/runner-contract/references/RUNNER.md` |
| `scripts/scaffold-guide.test.mjs` | `template/AGENTS.md` |
| `scripts/scaffold-parity.test.mjs` | `template` |
| `scripts/secret-scan.test.mjs` | `template/.agentic-workflow/hooks/secret-scan.mjs` |
| `scripts/triage-rescope.test.mjs` | `skills/triage-issue/SKILL.md` |
| `scripts/turn-contract-single-owner.test.mjs` | `skills/orchestration-envelope/references/TURN_CONTRACT.md` |
| `scripts/workflow-docs-index.test.mjs` | `docs/workflow/README.md,docs/workflow` |
| `scripts/workspace-lock-policy.test.mjs` | `package.json,bun.lock` |
