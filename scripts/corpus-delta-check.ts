#!/usr/bin/env node
/**
 * corpus-delta-check.ts — the declared-delta corpus pins (issue #799).
 *
 * The findings corpus was pinned by a frozen exact-equal block: every unit that
 * persisted, folded or reviewed findings re-pinned the same numbers, so two
 * units in flight rewrote the same lines of `tests/findings-corpus.test.mjs`
 * and conflicted. The pin is now data plus arithmetic:
 *
 *   `.agentic-workflow/corpus-deltas/base.json`
 *       the frozen starting point — the counts the scanner measured at one
 *       commit (`sha`), and nothing else;
 *   `.agentic-workflow/corpus-deltas/deltas/<YYYYMMDD>-<unit>-<event>-<n>.json`
 *       one file per corpus-moving event, disjoint by construction: the
 *       filename carries the unit and the event, so two units never write the
 *       same file;
 *   the expectation
 *       `base.counts + Σ deltas = measured now`, asserted at runtime by
 *       `tests/findings-corpus.test.mjs` and verified here on every push.
 *
 * What this check refuses, all fail-closed with one `CORPUS DELTA REJECTION —`
 * line naming the delta file and both numbers:
 *
 *   - a delta whose closed field set, event or counter key is missing, unknown
 *     or of the wrong type;
 *   - a filename that does not own its `(unit, event, ordinal)`;
 *   - a delta citing a commit that does not resolve;
 *   - a declared delta the scanner does not confirm (it measures the corpus at
 *     the delta's own `before` and `after` commits and compares);
 *   - digests that do not match the named carrier rows;
 *   - a corpus change in the push range that no delta declared — the closed sum
 *     and the measurement disagree;
 *   - a commit inside the verification range whose corpus state is not the one
 *     the carrier accounts for (`base + Σ deltas realized by that commit`). This
 *     is issue #818's leg: the two above compare endpoints, so a `−1` and a `+1`
 *     that cancel between them move neither the deltas' own intervals nor the
 *     head sum. Every commit is measured, so the dip is refused where it
 *     happened and the refusal names that commit.
 *
 * The scanner is `packages/agentic-workflow/src/findings-corpus/index.ts`, the
 * same module the pin test and the repository's `findings-corpus` command use:
 * one reader, never a second copy of the grammar. Read-only; it writes nothing.
 *
 * usage: corpus-delta-check [--check] [--base <rev>] [--root <dir>] [--remote <name>] [--json]
 *
 * stdout: the verdict block (or the JSON payload), then a typed refusal line per
 * finding. exit: 0 pass · 1 refused · 2 usage. `--base` names the push range's
 * base; without it the whole history down to the base's own commit is covered.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { Worker } from "node:worker_threads";

import { buildCorpus, digestOf, isCorpusPath } from "../packages/agentic-workflow/src/findings-corpus/index.ts";

export const CORPUS_DELTA_CONTRACT = "corpus-delta@1";

export interface Counts {
  findings: number;
  reviewMarks: number;
}

export interface RowDigest {
  file: string;
  digest: string;
}

export interface CorpusDelta {
  contract?: string;
  unit: string;
  event: string;
  before: string;
  after: string;
  counts: Counts;
  rowDigests: RowDigest[];
  rationale?: string;
  file?: string;
}

export interface CarrierBase {
  contract: string;
  sha: string;
  counts: Counts;
}

export interface Carrier {
  base: CarrierBase | null;
  deltas: CorpusDelta[];
  failures: string[];
  files: string[];
}

export interface DeltaVerdict {
  ok: boolean;
  delta?: CorpusDelta;
  reason?: string;
}

export interface MeasureSession {
  corpusAt(rev: string): { findings: { provenance: string; [key: string]: unknown }[]; reviewMarks: number };
  at(rev: string): Counts;
  findingsByFile(rev: string): Map<string, number>;
}

type CorpusLike = { findings: { provenance: string; [key: string]: unknown }[]; reviewMarks: number };

export interface MeasureTask {
  key: string;
  commit: string;
}

export interface MeasuredTask {
  key: string;
  commit: string;
  counts: Counts;
}

export interface Measurer {
  commit(sha: string): Counts;
  findingsByFile(rev: string): Map<string, number>;
  batchMeasure?(shas: string[], concurrency?: number): Promise<Map<string, Counts>>;
  flush?(): void;
  worktree(): Counts;
  scans: string[];
  readonly worktreeScans: number;
}

export interface CheckOptions {
  root?: string;
  base?: string;
  measure?: Measurer;
  ci?: boolean;
}

export interface CheckResult {
  contract: string;
  ok: boolean;
  base: string | null;
  range: { from: string | null; to: string | null } | null;
  swept: { from: string; to: string; commits: number; offLineage: number } | null;
  counts: { expectations: Counts | null; measured: Counts | null; deltas: Counts };
  files: string[];
  scans: string[];
  worktreeScans: number;
  failures: string[];
}

interface CliOptions {
  check: boolean;
  base: string | undefined;
  root: string;
  json: boolean;
  ci: boolean;
  refreeze: boolean;
}

interface CommitGraphNode {
  sha: string;
  parents: string[];
}

interface GitFile {
  blob: string;
  path: string;
}

interface Position {
  unit: string;
  event: string;
  ordinal: number;
}
export const CARRIER = ".agentic-workflow/corpus-deltas";
export const EVENTS = Object.freeze(["persist", "fold", "review"]);
export const COUNTERS = Object.freeze(["findings", "reviewMarks"]);

const FIELDS = ["contract", "unit", "event", "before", "after", "counts", "rowDigests", "rationale"];
const REJECTION = "CORPUS DELTA REJECTION —";
/** spawnSync's default ceiling is 1 MiB; a year-old repository is past it. */
const GIT_MAX_BUFFER = 64 * 1024 * 1024;
/** `<YYYYMMDD>-<unit>-<event>-<n>.json`, where the unit may itself carry hyphens. */
const NAME_SHAPE = /^(\d{8})-(.+)-(persist|fold|review)-(\d+)\.json$/;
const FULL_SHA = /^[0-9a-f]{40}$/;
/** The worker that measures one slice of trees, and how many run at once: the
 *  measurement is CPU-bound parsing, so the pool is the root gate's own
 *  four-wide default, never more than the box has cores. */
const MEASURE_WORKER = new URL("./corpus-measure-worker.ts", import.meta.url);
const MEASURE_WORKERS = Math.max(1, Math.min(4, os.cpus().length));

const USAGE = `usage: corpus-delta-check [--check] [--base <rev>] [--root <dir>] [--remote <name>] [--json] [--ci] [--refreeze]

  --check       verify the carrier against the tree (the only mode; kept for the
                gate registry's uniform shape)
  --base <rev>  the push range's base — reported as the range; the delta legs
                bind to the carrier's own base, so a delta the push already
                published still verifies (default: the carrier base's own
                commit)
  --root <dir>  the checkout to read (default: the working directory)
  --remote <name>
                the remote the push targets — accepted for the gate registry's
                'pushBase' shape (runStepAsync appends it to every range-bound
                step); the corpus pin is remote-agnostic, so the name is
                parsed and unused
  --json        one JSON object instead of the verdict block
  --ci          skip the per-commit sweep; verify only the endpoints (base and
                HEAD). Use in CI where speed matters more than completeness.
  --refreeze    re-freeze the carrier base at HEAD with current counts, removing
                all deltas. Use when the sweep becomes too slow.

stdout: the verdict block, then one "CORPUS DELTA REJECTION —" line per finding.
exit: 0 pass · 1 refused · 2 usage`;

class UsageError extends Error {}

function git(root: string, args: string[]) {
  return spawnSync("git", ["-C", root, ...args], { encoding: "utf8", maxBuffer: GIT_MAX_BUFFER });
}

function gitOut(root: string, args: string[]): string | null {
  const result = git(root, args);
  return result.status === 0 ? result.stdout.replace(/\n$/, "") : null;
}

/** The full sha a reference names, or `null` when the history cannot resolve it.
 *
 *  A concurrent writer can make one read answer nothing for an object that is
 *  present: `git rev-parse --verify --quiet` answers empty while another session
 *  rewrites the shared object store (issue #882). A transient read is not
 *  evidence of absence, so a failed `rev-parse` asks the object store by name and
 *  then retries once before this answers `null` — the same answer `rev-parse`
 *  would have given, only not from one contended read. */
