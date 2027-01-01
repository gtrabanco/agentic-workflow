/**
 * UnitDoc — create and edit single-unit SPEC documents.
 *
 * The unit doc is a single Markdown file (docs/features/<NN>-<slug>/SPEC.md)
 * containing one of the accepted closed section sets in a fixed order (#305
 * added `## Impact`; #308 added the `spec-by-reference` shape; #651 added the
 * `settled` shape).  All edits go through typed operations that validate
 * post-state against the file schema before writing, and validation resolves
 * the shape from the headings the document carries — a legacy doc, a migrated
 * one and a settled one are each valid, never one silently upgraded.
 */

import { readFileSync, writeFileSync, renameSync, existsSync, rename } from "node:fs";
import { join, dirname } from "node:path";
import { createHash } from "node:crypto";
import {
  UNIT_DOC_SECTIONS,
  UNIT_DOC_SPEC_REF_SECTIONS,
  UNIT_DOC_SECTION_SHAPES,
  EVIDENCE_COLUMNS,
  PROGRESS_ENTRY_REGEX,
  resolveUnitDocShape,
  unitDocSectionsFor,
} from "./schema.ts";
import { stampDocument } from "./Provenance.ts";
import { acceptanceWindowText, sectionText } from "../runner/unit-doc-phases.ts";
import { locate, SectionLocatorError } from "../doc/section-locator.ts";

/** The receipt every unit-doc writer answers. */
export interface UnitDocReceipt {
  service: string;
  op: string;
  path: string;
  schema: string;
  before: string;
  after: string;
  ok: boolean;
}

/** The verdict `validate` answers. */
export interface UnitDocValidation {
  ok: boolean;
  violations: string[];
}

/** The column values of an evidence row. */
export interface EvidenceRowInput {
  ac?: string;
  command?: string;
  exitDigest?: string;
  output?: string;
  verifiedBy?: string;
}

/** The fields of a progress-log entry. */
export interface ProgressEntryInput {
  ts?: string;
  what?: string;
  ref?: string;
  next?: string;
}

// ── Canonical skeletons matching docs/{features,fix}/_TEMPLATE/SPEC.md ────
// The legacy shape is emitted by `create`; the re-cut shape by
// `createSpecByReference`. Neither is derived from the other: a skeleton is a
// published template, and generating it from the other shape would make the two
// drift silently (the #305 defect class).
const CANONICAL_SKELETON = `# NN — <unit-slug>

> One-line: what this unit doc is. Copy to docs/features/NN-<slug>/.

## Objective

What this unit delivers and why it exists now (2-4 lines).

## Why

The problem or gap this unit addresses; what already exists, what is missing.

## User outcome

From the user's perspective: what they can do or observe after this unit ships.

## Acceptance criteria

Numbered list. Each AC is induced from a concrete user scenario ("I do X and observe Y").
Make each AC command-verified where possible. If the request is too vague to state an AC,
STOP and ask the user with concrete options — never invent one.

## Impact

What the change touches beyond its own files: what consumes this unit's
deliverables, what this unit consumes from others, what stops being true when
the change lands (comments, docs, declared validators, narrations naming the
old shape), and what must be asked before touching something live on the other
side. Cut at plan time — the executor sweeps this surface, it is not
rediscovered at review.

## Non-goals

What this unit is NOT. Findings discovered during implementation never expand scope.

## Future

Ideas the user deferred ("down the road I'd like…"), captured verbatim with a
date and a status: \`open\`, \`planned\`, or \`discarded <YYYY-MM-DD>\`. This unit
never implements, specs, or tasks a row here. Write \`none\` when nothing was
deferred. Reviewed at unit close, on session resume, and whenever later work
returns to the same area — each open row is then offered as
plan-now / keep-deferred / discard.

## Future cost

Standing obligations this unit imposes on future work. Each row: the rule + who it binds.

## Applicable tests

The tests this unit will run (triage-decided). Write exactly \`n/a — no tests step for this unit\`
when there is none.

## Known pre-existing issues

Each: <issue/observation> + explicit \`affects\` or \`does-not-affect\` this unit.
A red gate is never excused by an unrecorded issue.

## Tasks

P1…Pn with stable IDs, one line each, smallest first. Final task is verification when the unit has behavior.

## Evidence

One row per acceptance criterion: what was run, exit status/digest, observed output (≤2 lines), verified-by.

> Evidence is verified, not claimed — a reviewer re-runs it.

| AC | What was run | Exit / digest | Output (≤2 lines) | Verified-by |
|---|---|---|---|---|

## Progress log

One entry per step taken. Format exactly:
\`YYYY-MM-DD HH:MM — <what was done> → <commit sha or evidence> — next: <what is next>\`

## Next

The single next action.

## References

Issues, roadmap rows, related material. The PR closes absorbed issues via \`Closes #N\`. \`none\` if empty.
`;

