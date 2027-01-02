#!/usr/bin/env node
/**
 * agentic-workflow — CLI router for agentic-workflow typed file services.
 *
 * Usage:
 *   agentic-workflow unit-doc <NN-slug> [--dir <root>] <op> [args...]
 *   agentic-workflow roadmap <op> [args...]
 *   agentic-workflow roadmap read <table-path> [--nn <n>] [--json]   (issue #498: the read half of the CAS loop)
 *   agentic-workflow roadmap fixrow <table-path> <json> [--json]     (issue #498: the `## Fixes` row writer)
 *   rowUpsert/annotate/fixrow carry the revision they read as `expected` (JSON
 *   field or `--expect <hash>`); a table moved since the read refuses with
 *   `EDIT REFUSAL — stale-read …` naming both revisions (issue #498).
 *   agentic-workflow changelog <op> [args...]
 *   agentic-workflow budgets <op> [args...]
 *   agentic-workflow manifest <op> [args...]
 *   agentic-workflow doc (--sync | --query <term> | --status | --rebuild) [--json-only]
 *   agentic-workflow section <locate|remove|replace> --file <path|-> --selector <json> [--replacement <path|->] [--write] [--json]
 *   agentic-workflow memory probe [--json]
 *   agentic-workflow log render --facts <path|-> [--raw]
 *   agentic-workflow journal aggregate [--dir <root>] [--journal-dir <p>] [--log <p>] [--check] [--json]
 *   agentic-workflow journal write --kind <mechanical|narrative> [fields] [--session <id>] [--supersedes <fragment>]
 *   agentic-workflow journal headless --workflow <w> --run-id <id> --actor <a> (--summary <t> | --block <path|->) [fields]
 *   agentic-workflow journal name --kind <mechanical|narrative> [--dir <root>] [--branch <b>] [--session <id>]
 *   agentic-workflow relay <check|budget|tiers|obligations|closeout> <unit> [--repo <dir>] [--packet <dir>] [--global <file>] [--project <file>]
 *   agentic-workflow resolve-passes [--global <path>] [--project <path>] [--command <name>]
 *   agentic-workflow verify <unit-doc-path>
 *   agentic-workflow charter <state|land|check> --guide <path> [--slots <key,key>] [--answers <path|->] [--bank <path>]
 *   agentic-workflow config <get|set|list|show|validate|init|reset|schema> [path] [value] [--scope global|project|resolved|both] [--project <dir>] [--global-dir <dir>] [--json]
 *   agentic-workflow guard-command [--command <text>] [--path <text>] [--allowlist <file>] [--payload] [--format plain|copilot|json]
 *
 * --json prints the operation receipt as JSON.
 * Every operation prints a fixed receipt block to stdout.
 *
 * Refusals exit 2 with "EDIT REFUSAL — <reason>" before writing anything.
 *
 * `memory probe` is a sensor, not an editor: it writes nothing and always
 * exits 0. Its `degraded` verdict is an answer to report, never a failure
 * that blocks the caller (feature 66, AC2).
 *
 * `section` (issue #407) is the AST-based section/range locator over one
 * document: `locate` prints the range receipt, `remove`/`replace` print the
 * transformed document (or persist it with `--write`), and a selector that
 * resolves to nothing or to several sections is a refusal (exit 2).
 *
 * `relay` (unit 82) is the lane's offline half of pi-web's Relay packet
 * contract: `check` validates the packet, `budget` measures the leg handover
 * against the declared ceiling, `tiers` resolves each leg's concrete model
 * reference (the tier from the catalog, the reference through the fail-closed
 * chain — issue #798), `obligations` verifies the unit's obligations ledger is
 * closed, and `closeout`
 * runs the lane's close-out ladder (the receipt verdict plus the `→ Next:` block,
 * issue #680). It is the
 * same module `runner relay` runs, so a project that carries only
 * the crate gets the identical block. Read-only: it writes nothing.
 *
 * `charter` (unit 556) is the engineering interview's deterministic half: `state`
 * reports the guide's `## Project charter` slots, `land` writes answers into the
 * placeholders without ever overwriting a team convention (a re-answer carries
 * the overwritten slot in the payload's `replace` list — a slot outside it is
 * refused with `EditRefusal`), and `check` refuses a bank question that
 * cites no source, toggles one behaviour, states no condition, or lands in a slot
 * the guide does not carry. Only `land` writes, and it refuses before any byte moves.
 *
 * `elicitation` (feature 526) is Layer 0 of the input path: the pre-spec before
 * triage is a checklist, and `check` is that artifact's own check — the bank's
 * cells (two behaviour-changing answers, an ask condition, a default or a stated
 * `none`, a source) and the pre-spec against them (every applicable row, each
 * provenance's receipt, one open question at a time, declared model families with
 * a `same-family: <why>` where they are equal). Read-only: it validates a
 * record, never a transition.
 *
 * `verify` (issue #260) is the document verifier — non-negotiable #2's tool,
 * distinct from the `edit` writer CLI: it reads one unit document against the
 * frozen schemas (required sections per accepted shape, evidence columns,
 * progress entries, log kind tokens, the obligations ledger closed) and the
 * receipt marks (`REVIEW-RAN`/`GATE-RAN`/`R`/`G` lines must name a commit that
 * exists in the containing repo — a mark produced as plausible text is a
 * refusal, never a pass). Read-only: it writes nothing. Clean → exit 0 with
 * the `verify@1` receipt; a violation → exit 2 and
 * `VERIFY REFUSAL — <violations>` on stderr.
 *
 * `quality-metrics` (feature 558, issue #565) is the project-quality sensor: the
 * DORA four keys plus the reversion ratio over a trailing window (default 90
 * days), printed as the `quality-metrics@1` document the schema package
 * publishes. Every row carries a `measured`/`derived`/`unavailable` label, and a
 * metric that cannot be computed names its cause instead of reporting a zero —
 * `no-reviews-in-window` and `unavailable-forge-missing-cli` are answers, not
 * failures. `--until` pins the window's end so a report is reproducible, and
 * `--out` is the only byte it may write. The metric definitions are the crate
 * README's `quality-metrics@1` block; the refusal contract is exit 2 with
 * `QUALITY REFUSAL — <reason>` before anything is measured.
 *
 * `doctor` / `setup` (issue #537) is the deterministic tool doctor and its
 * consent-gated wizard: `doctor` prints the read-only `doctor@1` envelope — one
 * row per documented surface (the crate README's `tool-inventory@1` block is the
 * single declaration) with real evidence, the derived move, the tally and the
 * verdict — and exits 0 when no required surface is broken. `setup` applies the
 * rows whose repair is the project's own installer, only after an explicit yes
 * (`--yes <ids>`, or the terminal question), records the consent once and
 * re-reads the same envelope, so a repaired row leaves the plan and a second run
 * is a no-op. It never runs a package manager: an install route is text.
 *
 * `guard-command` (unit 554) is the safety hooks' one decision, moved out of the
 * template shell scripts so a target project installs shims instead of rules: the
 * per-project literal allowlist, the merge families of every forge the workflow
 * can drive, environment disclosure and `.env` reads. `--payload` reads a
 * platform hook payload from stdin and `--format` names the seam
 * (`plain` for the pre-tool and OpenCode shapes, `copilot` for its
 * `{continue, stopReason}` document, `json` for the normalized `[command, path]`
 * an adapter formats itself). Read-only: it decides, and writes nothing.
 *
 * `resolve-passes` (issue #201) is the spawned-pass model resolution: it reads
 * the two routing config files (global, then project — the project file wins
 * per entry and per key) and prints the `resolve-passes@1` JSON table for
 * every published pass name, with the fail-closed chain applied in code —
 * `passes.<name>` → `passes.default` → the configured cheap tier
 * (`commands.execute-phase`) → the inline floor at the orchestrator's model,
 * recorded with a reason. A malformed selected route is a refusal (exit 2,
 * `PASSES REFUSAL — <reason>`), never a silent fallback. Read-only: it writes
 * nothing.
 *
 * `log render` (feature #394) is a pure renderer with no session behind it: it
 * reads a `log-facts@1` payload and prints the journal entry, so a human, a test
 * or a CI job can regenerate an entry and byte-diff it. It writes nothing, prints
 * JSON on stdout (the entry alone with `--raw`), and refuses a malformed payload
 * with exit 2 and "LOG REFUSAL — <reason>".
 *
 * `journal` (issue #405) is the session-log fragment carrier's CLI, forge-free
 * by contract (AC5): `aggregate` appends the pending fragments under
 * `.agentic-workflow/journal/` to `docs/LOGS.md` newest-first (ties: branch,
 * kind, session ascending), deletes the consumed fragments, keeps the newest
 * fragment of a colliding entry slot (naming each superseded one in the
 * receipt, issue #675) and refuses anything ambiguous with exit 2 and "JOURNAL
 * REFUSAL — <reason>" — re-running on an aggregated set is a no-op. `aggregate
 * --check` is the same validation as a read-only lint: it lists every
 * non-conforming entry — a bad name or body, and an entry slot holding more
 * than one fragment, with every file named — and moves no byte (issues #452 S3,
 * #675). `write` is the programmatic writer (issue #452 S1): the caller
 * supplies prose fields or a rendered block on stdin, and the name, timestamp,
 * branch and bytes are computed — a caller never composes a filename. `name`
 * prints the deterministic fragment name for a reader, never writing anything.
 * `headless` (issue #471) is the same writer for a run with no operator: the
 * caller declares what the run did (`--issue`, `--summary`, `--decisions`,
 * `--next`, `--files`, or a rendered `--block`) and the provenance every CI run
 * has (`--workflow`, `--run-id`, `--actor`), and the fragment's session slot
 * carries `gha-<run id>` so a re-run of the same run answers `already-present`
 * instead of duplicating the entry. The distributable GitHub Action in
 * `actions/journal/` calls exactly this operation.
 * The example GitHub workflow and the documented `post-receive` hook both call
 * `journal aggregate` — the workflow in the runner's `CI`, the hook with a
 * `CI=true` prefix; a non-CI run is refused before the first byte moves
 * (issue #706).
 */


import { fileURLToPath } from "node:url";
import { AsyncLocalStorage } from "node:async_hooks";
import { readFileSync, existsSync, writeFileSync, renameSync, readdirSync, writeSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, resolve, basename, dirname, relative, isAbsolute } from "node:path";
import { format as formatUtil } from "node:util";

// Import SDK modules
import {
  FIX_INDEX_DOCUMENT,
  ROADMAP_DOCUMENT,
  ROADMAP_FEATURES_HEADING,
  ROADMAP_FIXES_HEADING,
  RoadmapMovedError,
  resolveRoadmapSource,
  roadmapSection,
} from "../src/index-document.ts";
import { packageResourcePath, readPackageResource } from "../src/shipped-resource.ts";
import { registerProjectExtensions } from "../src/runner/extensions.ts";
import { renderHelpIndex, renderSubcommandHelp, helpEnvelope, suggestSubcommands, helpPointer, ownsItsHelp, helpRow, HELP_REGISTRY, composedHelpNames } from "../src/runner/help.ts";
import { createFeedback, parseFeedbackArgs } from "../src/feedback/index.ts";
import type { DocArgs } from "../src/doc/grammar.ts";
import type { RoadmapViolation } from "../src/edit/Roadmap.ts";

// ── Helpers ──────────────────────────────────────────────────────────────

/** The parsed flags and positionals of one `parseArgs` call. */
interface ParsedCliArgs {
  json?: boolean;
  raw?: boolean;
  dir?: string;
  facts?: string;
  args: string[];
}

/** What a `refuse` call may carry: legal candidates, the closed-world hint, the help subject. */
interface RefuseOptions {
  candidates?: readonly string[];
  suggest?: boolean;
  help?: string;
}

/** The exit code a refusal throws through the seam; `process.exit` is rebound to `CliExit`. */
/** The exit code a refusal throws through the seam; `process.exit` is rebound to `CliExit`. */
class CliExit extends Error {
  code: number;
  constructor(code?: number | string) {
    super("cli-exit");
    this.code = Number.isFinite(Number(code)) ? Number(code) : 0;
  }
}

/** The sink shapes `sinkWrite` accepts: a node stream, a function, an array or any object with `write`/`push`. */
type CliSink = unknown;

/** What `run` accepts as its io: any object carrying stdout/stderr/cwd/env like `process`. */
interface CliIo {
  stdout?: unknown;
  stderr?: unknown;
  cwd?: string;
  env?: Record<string, string | undefined>;
}

/** A chunk a sink write receives. */
type ChunkInput = string | Uint8Array;

/** A path as the block should show it: root-relative when it lives inside the
 *  checkout, absolute otherwise (a manifest re-pointed outside the tree). */
function displayRel(root: string, target: string): string {
  const shown = relative(root, target);
  return shown === "" || shown.startsWith("..") || isAbsolute(shown) ? target : shown;
}

function printReceipt(receipt: Record<string, any>): void {
  console.log("");
  console.log(`EDIT ${receipt.service}.${receipt.op} — ${receipt.path}`);
  console.log(`Schema: ${receipt.schema} · Receipt: ${receipt.ok ? "pass" : "fail"}`);
  console.log(`Before: ${receipt.before} · After: ${receipt.after}`);
}

function parseArgs(args: string[]): ParsedCliArgs {
  const result: Partial<ParsedCliArgs> = {};
  const positions: string[] = [];
  let i = 0;
  while (i < args.length) {
    if (args[i] === "--json") {
      result.json = true;
      i++;
    } else if (args[i] === "--raw") {
      result.raw = true;
      i++;
    } else if (args[i] === "--dir") {
      result.dir = args[i + 1];
      i += 2;
    } else if (args[i] === "--facts") {
      result.facts = args[i + 1];
      i += 2;
    } else {
      positions.push(args[i]);
      i++;
    }
  }
  result.args = positions;
  return result as ParsedCliArgs;
}

/** The command the current run dispatches — read by the refusal repair. */
let activeCommand = "";

/**
 * The repair every refusal carries (issue #603 S2, receipt B1).
 *
 * The refusal's exit code and prefix are published and pinned, so nothing here
 * renumbers them. What every refusal adds is exactly one
 * `agentic-workflow help <sub>` line — plus, where the caller names them, the
 * legal candidates, and, for the closed world, the nearest subcommand it
 * actually meant. A bare refusal is a dead end the next session re-derives.
 */
function refuse(reason: string, opts: RefuseOptions = {}): never {
  process.stderr.write(`EDIT REFUSAL — ${reason}\n`);
  if (opts.candidates?.length) process.stderr.write(`Legal operations: ${opts.candidates.join(", ")}\n`);
  if (opts.suggest) {
    const candidates = suggestSubcommands(activeCommand);
    if (candidates.length === 0) process.stderr.write(`${helpPointer()}\n`);
    else process.stderr.write(`Did you mean: ${candidates.join(", ")}?\n${helpPointer(candidates[0])}\n`);
  } else {
    process.stderr.write(`${helpPointer(opts.help ?? activeCommand)}\n`);
  }
  process.exit(2);
}

/** This crate's own version, read once and only when a refusal needs it. */
let crateVersion: string | undefined;
function runningCrateVersion(): string {
  crateVersion ??= (JSON.parse(readPackageResource("package.json")) as { version: string }).version;
  return crateVersion;
}

/** The first occurrence's value (`--flag <value>`) or undefined. */
function flagValue(args: string[], flag: string): string | undefined {
  const index = args.indexOf(flag);
  return index === -1 ? undefined : args[index + 1];
}

/** A refusal with a non-EDIT prefix (the read-only sensors refuse with their
 *  own vocabulary, e.g. `PASSES REFUSAL`) — each prefix maps to the
 *  subcommand whose help repairs it (the map is pinned by cli.help's suite). */
