#!/usr/bin/env node
/**
 * phase-lint.ts — deterministic checker for the eight phase-lint rules.
 *
 * The rules, the fixed PASS/BLOCKED result, and the normalized phase
 * fingerprint are owned by `skills/phase-contract/SKILL.md`; this script only
 * mechanizes checking them (it never carries a second copy of rule semantics).
 *
 * Usage
 *   agentic-workflow phase-lint <plan.md>      (from a project: runner phase-lint <plan.md> —
 *                                                skills/runner-contract/references/RUNNER.md owns launcher and pin)
 *
 * stdout: one fixed, byte-stable text block — a `Phase-lint:` line per phase,
 * one `<rule-id>: <finding>` line per failing rule, a final verdict line, and a
 * `fingerprint: <sha256>` line over the newline-joined per-phase fingerprints.
 * exit: 0 only when every phase passes and the verdict is `PASS`.
 *
 * Two grammars, one verdict contract (fix #272; the mapping is owned by
 * `skills/phase-contract/SKILL.md`):
 *   plan grammar   — `##/###/#### P<n> — Title` + `Layer:` + checkbox tasks
 *                    + `Done-when:`; every phase reports `PASS (8/8)`.
 *   unit-doc grammar — `P<n> — <task> (validator: …)` bullets inside the unit
 *                    doc's `## Tasks` section, with an optional nested
 *                    `- Relevant files:` sub-section (metadata, never a task);
 *                    boxes 1 and 2 have no input there and are skipped, so a
 *                    clean phase reports `PASS (6/6)`.
 * Plan-style phase headings win when a document carries both.
 *
 * Fail-closed reason codes: `missing-plan` (no argument, or a path that does
 * not exist), `no-phases` (readable file with no phase in either grammar),
 * `unparseable` (unreadable file, or a missing/out-of-enum `Layer:` line),
 * `layer-unknown` (a task target the shipped prefix table cannot map — the
 * phase-block grammar is this repository's own shape, so a project tree fails
 * closed by name instead of joining the untokenizable class; the unit-doc
 * grammar is the supported consumer shape and never reads this box),
 * `lint-blocked` (a rule failure, including a malformed `Relevant files:`
 * sub-section under its own `relevant-files:` finding id).
 *
 * Read-only: never writes, never calls the network, no external dependencies.
 * Passing more than one path is a usage error (stderr + exit 1), never a
 * silent drop of the extra arguments (F43).
 *
 * Deterministic approximations (the script's mechanical realization of the
 * rules the unit's SPEC §Design freezes, pinned by
 * `packages/agentic-workflow/test/phase-lint.test.mjs`): the `→` chain test counts arrows, so one arrow
 * is an outcome annotation and two or more are a chain; "enumerated cases" means
 * numbered/lettered markers or ordinal words, not a bare comma list; the box-2
 * target is the first path-like token outside a backticked command span,
 * recognized by a single-pass segment check (runtime-stable across node and
 * bun) whose edge trim is two bounded scans (a `$`-anchored trim class is
 * quadratic on a punctuation-run token — F64); a URL or a glob carries a
 * scheme separator or a wildcard and is a reference, never a path-like
 * target; every other path-like target the grammar cannot tokenize fails
 * closed as ambiguous, never silently targetless (the emphasis-wrapped shape
 * F56, the `~`-stripped shape F63, and the whole untokenizable class F69);
 * and every JavaScript line terminator is normalized before the grammar sees
 * the text, so no rendered-as-invisible separator can elide a phase (F44).
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import {
  parseUnitDocPhases as _parseUnitDocPhases,
  parseSpecs,
  parseLog,
  sectionText,
  LOG_KINDS,
  openFence,
  closesFence,
} from "../unit-doc-phases.ts";
// The scaffold task's planned-consumer citation resolves through the one
// `residual-promise@1` parser the classifier owns (feat 745, decision D3) — a
// shared import, never a second grammar: an unparseable promise block is the
// same quarantine both readers report.
import { parsePromises, PROMISE_CONTRACT_ID } from "../../residual-classify/index.mjs";

// Local binding for internal callers.
const parseUnitDocPhases = _parseUnitDocPhases;

/** One parsed phase, from either grammar: the plan grammar carries `body` and
 *  `layer`/`doneWhen`; the unit-doc bullet carries `validator`/`relevantFiles`
 *  and the citation fields. `tasks` defaults to an empty list when a caller
 *  reads a phase that has none yet. */
export interface Phase {
  number: number;
  title: string;
  body: string[];
  layer?: string | null;
  doneWhen?: string | null;
  tasks: string[];
  taskScan: string[];
  ticks: (string | boolean)[];
  finalCloseOut?: boolean;
  validator?: string | null;
  relevantFiles?: string | null;
  implements?: string | null;
  plannedConsumer?: string | null;
  duplicate?: boolean;
  finalUnitDoc?: boolean;
}

export type PlanPhase = Phase;
export type UnitDocPhase = Phase;

/** A finding raised against one phase: either a box number or a document-rule id. */
export interface PlanFinding {
  box: number;
  reason: string;
}

export interface UnitDocFinding {
  label: string;
  reason: string;
}

/** A document-level finding (re-cut `## Specs`/`## Log`/promise rules). */
export interface SpecFinding {
  id: string;
  reason: string;
}

/** The box-checker result shapes. */
export interface BoxResult {
  findings: string[];
  ambiguous?: string;
  unmapped?: { phase: number; task: number; token: string };
}

export interface LintPhaseResult {
  findings?: PlanFinding[];
  ambiguous?: string;
  unmapped?: { phase: number; task: number; token: string };
}

export type BoxCheck = (phase: Phase) => string[] | BoxResult;

/** The lint result block. */
export interface LintResult {
  verdict: string;
  exitCode: number;
  lines: string[];
}

export interface LintUsageError {
  usageError: string;
}

/** The sibling `decisions.md` promise parse. */
export interface PromiseParse {
  rows: { line: number; surface: string; consumer: string; date: string; owner: string }[];
  quarantined: { line: number; reason: string }[];
}



const LAYERS: readonly string[] = ["schema/db", "domain", "api", "ui", "config/infra", "docs", "hardening", "close-out"];
const HARDENING_LAYERS: Set<string> = new Set(["hardening", "close-out"]);
const HARDENING_TITLE = "Hardening & PR";
const RUNTIME_WORDS: Set<string> = new Set(["bun", "node", "npm", "npx", "git", "grep", "diff", "test", "gh"]);
const EXTENSIONS: readonly string[] = [".md", ".mjs", ".js", ".json", ".yml", ".yaml", ".ts"];
const PATH_SEGMENT = /^[A-Za-z0-9_.-]+$/;
const HAS_LETTER = /[A-Za-z]/;
// F12: the frozen heading separator is exactly `[—-]` — em-dash (U+2014) and
// ASCII hyphen-minus only. It is deliberately not a range and does not include
// en-dash (U+2013): `## P1 – Docs` is not a phase heading (pinned by the
// en-dash corpus case). Verified against the SPEC-frozen grammar — no change.
const PHASE_HEADING = /^ {0,3}#{2,4}\s+P(\d+)\s*[—-]\s*(.*)$/;
/**
 * Strip markdown emphasis (asterisks, underscores, tildes) from both ends of a
 * token in one bounded pass over each end. The `$`-anchored `+`-quantified
 * alternation it replaces retries at every start position and is therefore
 * O(L²) on a token with an interior `*~_` run (`a***…**b`): a ~250 KB crafted
 * plan — linter input that may originate in a third-party forge issue —
 * exceeded 60 s per run and hung the pre-flight gate on node AND bun (F98;
 * the same class as the F64 trailing-trim, fixed the same way).
 */
