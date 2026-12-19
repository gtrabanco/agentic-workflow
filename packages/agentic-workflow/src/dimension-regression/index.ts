/**
 * dimension-regression — the evolution-regression gate (issue #590 S4/S9).
 *
 * Unconstrained self-evolution — rewriting workflow rules, replacing skills,
 * updating the substrate — measurably degrades previously acquired capabilities
 * (arXiv 2605.09315). This repository's review surface is exactly that kind of
 * substrate, so a change that adds or alters a review dimension, a review skill
 * or an audit producer re-verifies the dimensions that were already present
 * (the workflow-side analogue of the residue sweeps'
 * features-preserved-without-it check).
 *
 * Three deterministic findings, nothing else:
 *
 *   dimension-dropped                a dimension id present at the base revision is
 *                                    gone at the head without a recorded owner
 *                                    decision (a `## Log` `D` line naming it) — the
 *                                    decision is judged on its published side too,
 *                                    so one written and not committed never clears
 *                                    it (issue #886);
 *   missing-reverification-evidence  the range touches a review surface and no unit
 *                                    doc in it records a run of this gate (an `E`/`G`
 *                                    entry naming `runner dimension-regression`);
 *                                    an entry is its whole text, not one physical
 *                                    line, so a receipt that wraps onto continuation
 *                                    lines is read, and a fenced quote is never an
 *                                    entry, so a quoted sample is never a run
 *                                    (issue #892);
 *                                    the verdict judges the **committed** tree,
 *                                    because that is what the push publishes, so a
 *                                    receipt that exists only in the working tree is
 *                                    its own state and its own message (issue #886);
 *   carrier-missing                  the range touches a review surface and the
 *                                    carrier (the audit-dimensions reference) does
 *                                    not resolve in the measured tree — the scope
 *                                    restriction is the product's own invariant,
 *                                    so a foreign tree is refused by name instead
 *                                    of compared against zero dimensions (issue
 *                                    #717).
 *
 * The dimension table is compared between two **commits** — the base revision and
 * the committed head (`HEAD`) — never between a commit and the filesystem (issue
 * #893): the push publishes commits, so an uncommitted edit of the carrier (a
 * restored row, a removed one) moves no measured set and no verdict. The
 * carrier's presence is read at the committed head too, so the report never
 * claims a carrier the head does not carry nor hides one it does.
 *
 * A range that touches no review surface is `not-applicable` — never a pass, and
 * never a failure. The step is a push-range gate (`--push-base`), so a full local
 * run without a base is `not-applicable` too: the repository's own frozen set is
 * asserted by the sibling suite on every push.
 *
 * The filesystem reads left are the evidence leg's (issue #886): it reports
 * three states, never two — `committed` (a `## Log` line in a unit doc the range
 * carries, which is the only one that answers `clean`), `uncommitted` (the line
 * exists in the working tree only — the receipt exists but the push would not
 * publish it, and the refusal names the commit step), and `none` (nothing
 * anywhere, and the refusal names the recording step). The unit-doc set is read
 * from the range *and* the working tree, so a receipt written into a unit doc
 * whose last commit predates the base is found and named instead of collapsing
 * into "no receipt".
 *
 * Usage
 *   dimension-regression [--root <dir>] [--base <rev>]
 *   (node fallback, same argv)
 *
 * stdout: one fixed block — `dimension-regression@1`, the base and head counts,
 * the changed review surfaces, the evidence carrier, one `finding — <code>` line
 * per finding, then `verdict`. Exit: 0 clean / not-applicable; 1 refused;
 * 2 a usage error or an unresolvable base.
 *
 * Read-only: it reads git history and the tree, writes nothing, calls no network.
 * Its sibling suite is `packages/agentic-workflow/test/dimension-regression.test.mjs`.
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

export const EVOLUTION_GUARD = "dimension-regression@1";
export const DIMENSIONS_REL = "skills/product-audit/references/AUDIT_DIMENSIONS.md";
/** The closed surface set: what a "review dimension / review skill / audit
 *  producer" change means, stated once. */
export const DIMENSION_SURFACES = Object.freeze([
  DIMENSIONS_REL,
  "skills/review-",
  "skills/product-audit/",
  // The producers moved into the package (issue #553): the code that decides a
  // dimension is a crate module now, so the module directory is the surface and
  // the `scripts/` shim beside it never stands in for one.
  "packages/agentic-workflow/src/coverage-gap/",
  "packages/agentic-workflow/src/findings-corpus/",
  "scripts/product-audit-",
  "docs/workflow/GATE_INVENTORY.md",
]);

