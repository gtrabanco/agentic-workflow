/**
 * guide-bytes — the always-loaded guide byte-ceiling guard (feature 807, issue #807).
 *
 * A truncating host cuts the whole `AGENTS.md` chain (global + per-folder files
 * summed) at 32,768 bytes, silently. A guide over that ceiling loses its tail —
 * and this repository deliberately places its volatile machine region last for
 * the prompt cache, exactly the bytes a cut drops. This module owns the declared
 * ceiling, measures one or more guides against it, and reads a declared split
 * point when the guide cannot fit whole-file.
 *
 * Three rules the shape enforces rather than documents:
 *
 *   * **Fail closed.** A missing or unreadable guide is a refusal (exit 2), never
 *     an empty pass; a guide that cannot be measured has not been shown healthy.
 *   * **A declared split point is measured, never trusted.** A guide carrying
 *     `host-byte-split` is measured by the bytes ahead of the marker — the
 *     transfer-relevant prefix — and the total is still reported beside it. One
 *     occurrence only: a duplicated marker is refused.
 *   * **Read-only.** The guard reads bytes and prints a receipt; it writes no
 *     guide, no accumulator and no receipt file.
 *
 * Usage
 *   guide-bytes [--root <dir>] [--guide <path>]... [--json]
 *   (node fallback, same argv)
 *
 * stdout: the fixed `guide-bytes@1` block (or the JSON envelope with `--json`).
 * exit: 0 every measured guide is `ok` · 1 at least one `over` · 2 a refusal or
 * a usage error.
 *
 * Its sibling suite is `packages/agentic-workflow/test/guide-bytes.test.mjs`.
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";

/** The printed block's contract id. */
export const GUIDE_BYTES_CONTRACT = "guide-bytes@1";

/** The split-point marker token a guide may carry (`<!-- host-byte-split: … -->`). */
export const SPLIT_MARKER = "host-byte-split";

/** The declared comment form the marker must arrive in (`<!-- host-byte-split … -->`). */
const SPLIT_COMMENT_OPEN = Buffer.from(`<!-- ${SPLIT_MARKER}`, "utf8");
const SPLIT_COMMENT_CLOSE = Buffer.from("-->", "utf8");

export interface HostByteCeiling {
  host: string;
  version: string;
  measured: string;
  ceilingBytes: number;
  behavior: string;
  provenance: string;
}

/**
 * The measured host byte ceilings — the one machine home of the facts the
 * guide-level guard enforces. `docs/workflow/LOADING.md` records the same facts
 * with their provenance as `host-byte-ceilings@1`; the suite pins the doc and
 * this constant to one value.
 */
export const HOST_BYTE_CEILINGS: readonly HostByteCeiling[] = Object.freeze([
  Object.freeze({
    host: "codex",
    version: "0.167.0",
    measured: "2026-11-08",
    ceilingBytes: 32768,
    behavior: "silent truncation of the whole AGENTS.md chain (global + per-folder summed)",
    provenance: "devexpert.io context-engineering experiment (2026-11), measured line-by-line; upstream warning merged 2026-11-04 fixes the notice, not the cut; arXiv 2602.11988",
  }),
]);

/** The ceiling this guard enforces: the tightest measured host cut. */
export const DEFAULT_CEILING_BYTES = Math.min(...HOST_BYTE_CEILINGS.map((row) => row.ceilingBytes));

/** The closed refusal set. */
export const REFUSALS = Object.freeze([
  "GUIDE_MISSING",
  "GUIDE_UNREADABLE",
  "SPLIT_MARKER_DUPLICATE",
  "ROOT_MISSING",
]);

const USAGE = "usage: agentic-workflow guide-bytes [--root <dir>] [--guide <path>]... [--json]\n";

export interface ByteRefusal {
  reason: string;
  where: string;
}

export interface ByteRow {
  guide: string;
  bytes: number;
  totalBytes: number;
  scope: string;
  ceilingBytes: number;
  status: string;
}

export interface GuideBytesReport {
  contract: string;
  root: string;
  ceilingBytes: number;
  ceilings: HostByteCeiling[];
  rows: ByteRow[];
  verdict: string;
  refusal?: ByteRefusal;
}

/**
 * The complete declared split-marker comments' start offsets, oldest first.
 *
 * The marker is the declared HTML comment form (`<!-- host-byte-split … -->`),
 * never the bare token: a guide whose prose merely mentions the token has no
 * declared split point and is measured whole-file. An unterminated opener (`<!--
 * host-byte-split` with no `-->` after it) is prose too — the marker is the
 * comment, not the intent. One occurrence only: a second comment-form marker is
 * refused upstream as `SPLIT_MARKER_DUPLICATE`.
 */
function splitMarkerOffsets(buffer: Buffer): number[] {
  const offsets: number[] = [];
  let index = buffer.indexOf(SPLIT_COMMENT_OPEN);
  while (index !== -1) {
    const close = buffer.indexOf(SPLIT_COMMENT_CLOSE, index + SPLIT_COMMENT_OPEN.length);
    if (close !== -1) {
      offsets.push(index);
      index = buffer.indexOf(SPLIT_COMMENT_OPEN, close + SPLIT_COMMENT_CLOSE.length);
    } else {
      index = buffer.indexOf(SPLIT_COMMENT_OPEN, index + SPLIT_COMMENT_OPEN.length);
    }
  }
  return offsets;
}

