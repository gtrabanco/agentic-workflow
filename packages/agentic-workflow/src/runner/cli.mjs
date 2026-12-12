/**
 * cli.mjs — the runner's CLI facade (issue #352), now the one door into the
 * universal dispatch seam (issue #859 P1).
 *
 * The shipped dispatch table lives in `runner-commands.mjs`; the seam that
 * composes it with consent-gated extension registrations (and generates every
 * derived enumeration through the composed answer) lives in `registry.mjs`.
 * This module keeps the runner half's import surface stable for consumers —
 * `RUNNER_COMMANDS`, `isRunnerCommand` and `runRunnerCommand` keep the same
 * names, shapes and behaviors they had before the seam: without registrations
 * the composed answer is the shipped table in shipped order, and the extension
 * registrations arrive only through `registerRunnerCommand` (the loader in
 * #859 P2 owns its consent gate).
 */

export { RUNNER_COMMANDS } from "./runner-commands.mjs";
export {
  hasRunnerCommand as isRunnerCommand,
  registerRunnerCommand,
  resolveRunnerRegistry,
  runRunnerCommand,
} from "./registry.mjs";
