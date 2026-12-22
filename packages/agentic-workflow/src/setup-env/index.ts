/**
 * setup-env — the authoring repo's idempotent bootstrap (issue #331,
 * unit fix/331-authoring-setup, S2/S6/S7).
 *
 * A developer (or agent session) that clones this repository gets one command
 * that provisions the authoring toolchain that used to be discoverable only by
 * reading logs and AGENTS.md side notes:
 *
 *   agentic-workflow setup-env           install what is missing
 *   agentic-workflow setup-env --check   verify only — installs nothing,
 *                                        writes nothing; exit 0 / 1
 *   agentic-workflow setup-env --doctor  print the crate's `doctor@1` envelope
 *                                        for this checkout (read-only; add
 *                                        `--json` for the machine receipt). The
 *                                        checker has one implementation — issue
 *                                        #537's `agentic-workflow doctor` — and
 *                                        this mode is the repo's carrier for it;
 *                                        the row contract and the carrier map
 *                                        are owned by `docs/workflow/GATE_INVENTORY.md`
 *
 * What it installs (binaries first, S7 — never a package manager as the only
 * route):
 *   bun         OPT-IN (S11): the user brings their own JS runtime — node is a
 *               human prerequisite (pi installs through npm, so the user has it
 *               already). When bun is absent the script ASKS before installing
 *               it, because bun is this repo's preferred package manager
 *               (performance); a non-interactive run is never asked and never
 *               installs — it prints how to opt in later. When installed (or
 *               when the installed bun is behind the pin) the official
 *               installer runs at the committed `.bun-version` minimum
 *               (`| bash -s "bun-v<version>"`).
 *   uv          the official installer (https://astral.sh/uv/install.sh) when
 *               absent.
 *   serena      `uv tool install -p 3.13 serena-agent` (the repo's canonical
 *               route, feature 67) when the `serena` binary is absent. The
 *               committed `.serena/project.yml` is verified in every mode.
 *   engram      Homebrew tap `gentleman-programming/tap/engram` on macOS when
 *               brew is present; otherwise the GitHub-Releases tarball for the
 *               platform, extracted into `~/.local/bin` (design decision D1 —
 *               the binary is neither a uv tool nor an npm package).
 *   gentle-engram  `pi install npm:gentle-engram@latest` (feature 66's pinned
 *               route, never `engram setup pi`) when the pi package is absent.
 *               Requires the `pi` CLI, which this script does not install —
 *               a machine without pi is an unresolvable prerequisite and fails
 *               with a message naming it.
 *
 * What it never does: install or verify node (S11 — the user's prerequisite;
 * they need it for pi anyway), install bun without the user's yes (S11),
 * initialize, wipe or rewrite `.engram/` (committed shared state — guarded by
 * `setup-env.test.ts`'s byte-identity test, not prose),
 * run `engram setup`, `pi-engram init` or `serena init` (all three write
 * config the repo owns), or rewrite the workspace root `package.json` (its
 * `workspaces` field is what links the packages; provisioning owns no version).
 *
 * Idempotent by construction: every step is decided from a probe of the
 * machine, so a second run plans zero installs. All decision functions are
 * exported and take injected state/probes — the offline suite never touches
 * the network or the real toolchain.
 *
 * Exit codes: 0 = provisioned or verified (warning rows never fail — bun is
 * optional, S11); 1 = a missing/unresolvable prerequisite (check mode) or a
 * failed install; 2 = usage error.
 *
 * Usage:
 *   agentic-workflow setup-env [--check | --doctor [--json]]
 *
 * The bootstrap form of this command is the launcher at the crate pin
 * (`npx --yes @gtrabanco/agentic-workflow@<pin> setup-env`): it provisions bun,
 * so it is the one command that cannot be launched by bun — and this repository
 * keeps no `scripts/` forwarder for it (issue #858). `docs/workflow/SETUP.md`
 * owns that route (decision D13).
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { createInterface } from "node:readline/promises";

import {
  VEHICLE_TARGET,
  evaluateVehicle,
  overrideTarget,
  overrideTokens,
  vehicleEvidence,
} from "../doctor/vehicle.ts";

export interface ToolProbe {
  present: boolean;
  version: string | null;
}

export interface VehicleState {
  root: string;
  source: string;
  raw: string;
  target: string | null;
  targetExists: boolean;
  targetInCheckout: boolean;
  bin: string;
  binPresent: boolean;
  program: string;
  command: string;
  arming: string;
  refresh: string[];
  installed: { version: string; path: string } | null;
  canary: { tag: string; version: string; date: string; serial: number } | null;
  tagsVisible: number;
  canaryReadable: boolean;
  behind: boolean;
  fileCommand: string | null;
  fileArmed?: boolean;
}

export interface EnvState {
  platform: string;
  home: string;
  bun: ToolProbe;
  bunPinned: string | null;
  uv: ToolProbe;
  serena: ToolProbe;
  engram: ToolProbe;
  pi: ToolProbe;
  brew: { present: boolean };
  gentleEngram: ToolProbe;
  projectYml: { present: boolean; bytes: number | null };
  cachePresent: boolean;
  schemaDistPresent: boolean;
  piCrateModulesPresent: boolean;
  engramConfigValid: boolean;
  serenaLocalOverridePresent: boolean;
  vehicle: VehicleState;
}

export interface CheckRow {
  tool: string;
  ok: boolean;
  warn?: boolean;
  detail: string;
}

export interface VerifyResult {
  ok: boolean;
  results: CheckRow[];
}

export interface PlanStep {
  tool: string;
  action: string;
  reason: string;
  kind?: string;
  command?: string;
  target?: string;
  content?: string;
}

export interface PlanSetupResult {
  ok: boolean;
  steps: PlanStep[];
}

export interface ProvisionOutcome {
  ok: boolean;
  message: string;
}

export interface ProvisionResult {
  code: number;
  output: string;
  passes: number;
  executed: number;
}

export interface InstallResult {
  ok: boolean;
  message: string;
}

let REPO_ROOT = process.cwd();

/** The checkout this provisions: `--root`, else the working directory. */
export function setRoot(dir: string | undefined): void {
  if (dir) REPO_ROOT = path.resolve(dir);
}

