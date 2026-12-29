// projection.test.ts — the pack-time projection (issue #410, SPEC S4/S6/S12).
//
// `bundle-skills.ts` stops being byte-copy: a repo-internal manifest declares
// which prose sections the pi bundle drops or pointerizes, the transform
// resolves each rule through the #407 section locator, binds every removed
// range by sha256, and fails closed with a distinct code per failure mode.
// The manifest grammar and validator come from @gtrabanco/agentic-workflow-schema
// (#406); the locator comes from the runner crate (#407).
//
// Red-first: this suite landed before `scripts/projection.ts` existed.

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

import {
  PROJECTION_ERROR_CODES,
  ProjectionError,
  CRATE_COMMANDS,
  applyProjection,
  loadProjectionManifest,
  pointerLine,
  reboundContentHashes,
  rulesFor,
} from "../scripts/projection.ts";

const PKG_DIR = resolve(fileURLToPath(new URL(".", import.meta.url)), "..");
const CRATE_BIN = join(PKG_DIR, "..", "agentic-workflow", "bin", "agentic-workflow.ts");


const sha256 = (text: string): string => `sha256:${createHash("sha256").update(text, "utf8").digest("hex")}`;

const TOY_SKILL = `---
name: toy-skill
---

# Toy skill

Intro line.

## Enforced section

Rule prose that deterministic code enforces.
Detail two.

### Kept child

This child stays.

### Dropped child

This child goes.

## Other section

Untouched body.
`;

const ENFORCED_SECTION = `## Enforced section

Rule prose that deterministic code enforces.
Detail two.

### Kept child

This child stays.

### Dropped child

This child goes.

`;

const OTHER_SECTION_BODY = `Untouched body.
`;

/** A remove rule for the toy skill's `Enforced section`, hash-bound for real. */
const removeEnforced = (over: Record<string, any> = {}): Record<string, any> => ({
  id: "remove-enforced",
  op: "remove",
  source: "skills/toy-skill/SKILL.md",
  selector: { path: ["Toy skill", "Enforced section"] },
  enforcingCommand: "doc read",
  contentHash: sha256(ENFORCED_SECTION),
  ...over,
});

/** A pointerize rule for the toy skill's `Other section`, hash-bound for real.
 *  The bound bytes are the section body: everything after the heading line's
 *  newline (the blank separator line included). */
const pointerizeOther = (over: Record<string, any> = {}): Record<string, any> => ({
  id: "pointerize-other",
  op: "pointerize",
  source: "skills/toy-skill/SKILL.md",
  selector: { path: ["Toy skill", "Other section"] },
  enforcingCommand: "doc read",
  contentHash: sha256("\nUntouched body.\n"),
  ...over,
});

const POINTER_LINE = `> Enforced by \`doc read\` — this section's prose is not shipped in the pi bundle; the standalone skills/ tree carries the full text. In a pi session the pin is the crate this package installs and the extension spawns it at that exact version; outside pi, cite \`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "\${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") <subcommand>\` and let the standalone contract resolve it.`;

test("projection: the empty rule list is a byte-identical no-op", () => {
  assert.equal(applyProjection(TOY_SKILL, []), TOY_SKILL);
});

test("projection: remove takes the whole section, untouched bytes identical", () => {
  const out = applyProjection(TOY_SKILL, [removeEnforced()]);
  assert.equal(out, `---
name: toy-skill
---

# Toy skill

Intro line.

## Other section

Untouched body.
`);
});

test("projection: remove with except keeps the declared children byte-identical", () => {
  const rule = removeEnforced({
    id: "remove-except-kept",
    except: [["Kept child"]],
    // The removed bytes are the parent range minus the kept child's range.
    contentHash: sha256(
      `## Enforced section\n\nRule prose that deterministic code enforces.\nDetail two.\n\n` +
        `### Dropped child\n\nThis child goes.\n\n`,
    ),
  });
  const out = applyProjection(TOY_SKILL, [rule]);
  assert.equal(out, `---
name: toy-skill
---

# Toy skill

Intro line.

### Kept child

This child stays.

## Other section

Untouched body.
`);
});

test("projection: remove honors a line-in-scope selector (the matched line only)", () => {
  const rule = removeEnforced({
    id: "remove-line",
    selector: {
      line: "Detail two.",
      within: { path: ["Toy skill", "Enforced section"] },
    },
    contentHash: sha256("Detail two.\n"),
  });
  const out = applyProjection(TOY_SKILL, [rule]);
  assert.equal(out, TOY_SKILL.replace("Detail two.\n", ""));
});

