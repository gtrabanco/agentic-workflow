// embed-sandbox.mjs — the doc-embedding variables a suite must never inherit
// from the operator's shell (issue #885 S4/S7).
//
// The resolver behind these suites reads the **process surface**: `processEnv`
// defaults to `process.env`, and any non-empty direct name there is an operator
// choice, so a shell that exports `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` turns a
// case's expected `default-on` into `operator-environment` — a red gate that
// blames the change instead of the host (#885 S1/S2).
//
// #872 scrubbed the bun leg through `scripts/test-preload.mjs` (declared by
// every `bunfig.toml`), and the node fallback deliberately has no per-file
// preload (`node --test --import …` or a clean environment), so the window
// belongs beside the suite: this module clears the declared names for the
// decision, hands back the restore closure, and prints nothing.
//
// The name set is derived from the product's own constants, never retyped: a
// resolver variable that is renamed or added joins the window by being
// published. The family prefix is the one literal kept here — it is the crate's
// documented env-only surface (`DIRECT_ENV` in
// `packages/agentic-workflow/src/doc/embeddings.mjs`), and sweeping it keeps a
// tuning name (pacing, fetch timeout) from reaching a verdict that never meant
// to read it. Same rule, same owner as `scripts/git-env.mjs`
// (`SERVICE_ENV_PREFIXES`/`SERVICE_ENV_EXACT`), which the bun-legged entry
// points use; this is the suite-side twin of that list, kept in step the way
// `git-sandbox.mjs` keeps its locator list in step.

import { EMBED_DIRECT_ENV } from "../dist/config/embed-profile.js";
import { MAX_REQUEST_CHARS_ENV } from "@gtrabanco/agentic-workflow/doc/config";

/** The crate's embedding env family (`AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*`). */
const EMBED_ENV_PREFIX = "AGENTIC_WORKFLOW_DOC_EMBEDDINGS_";

/**
 * The published names this suite's decisions read or write: the crate's three
 * direct names plus the request budget the resolver exports beside them.
 */
export const EMBED_ENV_NAMES = Object.freeze([...Object.values(EMBED_DIRECT_ENV), MAX_REQUEST_CHARS_ENV]);

/**
 * Open a decision window on `env`: every name under the family prefix plus the
 * caller's `extraNames` (a profile's own key variable, a launch route) is
 * removed, and the returned closure puts back exactly what it found — a name
 * that was absent comes back absent.
 *
 * @param {{ env?: Record<string, string | undefined>, extraNames?: string[] }} [options]
 * @returns {() => void} the restore closure; safe to call more than once
 */
export function sandboxEmbedEnv({ env = process.env, extraNames = [] } = {}) {
  const declared = new Set([...Object.keys(env).filter((name) => name.startsWith(EMBED_ENV_PREFIX)), ...EMBED_ENV_NAMES, ...extraNames]);
  const saved = [...declared].map((name) => [name, env[name]]);
  for (const name of declared) delete env[name];

  let restored = false;
  return function restore() {
    if (restored) return;
    restored = true;
    for (const [name, value] of saved) {
      if (value === undefined) delete env[name];
      else env[name] = value;
    }
  };
}
