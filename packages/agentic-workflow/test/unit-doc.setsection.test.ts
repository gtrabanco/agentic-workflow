// test-obligation: protects=packages/agentic-workflow/src/edit/UnitDoc.ts,packages/agentic-workflow/bin/agentic-workflow.ts obligations=contract,failure-path,boundary

/**
 * Corpus for issue #1187 — the unit-doc editing writers' fail-open seam
 * (fix `1187-unit-doc-setsection-fail-open`) — and issue #1189 — the two-home
 * write resolution (fix `1189-unit-doc-fix-layout-ops`).
 *
 * Two faces are pinned here, at the SDK boundary and at the CLI boundary:
 *
 *  - **the splice window** — `setSection` rewrites a section by a
 *    line-anchored, fence-safe window over the #407 locator, so a previous
 *    line without its trailing newline, or a fenced `## ` example inside a
 *    body, never splits or duplicates a sibling section (S2, S4, S5);
 *  - **the verdict** — a body the shape rejects is refused before the write
 *    (file byte-unchanged, `ok: false` receipt) and every editing op's fail
 *    receipt is a nonzero exit, in text and `--json` modes (S1, S8).
 *
 * Plus the two-home face (#1189): the write arms (`setSection`, `evidence`,
 * `progress`) resolve their target through the same `resolveUnitDoc` candidate
 * list the reader half carries — features first, `docs/fix` as fallback — so a
 * fix-layout unit is writable and its receipt's `path` names the addressed
 * home; `create` refuses no more for a fix-tree-only slug; and a write refusal
 * of the resolution class exits nonzero in text and `--json` modes.
 *
 * The committed `edit.test.ts` + `provenance.test.ts` cases are the green
 * boundary: a good body still writes and the receipts keep their stdout shape.
 */

import test, { after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { create, progress_logEntry, setSection, validate } from "../src/edit/UnitDoc.ts";
import { SectionLocatorError } from "../src/doc/section-locator.ts";

const BIN = fileURLToPath(new URL("../bin/agentic-workflow.ts", import.meta.url));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "unit-doc-1187-"));

after(() => fs.rmSync(TMP, { recursive: true, force: true }));

let counter = 0;
/** A fresh toy workspace with one legacy unit created by the writer itself. */
function seedLegacy(): { root: string; slug: string; doc: string } {
  counter += 1;
  const slug = `1187-probe-${counter}`;
  const root = path.join(TMP, `ws-${counter}`);
  const dir = path.join(root, "docs", "features", slug);
  fs.mkdirSync(dir, { recursive: true });
  create(dir, slug);
  return { root, slug, doc: path.join(dir, "SPEC.md") };
}

const digest = (file: string): string => createHash("sha256").update(fs.readFileSync(file, "utf8")).digest("hex");
const count = (text: string, needle: string): number => text.split(needle).length - 1;

/** A fresh toy workspace whose unit lives in the fix tree only (no features home). */
function seedFixOnly(): { root: string; slug: string; doc: string } {
  counter += 1;
  const slug = `1189-probe-${counter}`;
  const root = path.join(TMP, `ws-fix-${counter}`);
  const dir = path.join(root, "docs", "fix", slug);
  fs.mkdirSync(dir, { recursive: true });
  // Created by the writer itself (in the features home), then moved to the
  // fix home — the same fixture pattern obligations-invocation.test.ts uses,
  // because `create` is the features-home writer this unit does not re-point.
  const seedDir = path.join(root, "docs", "features", slug);
  fs.mkdirSync(seedDir, { recursive: true });
  create(seedDir, slug);
  fs.renameSync(path.join(seedDir, "SPEC.md"), path.join(dir, "SPEC.md"));
  fs.rmSync(seedDir, { recursive: true, force: true });
  return { root, slug, doc: path.join(dir, "SPEC.md") };
}

/** A workspace whose slug lives in both homes (features first wins). */
function seedBothHomes(): { root: string; slug: string; featureDoc: string; fixDoc: string } {
  counter += 1;
  const slug = `1189-both-${counter}`;
  const root = path.join(TMP, `ws-both-${counter}`);
  const featureDir = path.join(root, "docs", "features", slug);
  const fixDir = path.join(root, "docs", "fix", slug);
  fs.mkdirSync(featureDir, { recursive: true });
  fs.mkdirSync(fixDir, { recursive: true });
  create(featureDir, slug);
  fs.copyFileSync(path.join(featureDir, "SPEC.md"), path.join(fixDir, "SPEC.md"));
  return { root, slug, featureDoc: path.join(featureDir, "SPEC.md"), fixDoc: path.join(fixDir, "SPEC.md") };
}

