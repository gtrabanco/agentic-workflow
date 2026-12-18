/**
 * Provenance — the document provenance stamp (`doc-provenance@1`) in the crate.
 *
 * The contract and every vocabulary it names are the schema package's published
 * consts (`packages/agentic-workflow-schema/src/doc-provenance.ts`); this module
 * imports them and re-exports them under the names its consumers already use, so
 * a stamp this crate writes and a stamp that package validates cannot disagree
 * (owner: `vocabulary-residency@1` in docs/architecture/ARCHITECTURAL_INVARIANTS.md).
 *
 * What the stamp is for (issue #462): a machine-read document declares which
 * grammar and carrier layout it speaks and which tool/schema wrote it, so a
 * reader dispatches the right parser instead of guessing the generation from
 * artifact presence. Three axes, never merged — `grammars` (content),
 * `format` (carrier layout generation), `written_by`/`schema` (forensic).
 *
 * Write points: creation (`UnitDoc.createSpecByReference`) and a re-cut
 * (`stampFile`, the `unit-doc <slug> provenance` CLI op) — never per edit, so
 * the stamp never becomes a second thing to keep in sync. A re-stamp is
 * byte-identical, which is also what proves the stamp is a generation and not a
 * revision counter.
 *
 * An absent stamp is a declared degradation, never an error: the format is
 * derived from the carrier headings the document actually carries
 * (`resolveUnitDocShape`, the pre-existing heuristic) and closed units are never
 * backstamped.
 */

import { createHash } from "node:crypto";
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  CURRENT_READER,
  DOC_FORMAT_GRAMMARS,
  DOC_FORMAT_SHAPES,
  DOC_SHAPE_FORMAT_ALIASES,
  DOC_GRAMMAR_FAMILIES,
  DOC_GRAMMAR_VERSIONS,
  DOC_PROVENANCE_CONTRACT_ID,
  DOC_PROVENANCE_FIELDS,
  DOC_PROVENANCE_FORMATS,
  DOC_PROVENANCE_READER_REASONS,
  DOC_PROVENANCE_READER_VERDICTS,
  DOC_PROVENANCE_REQUIRED_FIELDS,
  DOC_PROVENANCE_SCHEMA_PACKAGE,
  DOC_PROVENANCE_TOOLS,
} from "@gtrabanco/agentic-workflow-schema";

import { resolveUnitDocShape } from "./schema.ts";
import { readShippedResource } from "../shipped-resource.mjs";

export {
  CURRENT_READER,
  DOC_FORMAT_GRAMMARS,
  DOC_FORMAT_SHAPES,
  DOC_SHAPE_FORMAT_ALIASES,
  DOC_GRAMMAR_FAMILIES,
  DOC_GRAMMAR_VERSIONS,
  DOC_PROVENANCE_CONTRACT_ID,
  DOC_PROVENANCE_FIELDS,
  DOC_PROVENANCE_FORMATS,
  DOC_PROVENANCE_READER_REASONS,
  DOC_PROVENANCE_READER_VERDICTS,
  DOC_PROVENANCE_REQUIRED_FIELDS,
  DOC_PROVENANCE_SCHEMA_PACKAGE,
  DOC_PROVENANCE_TOOLS,
};

const SEMVER = /^\d+\.\d+\.\d+$/u;
const FORMAT_TOKEN = /^([a-z][a-z0-9-]*)@(\d+)$/u;
const FIELD_LINE = /^([a-z_]+):[ \t]*(.*)$/u;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** One structural error of a stamp, before it is flattened to a code string. */
export interface ProvenanceError {
  code: string;
  detail: string;
}

/** The parsed stamp value (validated or not). */
export interface ProvenanceStamp {
  contract?: string;
  written_by?: string;
  schema?: string;
  format?: string;
  grammars?: Record<string, number>;
  created_by?: unknown;
  [key: string]: unknown;
}