// The re-cut skeleton (issue #308). Section bodies state what to write, in
// positive terms: each `S#` quotes the request verbatim, each task links the
// requirement it implements, and the log is appended to, never rewritten.
const CANONICAL_SPEC_REF_SKELETON = `# NN — <unit-slug>

> One-line: what this unit doc is. Copy to docs/features/NN-<slug>/.

## Specs

Requirements, each numbered \`S#\` and quoting the requester's own words
verbatim between the quote markers. Cut one requirement per distinct ask, in the
order the request states them; a later correction is appended under its own id
(\`S1a\`, \`S2a\`, …) and never rewrites the id it corrects.

**S1 — <short title in your own words>.**
> <the request's words, verbatim and unedited>

## Impact

What the change touches beyond its own files: what consumes this unit's
deliverables, what this unit consumes from others, what stops being true when
the change lands (comments, docs, declared validators, narrations naming the
old shape), and what must be asked before touching something live on the other
side. Cut at plan time — the executor sweeps this surface, it is not
rediscovered at review.

## Non-goals

What this unit is NOT. Findings discovered during implementation never expand scope.

## Future

Ideas the user deferred ("down the road I'd like…"), captured verbatim with a
date and a status: \`open\`, \`planned\`, or \`discarded <YYYY-MM-DD>\`. This unit
never implements, specs, or tasks a row here. Write \`none\` when nothing was
deferred. Reviewed at unit close, on session resume, and whenever later work
returns to the same area — each open row is then offered as
plan-now / keep-deferred / discard.

## Future cost

Standing obligations this unit imposes on future work. Each row: the rule + who it binds.

## Applicable tests

The tests this unit will run (triage-decided). Write exactly \`n/a — no tests step for this unit\`
when there is none.

## Known pre-existing issues

Each: <issue/observation> + explicit \`affects\` or \`does-not-affect\` this unit.
A red gate is never excused by an unrecorded issue.

## Tasks

P1…Pn with stable IDs, one line each, smallest first. Final task is verification when the unit has behavior. Each task carries its validator — a backticked command plus its expected outcome — and an \`(Implements: S1, S2)\` line naming the requirements it delivers, plus an optional nested \`Relevant files: <path, path…>\` line naming that task's read set (metadata, never a task).

- P1 — <task> (validator: \`node --test scripts/x.test.mjs\` exits 0)
  (Implements: S1)
  Relevant files: <path>

### Planning evidence

One row per Engineering claim (the closed column order and vocabularies are owned
by \`skills/pre-execution-review/references/LEDGERS.md\`). Embedded here for XS/S
units; for M/L the ledger lives in the unit folder's \`planning-evidence.md\` and
this section names it instead — never both.

### Obligations

One row per normative behaviour, compatibility invariant, affected use case, and
required failure state (shape owned by
\`skills/pre-execution-review/references/LEDGERS.md\`). Embedded here for XS/S
units; for M/L the ledger lives in the unit folder's \`planning-obligations.md\`
and this section names it — never both. Before the unit ships, every row is
\`verified\` (or an evidenced \`n/a\`).

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed.
A folded row leaves this table and becomes a \`## Log\` line. Rows are appended by
\`review-change\` and \`triage-issue\`.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only. \`L1\` is the request verbatim; every later line carries one kind
token — \`L<n>\` request or correction (a verbatim quote), \`E<n>\` evidence run,
\`G<n>\` gate run, \`F<n>\` folded finding, \`D<n>\` owner decision, \`P<n>\` phase
progress. A correction never edits an earlier line: it appends.

- **L1** — <YYYY-MM-DD>, the request, verbatim:
  \`\`\`
  <the request as it was made>
  \`\`\`

## Next

The single next action.

## References

Issues, roadmap rows, related material. The PR closes absorbed issues via \`Closes #N\`. \`none\` if empty.
`;

