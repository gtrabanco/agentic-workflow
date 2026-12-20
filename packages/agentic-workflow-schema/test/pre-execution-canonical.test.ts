// Feature 28 P1 — suite for the deterministic Product selector, the stage-aware
// artifact-set builder, canonical serialization, digests, and the published
// independently-checked vectors (AC1, AC2).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  PRE_EXECUTION_CANONICAL_VECTORS,
  PRE_EXECUTION_RECEIPT_CONTRACT_ID,
  PRE_EXECUTION_SNAPSHOT_CONTRACT_ID,
  PRE_EXECUTION_SNAPSHOT_SELECTOR,
  UNIT_DOC_REQUIRED_SECTIONS,
  buildPreExecutionArtifactSnapshot,
  canonicalizePreExecutionArtifactSnapshot,
  canonicalizePreExecutionReviewReceipt,
  digestPreExecutionArtifactSnapshot,
  digestPreExecutionReviewReceipt,
  selectSpecProduct,
  validatePreExecutionArtifactSnapshotV1,
  validatePreExecutionReceiptAgainstSnapshot,
  validatePreExecutionReviewReceiptV1,
} from "../dist/index.js";
import {
  DIGEST_A,
  POLICY_VERSION,
  SHA1,
  UNIT_ID,
  planInput,
  specInput,
  toySpec,
} from "./fixtures/pre-execution-documents.mjs";
import { sha256Hex, sha256HexSync } from "../dist/sha256.js";
import vectors, { PRE_EXECUTION_VECTORS } from "./fixtures/pre-execution-vectors.mjs";

const select = (text: unknown): any => selectSpecProduct(text as never);
const canonicalize = (value: unknown): string => canonicalizePreExecutionArtifactSnapshot(value as never);
const canonicalizeReceipt = (value: unknown): string => canonicalizePreExecutionReviewReceipt(value as never);
const digestSnapshot = (value: unknown): any => digestPreExecutionArtifactSnapshot(value as never);
const digestReceipt = (value: unknown): any => digestPreExecutionReviewReceipt(value as never);
const validateSnapshot = (value: unknown): any => validatePreExecutionArtifactSnapshotV1(value as never);
const validateReceipt = (value: unknown): any => validatePreExecutionReviewReceiptV1(value as never);
const validateAgainst = (receipt: unknown, snapshot: unknown, policy: string): any => validatePreExecutionReceiptAgainstSnapshot(receipt as never, snapshot as never, policy as never);
const build = (input: unknown): any => buildPreExecutionArtifactSnapshot(input as never);
const specBuild = (overrides: Record<string, any> = {}): any =>
  build(specInput(overrides) as never);

// ---------------------------------------------------------------------------
// selectSpecProduct — exact selection
// ---------------------------------------------------------------------------

