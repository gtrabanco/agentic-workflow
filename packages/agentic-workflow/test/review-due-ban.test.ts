#!/usr/bin/env node
// test-obligation: protects=. obligations=contract,failure-path
/**
 * review-due-ban.test.mjs — the AC4 check of unit 753 (Q5/D2 + AC amendment c):
 * the #566 B3-3 standing ban ("the under_budget-pending sentence never enters
 * any committed surface") is a check, never only memory.
 *
 * What is scanned: every git-tracked file — "committed surfaces" means the
 * tracked set, so a staged surface is already in scope. The banned shape is
 * the verbatim sentence, normalized the way a copy survives a re-paste:
 * inline-code backticks stripped, whitespace runs collapsed, case-folded — a
 * reflowed or re-wrapped copy is still the sentence. The token `under_budget`
 * in prose about the ban ("the under_budget-pending arithmetic never enters")
 * is not a hit: mentioning the ban is legal, carrying the sentence is not, and
 * a negative assertion pins that a mention-form paragraph scans clean.
 *
 * The allowlist is the narrow one the plan cut (Q5/D2): the known-bug citations
 * only. The #566 record quotes the sentence verbatim exactly once, on its
 * "do NOT copy … 5371" clause-3 line — pinned by an occurrence ceiling and a
 * citation-shape regex, so a second (or marker-less) occurrence in that file
 * fails even with the file allowlisted. The research report and this unit's
 * own S5 quote cite B3-3 in mention-form only, so their ceiling is zero: if
 * either file regains the sentence it fails. Every other tracked file fails on
 * the first occurrence.
 *
 * The sentence never appears contiguously in this suite's own bytes — this file
 * is a tracked file and scans itself, so the two sentence halves are built at
 * run time and a whole-tree hit would name this suite instead of passing
 * silently.
 *
 * Reads are fail-closed: `git ls-files` failing (or returning nothing) raises,
 * so the scan never collapses to an empty tree.
 *
 * Validator: `bun test packages/agentic-workflow/test/review-due-ban.test.mjs`
 * exit 0 — the positive citation allowance and the negative case both asserted.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

/* The two sentence halves, on separate lines by construction — see the header
 * note. Only the variable names, never their values, sit between them. */
const HEAD_HALF = ["under", "_budget"].join("");
const TAIL_HALF = "stays pending in the slice until a later commit reaches the budget";
const BANNED_SENTENCE = new RegExp(`${HEAD_HALF} ${TAIL_HALF}`, "giu");

/** The sentence as a quote carries it in the record: the head half wearing the
 * record's inline-code backticks. */
const QUOTED_SENTENCE = `\`${HEAD_HALF}\` ${TAIL_HALF}`;

/* The narrow allowlist: the known-bug citations, each pinned by an occurrence
 * ceiling and — where the citation is verbatim — a citation shape. Paths are
 * repository-relative; the set mirrors the planning scan (sources.md INV-006:
 * the only sentence-shaped surface is the #566 record). */
interface AllowEntry {
  path: string;
  reason: string;
  max: number;
  citation?: RegExp;
  after?: number;
}

interface Hit {
  start: number;
  end: number;
  line: number;
}

interface Finding {
  path: string;
  kind: string;
  line: number;
  found?: number;
  max?: number;
}

const ALLOWLIST: AllowEntry[] = [
  {
    path: "docs/fix/566-upstream-corrected-instruction-bugs/SPEC.md",
    reason: "the #566 record quotes the sentence verbatim exactly once, on its do-NOT-copy clause-3 line",
    max: 1,
    citation: /do NOT copy[\s\S]{0,200}5371/,
    after: 120,
  },
  {
    path: "docs/research/2026-11-28-review-on-slices-ab/README.md",
    reason: "the recorded A/B report cites B3-3 in mention-form only (stays banned); the sentence must not appear",
    max: 0,
  },
  {
    path: "docs/features/753-review-on-slices/SPEC.md",
    reason: "this unit's own S5 quotes the ban in mention-form only; the sentence must not appear",
    max: 0,
  },
];

/* Finding kinds, each naming the defect, never a print: the receipt is this
 * suite's exit code and the finding names the surface and line. */
const KIND_UNALLOWLISTED = "unallowlisted-occurrence";
const KIND_NON_CITATION = "non-citation-occurrence";
const KIND_COUNT = "citation-count-breach";

