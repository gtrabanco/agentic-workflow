/**
 * driver.ts — the shared writer-driver contract (issue #498,
 * `writer-driver-contract@1` in this package's README).
 *
 * A shared document is one several concurrent sessions and PRs write and
 * overwrite (`docs/ROADMAP.md`, the budgets manifest, …). The driver owns the
 * write path so a write is a **key-based splice** — the caller declares the
 * byte ranges it changes, every other byte is carried through untouched —
 * with optional **CAS**: a write that carries the revision it read refuses
 * with a named `stale-read` rejection when the file moved since the read,
 * instead of last-write-wins (unit-32 finding F19, `docs/LOGS.md:2306`).
 *
 * Contract shape (mirrors `journal-driver-contract@1`):
 *
 *   - `readShared(path)`          — answers `{ ok, op, path, revision, bytes }`;
 *                                   `revision` is the full SHA-256 the caller
 *                                   passes back as `expected` to close the CAS
 *                                   loop.
 *   - `writeShared({ path, expected, apply })` — `apply(content)` returns
 *                                   `{ ok, edits: [{ start, end, replacement }] }`
 *                                   declaring the ranges it changes (never the
 *                                   whole content — that is what makes a
 *                                   foreign-byte rewrite unrepresentable), or
 *                                   its own `{ ok: false, reason, detail }`.
 *
 * Every answer is `{ ok: true, … }` or `{ ok: false, reason, … }` — a refusal
 * is a value, never a thrown error the caller has to catch (predictable
 * failure). Refusals happen BEFORE the first byte moves; a refused write
 * leaves the document byte-identical and no staging file behind. The write
 * itself is atomic (staging file + rename in the document's own directory).
 *
 * The closed refusal vocabulary is `WRITER_REFUSAL_REASONS`; `WriterError`
 * is the typed error for callers that prefer throw semantics. `nodeWriter`
 * is the reference instance the shared conformance suite passes
 * (`runWriterConformance`, `src/writer/conformance.ts`).
 *
 * Pure Node: no git, no network, no child processes.
 */

import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { createHash, randomBytes } from "node:crypto";

import { WRITER_REFUSAL_REASONS } from "@gtrabanco/agentic-workflow-schema";

/** The closed refusal vocabulary — the schema package's published const (owner:
 *  `vocabulary-residency@1`). Adding a reason is a contract change there. */
export { WRITER_REFUSAL_REASONS };

/** One splice edit: the byte range and its replacement. */
export interface SpliceEdit {
  start: number;
  end: number;
  replacement: string;
}

/** A refused writer operation value: `{ ok: false, reason, ... }`. */
export interface WriterRefusal {
  ok: false;
  reason: string;
  op?: string;
  path?: string;
  expected?: string;
  actual?: string;
  detail?: string;
  [key: string]: unknown;
}

/** The applier's own refusal — `{ ok: false, reason, detail? }`, never a throw. */
export interface WriterRefusalValue {
  ok: false;
  reason: string;
  detail?: string;
  op?: string;
  path?: string;
}

/** The applier's declared splice: the edits to apply. */
export interface WriterEditPlan {
  ok: true;
  edits: SpliceEdit[];
  detail?: string;
}

/** The applier's answer: a declared splice or its own refusal. */
export type ApplierResult = WriterEditPlan | WriterRefusalValue;

/** The `apply(content)` seam the caller supplies to `writeShared`. */
export type SharedApplier = (content: string) => ApplierResult;

/** The input to `writeShared`: the document, optional CAS revision and applier. */
export interface WriteSharedInput {
  path: string;
  expected?: string;
  apply: SharedApplier;
}

/** The successful read receipt `readShared` answers. */
export interface ReadSharedOk {
  ok: true;
  op: "read";
  path: string;
  revision: string;
  bytes: string;
}

/** The successful write receipt `writeShared` answers. */
export interface WriteSharedOk {
  ok: true;
  op: "write";
  path: string;
  before: string;
  after: string;
  expected?: string;
  edits: number;
  changed: boolean;
}

/** Every read answer: the receipt or a refusal value. */
export type ReadSharedResult = ReadSharedOk | WriterRefusalValue;

/** Every write answer: the receipt or a refusal value. */
export type WriteSharedResult = WriteSharedOk | WriterRefusal;

/** The splice answer `applyEdits` answers. */
export type ApplyEditsResult = { ok: true; content: string } | WriterRefusalValue;

