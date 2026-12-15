/**
 * runner-commands.mjs — the runner's shipped dispatch table (issue #352).
 *
 * The crate publishes one bin, `agentic-workflow`. Its editor services live in
 * `bin/agentic-workflow.mjs`; the runtime half — the sensors and the ceremony
 * CLI — is this table. Both halves are the same process and the same bin, so a
 * target project installs one package and gets every command the skills cite.
 *
 * The table is the whole shipped surface: a name that is not a key here reaches
 * the bin's closed-world usage error, never an invented shell fallback. Each
 * entry keeps its own exit contract (`(args) => void | number`): it prints its
 * own block and exits with its own code, or returns the code for the bin to set.
 *
 * This table is an input to the universal dispatch seam (`registry.mjs`, issue
 * #859): the seam composes it with consent-gated extension registrations and
 * every derived enumeration resolves against the composed answer. The table
 * itself never moves — shipped names keep their shipped handlers (pinned hard
 * by `test/runner.registry.test.mjs` and `test/runner.dispatch.test.mjs`).
 */

import { run as runUnitRoute } from "./unit-route.mjs";
import { run as runFlow } from "./flow.mjs";
import { run as runPhaseLint } from "./sensors/phase-lint.mjs";
import { run as runDiffGuard } from "./sensors/diff-guard.mjs";
import { run as runWorkflowStatus } from "./sensors/workflow-status.mjs";
import { run as runPreExecutionSnapshot } from "./sensors/pre-execution-snapshot.mjs";
import { run as runNeedsInput } from "./sensors/needs-input.mjs";
import { run as runSubstrate } from "./sensors/substrate.mjs";
import { run as runLedgerProvenance } from "./sensors/ledger-provenance.mjs";
import { run as runQualityMetrics } from "./sensors/quality-metrics.mjs";
import { run as runForgeRead } from "../forge-read/index.mjs";
import { run as runCeremony } from "./ceremony/index.mjs";
import { run as runSkills } from "./skills.mjs";
import { main as runSetupEnv } from "../setup-env/index.mjs";
import { main as runTestRoute } from "../test-route/index.mjs";
import { main as runProseGateInventory } from "../prose-gate-inventory/index.mjs";
import { main as runRetentionDebt } from "../retention-debt/index.mjs";
import { main as runTestObligationTags } from "../test-obligation-tags/index.mjs";
import { main as runDecisionPromotion } from "../decision-promotion/index.mjs";
import { main as runDimensionRegression } from "../dimension-regression/index.mjs";
import { main as runJournalCorpus } from "../journal-corpus/index.mjs";
import { main as runCoverageGap } from "../coverage-gap/index.mjs";
import { main as runRepositoryState } from "../repository-state/index.mjs";
import { main as runResidualClassify } from "../residual-classify/index.mjs";
import { main as runRestatementSweep } from "../restatement-sweep/index.mjs";
import { main as runBatchScheduler } from "../batch-scheduler/index.mjs";
import { runCli as runPromiseCoherence } from "../promise-coherence/index.mjs";
import { main as runSkillContext } from "../skill-context/index.mjs";
import { main as runDependencyAdvisoryPass } from "../dependency-advisory-pass/index.mjs";
import { main as runUnitLineage } from "../unit-lineage/index.mjs";
import { main as runAuditPrGate } from "../audit-pr-gate/index.mjs";
import { main as runAdversarialVerdict } from "../adversarial-verdict/index.mjs";
import { main as runGateReceipt } from "../gate-receipt/index.mjs";
import { main as runReviewReceipt } from "../review-receipt/index.mjs";
import { main as runRepairReceipt } from "../repair-receipt/index.mjs";
import { main as runScopeManifest } from "../scope-manifest/index.mjs";
import { main as runReviewState } from "../review-state/index.mjs";
import { main as runDifferentialBaseline } from "../differential-baseline/index.mjs";
import { main as runCorrectionBudget } from "../correction-budget/index.mjs";
import { main as runFindingsCorpus } from "../findings-corpus/index.mjs";
import { main as runSessionClose } from "../session-close/index.mjs";
import { main as runDeliveryConditions } from "../delivery-conditions/index.mjs";
import { main as runTestImpact } from "../test-impact/index.mjs";
import { main as runTestBudget } from "../test-budget/index.mjs";
import { main as runSharedMerge } from "../shared-merge/index.mjs";
import { main as runDocsGeneratedMerge } from "../docs-generated-merge/index.mjs";
import { main as runDocsGenerate } from "../docs-generate/index.mjs";
import { main as runRoadmapSettle } from "../roadmap-settle/index.mjs";
import { main as runRelevantFiles } from "../relevant-files/index.mjs";
import { main as runMachineRegionRetirement } from "../machine-region-retirement/index.mjs";
import { main as runWorkflowDoctor } from "../workflow-doctor/index.mjs";
import { main as runSingleRepoLeaks } from "../single-repo-leaks/index.mjs";
import { main as runStagedVerification } from "../staged-verification/index.mjs";
import { run as runScaffoldContract } from "./sensors/scaffold-contract.mjs";

