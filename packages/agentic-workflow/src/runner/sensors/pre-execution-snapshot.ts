#!/usr/bin/env node
/**
 * Pre-execution snapshot + receipt sensor — the mechanical half of feature 28.
 *
 * One executable recipe for the three roles that must agree on a digest:
 *
 *   · a reviewer (`review-spec`, `review-plan`) builds the snapshot its verdict
 *     binds to;
 *   · a consumer (`execute-phase`, `audit-pr`, `workflow-status`) re-derives the
 *     digest from the bytes on disk and compares it with the receipt's;
 *   · a test asserts the vocabularies it prints are the published ones.
 *
 * Every value comes from `@gtrabanco/agentic-workflow-schema`, so the CLI cannot
 * drift from the contract it prints. `git hash-object` is NOT a substitute: a
 * snapshot digest is the canonical SHA-256 over the snapshot object, not a git
 * blob id (git blob ids stay the acceptance-manifest convention).
 *
 * Usage
 *   agentic-workflow pre-execution-snapshot build --stage spec|plan --unit <id>
 *        [--dir <artifact-dir>] [--unit-kind feature|fix]
 *        [--artifact-revision <id>] [--source-revision <sha>]
 *        [--parent <64-hex>] [--json <out-file>]
 *   agentic-workflow pre-execution-snapshot verify --stage spec|plan --unit <id>
 *        [--dir <artifact-dir>] [--unit-kind feature|fix] [--receipt <id|64-hex>]
 *        [--parent <64-hex>] [--policy <version>] [--artifact-revision <id>]
 *        [--source-revision <sha>] [--root <repo-root>]
 *   agentic-workflow pre-execution-snapshot claims --unit <id> [--dir <artifact-dir>]
 *        [--emit] [--check] [--root <repo-root>]
 *   agentic-workflow pre-execution-snapshot contract
 *
 * `--root` re-points the repository the two git-backed facts are read from (the
 * default is this script's own checkout). A consumer that senses another repository
 * — `workflow-status` is the one that does — must pass it, or the verifier answers
 * about the wrong tree and a foreign unit's receipts read as fabricated
 * `missing`/`stale` rows.
 *
 * Exit codes: 0 fresh / digest printed · 1 usage or refused snapshot ·
 * 3 no receipt for that stage · 4 receipt exists but is no longer current.
 *
 * `claims` (issue #634) has its own contract: 0 when it reported, 1 only under
 * `--check` when a claim came back `stale`, 2 on a usage error or a unit with no
 * claim ledger. It is a report, never a gate — no surface in this repository
 * consumes its exit code (`D2`) — and `--emit` prints the projected ledger instead
 * of writing it, because a script never writes a durable unit-folder record.
 *
 * Two things this file owns and the package does not: which bytes of *this*
 * repository enter a snapshot (the stage tables and context list below), and the
 * attribution a receipt-only consumer can still prove. `verify` holds the digest
 * the receipt recorded, never the reviewed snapshot object, so it names the drifted
 * dimension from the identity lines the receipt itself pins plus git evidence over
 * the bound paths — in the schema comparator's documented precedence, so the code
 * it prints is the code the contract answers (`attributeFreshness`). It never
 * fabricates a reviewed object to feed the comparator: that would be evidence
 * forgery wearing a real reason code.
 *
 * The git-backed `impossible-timeline` dimension (fix/162) is the one slot the
 * pure comparator cannot evaluate: only a git-backed caller can know a recorded
 * revision's committer date, so `verify` fetches it and the attribute function
 * refuses a back-dated receipt under its own reason code (fail-open on an
 * unresolvable revision or a legacy receipt with no parsable timeline).
 */

import fs from "node:fs";
import path from "node:path";
import * as schemaRuntime from "@gtrabanco/agentic-workflow-schema";
import { gitRoot } from "../root.ts";
import { execFileSync } from "node:child_process";

const repoRoot = gitRoot(process.cwd());
/**
 * The root the repository facts are read from. Defaults to this script's own
 * checkout and is re-pointed by `--root` for a consumer that senses another
 * repository (the `gitAt` parameter below exists for exactly this testability).
 */
let activeRoot = repoRoot;
const schema = schemaRuntime;

const {
  buildPreExecutionArtifactSnapshot,
  digestPreExecutionArtifactSnapshot,
  PRE_EXECUTION_POLICY_VERSION,
  PRE_EXECUTION_RECEIPT_CONTRACT_ID,
  PRE_EXECUTION_STAGES,
  PRE_EXECUTION_ARTIFACT_KINDS,
  PRE_EXECUTION_CONTEXT_KINDS,
  PRE_EXECUTION_SELECTORS,
  PRE_EXECUTION_FRESHNESS_CODES,
  PRE_EXECUTION_RECEIPT_TIMELINE_SKEW_MS,
  PRE_EXECUTION_VERDICTS,
  isImpossibleReceiptTimeline,
} = schema;