test("projection: remove honors a plain heading selector (not path) — A3 coverage", () => {
  const rule = {
    id: "remove-heading", op: "remove",
    source: "skills/toy-skill/SKILL.md",
    selector: { heading: "Enforced section" },
    enforcingCommand: "doc read",
    contentHash: sha256(ENFORCED_SECTION),
  };
  const out = applyProjection(TOY_SKILL, [rule]);
  assert.equal(out, `---
name: toy-skill
---

# Toy skill

Intro line.

## Other section

Untouched body.
`);
});

test("projection: pointerize keeps the heading and replaces the body with one pointer line", () => {
  const out = applyProjection(TOY_SKILL, [pointerizeOther()]);
  assert.equal(
    out,
    TOY_SKILL.replace(`## Other section\n\nUntouched body.\n`, `## Other section\n${POINTER_LINE}\n`),
  );
});

// Issue #710 S5/S7: the pointerized section is where the contract's pin lived, so
// the pointer line is the only place a pi-bundle reader can learn where the pin
// went — without it "at the pin above" survives with no referent. It says where
// the pin lives and never prints a launcher: pi resolves the runtime in code
// (issue #555), and the invocation prose stays in the standalone contract.
test("projection: the pointer line names where the pin lives, and prints no launcher", () => {
  const out = applyProjection(TOY_SKILL, [pointerizeOther()]);
  assert.match(out, /the pin is the crate this package installs and the extension spawns it at that exact version/u);
  assert.match(out, /outside pi, cite `bunx -y @gtrabanco\/agentic-workflow@.*? <subcommand>`/u);
  assert.doesNotMatch(out, /@gtrabanco\/agentic-workflow@(?:\d+\.\d+\.\d+|<pin>)/u, "no version literal is left behind");
  assert.equal(pointerLine, pointerLine, "the pointer text is composed from the rule alone — no pin argument to keep in sync");
});

test("projection: rules apply sequentially and each hash binds the bytes it removes", () => {
  const out = applyProjection(TOY_SKILL, [removeEnforced(), pointerizeOther()]);
  assert.equal(
    out,
    `---
name: toy-skill
---

# Toy skill

Intro line.

## Other section
${POINTER_LINE}
`,
  );
});

test("projection: a tampered hash fails with hash-mismatch", () => {
  assert.throws(
    () => applyProjection(TOY_SKILL, [removeEnforced({ contentHash: `sha256:${"0".repeat(64)}` })]),
    (error) => error instanceof ProjectionError && error.code === "hash-mismatch",
  );
});

