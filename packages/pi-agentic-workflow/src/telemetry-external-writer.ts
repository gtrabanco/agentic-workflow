/**
 * telemetry-external-writer.ts — the operator's own egress (issue #855 S14).
 *
 * The request's second half: "user must be able to … write their own wrapper to
 * externalize all this data". This sink is that wrapper's door, and three rules
 * shape it:
 *
 *  - **The operator declares a program, not a shell line.** `execFile`, never a
 *    shell: an operator value interpolated into a shell would be an injection
 *    surface for no gain, and the declaration carries its own `args` array.
 *  - **What it receives is the sample, post-opt-out.** One JSON object on stdin,
 *    in the published field order, with every disabled or unobserved stat already
 *    `null` — the writer cannot receive what the operator switched off, because
 *    the accumulator never puts it in the sample.
 *  - **A failure is thrown, so the accumulator reports it.** The sink returns
 *    nothing on success; a program that cannot run, exits non-zero or hangs past
 *    the declared timeout throws with the program and the reason, and the one
 *    channel that reports sink refusals (`onSinkError`, latched to one line per
 *    sink per session) carries it.
 */

import { execFileSync } from "node:child_process";

import { orderedSample } from "@gtrabanco/agentic-workflow/src/telemetry/ledger.mjs";

import type { TelemetrySample, TelemetrySink } from "./session-telemetry.js";

export interface ExternalWriterOptions {
  /** The program to spawn; never a shell line. */
  readonly command: string;
  /** The program's arguments, passed verbatim. */
  readonly args?: readonly string[];
  /** How long the program may take before it is killed, in milliseconds. */
  readonly timeoutMs?: number;
}

/** The tail of a program's stderr a refusal quotes: one bounded line, never a dump. */
function tailOf(stderr: unknown): string {
  const text = typeof stderr === "string" ? stderr.trim() : "";
  if (text === "") return "";
  const last = text.split("\n").at(-1) ?? "";
  return `: ${last.slice(0, 200)}`;
}

/**
 * A sink that hands each sample to the operator's program as one JSON line.
 *
 * It names itself `external-writer` so the degraded report says which destination
 * failed, and it is additive beside the ledger and the JSONL — the operator's
 * declaration never replaces the local stores.
 */
export function createExternalWriterSink(options: ExternalWriterOptions): TelemetrySink {
  const args = [...(options.args ?? [])];
  return {
    name: "external-writer",
    write(sample: TelemetrySample): void {
      const payload = `${JSON.stringify(orderedSample(sample as unknown as Record<string, unknown>))}\n`;
      try {
        execFileSync(options.command, args, {
          input: payload,
          encoding: "utf8",
          timeout: options.timeoutMs ?? 30_000,
          stdio: ["pipe", "ignore", "pipe"],
        });
      } catch (error) {
        const failure = error as { status?: number | null; stderr?: unknown; message: string };
        if (typeof failure.status === "number") {
          throw new Error(`external writer "${options.command}" exited ${failure.status}${tailOf(failure.stderr)}`);
        }
        throw new Error(`external writer "${options.command}" could not run: ${failure.message}`);
      }
    },
  };
}