const SENSOR_HELP = Object.freeze({ PASSES: "resolve-passes", RESOURCES: "resources", VERIFY: "verify" });
function sensorRefuse(prefix: string, reason: string): never {
  process.stderr.write(`${prefix} REFUSAL — ${reason}\n`);
  process.stderr.write(`${helpPointer((SENSOR_HELP as Record<string, string>)[prefix])}\n`);
  process.exit(2);
}

/** The doctor family's refusal (issue #537): exit 2, stdout empty, nothing written. */
function doctorRefuse(reason: string): never {
  process.stderr.write(`DOCTOR REFUSAL — ${reason}\n`);
  process.stderr.write(`${helpPointer("doctor")}\n`);
  process.exit(2);
}

/** The 8-hex digest the receipt blocks report. */
function digest(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex").slice(0, 8);
}

/** The block marker a gate inventory declares its rows under (owner:
 *  `runner prose-gate-inventory`, which parses the same block). */
const INVENTORY_MARKER = "prose-gate-inventory@1";
/**
 * Every real file and directory under `root`, as root-relative paths — the
 * membership set the `verify` tree cross-checks resolve against (issue #227).
 * `.git` and `node_modules` are skipped; symlinks are skipped, so a citation
 * resolving only through a link is "absent" — the tree the repo commits is
 * what citations answer to, not the checkout's mount points.
 */
function collectTree(root: string): Set<string> {
  const set = new Set<string>();
  const stack: Array<[string, string]> = [[root, ""]];
  while (stack.length > 0) {
    const [dir, rel] = stack.pop()!;
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch (error) {
      if (error instanceof CliExit) throw error;
      continue;
    }
    for (const entry of entries) {
      if (entry.name === ".git" || entry.name === "node_modules") continue;
      const path = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        set.add(path);
        stack.push([join(dir, entry.name), path]);
      } else if (entry.isFile()) {
        set.add(path);
      }
    }
  }
  return set;
}

/**
 * The `gate-id`s a gate inventory declares. Rows are `id | statement | …`
 * lines inside the `prose-gate-inventory@1` fence — the shape
 * `runner prose-gate-inventory` owns — and a project spelling the same
 * rows as a markdown table (`| id | … |`) resolves the same way. The header
 * cell, the `#` directives and every other table contribute nothing.
 */