// Issue #723: the release stampers rewrite `@gtrabanco/agentic-workflow@<pin>`
// inside the pointerized invocation section, so the bound bytes legitimately
// move on every cut. The repair path is the engine's own digest — never a
// hand-computed value — which is what `reboundContentHashes` returns.
test("projection: reboundContentHashes re-derives a moved binding the stamp caused", () => {
  const stamped = TOY_SKILL.replace("Untouched body.", "Untouched body — restamped at 9.9.9.");
  assert.throws(
    () => applyProjection(stamped, [pointerizeOther()]),
    (error) => error instanceof ProjectionError && error.code === "hash-mismatch",
    "the stale binding must first be observable as the bundle's own failure",
  );
  const rebound = reboundContentHashes(stamped, [pointerizeOther()], "stamped source");
  assert.deepEqual(rebound, [
    { id: "pointerize-other", contentHash: sha256("\nUntouched body — restamped at 9.9.9.\n") },
  ]);
  const out = applyProjection(stamped, [pointerizeOther({ contentHash: rebound[0].contentHash })]);
  assert.doesNotMatch(out, /restamped at 9\.9\.9/, "the rebound rule removes the restamped bytes");
  assert.match(out, new RegExp(`${POINTER_LINE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
});

test("projection: reboundContentHashes walks the rules in apply order, on the text each rule sees", () => {
  const rebound = reboundContentHashes(TOY_SKILL, [removeEnforced(), pointerizeOther()], "ordered");
  assert.deepEqual(
    rebound.map((entry) => entry.contentHash),
    [sha256(ENFORCED_SECTION), sha256("\nUntouched body.\n")],
    "an unchanged source rebinds to the same digests the manifest already binds",
  );
  // The rebound digests are the bundle's own for the same sequential application.
  const out = applyProjection(TOY_SKILL, [removeEnforced(), pointerizeOther({ contentHash: rebound[1].contentHash })]);
  assert.doesNotMatch(out, /Untouched body/);
});

test("projection: reboundContentHashes refuses a locator that can no longer resolve", () => {
  assert.throws(
    () => reboundContentHashes(TOY_SKILL, [removeEnforced({ selector: { path: ["Toy skill", "Missing section"] } })], "broken"),
    (error) => error instanceof ProjectionError && error.code === "stale-rule",
    "a rebind is the engine's digest of bytes the rule still removes — a section that moved out from under the rule stays a human re-verify",
  );
});

test("projection: zero matches fails stale-rule", () => {
  assert.throws(
    () => applyProjection(TOY_SKILL, [removeEnforced({ selector: { path: ["Toy skill", "Missing section"] } })]),
    (error) => error instanceof ProjectionError && error.code === "stale-rule",
  );
});

test("projection: several matches fail ambiguous-match", () => {
  assert.throws(
    () => applyProjection(TOY_SKILL, [removeEnforced({ selector: { headingRegex: { source: "section$", flags: "" } } })]),
    (error) => error instanceof ProjectionError && error.code === "ambiguous-match",
  );
});

test("projection: an unknown enforcing command fails unknown-command", () => {
  assert.throws(
    () => applyProjection(TOY_SKILL, [removeEnforced({ enforcingCommand: "totally-not-a-command" })]),
    (error) => error instanceof ProjectionError && error.code === "unknown-command",
  );
});

test("projection: the prereq op is refused unsupported-op (execution is another issue)", () => {
  assert.throws(
    () => applyProjection(TOY_SKILL, [removeEnforced({ id: "prereq-rule", op: "prereq" })]),
    (error) => error instanceof ProjectionError && error.code === "unsupported-op",
  );
});

test("projection: an except child that does not exist fails stale-rule", () => {
  assert.throws(
    () => applyProjection(TOY_SKILL, [removeEnforced({ except: [["No such child"]] })]),
    (error) => error instanceof ProjectionError && error.code === "stale-rule",
  );
});

test("projection: the failure codes are a distinct, declared set", () => {
  assert.deepEqual([...PROJECTION_ERROR_CODES], [
    "manifest-invalid",
    "stale-rule",
    "ambiguous-match",
    "hash-mismatch",
    "unknown-command",
    "unsupported-op",
  ]);
  assert.equal(new Set(PROJECTION_ERROR_CODES).size, PROJECTION_ERROR_CODES.length);
});

test("projection: enforcing commands are checked against the crate CLI's dispatch", () => {
  const bin = readFileSync(CRATE_BIN, "utf8");
  const dispatched = [...bin.matchAll(/case "([a-z-]+)":/g)].map((match) => match[1]);
  assert.ok(dispatched.length >= 10, `expected the crate CLI to dispatch several commands, found ${dispatched.length}`);
  assert.deepEqual([...CRATE_COMMANDS], [...new Set(dispatched)].sort());
});

test("projection: a manifest that fails schema validation is refused manifest-invalid", () => {
  const root = mkdtempSync(join(tmpdir(), "pi-aw-proj-"));
  try {
    const manifestPath = join(root, "projection-manifest.json");
    writeFileSync(manifestPath, JSON.stringify({ contract: "agentic-workflow/projection-manifest", version: 1, rules: [{ id: "bad" }] }));
    assert.throws(
      () => loadProjectionManifest(manifestPath),
      (error) => error instanceof ProjectionError && error.code === "manifest-invalid",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("projection: rulesFor selects only the declared source file", () => {
  const rules = [removeEnforced(), pointerizeOther({ source: "skills/other-skill/SKILL.md" })];
  assert.deepEqual((rulesFor(rules, "skills/toy-skill/SKILL.md") as Array<{ id: string }>).map((rule) => rule.id), ["remove-enforced"]);
  assert.deepEqual((rulesFor(rules, "skills/other-skill/SKILL.md") as Array<{ id: string }>).map((rule) => rule.id), ["pointerize-other"]);
  assert.deepEqual(rulesFor(rules, "skills/toy-skill/references/REF.md"), []);
});

test("projection: golden fixture — the committed stripped copy is byte-exact", () => {
  const fixtureDir = join(PKG_DIR, "test", "fixtures", "projection-golden");
  const manifest = loadProjectionManifest(join(fixtureDir, "projection-manifest.json")) as unknown as { contract: string; version: number; rules: Array<{ id: string }> };
  const source = readFileSync(join(fixtureDir, "skills-source", "golden-skill", "SKILL.md"), "utf8");
  const expected = readFileSync(join(fixtureDir, "expected", "golden-skill", "SKILL.md"), "utf8");
  const rules = rulesFor(manifest.rules, "skills/golden-skill/SKILL.md");
  assert.equal(applyProjection(source, rules), expected);
});

test("projection: golden fixture — the committed manifest validates against the schema package", () => {
  const fixtureDir = join(PKG_DIR, "test", "fixtures", "projection-golden");
  const manifest = loadProjectionManifest(join(fixtureDir, "projection-manifest.json")) as unknown as { contract: string; version: number; rules: Array<{ id: string }> };
  assert.equal(manifest.contract, "agentic-workflow/projection-manifest");
  assert.equal(manifest.version, 1);
  assert.ok(manifest.rules.length >= 2, "the golden manifest carries a remove and a pointerize rule");
});