function resolveCommit(root: string, ref: string): string | null {
  if (typeof ref !== "string" || ref === "") return null;
  const direct = revParseCommit(root, ref);
  if (direct !== null) return direct;
  return peelCommit(root, ref) ?? revParseCommit(root, ref);
}

function revParseCommit(root: string, ref: string): string | null {
  const out = gitOut(root, ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);
  return out !== null && FULL_SHA.test(out) ? out : null;
}

/** `git cat-file --batch-check` peels the same spec `rev-parse --verify` does:
 *  `<ref>^{commit}` answers `<oid> commit <size>` for a commit or an annotated
 *  tag that points at one, and `<ref>^{commit} missing` for anything else. One
 *  object read, no revision walk — so it succeeds where a contended `rev-parse`
 *  answered nothing, and it still never resolves a non-commit. */
function peelCommit(root: string, ref: string): string | null {
  const answer = spawnSync("git", ["-C", root, "cat-file", "--batch-check"], {
    input: `${ref}^{commit}\n`,
    encoding: "utf8",
    maxBuffer: GIT_MAX_BUFFER,
  });
  if (answer.status !== 0) return null;
  const [oid, type] = String(answer.stdout ?? "").trim().split(" ");
  return type === "commit" && FULL_SHA.test(oid) ? oid : null;
}

function isObject(value: unknown): value is Record<string, any> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** A counter block: exactly the pinned keys, each a non-negative integer — or,
 *  when `signed`, any integer: a fold removes the rows it closed, so the delta
 *  that declares one reads the movement the scanner measures. */
function countsFault(counts: unknown, what: string, { signed = false }: { signed?: boolean } = {}): string | null {
  if (!isObject(counts)) return `${what} is not an object`;
  const countsRec = counts as Record<string, unknown>;
  for (const key of Object.keys(counts)) {
    if (!(COUNTERS as readonly string[]).includes(key)) return `${what} carries the unknown counter "${key}" (closed set: ${COUNTERS.join(", ")})`;
  }
  for (const key of COUNTERS) {
    if (!(key in countsRec)) return `${what} is missing the counter "${key}"`;
    if (!Number.isInteger(countsRec[key])) return `${what}.${key} is not an integer`;
    if (!signed && (countsRec[key] as number) < 0) return `${what}.${key} is not a non-negative integer`;
  }
  return null;
}

/**
 * The delta grammar, fail-closed. Returns `{ ok: true, delta }` with the closed
 * fields normalized, or `{ ok: false, reason }` naming the file and the field.
 */
export function validateDelta(payload: unknown, { file = "<inline>" }: { file?: string } = {}): DeltaVerdict {
  const refuse = (reason: string): DeltaVerdict => ({ ok: false, reason: `${file}: ${reason}` });
  if (!isObject(payload)) return refuse("the delta is not a JSON object");
  const payloadRec = payload as Record<string, any>;
  for (const field of Object.keys(payload)) {
    if (!FIELDS.includes(field)) return refuse(`the unknown field "${field}" (closed set: ${FIELDS.join(", ")})`);
  }
  for (const field of FIELDS) {
    if (field === "rowDigests") continue; // optional: a delta may move no table row
    if (!(field in payload)) return refuse(`the missing field "${field}"`);
  }
  if (payload.contract !== CORPUS_DELTA_CONTRACT) {
    return refuse(`the contract "${payload.contract}" is not ${CORPUS_DELTA_CONTRACT}`);
  }
  if (typeof payloadRec.unit !== "string" || payloadRec.unit === "") return refuse('the field "unit" is not a non-empty string');
  if (!(EVENTS as readonly string[]).includes(payloadRec.event)) return refuse(`the event "${payloadRec.event}" is outside the closed set (${EVENTS.join(", ")})`);
  for (const field of ["before", "after"]) {
    if (typeof payloadRec[field] !== "string" || payloadRec[field] === "") return refuse(`the field "${field}" is not a non-empty string`);
  }
  const counts = countsFault(payloadRec.counts, "the field \"counts\"", { signed: true });
  if (counts !== null) return refuse(counts);
  const digests = payloadRec.rowDigests ?? [];
  if (!Array.isArray(digests)) return refuse('the field "rowDigests" is not an array');
  for (const row of digests) {
    if (!isObject(row) || typeof row.file !== "string" || typeof row.digest !== "string" || row.digest === "") {
      return refuse('a "rowDigests" entry is not a { file, digest } pair of non-empty strings');
    }
  }
  if (typeof payloadRec.rationale !== "string" || payloadRec.rationale.trim() === "") {
    return refuse('the field "rationale" is empty — a delta records why the corpus moved');
  }
  return {
    ok: true,
    delta: {
      contract: payloadRec.contract,
      unit: payloadRec.unit,
      event: payloadRec.event,
      before: payloadRec.before,
      after: payloadRec.after,
      counts: { findings: payloadRec.counts.findings, reviewMarks: payloadRec.counts.reviewMarks },
      rowDigests: (digests as RowDigest[]).map((row) => ({ file: row.file, digest: row.digest })),
      rationale: payloadRec.rationale,
    },
  };
}

/** The base's own counts: absolute, so non-negative — a signed counter is a
 *  delta's declared movement, never a base the pin freezes. */
function baseCountsFault(counts: unknown, what: string): string | null {
  return countsFault(counts, what);
}

/**
 * The filename owns `(unit, event, ordinal)` — the disjointness that makes two
 * concurrent units unable to write the same file. Returns the fault, or `null`.
 *
 * The ordinal is checked against its own `unit`+`event` namespace, never against
 * a global sort position: another unit's earlier-sorting file must not renumber
 * this one, which is the conflict the carrier exists to remove.
 */
export function deltaNameFault(file: string, { unit, event, ordinal }: Position): string | null {
  const match = NAME_SHAPE.exec(file);
  if (match === null) return `${file}: the name is not <YYYYMMDD>-<unit>-<event>-<n>.json`;
  const [, , nameUnit, nameEvent, nameOrdinal] = match;
  if (nameUnit !== unit) return `${file}: the name carries the unit "${nameUnit}" but the delta declares "${unit}"`;
  if (nameEvent !== event) return `${file}: the name carries the event "${nameEvent}" but the delta declares "${event}"`;
  if (Number(nameOrdinal) !== ordinal) {
    return `${file}: the name carries the ordinal ${nameOrdinal} but it is the delta ${ordinal} of that unit's "${event}" events`;
  }
  return null;
}

/**
 * Each `unit`+`event` namespace numbers its deltas `1..n`, with no hole and no
 * repeat — that sequence is what the filename's `<n>` is checked against.
 * Returns the first fault, or `null`.
 */
export function ordinalFault(positions: Position[]): string | null {
  const namespaces = new Map<string, Map<number, string>>();
  for (const { unit, event, ordinal } of positions) {
    const key = `${unit}\u0000${event}`;
    const seen = namespaces.get(key) ?? new Map();
    if (seen.has(ordinal)) return `${unit} "${event}": the ordinal ${ordinal} is a duplicate`;
    seen.set(ordinal, `${unit}-${event}-${ordinal}`);
    namespaces.set(key, seen);
  }
  for (const [key, seen] of namespaces) {
    const [unit, event] = key.split("\u0000");
    const last = Math.max(...seen.keys());
    for (let ordinal = 1; ordinal <= last; ordinal++) {
      if (!seen.has(ordinal)) return `${unit} "${event}" is missing the ordinal ${ordinal}`;
    }
  }
  return null;
}

/** The declared deltas summed per counter. */
export function declaredSum(deltas: CorpusDelta[]): Counts {
  const sum: Counts = { findings: 0, reviewMarks: 0 };
  for (const delta of deltas) {
    for (const counter of COUNTERS as readonly (keyof Counts)[]) sum[counter] += delta.counts[counter] ?? 0;
  }
  return sum;
}

/** The computed pin: the frozen base plus every declared delta. */
export function expectationFrom(baseCounts: Counts, deltas: CorpusDelta[]): Counts {
  const sum = declaredSum(deltas);
  const expected: Counts = { findings: 0, reviewMarks: 0 };
  for (const counter of COUNTERS as readonly (keyof Counts)[]) expected[counter] = (baseCounts[counter] ?? 0) + sum[counter];
  return expected;
}