// The contract's *shape* — the stage artifact tables, the context sources and the
// receipt grammar — lives in one dependency-free module both this verifier and the
// `workflow-status` sensor import. Re-exported here so this file's published surface
// for those tables is unchanged (F24/F25).
import {
  STAGE_ARTIFACTS,
  CONTEXT_SOURCES,
  DIGEST64,
  recordedValue,
  parseReceipts,
  parseWordingOnlyDeterminations,
} from "./pre-execution-contract.ts";

export { STAGE_ARTIFACTS, CONTEXT_SOURCES };

/** One CLI option value: a string, a presence flag, or absent. */
type OptionValue = string | boolean | undefined;

/** The parsed `action` and its option bag. */
interface ParsedArgs {
  action: string | undefined;
  opts: Record<string, OptionValue>;
}

/** One artifact row the snapshot binds. */
interface SnapshotFileInput {
  kind: string;
  path: string;
  content: string;
  selector?: string;
}

/** One context source row the snapshot binds. */
interface SnapshotContextInput {
  kind: string;
  identifier: string;
  presence?: string;
  content?: string;
}

/** The build the CLI hands the schema's snapshot builder. */
interface SnapshotBuildInput {
  stage: string;
  unitKind: string;
  unitId: string;
  sourceRevision: string;
  artifactRevisionId: string;
  files: SnapshotFileInput[];
  contexts: SnapshotContextInput[];
  parentSpecSnapshotDigest?: string;
}

/** The structural freshness report `attributeFreshness` answers. */
interface FreshnessReport {
  fresh: boolean;
  reasonCode?: string;
  detail: string;
  changedPaths: readonly string[];
}

/** The wording-only determination plus the manifest fingerprint it was taken over. */
interface WordingOnlyInput {
  determination: Record<string, unknown>;
  acceptanceFingerprint: string;
}

/** The attribute function's input bag. */
interface AttributeInput {
  recorded?: Record<string, unknown>;
  snapshot?: Record<string, unknown>;
  observedDigest?: string;
  policyVersion?: string;
  changedArtifacts?: string[];
  changedContexts?: string[];
  sourceCommitDate?: string | null;
  wordingOnly?: WordingOnlyInput | null;
}

/** The git invocation this sensor reads through. */
type GitRun = (...args: string[]) => string;

/** Whether a value is a 40- or 64-hex git revision. */
const isRevision = (value: unknown): boolean => GIT_REVISION.test(String(value ?? ""));

function parseArgs(argv: string[]): ParsedArgs {
  const action = argv[0];
  const opts: Record<string, OptionValue> = {};
  const valueFlags = new Set(["--stage", "--unit", "--dir", "--unit-kind", "--artifact-revision",
    "--source-revision", "--parent", "--receipt", "--json", "--policy", "--root"]);
  for (let i = 1; i < argv.length; i += 1) {
    const token = argv[i];
    if (valueFlags.has(token)) { opts[argv[i].replace(/^--/, "")] = argv[i + 1]; i += 1; continue; }
    if (token.startsWith("--")) { opts[token.replace(/^--/, "")] = true; }
  }
  return { action, opts };
}

/**
 * git, bound to a root. The CLI always runs at `repoRoot`; the parameter exists so
 * the two repository facts below (which revision the bound bytes sit at, which of
 * them moved) are testable against a throwaway repository instead of only against
 * the one under review.
 *
 * `quiet` discards git's own stderr — a probe that asks "does this token resolve"
 * expects to be told no, and git answers a non-revision on stderr, which would land
 * in the consumer's stream beside the envelope. Only the `claims` op uses it; every
 * path that reports a refusal keeps git's own words.
 */
