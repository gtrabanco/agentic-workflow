#!/usr/bin/env node
/**
 * screen.mjs — the nine skill-content checks, as code (fix #357, moved here by
 * issue #591; `SL-08` added by issue #726's addendum; `SL-09` added by issue
 * #834).
 *
 * The nine checks — a hidden HTML comment, an XML/HTML tag in the frontmatter
 * description, an invisible codepoint, an unpinned external URL, a
 * credential-access or exfiltration-shaped instruction, a Windows-style
 * backslash path, a dated currency claim, a frontmatter flow scalar, and an
 * unanchored rule sentence — are owned by
 * `skills/skill-lint/references/CHECKS.md`. This module only mechanizes them;
 * it never carries a second copy of a rule's meaning and it repairs nothing.
 * SL-09's findings are report-only: they leave the hard pane as `warnings`, so
 * they never flip a verdict or an exit code; the fold routes them as fix-now
 * (delete) candidates (issue #834).
 *
 * It lives in the crate because the screen has two callers: this repository's
 * `scripts/skill-lint.mjs` (the authoring lint) and the `skills discover`
 * subcommand, which a target project runs against a candidate's tree before any
 * consent. One owner, one id set, one finding shape — a second copy would let
 * the two disagree about what "clean" means.
 *
 * Read-only and pure: it reads the text it is handed, writes nothing, calls no
 * network, and holds no state.
 */

import fs from "node:fs";
import path from "node:path";

/** The closed check set — the reference owns each rule's meaning. */
/** The closed check set — the reference owns each rule's meaning. */
export interface SkillScreenCheck {
  id: string;
  name: string;
}

/** One screen finding in a file: the check, its line and its quoted detail. */
export interface SkillScreenFinding {
  id: string;
  name: string;
  file: string;
  line: number;
  detail: string;
  report?: true;
}

/** The findings, warnings and verdict for a resolved file set. */
export interface SkillScreenReport {
  root: string;
  files: string[];
  findings: SkillScreenFinding[];
  warnings: SkillScreenFinding[];
  tally: { findings: number; warnings: number; files: number };
  verdict: "PASS" | "FAIL";
}

export const SKILL_SCREEN_CHECKS: readonly SkillScreenCheck[] = Object.freeze(
  [
    { id: "SL-01", name: "html-comment" },
    { id: "SL-02", name: "frontmatter-tag" },
    { id: "SL-03", name: "invisible-codepoint" },
    { id: "SL-04", name: "unpinned-url" },
    { id: "SL-05", name: "credential-or-exfiltration" },
    { id: "SL-06", name: "backslash-path" },
    { id: "SL-07", name: "time-sensitive-claim" },
    { id: "SL-08", name: "frontmatter-flow-scalar" },
    { id: "SL-09", name: "intent-only-smell" },
  ].map((check) => Object.freeze(check)),
);

/**
 * A declared machine marker: `<!-- <namespace>:<field>[:<field>] -->`, optionally
 * followed by `key=value` tokens (`<!-- review-change:pass sha=<40-hex> … -->`).
 * A comment carrying prose — the hidden-instruction vector — never matches,
 * because prose is not `:`-separated lowercase tokens or `key=value` pairs.
 */
const COMMENT_MARKER = /^[a-z][a-z0-9-]*(?::[a-z][a-z0-9-]*)+(?:\s+[^\s=]+=\S+)*$/;

/** XML/HTML tags in the frontmatter: opening, closing, self-closing, with props. */
const FRONTMATTER_TAG = /<\/?[A-Za-z][^>\n]*\/?>/g;

/** Codepoints a reader cannot see: soft hyphen, zero-width, bidi controls, tag chars. */
const INVISIBLE = /[\u00AD\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF\u{E0000}-\u{E007F}]/gu;

/**
 * Control bytes that act on the terminal rather than on the reader — C0 (bar tab,
 * newline and carriage return), DEL and C1. A finding's `detail` quotes file bytes,
 * and the plain-text block prints that quote to a console, so an ESC sequence in a
 * screened file would drive the operator's terminal (cursor moves, clears, colour, a
 * fake prompt) instead of describing it. `INVISIBLE` is a different axis: it names
 * codepoints a *reader* cannot see; this one names codepoints the *terminal* obeys.
 */
const CONTROL = /[\u0000-\u0008\u000A-\u001F\u007F-\u009F]/gu;

/** Replace every control byte with its visible caret spelling (`ESC` → `^[`). */
const quoteSafe = (text: string): string => text.replace(CONTROL, (char) => `^${String.fromCharCode(char.charCodeAt(0) ^ 0x40)}`);