/**
 * The carrier as it stands on disk: the base and the validated deltas, sorted by
 * filename so the reading order is the one the repository shows.
 */
export function readCarrier(root: string): Carrier {
  const dir = path.join(root, CARRIER);
  const baseFile = path.join(dir, "base.json");
  const failures: string[] = [];
  let base: CarrierBase | null = null;
  // The carrier is committed state, so it is read as committed state: a symlink
  // (to a file or to the deltas directory) is content the diff cannot show, and
  // a binary blob is text the walk cannot parse. Both refuse; neither is read.
  for (const entry of ["base.json", "deltas"]) {
    const full = path.join(dir, entry);
    if (!fs.existsSync(full)) continue;
    if (fs.lstatSync(full).isSymbolicLink()) {
      failures.push(`${CARRIER}/${entry}: is a symbolic link — the carrier is committed content, never a pointer outside the tree`);
    }
  }
  if (!fs.existsSync(baseFile) || fs.lstatSync(baseFile).isSymbolicLink()) {
    if (!fs.existsSync(baseFile)) failures.push(`${CARRIER}/base.json: the base is missing — the corpus pin has no frozen starting point`);
  } else {
    const read = readJson(baseFile);
    if (!read.ok) {
      failures.push(`${CARRIER}/base.json: ${read.reason}`);
    } else {
      const payload: unknown = read.payload;
      const payloadRec = payload as Record<string, any>;
      if (!isObject(payload)) {
        failures.push(`${CARRIER}/base.json: not a JSON object`);
      } else if (payloadRec.contract !== CORPUS_DELTA_CONTRACT) {
        failures.push(`${CARRIER}/base.json: the contract "${payloadRec.contract}" is not ${CORPUS_DELTA_CONTRACT}`);
      } else if (typeof payloadRec.sha !== "string" || !FULL_SHA.test(payloadRec.sha)) {
        failures.push(`${CARRIER}/base.json: "sha" is not a full commit sha`);
      } else {
        const fault = baseCountsFault(payloadRec.counts, `${CARRIER}/base.json: the field "counts"`);
        if (fault !== null) failures.push(fault);
        else base = { contract: payloadRec.contract, sha: payloadRec.sha, counts: { findings: payloadRec.counts.findings, reviewMarks: payloadRec.counts.reviewMarks } };
      }
    }
  }

  const deltasDir = path.join(dir, "deltas");
  const stat = fs.existsSync(deltasDir) ? fs.lstatSync(deltasDir) : null;
  const readable = stat !== null && stat.isDirectory() && !stat.isSymbolicLink();
  if (stat === null) {
    failures.push(`${CARRIER}/deltas: the delta directory is missing — an empty carrier is declared, never missing`);
  } else if (!readable) {
    // A file where the directory belongs is a carrier that reads as zero
    // deltas; an empty chain is declared by an empty directory, never implied.
    failures.push(`${CARRIER}/deltas: is not a directory — an empty carrier is declared, never missing`);
  }
  const names = readable ? fs.readdirSync(deltasDir).filter((name) => name.endsWith(".json")).sort() : [];
  const deltas: CorpusDelta[] = [];
  const positions: Position[] = [];
  for (const file of names) {
    const entry = path.join(deltasDir, file);
    if (fs.lstatSync(entry).isSymbolicLink()) {
      failures.push(`${file}: is a symbolic link — the carrier is committed content, never a pointer outside the tree`);
      continue;
    }
    const read = readJson(entry);
    if (!read.ok) {
      failures.push(`${file}: ${read.reason}`);
      continue;
    }
    const verdict = validateDelta(read.payload, { file });
    if (!verdict.ok) {
      failures.push(verdict.reason as string);
      continue;
    }
    // The name's ordinal is the delta's position in its own unit+event namespace.
    const { unit, event } = verdict.delta as CorpusDelta;
    const ordinal: number = positions.filter((slot) => slot.unit === unit && slot.event === event).length + 1;
    const nameFault = deltaNameFault(file, { unit, event, ordinal });
    if (nameFault !== null) {
      failures.push(nameFault);
      continue;
    }
    positions.push({ unit, event, ordinal });
    deltas.push({ file, ...(verdict.delta as CorpusDelta) });
  }
  const sequenceFault = ordinalFault(positions);
  if (sequenceFault !== null) failures.push(`${CARRIER}/deltas: ${sequenceFault}`);
  return { base, deltas, failures, files: names };
}

/** One JSON file, or the reason the walk cannot read it — never an escape. */
function readJson(file: string): { ok: true; payload: unknown } | { ok: false; reason: string } {
  let text: string;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (error) {
    return { ok: false, reason: `not readable (${(error as Error).message})` };
  }
  try {
    return { ok: true, payload: JSON.parse(text) };
  } catch (error) {
    return { ok: false, reason: `not JSON (${(error as Error).message})` };
  }
}

/**
 * The corpus counters measured at one commit. A historical measurement is the
 * scanner's own answer over that commit's files, never a re-derivation: the two
 * directories the reader walks are listed once and every file it opens is
 * fetched in one `cat-file` batch (see `measureCommitAt`).
 * `now` (the working tree) is measured in place, which is what the pin asserts.
 */
export function measureRange(root: string, before: string, after: string) {
  const start = measureCommitAt(root, before);
  const end = measureCommitAt(root, after);
  return {
    declared: { findings: end.findings - start.findings, reviewMarks: end.reviewMarks - start.reviewMarks },
    now: measureWorktree(root),
    at: { before: start, after: end },
  };
}

/** Kept as the historical name: a range pair plus the working tree. */
export const measureAt = measureRange;

/** The scanner's counters over one commit, read from the commit instead of
 * from a checkout: the two directories the reader walks are listed once, and
 * every file its own predicate names is fetched in one `cat-file` batch. No
 * temp directory, no `git archive`, no `tar` — the corpus that commit carries,
 * at one process per tree instead of one per file. */
export function measureCommitAt(root: string, rev: string): Counts {
  return createMeasureSession(root).at(rev);
}

/**
 * A measuring session: the per-tree work the sweep repeats, done once.
 *
 * A range holds few corpora and many versions of the same file, so both halves
 * of a measurement are reused — the blob text by its object id, and each unit
 * file's parse by a digest of its bytes (`buildCorpus`'s `memo`). A slice of a
 * branch therefore pays for the files it added, never for the history behind
 * them, and the counters stay the reader's own answer: the parsers are the same
 * ones a clean checkout answers with.
 */
export function createMeasureSession(root: string): MeasureSession & { corpusAt(rev: string): any } {
  const blobs = new Map<string, string>();
  const parsed = new Map<string, Map<string, unknown>>();
  /** The full corpus a commit carries — rows and marks — read from the commit's
   *  own git objects. `at` reduces it to the two pinned counters;
   *  `findingsByFile` groups its rows by the carrier file they parse from.
   *  Both share the blob and parse caches below, so a second question about the
   *  same tree costs a map lookup, never a re-fetch. */
  const corpusAt = (rev: string): any => {
    const resolved = resolveCommit(root, rev);
    if (resolved === null) throw new Error(`${rev} does not resolve to a commit`);
    const listing = readSetAt(root, resolved);
    // A commit that carries neither directory reads as the empty corpus: the
    // reader opens unit files under `docs/features` and `docs/fix` and nothing
    // else, so there is nothing to read. Reaching one is ordinary now that
    // every commit of a range is measured.
    if (listing.length === 0) return { findings: [], reviewMarks: 0 };
    const files = new Map<string, string>();
    const missing: GitFile[] = [];
    for (const file of listing) {
      const text = blobs.get(file.blob);
      if (text === undefined) missing.push(file);
      else files.set(file.path, text);
    }
    if (missing.length > 0) {
      const fetched = readSetText(root, missing);
      for (const file of missing) {
        const text = fetched.get(file.path);
        if (text === undefined) throw new Error(`git cat-file answered nothing for ${file.path}`);
        blobs.set(file.blob, text);
        files.set(file.path, text);
      }
    }
    return buildCorpus(root, { resolveFold: () => null, files, memo: parsed });
  };
  return {
    corpusAt,
    at(rev) {
      return counters(corpusAt(rev));
    },
    /** Open-finding counts per carrier file at one commit — the attribution the
     *  sweep's refusal names (issue #884). Grouped from the reader's own rows by
     *  the file part of each row's `file:line` provenance, so one grammar answers
     *  and no second parser can disagree with the counters. */
    findingsByFile(rev) {
      const counts = new Map();
      for (const row of corpusAt(rev).findings) {
        const file = row.provenance.slice(0, row.provenance.lastIndexOf(":"));
        counts.set(file, (counts.get(file) ?? 0) + 1);
      }
      return counts;
    },
  };
}