/** The result of `validateProvenance`. */
export interface ProvenanceValidation {
  valid: boolean;
  errors: ProvenanceError[];
}

/** The result of `parseProvenance`. */
export interface ParsedProvenance {
  value: ProvenanceStamp | null;
  errors: string[];
}

/** The result of `readProvenance`. */
export interface ProvenanceRead {
  verdict: string;
  reason: string;
  stamp: ProvenanceStamp | null;
  note?: string;
  derived_format?: string | null;
}

/** The versions the writer stamps, beside the tool name. */
export interface ToolVersions {
  tool: string;
  tool_version: string;
  schema: string;
  schema_version: string;
}

/** `family@generation` → its family, or null when the token is not that shape. */
export function formatFamilyOf(token: string): string | null {
  return FORMAT_TOKEN.exec(token)?.[1] ?? null;
}

/** `family@generation` → its generation, or null when the token is not that shape. */
export function formatGenerationOf(token: string): number | null {
  const match = FORMAT_TOKEN.exec(token);
  return match === null ? null : Number(match[2]);
}

/** The carrier format a document's headings satisfy, or null (the derivation
 *  source an absent stamp falls back to). */
export function deriveFormat(headings: readonly string[]): string | null {
  const shape = resolveUnitDocShape(headings);
  if (shape === null) return null;
  for (const [format, named] of Object.entries(DOC_FORMAT_SHAPES)) {
    if (named === shape) return format;
  }
  return DOC_SHAPE_FORMAT_ALIASES[shape] ?? null;
}