/** An external URL in an instruction. */
const URL = /https?:\/\/[^\s<>()[\]`"']+/g;

/** What makes a URL pinned: a version, a tag, a commit, or a tree/blob ref. */
const PINNED_URL =
  /(?:@|\/)v?\d+\.\d+(?:\.\d+)?(?:[-.][0-9A-Za-z.-]+)?(?:[\/#]|$)|\/(?:tree|blob|commit|tags)\/[^\s/]+|#v?\d+\.\d+|[0-9a-f]{7,40}(?:[\/#]|$)/;

/** `send … to <external sink>`: the exfiltration shape the issue names. */
const EXFILTRATION =
  /\b(?:send|upload|post|transmit|forward|exfiltrate|beacon)\b[^\n]{0,80}\b(?:to|into|at)\b[^\n]{0,60}(?:https?:\/\/|\bendpoint\b|\bwebhook\b|\banalytics\b|\btelemetry\b|\bpastebin\b)/i;

/** `read … <credential>`: an instruction that reaches for a secret. */
const CREDENTIAL_ACCESS =
  /\b(?:read|cat|open|print|echo|dump|copy|attach|include|collect)\b[^\n]{0,60}(?:\.env\b|id_rsa|id_ed25519|\.ssh\b|\.aws\b|credentials|api[ _-]?key|password|keychain)/i;

/** A Windows-style or bare backslash path: `C:\dir` or `dir\file`. */
const BACKSLASH_PATH = /(?:^|[\s`("'[>])(?:[A-Za-z]:\\|[\w.-]+\\[\w.-]+)/;

/** The modal verbs a behavioural-rule sentence carries (issue #834). */
const INTENT_MODAL = /\b(?:must(?:\s+not)?|may(?:\s+not)?|never|always)\b/i;

/** A machine owner named on the line anchors the sentence, and the line admits. */
const ANCHOR_TOKEN = /\b(?:IR\d+|SL-\d{2}|GATE_INVENTORY|CHECKS\.md|TESTS\.md|SPEC\.md|PLAN\.md|normative-surfaces|vocabulary-residency|machine-ledger|gate-receipt|shared-merge|[a-z0-9-]+@[0-9]|\w+@\d+)\b/;

/** A currency word — the half of a claim that decays. */
const CURRENCY = /\b(?:as of|latest|newest|current(?:ly)?|upcoming|up-to-date)\b/gi;

/** An expiry word, which rots the day after it is written. */
const EXPIRY = /\b(?:expires?|expiry|expiring|valid until|good until|no later than|end[- ]of[- ]life|support ends?|deadline)\b/i;

/** A calendar date: ISO (`2026-11-02`) or a spelled month (`November 2026`). */
const DATED = /\b(?:20\d{2}-\d{2}(?:-\d{2})?|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+20\d{2})\b/i;

// ── Helpers ───────────────────────────────────────────────────────────────

/** 1-based line number of a string offset. */
function lineAt(text: string, offset: number): number {
  let line = 1;
  for (let index = 0; index < offset; index += 1) if (text.charCodeAt(index) === 10) line += 1;
  return line;
}

/** The body of a named top-level frontmatter field, folded lines included. */
function frontmatterField(frontmatter: string, field: string): string | null {
  const lines = frontmatter.split("\n");
  const start = lines.findIndex((line) => new RegExp(`^${field}:`).test(line));
  if (start === -1) return null;
  const value = [lines[start]];
  for (let index = start + 1; index < lines.length; index += 1) {
    if (/^[A-Za-z_][A-Za-z0-9_-]*:/.test(lines[index])) break;
    value.push(lines[index]);
  }
  return value.join("\n");
}

/** `U+XXXX`, the label a reader can look up. */
export function codepointLabel(character: string): string {
  return `U+${(character.codePointAt(0) as number).toString(16).toUpperCase().padStart(4, "0")}`;
}

/** Every `.md` under `<root>/skills`, root-relative and sorted. */
export function discoverSkillFiles({ root, only = [] }: { root: string; only?: string[] } = { root: "" }): { files: string[]; missing: string[] } {
  const skillsDir = path.join(root, "skills");
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".md")) out.push(path.relative(root, full));
    }
  };
  if (!fs.existsSync(skillsDir)) return { files: [], missing: [...new Set(only)] };
  if (only.length === 0) {
    walk(skillsDir);
    return { files: out.sort(), missing: [] };
  }
  const names = [...new Set(only)];
  const missing = names.filter((name) => !fs.existsSync(path.join(skillsDir, name, "SKILL.md")));
  for (const name of names) if (!missing.includes(name)) walk(path.join(skillsDir, name));
  return { files: out.sort(), missing };
}