const LOG_LINE = /^\s*-\s*\*\*([EDG]\d+)\*\*/;
/** The bullet shape that opens *any* `## Log` entry — the closed `log-kind@1`
 *  vocabulary's token, spelled the way the repository's own reader spells it
 *  (`runner/unit-doc-phases.ts` `LOG_LINE`). It is the entry terminator, so a
 *  later entry's text never answers for an earlier one. */
const ENTRY_LINE = /^\s*[-*+]\s+\*\*[A-Z]+\d+[a-z]?\*\*/;
/** A heading ends an entry's body: the next section is not this entry's. */
const HEADING_LINE = /^\s*#{1,6}[ \t]/;
/** A fenced block's delimiters, the shape the repository's own log reader tracks
 *  (`unit-doc-phases.ts` `FENCE_OPEN`/`FENCE_CLOSE`): a quote lives inside one, so
 *  its content is never an entry. An opener may carry an info string; its closer
 *  may not, and must be at least as long. */
const FENCE_OPEN = /^(`{3,}|~{3,})/;
const FENCE_CLOSE = /^(`{3,}|~{3,})\s*$/;
/** An indented line continues the entry above it, which is also what keeps a
 *  loose list item (a blank line, then an indented line) in its item. */
const INDENTED_CONTINUATION = /^[ \t]{2,}\S/;
/** The unit documents the evidence leg reads: one `SPEC.md` per unit folder. */
const UNIT_DOC = /^docs\/(?:features|fix)\/[^/]+\/SPEC\.md$/;
/** The three answers the evidence leg can give (issue #886). */
export const EVIDENCE_STATES = Object.freeze(["committed", "uncommitted", "none"]);

/** One `## Log` entry: an id and its whole text. */
interface LogEntry {
  id: string;
  body: string;
}

/** One unit doc the gate reads: its path, its working text and its published text. */
interface UnitDoc {
  path: string;
  text: string;
  committedText?: string;
}

export interface EvolutionFinding {
  code: string;
  detail: string;
}

export interface EvolutionInput {
  baseDimensions: string[];
  headDimensions: string[];
  changedPaths: string[];
  unitDocs: UnitDoc[];
  carrierPresent?: boolean;
}

export interface EvolutionResult {
  applicable: boolean;
  verdict: string;
  surfaces: string[];
  findings: EvolutionFinding[];
  evidence: string | null;
  evidenceState: string;
  uncommittedEvidence: string | null;
  carrierPresent: boolean;
}

export interface InspectRangeResult extends Partial<EvolutionResult> {
  error?: string;
  commit?: string;
  baseDimensions?: number;
  headDimensions?: number;
}

export interface DimensionRegressionReport {
  verdict: string;
  findings: EvolutionFinding[];
  surfaces: string[];
  evidence: string | null;
  evidenceState?: string;
  uncommittedEvidence?: string | null;
  carrierPresent?: boolean;
  baseDimensions?: number;
  headDimensions?: number;
}

/** Is this changed path a review surface the gate re-verifies? */
export function isDimensionSurface(relPath: string): boolean {
  const rel = String(relPath ?? "").replaceAll("\\", "/");
  return DIMENSION_SURFACES.some((entry) =>
    entry.endsWith("/") || entry.endsWith("-") ? rel.startsWith(entry) : rel === entry,
  );
}

/** The dimension ids the reference's applicability table publishes, in order. */
export function dimensionsOf(text: string): string[] {
  const ids: string[] = [];
  for (const line of String(text ?? "").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("|")) continue;
    const first = trimmed.split("|")[1]?.trim() ?? "";
    const bold = /^\*\*(.+?)\*\*$/.exec(first);
    if (bold) ids.push(bold[1]);
  }
  return ids;
}

/** The lines that may carry an entry: a fenced block is a quote's home, never an
 *  entry's, so its delimiters and its content are dropped before the read — the
 *  rule the repository's other log reader already applies to the same section
 *  (`unit-doc-phases.ts#parseLog`, fence-aware), and the one that keeps a
 *  quoted sample of a receipt from being read as a receipt. */
