/**
 * review-finder/session-brief.ts — the finder session's sharp binary gate
 * (unit 1162 S1·A, issue #1162).
 *
 * The audit's measured incident: an isolated finder subagent ran a live paid
 * API probe inside a read-only/no-network brief. A prose brief is not a gate —
 * the spawned session inherited the host's whole environment and a shell that
 * could open a socket. This module is the contract the spawn reads instead:
 *
 *   - the declared secret-env deny-list, applied as a spawn-plane filter so no
 *     listed byte reaches the finder;
 *   - the network refusal for a shell command that reaches off the box;
 *   - the brief itself, whose grammar a consumer reads as a closed verdict.
 *
 * Exit: 0 the gate admits the finder · 1 refused (the refusal code is printed on
 * stderr, the brief on stdout) · 2 usage. Diagnostics go to stderr; the machine
 * receipt goes to stdout.
 */

import process from "node:process";

/** The published contract id this gate answers. */
export const SESSION_BRIEF_CONTRACT = "review-finder-brief@1";

/**
 * The declared secret-env deny-list — names the spawn plane strips, idempotent
 * on a second pass. Ordered as published: provider credentials first, then
 * cloud and forge tokens. This seed is the crate's own spawn plane (D3: the pi
 * host's tool surface arrives with the host's own brief, `## Future`).
 */
export const SECRET_ENV_DENY_LIST: readonly string[] = Object.freeze([
  "NAN_API_KEY",
  "OPENAI_API_KEY",
  "ANTHROPIC_API_KEY",
  "GOOGLE_API_KEY",
  "AZURE_OPENAI_API_KEY",
  "AWS_ACCESS_KEY_ID",
  "AWS_SECRET_ACCESS_KEY",
  "AWS_SESSION_TOKEN",
  "GITHUB_TOKEN",
  "GH_TOKEN",
  "GITLAB_TOKEN",
  "NPM_TOKEN",
  "PYPI_TOKEN",
  "DOCKER_PASSWORD",
  "SNYK_TOKEN",
]);

/** The closed refusal vocabulary this gate answers. */
export const FINDER_GATE_REFUSALS: readonly string[] = Object.freeze([
  "network-shell-denied",
  "deny-list-hit",
]);

/** One refusal: its closed code and the sentence a consumer prints. */
export interface FinderGateRefusal {
  code: string;
  detail: string;
}

/** The gate's verdict over one spawn request. */
export interface FinderGateVerdict {
  verdict: "pass" | "refuse";
  refusals: FinderGateRefusal[];
}

/** What a spawn asks the gate about: the env it would hand over and the shell
 *  command it would run (if any). `rawEnv: true` asks about the unfiltered
 *  host environment — the incident's shape. */
export interface FinderGateInput {
  env?: Record<string, string | undefined>;
  shell?: { command: string };
  rawEnv?: boolean;
}

/** The env partition: what survives, and what the filter stripped. */
export interface EnvPartition {
  env: Record<string, string>;
  stripped: string[];
}

/**
 * The network-capable shell patterns. One declared registry, one owner: every
 * finder's shell command is tested against all of them before the session
 * starts, so a pattern added here reaches every spawn at once.
 */
