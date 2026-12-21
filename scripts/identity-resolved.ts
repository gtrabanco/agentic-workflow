#!/usr/bin/env node
/**
 * identity-resolved.ts — Layer 3: verify, in the suite, that a commit made in
 * this checkout would carry the identity the project approved (issue #763 S4).
 *
 * The profile (`gitIdentity.approved`) was consulted at commit time by the
 * opt-in pre-commit hook and at push time by the range check — both after the
 * offending commit already exists. This gate answers the same question inside
 * the suite, before anything is published, so a misconfigured identity surfaces
 * where it is cheapest to repair.
 *
 * Resolution follows the repair text the guard already prints (issue #763 R4):
 * `git config --show-origin --get-all user.name` / `user.email` are the primary
 * answer — one `<origin>\t<value>` line per scope, lowest precedence first — and
 * `git var GIT_AUTHOR_IDENT` / `GIT_COMMITTER_IDENT` is the fallback, because it
 * is what git actually resolves for a commit. The two must agree; when they do
 * not, the disagreement is the finding, not the winner.
 *
 * Read-only by construction: it spawns `git config` and `git var`, reads the
 * config, and prints. It never writes, never repairs, never rewrites — the
 * repair lines it prints are the operator's to run.
 *
 * stdout: `IDENTITY RESOLVED — ok: <name> <email> (<origin>)`, `… — skipped:
 * <reason>` when the project declares no approved profile, or `… — failed: …`
 * with one offender line and the repair block.
 * exit: 0 ok or skipped; 1 the resolved identity is not the approved one;
 *       2 a usage or configuration error (an unparseable profile is never read
 *       as "no profile").
 *
 * Usage
 *   bun scripts/identity-resolved.ts [--root <dir>] [--help]
 */

import path from "node:path";
import process from "node:process";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  COMMIT_ENFORCING,
  ENFORCE_VALUES,
  REPAIR_LINES,
  describeApproved,
  identityMatches,
  parseIdent,
  resolveIdentityProfile,
} from "../packages/agentic-workflow/src/guard/git-identity.ts";

/** The two facts a commit carries, and the `git var` variable each resolves from. */
const ROLES = Object.freeze([
  { role: "author", variable: "GIT_AUTHOR_IDENT", key: "user.name", emailKey: "user.email" },
  { role: "committer", variable: "GIT_COMMITTER_IDENT", key: "user.name", emailKey: "user.email" },
]);

function query(root: string, args: string[]): string | null {
  // The suite runner injects its own throwaway identity through `GIT_CONFIG_COUNT`
  // / `GIT_CONFIG_KEY_n` / `GIT_CONFIG_VALUE_n` so a fixture commits without
  // touching the operator's configuration. That injection is the runner's, never
  // the project's, so this gate clears it and judges the configuration a real
  // commit in this checkout would resolve (issue #763 S4).
  const env: NodeJS.ProcessEnv = { ...process.env };
  const count = Number(env.GIT_CONFIG_COUNT ?? 0);
  for (let index = 0; index < count; index += 1) {
    delete env[`GIT_CONFIG_KEY_${index}`];
    delete env[`GIT_CONFIG_VALUE_${index}`];
  }
  delete env.GIT_CONFIG_COUNT;
  const result = spawnSync("git", ["-C", root, ...args], { encoding: "utf8", env });
  if (result.status !== 0) return null;
  return (result.stdout ?? "").replace(/\r?\n$/u, "");
}

/**
 * The effective identity one key resolves to, read from `--show-origin --get-all`:
 * git prints one `<origin>\t<value>` line per scope in increasing precedence, so
 * the last non-empty line is what a commit would use — and its origin is the file
 * to repair when it is wrong. `null` means git could not answer.
 */
export function effectiveSetting(root: string, key: string): { value: string; origin: string } | null {
  const listing = query(root, ["config", "--show-origin", "--get-all", key]);
  if (listing === null) return null;
  const lines = listing.split("\n").filter((line: string) => line.trim() !== "");
  if (lines.length === 0) return { value: "", origin: "none" };
  const last = lines[lines.length - 1];
  const tab = last.indexOf("\t");
  if (tab === -1) return { value: last.trim(), origin: "unknown" };
  return { value: last.slice(tab + 1).trim(), origin: last.slice(0, tab) };
}

