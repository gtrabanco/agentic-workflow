/**
 * Skills-root publication — the one host fact this package owns: where its
 * installed skills tree lives. The crate's sensors (the `workflow-doctor`
 * battery among them) read the `AGENTIC_WORKFLOW_SKILLS_ROOT` declaration
 * instead of guessing a project layout (issues #716/#717); the single-repo
 * assumption class is a host layout guess, and the installed bundle is the
 * package's own opinionated location.
 *
 * Exported from the package's public entry (compiled from src/ → dist/).
 */

import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * The env key a host integration declares the installed workflow skills tree
 * through.
 */
export const AGENTIC_WORKFLOW_SKILLS_ROOT = "AGENTIC_WORKFLOW_SKILLS_ROOT";

/**
 * Where this package's canonical skills tree is installed, resolved from this
 * module's own location (`dist/` → the package root's `skills/`). Returns the
 * absolute path, or `null` when the tree is absent — never a guess.
 */
export function packageSkillsRoot(dir = fileURLToPath(new URL("../skills", import.meta.url))): string | null {
  return existsSync(dir) ? dir : null;
}

/**
 * Publish the installed skills tree into the given environment so every crate
 * command this session spawns resolves it without re-deriving a layout. The
 * operator's earlier declaration is never overwritten, and an unresolvable
 * tree publishes nothing. Returns the published value, or `null`.
 */
export function publishSkillsRoot(env: NodeJS.ProcessEnv = process.env, dir?: string): string | null {
  if (env[AGENTIC_WORKFLOW_SKILLS_ROOT]) {
    return env[AGENTIC_WORKFLOW_SKILLS_ROOT];
  }
  const root = packageSkillsRoot(dir);
  if (root === null) return null;
  env[AGENTIC_WORKFLOW_SKILLS_ROOT] = root;
  return root;
}