const gitAt = (root: string, { quiet = false }: { quiet?: boolean } = {}): GitRun => (...args: string[]) => {
  try {
    return execFileSync("git", args, {
      cwd: root, encoding: "utf8", ...(quiet ? { stdio: ["ignore", "pipe", "ignore"] as import("node:child_process").StdioOptions } : {}),
    }).trim();
  } catch { return ""; }
};
const git: GitRun = (...args) => gitAt(activeRoot)(...args);
const quietGit: GitRun = (...args) => gitAt(activeRoot, { quiet: true })(...args);
const GIT_REVISION = /^[a-f0-9]{40}$|^[a-f0-9]{64}$/;
const normalize = (p: string): string => path.relative(activeRoot, path.resolve(activeRoot, p)).split(path.sep).join("/");
const contained = (rel: string): string => {
  // Agent-supplied ids/paths (unit, dir, json) must never reach outside the
  // repository: normalize preserves `../` escapes, so refuse them explicitly.
  if (rel.startsWith("../") || rel === ".." || path.isAbsolute(rel)) {
    throw new Error(`path escapes the repository: ${rel}`);
  }
  return rel;
};
const readRepo = (rel: string): string | null => {
  const abs = path.join(activeRoot, rel);
  // lstat, not stat: a symlinked artifact must read as absent, never followed —
  // out-of-repo bytes must not enter the snapshot digest invisibly.
  if (!fs.existsSync(abs) || !fs.lstatSync(abs).isFile()) return null;
  // The leaf check is not confinement on its own: a symlinked *ancestor*
  // directory (`docs/features/<unit>` → elsewhere) still ends in a regular file,
  // so the resolved path is re-checked against the resolved root (F21). A path
  // that cannot be resolved reads as absent.
  try {
    const realRoot = fs.realpathSync(activeRoot);
    const realPrefix = realRoot.endsWith(path.sep) ? realRoot : `${realRoot}${path.sep}`;
    if (!fs.realpathSync(abs).startsWith(realPrefix)) return null;
  } catch {
    return null;
  }
  return fs.readFileSync(abs, "utf8");
};

function unitDir(opts: Record<string, OptionValue>): string {
  if (opts.dir) return contained(normalize(String(opts.dir)));
  const unit = String(opts.unit);
  if (unit.startsWith("fix-")) return contained(normalize(path.join("docs/fix", unit.slice(4))));
  return contained(normalize(path.join("docs/features", unit)));
}

/**
 * RS3(b) — the newest commit that actually touched one of the bound paths.
 *
 * This is what `sourceRevision`/`artifactRevisionId` default to. Defaulting them to
 * live `HEAD` made every commit — including the one that writes a receipt block
 * into `progress.md`, and every unrelated implementation commit — rotate a digest
 * over unchanged bytes, so a receipt could not survive being recorded. A
 * content-derived revision moves exactly once per real edit of a bound path, which
 * is the only movement a content-bound verdict is supposed to answer.
 *
 * The `HEAD` fallback is honest about its own weakness: a unit whose bound paths
 * are not in git yet (an uncommitted planning branch) has no commit that touched
 * them, so the revision it was read at is the working revision. Once the unit is
 * committed the derivation is exact.
 */
export function contentRevision(gitRun: GitRun, boundPaths: string[]): string | null {
  const touched = gitRun("log", "-1", "--format=%H", "--", ...boundPaths);
  if (isRevision(touched)) return touched;
  const head = gitRun("rev-parse", "HEAD");
  return isRevision(head) ? head : null;
}

/**
 * The bound paths whose bytes differ between the revision a receipt recorded and
 * the worktree the consumer is standing in: a committed edit, an uncommitted edit,
 * and a path that entered the snapshot after it was committed all read as changed.
 *
 * `git log <rev>..<rev>` cannot be trusted for "did anything move", so this uses
 * the cheapest exact question git can answer: `diff --name-only <rev>` compares that
 * revision against the worktree over exactly the paths the snapshot binds, and
 * `ls-files --others` adds the rows git never saw. An unparsable recorded revision
 * yields no evidence, which `attributeFreshness` reports as an unattributed drift
 * rather than inventing a cause.
 */
export function changedBoundPaths(gitRun: GitRun, sourceRevision: string | null, boundPaths: string[]): string[] {
  if (!isRevision(sourceRevision)) return [];
  const lines = (out: string): string[] => (out === "" ? [] : out.split("\n").filter(Boolean));
  const tracked = lines(gitRun("diff", "--name-only", sourceRevision ?? "", "--", ...boundPaths));
  const untracked = lines(gitRun("ls-files", "--others", "--exclude-standard", "--", ...boundPaths));
  return [...new Set([...tracked, ...untracked].map(normalize))].sort();
}

