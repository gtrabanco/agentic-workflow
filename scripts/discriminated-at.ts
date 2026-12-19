#!/usr/bin/env node
/**
 * discriminated-at.ts <unit-doc>…
 *
 * Classifies every AC-evidence row a unit doc carries by its discrimination
 * state and refuses the records that prove nothing (feature #919 S1/S2).
 *
 * The record grammar (D5, owner-ratified) is one inline annotation on the row
 * the unit doc already writes — an `## Evidence` table row, a `## Log` `E` line,
 * or an obligation row's validator column:
 *
 *   discriminated-at: <red-sha>, restored green at <green-sha>
 *
 * Three states, plus the malformed case the gate names:
 *
 *   present            both shas recorded and resolvable — earns `verified`
 *   present-with-red   the same, plus the mutated run's failure recorded beside
 *                      it (`red: exit 1, 2 pass / 1 fail`)
 *   absent             no annotation — the row caps at advisory, never `verified`
 *   malformed          a record that cannot demonstrate anything
 *
 * Absence is a cap, not a refusal: a unit that predates the rule reports the cap
 * and the review ladder decides. A malformed record is a finding, because a
 * record that looks present while proving nothing is the failure this check
 * exists to catch — the F2 shape (179 pass / 0 fail, the pinned line never
 * executed) is detected from the record's shape, never from the suite's size.
 *
 * Usage:
 *   bun scripts/discriminated-at.ts docs/features/<unit>/SPEC.md
 *
 * Exit codes: 0 pass (no malformed record), 1 fail (a malformed record), 2 usage.
 * Progress goes to stderr; stdout carries only the verdict line (IR12).
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** The record grammar D5 ratified, named once. */
const RECORD = /discriminated-at:\s*([0-9a-f]{4,40})\s*,\s*restored green at\s*([0-9a-f]{4,40})/i;
/** An annotation that opens the record but does not match its full shape. */
const RECORD_HEAD = /discriminated-at:/i;
/** The mutated run's failure recorded beside a record — a non-zero exit AND a
 *  pass/fail count, so an exit code alone never stands in for an observed
 *  failure (D10). */
const RED_EVIDENCE = /\bred:\s*exit\s*([1-9]\d*)\s*,\s*([^·|]*\d+\s*(?:pass|fail)[^·|]*)/i;
/** A red claim that recorded a green exit — the mutation never actually failed. */
const RED_GREEN = /\bred:\s*(?:exit\s*)?0\b/i;

const SHA = /^[0-9a-f]{4,40}$/i;

interface RowFinding {
  code: string;
  row: string;
  detail: string;
}

interface ClassifiedRow {
  id: string;
  carrier: string;
  state: string;
  eligible: boolean;
  cap: string | null;
  redSha?: string;
  greenSha?: string;
  redEvidence?: string | null;
  findings: RowFinding[];
}

type ResolveSha = (sha: string) => boolean;

interface ClassificationSummary {
  total: number;
  present: number;
  presentWithRed: number;
  malformed: number;
  advisoryCap: number;
}

interface ClassificationReport {
  verdict: string;
  rows: ClassifiedRow[];
  findings: RowFinding[];
  capped: string[];
  summary: ClassificationSummary;
}

