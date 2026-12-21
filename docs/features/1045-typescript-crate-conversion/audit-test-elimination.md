# Test-elimination audit — 1045-typescript-crate-conversion (P20)

| field | value |
|---|---|
| audit contract | `test-elimination-audit@1` (unit 1045 S6/S7, AC7) |
| unit | `docs/features/1045-typescript-crate-conversion/SPEC.md` |
| corpus | 479 first-party suite files at `strict: true` (83 root + 396 package suites) |
| routing signal | `qdiv0/public:clef-2` via codemode `models.classify()` — ≤ 4 concurrent, fail-closed to keep |
| authority | IR3 / TESTS.md § Deletion authority — classifier routes, never authorizes; the reason is always "strict tsc coverage makes the runtime assertion redundant" |
| retirable under typing | **0** |

## What this audit is

At `strict: true` the compiler asserts a large class of facts that a JavaScript-era
test had to assert at runtime. This audit asks, per suite: *does every assertion only
restate a static type fact that `tsc` now enforces?* If so, strict typing makes the
runtime assertion redundant and the test becomes a **candidate** for deletion under the
standing deletion authority (IR3, TESTS.md § Deletion authority). Nothing is deleted by
this audit: a candidate would still be routed through IR3 with a cited ground and a
human review before any file disappears.

**The classifier routes, never authorizes.** Each suite's answer is only a
triage signal; a `keep` answer stands regardless of confidence, and a `delete`
answer at low confidence or a tie fails closed to `keep` (S7). The recorded reason for
any candidate is the owner-pinned sentence — *"strict tsc coverage makes the runtime
assertion redundant"* — never the classifier verdict.

## Corpus

Per suite the corpus carries the three compact fields P20 names: the suite's
**obligation tag** (`// test-obligation: protects=… obligations=…` at the suite head —
the closed set is `TEST_OBLIGATION_KINDS`), its **assertions-domain** (what the suite's
`assert.*` calls rest on: `runtime-behaviour`, `static-type`, `schema-export`), and its
**schema-export reads** (a suite reading the published closed sets / the schema package).
Both declared (tagged) and undeclared (surface derived from imports) suites are in the
corpus: the estate's `discoverEstate` supplies the surface for an undeclared suite and
the tag for a declared one.

### Scope tally

| scope | suites | route keep | route delete |
|---|---|---|---|
| `root` | 83 | 83 | 0 |
| `packages/agentic-workflow` | 204 | 204 | 0 |
| `packages/agentic-workflow-schema` | 68 | 68 | 0 |
| `packages/pi-agentic-workflow` | 113 | 113 | 0 |
| `packages/pi-nan-agentic-workflow` | 11 | 11 | 0 |

### Assertions-domain tally (a suite can carry more than one domain)

| domain | suites |
|---|---|
| runtime-behaviour | 463 |
| schema-export | 173 |
| static-type | 18 |

### Obligation-tag tally (declared suites only)

| obligation kind | suites |
|---|---|
| `contract` | 208 |
| `failure-path` | 180 |
| `convention` | 58 |
| `boundary` | 50 |
| `distribution-contract` | 23 |
| `determinism` | 5 |
| `fixture-support` | 2 |
| `backup` | 1 |
| `config-materialization` | 1 |
| `extension-discovery` | 1 |
| `idempotency` | 1 |
| `merge` | 1 |
| `state-integrity` | 1 |

## Classifier routing result

`qdiv0/public:clef-2` routed **479 / 479 suites to keep** — **0 delete candidates**.
Confidence distribution: min 0.262 · median 0.936 · max
0.972 · mean 0.902; 456 suites at ≥ 0.70,
20 in `[0.5, 0.7)`, 3 below 0.50 (all of them answered `keep`, so fail-closed
changes no answer). No suite's assertions reduce to a static type fact alone: every suite
that carries `static-type` (18) also carries runtime assertions,
and the 173 schema-export readers assert the *values* of the
published closed sets (a runtime fact `tsc` does not prove).

## Retirable count

**0 suites / 0 cases are retirable under typing.** The retirable-surface corpus is the
whole first-party suite set (479 suites); the classifier found no suite whose assertions
reduce to a static type fact, so no candidate entered the IR3 authority path and no
deletion is proposed. This is the acceptance evidence AC7 records.

## Route table (all 479 suites; the classifier column is the routing signal, the route
column is the fail-closed verdict — reason for a delete candidate is always "strict tsc
coverage makes the runtime assertion redundant", never the verdict itself)

