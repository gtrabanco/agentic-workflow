// test-obligation: protects=packages/agentic-workflow/src/edit/UnitDoc.ts,packages/agentic-workflow/bin/agentic-workflow.ts obligations=contract,failure-path,boundary

/**
 * Corpus for issue #1187 — the unit-doc editing writers' fail-open seam
 * (fix `1187-unit-doc-setsection-fail-open`).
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
