#!/usr/bin/env node
// test-obligation: protects=docs/features/_TEMPLATE/SPEC.md,docs/fix/_TEMPLATE/SPEC.md,packages/agentic-workflow-schema/src/pre-execution.ts obligations=convention,contract

/**
 * unit-doc-contract.test.ts — one contract, four producers, zero drift.
 *
 * `UNIT_DOC_REQUIRED_SECTIONS` is the single authority for the unit document's
 * required section list, but four surfaces must agree with it or a document one
 * of them writes is rejected by another:
 *
 *   packages/agentic-workflow-schema/src/pre-execution.ts  the constant (owner)
 *   packages/agentic-workflow/src/edit/schema.ts          the SDK's duplicate
 *   packages/agentic-workflow/src/edit/UnitDoc.ts         the producer's skeleton
 *   docs/{features,fix}/_TEMPLATE/SPEC.md                  the human templates
 *
 * Since issue #643 the SDK carries no list of its own: it imports the owner's
 * table from the schema package (owner: `vocabulary-residency@1`), so what this
 * suite pins is the *chain* — the built `dist/` re-exports what the committed
 * source declares, and the crate re-exports that. The source text stays the
 * machine here for the same reason `tests/normative-drift.test.mjs` reads it:
 * `dist/` is a gitignored build artifact, and a contract test that silently
 * checked last release's semantics would be a false green.
 *
 * Fix #305 is why this exists: `## Impact` shipped in both templates and the
 * producer while the constant still said 13, so the selector rejected the
 * documents its own producers wrote. A second copy is allowed; a *drifting*
 * second copy is not.
 */

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

const read = (relative: string): string => fs.readFileSync(path.join(ROOT, relative), "utf8");

/** The quoted strings of the first `[...]` literal that follows `after`. */
function listAfter(text: string, after: string, file: string): string[] {
  const start = text.indexOf(after);
  assert.notEqual(start, -1, `${file} no longer declares ${after}`);
  const open = text.indexOf("[", start + after.length - 1);
  const close = text.indexOf("]", open);
  assert.ok(open !== -1 && close > open, `${file}: the list after ${after} is malformed`);
  return [...text.slice(open + 1, close).matchAll(/"([^"]+)"/g)].map((match) => match[1]);
}

