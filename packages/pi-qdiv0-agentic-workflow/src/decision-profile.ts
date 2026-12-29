// src/decision-profile.ts
// The Clef 2 decision-provider donation (issue #1124 S4; the #444 decision
// substrate's donation seam, `packages/pi-core/src/config/decision-profiles.ts`).
//
// The donation is data only: the endpoint, the model id and the NAME of the
// env var that carries the credential. The auth field is a NAME, never key
// material — the seam refuses anything that is not an env-var name at
// registration, so a broken donation fails loudly at extension-load time
// instead of staging a decision client that cannot run.
//
// The switches default to `shadow`, never `on`: the signal is never authority
// (#444), and nothing here activates a consumer. This package's half is the
// registration itself; unit 1138's materialization pair applies it to the env
// channel so `signal run` resolves it when operator config is absent.

import { registerDecisionProfile } from "@gtrabanco/pi-core/config/decision-profiles";
import type { DecisionProfile } from "@gtrabanco/pi-core/config/decision-profiles";

/**
 * The Clef 2 decision entry the qdiv0 companion donates (issue #1124 S4).
 * `public:clef-2` is the System One decision model — it answers typed
 * questions over POST /v1/systemone, never chat/completions — and `QDIV0_API_KEY`
 * is the env-var NAME the consumer reads the credential from.
 */
export const QDIV0_DECISION_PROFILE: DecisionProfile = Object.freeze({
  base_url: "https://api.qdiv0.com/v1",
  model: "public:clef-2",
  auth_env_var: "QDIV0_API_KEY",
} satisfies DecisionProfile);

/**
 * The decision-consumer switches the package ships — `shadow` and disabled,
 * never `on`: a donated entry activates nothing without the owner's config and
 * credential (issue #1124 AC5, #444).
 */
export const QDIV0_DECISION_SWITCH_DEFAULTS = Object.freeze({
  mode: "shadow" as const,
  enabled: false,
});

/**
 * Register the donation into the #444 seam. Idempotent (the seam replaces by
 * provider id), so both the module load and the extension call are safe.
 */
export function registerQdiv0DecisionProfile(): void {
  registerDecisionProfile({ provider: "qdiv0", profile: QDIV0_DECISION_PROFILE });
}
