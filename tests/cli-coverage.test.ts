#!/usr/bin/env node
// test-obligation: protects=skills,template,packages/agentic-workflow/README.md,skills/runner-contract/references/RUNNER.md,packages/agentic-workflow/src/runner/cli.ts,scripts/local-gate.ts obligations=distribution-contract,convention

/**
 * cli-coverage.test.ts — the unit that makes "no shipped skill cites a script"
 * a fact instead of a promise (issue #553 S1/S2/S3/S6/S7).
 *
 * The workflow ships `skills/` and a documentation scaffold; it does not ship a
 * `scripts/` tree. A skill that tells a target agent to run
 * `bun scripts/<name>.mjs` therefore names a file that does not exist in the
 * project it is running in — the failure #424 deferred and this unit closes.
 *
 * The scan is the unit's own corpus, in both directions:
 *
 *   script-citation       a **shipped** skill cites `bun scripts/…`/`node
 *                         scripts/…`; the finding names the command the citation
 *                         should carry, or says the script is not migrated yet
 *   launcher-in-skill     a skill spells a launcher (`bunx`/`npx`/`pnpm dlx`)
 *                         instead of the symbolic `runner` form (RUNNER.md
 *                         §What a skill cites owns the rule)
 *   pin-in-skill          a skill restates the package version; the pin lives in
 *                         RUNNER.md's `runner-pin@1` and nowhere else
 *   repo-authoring        a shipped skill names one of the four scripts that are
 *                         this repository's own authoring tools (S6)
 *   template-citation     the scaffold cites a script tree it does not ship (S3)
 *   undocumented-command  a runner command has no RUNNER.md row or no README
 *                         row — the two documentation surfaces a reader (and
 *                         #603's registry) must find
 *   orphan-command        a runner command's table entry resolves to no module
 *                         under the package's `src/` — the package would ship a
 *                         name that cannot run
 *   command-flag          a documented flag the command never parses
 *   gate-uncomposed       a command this repository's gate calls is not in the
 *                         runner table (or lacks either documentation row) —
 *                         the pin the gate composes against would be short
 *   shim-marker           a `// cli-command:` forwarder survives under
 *                         `scripts/` (issue #858): the class is retired, and the
 *                         only invocation route is the runner
 *
 * The exemption is declared, not inferred from a path: a skill whose frontmatter
 * carries `metadata.internal: true` is this repository's own maintenance skill
 * and may cite a script (PE-013: the class is `skill-lint` and
 * `performance-patterns` at this head, and the scan exempts every member rather
 * than counting them).
 *
 * Usage
 *   bun test tests/cli-coverage.test.ts
 *   node --test tests/cli-coverage.test.ts        (the documented fallback)
 *
 * Read-only: it reads bytes and imports the tables, which write nothing.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

import { HELP_REGISTRY } from "../packages/agentic-workflow/src/runner/help.ts";
import { RUNNER_COMMANDS } from "../packages/agentic-workflow/src/runner/cli.ts";
import { STEPS } from "../scripts/local-gate.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKILLS = path.join(ROOT, "skills");
const SCRIPTS = path.join(ROOT, "scripts");
const TEMPLATE = path.join(ROOT, "template");
const README = path.join(ROOT, "packages", "agentic-workflow", "README.md");
const CRATE_SRC = path.join(ROOT, "packages", "agentic-workflow", "src");
const RUNNER_DOC = path.join(ROOT, "skills", "runner-contract", "references", "RUNNER.md");
// The shipped table's home since issue #859 P1: `cli.ts` became the seam's
// facade and the table moved beside it, same entries, one dispatch registry.
const RUNNER_TABLE = path.join(ROOT, "packages", "agentic-workflow", "src", "runner", "runner-commands.ts");

/** The invocation a skill cites instead of a path: RUNNER.md §What a skill cites. */
export const SYMBOLIC_FORM = "bunx -y @gtrabanco/agentic-workflow@$(awk -F'\"' '/\"version\"/{print $4; exit}' \"${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json\")";
/** The retired word the contract no longer accepts as a launcher. */
const RETIRED = "runner";
/** The four scripts that are this repository's own authoring tools (S6). */
export const REPO_AUTHORING = Object.freeze(["skill-lint", "release", "version-parity-gate", "lint-changeset"]);

/** One `scripts/<stem>.mjs` citation a markdown file carries. */
export interface Citation {
  script: string;
  runner: string;
  file: string;
  line: number;
  text: string;
}