test("the selector returns exactly the named blocks, in order, byte-stably", () => {
  const text = toySpec();
  const first: any = select(text);
  assert.equal(first.ok, true, JSON.stringify(first.errors ?? null));
  assert.match(first.content, /^# Toy feature/);
  assert.ok(first.content.includes("## References"), "last heading is References");
  assert.equal(first.content, (select(text) as unknown as Record<string, any>).content, "pure and deterministic");
  assert.equal(first.byteLength, Buffer.byteLength(first.content, "utf8"));
  assert.equal(first.digest, createHash("sha256").update(first.content, "utf8").digest("hex"),
    "the digest is lowercase SHA-256 over the selection bytes");
});

test("the selector stops before Amendments and the Engineering half", () => {
  const text = `${toySpec()}---\n\n## Amendments\n\n| Date | Authority | Change |\n\n---\n\n## Engineering half\n\n### Phases\n\n#### P1 — nope\n`;
  const result = select(text);
  assert.equal(result.ok, true);
  assert.equal(result.content.includes("## Amendments"), false, "Amendments is not Product authority");
  assert.equal(result.content.includes("nope"), false);
});

test("engineering-half edits leave the Product projection byte-identical (D2)", () => {
  const base = toySpec();
  const before = select(base);
  const after = select(`${base}\n## Engineering half\n\n### Design\n\nnew text\n`);
  assert.equal(before.ok, true);
  assert.equal(after.ok, true);
  assert.equal(before.digest, after.digest, "a Plan write must not erase Product lineage");
});

test("missing, duplicate, and out-of-order required headings fail with one named heading", () => {
  const missing = select(toySpec({ Objective: undefined }));
  assert.equal(missing.ok, false);
  assert.deepEqual([...missing.errors], [{ code: "selector-heading-missing", heading: "Objective" }]);

  const duplicated = select(`${toySpec()}\n## Objective\n\nsecond one\n`);
  assert.equal(duplicated.ok, false);
  assert.deepEqual([...duplicated.errors], [{ code: "selector-heading-duplicate", heading: "Objective" }]);

  // #305: a complete 14-section document, References first — the ordering rule
  // is only reachable once presence is satisfied.
  const swapped = select(
    "# Toy\n\n## References\n\nx\n\n## Objective\n\nb\n\n## Why\n\ns\n\n## User outcome\n\nd\n\n## Acceptance criteria\n\n`approved`\n\n## Impact\n\nthe caller\n\n## Non-goals\n\np\n\n## Future cost\n\nnone\n\n## Applicable tests\n\nnone\n\n## Known pre-existing issues\n\nnone\n\n## Tasks\n\nnone\n\n## Evidence\n\nnone\n\n## Progress log\n\nnone\n\n## Next\n\nnone\n",
  );
  assert.equal(swapped.ok, false);
  assert.deepEqual([...swapped.errors], [{ code: "selector-heading-order", heading: "Objective" }]);

  assert.equal(select("").ok, false);
  assert.equal(select("## Objective\n\nx\n").ok, false, "no title");
  assert.deepEqual([...select("## Objective\n\nx\n").errors],
    [{ code: "selector-title-missing", heading: "<title>" }]);
  assert.equal(select(null).ok, false, "a non-string is refused, not thrown");
});

test("heading matching is exact and level-precise, not a substring", () => {
  assert.equal(select(toySpec({ Objective: "## Objectives\n\nplural\n" })).ok, false);
  assert.equal(select(toySpec({ Objective: "### Objective\n\nwrong level\n" })).ok, false);
  assert.equal(select(toySpec({ Objective: "## objective\n\ncase folded\n" })).ok, false);
  assert.equal(select(toySpec({ Objective: "## Objective \n\ntrailing space heading\n" })).ok, false,
    "a heading with trailing text is not the named section");
});

test("a fenced block cannot fake a heading, and its bytes stay bound", () => {
  const fencedContent = "## Next\n\n### Template\n\n```md\n## Objective\n\ninside a fence\n```\n";
  const result = select(toySpec({ Next: fencedContent }));
  assert.equal(result.ok, true,
    "a `## Goal` inside a template is neither a duplicate nor a boundary · " + JSON.stringify(result.errors ?? null));
  assert.ok(result.content.includes("inside a fence"),
    "fenced bytes belong to the section that contains them: under-binding would leave an edit unchecked");

  const trailing = select(`${toySpec()}\n\`\`\`md\n## Objective\n\nafter References\n\`\`\`\n`);
  assert.equal(trailing.ok, true, "the fence after the last required section is still inert");
});

test("a fence closes only on its own character, long enough and bare (F64)", () => {
  // CommonMark: a closing fence repeats the OPENING character, is at least as long,
  // and carries no info string. A `~~~` line inside a ``` block is content, so the
  // `## Goal` under it must stay fenced — the char-agnostic toggle closed the block
  // early and then read that heading as a real duplicate of the Product `## Goal`.
  const mixedFence = [
    "## Next",
    "",
    "### Template",
    "",
    "```md",
    "~~~",
    "## Objective",
    "",
    "inside a fence",
    "~~~",
    "```",
    "",
    "### After the block",
    "",
    "product bytes still bound",
  ].join("\n");
  const mixed = select(toySpec({ Next: mixedFence }));
  assert.equal(mixed.ok, true,
    "a `~~~` line inside a ``` block must not close it · " + JSON.stringify(mixed.errors ?? null));
  assert.ok(mixed.content.includes("product bytes still bound"),
    "the section after a mixed fence stays inside the Product projection: under-binding would leave its edits unchecked");

  // An info string means the run opens a block, never closes one.
  const infoString = [
    "## Next",
    "",
    "### Template",
    "",
    "```md",
    "```sh",
    "## Objective",
    "",
    "still inside",
    "```",
  ].join("\n");
  const opened = select(toySpec({ Next: infoString }));
  assert.equal(opened.ok, true,
    "a second opening run with an info string must not close the first block · " + JSON.stringify(opened.errors ?? null));

  // A run shorter than the opener cannot close it; one at least as long can.
  const tooShort = ["## Next", "", "````", "```", "## Objective", "", "inside", "````"].join("\n");
  const shortCloses = select(toySpec({ Next: tooShort }));
  assert.equal(shortCloses.ok, true,
    "a run shorter than its opener must not close the block · " + JSON.stringify(shortCloses.errors ?? null));

  const longerCloses = ["## Next", "", "```", "````", "## Objective", "", "duplicate now real"].join("\n");
  const closed = select(toySpec({ Next: longerCloses }));
  assert.equal(closed.ok, false, "a run at least as long as the opener closes it, so the heading after it is a real duplicate");
  assert.equal(closed.errors[0].code, "selector-heading-duplicate");
});

test("CRLF input selects the same bytes as LF input", () => {
  const lf = toySpec();
  const crlf = lf.replace(/\n/g, "\r\n");
  assert.equal(select(crlf).digest, select(lf).digest);
  assert.equal(select(crlf).content, select(lf).content);
});

test("the feature-61 unit document selects cleanly", () => {
  // Feature 61: the old two-half SPEC (feature-28) is retired; test the new format.
  const text = toySpec();
  const result: any = select(text);
  assert.equal(result.ok, true, JSON.stringify(result.errors ?? null));
  assert.match(result.content, /## Objective/);
  assert.equal(result.content.includes("## Engineering half"), false);
  assert.equal(result.content.includes("## Amendments"), false);
  for (const heading of UNIT_DOC_REQUIRED_SECTIONS) {
    assert.ok(result.content.includes(`## ${heading}\n`), `${heading} is inside the projection`);
  }
});

// ---------------------------------------------------------------------------
// buildPreExecutionArtifactSnapshot — stage-aware set from caller bytes
// ---------------------------------------------------------------------------

test("the builder derives digests and byte lengths and orders rows canonically", async () => {
  const built = specBuild();
  assert.equal(built.ok, true, JSON.stringify(built.diagnostics ?? null));
  const row = built.snapshot.artifacts[0];
  const expected = select(toySpec());
  assert.equal(row.selector, PRE_EXECUTION_SNAPSHOT_SELECTOR);
  assert.equal(row.digest, expected.digest, "the SPEC row binds the Product projection, not the file");
  assert.equal(row.byteLength, expected.byteLength);
  assert.equal(validateSnapshot(built.snapshot).ok, true);
  assert.equal(await digestSnapshot(built.snapshot), await digestSnapshot(built.snapshot));
});

test("the builder refuses a SPEC-stage set with more than the projection row", () => {
  const built = build({
    ...specInput(),
    files: [
      { kind: "spec", path: "docs/toy/SPEC.md", content: toySpec() },
      { kind: "acceptance", path: "docs/toy/ACCEPTANCE.md", content: "# A\n" },
    ],
  });
  assert.equal(built.ok, false);
  assert.ok(built.diagnostics.some((d: any) => d.code === "invalid-artifact-set"), JSON.stringify(built.diagnostics));
});

test("the plan set requires SPEC and accepts the size-applicable extras; the acceptance manifest binds when present (fix/285)", () => {
  const minimal = build(planInput(DIGEST_A));
  assert.equal(minimal.ok, true, JSON.stringify(minimal.diagnostics ?? null));
  assert.deepEqual(minimal.snapshot.artifacts.map((r: any) => r.path),
    ["docs/toy/ACCEPTANCE.md", "docs/toy/SPEC.md", "docs/toy/planning-evidence.md"],
    "rows are ordered by path BYTES — so `ACCEPTANCE.md` precedes `planning-evidence.md`, "
    + "which no locale-aware or case-insensitive sort would answer");

  const withLedgers = build(planInput(DIGEST_A, {
    files: [
      { kind: "spec", path: "docs/toy/SPEC.md", content: toySpec() },
      { kind: "acceptance", path: "docs/toy/ACCEPTANCE.md", content: "# A\n" },
      { kind: "planning-evidence", path: "docs/toy/planning-evidence.md", content: "# E\n" },
      { kind: "obligations", path: "docs/toy/planning-obligations.md", content: "# O\n" },
      { kind: "tasks", path: "docs/toy/TASKS.md", content: "# T\n" },
      { kind: "testing", path: "docs/toy/testing.md", content: "# V\n" },
      { kind: "decisions", path: "docs/toy/decisions.md", content: "# D\n" },
      { kind: "architecture-notes", path: "docs/toy/architecture-notes.md", content: "# N\n" },
    ],
  }));
  assert.equal(withLedgers.ok, true, JSON.stringify(withLedgers.diagnostics ?? null));

  // fix/285 — a plan snapshot over just the unit doc is the lane-era shape: the
  // acceptance manifest is a pre-lane artifact the current pipeline structurally
  // never writes, so it binds when present and is not required. A snapshot with
  // no spec row at all is still refused (the unit doc is the required row).
  const specOnly = build(planInput(DIGEST_A, {
    files: [{ kind: "spec", path: "docs/toy/SPEC.md", content: toySpec() }],
  }));
  assert.equal(specOnly.ok, true, JSON.stringify(specOnly.diagnostics ?? null));
  const missing = build(planInput(DIGEST_A, {
    files: [{ kind: "acceptance", path: "docs/toy/ACCEPTANCE.md", content: "# A\n" }],
  }));
  assert.equal(missing.ok, false);
  assert.ok(missing.diagnostics.some((d: any) => d.code === "missing-artifact-kind"));
});

test("the builder never reads the filesystem or Git", () => {
  const built = specBuild();
  assert.equal(built.ok, true);
  const [context] = built.snapshot.contexts;
  assert.equal(context.presence, "present");
  assert.equal(context.digest, createHash("sha256").update("issue body", "utf8").digest("hex"),
    "a supplied authority is hashed from caller bytes");

  const absent = build(specInput({
    contexts: [{ kind: "architectural-invariants", presence: "absent", identifier: "n/a" }],
  }));
  assert.equal(absent.ok, true, JSON.stringify(absent.diagnostics ?? null));
  assert.deepEqual([...absent.snapshot.contexts], [
    { kind: "architectural-invariants", identifier: "n/a", presence: "absent", digest: null },
  ]);

  const contradictory = build(specInput({
    contexts: [{ kind: "project-guide", identifier: "AGENTS", presence: "absent", content: "read it anyway" }],
  }));
  assert.equal(contradictory.ok, false, "a row cannot claim an authority is missing and bind its bytes");
  assert.ok(contradictory.diagnostics.some((d: any) => d.code === "invalid-context"));
});

test("a rejected selection fails the build with the selector's own code", () => {
  const built = build(specInput({
    files: [{ kind: "spec", path: "docs/toy/SPEC.md", content: "# Toy\n\n## Objective\n\nx\n" }],
  }));
  assert.equal(built.ok, false);
  assert.ok(built.diagnostics.some((d: any) => d.code === "invalid-selector"), JSON.stringify(built.diagnostics));
});

test("a builder input outside the contract is refused, never thrown", () => {
  for (const junk of [null, 0, "x", [], {}, { ...specInput(), files: undefined }]) {
    const built = build(junk);
    assert.equal(built.ok, false, `${JSON.stringify(junk)} refused`);
    assert.ok(built.diagnostics.length > 0);
  }
});

// ---------------------------------------------------------------------------
// Canonicalization + digests
// ---------------------------------------------------------------------------

test("canonical form sorts object keys and preserves declared array order", () => {
  const canonical = canonicalize(planLikeDocument());
  assert.equal(canonical.startsWith('{"artifactRevisionId"'), true, "keys are sorted");
  const parsed = JSON.parse(canonical);
  assert.deepEqual(parsed.artifacts.map((r: any) => r.path), planLikeDocument().artifacts.map((r: any) => r.path),
    "array order is preserved, never re-sorted by the serializer");
  assert.ok(canonical.includes("parentSpecSnapshotDigest"));
  assert.equal(canonical.includes('": '), false, "compact separators");
  assert.equal(canonical.includes("\n"), false, "no pretty printing");
});

function planLikeDocument(): Record<string, any> {
  return {
    contract: PRE_EXECUTION_SNAPSHOT_CONTRACT_ID,
    stage: "plan",
    unitKind: "feature",
    unitId: UNIT_ID,
    sourceRevision: SHA1,
    artifactRevisionId: "rev-0002",
    artifacts: [
      { kind: "acceptance", path: "docs/x/ACCEPTANCE.md", selector: "whole-file", byteLength: 3, digest: DIGEST_A },
      { kind: "spec", path: "docs/x/SPEC.md", selector: "whole-file", byteLength: 4, digest: DIGEST_A },
    ],
    contexts: [],
    parentSpecSnapshotDigest: DIGEST_A,
  };
}

test("canonicalization refuses leaves outside the JSON data model by name", () => {
  const poisoned = planLikeDocument();
  (poisoned.artifacts[0] as Record<string, any>).digest = () => "x";
  assert.throws(() => canonicalize(poisoned), /unsupported leaf/);
  const bigInt = { ...(vectors as Record<string, any>)[PRE_EXECUTION_CANONICAL_VECTORS[2].description].value, id: 1n };
  assert.throws(() => canonicalizeReceipt(bigInt), /unsupported leaf/);
});

test("receipt canonical form is insensitive to the order findings and parents were appended in", () => {
  const [receiptVector] = [(vectors as Record<string, any>)[PRE_EXECUTION_CANONICAL_VECTORS[3].description].value];
  const forwards = { ...receiptVector, findings: [...receiptVector.findings].reverse() };
  assert.equal(
    canonicalizeReceipt(receiptVector),
    canonicalizeReceipt(forwards),
    "row order carries no meaning, so it must not move the digest",
  );
});

test("two different documents cannot share a digest", async () => {
  const a = await digestSnapshot(planLikeDocument());
  const b = await digestSnapshot({ ...planLikeDocument(), artifactRevisionId: "rev-3" });
  assert.match(a, /^[a-f0-9]{64}$/);
  assert.notEqual(a, b);
});

test("digests are repeatable and equal an independent SHA-256 of the canonical bytes", async () => {
  const snapshot = planLikeDocument();
  const canonical = canonicalize(snapshot);
  const first = await digestSnapshot(snapshot);
  const second = await digestSnapshot(JSON.parse(canonical));
  assert.equal(first, second, "re-serializing the same document answers the same digest");
  assert.equal(first, createHash("sha256").update(canonical, "utf8").digest("hex"));
});

test("the pre-execution snapshot digest answers in place (F67)", () => {
  // AC2's builder hashes caller-supplied text in ONE synchronous pass; leaving the
  // published digest entry point on the async path put an `await` back into every
  // build -> digest -> compare chain of the same family, and 3.5.0 publishes once.
  const snapshot = planLikeDocument();
  const digest = digestSnapshot(snapshot);
  assert.equal(typeof digest, "string", "the digest must not arrive as a promise");
  assert.equal(
    digest,
    createHash("sha256").update(canonicalize(snapshot), "utf8").digest("hex"),
    "the sync core answers the same digest the async path answered",
  );
});

// ---------------------------------------------------------------------------
// SHA-256 path agreement (AC21 / F32 / D36)
// ---------------------------------------------------------------------------

/**
 * The three paths AC21 names, over the ASCII / multibyte / oversized shapes this
 * suite already pins: an all-ASCII selection, the same bytes with a four-byte
 * codepoint in every chunk position, and the real feature-28 SPEC projection
 * (tens of kilobytes — a document, not a token).
 *
 * A native binding that is present but never consulted is the failure mode this
 * case exists for, so the native path is observed through a counting wrapper
 * around `process.getBuiltinModule` instead of inferred from a matching digest:
 * three agreeing digests prove the guarantee, the count proves the routing.
 */
const SHA_PATH_CORPUS = [
  { label: "ASCII", text: "# Toy feature\n\n## References\n\n[Link](https://example.com)\n\nplain ascii only\n" },
  { label: "multibyte", text: `摘要 🚀 ünïcödé ▓ ${toySpec()}` },
  {
    label: "oversized (real SPEC projection)",
    text: readFileSync(
      fileURLToPath(new URL("../../../docs/features/28-evidence-grounded-spec-plan-review/SPEC.md", import.meta.url)),
      "utf8",
    ),
  },
];

/**
 * Runs `fn` with `getBuiltinModule` replaced, and records every id requested and
 * every read of the property itself.
 *
 * The read counter exists because the `absent` override otherwise leaves nothing to
 * observe: with the binding withheld, `requested` is an array nothing can push into,
 * so asserting it is empty holds by construction rather than by measurement (finding
 * C7). An accessor makes the withheld case answerable — the core really did ask the
 * host, and the host really did refuse — which is the clause that separates "ran the
 * JS core" from "never looked".
 */
function withBuiltinBinding(override: string, fn: () => any): { result: any; requested: string[]; reads: number } {
  const process_ = globalThis.process;
  const original = process_.getBuiltinModule;
  const requested: string[] = [];
  let reads = 0;
  if (override === "absent") {
    Object.defineProperty(process_, "getBuiltinModule", {
      configurable: true,
      enumerable: true,
      get() { reads += 1; return undefined; },
    });
  } else {
    process_.getBuiltinModule =
      override === "throw"
        ? () => {
            requested.push("throwing");
            throw new Error("host binding unavailable");
          }
        : (id: string) => {
            requested.push(id);
            return original.call(process_, id);
          };
  }
  try {
    return { result: fn(), requested, reads };
  } finally {
    delete (process_ as Record<string, any>).getBuiltinModule;
    if (original !== undefined) process_.getBuiltinModule = original;
  }
}

test("sha256HexSync answers from the host native SHA-256 and all three paths agree", async () => {
  if (typeof globalThis.process?.getBuiltinModule !== "function") {
    assert.fail("this case asserts the native routing and needs a host that exposes the binding");
  }
  for (const { label, text } of SHA_PATH_CORPUS) {
    const reference = createHash("sha256").update(text, "utf8").digest("hex");
    // Two calls: the binding must be looked up on each one, never cached.
    const observed = withBuiltinBinding("count", () => [sha256HexSync(text), sha256HexSync(text)]);
    assert.equal(
      observed.requested.filter((id) => id === "crypto").length >= 2, true,
      `${label}: the native path answered, and answered per call (got ${JSON.stringify(observed.requested)})`,
    );
    const [first, second] = observed.result;
    assert.match(first, /^[0-9a-f]{64}$/, `${label}: lowercase 64-hex`);
    assert.equal(first, second, `${label}: repeated calls agree`);
    assert.equal(first, reference, `${label}: native sync digest equals the node:crypto reference`);
    assert.equal(await sha256Hex(text), reference, `${label}: WebCrypto agrees with the native path`);

    // The same bytes with the binding withheld must answer identically: that is
    // the browser condition, and the pure-JS core is what serves it. The read count
    // is what proves the serving was the JS core after a refused lookup (C7) — the
    // `count` case above is the control that makes a counted read mean something.
    const withheld = withBuiltinBinding("absent", () => sha256HexSync(text));
    assert.equal(withheld.result, reference, `${label}: pure-JS path agrees with the native path`);
    assert.ok(withheld.reads >= 1, `${label}: the core consulted the host and the host withheld the binding (got ${withheld.reads} reads)`);

    // A binding that exists and then fails must not throw out of a digest.
    const throwing = withBuiltinBinding("throw", () => sha256HexSync(text));
    assert.equal(throwing.result, reference, `${label}: a failing lookup falls back to the JS core`);
  }
});

// ---------------------------------------------------------------------------
// Published vectors (AC2)
// ---------------------------------------------------------------------------

test("published vectors are frozen and reproduce from their own fixtures", async () => {
  assert.ok(PRE_EXECUTION_CANONICAL_VECTORS.length >= 4, "both contracts and both stages are covered");
  const contracts = new Set();
  for (const vector of PRE_EXECUTION_CANONICAL_VECTORS) {
    assert.equal(Object.isFrozen(vector), true);
    assert.match(vector.digest, /^[a-f0-9]{64}$/);
    const entry = (vectors as Record<string, any>)[vector.description];
    assert.ok(entry, `no fixture published for vector "${vector.description}"`);
    assert.equal(entry.contract, vector.contract, `${vector.description} contract id drifted`);
    contracts.add(vector.contract);
    const digest = vector.contract === PRE_EXECUTION_SNAPSHOT_CONTRACT_ID
      ? await digestSnapshot(entry.value)
      : await digestReceipt(entry.value);
    assert.equal(digest, vector.digest, `${vector.description} digest drifted`);
  }
  assert.deepEqual([...contracts].sort(), [PRE_EXECUTION_SNAPSHOT_CONTRACT_ID, PRE_EXECUTION_RECEIPT_CONTRACT_ID]);
});

test("vector descriptions are unique so a fixture cannot be silently unbound", () => {
  const descriptions = PRE_EXECUTION_CANONICAL_VECTORS.map((v) => v.description);
  assert.equal(new Set(descriptions).size, descriptions.length);
  assert.deepEqual(Object.keys(vectors).sort(), descriptions.slice().sort(),
    "the fixture map and the published vectors name the same set");
});

test("the vectors fixture payloads validate through the public entries and bind each other", async () => {
  const [specSnapshotVector, planSnapshotVector, specReceiptVector, planReceiptVector] =
    PRE_EXECUTION_CANONICAL_VECTORS.map((vector) => (vectors as Record<string, any>)[vector.description].value);
  assert.equal(validateSnapshot(specSnapshotVector).ok, true);
  assert.equal(validateSnapshot(planSnapshotVector).ok, true);
  assert.equal(validateReceipt(specReceiptVector).ok, true);
  assert.equal(validateReceipt(planReceiptVector).ok, true);

  const specDigest = await digestSnapshot(specSnapshotVector);
  assert.equal(planSnapshotVector.parentSpecSnapshotDigest, specDigest,
    "the Plan vector descends from the Product vector in the same set");
  assert.equal(specReceiptVector.snapshotDigest, specDigest);
  assert.equal(planReceiptVector.snapshotDigest, await digestSnapshot(planSnapshotVector));
  assert.equal(
    (await validateAgainst(specReceiptVector, specSnapshotVector, POLICY_VERSION)).ok,
    true,
    "the published receipt passes its own authoritative entry",
  );
  assert.equal(
    (await validateAgainst(planReceiptVector, planSnapshotVector, POLICY_VERSION)).ok,
    true,
  );
});

test("the published limits are the same object the fixture discloses", () => {
  assert.deepEqual({ ...PRE_EXECUTION_VECTORS.limits }, {
    artifacts: 32,
    contexts: 16,
    findings: 64,
    evidencePerFinding: 8,
    parentReceipts: 8,
    receiptDiagnostics: 8,
    unitIdChars: 128,
    revisionIdChars: 128,
    idChars: 128,
    pathChars: 1024,
    identifierChars: 160,
    claimChars: 2048,
    reproducerChars: 1024,
    evidenceChars: 1024,
    resolutionEvidenceChars: 2048,
    policyChars: 64,
    diagnosticChars: 512,
    artifactBytes: 4 * 1024 * 1024,
    snapshotBytes: 32 * 1024,
    receiptBytes: 64 * 1024,
    diagnostics: 50,
  }, "a limit rename must fail here, not silently widen a consumer's expectation");
});

// ---------------------------------------------------------------------------
// #305 — `## Impact` is a required section (14, not 13)
//
// It shipped as a tolerated extra (fix #258) while five published surfaces
// already promised 14 sections including it: `template/AGENTS.md`,
// `docs/workflow/MIGRATION.md`, `docs/workflow/LANE_FLOW.md`,
// `skills/init-workspace/SKILL.md` and both unit-doc templates. A required
// heading is the only place the machine can agree with them; the *content*
// check lives in `scripts/promise-coherence.mjs`.
// ---------------------------------------------------------------------------

test("#305 the required section list carries Impact between Acceptance criteria and Non-goals", () => {
  assert.deepEqual([...UNIT_DOC_REQUIRED_SECTIONS], [
    "Objective",
    "Why",
    "User outcome",
    "Acceptance criteria",
    "Impact",
    "Non-goals",
    "Future cost",
    "Applicable tests",
    "Known pre-existing issues",
    "Tasks",
    "Evidence",
    "Progress log",
    "Next",
    "References",
  ]);
});

test("#305 the selector rejects a unit document without ## Impact", () => {
  const result = select(toySpec({ Impact: undefined }));
  assert.equal(result.ok, false);
  assert.deepEqual([...result.errors], [{ code: "selector-heading-missing", heading: "Impact" }]);
});

test("#305 the selector rejects ## Impact out of the required order", () => {
  // Same headings, Impact moved after Non-goals: presence alone is not the contract.
  const moved = toySpec()
    .replace("## Impact\n\nWhat it touches.\n", "")
    .replace("## Future cost\n", "## Impact\n\nWhat it touches.\n\n## Future cost\n");
  const result = select(moved);
  assert.equal(result.ok, false);
  assert.deepEqual([...result.errors], [{ code: "selector-heading-order", heading: "Impact" }]);
});

test("#305 the selector still tolerates untracked extras beside the 14 required sections", () => {
  // `## Future`, `## Issue`, `## Branch` are not in the contract: tolerated, never
  // required, and their bytes stay inside the projection.
  const withExtras = toySpec({ "Non-goals": "## Non-goals\n\n- Not S2.\n\n## Future\n\nDeferred idea.\n" });
  const clean = select(withExtras);
  assert.equal(clean.ok, true, JSON.stringify(clean.errors ?? null));
  assert.ok(clean.content.includes("## Future"), "an untracked section rides inside the projection");
});