function trimEmphasisEdges(raw: string): string {
  let start = 0;
  while (start < raw.length && "*_~".includes(raw[start])) start += 1;
  let end = raw.length;
  while (end > start && "*_~".includes(raw[end - 1])) end -= 1;
  return raw.slice(start, end);
}
const INLINE_COMMAND = /`([^`]*)`/g;
const CREATION_VERB = /\b(?:create|creates|created|write|writes|written|scaffold|scaffolds|add a new file|new file)\b/i;
const ENUMERATED = /\((?:\d+|[a-z]|[ivxlcdm]{2,4})\)|\b(?:first|second|third|fourth|fifth)\b|(?<!\S)\d+[.)](?!\S)/gi;

/** Strip backticked spans that are quoted commands (a runtime word leads them). */
function stripQuotedCommands(text: string): string {
  return text.replace(INLINE_COMMAND, (whole: string, inner: string) => {
    const head = inner.trim().split(/\s+/)[0].replace(/:$/, "");
    return RUNTIME_WORDS.has(head) ? " " : whole;
  });
}

/**
 * A path-like token the grammar can judge: one or more `/`-separated segments
 * of `[A-Za-z0-9_.-]`, with an optional trailing slash. A single-pass split,
 * never an anchored nested-quantifier regex: the equivalent
 * `^[C]+(?:\/[C]+)*\/?$` answers differently per engine (V8 matches, JSC
 * reports no-match past ~3 MB), which flipped the verdict between node and bun
 * and bypassed the box-2 fail-closed gate on the first-class runtime (F57).
 */
function isPathToken(token: string): boolean {
  const body = token.endsWith("/") ? token.slice(0, -1) : token;
  if (body.length === 0) return false;
  return body.split("/").every((segment: string) => PATH_SEGMENT.test(segment));
}

/**
 * The frozen target test: a valid token, with a letter, that is a file path
 * (contains `/` or ends in a known extension). A bare numeric ratio (`0/1`, a
 * date) is an assertion, not a target file.
 */
function isTargetToken(token: string): boolean {
  return (
    isPathToken(token) &&
    HAS_LETTER.test(token) &&
    (token.includes("/") || EXTENSIONS.some((extension: string) => token.endsWith(extension)))
  );
}

/**
 * A token that reads as a path (used only to pick candidates): a `/` or a
 * known extension once markdown emphasis edges are removed. A link/URL (it
 * carries a scheme separator) and a glob (its core carries a wildcard) are
 * references, never the task's target file, so neither is a path-like
 * candidate — `*docs/x.md*` keeps its wildcards at the edges only, which
 * `EMPHASIS_EDGE` removes before this test. Discriminating here is what lets
 * the box-2 fail-closed branch cover the whole untokenizable class (F69):
 * every candidate that survives this test is a genuine target the grammar
 * must either map or fail closed on, and ordinary prose with no target stays
 * exempt because it never reaches the candidate set.
 */
function looksPathLike(token: string): boolean {
  const core = trimEmphasisEdges(token);
  if (core.length === 0) return false;
  if (core.includes("://") || /[*?]/.test(core)) return false;
  return core.includes("/") || EXTENSIONS.some((extension: string) => core.endsWith(extension));
}

/**
 * The valid target token embedded in an untokenizable candidate, or `null`.
 * A candidate that only reads as a path because a markdown/punctuation edge or
 * an interior residue was removed still names a real target —
 * `docs/other.md—today`, `docs/other.md…`, `“docs/other.md”`, `*docs/x.md*`,
 * `~/notes/x.md` — so a `!valid` candidate carrying one must fail closed like
 * any other unmappable target (F56/F63/F69). A candidate with no embedded
 * target is prose that merely contains a `/` (an inline `--body`/heredoc note,
 * a URL, a glob) and stays exempt.
 */
function embeddedTarget(token: string): string | null {
  // F99: a single `matchAll` pass over the allowed-run class — the exact
  // complement of the old `split(/[^A-Za-z0-9_./-]+/)` delimiter — replaces
  // materializing every run as an array before judging any of them. The
  // per-run work (edge-slash trim, `//` collapse, `isTargetToken`) is O(run)
  // and the runs partition the token, so the whole scan is O(n) in the token
  // length with no quadratic retry. The result is identical to the split form
  // (differentially fuzzed over 500k random tokens).
  for (const match of token.matchAll(/[A-Za-z0-9_./-]+/g)) {
    const candidate = trimEdgeSlashes(match[0]);
    if (candidate === "") continue;
    // A repeated separator (`scripts//evil.mjs`) still names a real POSIX
    // target — interchangeable with `scripts/evil.mjs` — but the frozen token
    // grammar accepts only one-or-more `/`-separated segments, so the token is
    // untokenizable and must fail closed instead of dropping to targetless
    // prose and skipping the layer check (F74; the F69 class one segment
    // short of the class boundary).
    const collapsed = candidate.includes("//") ? candidate.replace(/\/{2,}/g, "/") : candidate;
    if (isTargetToken(collapsed)) return collapsed;
  }
  return null;
}

/**
 * Strip the grammar's edge characters — whitespace, backticks, sentence
 * punctuation and the `·`/dash line separators — from a declared `Layer:`
 * value in one bounded pass over each end. Used so the value can be matched
 * against the closed layer enum exactly, instead of being narrowed to its
 * first whitespace token (F72).
 */
function stripDeclaredEdges(value: string): string {
  const LEAD = "` \t";
  const TRAIL = "` \t.,;:·—–";
  let start = 0;
  let end = value.length;
  while (start < end && LEAD.includes(value[start])) start += 1;
  while (end > start && TRAIL.includes(value[end - 1])) end -= 1;
  return value.slice(start, end);
}

/**
 * Trim markdown/punctuation edges in one bounded pass over each end. The
 * trailing edge used to be a `$`-anchored `+`-quantified class, which retries
 * at every start position and is therefore O(L²) on a punctuation-run token
 * (`.....name`): a ~244 KB crafted plan — linter input that may originate in a
 * third-party forge issue — exceeded 60 s per run and hung the pre-flight gate
 * (F64). Two bounded scans are O(L) and answer identically on node and bun.
 */
/** Trim leading/trailing slashes in one bounded pass over each end (F99). */
function trimEdgeSlashes(value: string): string {
  let start = 0;
  while (start < value.length && value[start] === "/") start += 1;
  let end = value.length;
  while (end > start && value[end - 1] === "/") end -= 1;
  return value.slice(start, end);
}