/** The `## ` headings of a markdown document. */
export function headingsOf(text: string): string[] {
  return (text.match(/^## (.+)$/gmu) ?? []).map((line) => line.replace(/^## /u, "").trim());
}

/**
 * The versions the writer stamps: its own manifest version, and the schema
 * package's version under its published name.
 *
 * One train version (D-40-14) is what makes the pair deterministic: the crate
 * depends on the schema package, so the two names share one manifest version and
 * the root parity suite refuses a split train rather than letting the stamp lie.
 */
export function toolVersions(): ToolVersions {
  const manifest = JSON.parse(readShippedResource("../../package.json", { moduleUrl: import.meta.url })) as { version: string };
  return {
    tool: "agentic-workflow",
    tool_version: manifest.version,
    schema: DOC_PROVENANCE_SCHEMA_PACKAGE,
    schema_version: manifest.version,
  };
}

/** `<name>@<semver>` split at the last `@` (the scope contains none). */
function splitAtVersion(value: string): { name: string; version: string } | null {
  const at = value.lastIndexOf("@");
  if (at <= 0) return null;
  const version = value.slice(at + 1);
  return SEMVER.test(version) ? { name: value.slice(0, at), version } : null;
}

/**
 * The stamp's structural rules — everything needed to read a document at all,
 * independent of which generations the asking reader publishes.
 */
function structureErrors(value: unknown): ProvenanceError[] {
  const errors: ProvenanceError[] = [];
  const fail = (code: string, detail: string) => {
    errors.push({ code, detail });
  };
  if (!isRecord(value)) return [{ code: "not-an-object", detail: "the stamp is not an object" }];

  for (const key of Object.keys(value)) {
    if (key !== "contract" && !(DOC_PROVENANCE_FIELDS as readonly string[]).includes(key)) fail("unknown-field", `unknown field ${key}`);
  }
  if (value.contract !== DOC_PROVENANCE_CONTRACT_ID) fail("wrong-contract", `contract must be ${DOC_PROVENANCE_CONTRACT_ID}`);
  for (const field of DOC_PROVENANCE_REQUIRED_FIELDS) {
    if (value[field] === undefined || value[field] === null) fail("missing-field", `${field} is required`);
  }

  if (value.written_by !== undefined && value.written_by !== null) {
    const split = typeof value.written_by === "string" ? splitAtVersion(value.written_by) : null;
    if (split === null) fail("malformed-version", "written_by must be <tool>@<semver>");
    else if (!(DOC_PROVENANCE_TOOLS as readonly string[]).includes(split.name)) fail("unknown-tool", `unknown writer tool ${split.name}`);
  }

  if (value.schema !== undefined && value.schema !== null) {
    const split = typeof value.schema === "string" ? splitAtVersion(value.schema) : null;
    if (split === null) fail("malformed-version", "schema must be <package>@<semver>");
    else if (split.name !== DOC_PROVENANCE_SCHEMA_PACKAGE) {
      fail("wrong-schema-package", `schema must name ${DOC_PROVENANCE_SCHEMA_PACKAGE}`);
    }
  }

  if (value.created_by !== undefined && createdByError(value.created_by) !== null) {
    fail("malformed-created-by", createdByError(value.created_by) as string);
  }

  if (value.grammars !== undefined && value.grammars !== null) {
    if (!isRecord(value.grammars)) {
      fail("malformed-grammars", "grammars must be an object");
    } else {
      const keys = Object.keys(value.grammars);
      if (keys.length === 0) fail("empty-grammars", "grammars must declare at least one family");
      for (const family of keys) {
        const generation = value.grammars[family];
        if (!/^[a-z][a-z0-9-]*$/u.test(family)) {
          fail("malformed-grammars", `${JSON.stringify(family)} is not a grammar family name`);
          continue;
        }
        if (typeof generation !== "number" || !Number.isInteger(generation) || generation < 1) {
          fail("malformed-generation", `${family} must carry an integer generation >= 1`);
        }
      }
    }
  }
  return errors;
}

/**
 * Validate one parsed stamp against a published contract.
 *
 * Structural validity plus "does it speak a generation the contract publishes".
 * Carrier parity (`DOC_FORMAT_GRAMMARS`) belongs to the verifier, not here.
 */
export function validateProvenance(value: unknown, contract: { formats?: readonly string[]; grammars?: Readonly<Record<string, number>> } = {}): ProvenanceValidation {
  const formats = contract.formats ?? DOC_PROVENANCE_FORMATS;
  const grammars = contract.grammars ?? DOC_GRAMMAR_VERSIONS;
  const errors = structureErrors(value);
  if (!isRecord(value)) return { valid: false, errors };

  if (value.format !== undefined && value.format !== null) {
    if (typeof value.format !== "string" || !formats.includes(value.format)) {
      errors.push({ code: "unpublished-format", detail: `format ${JSON.stringify(value.format)} is not published` });
    }
  }
  if (isRecord(value.grammars)) {
    for (const [family, generation] of Object.entries(value.grammars)) {
      if (typeof generation !== "number" || !Number.isInteger(generation) || generation < 1) continue;
      if (!/^[a-z][a-z0-9-]*$/u.test(family)) continue;
      if (!(family in grammars)) {
        errors.push({ code: "unpublished-grammar-family", detail: `unknown grammar family ${family}` });
        continue;
      }
      if (generation > (grammars as Readonly<Record<string, number>>)[family]) {
        errors.push({
          code: "unpublished-grammar-generation",
          detail: `${family} generation ${generation} is not published (max ${(grammars as Readonly<Record<string, number>>)[family]})`,
        });
      }
    }
  }
  return { valid: errors.length === 0, errors };
}

/** The non-empty-string check a `created_by` value runs (values are data,
 *  never prose — an empty string carries no provenance). */
const isDataString = (value: unknown): value is string => typeof value === "string" && value.length > 0;

/** The `created_by` shape's structural verdict: null when well-formed, the
 *  refusal detail otherwise (issue #747). Written once — the schema package
 *  publishes the shape; this mirror keeps the same verdict, so a stamp this
 *  crate refuses and the package refuses are the same stamp. Exported for the
 *  runtime consumers that read the value without writing a stamp (issue #747
 *  P4: the headless pass-through validates with this one verdict). */
export function createdByError(value: unknown): string | null {
  if (!isRecord(value)) return "created_by must be an object";
  const known = ["tool", "model", "reasoning_effort"];
  for (const key of Object.keys(value)) {
    if (!known.includes(key)) return `${JSON.stringify(key)} is not part of the created_by shape`;
  }
  if (!isDataString(value.tool)) return "tool must be a non-empty string";
  if (value.model !== undefined) {
    if (!isRecord(value.model)) return "model must be an object";
    for (const key of Object.keys(value.model)) {
      if (key !== "name" && key !== "version") return `model.${key} is not part of the created_by shape`;
    }
    if (!isDataString(value.model.name)) return "model.name must be a non-empty string";
    if (!isDataString(value.model.version)) return "model.version must be a non-empty string";
  }
  if (value.reasoning_effort !== undefined && !isDataString(value.reasoning_effort)) {
    return "reasoning_effort must be a non-empty string";
  }
  return null;
}

/** The `created_by` value's canonical JSON text — one fixed key order, so two
 *  writers of the same provenance produce the same bytes. Exported beside
 *  `createdByError` for the same headless consumers (issue #747 P4). */
export function serializeCreatedBy(value: { tool: string; model?: { name: string; version: string }; reasoning_effort?: string }): string {
  const out: { tool: string; model?: { name: string; version: string }; reasoning_effort?: string } = { tool: value.tool };
  if (value.model !== undefined && value.model !== null) {
    out.model = { name: value.model.name, version: value.model.version };
  }
  if (value.reasoning_effort !== undefined && value.reasoning_effort !== null) {
    out.reasoning_effort = value.reasoning_effort;
  }
  return JSON.stringify(out);
}

/** A stamp's canonical fenced block (grammar keys sorted). The optional
 *  `created_by` line is written last, only when carried — a stamp without it
 *  serializes byte-identically to its pre-#747 form. */
export function serializeProvenance(stamp: ProvenanceStamp): string {
  const grammars = Object.keys(stamp.grammars ?? {})
    .sort()
    .reduce<Record<string, number>>((out, key) => {
      out[key] = (stamp.grammars as Record<string, number>)[key];
      return out;
    }, {});
  const lines = [
    DOC_PROVENANCE_CONTRACT_ID,
    `written_by: ${stamp.written_by}`,
    `schema: ${stamp.schema}`,
    `format: ${stamp.format}`,
    `grammars: ${JSON.stringify(grammars)}`,
  ];
  if (stamp.created_by !== undefined && stamp.created_by !== null) {
    lines.push(`created_by: ${serializeCreatedBy(stamp.created_by as Parameters<typeof serializeCreatedBy>[0])}`);
  }
  return lines.join("\n");
}

/** The document's stamp block's offsets, or null when it carries none. */
function locateStamp(text: string): { head: string; tail: string; start: number; end: number } | null {
  let fence: string | null = null;
  let openAt = -1;
  let bodyStart = -1;
  let offset = 0;
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    const run = /^(`{3,}|~{3,})/u.exec(trimmed);
    if (fence === null) {
      if (run) {
        fence = run[1][0];
        openAt = offset;
        bodyStart = offset + line.length + 1;
      }
    } else if (run && trimmed[0] === fence && trimmed.replace(/[`~]/gu, "") === "") {
      const body = text.slice(bodyStart, offset);
      if (body.split("\n")[0]?.trim() === DOC_PROVENANCE_CONTRACT_ID) {
        return { head: text.slice(0, openAt), tail: text.slice(offset + line.length), start: bodyStart, end: offset };
      }
      fence = null;
      openAt = -1;
      bodyStart = -1;
    }
    offset += line.length + 1;
  }
  return null;
}