/** The files the reader opens at one commit: `docs/features` and `docs/fix`
 * listed once and filtered by the reader's own predicate, never a second copy
 * of the shape. */
export function readSetAt(root: string, resolved: string): GitFile[] {
  const listing = gitOut(root, ["ls-tree", "-r", "-z", "--full-tree", resolved, "--", "docs/features", "docs/fix"]);
  if (listing === null) return [];
  const files: GitFile[] = [];
  for (const record of listing.split("\0")) {
    if (record === "") continue;
    const tab = record.indexOf("\t");
    if (tab === -1) continue;
    const [, type, blob] = record.slice(0, tab).split(" ");
    const rel = record.slice(tab + 1);
    if (type !== "blob" || !isCorpusPath(rel)) continue;
    files.push({ blob, path: rel });
  }
  return files;
}

/** Each file's bytes in one `cat-file` batch, keyed by the repo-relative path
 * the reader looks units up by. */
export function readSetText(root: string, files: GitFile[]): Map<string, string> {
  const contents = new Map<string, string>();
  if (files.length === 0) return contents;
  const answer = spawnSync("git", ["-C", root, "cat-file", "--batch"], {
    input: `${files.map((file) => file.blob).join("\n")}\n`,
    maxBuffer: GIT_MAX_BUFFER,
  });
  if (answer.status !== 0) {
    throw new Error(`git cat-file --batch failed (${answer.status}): ${String(answer.stderr ?? "").trim()}`);
  }
  let offset = 0;
  for (const file of files) {
    const newline = answer.stdout.indexOf(10, offset);
    if (newline === -1) throw new Error(`git cat-file answered short for ${file.path}`);
    const size = Number(answer.stdout.subarray(offset, newline).toString("utf8").split(" ")[2]);
    const start = newline + 1;
    contents.set(file.path, answer.stdout.subarray(start, start + size).toString("utf8"));
    offset = start + size + 1;
  }
  return contents;
}

/** Measure a slice of trees in one worker thread: the worker imports this
 *  module's own reader entry, so both legs answer with the same parser. */
function measureSlice(root: string, tasks: MeasureTask[]): Promise<MeasuredTask[]> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(MEASURE_WORKER, { workerData: { root, tasks } });
    const settle = (finish: (value: any) => void, value: unknown) => {
      Promise.resolve(worker.terminate()).then(() => finish(value), () => finish(value));
    };
    worker.once("message", (message) => {
      if (message !== null && typeof message === "object" && message.error !== undefined) settle(reject, new Error(message.error));
      else settle(resolve, message.results);
    });
    worker.once("error", (error) => settle(reject, error));
  });
}

/** Measure the whole set on `size` workers, one contiguous slice each: worker
 *  startup is paid once per slice instead of once per measurement. A runtime
 *  that cannot start a worker measures in this thread — same answer, only the
 *  wall clock changes. */
async function measureWithPool(root: string, tasks: MeasureTask[], size: number): Promise<MeasuredTask[]> {
  const slices = Math.max(1, Math.min(size, tasks.length));
  const perSlice = Math.ceil(tasks.length / slices);
  const chunks: MeasureTask[][] = [];
  for (let index = 0; index < tasks.length; index += perSlice) chunks.push(tasks.slice(index, index + perSlice));
  try {
    const answers = await Promise.all(chunks.map((chunk) => measureSlice(root, chunk)));
    return answers.flat();
  } catch {
    return tasks.map((task) => ({ key: task.key, commit: task.commit, counts: measureCommitAt(root, task.commit) }));
  }
}

/** The scanner's counters over the working tree. */
export function measureWorktree(root: string): Counts {
  return counters(buildCorpus(root, { resolveFold: () => null }));
}

/**
 * The `docs` tree a commit carries. The scanner reads nothing outside
 * `docs/**`, so this tree id is the measurement's own identity: two commits
 * with the same id measure the same corpus, and the second costs no archive.
 * `null` when git cannot answer, so the caller falls back to the sha instead of
 * collapsing unrelated commits onto one measurement.
 */
/**
 * The identity of a commit's measurement: the pair of directory trees the
 * reader walks, `docs/features` and `docs/fix`. Every file it opens lives under
 * one of them, so two commits with the same pair measure the same corpus and the
 * second costs no scan — while a commit that moves `docs/` elsewhere (the
 * roadmap, the generated projection, a research note) is the same measurement
 * and must not be paid twice. `null` when a commit carries neither tree: that is
 * the empty corpus, never a read failure.
 */
function measurementKey(root: string, resolved: string): string | null {
  const features = gitOut(root, ["rev-parse", "--verify", "--quiet", `${resolved}:docs/features`]);
  const fix = gitOut(root, ["rev-parse", "--verify", "--quiet", `${resolved}:docs/fix`]);
  return features === null && fix === null ? null : `dirs:${features ?? "-"}:${fix ?? "-"}`;
}

/** The same keys for a whole range in one `cat-file --batch-check` instead of
 *  two probes per commit; a repository it cannot answer for falls back to the
 *  per-commit probe rather than losing its measurements. */
function measurementKeys(root: string, commits: string[]): Map<string, string | null> {
  const keys = new Map<string, string | null>();
  if (commits.length === 0) return keys;
  const answer = spawnSync("git", ["-C", root, "cat-file", "--batch-check"], {
    input: `${commits.map((sha) => `${sha}:docs/features\n${sha}:docs/fix`).join("\n")}\n`,
    encoding: "utf8",
    maxBuffer: GIT_MAX_BUFFER,
  });
  if (answer.status !== 0) {
    for (const sha of commits) keys.set(sha, measurementKey(root, sha));
    return keys;
  }
  const lines = answer.stdout.split("\n");
  commits.forEach((sha, index) => {
    const features = treeOidAt(lines[index * 2]);
    const fix = treeOidAt(lines[index * 2 + 1]);
    keys.set(sha, features === null && fix === null ? null : `dirs:${features ?? "-"}:${fix ?? "-"}`);
  });
  return keys;
}

/** `<oid>` from a `cat-file --batch-check` line that answered with a tree: the
 *  line reads `<oid> <type> <size>`, and a name git cannot resolve answers
 *  `<input> missing` — the name, never an oid, so it is not a key. */
function treeOidAt(line: unknown): string | null {
  const parts = String(line ?? "").trim().split(" ");
  return parts.length === 3 && parts[1] === "tree" && FULL_SHA.test(parts[0]) ? parts[0] : null;
}

/** Persistent measurement cache: one file per clone, in the repository's own
 *  ignored cache directory, shared by every worktree of it. A measurement is a
 *  function of the file set the reader parses alone — the key is the pair of
 *  directory trees the reader walks — so a checkout's answer is every worktree's
 *  answer. The host issue #882 records runs two to five other gates from sibling
 *  worktrees; each of them used to re-measure the same history cold. */
const CACHE_DIR = ".agentic-workflow/cache";
const CACHE_FILE = "corpus-measurements.json";
const MEASURE_CACHE_CONTRACT = "corpus-measurements@1";
/** The corpus reader's own source: every number in the cache is this code's
 *  answer, so a reader this code is not retires them (see `scannerDigest`). */
const READER_SOURCE_ROOT = "../packages/agentic-workflow/src";
const READER_ENTRY = "../packages/agentic-workflow/src/findings-corpus/index.ts";
let readerDigest: string | null = null;

/**
 * The corpus reader's own source closure, hashed. The cache is shared by
 * worktrees of *different branches*, so a number a reader with another grammar
 * produced must never answer a measurement here: an entry is namespaced by the
 * code that derived it, and a namespace this process did not produce is left on
 * disk for its own runs and never read.
 *
 * The closure is walked statically over the package's own relative imports. It
 * is a cache namespace, never a build graph: a bare or `node:` specifier cannot
 * carry the corpus grammar, so it is skipped rather than resolved.
 */