const LEAD_EDGE = "`\"'({[";
const TRAIL_EDGE = "`\"')]}.,;:!?";
function trimTokenEdges(raw: string): string {
  let start = 0;
  while (start < raw.length && LEAD_EDGE.includes(raw[start])) start += 1;
  let end = raw.length;
  while (end > start && TRAIL_EDGE.includes(raw[end - 1])) end -= 1;
  return raw.slice(start, end);
}

/** Whitespace-split path-like candidates in document order, with the grammar's verdict. */
function candidatePathTokens(text: string): { token: string; valid: boolean }[] {
  const candidates: { token: string; valid: boolean }[] = [];
  for (const raw of stripQuotedCommands(text).split(/\s+/)) {
    const token = trimTokenEdges(raw);
    if (!looksPathLike(token)) continue;
    candidates.push({ token, valid: isPathToken(token) });
  }
  return candidates;
}

/** Every judgeable path-like token in the text, outside quoted command spans. */
function pathTokens(text: string): string[] {
  return candidatePathTokens(text)
    .filter(({ token }) => isTargetToken(token))
    .map(({ token }) => token);
}

/** A test file: basename contains `.test.` (frozen mechanical definition). */
function isTestFile(target: string): boolean {
  return (target.split("/").pop() ?? "").includes(".test.");
}

/**
 * The frozen target-file → layer prefix table (SPEC §Design, box-2), plus the
 * owner-sanctioned test-only shape: in a phase declared `hardening`, a test
 * file maps to `hardening` (the F7 fold — a test-only phase is not blocked on
 * its own tests). `close-out` is deliberately **not** given the mapping (the
 * owner rule names `hardening` only), so it keeps the prefix table.
 */
function layerForTarget(target: string, phaseLayer: string | null | undefined): string | null {
  if (phaseLayer === "hardening" && isTestFile(target)) return "hardening";
  if (target.startsWith("skills/") || target.startsWith("docs/") || target.startsWith("template/")) return "docs";
  if (target.startsWith("scripts/") || target.startsWith("tests/") || target.startsWith("packages/") || target.startsWith(".github/") || target.startsWith(".agentic-workflow/")) return "config/infra";
  if (target.endsWith(".md")) return "docs";
  return null;
}

/** Title-deliverable: lowercased, kebab-cased, `&` a separator, articles dropped. */
function titleDeliverable(title: string): string {
  return title
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/\b(?:the|a|an)\b/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Normalize every JavaScript line terminator before parsing (F44), plus the
 * whole Unicode `Cf` (format) class (F73, F100). A lone CR, or a
 * U+2028/U+2029 inside a heading or a task line, renders as no line break at
 * all yet terminates `.` and `$` in the grammar regexes — so the line silently
 * failed every match, whole phases vanished from the parse, the task budget
 * went unchecked, and the lint answered a false `PASS`. CR becomes the line
 * ending it is in Markdown; U+2028/U+2029 become a space, because Markdown has
 * no line break there and the content must stay on its line, never vanish.
 *
 * The invisible format characters take two passes, and the order is the whole
 * point. `Cf` is matched as the *property*, never as an enumerated list: every
 * enumerated version of this rule shipped one member short — F91 fixed
 * U+200B/U+FEFF and left U+200C, U+200D, U+00AD, U+2060 and U+061C eliding the
 * heading just the same, because the defect is the class, not its members
 * (F100). A run of them at the start of a line is *removed* rather than turned
 * into a space — a BOM in front of `### P2`, with or without indentation, would
 * otherwise push the heading past the grammar's ` {0,3}` allowance and the
 * valid plan answered `BLOCKED: no-phases` (F102; reachable from any plan
 * written by PowerShell's `Out-File` or legacy Notepad, which emit a BOM by
 * default). Everywhere else they become a space: Markdown renders them as
 * nothing, so the content must stay on its line and never vanish.
 */
function normalizeTerminators(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/[\u2028\u2029]/g, " ")
    .replace(/(^|\n)( *)\p{Cf}+/gu, "$1$2")
    .replace(/\p{Cf}/gu, " ");
}

/**
 * Parse the phase headings and their bodies out of a Markdown plan.
 *
 * Fenced code blocks are recognized before any other grammar rule and
 * contribute nothing to the parse (F33 re-cut): no phase heading,
 * `Layer:`/`Done-when:` line, or task inside a fence is recognized, and the
 * fence lines themselves are inert. An unclosed fence runs to end of file
 * (GFM semantics), so everything after it is fenced — deterministic, never a
 * guess.
 */
function parsePhases(text: string): PlanPhase[] {
  const phases: PlanPhase[] = [];
  let current: PlanPhase | null = null;
  let fence: { char: string; length: number } | null = null;
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (fence) {
      if (closesFence(trimmed, fence)) fence = null;
      continue;
    }
    const opened = openFence(trimmed);
    if (opened) {
      fence = opened;
      continue;
    }
    const heading = PHASE_HEADING.exec(line);
    if (heading) {
      current = { number: Number(heading[1]), title: heading[2].trim(), body: [], tasks: [], taskScan: [], ticks: [] };
      phases.push(current);
      continue;
    }
    if (current) current.body.push(line);
  }
  return phases.map((phase): PlanPhase => {
    const layerIndex = phase.body.findIndex((line) => /^\s*Layer:\s*\S/.test(line));
    // The declared value is matched against the closed enum exactly, never
    // narrowed to its first whitespace token: `Layer: docs, ui` (the two-layer
    // shape the rule owner forbids) used to lint clean as `docs`, so a
    // malformed or out-of-enum value silently guessed instead of failing closed
    // (F72, SPEC: a missing, malformed, or out-of-enum `Layer:` line makes the
    // file unparseable — never guess, never partially judge).
    const layerText =
      layerIndex === -1
        ? null
        : stripDeclaredEdges(
            phase.body[layerIndex]
              .replace(/.*?Layer:\s*/, "")
              .split(/Done-when:/)[0]
              // The canonical committed shape is `Layer: <enum> · <prose>` (the
              // tail wraps onto following lines): only the first `·`-segment is
              // the declared value, so a prose tail cannot reject the phase
              // (F80). A genuine second layer (`docs, ui`) has no `·` and stays
              // a whole-value reject (F72).
              .split("·")[0],
          );
    const layer = layerText !== null && LAYERS.includes(layerText) ? layerText : null;
    const doneIndex = phase.body.findIndex((line) => /Done-when:/.test(line));
    let doneWhen = null;
    if (doneIndex !== -1) {
      const block = [phase.body[doneIndex].replace(/.*?Done-when:\s*/, "")];
      for (let i = doneIndex + 1; i < phase.body.length; i += 1) {
        if (phase.body[i].trim() === "" || /^\s*-\s*\[/.test(phase.body[i])) break;
        block.push(phase.body[i].trim());
      }
      doneWhen = block.join(" ").trim();
    }
    // Tasks (F85 re-cut): the checkbox line is the task, and immediately
    // following wrapped-continuation lines — non-empty body lines whose run
    // ends at a blank line, a heading, the next task, a layer-declaration, or
    // a `Done-when:` line — join the parent task's scan text for boxes 4–7.
    // `tasks` keeps the checkbox line alone (boxes 2–3 scope: per-line targets
    // and task count); `taskScan` carries the joined text (boxes 4–7 scope:
    // deliverable shape, decision words, scope mutation, gates). Fence lines
    // never reach the body (the parser drops them), so fence-inertness is
    // preserved.
    const tasks = [];
    const taskScan = [];
    const ticks = [];
    for (let i = 0; i < phase.body.length; i += 1) {
      const match = /^\s*- \[([ x])\] (.+)$/.exec(phase.body[i]);
      if (!match) continue;
      const parts = [match[2].trim()];
      let j = i + 1;
      for (; j < phase.body.length; j += 1) {
        const line = phase.body[j];
        const trimmed = line.trim();
        if (
          trimmed === "" ||
          /^\s*- \[([ x])\] /.test(line) ||
          /^#{1,6}\s/.test(trimmed) ||
          /^\s*Layer:\s*\S/.test(line) ||
          /Done-when:/.test(line)
        ) break;
        parts.push(trimmed);
      }
      i = j - 1;
      tasks.push(parts[0]);
      ticks.push(match[1] === "x");
      taskScan.push(parts.join(" "));
    }
    return { ...phase, layer, doneWhen, tasks, taskScan, ticks };
  });
}