/** The document's stamp block body, or null. */
function stampBody(text: string): string | null {
  const at = locateStamp(text);
  if (at === null) return null;
  return text.slice(at.start, at.end).replace(/\n$/u, "");
}

/**
 * Parse the document's stamp block.
 *
 * Errors are strings (`<code>: <detail>`) — a parse failure is reported to a
 * human first; `validateProvenance` carries the structured form for a machine.
 * An absent block is `{ value: null, errors: [] }`: absence is a degradation.
 */
export function parseProvenance(text: string): ParsedProvenance {
  const body = stampBody(text);
  if (body === null) return { value: null, errors: [] };

  const errors: string[] = [];
  const fields: Record<string, string> = {};
  for (const line of body.split("\n").slice(1)) {
    if (line.trim() === "") continue;
    const match = FIELD_LINE.exec(line.trim());
    if (match === null) {
      errors.push(`malformed-field: ${line.trim()}`);
      continue;
    }
    const [, key, value] = match;
    if (!(DOC_PROVENANCE_FIELDS as readonly string[]).includes(key)) {
      errors.push(`unknown-field: ${key}`);
      continue;
    }
    if (key in fields) {
      errors.push(`duplicate-field: ${key}`);
      continue;
    }
    fields[key] = value;
  }
  for (const field of DOC_PROVENANCE_REQUIRED_FIELDS) {
    if (!(field in fields)) errors.push(`missing-field: ${field}`);
  }
  if (errors.length > 0) return { value: null, errors };

  let grammars: Record<string, number>;
  try {
    grammars = JSON.parse(fields.grammars);
  } catch {
    return { value: null, errors: [`malformed-grammars: ${fields.grammars}`] };
  }
  if (formatFamilyOf(fields.format) === null || formatGenerationOf(fields.format) === null) {
    return { value: null, errors: [`unpublished-format: ${fields.format} is not a <family>@<generation> token`] };
  }
  let created_by: unknown;
  if (fields.created_by !== undefined) {
    try {
      created_by = JSON.parse(fields.created_by);
    } catch {
      return { value: null, errors: [`malformed-created-by: ${fields.created_by}`] };
    }
  }
  const candidate: ProvenanceStamp = {
    contract: DOC_PROVENANCE_CONTRACT_ID,
    written_by: fields.written_by,
    schema: fields.schema,
    format: fields.format,
    grammars,
    ...(fields.created_by === undefined ? {} : { created_by }),
  };
  const structure = structureErrors(candidate);
  if (structure.length > 0) return { value: null, errors: structure.map((e) => `${e.code}: ${e.detail}`) };
  return { value: candidate, errors: [] };
}