function run(root: string, args: string[]) {
  const result = spawnSync(process.execPath, [BIN, "unit-doc", ...args], { cwd: root, encoding: "utf8" });
  return { code: result.status, stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
}

// A body that breaks the unit-doc shape: a second `## Progress log` heading
// duplicates a section the legacy carrier requires, so the merged document
// cannot validate and the writer must refuse it before the write.
const BAD_AC_BODY = "- **AC1** — one criterion\n\n## Progress log\n\nsecond progress log\n";

// ── AC1 — the three-write sequence over a no-trailing-newline document ────

test("AC1: Next → Log → References over a no-trailing-newline doc leaves one of each heading and validates", () => {
  const { doc } = seedLegacy();
  fs.writeFileSync(doc, fs.readFileSync(doc, "utf8").replace(/\n+$/, ""), "utf8");

  setSection(doc, "Next", "P1 — the next thing\n");
  setSection(doc, "Progress log", "2026-12-31 10:00 — did a thing → abc1234 — next: the next thing\n");
  setSection(doc, "References", "- #1187\n");

  const text = fs.readFileSync(doc, "utf8");
  assert.equal(count(text, "## Acceptance criteria"), 1, "exactly one Acceptance criteria heading");
  assert.equal(count(text, "## Progress log"), 1, "exactly one Progress log heading");
  assert.equal(count(text, "## Next"), 1, "exactly one Next heading");
  assert.equal(count(text, "## References"), 1, "exactly one References heading");
  assert.equal(validate(text).ok, true, `validate: ${validate(text).violations.join("; ")}`);
});

// ── AC2 — a fenced fake heading inside a replaced body survives fenced ─────

test("AC2: a fenced ## example inside the replaced body stays fenced and validates", () => {
  const { doc } = seedLegacy();
  const body = [
    "- P1 — example (validator: `true` exits 0)",
    "",
    "```markdown",
    "## Fake Heading",
    "```",
    "",
  ].join("\n");
  setSection(doc, "Tasks", body);

  const text = fs.readFileSync(doc, "utf8");
  assert.equal(count(text, "```markdown"), 1, "the fence stays one block");
  const fenceAt = text.indexOf("```markdown");
  const fakeAt = text.indexOf("## Fake Heading");
  const closeAt = text.indexOf("```", fenceAt + 3);
  assert.ok(fenceAt !== -1 && fakeAt > fenceAt && fakeAt < closeAt, "the fake heading is inside its fence");
  assert.equal(validate(text).ok, true, `validate: ${validate(text).violations.join("; ")}`);
});

// ── AC3 / OB1 — a shape-breaking body is never persisted ───────────────────

test("AC3: setSection refuses a shape-breaking body and the file keeps its bytes", () => {
  const { doc } = seedLegacy();
  const before = digest(doc);
  const receipt = setSection(doc, "Acceptance criteria", BAD_AC_BODY);
  assert.equal(receipt.ok, false, "the receipt answers the refusal");
  assert.equal(digest(doc), before, "the file is byte-unchanged");
  assert.equal(receipt.before, receipt.after, "both digests are the pre-write digest");
});

test("AC3: the CLI answers the refused receipt with a nonzero exit (text and --json)", () => {
  const { root, slug, doc } = seedLegacy();
  const before = digest(doc);
  const bodyFile = path.join(root, "bad-body.md");
  fs.writeFileSync(bodyFile, BAD_AC_BODY, "utf8");

  const text = run(root, [slug, "setSection", "Acceptance criteria", bodyFile]);
  assert.notEqual(text.code, 0, "text mode exit");
  assert.match(text.stdout, /Receipt: fail/);
  const json = run(root, [slug, "setSection", "Acceptance criteria", bodyFile, "--json"]);
  assert.notEqual(json.code, 0, "--json mode exit");
  assert.equal(JSON.parse(json.stdout).ok, false);
  assert.equal(digest(doc), before, "the file is byte-unchanged");
});

// ── AC4 / OB4 — a fail receipt is never green, per op ──────────────────────

test("AC4: a malformed progress entry exits nonzero in text and --json modes", () => {
  const { root, slug } = seedLegacy();
  const entry = JSON.stringify({ ts: "not-a-timestamp", what: "x", ref: "abc", next: "y" });
  const text = run(root, [slug, "progress", entry]);
  assert.notEqual(text.code, 0);
  const json = run(root, [slug, "progress", entry, "--json"]);
  assert.notEqual(json.code, 0);
});

test("AC4: NO_MATCH / AMBIGUOUS_MATCH refuse typed, exit 2, before any write (setSection)", () => {
  const { root, slug, doc } = seedLegacy();
  const before = digest(doc);

  const missing = run(root, [slug, "setSection", "Specs", "body"]);
  assert.equal(missing.code, 2, "a NO_MATCH name is a use refusal, exit 2");
  assert.match(missing.stderr, /NO_MATCH/);
  assert.equal(digest(doc), before, "the file is byte-unchanged");

  fs.writeFileSync(doc, fs.readFileSync(doc, "utf8") + "\n## References\n\nsecond copy\n", "utf8");
  const ambiguousBefore = digest(doc);
  const ambiguous = run(root, [slug, "setSection", "References", "body"]);
  assert.equal(ambiguous.code, 2, "a duplicated section is ambiguous, exit 2");
  assert.match(ambiguous.stderr, /AMBIGUOUS_MATCH/);
  assert.equal(digest(doc), ambiguousBefore, "the file is byte-unchanged");
});

test("AC4: setSection raises SectionLocatorError typed for NO_MATCH", () => {
  const { doc } = seedLegacy();
  // `Specs` is addressable (it belongs to the re-cut shape) but this legacy
  // carrier does not hold it: the locator is what answers the miss.
  assert.throws(
    () => setSection(doc, "Specs", "x"),
    (error: unknown) => error instanceof SectionLocatorError || (error as Error).name === "SectionLocatorError",
  );
});

// ── AC5 — a good body still writes and the receipt shape stays stable ──────

test("AC5: a clean body answers Receipt: pass with exit 0 and the same stdout shape", () => {
  const { root, slug, doc } = seedLegacy();
  const result = run(root, [slug, "setSection", "Objective", "New objective body"]);
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /EDIT unitDoc\.setSection — /);
  assert.match(result.stdout, /Schema: unit-doc-section@1 · Receipt: pass/);
  assert.match(result.stdout, /Before: [0-9a-f]{8} · After: [0-9a-f]{8}/);
  assert.match(fs.readFileSync(doc, "utf8"), /New objective body/);
});