function enumeratedCount(text: string): number {
  const matches = text.match(ENUMERATED);
  return matches ? matches.length : 0;
}

function createdTargets(text: string): string[] {
  if (!CREATION_VERB.test(text)) return [];
  return [...new Set(pathTokens(text))];
}

/**
 * Neutralize plan-derived text before echoing it into a finding line (F21).
 * A phase title can originate in a third-party forge issue body (`plan-fix`),
 * and a task target is plan text too, so both echo sites go through here: the
 * echo must carry neither instructions nor fake block lines into the stdout
 * block the consumer skills paste: control and format characters become
 * spaces, backticks are dropped, whitespace collapses, verdict-like literals
 * (`Phase-lint:`, `verdict`, `fingerprint`) are broken up so a
 * substring-grepping consumer can never mistake echoed text for a block line
 * (F49), including derived forms such as `Phase-linting`/`fingerprinting`
 * (F55 — the leading word boundary breaks the token at the word start, so no
 * trailing `\b` may be required), and the framework's own finding-line shape
 * `P<n> box-<n>:` together with its leading phase token (F66 — a crafted title
 * could otherwise carry a verbatim fake finding body into the echo), and
 * the length is bounded. Rule decisions read the RAW text; only the echo is
 * sanitized.
 */
function sanitizeEcho(text: unknown, limit = 120): string {
  const cleaned = String(text)
    // Every character outside printable ASCII is replaced, so no Unicode
    // lookalike (a Greek `Ρ` for `P`, a Cyrillic `а` for `a`) can impersonate
    // a block-line token in the echo. Cc/Cf were already neutered; F71 extends
    // the strip to the whole lookalike class: destroying the glyph is what
    // makes a forged token unreadable rather than merely byte-different.
    .replace(/[^\x20-\x7e]+/g, " ")
    .replace(/`+/g, "")
    // The token families are broken wherever they appear, not only at a word
    // boundary: a junk prefix byte (`xPhase-lint`) defeated the old leading
    // `\b` and carried a byte-exact fake through the echo (F71).
    .replace(/(phase-lint|verdict|fingerprint)/gi, (word) => `${word[0]} ${word.slice(1)}`)
    .replace(/(P\d+)\s+(box)\s*-\s*(\d+)/gi, (_, phase, box, n) => `${phase[0]} ${phase.slice(1)} ${box[0]} ${box.slice(1)}-${n}`)
    .replace(/(box)\s*-\s*(\d+)/gi, (_, box, n) => `${box[0]} ${box.slice(1)}-${n}`)
    .replace(/P(\d+)\b/g, (_, n) => `P ${n}`)
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.length > limit ? `${cleaned.slice(0, limit)}…` : cleaned;
}

/** Box 1 — the title names ONE deliverable. */
const SYMBOL_JOINER = /[\p{L}\p{N}_]\s*[+,/&]\s*[\p{L}\p{N}_]/u;
const WORD_JOINER = /(?:^|[^\p{L}\p{N}_])[\p{L}\p{N}_]+\s+(?:and|y)\s+[\p{L}\p{N}_]+(?:$|[^\p{L}\p{N}_])/iu;
function box1(phase: PlanPhase): string[] {
  const title = phase.title.trim();
  if (title === HARDENING_TITLE) return [];
  // The frozen input grammar requires a title (`^P(\d+)\s*[—-]\s*(.+)$`) and
  // the rule is that it names one deliverable, so an empty (or
  // whitespace-only) one names none. The F91 fold admitted the shape into the
  // parse — an empty heading must never elide its phase — which left it
  // linting `PASS (8/8)` with an empty fingerprint slug (F101).
  if (title === "") return ["title names no deliverable — the heading carries an empty title"];
  const shown = sanitizeEcho(title);
  if (SYMBOL_JOINER.test(title)) return [`title joins deliverables with “+”, “,”, “/” or “&”: “${shown}”`];
  if (WORD_JOINER.test(title)) return [`title joins deliverables with “and”/“y”: “${shown}”`];
  return [];
}

/** Box 2 — one declared layer; every task target belongs to it. */
function box2(phase: PlanPhase): BoxResult {
  const findings = [];
  for (const [index, task] of phase.tasks.entries()) {
    for (const { token, valid } of candidatePathTokens(task)) {
      // Every path-like candidate the grammar cannot tokenize but that carries
      // an embedded target is ambiguous, never silently targetless: dropping
      // one let the task be judged exempt and the layer check never ran — a
      // false PASS. That covers the emphasis-wrapped shape (F56), the
      // `~`-stripped shape (F63) and the whole untokenizable class (F69: an
      // em-dash, ellipsis or curly-quote residue). Prose that carries no target
      // (an inline `--body`/heredoc note) stays exempt, and a URL or a glob is
      // never a candidate at all (`looksPathLike` rejects those references).
      if (!valid) {
        if (embeddedTarget(token) !== null) return { findings, ambiguous: token };
        continue;
      }
      if (!isTargetToken(token)) continue;
      const layer = layerForTarget(token, phase.layer);
      // A target no shipped prefix maps is the *project's* tree, not a broken
      // document: the phase-block grammar and its prefix table are this
      // repository's own shape (owner: `skills/phase-contract/SKILL.md`), and the
      // unit-doc grammar — what every seeded template ships — never reads this
      // box. Failing closed by name keeps the cause actionable instead of folding
      // it into the untokenizable `unparseable` class (issue #717).
      if (layer === null) return { findings, unmapped: { phase: phase.number, task: index + 1, token } };
      if (layer !== phase.layer) findings.push(`task ${index + 1} target \`${sanitizeEcho(token)}\` belongs to layer ${layer}, not ${phase.layer}`);
      break;
    }
  }
  return { findings };
}

/** Box 3 — task count within the phase budget (the final close-out keeps ≤ 10). */
function box3(phase: PlanPhase): string[] {
  if (phase.tasks.length === 0) return [`phase has 0 tasks (minimum 1 for layer ${phase.layer})`];
  const limit = phase.finalCloseOut ? 10 : 8;
  return phase.tasks.length > limit ? [`phase has ${phase.tasks.length} tasks (limit ${limit} for layer ${phase.layer})`] : [];
}