/** The `## ` headings of a Markdown document, fence-aware. */
function headings(text: string): string[] {
  const out: string[] = [];
  let fence: string | null = null;
  for (const line of text.split(/\r?\n/)) {
    const run = /^\s*(`{3,}|~{3,})/.exec(line);
    if (run) {
      if (fence === null) fence = run[1];
      else if (line.trim().length === run[1].length && line.trim()[0] === fence[0]) fence = null;
      continue;
    }
    if (fence !== null) continue;
    const heading = /^## (.+)$/.exec(line);
    if (heading !== null) out.push(heading[1]);
  }
  return out;
}

const OWNER_FILE = "packages/agentic-workflow-schema/src/pre-execution.ts";
const SDK_FILE = "packages/agentic-workflow/src/edit/schema.ts";
const PRODUCER_FILE = "packages/agentic-workflow/src/edit/UnitDoc.ts";
const ROUTER_FILE = "packages/agentic-workflow/src/runner/unit-route.ts";

const owner = () => listAfter(read(OWNER_FILE), "UNIT_DOC_REQUIRED_SECTIONS = Object.freeze(", OWNER_FILE);
/** The re-cut list the owner publishes beside the legacy one (#308). */
const ownerSpecRef = () => listAfter(read(OWNER_FILE), "UNIT_DOC_SPEC_REF_SECTIONS = Object.freeze(", OWNER_FILE);

test("#305 the owner constant is the 14-section contract, Impact between AC and Non-goals", () => {
  assert.deepEqual(owner(), [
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

test("#305 the SDK re-exports the owner's list instead of duplicating it", async () => {
  const sdk = await import(pathToFileURL(path.join(ROOT, SDK_FILE)).href);
  assert.deepEqual([...sdk.UNIT_DOC_SECTIONS], owner(),
    `${SDK_FILE} reads the owner's list: the crate's spelling is an alias, never a second value`);
  assert.doesNotMatch(read(SDK_FILE), /export const UNIT_DOC_SECTIONS = \[/,
    "the SDK declares no list literal of its own");
});

test("#305/#308 the router reads the owner's two shapes instead of its own", async () => {
  // The triage step judges a unit doc against the shapes the selector accepts, so
  // it must read them rather than keep a third copy: when its copy lagged the
  // owner it answered TRIAGE on unit docs the selector rejects (blocker 3 of the
  // external verify). Since #643 that copy is gone.
  const router = await import(pathToFileURL(path.join(ROOT, ROUTER_FILE)).href);
  assert.ok(typeof router.run === "function" || typeof router.main === "function",
    `${ROUTER_FILE} still exports its entry point`);
  const source = read(ROUTER_FILE);
  assert.match(source, /UNIT_DOC_SECTION_SHAPES[\s\S]{0,80}from "@gtrabanco\/agentic-workflow-schema"/,
    `${ROUTER_FILE} imports the published shape table`);
  assert.doesNotMatch(source, /const UNIT_DOC_SECTION_SHAPES = Object\.freeze\(\{/,
    `${ROUTER_FILE} declares no shape table of its own`);
  // The shapes themselves are pinned once, against the owner, at the top of this file.
  assert.deepEqual(owner(), [...(await import(pathToFileURL(path.join(ROOT, SDK_FILE)).href)).UNIT_DOC_SECTIONS]);
  assert.equal(ownerSpecRef().length, 11, "the re-cut shape keeps its eleven headings");
});

test("#305 the producer's skeleton carries every required section in order", () => {
  const producer = read(PRODUCER_FILE);
  const start = producer.indexOf("const CANONICAL_SKELETON = `");
  assert.notEqual(start, -1, "the producer still declares a canonical skeleton");
  const end = producer.indexOf("`;", start);
  assert.ok(end > start, "the canonical skeleton is a closed template literal");
  const produced = headings(producer.slice(start, end));
  const required = owner();
  let cursor = -1;
  for (const section of required) {
    const at = produced.indexOf(section);
    assert.notEqual(at, -1, `the producer's skeleton is missing ## ${section}: its output would fail the selector`);
    assert.ok(at > cursor, `the producer emits ## ${section} out of contract order`);
    cursor = at;
  }
});

test("#305 every router fixture is a unit doc the contract accepts", () => {
  // A fixture that omits a required section proves nothing about triage: the run
  // fails on the shape before it classifies. `94-missing-section` is the one
  // deliberate exception — it exists to prove the MISSING path.
  const fixtureRoot = path.join(ROOT, "scripts/fixtures/catalog/docs");
  const required = owner();
  for (const folder of ["features", "fix"]) {
    const base = path.join(fixtureRoot, folder);
    for (const unit of fs.readdirSync(base).filter((name) => fs.statSync(path.join(base, name)).isDirectory())) {
      if (unit.startsWith("94-")) continue;
      const found = headings(fs.readFileSync(path.join(base, unit, "SPEC.md"), "utf8"));
      for (const section of required) {
        assert.ok(found.includes(section), `scripts/fixtures/catalog/docs/${folder}/${unit}/SPEC.md is missing ## ${section}`);
      }
    }
  }
});

// #308: both templates publish the re-cut shape, so the pin follows the shape the
// template declares. The legacy shape keeps its own proof — a legacy unit doc is
// still a valid unit doc (the corpus's `20-legacy-shape` fixture and every closed
// unit in the tree), and the selector accepts it (the schema package's tests).
//
// #355: the exported scaffold (`template/docs/**/_TEMPLATE/`) carries the same
// shape — a project bootstrapped today is cut on these files — so the same pin
// reads them rather than a second suite re-asserting the order.
for (const template of [
  "docs/features/_TEMPLATE/SPEC.md",
  "docs/fix/_TEMPLATE/SPEC.md",
  "template/docs/features/_TEMPLATE/SPEC.md",
  "template/docs/fix/_TEMPLATE/SPEC.md",
]) {
  test(`#305/#308 ${template} carries the re-cut shape's sections in contract order`, () => {
    const found = headings(read(template));
    const required = ownerSpecRef();
    let cursor = -1;
    for (const section of required) {
      const at = found.indexOf(section);
      assert.notEqual(at, -1, `${template} is missing ## ${section}`);
      assert.ok(at > cursor, `${template} places ## ${section} out of contract order`);
      cursor = at;
    }
    // A template that kept a legacy-only section would publish a half-migrated
    // document — the producer refuses that shape, so the template must not show it.
    for (const legacyOnly of owner().filter((section) => !required.includes(section))) {
      assert.ok(!found.includes(legacyOnly), `${template} still carries the legacy-only ## ${legacyOnly}`);
    }
  });
}

// ---------------------------------------------------------------------------
// #308 — its two accepted shapes, one contract (#651's `settled` is the table's
// third member; its parity is pinned in packages/agentic-workflow/test/settled-carrier.test.mjs)
//
// The re-cut shape replaces `Evidence` / `Progress log` with `Specs` / `Log` and
// adds `Findings`. Migration is additive: closed units keep the current 14-section
// set and are never rewritten, migrated units carry the re-cut set, and both
// resolve through the same selector. The two sets below are #308's contract; the
// surfaces that must agree (constant, SDK copy, producer skeleton, router copy,
// templates) follow in P2/P3.
// ---------------------------------------------------------------------------

/** The re-cut set: the shared tail plus its replaced and added sections. */
const SPEC_REF_SECTIONS = Object.freeze([
  "Specs",
  "Impact",
  "Non-goals",
  "Future cost",
  "Applicable tests",
  "Known pre-existing issues",
  "Tasks",
  "Findings",
  "Log",
  "Next",
  "References",
]);

test("#308 the owner constant publishes its two accepted shapes in the one table", () => {
  const source = read(OWNER_FILE);
  assert.match(source, /UNIT_DOC_SECTION_SHAPES = Object\.freeze\(\{/,
    `${OWNER_FILE} must publish the shape table beside the current list — one list cannot accept two shapes`);
  assert.match(source, /legacy: UNIT_DOC_REQUIRED_SECTIONS/, "the legacy shape is the current list, never a copy of it");
  assert.match(source, /"spec-by-reference": UNIT_DOC_SPEC_REF_SECTIONS/, "the re-cut shape is its own published list");
  // The two shapes differ in exactly the headings #308 names. `## Specs` replaces
  // the `Objective` / `Why` / `User outcome` / `Acceptance criteria` prose
  // quartet — a requirement that quotes the requester is all four at once — and
  // `## Findings` / `## Log` replace `## Evidence` / `## Progress log`; every
  // other heading is shared. Anything beyond this pair of sets is drift.
  const legacy = owner();
  const reCut = ownerSpecRef();
  const added = reCut.filter((section) => !legacy.includes(section)).sort();
  const removed = legacy.filter((section) => !reCut.includes(section)).sort();
  assert.deepEqual(added, ["Findings", "Log", "Specs"]);
  assert.deepEqual(removed, ["Acceptance criteria", "Evidence", "Objective", "Progress log", "User outcome", "Why"]);
});

test("#308 the re-cut shape keeps every section the two shapes share", () => {
  const reCut = headings(read("scripts/fixtures/spec-by-reference/258-harden-needs-input-contracts/SPEC.md"));
  const shared = reCut.filter((name) => ["Impact", "Non-goals", "Future cost", "Applicable tests",
    "Known pre-existing issues", "Tasks", "Next", "References"].includes(name));
  assert.deepEqual(shared, ["Impact", "Non-goals", "Future cost", "Applicable tests",
    "Known pre-existing issues", "Tasks", "Next", "References"], "the shared tail is identical in both shapes");
});

test("#318 S15: both templates declare what the unit retires", () => {
  // S10 2's retirement obligation, carried by the template every unit is cut
  // from. It sits outside the required-section lists on purpose: publishing it
  // as required would invalidate the 114 units already closed against the
  // selector, and a migration nobody asked for is not this unit's to force.
  // The template carries it, so a NEW unit answers it at cut time.
  for (const template of ["docs/features/_TEMPLATE/SPEC.md", "docs/fix/_TEMPLATE/SPEC.md"]) {
    const found = headings(read(template));
    assert.ok(found.includes("Retirements"), `${template} must carry ## Retirements`);
  }
});

test("#318 S15: the retirement section asks for the replacement or the no-consumer evidence", () => {
  for (const template of ["docs/features/_TEMPLATE/SPEC.md", "docs/fix/_TEMPLATE/SPEC.md"]) {
    const text = read(template);
    const start = text.indexOf("## Retirements");
    const body = text.slice(start, text.indexOf("\n## ", start + 1));
    assert.match(body, /replacement|no-consumer/, `${template} must name what a retirement owes`);
    assert.match(body, /why nothing can be removed/,
      `${template} must make an empty answer a stated reason, never a gap`);
  }
});

test("#308 both templates carry the re-cut shape's section set", () => {
  for (const template of ["docs/features/_TEMPLATE/SPEC.md", "docs/fix/_TEMPLATE/SPEC.md"]) {
    const found = headings(read(template));
    for (const section of SPEC_REF_SECTIONS) {
      assert.ok(found.includes(section), `${template} is missing ## ${section} from the re-cut shape`);
    }
    for (const replaced of ["Evidence", "Progress log"]) {
      assert.ok(!found.includes(replaced), `${template} still carries ## ${replaced}: the re-cut template folds it into ## Log`);
    }
  }
});

// #332 (T4/T7): the scaffold ships the shape its own guide declares. The root
// templates were the only ones any gate read, so the scaffold could publish the
// retired 14-section shape (features) and the older Goal/Phases shape (fix) while
// `template/AGENTS.md` promised the re-cut one. Both are bound here and in the
// `normative-surfaces@1` rows, so a regression fails in two places.
const SCAFFOLD_TEMPLATES = Object.freeze([
  "template/docs/features/_TEMPLATE/SPEC.md",
  "template/docs/fix/_TEMPLATE/SPEC.md",
]);

test("#332 the scaffold unit templates carry the re-cut shape and lint clean", () => {
  for (const template of SCAFFOLD_TEMPLATES) {
    const found = headings(read(template));
    let cursor = -1;
    for (const section of SPEC_REF_SECTIONS) {
      const at = found.indexOf(section);
      assert.notEqual(at, -1, `${template} is missing ## ${section} from the re-cut shape`);
      assert.ok(at > cursor, `${template} places ## ${section} out of contract order`);
      cursor = at;
    }
    for (const legacyOnly of ["Objective", "Why", "User outcome", "Acceptance criteria", "Evidence", "Progress log"]) {
      assert.ok(!found.includes(legacyOnly), `${template} still carries the legacy-only ## ${legacyOnly}`);
    }
    let stdout = "";
    let failed = null;
    try {
      stdout = execFileSync(process.execPath, [path.join(ROOT, "packages", "agentic-workflow", "bin", "agentic-workflow.ts"), "phase-lint", path.join(ROOT, template)], { encoding: "utf8" });
    } catch (error) {
      const failure = error as { status?: number; stdout?: string; stderr?: string };
      failed = `${template}: exit ${failure.status}\n${failure.stdout ?? ""}${failure.stderr ?? ""}`;
    }
    assert.equal(failed, null, failed ?? "");
    assert.match(stdout, /^verdict PASS$/m, `${template} did not lint PASS under the grammar it publishes`);
  }
  // the guide that declares the shape is read with the same eye
  assert.match(read("template/AGENTS.md"), /`spec-by-reference` shape/, "the template guide names the shape the templates carry");
});

// The skill that writes the scaffold teaches the shape the scaffold ships (#332
// T5): its SKILL.md was retargeted to `spec-by-reference`, and its references
// must not keep asserting the retired 14-section shape as what a new unit gets.
// A legacy unit *keeping* the 14-section shape is fine and stays sayable.
test("#332 init-workspace never teaches the retired shape as the new-unit shape", () => {
  const refusals = [
    /all 14 sections/,
    /14-section template used by new units/,
    /the 14-section\s+SPEC\.md/,
  ];
  const teach = (relative: string): boolean => refusals.some((pattern: RegExp) => pattern.test(read(relative)));
  const surfaces = ["skills/init-workspace/SKILL.md",
    ...fs.readdirSync(path.join(ROOT, "skills/init-workspace/references"))
      .filter((name) => name.endsWith(".md"))
      .map((name) => `skills/init-workspace/references/${name}`)];
  for (const surface of surfaces) {
    assert.ok(!teach(surface), `${surface} still teaches the retired 14-section shape as what a new unit carries`);
  }
});

test("#332 the scaffold templates the prose names are the files actually shipped", () => {
  // The same drift one level down: the skill promised `features/_TEMPLATE` +
  // `ROADMAP` and `fix/_TEMPLATE` + `README`, but only the SPEC templates ship —
  // the consolidated index is `docs/ROADMAP.md`. Every named template is asserted
  // against the scaffold copy, not against a remembered shape.
  const scaffold = (relative: string): string => path.join("template", relative);
  for (const template of ["docs/features/_TEMPLATE/SPEC.md", "docs/fix/_TEMPLATE/SPEC.md"]) {
    assert.ok(fs.existsSync(path.join(ROOT, scaffold(template))), `the scaffold ships ${scaffold(template)}`);
  }
  assert.ok(fs.existsSync(path.join(ROOT, scaffold("docs/features") + path.sep + "ROADMAP.md")),
    "the scaffold ships the features roadmap beside its template");
  assert.ok(fs.existsSync(path.join(ROOT, scaffold("docs/fix") + path.sep + "README.md")),
    "the scaffold ships the fix index beside its template");
  for (const file of ["skills/init-workspace/SKILL.md", "skills/init-workspace/references/BOOTSTRAP_WRITE.md",
    "skills/init-workspace/references/UPGRADE.md", "README.md"]) {
    const text = read(file);
    // A consolidated-index claim names the canonical roadmap as something the
    // scaffold already holds; the scaffold's own index lives under `docs/features/`
    // until upgrade mode moves it, so the guide may only promise the move.
    assert.ok(!/keep[^.]{0,80}docs\/ROADMAP\.md/i.test(text), `${file} promises a consolidated roadmap the scaffold does not ship`);
  }
});

test("#308 both templates pass the grammar they publish, so a fresh unit lints clean", () => {
  // AC1's validators read the templates' section list; nothing ran the shipped
  // linter over them, so a template whose own example violated its own rule
  // passed AC1 while a unit created from it failed `phase-lint` (#308 review, N8).
  for (const template of ["docs/features/_TEMPLATE/SPEC.md", "docs/fix/_TEMPLATE/SPEC.md"]) {
    let stdout = "";
    let failed = null;
    try {
      stdout = execFileSync(process.execPath, [path.join(ROOT, "packages", "agentic-workflow", "bin", "agentic-workflow.ts"), "phase-lint", path.join(ROOT, template)], { encoding: "utf8" });
    } catch (error) {
      const failure = error as { status?: number; stdout?: string; stderr?: string };
      failed = `${template}: exit ${failure.status}\n${failure.stdout ?? ""}${failure.stderr ?? ""}`;
    }
    assert.equal(failed, null, failed ?? "");
    assert.match(stdout, /^verdict PASS$/m, `${template} did not lint PASS under the grammar it publishes`);
  }
});

test("#308 every reader resolves a shape instead of duplicating one list", () => {
  for (const file of [ROUTER_FILE, SDK_FILE, PRODUCER_FILE]) {
    const source = read(file);
    // The producer imports the SDK's table instead of keeping a copy of its own,
    // which is the same single-source rule the other two follow.
    const declares = /export const UNIT_DOC_SECTION_SHAPES|const UNIT_DOC_SECTION_SHAPES = Object\.freeze/.test(source);
    const imports = /UNIT_DOC_SECTION_SHAPES/.test(source);
    assert.ok(declares || imports, `${file} must read the shape table instead of duplicating one list`);
    assert.match(source, /resolveUnitDocShape|resolveSectionShape/,
      `${file} must derive the shape from the headings a document carries`);
  }
});

// ── #462 — the provenance stamp: one contract, five producers, zero drift ────
// The stamp is a fourth contract the same four producers carry (each template)
// plus the crate's writer, and the schema package publishes its vocabularies.
// Since issue #643 the crate imports the published vocabularies, so this section
// pins the same thing one level out: the built `dist/` still re-exports what the
// committed source declares, and the stamp the crate writes is the stamp the
// schema package validates.

const TEMPLATES_462 = [
  "docs/features/_TEMPLATE/SPEC.md",
  "docs/fix/_TEMPLATE/SPEC.md",
  "template/docs/features/_TEMPLATE/SPEC.md",
  "template/docs/fix/_TEMPLATE/SPEC.md",
];
const SCHEMA_PROVENANCE_SOURCE = "packages/agentic-workflow-schema/src/doc-provenance.ts";

/** The quoted strings of `export const NAME = [ … ]` in the schema source. */
function schemaQuotedList(name: string): string[] {
  const source = read(SCHEMA_PROVENANCE_SOURCE);
  const at = source.indexOf(`export const ${name} = [`);
  assert.notEqual(at, -1, `${SCHEMA_PROVENANCE_SOURCE} publishes ${name}`);
  const close = source.indexOf("]", at);
  return [...source.slice(at, close).matchAll(/"([^"]+)"/g)].map((m) => m[1]);
}

/** The `"family": N` pairs of the schema source's published generation map. */
function schemaGrammarVersions(): Record<string, number> {
  const source = read(SCHEMA_PROVENANCE_SOURCE);
  const at = source.indexOf("export const DOC_GRAMMAR_VERSIONS = Object.freeze({");
  assert.notEqual(at, -1, `${SCHEMA_PROVENANCE_SOURCE} publishes DOC_GRAMMAR_VERSIONS`);
  const close = source.indexOf("})", at);
  const out: Record<string, number> = {};
  for (const m of source.slice(at, close).matchAll(/"([a-z0-9-]+)":\s*(\d+)/g)) out[m[1]] = Number(m[2]);
  return out;
}

const packageVersion = (dir: string): string => JSON.parse(read(`${dir}/package.json`)).version;

test("#462 the crate re-exports the schema package's published vocabulary", async () => {
  const provenance = await import(pathToFileURL(path.join(ROOT, "packages/agentic-workflow/src/edit/Provenance.ts")).href);
  assert.deepEqual([...provenance.DOC_PROVENANCE_FORMATS].sort(), schemaQuotedList("DOC_PROVENANCE_FORMATS").sort(),
    "the format vocabulary is one set, mirrored not re-decided");
  assert.deepEqual([...provenance.DOC_GRAMMAR_FAMILIES].sort(), schemaQuotedList("DOC_GRAMMAR_FAMILIES").sort(),
    "the grammar-family set is one set, mirrored not re-decided");
  assert.deepEqual({ ...provenance.DOC_GRAMMAR_VERSIONS }, schemaGrammarVersions(),
    "the published generations are the schema package's, never the crate's own");
  for (const family of schemaQuotedList("DOC_GRAMMAR_FAMILIES")) {
    assert.ok(Array.isArray(provenance.DOC_FORMAT_GRAMMARS["unit-doc@2"])
      && provenance.DOC_FORMAT_GRAMMARS["unit-doc@2"].includes(family),
      `the re-cut carrier publishes every family it carries (${family})`);
  }
});

test("#462 every unit-doc template stamps its own carrier and the train version", async () => {
  const provenance = await import(pathToFileURL(path.join(ROOT, "packages/agentic-workflow/src/edit/Provenance.ts")).href);
  const train = packageVersion("packages/agentic-workflow");
  assert.equal(packageVersion("packages/agentic-workflow-schema"), train,
    "D-40-14: one train version — the forensic pair is only deterministic while this holds");
  assert.equal(packageVersion("packages/pi-agentic-workflow"), train, "D-40-14: one train version across the four packages");
  assert.equal(packageVersion("packages/pi-nan-agentic-workflow"), train, "D-40-14: the companion rides the same train");
  for (const template of TEMPLATES_462) {
    const text = read(template);
    const markers = [...text.matchAll(/^doc-provenance@1$/gm)];
    assert.equal(markers.length, 1, `${template} carries exactly one doc-provenance@1 block`);
    const { value, errors } = provenance.parseProvenance(text);
    assert.deepEqual(errors, [], `${template}: ${errors.join(", ")}`);
    assert.ok(value, `${template} carries a parsable stamp`);
    assert.equal(provenance.validateProvenance(value).valid, true, `${template} carries a valid stamp`);
    // #747 (O1's template readback): the four templates are where a drafted
    // unit inherits the created_by placeholder, so the carrier itself must be
    // checked here — the shape contract stays the schema's assert above, this
    // row only pins that the placeholder is present to replace at draft.
    assert.ok(value.created_by !== undefined, `${template} carries the created_by placeholder the lane replaces at draft`);
    assert.equal(value.format, provenance.deriveFormat(headings(text)),
      `${template}'s declared format is the carrier it actually carries`);
    assert.deepEqual(Object.keys(value.grammars).sort(), [...provenance.DOC_FORMAT_GRAMMARS[value.format]].sort(),
      `${template} declares exactly the grammar families its carrier publishes`);
    assert.equal(value.written_by, `agentic-workflow@${train}`, `${template} names the train version the stamper writes`);
    assert.equal(value.schema, `@gtrabanco/agentic-workflow-schema@${train}`, `${template} names the schema train version`);
  }
});