// ── Helpers ──────────────────────────────────────────────────────────────

function sha256(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function shaPrefix(hex: string): string {
  return hex.slice(0, 8);
}

/**
 * Write content to a temporary file, then atomically rename to the target.
 * Returns the full write path on success.
 */
function atomicWrite(targetPath: string, content: string): string {
  const dir = dirname(targetPath);
  const tmp = join(dir, `.${Math.random().toString(36).slice(2)}.tmp`);
  writeFileSync(tmp, content, "utf8");
  renameSync(tmp, targetPath);
  return targetPath;
}

/**
 * The section name a duplicated `## <name>` heading answers for the locator's
 * match: the one a line-anchored, fence-safe `locate` resolves, or the typed
 * `NO_MATCH`/`AMBIGUOUS_MATCH` refusal a caller cannot mistake for a write.
 */
function sectionRange(content: string, name: string) {
  return locate(content, { heading: name });
}

/**
 * The merged document for a `## <name>` replacement: the located window is
 * spliced in place. A body that carries its own root `## <name>` heading is
 * refused (the same `AMBIGUOUS_MATCH` the locator answers for a document
 * holding the section twice) — the window's end is the next root heading, so
 * such a body would otherwise land a second copy that is never addressable.
 */
function spliceSection(content: string, name: string, range: { start: number; end: number }, bodyText: string): string {
  // A body whose last line lacks its trailing newline would fuse to the next
  // heading when the window ends at a line without one; the separator is part
  // of the splice, not of the caller's body.
  const gap = content.slice(range.end - 1, range.end) === "\n" ? "\n\n" : "\n\n\n";
  const spliced = content.slice(0, range.start) + `## ${name}\n\n` + bodyText + gap + content.slice(range.end);
  locate(spliced, { heading: name });
  return spliced;
}

/**
 * The refusal a writer answers when the merged content breaks the shape: the
 * pre-write bytes win, the receipt reports `ok: false` with both digests equal.
 */
function refusedReceipt(
  doc: string,
  content: string,
  beforeHash: string,
  op: string,
  schema: string,
): UnitDocReceipt {
  return makeReceipt("unitDoc", op, doc, schema, shaPrefix(beforeHash), shaPrefix(beforeHash), false);
}

/**
 * Build a receipt object from operation parameters.
 */
function makeReceipt(
  service: string,
  op: string,
  path: string,
  schema: string,
  before: string,
  after: string,
  ok: boolean,
): UnitDocReceipt {
  return { service, op, path, schema, before, after, ok };
}

// ── Public API ───────────────────────────────────────────────────────────

/**
 * create(dir, slug) — write the unit doc with all 14 sections from the
 * canonical skeleton.  dir is the parent directory (e.g. docs/features);
 * slug is the kebab-case name.  The file lands at docs/features/<slug>/SPEC.md.
 *
 * Returns { ok: true, receipt } on success.
 */
export function create(dir: string, slug: string): UnitDocReceipt {
  // dir is the feature directory (e.g. docs/features/61-test-slug)
  // slug is the kebab-case name (e.g. 61-test-slug) — unit doc writes to dir/SPEC.md
  if (!existsSync(dir)) {
    throw new Error(`Directory does not exist: ${dir}`);
  }
  const target = join(dir, "SPEC.md");
  // Creation is a write point for the provenance stamp (issue #462): the writer
  // reads its own manifest version here, so no version literal is maintained by
  // hand. Absence would be a legal degradation, but a document the writer itself
  // created should never start out undeclared.
  const content = stampDocument(CANONICAL_SKELETON);
  const beforeHash = existsSync(target) ? sha256(readFileSync(target, "utf8")) : "empty";
  const validation = validate(content);
  if (!validation.ok) {
    return makeReceipt("unitDoc", "create", target, "unit-doc-template@1", shaPrefix(beforeHash), shaPrefix(beforeHash), false);
  }
  atomicWrite(target, content);
  const afterHash = sha256(readFileSync(target, "utf8"));
  return makeReceipt(
    "unitDoc",
    "create",
    target,
    "unit-doc-template@1",
    shaPrefix(beforeHash),
    shaPrefix(afterHash),
    true,
  );
}

/**
 * setSection(doc, name, body) — replace the body of an existing section.
 * Refuses unknown section names (closed 13).
 *
 * doc is the absolute path to the SPEC.md.
 * name is one of the 13 section headings (without the "# " prefix).
 * body is the new section content (text between the heading and the next heading).
 *
 * Returns a receipt.  Throws on unknown section.
 */
export function setSection(doc: string, name: string, body: string): UnitDocReceipt {
  // Every accepted shape is addressable: the legacy list plus the re-cut list
  // covers settled's sections too (#308, #651) — a migrated document sets its
  // own sections and a legacy one keeps its own.
  const addressable: string[] = [...new Set([...UNIT_DOC_SECTIONS, ...UNIT_DOC_SPEC_REF_SECTIONS])];
  if (!addressable.includes(name)) {
    throw new Error(`Unknown section "${name}"; allowed: ${addressable.join(", ")}`);
  }
  const content = readFileSync(doc, "utf8");
  const beforeHash = sha256(content);
  // The window comes from the #407 locator — line-anchored and fence-safe — so
  // a previous line without its trailing newline never collapses into the
  // replaced section and a fenced `## ` example never splits the splice. A
  // selector that resolves to nothing or to several sections refuses typed
  // (SectionLocatorError) before any write.
  const range = sectionRange(content, name);
  const bodyText = body.replace(/\n+$/, "");
  const newContent = spliceSection(content, name, range, bodyText);
  const validation = validate(newContent);
  if (!validation.ok) return refusedReceipt(doc, content, beforeHash, "setSection", "unit-doc-section@1");
  atomicWrite(doc, newContent);
  const afterHash = sha256(readFileSync(doc, "utf8"));
  return makeReceipt(
    "unitDoc",
    "setSection",
    doc,
    "unit-doc-section@1",
    shaPrefix(beforeHash),
    shaPrefix(afterHash),
    true,
  );
}

/**
 * createSpecByReference(dir, slug) — write the unit doc in the re-cut
 * (`spec-by-reference`) shape from its own canonical skeleton (#308). Same
 * contract as `create`: dir is the unit directory, the file lands at
 * dir/SPEC.md, and the receipt reports whether the written content validates.
 *
 * Returns { ok: true, receipt } on success.
 */
export function createSpecByReference(dir: string, slug: string): UnitDocReceipt {
  if (!existsSync(dir)) {
    throw new Error(`Directory does not exist: ${dir}`);
  }
  const target = join(dir, "SPEC.md");
  // Same write point as `create`: the stamp is emitted at creation, never per
  // edit, and a re-cut re-stamps through the `provenance` op (issue #462).
  const content = stampDocument(CANONICAL_SPEC_REF_SKELETON);
  const beforeHash = existsSync(target) ? sha256(readFileSync(target, "utf8")) : "empty";
  const validation = validate(content);
  if (!validation.ok) {
    return makeReceipt("unitDoc", "create", target, "unit-doc-template@1", shaPrefix(beforeHash), shaPrefix(beforeHash), false);
  }
  atomicWrite(target, content);
  const afterHash = sha256(readFileSync(target, "utf8"));
  return makeReceipt(
    "unitDoc",
    "create",
    target,
    "unit-doc-template@1",
    shaPrefix(beforeHash),
    shaPrefix(afterHash),
    true,
  );
}

/**
 * evidence.addRow(doc, { ac, command, exitDigest, output, verifiedBy })
 * Appends a row to the evidence table in the unit doc.
 *
 * doc is the absolute path to the SPEC.md.
 * ac, command, exitDigest, output, verifiedBy are the column values.
 *
 * Returns a receipt.  The row is appended before the Evidence closing fence.
 */
export function evidence_addRow(doc: string, { ac, command, exitDigest, output, verifiedBy }: EvidenceRowInput): UnitDocReceipt {
  const content = readFileSync(doc, "utf8");
  const beforeHash = sha256(content);

  // Append a row after the header line and before the Progress log heading.
  const evidenceSectionIdx = content.indexOf("## Evidence");
  const progressLogIdx = content.indexOf("## Progress log");
  if (evidenceSectionIdx === -1 || progressLogIdx === -1 || progressLogIdx <= evidenceSectionIdx) {
    throw new Error("Evidence section not found or malformed");
  }

  // Find the header row (the line with |---|)
  const evidenceStart = content.indexOf("| AC |", evidenceSectionIdx);
  const headerRowEnd = content.indexOf("\n", evidenceStart);
  const headerRow = content.slice(evidenceStart, headerRowEnd);

  // Build the new data row
  const newRow = [
    `| ${ac || ""} `,
    `| ${command || ""} `,
    `| ${exitDigest || ""} `,
    `| ${output || ""} `,
    `| ${verifiedBy || ""} |`,
  ].join("");

  const newContent = content.slice(0, headerRowEnd + 1) + newRow + "\n" + content.slice(headerRowEnd + 1);
  const validation = validate(newContent);
  if (!validation.ok) return refusedReceipt(doc, content, beforeHash, "evidence_addRow", "evidence-table@1");
  atomicWrite(doc, newContent);
  const afterHash = sha256(readFileSync(doc, "utf8"));
  return makeReceipt(
    "unitDoc",
    "evidence_addRow",
    doc,
    "evidence-table@1",
    shaPrefix(beforeHash),
    shaPrefix(afterHash),
    true,
  );
}

/**
 * progress.logEntry(doc, { ts, what, ref, next })
 * Appends a progress entry.  Validates the exact format:
 *   YYYY-MM-DD HH:MM — <what was done> → <commit sha or evidence> — next: <what is next>
 *
 * doc is the absolute path to the SPEC.md.
 * ts is "YYYY-MM-DD HH:MM".
 * what is a description.
 * ref is a commit sha or evidence reference.
 * next is the next action.
 *
 * Returns a receipt.  Throws if the format doesn't match.
 */
export function progress_logEntry(doc: string, { ts, what, ref, next }: ProgressEntryInput): UnitDocReceipt {
  const content = readFileSync(doc, "utf8");
  const beforeHash = sha256(content);

  const entry = `${ts} — ${what} → ${ref} — next: ${next}`;
  if (!PROGRESS_ENTRY_REGEX.test(entry)) {
    throw new Error(`Progress entry does not match required format: ${entry}`);
  }

  const progressLogIdx = content.indexOf("## Progress log");
  if (progressLogIdx === -1) {
    throw new Error("Progress log section not found");
  }

  const insertPoint = content.indexOf("\n## Next", progressLogIdx);
  const newContent = content.slice(0, insertPoint) + "\n" + entry + content.slice(insertPoint);
  const validation = validate(newContent);
  if (!validation.ok) return refusedReceipt(doc, content, beforeHash, "progress_logEntry", "progress-log@1");
  atomicWrite(doc, newContent);
  const afterHash = sha256(readFileSync(doc, "utf8"));
  return makeReceipt(
    "unitDoc",
    "progress_logEntry",
    doc,
    "progress-log@1",
    shaPrefix(beforeHash),
    shaPrefix(afterHash),
    true,
  );
}

/**
 * The section a digest defaults to when none is named: the one `ac-hash`
 * freezes (owner: `skills/unit-lane/references/DESIGN.md`, digest step).
 */
export const DEFAULT_HASH_SECTION = "Acceptance criteria";

/** The answer the `section-hash` op prints: the section name and its digest. */
export interface SectionHashReceipt {
  service: string;
  op: string;
  path: string;
  section: string;
  digest: string;
  bytes: number;
}

/**
 * sectionHash(doc, name?) — the `ac-hash` digest of one level-2 section of a
 * unit doc, computed with `sectionText`'s semantics (the heading excluded, the
 * next `## ` heading excluded). This is the one owner of the digest the retired
 * inline `bun -e` recipe computed by importing monorepo source (fix 1023, S2).
 * The acceptance section's window is boundary-defined (`acceptanceWindowText`):
 * a sibling ledger sub-section (`### Obligations` / `### Planning evidence`)
 * inserted beside the criteria leaves the hashed bytes unchanged (issue #1161
 * S4b).
 *
 * @param {string} doc — the absolute path to the unit doc (`SPEC.md`).
 * @param {string} [name] — the section name; defaults to `Acceptance criteria`.
 * @returns {{ service, op, path, section, digest, bytes }} the receipt.
 * @throws {Error} when the document carries no such section.
 */
export function sectionHash(doc: string, name: string = DEFAULT_HASH_SECTION): SectionHashReceipt {
  const content = readFileSync(doc, "utf8");
  const body = name === DEFAULT_HASH_SECTION ? acceptanceWindowText(content, name) : sectionText(content, name);
  if (body === null) {
    throw new Error(`section "${name}" not found in ${doc}`);
  }
  const digest = createHash("sha256").update(body).digest("hex");
  return { service: "unitDoc", op: "sectionHash", path: doc, section: name, digest, bytes: body.length };
}

/**
 * validate(text) — check the unit doc content for schema compliance.
 *
 * Returns { ok, violations[] } where violations are strings describing
 * missing/duplicated/misordered sections.
 */
export function validate(text: string): UnitDocValidation {
  const violations: string[] = [];

  // Extract all ## headings in order
  const foundHeadings: string[] = [];
  const lines = text.split("\n");
  for (const line of lines) {
    const m = line.match(/^## (.+)$/);
    if (m) foundHeadings.push(m[1]);
  }

  // Which accepted shape the document asserts (#308). A document satisfying
  // neither is reported against the legacy list, which is the shape every unit
  // predating the re-cut carries.
  const shape = resolveUnitDocShape(foundHeadings);
  const required = unitDocSectionsFor(shape);

  // Check for missing sections
  for (const section of required) {
    if (!foundHeadings.includes(section)) {
      violations.push(`Missing section: ${section}`);
    }
  }

  // Check for duplicated sections
  const seen = new Set<string>();
  for (const h of foundHeadings) {
    if (seen.has(h)) {
      violations.push(`Duplicate section: ${h}`);
    }
    seen.add(h);
  }

  // Check for misordered sections (only the ones that exist)
  let expectedIdx = 0;
  for (const found of foundHeadings) {
    if (found === required[expectedIdx]) {
      expectedIdx++;
    } else if (required.includes(found)) {
      violations.push(`Misordered section: ${found} (expected after ${required[expectedIdx - 1]} or before ${required[expectedIdx]})`);
    }
  }

  // A half-migrated document carries a section from the other shape: its
  // Evidence rows and its Log would both claim to be the receipt, so it is
  // refused rather than read two ways (the #308 §Scope 4 migration rule).
  //
  // The exception is a section two accepted carriers share — `## Acceptance
  // criteria` is required by `legacy` and by `settled`, and the fix templates
  // keep it beside `Specs` because feature 61 made it the canonical acceptance
  // source. A shared section is evidence of no migration, so it is tolerated;
  // a section only one other carrier requires is the half-migration signal.
  if (shape !== null) {
    const carrierCount = (section: string): number =>
      Object.values(UNIT_DOC_SECTION_SHAPES).filter((sections) => (sections as readonly string[]).includes(section)).length;
    const foreign = Object.entries(UNIT_DOC_SECTION_SHAPES)
      .filter(([name]) => name !== shape)
      .flatMap(([, sections]) => sections as readonly string[])
      .filter((section) => !required.includes(section) && foundHeadings.includes(section) && carrierCount(section) < 2);
    for (const section of new Set(foreign)) {
      violations.push(`Half-migrated section: ${section} belongs to the other accepted shape`);
    }
  }

  const ok = violations.length === 0;
  return { ok, violations };
}