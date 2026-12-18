/**
 * checks.ts — the doctor's probes and evaluators (issue #537 S4).
 *
 * One entry per documented surface. Each entry owns only the *probe* (what to
 * read) — the declarative half (requirement, route, why, alternative) lives in
 * the crate README's `tool-inventory@1` block, so a documented fact has one home.
 *
 * `probe(ops, ctx)` returns evidence; `evaluate(evidence)` turns it into
 * `{ status, advisory, instruction, action }`. The evidence returned by the probe
 * is what the envelope prints, so every row answers "with what evidence" before
 * it answers "is it healthy". Nothing here writes, spawns an installer or
 * decides a session-level question: the evalutors are pure over the evidence.
 *
 * `ctx` carries the facts two rows share (the resolved `engram` binary and its
 * server's `/health` answer), computed once per run by `doctor.ts`.
 */

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { BASE_CONFIG_SECTIONS, configFileCandidates, effectiveSections } from "@gtrabanco/agentic-workflow-schema";

import { discoverConfigExtensions } from "../config/discovery.mjs";
import { divergenceForText } from "../config/materialize.mjs";
import { sectionFiles } from "../config/store.mjs";
import { RUNNER_CANDIDATES, renderInvocation } from "../runner/resolve.ts";
import { readShippedResource } from "../shipped-resource.mjs";
import { crateEntryRest } from "../crate-entry.mjs";
import { COMPANION_PAIRINGS, GH_PR_EDIT_FLOOR, NODE_ENGINE } from "./vocabulary.ts";
import { evaluateRelay, relayEvidence } from "./relay.ts";
import { evaluateVehicle, piAgentDir, vehicleEvidence } from "./vehicle.ts";
import { releaseLine, versionAtLeast } from "./probes.ts";
import type { HostOps } from "./probes.ts";
import type { DoctorContext, DoctorEvidence } from "./doctor.ts";
import type { DoctorVerdict, PlannedAction } from "./relay.ts";

/** One published check: the probe reads, the evaluator decides — never a write. */
export interface CheckProbe {
  id: string;
  needs?: readonly string[];
  probe: (ops: HostOps, ctx: DoctorContext) => DoctorEvidence;
  evaluate: (evidence: DoctorEvidence, ctx: DoctorContext) => DoctorVerdict;
}

/** One adapter config path the `agent-adapters` row reports on. */
interface AdapterDef {
  id: string;
  label: string;
  paths: string[];
}

/**
 * This crate's own version and the bun-first closed-set head rendered at it —
 * the one symbol `resolve.ts` owns, so the doctor's bootstrap instruction can
 * never drift from the pin the contract carries (issue #555: the launcher and
 * the pin live in one place, never spelled twice).
 */
const CRATE_VERSION = JSON.parse(readShippedResource("../../package.json", { moduleUrl: import.meta.url })).version;
const RG_BOOTSTRAP = renderInvocation(RUNNER_CANDIDATES[0]!, CRATE_VERSION, ["provision", "rg", "--yes"]);

const at = (ops: HostOps, ...parts: string[]): string => path.join(ops.root, ...parts);

/** The npm spec a project declared for `gentle-engram`, from Pi's own list shape. */
function companionPin(ops: HostOps, dir: string): string | null {
  for (const settingsPath of [path.join(dir, "settings.json"), at(ops, ".pi", "settings.json")]) {
    const text = ops.readText(settingsPath);
    if (!text) continue;
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      continue;
    }
    for (const entry of Array.isArray(parsed?.packages) ? parsed.packages : []) {
      const source = typeof entry === "string" ? entry : entry?.source;
      if (typeof source === "string" && source.includes("gentle-engram")) return source;
    }
  }
  return null;
}

/** The crate's own entry — the installer every checkout has, since the
 *  `scripts/` forwarders are retired (issue #858): git executes a file, and a
 *  driver is armed by a file, never by a subcommand of one. */
export const MERGE_INSTALLER_BIN = fileURLToPath(new URL("../../bin/agentic-workflow.mjs", import.meta.url));

