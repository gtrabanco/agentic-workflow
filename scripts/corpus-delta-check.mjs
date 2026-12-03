#!/usr/bin/env node
/**
 * corpus-delta-check.mjs — the declared-delta corpus pins (issue #799).
 *
 * The findings corpus was pinned by a frozen exact-equal block: every unit that
 * persisted, folded or reviewed findings re-pinned the same numbers, so two
 * units in flight rewrote the same lines of `scripts/findings-corpus.test.mjs`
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
 *       `scripts/findings-corpus.test.mjs` and verified here on every push.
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
 *     and the measurement disagree.
 *
 * The scanner is `packages/agentic-workflow/src/findings-corpus/index.mjs`, the
 * same module the pin test and the repository's `findings-corpus` command use:
 * one reader, never a second copy of the grammar. Read-only; it writes nothing.
 *
 * usage: corpus-delta-check [--check] [--base <rev>] [--root <dir>] [--json]
 *
 * stdout: the verdict block (or the JSON payload), then a typed refusal line per
 * finding. exit: 0 pass · 1 refused · 2 usage. `--base` names the push range's
 * base; without it the whole history down to the base's own commit is covered.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { buildCorpus, digestOf } from "../packages/agentic-workflow/src/findings-corpus/index.mjs";

export const CORPUS_DELTA_CONTRACT = "corpus-delta@1";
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

const USAGE = `usage: corpus-delta-check [--check] [--base <rev>] [--root <dir>] [--json]

  --check       verify the carrier against the tree (the only mode; kept for the
                gate registry's uniform shape)
  --base <rev>  the push range's base — the interval the undeclared-change rule
                covers (default: the carrier base's own commit)
  --root <dir>  the checkout to read (default: the working directory)
  --json        one JSON object instead of the verdict block

stdout: the verdict block, then one "CORPUS DELTA REJECTION —" line per finding.
exit: 0 pass · 1 refused · 2 usage`;

class UsageError extends Error {}

function git(root, args) {
  return spawnSync("git", ["-C", root, ...args], { encoding: "utf8", maxBuffer: GIT_MAX_BUFFER });
}

function gitOut(root, args) {
  const result = git(root, args);
  return result.status === 0 ? result.stdout.replace(/\n$/, "") : null;
}

/** The full sha a reference names, or `null` when the history cannot resolve it. */
function resolveCommit(root, ref) {
  if (typeof ref !== "string" || ref === "") return null;
  const out = gitOut(root, ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);
  return out && FULL_SHA.test(out) ? out : null;
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** A counter block: exactly the pinned keys, each a non-negative integer. */
function countsFault(counts, what) {
  if (!isObject(counts)) return `${what} is not an object`;
  for (const key of Object.keys(counts)) {
    if (!COUNTERS.includes(key)) return `${what} carries the unknown counter "${key}" (closed set: ${COUNTERS.join(", ")})`;
  }
  for (const key of COUNTERS) {
    if (!(key in counts)) return `${what} is missing the counter "${key}"`;
    if (!Number.isInteger(counts[key]) || counts[key] < 0) return `${what}.${key} is not a non-negative integer`;
  }
  return null;
}

/**
 * The delta grammar, fail-closed. Returns `{ ok: true, delta }` with the closed
 * fields normalized, or `{ ok: false, reason }` naming the file and the field.
 */
export function validateDelta(payload, { file = "<inline>" } = {}) {
  const refuse = (reason) => ({ ok: false, reason: `${file}: ${reason}` });
  if (!isObject(payload)) return refuse("the delta is not a JSON object");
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
  if (typeof payload.unit !== "string" || payload.unit === "") return refuse('the field "unit" is not a non-empty string');
  if (!EVENTS.includes(payload.event)) return refuse(`the event "${payload.event}" is outside the closed set (${EVENTS.join(", ")})`);
  for (const field of ["before", "after"]) {
    if (typeof payload[field] !== "string" || payload[field] === "") return refuse(`the field "${field}" is not a non-empty string`);
  }
  const counts = countsFault(payload.counts, "the field \"counts\"");
  if (counts !== null) return refuse(counts);
  const digests = payload.rowDigests ?? [];
  if (!Array.isArray(digests)) return refuse('the field "rowDigests" is not an array');
  for (const row of digests) {
    if (!isObject(row) || typeof row.file !== "string" || typeof row.digest !== "string" || row.digest === "") {
      return refuse('a "rowDigests" entry is not a { file, digest } pair of non-empty strings');
    }
  }
  if (typeof payload.rationale !== "string" || payload.rationale.trim() === "") {
    return refuse('the field "rationale" is empty — a delta records why the corpus moved');
  }
  return {
    ok: true,
    delta: {
      contract: payload.contract,
      unit: payload.unit,
      event: payload.event,
      before: payload.before,
      after: payload.after,
      counts: { findings: payload.counts.findings, reviewMarks: payload.counts.reviewMarks },
      rowDigests: digests.map((row) => ({ file: row.file, digest: row.digest })),
      rationale: payload.rationale,
    },
  };
}

/**
 * The filename owns `(unit, event, ordinal)` — the disjointness that makes two
 * concurrent units unable to write the same file. Returns the fault, or `null`.
 */
export function deltaNameFault(file, { unit, event, ordinal }) {
  const match = NAME_SHAPE.exec(file);
  if (match === null) return `${file}: the name is not <YYYYMMDD>-<unit>-<event>-<n>.json`;
  const [, , nameUnit, nameEvent, nameOrdinal] = match;
  if (nameUnit !== unit) return `${file}: the name carries the unit "${nameUnit}" but the delta declares "${unit}"`;
  if (nameEvent !== event) return `${file}: the name carries the event "${nameEvent}" but the delta declares "${event}"`;
  if (Number(nameOrdinal) !== ordinal) return `${file}: the name carries the ordinal ${nameOrdinal} but the file sorts at ${ordinal}`;
  return null;
}

/** The declared deltas summed per counter. */
export function declaredSum(deltas) {
  const sum = { findings: 0, reviewMarks: 0 };
  for (const delta of deltas) {
    for (const counter of COUNTERS) sum[counter] += delta.counts[counter] ?? 0;
  }
  return sum;
}

/** The computed pin: the frozen base plus every declared delta. */
export function expectationFrom(baseCounts, deltas) {
  const sum = declaredSum(deltas);
  const expected = {};
  for (const counter of COUNTERS) expected[counter] = (baseCounts[counter] ?? 0) + sum[counter];
  return expected;
}

/**
 * The carrier as it stands on disk: the base and the validated deltas, sorted by
 * filename so the reading order is the one the repository shows.
 */
export function readCarrier(root) {
  const dir = path.join(root, CARRIER);
  const baseFile = path.join(dir, "base.json");
  const failures = [];
  let base = null;
  if (!fs.existsSync(baseFile)) {
    failures.push(`${CARRIER}/base.json: the base is missing — the corpus pin has no frozen starting point`);
  } else {
    let payload;
    try {
      payload = JSON.parse(fs.readFileSync(baseFile, "utf8"));
    } catch (error) {
      failures.push(`${CARRIER}/base.json: not JSON (${error.message})`);
    }
    if (payload !== undefined) {
      if (!isObject(payload)) {
        failures.push(`${CARRIER}/base.json: not a JSON object`);
      } else if (payload.contract !== CORPUS_DELTA_CONTRACT) {
        failures.push(`${CARRIER}/base.json: the contract "${payload.contract}" is not ${CORPUS_DELTA_CONTRACT}`);
      } else if (typeof payload.sha !== "string" || !FULL_SHA.test(payload.sha)) {
        failures.push(`${CARRIER}/base.json: "sha" is not a full commit sha`);
      } else {
        const fault = countsFault(payload.counts, `${CARRIER}/base.json: the field "counts"`);
        if (fault !== null) failures.push(fault);
        else base = { contract: payload.contract, sha: payload.sha, counts: { findings: payload.counts.findings, reviewMarks: payload.counts.reviewMarks } };
      }
    }
  }

  const deltasDir = path.join(dir, "deltas");
  const names = fs.existsSync(deltasDir)
    ? fs.readdirSync(deltasDir).filter((name) => name.endsWith(".json")).sort()
    : [];
  const deltas = [];
  names.forEach((file, index) => {
    const ordinal = index + 1;
    let payload;
    try {
      payload = JSON.parse(fs.readFileSync(path.join(deltasDir, file), "utf8"));
    } catch (error) {
      failures.push(`${file}: not JSON (${error.message})`);
      return;
    }
    const verdict = validateDelta(payload, { file });
    if (!verdict.ok) {
      failures.push(verdict.reason);
      return;
    }
    const nameFault = deltaNameFault(file, {
      unit: verdict.delta.unit,
      event: verdict.delta.event,
      ordinal,
    });
    if (nameFault !== null) {
      failures.push(nameFault);
      return;
    }
    deltas.push({ file, ...verdict.delta });
  });
  return { base, deltas, failures, files: names };
}

/**
 * The corpus counters measured at one commit. `git archive <sha> docs` writes
 * that commit's documentation tree to a temp dir and the real scanner reads it,
 * so a historical measurement is the scanner's own answer, never a re-derivation.
 * `now` (the working tree) is measured in place, which is what the pin asserts.
 */
export function measureAt(root, before, after) {
  const measureCommit = (rev) => {
    const resolved = resolveCommit(root, rev);
    if (resolved === null) throw new Error(`${rev} does not resolve to a commit`);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "corpus-delta-archive-"));
    try {
      const archive = spawnSync("bash", ["-c", `git -C "$0" archive "$1" docs | tar -x -C "$2"`, root, resolved, dir], {
        encoding: "utf8",
        maxBuffer: GIT_MAX_BUFFER,
      });
      if (archive.status !== 0) throw new Error(`git archive ${resolved} failed: ${(archive.stderr || "").trim()}`);
      return counters(buildCorpus(dir, { resolveFold: () => null }));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };
  const start = measureCommit(before);
  const end = measureCommit(after);
  return {
    declared: { findings: end.findings - start.findings, reviewMarks: end.reviewMarks - start.reviewMarks },
    now: counters(buildCorpus(root, { resolveFold: () => null })),
    at: { before: start, after: end },
  };
}

