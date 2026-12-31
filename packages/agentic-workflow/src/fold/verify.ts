/**
 * fold/verify.ts — the fold's claim verification receipt (unit 1162 S3, issue
 * #1162).
 *
 * The audit's fourth leak family: a fold's written claim was trusted without
 * re-deriving the bytes. A nameclaim regression stayed byte-identical through
 * five fold commits while the claim table read all rows green, because
 * `FOLD_CLAIMS.md`'s claim-evidence loop was a prose obligation with no machine
 * enforcement.
 *
 * This module is the receipt that replaces the prose obligation. `fold verify`
 * re-derives every claim row a fold declares against the current head:
 *
 *   - `swept: /<pattern>/<flags> → expected <n> in <glob>` — re-runs the sweep
 *     through the one owner `promise-coherence` already carries (`sweepFiles`,
 *     `parseSweepDeclaration`, `sweepCount`) and compares the observed survivor
 *     count with its declared expectation;
 *   - `byte-transform: <file> sha256=<64-hex>` — re-hashes the file at the head
 *     with the crate's digest and compares it with the declared digest.
 *
 * The printed block is `fold-verify@1`: the contract id, the verdict, one line
 * per failing claim naming its kind, its reason and its claim.
 *
 * Exit: 0 every claim verified · 1 any claim failed · 2 usage. Diagnostics go
 * to stderr; the machine receipt goes to stdout.
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";

import { sha256HexSync } from "../digest.ts";
import {
  SWEEP_LINE,
  parseSweepDeclaration,
  sweepCount,
  sweepFiles,
} from "../promise-coherence/index.ts";

/** The published contract id this receipt answers. */
export const FOLD_VERIFY_CONTRACT = "fold-verify@1";

/** The closed set of claim kinds a fold row may name. */
export const FOLD_VERIFY_KINDS: readonly string[] = Object.freeze(["sweep", "byte-transform"]);

/** The closed verdict set: a claim either verifies or it does not. */
export const FOLD_VERIFY_VERDICTS: readonly string[] = Object.freeze(["verified", "failed"]);

/** One claim the fold must re-derive at the head. */
export interface FoldClaim {
  kind: string;
  /** The sweep pattern body (a `sweep` claim). */
  pattern?: string;
  /** The sweep pattern's flags (a `sweep` claim; the same flags the declaration names, `g`/`y` stripped). */
  flags?: string;
  /** The repo-relative glob the sweep walks (a `sweep` claim). */
  glob?: string;
  /** The survivor count the claim expects (a `sweep` claim). */
  expected?: number;
  /** The repo-relative path the bytes live at (a `byte-transform` claim). */
  file?: string;
  /** The 64-hex SHA-256 the claim declares (a `byte-transform` claim). */
  digest?: string;
  /** The claim's own printed text, for the failing line. */
  text?: string;
}

/** One judged claim row. */
export interface FoldClaimResult {
  kind: string;
  verdict: string;
  /** The fail-closed reason a failed claim carries; null when verified. */
  reason: string | null;
  claim: string;
  observed: string;
}

/** What a fold verification answers. */
export interface FoldVerifyReport {
  contract: string;
  verdict: string;
  claims: FoldClaimResult[];
}

export interface VerifyFoldClaimsOptions {
  /** The workspace the claims read (default: the working directory). */
  root: string;
  claims: FoldClaim[];
}

const BYTE_TRANSFORM_LINE = /^byte-transform:\s*(\S+)\s+sha256=([0-9a-f]{64})$/;

/**
 * Parse one fold claim line into a claim object, or null when the line is
 * outside the closed grammar. A sweep line reads its pattern, flags, expected
 * count and glob; a byte-transform line reads its file and declared digest.
 */
export function foldClaimFromLine(line: string): FoldClaim | null {
  const trimmed = line.trim();
  const sweep = SWEEP_LINE.exec(trimmed);
  if (sweep !== null) {
    const parsed = parseSweepDeclaration(sweep[1]);
    if (parsed === null || ("refused" in parsed)) return null;
    const slash = parsed.display.lastIndexOf("/");
    return {
      kind: "sweep",
      pattern: parsed.display.slice(1, slash),
      flags: parsed.regex.flags,
      glob: parsed.glob,
      expected: parsed.expected,
      text: `swept: ${parsed.display} → expected ${parsed.expected} in ${parsed.glob}`,
    };
  }
  const transform = BYTE_TRANSFORM_LINE.exec(trimmed);
  if (transform !== null) {
    return {
      kind: "byte-transform",
      file: transform[1],
      digest: transform[2],
      text: `byte-transform: ${transform[1]} sha256=${transform[2]}`,
    };
  }
  return null;
}

/** Judge one sweep claim at the head. */
function verifySweep(root: string, claim: FoldClaim): FoldClaimResult {
  const text = claim.text ?? `swept: /${claim.pattern ?? ""}${claim.flags ?? ""}/ → expected ${claim.expected ?? 0} in ${claim.glob ?? ""}`;
  if (typeof claim.pattern !== "string" || typeof claim.glob !== "string" || typeof claim.expected !== "number") {
    return { kind: "sweep", verdict: "failed", reason: "unparseable-claim", claim: text, observed: "the claim names no pattern, glob or expected count" };
  }
  const flags = typeof claim.flags === "string" ? claim.flags.replace(/[gy]/g, "") : "";
  let regex: RegExp;
  try {
    regex = new RegExp(claim.pattern, flags);
  } catch {
    return { kind: "sweep", verdict: "failed", reason: "unparseable-claim", claim: text, observed: `the pattern does not compile: /${claim.pattern}/${flags}` };
  }
  const files = sweepFiles(root, claim.glob);
  let found = 0;
  for (const file of files) {
    const hits = sweepCount(file.absolute, regex);
    if (hits === null) continue;
    found += hits.length;
  }
  if (found !== claim.expected) {
    return { kind: "sweep", verdict: "failed", reason: "sweep-mismatch", claim: text, observed: `${found} in ${claim.glob}` };
  }
  return { kind: "sweep", verdict: "verified", reason: null, claim: text, observed: `${found} in ${claim.glob}` };
}