/** Box 4 — one checkbox = one deliverable. */
function box4(phase: PlanPhase): string[] {
  const findings = [];
  for (const [index, task] of phase.tasks.entries()) {
    const arrows = (task.match(/→/g) || []).length;
    if (arrows >= 2) {
      findings.push(`task ${index + 1} is a → chain of ${arrows + 1} steps`);
      continue;
    }
    const enumerated = enumeratedCount(task);
    if (enumerated > 3) {
      findings.push(`task ${index + 1} enumerates ${enumerated} cases`);
      continue;
    }
    const created = createdTargets(task);
    if (created.length > 1) findings.push(`task ${index + 1} creates ${created.length} files of distinct concerns`);
  }
  return findings;
}

/**
 * Standalone alternatives word (box-5, F30 re-cut): a case-insensitive `or`
 * with no word character and no hyphen adjacent on either side. Embedded forms
 * (`editor`) and hyphen-joined compounds (`equal-or-greater`) are one token,
 * never a joiner — the same compound-word rule box-1 uses. This subsumes the
 * previously frozen narrower `either … or` shape.
 */
const STANDALONE_OR = /(?<![\p{L}\p{N}_-])or(?![\p{L}\p{N}_-])/iu;
function hasStandaloneOr(task: string): boolean {
  return STANDALONE_OR.test(task);
}

/**
 * The SPEC-frozen `If .* then (add|remove|move|split|merge|defer)` scan over
 * the whole task text: the `.*` may cross sentence periods (F38), but the scope
 * verb must sit immediately after a `then` that follows an `if` — the greedy
 * `.*` backtracks onto any qualifying `then`, so a verb later in the tail never
 * satisfies the pattern. Searching the whole tail for the verb (plus the `\w*`
 * derived forms) was a false BLOCK (F54).
 */
function hasIfThenScopeChange(task: string): boolean {
  const at = task.search(/\bif\b/i);
  if (at === -1) return false;
  return /\bthen\s+(?:add|remove|move|split|merge|defer)\b/i.test(task.slice(at));
}

/** Box 5 — zero decision words. */
function box5(phase: PlanPhase): string[] {
  const findings = [];
  for (const [index, task] of phase.tasks.entries()) {
    if (/\b(?:decide|decides|decided|choose|chooses|choosing)\b/i.test(task)) findings.push(`task ${index + 1} carries a decision word`);
    else if (hasStandaloneOr(task)) findings.push(`task ${index + 1} offers either/or alternatives`);
    else if (hasIfThenScopeChange(task)) findings.push(`task ${index + 1} carries an “If … then” scope change`);
  }
  return findings;
}

/**
 * Single-pass move-target scan over the whole task text: the SPEC-frozen
 * `move(s)? .*(to|into) P\d+` lets the middle span cross sentence periods, so
 * sentence bounding was fail-open (F38). A `to|into P<n>` after the first
 * move/defer verb also follows every later one, so one linear walk is
 * equivalent to the frozen per-verb form.
 */
function movesToPhase(task: string): boolean {
  const at = task.search(/\b(?:moves?|defers?)\b/i);
  if (at === -1) return false;
  return /\b(?:to|into)\s+P\d+\b/i.test(task.slice(at));
}

/** Box 6 — no conditional scope mutation across phases. */
function box6(phase: PlanPhase): string[] {
  const findings = [];
  for (const [index, task] of phase.tasks.entries()) {
    if (movesToPhase(task)) findings.push(`task ${index + 1} moves work to another phase`);
  }
  return findings;
}

/**
 * Box 7 — no external/manual gates inside implementation phases. `manual` and
 * `ask the user` are layer-scoped (allowed anywhere in a hardening/close-out
 * phase); `gh pr` is position-scoped — SPEC §Design box-7 fails it "in a phase
 * other than the final hardening phase" (F39).
 */
function box7(phase: PlanPhase): string[] {
  // The two exemptions are both positional: the plan grammar calls the final
  // hardening/close-out phase `finalCloseOut`; the unit-doc grammar declares no
  // layer, so its own flag marks the final bullet (the unit doc's
  // verification/close-out line) — see `skills/phase-contract/SKILL.md`.
  const hardened = HARDENING_LAYERS.has(phase.layer ?? "") || phase.finalUnitDoc === true;
  const findings = [];
  for (const [index, task] of phase.tasks.entries()) {
    const manualGate = !hardened && (/manual/i.test(task) || /\bask the users?\b/i.test(task));
    const forgeGate = /\bgh pr\b/i.test(task) && !phase.finalCloseOut && !phase.finalUnitDoc;
    if (manualGate || forgeGate) {
      findings.push(`task ${index + 1} carries a manual/external gate outside the hardening phase`);
    }
  }
  return findings;
}

/**
 * Box 8 — machine-checkable done-when. The outcome vocabulary covers the
 * explicit exit forms committed plans actually use — `exits 0`, `exit code 2`
 * and `exits with code 0` (F45/F65) — while a bare arrow or a command with no
 * outcome still fails.
 *
 * F42: an arrow must be followed by at least one alphanumeric inside its first
 * non-space run, so a bare `→`/`->` or punctuation-only filler (`→.`, `→!`) is
 * not an outcome. F15: `pass`/`passes`/`passed` are matched as whole words —
 * the trailing `\b` also rejects `passing`, the leading `\b` rejects
 * `bypasses` — and `empty`/`matches`/`zero` stay word-anchored so `nonempty`
 * is not `empty`.
 */