/**
 * The dogfooding vehicle (issue #611, S1): the local env fragment this checkout
 * is armed with, the crate bin it points at, and the decision functions the tool
 * doctor already owns (`packages/agentic-workflow/src/doctor/vehicle.ts`). One
 * implementation, two carriers — `--check` and `--doctor` can never disagree.
 */
export const VEHICLE_FILE = path.join(".pi", "vehicle.env");
export { VEHICLE_TARGET };

export const BUN_INSTALL = "curl -fsSL https://bun.sh/install | bash";
/**
 * The bun installer pinned to an exact version (S2a, PE-013): the official
 * installer accepts a git tag argument — `bash -s "bun-v<version>"`. With no
 * pin it falls back to latest.
 */
export function bunInstallCommand(pinnedVersion: string | null | undefined): string {
  return pinnedVersion ? `${BUN_INSTALL} -s "bun-v${pinnedVersion}"` : BUN_INSTALL;
}

/**
 * Numeric semver compare (S2b): is `version` ≥ `minimum`? Numeric parts, not
 * lexicographic — 1.10.0 ≥ 1.4.0. Missing versions never pass.
 */
export function versionAtLeast(version: string | null | undefined, minimum: string | null | undefined): boolean {
  if (!version || !minimum) return false;
  const pa = String(version).split(".").map((p) => parseInt(p, 10) || 0);
  const pb = String(minimum).split(".").map((p) => parseInt(p, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if ((pa[i] ?? 0) < (pb[i] ?? 0)) return false;
  }
  return true;
}
export const UV_INSTALL = "curl -LsSf https://astral.sh/uv/install.sh | sh";
export const SERENA_INSTALL = "uv tool install -p 3.13 serena-agent";
export const PI_ENGRAM_INSTALL = "pi install npm:gentle-engram@latest";
export const BREW_ENGRAM_INSTALL = "brew install gentleman-programming/tap/engram";
export const ENGRAM_RELEASES = "https://github.com/Gentleman-Programming/engram/releases";
export const SERENA_PYTHON = "3.13";

/**
 * The machine-local Serena override this repo's checkouts need (S10, PE-014):
 * markdown is deliberately absent — marksman is a .NET binary that crashes on
 * machines without libicu, and one failing language server disables Serena's
 * whole manager, which is what made every fresh worktree unusable. yaml and
 * json never auto-detect, so they are listed explicitly. Created only when
 * missing — an existing override is the user's, never overwritten.
 */
export const SERENA_LOCAL_OVERRIDE = `# Machine-local Serena override — gitignored on every branch.
#
# Written by runner setup-env (issue #331, S10). Verified 2026-09-25 and
# reproduced 2026-10-28: markdown (marksman) crashes on this machine
# ("Couldn't find a valid ICU package" — libicu missing) and one failing entry
# disables the WHOLE language-server manager, so a server that cannot start
# must never stay listed. The committed .serena/project.yml is never rewritten.
language_servers:
  - typescript
  - bash
  - json
  - yaml
`;

/**
 * The override's value for this checkout (issue #611): one command, tokenised on
 * whitespace, naming the working tree's crate bin. `bun` when it is on the
 * machine, `node` otherwise — the documented fallback runtime, never a third
 * choice (owner: `skills/runner-contract/references/RUNNER.md`).
 */
export function vehicleCommand({ root = REPO_ROOT, bunPresent = false }: { root?: string; bunPresent?: boolean } = {}): string {
  return `${bunPresent ? "bun" : "node"} ${path.join(root, VEHICLE_TARGET)}`;
}

/**
 * The env fragment that arms a shell. The value shape is the runner contract's
 * (`export AGENTIC_WORKFLOW_RUNNER="<program> <abs bin>"`); this file only carries
 * it, so an authoring session sources one local file instead of re-typing a path.
 */
export function vehicleEnvFile(command: string): string {
  return `# Machine-local dogfooding vehicle — gitignored on every branch.
#
# Written by runner setup-env (issue #611). It points AGENTIC_WORKFLOW_RUNNER
# at this checkout's crate bin, so a session that sources it runs the working tree
# instead of the installed release (owner: skills/runner-contract/references/RUNNER.md).
# Source it before launching an agent session: . ${VEHICLE_FILE}
export AGENTIC_WORKFLOW_RUNNER='${command}'
`;
}

/**
 * The command a checkout's env fragment arms, or `null` when it carries none.
 * `text` is injectable so the suite never reads the real file.
 */
export function readVehicleCommand({ root = REPO_ROOT, text = undefined, fsMod = fs }: { root?: string; text?: string; fsMod?: typeof fs } = {}): string | null {
  let content: string | undefined = text;
  if (content === undefined) {
    try {
      content = fsMod.readFileSync(path.join(root, VEHICLE_FILE), "utf8");
    } catch {
      return null;
    }
  }
  if (typeof content !== "string") return null;
  const match = /^export AGENTIC_WORKFLOW_RUNNER=(.*)$/mu.exec(content);
  if (match === null) return null;
  const value = match[1].trim().replace(/^(['"])(.*)\1$/u, "$2").trim();
  return value === "" ? null : value;
}

/**
 * The bin a value names, resolved — the one fact that decides whether the file
 * still points at *this* checkout. The program token is not compared: a file
 * armed with `node` is a valid launcher, and re-writing it because bun appeared
 * would flap the checkout on a runtime change nobody asked for.
 */
export function vehicleTargetOf(command: string | null): string | null {
  const target = overrideTarget(overrideTokens(command));
  return target === null ? null : path.resolve(target);
}

/** Whether this checkout's env fragment points at this checkout's crate bin. */
export function vehicleFileArmed(state: EnvState): boolean {
  if (!state.vehicle) return false;
  return vehicleTargetOf(state.vehicle.fileCommand) === path.resolve(state.vehicle.root, VEHICLE_TARGET) && state.vehicle.binPresent === true;
}

/**
 * The early-write seam a caller may hand `executeVehicleWrite`: the production
 * default writes under the checkout root and then reads the path back. A test
 * injects its own primitives so the absent-target branch is reachable offline.
 */
export interface VehicleWriteSeam {
  mkdir?: (dir: string) => void;
  writeFile?: (file: string, content: string) => void;
  exists?: (file: string) => boolean;
}

/**
 * Write the dogfooding vehicle file and verify the target actually exists after
 * writing (fix #1002 S6, CLAIM-004): the recorded defect was a green ✓ over a
 * target that never converged, so a stale path reported success three passes
 * running. The write step's own contract is the bytes on disk — an absent
 * target after the write is a refusal naming the reason, never a ✓.
 */
export function executeVehicleWrite(
  step: { target?: string; content?: string },
  seam: VehicleWriteSeam = {},
): ProvisionOutcome {
  const target = step.target ?? VEHICLE_FILE;
  const full = path.join(REPO_ROOT, target);
  const mkdir = seam.mkdir ?? ((dir: string) => fs.mkdirSync(dir, { recursive: true }));
  const writeFile = seam.writeFile ?? ((file: string, content: string) => fs.writeFileSync(file, content));
  const exists = seam.exists ?? ((file: string) => fs.existsSync(file));
  try {
    mkdir(path.dirname(full));
    writeFile(full, step.content ?? "");
  } catch (error) {
    return { ok: false, message: (error as Error).message };
  }
  if (!exists(full)) {
    return { ok: false, message: `${target} did not exist after writing — the write did not converge (is the target a stale path or a read-only mount?)` };
  }
  return { ok: true, message: `${target} written — source it before launching a session: . ${target}` };
}
/**
 * The host seam `vehicleEvidence` reads through: the same primitives the rest of
 * this script uses (fs reads, the spawn probe, a bounded git read), shaped like
 * the doctor's `ops` so the evidence is produced by one module, not two.
 */
function vehicleOps({ root, home, env, bunPresent }: { root: string; home: string; env: Record<string, string | undefined>; bunPresent: boolean }): Record<string, unknown> {
  return {
    root,
    home,
    env,
    platform: process.platform,
    arch: process.arch,
    // Availability was already probed once above: a second `bun --version` here
    // would be the same question asked twice per pass.
    binaryPath: (name: string): string | null => (name === "bun" && bunPresent ? "bun" : name === "node" ? "node" : null),
    version: () => null,
    readText: (file: string): string | null => {
      try {
        return fs.readFileSync(file, "utf8");
      } catch {
        return null;
      }
    },
    exists: (file: string): boolean => {
      try {
        return fs.existsSync(file);
      } catch {
        return false;
      }
    },
    listDir: (dir: string): string[] => {
      try {
        return fs.readdirSync(dir);
      } catch {
        return [];
      }
    },
    git: (gitRoot: string, args: readonly string[]): { status: number; stdout: string } => {
      const result = spawnSync("git", ["-C", gitRoot, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 30_000 });
      return { status: result.status ?? 1, stdout: (result.stdout ?? "").trim() };
    },
  };
}

/**
 * Windows is documented as WSL-only (S7): refuse before any check or install,
 * naming the supported route.
 */
export function platformGuard(platform: string): { ok: boolean; message: string } {
  if (platform === "win32") {
    return {
      ok: false,
      message:
        "Windows is not a supported target for this repo's authoring toolchain — run the scripts inside WSL instead. See docs/workflow/SETUP.md (Windows-via-WSL note).",
    };
  }
  return { ok: true, message: "" };
}

/** The major version a `.node-version` pins, or null when unreadable. Kept for
 * the repo's CI workflows (setup-node reads the file directly); the setup
 * script itself no longer verifies node — it is the user's prerequisite (S11). */
export function parseNodeMajor(text: string | null | undefined): number | null {
  const match = /^v?(\d+)/u.exec(String(text ?? "").trim());
  return match ? Number(match[1]) : null;
}

/**
 * Yes/No answers for the bun opt-in question (S11). Only an explicit yes
 * installs — an empty answer, anything else, or EOF declines. Exported so the
 * suite pins the accepted vocabulary.
 */
export function parseYesNo(answer: string | null | undefined): boolean {
  return /^y(?:es)?$/iu.test(String(answer ?? "").trim());
}

/**
 * The message a non-interactive (or declined) run prints instead of asking to
 * install bun (S11): bun is optional, node stays the runtime fallback, and the
 * pinned installer command is named so opting in later is one paste.
 */
export function bunOptInNote({ bunPinned }: { bunPinned?: string | null } = {}): string {
  const installer = bunInstallCommand(bunPinned);
  return `bun is not installed — it is optional (node is the runtime fallback). To use it later: ${installer}, or re-run 'agentic-workflow setup-env' in a terminal to be asked.`;
}

/**
 * The engram release asset name for a tag, platform and arch — the layout the
 * project's GoReleaser ships (PE-002): `engram_<tag>_<os>_<arch>.tar.gz`.
 * Release assets carry Go's arch names, so every `process.arch` spelling of
 * this platform's architectures maps onto them: `x64` → `amd64` (the asset
 * never says `x64`), `arm64` → `arm64`. Anything else is refused rather than
 * silently downloaded as the wrong binary.
 */
export function engramAssetName(tag: string, platform: string, arch: string): string {
  const osName = platform === "darwin" ? "darwin" : platform === "linux" ? "linux" : null;
  if (!osName) throw new Error(`engram tarball is not available for platform ${platform}`);
  const archName = { x64: "amd64", amd64: "amd64", arm64: "arm64" }[String(arch)] ?? null;
  if (!archName) throw new Error(`engram tarball is not available for architecture ${arch}`);
  return `engram_${tag}_${osName}_${archName}.tar.gz`;
}

/**
 * PATH for the passes after an installer ran: the bun and uv installers write
 * into `~/.bun/bin` and `~/.local/bin` but only mutate the shell profile, so
 * the same process must prepend them itself to probe what it just installed.
 * Entries already present are never duplicated.
 */
export function augmentPath(home: string, currentPath: string | null | undefined): string {
  const additions = [path.join(home, ".bun", "bin"), path.join(home, ".local", "bin")];
  const existing = String(currentPath ?? "").split(":").filter(Boolean);
  const merged = [...additions.filter((dir) => !existing.includes(dir)), ...existing];
  return merged.join(":");
}

/** One spawned probe: stdout trimmed, or null when the CLI is absent or fails. */
function spawnProbe(bin: string, args: string[], { cwd = REPO_ROOT }: { cwd?: string } = {}): string | null {
  const result = spawnSync(bin, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 30_000 });
  if (result.error || result.status !== 0) return null;
  return (result.stdout ?? "").trim();
}

/** The first version-looking token in a probe output, or null. */
function versionToken(output: string | null | undefined): string | null {
  const match = /(\d+(?:\.\d+)+)/u.exec(output ?? "");
  return match ? match[1] : null;
}

/**
 * The installed gentle-engram pi-package version, read from pi's agent
 * directory (PE-007): `$PI_CODING_AGENT_DIR` or `~/.pi/agent`, then
 * `npm/node_modules/gentle-engram/package.json`. Injectable for the suite.
 */
export function readPiPackageVersion({ env = {}, home = "", fsMod = fs }: { env?: Record<string, string | undefined>; home?: string; fsMod?: typeof fs } = {}): string | null {
  const agentDir = env.PI_CODING_AGENT_DIR || path.join(home, ".pi", "agent");
  const manifest = path.join(agentDir, "npm", "node_modules", "gentle-engram", "package.json");
  try {
    return String(JSON.parse(fsMod.readFileSync(manifest, "utf8")).version ?? "") || null;
  } catch {
    return null;
  }
}

/**
 * Probe the machine into the decision state. Every input is injectable:
 * `probe` for the CLIs, `root`/`home`/`env` for the filesystem, `platform`
 * for the OS, `readPiPackageVersion` for the pi package manifest. A bare
 * machine probes cleanly into all-absent — it never throws.
 */
export function probeEnvironment({ root = REPO_ROOT, platform = process.platform, home = os.homedir(), env = process.env, probe = spawnProbe, readPiPackageVersion: readPiPkg = readPiPackageVersion }: { root?: string; platform?: string; home?: string; env?: Record<string, string | undefined>; probe?: (bin: string, args: string[]) => string | null; readPiPackageVersion?: typeof readPiPackageVersion } = {}): EnvState {
  const bunOut = probe("bun", ["--version"]);
  const uvOut = probe("uv", ["--version"]);
  const serenaOut = probe("serena", ["--version"]);
  const engramOut = probe("engram", ["--version"]);
  const piOut = probe("pi", ["--version"]);
  const brewOut = platform === "darwin" ? probe("brew", ["--version"]) : null;

  let projectYml: { present: boolean; bytes: number | null } = { present: false, bytes: null };
  try {
    const bytes = fs.statSync(path.join(root, ".serena", "project.yml")).size;
    projectYml = { present: bytes > 0, bytes };
  } catch {
    // absent stays absent
  }

  // Local, gitignored state a fresh worktree lacks (S9): the checks are
  // path-shaped so the same probe works in any checkout.
  const isDir = (p: string): boolean => {
    try {
      return fs.statSync(p).isDirectory();
    } catch {
      return false;
    }
  };
  const cachePresent = isDir(path.join(root, ".serena", "cache"));
  const schemaDistPresent = isDir(path.join(root, "packages", "agentic-workflow-schema", "dist"));
  const piCrateModulesPresent = isDir(path.join(root, "packages", "pi-agentic-workflow", "node_modules"));

  // Committed shared state is verified read-only (PE-012, owner decision
  // "Solo estado local"): parse errors are reported, the bytes never change.
  let serenaLocalOverridePresent = false;
  try {
    serenaLocalOverridePresent = fs.statSync(path.join(root, ".serena", "project.local.yml")).isFile();
  } catch {
    serenaLocalOverridePresent = false;
  }

  let engramConfigValid = false;
  try {
    const parsed = JSON.parse(fs.readFileSync(path.join(root, ".engram", "config.json"), "utf8"));
    engramConfigValid = typeof parsed?.project_name === "string" && parsed.project_name.length > 0;
  } catch {
    engramConfigValid = false;
  }

  let bunPinned: string | null = null;
  try {
    const text = String(fs.readFileSync(path.join(root, ".bun-version"), "utf8")).trim();
    bunPinned = text ? text.replace(/^v/u, "") : null;
  } catch {
    // no .bun-version → an accepted bun opt-in installs latest
  }

  const vehicle = vehicleEvidence(vehicleOps({ root, home, env, bunPresent: bunOut !== null }) as unknown as Parameters<typeof vehicleEvidence>[0]);
  const vehicleFileText = (() => {
    try {
      return fs.readFileSync(path.join(root, VEHICLE_FILE), "utf8");
    } catch {
      return null;
    }
  })();

  return {
    platform,
    home,
    bun: { present: bunOut !== null, version: versionToken(bunOut) },
    bunPinned,
    uv: { present: uvOut !== null, version: versionToken(uvOut) },
    serena: { present: serenaOut !== null, version: versionToken(serenaOut) },
    engram: { present: engramOut !== null, version: versionToken(engramOut) },
    pi: { present: piOut !== null, version: versionToken(piOut) },
    brew: { present: brewOut !== null },
    gentleEngram: { present: readPiPkg({ env, home, fsMod: fs }) !== null, version: readPiPkg({ env, home, fsMod: fs }) },
    projectYml,
    cachePresent,
    schemaDistPresent,
    piCrateModulesPresent,
    engramConfigValid,
    serenaLocalOverridePresent,
    vehicle: { ...vehicle, fileCommand: readVehicleCommand({ text: vehicleFileText ?? undefined }) } as VehicleState,
  };
}

/**
 * The check-mode verdict (AC2): every tool verified in place, nothing
 * installed, nothing written. `ok` is the exit-code mapping — a row without
 * `warn` must be ok for exit 0, and every row names the tool and what was
 * checked. Warning rows (bun optional — S11) never fail the verdict.
 */
export function verify(state: EnvState): VerifyResult {
  const results: CheckRow[] = [];

  // bun is opt-in (S11): the user brings their own JS runtime. Absent is a
  // warning, never a failure; present-but-behind the .bun-version pin stays a
  // failure (an old bun cannot parse the repo's lockfiles) and provision
  // repairs it (S2b).
  if (state.bun.present) {
    if (state.bunPinned !== null && !versionAtLeast(state.bun.version, state.bunPinned)) {
      results.push({ tool: "bun", ok: false, detail: `bun ${state.bun.version} is behind the minimum .bun-version pins (${state.bunPinned}) — run without --check to repair` });
    } else {
      results.push({ tool: "bun", ok: true, detail: `bun ${state.bun.version ?? "(version unreadable)"}${state.bunPinned !== null ? " (≥ .bun-version)" : ""}` });
    }
  } else {
    results.push({ tool: "bun", ok: true, warn: true, detail: "bun is not installed — optional (node is the runtime fallback); run without --check to be asked to install it" });
  }

  const tools: Array<[string, ToolProbe, string]> = [
    ["uv", state.uv, "uv"],
    ["serena", state.serena, "serena (serena-agent via uv tool)"],
    ["engram", state.engram, "engram"],
  ];
  for (const [tool, entry, label] of tools) {
    results.push(
      entry.present
        ? { tool, ok: true, detail: `${label} ${entry.version ?? "(version unreadable)"}` }
        : { tool, ok: false, detail: `${label} is not installed` },
    );
  }

  results.push(
    state.pi.present
      ? { tool: "pi", ok: true, detail: `pi ${state.pi.version ?? "(version unreadable)"}` }
      : { tool: "pi", ok: false, detail: "pi is not installed — required for the gentle-engram pi package (see docs/workflow/SETUP.md)" },
  );
  results.push(
    state.gentleEngram.present
      ? { tool: "gentle-engram", ok: true, detail: `npm:gentle-engram ${state.gentleEngram.version ?? "(version unreadable)"}` }
      : { tool: "gentle-engram", ok: false, detail: "npm:gentle-engram is not installed in the pi agent directory" },
  );

  results.push(
    state.projectYml.present
      ? { tool: "serena-project", ok: true, detail: `.serena/project.yml present (${state.projectYml.bytes} bytes)` }
      : { tool: "serena-project", ok: false, detail: "the committed .serena/project.yml is missing or empty" },
  );
  results.push(
    state.engramConfigValid
      ? { tool: "engram-config", ok: true, detail: ".engram/config.json is valid committed JSON with a project_name" }
      : { tool: "engram-config", ok: false, detail: "the committed .engram/config.json is missing, invalid JSON, or has no project_name — fix it in a commit; this script never rewrites it" },
  );
  results.push(
    state.serenaLocalOverridePresent
      ? { tool: "serena-local-override", ok: true, detail: ".serena/project.local.yml present (machine-local override)" }
      : { tool: "serena-local-override", ok: false, detail: ".serena/project.local.yml is missing — serena will try the committed markdown server and fail (PE-010); run without --check to create it" },
  );
  results.push(
    state.cachePresent
      ? { tool: "serena-cache", ok: true, detail: ".serena/cache present (local, gitignored)" }
      : { tool: "serena-cache", ok: false, detail: ".serena/cache is missing (local state a fresh worktree lacks) — run without --check to create it" },
  );
  results.push(
    state.schemaDistPresent
      ? { tool: "schema-dist", ok: true, detail: "packages/agentic-workflow-schema/dist built" }
      : state.bun.present
        ? { tool: "schema-dist", ok: false, detail: "packages/agentic-workflow-schema/dist is missing (gitignored build output the root suites require) — run without --check to build it" }
        : { tool: "schema-dist", ok: true, warn: true, detail: "packages/agentic-workflow-schema/dist is missing — building it needs bun, which is not installed (optional, S11); install bun and re-run to build it" },
  );
  results.push(
    state.piCrateModulesPresent
      ? { tool: "pi-crate-modules", ok: true, detail: "packages/pi-agentic-workflow/node_modules installed" }
      : state.bun.present
        ? { tool: "pi-crate-modules", ok: false, detail: "packages/pi-agentic-workflow/node_modules is missing — run without --check to install" }
        : { tool: "pi-crate-modules", ok: true, warn: true, detail: "packages/pi-agentic-workflow/node_modules is missing — installing it needs bun, which is not installed (optional, S11); install bun and re-run" },
  );

  // The vehicle row (issue #611, S1/AC1): two facts, never merged — what this
  // process exports, and what a shell sourcing the local file would export. The
  // decision is the doctor's own, so `--check` and `--doctor` cannot disagree.
  if (!state.pi.present) {
    results.push({
      tool: "dogfooding-vehicle",
      ok: true,
      warn: true,
      detail: "the pi CLI is absent — the vehicle is opt-in for contributors without pi; arm it by hand with the export line in docs/workflow/SETUP.md, or run this script on a machine with pi",
    });
  } else if (state.vehicle) {
    const exported = state.vehicle.source === "AGENTIC_WORKFLOW_RUNNER";
    const fileArmed = vehicleFileArmed(state);
    const verdict = evaluateVehicle(state.vehicle);
    if (verdict.status === "ok") {
      const observed = exported ? "source: AGENTIC_WORKFLOW_RUNNER" : `source: unarmed in this process — ${VEHICLE_FILE} arms a shell that sources it`;
      results.push({
        tool: "dogfooding-vehicle",
        ok: true,
        detail: `${state.vehicle.command} (${observed})${state.vehicle.behind ? ` — the installed package (${state.vehicle.installed?.version}) is behind ${state.vehicle.canary?.tag}` : ""}`,
      });
    } else if (!exported && fileArmed) {
      results.push({
        tool: "dogfooding-vehicle",
        ok: true,
        detail: `${VEHICLE_FILE} → ${state.vehicle.command} (source: AGENTIC_WORKFLOW_RUNNER when the shell sources it)${state.vehicle.behind ? ` — refresh after a merged unit: \`${state.vehicle.refresh[0]}\` then \`${state.vehicle.refresh[1]}\`` : ""}`,
      });
    } else {
      results.push({
        tool: "dogfooding-vehicle",
        ok: false,
        detail: [verdict.advisory, verdict.instruction ? `run: ${verdict.instruction}` : null].filter(Boolean).join(" — "),
      });
    }
  }

  return { ok: results.every((row) => row.warn === true || row.ok), results };
}

/**
 * The install plan (AC1): one step per missing tool, in dependency order, and
 * a `fail` step (never an install) for an unresolvable prerequisite. A fully
 * provisioned machine plans zero install steps — that is the idempotency
 * contract. Bun is opt-in (S11): when absent it is only planned when the user
 * answered yes (`bunOptIn`), never unasked — and the bun-built local steps are
 * only planned while bun is present or being installed. Every step's command
 * is the documented route; nothing here targets `.engram/` or `.serena/`
 * committed state or runs any `* init` subcommand (AC3).
 */
export function planSetup(state: EnvState, { bunOptIn = false }: { bunOptIn?: boolean } = {}): PlanSetupResult {
  const steps: PlanStep[] = [];
  let ok = true;

  // Bun is opt-in (S11): absence never plans a step and never fails. A bun
  // behind the pin is still repaired at the pin (S2b — an old bun cannot parse
  // the repo's lockfiles).
  if (!state.bun.present) {
    if (bunOptIn === true) {
      steps.push({
        tool: "bun",
        action: "install",
        command: bunInstallCommand(state.bunPinned),
        kind: "shell",
        reason: state.bunPinned
          ? `bun is not installed — installing the .bun-version minimum (${state.bunPinned}) (your opt-in)`
          : "bun is not installed — running the official installer (your opt-in)",
      });
    }
  } else if (state.bunPinned !== null && !versionAtLeast(state.bun.version, state.bunPinned)) {
    steps.push({
      tool: "bun",
      action: "install",
      command: bunInstallCommand(state.bunPinned),
      kind: "shell",
      reason: `bun ${state.bun.version} is behind the .bun-version minimum (${state.bunPinned}) — repairing at the pinned version`,
    });
  }

  const bunUsable = state.bun.present || bunOptIn === true;

  if (!state.uv.present) {
    steps.push({ tool: "uv", action: "install", command: UV_INSTALL, kind: "shell", reason: "uv is not installed — running the official installer" });
  }
  if (!state.serena.present) {
    steps.push({ tool: "serena", action: "install", command: SERENA_INSTALL, kind: "shell", reason: `serena-agent is not installed — installing via uv (python ${SERENA_PYTHON})` });
  }

  if (!state.engram.present) {
    if (state.platform === "darwin" && state.brew.present) {
      steps.push({ tool: "engram", action: "install", command: BREW_ENGRAM_INSTALL, kind: "shell", reason: "engram is not installed — installing the Homebrew tap" });
    } else {
      steps.push({
        tool: "engram",
        action: "install",
        kind: "engram-tarball",
        command: `curl -fsSL ${ENGRAM_RELEASES}/latest/download/<asset> | tar -xz -C ~/.local/bin`,
        reason: "engram is not installed — downloading the GitHub release tarball into ~/.local/bin",
      });
    }
  }

  // The pi CLI is an unresolvable prerequisite of the gentle-engram step — it is
  // never installed here. A machine without pi fails naming it even when the
  // package is already present: the package cannot be maintained (upgraded via
  // `pi install`), so reporting `done` would be a green lie (AC1/O2).
  if (!state.pi.present) {
    steps.push({ tool: "gentle-engram", action: "fail", reason: "the pi CLI is not installed — install pi first (see docs/workflow/SETUP.md); this script never installs pi" });
    ok = false;
  } else if (!state.gentleEngram.present) {
    steps.push({ tool: "gentle-engram", action: "install", command: PI_ENGRAM_INSTALL, kind: "shell", reason: "npm:gentle-engram is not installed in the pi agent directory — installing via pi" });
  }

  // --- Config phase (S8, PE-012 owner decision "Solo estado local"): local
  // gitignored state is rebuilt; committed state is only ever a fail row. ---
  if (!state.cachePresent) {
    steps.push({ tool: "serena-cache", action: "fix", kind: "mkdir", target: ".serena/cache", reason: ".serena/cache is missing (local state a fresh worktree lacks) — creating it" });
  }
  if (!state.serenaLocalOverridePresent) {
    steps.push({
      tool: "serena-local-override",
      action: "fix",
      kind: "write-local-override",
      target: ".serena/project.local.yml",
      content: SERENA_LOCAL_OVERRIDE,
      reason: ".serena/project.local.yml is missing — without it serena starts the committed markdown server (marksman) and dies (PE-010); writing the known-good override (markdown deliberately absent)",
    });
  }
  if (bunUsable && !state.schemaDistPresent) {
    steps.push({ tool: "schema-dist", action: "fix", kind: "shell", command: "cd packages/agentic-workflow-schema && bun install --frozen-lockfile && bun run build", reason: "packages/agentic-workflow-schema/dist is missing (gitignored build output the root suites require) — installing and building" });
  }
  if (bunUsable && !state.piCrateModulesPresent) {
    steps.push({ tool: "pi-crate-modules", action: "fix", kind: "shell", command: "cd packages/pi-agentic-workflow && bun install --frozen-lockfile", reason: "packages/pi-agentic-workflow/node_modules is missing — installing with a frozen lockfile" });
  }
  // The dogfooding vehicle (issue #611, S1): a merged-but-unreleased unit is
  // invisible to the installed release, so the authoring checkout arms the
  // override. Default-on where pi is installed (the authoring environment);
  // opt-in elsewhere, where the operator exports the same value by hand.
  if (state.pi.present && state.vehicle && !vehicleFileArmed(state)) {
    const command = state.vehicle.fileCommand === null ? state.vehicle.command : vehicleCommand({ root: state.vehicle.root, bunPresent: state.bun.present });
    steps.push({
      tool: "dogfooding-vehicle",
      action: "fix",
      kind: "write-vehicle",
      target: VEHICLE_FILE,
      content: vehicleEnvFile(command),
      reason:
        state.vehicle.fileCommand === null
          ? `the vehicle is not armed — writing ${VEHICLE_FILE} so this checkout's sessions run the working tree instead of the installed release`
          : `${VEHICLE_FILE} names another checkout (${state.vehicle.fileCommand}) — re-armed to this one (a path left over from another worktree points the runner at nothing)`,
    });
  }
  if (!state.engramConfigValid) {
    steps.push({ tool: "engram-config", action: "fail", reason: "the committed .engram/config.json is missing, invalid, or has no project_name — fix it in a commit; this script never rewrites committed shared state" });
    ok = false;
  }
  if (state.projectYml && state.projectYml.present === false) {
    steps.push({ tool: "serena-project", action: "fail", reason: "the committed .serena/project.yml is missing or empty — restore it from git; this script never rewrites committed shared state" });
    ok = false;
  }

  return { ok, steps };
}

/**
 * The engram tarball route (D1): resolve the latest release tag, download the
 * platform asset, extract the binary into `~/.local/bin`. Injectable `spawn`
 * keeps the suite offline; the download rides the same seam as the metadata
 * lookup, so there is no second transport to stub.
 */
export function installEngramTarball({ platform, arch, home, spawn = spawnSync, root = REPO_ROOT }: { platform: string; arch: string; home: string; spawn?: typeof spawnSync; root?: string } = {} as { platform: string; arch: string; home: string }): InstallResult {
  const binDir = path.join(home, ".local", "bin");
  const meta = spawn("curl", ["-fsSL", "https://api.github.com/repos/Gentleman-Programming/engram/releases/latest"], {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    timeout: 60_000,
  });
  if (meta.error || meta.status !== 0) {
    return { ok: false, message: `could not resolve the latest engram release (${(meta.stderr || meta.error?.message || "curl failed").trim().split("\n")[0]})` };
  }
  const tagMatch = /"tag_name":\s*"v?([^"]+)"/u.exec(meta.stdout ?? "");
  if (!tagMatch) return { ok: false, message: "the GitHub release payload carried no tag_name" };
  const url = `https://github.com/Gentleman-Programming/engram/releases/download/v${tagMatch[1]}/${engramAssetName(tagMatch[1], platform, arch)}`;
  fs.mkdirSync(binDir, { recursive: true });
  const download = spawn("bash", ["-c", `curl -fsSL ${JSON.stringify(url)} | tar -xz -C ${JSON.stringify(binDir)} engram`], {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    timeout: 300_000,
  });
  if (download.error || download.status !== 0) {
    return { ok: false, message: `engram tarball install failed: ${(download.stderr || download.error?.message || "extract failed").trim().split("\n")[0]}` };
  }
  return { ok: true, message: `engram ${tagMatch[1]} extracted into ${binDir} (asset ${engramAssetName(tagMatch[1], platform, arch)})` };
}

function runShell(command: string, { root = REPO_ROOT }: { root?: string } = {}): InstallResult {
  const result = spawnSync("bash", ["-c", command], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 600_000 });
  return { ok: !result.error && result.status === 0, message: ((result.stderr || result.stdout || result.error?.message || "").trim().split("\n")[0]) || command };
}