export function scannerDigest(): string {
  if (readerDigest !== null) return readerDigest;
  const here = path.dirname(fileURLToPath(import.meta.url));
  const sourceRoot = path.resolve(here, READER_SOURCE_ROOT);
  const rows: string[] = [];
  const seen = new Set<string>();
  const queue: string[] = [path.resolve(here, READER_ENTRY)];
  while (queue.length > 0) {
    const file = queue.pop() as string;
    if (seen.has(file) || !file.startsWith(`${sourceRoot}${path.sep}`)) continue;
    seen.add(file);
    let text: string;
    try {
      text = fs.readFileSync(file, "utf8");
    } catch {
      continue;
    }
    rows.push(`${path.relative(sourceRoot, file).split(path.sep).join("/")}\u0000${createHash("sha256").update(text).digest("hex")}`);
    for (const match of text.matchAll(/from\s+"(\.[^"]*)"/gu)) queue.push(path.resolve(path.dirname(file), match[1] as string));
  }
  rows.sort();
  readerDigest = createHash("sha256").update(rows.join("\n")).digest("hex");
  return readerDigest;
}

/** The directory the clone's measurements live in: git's own answer for the
 *  common dir, so a linked worktree resolves the checkout it was created from
 *  and never a second cache. A root outside a repository falls back to the
 *  checkout it was given. */
export function measurementCacheDir(root: string): string {
  const common = gitOut(root, ["rev-parse", "--path-format=absolute", "--git-common-dir"]);
  let dir = common;
  if (dir === null) {
    // git < 2.31 has no --path-format; the common dir is then relative to `root`.
    const relative = gitOut(root, ["rev-parse", "--git-common-dir"]);
    dir = relative === null ? null : path.resolve(root, relative);
  }
  const shared = dir === null ? root : path.dirname(dir);
  return path.join(shared, CACHE_DIR);
}

export function measurementCachePath(root: string): string {
  return path.join(measurementCacheDir(root), CACHE_FILE);
}

/** Every namespace the file holds, `namespaced key → counters`, or an empty map
 *  when the file is absent, unreadable or not this contract's shape — the cache
 *  is an optimization, so a file it cannot parse is a cold cache, never a
 *  failure. */
function readCache(file: string): Map<string, Counts> {
  const entries = new Map<string, Counts>();
  let payload: unknown;
  try {
    payload = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return entries;
  }
  if (!isObject(payload) || payload.contract !== MEASURE_CACHE_CONTRACT || !isObject(payload.measurements)) return entries;
  for (const [key, counts] of Object.entries(payload.measurements)) {
    if (!isObject(counts)) continue;
    if (!COUNTERS.every((counter) => Number.isInteger(counts[counter]))) continue;
    entries.set(key, counts as Counts);
  }
  return entries;
}

/** The measurements this reader may trust, `key → counters`. Entries another
 *  reader recorded stay on disk for its own runs and are never read here. */
export function readMeasurements(file: string, scanner: string = scannerDigest()): Map<string, Counts> {
  const prefix = `${scanner}\u0000`;
  const mine = new Map<string, Counts>();
  for (const [key, counts] of readCache(file)) {
    if (key.startsWith(prefix)) mine.set(key.slice(prefix.length), counts);
  }
  return mine;
}

/** Merge this run's measurements into the clone's cache and publish it with one
 *  rename: a concurrent reader sees the old file or the new one, never a torn
 *  read, and publishing re-reads what is on disk so a sibling's namespace
 *  survives this write. A write that cannot land is swallowed — the measurement
 *  it carries was already used. */
export function writeMeasurements(file: string, entries: Map<string, Counts>, scanner: string = scannerDigest()): void {
  const prefix = `${scanner}\u0000`;
  const measurements: Record<string, Counts> = {};
  for (const [key, counts] of readCache(file)) measurements[key] = counts;
  for (const [key, counts] of entries) measurements[`${prefix}${key}`] = counts;
  const temp = `${file}.${process.pid}.tmp`;
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(temp, JSON.stringify({ contract: MEASURE_CACHE_CONTRACT, measurements }));
    fs.renameSync(temp, file);
  } catch {
    // Cache write failure is non-fatal.
    try {
      fs.rmSync(temp, { force: true });
    } catch {
      // best effort
    }
  }
}

/**
 * How long a claim may outlive its session before another session takes it over,
 * and how long a waiting session waits for a claim holder's entries before
 * measuring itself. Both bound the coordination, never the truth: a session that
 * outlives them measures, which is the answer the cache only accelerates.
 */
const CLAIM_STALE_MS = 5 * 60 * 1000;
const CLAIM_WAIT_MS = 45000;
const CLAIM_POLL_MS = 250;

function sleep(ms: number): Promise<void> {
  return new Promise((settle) => setTimeout(settle, ms));
}

/**
 * The measurement seam: one measurement per distinct corpus a range holds, plus
 * one for the working tree. A declared event the check re-measures on every push
 * is the cost the compaction threshold is set against, so the count is explicit
 * — and it is keyed by the pair of directory trees the reader walks, never by the
 * sha, because a commit that moves a file the reader never opens cannot move the
 * corpus. The persistent cache carries the same keys across runs, so a second
 * push pays only the corpora it added.
 */