const OUTCOME_ANCHOR = /→\s*\S*[A-Za-z0-9]|->\s*\S*[A-Za-z0-9]|\bexits?(?:\s+with)?(?:\s+code)?\s+(?:\d+|zero)\b|\b(?:empty|matches|zero)\b|\bpass(?:es|ed)?\b/i;
function box8(phase: PlanPhase): string[] {
  if (!phase.doneWhen) return ["phase body has no `Done-when:` line"];
  if (!/`[^`]+`/.test(phase.doneWhen)) return ["`Done-when:` carries no backticked command"];
  if (!OUTCOME_ANCHOR.test(phase.doneWhen)) return ["`Done-when:` carries no expected outcome"];
  return [];
}

const BOXES: BoxCheck[] = [box1, box2, box3, box4, box5, box6, box7, box8];

/**
 * An executed phase: every checkbox in it is ticked. Execution progress is the
 * one corroboration the bytes carry that a phase already ran, and it is what
 * the replan append contract needs (F25): appending the mandated fresh final
 * `Hardening & PR` makes the executed hardening non-last, and boxes 3 and 7
 * are positional — so without this the executed phase is retro-blocked and a
 * replanned plan can never be emitted.
 *
 * Scope is deliberately minimal: only boxes 3 (task budget) and 7 (external
 * gates, `gh pr`) consult it, because those are the two the placement rule
 * disturbs; boxes 1, 2, 4, 5, 6 and 8 stay armed for an executed phase, so a
 * plan that pre-ticks a phase to dodge a check still fails (pinned by the
 * corpus triple). The rule is stated owner-side in
 * `skills/phase-contract/SKILL.md`, which owns the eight rules.
 */
const executedPhase = (phase: PlanPhase): boolean => Array.isArray(phase.ticks) && phase.ticks.length > 0 && phase.ticks.every(Boolean);

/** Check one phase; returns { findings: [{box, reason}] }, { ambiguous } or { unmapped }. */
function lintPhase(phase: PlanPhase): LintPhaseResult {
  const findings: PlanFinding[] = [];
  const historical = executedPhase(phase);
  for (const [index, check] of BOXES.entries()) {
    // The executed-phase exemption (F25): a phase that already ran is not
    // re-judged by the two positional boxes. See `executedPhase` for why the
    // scope stops there.
    if (historical && (index === 2 || index === 6)) continue;
    // F85 re-cut: boxes 4–7 (positions 3–6) scan the joined task text; boxes
    // 1–3 and 8 keep their own scopes (title, per-line targets, task count,
    // done-when).
    const view = index >= 3 && index <= 6 && phase.taskScan
      ? { ...phase, tasks: phase.taskScan }
      : phase;
    const result = check(view);
    if (result && !Array.isArray(result)) {
      if (result.ambiguous) return { ambiguous: result.ambiguous };
      if (result.unmapped) return { unmapped: result.unmapped };
      for (const reason of result.findings) findings.push({ box: index + 1, reason });
      continue;
    }
    for (const reason of result) findings.push({ box: index + 1, reason });
  }
  return { findings };
}

/**
 * Unit-doc bullet grammar (fix #272; mapping owned by
 * `skills/phase-contract/SKILL.md`).
 *
 * A lane-written unit doc has no phase headings: its `## Tasks` section holds
 * one `P<n> — <task> (validator: …)` bullet per phase, optionally followed by a
 * nested `- Relevant files: <path, path…>` line. The sub-section is metadata —
 * it is never counted as a task, never scanned by a rule, and never reaches a
 * box-2 target; a malformed one fails the phase closed under its own
 * `relevant-files:` finding id rather than being dropped.
 */

/** A `Relevant files:` entry must name a path or a glob — fail closed else. */
function isPathOrGlob(entry: string): boolean {
  if (entry === "" || /\s/.test(entry)) return false;
  if (entry.includes("*") || entry.includes("?")) return true;
  return entry.includes("/") || EXTENSIONS.some((extension: string) => entry.endsWith(extension));
}

/** Box 8's unit-doc reading: the bullet's `(validator: …)` span is its done-when. */
function box8UnitDoc(phase: UnitDocPhase): string[] {
  if (phase.validator === null || phase.validator === undefined || phase.validator === "") {
    return ["bullet carries no `(validator: …)`"];
  }
  if (!/`[^`]+`/.test(phase.validator)) return ["`(validator: …)` carries no backticked command"];
  if (!OUTCOME_ANCHOR.test(phase.validator)) return ["`(validator: …)` carries no expected outcome"];
  return [];
}

/** Validate the metadata sub-section; an absent one is valid, a broken one is not. */
function relevantFilesFindings(phase: UnitDocPhase): string[] {
  if (phase.relevantFiles === null || phase.relevantFiles === undefined) return [];
  const raw = phase.relevantFiles.trim();
  if (raw === "") return ["sub-section carries no entries"];
  const findings = [];
  for (const entry of raw.split(",").map((value: string) => value.trim())) {
    if (entry === "") findings.push("entry is empty");
    else if (!isPathOrGlob(entry)) findings.push(`entry \`${sanitizeEcho(entry)}\` is neither a path nor a glob`);
  }
  return findings;
}

/** Judge one unit-doc phase against the mapped boxes; returns `{ findings }`. */
function lintUnitDocPhase(phase: UnitDocPhase, isLast: boolean): { findings: UnitDocFinding[]; ambiguous?: string } {
  phase.finalUnitDoc = isLast;
  const findings: UnitDocFinding[] = [];
  if (phase.duplicate) findings.push({ label: "box-3", reason: `duplicate unit-doc phase P${phase.number}` });
  for (const [index, check] of BOXES.entries()) {
    // Boxes 1–2 have no input in this grammar (no separate title line, no
    // layer); box 3's per-phase budget is structural (a bullet is one task)
    // and its duplicate case is raised above.
    if (index <= 2) continue;
    if (index === 7) {
      for (const reason of box8UnitDoc(phase)) findings.push({ label: "box-8", reason });
      continue;
    }
    const view = index >= 3 && index <= 6 ? { ...phase, tasks: phase.taskScan } : phase;
    const result = check(view);
    if (result && !Array.isArray(result)) {
      if (result.ambiguous) return { findings, ambiguous: result.ambiguous };
      for (const reason of result.findings) findings.push({ label: `box-${index + 1}`, reason });
      continue;
    }
    for (const reason of result) findings.push({ label: `box-${index + 1}`, reason });
  }
  for (const reason of relevantFilesFindings(phase)) findings.push({ label: "relevant-files", reason });
  return { findings };
}

/**
 * The re-cut document's own rules — issue #308. A migrated unit doc carries
 * `## Specs` (requirements quoting the requester verbatim), `## Tasks` (each
 * bullet linked to the `S#` it implements) and `## Log` (a closed kind token per
 * line). The legacy shape has none of these sections; the checks below are inert
 * for it, so both shapes lint through the same entry point.
 *
 * Each finding is `{ id, reason }`, reported as `<id>: <reason>` — the ids are
 * the linter's own vocabulary, not a box number, because these are document
 * rules rather than per-phase boxes.
 *
 * The closed citation set (feat 745, decisions D3/D4): a phase may cite its
 * requirements through `(Implements: …)` or — scaffold work — through a
 * `(Planned consumer: <surface, …>)` cell resolved against the linted doc's
 * sibling `decisions.md` `residual-promise@1` rows; a base requirement no phase
 * implements is suppressed only by a reasoned `(skip: <reason>)` marker, and
 * an unreasoned one is refused under its own id. `promises` is the sibling
 * decisions document already parsed by the runner's caller; an absent parse
 * spends no rows to resolve against, and the refusal names the gap.
 */