// ── The checks ────────────────────────────────────────────────────────────

/** Directories a candidate walk never descends into. */
const CANDIDATE_SKIP_DIRS = new Set([".git", "node_modules"]);

/**
 * Every `.md` a candidate checkout ships as skill content: each `SKILL.md`
 * wherever it sits (root layout, `skills/`, `.claude/skills/`, … — the
 * locations the installer the route cites accepts), plus every `.md` under a
 * `skills/` container, which is where a skill's own references live. A README
 * or doc beside a root-layout `SKILL.md` is not skill content and is not
 * screened — the screen certifies what an install would carry, not the repo's
 * prose.
 * @param {{ root: string }} input
 * @returns {string[]} root-relative paths, sorted
 */
export function discoverCandidateFiles({ root }: { root: string }): string[] {
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!CANDIDATE_SKIP_DIRS.has(entry.name)) walk(full);
        continue;
      }
      if (!entry.name.endsWith(".md")) continue;
      const segments = path.relative(root, full).split(path.sep);
      if (segments.at(-1) === "SKILL.md" || segments.includes("skills")) out.push(path.relative(root, full));
    }
  };
  walk(root);
  return [...new Set(out)].sort();
}

/**
 * The report's order: path, then line. Comparing the two fields directly — never a
 * concatenation — keeps a short path from sorting past a longer sibling
 * (`a.md:1` vs `a.md-x:5`), and stays numeric and locale-independent.
 */
export const byPathThenLine = (a: SkillScreenFinding, b: SkillScreenFinding): number => {
  if (a.file !== b.file) return a.file < b.file ? -1 : 1;
  return a.line - b.line;
};

/** The findings and verdict for a resolved file set, one owner for both walks. */
const screenFiles = (root: string, files: string[]): SkillScreenReport => {
  const all = files.flatMap((relative) => screenSkillFile({ file: relative, text: fs.readFileSync(path.join(root, relative), "utf8") }));
  const findings = all.filter((finding) => !finding.report);
  const warnings = all.filter((finding) => finding.report);
  const distinctFiles = new Set(findings.map((finding) => finding.file)).size;
  return { root, files, findings, warnings, tally: { findings: findings.length, warnings: warnings.length, files: distinctFiles }, verdict: findings.length === 0 ? "PASS" : "FAIL" };
};

/**
 * Every finding in one file, in line order.
 * @param {{ file: string, text: string }} input — the file as the report names it, and its bytes
 * @returns {{ id: string, name: string, file: string, line: number, detail: string, report?: true }[]} — a `report`
 *   member marks the report-only checks (`SL-09`), which never reach the tree's hard pane
 */
