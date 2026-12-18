/**
 * runner-commands.ts — the runner's shipped dispatch table (issue #352).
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
 * This table is an input to the universal dispatch seam (`registry.ts`, issue
 * #859): the seam composes it with consent-gated extension registrations and
 * every derived enumeration resolves against the composed answer. The table
 * itself never moves — shipped names keep their shipped handlers (pinned hard
 * by `test/runner.registry.test.mjs` and `test/runner.dispatch.test.mjs`).
 */

import { performance } from "node:perf_hooks";

/**
 * Lazy handler: the module is loaded when the command actually runs, so a
 * command invocation pays only its own module graph (issue #1008 B2). Every
 * entry keeps the shipped name, table order and handler export; the composed
 * registry/help/enumeration contracts stay byte-identical because the table is
 * still the single owner of the closed command set.
 */
const lazy = (
  load: () => Promise<Record<string, unknown>>,
  exportName: string,
) => async (
  args: string[],
  context: object,
): Promise<unknown> => {
  const started = performance.now();
  const module = await load();
  const handler = module[exportName];
  if (typeof handler !== "function") {
    throw new Error(`runner command module exports no ${exportName}()`);
  }
  return (handler as (a: string[], c: object, timing: { moduleLoadMs: number }) => unknown)(args, context, {
    moduleLoadMs: performance.now() - started,
  });
};

/** The shipped runner commands, in dispatch order — frozen at module load, never
 *  mutated in place. Extension registrations compose through `registry.mjs`.
 */
export const RUNNER_COMMANDS: Readonly<Record<string, unknown>> = Object.freeze({
  "unit-route": lazy(() => import("./unit-route.mjs"), "run"),
  flow: lazy(() => import("./flow.mjs"), "run"),
  "phase-lint": lazy(() => import("./sensors/phase-lint.mjs"), "run"),
  "diff-guard": lazy(() => import("./sensors/diff-guard.mjs"), "run"),
  "workflow-status": lazy(() => import("./sensors/workflow-status.mjs"), "run"),
  "pre-execution-snapshot": lazy(() => import("./sensors/pre-execution-snapshot.mjs"), "run"),
  "needs-input": lazy(() => import("./sensors/needs-input.mjs"), "run"),
  substrate: lazy(() => import("./sensors/substrate.mjs"), "run"),
  "ledger-provenance": lazy(() => import("./sensors/ledger-provenance.mjs"), "run"),
  "quality-metrics": lazy(() => import("./sensors/quality-metrics.mjs"), "run"),
  "forge-read": lazy(() => import("../forge-read/index.mjs"), "run"),
  ceremony: lazy(() => import("./ceremony/index.ts"), "run"),
  skills: lazy(() => import("./skills.mjs"), "run"),
  "setup-env": lazy(() => import("../setup-env/index.mjs"), "main"),
  "test-route": lazy(() => import("../test-route/index.mjs"), "main"),
  "prose-gate-inventory": lazy(() => import("../prose-gate-inventory/index.mjs"), "main"),
  "retention-debt": lazy(() => import("../retention-debt/index.mjs"), "main"),
  "test-obligation-tags": lazy(() => import("../test-obligation-tags/index.mjs"), "main"),
  "decision-promotion": lazy(() => import("../decision-promotion/index.mjs"), "main"),
  "dimension-regression": lazy(() => import("../dimension-regression/index.mjs"), "main"),
  "journal-corpus": lazy(() => import("../journal-corpus/index.mjs"), "main"),
  "coverage-gap": lazy(() => import("../coverage-gap/index.mjs"), "main"),
  "repository-state": lazy(() => import("../repository-state/index.mjs"), "main"),
  "residual-classify": lazy(() => import("../residual-classify/index.mjs"), "main"),
  "restatement-sweep": lazy(() => import("../restatement-sweep/index.mjs"), "main"),
  "batch-scheduler": lazy(() => import("../batch-scheduler/index.mjs"), "main"),
  "promise-coherence": lazy(() => import("../promise-coherence/index.mjs"), "runCli"),
  "skill-context": lazy(() => import("../skill-context/index.mjs"), "main"),
  "dependency-advisory-pass": lazy(() => import("../dependency-advisory-pass/index.mjs"), "main"),
  "unit-lineage": lazy(() => import("../unit-lineage/index.mjs"), "main"),
  "audit-pr-gate": lazy(() => import("../audit-pr-gate/index.mjs"), "main"),
  "adversarial-verdict": lazy(() => import("../adversarial-verdict/index.mjs"), "main"),
  "gate-receipt": lazy(() => import("../gate-receipt/index.mjs"), "main"),
  "review-receipt": lazy(() => import("../review-receipt/index.mjs"), "main"),
  "repair-receipt": lazy(() => import("../repair-receipt/index.mjs"), "main"),
  "scope-manifest": lazy(() => import("../scope-manifest/index.mjs"), "main"),
  "review-state": lazy(() => import("../review-state/index.mjs"), "main"),
  "differential-baseline": lazy(() => import("../differential-baseline/index.mjs"), "main"),
  "correction-budget": lazy(() => import("../correction-budget/index.mjs"), "main"),
  "findings-corpus": lazy(() => import("../findings-corpus/index.mjs"), "main"),
  "session-close": lazy(() => import("../session-close/index.mjs"), "main"),
  "test-impact": lazy(() => import("../test-impact/index.mjs"), "main"),
  "test-budget": lazy(() => import("../test-budget/index.mjs"), "main"),
  "shared-merge": lazy(() => import("../shared-merge/index.mjs"), "main"),
  "docs-generated-merge": lazy(() => import("../docs-generated-merge/index.mjs"), "main"),
  "docs-generate": lazy(() => import("../docs-generate/index.mjs"), "main"),
  "roadmap-settle": lazy(() => import("../roadmap-settle/index.mjs"), "main"),
  "relevant-files": lazy(() => import("../relevant-files/index.mjs"), "main"),
  "machine-region-retirement": lazy(() => import("../machine-region-retirement/index.mjs"), "main"),
  "scaffold-contract": lazy(() => import("./sensors/scaffold-contract.mjs"), "run"),
  "delivery-conditions": lazy(() => import("../delivery-conditions/index.mjs"), "main"),
  "workflow-doctor": lazy(() => import("../workflow-doctor/index.mjs"), "main"),
  "single-repo-leaks": lazy(() => import("../single-repo-leaks/index.mjs"), "main"),
  "staged-verification": lazy(() => import("../staged-verification/index.mjs"), "main"),
  "self-supervising-diff": lazy(() => import("../self-supervising-diff/index.mjs"), "main"),
  "ceremony-re-measure": lazy(() => import("../ceremony-re-measure/index.mjs"), "main"),
  // #807: the always-loaded guide byte-ceiling guard.
  "guide-bytes": lazy(() => import("../guide-bytes/index.mjs"), "main"),
});
