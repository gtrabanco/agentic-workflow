/**
 * surface-report.mjs — this repository's own extension (issue #859, D6).
 *
 * The registry's first real consumer. `runner surface-report` answers one
 * question nothing else answers: **what did this project load, in which state,
 * and which commands did it add?** The load session is otherwise visible only as
 * a `--debug` stderr line, so an extension author debugging a `degraded` or
 * `refused` descriptor had no door to ask through.
 *
 * It reads the two doors the seam hands it and imports nothing:
 *
 *   session()                the load session — one row per extension, its
 *                            state and the commands it registered
 *   resolveRunnerRegistry()  the composed surface — shipped names plus every
 *                            registration, in resolution order
 *
 * The report separates the two owners rather than merging them: a shipped name
 * is never attributed to an extension, so a collision would show up as the
 * shipped owner it kept. Exit 0 on a clean load, 1 when anything degraded —
 * a report that reads clean while an extension failed is worse than no report.
 */

/** The report's success branch (declared in the descriptor's tool block below). */
function report(session, composed) {
  const owned = new Map();
  for (const extension of session.extensions) {
    for (const name of extension.commands) owned.set(name, extension.name);
  }
  return {
    ok: session.degradations.length === 0,
    root: session.root,
    consentFile: session.consentFile,
    state: session.state,
    commands: {
      shipped: composed.names.filter((name) => !owned.has(name)),
      extension: composed.names.filter((name) => owned.has(name)).map((name) => ({ name, owner: owned.get(name) })),
    },
    extensions: session.extensions.map((extension) => ({
      name: extension.name,
      state: extension.state,
      commands: [...extension.commands],
      reason: extension.reason,
    })),
  };
}

/**
 * @param {{ registerRunnerCommand: Function, descriptor: object, resolveRunnerRegistry: Function, session: Function }} context
 */
export function register({ registerRunnerCommand, descriptor, resolveRunnerRegistry, session }) {
  registerRunnerCommand({
    source: "aw-surface",
    name: "surface-report",
    command: (args) => {
      const current = session();
      if (current === null) {
        console.error("surface-report: the load session is still being composed — run it after the project loaded");
        return 1;
      }
      const payload = report(current, resolveRunnerRegistry());
      const json = args.includes("--json");
      if (json) console.log(JSON.stringify(payload, null, 2));
      else {
        const loaded = payload.extensions.filter((entry) => entry.state === "loaded").map((entry) => entry.name);
        console.log(`surface-report — ${payload.state} — ${loaded.length} extension(s) loaded: ${loaded.join(", ") || "none"}`);
        console.log(`  shipped commands: ${payload.commands.shipped.length}`);
        for (const entry of payload.commands.extension) console.log(`  ${entry.name} (${entry.owner})`);
        for (const entry of payload.extensions) {
          if (entry.state === "loaded") continue;
          console.log(`  ${entry.name}: ${entry.state} — ${entry.reason}`);
        }
      }
      return payload.ok ? 0 : 1;
    },
    help: {
      summary: descriptor.summary,
      family: descriptor.family ?? "tooling",
      resolution: "project",
      usage: "[--json]",
      flags: ["--json"],
    },
  });
}