function specByReferenceFindings(text: string, phases: UnitDocPhase[], promises: PromiseParse = { rows: [], quarantined: [] }): SpecFinding[] {
  const findings: SpecFinding[] = [];
  const specs = parseSpecs(text);
  const log = parseLog(text);
  const sections = { specs: sectionText(text, "Specs"), log: sectionText(text, "Log"), findings: sectionText(text, "Findings") };

  // The re-cut shape is all-or-nothing in BOTH directions: a document that
  // carries either `## Log` or `## Specs` must carry the other, or its receipt is
  // split across two grammars and every reader would have to guess which one
  // holds the truth. The router already refuses a half-migrated doc against its
  // own shape table, so a one-direction check let the linter and the router
  // disagree about the same document (#308 review, F1).
  if (sections.log !== null && sections.specs === null) {
    findings.push({ id: "spec-section-missing", reason: "a document carrying ## Log must also carry ## Specs" });
    return findings;
  }
  if (sections.specs !== null && sections.log === null) {
    findings.push({ id: "log-section-missing", reason: "a document carrying ## Specs must also carry ## Log" });
    return findings;
  }
  if (specs.present === false) return findings;

  const declared = new Set(specs.requirements.map((requirement) => requirement.id));
  const missingQuote = specs.requirements.filter((requirement) => requirement.quote === null);
  for (const requirement of missingQuote) {
    findings.push({ id: "spec-quote-missing", reason: requirement.id });
  }
  if (specs.requirements.length === 0) {
    findings.push({ id: "spec-quote-missing", reason: "## Specs declares no `**S# — title.**` requirement" });
  }

  // Every base requirement is implemented by some phase; a correction id (`S1a`)
  // narrows or widens one already implemented, so it needs no phase of its own,
  // and a base requirement carrying a reasoned `(skip: <reason>)` marker
  // (feat 745, decision D4) is its own written skip — the only suppression of
  // `spec-unlinked`. An unreasoned marker is refused under its own id: a skip
  // without a reason is no skip at all.
  const implemented = new Set();
  const plannedCited = new Set();
  for (const phase of phases) {
    const raw = phase.implements;
    const planned = phase.plannedConsumer;
    if (planned !== null && planned !== undefined && planned.trim() !== "") plannedCited.add(phase.number);
    if (raw === null || raw === undefined) {
      if (plannedCited.has(phase.number)) {
        // The planned-consumer cell is the task's citation (D3); only its
        // surfaces must resolve below — never a second `(Implements: …)` demand.
        continue;
      }
      findings.push({ id: "task-link-missing", reason: `P${phase.number} links no requirement — add \`(Implements: S…)\`` });
      continue;
    }
    const ids = raw.split(",").map((value: string) => value.trim()).filter(Boolean);
    if (ids.length === 0) {
      if (plannedCited.has(phase.number)) continue;
      findings.push({ id: "task-link-missing", reason: `P${phase.number} carries an empty \`(Implements: …)\` link` });
      continue;
    }
    for (const id of ids) {
      if (!declared.has(id)) {
        // The link's value is unit text with no charset bound (`IMPLEMENTS_LINK`
        // takes anything up to the closing paren), so the echo is sanitized like
        // every other unit-derived token the block prints (F49/F52/F66).
        findings.push({ id: "task-link-dangling", reason: `P${phase.number} implements ${sanitizeEcho(id, 60)}, which ## Specs does not declare` });
        continue;
      }
      implemented.add(id);
    }
  }
  for (const requirement of specs.requirements) {
    if (/[a-z]$/.test(requirement.id)) continue;
    if (!implemented.has(requirement.id)) {
      const skip = requirement.skip;
      if (skip !== null && skip !== undefined && skip !== "") continue;
      if (skip === "") {
        findings.push({ id: "spec-skip-unreasoned", reason: `${requirement.id} carries a skip marker with no reason` });
      }
      findings.push({ id: "spec-unlinked", reason: `${requirement.id} is implemented by no phase` });
    }
  }

  // The scaffold task's planned-consumer citation (feat 745, decision D3):
  // each cited surface must appear as a `residual-promise@1` row's surface in
  // the sibling `decisions.md`. A surface no resolved row carries but a
  // quarantined row might names that quarantine — a malformed promise record
  // cannot be proven absent, so the citation refuses there instead of
  // guessing a resolution out of a broken promise record. The echo is sanitized like
  // every unit-derived token (F49/F52/F66).
  for (const phase of phases) {
    const planned = phase.plannedConsumer;
    if (planned === null || planned === undefined) continue;
    for (const named of planned.split(",").map((value: string) => value.trim()).filter(Boolean)) {
      const surface = named.replace(/^`(.*)`$/, "$1").trim();
      if (surface === "") continue;
      if (promises.rows.some((row) => row.surface === surface)) continue;
      const quarantine = promises.quarantined[0];
      if (quarantine !== undefined) {
        findings.push({
          id: "planned-consumer-quarantined",
          reason: `P${phase.number}'s planned consumer \`${sanitizeEcho(surface)}\` resolves to a quarantined \`${PROMISE_CONTRACT_ID}\` row (\`decisions.md:${quarantine.line}\` — ${quarantine.reason})`,
        });
      } else {
        findings.push({
          id: "planned-consumer-unresolved",
          reason: `P${phase.number}'s planned consumer \`${sanitizeEcho(surface)}\` matches no \`${PROMISE_CONTRACT_ID}\` row in \`decisions.md\``,
        });
      }
    }
  }

  // The log's kind token is a closed vocabulary published by the template block;
  // anything else is a line no reader can route.
  for (const line of log.lines) {
    if (!LOG_KINDS.includes(line.kind)) {
      findings.push({ id: "log-kind", reason: `${line.token} is not one of ${LOG_KINDS.join(", ")}` });
    }
  }
  return findings;
}

/** The full run over a unit doc's bullet phases — same block shape, `6/6` boxes. */
function lintUnitDocPhases(phases: UnitDocPhase[], orphans: string[] = [], text = "", promises: PromiseParse = { rows: [], quarantined: [] }): LintResult {
  const fingerprints: string[] = [];
  const results: { phase: UnitDocPhase; findings: UnitDocFinding[] }[] = [];
  for (const [index, phase] of phases.entries()) {
    fingerprints.push(`P${phase.number}:unit-doc:${(phase.tasks ?? []).length}:${titleDeliverable(phase.title)}`);
    const result = lintUnitDocPhase(phase, index === phases.length - 1);
    if (result.ambiguous) {
      return { verdict: "BLOCKED: unparseable", exitCode: 1, lines: ["verdict BLOCKED: unparseable", `fingerprint: ${digest([])}`] };
    }
    results.push({ phase, findings: result.findings });
  }

  const lines = [];
  let blocked = false;
  for (const [index, { phase, findings }] of results.entries()) {
    if (findings.length === 0) {
      lines.push(`P${phase.number} Phase-lint: PASS (6/6) · fingerprint ${fingerprints[index]}`);
      continue;
    }
    blocked = true;
    for (const finding of findings) lines.push(`P${phase.number} ${finding.label}: ${finding.reason}`);
    const summary = findings[0].label.replace(/^box-/, "box ");
    lines.push(`P${phase.number} Phase-lint: BLOCKED — ${summary}: ${findings[0].reason}`);
  }
  // A sub-section attached to no bullet is a document-shape failure: reported
  // under its own id so a read set can never be dropped silently (F-2), even
  // when the document itself carries no phase.
  for (let index = 0; index < orphans.length; index += 1) {
    blocked = true;
    lines.push("relevant-files: sub-section is not attached to a bullet phase");
  }
  // #308: the re-cut document's own rules, reported before the verdict — they
  // apply to the document, never to one phase, so they are not box findings.
  for (const finding of specByReferenceFindings(text, phases, promises)) {
    blocked = true;
    lines.push(`${finding.id}: ${finding.reason}`);
  }
  lines.push(blocked ? "verdict BLOCKED: lint-blocked" : "verdict PASS");
  lines.push(`fingerprint: ${digest(fingerprints)}`);
  return { verdict: blocked ? "BLOCKED: lint-blocked" : "PASS", exitCode: blocked ? 1 : 0, lines };
}

