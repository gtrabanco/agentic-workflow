/**
 * delta.ts — ceremony `delta` module (issue #352 P4): the delta-mode trigger.
 *
 * A review pass may skip the full re-read only when the change since the last
 * reviewed revision is inside the declared bound: a width bound (files the cited
 * surface does not cover) and a size bound (changed lines). Both are measured
 * from git, never from a model's estimate, and the answer names its trigger.
 *
 * Exit contract (unchanged from #338): 0 success, 1 usage error, 2 ceremonial
 * block. JSON on stdout, always.
 */

import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { out, fail, onlyFlags, parseFlags, resolveUnit, unitDoc, gitOrFail } from "../lib.ts";
import { manifestOf } from "./acceptance.ts";
import { sectionBounds } from "../unit-doc-phases.ts";

/** The declared bounds: no uncited file, and 400 changed lines. */
export const DELTA_BOUNDS = Object.freeze({ maxUncitedFiles: 0, maxChangedLines: 400 });

/** One numstat row of a git diff. */
interface NumstatRow {
  file: string;
  added: number;
  deleted: number;
}

/** One prior-audit finding as the audit file carries it. */
interface PriorFinding {
  readonly finding: string;
  readonly text: string;
}

/** One `## Findings` row of a unit's carrier (the first cell is the id). */
const FINDINGS_ROW_RE = /^\|\s*(F\d+)\s*\|/;

/** `docs/audits/3-2026-06-30.md` → `3`: the increment id the audit's own path carries. */
export function priorAuditId(file: string, text?: string): string {
  const base = path.basename(file, ".md");
  const fromPath = /^([^-]+)-/.exec(base)?.[1];
  if (fromPath !== undefined) return fromPath;
  const fromHeading = /^# Audit (\S+)/m.exec(text ?? "")?.[1];
  return fromHeading ?? base;
}

/**
 * Parse a prior audit's addressable findings: one bullet per `**F<j>**` under the
 * `## Findings` heading. A finding is addressable only as `<prior-id> F<j>` — the
 * grammar the delta section of the next audit cites — so a file with no findings
 * block answers `null`, never an empty-but-green mapping.
 */
export function parsePriorFindings(text: string): PriorFinding[] | null {
  // The one fence-aware reader owns section bounds (#308 F28/F39); this parser
  // never searches for a heading itself.
  const range = sectionBounds(text, "Findings");
  if (range === null) return null;
  const body = text.slice(range[0], range[1]);
  const findings: PriorFinding[] = [];
  for (const line of body.split("\n")) {
    const match = /^-\s+\*\*(F\d+)\*\*\s+[—–-]\s+(.*)$/.exec(line.trim());
    if (match !== null) findings.push({ finding: match[1], text: match[2].trim() });
  }
  return findings.length > 0 ? findings : null;
}

/** The `F<n>` ids of a unit doc's `## Findings` table, in document order. */
export function unitFindingIds(docText: string): string[] {
  const ids: string[] = [];
  for (const line of docText.split("\n")) {
    const match = FINDINGS_ROW_RE.exec(line.trim());
    if (match !== null && !ids.includes(match[1])) ids.push(match[1]);
  }
  return ids;
}

/** `git diff --numstat from to` → per-file added/deleted lines. */
function numstat(from: string, to: string): NumstatRow[] {
  return gitOrFail(["diff", "--numstat", from, to])
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [added, deleted, file] = line.split("\t");
      return { file, added: Number(added) || 0, deleted: Number(deleted) || 0 };
    });
}

export function delta(op: string, argv: string[]): unknown {
  switch (op) {
    case "check": {
      const flags = parseFlags(argv, ["from", "to", "cited"], ["from", "to"]);
      onlyFlags(flags, ["from", "to", "cited"]);
      const files = numstat(String(flags.from), String(flags.to));
      const cited = String(flags.cited ?? "")
        .split(",")
        .map((entry) => entry.trim().split(":")[0])
        .filter(Boolean);
      const uncited = files.map((entry) => entry.file).filter((file) => !cited.some((prefix) => file === prefix || file.startsWith(`${prefix}/`)));
      const changedLines = files.reduce((total, entry) => total + entry.added + entry.deleted, 0);
      const sizeTrigger = changedLines > DELTA_BOUNDS.maxChangedLines;
      const widthTrigger = uncited.length > DELTA_BOUNDS.maxUncitedFiles;
      out({
        "needs-full-pass": sizeTrigger || widthTrigger,
        trigger: sizeTrigger ? "size" : widthTrigger ? "width" : null,
        "width-files": uncited,
        "size-lines": changedLines,
        "size-files": files.length,
        "changed-lines-count": changedLines,
        bounds: DELTA_BOUNDS,
      });
    }
    case "manifest-hash": {
      const flags = parseFlags(argv, ["slug"], ["slug"]);
      onlyFlags(flags, []);
      const unit = resolveUnit(String(flags.slug));
      const manifest = manifestOf(unitDoc(unit).text);
      out({ unit: flags.slug, "blob-sha": createHash("sha256").update(JSON.stringify(manifest), "utf8").digest("hex") });
    }
    case "emit": {
      const flags = parseFlags(argv, ["audit", "slug"], ["audit", "slug"]);
      onlyFlags(flags, ["audit", "slug"]);
      const auditFlag = typeof flags.audit === "string" ? flags.audit : "";
      if (auditFlag === "") fail("missing-flag", { flag: "--audit" });
      const root = process.cwd();
      // The audit path is resolved under the working directory and may never
      // escape it — a delta that reads outside the project would emit a mapping
      // over findings nobody in this project can see.
      const auditPath = path.resolve(root, auditFlag);
      if (auditPath !== root && !auditPath.startsWith(`${root}${path.sep}`)) {
        fail("unknown-file", { file: auditFlag, root });
      }
      if (!fs.existsSync(auditPath)) fail("missing-audit", { file: auditFlag });
      const auditText = fs.readFileSync(auditPath, "utf8");
      const priors = parsePriorFindings(auditText);
      if (priors === null) fail("no-findings", { file: auditFlag, reason: "the prior audit carries no `## Findings` block with addressable F-rows" });
      const unit = resolveUnit(String(flags.slug));
      const findings = unitFindingIds(unitDoc(unit).text);
      if (findings.length === 0) {
        fail("no-findings", { unit: flags.slug, reason: "the unit's findings carrier carries no row — there is nothing to map" });
      }
      const priorId = priorAuditId(auditFlag, auditText);
      out({
        "prior-id": priorId,
        "prior-file": auditFlag,
        unit: flags.slug,
        findings,
        priors: priors.map((row) => ({
          "prior-id": priorId,
          finding: row.finding,
          text: row.text,
          "mapped-to": null,
          evidence: null,
        })),
        "unmapped-priors": priors.map((row) => `${priorId} ${row.finding}`),
        // A writer that verifies itself is not a verifier: the skeleton is a
        // skeleton, so the mapping is never marked verified by the emitter.
        verified: false,
      });
      break;
    }
    default:
      fail("unknown-op", { object: "delta", op, ops: ["check", "manifest-hash", "emit"] });
  }
}
