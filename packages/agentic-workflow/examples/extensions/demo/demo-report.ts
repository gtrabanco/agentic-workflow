/**
 * demo-report.ts — the shipped example extension (issue #859, P4).
 *
 * An extension is one directory under `<project>/.agentic-workflow/extensions/`
 * carrying a descriptor (`extension.json`) and this module. Copy both, rename
 * the directory and the command, and the runner resolves your command through
 * the same dispatch seam every shipped subcommand resolves through.
 *
 * The demo shows the two doors one command can have, and the one home they
 * share:
 *
 *   CLI             `runner demo-report [--limit <n>]` prints the JSON receipt
 *                   on stdout and returns its exit code (IR12: stdout is the
 *                   machine receipt, progress goes to stderr).
 *   deferred tool   `tool.execute(params, { cwd })` answers the same payload as
 *                   structured content, so a factory (#802) exposes it without
 *                   text to parse. The tool's name is derived
 *                   (`agentic_workflow_demo_report`) and its `outputSchema` is
 *                   the success branch below — the seam publishes the error
 *                   branch, so only the shape on the way out is yours to write.
 *
 * Both doors call `report()`: one payload, never a second rendering.
 *
 * The module imports nothing. A project reached through `bunx` has no
 * resolvable copy of this crate, so the seam hands the extension what it needs
 * (`registerRunnerCommand` for the write door, `resolveRunnerRegistry` and
 * `session` for the read doors, `descriptor` for its own declaration).
 */

/** The most sample rows one report carries — a closed cap, so a caller cannot ask for a huge answer. */
const MAX_SAMPLES = 10;

/** The default row count when the caller names none. */
const DEFAULT_SAMPLES = 3;

/**
 * The report itself — the one payload both doors answer.
 *
 * @param {object} descriptor the validated `extension.json`
 * @param {{ limit?: number }} [params]
 * @returns {object}
 */
function report(descriptor: Record<string, any>, { limit = DEFAULT_SAMPLES }: { limit?: number } = {}): Record<string, any> {
  const wanted = Number.isInteger(limit) ? limit : DEFAULT_SAMPLES;
  const count = Math.min(Math.max(wanted, 0), MAX_SAMPLES);
  return {
    ok: true,
    extension: descriptor.name,
    command: descriptor.command,
    contractVersion: descriptor.contractVersion,
    samples: Array.from({ length: count }, (_, index) => ({
      index: index + 1,
      extension: descriptor.name,
      command: descriptor.command,
    })),
  };
}

/** The success branch: what a correct answer looks like, declared once. */
const OUTPUT_SCHEMA = Object.freeze({
  type: "object",
  additionalProperties: false,
  required: ["ok", "extension", "command", "contractVersion", "samples"],
  properties: {
    ok: { const: true },
    extension: { type: "string", description: "the extension that answered" },
    command: { type: "string", description: "the subcommand the payload belongs to" },
    contractVersion: { type: "integer", description: "the descriptor contract version it was read at" },
    samples: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["index", "extension", "command"],
        properties: {
          index: { type: "integer" },
          extension: { type: "string" },
          command: { type: "string" },
        },
      },
    },
  },
});

/** The input a tool caller may pass — the CLI's `--limit` in JSON Schema form. */
const PARAMETERS = Object.freeze({
  type: "object",
  additionalProperties: false,
  properties: {
    limit: {
      type: "integer",
      minimum: 0,
      maximum: MAX_SAMPLES,
      description: `How many sample rows the report carries (default ${DEFAULT_SAMPLES}).`,
    },
  },
});

/**
 * The second consent gate: the loader calls exactly this, once, when the
 * project consented to the extension. Everything the demo declares lives here.
 *
 * @param {{ registerRunnerCommand: Function, descriptor: object }} context
 */
export function register({ registerRunnerCommand, descriptor }: { registerRunnerCommand: (spec: Record<string, any>) => void; descriptor: Record<string, any> }): void {
  registerRunnerCommand({
    source: "demo",
    name: "demo-report",
    command: (args: string[]) => {
      const flag = args.indexOf("--limit");
      const limit = flag === -1 ? undefined : Number.parseInt(args[flag + 1] ?? "", 10);
      console.log(JSON.stringify(report(descriptor, Number.isInteger(limit) ? { limit } : {})));
      return 0;
    },
    help: {
      summary: descriptor.summary,
      family: descriptor.family ?? "tooling",
      usage: "[--limit <n>]",
    },
    tool: {
      parameters: PARAMETERS,
      outputSchema: OUTPUT_SCHEMA,
      execute: async (params: { limit?: number }) => ({ structuredContent: report(descriptor, params) }),
    },
  });
}