/** Judge one byte-transform claim at the head. */
function verifyByteTransform(root: string, claim: FoldClaim): FoldClaimResult {
  const text = claim.text ?? `byte-transform: ${claim.file ?? ""} sha256=${claim.digest ?? ""}`;
  if (typeof claim.file !== "string" || typeof claim.digest !== "string") {
    return { kind: "byte-transform", verdict: "failed", reason: "unparseable-claim", claim: text, observed: "the claim names no file or digest" };
  }
  let body: string;
  try {
    body = fs.readFileSync(path.isAbsolute(claim.file) ? claim.file : path.join(root, claim.file), "utf8");
  } catch {
    return { kind: "byte-transform", verdict: "failed", reason: "missing-file", claim: text, observed: `${claim.file} is not readable at the head` };
  }
  const computed = sha256HexSync(body);
  if (computed !== claim.digest) {
    return { kind: "byte-transform", verdict: "failed", reason: "digest-mismatch", claim: text, observed: `sha256=${computed}` };
  }
  return { kind: "byte-transform", verdict: "verified", reason: null, claim: text, observed: `sha256=${computed}` };
}

/**
 * Re-derive every claim the fold declares at the current head. A claim outside
 * the closed kinds fails closed — it is refused by name, never coerced.
 */
export function verifyFoldClaims(options: VerifyFoldClaimsOptions): FoldVerifyReport {
  const { root, claims } = options;
  const results: FoldClaimResult[] = claims.map((claim) => {
    if (claim.kind === "sweep") return verifySweep(root, claim);
    if (claim.kind === "byte-transform") return verifyByteTransform(root, claim);
    return {
      kind: String(claim.kind ?? "unknown"),
      verdict: "failed",
      reason: "unknown-kind",
      claim: claim.text ?? JSON.stringify(claim),
      observed: `kind ${String(claim.kind)} is outside the closed set (${FOLD_VERIFY_KINDS.join(" | ")})`,
    };
  });
  const failed = results.filter((r) => r.verdict === "failed");
  return {
    contract: FOLD_VERIFY_CONTRACT,
    verdict: failed.length > 0 ? "fail" : "pass",
    claims: results,
  };
}

/** The printed receipt block a consumer reads. */
export function formatFoldVerify(report: FoldVerifyReport): string {
  const lines = [
    FOLD_VERIFY_CONTRACT,
    `verdict: ${report.verdict}`,
    `claims: ${report.claims.length}`,
  ];
  for (const claim of report.claims) {
    if (claim.verdict === "failed") {
      lines.push(`failed: ${claim.kind} · ${claim.reason} · ${claim.claim} — ${claim.observed}`);
    }
  }
  return `${lines.join("\n")}\n`;
}

const USAGE =
  "usage: agentic-workflow fold verify --claims <file> [--root <dir>]\n\n"
  + "Re-derives every fold claim row at the current head (fold-verify@1): a\n"
  + "sweep claim re-runs its sweep, a byte-transform claim re-hashes its file.\n"
  + "Exit 0 every claim verified, 1 any claim failed, 2 usage.\n";

/** The `fold verify` CLI (the dispatch table's `fold` subcommand routes here). */
export function main(argv: readonly string[] = process.argv.slice(2), _options: Record<string, unknown> = {}): number {
  if (argv.includes("--help") || argv.includes("-h")) {
    process.stdout.write(USAGE);
    return 0;
  }
  const valueOf = (flag: string): string | undefined => {
    const at = argv.indexOf(flag);
    return at === -1 ? undefined : argv[at + 1];
  };
  const known = new Set(["--claims", "--root"]);
  const unknown = argv.find((arg, index) => {
    if (!arg.startsWith("-") || known.has(arg)) return false;
    return !(index > 0 && ["--claims", "--root"].includes(argv[index - 1]));
  });
  if (unknown) {
    process.stderr.write(`FOLD VERIFY — error\nUnknown argument: ${unknown}\n${USAGE}`);
    return 2;
  }
  const claimsFlag = valueOf("--claims");
  if (claimsFlag === undefined) {
    process.stderr.write(`FOLD VERIFY — error\n--claims is required\n${USAGE}`);
    return 2;
  }
  const root = valueOf("--root") ?? process.cwd();
  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(path.isAbsolute(claimsFlag) ? claimsFlag : path.join(root, claimsFlag), "utf8"));
  } catch (error) {
    process.stderr.write(`FOLD VERIFY — error\nCannot read --claims: ${(error as Error).message}\n`);
    return 2;
  }
  if (!Array.isArray(raw)) {
    process.stderr.write("FOLD VERIFY — error\n--claims must be a JSON array\n");
    return 2;
  }
  const report = verifyFoldClaims({ root, claims: raw as FoldClaim[] });
  process.stdout.write(formatFoldVerify(report));
  if (report.verdict === "fail") {
    for (const claim of report.claims) {
      if (claim.verdict === "failed") {
        process.stderr.write(`FOLD VERIFY — ${claim.reason}: ${claim.claim}\n`);
      }
    }
    return 1;
  }
  return 0;
}