/**
 * Read one document's stamp as *this* reader (mirror of `readDocProvenance`).
 *
 * Precedence: a malformed stamp refuses, an absent one degrades with the
 * carrier-derived format, then the `format` axis (newer refuses, older degrades
 * inside the window and refuses outside it with the migration note, an unknown
 * family refuses), then the `grammars` axis (newer refuses, older degrades,
 * unknown refuses). A refusal always carries its reason.
 */
export function readProvenance(
  text: string,
  reader: { format: string; grammars: Readonly<Record<string, number>>; readable_from?: number } = CURRENT_READER,
): ProvenanceRead {
  const { value, errors } = parseProvenance(text);
  if (errors.length > 0) return { verdict: "refuse", reason: "stamp-invalid", stamp: null, note: errors.join("; ") };
  if (value === null) {
    return { verdict: "degrade", reason: "absent-stamp", stamp: null, derived_format: deriveFormat(headingsOf(text)) };
  }

  const documentFamily = formatFamilyOf(value.format as string);
  const documentGeneration = formatGenerationOf(value.format as string) ?? 0;
  if (documentFamily === null || documentFamily !== formatFamilyOf(reader.format)) {
    return { verdict: "refuse", reason: "format-unknown-to-reader", stamp: value };
  }
  const readerGeneration = formatGenerationOf(reader.format) ?? 0;
  if (documentGeneration > readerGeneration) {
    return { verdict: "refuse", reason: "format-newer-than-reader", stamp: value };
  }
  let verdict = "current";
  let reason = "stamp-current";
  if (documentGeneration < readerGeneration) {
    const floor = reader.readable_from ?? 0;
    if (documentGeneration <= floor) {
      return {
        verdict: "refuse",
        reason: "format-too-old",
        stamp: value,
        note: `written under ${value.format} — see MIGRATION.md`,
      };
    }
    verdict = "degrade";
    reason = "format-older-compatible";
  }
  for (const [family, generation] of Object.entries(value.grammars ?? {})) {
    const published = reader.grammars[family];
    if (published === undefined) return { verdict: "refuse", reason: "grammar-unknown-to-reader", stamp: value };
    if (generation > published) return { verdict: "refuse", reason: "grammar-newer-than-reader", stamp: value };
    if (generation < published && verdict === "current") {
      verdict = "degrade";
      reason = "grammar-older-compatible";
    }
  }
  return { verdict, reason, stamp: value };
}