/** Measure one guide relative to `root`. */
export function measureOne(root: string, guideRel: string): { ok: true; row: ByteRow } | { ok: false; refusal: ByteRefusal } {
  const absoluteRoot = path.resolve(root);
  const file = path.resolve(absoluteRoot, guideRel);
  const where = `${guideRel} (${file})`;
  let buffer: Buffer;
  try {
    buffer = fs.readFileSync(file);
  } catch (error) {
    const reason = error && (error as NodeJS.ErrnoException).code === "ENOENT" ? "GUIDE_MISSING" : "GUIDE_UNREADABLE";
    return { ok: false, refusal: { reason, where } };
  }
  const markerOffsets = splitMarkerOffsets(buffer);
  if (markerOffsets.length > 1) {
    return { ok: false, refusal: { reason: "SPLIT_MARKER_DUPLICATE", where } };
  }
  const isSplit = markerOffsets.length === 1;
  const bytes = isSplit ? markerOffsets[0] : buffer.length;
  const totalBytes = buffer.length;
  const status = bytes <= DEFAULT_CEILING_BYTES ? "ok" : "over";
  return {
    ok: true,
    row: {
      guide: guideRel,
      bytes,
      totalBytes,
      scope: isSplit ? "split-prefix" : "whole-file",
      ceilingBytes: DEFAULT_CEILING_BYTES,
      status,
    },
  };
}

/** Measure the requested guides under `root` and return the whole report. */
export function measureGuides(root: string, guides: string[] = ["AGENTS.md"]): GuideBytesReport {
  const absoluteRoot = path.resolve(root);
  let stat: fs.Stats | null = null;
  try {
    stat = fs.statSync(absoluteRoot);
  } catch {
    stat = null;
  }
  const base = {
    contract: GUIDE_BYTES_CONTRACT,
    root: absoluteRoot,
    ceilingBytes: DEFAULT_CEILING_BYTES,
    ceilings: HOST_BYTE_CEILINGS.map(({ host, version, measured, ceilingBytes, behavior, provenance }) => ({
      host, version, measured, ceilingBytes, behavior, provenance,
    })),
    rows: [] as ByteRow[],
    verdict: "REFUSED",
  };
  if (stat === null || !stat.isDirectory()) {
    return { ...base, refusal: { reason: "ROOT_MISSING", where: absoluteRoot } };
  }
  const rows: ByteRow[] = [];
  for (const guide of guides) {
    const measured = measureOne(absoluteRoot, guide);
    if (!measured.ok) return { ...base, rows, refusal: measured.refusal };
    rows.push(measured.row);
  }
  return { ...base, rows, verdict: rows.every((row) => row.status === "ok") ? "ok" : "over" };
}

/** Measure one guide (convenience over `measureGuides`; same report shape). */
export function measureGuide(root: string, guide: string = "AGENTS.md"): GuideBytesReport {
  return measureGuides(root, [guide]);
}

/** Render the fixed human block. */
export function render(report: GuideBytesReport): string {
  const ceiling = HOST_BYTE_CEILINGS[0];
  const lines = [
    report.contract,
    `root | ${report.root}`,
    `ceiling | ${report.ceilingBytes} bytes · ${ceiling.host} ${ceiling.version} · measured ${ceiling.measured}`,
  ];
  for (const row of report.rows) {
    lines.push(
      `row | ${row.guide} | ${row.bytes} bytes | ${row.scope} | ${row.status} | total ${row.totalBytes} | ceiling ${row.ceilingBytes}`,
    );
  }
  const ok = report.rows.filter((row) => row.status === "ok").length;
  const over = report.rows.filter((row) => row.status === "over").length;
  lines.push(`tally | rows ${report.rows.length} | ok ${ok} | over ${over}`);
  lines.push(`verdict: ${report.verdict}`);
  return `${lines.join("\n")}\n`;
}

/** Render the refusal block. */
export function renderRefusal(refusal: ByteRefusal): string {
  return [
    `GUIDE-BYTES REFUSAL — ${refusal.reason}`,
    `Where: ${refusal.where}`,
  ].join("\n") + "\n";
}

function usageError(message: string): number {
  process.stderr.write(`guide-bytes: ${message}\n${USAGE}`);
  return 2;
}

/**
 * CLI entry: the arguments after `agentic-workflow guide-bytes`.
 * Returns the exit code (0 ok, 1 over, 2 refusal/usage) for the bin to set.
 */
export function main(argv: string[] = process.argv.slice(2)): number {
  let root = process.cwd();
  const guides: string[] = [];
  let json = false;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--json") {
      json = true;
      continue;
    }
    if (arg === "--root" || arg === "--guide") {
      const value = argv[index + 1];
      if (value === undefined || value.startsWith("--")) return usageError(`${arg} needs a value`);
      index += 1;
      if (arg === "--root") root = value;
      else guides.push(value);
      continue;
    }
    if (arg === "--help" || arg === "-h") {
      process.stdout.write(`${USAGE}\n`);
      return 0;
    }
    return usageError(`unknown argument ${arg}`);
  }
  const report = measureGuides(root, guides.length > 0 ? guides : ["AGENTS.md"]);
  if (report.refusal) {
    process.stdout.write(json ? `${JSON.stringify(report, null, 2)}\n` : renderRefusal(report.refusal));
    return 2;
  }
  process.stdout.write(json ? `${JSON.stringify(report, null, 2)}\n` : render(report));
  return report.verdict === "ok" ? 0 : 1;
}
