// src/config/health.ts
// How a config problem is rendered, and what a session says about one (issue #915).
//
// A `ConfigProblem` is machine data: a scope, the resolved file, the JSON path
// inside it, and the message (a parse failure carries `line:column`). Two
// surfaces read it — the dispatch refusal and the settings console — and the
// `session_start` listener owes one line before either can be reached. One
// renderer here keeps those three from drifting, and the file is printed last
// because the loader's `path` is a JSON path, never a filename.

import type { ConfigProblem } from "./types.js";

/** The command that names every problem of every scope, quoted by the repair line. */
export const CONFIG_VALIDATE_COMMAND = "runner config validate --scope both";

/**
 * One problem as an operator reads it: `project config, $: invalid JSON: line 3:1:
 * … (/repo/.pi/pi-agentic-workflow.json)`. A fixture built by hand may omit the
 * file, so the parenthesised path is rendered only when the loader supplied it.
 */
export function describeConfigProblem(problem: ConfigProblem): string {
  const file = problem.file ? ` (${problem.file})` : "";
  return `${problem.scope} config, ${problem.path}: ${problem.message}${file}`;
}

export interface ConfigHealthNotice {
  /** `error` is the only loudness a broken config earns; `null` is the silence. */
  notice: "error" | null;
  message: string;
}

/**
 * The one report `session_start` owes: silence while the config resolves, and an
 * error naming every offending file and offset otherwise. A failed load that
 * recorded no problem still reports — an invalid verdict with no reason is the
 * opaque failure this exists to replace.
 */
export function configHealthNotice(loaded: { ok: boolean; problems: readonly ConfigProblem[] }): ConfigHealthNotice {
  if (loaded.ok) return { notice: null, message: "" };
  const rows =
    loaded.problems.length === 0
      ? [`  the config did not resolve and recorded no problem; run \`${CONFIG_VALIDATE_COMMAND}\` to name it`]
      : loaded.problems.map((problem) => `  ${describeConfigProblem(problem)}`);
  return {
    notice: "error",
    message: [
      "pi-agentic-workflow: the configuration is invalid — routing refuses until it is fixed.",
      ...rows,
      `Run \`${CONFIG_VALIDATE_COMMAND}\` to check every scope.`,
    ].join("\n"),
  };
}