/**
 * Collapse a copy's formatting the way a re-paste survives: strip inline-code
 * backticks and fold every whitespace run (including newlines) to one space.
 * The map is normalized-index → source-index, so a hit still reports its
 * original file line.
 */
function normalize(text: string): { normalized: string; map: number[] } {
  const normalized: string[] = [];
  const map: number[] = [];
  let pendingSpace = false;
  for (let source = 0; source < text.length; source += 1) {
    const ch = text[source];
    if (ch === "`") {
      pendingSpace = false;
      continue;
    }
    if (/\s/.test(ch)) {
      if (normalized.length > 0) pendingSpace = true;
      continue;
    }
    if (pendingSpace) {
      normalized.push(" ");
      map.push(source);
      pendingSpace = false;
    }
    normalized.push(ch);
    map.push(source);
  }
  return { normalized: normalized.join(""), map };
}

/** A normalized hit → {start, end, line} in the original text. */
function locate(text: string, { normalized, map }: { normalized: string; map: number[] }): Hit[] {
  const found: Hit[] = [];
  for (const match of normalized.matchAll(BANNED_SENTENCE)) {
    const start = map[match.index];
    const end = map[match.index + match[0].length - 1];
    const line = 1 + (text.slice(0, start).match(/\n/gu)?.length ?? 0);
    found.push({ start, end, line });
  }
  return found;
}

/** The citation judgment is line-scoped: the marker must sit wherever the
 * sentence sits, never a few paragraphs back. A hit spanning lines (a reflow)
 * keeps a small forward window so a marker opening the wrapped block still
 * counts. */
function citationWindow(text: string, hit: Hit, entry: AllowEntry): string {
  const lineStart = text.lastIndexOf("\n", hit.start) + 1;
  const startEnd = text.indexOf("\n", hit.end);
  const lineEnd = startEnd === -1 ? text.length : startEnd;
  if (text.lastIndexOf("\n", hit.end) + 1 === lineStart) return text.slice(lineStart, lineEnd);
  return text.slice(lineStart, Math.min(text.length, hit.end + (entry.after ?? 120)));
}

/** One file against the allowlist. Every occurrence is citation-judged and
 * the file's ceiling is applied over the whole set — a file may owe both
 * findings at once (one too many, and one shapeless). */
function scanText(text: string, filePath: string): Finding[] {
  const hits = locate(text, normalize(text));
  if (hits.length === 0) return [];
  const entry = ALLOWLIST.find((row) => row.path === filePath);
  if (!entry) return hits.map((hit) => ({ path: filePath, kind: KIND_UNALLOWLISTED, line: hit.line }));
  const findings: Finding[] = [];
  if (hits.length > entry.max) {
    findings.push({ path: filePath, kind: KIND_COUNT, line: hits[0].line, found: hits.length, max: entry.max });
  }
  const citation = entry.citation;
  if (citation) {
    for (const stray of hits.filter((hit) => !citation.test(citationWindow(text, hit, entry)))) {
      findings.push({ path: filePath, kind: KIND_NON_CITATION, line: stray.line });
    }
  }
  return findings;
}

/** The tracked set, fail-closed: git failing raises, never scans nothing. */
function trackedFiles(): string[] {
  const result = spawnSync("git", ["ls-files", "-z"], { cwd: REPO_ROOT, encoding: "buffer" });
  if (result.status !== 0 || !result.stdout) throw new Error("git ls-files failed — the scan refuses to run on an unknown tree");
  const files = result.stdout.toString("utf8").split("\u0000").filter(Boolean);
  if (files.length === 0) throw new Error("git ls-files returned nothing — the scan refuses an empty tree");
  return files;
}

/** Read one tracked file, text only: a file carrying a NUL byte is binary
 * (compressions, images) and out of scope for a sentence scan. */
function readText(file: string): string | null {
  const buffer = fs.readFileSync(path.join(REPO_ROOT, file));
  if (buffer.includes(0)) return null;
  return buffer.toString("utf8");
}

/** The whole check over the real tree: one read per tracked file. */
function scanTree(): Finding[] {
  const findings: Finding[] = [];
  for (const file of trackedFiles()) {
    const text = readText(file);
    if (text === null) continue;
    findings.push(...scanText(text, file));
  }
  return findings;
}