function counters(corpus) {
  return {
    findings: corpus.findings.length,
    reviewMarks: corpus.reviewMarks,
  };
}

/** The `file:line` a carrier row parses from — the digest's own text. */
function rowDigestsAt(root, rev, rel) {
  const resolved = resolveCommit(root, rev);
  if (resolved === null) return null;
  const blob = gitOut(root, ["show", `${resolved}:${rel}`]);
  if (blob === null) return null;
  const digests = new Set();
  for (const line of blob.split("\n")) {
    if (line.startsWith("|")) digests.add(digestOf(line));
  }
  return digests;
}

/**
 * Reproduce one declared delta by measuring the scanner at its own two commits.
 * A delta the measurement does not confirm is refused naming both numbers.
 */
export function verifyDelta(root, delta, { file = delta.file ?? "<inline>", before, after } = {}) {
  const beforeSha = resolveCommit(root, delta.before);
  if (beforeSha === null) return { ok: false, reason: `${file}: "${delta.before}" does not resolve to a commit` };
  const afterSha = resolveCommit(root, delta.after);
  if (afterSha === null) return { ok: false, reason: `${file}: "${delta.after}" does not resolve to a commit` };
  const baseline = before === undefined ? null : resolveCommit(root, before);
  const boundary = after === undefined ? null : resolveCommit(root, after);
  if ((before !== undefined && baseline === null) || (after !== undefined && boundary === null)) {
    return { ok: false, reason: `${file}: the check's own range does not resolve` };
  }
  if (baseline !== null && boundary !== null && !isAncestor(root, beforeSha, baseline)) {
    return { ok: false, reason: `${file}: your branch left out ${delta.before.slice(0, 7)} — a delta commits and pushes in the same breath as the event it declares; integrate it and push again` };
  }
  if (boundary !== null && !isAncestor(root, afterSha, boundary) && afterSha !== boundary) {
    return { ok: false, reason: `${file}: "${delta.after}" is off your branch — the declared event never reached this push` };
  }

  let measured;
  try {
    measured = measureAt(root, delta.before, delta.after).declared;
  } catch (error) {
    return { ok: false, reason: `${file}: ${error.message}` };
  }
  for (const counter of COUNTERS) {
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

function isAncestor(root, sha, descendant) {
  return git(root, ["merge-base", "--is-ancestor", sha, descendant]).status === 0;
}

/**
 * The whole check. `base` bounds the undeclared-change rule: a corpus change in
 * `base..HEAD` that no delta declared is refused. The carrier is read from the
 * working tree, so the check judges what the push would publish.
 */
export function checkCorpusDeltas({ root = process.cwd(), base } = {}) {
  const carrier = readCarrier(root);
  const failures = [...carrier.failures];
  const baseSha = carrier.base === null ? null : resolveCommit(root, carrier.base.sha);
  if (carrier.base !== null && baseSha === null) {
    failures.push(`${CARRIER}/base.json: the base commit ${carrier.base.sha.slice(0, 7)} does not resolve in this history`);
  }
  const rangeStart = base === undefined ? baseSha : resolveCommit(root, base);
  if (base !== undefined && rangeStart === null) {
    failures.push(`the range base "${base}" does not resolve to a commit`);
  }

  for (const delta of carrier.deltas) {
    const verdict = verifyDelta(root, delta, { file: delta.file, before: rangeStart ?? undefined, after: "HEAD" });
    if (!verdict.ok) failures.push(verdict.reason);
  }

  let expectation = null;
  let measured = null;
  if (carrier.base !== null && rangeStart !== null) {
    expectation = expectationFrom(carrier.base.counts, carrier.deltas);
    try {
      measured = measureAt(root, rangeStart, "HEAD").now;
    } catch (error) {
      failures.push(`the measurement failed: ${error.message}`);
    }
  }
  if (expectation !== null && measured !== null) {
    for (const counter of COUNTERS) {
      if (expectation[counter] !== measured[counter]) {
        failures.push(
          `${CARRIER}: "${counter}" declares ${expectation[counter]} (base ${carrier.base.counts[counter]} + Σ deltas ${expectation[counter] - carrier.base.counts[counter]}) but the scanner measures ${measured[counter]} — a corpus change with no declared delta`,
        );
      }
    }
  }

  return {
    contract: CORPUS_DELTA_CONTRACT,
    ok: failures.length === 0,
    base: carrier.base === null ? null : carrier.base.sha,
    range: rangeStart === null ? null : { from: rangeStart, to: resolveCommit(root, "HEAD") },
    counts: { expectations: expectation, measured, deltas: declaredSum(carrier.deltas) },
    files: carrier.files,
    failures,
  };
}

function parseArgs(argv) {
  const opts = { check: false, base: undefined, root: process.cwd(), json: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--check") opts.check = true;
    else if (arg === "--json") opts.json = true;
    else if (arg === "--base") {
      const value = argv[++i];
      if (value === undefined) throw new UsageError("--base needs a revision");
      opts.base = value;
    } else if (arg === "--root") {
      const value = argv[++i];
      if (value === undefined) throw new UsageError("--root needs a directory");
      opts.root = path.resolve(value);
    } else throw new UsageError(`unknown argument: ${arg}`);
  }
  return opts;
}

function printBlock(payload) {
  const { counts } = payload;
  const line = (label, value) => `${label}: ${value === null ? "n/a" : value}`;
  const lines = [
    `${CORPUS_DELTA_CONTRACT} — declared-delta corpus pins`,
    line("base", payload.base === null ? null : payload.base.slice(0, 7)),
    line("deltas", payload.files.length),
    line("expectation", counts.expectations === null ? null : COUNTERS.map((c) => `${c} ${counts.expectations[c]}`).join(" · ")),
    line("measured", counts.measured === null ? null : COUNTERS.map((c) => `${c} ${counts.measured[c]}`).join(" · ")),
  ];
  for (const failure of payload.failures) lines.push(`${REJECTION} ${failure}`);
  lines.push(`verdict: ${payload.ok ? "PASS" : "FAIL"}`);
  return `${lines.join("\n")}\n`;
}

function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (error) {
    if (error instanceof UsageError) {
      process.stderr.write(`${error.message}\n${USAGE}\n`);
      process.exitCode = 2;
      return;
    }
    throw error;
  }
  const payload = checkCorpusDeltas({ root: opts.root, base: opts.base });
  process.stdout.write(opts.json ? `${JSON.stringify(payload, null, 2)}\n` : printBlock(payload));
  process.exitCode = payload.ok ? 0 : 1;
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) main();