/**
 * The progressive verify→fix→next pipeline (S8, AC10), as one injectable seam:
 * each pass plans from the state, executes every fix **in order** (a failed
 * step stops the pipeline naming its tool — nothing after it runs), then asks
 * `verifyAfterPass` to re-probe so the next pass plans from what the fixes
 * actually left behind. `state` is only the first probe; after each pass
 * `advance` (default: keep the same state) supplies the re-probed one, so the
 * loop can be driven offline yet still converge like the real machine.
 * Bounded by `maxPasses` (default 3): a run that never converges ends exit 1
 * with VERDICT: FAIL instead of looping forever.
 */
export function runProvision({ state, execute, verifyAfterPass, advance = () => state, maxPasses = 3, bunOptIn = false }: { state: EnvState; execute: (step: PlanStep) => ProvisionOutcome; verifyAfterPass: (pass: number) => boolean; advance?: (pass: number, current: EnvState) => EnvState; maxPasses?: number; bunOptIn?: boolean }): ProvisionResult {
  const output: string[] = [];
  let current = state;
  let executed = 0;
  for (let pass = 1; pass <= maxPasses; pass++) {
    const plan = planSetup(current, { bunOptIn });
    const fails = plan.steps.filter((step) => step.action === "fail");
    if (fails.length > 0) {
      for (const step of fails) output.push(`✗ ${step.tool}: ${step.reason}`);
      output.push("Nothing was changed. Resolve the unresolvable prerequisites above and re-run.");
      return { code: 1, output: output.join("\n"), passes: pass, executed };
    }
    if (plan.steps.length === 0) {
      if (verifyAfterPass(pass)) {
        output.push(executed > 0 ? "SETUP — done. Verify with: `agentic-workflow setup-env --check`" : "SETUP — everything is already provisioned; nothing to do (idempotent re-run).");
        return { code: 0, output: output.join("\n"), passes: pass, executed };
      }
      output.push(`SETUP — pass ${pass}: nothing left to fix, but verification is still red.`);
      current = advance(pass, current);
      continue;
    }
    for (const step of plan.steps) {
      output.push(`→ ${step.tool}: ${step.reason}`);
      const outcome = execute(step);
      if (!outcome.ok) {
        output.push(`  ✗ ${step.tool}: ${outcome.message}`);
        output.push(`SETUP — stopped at ${step.tool}: each step must succeed before the next one runs; fix it and re-run (the run is idempotent).`);
        return { code: 1, output: output.join("\n"), passes: pass, executed };
      }
      executed++;
      output.push(`  ✓ ${outcome.message}`);
    }
    if (verifyAfterPass(pass)) {
      output.push("SETUP — done. Verify with: `agentic-workflow setup-env --check`");
      return { code: 0, output: output.join("\n"), passes: pass, executed };
    }
    current = advance(pass, current);
  }
  output.push("VERDICT: FAIL — the pipeline did not converge after " + maxPasses + " passes; run `agentic-workflow setup-env --check` for the remaining rows.");
  return { code: 1, output: output.join("\n"), passes: maxPasses, executed };
}

