/**
 * @gtrabanco/pi-core — the host-neutral core of the agentic-workflow Pi
 * integration.
 *
 * Everything a host adapter composes lives here: routing, the conductor, the
 * guards, config, state flow, telemetry, and the capability manifest every
 * host composes from. Host adapters (Pi classic, Pi Roam, CLI, web) stay thin
 * and import this package; this package never imports a host module.
 *
 * The moved surface (routing, conductor, guards, config, stateflow,
 * session-telemetry, and the donation seams) re-exports here as its phases
 * land.
 */

export const PI_CORE_PACKAGE = "@gtrabanco/pi-core";