/** The installers for the declared merge drivers: the crate's entry, one command
 *  per driver family it can arm. */
function mergeInstaller(ops: HostOps, drivers: string[]): PlannedAction | null {
  const groups: [string, string][] = [];
  if (drivers.some((driver) => driver.startsWith("agentic-shared-"))) groups.push(["shared-merge", "the shared-document drivers"]);
  if (drivers.includes("docs-generated")) groups.push(["docs-generated-merge", "the generated-projection driver"]);
  for (const [command, label] of groups) {
    if (ops.exists(MERGE_INSTALLER_BIN)) {
      return {
        id: "merge-drivers",
        program: ops.runtime ?? process.execPath,
        args: crateEntryRest([command, "--install"], { binPath: MERGE_INSTALLER_BIN }),
        cwd: ops.root,
        display: `runner ${command} --install`,
        label,
      };
    }
  }
  return null;
}

/** The adapter config files the scaffold knows about, in its own order. */
const ADAPTERS: readonly AdapterDef[] = Object.freeze([
  { id: "claude", label: "Claude Code", paths: [".mcp.json", ".claude/settings.json"] },
  { id: "cursor", label: "Cursor", paths: [".cursor/mcp.json"] },
  { id: "copilot", label: "GitHub Copilot", paths: [".vscode/mcp.json"] },
  { id: "opencode", label: "OpenCode", paths: ["opencode.json", "opencode.jsonc"] },
]);