function inventoryGateIds(text: string): string[] {
  const ids: string[] = [];
  let fence: string | null = null;
  let collecting = false;
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (fence === null) {
      const opened = /^(```+|~~~+)/u.exec(trimmed);
      if (opened) fence = opened[1];
      continue;
    }
    if (trimmed.startsWith(fence)) {
      fence = null;
      collecting = false;
      continue;
    }
    if (!collecting) {
      if (trimmed === INVENTORY_MARKER) collecting = true;
      continue;
    }
    const m = trimmed.match(/^\|?\s*([a-z0-9][a-z0-9-]*)\s*\|/u);
    if (m && m[1] !== "gate-id") ids.push(m[1]);
  }
  return ids;
}

/**
 * The published-gate resolver for the `verify` gate citation check (issue
 * #227): a cited `` `id` gate `` must resolve to something this repository
 * publishes. Four sources, read fresh from the tree, never hard-coded here:
 *   1. the gate inventory's `gate-id` column (docs/workflow/GATE_INVENTORY.md,
 *      the `INVENTORY_MARKER` block — every gate the workflow runs);
 *   2. audit-pr's `GATE_NAMES` (the crate's `src/audit-pr-gate/index.ts`, the
 *      receipt gates — the crate publishes them, so the answer never depends on
 *      the judged project shipping a copy);
 *   3. existing skills (a doc may cite a skill's gate colloquially);
 *   4. existing script stems (scripts/<name>.mjs / <name>.test.mjs).
 * A repo carrying none of a source simply contributes nothing; in a target
 * project without the inventory or audit-pr the remaining sources still hold.
 */
function publishedGates(root: string): (id: string) => boolean {
  const names = new Set<string>();
  try {
    for (const id of inventoryGateIds(readFileSync(join(root, "docs", "workflow", "GATE_INVENTORY.md"), "utf8"))) {
      names.add(id);
    }
  } catch {}
  try {
    // The crate's own module, read as committed source: `GATE_NAMES` is what the
    // package publishes, so a project that carries no `scripts/` tree still
    // resolves the receipt gates (issue #858 — this used to read the project's
    // retired forwarder, and answered nothing anywhere else).
    const block = readPackageResource("src/audit-pr-gate/index.ts").match(
      /export const GATE_NAMES = Object\.freeze\(\[([^\]]*)\]/su,
    );
    if (block) for (const m of block[1].matchAll(/"([^"]+)"/gu)) names.add(m[1]);
  } catch {}
  try {
    for (const entry of readdirSync(join(root, "skills"), { withFileTypes: true })) {
      if (entry.isDirectory()) names.add(entry.name);
    }
  } catch {}
  try {
    for (const file of readdirSync(join(root, "scripts"))) {
      const m = file.match(/^(.+)\.mjs$/u);
      if (m) names.add(m[1].replace(/\.test$/u, ""));
    }
  } catch {}
  return (id: string) => names.has(id);
}

/**
 * A `log` refusal: the renderer writes nothing, so the line says what it is and
 * the receipt still reaches stdout — a machine caller parses the JSON, not the
 * message. Exit 2, the crate's refusal code.
 */
function logRefuse(reason: string, receipt?: unknown): never {
  process.stderr.write(`LOG REFUSAL — ${reason}\n`);
  if (receipt) process.stdout.write(`${JSON.stringify(receipt)}\n`);
  process.stderr.write(`${helpPointer("log")}\n`);
  process.exit(2);
}

const RELAY_USAGE = `usage: agentic-workflow relay <check|budget|tiers|obligations|closeout> <unit> [--repo <dir>] [--packet <dir>] [--global <file>] [--project <file>]
  check        validate the packet: documents, charter pointer, baton grammar, verdict grammar,
               and—on a Complete verdict—the review-receipt boundary; prints the pending
               leg's dispatch: reference (unresolved — <reason> when its route holds none)
  budget       measure the leg handover (charter + baton) against the declared ceiling
  tiers        resolve each leg's model reference: the tier comes from the bundled catalog
               (src/runner/catalog.json), the reference through the fail-closed chain
  obligations  verify the unit's obligations ledger is closed
  closeout     the lane's close-out ladder: the receipt verdict plus the → Next: block
  <unit>       an NN-slug unit token, or a unit directory path
  --repo       read the workspace from this directory (default: this project)
  --packet     read the packet from this directory instead of .agentic-workflow/relays/<slug>
  --global     tiers, check: read the global routing config from this file — the same file
               the pi host resolves as <agentDir>/pi-agentic-workflow.json5 (a missing route
               is a refusal, never an inherited model)
  --project    tiers, check: read the project routing config from this file
               (.pi/pi-agentic-workflow.json5 beside the project)
`;

/**
 * Walk up from a unit doc to the repo root until the default index exists; null
 * when no ancestor carries it.
 */
/** Strip the docs root from a published index path (`docs/X/Y.md` → `X/Y.md`). */
function relativeToDocs(index: string): string {
  return index.replace(/^docs\//, "");
}

/**
 * The index this tree carries, resolved by the shared reader so the documented
 * rollback lever applies here exactly as it does everywhere else: the reader
 * decides which path is readable, and a tree that carries only the pre-move
 * path while the window is closed is refused with its pointer at the new home.
 * Returns `{ direct, index }`: the path a caller passed explicitly (never
 * resolved through the tree) and the walked-up index path.
 *
 * @param {string} docPath — the unit doc the walk starts from
 * @param {string|undefined} direct — `--roadmap`/`--index`, already read
 */
function resolveIndex(docPath: string, direct: string | undefined): { direct: string | null; index: string | null } {
  if (direct !== undefined) return { direct: resolve(direct), index: null };
  const source = resolveRoadmapSource({ exists: (relative) => findUpIndex(docPath, relative) !== null });
  return { direct: null, index: source === null ? null : findUpIndex(docPath, source.path) };
}

function findUpIndex(docPath: string, relativeIndex: string): string | null {
  let dir = dirname(docPath);
  for (;;) {
    const candidate = join(dir, relativeIndex);
    if (existsSync(candidate)) return candidate;
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

// ── journal — the fragment carrier's forge-free CLI (issue #405) ─────────

function journalRefuse(reason: string): never {
  process.stderr.write(`JOURNAL REFUSAL — ${reason}\n`);
  process.stderr.write(`${helpPointer("journal")}\n`);
  process.exit(2);
}

/** The journal flags, parsed locally: parseArgs stays untouched for the other commands. */
function parseJournalArgs(args: string[]): { flags: Record<string, string>; positions: string[] } {
  const flags: Record<string, string> = {};
  const positions: string[] = [];
  for (let i = 0; i < args.length; i += 1) {
    if (args[i].startsWith("--") && i + 1 < args.length && !args[i + 1].startsWith("--")) {
      flags[args[i].slice(2)] = args[i + 1];
      i += 1;
    } else {
      positions.push(args[i]);
    }
  }
  return { flags, positions };
}

// ── Router ───────────────────────────────────────────────────────────────

// ── doc — retrieval + half-A positional entry point (units 65 and #366) ─

/** A typed selector-resolution failure is a refusal: exit 2, stdout empty.
 *  The detail line carries exactly one `doc:` prefix — a message that already
 *  names the tool keeps its own text, it never doubles the prefix (S11). */
function docRefuse(code: string, message: string): never {
  process.stderr.write(`DOC REFUSAL — ${code}\n`);
  if (message) process.stderr.write(`doc: ${String(message).replace(/^doc:\s*/, "")}\n`);
  process.stderr.write(`${helpPointer("doc")}\n`);
  process.exit(2);
}

/**
 * The one-line summary a `doc` run reports to the feedback channel (issue #424):
 * what the envelope already carries, phrased for a reader rather than a parser.
 * The envelope stays the machine receipt (S7) — this adds no field to it.
 */
function docSummary(envelope: any): string {
  const sync = envelope.store?.lastSync;
  if (sync) {
    return `${sync.files_scanned} files scanned, ${sync.files_changed} changed, ${sync.files_deleted} deleted · ${envelope.store.chunks} chunks`;
  }
  if (envelope.command === "status") {
    return `${envelope.store?.files ?? 0} files · ${envelope.store?.chunks ?? 0} chunks`;
  }
  if (envelope.store?.embedded !== undefined) {
    return `${envelope.store.files} files · ${envelope.store.chunks} chunks · ${envelope.store.embedded} embedded`;
  }
  return `${envelope.results.length} result(s)`;
}

/** The seam an appended block needs at the section's end: a block boundary, so
 *  the text never glues to the previous line nor to the next heading. */
function appendSeam(body: string): string {
  if (body.endsWith("\n\n")) return body;
  if (body.endsWith("\n")) return `${body}\n`;
  return `${body}\n\n`;
}

/** The half-A branch executor. Resolution and replacement reads happen
 *  before any write, so a refusal leaves the file byte-identical. */
interface DocopGrammarLike {
  branch: "docop";
  op: string | undefined;
  file: string | null;
  section: string | null;
  replacement: string | null;
  set: string | null;
  append: string | null;
  out: string | null;
  json: boolean;
  dryRun: boolean;
}

async function runDocOpPositional(g: DocopGrammarLike): Promise<void> {
  const { relativeDocPath, resolveSectionRef } = await import("../src/doc/docops.ts");
  const readSource = (): string => {
    if (g.file === "-") return readFileSync(0, "utf8") as string;
    try {
      return readFileSync(g.file as string, "utf8") as string;
    } catch (e) {
      if (e instanceof CliExit) throw e;
      throw new Error(`cannot read the document (${g.file}): ${(e as Error).message}`);
    }
  };
  if (g.op === "read") {
    if (g.file === "-" && g.section !== null && (g.section as string).includes("#")) {
      throw new Error(
        "a path-qualified section id needs a real document path — with `--file -` use the heading title or its bare slug",
      );
    }
    const source = readSource();
    const receipt: { ok: boolean; command: string; path: string | null; section: unknown; bytes: number } = { ok: true, command: "read", path: g.file, section: null, bytes: 0 };
    let output: string;
    if (g.section === null) {
      output = source;
      receipt.bytes = Buffer.byteLength(source);
    } else {
      const section = resolveSectionRef(source, relativeDocPath(g.file as string), g.section);
      output = source.slice(section.start, section.end);
      receipt.section = { id: section.id, title: section.title, depth: section.depth, lines: section.lines };
      receipt.bytes = Buffer.byteLength(output);
    }
    if (g.json) process.stdout.write(JSON.stringify(receipt) + "\n");
    else process.stdout.write(output);
    return;
  }
  if (g.op === "edit") {
    const source = readFileSync(g.file as string, "utf8") as string;
    const bodySource = g.replacement ?? g.set ?? g.append;
    const bodyMode = g.set !== null ? "set" : g.append !== null ? "append" : "replacement";
    let text;
    try {
      // `--replacement` names a file; `--set`/`--append` carry their text and
      // read stdin only for `-`.
      text =
        bodySource === "-"
          ? (readFileSync(0, "utf8") as string)
          : bodyMode === "replacement"
            ? (readFileSync(bodySource as string, "utf8") as string)
            : (bodySource as string);
    } catch (e) {
      if (e instanceof CliExit) throw e;
      throw new Error(`cannot read the body source (${bodySource}): ${(e as Error).message}`);
    }
    const section = resolveSectionRef(source, relativeDocPath(g.file as string), g.section);
    // Both text spellings ride the one splice primitive: `--set` places its text
    // where the section was, `--append` places it after the section's own bytes as
    // its own block (never glued to the next heading).
    const result =
      bodyMode === "append"
        ? source.slice(0, section.start) +
          appendSeam(source.slice(section.start, section.end)) +
          (text.endsWith("\n") ? text : `${text}\n`) +
          source.slice(section.end)
        : source.slice(0, section.start) + text + source.slice(section.end);
    if (!g.dryRun) {
      try {
        writeFileSync(g.file as string, result);
      } catch (e) {
        if (e instanceof CliExit) throw e;
        docRefuse("WRITE", `cannot write the document (${g.file}): ${(e as Error).message}`);
      }
    }
    const receipt = {
      ok: true,
      command: "edit",
      path: g.file,
      section: { id: section.id, title: section.title, depth: section.depth, lines: section.lines },
      bytesBefore: Buffer.byteLength(source),
      bytesAfter: Buffer.byteLength(result),
    };
    if (g.json) process.stdout.write(JSON.stringify(receipt) + "\n");
    else if (g.dryRun) process.stdout.write(result);
    else console.log(`doc edit: ${bodyMode === "append" ? "appended to" : "replaced"} ${g.section} in ${g.file} (lines ${section.lines[0]}-${section.lines[1]})`);
    return;
  }
  if (g.op === "index") {
    const { runDocIndex } = await import("../src/doc/structure.ts");
    await runDocIndex(g as Parameters<typeof runDocIndex>[0], { rootDir: process.cwd() });
    return;
  }
}

const CONFIG_USAGE = `agentic-workflow config — the unified config CLI (issue #427)

Usage:
  agentic-workflow config get <path>                [--scope global|project|resolved]
  agentic-workflow config set <path> <value>        [--scope global|project]
  agentic-workflow config list                      [--scope global|project|resolved] [--category feature|pi]
  agentic-workflow config show                      [--json]
  agentic-workflow config validate                  [--scope global|project|both] [--sanitize] [--no-warn-unknown]
  agentic-workflow config init                      [--scope global|project]
  agentic-workflow config reset <path>              [--scope global|project]
  agentic-workflow config default                   [--scope global|project|both] [--no-backup]
  agentic-workflow config schema

Options:
  --project <dir>       Project root (default: cwd).
  --global-dir <dir>    Global scope directory (default: $PI_CODING_AGENT_DIR or ~/.pi/agent).
  --json                Machine receipt.
  --sanitize            validate: write the file back with every unknown key and every
                        value that no longer validates dropped.
  --no-backup           config default: skip the <file>.bak-<timestamp> copy.

Files:
  A config lives at <stem>.json, <stem>.jsonc or <stem>.json5 — the first existing
  candidate wins (json → jsonc → json5). A new file is created as <stem>.json5 and a
  write always lands in the file that already exists.
`;

function parseConfigArgs(args: string[]): { flags: { json: boolean; sanitize: boolean; noWarnUnknown: boolean; help: boolean; backup: boolean; scope: string | undefined; category: string | undefined; projectDir: string; globalDir: string | undefined }; positional: string[] } {
  const flags = { json: false, sanitize: false, noWarnUnknown: false, help: false, backup: true, scope: undefined as string | undefined, category: undefined as string | undefined, projectDir: process.cwd(), globalDir: undefined as string | undefined };
  const positional: string[] = [];
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    const take = (name: string): string | undefined => {
      if (arg === `--${name}`) return args[++index];
      if (arg.startsWith(`--${name}=`)) return arg.slice(name.length + 3);
      return undefined;
    };
    const scope = take("scope");
    if (scope !== undefined) { flags.scope = scope; continue; }
    const category = take("category");
    if (category !== undefined) { flags.category = category; continue; }
    const project = take("project") ?? take("dir");
    if (project !== undefined) { flags.projectDir = project; continue; }
    const globalDir = take("global-dir");
    if (globalDir !== undefined) { flags.globalDir = globalDir; continue; }
    if (arg === "--json") flags.json = true;
    else if (arg === "--sanitize") flags.sanitize = true;
    else if (arg === "--no-warn-unknown") flags.noWarnUnknown = true;
    else if (arg === "--no-backup") flags.backup = false;
    else if (arg === "--help" || arg === "-h") flags.help = true;
    else positional.push(arg);
  }
  return { flags, positional };
}

function configRefusal(message: string, issues: Array<{ path: string; message: string }> | undefined, json: boolean): never {
  process.stderr.write(`CONFIG REFUSAL — ${message}\n`);
  for (const issue of issues ?? []) process.stderr.write(`  ${issue.path}: ${issue.message}\n`);
  if (/^unknown config operation/u.test(message)) process.stderr.write(`Legal operations: ${(HELP_REGISTRY.config.ops ?? []).join(", ")}\n`);
  if (json) process.stdout.write(`${JSON.stringify({ ok: false, service: "config", message, issues: issues ?? [] })}\n`);
  process.stderr.write(`${helpPointer("config")}\n`);
  process.exit(2);
}


/** Install the synchronous stdout writer on the real process stdout (CLI entry only). */
export function installSynchronousStdout(): void {
  process.stdout.write = ((chunk: any, encoding?: any, callback?: any) => {
    const onWritten = typeof encoding === "function" ? encoding : callback;
    const bytes = Buffer.isBuffer(chunk)
      ? chunk
      : ArrayBuffer.isView(chunk)
        ? Buffer.from(chunk.buffer, chunk.byteOffset, chunk.byteLength)
        : Buffer.from(String(chunk), (typeof encoding === "string" ? encoding : "utf8") as BufferEncoding);
    const deadline = Date.now() + 30000;
    let offset = 0;
    while (offset < bytes.length) {
      try {
        offset += writeSync(1, bytes, offset, bytes.length - offset);
      } catch (error) {
        if (error instanceof CliExit) throw error;
        if ((error as NodeJS.ErrnoException).code === "EPIPE") break;
        if ((error as NodeJS.ErrnoException).code === "EAGAIN" || (error as NodeJS.ErrnoException).code === "EWOULDBLOCK") {
          // A full pipe with a non-blocking descriptor: wait for the reader, then
          // retry. The bound keeps a reader that never drains from hanging the run.
          if (Date.now() > deadline) throw error;
          Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1);
          continue;
        }
        throw error;
      }
    }
    if (onWritten) onWritten();
    return true;
  }) as unknown as typeof process.stdout.write;
}


/** Write one captured chunk to a caller-supplied io sink through the shapes a
 *  suite or caller naturally passes: a Node stream, a function, an array or any
 *  object exposing write/push. */
function sinkWrite(sink: any, chunk: any, encoding: any, callback?: any): boolean {
  const text = typeof chunk === "string" ? chunk : Buffer.from(chunk).toString("utf8");
  const done = typeof encoding === "function" ? encoding : callback;
  let result = true;
  if (typeof sink === "function") {
    result = sink(chunk, encoding, callback) ?? true;
  } else if (Array.isArray(sink)) {
    sink.push(text);
  } else if (sink && typeof sink.write === "function") {
    result = sink.write(chunk, encoding, callback) ?? true;
  } else if (sink && typeof sink.push === "function") {
    sink.push(chunk);
  }
  if (done && typeof done === "function" && sink !== undefined) {
    const writesStream = sink && typeof sink.write === "function";
    if (!writesStream) done(null);
  }
  return result !== false;
}

/**
 * The in-process CLI dispatch seam (issue #1008 B1): run one argv vector with
 * capturable io and answer the exit code instead of terminating the process.
 * The bin at the bottom is a thin wrapper binding process.argv / process.stdout /
 * process.exitCode to this function; suites call run() in-process and keep the
 * exact same CLI-boundary assertions (exit code + stdout block).
 *
 * @param {string[]} [argv] arguments after the program name
 * @param {object} [io] { stdout, stderr, cwd, env, stdin } — any sink shape
 * @returns {Promise<number>} the exit code the CLI would exit with
 */
/** Writes issued inside one seam run — the guard that keeps foreign stdout (a host's reporter) outside the capture. */
const seamWriteContext = new AsyncLocalStorage<boolean>();

export async function run(rawArgv: string[] = process.argv.slice(2), io: CliIo = process as unknown as CliIo): Promise<number> {
  let exitCode = 0;
  const out: any = io && io.stdout !== undefined ? io.stdout : process.stdout;
  const err: any = io && io.stderr !== undefined ? io.stderr : process.stderr;
  const customIo = (out as unknown) !== process.stdout || (err as unknown) !== process.stderr;
  const writeOut = (chunk: any, encoding?: any, callback?: any) => sinkWrite(out, chunk, encoding, callback);
  const writeErr = (chunk: any, encoding?: any, callback?: any) => sinkWrite(err, chunk, encoding, callback);
  // A write is captured only when it happens inside this run's async context: a
  // host's own stdout traffic (node:test's reporter stream under node --test)
  // never becomes part of the machine receipt the seam captures.
  const guardedWriteOut = (chunk: any, encoding?: any, callback?: any) =>
    seamWriteContext.getStore() === true ? writeOut(chunk, encoding, callback) : originalOut.call(process.stdout, chunk, encoding, callback);
  const guardedWriteErr = (chunk: any, encoding?: any, callback?: any) =>
    seamWriteContext.getStore() === true ? writeErr(chunk, encoding, callback) : originalErr.call(process.stdout, chunk, encoding, callback);
  const originalOut: typeof process.stdout.write = process.stdout.write;
  const originalErr: typeof process.stderr.write = process.stderr.write;
  const originalExit = process.exit;
  const originalLog = console.log;
  const originalError = console.error;
  const originalWarn = console.warn;
  const originalInfo = console.info;
  const originalCwd = process.cwd();
  const originalExitCode = process.exitCode;
  let originalEnv: NodeJS.ProcessEnv | null = null;
  process.exitCode = 0;
  if (customIo) {
    process.stdout.write = guardedWriteOut;
    process.stderr.write = guardedWriteErr;
    const consoleWrite = (sink: (text: string) => void) => (...args: unknown[]) => { sink(`${formatUtil(...args)}\n`); };
    console.log = consoleWrite(writeOut);
    console.info = consoleWrite(writeOut);
    console.error = consoleWrite(writeErr);
    console.warn = consoleWrite(writeErr);
  }
  process.exit = ((code?: number | string) => { throw new CliExit(code ?? 0); }) as unknown as typeof process.exit;
  if (io && typeof io.cwd === "string" && io.cwd !== originalCwd) process.chdir(io.cwd);
  if (io && io.env) {
    // A fixture's PATH shim (a gh/git probe bin ahead of the real PATH) must reach
    // the command the same way a spawned child would inherit it. Swap the ambient
    // environment for the run and restore it in finally — the sensor suite reads
    // PATH to resolve shims, so a leak here would corrupt sibling fixtures.
    originalEnv = { ...process.env };
    for (const key of Object.keys(process.env)) if (!(key in io.env)) delete process.env[key];
    Object.assign(process.env, io.env);
  }
  try {
    return await seamWriteContext.run(true, async () => {
    // The tier flags are consumed before any command's grammar runs (issue #424):
    // every grammar downstream is closed, so `doc` would call `--debug` an unknown
    // flag. One strip here makes the tiers universal.
    const { tier: feedbackTier, args: argv } = parseFeedbackArgs(rawArgv);
    let command = argv[0];
    activeCommand = typeof command === "string" ? command : "";
    let restArgs = argv.slice(1);

    // `--help`/`-h` on any declared subcommand prints that subcommand's block and
    // exits 0 — help is a question, never a failure. This arm runs before the
    // subcommand's own grammar so a `--help` beside other flags — or beside a
    // positional like `unit-doc <slug> create --help` — still answers rather
    // than refusing the flags it was asked alongside or falling through to the
    // op that would write (fix #1002 S5). A nested op that owns its own help
    // (`telemetry merge-install --help`) is that op's question: the first
    // positional naming one of the subcommand's declared ops keeps the handler
    // in charge, so its own usage block still answers.
    const declaredOps: readonly string[] = HELP_REGISTRY[command]?.ops ?? [];
    const ownOpHelp = restArgs.length > 0 && declaredOps.includes(restArgs[0] as string);
    if ((restArgs.includes("--help") || restArgs.includes("-h")) && HELP_REGISTRY[command] && !ownsItsHelp(command) && !ownOpHelp) {
      process.stdout.write(renderSubcommandHelp(command));
      process.exit(0);
    }
    /**
     * The usage line, printed when no subcommand is named. It is generated from the
     * registry's composed name set (issue #859 AC7): the subcommand list is
     * enumerated where it dispatches, never hand-listed — the bin's usage literal
     * was the one hand-maintained copy and this line supersedes it. A registered
     * extension's name reaches the line the day it registers, because the
     * enumeration is the seam's own answer; that is why this prints after the
     * loader rather than before it.
     */
    function printUsageLine() {
      console.error(
        `usage: bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "\${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") <${composedHelpNames().join("|")}> [--debug|--profile] ...\n` +
          "       (bin: agentic-workflow · pin: the `runner-contract` skill's references/RUNNER.md · the scope-less `npx agentic-workflow` is a 0.0.0 placeholder, never this package)",
      );
      console.error(helpPointer());
    }

    /**
     * The process-wide feedback channel: one attachment covers every subcommand
     * (the editor services below and the runner family through `RUNNER_COMMANDS`).
     * It announces itself only once the run passes the threshold, and reports the
     * exit in the closing line — nothing here touches stdout.
     */
    const feedback = createFeedback({
      tier: feedbackTier,
      subject: `agentic-workflow ${command}`,
      quiet: restArgs.includes("--quiet"),
      ...(customIo ? { write: (line) => { writeErr(`${line}\n`); }, register: () => {} } : {}),
    });
    feedback.attach();
    /**
     * Load the project's consented extensions before dispatch (issue #859 P2). The
     * loader never throws: a project that never opted in pays one config read and
     * the shipped surface answers byte-identically. What it found is a diagnostic,
     * so it lands on stderr through the feedback channel (IR12) — stdout stays the
     * machine receipt either way.
     */
    const extensionSession = await registerProjectExtensions();
    if (extensionSession.notice) feedback.detail(extensionSession.notice);
    if (!command) {
      printUsageLine();
      process.exit(1);
    }
    // The help grammar runs after the loader: a consented extension registers its
    // row into the same namespace, and `help` must answer for it the day it loads.
    // A row the seam owns but this file does not fall through to dispatch, because
    // the extension is the only owner of its own grammar.
    if (command === "help" || command === "--help" || command === "-h") {
      const target = restArgs.find((arg) => !arg.startsWith("-"));
      const wantsJson = restArgs.includes("--json");
      const selfDoor = !wantsJson && restArgs.some((arg) => arg === "--help" || arg === "-h");
      const door = target ?? (selfDoor ? "help" : undefined);
      if (door && helpRow(door) === undefined) {
        const candidates = suggestSubcommands(door);
        process.stderr.write(`Unknown subcommand: ${door}${candidates.length ? ` — did you mean ${candidates.join(" or ")}?` : ""}\n`);
        process.stderr.write(`${helpPointer()}\n`);
        process.exit(1);
      }
      if (wantsJson) {
        process.stdout.write(`${JSON.stringify(helpEnvelope(door), null, 2)}\n`);
        process.exit(0);
      }
      if (door && ownsItsHelp(door)) {
        command = door;
        restArgs = ["--help"];
      } else if (door && HELP_REGISTRY[door]) {
        process.stdout.write(renderSubcommandHelp(door));
        process.exit(0);
      } else if (!door) {
        process.stdout.write(renderHelpIndex());
        process.exit(0);
      } else {
        // A registered extension's row: the subject is the extension, which is the
        // only owner of its own grammar. `help <extension>` asks it for `--help`
        // exactly as `help <shipped> --help` does.
        command = door;
        restArgs = ["--help"];
      }
    }
    const parsed = parseArgs(restArgs);
    const rawArgs = parsed.args;
    switch (command) {
      // ── telemetry — the manual reconstruction of the session samples (#624) ──
      // and the merge driver's installation gate (#630).
      case "telemetry": {
        // `telemetry commit` (issue #727): the machine-owned ledger's one command —
        // the point the pi teardown spawns and a skills-only install can type.
        if (restArgs[0] === "commit") {
          const { main } = await import("../src/telemetry/commit.ts");
          process.exit(main(restArgs.slice(1)));
          break;
        }
        if (restArgs[0] === "merge-install") {
          const { main } = await import("../src/telemetry/merge-install.ts");
          process.exit(main(restArgs.slice(1)));
          break;
        }
        // `telemetry hook-install` (issue #1030 S2): the pre-commit capture net's
        // per-clone installer.
        if (restArgs[0] === "hook-install") {
          const { main } = await import("../src/telemetry/hook-install.ts");
          process.exit(main(restArgs.slice(1)));
          break;
        }
        // `telemetry query` / `telemetry export` (issue #855): the analytics read
        // over the same corpus the sinks write, filtered and grouped.
        if (restArgs[0] === "query" || restArgs[0] === "export") {
          const { main } = await import("../src/telemetry/query.ts");
          process.exit(main(restArgs));
          break;
        }
        const { main } = await import("../src/telemetry/reconstruct.ts");
        process.exit(main(restArgs));
        break;
      }

      // ── runner — the programmatic runner choice (issue #555) ─────────────
      case "runner": {
        const { run: runRunnerService } = await import("../src/runner/runner.ts");
        process.exit(runRunnerService(restArgs));
        break;
      }

      // ── fullauto-merge — the audited, forge-agnostic merge (unit 554) ────
      case "fullauto-merge": {
        const { main } = await import("../src/fullauto-merge.ts");
        process.exit(main(restArgs));
        break;
      }

      // ── git-identity-check — Layer 2's commit half (issue #514, unit 554) ─
      case "git-identity-check": {
        const { main } = await import("../src/guard/git-identity.ts");
        process.exit(main(restArgs));
        break;
      }

      // ── turn-contract — the canonical turn contract (feature 52, unit 554) ─
      case "turn-contract": {
        const { main } = await import("../src/turn-contract.ts");
        process.exit(main(restArgs));
        break;
      }

      // ── guard-command — the platform adapters' one decision (unit 554) ──
      case "guard-command": {
        const { main } = await import("../src/guard/command.ts");
        process.exit(main(restArgs));
        break;
      }

      // ── relay — the lane's offline half of pi-web's packet contract ──────
      case "relay": {
        const { fileURLToPath } = await import("node:url");
        const { readFileSync } = await import("node:fs");
        const { join, resolve } = await import("node:path");
        const { RelayUsageError, parseRelayArgs, runRelayMode } = await import("../src/relay/Packet.ts");
        const { parseRoutingConfigText } = await import("../src/relay/config-text.ts");
        // The workspace and the two manifests are re-pointable, because a packet
        // validator has to run over a throwaway copy instead of the tracked tree
        // (the retired `scripts/` forwarder's documented escape hatch, moved here
        // with the command — issue #858). `--repo` still wins over the environment.
        const rootDir = process.env.RELAY_PACKET_REPO ? resolve(process.env.RELAY_PACKET_REPO) : resolve(process.cwd());
        const DEFAULT_CATALOG = packageResourcePath("src/runner/catalog.json");
        const DEFAULT_BUDGETS = join(rootDir, "docs", "workflow", "SKILL_CONTEXT_BUDGETS.json");
        const catalogPath = process.env.RELAY_PACKET_CATALOG ? resolve(process.env.RELAY_PACKET_CATALOG) : DEFAULT_CATALOG;
        const budgetsPath = process.env.RELAY_PACKET_BUDGETS ? resolve(process.env.RELAY_PACKET_BUDGETS) : DEFAULT_BUDGETS;
        // A re-pointed manifest is named by where it actually is; the shipped
        // defaults keep the published labels, so a default run prints the same block
        // it always printed.
        const labelFor = (envValue: string | undefined, path_: string, fallback: string): string => (envValue ? displayRel(process.cwd(), path_) : fallback);
        let argv;
        try {
          argv = parseRelayArgs(restArgs, { defaultWorkspace: rootDir });
        } catch (e) {
          if (e instanceof CliExit) throw e;
          if (!(e instanceof RelayUsageError)) throw e;
          process.stderr.write(`RELAY REFUSAL — ${(e as Error).message}\n`);
          process.stderr.write(RELAY_USAGE);
          process.stderr.write(`${helpPointer("relay")}\n`);
          process.exit(2);
        }
        let result;
        const configText = async (file: string | null, scope: string): Promise<string | null> => {
          if (file === null) return null;
          try {
            const text = readFileSync(resolve(file), "utf8");
            // The routing configs are declared JSON5 stems (issue #740): pi's own
            // reader is the schema package's parseJsonc (comments allowed), so the
            // relay reads the same file the host reads — fail closed otherwise.
            const parsed = await parseRoutingConfigText(text);
            if (!parsed.ok) {
              process.stderr.write(`RELAY REFUSAL — ${scope} config is not valid JSON: ${parsed.message}\n`);
              process.stderr.write(`${helpPointer("relay")}\n`);
              process.exit(2);
            }
            return JSON.stringify(parsed.value);
          } catch (error) {
            if (error instanceof CliExit) throw error;
            // Present-but-unreadable is never "unconfigured": reading it as absent
            // would let a leg inherit the conductor's model, the defect #798 reports.
            process.stderr.write(`RELAY REFUSAL — ${scope} config is present but unreadable: ${error instanceof Error ? error.message : String(error)}\n`);
            process.stderr.write(`${helpPointer("relay")}\n`);
            process.exit(2);
          }
        };
        try {
          result = await runRelayMode({
            ...argv,
            globalText: await configText(argv.globalPath, "global"),
            projectText: await configText(argv.projectPath, "project"),
            // The catalog ships with the runner (feature 91): a project that installed
            // the package has no `scripts/` tree, and the tiers the relay names are the
            // ones this bin reads.
            catalogPath,
            catalogLabel: labelFor(process.env.RELAY_PACKET_CATALOG, catalogPath, "packages/agentic-workflow/src/runner/catalog.json"),
            budgetsPath,
            budgetsLabel: labelFor(process.env.RELAY_PACKET_BUDGETS, budgetsPath, "docs/workflow/SKILL_CONTEXT_BUDGETS.json"),
          });
        } catch (e) {
          if (e instanceof CliExit) throw e;
          if (!(e instanceof RelayUsageError)) throw e;
          process.stderr.write(`RELAY REFUSAL — ${(e as Error).message}\n`);
          process.stderr.write(`${helpPointer("relay")}\n`);
          process.exit(2);
        }
        process.stdout.write(`${result.lines.join("\n")}\n`);
        process.exit(result.exit);
        break;
      }

      // ── resolve-passes — the spawned-pass model resolution (issue #201) ──
      case "resolve-passes": {
        const { readFileSync } = await import("node:fs");
        const { resolve } = await import("node:path");
        const { resolvePasses, PassesError, DEFAULT_REVIEW_COMMAND } = await import("../src/passes/resolve.ts");
        // Its own flag parser: the shared parseArgs only knows the receipt
        // flags, and an unknown flag here is a usage refusal, not a positional.
        const flags: Record<string, string> = {};
        for (let i = 0; i < restArgs.length; i++) {
          const arg = restArgs[i];
          if (arg === "--global" || arg === "--project" || arg === "--command") {
            if (i + 1 >= restArgs.length) {
              sensorRefuse("PASSES", `${arg} requires a value`);
            }
            flags[arg.slice(2)] = restArgs[++i];
          } else {
            sensorRefuse("PASSES", `unknown argument "${arg}" (usage: resolve-passes [--global <path>] [--project <path>] [--command <name>])`);
          }
        }
        const readText = (path: string | undefined, scope: string): string | null => {
          if (path === undefined) return null;
          let text;
          try {
            text = readFileSync(resolve(path), "utf8");
          } catch (error) {
            if (error instanceof CliExit) throw error;
            sensorRefuse("PASSES", `${scope} config is present but unreadable: ${error instanceof Error ? error.message : String(error)}`);
          }
          return text;
        };
        let receipt;
        try {
          receipt = resolvePasses({
            globalText: readText(flags.global, "global"),
            projectText: readText(flags.project, "project"),
            command: flags.command ?? DEFAULT_REVIEW_COMMAND,
          });
        } catch (e) {
          if (e instanceof CliExit) throw e;
          if (!(e instanceof PassesError)) throw e;
          process.stderr.write(`PASSES REFUSAL — ${(e as Error).message}\n`);
          process.stderr.write(`${helpPointer("resolve-passes")}\n`);
          process.exit(2);
        }
        process.stdout.write(`${JSON.stringify(receipt, null, 2)}\n`);
        process.exit(0);
        break;
      }

      // ── verify — the document verifier, distinct from the edit writer (issue #260) ──
      case "verify": {
        const { readFileSync } = await import("node:fs");
        const { join, resolve, dirname } = await import("node:path");
        const { spawnSync } = await import("node:child_process");
        const { verifyUnitDoc } = await import("../src/verify/Verify.ts");
        const { readUnitDocs } = await import("../src/edit/Fences.ts");
        const positional = [];
        for (const arg of restArgs) {
          if (arg === "--no-git") continue; // skip the receipt-sha resolution (no repo context)
          else if (arg.startsWith("--")) sensorRefuse("VERIFY", `unknown argument "${arg}" (usage: verify <unit-doc-path> [--no-git])`);
          else positional.push(arg);
        }
        if (positional.length !== 1) {
          sensorRefuse("VERIFY", `expected exactly one unit-doc path (usage: verify <unit-doc-path> [--no-git])`);
        }
        const docPath = resolve(positional[0]);
        let text;
        try {
          text = readFileSync(docPath, "utf8");
        } catch (error) {
          if (error instanceof CliExit) throw error;
          sensorRefuse("VERIFY", `unit doc is present but unreadable: ${error instanceof Error ? error.message : String(error)}`);
        }
        // headExists wires the fabricated-receipt check to the containing repo:
        // a receipt naming a commit the repo does not hold attests nothing.
        const headExists: ((sha: string) => boolean) | null = restArgs.includes("--no-git")
          ? null
          : (sha: string) =>
              spawnSync("git", ["-C", dirname(docPath), "cat-file", "-e", `${sha}^{commit}`], {
                stdio: "ignore",
              }).status === 0;
        // Tree cross-checks (issue #227): repo context decides both claims, so
        // `--no-git` (no repo context) skips them exactly like the sha resolution.
        let pathExists: ((p: string) => boolean) | null = null, rootHasDir: ((seg: string) => boolean) | null = null, gateKnown: ((id: string) => boolean) | null = null;
        if (headExists !== null) {
          const root =
            spawnSync("git", ["-C", dirname(docPath), "rev-parse", "--show-toplevel"], { encoding: "utf8" }).stdout.trim()
            || dirname(docPath);
          const tree = collectTree(root);
          pathExists = (p) => tree.has(p);
          rootHasDir = (seg) => tree.has(seg);
          gateKnown = publishedGates(root);
        }
        const result = verifyUnitDoc({ text, path: docPath, headExists, now: null, pathExists, rootHasDir, gateKnown, siblings: readUnitDocs(dirname(docPath)) });
        if (!result.ok) {
          process.stderr.write(
            `VERIFY REFUSAL — ${result.violations.length} violation(s)\n` +
              result.violations.map((v) => `  ${v.code}: ${v.message}`).join("\n") +
              "\n",
          );
          process.stderr.write(`${helpPointer("verify")}\n`);
          process.exit(2);
        }
        process.stdout.write(`VERIFY PASS — ${JSON.stringify({ ...result, violations: [] }, null, 2)}\n`);
        process.exit(0);
        break;
      }

      // ── charter — the engineering interview's landing and bank check (unit 556) ──
      case "charter": {
        const { run: runCharter } = await import("../src/charter/interview.ts");
        // The interview itself is prose (the answers are a conversation); this is the
        // deterministic half: where an answer lands (`state`/`land`) and whether a
        // question earned its place (`check`). `land` is the only writer.
        process.exit(runCharter(restArgs));
        break;
      }

      // ── elicitation — the pre-spec before triage (feature 526) ──
      case "elicitation": {
        const { run: runElicitation } = await import("../src/elicitation/prespec.ts");
        // Layer 0 of the input path: a checklist fills what the request, the tree and
        // the docs already answer, and only what survives becomes one question. This
        // is the artifact's own check — it validates the bank's cells and a pre-spec
        // against them, refuses nothing a transition depends on, and writes nothing.
        process.exit(runElicitation(restArgs));
        break;
      }

      // ── materialize — declared boundaries become project-local enforcement (unit 557) ──
      case "materialize": {
        // The interview records the team's answer; this service turns a `prose-only`
        // boundary into a recorded outcome and refuses to let one stay prose. `apply`
        // is the only writer, and it needs an explicit consent. Loaded on demand: a
        // command's module cost is paid by the command that runs, never by every
        // invocation of the bin (the sensor commands start in the tens of
        // milliseconds and their budgets are measured).
        const { run: runMaterialize } = await import("../src/materialize/materialize.ts");
        process.exit(runMaterialize(restArgs));
        break;
      }

      // ── resources — the trial-envelope + admission + observation layer (issue #260) ──
      case "resources": {
        const { detectHost, ResourcesError } = await import("../src/resources/detect.ts");
        const { admitTrial } = await import("../src/resources/admit.ts");
        const { checkTrial, boundLine, parseDuration, CheckError, readPidLive } = await import("../src/resources/check.ts");
        const sub = restArgs[0];
        if (sub !== "detect" && sub !== "admit" && sub !== "check" && sub !== "bound") {
          sensorRefuse("RESOURCES", `unknown subcommand "${sub ?? ""}" (usage: resources detect [caps…] | resources admit --task <id> --expect <json> [--record-dir <dir>] | resources check --task <id> --record-dir <dir> [--elapsed <n>s|m|h] [--pid <n> [--prev-cpu <s>]] | resources bound --task <id> --cmd "<command>" [caps…])`);
        }
        const flags: Record<string, string> = {};
        const positional: string[] = [];
        // flag name → the camelCase key the code reads. `--json` is accepted where
        // the output IS a JSON receipt (detect, admit, check); `bound` prints the
        // shell envelope, so it refuses the flag instead of ignoring it silently.
        let jsonAsked = false;
        const VALUE_FLAGS = new Map([
          ["--task", "task"],
          ["--expect", "expect"],
          ["--record-dir", "recordDir"],
          ["--memory-cap", "memoryCap"],
          ["--thread-cap", "threadCap"],
          ["--parallelism", "parallelism"],
          ["--elapsed", "elapsed"],
          ["--pid", "pid"],
          ["--prev-cpu", "prevCpu"],
          ["--cmd", "cmd"],
        ]);
        for (let i = 1; i < restArgs.length; i++) {
          const arg = restArgs[i];
          if (VALUE_FLAGS.has(arg)) {
            if (i + 1 >= restArgs.length) sensorRefuse("RESOURCES", `${arg} requires a value`);
            flags[VALUE_FLAGS.get(arg) as string] = restArgs[++i];
          } else if (arg === "--json") {
            jsonAsked = true;
          } else {
            sensorRefuse("RESOURCES", `unknown argument "${arg}"`);
          }
        }
        const caps: Record<string, unknown> = {};
        if (flags.memoryCap !== undefined) caps.memoryCap = flags.memoryCap;
        if (flags.threadCap !== undefined) caps.threadCap = flags.threadCap;
        if (flags.parallelism !== undefined) {
          caps.parallelism = flags.parallelism === "serial" || flags.parallelism === "auto"
            ? flags.parallelism
            : Number(flags.parallelism);
        }
        try {
          const envelope = detectHost({ caps: Object.keys(caps).length > 0 ? caps : null });
          if (sub === "detect") {
            process.stdout.write(`${JSON.stringify(envelope, null, 2)}\n`);
            process.exit(0);
          }
          if (sub === "check") {
            if (!flags.task) sensorRefuse("RESOURCES", "check requires --task <id>");
            if (!flags.recordDir) sensorRefuse("RESOURCES", "check requires --record-dir <dir> (the admit run's record dir)");
            const elapsedSeconds = flags.elapsed !== undefined ? parseDuration(flags.elapsed) : null;
            const pid = flags.pid !== undefined
              ? { ...readPidLive(flags.pid), prevCpuSeconds: flags.prevCpu !== undefined ? Number(flags.prevCpu) : null }
              : null;
            let verdict;
            try {
              verdict = checkTrial({
                task: flags.task,
                recordDir: flags.recordDir,
                elapsedSeconds,
                pid,
              });
            } catch (e) {
              if (e instanceof CliExit) throw e;
              if (!(e instanceof CheckError)) throw e;
              sensorRefuse("RESOURCES", (e as Error).message);
            }
            // A check is information, never a refusal: within/over/unmeasurable all
            // exit 0 — the orchestrator decides on the message. Only the caller's
            // errors (unknown trial, bad duration) refused above.
            process.stdout.write(`${JSON.stringify(verdict, null, 2)}\n`);
            process.exit(0);
          }
          if (sub === "bound") {
            if (jsonAsked) {
              sensorRefuse("RESOURCES", "bound prints the systemd envelope as shell lines, not a JSON receipt — drop --json (the flag is accepted by detect, admit and check)");
            }
            if (!flags.task) sensorRefuse("RESOURCES", "bound requires --task <id>");
            if (!flags.cmd) sensorRefuse("RESOURCES", 'bound requires --cmd "<command to wrap>"');
            process.stdout.write(`${boundLine({ task: flags.task, envelope, command: flags.cmd })}\n`);
            process.exit(0);
          }
          // admit
          if (!flags.task) sensorRefuse("RESOURCES", "admit requires --task <id>");
          if (flags.expect === undefined) sensorRefuse("RESOURCES", "admit requires --expect <json>");
          let expect;
          try {
            expect = JSON.parse(flags.expect);
          } catch (error) {
            if (error instanceof CliExit) throw error;
            sensorRefuse("RESOURCES", `--expect is not valid JSON: ${error instanceof Error ? error.message : String(error)}`);
          }
          const verdict = admitTrial({
            task: flags.task,
            expect,
            envelope,
            recordDir: flags.recordDir ?? null,
          });
          if (verdict.verdict !== "allow") {
            process.stderr.write(
              `RESOURCES REFUSAL — ${verdict.reason}\n` +
                `  receipt: ${JSON.stringify(verdict.receipt)}\n`,
            );
            process.stderr.write(`${helpPointer("resources")}\n`);
            process.exit(2);
          }
          process.stdout.write(`${JSON.stringify(verdict, null, 2)}\n`);
          process.exit(0);
        } catch (e) {
          if (e instanceof CliExit) throw e;
          if (!(e instanceof ResourcesError)) throw e;
          sensorRefuse("RESOURCES", (e as Error).message);
        }
        break;
      }

      // ── doc — retrieval + half-A entry point (unit 65 D2, issue #366) ────
      case "doc": {
        const { join } = await import("node:path");
        const { parseDocArgs } = await import("../src/doc/grammar.ts");
        const { runDocOp } = await import("../src/doc/retrieval.ts");
        const { SectionLocatorError } = await import("../src/doc/section-locator.ts");
        let grammar: DocArgs;
        try {
          grammar = parseDocArgs(restArgs);
        } catch (e) {
          if (e instanceof CliExit) throw e;
          process.stderr.write(`doc: ${(e as Error).message}\n`);
          process.stderr.write(`${helpPointer("doc")}\n`);
          process.exit(1);
        }
        if ((grammar as { branch?: string }).branch === "docop") {
          try {
            await runDocOpPositional(grammar as unknown as DocopGrammarLike);
          } catch (e) {
            if (e instanceof CliExit) throw e;
            if (e instanceof SectionLocatorError) docRefuse(e.code, e.message);
            process.stderr.write(`doc: ${(e as Error).message}\n`);
            process.stderr.write(`${helpPointer("doc")}\n`);
            process.exit(1);
          }
          break;
        }
        if ((grammar as { branch?: string }).branch === "retention") {
          const retentionGrammar = grammar as unknown as { op: string | undefined; unit: string | null; allEligible: boolean; dryRun: boolean; json: boolean };
          // Issue #651: the one write path of the retention feature. Loaded on
          // demand — the retrieval half never pays for the carrier readers.
          const retention = await import("../src/retention/retention.ts");
          const root = process.cwd();
          const config = retention.readRetentionConfig({ root });
          for (const degradation of (config as { degradations?: string[] }).degradations ?? []) process.stderr.write(`doc: ${degradation}\n`);
          const receipt: any = retentionGrammar.op === "archive"
            ? retention.archiveRetention({ root, config, only: retentionGrammar.unit, allEligible: retentionGrammar.allEligible, dryRun: retentionGrammar.dryRun })
            : retention.restoreRetention({ root, config, unit: retentionGrammar.unit as string });
          for (const degradation of receipt.degradations ?? []) process.stderr.write(`doc: degradation: ${degradation}\n`);
          if (retentionGrammar.json) {
            process.stdout.write(`${JSON.stringify(receipt)}\n`);
          } else {
            if (receipt.plan !== undefined) {
              for (const row of receipt.plan.rows) {
                const trim = row.trim.length > 0 ? ` · trim ${row.trim.join(", ")}` : "";
                const blocked = row.blocked === null ? "" : ` · blocked ${row.blocked}`;
                console.log(`${row.unit} · ${row.state}${trim}${blocked}`);
              }
              for (const row of receipt.plan.out_of_scope) {
                console.log(`out of scope · ${row.unit} · ${row.state} (${row.reason})`);
              }
              console.log(`doc archive: ${receipt.plan.summary ? Object.entries(receipt.plan.summary).map(([state, count]) => `${state}=${count}`).join(" ") : "-"} · mode=${receipt.plan.mode}`);
            }
            for (const unit of receipt.archived ?? []) console.log(`archived · ${unit}`);
            for (const name of receipt.restored ?? []) console.log(`restored · ${name}`);
            for (const { unit, reason } of receipt.refused ?? []) console.log(`refused · ${unit} · ${reason}`);
          }
          if (!receipt.ok) {
            const first = receipt.refused?.[0]?.reason ?? "refused";
            // Issue #1132 Bug B: the refusal line states what the run did, never
            // a falsehood — archived units print above, so "before any byte
            // moved" survives only when nothing was archived.
            const archivedCount = receipt.archived?.length ?? 0;
            const refusedCount = receipt.refused?.length ?? 0;
            const summary = archivedCount === 0
              ? `the write path refused before any byte moved (${refusedCount} unit(s))`
              : `archived=${archivedCount} · refused=${refusedCount} (first reason: ${first})`;
            docRefuse(first, summary);
          }
          break;
        }
        let envelope: any;
        try {
          // The channel is the `doc` half of issue #424: the retrieval ops are the
          // runs long enough to look frozen, so their stages and per-file progress
          // report through it. `--quiet` mutes the regular tier (AC23) and the
          // machine receipt on stdout is untouched either way.
          envelope = await runDocOp(grammar as Parameters<typeof runDocOp>[0], { rootDir: process.cwd(), feedback });
        } catch (e) {
          if (e instanceof CliExit) throw e;
          // IO/store failures are usage/IO territory (exit 1, D3); the message
          // goes to stderr and stdout stays empty.
          process.stderr.write(`doc: ${(e as Error).message}\n`);
          process.stderr.write(`${helpPointer("doc")}\n`);
          process.exit(1);
        }
        if ((grammar as { jsonOnly?: boolean }).jsonOnly) {
          // AC8: exactly one JSON document on stdout; diagnostics on stderr.
          process.stdout.write(JSON.stringify(envelope) + "\n");
        } else if ((grammar as { quiet?: boolean }).quiet) {
          // AC23's hook spelling: --sync --quiet writes nothing on success;
          // diagnostics stay on stderr. Exit code still reports failure.
          if (envelope.ok !== true) process.stderr.write(`doc ${envelope.command}: failed\n`);
        } else {
          // A rejected request is diagnosable before the degradation line: the
          // provider's own status and body excerpt, and which chunks it cost
          // (fix #540 S4).
          if (envelope.store?.rejected) {
            const rejected = envelope.store.rejected;
            for (const failure of rejected.failures) {
              process.stderr.write(`doc: rejection: ${failure.status ?? "-"} ${failure.message}\n`);
            }
            for (const chunk of rejected.chunks) process.stderr.write(`doc: skipped: ${chunk}\n`);
            if (rejected.omitted > 0) process.stderr.write(`doc: skipped: ${rejected.omitted} more chunk(s)\n`);
          }
          for (const d of envelope.degradations) process.stderr.write(`doc: degradation: ${d}\n`);
          for (const r of envelope.results) {
            console.log(`${r.path} · ${r.section ?? "-"} · L${r.lines[0]}-${r.lines[1]} · ${r.score}`);
          }
          if (envelope.store?.lastSync) {
            const s = envelope.store.lastSync;
            console.log(`doc sync: files_scanned=${s.files_scanned} files_changed=${s.files_changed} files_deleted=${s.files_deleted} chunks=${envelope.store.chunks}`);
          }
          console.log(`doc ${envelope.command}: ${envelope.results.length} result(s)`);
        }
        feedback.done(docSummary(envelope));
        break;
      }

      // ── doctor / setup — the tool doctor and its consent-gated wizard (issue #537) ──
      case "doctor":
      case "setup": {
        const { resolve } = await import("node:path");
        // Loaded on demand: this family is two modules heavier than every other
        // command, and a suite that spawns the bin dozens of times pays the import
        // cost per spawn (measured: +60ms each). The lazy load keeps every other
        // subcommand's startup exactly what it was.
        const { DoctorRefusal, renderDoctor, runDoctor } = await import("../src/doctor/doctor.ts");
        const { planSetup, realSetupOps, renderSetup, runSetup } = await import("../src/doctor/wizard.ts");
        const flags = { root: process.cwd(), json: false, yes: new Set<string>(), dryRun: false, check: null as string | null };
        for (let i = 0; i < restArgs.length; i++) {
          const arg = restArgs[i];
          if (arg === "--json") {
            flags.json = true;
            continue;
          }
          if (arg === "--dry-run") {
            flags.dryRun = true;
            continue;
          }
          if (arg === "--check") {
            // Issue #705: one row, on demand — a caller that wants the Relay answer
            // should not parse the whole inventory. The wizard narrows with `--yes <ids>`.
            if (i + 1 >= restArgs.length) doctorRefuse("--check requires one documented check id");
            flags.check = String(restArgs[++i]).trim();
            continue;
          }
          if (arg === "--root") {
            if (i + 1 >= restArgs.length) doctorRefuse("--root requires a value");
            flags.root = resolve(restArgs[++i]);
            continue;
          }
          if (arg === "--yes") {
            if (i + 1 >= restArgs.length) doctorRefuse("--yes requires one or more check ids");
            for (const id of String(restArgs[++i]).split(",").map((value) => value.trim()).filter(Boolean)) flags.yes.add(id);
            continue;
          }
          doctorRefuse(`unknown argument "${arg}" (usage: doctor [--check <id>] [--json] [--root <dir>] | setup [--yes <ids>] [--dry-run] [--json] [--root <dir>])`);
        }
        if (command === "setup" && flags.check !== null) {
          doctorRefuse("--check narrows doctor's report; setup narrows with --yes <ids>");
        }
        const readEnvelope = async () => {
          try {
            return await runDoctor({ root: flags.root, check: flags.check });
          } catch (error) {
            if (error instanceof CliExit) throw error;
            if (error instanceof DoctorRefusal) doctorRefuse(((error as Error).message));
            throw error;
          }
        };
        const envelope = await readEnvelope();
        if (command === "doctor") {
          process.stdout.write(flags.json ? `${JSON.stringify(envelope, null, 2)}\n` : `${renderDoctor(envelope)}\n`);
          feedback.done(`${envelope.rows.length} surface${envelope.rows.length === 1 ? "" : "s"} · ${envelope.verdict} · ${envelope.summary.advisories} advisories`);
          process.exit(envelope.exitCode);
        }
        // The wizard asks only where a write or a real decision exists: an
        // interactive terminal is asked per actionable row, a scripted run needs
        // --yes, and neither can write without an explicit answer.
        const consent = new Set(flags.yes);
        if (consent.size === 0 && process.stdin.isTTY && process.stdout.isTTY) {
          const plan = planSetup(envelope);
          for (const row of plan.actions) {
            const { createInterface } = await import("node:readline/promises");
            const prompt = createInterface({ input: process.stdin, output: process.stdout });
            const answer = await prompt.question(`Run \`${row.action?.display ?? ""}\` for ${row.id}? [y/N] `);
            prompt.close();
            if (/^y(?:es)?$/iu.test(answer.trim())) consent.add(row.id);
          }
        }
        let receipt;
        try {
          receipt = await runSetup({
            envelope,
            consent,
            dryRun: flags.dryRun,
            ops: realSetupOps({ root: flags.root, doctor: readEnvelope }),
          });
        } catch (error) {
          if (error instanceof CliExit) throw error;
          if (error instanceof DoctorRefusal) doctorRefuse(((error as Error).message));
          throw error;
        }
        process.stdout.write(flags.json ? `${JSON.stringify(receipt, null, 2)}\n` : `${renderSetup(receipt)}\n`);
        feedback.done(`${receipt.applied.length} applied · ${receipt.declined.length} pending`);
        process.exit(receipt.failed.length > 0 ? 1 : 0);
        break;
      }

      // ── provision — the ask-first tool bootstrap (issue #269, remaining P1 scope) ──
      case "provision": {
        const { resolve } = await import("node:path");
        const { validate } = await import("../src/edit/UnitDoc.ts");
        const { provisionRg, realOps } = await import("../src/provision/rg.ts");
        const { provisionPermissions } = await import("../src/provision/permissions.ts");
        const { ConfigError, createConfigApi } = await import("../src/config/api.ts");
        const { configPathFor, readConfigDocument, scopeDirectories } = await import("../src/config/store.ts");
        const { discoverConfigExtensions } = await import("../src/config/discovery.ts");
        const tool = rawArgs[0];
        if (!tool || tool.startsWith("--")) {
          process.stderr.write("usage: agentic-workflow provision <rg|permissions> [--yes|--write] [--dir <root>] [--scope project|global] [--json]\n");
          process.exit(2);
        }
        if (tool === "permissions") {
          // Issue #654 — the guard-plugin policy projection. The declared guards are
          // read from the resolved `pi.guardPlugins` section, so the CLI needs the
          // package's own descriptor and nothing else from it.
          const root = flagValue(restArgs, "--dir") ? resolve(flagValue(restArgs, "--dir") as string) : process.cwd();
          const scope = flagValue(restArgs, "--scope") ?? "project";
          if (scope !== "project" && scope !== "global") {
            process.stderr.write(`PROVISION REFUSAL — unknown scope "${scope}": expected project or global\n`);
            process.stderr.write(`${helpPointer("provision")}\n`);
            process.exit(2);
          }
          const discovered = discoverConfigExtensions({ projectDir: root }) as unknown as { extensions: Array<{ descriptor: any }> };
          const api = createConfigApi({
            projectDir: root,
            extensions: discovered.extensions.map((entry) => entry.descriptor),
          });
          let guards: any = {};
          // The file the `pi` section owns (its descriptor's stem), named for the
          // refusal path below, which must reason about a file whose section is not
          // registered — the one state the resolved read cannot see.
          const PI_CONFIG_STEM = "pi-agentic-workflow";
          const refusePermissions = (reason: string, issues: Array<{ path: string; message: string }>): never => {
            const out = { ok: false, verdict: "refused", exitCode: 2, target: null, text: "", issues };
            if (parsed.json) process.stdout.write(`${JSON.stringify(out)}\n`);
            else {
              process.stderr.write(`PROVISION permissions — refused: ${reason}\n`);
              for (const issue of issues) process.stderr.write(`  ${issue.path}: ${issue.message}\n`);
            }
            process.exit(2);
          };
          try {
            const section = api.get("resolved", ["pi", "guardPlugins"]);
            // A present-but-invalid `pi` section is this command's precondition, not
            // something to project defaults over: `config get … --scope project`
            // refuses the same file loudly, and silence here would drop its
            // declarations with success (external-verify B1).
            const sectionIssues: Array<{ path: string; message: string }> = api
              .validate("both")
              .flatMap((result) => result.issues)
              .filter((issue) => issue.path.startsWith("pi.") || issue.path.includes(PI_CONFIG_STEM));
            if (sectionIssues.length > 0) refusePermissions("the config file is not valid", sectionIssues);
            const sectionValue = section.value as { enabled?: boolean; guards?: typeof guards };
            if (sectionValue.enabled !== false) guards = sectionValue.guards ?? {};
          } catch (error) {
            if (error instanceof CliExit) throw error;
            if (!(error instanceof ConfigError)) throw error;
            if ((error as { code?: string }).code === "INVALID") {
              refusePermissions("the config file is not valid", error.issues as Array<{ path: string; message: string }>);
            }
            // NOT_FOUND / UNKNOWN: nothing is declared, so the baseline stands alone
            // — unless a scope file still declares what the unregistered section
            // cannot resolve: silence there would drop it with success (B1).
            const { project, global } = scopeDirectories({ projectDir: root, env: process.env });
            for (const dir of [project, global]) {
              const file = configPathFor(dir, PI_CONFIG_STEM);
              const read = readConfigDocument(file);
              if (!read.exists) continue;
              if (read.issues.length > 0) {
                refusePermissions("the config file cannot be read", [
                  {
                    path: file,
                    message: `is not valid JSON5 (${read.issues[0].message}) and the "pi" section is not registered, so its contents are unresolvable`,
                  },
                ]);
              }
              if (read.value !== null && typeof read.value === "object" && "guardPlugins" in read.value) {
                refusePermissions("the guard section cannot be resolved", [
                  {
                    path: file,
                    message:
                      'declares "guardPlugins" but the "pi" config section is not registered — no discoverable config-extension descriptor (docs/workflow/CONFIG.md § Extension contract)',
                  },
                ]);
              }
            }
          }
          const out = provisionPermissions({ root, scope, write: restArgs.includes("--write"), guards });
          if (parsed.json) {
            process.stdout.write(`${JSON.stringify(out)}\n`);
          } else {
            console.log(`PROVISION provision-permissions@1 — verdict: ${out.verdict} · target: ${out.target}`);
            for (const issue of out.issues) console.error(`  ${issue.path}: ${issue.message}`);
            if (out.text) process.stdout.write(out.text);
          }
          process.exit(out.exitCode);
        }
        if (tool !== "rg") {
          process.stderr.write(`PROVISION REFUSAL — unknown tool "${tool}": this command ships the rg bootstrap and the permissions projection only\n`);
          process.stderr.write(`${helpPointer("provision")}\n`);
          process.exit(2);
        }
        const root = flagValue(restArgs, "--dir") ? resolve(flagValue(restArgs, "--dir") as string) : process.cwd();
        const ops = realOps(root);
        ops.yes = restArgs.includes("--yes");
        const out = await provisionRg(ops);
        if (parsed.json) {
          process.stdout.write(`${JSON.stringify(out)}\n`);
        } else {
          console.log(`PROVISION provision-rg@1 — verdict: ${out.verdict} · method: ${out.method ?? "-"} · target: ${out.target ?? "-"}`);
          if (out.note) console.log(`  ${out.note}`);
        }
        process.exit(out.exitCode);
        break;
      }

      // ── memory — bounded memory-substrate health probe (unit 66, P1) ────
      case "memory": {    const op = rawArgs[0];
        const { join } = await import("node:path");
        const { runProbe } = await import("../src/memory/probe.ts");
        if (op !== "probe") refuse(`memory requires the \`probe\` operation, got "${op ?? ""}"`);
        const report = await runProbe();
        if (parsed.json) {
          process.stdout.write(JSON.stringify(report) + "\n");
        } else {
          console.log(`MEMORY PROBE — ${report.verdict}`);
          for (const check of report.checks) {
            const mark = check.status === "ok" ? "ok" : `failed:${check.reason}`;
            console.log(`  ${check.id} · ${mark} · ${check.detail}`);
          }
          if (report.degraded.length > 0) {
            console.log(`Degraded: ${report.degraded.join(", ")} — record this in Evidence, keep working`);
          }
        }
        // A sensor that exits non-zero for a healthy machine's degraded layer
        // would block the very units it exists to protect (AC2 non-goal).
        break;
      }

      // ── log — the mechanical journal entry (feature #394) ────────────────
      case "log": {
        const { readFileSync } = await import("node:fs");
        const { resolve } = await import("node:path");
        const { renderReceipt } = await import("../src/log/render.ts");
        const op = rawArgs[0];
        if (op !== "render") logRefuse(`log requires the \`render\` operation, got "${op ?? ""}"`);
        const factsPath = parsed.facts;
        if (typeof factsPath !== "string" || factsPath === "") logRefuse("log render requires --facts <path|->");
        let text;
        try {
          text = factsPath === "-" ? readFileSync(0, "utf8") : readFileSync(resolve(factsPath), "utf8");
        } catch (error) {
          if (error instanceof CliExit) throw error;
          logRefuse(`cannot read the facts payload (${factsPath}): ${(error as Error).message}`);
        }
        let payload;
        try {
          payload = JSON.parse(text);
        } catch (error) {
          if (error instanceof CliExit) throw error;
          logRefuse(`the facts payload is not JSON: ${(error as Error).message}`);
        }
        const receipt = renderReceipt(payload);
        if (!receipt.ok) logRefuse(receipt.error, receipt);
        process.stdout.write(parsed.raw ? receipt.entry : `${JSON.stringify(receipt)}\n`);
        break;
      }

      // ── journal — the fragment carrier's forge-free CLI (issues #405, #452) ─
      case "journal": {
        const { readFileSync } = await import("node:fs");
        const { resolve } = await import("node:path");
        const { validate } = await import("../src/edit/UnitDoc.ts");
        const { JournalAggregateError, aggregateJournal, checkJournal, isCiRun } = await import("../src/journal/aggregate.ts");
        const { FragmentError, JOURNAL_DIR, fragmentName } = await import("../src/journal/fragment.ts");
        const { JournalWriteError, WRITE_REFUSALS, parseWriteArgs, writeJournal } = await import("../src/journal/write.ts");
        const { JournalHeadlessError, parseHeadlessArgs, writeHeadlessJournal } = await import("../src/journal/headless.ts");
        const { spawnSync } = await import("node:child_process");
        const op = parseJournalArgs(restArgs).positions[0] ?? rawArgs[0];
        const rootDir = parsed.dir ? resolve(parsed.dir) : process.cwd();
        if (op === "aggregate") {
          const { flags } = parseJournalArgs(restArgs);
          const checkOnly = restArgs.includes("--check");
          // The merge-to-main aggregator is the only writer of docs/LOGS.md (issue
          // #405), and it runs in the forge's job (issue #706). A local run would
          // consume every pending fragment — other sessions' work included — and
          // improvise the identity, so the CLI refuses before the first byte moves.
          // `--check` is validate-only and stays legal locally.
          if (!checkOnly && !isCiRun(process.env)) {
            journalRefuse(
              "journal aggregate is the merge-to-main job and runs in CI only (issue #706) — a local run would consume every pending fragment; set CI=true in the sanctioned job",
            );
          }
          if (checkOnly) {
            let receipt;
            try {
              receipt = checkJournal({ root: rootDir, journalDir: flags["journal-dir"] });
            } catch (error) {
              if (error instanceof CliExit) throw error;
              if (error instanceof JournalAggregateError) journalRefuse(((error as Error).message));
              throw error;
            }
            if (!receipt.ok) {
              // The refusal line leads (the block contract's first line), then the
              // lint's whole job: one line per fault, so a PR author sees all of it.
              // The count is the refused FILES: a colliding slot is one refusal
              // naming several fragments, and every one of them is non-conforming.
              const refusedFiles = receipt.refusals.reduce((total, refusal) => total + (refusal.names?.length ?? 1), 0);
              process.stderr.write(
                `JOURNAL REFUSAL — ${refusedFiles} non-conforming fragment(s) in ${receipt.journalDir} — a malformed fragment never reaches main\n`,
              );
              for (const refusal of receipt.refusals) process.stderr.write(`  ${refusal.reason}\n`);
              process.stderr.write(`${helpPointer("journal")}\n`);
              process.exit(2);
            }
            process.stdout.write(`${JSON.stringify(receipt, null, parsed.json ? 2 : 0)}\n`);
            break;
          }
          let receipt;
          try {
            receipt = aggregateJournal({
              root: rootDir,
              journalDir: flags["journal-dir"],
              logPath: flags.log,
            });
          } catch (error) {
            if (error instanceof CliExit) throw error;
            if (error instanceof JournalAggregateError) journalRefuse(((error as Error).message));
            throw error;
          }
          process.stdout.write(`${JSON.stringify(receipt, null, parsed.json ? 2 : 0)}\n`);
          break;
        }
        if (op === "write") {
          let flags;
          try {
            flags = parseWriteArgs(restArgs);
          } catch (error) {
            if (error instanceof CliExit) throw error;
            if (error instanceof JournalWriteError) journalRefuse(((error as Error).message));
            throw error;
          }
          const readSource = (value: string, label: string): string => {
            if (value === "-") return readFileSync(0, "utf8") as string;
            try {
              return readFileSync(resolve(rootDir, value), "utf8") as string;
            } catch (error) {
              if (error instanceof CliExit) throw error;
              journalRefuse(`cannot read the ${label} (${value}): ${(error as Error).message}`);
            }
          };
          let facts: unknown;
          if (flags.facts !== undefined) {
            const text = readSource(flags.facts as string, "facts payload");
            try {
              facts = JSON.parse(text);
            } catch (error) {
              if (error instanceof CliExit) throw error;
              journalRefuse(`the facts payload is not JSON: ${(error as Error).message}`);
            }
          }
          let content: string | undefined;
          // Inline text is the normal spelling; stdin is the escape hatch for long
          // prose, and only `-` is a source — a summary that happens to look like a
          // path is text, never a file read.
          if (flags.content !== undefined) content = flags.content === "-" ? (readFileSync(0, "utf8") as string) : (flags.content as string);
          let receipt;
          try {
            receipt = writeJournal({
              root: rootDir,
              kind: flags.kind as string,
              session: flags.session as string | undefined,
              timestamp: flags.timestamp as string | number | Date | undefined,
              title: flags.title as string | undefined,
              summary: flags.summary as string | undefined,
              decisions: flags.decisions as string | undefined,
              next: flags.next as string | undefined,
              content,
              facts: facts as Record<string, unknown> | undefined,
              base: flags.base as string | undefined,
              supersedes: flags.supersedes as string | undefined,
              journalDir: flags["journal-dir"] as string | undefined,
            });
          } catch (error) {
            if (error instanceof CliExit) throw error;
            if (WRITE_REFUSALS.some((kindOf) => error instanceof (kindOf as new (...args: never[]) => unknown))) journalRefuse((error as Error).message);
            throw error;
          }
          process.stdout.write(`${JSON.stringify(receipt, null, parsed.json ? 2 : 0)}\n`);
          break;
        }
        if (op === "headless") {
          let flags;
          try {
            flags = parseHeadlessArgs(restArgs);
          } catch (error) {
            if (error instanceof CliExit) throw error;
            if (error instanceof JournalHeadlessError) journalRefuse(((error as Error).message));
            throw error;
          }
          const readBlock = (): string => {
            const source = flags.block as string;
            if (source === "-") return readFileSync(0, "utf8") as string;
            try {
              return readFileSync(resolve(rootDir, source), "utf8") as string;
            } catch (error) {
              if (error instanceof CliExit) throw error;
              journalRefuse(`cannot read the --block source (${source}): ${(error as Error).message}`);
            }
          };
          let receipt;
          try {
            receipt = writeHeadlessJournal({
              root: rootDir,
              journalDir: flags["journal-dir"] as string | undefined,
              timestamp: flags.timestamp as string | number | Date | undefined,
              base: flags.base as string | undefined,
              declaration: {
                issue: flags.issue as string | number | undefined,
                summary: flags.summary as string | undefined,
                decisions: flags.decisions as string | undefined,
                next: flags.next as string | undefined,
                files: flags.files as string | undefined,
                createdBy: flags["created-by"] as string | undefined,
                block: flags.block === undefined ? undefined : readBlock(),
              },
              context: { workflow: flags.workflow as string, runId: flags["run-id"] as string, actor: flags.actor as string },
            });
          } catch (error) {
            if (error instanceof CliExit) throw error;
            if (error instanceof JournalHeadlessError || WRITE_REFUSALS.some((kindOf) => error instanceof (kindOf as new (...args: never[]) => unknown))) {
              journalRefuse((error as Error).message);
            }
            throw error;
          }
          process.stdout.write(`${JSON.stringify(receipt, null, parsed.json ? 2 : 0)}\n`);
          break;
        }
        if (op === "name") {
          const { flags } = parseJournalArgs(restArgs);
          const kind = flags.kind;
          if (kind !== "mechanical" && kind !== "narrative") {
            journalRefuse(`journal name requires --kind <mechanical|narrative>, got "${kind ?? ""}"`);
          }
          let branch = flags.branch;
          if (typeof branch !== "string" || branch === "") {
            const probe = spawnSync("git", ["-C", rootDir, "branch", "--show-current"], { encoding: "utf8" });
            branch = probe.status === 0 && String(probe.stdout).trim() !== "" ? String(probe.stdout).trim() : "detached";
          }
          const timestamp = Date.now();
          let name;
          try {
            name = fragmentName({ timestamp, branch, kind, sessionId: flags.session ?? "local" });
          } catch (error) {
            if (error instanceof CliExit) throw error;
            if (error instanceof FragmentError) journalRefuse(((error as Error).message));
            throw error;
          }
          process.stdout.write(`${flags["journal-dir"] ?? JOURNAL_DIR}/${name}\n`);
          break;
        }
        journalRefuse(`journal requires the \`aggregate\`, \`write\`, \`headless\` or \`name\` operation, got "${op ?? ""}"`);
        break;
      }

      // ── unit-doc ─────────────────────────────────────────────────────────
      case "unit-doc": {
        const { readFileSync, existsSync } = await import("node:fs");
        const { join, resolve, dirname, relative } = await import("node:path");
        const { create, setSection, evidence_addRow, progress_logEntry, validate } = await import("../src/edit/UnitDoc.ts");
        const { SectionLocatorError } = await import("../src/doc/section-locator.ts");
        const { obligationsVerdict, planOutputsPresent } = await import("../src/unit-lineage/index.ts");
        const { stampFile } = await import("../src/edit/Provenance.ts");
        const { formatFenceViolation, readUnitDocs, unitFenceViolations } = await import("../src/edit/Fences.ts");
        const slug = rawArgs[0];
        const op = rawArgs[1];
        if (!slug || !op) refuse("unit-doc requires <slug> <operation> [args...]");

        const rootDir = parsed.dir ? resolve(parsed.dir) : process.cwd();
        const unitDir = join(rootDir, "docs", "features", slug);

        // The unit doc lives in one of two homes — the feature tree and the fix
        // tree — and validate, section-hash and provenance all resolve it the
        // same way; one helper owns the candidate list and the refusal.
        const resolveUnitDoc = (): string => {
          const candidates = [join(unitDir, "SPEC.md"), join(rootDir, "docs", "fix", slug, "SPEC.md")];
          const target = candidates.find((candidate) => existsSync(candidate));
          if (!target) {
            refuse(`no unit doc found for ${slug} (checked ${candidates.map((c) => relative(rootDir, c)).join(" and ")})`);
          }
          return target;
        };

        if (op === "create") {
          // `create` writes the features home; a fix-tree-only slug is still
          // addressable — its own home is the one it was created in, so no
          // features-path refusal stands on a doc the reader already resolves
          // (issue #1189 S1).
          const fixDir = join(rootDir, "docs", "fix", slug);
          const targetDir = existsSync(unitDir) ? unitDir : existsSync(fixDir) ? fixDir : unitDir;
          try {
            const receipt = create(targetDir, slug);
            if (parsed.json) console.log(JSON.stringify(receipt, null, 2));
            else printReceipt(receipt);
            if (!receipt.ok) exitCode = 1;
          } catch (e) {
            if (e instanceof CliExit) throw e;
            refuse((e as Error).message);
          }
        } else if (op === "setSection") {
          if (rawArgs.length < 4) refuse("setSection requires <slug> <section> <body_file|body>");
          const section = rawArgs[2];
          let body;
          try {
            body = readFileSync(rawArgs[3], "utf8");
          } catch (error) {
            if (error instanceof CliExit) throw error;
            body = rawArgs[3];
          }
          try {
            // The write arms resolve their target through the same candidate
            // list the reader carries (features first, fix as fallback) — one
            // resolver, both layouts (issue #1189 S1).
            const receipt = setSection(resolveUnitDoc(), section, body);
            if (parsed.json) console.log(JSON.stringify(receipt, null, 2));
            else printReceipt(receipt);
            if (!receipt.ok) exitCode = 1;
          } catch (e) {
            if (e instanceof CliExit) throw e;
            // A section the document does not carry, or carries twice, is the
            // locator's own typed refusal: the (code) prefix names it the same
            // way the `section` service does (issue #407), on the exit-2 path.
            if (e instanceof SectionLocatorError) {
              refuse(`${(e as { code?: string }).code} — ${(e as Error).message}`);
            }
            refuse((e as Error).message);
          }
        } else if (op === "evidence") {
          try {
            const body = rawArgs[2] ? JSON.parse(rawArgs[2]) : {};
            const receipt = evidence_addRow(resolveUnitDoc(), body);
            if (parsed.json) console.log(JSON.stringify(receipt, null, 2));
            else printReceipt(receipt);
            if (!receipt.ok) exitCode = 1;
          } catch (e) {
            if (e instanceof CliExit) throw e;
            refuse((e as Error).message);
          }
        } else if (op === "progress") {
          try {
            const body = rawArgs[2] ? JSON.parse(rawArgs[2]) : {};
            const receipt = progress_logEntry(resolveUnitDoc(), body);
            if (parsed.json) console.log(JSON.stringify(receipt, null, 2));
            else printReceipt(receipt);
            if (!receipt.ok) exitCode = 1;
          } catch (e) {
            if (e instanceof CliExit) throw e;
            refuse((e as Error).message);
          }
        } else if (op === "validate") {
          // The plan-close chokepoint (issue #842 S2/S7, `AC3`): the producer-time op
          // answers the obligations rule the moment the ceremony piece is due — a
          // plan-done document must resolve a ledger home with at least one row. The
          // verdict, the two homes and the `n/a` evidence rule are `unit-lineage`'s;
          // this op only decides *when* to ask. Both trees resolve, because the units
          // the missing invocation burned live in `docs/fix` as well as
          // `docs/features` (the same candidate list `provenance` reads).
          const target = resolveUnitDoc();
          const content = readFileSync(target, "utf8");
          const shape = validate(content);
          const violations: string[] = [...shape.violations];
          // Consumed fences (issue #917 S4): a record whose fences do not pair
          // unambiguously is not a document this op can call ready, and the sweep
          // reads the unit folder the plan owns — `decisions.md` is a consumed ledger
          // and used to be read by nothing here at all.
          for (const entry of unitFenceViolations(readUnitDocs(dirname(target)))) {
            violations.push(`consumed-fence ${entry.code}: ${formatFenceViolation(entry, relative(rootDir, entry.path as string))}`);
          }
          // (violations keep the plain-string shape the receipt prints)
          if (planOutputsPresent(content)) {
            const separatePath = join(dirname(target), "planning-obligations.md");
            const separateLedgerText = existsSync(separatePath) ? readFileSync(separatePath, "utf8") : null;
            const ledger = obligationsVerdict({ doc: content, separateLedgerText, stage: "plan" });
            if (!ledger.ok) {
              violations.push(`plan close: ${ledger.reason} → Next: /execute-phase ${slug} plan`);
            }
          }
          const result = { ok: shape.ok && violations.length === 0, violations };
          console.log(JSON.stringify(result, null, 2));
          // A report nobody fails on is the defect this op had: `ok: false` used to
          // leave the exit code at 0 and every producer read it as a pass.
          exitCode = result.ok ? 0 : 1;
        } else if (op === "section-hash") {
          // The ac-hash digest's one owner (fix 1023, S2): the retired inline
          // recipe imported monorepo source; this op answers the same
          // sectionText digest from the installed runner, for both unit homes.
          const { sectionHash } = await import("../src/edit/UnitDoc.ts");
          // A positional name may sit before or after the --json flag the
          // global parser already stripped: `section-hash [<section>] [--json]`.
          const named = rawArgs.slice(2).find((arg: string) => !arg.startsWith("--"));
          const section = named ?? undefined;
          const target = resolveUnitDoc();
          try {
            const receipt = sectionHash(target, section);
            if (parsed.json) console.log(JSON.stringify({ ...receipt, ok: true }, null, 2));
            else console.log(receipt.digest);
          } catch (e) {
            if (e instanceof CliExit) throw e;
            refuse((e as Error).message);
          }
        } else if (op === "provenance") {
          // The stamp's write point (issue #462): creation and a re-cut. Feature and
          // fix units share the op, so the document is resolved from both homes
          // rather than from the feature path every other op assumes.
          const target = resolveUnitDoc();
          try {
            const receipt = stampFile(target);
            if (parsed.json) console.log(JSON.stringify(receipt, null, 2));
            else printReceipt(receipt);
          } catch (e) {
            if (e instanceof CliExit) throw e;
            refuse((e as Error).message);
          }
        } else {
          refuse(`Unknown unit-doc operation: ${op}`, { candidates: HELP_REGISTRY["unit-doc"].ops });
        }
        break;
      }

      // ── roadmap ──────────────────────────────────────────────────────────
      case "roadmap": {
        const { readFileSync } = await import("node:fs");
        const { join, resolve, basename, dirname } = await import("node:path");
        const { create } = await import("../src/edit/UnitDoc.ts");
        const { rowUpsert, annotate: roadmapAnnotate, checkUnitDoc, checkIndexTable, findRow, fixRowUpsert, ROADMAP_CHECK_CODES } = await import("../src/edit/Roadmap.ts");
        const { readShared } = await import("../src/writer/driver.ts");
        // `rowUpsert`/`annotate` take a table path first: a bare first positional is
        // a missing path, never a filename. Resolving the subcommand word would make
        // `roadmap rowUpsert …` open a file literally named `rowUpsert` and refuse
        // with ENOENT, which reads as a missing table instead of a usage error.
        if (rawArgs[0] === "rowUpsert" || rawArgs[0] === "annotate") {
          process.stderr.write(`usage: agentic-workflow roadmap <table-path> ${rawArgs[0]} <json>\n`);
          process.stderr.write(`${helpPointer("roadmap")}\n`);
          process.exit(2);
        }

        // `--expect <hash>` — the CAS flag of every roadmap write op (issue #498):
        // the revision the caller read, refused stale-read when the table moved
        // since. A bare `--expect` is a usage error — silently skipping CAS on an
        // explicit flag is the last-write-wins defect the flag exists to close.
        const expectFlag = () => {
          const i = restArgs.indexOf("--expect");
          if (i === -1) return undefined;
          const value = restArgs[i + 1];
          if (!value || value.startsWith("--")) refuse("usage: --expect <revision>");
          return value;
        };

        // `roadmap read <table-path> [--nn <n>]` (issue #498) — the read half of
        // the CAS loop: answers the revision the next write carries as `expected`.
        // Read-only: it writes nothing and never refuses a stale state (there is
        // none to be stale against).
        if (rawArgs[0] === "read") {
          if (!rawArgs[1]) {
            process.stderr.write("usage: agentic-workflow roadmap read <table-path> [--nn <n>] [--json]\n");
            process.stderr.write(`${helpPointer("roadmap")}\n`);
            process.exit(2);
          }
          const filePath = resolve(rawArgs[1]);
          const nnIdx = restArgs.indexOf("--nn");
          const nn = nnIdx !== -1 ? restArgs[nnIdx + 1] : undefined;
          try {
            const read = readShared(filePath);
            if (!read.ok) refuse(`${read.reason} — ${read.detail ?? filePath}`);
            const row = nn ? findRow(filePath, nn) : undefined;
            const receipt = {
              service: "roadmap",
              op: "read",
              path: filePath,
              schema: "roadmap-table@1",
              revision: read.revision,
              ok: true,
              ...(nn ? { nn, row: row ?? null } : {}),
            };
            if (parsed.json) console.log(JSON.stringify(receipt, null, 2));
            else {
              console.log(`roadmap-read: ${filePath}`);
              console.log(`revision: ${read.revision}`);
              if (row) console.log(`row: ${row.line}`);
            }
          } catch (e) {
            if (e instanceof CliExit) throw e;
            refuse((e as Error).message);
          }
          break;
        }

        // `roadmap fixrow <table-path> <json>` (issue #498) — the `## Fixes` row
        // writer: the row is keyed by the issue number in the table's own
        // issue-keyed column (`Issue`, `Issues` or `#`, in any position) as a
        // `[#N](url)` link or a bare number, the link is passed in explicitly,
        // and the row is written as one splice — a Fixes row is never a hand edit
        // again. An update keeps the row's own key cell and refuses a `url` that
        // composes a different one (`key-moved`, issue #925); `keyLinkBase`
        // composes a create's link from the unit number.
        if (rawArgs[0] === "fixrow" || (rawArgs[0] && rawArgs[1] === "fixrow")) {
          const filePath = rawArgs[0] === "fixrow" ? resolve(rawArgs[1] ?? join(process.cwd(), "ROADMAP.md")) : resolve(rawArgs[0]);
          const data = JSON.parse(rawArgs[2] || "{}");
          const expected = expectFlag();
          try {
            const receipt = fixRowUpsert(filePath, expected !== undefined ? { ...data, expected } : data);
            if (parsed.json) console.log(JSON.stringify(receipt, null, 2));
            else printReceipt(receipt);
          } catch (e) {
            if (e instanceof CliExit) throw e;
            refuse((e as Error).message);
          }
          break;
        }

        const filePath = rawArgs[0] ? resolve(rawArgs[0]) : join(process.cwd(), "ROADMAP.md");

        if (rawArgs[0] === "rowUpsert" || (rawArgs[0] && rawArgs[1] === "rowUpsert")) {
          // Skip file path if it's the first positional
          const data = rawArgs[1] === "rowUpsert" ? (rawArgs[2] ? JSON.parse(rawArgs[2]) : {}) : JSON.parse(rawArgs[1] || "{}");
          // `--expect <hash>` (issue #498): the revision the caller read — a table
          // that moved since refuses with stale-read instead of last-write-wins.
          const expected = expectFlag();
          try {
            const receipt = rowUpsert(filePath, expected !== undefined ? { ...data, expected } : data);
            if (parsed.json) console.log(JSON.stringify(receipt, null, 2));
            else printReceipt(receipt);
          } catch (e) {
            if (e instanceof CliExit) throw e;
            refuse((e as Error).message);
          }
        } else if (rawArgs[0] === "annotate" || (rawArgs[0] && rawArgs[1] === "annotate")) {
          const nn = rawArgs[1] === "annotate" ? rawArgs[2] : rawArgs[1];
          const note = rawArgs[1] === "annotate" ? rawArgs[3] || "" : (rawArgs[2] || "");
          // `--expect <hash>` (issue #498): the revision the caller read — a table
          // that moved since refuses with stale-read instead of last-write-wins.
          const expected = expectFlag();
          try {
            const receipt = roadmapAnnotate(filePath, nn, note, expected !== undefined ? { expected } : undefined);
            if (parsed.json) console.log(JSON.stringify(receipt, null, 2));
            else printReceipt(receipt);
          } catch (e) {
            if (e instanceof CliExit) throw e;
            refuse((e as Error).message);
          }
        } else if (rawArgs[0] === "check" || (rawArgs[0] && rawArgs[1] === "check")) {
          // roadmap check <unit-doc-path> [--roadmap <file>] [--index <file>] [--json]
          //   Cross-document check (issue #316): the unit doc's own facts (NN,
          //   slug, PR URL) against its index row, plus the table-wide refusals of
          //   issue #916 (a filler row, a duplicate feature slug, a short row).
          //   Exit contract: 0 consistent, 1 violations (named codes), 2 usage.
          const docArg = rawArgs[1] === "check" ? rawArgs[2] : rawArgs[1];
          if (!docArg) {
            process.stderr.write("usage: agentic-workflow roadmap check <unit-doc-path> [--roadmap <file>] [--index <file>] [--json]\n");
            process.stderr.write(`${helpPointer("roadmap")}\n`);
            process.exit(2);
          }
          const flag = (name: string): string | undefined => {
            const i = restArgs.indexOf(name);
            return i !== -1 ? restArgs[i + 1] : undefined;
          };
          try {
            const docPath = resolve(docArg);
            const docText = readFileSync(docPath, "utf8");
            // Kind and index defaults follow the doc's own tree position:
            // docs/features → the roadmap, docs/fix → the fix index (its rows are
            // removed once merged, so a missing row there is convention, not
            // contradiction).
            const parts = docPath.split("/");
            const isFix = parts.includes("docs") && parts[parts.indexOf("docs") + 1] === "fix";
            // One index (issue #319): a feature row and a fix row are two tables of
            // the same document, so both kinds default to it and `checkUnitDoc`
            // reads its own table there. A pre-319 tree still has the pre-move
            // roadmap and the standalone fix index under the alias.
            const indexArg = flag("--roadmap") ?? flag("--index");
            // The index is resolved through the shared reader, so the documented
            // rollback lever (`ROADMAP_LEGACY_READ`) governs this consumer too: with
            // the window closed a pre-move-only tree is refused with the pointer at
            // its new home, and with the lever on the same tree reads as before.
            const resolved = resolveIndex(docPath, indexArg);
            const indexPath = resolved.direct ?? resolved.index;
            if (!indexPath) {
              refuse(`index not found for ${docArg} — pass --roadmap <file>`);
            }
            const dirName = basename(dirname(docPath));
            const nn = /^(\d+)/.exec(dirName)?.[1] ?? "";
            const slug = dirName.replace(/^\d+-/, "");
            // A half-migrated tree (issue #319): the consolidated index exists but
            // carries no `## Fixes` table, so the active fix rows are still in the
            // standalone fix index. `MIGRATION.md` and `init-workspace`'s upgrade
            // reference promise that state is readable, so a fix doc falls back to
            // it exactly as the sensor, router, settle validator and ceremony CLI
            // do — never a feature row read as a fix row, never a vacuous pass.
            const indexText = readFileSync(indexPath, "utf8");
            const standaloneFixIndex = isFix && !indexArg && roadmapSection(indexText, ROADMAP_FIXES_HEADING) === null
              ? (() => {
                const standalone = findUpIndex(docPath, relativeToDocs(FIX_INDEX_DOCUMENT));
                return standalone === null ? null : { path: standalone, text: readFileSync(standalone, "utf8") };
              })()
              : null;
            const fixIndexText = standaloneFixIndex === null ? null : standaloneFixIndex.text;
            const result = checkUnitDoc({
              nn,
              slug,
              kind: isFix ? "fix" : "feature",
              docText,
              indexText: fixIndexText ?? indexText,
            });
            // The table-wide refusals (issue #916): a filler row belongs to no unit's
            // row, so the doc↔row comparison above can never see it. Each table is
            // judged once, and a violation names the index file it sits in — the
            // feature table is skipped for a fix doc whose index is a standalone fix
            // table (it carries no feature rows to judge). The doc↔row violations
            // are appended FIRST and the tables after, so the line sort's equal-line
            // groups keep the doc's own contradictions before the table's (the
            // receipt's total order, external-verify 2026-12-11 advisory 2).
            const featureTable: { path: string; text: string } | null = isFix && roadmapSection(indexText, ROADMAP_FEATURES_HEADING) === null
              ? null
              : { path: indexPath, text: indexText };
            const fixTable: { path: string; text: string } | null = standaloneFixIndex ?? (roadmapSection(indexText, ROADMAP_FIXES_HEADING) === null
              ? null
              : { path: indexPath, text: indexText });
            const violations: Array<RoadmapViolation & { path?: string }> = [...result.violations];
            for (const [table, tableKind] of [[featureTable, "feature"], [fixTable, "fix"]] as Array<[{ path: string; text: string } | null, "feature" | "fix"]>) {
              if (table === null) continue;
              for (const violation of checkIndexTable({ indexText: table.text, kind: tableKind }).violations) {
                violations.push({ ...violation, path: table.path });
              }
            }
            violations.sort((left, right) => left.line - right.line);
            const ok = violations.length === 0;
            if (parsed.json) {
              console.log(
                JSON.stringify(
                  { service: "roadmap", op: "check", path: docPath, schema: "roadmap-table@1", codes: ROADMAP_CHECK_CODES, ok, violations },
                  null,
                  2,
                ),
              );
            } else {
              for (const v of violations) {
                console.log(`roadmap-check: ${v.path ?? docPath}:${v.line} ${v.code} — ${v.detail}`);
              }
              console.log(`verdict: ${ok ? "PASS" : "FAIL"}`);
              console.log(`violations: ${violations.length}`);
            }
            process.exit(ok ? 0 : 1);
          } catch (e) {
            if (e instanceof CliExit) throw e;
            refuse((e as Error).message);
          }
        } else {
          refuse(`Unknown roadmap operation`, { candidates: HELP_REGISTRY.roadmap.ops });
        }
        break;
      }

      // ── changelog ────────────────────────────────────────────────────────
      case "changelog": {
        const { join, resolve } = await import("node:path");
        const { rowAdd } = await import("../src/edit/Changelog.ts");
        const filePath = rawArgs[0] ? resolve(rawArgs[0]) : join(process.cwd(), "CHANGELOG.md");
        const data = rawArgs[1] ? JSON.parse(rawArgs[1]) : {};

        try {
          // Format: changelog <data_json> — sectionName inferred from data or first arg
          const sectionName = data.section || data.skill || rawArgs[1] ? "default" : "default";
          const receipt = rowAdd(filePath, sectionName, data);
          if (parsed.json) console.log(JSON.stringify(receipt, null, 2));
          printReceipt(receipt);
        } catch (e) {
          if (e instanceof CliExit) throw e;
          refuse((e as Error).message);
        }
        break;
      }

      // ── budgets ──────────────────────────────────────────────────────────
      case "budgets": {
        const { join, resolve } = await import("node:path");
        const { ceilingRebase } = await import("../src/edit/Budgets.ts");
        const filePath = rawArgs[0] ? resolve(rawArgs[0]) : join(process.cwd(), "budgets.json");
        const data: any = rawArgs[1] ? JSON.parse(rawArgs[1]) : {};
        const { version, date, type, what, section, skill } = {} as { version?: string; date?: string; type?: string; what?: string; section?: string; skill?: string };

        try {
          const receipt = ceilingRebase(filePath, data.route, data.estimateMax, data.linesMax, data.growthSource,
            { routeEstimateMax: data.routeEstimateMax, routeLinesMax: data.routeLinesMax });
          if (parsed.json) console.log(JSON.stringify(receipt, null, 2));
          else printReceipt(receipt);
          if (!receipt.ok) refuse("Ceiling shrinkage without growth source");
        } catch (e) {
          if (e instanceof CliExit) throw e;
          refuse((e as Error).message);
        }
        break;
      }

      // ── manifest ─────────────────────────────────────────────────────────
      case "manifest": {
        const { join, resolve } = await import("node:path");
        const { skillAdd, skillRemove } = await import("../src/edit/Manifest.ts");
        const pluginJson = rawArgs[0] ? resolve(rawArgs[0]) : join(process.cwd(), ".claude-plugin", "plugin.json");
        const op = rawArgs[1] || "";

        if (op === "skillAdd") {
          const skillName = rawArgs[2] || "";
          const meta: any = rawArgs[3] ? JSON.parse(rawArgs[3]) : {};
          try {
            const receipt = skillAdd(pluginJson, skillName, meta);
            if (parsed.json) console.log(JSON.stringify(receipt, null, 2));
            else printReceipt(receipt);
          } catch (e) {
            if (e instanceof CliExit) throw e;
            refuse((e as Error).message);
          }
        } else if (op === "skillRemove") {
          const skillName = rawArgs[2] || "";
          try {
            const receipt = skillRemove(pluginJson, skillName);
            if (parsed.json) console.log(JSON.stringify(receipt, null, 2));
            else printReceipt(receipt);
          } catch (e) {
            if (e instanceof CliExit) throw e;
            refuse((e as Error).message);
          }
        } else {
          refuse(`Unknown manifest operation: ${op}`, { candidates: HELP_REGISTRY.manifest.ops });
        }
        break;
      }

      // ── config — the unified config CLI (issue #427) ──
      case "config": {
        const { join } = await import("node:path");
        const { validate } = await import("../src/edit/UnitDoc.ts");
        const { ConfigError, createConfigApi } = await import("../src/config/api.ts");
        const { discoverConfigExtensions } = await import("../src/config/discovery.ts");
        const { flags, positional } = parseConfigArgs(restArgs);
        const op = positional[0] ?? "help";
        if (flags.help || op === "help") {
          process.stdout.write(CONFIG_USAGE);
          break;
        }
        const discovered = discoverConfigExtensions({ projectDir: flags.projectDir, globalDir: flags.globalDir }) as unknown as { extensions: Array<{ descriptor: never }> };
        let api: any;
        try {
          api = createConfigApi({
            projectDir: flags.projectDir,
            globalDir: flags.globalDir,
            extensions: discovered.extensions.map((entry) => entry.descriptor),
          });
        } catch (error) {
          if (error instanceof CliExit) throw error;
          if (error instanceof ConfigError) configRefusal(error.message, error.issues as Array<{ path: string; message: string }>, flags.json);
          throw error;
        }
        const path = (positional[1] ?? "").split(".").filter(Boolean);
        try {
          if (op === "get") {
            const result = api.get(flags.scope ?? "project", path);
            if (flags.json) process.stdout.write(`${JSON.stringify(result)}\n`);
            else process.stdout.write(`${typeof result.value === "string" ? result.value : JSON.stringify(result.value, null, 2)}\n`);
          } else if (op === "set") {
            if (positional.length < 3) throw new ConfigError("USAGE", "config set requires <path> <value>");
            let value;
            try {
              value = JSON.parse(positional.slice(2).join(" "));
            } catch (error) {
              if (error instanceof CliExit) throw error;
              value = positional.slice(2).join(" ");
            }
            const result = api.set(flags.scope ?? "project", path, value);
            if (flags.json) process.stdout.write(`${JSON.stringify(result)}\n`);
            else console.log(`CONFIG set ${result.path.join(".")} — ${result.file}`);
          } else if (op === "list") {
            const nodes = api.list({ scope: flags.scope ?? "resolved", category: flags.category });
            if (flags.json) process.stdout.write(`${JSON.stringify(nodes, null, 2)}\n`);
            else for (const node of nodes) console.log(`${node.path} · ${node.type} · ${node.category} · default ${JSON.stringify(node.defaultValue)}`);
          } else if (op === "show") {
            const shown = api.showResolved();
            if (flags.json) process.stdout.write(`${JSON.stringify(shown, null, 2)}\n`);
            else {
              for (const [key, value] of Object.entries(shown.config)) console.log(`${key}: ${JSON.stringify(value)}`);
              for (const issue of shown.issues) console.error(`${issue.path}: ${issue.message}`);
            }
            if (!shown.ok) process.exit(2);
          } else if (op === "validate") {
            const results = api.validate(flags.scope ?? "both", { sanitize: flags.sanitize, noWarnUnknown: flags.noWarnUnknown });
            if (flags.json) process.stdout.write(`${JSON.stringify(results, null, 2)}\n`);
            else {
              for (const result of results) {
                console.log(`${result.scope}: ${result.ok ? "ok" : `${result.issues.length} issue(s)`}${result.sanitized ? " · sanitized" : ""}`);
                for (const issue of result.issues) console.error(`  ${issue.path}: ${issue.message}`);
              }
            }
            if (results.some((result: { ok: boolean }) => !result.ok)) process.exit(2);
          } else if (op === "init") {
            const result = api.init(flags.scope ?? "project");
            if (flags.json) process.stdout.write(`${JSON.stringify(result)}\n`);
            else console.log(`CONFIG init — ${result.path}`);
          } else if (op === "reset") {
            if (path.length === 0) throw new ConfigError("USAGE", "config reset requires <path>");
            const result = api.reset(flags.scope ?? "project", path);
            if (flags.json) process.stdout.write(`${JSON.stringify(result)}\n`);
            else console.log(`CONFIG reset ${result.path.join(".")} — ${result.file}`);
          } else if (op === "default") {
            const { materializeConfig } = await import("../src/config/materialize.ts");
            const result = feedback.stage("materialize the config defaults", () => materializeConfig({
              projectDir: flags.projectDir,
              globalDir: flags.globalDir,
              scope: flags.scope ?? "both",
              backup: flags.backup,
              extensions: discovered.extensions.map((entry) => entry.descriptor),
            }));
            if (flags.json) process.stdout.write(`${JSON.stringify(result)}\n`);
            else {
              const written = result.files.filter((row) => row.written).length;
              const materialized = result.files.reduce((total, row) => total + row.materialized.length, 0);
              const removed = result.files.reduce((total, row) => total + row.removed.length, 0);
              const backups = result.files.filter((row) => row.backup !== null).length;
              console.log(`CONFIG default — ${written} file(s) written · ${materialized} key(s) materialized · ${removed} key(s) removed · ${backups} backup(s)`);
              for (const row of result.files) {
                const state = row.written ? "written" : "unchanged";
                const backup = row.backup === null ? "" : ` · backup ${row.backup}`;
                console.log(`  ${row.scope} ${row.path} — ${state} · ${row.materialized.length} materialized · ${row.removed.length} removed${backup}`);
              }
            }
          } else if (op === "schema") {
            const schema = api.schema({ merged: true });
            process.stdout.write(`${JSON.stringify(schema, null, 2)}\n`);
          } else {
            throw new ConfigError("USAGE", `unknown config operation "${op}"`);
          }
        } catch (error) {
          if (error instanceof CliExit) throw error;
          if (!(error instanceof ConfigError)) throw error;
          configRefusal(error.message, error.issues as Array<{ path: string; message: string }>, flags.json);
        }
        break;
      }

      // ── section — AST section/range locator + lossless splice (issue #407) ──
      case "section": {
        const { readFileSync, writeFileSync, renameSync } = await import("node:fs");
        const { join, resolve, dirname } = await import("node:path");
        const { parseSectionArgs } = await import("../src/doc/section-grammar.ts");
        const { SectionLocatorError, locate: locateSection, remove: removeSection, replace: replaceSection } = await import("../src/doc/section-locator.ts");
        let args;
        try {
          args = parseSectionArgs(restArgs);
        } catch (e) {
          if (e instanceof CliExit) throw e;
          process.stderr.write(`section: ${(e as Error).message}\n`);
          process.stderr.write(`${helpPointer("section")}\n`);
          process.exit(1);
        }
        const readTarget = (target: string): string => (target === "-" ? (readFileSync(0, "utf8") as string) : (readFileSync(target, "utf8") as string));
        let markdown: string;
        let replacement: string | null = null;
        try {
          markdown = readTarget(args.file as string);
          if (args.op === "replace") replacement = readTarget(args.replacement as string);
        } catch (e) {
          if (e instanceof CliExit) throw e;
          process.stderr.write(`section: ${(e as Error).message}\n`);
          process.stderr.write(`${helpPointer("section")}\n`);
          process.exit(1);
        }

        let outcome: { text: string; range: any };
        try {
          const selector = args.selector as Parameters<typeof locateSection>[1];
          if (args.op === "locate") outcome = { text: markdown, range: locateSection(markdown, selector) };
          else if (args.op === "remove") outcome = removeSection(markdown, selector) as typeof outcome;
          else outcome = replaceSection(markdown, selector, replacement as string) as typeof outcome;
        } catch (e) {
          if (e instanceof CliExit) throw e;
          if (!(e instanceof SectionLocatorError)) throw e;
          if (e.code === "BAD_SELECTOR") {
            process.stderr.write(`section: ${(e as Error).message}\n`);
            process.stderr.write(`${helpPointer("section")}\n`);
            process.exit(1);
          }
          process.stderr.write(`SECTION REFUSAL — ${e.code} — ${(e as Error).message}\n`);
          process.stderr.write(`${helpPointer("section")}\n`);
          if (args.json) {
            process.stdout.write(
              `${JSON.stringify({ ok: false, service: "section", op: args.op, path: args.file, code: (e as InstanceType<typeof SectionLocatorError>).code, matches: (e as unknown as { matches: number }).matches, selector: (e as unknown as { selector: unknown }).selector, message: (e as Error).message })}\n`,
            );
          }
          process.exit(2);
        }

        const written = args.op !== "locate" && args.write;
        if (written) {
          const target = resolve(args.file as string);
          const temporary = join(dirname(target), `.${Math.random().toString(36).slice(2)}.tmp`);
          writeFileSync(temporary, outcome.text, "utf8");
          renameSync(temporary, target);
        }

        const range = outcome.range;
        const receipt = {
          ok: true,
          service: "section",
          op: args.op,
          path: args.file,
          schema: "section-splice@1",
          before: digest(markdown),
          after: digest(outcome.text),
          written,
          range,
        };
        if (args.json) {
          process.stdout.write(`${JSON.stringify(receipt)}\n`);
        } else if (args.op === "locate" || written) {
          console.log(`EDIT section.${args.op} — ${args.file}`);
          console.log("Schema: section-splice@1 · Receipt: pass");
          console.log(`Before: ${receipt.before} · After: ${receipt.after}`);
          console.log(`Range: ${range.kind} · offsets ${range.start}-${range.end} · bytes ${range.byteStart}-${range.byteEnd} · lines ${range.lines[0]}-${range.lines[1]}`);
        } else {
          process.stdout.write(outcome.text);
        }
        break;
      }

      default:
        const { isRunnerCommand, runRunnerCommand } = await import("../src/runner/cli.ts");
        // The runner family (issue #352): the sensors and the ceremony CLI answer
        // from their own table, so the editor services and the runtime commands
        // share one bin without one growing switch. A name outside both tables is
        // still the closed-world refusal below — never a shell fallback.
        if (isRunnerCommand(command)) {
          const runnerCode = await runRunnerCommand(command, restArgs, { feedback });
          if (typeof runnerCode === "number") exitCode = runnerCode;
          break;
        }
        refuse(
          `Unknown service: ${command} — this install is @gtrabanco/agentic-workflow@${runningCrateVersion()}; a service added after that version is not in it. Check the pin in the \`runner-contract\` skill's references/RUNNER.md, or set AGENTIC_WORKFLOW_RUNNER to a crate that carries the service.`,
          { suggest: true },
        );
    }
    if (typeof process.exitCode === "number" && process.exitCode !== 0) exitCode = process.exitCode;
    return exitCode;
    });
  } catch (error) {
    if (error instanceof CliExit) return error.code;
    throw error;
  } finally {
    process.exitCode = originalExitCode;
    process.stdout.write = originalOut;
    process.stderr.write = originalErr;
    process.exit = originalExit;
    console.log = originalLog;
    console.error = originalError;
    console.warn = originalWarn;
    console.info = originalInfo;
    if (io && typeof io.cwd === "string" && process.cwd() !== originalCwd) process.chdir(originalCwd);
    if (originalEnv) {
      for (const key of Object.keys(process.env)) if (!(key in originalEnv)) delete process.env[key];
      Object.assign(process.env, originalEnv);
      originalEnv = null;
    }
  }
}

// Run only as the CLI program: the module is importable for the in-process seam.
// `import.meta.main` is the runtime's own answer — the argv-resolve compare it
// replaces failed through a symlinked install path (issue #1015: silent exit 0).
if (import.meta.main) {
  installSynchronousStdout();
  process.exitCode = await run(process.argv.slice(2), process as unknown as CliIo);
}
