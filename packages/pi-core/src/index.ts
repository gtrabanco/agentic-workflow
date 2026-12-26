/**
 * @gtrabanco/pi-core — the host-neutral core of the agentic-workflow Pi
 * integration.
 *
 * Everything a host adapter composes lives here: routing, the conductor, the
 * guards, config, state flow, and telemetry. Host adapters (Pi classic, Pi
 * Roam, CLI, web) stay thin and import this package; this package never
 * imports a host module.
 *
 * Each family is also its own barrel (`@gtrabanco/pi-core/routing`,
 * `…/guards`, `…/config`, `…/stateflow`, `…/conductor`) plus the flat
 * telemetry and runner-bin leaves. Two families name a type alike —
 * `ModelRef` (routing: the runtime model identity; config: the
 * `provider/modelId` config string) and `StateFlowBackend` (stateflow: the
 * injected backend seam; config: the backend id) — so the flat barrel names
 * the runtime pair and the config variants stay reachable by subpath
 * (`@gtrabanco/pi-core/config/types`).
 */

export const PI_CORE_PACKAGE = "@gtrabanco/pi-core";

export * from "./conductor/index.js";
export * from "./routing/index.js";
export * from "./guards/index.js";
export * from "./config/index.js";
export * from "./stateflow/index.js";
export * from "./session-telemetry.js";
export * from "./runner-bin.js";
export * from "./capabilities.generated.js";

export type { ModelRef } from "./routing/types.js";
export type { StateFlowBackend } from "./stateflow/lifecycle.js";
