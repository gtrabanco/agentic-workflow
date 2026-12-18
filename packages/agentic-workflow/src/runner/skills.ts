#!/usr/bin/env node
/**
 * skills.ts — the discovery route's command surface (issue #591).
 *
 * Three verbs, one contract each:
 *
 *   discover   read a candidates manifest, screen every candidate's tree with the
 *              nine `skill-lint` checks plus provenance, print the
 *              `skill-discovery@1` block with a row per candidate and its consent
 *              record. Read-only and offline: no fetch, no installer, no write.
 *   register   append one `review-extras@1` row to the guide's "Optional review
 *              extras" note (creating the note when absent) for a skill the owner
 *              just consented to install. The one writer here.
 *   inventory  read the note back with a decay state per row — `ok`, `unpinned`,
 *              `stale`, `incomplete` — so a later `product-audit` reports decay
 *              instead of missing it. Read-only.
 *
 * The route asks the questions and the owner answers; this command never installs
 * anything and never decides a candidate is good. `lint-clean` is not `good` —
 * the screen answers only "is this safe to offer".
 *
 * Usage
 *   agentic-workflow skills discover --candidates <path|-> [--consent <path|->] [--root <dir>] [--json]
 *   agentic-workflow skills register --guide <path> --name <n> --source <s> --pin <p> [--installed <YYYY-MM-DD>] --axis <a> [--json]
 *   agentic-workflow skills inventory --guide <path> [--as-of <YYYY-MM-DD>] [--max-age-days <n>] [--json]
 *
 * Exit: 0 the run's verdict passed · 1 a consented candidate was blocked
 * (discover) or a row is decaying (inventory) · 2 usage or refusal, with
 * `SKILLS REFUSAL — <reason>` on stderr before any byte moves.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

import { HELP_REGISTRY, helpPointer } from "./help.ts";

import {
  SkillDiscoveryRefusal,
  buildDiscoveryReport,
  parseConsent,
  renderDiscovery,
} from "../skills/discovery.mjs";
import {
  DEFAULT_MAX_AGE_DAYS,
  SkillExtrasRefusal,
  inventoryExtras,
  registerReviewExtra,
  renderInventory,
} from "../skills/register.mjs";

const USAGE = "usage: agentic-workflow skills <discover|register|inventory> [flags]";

/** The flags each verb accepts (besides `--json`, which all three take). */
const VERB_FLAGS: Readonly<Record<string, readonly string[]>> = Object.freeze({
  discover: Object.freeze(["candidates", "consent", "root"]),
  register: Object.freeze(["guide", "name", "source", "pin", "installed", "axis"]),
  inventory: Object.freeze(["guide", "as-of", "max-age-days"]),
});

/** Today in UTC — the CLI supplies the date, the library never reads a clock. */
const todayUtc = (): string => new Date().toISOString().slice(0, 10);

class UsageError extends Error {}

/** `--flag <value>` pairs plus the `--json` switch; an unknown flag is a usage error. */
function parseFlags(args: string[], allowed: readonly string[]): Record<string, string | boolean | undefined> {
  const flags: Record<string, string | boolean | undefined> = {};
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--json") {
      flags.json = true;
      continue;
    }
    if (!arg.startsWith("--")) throw new UsageError(`unexpected argument "${arg}"`);
    const name = arg.slice(2);
    if (!allowed.includes(name) && name !== "json") throw new UsageError(`unknown argument "${arg}" for this verb`);
    const value = args[index + 1];
    if (value === undefined || value.startsWith("--")) throw new UsageError(`--${name} needs a value`);
    flags[name] = value;
    index += 1;
  }
  return flags;
}

/** The named file's text, or stdin for `-`; an unreadable input is a refusal. */
function readInput(target: string, label: string): string {
  try {
    if (target === "-") return readFileSync(0, "utf8");
    return readFileSync(resolve(target), "utf8");
  } catch {
    throw new SkillDiscoveryRefusal(`the ${label} file ${target} could not be read`);
  }
}

/** The input's parsed JSON; a malformed document is a refusal, never a stack trace. */
function parseInput(text: string, label: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new SkillDiscoveryRefusal(`the ${label} file is not valid JSON`);
  }
}

