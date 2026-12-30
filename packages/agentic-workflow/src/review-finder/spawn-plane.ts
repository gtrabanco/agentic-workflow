/**
 * review-finder/spawn-plane.ts — the one seam every finder subprocess passes
 * through (unit 1162 S1·D / P3, issue #1162).
 *
 * S1·A cut the gate (`session-brief.ts`); this module closes the proof row the
 * audit's incident demanded: the filter runs at the spawn plane, never at a
 * call site. `spawnFiltered` is the only route a finder subprocess takes — it
 * applies `childEnv` (the deny-list filter, idempotent on a second pass), reads
 * `finderGate` over the command and the env it would hand over, and refuses a
 * raw host env by name instead of spawning it. A caller cannot turn the filter
 * off: `rawEnv: true` is a proof request, never a bypass.
 *
 * The proof row (`spawnPlaneProof`) is the machine-readable receipt a consumer
 * reads: the contract id, the verdict, the names the plane strips and the
 * leaks that refuse the spawn. It carries no judgement about a policy the
 * deny-list's owner does not declare — the names come from `SECRET_ENV_DENY_LIST`.
 *
 * Exit (CLI `review-finder proof`): 0 the plane admits the env · 1 refused, the
 * refusal code on stderr and the proof on stdout · 2 usage.
 */

import { spawnSync } from "node:child_process";
import process from "node:process";

import {
  SECRET_ENV_DENY_LIST,
  finderGate,
  partitionEnv,
} from "./session-brief.ts";

/** The published contract id this plane answers. */
export const SPAWN_PLANE_CONTRACT = "review-finder-spawn-plane@1";

/** What the plane is asked about: the env it would hand over, and the proof
 *  reading (`rawEnv: true`) that names leaks without spawning. */
export interface SpawnPlaneInput {
  env?: Record<string, string | undefined>;
  rawEnv?: boolean;
}

/** The proof row a consumer reads. */
export interface SpawnPlaneProof {
  contract: string;
  verdict: "pass" | "refuse";
  /** Every deny-listed name the plane would strip from the env it was given. */
  denied: string[];
  /** The deny-listed names still present in the env the plane was given. */
  leaks: string[];
}

/** The spawn options a filtered child receives: the deny-list stripped, the
 *  rest byte-identical. Never mutates the caller's env. */
export function spawnPlaneOptions(
  command: string,
  args: readonly string[] = [],
  input: SpawnPlaneInput = {},
): { command: string; args: string[]; env: Record<string, string> } {
  const { env } = partitionEnv(input.env ?? {});
  return { command, args: [...args], env };
}

/** One spawn result: the verdict, whether a child actually started, and its
 *  own output when it did. */
export interface SpawnFilteredResult {
  verdict: "pass" | "refuse";
  /** The refusal list the gate answered, empty when admitted. */
  refusals: { code: string; detail: string }[];
  spawned: boolean;
  status?: number | null;
  stdout: string;
  stderr: string;
  stripped: string[];
  pid?: number;
}

/**
 * The only route a finder subprocess takes: filter the env, gate the command,
 * and only then spawn. `rawEnv: true` asks the proof reading — it refuses an
 * env that still carries a listed name instead of handing it over.
 */
export function spawnFiltered(
  command: string,
  args: readonly string[] = [],
  input: SpawnPlaneInput = {},
): SpawnFilteredResult {
  const env = input.rawEnv ? input.env ?? {} : partitionEnv(input.env ?? {}).env;
  const gate = finderGate({
    env,
    rawEnv: input.rawEnv === true,
    shell: { command: [command, ...args].join(" ") },
  });
  const stripped = input.rawEnv ? [] : partitionEnv(input.env ?? {}).stripped;
  if (gate.verdict === "refuse") {
    return {
      verdict: "refuse",
      refusals: gate.refusals,
      spawned: false,
      stdout: "",
      stderr: "",
      stripped,
    };
  }
  const child = spawnSync(command, [...args], { env: env as Record<string, string>, encoding: "utf8" });
  return {
    verdict: "pass",
    refusals: [],
    spawned: true,
    status: child.status,
    stdout: child.stdout ?? "",
    stderr: child.stderr ?? "",
    stripped,
    pid: child.pid,
  };
}

/** The proof row: the contract id, the verdict, what the plane strips and the
 *  leaks that refuse a spawn. Read-only — it starts nothing. */
export function spawnPlaneProof(input: SpawnPlaneInput = {}): SpawnPlaneProof {
  const env = input.rawEnv ? input.env ?? {} : partitionEnv(input.env ?? {}).env;
  const gate = finderGate({ env, rawEnv: input.rawEnv === true });
  return {
    contract: SPAWN_PLANE_CONTRACT,
    verdict: gate.verdict,
    denied: SECRET_ENV_DENY_LIST.filter((name) => input.env?.[name] !== undefined),
    leaks: SECRET_ENV_DENY_LIST.filter((name) => env[name] !== undefined),
  };
}

/** The printed proof row — a closed grammar a consumer reads, never prose. */
export function formatSpawnPlaneProof(proof: SpawnPlaneProof): string {
  const lines = [
    proof.contract,
    `verdict: ${proof.verdict}`,
    `denied: ${proof.denied.length > 0 ? proof.denied.join(", ") : "none"}`,
    `leaks: ${proof.leaks.length > 0 ? proof.leaks.join(", ") : "none"}`,
  ];
  return `${lines.join("\n")}\n`;
}

const USAGE =
  "usage: agentic-workflow review-finder proof [--env <json>] [--raw-env]\n\n"
  + "Prints the spawn plane's proof row (review-finder-spawn-plane@1): the verdict,\n"
  + "the deny-listed names the plane strips, and the leaks that refuse the spawn.\n"
  + "Read-only — it writes nothing and starts no child. Exit 0 admitted, 1 refused\n"
  + "with the refusal code on stderr, 2 usage.\n";

/** The `review-finder proof` CLI (the dispatch table's entry). */
export function main(argv: readonly string[] = process.argv.slice(2), _options: Record<string, unknown> = {}): number {
  if (argv.includes("--help") || argv.includes("-h")) {
    process.stdout.write(USAGE);
    return 0;
  }
  const valueOf = (flag: string): string | undefined => {
    const at = argv.indexOf(flag);
    return at === -1 ? undefined : argv[at + 1];
  };
  const known = new Set(["--env", "--raw-env"]);
  const unknown = argv.find((arg, index) => {
    if (!arg.startsWith("-") || known.has(arg)) return false;
    return !(index > 0 && argv[index - 1] === "--env");
  });
  if (unknown) {
    process.stderr.write(`REVIEW FINDER — error\nUnknown argument: ${unknown}\n${USAGE}`);
    return 2;
  }
  let env: Record<string, string | undefined> = {};
  const envFlag = valueOf("--env");
  if (envFlag !== undefined) {
    try {
      env = JSON.parse(envFlag) as Record<string, string | undefined>;
    } catch {
      process.stderr.write("REVIEW FINDER — error\n--env must be a JSON object\n");
      return 2;
    }
  }
  const input: SpawnPlaneInput = { env, rawEnv: argv.includes("--raw-env") };
  const proof = spawnPlaneProof(input);
  process.stdout.write(formatSpawnPlaneProof(proof));
  if (proof.verdict === "refuse") {
    for (const refusal of finderGate({ env: input.rawEnv ? input.env ?? {} : partitionEnv(input.env ?? {}).env, rawEnv: input.rawEnv === true }).refusals) {
      process.stderr.write(`REVIEW FINDER — refused\n${refusal.code}: ${refusal.detail}\n`);
    }
    return 1;
  }
  return 0;
}