function measurer(root: string, options: { cache?: boolean } = {}): Measurer {
  const trees = new Map<string, Counts>();
  const bySha = new Map<string, string | null>();
  const session = createMeasureSession(root);
  // A sweep asks for the same commit through several legs — the batch, then the
  // per-commit read the graph walk does — and a full sha is already its own
  // answer: one `rev-parse` per distinct name, never one per question.
  const resolved = new Map<string, string | null>();
  const resolve = (ref: string): string | null => {
    if (resolved.has(ref)) return resolved.get(ref) ?? null;
    const sha = resolveCommit(root, ref);
    resolved.set(ref, sha);
    if (sha !== null) resolved.set(sha, sha);
    return sha;
  };
  let worktree: Counts | null = null;
  const useCache = options.cache !== false;
  const cacheFile = useCache ? measurementCachePath(root) : null;
  const scanner = useCache ? scannerDigest() : null;
  const persistentCache: Map<string, Counts> = useCache && cacheFile !== null ? readMeasurements(cacheFile, scanner as string) : new Map();
  const pending = new Map<string, Counts>();

  /**
   * The claim on this clone's measurements: a directory beside the cache, whose
   * creation is atomic on every filesystem this runs on. It exists so the
   * sessions sharing a clone measure a corpus once instead of once each — the
   * first to claim it measures, the rest wait for the entries it publishes. A
   * claim older than `CLAIM_STALE_MS` belongs to a session that died and is taken
   * over; a claim the filesystem refuses is no claim at all, so the caller
   * measures — coordination is an optimization and never becomes a gate failure.
   */
  const claimPath = cacheFile === null ? null : `${cacheFile}.claim`;
  /** One takeover attempt, never a recursion: a stale claim is removed and the
   *  claim retried once, and anything the filesystem will not hand over — a
   *  stray file where the directory belongs, an entry this process cannot stat
   *  or remove — falls through to `true`, so the caller measures. The unbounded
   *  takeover behind a stray entry broke the contract above (external verify
   *  A2: it hung the run under bun and overflowed the stack under node). */
  const claim = () => {
    if (claimPath === null) return true;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        fs.mkdirSync(path.dirname(claimPath), { recursive: true });
        fs.mkdirSync(claimPath);
        return true;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") return true;
        let stale = false;
        try {
          stale = Date.now() - fs.statSync(claimPath).mtimeMs > CLAIM_STALE_MS;
        } catch {
          return true;
        }
        if (!stale) return false;
        try {
          fs.rmdirSync(claimPath);
        } catch {
          return true;
        }
      }
    }
    return false;
  };
  const release = () => {
    if (claimPath === null) return;
    try {
      fs.rmdirSync(claimPath);
    } catch {
      // A claim another session already took over is not this one's to remove.
    }
  };
  /** Pick up whatever a claim holder published while this session waited. */
  const absorb = () => {
    if (cacheFile === null) return;
    for (const [key, counts] of readMeasurements(cacheFile, scanner as string)) {
      if (!trees.has(key)) trees.set(key, counts);
    }
  };

  const hit = (key: string | null): Counts | undefined => {
    const name = String(key);
    if (trees.has(name)) return trees.get(name);
    if (persistentCache.has(name)) {
      trees.set(name, persistentCache.get(name) as Counts);
      return trees.get(name);
    }
    return undefined;
  };
  const remember = (key: string | null, counts: Counts): void => {
    const name = String(key);
    trees.set(name, counts);
    if (useCache) pending.set(name, counts);
  };

  return {
    commit(sha: string): Counts {
      const commitSha = resolve(sha);
      if (commitSha === null) throw new Error(`${sha} does not resolve to a commit`);
      let key = bySha.get(commitSha);
      if (key === undefined) {
        key = measurementKey(root, commitSha);
        bySha.set(commitSha, key);
      }
      const cached = hit(key);
      if (cached !== undefined) return cached;
      const counts = session.at(commitSha);
      remember(key, counts);
      this.scans.push(commitSha);
      return counts;
    },

    /** The attribution leg's per-file reader, over the run's own session so a
     *  refused commit's blob and parse caches are reused, never re-fetched
     *  (issue #884). Only the failure path calls it. */
    findingsByFile(rev: string): Map<string, number> {
      return session.findingsByFile(rev);
    },

    /** Measure every corpus a batch of commits holds, on a worker pool. Returns
     *  a map of commit → counters, one entry per commit asked for. */
    async batchMeasure(shas: string[], concurrency: number = MEASURE_WORKERS): Promise<Map<string, Counts>> {
      const commits = [...new Set(shas.map((sha) => resolve(sha)).filter((sha): sha is string => sha !== null))];
      const keys = measurementKeys(root, commits);
      const wanted = new Map<string, { key: string | null; commit: string }>();
      for (const sha of commits) {
        const key = keys.get(sha) ?? null;
        bySha.set(sha, key);
        if (hit(key) !== undefined) continue;
        if (!wanted.has(String(key))) wanted.set(String(key), { key, commit: sha });
      }
      const measurerApi = this;
      if (wanted.size === 0) {
        measurerApi.flush?.();
        return new Map();
      }

      // Wait for the claim when another session holds it: its entries are this
      // session's measurements, and paying the same sweep beside it is the cost
      // issue #882 records.
      let held = claim();
      const deadline = Date.now() + CLAIM_WAIT_MS;
      while (!held && Date.now() < deadline) {
        await sleep(CLAIM_POLL_MS);
        absorb();
        for (const [name, task] of [...wanted]) if (hit(task.key) !== undefined) wanted.delete(name);
        if (wanted.size === 0) break;
        held = claim();
      }
      try {
        if (wanted.size === 0) {
          measurerApi.flush?.();
          return new Map<string, Counts>();
        }
        const tasks = [...wanted.values()];
        const measured = await measureWithPool(root, tasks as unknown as MeasureTask[], concurrency);
        for (const { key, commit, counts } of measured) {
          remember(key, counts);
          measurerApi.scans.push(commit);
        }
        measurerApi.flush?.();
        return new Map(measured.map((entry) => [entry.commit, entry.counts]));
      } finally {
        if (held) release();
      }
    },

    /** Publish what this run measured, once per sweep: merged into the clone's
     *  cache and renamed into place. A delta leg that already measured a commit
     *  leaves it pending here, so the flush covers those entries too. */
    flush() {
      if (cacheFile === null || pending.size === 0) return;
      writeMeasurements(cacheFile, pending, scanner as string);
      pending.clear();
    },

    worktree(): Counts {
      worktree ??= measureWorktree(root);
      return worktree;
    },
    scans: [],
    get worktreeScans(): number {
      return worktree === null ? 0 : 1;
    },
  };
}

/**
 * The pushed range, as a decision: `base — before — after`. A delta whose
 * `before` is not at or after the integrated base has already been counted by
 * that base — a shim the sum refuses, named here per file so the refusal is
 * attributable. An `after` outside the range declares an event this push does
 * not carry.
 */
export function rangeFault(root: string, before: string, after: string, base: string | undefined, boundary: string | undefined): string | null {
  const reachable = (ancestor: string, descendant: string): boolean => isAncestor(root, ancestor, descendant);
  if (!reachable(before, after)) {
    return "the range runs backwards — `before` must be an ancestor of `after`, because a delta measures the events between them";
  }
  if (base !== undefined && !reachable(base, before)) {
    return "the event is already inside the integrated base — a delta declares the events this push adds, never one the base already counts";
  }
  if (boundary !== undefined && after !== boundary && !reachable(after, boundary) && !reachable(before, boundary)) {
    return "is off your branch — the declared event never reached this push";
  }
  return null;
}

function counters(corpus: { findings: unknown[]; reviewMarks: number }): Counts {
  return {
    findings: corpus.findings.length,
    reviewMarks: corpus.reviewMarks,
  };
}

/**
 * Issue #884's attribution leg: the carrier file(s) whose open-finding count
 * moved between a refused commit and its first parent — the authoring path the
 * unit grew without declaring a delta. `findingsByFile` is the measurer's (or a
 * measure session's) per-file reader, so the attribution reuses the run's blob
 * and parse caches instead of re-fetching. Returns the moved files sorted by
 * path, each `{ file, delta }` with the signed change in its open-finding count.
 *
 * `[]` when nothing can be attributed — the parent does not resolve, the commit
 * is a root, or the movement was not in finding rows (a review-marks-only move
 * attributes to nothing). The refusal stands either way: this is additive prose
 * on the existing line, never a second verdict and never a way to turn a refusal
 * into a pass.
 */
export function attributeMovement(root: string, sha: string, findingsByFile: (rev: string) => Map<string, number>): { file: string; delta: number }[] {
  try {
    const parent = resolveCommit(root, `${sha}^`);
    const child = findingsByFile(sha);
    const before = parent === null ? new Map<string, number>() : findingsByFile(parent);
    const files = new Set([...child.keys(), ...before.keys()]);
    const moved: { file: string; delta: number }[] = [];
    for (const file of files) {
      const delta = (child.get(file) ?? 0) - (before.get(file) ?? 0);
      if (delta !== 0) moved.push({ file, delta });
    }
    moved.sort((a, b) => a.file.localeCompare(b.file));
    return moved;
  } catch {
    return [];
  }
}

/** The `file:line` a carrier row parses from — the digest's own text. */
function rowDigestsAt(root: string, rev: string, rel: string): Set<string> | null {
  const resolved = resolveCommit(root, rev);
  if (resolved === null) return null;
  const blob = gitOut(root, ["show", `${resolved}:${rel}`]);
  if (blob === null) return null;
  const digests = new Set<string>();
  for (const line of blob.split("\n")) {
    if (line.startsWith("|")) digests.add(digestOf(line));
  }
  return digests;
}

/**
 * Reproduce one declared delta by measuring the scanner at its own two commits.
 * A delta the measurement does not confirm is refused naming both numbers.
 */
export function verifyDelta(root: string, delta: CorpusDelta, { file = delta.file ?? "<inline>", before, after, measure }: { file?: string; before?: string; after?: string; measure?: Measurer } = {}): { ok: boolean; reason?: string; measured?: Counts } {
  const scan = measure ?? measurer(root);
  const beforeSha = resolveCommit(root, delta.before);
  if (beforeSha === null) return { ok: false, reason: `${file}: "${delta.before}" does not resolve to a commit` };
  const afterSha = resolveCommit(root, delta.after);
  if (afterSha === null) return { ok: false, reason: `${file}: "${delta.after}" does not resolve to a commit` };
  const baseline = before === undefined ? null : resolveCommit(root, before);
  const boundary = after === undefined ? null : resolveCommit(root, after);
  if ((before !== undefined && baseline === null) || (after !== undefined && boundary === null)) {
    return { ok: false, reason: `${file}: the check's own range does not resolve` };
  }
  const range = rangeFault(root, beforeSha, afterSha, baseline ?? undefined, boundary ?? undefined);
  if (range !== null) return { ok: false, reason: `${file}: ${range}` };

  let measured: Counts;
  try {
    const start = scan.commit(beforeSha);
    const end = scan.commit(afterSha);
    measured = { findings: end.findings - start.findings, reviewMarks: end.reviewMarks - start.reviewMarks };
  } catch (error) {
    return { ok: false, reason: `${file}: ${(error as Error).message}` };
  }
  for (const counter of COUNTERS as readonly (keyof Counts)[]) {
    if (measured[counter] !== delta.counts[counter]) {
      return {
        ok: false,
        reason: `${file}: the counter "${counter}" declares ${delta.counts[counter]} but the scanner measures ${measured[counter]} between ${delta.before.slice(0, 7)} and ${delta.after.slice(0, 7)}`,
      };
    }
  }
  for (const row of delta.rowDigests) {
    const digests = rowDigestsAt(root, delta.after, row.file);
    if (digests === null) return { ok: false, reason: `${file}: the row digest names ${row.file}, which ${delta.after.slice(0, 7)} does not carry` };
    if (!digests.has(row.digest)) {
      return { ok: false, reason: `${file}: the digest ${row.digest} does not match any row of ${row.file} at ${delta.after.slice(0, 7)}` };
    }
  }
  return { ok: true, measured };
}

