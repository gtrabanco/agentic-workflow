// src/extension.ts
// The companion's Pi extension entry: registers the QDivZero preset into the
// main package's provider-preset seam at load time (issue #1124 S1/S2/S3) and
// donates the Clef 2 decision profile into the #444 decision substrate (S4).
// The main package never names a provider; this file is the only place the two
// meet.
//
// Registration is idempotent (the seam's registry replaces by provider id), so
// both the top-level side effect and the extension call are safe.

import { registerProviderPreset } from "@gtrabanco/pi-core/config/presets";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { PROVIDER, PROFILES, DEFAULT_PROFILE, resolvePresetProfile } from "./preset.js";
import { registerQdiv0DecisionProfile } from "./decision-profile.js";

function register(): void {
  registerProviderPreset({
    provider: PROVIDER,
    profiles: PROFILES,
    defaultProfile: DEFAULT_PROFILE,
    // The resolve the seam hands the resolver is the bare catalog member
    // (`balanced`, `unlimited`); `resolvePresetProfile` folds it back onto the
    // catalog id, so both spellings reach the same ladder.
    resolveProfile: ({ config, profile }) =>
      resolvePresetProfile({ tierRouting: config.tierRouting, profile }),
  });
  // S4: the Clef 2 decision donation — data only, shadow-first, nothing
  // activates without the owner's credential (#444 / #1138).
  registerQdiv0DecisionProfile();
}

register();

export default function extension(pi?: ExtensionAPI): void {
  register();
  // The host may carry a `registerCommand` surface; this preset ships no
  // command of its own beyond the preset registration, so nothing else is
  // registered here.
  void pi;
}
