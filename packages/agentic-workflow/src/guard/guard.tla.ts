/**
 * guard.tla.ts — bounded TLA-ts model of the command guard's decision
 * (unit 1053, issue #1053; unit evidence only, never a gate).
 *
 * The stateful surface under the model is the export's read-equal rule as its
 * own docblock states it: the path rule runs first (a read of an environment
 * file discloses secrets whatever the command says), the allowlist exempts the
 * merge families only, and the environment rules run regardless — an
 * allowlisted line never widens into them.
 *
 * Bounded domain (union-of-literals types, so TLA-ts explores every pair):
 *   command -> "" | "ls" | "git merge main" | "gh pr merge 1" | "printenv" | "cat .env"
 *   path    -> "" | "src/a.ts" | ".env" | "config/.env.local"
 *
 * The model calls the real `decideCommand` read-only on every pair. The
 * expected verdict is the guard's DECLARED rule taken verbatim from its
 * docblock and its DENY sentences — never copied from a passing run:
 *
 *   path ".env" / "config/.env.local"                        -> deny (path rule first)
 *   "git merge main", "gh pr merge 1"                        -> deny (merge families)
 *   "printenv", "cat .env"                                   -> deny (env disclosure/read)
 *   "", "ls"                                                 -> allow
 *
 * No scaling claim rides on the bounded domain: the model verifies the logic,
 * not the guard's throughput (issue #1053 S5).
 */

import { decideCommand } from "./command.ts";

/** The six commands the bounded domain explores. */
export type Command = "" | "ls" | "git merge main" | "gh pr merge 1" | "printenv" | "cat .env";

/** The four paths the bounded domain explores (the path rule's own inputs). */
export type Path = "" | "src/a.ts" | ".env" | "config/.env.local";

/** The guard's declared verdict for a command (its docblock's rule table). */
const EXPECTED: Record<Command, 1 | 2> = {
  "": 1,
  ls: 1,
  "git merge main": 2,
  "gh pr merge 1": 2,
  printenv: 2,
  "cat .env": 2,
};

/** The path rule's declared verdict: an environment file is refused first. */
const EXPECTED_PATH: Record<Path, 1 | 2> = {
  "": 1,
  "src/a.ts": 1,
  ".env": 2,
  "config/.env.local": 2,
};

/** One observed call: what the export answered and what the declared rule says. */
let verdict: 0 | 1 | 2 = 0;
let expected: 0 | 1 | 2 = 0;

/**
 * One probe: the export's verdict on (command, path) and the declared rule's
 * expectation for the same pair. The path rule runs first, exactly as the
 * export's docblock states.
 */
export const probe = (command: Command, path: Path): void => {
  const allowed = decideCommand({ command, path }).allow;
  verdict = allowed ? 1 : 2;
  expected = EXPECTED_PATH[path] === 2 ? 2 : EXPECTED[command];
};

/**
 * Read-equal: the export's answer equals the declared rule on every explored
 * pair. `verdict` and `expected` are the only state the model carries, so the
 * invariant is the whole bounded cross-product.
 */
export const verdictMatches = (): boolean => {
  if (verdict === 0 || expected === 0) return true;
  return verdict === expected;
};