| suite | obligations | assertions-domain | route | confidence |
|---|---|---|---|---|
| `packages/agentic-workflow-schema/test/batch-plan.test.ts` | — | schema-export,runtime-behaviour | keep | 0.949 |
| `packages/agentic-workflow-schema/test/batch-scheduler.test.ts` | boundary,contract,failure-path | schema-export,runtime-behaviour | keep | 0.962 |
| `packages/agentic-workflow-schema/test/candidate-snapshot.test.ts` | — | schema-export,runtime-behaviour | keep | 0.956 |
| `packages/agentic-workflow-schema/test/canonical-core.test.ts` | — | runtime-behaviour | keep | 0.944 |
| `packages/agentic-workflow-schema/test/canonical-legacy-compat.test.ts` | — | runtime-behaviour | keep | 0.839 |
| `packages/agentic-workflow-schema/test/capabilities.test.ts` | — | schema-export,runtime-behaviour | keep | 0.850 |
| `packages/agentic-workflow-schema/test/ceremony-profile.test.ts` | — | schema-export,runtime-behaviour | keep | 0.925 |
| `packages/agentic-workflow-schema/test/compressed-lane-profile.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.904 |
| `packages/agentic-workflow-schema/test/config-contract.test.ts` | — | schema-export,runtime-behaviour | keep | 0.952 |
| `packages/agentic-workflow-schema/test/config-guards-doc.test.ts` | contract,convention | schema-export,runtime-behaviour | keep | 0.824 |
| `packages/agentic-workflow-schema/test/config-jsonc.test.ts` | — | runtime-behaviour | keep | 0.939 |
| `packages/agentic-workflow-schema/test/config-schema-artifact.test.ts` | — | runtime-behaviour | keep | 0.841 |
| `packages/agentic-workflow-schema/test/content-guard.test.ts` | — | schema-export,runtime-behaviour | keep | 0.932 |
| `packages/agentic-workflow-schema/test/continuation.test.ts` | — | runtime-behaviour | keep | 0.957 |
| `packages/agentic-workflow-schema/test/decision-promotion.test.ts` | contract,failure-path,fixture-support | schema-export,runtime-behaviour | keep | 0.944 |
| `packages/agentic-workflow-schema/test/delivery-conditions.test.ts` | — | schema-export,runtime-behaviour | keep | 0.819 |
| `packages/agentic-workflow-schema/test/doc-provenance.test.ts` | — | schema-export,runtime-behaviour | keep | 0.953 |
| `packages/agentic-workflow-schema/test/doc-retention.test.ts` | — | schema-export,runtime-behaviour | keep | 0.872 |
| `packages/agentic-workflow-schema/test/edge-matrix.test.ts` | — | runtime-behaviour | keep | 0.893 |
| `packages/agentic-workflow-schema/test/evidence-row-grammar.test.ts` | — | schema-export,runtime-behaviour | keep | 0.918 |
| `packages/agentic-workflow-schema/test/gate-receipt.test.ts` | — | schema-export,runtime-behaviour | keep | 0.940 |
| `packages/agentic-workflow-schema/test/guard-plugin.test.ts` | — | schema-export,runtime-behaviour | keep | 0.934 |
| `packages/agentic-workflow-schema/test/index.test.ts` | — | runtime-behaviour | keep | 0.922 |
| `packages/agentic-workflow-schema/test/journal-entry.test.ts` | — | runtime-behaviour | keep | 0.832 |
| `packages/agentic-workflow-schema/test/local-config-contract.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.841 |
| `packages/agentic-workflow-schema/test/lockfile-policy.test.ts` | — | runtime-behaviour | keep | 0.850 |
| `packages/agentic-workflow-schema/test/machine-contract.test.ts` | — | schema-export,runtime-behaviour | keep | 0.949 |
| `packages/agentic-workflow-schema/test/machine-region-retirement.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.889 |
| `packages/agentic-workflow-schema/test/materialization.test.ts` | — | schema-export,runtime-behaviour | keep | 0.874 |
| `packages/agentic-workflow-schema/test/model-capability.test.ts` | contract | schema-export,runtime-behaviour | keep | 0.748 |
| `packages/agentic-workflow-schema/test/normative-drift.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.964 |
| `packages/agentic-workflow-schema/test/passes-vocabulary.test.ts` | — | schema-export,runtime-behaviour | keep | 0.794 |
| `packages/agentic-workflow-schema/test/phase-batching.test.ts` | — | schema-export,runtime-behaviour | keep | 0.931 |
| `packages/agentic-workflow-schema/test/pre-execution-attribution.test.ts` | contract | schema-export,runtime-behaviour | keep | 0.870 |
| `packages/agentic-workflow-schema/test/pre-execution-canonical.test.ts` | — | runtime-behaviour | keep | 0.964 |
| `packages/agentic-workflow-schema/test/pre-execution-docs.test.ts` | — | schema-export,runtime-behaviour | keep | 0.916 |
| `packages/agentic-workflow-schema/test/pre-execution-intents.test.ts` | — | schema-export,runtime-behaviour | keep | 0.910 |
| `packages/agentic-workflow-schema/test/pre-execution-lineage.test.ts` | — | schema-export,runtime-behaviour | keep | 0.906 |
| `packages/agentic-workflow-schema/test/pre-execution-receipt.test.ts` | — | schema-export,runtime-behaviour | keep | 0.955 |
| `packages/agentic-workflow-schema/test/pre-execution-schema.test.ts` | — | runtime-behaviour | keep | 0.954 |
| `packages/agentic-workflow-schema/test/pre-execution-snapshot.test.ts` | — | schema-export,runtime-behaviour | keep | 0.948 |
| `packages/agentic-workflow-schema/test/pre-execution-timeline.test.ts` | — | schema-export,runtime-behaviour | keep | 0.844 |
| `packages/agentic-workflow-schema/test/projection.test.ts` | — | schema-export,runtime-behaviour | keep | 0.934 |
| `packages/agentic-workflow-schema/test/quality-metrics.test.ts` | — | schema-export,runtime-behaviour | keep | 0.936 |
| `packages/agentic-workflow-schema/test/release-contract.test.ts` | — | schema-export,runtime-behaviour | keep | 0.913 |
| `packages/agentic-workflow-schema/test/review-due.test.ts` | — | schema-export,runtime-behaviour | keep | 0.822 |
| `packages/agentic-workflow-schema/test/review-receipt.test.ts` | — | schema-export,runtime-behaviour | keep | 0.930 |
| `packages/agentic-workflow-schema/test/telemetry.test.ts` | — | runtime-behaviour | keep | 0.939 |
| `packages/agentic-workflow-schema/test/unit-doc-contract.test.ts` | contract,convention | schema-export,runtime-behaviour | keep | 0.939 |
| `packages/agentic-workflow-schema/test/verification-authority.test.ts` | — | schema-export,runtime-behaviour | keep | 0.959 |
| `packages/agentic-workflow-schema/test/verification-bounds.test.ts` | — | runtime-behaviour | keep | 0.920 |
| `packages/agentic-workflow-schema/test/verification-core.test.ts` | — | schema-export,runtime-behaviour | keep | 0.947 |
| `packages/agentic-workflow-schema/test/verification-defense.test.ts` | — | runtime-behaviour | keep | 0.928 |
| `packages/agentic-workflow-schema/test/verification-docs.test.ts` | — | schema-export,runtime-behaviour | keep | 0.933 |
| `packages/agentic-workflow-schema/test/verification-freshness.test.ts` | — | schema-export,runtime-behaviour | keep | 0.916 |
| `packages/agentic-workflow-schema/test/verification-gates.test.ts` | — | schema-export,runtime-behaviour | keep | 0.942 |
| `packages/agentic-workflow-schema/test/verification-hostile-input.test.ts` | — | runtime-behaviour | keep | 0.938 |
| `packages/agentic-workflow-schema/test/verification-payload.test.ts` | — | schema-export,runtime-behaviour | keep | 0.941 |
| `packages/agentic-workflow-schema/test/verification-plan.test.ts` | — | schema-export,runtime-behaviour | keep | 0.960 |
| `packages/agentic-workflow-schema/test/verification-preflight.test.ts` | — | runtime-behaviour | keep | 0.808 |
| `packages/agentic-workflow-schema/test/verification-receipt.test.ts` | — | schema-export,runtime-behaviour | keep | 0.960 |
| `packages/agentic-workflow-schema/test/verification-scenarios.test.ts` | — | runtime-behaviour | keep | 0.922 |
| `packages/agentic-workflow-schema/test/verification-semantics.test.ts` | — | runtime-behaviour | keep | 0.927 |
| `packages/agentic-workflow-schema/test/verification-timeouts.test.ts` | — | runtime-behaviour | keep | 0.950 |
| `packages/agentic-workflow-schema/test/vocabulary-parity.test.ts` | contract,convention | schema-export,runtime-behaviour | keep | 0.946 |
| `packages/agentic-workflow-schema/test/workflow-decision-property.test.ts` | — | runtime-behaviour | keep | 0.583 |
| `packages/agentic-workflow-schema/test/workflow-decision-review-loop-cap.test.ts` | — | schema-export,runtime-behaviour | keep | 0.879 |
| `packages/agentic-workflow-schema/test/workflow-decision.test.ts` | — | schema-export,runtime-behaviour | keep | 0.929 |
| `packages/agentic-workflow/test/activity-fusion.test.ts` | contract,convention | runtime-behaviour | keep | 0.949 |
| `packages/agentic-workflow/test/adversarial-verdict.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.929 |
| `packages/agentic-workflow/test/aot-compiled-parity.test.ts` | boundary,failure-path | runtime-behaviour | keep | 0.893 |
| `packages/agentic-workflow/test/aot-compiled-surface.test.ts` | boundary,failure-path | runtime-behaviour | keep | 0.958 |
| `packages/agentic-workflow/test/aot-static-imports.test.ts` | boundary,failure-path | runtime-behaviour | keep | 0.866 |
| `packages/agentic-workflow/test/audit-pr-receipt.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.956 |
| `packages/agentic-workflow/test/audit-pr-tier-gate.test.ts` | boundary,contract,failure-path | schema-export,runtime-behaviour | keep | 0.954 |
| `packages/agentic-workflow/test/budgets.route-ceilings.test.ts` | — | runtime-behaviour | keep | 0.807 |
| `packages/agentic-workflow/test/bundle-template.test.ts` | contract,distribution-contract,failure-path | runtime-behaviour | keep | 0.963 |
| `packages/agentic-workflow/test/catalog.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.961 |
| `packages/agentic-workflow/test/ceremony-docs.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.941 |
| `packages/agentic-workflow/test/ceremony-findings-ledger.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.959 |
| `packages/agentic-workflow/test/ceremony-passive.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.953 |
| `packages/agentic-workflow/test/ceremony-profile.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.935 |
| `packages/agentic-workflow/test/ceremony-re-measure.test.ts` | boundary,contract,failure-path | schema-export,runtime-behaviour | keep | 0.945 |
| `packages/agentic-workflow/test/ceremony-review-due.test.ts` | boundary,contract,failure-path | schema-export,static-type,runtime-behaviour | keep | 0.925 |
| `packages/agentic-workflow/test/ceremony-unit-plan.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.948 |
| `packages/agentic-workflow/test/ceremony-workspace.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.960 |
| `packages/agentic-workflow/test/ceremony.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.958 |
| `packages/agentic-workflow/test/charter.test.ts` | — | runtime-behaviour | keep | 0.958 |
| `packages/agentic-workflow/test/check-skill-context.test.ts` | boundary,contract,convention | runtime-behaviour | keep | 0.589 |
| `packages/agentic-workflow/test/claim-staleness.test.ts` | contract,convention,failure-path | runtime-behaviour | keep | 0.956 |
| `packages/agentic-workflow/test/cli.help.test.ts` | — | runtime-behaviour | keep | 0.967 |
| `packages/agentic-workflow/test/cli.seam.test.ts` | boundary,contract,failure-path | runtime-behaviour | keep | 0.955 |
| `packages/agentic-workflow/test/cli.surface.test.ts` | — | schema-export,runtime-behaviour | keep | 0.952 |
| `packages/agentic-workflow/test/compressed-lane-template.test.ts` | contract,convention | schema-export,runtime-behaviour | keep | 0.909 |
| `packages/agentic-workflow/test/config-cli.test.ts` | — | schema-export,runtime-behaviour | keep | 0.947 |
| `packages/agentic-workflow/test/config-materialize.test.ts` | backup,config-materialization,extension-discovery,failure-path,idempotency,merge | schema-export,runtime-behaviour | keep | 0.958 |
| `packages/agentic-workflow/test/config-writer-guard.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.873 |
| `packages/agentic-workflow/test/content-guard-discipline.test.ts` | contract,convention | static-type,runtime-behaviour | keep | 0.844 |
| `packages/agentic-workflow/test/content-guard.test.ts` | — | runtime-behaviour | keep | 0.961 |
| `packages/agentic-workflow/test/continuation-discipline.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.880 |
| `packages/agentic-workflow/test/correction-budget.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.941 |
| `packages/agentic-workflow/test/coverage-gap.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.936 |
| `packages/agentic-workflow/test/dependency-advisory-pass.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.956 |
| `packages/agentic-workflow/test/diff-guard.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.941 |
| `packages/agentic-workflow/test/differential-baseline.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.912 |
| `packages/agentic-workflow/test/dimension-regression.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.946 |
| `packages/agentic-workflow/test/doc-discipline.test.ts` | contract,convention | schema-export | keep | 0.663 |
| `packages/agentic-workflow/test/doc-retention-cli.test.ts` | — | schema-export,runtime-behaviour | keep | 0.927 |
| `packages/agentic-workflow/test/doc-retention.test.ts` | — | schema-export,static-type,runtime-behaviour | keep | 0.862 |
| `packages/agentic-workflow/test/doc.chunks.test.ts` | — | — | keep | 0.881 |
| `packages/agentic-workflow/test/doc.degradations.test.ts` | — | schema-export | keep | 0.862 |
| `packages/agentic-workflow/test/doc.docops.test.ts` | — | runtime-behaviour | keep | 0.946 |
| `packages/agentic-workflow/test/doc.embed-lease.test.ts` | boundary,contract,failure-path | — | keep | 0.878 |
| `packages/agentic-workflow/test/doc.embed-rejection.test.ts` | — | runtime-behaviour | keep | 0.605 |
| `packages/agentic-workflow/test/doc.embed-seam.test.ts` | boundary,contract,failure-path | — | keep | 0.790 |
| `packages/agentic-workflow/test/doc.embeddings.test.ts` | — | — | keep | 0.671 |
| `packages/agentic-workflow/test/doc.envelope.test.ts` | — | — | keep | 0.864 |
| `packages/agentic-workflow/test/doc.hybrid.test.ts` | — | — | keep | 0.761 |
| `packages/agentic-workflow/test/doc.query.test.ts` | — | — | keep | 0.727 |
| `packages/agentic-workflow/test/doc.roundtrip.test.ts` | — | runtime-behaviour | keep | 0.751 |
| `packages/agentic-workflow/test/doc.section-locator.test.ts` | — | schema-export,runtime-behaviour | keep | 0.902 |
| `packages/agentic-workflow/test/doc.store.test.ts` | — | — | keep | 0.855 |
| `packages/agentic-workflow/test/doc.structure.test.ts` | — | runtime-behaviour | keep | 0.947 |
| `packages/agentic-workflow/test/doc.sync.test.ts` | — | — | keep | 0.635 |
| `packages/agentic-workflow/test/docs-generate.test.ts` | boundary,contract,distribution-contract,failure-path | runtime-behaviour | keep | 0.950 |
| `packages/agentic-workflow/test/docs-generated-merge.test.ts` | boundary,contract,failure-path | runtime-behaviour | keep | 0.950 |
| `packages/agentic-workflow/test/doctor.checks.test.ts` | — | schema-export,runtime-behaviour | keep | 0.967 |
| `packages/agentic-workflow/test/doctor.cli.test.ts` | — | runtime-behaviour | keep | 0.939 |
| `packages/agentic-workflow/test/doctor.inventory.test.ts` | — | schema-export,runtime-behaviour | keep | 0.833 |
| `packages/agentic-workflow/test/doctor.relay.test.ts` | — | runtime-behaviour | keep | 0.957 |
| `packages/agentic-workflow/test/doctor.vehicle.test.ts` | — | runtime-behaviour | keep | 0.959 |
| `packages/agentic-workflow/test/doctor.wizard.test.ts` | — | runtime-behaviour | keep | 0.937 |
| `packages/agentic-workflow/test/edit.test.ts` | — | — | keep | 0.860 |
| `packages/agentic-workflow/test/elicitation.test.ts` | — | runtime-behaviour | keep | 0.955 |
| `packages/agentic-workflow/test/feedback.test.ts` | — | schema-export | keep | 0.858 |
| `packages/agentic-workflow/test/findings-carrier.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.946 |
| `packages/agentic-workflow/test/findings-corpus.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.936 |
| `packages/agentic-workflow/test/flow.test.ts` | contract,determinism,failure-path | runtime-behaviour | keep | 0.964 |
| `packages/agentic-workflow/test/forge-read.shim.test.ts` | — | runtime-behaviour | keep | 0.961 |
| `packages/agentic-workflow/test/forge-read.test.ts` | — | runtime-behaviour | keep | 0.964 |
| `packages/agentic-workflow/test/forge.test.ts` | — | runtime-behaviour | keep | 0.961 |
| `packages/agentic-workflow/test/fullauto-merge.test.ts` | — | static-type,runtime-behaviour | keep | 0.922 |
| `packages/agentic-workflow/test/gate-receipt.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.942 |
| `packages/agentic-workflow/test/git-identity.hook.test.ts` | — | runtime-behaviour | keep | 0.962 |
| `packages/agentic-workflow/test/guard.command.test.ts` | — | runtime-behaviour | keep | 0.960 |
| `packages/agentic-workflow/test/guard.payload.test.ts` | — | runtime-behaviour | keep | 0.885 |
| `packages/agentic-workflow/test/guide-bytes.test.ts` | boundary,contract,failure-path | runtime-behaviour | keep | 0.953 |
| `packages/agentic-workflow/test/hook-shims.test.ts` | — | runtime-behaviour | keep | 0.912 |
| `packages/agentic-workflow/test/index-document.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.932 |
| `packages/agentic-workflow/test/journal-corpus.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.949 |
| `packages/agentic-workflow/test/journal.driver.test.ts` | — | schema-export,runtime-behaviour | keep | 0.953 |
| `packages/agentic-workflow/test/journal.headless.test.ts` | — | runtime-behaviour | keep | 0.960 |
| `packages/agentic-workflow/test/journal.redact.test.ts` | — | schema-export,runtime-behaviour | keep | 0.948 |
| `packages/agentic-workflow/test/journal.surfaces.test.ts` | — | schema-export,runtime-behaviour | keep | 0.948 |
| `packages/agentic-workflow/test/journal.test.ts` | — | schema-export,runtime-behaviour | keep | 0.968 |
| `packages/agentic-workflow/test/journal.write.test.ts` | — | runtime-behaviour | keep | 0.971 |
| `packages/agentic-workflow/test/knowledge-honesty-contract.test.ts` | convention | runtime-behaviour | keep | 0.919 |
| `packages/agentic-workflow/test/lane-era-lineage.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.965 |
| `packages/agentic-workflow/test/ledger-ownership.test.ts` | contract,convention | schema-export,runtime-behaviour | keep | 0.949 |
| `packages/agentic-workflow/test/ledger-provenance.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.970 |
| `packages/agentic-workflow/test/log.publish.test.ts` | — | runtime-behaviour | keep | 0.952 |
| `packages/agentic-workflow/test/log.render.test.ts` | — | runtime-behaviour | keep | 0.950 |
| `packages/agentic-workflow/test/machine-ledger-commit.test.ts` | contract,convention,failure-path | schema-export,runtime-behaviour | keep | 0.952 |
| `packages/agentic-workflow/test/machine-ledger-policy.test.ts` | contract,convention,failure-path | schema-export,runtime-behaviour | keep | 0.932 |
| `packages/agentic-workflow/test/machine-region-retirement.test.ts` | boundary,contract,failure-path | schema-export,runtime-behaviour | keep | 0.961 |
| `packages/agentic-workflow/test/materialize.test.ts` | — | schema-export,runtime-behaviour | keep | 0.956 |
| `packages/agentic-workflow/test/memory-probe.test.ts` | — | — | keep | 0.796 |
| `packages/agentic-workflow/test/needs-input.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.959 |
| `packages/agentic-workflow/test/next-recommendations.test.ts` | contract | runtime-behaviour | keep | 0.891 |
| `packages/agentic-workflow/test/next-step-ranking.test.ts` | contract | runtime-behaviour | keep | 0.957 |
| `packages/agentic-workflow/test/obligations-invocation.test.ts` | boundary,contract,failure-path | runtime-behaviour | keep | 0.957 |
| `packages/agentic-workflow/test/path-guard.engine.test.ts` | — | schema-export,static-type,runtime-behaviour | keep | 0.919 |
| `packages/agentic-workflow/test/path-guard.run.test.ts` | boundary,contract,failure-path | schema-export,runtime-behaviour | keep | 0.946 |
| `packages/agentic-workflow/test/path-policy.strict-pairing.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.880 |
| `packages/agentic-workflow/test/path-protection.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.947 |
| `packages/agentic-workflow/test/phase-lint.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.968 |
| `packages/agentic-workflow/test/pre-execution-receipt-parent.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.923 |
| `packages/agentic-workflow/test/pre-execution-sensor.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.954 |
| `packages/agentic-workflow/test/pre-execution-wording-only-manifest.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.942 |
| `packages/agentic-workflow/test/product-audit-surplus.test.ts` | contract,convention | runtime-behaviour | keep | 0.932 |
| `packages/agentic-workflow/test/promise-coherence.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.949 |
| `packages/agentic-workflow/test/prose-gate-inventory.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.914 |
| `packages/agentic-workflow/test/provenance.test.ts` | — | schema-export,static-type,runtime-behaviour | keep | 0.934 |
| `packages/agentic-workflow/test/provision.cli.test.ts` | — | schema-export,runtime-behaviour | keep | 0.841 |
| `packages/agentic-workflow/test/provision.permissions.test.ts` | — | schema-export,runtime-behaviour | keep | 0.906 |
| `packages/agentic-workflow/test/quality-metrics.cli.test.ts` | — | schema-export,runtime-behaviour | keep | 0.943 |
| `packages/agentic-workflow/test/quality-metrics.collect.test.ts` | — | schema-export,runtime-behaviour | keep | 0.954 |
| `packages/agentic-workflow/test/relay-identity.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.922 |
| `packages/agentic-workflow/test/relay-packet-check.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.942 |
| `packages/agentic-workflow/test/relay-packet-home.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.878 |
| `packages/agentic-workflow/test/relay-packet.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.945 |
| `packages/agentic-workflow/test/relay-route.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.969 |
| `packages/agentic-workflow/test/relay-transport.test.ts` | contract,determinism,failure-path | runtime-behaviour | keep | 0.957 |
| `packages/agentic-workflow/test/relevant-files.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.956 |
| `packages/agentic-workflow/test/repair-receipt.test.ts` | boundary,contract,failure-path | schema-export,static-type,runtime-behaviour | keep | 0.935 |
| `packages/agentic-workflow/test/repository-state.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.950 |
| `packages/agentic-workflow/test/residual-classify.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.957 |
| `packages/agentic-workflow/test/resolve-passes.test.ts` | — | schema-export,runtime-behaviour | keep | 0.948 |
| `packages/agentic-workflow/test/resolve-tiers.test.ts` | boundary,contract,failure-path | runtime-behaviour | keep | 0.949 |
| `packages/agentic-workflow/test/resources.test.ts` | — | runtime-behaviour | keep | 0.960 |
| `packages/agentic-workflow/test/restatement-sweep.test.ts` | convention,failure-path | schema-export,runtime-behaviour | keep | 0.940 |
| `packages/agentic-workflow/test/retention-debt.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.850 |
| `packages/agentic-workflow/test/review-citation.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.962 |
| `packages/agentic-workflow/test/review-convergence-cap.test.ts` | boundary,contract,failure-path | schema-export,runtime-behaviour | keep | 0.936 |
| `packages/agentic-workflow/test/review-due-ban.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.931 |
| `packages/agentic-workflow/test/review-due-tier-cadence.test.ts` | boundary,contract,failure-path | schema-export,static-type,runtime-behaviour | keep | 0.930 |
| `packages/agentic-workflow/test/review-loop-discipline.test.ts` | contract,convention | schema-export,runtime-behaviour | keep | 0.781 |
| `packages/agentic-workflow/test/review-receipt.test.ts` | contract,failure-path | schema-export,static-type,runtime-behaviour | keep | 0.951 |
| `packages/agentic-workflow/test/review-state.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.940 |
| `packages/agentic-workflow/test/review.topology.test.ts` | boundary,contract,failure-path | runtime-behaviour | keep | 0.958 |
| `packages/agentic-workflow/test/risk-tier-classifier.test.ts` | boundary,contract,failure-path | schema-export,runtime-behaviour | keep | 0.928 |
| `packages/agentic-workflow/test/roadmap-check.test.ts` | — | schema-export | keep | 0.413 |
| `packages/agentic-workflow/test/roadmap-settle.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.961 |
| `packages/agentic-workflow/test/runner.ceremony-findings.test.ts` | contract,failure-path,state-integrity | schema-export,runtime-behaviour | keep | 0.937 |
| `packages/agentic-workflow/test/runner.ceremony-p0.test.ts` | — | runtime-behaviour | keep | 0.915 |
| `packages/agentic-workflow/test/runner.ceremony-p1p2.test.ts` | — | runtime-behaviour | keep | 0.965 |
| `packages/agentic-workflow/test/runner.dispatch.test.ts` | — | schema-export,runtime-behaviour | keep | 0.915 |
| `packages/agentic-workflow/test/runner.distribution.test.ts` | — | schema-export,runtime-behaviour | keep | 0.881 |
| `packages/agentic-workflow/test/runner.exit-drain.test.ts` | — | runtime-behaviour | keep | 0.530 |
| `packages/agentic-workflow/test/runner.exports.test.ts` | contract,distribution-contract | schema-export,runtime-behaviour | keep | 0.909 |
| `packages/agentic-workflow/test/runner.extensions-factory.test.ts` | contract,determinism,failure-path | runtime-behaviour | keep | 0.956 |
| `packages/agentic-workflow/test/runner.extensions.test.ts` | contract,determinism,failure-path | runtime-behaviour | keep | 0.947 |
| `packages/agentic-workflow/test/runner.registry.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.936 |
| `packages/agentic-workflow/test/runner.resolve.test.ts` | — | runtime-behaviour | keep | 0.944 |
| `packages/agentic-workflow/test/runner.sensors.test.ts` | — | runtime-behaviour | keep | 0.954 |
| `packages/agentic-workflow/test/scaffold-contract.test.ts` | boundary,contract,distribution-contract,failure-path | runtime-behaviour | keep | 0.952 |
| `packages/agentic-workflow/test/scope-manifest.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.949 |
| `packages/agentic-workflow/test/section.cli.test.ts` | — | runtime-behaviour | keep | 0.874 |
| `packages/agentic-workflow/test/self-documenting-cli.skill.test.ts` | — | runtime-behaviour | keep | 0.875 |
| `packages/agentic-workflow/test/self-supervising-diff.test.ts` | boundary,contract,failure-path | schema-export,runtime-behaviour | keep | 0.959 |
| `packages/agentic-workflow/test/session-close.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.960 |
| `packages/agentic-workflow/test/settled-carrier.test.ts` | — | schema-export,static-type,runtime-behaviour | keep | 0.771 |
| `packages/agentic-workflow/test/setup-env.test.ts` | contract,failure-path | schema-export,static-type,runtime-behaviour | keep | 0.956 |
| `packages/agentic-workflow/test/shared-doc-merge.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.941 |
| `packages/agentic-workflow/test/single-repo-leaks.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.818 |
| `packages/agentic-workflow/test/skills.cli.test.ts` | — | runtime-behaviour | keep | 0.941 |
| `packages/agentic-workflow/test/skills.discovery.test.ts` | — | schema-export,runtime-behaviour | keep | 0.943 |
| `packages/agentic-workflow/test/skills.register.test.ts` | — | runtime-behaviour | keep | 0.928 |
| `packages/agentic-workflow/test/skills.screen.test.ts` | — | runtime-behaviour | keep | 0.961 |
| `packages/agentic-workflow/test/spec-by-reference.test.ts` | contract,convention | schema-export,runtime-behaviour | keep | 0.916 |
| `packages/agentic-workflow/test/staged-verification-consumers.test.ts` | boundary,contract | runtime-behaviour | keep | 0.895 |
| `packages/agentic-workflow/test/staged-verification.test.ts` | boundary,contract,failure-path | schema-export,runtime-behaviour | keep | 0.942 |
| `packages/agentic-workflow/test/substrate.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.951 |
| `packages/agentic-workflow/test/telemetry-grammar.test.ts` | boundary,contract,failure-path | schema-export,runtime-behaviour | keep | 0.939 |
| `packages/agentic-workflow/test/telemetry-library.test.ts` | contract,distribution-contract | runtime-behaviour | keep | 0.865 |
| `packages/agentic-workflow/test/telemetry-merge-install.test.ts` | — | runtime-behaviour | keep | 0.952 |
| `packages/agentic-workflow/test/telemetry-query.test.ts` | boundary,contract,failure-path | schema-export,runtime-behaviour | keep | 0.957 |
| `packages/agentic-workflow/test/telemetry-reconstruct.test.ts` | — | schema-export,runtime-behaviour | keep | 0.965 |
| `packages/agentic-workflow/test/temp.test.ts` | — | runtime-behaviour | keep | 0.922 |
| `packages/agentic-workflow/test/test-budget.test.ts` | boundary,contract,convention,failure-path | schema-export,runtime-behaviour | keep | 0.927 |
| `packages/agentic-workflow/test/test-impact.test.ts` | boundary,contract,failure-path | runtime-behaviour | keep | 0.961 |
| `packages/agentic-workflow/test/test-obligation-tags.test.ts` | contract,convention,failure-path | schema-export,runtime-behaviour | keep | 0.909 |
| `packages/agentic-workflow/test/test-route.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.944 |
| `packages/agentic-workflow/test/tool-choice-parity.test.ts` | contract,convention | runtime-behaviour | keep | 0.769 |
| `packages/agentic-workflow/test/tool-choice.policy.test.ts` | — | runtime-behaviour | keep | 0.956 |
| `packages/agentic-workflow/test/triage-one-shot-quote.test.ts` | contract,convention,failure-path | schema-export,runtime-behaviour | keep | 0.959 |
| `packages/agentic-workflow/test/triage-setup-defect.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.940 |
| `packages/agentic-workflow/test/turn-contract-grammar.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.921 |
| `packages/agentic-workflow/test/turn-contract.engine.test.ts` | — | runtime-behaviour | keep | 0.925 |
| `packages/agentic-workflow/test/turn-contract.forge.test.ts` | — | runtime-behaviour | keep | 0.915 |
| `packages/agentic-workflow/test/turn-contract.parity.test.ts` | — | runtime-behaviour | keep | 0.262 |
| `packages/agentic-workflow/test/unit-route.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.964 |
| `packages/agentic-workflow/test/verify.test.ts` | — | static-type,runtime-behaviour | keep | 0.949 |
| `packages/agentic-workflow/test/workflow-doctor.test.ts` | boundary,contract,failure-path | schema-export,runtime-behaviour | keep | 0.955 |
| `packages/agentic-workflow/test/workflow-status-compact.test.ts` | contract | runtime-behaviour | keep | 0.846 |
| `packages/agentic-workflow/test/workflow-status-one-shot-route.test.ts` | boundary,contract,failure-path | schema-export,runtime-behaviour | keep | 0.938 |
| `packages/agentic-workflow/test/workflow-status-pre-execution.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.962 |
| `packages/agentic-workflow/test/workflow-status-retention.test.ts` | — | schema-export,runtime-behaviour | keep | 0.912 |
| `packages/agentic-workflow/test/workflow-status-review-due.test.ts` | boundary,contract,failure-path | schema-export,runtime-behaviour | keep | 0.882 |
| `packages/agentic-workflow/test/workflow-status-sensor.test.ts` | boundary,contract,failure-path | schema-export,runtime-behaviour | keep | 0.950 |
| `packages/agentic-workflow/test/writer.driver.test.ts` | — | schema-export,runtime-behaviour | keep | 0.971 |
| `packages/agentic-workflow/test/writer.merge.test.ts` | — | runtime-behaviour | keep | 0.963 |
| `packages/pi-agentic-workflow/test/alias-coverage.test.ts` | — | runtime-behaviour | keep | 0.961 |
| `packages/pi-agentic-workflow/test/argument-forwarding.test.ts` | — | runtime-behaviour | keep | 0.808 |
| `packages/pi-agentic-workflow/test/argument-hint-frontmatter.test.ts` | contract,distribution-contract,failure-path | runtime-behaviour | keep | 0.948 |
| `packages/pi-agentic-workflow/test/auto-log-session-config.test.ts` | — | runtime-behaviour | keep | 0.757 |
| `packages/pi-agentic-workflow/test/auto-log-session-parity.test.ts` | — | runtime-behaviour | keep | 0.885 |
| `packages/pi-agentic-workflow/test/auto-log-session-wiring.test.ts` | — | runtime-behaviour | keep | 0.967 |
| `packages/pi-agentic-workflow/test/auto-log-session.test.ts` | — | runtime-behaviour | keep | 0.947 |
| `packages/pi-agentic-workflow/test/aw-index-command.test.ts` | — | runtime-behaviour | keep | 0.943 |
| `packages/pi-agentic-workflow/test/bundle-lifecycle.test.ts` | — | runtime-behaviour | keep | 0.589 |
| `packages/pi-agentic-workflow/test/changelog-path.test.ts` | — | runtime-behaviour | keep | 0.877 |
| `packages/pi-agentic-workflow/test/conductor-closeout.test.ts` | — | runtime-behaviour | keep | 0.866 |
| `packages/pi-agentic-workflow/test/conductor-config-single-source.test.ts` | — | runtime-behaviour | keep | 0.585 |
| `packages/pi-agentic-workflow/test/conductor-config.test.ts` | — | runtime-behaviour | keep | 0.898 |
| `packages/pi-agentic-workflow/test/conductor-crash-resume.test.ts` | — | runtime-behaviour | keep | 0.625 |
| `packages/pi-agentic-workflow/test/conductor-decide.test.ts` | — | schema-export,runtime-behaviour | keep | 0.899 |
| `packages/pi-agentic-workflow/test/conductor-invoke.test.ts` | — | runtime-behaviour | keep | 0.957 |
| `packages/pi-agentic-workflow/test/conductor-journal.test.ts` | — | runtime-behaviour | keep | 0.910 |
| `packages/pi-agentic-workflow/test/conductor-loop-resume.test.ts` | — | runtime-behaviour | keep | 0.923 |
| `packages/pi-agentic-workflow/test/conductor-loop.test.ts` | — | runtime-behaviour | keep | 0.957 |
| `packages/pi-agentic-workflow/test/conductor-resume.test.ts` | — | runtime-behaviour | keep | 0.955 |
| `packages/pi-agentic-workflow/test/conductor-sensor.test.ts` | — | runtime-behaviour | keep | 0.940 |
| `packages/pi-agentic-workflow/test/conductor-snapshot.test.ts` | — | runtime-behaviour | keep | 0.881 |
| `packages/pi-agentic-workflow/test/conductor-supervisor.test.ts` | — | runtime-behaviour | keep | 0.933 |
| `packages/pi-agentic-workflow/test/conductor-urgency.test.ts` | — | runtime-behaviour | keep | 0.883 |
| `packages/pi-agentic-workflow/test/config-extension.test.ts` | — | runtime-behaviour | keep | 0.578 |
| `packages/pi-agentic-workflow/test/config-health.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.942 |
| `packages/pi-agentic-workflow/test/config-jsonc.test.ts` | — | runtime-behaviour | keep | 0.949 |
| `packages/pi-agentic-workflow/test/config-merge-passes.test.ts` | — | schema-export,runtime-behaviour | keep | 0.824 |
| `packages/pi-agentic-workflow/test/config-merge-stateflow.test.ts` | — | runtime-behaviour | keep | 0.734 |
| `packages/pi-agentic-workflow/test/config-merge-subagents.test.ts` | — | runtime-behaviour | keep | 0.292 |
| `packages/pi-agentic-workflow/test/config-merge.test.ts` | — | runtime-behaviour | keep | 0.938 |
| `packages/pi-agentic-workflow/test/config-schema-passes.test.ts` | — | schema-export,runtime-behaviour | keep | 0.922 |
| `packages/pi-agentic-workflow/test/config-schema-phase-batching.test.ts` | — | runtime-behaviour | keep | 0.894 |
| `packages/pi-agentic-workflow/test/config-schema-preset-profile.test.ts` | — | runtime-behaviour | keep | 0.930 |
| `packages/pi-agentic-workflow/test/config-schema-stateflow.test.ts` | — | runtime-behaviour | keep | 0.943 |
| `packages/pi-agentic-workflow/test/config-schema-subagents.test.ts` | — | runtime-behaviour | keep | 0.841 |
| `packages/pi-agentic-workflow/test/config-schema-tier-routing.test.ts` | — | runtime-behaviour | keep | 0.874 |
| `packages/pi-agentic-workflow/test/default-inherit.test.ts` | — | runtime-behaviour | keep | 0.942 |
| `packages/pi-agentic-workflow/test/dispatch-refusals.test.ts` | — | runtime-behaviour | keep | 0.934 |
| `packages/pi-agentic-workflow/test/embed-profile-console.test.ts` | — | runtime-behaviour | keep | 0.895 |
| `packages/pi-agentic-workflow/test/embed-profile-default-on.test.ts` | — | schema-export,runtime-behaviour | keep | 0.954 |
| `packages/pi-agentic-workflow/test/embed-profile-e2e.test.ts` | — | runtime-behaviour | keep | 0.902 |
| `packages/pi-agentic-workflow/test/embed-profile.test.ts` | — | runtime-behaviour | keep | 0.954 |
| `packages/pi-agentic-workflow/test/engram-provision.test.ts` | — | schema-export | keep | 0.532 |
| `packages/pi-agentic-workflow/test/event-reliability-matrix.test.ts` | — | runtime-behaviour | keep | 0.942 |
| `packages/pi-agentic-workflow/test/first-run-hint.test.ts` | — | runtime-behaviour | keep | 0.884 |
| `packages/pi-agentic-workflow/test/flow-command.test.ts` | — | runtime-behaviour | keep | 0.950 |
| `packages/pi-agentic-workflow/test/folded-description.test.ts` | — | runtime-behaviour | keep | 0.788 |
| `packages/pi-agentic-workflow/test/git-identity-guard.test.ts` | — | runtime-behaviour | keep | 0.972 |
| `packages/pi-agentic-workflow/test/guard-plugin-config.test.ts` | — | runtime-behaviour | keep | 0.888 |
| `packages/pi-agentic-workflow/test/guard-plugin-core.test.ts` | — | schema-export,runtime-behaviour | keep | 0.862 |
| `packages/pi-agentic-workflow/test/hooks-config.test.ts` | — | runtime-behaviour | keep | 0.917 |
| `packages/pi-agentic-workflow/test/hooks-dispatcher.test.ts` | — | runtime-behaviour | keep | 0.946 |
| `packages/pi-agentic-workflow/test/hooks-runner.test.ts` | — | runtime-behaviour | keep | 0.956 |
| `packages/pi-agentic-workflow/test/hooks-wiring.test.ts` | — | runtime-behaviour | keep | 0.859 |
| `packages/pi-agentic-workflow/test/ledger-commit.test.ts` | — | runtime-behaviour | keep | 0.899 |
| `packages/pi-agentic-workflow/test/lockfile-policy.test.ts` | — | runtime-behaviour | keep | 0.779 |
| `packages/pi-agentic-workflow/test/log-session-command.test.ts` | — | runtime-behaviour | keep | 0.943 |
| `packages/pi-agentic-workflow/test/log-session-invocation.test.ts` | — | runtime-behaviour | keep | 0.967 |
| `packages/pi-agentic-workflow/test/model-profiles.test.ts` | — | runtime-behaviour | keep | 0.942 |
| `packages/pi-agentic-workflow/test/mutation-table.test.ts` | — | runtime-behaviour | keep | 0.525 |
| `packages/pi-agentic-workflow/test/on-settle-keep.test.ts` | — | runtime-behaviour | keep | 0.910 |
| `packages/pi-agentic-workflow/test/paged-select.test.ts` | — | runtime-behaviour | keep | 0.928 |
| `packages/pi-agentic-workflow/test/path-protection.test.ts` | — | schema-export,runtime-behaviour | keep | 0.940 |
| `packages/pi-agentic-workflow/test/permission-layer.test.ts` | — | runtime-behaviour | keep | 0.956 |
| `packages/pi-agentic-workflow/test/picker-component.test.ts` | — | runtime-behaviour | keep | 0.635 |
| `packages/pi-agentic-workflow/test/picker-filter.test.ts` | — | runtime-behaviour | keep | 0.901 |
| `packages/pi-agentic-workflow/test/plan-ledger-guard.test.ts` | — | schema-export,runtime-behaviour | keep | 0.902 |
| `packages/pi-agentic-workflow/test/preset-profiles.test.ts` | — | runtime-behaviour | keep | 0.916 |
| `packages/pi-agentic-workflow/test/profile-credit-limit.test.ts` | — | runtime-behaviour | keep | 0.647 |
| `packages/pi-agentic-workflow/test/profile-fallback.test.ts` | — | runtime-behaviour | keep | 0.944 |
| `packages/pi-agentic-workflow/test/projection.test.ts` | — | schema-export,runtime-behaviour | keep | 0.897 |
| `packages/pi-agentic-workflow/test/prompt-templates.test.ts` | contract,convention,distribution-contract | runtime-behaviour | keep | 0.810 |
| `packages/pi-agentic-workflow/test/provider-presets.test.ts` | — | runtime-behaviour | keep | 0.933 |
| `packages/pi-agentic-workflow/test/receipt-guard.test.ts` | — | runtime-behaviour | keep | 0.912 |
| `packages/pi-agentic-workflow/test/relay-complete-guard.test.ts` | boundary,contract,failure-path | runtime-behaviour | keep | 0.944 |
| `packages/pi-agentic-workflow/test/relay-dispatch-seam.test.ts` | boundary,contract,failure-path | runtime-behaviour | keep | 0.941 |
| `packages/pi-agentic-workflow/test/relay-dispatch-tool.test.ts` | boundary,contract,determinism,failure-path | runtime-behaviour | keep | 0.954 |
| `packages/pi-agentic-workflow/test/restore-after-settle.test.ts` | — | runtime-behaviour | keep | 0.957 |
| `packages/pi-agentic-workflow/test/runner-citation.test.ts` | — | runtime-behaviour | keep | 0.910 |
| `packages/pi-agentic-workflow/test/runner-description-parity.test.ts` | — | schema-export,runtime-behaviour | keep | 0.773 |
| `packages/pi-agentic-workflow/test/runner-launch.test.ts` | — | runtime-behaviour | keep | 0.928 |
| `packages/pi-agentic-workflow/test/runner-mapping-injection.test.ts` | — | runtime-behaviour | keep | 0.914 |
| `packages/pi-agentic-workflow/test/runner-prose.test.ts` | — | runtime-behaviour | keep | 0.768 |
| `packages/pi-agentic-workflow/test/runner-subcommands.test.ts` | — | runtime-behaviour | keep | 0.763 |
| `packages/pi-agentic-workflow/test/serena-activation-check.test.ts` | — | runtime-behaviour | keep | 0.580 |
| `packages/pi-agentic-workflow/test/serena-readiness.test.ts` | — | runtime-behaviour | keep | 0.943 |
| `packages/pi-agentic-workflow/test/session-telemetry.test.ts` | — | schema-export,runtime-behaviour | keep | 0.935 |
| `packages/pi-agentic-workflow/test/session-titles.test.ts` | boundary,contract,failure-path | runtime-behaviour | keep | 0.948 |
| `packages/pi-agentic-workflow/test/settings-console-jsonc.test.ts` | — | runtime-behaviour | keep | 0.930 |
| `packages/pi-agentic-workflow/test/settings-console.test.ts` | — | schema-export,runtime-behaviour | keep | 0.965 |
| `packages/pi-agentic-workflow/test/shipped-adapter.test.ts` | — | runtime-behaviour | keep | 0.951 |
| `packages/pi-agentic-workflow/test/skill-parity.test.ts` | — | runtime-behaviour | keep | 0.937 |
| `packages/pi-agentic-workflow/test/stateflow-dispatch.test.ts` | — | runtime-behaviour | keep | 0.932 |
| `packages/pi-agentic-workflow/test/stateflow-lifecycle.test.ts` | — | runtime-behaviour | keep | 0.943 |
| `packages/pi-agentic-workflow/test/subagents-provision.test.ts` | contract,distribution-contract,failure-path | static-type,runtime-behaviour | keep | 0.940 |
| `packages/pi-agentic-workflow/test/telemetry-attribution.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.948 |
| `packages/pi-agentic-workflow/test/telemetry-auto-reconstruct.test.ts` | boundary,contract,failure-path | schema-export,runtime-behaviour | keep | 0.896 |
| `packages/pi-agentic-workflow/test/telemetry-coverage.test.ts` | contract,convention | schema-export,runtime-behaviour | keep | 0.862 |
| `packages/pi-agentic-workflow/test/telemetry-extension.test.ts` | — | runtime-behaviour | keep | 0.636 |
| `packages/pi-agentic-workflow/test/telemetry-external-writer.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.901 |
| `packages/pi-agentic-workflow/test/telemetry-identity.test.ts` | boundary,contract,failure-path | runtime-behaviour | keep | 0.948 |
| `packages/pi-agentic-workflow/test/telemetry-jsonl-sink.test.ts` | — | schema-export,runtime-behaviour | keep | 0.904 |
| `packages/pi-agentic-workflow/test/telemetry-ledger-sink.test.ts` | — | runtime-behaviour | keep | 0.969 |
| `packages/pi-agentic-workflow/test/telemetry-wiring.test.ts` | — | schema-export,runtime-behaviour | keep | 0.933 |
| `packages/pi-agentic-workflow/test/tool-choice-guard.test.ts` | — | runtime-behaviour | keep | 0.945 |
| `packages/pi-agentic-workflow/test/unavailable-stop.test.ts` | — | runtime-behaviour | keep | 0.948 |
| `packages/pi-agentic-workflow/test/untrusted-project-config.test.ts` | — | runtime-behaviour | keep | 0.947 |
| `packages/pi-agentic-workflow/test/vendor-neutral.test.ts` | — | runtime-behaviour | keep | 0.695 |
| `packages/pi-agentic-workflow/test/verified-baseline.test.ts` | — | runtime-behaviour | keep | 0.680 |
| `packages/pi-agentic-workflow/test/workflow-tools-wiring.test.ts` | — | runtime-behaviour | keep | 0.913 |
| `packages/pi-agentic-workflow/test/workflow-tools.test.ts` | — | schema-export,runtime-behaviour | keep | 0.953 |
| `packages/pi-agentic-workflow/test/worktree-session.test.ts` | — | runtime-behaviour | keep | 0.953 |
| `packages/pi-nan-agentic-workflow/test/catalog-parity.test.ts` | — | runtime-behaviour | keep | 0.953 |
| `packages/pi-nan-agentic-workflow/test/command-routes.test.ts` | — | runtime-behaviour | keep | 0.930 |
| `packages/pi-nan-agentic-workflow/test/docs-parity.test.ts` | — | runtime-behaviour | keep | 0.852 |
| `packages/pi-nan-agentic-workflow/test/embed-default-on.test.ts` | — | runtime-behaviour | keep | 0.917 |
| `packages/pi-nan-agentic-workflow/test/embed-profile.test.ts` | — | runtime-behaviour | keep | 0.737 |
| `packages/pi-nan-agentic-workflow/test/embed-transport.test.ts` | contract,distribution-contract,failure-path | runtime-behaviour | keep | 0.962 |
| `packages/pi-nan-agentic-workflow/test/model-facts.test.ts` | — | schema-export,runtime-behaviour | keep | 0.936 |
| `packages/pi-nan-agentic-workflow/test/phase-batching.test.ts` | — | schema-export,runtime-behaviour | keep | 0.947 |
| `packages/pi-nan-agentic-workflow/test/registration.test.ts` | — | runtime-behaviour | keep | 0.796 |
| `packages/pi-nan-agentic-workflow/test/rerank-profile.test.ts` | — | runtime-behaviour | keep | 0.736 |
| `packages/pi-nan-agentic-workflow/test/tier-routing.test.ts` | — | schema-export,static-type,runtime-behaviour | keep | 0.884 |
| `tests/aot-artifact-verification.test.ts` | boundary,contract,failure-path | runtime-behaviour | keep | 0.963 |
| `tests/aot-contract-prose.test.ts` | boundary,contract,convention | schema-export,runtime-behaviour | keep | 0.915 |
| `tests/bench-aot.test.ts` | contract,convention,failure-path | runtime-behaviour | keep | 0.943 |
| `tests/canary-tag.test.ts` | contract,distribution-contract,failure-path | runtime-behaviour | keep | 0.917 |
| `tests/capabilities.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.959 |
| `tests/capability-inventory.test.ts` | contract,convention | runtime-behaviour | keep | 0.931 |
| `tests/changeset-create.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.942 |
| `tests/check-changelog-row.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.927 |
| `tests/cli-coverage.test.ts` | convention,distribution-contract | runtime-behaviour | keep | 0.956 |
| `tests/compile-surface.test.ts` | boundary,contract,failure-path | runtime-behaviour | keep | 0.959 |
| `tests/contributor-route.test.ts` | contract,convention,distribution-contract | runtime-behaviour | keep | 0.903 |
| `tests/corpus-delta-check.test.ts` | contract,failure-path | static-type,runtime-behaviour | keep | 0.945 |
| `tests/delivery-conditions.test.ts` | boundary,contract,failure-path | schema-export,runtime-behaviour | keep | 0.961 |
| `tests/dependency-gate.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.942 |
| `tests/discriminated-at.test.ts` | boundary,contract,failure-path | runtime-behaviour | keep | 0.881 |
| `tests/domain-separation.test.ts` | convention | runtime-behaviour | keep | 0.755 |
| `tests/forge-read-drift.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.958 |
| `tests/gate-producer-drift.test.ts` | contract,convention,failure-path | runtime-behaviour | keep | 0.933 |
| `tests/git-config-writes.test.ts` | contract,convention,failure-path | runtime-behaviour | keep | 0.951 |
| `tests/git-env.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.936 |
| `tests/golden-fixture.test.ts` | contract,fixture-support | runtime-behaviour | keep | 0.941 |
| `tests/guide-split.test.ts` | convention | runtime-behaviour | keep | 0.918 |
| `tests/identity-hook-install.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.967 |
| `tests/identity-hook-parity.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.878 |
| `tests/identity-resolved.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.944 |
| `tests/internal-skills-loader.test.ts` | contract,convention,distribution-contract | runtime-behaviour | keep | 0.843 |
| `tests/inviolable-rules.test.ts` | contract,convention,failure-path | runtime-behaviour | keep | 0.964 |
| `tests/invocation-drift.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.927 |
| `tests/journal-carrier-ci.test.ts` | contract,convention,failure-path | runtime-behaviour | keep | 0.826 |
| `tests/lint-changeset.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.888 |
| `tests/local-gate.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.959 |
| `tests/log-immutability.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.951 |
| `tests/npm-availability-wait.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.946 |
| `tests/npm-version-gate.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.966 |
| `tests/perf-benchmarks.test.ts` | contract,convention,failure-path | runtime-behaviour | keep | 0.919 |
| `tests/pi-durable-spike.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.934 |
| `tests/pin-watch.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.954 |
| `tests/pr-evidence-pack.test.ts` | convention,distribution-contract | runtime-behaviour | keep | 0.909 |
| `tests/pre-execution-quality.test.ts` | contract,convention | schema-export,runtime-behaviour | keep | 0.962 |
| `tests/pre-execution-timeline.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.893 |
| `tests/precondition-closure.test.ts` | convention | runtime-behaviour | keep | 0.901 |
| `tests/product-audit-rescope.test.ts` | contract,convention | runtime-behaviour | keep | 0.933 |
| `tests/published-refs.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.844 |
| `tests/push-identity-check.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.936 |
| `tests/reading-coverage.test.ts` | convention,failure-path | schema-export,runtime-behaviour | keep | 0.933 |
| `tests/red-first.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.955 |
| `tests/release-binary.test.ts` | contract,distribution-contract | runtime-behaviour | keep | 0.890 |
| `tests/release-workflows.test.ts` | convention,distribution-contract | runtime-behaviour | keep | 0.903 |
| `tests/release.test.ts` | contract,distribution-contract,failure-path | schema-export,runtime-behaviour | keep | 0.935 |
| `tests/residue-dimensions.test.ts` | convention | runtime-behaviour | keep | 0.952 |
| `tests/retention-declaration.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.889 |
| `tests/review-pack-preamble.test.ts` | contract,convention,failure-path | runtime-behaviour | keep | 0.861 |
| `tests/review-passes-retired.test.ts` | contract,convention | runtime-behaviour | keep | 0.851 |
| `tests/review-topology.test.ts` | contract,convention,failure-path | schema-export,runtime-behaviour | keep | 0.953 |
| `tests/rigidity-review.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.872 |
| `tests/risk-tier-ceremony.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.944 |
| `tests/roadmap-moved.test.ts` | convention | schema-export,runtime-behaviour | keep | 0.876 |
| `tests/run-root-suite.test.ts` | boundary,contract,failure-path | schema-export,runtime-behaviour | keep | 0.967 |
| `tests/runner-launcher-drift.test.ts` | boundary,contract,convention,failure-path | runtime-behaviour | keep | 0.958 |
| `tests/scaffold-guide.test.ts` | convention,distribution-contract | runtime-behaviour | keep | 0.947 |
| `tests/scaffold-parity.test.ts` | convention,distribution-contract | schema-export,runtime-behaviour | keep | 0.948 |
| `tests/secret-scan.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.950 |
| `tests/skill-lint.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.953 |
| `tests/skill-surface-counts.test.ts` | boundary,contract,failure-path | runtime-behaviour | keep | 0.934 |
| `tests/structural-sibling-pins.test.ts` | convention | runtime-behaviour | keep | 0.679 |
| `tests/telemetry-report.test.ts` | contract,failure-path | schema-export,runtime-behaviour | keep | 0.924 |
| `tests/temp-hygiene.test.ts` | contract,convention | static-type,runtime-behaviour | keep | 0.813 |
| `tests/temp-root.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.817 |
| `tests/test-economy-product.test.ts` | convention,distribution-contract | runtime-behaviour | keep | 0.877 |
| `tests/tier-cost.test.ts` | contract,distribution-contract,failure-path | schema-export,runtime-behaviour | keep | 0.947 |
| `tests/tmp-gc.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.937 |
| `tests/triage-rescope.test.ts` | contract,convention | schema-export,runtime-behaviour | keep | 0.963 |
| `tests/turn-contract-single-owner.test.ts` | convention | runtime-behaviour | keep | 0.745 |
| `tests/typescript-patterns.test.ts` | boundary,contract,convention,failure-path | schema-export,runtime-behaviour | keep | 0.944 |
| `tests/unit-cycle.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.961 |
| `tests/update-dev-tools.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.935 |
| `tests/update-tools.test.ts` | contract,failure-path | static-type,runtime-behaviour | keep | 0.906 |
| `tests/version-parity-gate.test.ts` | contract,distribution-contract,failure-path | schema-export,static-type,runtime-behaviour | keep | 0.951 |
| `tests/vocabulary-probe.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.956 |
| `tests/workflow-docs-index.test.ts` | convention | runtime-behaviour | keep | 0.778 |
| `tests/workspace-lock-policy.test.ts` | convention,distribution-contract | runtime-behaviour | keep | 0.869 |
| `tests/worktree-guard.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.966 |
| `tests/worktree-prune-guard.test.ts` | contract,failure-path | runtime-behaviour | keep | 0.952 |