/** Split a markdown table row into its cells, dropping the empty ends. */
function cells(line: string): string[] {
  return line
    .replace(/^\s*\|/, "")
    .replace(/\|\s*$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

/** True for the `|---|---|` separator line under a markdown table header. */
function isSeparator(line: string): boolean {
  return /^\s*\|[\s:|-]+\|\s*$/.test(line) && line.includes("-");
}

/** Classify one already-located candidate row from its text. */
function classifyRow(id: string, carrier: string, text: string, resolveSha: ResolveSha): ClassifiedRow {
  const head = RECORD_HEAD.test(text);
  if (!head) return { id, carrier, state: "absent", eligible: false, cap: "advisory", findings: [] };

  const match = RECORD.exec(text);
  if (!match) {
    return {
      id,
      carrier,
      state: "malformed",
      eligible: false,
      cap: "advisory",
      findings: [{ code: "incomplete-record", row: id, detail: "a record needs both shas — `discriminated-at: <red-sha>, restored green at <green-sha>`" }],
    };
  }

  const [, redSha, greenSha] = match;
  const findings: RowFinding[] = [];

  if (!SHA.test(redSha) || !SHA.test(greenSha)) {
    findings.push({ code: "incomplete-record", row: id, detail: "a sha must be a hex revision, not a label" });
  }

  for (const sha of [redSha, greenSha]) {
    if (SHA.test(sha) && !resolveSha(sha)) {
      findings.push({ code: "unresolvable-sha", row: id, detail: `${sha} resolves to no commit` });
    }
  }

  if (redSha.toLowerCase() === greenSha.toLowerCase()) {
    findings.push({
      code: "same-revision",
      row: id,
      detail: "one commit cannot both fail and pass — the record proves no discrimination (the F2 shape)",
    });
  }

  // A red claim recorded with a green exit proves nothing: the mutated run did
  // not actually fail.
  const redMatch = RED_EVIDENCE.exec(text);
  const redEvidence = redMatch ? redMatch[0].trim().replace(/[\s,]+$/, "") : null;
  if (RED_GREEN.test(text)) {
    findings.push({ code: "red-without-failure", row: id, detail: "the mutated run recorded exit 0 — it did not fail" });
  }

  const state = findings.length > 0 ? "malformed" : redEvidence ? "present-with-red" : "present";

  return {
    id,
    carrier,
    state,
    eligible: state !== "malformed",
    cap: state === "malformed" ? "advisory" : null,
    redSha,
    greenSha,
    redEvidence,
    findings,
  };
}

/**
 * Classify every row in a unit doc.
 *
 * The three carriers share one annotation; the reader finds the record anyway,
 * so a lane writing it in the shape its carrier already uses is never refused
 * for the placement.
 */
export function classifyUnitDoc(text: string, { resolveSha = defaultResolveSha }: { resolveSha?: ResolveSha } = {}): ClassificationReport {
  const lines = text.split("\n");
  const rows: ClassifiedRow[] = [];
  const findings: RowFinding[] = [];

  /** Record one classified row and the findings it raised. */
  const push = (row: ClassifiedRow): void => {
    const raised = row.findings ?? [];
    rows.push({ ...row, findings: raised });
    findings.push(...raised);
  };

  // `## Evidence` and `## Obligations` rows: an AC-id first cell plus the record
  // somewhere in the row.
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!/^\s*\|/.test(line) || isSeparator(line)) continue;
    const parts = cells(line);
    if (!parts.length) continue;
    const head = parts[0];

    const isEvidenceId = /^(AC\d+|T\d+)$/i.test(head);
    const isObligationId = /^(OB\d+|O\d+)$/i.test(head);
    if (!isEvidenceId && !isObligationId) continue;
    // The header row of either table names the columns — never a row itself.
    if (/^\|?\s*AC\s*\|/i.test(line) || /obligation-id/i.test(line)) continue;

    const carrier = isObligationId ? "obligation" : "evidence";
    const row = classifyRow(head, carrier, line, resolveSha);

    // An annotation on a row no validator cites is a declared finding: the
    // record claims a discrimination for something nothing ran.
    if (row.state !== "absent") {
      const cites = isObligationId ? /validator\s*\|/i.test(line) || /`[^`]+`/.test(line) : /`[^`]+`/.test(line);
      if (!cites) {
        row.state = "malformed";
        row.eligible = false;
        row.cap = "advisory";
        row.findings.push({ code: "no-validator", row: row.id, detail: "the record annotates a row that cites no validator" });
      }
    }

    push(row);
    continue;
  }

  // `## Log` `E` lines carrying the record inline or on a continuation line.
  // An entry's body runs until the next bullet or the next heading: the lane
  // wraps its E bodies across lines, so a first-line-only reader classifies
  // nothing on the doc the rule ships beside.
  for (let i = 0; i < lines.length; i += 1) {
    const entry = /^-\s*\*\*(E\d+)\*\*\s*—\s*(.*)$/.exec(lines[i]);
    if (!entry) continue;
    const [, id, first] = entry;
    const body = [first];
    for (let j = i + 1; j < lines.length; j += 1) {
      const next = lines[j];
      if (/^\s*$/.test(next) || /^\s*[-*]\s/.test(next) || /^#/.test(next)) break;
      body.push(next.trim());
    }
    const joined = body.join(" ");
    if (!RECORD_HEAD.test(joined)) continue;
    push(classifyRow(id, "log", joined, resolveSha));
  }

  const malformed = rows.filter((row) => row.state === "malformed");
  const capped = rows.filter((row) => row.state === "absent");
  const verdict = findings.length > 0 ? "FAIL" : "PASS";

  return {
    verdict,
    rows,
    findings,
    capped: capped.map((row) => row.id),
    summary: {
      total: rows.length,
      present: rows.filter((r) => r.state === "present").length,
      presentWithRed: rows.filter((r) => r.state === "present-with-red").length,
      malformed: malformed.length,
      advisoryCap: capped.length,
    },
  };
}

/** Resolve a sha in the working repository, honouring git's own abbreviation. */
function defaultResolveSha(sha: string): boolean {
  const run = spawnSync("git", ["rev-parse", "--verify", "--quiet", `${sha}^{commit}`], { encoding: "utf8" });
  return run.status === 0 && run.stdout.trim().length > 0;
}

/** The one verdict line, in the shape `test-obligation-tags` prints. */
export function render(report: ClassificationReport): string {
  const { verdict, findings, summary } = report;
  const reason =
    verdict === "PASS"
      ? `${summary.total} row(s) · ${summary.present} present · ${summary.presentWithRed} present-with-red · ${summary.advisoryCap} at the advisory cap`
      : `${findings.length} finding(s) · ${findings.map((f) => `${f.row}:${f.code}`).join(", ")}`;
  const lines = [`DISCRIMINATED-AT ${verdict} — ${reason}`];
  for (const finding of findings) lines.push(`  ${finding.row}: ${finding.code} — ${finding.detail}`);
  return `${lines.join("\n")}\n`;
}

/** The CLI entry point; exported so the suite drives it instead of re-deriving. */
export function main(
  argv: string[],
  { stdout = (s: string) => process.stdout.write(s), stderr = (s: string) => process.stderr.write(s) }: { stdout?: (s: string) => void; stderr?: (s: string) => void } = {},
): number {
  const args = argv.filter((arg: string) => !arg.startsWith("-"));
  if (args.length === 0) {
    stderr("usage: discriminated-at.ts <unit-doc>…\n");
    return 2;
  }

  const merged: ClassificationReport = {
    verdict: "PASS",
    rows: [],
    findings: [],
    capped: [],
    summary: { total: 0, present: 0, presentWithRed: 0, malformed: 0, advisoryCap: 0 },
  };
  for (const file of args) {
    let text;
    try {
      text = fs.readFileSync(file, "utf8");
    } catch {
      stderr(`discriminated-at: cannot read ${file}\n`);
      return 2;
    }
    const report = classifyUnitDoc(text);
    merged.rows.push(...report.rows);
    merged.findings.push(...report.findings);
    merged.capped.push(...report.capped);
    for (const key of Object.keys(merged.summary) as (keyof ClassificationSummary)[]) merged.summary[key] += report.summary[key];
    if (report.verdict === "FAIL") merged.verdict = "FAIL";
  }

  stderr(`discriminated-at: classified ${merged.summary.total} row(s) across ${args.length} doc(s)\n`);
  stdout(render(merged));
  return merged.verdict === "PASS" ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)));
}