function discover(args: string[]): number {
  const flags = parseFlags(args, VERB_FLAGS.discover);
  if (flags.candidates === undefined) throw new SkillDiscoveryRefusal("discover needs --candidates <path|->");
  const payload = parseInput(readInput(String(flags.candidates), "candidates"), "candidates");
  const consent = flags.consent === undefined ? {} : parseConsent(parseInput(readInput(String(flags.consent), "consent"), "consent"));
  const root = resolve(typeof flags.root === "string" ? flags.root : process.cwd());
  const report = buildDiscoveryReport({ payload, consent, root } as Parameters<typeof buildDiscoveryReport>[0]);
  if (flags.json) process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  else process.stdout.write(renderDiscovery(report));
  return report.exitCode;
}

function register(args: string[]): number {
  const flags = parseFlags(args, VERB_FLAGS.register);
  if (flags.guide === undefined) throw new SkillExtrasRefusal("register needs --guide <path>");
  const guidePath = resolve(String(flags.guide));
  let guideText: string;
  try {
    guideText = readFileSync(guidePath, "utf8");
  } catch {
    throw new SkillExtrasRefusal(`the guide ${String(flags.guide)} does not exist`);
  }
  const { text, changed } = registerReviewExtra({
    guideText,
    name: flags.name,
    source: flags.source,
    pin: flags.pin,
    installed: flags.installed ?? todayUtc(),
    axis: flags.axis,
  } as Parameters<typeof registerReviewExtra>[0]);
  writeFileSync(guidePath, text, "utf8");
  if (flags.json) {
    process.stdout.write(`${JSON.stringify({ ok: true, operation: "register", guide: flags.guide, changed, name: flags.name }, null, 2)}\n`);
    return 0;
  }
  process.stdout.write(`SKILLS register — 1 row(s) · ${String(flags.name)}\n`);
  process.stdout.write(`guide ${String(flags.guide)} · changed ${changed}\n`);
  return 0;
}

function inventory(args: string[]): number {
  const flags = parseFlags(args, VERB_FLAGS.inventory);
  if (flags.guide === undefined) throw new SkillExtrasRefusal("inventory needs --guide <path>");
  const asOf = typeof flags["as-of"] === "string" ? flags["as-of"] : todayUtc();
  const maxAgeDays = flags["max-age-days"] === undefined ? DEFAULT_MAX_AGE_DAYS : Number(flags["max-age-days"]);
  let guideText: string;
  try {
    guideText = readFileSync(resolve(String(flags.guide)), "utf8");
  } catch {
    throw new SkillExtrasRefusal(`the guide ${String(flags.guide)} does not exist`);
  }
  const report = inventoryExtras({ guideText, asOf, maxAgeDays });
  if (flags.json) {
    process.stdout.write(`${JSON.stringify({ ...report, guide: flags.guide, asOf, maxAgeDays }, null, 2)}\n`);
  } else {
    process.stdout.write(renderInventory(report, { asOf, maxAgeDays }));
  }
  return report.verdict === "pass" ? 0 : 1;
}

/**
 * The command body. Split from module scope so the bin can import this module
 * without it running: the body reads files, may write one, and sets an exit code.
 * @param {string[]} argv arguments after `skills`
 * @returns {number}
 */
export function run(argv: string[]): number {
  const [verb, ...rest] = argv;
  try {
    if (verb === "discover") return discover(rest);
    if (verb === "register") return register(rest);
    if (verb === "inventory") return inventory(rest);
    process.stderr.write(`${USAGE}\n`);
    process.stderr.write(`${helpPointer("skills")}\n`);
    return 2;
  } catch (error) {
    if (error instanceof UsageError) {
      process.stderr.write(`usage: agentic-workflow skills ${verb ?? "<verb>"} — ${error.message}\n`);
      process.stderr.write(`Legal operations: ${(HELP_REGISTRY.skills.ops ?? []).join(", ")}\n`);
      process.stderr.write(`${helpPointer("skills")}\n`);
      return 2;
    }
    if (error instanceof SkillDiscoveryRefusal || error instanceof SkillExtrasRefusal) {
      process.stderr.write(`SKILLS REFUSAL — ${error.message}\n`);
      process.stderr.write(`${helpPointer("skills")}\n`);
      return 2;
    }
    throw error;
  }
}