test("AC5: a good progress entry still writes with exit 0", () => {
  const { root, slug } = seedLegacy();
  const entry = JSON.stringify({ ts: "2026-09-22 14:30", what: "did x", ref: "abc123", next: "do y" });
  const result = run(root, [slug, "progress", entry]);
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /Receipt: pass/);
});

// ── AC6 — the locator is reused, never re-derived ──────────────────────────

test("AC6: UnitDoc.ts carries no raw heading scan — the locator is the one scanner", () => {
  const source = fs.readFileSync(fileURLToPath(new URL("../src/edit/UnitDoc.ts", import.meta.url)), "utf8");
  assert.equal(count(source, 'indexOf("\\n## "'), 0, "no raw \\n## scan");
  assert.equal(count(source, "indexOf(heading"), 0, "no raw heading scan");
  assert.match(source, /from "\.\.\/doc\/section-locator\.ts"/, "the splice imports the published locator");
});

// ── #1189 — the two-home write resolution (S1, AC1–AC3) ───────────────────

test("#1189 S1: a fix-tree-only unit is writable through setSection — exit 0, Receipt: pass, bytes change", () => {
  const { root, slug, doc } = seedFixOnly();
  const before = fs.readFileSync(doc, "utf8");
  const first = run(root, [slug, "setSection", "Next", "P1 — the next thing"]);
  assert.equal(first.code, 0, `setSection over a fix-tree-only doc: ${first.stderr}`);
  assert.match(first.stdout, /Schema: unit-doc-section@1 · Receipt: pass/);
  assert.notEqual(fs.readFileSync(doc, "utf8"), before, "the addressed doc's bytes changed");
  assert.match(fs.readFileSync(doc, "utf8"), /P1 — the next thing/);
  // the doc the writer addressed is the one validate already resolves
  const validated = run(root, [slug, "validate"]);
  assert.equal(validated.code, 0, validated.stderr);
});

test("#1189 S1: a fix-tree-only unit is writable through evidence and progress", () => {
  const { root, slug, doc } = seedFixOnly();
  const evidence = run(root, [slug, "evidence", JSON.stringify({ ac: "AC1", command: "bun test", exitDigest: "sha256:abc", output: "ok", verifiedBy: "agent" })]);
  assert.equal(evidence.code, 0, `evidence over a fix-tree-only doc: ${evidence.stderr}`);
  assert.match(evidence.stdout, /Schema: evidence-table@1 · Receipt: pass/);
  const progress = run(root, [slug, "progress", JSON.stringify({ ts: "2026-09-22 14:30", what: "did x", ref: "abc123", next: "do y" })]);
  assert.equal(progress.code, 0, `progress over a fix-tree-only doc: ${progress.stderr}`);
  assert.match(progress.stdout, /Schema: progress-log@1 · Receipt: pass/);
  assert.match(fs.readFileSync(doc, "utf8"), /did x → abc123/);
});

test("#1189 S1: the receipt's path names the addressed home (fix tree)", () => {
  const { root, slug } = seedFixOnly();
  const text = run(root, [slug, "setSection", "Next", "P1 — the next thing"]);
  assert.equal(text.code, 0, text.stderr);
  assert.match(text.stdout, /docs[\\/]fix[\\/]/, "the text receipt names the fix home");
  const json = run(root, [slug, "setSection", "Next", "P1 — the next thing", "--json"]);
  assert.equal(json.code, 0, json.stderr);
  assert.match(JSON.parse(json.stdout).path, /docs[\\/]fix[\\/]/, "the json receipt names the fix home");
});