/** The fixed human report header/footer shared by both modes. */
function renderCheck(result: VerifyResult): string {
  const lines = ["SETUP-CHECK — authoring toolchain (issue #331)"];
  for (const row of result.results) {
    lines.push(`${row.warn === true ? "warn" : row.ok ? "ok  " : "MISS"} ${row.tool}: ${row.detail}`);
  }
  lines.push(result.ok ? "VERDICT: PASS" : "VERDICT: FAIL — run `agentic-workflow setup-env` to provision, or install the missing tools (docs/workflow/SETUP.md)");
  return lines.join("\n");
}

export async function main(argv: string[] = process.argv.slice(2), options: { root?: string } = {}): Promise<number> {
  setRoot(options.root);
  const check = argv.includes("--check");
  const doctor = argv.includes("--doctor");
  const json = argv.includes("--json");
  const unknown = argv.filter((arg) => !["--check", "--doctor", "--json"].includes(arg));
  if (unknown.length > 0) {
    process.stderr.write(`usage: agentic-workflow setup-env [--check | --doctor [--json]]\nunknown argument: ${unknown[0]}\n`);
    return 2;
  }
  if (check && doctor) {
    process.stderr.write("usage: agentic-workflow setup-env [--check | --doctor [--json]]\n--check and --doctor are different readings; pass one\n");
    return 2;
  }
  if (json && !doctor) {
    process.stderr.write("usage: agentic-workflow setup-env [--check | --doctor [--json]]\n--json only applies to --doctor\n");
    return 2;
  }

  // The doctor carrier (issue #537 S7): one checker, two carriers. The crate's
  // module is imported, never re-implemented, so this mode and `agentic-workflow
  // doctor` can never print different evidence for the same checkout.
  if (doctor) {
    const { renderDoctor, runDoctor } = await import("../doctor/doctor.ts");
    const envelope = await runDoctor({ root: REPO_ROOT });
    process.stdout.write(json ? `${JSON.stringify(envelope, null, 2)}\n` : `${renderDoctor(envelope)}\n`);
    return envelope.exitCode;
  }

  const guard = platformGuard(process.platform);
  if (!guard.ok) {
    process.stderr.write(`${guard.message}\n`);
    return 1;
  }

  const state = probeEnvironment();

  if (check) {
    const result = verify(state);
    process.stdout.write(renderCheck(result) + "\n");
    return result.ok ? 0 : 1;
  }

  // Bun is opt-in (S11): the user brings their own JS runtime (they need node
  // for pi anyway). Ask only in an interactive terminal — a piped or
  // non-TTY run (agent sessions, scripts) is never asked and never installs;
  // it prints how to opt in later. The decision sticks for every pass.
  let bunOptIn = false;
  if (!state.bun.present) {
    if (process.stdin.isTTY && process.stdout.isTTY) {
      const rl = createInterface({ input: process.stdin, output: process.stdout });
      const pin = state.bunPinned ? ` ${state.bunPinned}` : "";
      const answer = await rl.question(`bun is not installed. Install bun${pin}? It is this repo's preferred package manager (performance) [y/N] `);
      rl.close();
      bunOptIn = parseYesNo(answer);
      if (!bunOptIn) process.stdout.write(bunOptInNote(state) + "\n");
    } else {
      process.stdout.write(bunOptInNote(state) + "\n");
    }
  }

  // Progressive verify→fix→next (S8): every pass re-probes the machine, so a
  // pass that installs bun/uv finds them (and what they unlock) on the next
  // one. Bounded at 3 passes; a still-red run reports the remaining rows.
  const maxPasses = 3;
  for (let pass = 1; pass <= maxPasses; pass++) {
    const current = probeEnvironment();
    const plan = planSetup(current, { bunOptIn });
    if (!plan.ok) {
      process.stdout.write("SETUP — unresolvable prerequisites:\n");
      for (const step of plan.steps.filter((s) => s.action === "fail")) process.stdout.write(`  ✗ ${step.tool}: ${step.reason}\n`);
      process.stdout.write("Nothing was installed. Resolve the prerequisites above and re-run.\n");
      return 1;
    }
    if (plan.steps.length === 0) {
      const verdict = verify(current);
      if (verdict.ok) {
        process.stdout.write("SETUP — everything is already provisioned; nothing to do (idempotent re-run).\n");
        return 0;
      }
      continue;
    }
    process.stdout.write(`SETUP — pass ${pass}/${maxPasses}\n`);
    for (const step of plan.steps) {
      process.stdout.write(`→ ${step.tool}: ${step.reason}\n`);
      let outcome: ProvisionOutcome;
      if (step.kind === "mkdir") {
        try {
          fs.mkdirSync(path.join(REPO_ROOT, step.target as string), { recursive: true });
          outcome = { ok: true, message: `${step.target} created` };
        } catch (error) {
          outcome = { ok: false, message: (error as Error).message };
        }
      } else if (step.kind === "write-local-override") {
        try {
          if (fs.existsSync(path.join(REPO_ROOT, step.target as string))) {
            outcome = { ok: true, message: `${step.target} already exists — left untouched` };
          } else {
            fs.mkdirSync(path.dirname(path.join(REPO_ROOT, step.target as string)), { recursive: true });
            fs.writeFileSync(path.join(REPO_ROOT, step.target as string), step.content as string);
            outcome = { ok: true, message: `${step.target} written (markdown deliberately absent — PE-014)` };
          }
        } catch (error) {
          outcome = { ok: false, message: (error as Error).message };
        }
      } else if (step.kind === "write-vehicle") {
        outcome = executeVehicleWrite(step);
      } else if (step.kind === "engram-tarball") {
        outcome = installEngramTarball({ platform: process.platform, arch: process.arch, home: current.home });
      } else {
        outcome = runShell(step.command as string);
      }
      if (!outcome.ok) {
        process.stdout.write(`  ✗ ${step.tool}: ${outcome.message}\n`);
        process.stdout.write(`SETUP — stopped at ${step.tool}: each step must succeed before the next one runs; fix it and re-run (the run is idempotent).\n`);
        return 1;
      }
      process.stdout.write(`  ✓ ${outcome.message}\n`);
      if (step.tool === "bun" || step.tool === "uv") {
        // The installers only mutate the shell profile — this process must
        // prepend their bin dirs itself for the next pass's probes.
        process.env.PATH = augmentPath(current.home, process.env.PATH);
      }
    }
  }

  const verdict = verify(probeEnvironment());
  process.stdout.write(renderCheck(verdict) + "\n");
  if (verdict.ok) {
    process.stdout.write("SETUP — done.\n");
    return 0;
  }
  process.stdout.write("SETUP — the pipeline did not converge; resolve the rows above and re-run.\n");
  return 1;
}