function unfenced(text: string): string[] {
  const kept: string[] = [];
  let fence: string | null = null;
  for (const line of String(text ?? "").split("\n")) {
    const trimmed = line.trim();
    if (fence !== null) {
      const closer = FENCE_CLOSE.exec(trimmed);
      if (closer !== null && closer[1][0] === fence[0] && closer[1].length >= fence.length) fence = null;
      continue;
    }
    const opener = FENCE_OPEN.exec(trimmed);
    if (opener !== null) {
      fence = opener[1];
      continue;
    }
    kept.push(line);
  }
  return kept;
}

/** The `## Log` entries of a unit doc, as `{ id, body }` — `body` being the
 *  entry's whole text.
 *
 *  An entry is not a physical line: the grammar's own examples put an `L` quote on
 *  a fenced block below its line, and a receipt that outgrows one line continues on
 *  the next. Reading one line per entry made a wrapped `runner dimension-regression`
 *  mention invisible to both predicates — the id on one line, the mention on the
 *  other (issue #892). So an entry opens on a `LOG_LINE` bullet and runs until the
 *  next entry bullet, the next heading, or a blank line the entry cannot continue
 *  through; a blank line continues it only when an indented line follows, which is
 *  the loose-list shape markdown keeps in the same item. */
function logEntries(text: string): LogEntry[] {
  const lines = unfenced(text);
  const entries: LogEntry[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    const head = LOG_LINE.exec(lines[index]);
    if (head === null) continue;
    const body = [lines[index]];
    let cursor = index + 1;
    while (cursor < lines.length) {
      const line = lines[cursor];
      if (ENTRY_LINE.test(line) || HEADING_LINE.test(line)) break;
      if (line.trim() === "") {
        const next = lines[cursor + 1];
        if (next === undefined || !INDENTED_CONTINUATION.test(next)) break;
        body.push("");
        cursor += 1;
        continue;
      }
      body.push(line);
      cursor += 1;
    }
    entries.push({ id: head[1], body: body.join("\n") });
    index = cursor - 1;
  }
  return entries;
}

const recordsRun = (text: string): boolean =>
  logEntries(text).some(
    (entry) => /^[EG]/.test(entry.id) && /(?:runner dimension-regression|scripts\/dimension-regression\.mjs)/.test(entry.body),
  );
const decisionNames = (text: string, id: string): boolean =>
  logEntries(text).some((entry) => entry.id.startsWith("D") && entry.body.includes(id));

/**
 * The rule, pure in its inputs: a fixture and a real push range take the same
 * path. `unitDocs` are `{ path, text, committedText? }` for the unit docs the
 * gate reads — `text` is the working tree and `committedText` the published one
 * (absent means the two agree, which is what a committed doc is). The evidence
 * leg judges the published side and names the working-tree one when they differ.
 */
export function evaluateEvolution({
  baseDimensions,
  headDimensions,
  changedPaths,
  unitDocs,
  carrierPresent = true,
}: EvolutionInput): EvolutionResult {
  const surfaces = changedPaths.filter(isDimensionSurface);
  if (surfaces.length === 0) {
    return { applicable: false, verdict: "not-applicable", surfaces, findings: [], evidence: null, evidenceState: "none", uncommittedEvidence: null, carrierPresent };
  }
  const findings: EvolutionFinding[] = [];
  // A review surface changed on a tree that does not carry the dimension set:
  // there is nothing to compare, so the honest answer is a refusal naming the
  // absent carrier, never a clean verdict derived from two empty sets.
  if (!carrierPresent) {
    findings.push({ code: "carrier-missing", detail: `${DIMENSIONS_REL} does not resolve in the measured tree; the review-surface set it orders cannot be compared` });
  }
  for (const id of baseDimensions) {
    if (headDimensions.includes(id)) continue;
    // The decision is judged on the published side, exactly like the evidence
    // leg below: the push publishes commits, so a `D` line the working tree only
    // carries diagnoses the gap and never clears it (issue #886, D1/D2).
    if (unitDocs.some((doc) => decisionNames(publishedText(doc), id))) continue;
    findings.push({ code: "dimension-dropped", detail: `${id} is gone from ${DIMENSIONS_REL} and no D line names the retirement` });
  }
  const evidence = unitDocs.find((doc) => recordsRun(publishedText(doc))) ?? null;
  // A receipt the working tree carries and the range does not is a state of its
  // own: the operator already ran the gate, so "record a run" would be wrong
  // advice, and `clean` would claim a receipt the push never publishes.
  const unpublished = evidence === null ? unitDocs.find((doc) => recordsRun(doc.text)) ?? null : null;
  const evidenceState = evidence !== null ? "committed" : unpublished !== null ? "uncommitted" : "none";
  if (evidenceState === "none") {
    findings.push({
      code: "missing-reverification-evidence",
      detail: `the range touches ${surfaces.length} review surface(s); record a \`runner dimension-regression\` run in a unit doc's \`## Log\` and commit it — this gate reads the committed tree, so an uncommitted line stays invisible`,
    });
  } else if (evidenceState === "uncommitted") {
    findings.push({
      code: "missing-reverification-evidence",
      detail: `the range touches ${surfaces.length} review surface(s); \`${evidencedPath(unpublished)}\` records a \`runner dimension-regression\` run in the working tree only — commit the \`## Log\` line, then re-run`,
    });
  }
  return {
    applicable: true,
    verdict: findings.length === 0 ? "clean" : "refused",
    surfaces,
    findings,
    evidence: evidence?.path ?? null,
    evidenceState,
    uncommittedEvidence: unpublished?.path ?? null,
    carrierPresent,
  };
}