const NETWORK_COMMANDS: readonly [string, RegExp][] = Object.freeze([
  ["curl", /\bcurl\b/u],
  ["wget", /\bwget\b/u],
  ["ssh", /\bssh\b/u],
  ["scp", /\bscp\b/u],
  ["sftp", /\bsftp\b/u],
  ["netcat", /\b(nc|ncat|netcat)\b/u],
  ["telnet", /\btelnet\b/u],
  ["dig", /\b(dig|nslookup|host)\b/u],
  ["ping", /\bping\b/u],
  ["openssl-s_client", /openssl\s+s_client/u],
  ["python-network", /\b(urllib|requests\.|http\.client|socket\.connect)\b/u],
  ["node-network", /\b(fetch\(|https?\.request|net\.connect)\b/u],
  ["package-registry", /\b(npm\s+(view|ping|install)|bun\s+(add|install)|yarn\s+add|pip\s+install)\b/u],
  ["git-remote", /\bgit\s+(fetch|pull|push|clone|ls-remote)\b/u],
  ["gh-api", /\bgh\s+(api|pr|issue|repo)\b/u],
]);

/** The secret names the deny-list strips from a host environment. */
export function secretEnvNames(): readonly string[] {
  return SECRET_ENV_DENY_LIST;
}

/** The names in `env` the deny-list covers — the raw-env proof row. */
export function denyListHits(env: Record<string, string | undefined>): string[] {
  return SECRET_ENV_DENY_LIST.filter((name) => env[name] !== undefined);
}

/**
 * The spawn-plane filter: every deny-listed name is removed before any byte
 * reaches the finder. Idempotent — a second pass moves nothing and strips
 * nothing. Never mutates the input.
 */
export function partitionEnv(env: Record<string, string | undefined> | null | undefined): EnvPartition {
  const source = env ?? {};
  const kept: Record<string, string> = {};
  const stripped: string[] = [];
  for (const [name, value] of Object.entries(source)) {
    if (value === undefined) continue;
    if (SECRET_ENV_DENY_LIST.includes(name)) {
      stripped.push(name);
      continue;
    }
    kept[name] = value;
  }
  return { env: kept, stripped };
}

/** The env a finder session receives: the host environment minus the deny-list. */
export function childEnv(env: Record<string, string | undefined> | null | undefined): Record<string, string> {
  return partitionEnv(env).env;
}

/** Whether a shell command reaches off the box. */
export function requiresNetwork(command: string | null | undefined): boolean {
  const text = (command ?? "").trim();
  if (!text) return false;
  return NETWORK_COMMANDS.some(([, pattern]) => pattern.test(text));
}

/** Which network pattern a command matched, or null when it stays local. */
export function networkPatternOf(command: string | null | undefined): string | null {
  const text = (command ?? "").trim();
  if (!text) return null;
  const hit = NETWORK_COMMANDS.find(([, pattern]) => pattern.test(text));
  return hit ? hit[0] : null;
}

/** The gate itself: the verdict a spawn reads before any session starts. */
export function finderGate(input: FinderGateInput = {}): FinderGateVerdict {
  const refusals: FinderGateRefusal[] = [];
  // Two readings, one contract: the default admits the filtered env the spawn
  // would actually hand over (the filter is idempotent, so a second pass over a
  // raw env is already clean), while `rawEnv: true` asks about the unfiltered
  // host environment — the incident's own shape — and refuses it by name.
  const env = input.rawEnv ? (input.env ?? {}) : childEnv(input.env);
  const hits = denyListHits(env);
  if (hits.length > 0) {
    refusals.push({
      code: "deny-list-hit",
      detail: `the spawn would inherit ${hits.length} deny-listed name(s): ${hits.join(", ")}`,
    });
  }
  const pattern = networkPatternOf(input.shell?.command);
  if (pattern) {
    refusals.push({
      code: "network-shell-denied",
      detail: `the shell command reaches the network (${pattern}): ${String(input.shell?.command).slice(0, 120)}`,
    });
  }
  return { verdict: refusals.length === 0 ? "pass" : "refuse", refusals };
}

/**
 * The one-line gate a spawn calls: null admits the finder, a refusal blocks it.
 * A spawn that hands over an env still carrying a deny-listed name is refused —
 * the filter must have run (or the raw reading is used to prove it has not).
 */
export function allowFinders(input: FinderGateInput = {}): FinderGateRefusal | null {
  const gate = finderGate({ ...input, rawEnv: true });
  return gate.refusals[0] ?? null;
}

/**
 * The brief the spawn prints: the contract id, the verdict, what was stripped
 * and the shell's network posture. A consumer reads this block, never prose.
 */
export function formatSessionBrief(input: FinderGateInput = {}): string {
  const partition = partitionEnv(input.env);
  // The brief reports the posture the gate enforces: the network is denied for
  // every finder session; a shell command that reaches it is refused outright.
  // The gate is read over the env the spawn would actually hand over — the
  // filtered one — unless the caller asks about the raw host env (`rawEnv`).
  const gate = finderGate({ rawEnv: input.rawEnv === true, env: input.rawEnv ? input.env ?? {} : partition.env, shell: input.shell });
  const lines = [
    SESSION_BRIEF_CONTRACT,
    `verdict: ${gate.verdict}`,
    `stripped: ${partition.stripped.length > 0 ? partition.stripped.join(", ") : "none"}`,
    `network: denied`,
  ];
  for (const refusal of gate.refusals) {
    lines.push(`refusal: ${refusal.code} — ${refusal.detail}`);
  }
  return `${lines.join("\n")}\n`;
}

const USAGE =
  "usage: agentic-workflow review-finder brief [--env <json>] [--shell <command>] [--raw-env]\n\n"
  + "Prints the review-finder session brief (review-finder-brief@1) and the gate's\n"
  + "verdict. A denied shell or a deny-list hit exits 1 with the refusal code on\n"
  + "stderr; usage exits 2. The gate writes nothing.\n";

/** The `review-finder brief` CLI (the dispatch table's entry). */
export function main(argv: readonly string[] = process.argv.slice(2), _options: Record<string, unknown> = {}): number {
  if (argv.includes("--help") || argv.includes("-h")) {
    process.stdout.write(USAGE);
    return 0;
  }
  const valueOf = (flag: string): string | undefined => {
    const at = argv.indexOf(flag);
    return at === -1 ? undefined : argv[at + 1];
  };
  const known = new Set(["--env", "--shell", "--raw-env"]);
  const unknown = argv.find((arg, index) => {
    if (!arg.startsWith("-") || known.has(arg)) return false;
    return !(index > 0 && ["--env", "--shell"].includes(argv[index - 1]));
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
  const shellFlag = valueOf("--shell");
  const input: FinderGateInput = {
    env,
    rawEnv: argv.includes("--raw-env"),
    ...(shellFlag === undefined ? {} : { shell: { command: shellFlag } }),
  };
  const gate = finderGate(input);
  process.stdout.write(formatSessionBrief(input));
  if (gate.verdict === "refuse") {
    for (const refusal of gate.refusals) {
      process.stderr.write(`REVIEW FINDER — refused\n${refusal.code}: ${refusal.detail}\n`);
    }
    return 1;
  }
  return 0;
}
