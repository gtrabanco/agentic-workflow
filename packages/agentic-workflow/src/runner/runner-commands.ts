/**
 * runner-commands.ts — the runner's shipped dispatch table (issue #352).
 *
 * The crate publishes one bin, `agentic-workflow`. Its editor services live in
 * `bin/agentic-workflow.ts`; the runtime half — the sensors and the ceremony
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
 *  mutated in place. Extension registrations compose through `registry.ts`.
 */
export const RUNNER_COMMANDS: Readonly<Record<string, unknown>> = Object.freeze({
  "unit-route": lazy(() => import("./unit-route.ts"), "run"),
  flow: lazy(() => import("./flow.ts"), "run"),
  "phase-lint": lazy(() => import("./sensors/phase-lint.ts"), "run"),
  "diff-guard": lazy(() => import("./sensors/diff-guard.ts"), "run"),
  "workflow-status": lazy(() => import("./sensors/workflow-status.ts"), "run"),
  "pre-execution-snapshot": lazy(() => import("./sensors/pre-execution-snapshot.ts"), "run"),
  "needs-input": lazy(() => import("./sensors/needs-input.ts"), "run"),
  substrate: lazy(() => import("./sensors/substrate.ts"), "run"),
  "ledger-provenance": lazy(() => import("./sensors/ledger-provenance.ts"), "run"),
  "quality-metrics": lazy(() => import("./sensors/quality-metrics.ts"), "run"),
  "forge-read": lazy(() => import("../forge-read/index.ts"), "run"),
  ceremony: lazy(() => import("./ceremony/index.ts"), "run"),
  skills: lazy(() => import("./skills.ts"), "run"),
  "setup-env": lazy(() => import("../setup-env/index.ts"), "main"),
  "test-route": lazy(() => import("../test-route/index.ts"), "main"),
  "prose-gate-inventory": lazy(() => import("../prose-gate-inventory/index.ts"), "main"),
  "retention-debt": lazy(() => import("../retention-debt/index.ts"), "main"),
  "test-obligation-tags": lazy(() => import("../test-obligation-tags/index.ts"), "main"),
  "decision-promotion": lazy(() => import("../decision-promotion/index.ts"), "main"),
  "dimension-regression": lazy(() => import("../dimension-regression/index.ts"), "main"),
  "journal-corpus": lazy(() => import("../journal-corpus/index.ts"), "main"),
  "coverage-gap": lazy(() => import("../coverage-gap/index.ts"), "main"),
  "repository-state": lazy(() => import("../repository-state/index.ts"), "main"),
  "residual-classify": lazy(() => import("../residual-classify/index.ts"), "main"),
  "restatement-sweep": lazy(() => import("../restatement-sweep/index.ts"), "main"),
  "batch-scheduler": lazy(() => import("../batch-scheduler/index.ts"), "main"),
  "promise-coherence": lazy(() => import("../promise-coherence/index.ts"), "runCli"),
  "skill-context": lazy(() => import("../skill-context/index.ts"), "main"),
  "dependency-advisory-pass": lazy(() => import("../dependency-advisory-pass/index.ts"), "main"),
  "unit-lineage": lazy(() => import("../unit-lineage/index.ts"), "main"),
  "audit-pr-gate": lazy(() => import("../audit-pr-gate/index.ts"), "main"),
  "adversarial-verdict": lazy(() => import("../adversarial-verdict/index.ts"), "main"),
  "gate-receipt": lazy(() => import("../gate-receipt/index.ts"), "main"),
  "review-receipt": lazy(() => import("../review-receipt/index.ts"), "main"),
  "repair-receipt": lazy(() => import("../repair-receipt/index.ts"), "main"),
  "scope-manifest": lazy(() => import("../scope-manifest/index.ts"), "main"),
  "review-finder": lazy(() => import("../review-finder/index.ts"), "main"),
  "review": lazy(() => import("../review/index.ts"), "main"),
  "review-state": lazy(() => import("../review-state/index.ts"), "main"),
  "fold": lazy(() => import("../fold/index.ts"), "main"),
  "differential-baseline": lazy(() => import("../differential-baseline/index.ts"), "main"),
  "correction-budget": lazy(() => import("../correction-budget/index.ts"), "main"),
  "findings-corpus": lazy(() => import("../findings-corpus/index.ts"), "main"),
  "session-close": lazy(() => import("../session-close/index.ts"), "main"),
  "test-impact": lazy(() => import("../test-impact/index.ts"), "main"),
  "test-budget": lazy(() => import("../test-budget/index.ts"), "main"),
  "shared-merge": lazy(() => import("../shared-merge/index.ts"), "main"),
  "docs-generated-merge": lazy(() => import("../docs-generated-merge/index.ts"), "main"),
  "docs-generate": lazy(() => import("../docs-generate/index.ts"), "main"),
  "roadmap-settle": lazy(() => import("../roadmap-settle/index.ts"), "main"),
  "relevant-files": lazy(() => import("../relevant-files/index.ts"), "main"),
  "machine-region-retirement": lazy(() => import("../machine-region-retirement/index.ts"), "main"),
  "scaffold-contract": lazy(() => import("./sensors/scaffold-contract.ts"), "run"),
  "delivery-conditions": lazy(() => import("../delivery-conditions/index.ts"), "main"),
  "workflow-doctor": lazy(() => import("../workflow-doctor/index.ts"), "main"),
  "single-repo-leaks": lazy(() => import("../single-repo-leaks/index.ts"), "main"),
  "staged-verification": lazy(() => import("../staged-verification/index.ts"), "main"),
  "self-supervising-diff": lazy(() => import("../self-supervising-diff/index.ts"), "main"),
  "ceremony-re-measure": lazy(() => import("../ceremony-re-measure/index.ts"), "main"),
  // #807: the always-loaded guide byte-ceiling guard.
  "guide-bytes": lazy(() => import("../guide-bytes/index.ts"), "main"),
  // #1050: the on-demand materialization-gap sweep — the #746 detector made
  // runnable outside product-audit, its rung ladder read from the target.
  "materialize-audit": lazy(() => import("../materialize-audit/index.ts"), "main"),
  // #444: the optional, config-gated SystemOne decision-model adapter.
  signal: lazy(() => import("../signalone/index.ts"), "main"),
});