/** Details a `WriterError` carries. */
export type WriterErrorDetails = Record<string, unknown>;

/** A refused writer operation, named so a caller can tell a refusal from a bug. */
export class WriterError extends Error {
  reason: string;
  details: WriterErrorDetails;

  constructor(reason: string, details: WriterErrorDetails = {}) {
    super(details.detail ? `${reason} — ${String(details.detail)}` : reason);
    this.name = "WriterError";
    this.reason = reason;
    this.details = details;
  }
}

function sha256(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

/**
 * readShared(path) — the read half of the CAS loop. Answers
 * `{ ok, op, path, revision, bytes }` or a refusal value.
 */
export function readShared(path: string): ReadSharedResult {
  let bytes: string;
  try {
    bytes = readFileSync(path, "utf8");
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    const reason = err.code === "ENOENT" ? "missing-file" : "unreadable";
    return { ok: false, reason, op: "read", path, detail: err.message };
  }
  return { ok: true, op: "read", path, revision: sha256(bytes), bytes };
}

/**
 * Splice `edits` into `original` losslessly. Edits are sorted, checked for
 * overlap and bounds — a bad edit is a refusal (`{ ok: false, … }`), never a
 * silent corruption.
 */
export function applyEdits(original: string, edits: readonly SpliceEdit[]): ApplyEditsResult {
  const sorted = [...edits].sort((a, b) => a.start - b.start);
  let out = "";
  let cursor = 0;
  for (const edit of sorted) {
    if (!Number.isInteger(edit.start) || !Number.isInteger(edit.end) || edit.start < 0 || edit.end < edit.start || edit.end > original.length) {
      return { ok: false, reason: "invalid-document", detail: `edit out of bounds (${edit.start}..${edit.end} of ${original.length})` };
    }
    if (edit.start < cursor) {
      return { ok: false, reason: "invalid-document", detail: `overlapping edits at ${edit.start}` };
    }
    if (typeof edit.replacement !== "string") {
      return { ok: false, reason: "invalid-document", detail: "edit replacement is not a string" };
    }
    out += original.slice(cursor, edit.start) + edit.replacement;
    cursor = edit.end;
  }
  out += original.slice(cursor);
  return { ok: true, content: out };
}

/**
 * writeShared({ path, expected, apply }) — the write half. `expected`, when
 * given, is the `revision` the caller read earlier: any movement since refuses
 * with `stale-read` naming BOTH revisions. The applier declares its edits; the
 * driver splices them and writes atomically.
 */
export function writeShared({ path, expected, apply }: WriteSharedInput): WriteSharedResult {
  let bytes: string;
  try {
    bytes = readFileSync(path, "utf8");
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    const reason = err.code === "ENOENT" ? "missing-file" : "unreadable";
    return { ok: false, reason, op: "write", path, detail: err.message };
  }
  const revision = sha256(bytes);
  if (expected !== undefined && expected !== revision) {
    return { ok: false, reason: "stale-read", op: "write", path, expected, actual: revision };
  }

  const declared = apply(bytes);
  if (!declared || declared.ok !== true) {
    return {
      ok: false,
      reason: declared?.reason ?? "invalid-document",
      op: "write",
      path,
      ...(declared?.detail ? { detail: declared.detail } : {}),
    };
  }
  const splices = declared.edits ?? [];
  const spliced = applyEdits(bytes, splices);
  if (!spliced.ok) {
    return { ...spliced, op: "write", path };
  }

  if (spliced.content === bytes) {
    return { ok: true, op: "write", path, before: revision, after: revision, expected, edits: 0, changed: false };
  }
  const staging = join(dirname(path), `.${basename(path)}.agwo-write-${process.pid}-${randomBytes(4).toString("hex")}`);
  writeFileSync(staging, spliced.content, "utf8");
  renameSync(staging, path);
  return { ok: true, op: "write", path, before: revision, after: sha256(spliced.content), expected, edits: splices.length, changed: true };
}

/** The writer instance interface a driver answers. */
export interface WriterInstance {
  name: string;
  read: (path: string) => ReadSharedResult;
  write: (input: WriteSharedInput) => WriteSharedResult;
}

/** The reference driver instance over the module functions. */
export const nodeWriter: WriterInstance = Object.freeze({ name: "node", read: readShared, write: writeShared });