/** The path of a unit doc that matched, or the empty string. */
const evidencedPath = (doc: UnitDoc | null): string => doc?.path ?? "";

/** The published version of a unit doc: what the range carries, or its working text. */
const publishedText = (doc: UnitDoc): string => doc.committedText ?? doc.text;

/** `<rev>` resolved to a commit, or null. */
function resolveCommit(root: string, rev: string): string | null {
  const result = spawnSync("git", ["-C", root, "rev-parse", "--verify", "--quiet", `${rev}^{commit}`], { encoding: "utf8" });
  return result.status === 0 ? result.stdout.trim() : null;
}

const gitOut = (root: string, args: string[]): string => {
  const result = spawnSync("git", ["-C", root, ...args], { encoding: "utf8" });
  return result.status === 0 ? result.stdout : "";
};

/**
 * A file at a commit: its text, or `null` when the commit does not carry it.
 * One spawn answers both questions the gate asks of a path — its bytes and its
 * existence — so a caller cannot read the text at a commit and the presence of a
 * different tree (issue #893).
 */
function readAtCommit(root: string, rev: string, rel: string): string | null {
  const result = spawnSync("git", ["-C", root, "show", `${rev}:${rel}`], { encoding: "utf8" });
  return result.status === 0 ? result.stdout : null;
}

/** Read a unit doc from the working tree, or `""` when it is gone — the evidence
 *  leg's working side, the only read whose answer may depend on the tree. */
function readTree(root: string, rel: string): string {
  const absolute = path.join(root, rel);
  return fs.existsSync(absolute) ? fs.readFileSync(absolute, "utf8") : "";
}

/** Read a unit doc at HEAD, or `""` when the commit does not carry it. */
const readCommit = (root: string, rel: string): string => readAtCommit(root, "HEAD", rel) ?? "";

/**
 * The unit docs the working tree touches, committed or not: a `## Log` line is
 * written before it is committed, so a set read only from the range cannot see
 * the receipt the operator just wrote (issue #886). `--porcelain` answers the
 * modified, staged and untracked paths in one read; a rename reports
 * `old -> new`, so the destination is the path that exists; a wholly-untracked
 * directory arrives collapsed (`?? docs/fix/`), so the directory is enumerated
 * for the `SPEC.md` files it holds, bounded by the `UNIT_DOC` shape (issue
 * #886, A4).
 */
function unitDocsUnder(root: string, dir: string): string[] {
  const depth = dir.split("/").length - 1;
  if (depth === 3) return [`${dir}SPEC.md`];
  if (depth > 3) return [];
  let children;
  try {
    children = fs.readdirSync(path.join(root, dir), { withFileTypes: true });
  } catch {
    return [];
  }
  return children.filter((entry) => entry.isDirectory()).flatMap((entry) => unitDocsUnder(root, `${dir}${entry.name}/`));
}

function workingUnitDocs(root: string): string[] {
  const status = gitOut(root, ["status", "--porcelain"]);
  const rels = status
    .split("\n")
    .map((line) => line.slice(3).trim())
    .filter(Boolean)
    .map((entry) => (entry.includes(" -> ") ? entry.split(" -> ").pop() : entry))
    .map((entry) => entry?.replace(/^"|"$/g, "") ?? "")
    .flatMap((entry) => (entry.endsWith("/") ? unitDocsUnder(root, entry) : [entry]));
  return [...new Set(rels)].filter((rel) => UNIT_DOC.test(rel));
}