test("no committed surface carries the B3-3 sentence outside the pinned citations", { timeout: 20000 }, () => {
  const findings = scanTree();
  assert.deepEqual(findings, [], `the B3-3 ban found: ${JSON.stringify(findings, null, 2)}`);
});

test("the allowlist is narrow — the three recorded citations, each path present", () => {
  assert.equal(ALLOWLIST.length, 3);
  for (const entry of ALLOWLIST) {
    assert.ok(fs.existsSync(path.join(REPO_ROOT, entry.path)), `allowlist path exists: ${entry.path}`);
    assert.ok(entry.reason.length > 0, `each entry records why it is allowlisted: ${entry.path}`);
  }
});

test("the positive allowance — the #566 record keeps exactly one marker-pinned citation", () => {
  const text = readText(ALLOWLIST[0].path);
  assert.notEqual(text, null, "the #566 record must exist to carry the citation");
  const hits = locate(text!, normalize(text!));
  assert.equal(hits.length, 1, "the known-bug citation stays exactly one verbatim quotation");
  assert.match(citationWindow(text!, hits[0], ALLOWLIST[0]), ALLOWLIST[0].citation!, "the citation keeps its do-NOT-copy marker");
  assert.deepEqual(scanText(text!, ALLOWLIST[0].path), []);
});

test("the sentence is refused by name on a plain surface, raw or quote-dressed", () => {
  for (const text of [HEAD_HALF + " " + TAIL_HALF, QUOTED_SENTENCE]) {
    const findings = scanText(`## some unit\n\nThe rule is: ${text}.\n`, "docs/other-unit/SPEC.md");
    assert.equal(findings.length, 1, "one finding for one occurrence");
    assert.equal(findings[0].kind, KIND_UNALLOWLISTED);
    assert.equal(findings[0].path, "docs/other-unit/SPEC.md");
    assert.equal(findings[0].line, 3);
  }
});

test("a copy reflowed across lines is still matched", () => {
  // Composed at run time: reflowed across trailing newlines, the joined text
  // is the sentence — while this suite's own line-per-fragment source never
  // is (the string quotes and commas between lines break the join).
  const parts = ["The pending rule —", HEAD_HALF, "stays", "pending in the slice", "until a later commit", "reaches the budget", "— was adopted."];
  const reflowed = parts.map((line, index) => (index === 1 ? `\`${line}\`` : line)).join("\n");
  const findings = scanText(reflowed, "docs/other-unit/SPEC.md");
  assert.equal(findings.length, 1);
  assert.equal(findings[0].kind, KIND_UNALLOWLISTED);
});

test("mention-form prose about the ban is not a hit", () => {
  const mentions = [
    "the `under_budget`-pending arithmetic is a known upstream defect",
    "the under_budget pending sentence, B3-3, stays banned on every committed surface",
  ];
  for (const text of mentions) assert.deepEqual(scanText(`${text}\n`, "docs/other-unit/SPEC.md"), []);
});

test("the negative case — an allowlisted file that regains a non-citation occurrence fails", () => {
  const twoHits = [
    `3. **Residual bug — do NOT copy (open, [upstream-5371](x)):** the sentence *" ${QUOTED_SENTENCE} "* is wrong.`,
    "",
    "## appendix",
    "",
    `And again: ${QUOTED_SENTENCE}`,
    "",
  ].join("\n");
  const findings = scanText(twoHits, ALLOWLIST[0].path);
  assert.ok(findings.some((finding) => finding.kind === KIND_COUNT && finding.found === 2), "two occurrences exceed the pinned one");
  assert.ok(findings.some((finding) => finding.kind === KIND_NON_CITATION), "the non-citation occurrence is refused by name");
});

test("the negative case — the citation losing its marker fails even on the allowlisted file", () => {
  const drifting = `A pending rule: ${QUOTED_SENTENCE} — no other line names the upstream defect.`;
  const findings = scanText(drifting, ALLOWLIST[0].path);
  assert.equal(findings.length, 1);
  assert.equal(findings[0].kind, KIND_NON_CITATION);
});

test("a citation whose allowance is exhausted scans clean", () => {
  const cited = `3. **Residual bug — do NOT copy (open, [upstream-5371](x)):** the sentence *" ${QUOTED_SENTENCE} "* is still wrong for medium candidates.`;
  assert.deepEqual(scanText(cited, ALLOWLIST[0].path), []);
});