/** The identity git resolves for one role via `git var`, or null when it refuses. */
export function varIdentity(root: string, variable: string): { name: string; email: string } | null {
  const line = query(root, ["var", variable]);
  if (line === null) return null;
  return parseIdent(line);
}

function renderSkipped(reason: string): string {
  return `IDENTITY RESOLVED — skipped: ${reason}\n`;
}

function usage(message: string): number {
  process.stderr.write(`identity-resolved: ${message}\n`);
  process.stderr.write("usage: bun scripts/identity-resolved.ts [--root <dir>] [--help]  (node fallback, same argv)\n");
  return 2;
}

export function main(argv: string[]): number {
  let root = process.cwd();
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help") {
      process.stdout.write("usage: bun scripts/identity-resolved.ts [--root <dir>]\n\n  Verifies that the identity a commit would carry here is the project's approved profile.\n");
      return 0;
    }
    if (arg === "--root") {
      const value = argv[index + 1];
      if (value === undefined || value === "") return usage("--root needs a value");
      root = path.resolve(value);
      index += 1;
      continue;
    }
    return usage(`unknown argument ${arg}`);
  }

  let profile;
  try {
    profile = resolveIdentityProfile({ root });
  } catch (error) {
    process.stderr.write(`IDENTITY RESOLVED — config error: ${(error as Error).message}\n`);
    return 2;
  }
  if (!(ENFORCE_VALUES as readonly string[]).includes(profile.enforce)) {
    process.stderr.write(`IDENTITY RESOLVED — config error: gitIdentity.enforce "${profile.enforce}" is not one of ${[...ENFORCE_VALUES].join(", ")}\n`);
    return 2;
  }
  // A project that asked for enforcement and declared no profile is broken and
  // must say so; a project that never configured identity is inert.
  if (!profile.named) {
    if (profile.enforceDeclared && profile.enforce !== "off") {
      process.stderr.write(
        `IDENTITY RESOLVED — config error: gitIdentity.enforce is "${profile.enforce}" but gitIdentity.approved declares no name or email\n`,
      );
      return 2;
    }
    process.stdout.write(renderSkipped("no approved identity profile"));
    return 0;
  }
  if (!(COMMIT_ENFORCING as readonly string[]).includes(profile.enforce)) {
    process.stdout.write(renderSkipped(`gitIdentity.enforce is "${profile.enforce}" (this gate judges the commit half only)`));
    return 0;
  }

  const approved = profile.approved;
  const where = profile.sources.profile === "project" ? profile.sources.project : profile.sources.global;

  // The primary answer: what `git config --show-origin --get-all` resolves to,
  // plus where that value lives so a refusal can name the file to repair.
  const name = effectiveSetting(root, "user.name");
  const email = effectiveSetting(root, "user.email");
  if (name === null || email === null) {
    process.stdout.write(`IDENTITY RESOLVED — failed: git could not resolve the configured identity (user.name / user.email)\n`);
    process.stdout.write(`approved: ${describeApproved(approved)} (${where})\n`);
    return 1;
  }
  const configured = { name: name.value, email: email.value };

  const offenders: Array<{ source: string; actual: { name: string; email: string } }> = [];
  if (!identityMatches(configured, approved)) offenders.push({ source: "git config", actual: configured });

  // The fallback S4 names: what git actually resolves for a commit must agree.
  for (const { role, variable } of ROLES) {
    const resolved = varIdentity(root, variable);
    if (resolved === null) {
      offenders.push({ source: `git var ${variable}`, actual: { name: "", email: "" } });
      continue;
    }
    if (!identityMatches(resolved, approved)) offenders.push({ source: `git var ${variable} (${role})`, actual: resolved });
  }

  if (offenders.length === 0) {
    const origin = name.origin === email.origin ? name.origin : `${name.origin}, ${email.origin}`;
    process.stdout.write(`IDENTITY RESOLVED — ok: ${configured.name} <${configured.email}> (${origin})\n`);
    return 0;
  }

  const lines = [`IDENTITY RESOLVED — failed: the resolved identity is not the approved profile`];
  for (const { source, actual } of offenders) {
    lines.push(`  ${source}: ${actual.name} <${actual.email}> — expected ${describeApproved(approved)}`);
  }
  lines.push(`  approved profile: ${describeApproved(approved)} (${where})`);
  for (const line of REPAIR_LINES) lines.push(line);
  process.stdout.write(`${lines.join("\n")}\n`);
  return 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)));
}