async function buildSnapshot(opts: Record<string, OptionValue>) {
  const stage = String(opts.stage ?? "");
  const unit = String(opts.unit ?? "");
  if (!(PRE_EXECUTION_STAGES as readonly string[]).includes(stage)) throw new Error(`--stage must be ${PRE_EXECUTION_STAGES.join("|")}`);
  const dir = unitDir(opts);
  const unitKind = typeof opts["unit-kind"] === "string" ? opts["unit-kind"] : (dir.startsWith("docs/fix/") ? "fix" : "feature");
  const files: SnapshotFileInput[] = [];
  const refused: string[] = [];
  for (const row of STAGE_ARTIFACTS[stage]) {
    const rel = normalize(path.join(dir, row.file));
    const content = readRepo(rel);
    if (content === null) {
      if (row.required) refused.push(rel);
      continue;
    }
    const entry: SnapshotFileInput = { kind: row.kind, path: rel, content };
    if (row.selector) entry.selector = row.selector;
    files.push(entry);
  }
  if (refused.length) throw new Error(`required artifact(s) absent: ${refused.join(", ")}`);
  if (stage === "plan" && unitKind === "feature"
    && !files.some((f) => f.kind === "planning-evidence") && !files.some((f) => f.kind === "obligations")) {
    // A feature unit with neither ledger is exactly the legacy state: bindable,
    // but the caller must say so out loud rather than let it look like a full set.
    process.stderr.write(`note: ${unit} has no planning ledgers — legacy adoption state (pre-feature-28)\n`);
  }
  const contexts: SnapshotContextInput[] = CONTEXT_SOURCES.map((source) => {
    const content = readRepo(source.file);
    // `presence` carries the absent fact; the identifier stays an opaque id, and
    // the schema's pattern refuses spaces in it.
    return content === null
      ? { kind: source.kind, identifier: (source as { identifier?: string }).identifier ?? source.file, presence: "absent" }
      : { kind: source.kind, identifier: (source as { identifier?: string }).identifier ?? source.file, content };
  });
  const head = git("rev-parse", "HEAD");
  const artifactPaths = files.map((row) => row.path);
  const contextPaths = CONTEXT_SOURCES.map((source) => source.file);
  // The paths the snapshot binds, in one sorted list: what a revision is derived
  // from and what a drift report may name are the same set by construction.
  const boundPaths = [...new Set([...artifactPaths, ...contextPaths])].sort();
  if (stage === "plan" && unitKind === "feature" && !opts.parent) {
    // RS14: `plan-stage-requires-parent` is a deliberate contract rule, but a
    // pointer to `/parentSpecSnapshotDigest` tells a consumer nothing they can act
    // on. Name the remedy, because the CLI shares the builder with `verify`.
    throw new Error("a feature plan snapshot requires --parent <64-hex>: the digest of this unit's `stage: spec` snapshot — "
      + `build it with \`agentic-workflow pre-execution-snapshot build --stage spec --unit ${unit}\` and pass the digest it prints `
      + "(a fix unit binds no parent at all: it has no Product half to bind, D6)");
  }
  const needsDefault = !opts["source-revision"] || !opts["artifact-revision"];
  const identity = needsDefault ? contentRevision(git, boundPaths) : null;
  if (needsDefault && identity === null) {
    throw new Error(`no git revision covers the bound paths of ${dir} (live HEAD: ${head || "none"}): commit the artifacts, or pass --source-revision/--artifact-revision`);
  }
  const input: SnapshotBuildInput = {
    stage,
    unitKind,
    unitId: unit,
    sourceRevision: String(opts["source-revision"] || identity),
    artifactRevisionId: String(opts["artifact-revision"] || identity),
    files,
    contexts,
  };
  if (opts.parent) input.parentSpecSnapshotDigest = String(opts.parent);
  const built = buildPreExecutionArtifactSnapshot(input as unknown as Parameters<typeof buildPreExecutionArtifactSnapshot>[0]);
  if (!built.ok || built.snapshot === undefined) {
    const codes = built.diagnostics.map((d) => `${d.code}@${d.path ?? ""}`).join(", ");
    throw new Error(`snapshot refused: ${codes}`);
  }
  return {
    snapshot: built.snapshot,
    digest: await digestPreExecutionArtifactSnapshot(built.snapshot),
    boundPaths,
    artifactPaths,
    contextPaths,
  };
}

function receipts(dir: string) {
  return parseReceipts(readRepo(normalize(path.join(dir, "progress.md"))));
}

/** A recorded line that must be a digest, or `null` when the receipt binds nothing. */
const recordedDigest = (value: unknown): string | null => {
  const text = recordedValue(value);
  return text !== null && DIGEST64.test(text) ? text : null;
};