function isAncestor(root: string, sha: string, descendant: string): boolean {
  return git(root, ["merge-base", "--is-ancestor", sha, descendant]).status === 0;
}

/** Every commit in `from..to`, oldest first, with its parents — the graph the
 *  realized-delta walk runs down. Reverse topological order guarantees a parent
 *  is visited before its children. */
function commitGraph(root: string, from: string, to: string): CommitGraphNode[] {
  const text = gitOut(root, ["rev-list", "--reverse", "--topo-order", "--parents", `${from}..${to}`]);
  if (text === null) throw new Error(`git rev-list ${from}..${to} failed`);
  return text
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [sha, ...parents] = line.split(" ");
      return { sha, parents };
    });
}

/** The two counters as one comparable cell run, so a refusal reads like the
 *  verdict block instead of a JSON dump. */
function counterCells(counts: Counts): string {
  return COUNTERS.map((counter) => `${counter} ${counts[counter as keyof Counts]}`).join(" · ");
}

/**
 * The per-commit leg (issue #818): the arithmetic the head invariant asserts,
 * asked at every commit of the verification range instead of only at its ends.
 *
 * At a commit the carrier accounts for `base.counts` plus every declared delta
 * whose `after` that commit already carries — the same `base + Σ deltas` the
 * head leg compares, evaluated down the parent graph so a movement is visible
 * at the commit that made it. A `−1` and a `+1` that cancel therefore refuse at
 * the `−1`, which is exactly the case two endpoint comparisons cannot see.
 *
 * `from` is compared too: when it is the carrier's own base, that comparison is
 * the leg that a base frozen with post-hoc counts fails at its own sha.
 */
export async function sweepRange({ root, from, to, baseCounts, deltas, measure }: { root: string; from: string; to: string; baseCounts: Counts; deltas: CorpusDelta[]; measure: Measurer }): Promise<{ failures: string[]; commits: number; offLineage: string[] }> {
  const failures: string[] = [];
  const realizedBefore = new Set<number>();
  const afterIndex = new Map<string, number[]>();
  deltas.forEach((delta, index) => {
    const after = resolveCommit(root, delta.after);
    // An unresolvable `after` is already refused by the delta's own leg; the
    // sweep never invents a second verdict for it.
    if (after === null) return;
    if (isAncestor(root, after, from)) realizedBefore.add(index);
    const indexes = afterIndex.get(after) ?? [];
    indexes.push(index);
    afterIndex.set(after, indexes);
  });

  const realizedBy = new Map<string, Set<number>>([[from, realizedBefore]]);
  const graph = commitGraph(root, from, to);
  const offLineage: string[] = [];
  
  // Batch-measure all commits in parallel before walking the graph
  const allShas = [from, ...graph.map(c => c.sha)];
  if (measure.batchMeasure) {
    await measure.batchMeasure(allShas, 4); // 4 concurrent workers
  }
  
  const compare = (sha: string, realized: Set<number>): void => {
    const expected: Counts = { findings: baseCounts.findings, reviewMarks: baseCounts.reviewMarks };
    for (const index of realized) {
      expected.findings += deltas[index].counts.findings;
      expected.reviewMarks += deltas[index].counts.reviewMarks;
    }
    const measured = measure.commit(sha);
    if (!measured) {
      failures.push(`${sha.slice(0, 7)}: measurement failed — commit not in cache`);
      return;
    }
    if (COUNTERS.every((counter) => expected[counter as keyof Counts] === measured[counter as keyof Counts])) return;
    // Issue #884: name the authoring path — the carrier file(s) whose open-finding
    // count moved at this commit — so the refusal points at the table that owes the
    // declaration. Additive: an unattributable movement keeps the current text.
    const moved = attributeMovement(root, sha, (rev) => measure.findingsByFile(rev));
    const attribution =
      moved.length === 0
        ? ""
        : `; the authoring path: ${moved.map((row) => `${row.file} ${row.delta > 0 ? "+" : ""}${row.delta}`).join(", ")} (open finding rows at this commit vs its parent)`;
    failures.push(
      `${sha.slice(0, 7)}: the scanner measures ${counterCells(measured)} but the carrier accounts for ${counterCells(expected)} at this commit (the base plus every declared delta realized by it) — a corpus movement no delta declared${attribution}`,
    );
  };
  
  compare(from, realizedBefore);
  for (const { sha, parents } of graph) {
    const realized = new Set<number>(realizedBefore);
    for (const parent of parents) {
      for (const index of realizedBy.get(parent) ?? []) realized.add(index);
    }
    for (const index of afterIndex.get(sha) ?? []) realized.add(index);
    realizedBy.set(sha, realized);
    // Issue #910: who owes the frozen base's arithmetic. A commit that does not
    // descend from `from` entered this range through a merge from a lineage cut
    // before the base was frozen, so it never saw those counts and the
    // comparison is meaningless for it — the refusal would name a corpus
    // movement that never happened. The propagation above stays whole, so a
    // delta realized on that side branch still counts at the merge that brings
    // it in; only the judgment is lineage-bound. The branch is judged against
    // **its own** expectation — the corpus at the point it diverged — which
    // keeps #818's leg: a real movement inside the merged branch, including a
    // cancelling pair, still refuses. An unresolvable divergence point reports
    // nothing rather than refusing on a guess.
    if (!isAncestor(root, from, sha)) {
      offLineage.push(sha);
      const common = gitOut(root, ["merge-base", from, sha]);
      const baseline = common === null ? null : measure.commit(common);
      if (baseline !== null) {
        const expectedOff: Counts = { findings: baseline.findings, reviewMarks: baseline.reviewMarks };
        // Issue #930: the off-lineage branch owes only what its own lineage
        // moved. `realized` is seeded with `realizedBefore` — the deltas the
        // base lineage already realized — and `baseline` is the corpus at the
        // divergence point, which already carries every delta realized there:
        // adding the seed again phantom-counts a movement the branch never
        // made (and double-counts a seed whose `after` predates the divergence
        // point). A delta counts here only when its `after` sits inside the
        // branch's side of the cut — an ancestor of `sha` that is NOT an
        // ancestor of `common` (an in-range delta always qualifies).
        for (const index of realized) {
          const after = resolveCommit(root, deltas[index].after);
          if (after !== null && isAncestor(root, after, sha) && !isAncestor(root, after, common as string)) {
            expectedOff.findings += deltas[index].counts.findings;
            expectedOff.reviewMarks += deltas[index].counts.reviewMarks;
          }
        }
        const measuredOff = measure.commit(sha);
        if (measuredOff !== null && !COUNTERS.every((counter) => expectedOff[counter as keyof Counts] === measuredOff[counter as keyof Counts])) {
          failures.push(
            `${sha.slice(0, 7)}: the scanner measures ${counterCells(measuredOff)} but the branch's divergence point ${String(common).slice(0, 7)} accounts for ${counterCells(expectedOff)} — a corpus movement inside the merged branch that no delta declared`,
          );
        }
      }
      continue;
    }
    compare(sha, realized);
  }
  return { failures, commits: graph.length + 1, offLineage };
}