/** The whole run: the range, the two reference revisions, the changed unit docs. */
export function inspectRange(root: string, rev: string): InspectRangeResult {
  const commit = resolveCommit(root, rev);
  if (commit === null) return { error: `${rev} does not resolve to a commit` };

  const changedPaths = gitOut(root, ["diff", "--name-only", `${commit}..HEAD`]).split("\n").map((line) => line.trim()).filter(Boolean);
  // Both sides are the committed tree, and so is the carrier's presence: an
  // uncommitted edit of the carrier — a restored row, a removed one, the file
  // deleted — changes no measured set and no verdict (issue #893).
  const baseText = readAtCommit(root, commit, DIMENSIONS_REL) ?? "";
  const headCarrier = readAtCommit(root, "HEAD", DIMENSIONS_REL);
  const headText = headCarrier ?? "";
  const unitDocs: UnitDoc[] = [...new Set([...changedPaths.filter((rel) => UNIT_DOC.test(rel)), ...workingUnitDocs(root)])].map((rel) => ({
    path: rel,
    text: readTree(root, rel),
    committedText: readCommit(root, rel),
  }));

  const evaluated = evaluateEvolution({
    baseDimensions: dimensionsOf(baseText),
    headDimensions: dimensionsOf(headText),
    changedPaths,
    unitDocs,
    carrierPresent: headCarrier !== null,
  });
  return {
    ...evaluated,
    commit,
    baseDimensions: dimensionsOf(baseText).length,
    headDimensions: dimensionsOf(headText).length,
  };
}

/** The fixed report block. */
export function renderReport(result: DimensionRegressionReport, rev: string | undefined): string {
  const lines = [EVOLUTION_GUARD];
  lines.push(
    rev === undefined
      ? "base | none — no push range proved, so the frozen set is the suite's job"
      : `base | ${rev.slice(0, 7)} · ${result.baseDimensions} dimensions`,
  );
  if (rev !== undefined) {
    lines.push(`head | ${result.headDimensions} dimensions · changed review surfaces ${result.surfaces.length}`);
    // The three states read differently on purpose: an operator told `none`
    // writes the line, one told `uncommitted` commits it (issue #886).
    lines.push(
      result.evidenceState === "uncommitted"
        ? `evidence | uncommitted · ${result.uncommittedEvidence}`
        : `evidence | ${result.evidence ?? "none"}`,
    );
  }
  // The scope restriction is stated in the report, not left to be inferred from
  // a zero count: the dimension vocabulary is this product's own invariant, so a
  // tree that does not carry the reference is named as such (issue #717).
  lines.push(`carrier | ${DIMENSIONS_REL} ${result.carrierPresent === false ? "absent" : "present"}`);
  for (const finding of result.findings) lines.push(`finding — ${finding.code} · ${finding.detail}`);
  lines.push(`verdict | ${result.verdict}`);
  return `${lines.join("\n")}\n`;
}

const USAGE = "usage: agentic-workflow dimension-regression [--root <dir>] [--base <rev>] [--remote <name>]";

export function main(argv: string[] = process.argv.slice(2), _options: Record<string, unknown> = {}): number {
  let root = process.cwd();
  let base: string | null = null;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    // The local gate hands a pushBase step `--root <dir> --base <rev>` and, when
    // the hook knows it, `--remote <name>`. The range is local history, so the
    // remote is accepted and unused: refusing it would redden every push.
    if (arg === "--root" || arg === "--base" || arg === "--remote") {
      const value = argv[index + 1];
      if (!value) {
        process.stderr.write(`dimension-regression: ${arg} needs a value\n${USAGE}\n`);
        return 2;
      }
      if (arg === "--root") root = path.resolve(value);
      else if (arg === "--base") base = value;
      index += 1;
    } else {
      process.stderr.write(`dimension-regression: unknown argument ${arg}\n${USAGE}\n`);
      return 2;
    }
  }

  if (base === null) {
    process.stdout.write(renderReport({ verdict: "not-applicable", findings: [], surfaces: [], evidence: null }, undefined));
    return 0;
  }

  const result = inspectRange(root, base);
  if (result.error) {
    process.stderr.write(`dimension-regression: ${result.error}\n`);
    return 2;
  }
  process.stdout.write(renderReport(result as DimensionRegressionReport, result.commit));
  return result.verdict === "refused" ? 1 : 0;
}