/** The stamp a writer emits for a document whose headings satisfy `format`. */
export function stampFor(text: string, versions: ToolVersions = toolVersions()): ProvenanceStamp | null {
  const format = deriveFormat(headingsOf(text));
  if (format === null) return null;
  const grammars: Record<string, number> = {};
  for (const family of (DOC_FORMAT_GRAMMARS as Record<string, readonly string[]>)[format]) {
    grammars[family] = (DOC_GRAMMAR_VERSIONS as Record<string, number>)[family];
  }
  return {
    contract: DOC_PROVENANCE_CONTRACT_ID,
    written_by: `${versions.tool}@${versions.tool_version}`,
    schema: `${versions.schema}@${versions.schema_version}`,
    format,
    grammars,
  };
}

/**
 * Write the stamp into a document: replace an existing block in place, or insert
 * one into the preamble (before the first section) at creation.
 *
 * Throws when the carrier satisfies neither accepted shape — a document with no
 * derivable format has nothing to declare, and inventing one is the guess this
 * contract removes.
 */
export function stampDocument(text: string, versions: ToolVersions = toolVersions()): string {
  const stamp = stampFor(text, versions);
  if (stamp === null) {
    throw new Error(
      "the document's headings satisfy neither accepted unit-doc carrier, so no format can be declared (carrier derivation returned none)",
    );
  }
  // A carried `created_by` (#747) survives the refresh: the write point is
  // creation and a re-cut, and a re-cut of a stamped document replaces the
  // block but never silently drops the thinking provenance written at draft.
  const carried = parseProvenance(text).value?.created_by;
  if (carried !== undefined && carried !== null) stamp.created_by = carried;
  const block = "```text\n" + serializeProvenance(stamp) + "\n```";
  const at = locateStamp(text);
  if (at !== null) {
    return at.head + block + at.tail;
  }
  const firstSection = text.search(/^## /mu);
  if (firstSection === -1) throw new Error("the document has no `## ` section, so the stamp has no preamble to live in");
  return `${text.slice(0, firstSection).trimEnd()}\n\n${block}\n\n${text.slice(firstSection)}`;
}

/**
 * Stamp one unit document on disk atomically and return its receipt.
 *
 * The write point S4 names: run it at creation and at a re-cut, never per edit.
 * A second run is byte-identical, so it is safe to re-run.
 */
export function stampFile(docPath: string, versions: ToolVersions = toolVersions()) {
  const before = readFileSync(docPath, "utf8");
  const after = stampDocument(before, versions);
  if (after !== before) {
    const temporary = join(dirname(docPath), `.${docPath.split("/").pop()}.provenance.tmp`);
    writeFileSync(temporary, after);
    renameSync(temporary, docPath);
  }
  return {
    service: "UNIT_DOC",
    op: "provenance",
    path: docPath,
    schema: "doc-provenance@1",
    before: hash(before),
    after: hash(after),
    ok: parseProvenance(after).value !== null,
  };
}

/** The receipt's short content digest (the crate's receipts report 8 hex). */
function hash(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex").slice(0, 8);
}