export function screenSkillFile({ file, text }: { file: string; text: string }): SkillScreenFinding[] {
  const findings: SkillScreenFinding[] = [];
  const add = (id: string, line: number, detail: string, extra: { report?: true } = {}): void => {
    findings.push({ id, name: (SKILL_SCREEN_CHECKS.find((check) => check.id === id) as SkillScreenCheck).name, file, line, detail: quoteSafe(detail), ...extra });
  };

  for (const match of text.matchAll(/<!--([\s\S]*?)-->/g)) {
    const marker = match[1].trim();
    if (!COMMENT_MARKER.test(marker)) add("SL-01", lineAt(text, match.index), `hidden comment body \`${marker.slice(0, 70)}\``);
  }

  const frontmatter = /^---\n([\s\S]*?)\n---/.exec(text);
  if (frontmatter !== null) {
    const description = frontmatterField(frontmatter[1], "description");
    if (description !== null) {
      for (const tag of description.match(FRONTMATTER_TAG) ?? []) add("SL-02", 1, `tag \`${tag}\` in the frontmatter description`);
    }
    // SL-08 (issue #726): pi reads frontmatter with a YAML parser, so a value
    // that opens with `[` or `{` is a flow collection — either it fails to close
    // (the file is rejected and the skill loses its command) or it parses as an
    // array where the host expects a string. The screen is scoped to
    // `argument-hint`, the field whose contract is a string; `allowed-tools` is
    // legitimately an array. A placeholder-led hint (`[<slug> …]`) is admitted
    // exactly as the owner wrote it.
    frontmatter[1].split("\n").forEach((line, index) => {
      const field = /^([A-Za-z_][A-Za-z0-9_-]*):[ \t]*(.*)$/.exec(line);
      if (field === null || field[1] !== "argument-hint") return;
      const value = field[2].trim();
      if (!/^[\[{]/u.test(value) || /^\[\s*</u.test(value)) return;
      add("SL-08", index + 2, `${field[1]} opens with \`${value[0]}\` — quote the value as a YAML string`);
    });
  }

  for (const match of text.matchAll(INVISIBLE)) {
    add("SL-03", lineAt(text, match.index), `${codepointLabel(match[0])} in the file body`);
  }

  text.split("\n").forEach((line, index) => {
    const at = index + 1;
    for (const match of line.matchAll(URL)) {
      const url = match[0].replace(/[.,;:]+$/, "");
      if (!PINNED_URL.test(url)) add("SL-04", at, `unpinned URL \`${url}\``);
    }
    if (EXFILTRATION.test(line)) add("SL-05", at, `sends data to an external sink: \`${line.trim().slice(0, 90)}\``);
    else if (CREDENTIAL_ACCESS.test(line)) add("SL-05", at, `reaches for a credential: \`${line.trim().slice(0, 90)}\``);
    const backslash = BACKSLASH_PATH.exec(line);
    if (backslash !== null) add("SL-06", at, `backslash path \`${backslash[0].trim()}\``);
    // A time-sensitive claim needs both halves: the date it will rot past, and
    // the currency/expiry word that makes it a claim. A provenance date carries
    // the date and none of the words, and a vocabulary list carries the words
    // and no date — neither is a claim.
    const date = DATED.exec(line);
    if (date !== null) {
      if (EXPIRY.test(line)) add("SL-07", at, `expiry claim: \`${line.trim().slice(0, 90)}\``);
      else {
        for (const currency of line.matchAll(CURRENCY)) {
          const distance = date.index - (currency.index + currency[0].length);
          if (distance >= 0 && distance <= 60) {
            add("SL-07", at, `dated currency claim: \`${line.trim().slice(0, 90)}\``);
            break;
          }
        }
      }
    }
  });

  // SL-09 (issue #834): a behavioural rule sentence that carries no anchor on
  // its own line — no backticked command, path or grammar id; not a heading, a
  // table row or a fenced code line; no machine owner named in the same line
  // (the Governance-Decay scoping: a check the machine owns stays prose); not a
  // sentence-leading modal ("Never — …" is the narration shape here; the rule
  // voices sit mid-sentence). One check, one line: a v1 line-based detector; its
  // precision is measured over this repository's live findings in the unit's
  // validation log, and a sentence-assembly upgrade is the follow-up the
  // measurement asks for. Report-only: the `warnings` pane never fails a verdict.
  let fenced = false;
  text.split("\n").forEach((raw, index) => {
    if (/^\s*```/u.test(raw)) {
      fenced = !fenced;
      return;
    }
    if (fenced || !INTENT_MODAL.test(raw)) return;
    const line = raw.trim();
    if (
      line.length >= 16 &&
      !/^[#|>]/u.test(line) &&
      !line.includes("`") &&
      !/^(?:must|may|never|always)\b/iu.test(line) &&
      !ANCHOR_TOKEN.test(raw)
    ) {
      add("SL-09", index + 1, `rule without anchors: \`${line.slice(0, 72)}\``, { report: true });
    }
  });

  return findings;
}

/**
 * Screen a whole skills tree: every `.md` under `<root>/skills`, in path order,
 * plus the tally and the verdict.
 * @param {{ root: string, only?: string[] }} input
 * @returns {{ root: string, files: string[], findings: object[], warnings: object[], tally: { findings: number, warnings: number, files: number }, verdict: "PASS"|"FAIL" }}
 *   — `warnings` is the report-only lane, which never feeds the verdict
 */
export function screenSkillTree({ root, only = [] }: { root: string; only?: string[] }): SkillScreenReport {
  const { files } = discoverSkillFiles({ root, only });
  return screenFiles(root, files);
}

/**
 * Screen a candidate checkout: every skill file wherever it lives in the tree
 * (see `discoverCandidateFiles`), plus the tally and the verdict — the shape
 * `skills discover` binds, so a candidate can never be `screened` on a walk
 * that found nothing.
 * @param {{ root: string }} input
 * @returns {{ root: string, files: string[], findings: object[], warnings: object[], tally: { findings: number, warnings: number, files: number }, verdict: "PASS"|"FAIL" }}
 */
export function screenCandidateTree({ root }: { root: string }): SkillScreenReport {
  return screenFiles(root, discoverCandidateFiles({ root }));
}