/** A surviving `// cli-command:` forwarder under scripts/. */
export interface MarkerFile {
  script: string;
  command: string;
}

/** One finding the shipped-skill scan produces. */
export interface Finding {
  code: string;
  skill: string;
  file: string;
  line: number;
  text?: string;
  script?: string;
  runner?: string;
  fix?: string;
}

const CITATION = /\b(bun|node)\s+scripts\/([a-z0-9-]+)\.mjs/g;
/** Any launcher spelling that names the package, with or without a version pin. */
const escapeRe = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const FORMULA_TAIL = escapeRe(SYMBOLIC_FORM.replace(/^bunx -y /, ""));
/** Any launcher spelling that names the package, with or without a version pin. */
const LAUNCHER = new RegExp(`\\b(bunx|npx(?:\\s+--yes)?|pnpm\\s+dlx)(?:\\s+-y)?\\s+(?:--?\\S+\\s+)*(?:${FORMULA_TAIL}|@?[\\w@/.-]*agentic-workflow(?:@[^\\s\`]+)?)`, "g");
/** The invocation RUNNER.md sanctions for a skill: the compound formula reading the installed pi package version. */
const PINNED_INVOCATION = new RegExp(`^${escapeRe(SYMBOLIC_FORM)}$`, "u");
const PIN = /@gtrabanco\/agentic-workflow@(\d+\.\d+\.\d+|latest)/g;

function read(file: string): string {
  return fs.readFileSync(file, "utf8");
}

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.name.endsWith(".md")) out.push(full);
  }
  return out;
}