/**
 * The whole check. `base` bounds the undeclared-change rule: a corpus change in
 * `base..HEAD` that no delta declared is refused. The carrier is read from the
 * working tree, so the check judges what the push would publish.
 * 
 * When `ci` is true, skips the per-commit sweep and verifies only endpoints.
 */
export async function checkCorpusDeltas({ root = process.cwd(), base, measure, ci = false }: CheckOptions = {}): Promise<CheckResult> {
  const carrier = readCarrier(root);
  const failures: string[] = [...carrier.failures];
  const scan = measure ?? measurer(root);
  const baseSha = carrier.base === null ? null : resolveCommit(root, carrier.base.sha);
  if (carrier.base !== null && baseSha === null) {
    failures.push(`${CARRIER}/base.json: the base commit ${carrier.base.sha.slice(0, 7)} does not resolve in this history`);
  }
  const rangeStart = base === undefined ? baseSha : resolveCommit(root, base);
  if (base !== undefined && rangeStart === null) {
    failures.push(`the range base "${base}" does not resolve to a commit`);
  }
  const rangeEnd = resolveCommit(root, "HEAD");

  for (const delta of carrier.deltas) {
    // The shim leg binds to the carrier's own base — the integrated state the
    // deltas declare against — never to the push range: on an update push the
    // hook's base is the remote tip, and every delta already published there
    // predates it. A delta the carrier's base already counts is the shim the
    // rule refuses; a delta the push already published is history.
    const verdict = verifyDelta(root, delta, { file: delta.file, before: baseSha ?? undefined, after: rangeEnd ?? undefined, measure: scan });
    if (!verdict.ok) failures.push(verdict.reason as string);
  }

  let expectation: Counts | null = null;
  let measured: Counts | null = null;
  let swept: { from: string; to: string; commits: number; offLineage: number } | null = null;
  if (carrier.base !== null && rangeStart !== null) {
    expectation = expectationFrom(carrier.base.counts, carrier.deltas);
    try {
      measured = scan.worktree();
    } catch (error) {
      failures.push(`the measurement failed: ${(error as Error).message}`);
    }
  }
  if (expectation !== null && measured !== null) {
    for (const counter of COUNTERS as readonly (keyof Counts)[]) {
      if (expectation[counter] !== measured[counter]) {
        failures.push(
          `${CARRIER}: "${counter}" declares ${expectation[counter]} (base ${(carrier.base as CarrierBase).counts[counter as keyof Counts]} + Σ deltas ${expectation[counter] - (carrier.base as CarrierBase).counts[counter as keyof Counts]}) but the scanner measures ${measured[counter]} — a corpus change with no declared delta`,
        );
      }
    }
  }

  // The per-commit leg (issue #818). The range starts at the later of the push
  // base and the carrier's own base: a commit the frozen base already counts is
  // the base's own history, never an event this push owes a declaration for.
  // Skipped in CI mode (--ci flag) for speed.
  if (!ci && carrier.base !== null && baseSha !== null && rangeStart !== null && rangeEnd !== null) {
    const from = isAncestor(root, baseSha, rangeStart) ? rangeStart : baseSha;
    try {
      const sweep = await sweepRange({ root, from, to: rangeEnd, baseCounts: carrier.base.counts, deltas: carrier.deltas, measure: scan });
      failures.push(...sweep.failures);
      swept = { from, to: rangeEnd, commits: sweep.commits, offLineage: sweep.offLineage.length };
    } catch (error) {
      failures.push(`the sweep failed: ${(error as Error).message}`);
    }
  }

  return {
    contract: CORPUS_DELTA_CONTRACT,
    ok: failures.length === 0,
    base: carrier.base === null ? null : carrier.base.sha,
    range: rangeStart === null ? null : { from: rangeStart, to: rangeEnd },
    swept,
    counts: { expectations: expectation, measured, deltas: declaredSum(carrier.deltas) },
    files: carrier.files,
    scans: scan.scans ?? [],
    worktreeScans: scan.worktreeScans ?? 0,
    failures,
  };
}

function parseArgs(argv: string[]): CliOptions {
  const opts: CliOptions = { check: false, base: undefined, root: process.cwd(), json: false, ci: false, refreeze: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--check") opts.check = true;
    else if (arg === "--json") opts.json = true;
    else if (arg === "--ci") opts.ci = true;
    else if (arg === "--refreeze") opts.refreeze = true;
    else if (arg === "--base") {
      const value = argv[++i];
      if (value === undefined) throw new UsageError("--base needs a revision");
      opts.base = value;
    } else if (arg === "--root") {
      const value = argv[++i];
      if (value === undefined) throw new UsageError("--root needs a directory");
      opts.root = path.resolve(value);
    } else if (arg === "--remote") {
      // The gate's pushBase shape (issue #546): the remote the push targets.
      // The corpus pin is remote-agnostic — parsed for the registry's uniform
      // shape, never read.
      const value = argv[++i];
      if (value === undefined) throw new UsageError("--remote needs a remote name");
    } else throw new UsageError(`unknown argument: ${arg}`);
  }
  return opts;
}

function printBlock(payload: CheckResult): string {
  const { counts } = payload;
  const line = (label: string, value: unknown): string => `${label}: ${value === null ? "n/a" : value}`;
  const lines = [
    `${CORPUS_DELTA_CONTRACT} — declared-delta corpus pins`,
    line("base", payload.base === null ? null : payload.base.slice(0, 7)),
    line("deltas", payload.files.length),
    line("expectation", counts.expectations === null ? null : COUNTERS.map((c) => `${c} ${(counts.expectations as Counts)[c as keyof Counts]}`).join(" · ")),
    line("measured", counts.measured === null ? null : COUNTERS.map((c) => `${c} ${(counts.measured as Counts)[c as keyof Counts]}`).join(" · ")),
    line(
      "swept",
      payload.swept === null
        ? null
        : `${payload.swept.commits} commit(s) ${payload.swept.from.slice(0, 7)}..${payload.swept.to.slice(0, 7)}`,
    ),
    ...(payload.swept !== null && payload.swept.offLineage > 0
      ? [line("off-lineage", `${payload.swept.offLineage} commit(s) joined the range from a cut older than the base — measured, not judged`)]
      : []),
  ];
  for (const failure of payload.failures) lines.push(`${REJECTION} ${failure}`);
  lines.push(`verdict: ${payload.ok ? "PASS" : "FAIL"}`);
  return `${lines.join("\n")}\n`;
}

/** Re-freeze the carrier base at HEAD with current counts. */
export function refreezeCarrier(root: string): { sha: string; counts: Counts } {
  const headSha = resolveCommit(root, "HEAD");
  if (headSha === null) throw new Error("HEAD does not resolve to a commit");
  
  const counts = measureWorktree(root);
  const baseData = {
    contract: CORPUS_DELTA_CONTRACT,
    sha: headSha,
    counts,
  };
  
  const basePath = path.join(root, CARRIER, "base.json");
  fs.mkdirSync(path.dirname(basePath), { recursive: true });
  fs.writeFileSync(basePath, JSON.stringify(baseData, null, 2) + "\n");
  
  // Remove all deltas since they're now part of the base, but keep the directory
  const deltasDir = path.join(root, CARRIER, "deltas");
  if (fs.existsSync(deltasDir)) {
    fs.rmSync(deltasDir, { recursive: true, force: true });
  }
  fs.mkdirSync(deltasDir, { recursive: true });
  fs.writeFileSync(path.join(deltasDir, ".gitkeep"), "");
  
  return { sha: headSha, counts };
}

async function main(): Promise<void> {
  let opts: CliOptions;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (error) {
    if (error instanceof UsageError) {
      process.stderr.write(`${(error as Error).message}\n${USAGE}\n`);
      process.exitCode = 2;
      return;
    }
    throw error;
  }
  
  if (opts.refreeze) {
    const result = refreezeCarrier(opts.root);
    process.stdout.write(`Re-froze carrier base at ${result.sha.slice(0, 7)} with counts: findings=${result.counts.findings}, reviewMarks=${result.counts.reviewMarks}\n`);
    process.exitCode = 0;
    return;
  }
  
  const payload = await checkCorpusDeltas({ root: opts.root, base: opts.base, ci: opts.ci });
  process.stdout.write(opts.json ? `${JSON.stringify(payload, null, 2)}\n` : printBlock(payload));
  process.exitCode = payload.ok ? 0 : 1;
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