test("#1189 S1: a doc in both homes resolves deterministically — features first", () => {
  const { root, slug, featureDoc, fixDoc } = seedBothHomes();
  const fixBefore = digest(fixDoc);
  const result = run(root, [slug, "setSection", "Next", "P1 — the next thing"]);
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /docs[\\/]features[\\/]/, "the receipt names the features home");
  assert.match(fs.readFileSync(featureDoc, "utf8"), /P1 — the next thing/, "the features doc was addressed");
  assert.equal(digest(fixDoc), fixBefore, "the fix doc was untouched");
});

test("#1189 AC3: create against a fix-tree-only slug no longer refuses from the features-home computation", () => {
  counter += 1;
  const slug = `1189-create-${counter}`;
  const root = path.join(TMP, `ws-create-${counter}`);
  fs.mkdirSync(path.join(root, "docs", "fix", slug), { recursive: true });
  const result = run(root, [slug, "create"]);
  assert.doesNotMatch(result.stderr, /Directory does not exist/, "no features-home refusal");
  assert.notEqual(result.code, 2, `create exits 2 only on a refusal: ${result.stderr}`);
});

// ── #1189 S2 — a write refusal of the resolution class never exits green ──

test("#1189 S2: setSection over a slug that resolves to no unit doc refuses with exit 2, naming the homes checked", () => {
  counter += 1;
  const slug = `1189-nowhere-${counter}`;
  const root = path.join(TMP, `ws-nowhere-${counter}`);
  fs.mkdirSync(path.join(root, "docs"), { recursive: true });
  const text = run(root, [slug, "setSection", "Next", "a body"]);
  assert.equal(text.code, 2, `text mode refusal exit: ${text.stderr}`);
  assert.match(text.stderr, /EDIT REFUSAL —/, "the refusal rides the existing EDIT REFUSAL grammar");
  assert.match(text.stderr, /docs[\\/]features[\\/].*docs[\\/]fix[\\/]/, "the refusal names the homes checked");
  const json = run(root, [slug, "setSection", "Next", "a body", "--json"]);
  assert.equal(json.code, 2, "the --json caller sees the same exit");
  assert.match(json.stderr, /EDIT REFUSAL —/);
});

test("#1189 S2: evidence and progress over a slug that resolves to no unit doc refuse nonzero too", () => {
  counter += 1;
  const slug = `1189-nowhere-ev-${counter}`;
  const root = path.join(TMP, `ws-nowhere-ev-${counter}`);
  fs.mkdirSync(path.join(root, "docs"), { recursive: true });
  const evidence = run(root, [slug, "evidence", JSON.stringify({ ac: "AC1" })]);
  assert.equal(evidence.code, 2, `evidence refusal exit: ${evidence.stderr}`);
  const progress = run(root, [slug, "progress", JSON.stringify({ ts: "2026-09-22 14:30", what: "x", ref: "abc", next: "y" })]);
  assert.equal(progress.code, 2, `progress refusal exit: ${progress.stderr}`);
});

test("#1189 AC5: the reader half stays byte-stable over a fix-layout unit before and after a write", () => {
  const { root, slug } = seedFixOnly();
  const validateBefore = run(root, [slug, "validate"]);
  const hashBefore = run(root, [slug, "section-hash", "Acceptance criteria"]);
  const provenanceBefore = run(root, [slug, "provenance", "--json"]);
  // a write lands in the fix-tree doc
  const wrote = run(root, [slug, "setSection", "Next", "P1 — the next thing"]);
  assert.equal(wrote.code, 0, wrote.stderr);
  // the reader answers the same doc after the write
  const validateAfter = run(root, [slug, "validate"]);
  assert.equal(validateAfter.stdout, validateBefore.stdout, "validate answers the same doc");
  const hashAfter = run(root, [slug, "section-hash", "Acceptance criteria"]);
  assert.equal(hashAfter.stdout, hashBefore.stdout, "section-hash is byte-stable (the written section is not the AC section)");
  const provenanceAfter = run(root, [slug, "provenance", "--json"]);
  const before = JSON.parse(provenanceBefore.stdout);
  const after = JSON.parse(provenanceAfter.stdout);
  assert.equal(after.ok, before.ok, "provenance still answers ok after the write");
  assert.equal(after.schema, before.schema, "provenance keeps its schema shape");
  assert.equal(after.path, before.path, "provenance answers the same doc (the fix-tree home)");
  assert.equal(after.before, after.after, "a re-stamp is byte-identical (the stamp is a generation, not a revision counter)");
});