/** One row per skill directory: its name, whether it declares itself internal, and its markdown files. */
export function readSkills() {
  return fs
    .readdirSync(SKILLS, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const dir = path.join(SKILLS, entry.name);
      const head = path.join(dir, "SKILL.md");
      const frontmatter = fs.existsSync(head) ? read(head).split("\n---")[0] : "";
      return {
        name: entry.name,
        dir,
        internal: /^\s*internal:\s*true\s*$/mu.test(frontmatter),
        files: walk(dir),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * The prose lines of a markdown file. A fenced block is a value or grammar
 * carrier — the same convention the document verifier applies to cited paths
 * ("fenced verbatim quotes are not claims") — so a published `runner-pin@1`
 * value or a candidate table inside one is never read as a skill's citation.
 */
export function proseLines(file: string): Array<[number, string]> {
  const lines: Array<[number, string]> = [];
  let fenced = false;
  for (const [index, line] of read(file).split("\n").entries()) {
    if (/^\s*```/u.test(line)) {
      fenced = !fenced;
      continue;
    }
    if (!fenced) lines.push([index + 1, line]);
  }
  return lines;
}

/**
 * The retired `runner <subcommand>` spellings of a prose line, skipping the CLI's
 * own `runner resolve` / `runner resolve-passes` subcommand path when a pinned
 * launcher precedes it (the one place the word `runner` is a service name).
 */
export function symbolicRun(line: string, ordered: string[]): string[] {
  const set = new Set(ordered);
  const found: string[] = [];
  for (const match of line.matchAll(/(?<![\w/@.-])runner\s+(<subcommand>|[a-z][a-z0-9-]*)/gu)) {
    const token = match[1];
    if (token !== "<subcommand>" && !set.has(token)) continue;
    const before = line.slice(0, match.index);
    if (/(?:bunx|npx(?:\s+--yes)?|pnpm\s+dlx)(?:\s+-y)?\s+@?[\w@/.-]*agentic-workflow@[^\n]*\s+$/u.test(before)) continue;
    found.push(match[0]);
  }
  return found;
}

/** Every `scripts/<stem>.mjs` a markdown file cites, with its file and line. */
export function citations(file: string): Citation[] {
  const found: Citation[] = [];
  for (const [index, line] of proseLines(file)) {
    for (const match of line.matchAll(CITATION)) {
      found.push({ script: match[2], runner: match[1], file, line: index, text: line.trim() });
    }
  }
  return found;
}

/**
 * The `// cli-command: <name>` forwarders under a directory. The marker is
 * explicit because a crate import alone proves nothing — most scripts import
 * `src/runner/…` helpers and would be misread as forwarding to `runner`.
 *
 * The class is retired (issue #858): this scanner is what pins it extinct, and
 * what a reintroduction fails against.
 */
export function markerFiles(directory: string): MarkerFile[] {
  const out: MarkerFile[] = [];
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(directory, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".mjs") || entry.name.endsWith(".test.mjs")) continue;
    const file = path.join(directory, entry.name);
    const match = read(file).split("\n").slice(0, 8).join("\n").match(/^\/\/ cli-command: ([a-z0-9-]+)$/mu);
    if (match) out.push({ script: entry.name.replace(/\.mjs$/u, ""), command: match[1] });
  }
  return out;
}

/**
 * The runner's dispatch table, imported rather than re-parsed: it is the machine
 * surface every product command must reach (issue #352), so a second reader of
 * its text would be the drift this suite exists to refuse.
 */
export function runnerCommands(): string[] {
  return Object.keys(RUNNER_COMMANDS).sort();
}

/**
 * The crate module a runner command resolves to, read from the table's own
 * import block (`import { main as runX } from "../<path>"`). `null` when the
 * table names the command but no import proves a module.
 */
export function runnerModuleOf(command: string): string | null {
  const text = read(RUNNER_TABLE);
  // The table is lazy (issue #1008 B2): an entry names its module in the
  // dynamic-import arrow, while older static entries named an import alias.
  const lazy = new RegExp(
    `^\\s*(?:"${command}"|${command}):\\s*lazy\\(\\(\\) => import\\("([^"]+)"\\), "[^"]+"\\),\\s*$`,
    "mu",
  ).exec(text)?.[1];
  if (lazy !== undefined) return path.resolve(path.dirname(RUNNER_TABLE), lazy);
  const local = new RegExp(`^\\s*(?:"${command}"|${command}):\\s*([A-Za-z_$][\\w$]*),\\s*$`, "mu").exec(text)?.[1];
  if (local === undefined) return null;
  const source = new RegExp(`^import \\{[^}]*\\b${local}\\b[^}]*\\} from "(\\.[^"]+)";`, "mu").exec(text)?.[1];
  return source === undefined ? null : path.resolve(path.dirname(RUNNER_TABLE), source);
}

/**
 * A documented flag the command does not parse, with the reason each existing
 * one is tolerated. Every entry is re-checked, so the list cannot rot into a
 * silent exemption.
 */
export const FLAG_DRIFT_ALLOWLIST: Map<string, [flag: string, reason: string]> = new Map([
  [
    "workflow-status",
    [
      "--rag",
      "pre-existing (measured 2026-12-07, issue #858's lane): the README row and `help.mjs` declare `--rag`, no module parses it; repairing or withdrawing a documented flag is a product decision this unit does not own",
    ],
  ],
]);

/**
 * The commands this repository's own gate calls. The pin the gate composes
 * against is exactly this set, so a product step added without a table entry, a
 * RUNNER.md row or a README row fails here instead of at a push (issue #858
 * S7's "the pin is never short").
 */
export function gateComposedCommands(): string[] {
  return STEPS.flatMap((step) => (step.runner === undefined ? [] : [step.runner.command]));
}

/** The RUNNER.md `## Subcommands` rows: the first backticked token of each row. */
export function runnerRows(): Set<string> {
  const text = read(RUNNER_DOC);
  const start = text.indexOf("## Subcommands");
  assert.ok(start !== -1, "RUNNER.md carries no `## Subcommands` section");
  const rows = new Set<string>();
  for (const line of text.slice(start).split("\n")) {
    if (!line.startsWith("| `")) continue;
    for (const token of line.matchAll(/`([a-z0-9-]+)/gu)) rows.add(token[1]);
  }
  return rows;
}

/** The README `## Commands` rows plus the usage line: every documented first token. */
export function readmeCommands(): Set<string> {
  const text = read(README);
  const start = text.indexOf("## Commands");
  assert.ok(start !== -1, "the crate README carries no `## Commands` section");
  const rows = new Set<string>();
  for (const token of text.slice(start).matchAll(/^\| `([a-z0-9-]+)/gmu)) rows.add(token[1]);
  for (const token of text.slice(start).matchAll(/^usage: bunx -y @gtrabanco\/agentic-workflow@.*? <([^>]+)>/gmu)) {
    for (const name of token[1].split("|")) rows.add(name);
  }
  return rows;
}

/** The two documentation surfaces a runner command must reach. */
export function undocumented(commands: string[] = runnerCommands()): Array<{ command: string; surface: string }> {
  const known = { runner: runnerRows(), readme: readmeCommands() };
  const findings: Array<{ command: string; surface: string }> = [];
  for (const command of commands) {
    for (const [surface, set] of Object.entries(known)) {
      if (!set.has(command)) findings.push({ command, surface });
    }
  }
  return findings;
}

/** The runner commands whose table entry resolves to no shipped module under `src/`. */
export function orphanCommands(commands: string[] = runnerCommands()): Array<{ command: string; reason: string }> {
  const findings: Array<{ command: string; reason: string }> = [];
  for (const command of commands) {
    const module = runnerModuleOf(command);
    if (module === null) findings.push({ command, reason: "the table names no crate import for it" });
    else if (!fs.existsSync(module)) findings.push({ command, reason: `${path.relative(ROOT, module)} does not exist` });
    else if (!module.startsWith(CRATE_SRC + path.sep)) findings.push({ command, reason: `${path.relative(ROOT, module)} is outside the package's src/` });
  }
  return findings;
}

/** The documented flags a command never parses, minus the allowlisted drift. */
export function flagFindings(commands: string[] = runnerCommands()): Array<{ command: string; flag: string; module: string }> {
  const rows = readmeRows();
  const findings: Array<{ command: string; flag: string; module: string }> = [];
  for (const command of commands) {
    const row = rows.get(command);
    if (!row) continue; // the documentation row itself is the `undocumented-command` case
    const target = runnerModuleOf(command);
    if (target === null || !fs.existsSync(target)) continue; // `orphan-command` owns this
    const source = read(target);
    for (const flag of new Set([...row.grammar.matchAll(/--[a-z][a-z0-9-]*/gu)].map((m) => m[0]))) {
      if (!source.includes(flag) && FLAG_DRIFT_ALLOWLIST.get(command)?.[0] !== flag) {
        findings.push({ command, flag, module: path.relative(ROOT, target) });
      }
    }
  }
  return findings;
}

/** Every shipped-skill finding the two citation rules produce. */
export function shippedFindings(): Finding[] {
  const findings: Finding[] = [];
  for (const skill of readSkills()) {
    if (skill.internal) continue;
    for (const file of skill.files) {
      for (const citation of citations(file)) {
        findings.push({
          code: "script-citation",
          skill: skill.name,
          ...citation,
          fix: `${SYMBOLIC_FORM} <the command it names> — the shim class is retired (issue #858), and the runner is the only invocation route`,
        });
      }
      for (const [index, line] of proseLines(file)) {
        for (const match of line.matchAll(LAUNCHER)) {
          // The pinned placeholder invocation is the sanctioned spelling a skill
          // cites; any other launcher form (scope-less, @latest, a hard-coded
          // version) is a finding.
          if (PINNED_INVOCATION.test(match[0].trim())) continue;
          findings.push({ code: "launcher-in-skill", skill: skill.name, file, line: index, text: match[0] });
        }
        for (const match of line.matchAll(PIN)) {
          findings.push({ code: "pin-in-skill", skill: skill.name, file, line: index, text: match[0] });
        }
        for (const match of symbolicRun(line, runnerCommands())) {
          findings.push({ code: "symbolic-runner", skill: skill.name, file, line: index, text: match });
        }
        for (const name of REPO_AUTHORING) {
          if (new RegExp(`scripts/${name}\\.mjs|\\b${name}\\.mjs\\b`, "u").test(line)) {
            findings.push({ code: "repo-authoring", skill: skill.name, file, line: index, text: line.trim() });
          }
        }
      }
    }
  }
  return findings;
}

/** The scaffold's own citations: `template/` ships no `scripts/` tree. */
export function templateFindings(): Array<{ citation: Citation; file: string }> {
  const findings: Array<{ citation: Citation; file: string }> = [];
  for (const file of walk(TEMPLATE)) {
    for (const citation of citations(file)) findings.push({ citation, file });
  }
  return findings;
}

function describe(findings: any[]): string {
  return findings
    .map((finding) => {
      if (finding.citation) {
        return `${path.relative(ROOT, finding.file)}:${finding.citation.line} cites scripts/${finding.citation.script}.mjs — the scaffold ships no scripts/ tree`;
      }
      const where = `${path.relative(ROOT, finding.file)}:${finding.line}`;
      if (finding.code === "script-citation") return `${where} [${finding.skill}] cites scripts/${finding.script}.mjs — cite \`${finding.fix}\``;
      return `${where} [${finding.skill}] ${finding.code}: ${finding.text}`;
    })
    .join("\n");
}

test("a shipped skill never cites a script tree it does not ship", () => {
  const findings = shippedFindings();
  assert.deepEqual(
    findings.map((finding) => `${finding.code} ${path.relative(ROOT, finding.file)}:${finding.line}`),
    [],
    `shipped skills must cite the pinned invocation, never a script path:\n${describe(findings)}`,
  );
});

test("the scaffold cites no script tree", () => {
  const findings = templateFindings();
  assert.deepEqual(
    findings.map((finding) => `${path.relative(ROOT, finding.file)}:${finding.citation.line}`),
    [],
    `template/ ships no scripts/ tree:\n${describe(findings)}`,
  );
});

test("every runner command reaches both documentation tables", () => {
  const findings = undocumented();
  assert.deepEqual(
    findings.map((finding) => `${finding.command} missing from ${finding.surface}`),
    [],
    "a product command is one RUNNER.md row and one crate README row",
  );
  assert.ok(runnerCommands().length >= 40, `the table names the product surface, not a stub (${runnerCommands().length} commands)`);
});

test("every runner command resolves to a module the package actually ships", () => {
  const findings = orphanCommands();
  assert.deepEqual(
    findings.map((finding) => `${finding.command}: ${finding.reason}`),
    [],
    "a command whose table entry reaches no shipped module is a name that cannot run",
  );
});

/** The `## Commands` rows: the command's grammar cell and the description beside it. */
export function readmeRows(): Map<string, { grammar: string; description: string }> {
  const text = read(README);
  const start = text.indexOf("## Commands");
  const rows = new Map<string, { grammar: string; description: string }>();
  for (const match of text.slice(start).matchAll(/^\| `([a-z0-9-]+)([^`]*)` \| (.+)$/gmu)) {
    rows.set(match[1], { grammar: match[2], description: match[3] });
  }
  return rows;
}

test("a documented flag is a flag the command actually accepts", () => {
  const findings = flagFindings();
  assert.deepEqual(
    findings.map((finding) => `${finding.command}: README advertises ${finding.flag}, ${finding.module} never parses it`),
    [],
    "a documented flag is a promise the command must keep",
  );
});

test("the flag-drift allowlist still names a real drift", () => {
  // An allowlist entry that no longer describes a defect is a silent exemption —
  // it would bless the next drift on the same command. Each row is re-checked,
  // so it cannot rot into one.
  for (const [command, [flag]] of FLAG_DRIFT_ALLOWLIST) {
    const row = readmeRows().get(command);
    assert.ok(row, `${command} is allowlisted and must carry a documentation row`);
    assert.ok(row.grammar.includes(flag), `${command} no longer advertises ${flag} — drop the allowlist row`);
    const module = runnerModuleOf(command);
    assert.ok(module !== null && fs.existsSync(module), `${command} must resolve to a module`);
    assert.ok(!read(module).includes(flag), `${command} now parses ${flag} — drop the allowlist row`);
  }
});

test("no cli-command: forwarder survives under scripts/", () => {
  // Issue #858: the class the #553 migration left behind is retired. A product
  // command is reachable through the runner only, and this pin is what stops a
  // new forwarder from re-teaching the shell route the incident took.
  assert.deepEqual(
    markerFiles(SCRIPTS).map((found) => `scripts/${found.script}.mjs → ${found.command}`),
    [],
    "a `// cli-command:` file under scripts/ is a shim; the runner is the only invocation route",
  );
});

test("a reintroduced cli-command: forwarder fails the pin", () => {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "shim-pin-"));
  try {
    fs.writeFileSync(path.join(scratch, "rogue.mjs"), '#!/usr/bin/env node\n// cli-command: docs-generate\nimport { main } from "x";\n');
    fs.writeFileSync(path.join(scratch, "not-a-shim.mjs"), '#!/usr/bin/env node\nconsole.log("ok");\n');
    assert.deepEqual(
      markerFiles(scratch),
      [{ script: "rogue", command: "docs-generate" }],
      "the scanner reads the marker, not a name or a path",
    );
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
});

test("every command this repository's gate calls is a documented, module-backed runner command", () => {
  // The pin the gate composes against is exactly this set (issue #858 S7): a
  // product step added without a table entry, a documentation row or a shipped
  // module fails here, never at a push as `Unknown service:`.
  const composed = gateComposedCommands();
  assert.ok(composed.length >= 3, `the gate composes the product steps it calls (found ${composed.length})`);
  assert.deepEqual(
    composed.filter((command) => !(command in RUNNER_COMMANDS)).map((command) => `${command}: the gate calls it, the runner table has no entry`),
    [],
    "a gate-called command is a runner command",
  );
  assert.deepEqual(
    undocumented(composed).map((finding) => `${finding.command} missing from ${finding.surface}`),
    [],
    "a gate-called command is documented in both tables",
  );
  assert.deepEqual(
    orphanCommands(composed).map((finding) => `${finding.command}: ${finding.reason}`),
    [],
    "a gate-called command resolves to a shipped module",
  );
});

/**
 * The `## Subcommands` rows' first `<a\|b\|c>` alternation after the command
 * name — the op list a row enumerates, when an alternation is there at all.
 * A row without one (or with a flag bracket first) enumerates nothing here.
 */
export function runnerOpEnumerations(): Map<string, string[]> {
  const text = read(RUNNER_DOC);
  const start = text.indexOf("## Subcommands");
  assert.ok(start !== -1, "RUNNER.md carries no `## Subcommands` section");
  const rows = new Map<string, string[]>();
  for (const line of text.slice(start).split("\n")) {
    const match = line.match(/^\| `([a-z0-9-]+)([^`]*)`/u);
    if (!match) continue;
    const alternation = match[2].match(/^\s*<([^>]+)>/u);
    if (!alternation) continue;
    const tokens = alternation[1].split("\\|").map((token) => token.trim()).filter(Boolean);
    if (tokens.length > 1) rows.set(match[1], tokens);
  }
  return rows;
}

test("the runner contract's op enumeration is a promise the registry keeps", () => {
  // The 2026-11-28 external verify of #634 found this row still enumerating
  // `build|verify|contract` while the registry had grown a fourth op: the fix
  // landed on the help index and the crate README and the contract row kept
  // lying — the sibling-survivor class. The rule applies only when some token
  // is a declared op, so an argument alternation like `<unit|issue>` is never
  // mistaken for an op list; when it applies, the enumeration must equal the
  // registry in both directions.
  const findings: string[] = [];
  for (const [command, tokens] of runnerOpEnumerations()) {
    const ops = HELP_REGISTRY[command]?.ops;
    if (!Array.isArray(ops) || ops.length === 0) continue;
    if (!tokens.some((token) => ops.includes(token))) continue;
    const missing = ops.filter((op) => !tokens.includes(op));
    const extras = tokens.filter((token) => !ops.includes(token));
    if (missing.length > 0 || extras.length > 0) {
      findings.push(
        `${command}: RUNNER.md lists [${tokens.join("|")}], the registry declares [${ops.join("|")}] — missing ${missing.join(", ") || "—"}; unknown ${extras.join(", ") || "—"}`,
      );
    }
  }
  assert.deepEqual(findings, [], "a row's op enumeration is a promise the registry must keep");
});

test("the pinned invocation is legal in a shipped skill and the scope-less/retired forms are not", () => {
  // The rule is asserted by its own counter-example: the detector must catch the
  // three shapes, so a green run above means something (never a vacuous scan).
  const corpus: Array<[string, boolean]> = [
    [`${SYMBOLIC_FORM} phase-lint x`, false],
    ["bunx @gtrabanco/agentic-workflow@4.10.0 phase-lint x", true],
    ["npx --yes @gtrabanco/agentic-workflow@latest phase-lint x", true],
    ["pnpm dlx @gtrabanco/agentic-workflow phase-lint x", true],
  ];
  for (const [line, hardPin] of corpus) {
    const match = [...line.matchAll(LAUNCHER)][0];
    assert.ok(match, `the launcher detector misses: ${line}`);
    assert.equal(!PINNED_INVOCATION.test(match[0].trim()) || [...line.matchAll(PIN)].length > 0, hardPin, `the pin detector misses: ${line}`);
  }
  assert.equal(PINNED_INVOCATION.test(SYMBOLIC_FORM), true, "the compound formula is the sanctioned invocation a skill cites");
  assert.equal(PINNED_INVOCATION.test("bunx @gtrabanco/agentic-workflow"), false, "the scope-less package is not a sanctioned launcher");
  assert.deepEqual(symbolicRun("Use the `runner phase-lint <plan>` form.", ["phase-lint"]), ["runner phase-lint"], "the retired word is caught");
  assert.deepEqual(symbolicRun(`\`${SYMBOLIC_FORM} runner resolve phase-lint\` answers`, ["phase-lint"]), [], "the resolver path after a launcher is not the retired word");
});