/**
 * @typedef {(args: string[], context?: { feedback?: object }) => void | number | Promise<void | number>} RunnerCommand
 */

/**
 * The shipped runner commands, in dispatch order — frozen at module load, never
 * mutated in place. Extension registrations compose through `registry.mjs`.
 * @type {Readonly<Record<string, RunnerCommand>>}
 */
export const RUNNER_COMMANDS = Object.freeze({
  "unit-route": runUnitRoute,
  flow: runFlow,
  "phase-lint": runPhaseLint,
  "diff-guard": runDiffGuard,
  "workflow-status": runWorkflowStatus,
  "pre-execution-snapshot": runPreExecutionSnapshot,
  "needs-input": runNeedsInput,
  substrate: runSubstrate,
  "ledger-provenance": runLedgerProvenance,
  "quality-metrics": runQualityMetrics,
  "forge-read": runForgeRead,
  ceremony: runCeremony,
  skills: runSkills,
  "setup-env": runSetupEnv,
  "test-route": runTestRoute,
  "prose-gate-inventory": runProseGateInventory,
  "retention-debt": runRetentionDebt,
  "test-obligation-tags": runTestObligationTags,
  "decision-promotion": runDecisionPromotion,
  "dimension-regression": runDimensionRegression,
  "journal-corpus": runJournalCorpus,
  "coverage-gap": runCoverageGap,
  "repository-state": runRepositoryState,
  "residual-classify": runResidualClassify,
  "restatement-sweep": runRestatementSweep,
  "batch-scheduler": runBatchScheduler,
  "promise-coherence": runPromiseCoherence,
  "skill-context": runSkillContext,
  "dependency-advisory-pass": runDependencyAdvisoryPass,
  "unit-lineage": runUnitLineage,
  "audit-pr-gate": runAuditPrGate,
  "adversarial-verdict": runAdversarialVerdict,
  "gate-receipt": runGateReceipt,
  "review-receipt": runReviewReceipt,
  "repair-receipt": runRepairReceipt,
  "scope-manifest": runScopeManifest,
  "review-state": runReviewState,
  "differential-baseline": runDifferentialBaseline,
  "correction-budget": runCorrectionBudget,
  "findings-corpus": runFindingsCorpus,
  "session-close": runSessionClose,
  "test-impact": runTestImpact,
  "test-budget": runTestBudget,
  "shared-merge": runSharedMerge,
  "docs-generated-merge": runDocsGeneratedMerge,
  "docs-generate": runDocsGenerate,
  "roadmap-settle": runRoadmapSettle,
  "relevant-files": runRelevantFiles,
  "machine-region-retirement": runMachineRegionRetirement,
  "scaffold-contract": runScaffoldContract,
  "delivery-conditions": runDeliveryConditions,
  "workflow-doctor": runWorkflowDoctor,
  "single-repo-leaks": runSingleRepoLeaks,
  "staged-verification": runStagedVerification,
});