/** The full run over one Markdown document. */
export function lintPlan(text: string, promises: PromiseParse = { rows: [], quarantined: [] }): LintResult {
  const normalized = normalizeTerminators(text);
  const phases = parsePhases(normalized);
  if (phases.length === 0) {
    // Second grammar (fix #272): a lane-written unit doc carries no phase
    // headings, only bullets in its `## Tasks` section. Both grammars are
    // exhausted before the file may answer `no-phases`.
    const { phases: unitDocPhases, orphans } = parseUnitDocPhases(normalized);
    if (unitDocPhases.length === 0) {
      return { verdict: "BLOCKED: no-phases", exitCode: 1, lines: ["verdict BLOCKED: no-phases", `fingerprint: ${digest([])}`] };
    }
    return lintUnitDocPhases(unitDocPhases, orphans, normalized, promises);
  }

  for (const phase of phases) {
    // F83 re-cut: the layer declaration is exactly-one. A second `Layer:` line
    // in the same phase body used to be silently ignored (first-match-wins),
    // so a conflicting declaration could hide behind the first one — it now
    // fails closed as unparseable, same as a missing or out-of-enum value.
    if (phase.body.filter((line) => /^\s*Layer:\s*\S/.test(line)).length > 1) {
      return { verdict: "BLOCKED: unparseable", exitCode: 1, lines: ["verdict BLOCKED: unparseable", `fingerprint: ${digest([])}`] };
    }
    if (!phase.layer || !LAYERS.includes(phase.layer)) {
      return { verdict: "BLOCKED: unparseable", exitCode: 1, lines: ["verdict BLOCKED: unparseable", `fingerprint: ${digest([])}`] };
    }
  }

  // The ≤10 task budget belongs to the plan's FINAL phase when that phase is
  // hardening/close-out (owner rule 3; SPEC §Design box-3) — a hardening phase
  // followed by non-hardening work is mid-plan and keeps 8. Keying this to the
  // last hardening-*layered* phase was fail-open (F37, regression of F3).
  phases.forEach((phase, index) => {
    phase.finalCloseOut = index === phases.length - 1 && HARDENING_LAYERS.has(phase.layer ?? "");
  });

  const fingerprints = [];
  const results = [];
  for (const phase of phases) {
    fingerprints.push(`P${phase.number}:${phase.layer}:${phase.tasks.length}:${titleDeliverable(phase.title)}`);
    const result = lintPhase(phase);
    if (result.ambiguous) {
      return { verdict: "BLOCKED: unparseable", exitCode: 1, lines: ["verdict BLOCKED: unparseable", `fingerprint: ${digest([])}`] };
    }
    if (result.unmapped) {
      const { phase: number, task, token } = result.unmapped;
      return {
        verdict: "BLOCKED: layer-unknown",
        exitCode: 1,
        lines: [
          `P${number} box-2: task ${task} target \`${sanitizeEcho(token)}\` belongs to no layer the shipped prefix table knows — the phase-block grammar is this repository's own shape and the \`phase-contract\` skill owns its scope; the unit-doc grammar is the supported consumer shape`,
          "verdict BLOCKED: layer-unknown",
          `fingerprint: ${digest([])}`,
        ],
      };
    }
    results.push({ phase, findings: result.findings ?? [] });
  }

  const lines = [];
  let blocked = false;
  for (const [index, { phase, findings }] of results.entries()) {
    if (findings.length === 0) {
      lines.push(`P${phase.number} Phase-lint: PASS (8/8) · fingerprint ${fingerprints[index]}`);
      continue;
    }
    blocked = true;
    for (const finding of findings) lines.push(`P${phase.number} box-${finding.box}: ${finding.reason}`);
    lines.push(`P${phase.number} Phase-lint: BLOCKED — box ${findings[0].box}: ${findings[0].reason}`);
  }
  lines.push(blocked ? "verdict BLOCKED: lint-blocked" : "verdict PASS");
  lines.push(`fingerprint: ${digest(fingerprints)}`);
  return { verdict: blocked ? "BLOCKED: lint-blocked" : "PASS", exitCode: blocked ? 1 : 0, lines };
}

/**
 * The scaffold citation's sibling read (feat 745, decision D3): the
 * `decisions.md` at the linted doc's own directory, parsed by the shared
 * `residual-promise@1` parser. An absent sibling simply spends no rows to
 * resolve against — the refusal is the named gap, never a silent pass.
 */
const SIBLING_DECISIONS = "decisions.md";

/** Parse the linted doc's sibling decisions; empty sets when there is none. */
function siblingPromises(file: string): PromiseParse {
  let text: string;
  try {
    text = fs.readFileSync(path.join(path.dirname(file), SIBLING_DECISIONS), "utf8");
  } catch {
    return { rows: [], quarantined: [] };
  }
  return parsePromises(text);
}

function digest(fingerprints: string[]): string {
  return createHash("sha256").update(fingerprints.join("\n")).digest("hex");
}

/** CLI: one explicit path argument, nothing else. */
function main(argv: string[]): LintResult | LintUsageError {
  if (argv.length > 1) {
    // A second path is a usage error, never a silent drop (F43): linting only
    // the first plan hands the caller a verdict for a file it did not choose.
    return { usageError: `expected exactly one plan path, got ${argv.length}` };
  }
  const file = argv[0];
  if (!file) return { verdict: "BLOCKED: missing-plan", exitCode: 1, lines: ["verdict BLOCKED: missing-plan", `fingerprint: ${digest([])}`] };
  let text;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (error) {
    const code = (error as NodeJS.ErrnoException | undefined)?.code === "ENOENT" ? "missing-plan" : "unparseable";
    return { verdict: `BLOCKED: ${code}`, exitCode: 1, lines: [`verdict BLOCKED: ${code}`, `fingerprint: ${digest([])}`] };
  }
  return lintPlan(text, siblingPromises(file));
}

/**
 * CLI entry: the arguments after `agentic-workflow phase-lint`.
 *
 * The verdict block is written here, not in `main`, because the write ordering
 * is part of the contract: the block flushes before the process exits, and the
 * EPIPE handler below belongs to the process's stdout rather than to the lint.
 *
 * @param {string[]} argv
 */
export function run(argv: string[]): void {
  const result = main(argv);
  // Early-closing pipe consumers (`head -1`, `grep -m1`) close the read end
  // while the block is still being written; without a handler the runtime
  // raises an unhandled EPIPE and flips the intended exit code (F25). The
  // truncated chunk is already lost at that point, so the only correct answer
  // is to swallow EPIPE and keep the verdict's exit code.
  process.stdout.on("error", (error: NodeJS.ErrnoException) => {
    if (error && error.code === "EPIPE") return;
    throw error;
  });
  if ("usageError" in result) {
    // Fail closed on stderr, with no verdict block on stdout: there is no plan
    // to judge, so no block may be pasted as one.
    process.stderr.write(`phase-lint: ${result.usageError}\n`);
    process.exitCode = 1;
  } else {
    process.stdout.write(`${result.lines.join("\n")}\n`);
    // `process.exit()` here would kill the process before an async pipe write
    // drains, truncating the block past the pipe buffer (F22). Setting the code
    // and letting the event loop empty flushes stdout first.
    process.exitCode = result.exitCode;
  }
}