/**
 * RS13 — which dimension of a bound receipt stopped being true.
 *
 * The schema comparator answers this question from two snapshot objects; a consumer
 * that only has the digest a receipt recorded cannot hand it one without inventing
 * it, and an invented "reviewed" object would make the answer meaningless. So this
 * function compares what the receipt *itself* pins — its bound digest, Stage, Unit,
 * Unit kind, Policy, Source revision, Parent SPEC snapshot and Artifact revision
 * lines — against the snapshot re-derived from the bytes on disk, and it uses the
 * caller's git evidence (`changedBoundPaths`) only for the two dimensions a receipt
 * cannot state: the bound artifact bytes and the bound authorities.
 *
 * The order is `comparePreExecutionReceiptToSnapshot`'s documented precedence, and
 * `packages/agentic-workflow-schema/test/pre-execution-attribution.test.mjs` proves the two agree dimension by
 * dimension against the real comparator. `missing-receipt-snapshot` keeps its true
 * meaning: precedence 1 is "this receipt binds no digest I can read", never
 * "something moved and I could not tell you what".
 */
export function attributeFreshness({
  recorded = {}, snapshot = {}, observedDigest, policyVersion,
  changedArtifacts = [], changedContexts = [], sourceCommitDate, wordingOnly = null,
}: AttributeInput = {}): FreshnessReport {
  const bound = recordedDigest(recorded.snapshot);
  const paths = [...new Set([...changedContexts, ...changedArtifacts])].sort();
  const report = (reasonCode: string, detail: string, named: string[] = []): FreshnessReport => {
    // The published vocabulary is the only one this sensor may speak: a code that
    // drifted from the package would read as a real freshness answer to every
    // consumer (`execute-phase`, `workflow-status`, `audit-pr`) that keys on it.
    if (!(PRE_EXECUTION_FRESHNESS_CODES as readonly string[]).includes(reasonCode)) {
      throw new Error(`attribution invented a code outside the published vocabulary: ${reasonCode}`);
    }
    return Object.freeze({
      fresh: false, reasonCode, detail, changedPaths: Object.freeze([...named]),
    });
  };
  if (bound === null) {
    return report("missing-receipt-snapshot",
      "the receipt records no parsable snapshot digest, so nothing here is bound to it");
  }
  const fresh = Object.freeze({
    fresh: true, detail: "the digest the receipt bound equals the digest re-derived from the bytes on disk",
    changedPaths: Object.freeze([]),
  });
  const recordedStage = recordedValue(recorded.stage);
  if (recordedStage !== null && recordedStage !== snapshot.stage) {
    return report("invalid-stage", `the receipt records Stage: ${recordedStage}, the reviewed target is ${snapshot.stage}`);
  }
  const recordedUnit = recordedValue(recorded.unit);
  const recordedKind = recordedValue(recorded.unitKind);
  if ((recordedUnit !== null && recordedUnit !== snapshot.unitId)
    || (recordedKind !== null && recordedKind !== snapshot.unitKind)) {
    const seen = [`Unit: ${recordedUnit ?? "(unrecorded)"}`];
    if (recordedKind !== null) seen.push(`Unit kind: ${recordedKind}`);
    return report("invalid-unit", `${seen.join(" · ")} is not the reviewed target ${snapshot.unitId} (${snapshot.unitKind})`);
  }
  const recordedPolicy = recordedValue(recorded.policy) ?? "";
  if (recordedPolicy !== policyVersion) {
    return report("stale-policy", `the receipt was produced under Policy: ${recordedPolicy || "(unrecorded)"}, the current policy is ${policyVersion}`);
  }
  // The `impossible-timeline` slot sits directly after `stale-policy`, before the
  // drift dimensions, per the comparator's documented precedence: it reads the
  // receipt's own recorded timeline (finish vs its recorded revision's commit
  // date) and refuses a back-dated receipt under its own reason code. Fail-open:
  // a legacy receipt with no parsable timeline, or a source revision git cannot
  // resolve (an empty commit date from `main()`), is unflagged.
  const finishedAt = recordedValue(recorded.finishedAt);
  if (finishedAt !== null && sourceCommitDate !== null && sourceCommitDate !== undefined) {
    if (isImpossibleReceiptTimeline({ finishedAt, sourceCommitDate }) === true) {
      return report("impossible-timeline",
        `the receipt records a finish (${finishedAt}) before its recorded source revision's commit date (${sourceCommitDate}) beyond the ${PRE_EXECUTION_RECEIPT_TIMELINE_SKEW_MS} ms skew`);
    }
  }
  // The identity lines a receipt states are assertions, not decoration, so they are
  // checked before a matching digest may answer FRESH: a receipt that binds the
  // digest of one snapshot while recording another one's lineage is inconsistent,
  // and "nothing moved" would be the wrong comfort. From here the dimensions below
  // are ordered exactly as the comparator orders them.
  if (changedContexts.length > 0) {
    return report("stale-context", `an authority the reviewer relied on moved: ${changedContexts.join(", ")}`, changedContexts);
  }
  // Feature 31 — a recorded wording-only movement (E-D31-16): bound artifact bytes
  // moved but no authority moved, and the unbound determination names this
  // snapshot's current revision with the manifest's acceptance fingerprint. Pure:
  // the determination and fingerprint arrive as `wordingOnly`, never by a file
  // read. Any mismatch falls through unchanged to the precedence below.
  //
  // Fifth condition (SPEC E6, D-31-11): the moved bound artifact must not be the
  // unit's own acceptance manifest. That fingerprint is a hash of the very
  // manifest a repair may have moved, so it corroborates the determination only
  // when the manifest itself did not move — a fingerprint taken after the move is
  // a self-referential attestation, and the target environment cannot forge
  // evidence about itself (RFC 9334). The manifest is identified from this
  // snapshot's own `acceptance` row: a snapshot that binds no acceptance manifest
  // can name no manifest movement among its changed artifacts, and a plan-stage
  // snapshot binds exactly the path `verify` hashed. Fails closed on the row
  // shape rather than skipping the exclusion.
  const acceptancePaths = ((snapshot.artifacts ?? []) as unknown[])
    .filter((row): row is { kind: string; path: string } => row !== null && typeof row === "object"
      && (row as { kind?: unknown }).kind === "acceptance" && typeof (row as { path?: unknown }).path === "string" && (row as { path: string }).path !== "")
    .map((row) => row.path);
  if (
    changedArtifacts.length > 0 &&
    changedContexts.length === 0 &&
    wordingOnly !== null &&
    typeof wordingOnly === "object" &&
    wordingOnly.determination !== null &&
    typeof wordingOnly.determination === "object" &&
    wordingOnly.determination.unchanged === true &&
    typeof wordingOnly.determination.revision === "string" &&
    wordingOnly.determination.revision === snapshot.artifactRevisionId &&
    typeof wordingOnly.acceptanceFingerprint === "string" &&
    wordingOnly.determination.acceptanceFingerprint === wordingOnly.acceptanceFingerprint &&
    !changedArtifacts.some((movedPath) => acceptancePaths.includes(movedPath))
  ) {
    return Object.freeze({
      fresh: true,
      detail: `wording-only determination ${wordingOnly.determination.id ?? "(unnamed)"} recorded at ${snapshot.artifactRevisionId}; the acceptance fingerprint and bound authorities are unmoved`,
      changedPaths: Object.freeze([]),
    });
  }
  const recordedSource = recordedValue(recorded.sourceRevision);
  if (recordedSource !== snapshot.sourceRevision) {
    // A revision moved because bound bytes moved, so every moved path is evidence for
    // THIS dimension and may be named.
    return report("stale-source-revision", `the artifacts were reviewed at ${recordedSource ?? "(unrecorded revision)"}, the bound bytes now sit at ${snapshot.sourceRevision}`, paths);
  }
  const parentLine = recordedValue(recorded.parent);
  const recordedParent = parentLine === null ? null : recordedDigest(recorded.parent);
  if (recordedParent !== snapshot.parentSpecSnapshotDigest) {
    // Nothing is named here on purpose: the parent is lineage over the PRODUCT
    // snapshot, not a row bound by this one. Naming this snapshot's own moved files
    // would read as "the plan artifacts caused the lineage drift", which is a lie
    // about the causal chain even when both are true of the same commit.
    return report("stale-parent", `the receipt descends from Parent SPEC snapshot: ${recorded.parent ?? "(no line recorded)"}, the current Product snapshot is ${snapshot.parentSpecSnapshotDigest}`);
  }
  if (changedArtifacts.length > 0) {
    return report("stale-artifact-content", `bound artifact bytes moved since the receipt: ${changedArtifacts.join(", ")}`, changedArtifacts);
  }
  const recordedArtifactRevision = recordedValue(recorded.artifactRevision);
  if (recordedArtifactRevision !== snapshot.artifactRevisionId) {
    return report("stale-artifact-revision", `the authoring revision rotated to ${snapshot.artifactRevisionId} from ${recordedArtifactRevision ?? "(unrecorded)"} with no bound byte moved`);
  }
  // Every assertion the receipt states holds and git named no moved path: if the
  // digest it bound is the digest the bytes carry, the reviewed object IS this
  // object — collision-free, so there is nothing left to drift.
  if (bound === recordedValue(observedDigest)) return fresh;
  // The digests differ anyway: the only remaining members of the snapshot are the artifact and
  // context rows, so content is the honest answer — said out loud as an
  // elimination rather than presented as observed movement.
  return report("stale-artifact-content",
    "attributed by elimination: every identity line the receipt records still matches, so a bound row's bytes moved without a git-visible change to name (an unrecorded revision, an untracked path, or rewritten history)");
}