/** Parse the `language_servers` list of a Serena project file (block or inline). */
export function languageServers(text: string | null | undefined): string[] {
  if (!text) return [];
  const lines = String(text).split("\n");
  const start = lines.findIndex((line) => /^language_servers:\s*/u.test(line));
  if (start === -1) return [];
  const inline = /^language_servers:\s*\[(.*)\]\s*$/u.exec(lines[start]!);
  if (inline) {
    return (inline[1] as string)
      .split(",")
      .map((entry) => entry.trim().replace(/^["']|["']$/gu, ""))
      .filter(Boolean);
  }
  const servers: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (/^\S/u.test(line)) break;
    const item = /^\s*-\s*(.+?)\s*$/u.exec(line);
    if (item) servers.push((item[1] as string).replace(/^["']|["']$/gu, ""));
  }
  return servers;
}

/**
 * The published checks, in the documented inventory's order. `probe` reads,
 * `evaluate` decides; neither writes.
 */
export const CHECK_PROBES: readonly CheckProbe[] = Object.freeze([
  {
    id: "node",
    probe: (ops) => ({ path: ops.binaryPath("node"), version: ops.nodeVersion ?? null, engine: NODE_ENGINE }),
    evaluate: (evidence) => {
      if (!evidence.version) {
        return { status: "missing", advisory: `no Node.js version could be read — the CLI needs ${NODE_ENGINE} (packages/agentic-workflow/package.json)`, instruction: null };
      }
      if (!versionAtLeast(evidence.version, NODE_ENGINE)) {
        return {
          status: "mismatch",
          advisory: `Node.js ${evidence.version} is below the ${NODE_ENGINE} floor packages/agentic-workflow/package.json declares — upgrade the runtime you run the CLI with`,
          instruction: null,
        };
      }
      return { status: "ok", advisory: null, instruction: null };
    },
  },
  {
    id: "bun",
    probe: (ops, ctx) => {
      const text = ops.readText(at(ops, ".bun-version"));
      return {
        path: ops.binaryPath("bun"),
        version: ctx.version("bun"),
        pin: text ? String(text).trim().replace(/^v/u, "") || null : null,
      };
    },
    evaluate: (evidence) => {
      if (!evidence.path) {
        const pin = evidence.pin ? `-s "bun-v${evidence.pin}"` : "";
        return {
          status: "missing",
          advisory: `bun is not installed — it is optional (node is the runtime fallback). Install it with: curl -fsSL https://bun.sh/install | bash ${pin}`.trim(),
          instruction: `curl -fsSL https://bun.sh/install | bash ${pin}`.trim(),
        };
      }
      if (evidence.pin && !versionAtLeast(evidence.version, evidence.pin)) {
        return {
          status: "mismatch",
          advisory: `bun ${evidence.version} is behind the committed .bun-version pin (${evidence.pin}) — an older bun cannot install this project's lockfile`,
          instruction: `curl -fsSL https://bun.sh/install | bash -s "bun-v${evidence.pin}"`,
        };
      }
      return { status: "ok", advisory: null, instruction: null };
    },
  },
  {
    id: "rg",
    probe: (ops, ctx) => ({ path: ops.binaryPath("rg"), version: ctx.version("rg") }),
    evaluate: (evidence) =>
      evidence.path
        ? { status: "ok", advisory: null, instruction: null }
        : {
            status: "missing",
            advisory: "rg is not on PATH — the workflow searches with rg first and falls back to grep, but a session that assumes rg is present is the gap this check closes",
            instruction: RG_BOOTSTRAP,
          },
  },
  {
    id: "git",
    probe: (ops, ctx) => ({
      path: ops.binaryPath("git"),
      version: ctx.version("git"),
      identity: {
        name: ops.git(ops.root, ["config", "--get", "user.name"]).stdout || null,
        email: ops.git(ops.root, ["config", "--get", "user.email"]).stdout || null,
      },
    }),
    evaluate: (evidence) => {
      if (!evidence.path) {
        return {
          status: "missing",
          advisory: "git is not installed — every unit commits, so nothing can land without it",
          instruction: null,
        };
      }
      const missing = [];
      if (!evidence.identity.name) missing.push("user.name");
      if (!evidence.identity.email) missing.push("user.email");
      if (missing.length === 0) return { status: "ok", advisory: null, instruction: null };
      const commands = missing.map((key) => `git config --global ${key} "<${key === "user.name" ? "your name" : "you@example.com"}>"`).join(" && ");
      return {
        status: "missing",
        advisory: `git has no commit identity (${missing.join(", ")} unset) — a commit would be refused`,
        instruction: commands,
      };
    },
  },
  {
    id: "gh",
    probe: (ops, ctx) => ({ path: ops.binaryPath("gh"), version: ctx.version("gh"), auth: ops.ghAuth() }),
    evaluate: (evidence) => {
      if (!evidence.path) {
        return {
          status: "missing",
          advisory: "gh is not installed — issues, pull requests and labels are read and written through it; the forge's web interface is the by-hand alternative",
          instruction: null,
        };
      }
      if (!evidence.auth?.authenticated) {
        return {
          status: "unreachable",
          advisory: `gh is installed but not authenticated${evidence.auth?.detail ? ` (${evidence.auth.detail})` : ""} — the forge half of the workflow cannot answer`,
          instruction: "gh auth login",
        };
      }
      if (evidence.version && !versionAtLeast(evidence.version, GH_PR_EDIT_FLOOR)) {
        return {
          status: "mismatch",
          advisory: `gh ${evidence.version} is below the ${GH_PR_EDIT_FLOOR} floor where \`gh pr edit\` stops dying on the Projects-classic deprecation (the GraphQL projectCards field) before applying any edit — edit pull requests through the REST PATCH (\`gh api repos/<owner>/<repo>/pulls/<n> -X PATCH\`) instead of retrying the failing form`,
          instruction: "upgrade gh (the official CLI release) to at least 2.73.0 — the version the pr-edit fix shipped in",
        };
      }
      return { status: "ok", advisory: null, instruction: null };
    },
  },
  {
    id: "serena",
    probe: (ops, ctx) => ({
      path: ops.binaryPath("serena"),
      version: ctx.version("serena"),
      project: { present: ops.exists(at(ops, ".serena", "project.yml")), languageServers: languageServers(ops.readText(at(ops, ".serena", "project.yml"))) },
      localOverride: { present: ops.exists(at(ops, ".serena", "project.local.yml")), path: ".serena/project.local.yml" },
    }),
    evaluate: (evidence) => {
      if (!evidence.path) {
        return {
          status: "missing",
          advisory: "serena is not installed — symbol-level reads and diagnostics degrade to plain text search",
          instruction: "uv tool install -p 3.13 serena-agent",
        };
      }
      if (!evidence.project.present) {
        return {
          status: "missing",
          advisory: ".serena/project.yml is missing — the project declares no language servers, so none starts (init-workspace writes the committed file)",
          instruction: null,
        };
      }
      if (evidence.project.languageServers.length === 0) {
        return {
          status: "missing",
          advisory: ".serena/project.yml lists no language_servers — the manager starts nothing for this project",
          instruction: null,
        };
      }
      return { status: "ok", advisory: null, instruction: null };
    },
  },
  {
    id: "engram-binary",
    probe: (ops, ctx) => ({
      path: ctx.engram.path,
      version: ctx.engram.version,
      source: String(ops.env?.ENGRAM_BIN ?? "").trim() !== "" ? "ENGRAM_BIN" : "PATH",
    }),
    evaluate: (evidence) =>
      evidence.path
        ? { status: "ok", advisory: null, instruction: null }
        : {
            status: "missing",
            advisory: "the engram core binary is not resolved — brew on macOS, the release tarball into ~/.local/bin elsewhere, or name an existing binary with ENGRAM_BIN",
            instruction: "brew install gentleman-programming/tap/engram",
          },
  },
  {
    id: "engram-server",
    needs: ["engram"],
    probe: (ops, ctx) => ({
      url: ctx.engram.url,
      reachable: ctx.engram.reachable,
      status: ctx.engram.status,
      served: ctx.engram.served,
      pair: ctx.engram.served && ctx.engram.version ? { binary: ctx.engram.version, served: ctx.engram.served } : null,
    }),
    evaluate: (evidence) => {
      if (!evidence.reachable) {
        return {
          status: "unreachable",
          advisory: `no Engram server answers at ${evidence.url} — start it with \`engram run -d\`, or point ENGRAM_URL at the server you manage`,
          instruction: "engram run -d",
        };
      }
      if (evidence.pair && evidence.pair.binary !== evidence.pair.served) {
        return {
          status: "mismatch",
          advisory: `the server answers ${evidence.pair.served} while the resolved binary is ${evidence.pair.binary} — a server started from an older binary keeps serving after an upgrade (the 2026-11-13 incident): stop it, then run \`engram run -d\``,
          instruction: "engram run -d",
        };
      }
      return { status: "ok", advisory: null, instruction: null };
    },
  },
  {
    id: "gentle-engram",
    needs: ["engram"],
    probe: (ops, ctx) => {
      const dir = piAgentDir(ops);
      const manifest = ops.readText(path.join(dir, "npm", "node_modules", "gentle-engram", "package.json"));
      let installed = null;
      try {
        installed = JSON.parse(manifest ?? "null")?.version ?? null;
      } catch {
        installed = null;
      }
      const pair = COMPANION_PAIRINGS[0] ?? null;
      const coreVersion = ctx.engram.served ?? ctx.engram.version;
      return {
        pi: ops.binaryPath("pi"),
        settingsDir: dir,
        pin: companionPin(ops, dir),
        installed,
        pair: pair && installed && coreVersion
          ? { companionLine: releaseLine(installed), coreLine: releaseLine(coreVersion) }
          : null,
        declaredPair: pair ? { companionLine: pair.companionLine, coreLine: pair.coreLine } : null,
      };
    },
    evaluate: (evidence) => {
      if (!evidence.pi) {
        return { status: "not-applicable", advisory: null, instruction: null };
      }
      if (!evidence.pin) {
        return {
          status: "missing",
          advisory: "the gentle-engram companion is not declared in Pi's settings.json packages — the memory tools have no path to Engram",
          instruction: "pi install npm:gentle-engram@latest",
        };
      }
      if (
        evidence.pair &&
        evidence.declaredPair &&
        (evidence.pair.companionLine !== evidence.declaredPair.companionLine || evidence.pair.coreLine !== evidence.declaredPair.coreLine)
      ) {
        return {
          status: "mismatch",
          advisory: `companion ${evidence.pair.companionLine}.x with core ${evidence.pair.coreLine}.x is outside the curated pairing (${evidence.declaredPair.companionLine}.x ↔ ${evidence.declaredPair.coreLine}.x) — a maintainer decision, not an operator command`,
          instruction: null,
        };
      }
      return { status: "ok", advisory: null, instruction: null };
    },
  },
  {
    id: "pi",
    probe: (ops, ctx) => ({ path: ops.binaryPath("pi"), version: ctx.version("pi"), agentDir: piAgentDir(ops) }),
    evaluate: (evidence) =>
      evidence.path
        ? { status: "ok", advisory: null, instruction: null }
        : {
            status: "missing",
            advisory: "the pi host is not installed — the workflow's skills and commands run inside it; another supported adapter is the alternative",
            instruction: null,
          },
  },
  {
    // Issue #705: can this session chain Relay legs? The generic half only — the
    // marker, the daemon endpoint and the installed package — because the bridge
    // is a host event no separate process can observe (the evidence names it).
    id: "relay",
    probe: (ops) => relayEvidence(ops),
    evaluate: (evidence) => evaluateRelay(evidence as unknown as Parameters<typeof evaluateRelay>[0]),
  },
  {
    id: "dogfooding-vehicle",
    // Issue #611: the authoring checkout's own vehicle. The evidence answers "does
    // this session run the working tree, and if not how far behind is the release
    // it runs instead" — a setup state, never a code defect.
    probe: (ops) => ({ vehicle: vehicleEvidence(ops) }),
    evaluate: (evidence) => evaluateVehicle(evidence.vehicle),
  },
  {
    id: "agent-adapters",
    probe: (ops) => ({
      adapters: ADAPTERS.map((adapter: AdapterDef) => {
        const found = adapter.paths.find((relative) => ops.exists(at(ops, relative)));
        return { id: adapter.id, label: adapter.label, present: Boolean(found), config: found ?? null };
      }),
    }),
    evaluate: (evidence) => {
      const present = evidence.adapters.filter((adapter: { present: boolean }) => adapter.present);
      if (present.length === 0) return { status: "not-applicable", advisory: null, instruction: null };
      return { status: "ok", advisory: null, instruction: null };
    },
  },
  {
    id: "git-hooks",
    probe: (ops) => {
      const answer = ops.git(ops.root, ["rev-parse", "--git-path", "hooks"]).stdout;
      const resolved = answer ? path.resolve(ops.root, answer) : at(ops, ".git", "hooks");
      return {
        hooksPath: resolved,
        entries: ops.listDir(resolved),
        installer: { present: ops.exists(at(ops, "scripts", "local-gate.mjs")), path: at(ops, "scripts", "local-gate.mjs") },
      };
    },
    evaluate: (evidence, ctx) => {
      if (!evidence.installer.present) return { status: "not-applicable", advisory: null, instruction: null };
      if (evidence.entries.includes("pre-push")) return { status: "ok", advisory: null, instruction: null };
      return {
        status: "unarmed",
        advisory: `the project ships the local gate but ${evidence.hooksPath} carries no pre-push hook — the offline subset never runs before a push`,
        instruction: "scripts/local-gate.mjs --install-hook",
        action: {
          id: "git-hooks",
          program: ctx.ops.runtime ?? process.execPath,
          args: [evidence.installer.path, "--install-hook"],
          cwd: ctx.ops.root,
          display: "scripts/local-gate.mjs --install-hook",
          label: "the pre-push hook",
        },
      };
    },
  },
  {
    id: "merge-drivers",
    probe: (ops) => {
      const attributes = ops.readText(at(ops, ".gitattributes")) ?? "";
      const drivers = [...new Set([...attributes.matchAll(/merge\s*=\s*([A-Za-z0-9._-]+)/gu)].map((match) => match[1] as string))];
      const armed: Record<string, string | null> = {};
      for (const driver of drivers) {
        const answer = ops.git(ops.root, ["config", "--local", "--get", `merge.${driver}.driver`]);
        armed[driver] = answer.status === 0 && answer.stdout !== "" ? answer.stdout : null;
      }
      return { drivers, armed, unarmed: drivers.filter((driver: string) => !armed[driver]) };
    },
    evaluate: (evidence, ctx) => {
      if (evidence.drivers.length === 0) return { status: "not-applicable", advisory: null, instruction: null };
      if (evidence.unarmed.length === 0) return { status: "ok", advisory: null, instruction: null };
      const installer = mergeInstaller(ctx.ops, evidence.unarmed);
      return {
        status: "unarmed",
        advisory: `.gitattributes declares ${evidence.unarmed.join(", ")} but no merge.<driver>.driver is armed — an un-armed driver silently falls back to a textual merge`,
        instruction: installer ? null : evidence.unarmed.map((driver: string) => `git config --local merge.${driver}.driver "<command>"`).join(" && "),
        action: installer,
      };
    },
  },
  {
    id: "skills-cli",
    probe: (ops) => ({
      authoring: ops.exists(at(ops, "skills.sh.json")),
      skills: ops.listDir(at(ops, "skills")).length,
    }),
    evaluate: (evidence) =>
      evidence.authoring
        ? { status: "ok", advisory: null, instruction: null }
        : { status: "not-applicable", advisory: null, instruction: null },
  },
  {
    // Issue #600: the schema moves and a file does not, so an operator keeps an
    // invisible option and a removed key. The probe is `config default`'s own
    // plan, read over the host seam, so the two can never disagree about what a
    // materialization would change.
    id: "config-files",
    probe: (ops) => {
      const discovered = discoverConfigExtensions({ projectDir: ops.root } as unknown as Parameters<typeof discoverConfigExtensions>[0]);
      const selected = effectiveSections(BASE_CONFIG_SECTIONS, discovered.extensions.map((entry: { descriptor: never }) => entry.descriptor));
      const files = sectionFiles(selected.sections).map((stem: string) => {
        // The stem resolves over the doctor's own seam (#740 S2): the first
        // candidate that exists wins silently, and an absent pair is reported at
        // the name a write would create.
        const candidates = configFileCandidates(stem);
        const name = candidates.find((candidate) => ops.exists(at(ops, ".pi", candidate))) ?? candidates[candidates.length - 1];
        const path = at(ops, ".pi", name);
        // `exists` is asked first: a file that is there and cannot be read is not
        // "no config here" (issue #915 S2), and the loader refuses on the same
        // distinction. Only an absent file degrades to `not-applicable`.
        const exists = ops.exists(path);
        const text = exists ? ops.readText(path) : null;
        const fileSections = selected.sections.filter((section) => section.file === stem);
        if (!exists) return { file: name, path, exists: false, missing: [], removed: [], converged: true };
        if (text === null) {
          return { file: name, path, exists: true, error: "the file exists but could not be read", missing: [], removed: [], converged: false };
        }
        return { file: name, path, ...divergenceForText(fileSections, text) };
      });
      return { files, extensions: discovered.extensions.length };
    },
    evaluate: (evidence) => {
      const existing = evidence.files.filter((file: { exists: boolean }) => file.exists);
      if (existing.length === 0) return { status: "not-applicable", advisory: null, instruction: null };
      const broken = existing.filter((file: { error?: string }) => file.error !== undefined);
      const diverged = existing.filter((file: { error?: string; converged: boolean }) => file.error === undefined && !file.converged);
      if (broken.length === 0 && diverged.length === 0) return { status: "ok", advisory: null, instruction: null };
      const parts: string[] = [];
      if (diverged.length > 0) {
        const missing = diverged.reduce((total: number, file: { missing: unknown[] }) => total + file.missing.length, 0);
        const removed = diverged.reduce((total: number, file: { removed: unknown[] }) => total + file.removed.length, 0);
        parts.push(`${diverged.map((file: { file: string }) => file.file).join(", ")}: ${missing} new options available, ${removed} removed keys — run config default`);
      }
      for (const file of broken) parts.push(`${(file as { file: string }).file} cannot be used (${(file as { error?: string }).error}) — fix it by hand; config default refuses to rewrite it`);
      return {
        status: "mismatch",
        advisory: parts.join("; "),
        instruction: broken.length === 0 ? "agentic-workflow config default" : null,
      };
    },
  },
]);