async function main(argv: string[] = process.argv.slice(2)): Promise<void> {
  const { action, opts } = parseArgs(argv);
  if (opts.root) activeRoot = path.resolve(String(opts.root));
  if (action === "claims") {
    if (!opts.unit && !opts.dir) {
      process.stderr.write("pre-execution-snapshot: `claims` needs --unit <id> (or --dir <artifact-dir>) — it projects one unit's claim ledger\n");
      process.exitCode = 2;
      return;
    }
    const dir = unitDir(opts);
    const sourcesRel = normalize(path.join(dir, "sources.md"));
    const sourcesText = readRepo(sourcesRel);
    if (sourcesText === null) {
      process.stderr.write(`pre-execution-snapshot: ${sourcesRel} is absent — a unit with no claim ledger has nothing to project\n`);
      process.exitCode = 2;
      return;
    }
    // Dynamic on purpose: the projection imports this module's own
    // `changedBoundPaths`, so a static import back would close a cycle at load.
    const {
      projectClaimStaleness, renderClaimStalenessEnvelope, writeStalenessColumn, hasStale,
    } = await import("./claim-staleness.ts");
    const unitDocText = readRepo(normalize(path.join(dir, "SPEC.md"))) ?? "";
    const { rows, unresolvablePhases } = projectClaimStaleness({ sourcesText, unitDocText, gitRun: quietGit, unitDir: dir });
    if (opts.emit) {
      // The projected ledger is EMITTED, never written: `sources.md` is a durable
      // unit-folder record, so the ledger-ownership map's `no-script-writer`
      // directive forbids a script from touching it (same rule feature 669 hit with
      // the unit doc). The caller that owns the ledger lands these bytes.
      process.stdout.write(writeStalenessColumn(sourcesText, rows));
      process.stderr.write(`pre-execution-snapshot: emitted ${sourcesRel} with ${rows.length} mark(s); this command writes no file\n`);
      if (opts.check) process.exitCode = hasStale(rows) ? 1 : 0;
      return;
    }
    process.stdout.write(renderClaimStalenessEnvelope({ unit: typeof opts.unit === "string" ? opts.unit : dir, rows, unresolvablePhases }));
    if (opts.check) process.exitCode = hasStale(rows) ? 1 : 0;
    return;
  }
  if (action === "contract") {
    process.stdout.write(`${JSON.stringify({
      receiptContract: PRE_EXECUTION_RECEIPT_CONTRACT_ID,
      stages: PRE_EXECUTION_STAGES,
      artifactKinds: PRE_EXECUTION_ARTIFACT_KINDS,
      selectors: PRE_EXECUTION_SELECTORS,
      contextKinds: PRE_EXECUTION_CONTEXT_KINDS,
      freshnessCodes: PRE_EXECUTION_FRESHNESS_CODES,
      verdicts: PRE_EXECUTION_VERDICTS,
    }, null, 2)}\n`);
    return;
  }
  if (!action || !["build", "verify"].includes(action) || !opts.stage || !opts.unit) {
    throw new Error("usage: pre-execution-snapshot.ts build|verify --stage <spec|plan> --unit <id> [--dir <path>] [--receipt <id|digest>] [--root <repo>]; claims --unit <id> [--emit] [--check] [--root <repo>]");
  }
  const { snapshot, digest, artifactPaths, contextPaths } = await buildSnapshot(opts);
  const dir = unitDir(opts);

  if (action === "build") {
    if (opts.json) fs.writeFileSync(path.resolve(activeRoot, contained(normalize(String(opts.json)))), `${JSON.stringify({ snapshot, digest }, null, 2)}\n`);
    process.stdout.write(`${digest}\n`);
    if (!opts.json) process.stdout.write(`${JSON.stringify(snapshot, null, 2)}\n`);
    return;
  }

  const rows = receipts(dir).filter((r) => r.stage === opts.stage);
  const wanted = typeof opts.receipt === "string" ? opts.receipt : undefined;
  const receipt = wanted
    ? rows.find((r) => r.id === wanted || r.snapshot === wanted)
    : rows[rows.length - 1];
  if (!receipt) {
    process.stdout.write(`${JSON.stringify({
      current: false, code: "missing-receipt-snapshot", stage: opts.stage, unit: opts.unit,
      seen: rows.map((r) => ({ id: r.id, verdict: r.verdict, snapshot: r.snapshot })),
    }, null, 2)}\n`);
    process.exitCode = 3;
    return;
  }
  const bound = receipt.snapshot && /^sha256:[0-9a-f]{64}$/.test(receipt.snapshot)
    ? receipt.snapshot.slice(7) : receipt.snapshot;
  // `bound` is the recorded digest with its prefix normalised away above, and `digest`
  // is the bare hex the builder answers, so re-adding "sha256:" to BOTH sides compared
  // nothing: the second disjunct was the first one written twice (F68).
  const digestMatches = Boolean(bound) && bound === digest;
  // RS13 — the drift is attributed from the lines this receipt pins plus git
  // evidence over exactly the paths the snapshot binds. The schema comparator is
  // never handed the current object twice: that fabricated "reviewed" side is what
  // made every stale receipt answer precedence-1 `missing-receipt-snapshot` and
  // could name no moved file. `pre-execution-attribution.test.mjs` proves this path
  // answers what the comparator answers, dimension by dimension, in its precedence.
  const moved = changedBoundPaths(git, receipt.sourceRevision, [...artifactPaths, ...contextPaths]);
  // The `impossible-timeline` dimension judges the receipt's own finish against its
  // recorded source revision's committer date. An unresolvable revision (or a
  // receipt recording no revision) answers an empty date, which the attribute
  // function treats as fail-open: no flag, no invented reason code.
  const sourceCommitDate = isRevision(receipt.sourceRevision)
    ? (git("show", "-s", "--format=%cI", receipt.sourceRevision ?? "") || null)
    : null;
  // Feature 31 — the wording-only route is unavailable without a frozen
  // acceptance manifest (fail closed), and the determination is read from the
  // unit's unbound `progress.md`. Both are supplied to the pure attribute
  // function, which never reads files itself.
  const manifestRel = normalize(path.join(dir, "ACCEPTANCE.md"));
  const manifestFingerprint = readRepo(manifestRel) !== null ? (git("hash-object", manifestRel) || null) : null;
  const determinations = parseWordingOnlyDeterminations(readRepo(normalize(path.join(dir, "progress.md"))))
    .filter((row) => row.stage === opts.stage);
  const determination = determinations.length > 0 ? determinations[determinations.length - 1] : null;
  const wordingOnly = determination !== null && manifestFingerprint !== null
    ? { determination, acceptanceFingerprint: manifestFingerprint }
    : null;
  const structural = attributeFreshness({
    recorded: receipt as unknown as Record<string, unknown>,
    snapshot: snapshot as unknown as Record<string, unknown>,
    observedDigest: digest,
    policyVersion: typeof opts.policy === "string" ? opts.policy : PRE_EXECUTION_POLICY_VERSION,
    changedArtifacts: moved.filter((p) => artifactPaths.includes(p)),
    changedContexts: moved.filter((p) => contextPaths.includes(p)),
    sourceCommitDate,
    wordingOnly: wordingOnly as unknown as WordingOnlyInput | null,
  });
  const report = {
    // Fails closed on an inconsistent receipt: a bound digest that matches while its
    // own lineage lines do not is not evidence that anything was reviewed.
    current: structural.fresh && receipt.verdict === (opts.stage === "spec" ? "spec-review-pass" : "plan-review-pass"),
    stage: opts.stage,
    unit: opts.unit,
    receipt: { id: receipt.id, verdict: receipt.verdict, snapshot: receipt.snapshot, authorExclusion: receipt.authorExclusion, contextClean: receipt.contextClean, policy: receipt.policy },
    observedDigest: digest,
    digestMatches: Boolean(digestMatches),
    verdictIsPass: receipt.verdict === (opts.stage === "spec" ? "spec-review-pass" : "plan-review-pass"),
    structural,
  };
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  if (!report.current) process.exitCode = report.receipt.verdict ? 4 : 3;
}

/**
 * CLI entry: the arguments after `agentic-workflow pre-execution-snapshot`.
 * Importable without side effects — the attribution suite imports
 * `attributeFreshness` and `contentRevision` to prove the sensor agrees with the
 * contract, so nothing executes at import time. A thrown error becomes one
 * stderr line and exit 1, never a stack trace in the receipt.
 *
 * @param {string[]} argv
 * @returns {Promise<void>}
 */
export function run(argv: string[]): Promise<void> {
  return main(argv).catch((error) => {
    process.stderr.write(`pre-execution-snapshot: ${(error as Error).message}\n`);
    process.exitCode = 1;
  });
}
