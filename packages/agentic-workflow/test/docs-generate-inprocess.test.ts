#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/docs-generate/index.ts obligations=contract,distribution-contract,boundary,failure-path

/**
 * docs-generate-inprocess.test.ts — the in-process seam over the docs
 * projection generator (issue #1040 coverage campaign, D20).
 *
 * `docs-generate.test.ts` spawns `bin/agentic-workflow.ts` as a child process
 * for every case: a child is not instrumented, so the module's 595 line
 * statements measure 9% while their boundary looks pinned. This suite drives
 * the same module in-process against the same throwaway fixture shape — the
 * exported `collectSources`, `resolveFormat`, `parseDocsSiteBlock`,
 * `projectionDir`, `syncRoadmapDocument`, `buildPages`, `renderPage`,
 * `planProjection`, `syncProjection`, `run` and `main` — and asserts the same
 * documents and statuses the child would print.
 *
 * `main` reports through `process.stdout.write`/`process.stderr.write` and
 * exits with the status; both boundaries are swapped for the call and restored
 * in a `finally`, so a thrown error other than the exit sentinel still surfaces
 * as a failure.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import {
  collectSources,
  resolveFormat,
  parseDocsSiteBlock,
  projectionDir,
  syncRoadmapDocument,
  buildPages,
  renderPage,
  planProjection,
  syncProjection,
  run,
  main,
  FORMAT_ALIASES,
  EMITTER_EXTENSIONS,
  PAGES,
} from "../src/docs-generate/index.ts";
import type { DocsSite, ResolveFormatOk, SourcesModel, UnitModel, MarkdownBlock } from "../src/docs-generate/index.ts";

/** One CLI answer: the bytes each stream carried and the exit code. */
interface Answer {
  code: number;
  stdout: string;
  stderr: string;
}

/**
 * Run `main` in-process. `out`/`fail` flow through the process streams and
 * `process.exit` terminates the call; every boundary is swapped for the call
 * and restored in `finally`, so a genuine throw still fails the test.
 */
function inProcess(invoke: () => unknown): Answer {
  const originalOut = process.stdout.write;
  const originalErr = process.stderr.write;
  const originalExit = process.exit;
  const sentinel = Symbol("docs-generate-exit");
  let stdout = "";
  let stderr = "";
  let code = -1;
  (process.stdout as unknown as { write: (chunk: unknown) => boolean }).write = (chunk: unknown): boolean => {
    stdout += String(chunk);
    return true;
  };
  (process.stderr as unknown as { write: (chunk: unknown) => boolean }).write = (chunk: unknown): boolean => {
    stderr += String(chunk);
    return true;
  };
  (process as unknown as { exit: (c?: number) => never }).exit = ((c?: number): never => {
    code = c === undefined ? 0 : c;
    throw sentinel;
  }) as never;
  try {
    invoke();
  } catch (err) {
    if (err !== sentinel) throw err;
  } finally {
    (process.stdout as unknown as { write: typeof originalOut }).write = originalOut;
    (process.stderr as unknown as { write: typeof originalErr }).write = originalErr;
    (process as unknown as { exit: typeof originalExit }).exit = originalExit;
  }
  return { code, stdout, stderr };
}

const DOCS_SITE = (slots: string[]): string => `# Fixture project

## Docs site

\`\`\`
${slots.map((slot) => `- ${slot}`).join("\n")}
\`\`\`
`;

const FEATURE_SPEC = (title: string, oneLine: string): string => `# ${title}

> One-line: ${oneLine}

## Specs

**S1 — something.**

## Tasks

- P1 — do it (validator: \`bun test x\` exits 0)
`;

interface FixtureOptions {
  guide?: string;
  units?: Array<{ dir: string; spec: string }>;
  roadmap?: string[];
  packages?: Array<{ dir: string; manifest: string }>;
  skills?: Array<{ name: string; text: string }>;
  scripts?: string[];
}

function fixture({ guide = "", units = [], roadmap = [], packages = [], skills = [], scripts = [] }: FixtureOptions = {}): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "docs-generate-inprocess-"));
  fs.writeFileSync(path.join(root, "AGENTS.md"), guide);
  fs.mkdirSync(path.join(root, "docs"), { recursive: true });
  if (roadmap.length > 0) {
    fs.writeFileSync(
      path.join(root, "docs", "ROADMAP.md"),
      ["# Roadmap", "", "## Features", "", "| NN | slug | status | depends | notes |", "|---|---|---|---|---|", ...roadmap, ""].join("\n"),
    );
  }
  for (const unit of units) {
    const dir = path.join(root, "docs", unit.dir);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "SPEC.md"), unit.spec);
  }
  for (const pkg of packages) {
    const dir = path.join(root, "packages", pkg.dir);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "package.json"), pkg.manifest);
  }
  for (const skill of skills) {
    const dir = path.join(root, "skills", skill.name);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "SKILL.md"), skill.text);
  }
  if (scripts.length > 0) {
    const dir = path.join(root, "scripts");
    fs.mkdirSync(dir, { recursive: true });
    for (const name of scripts) fs.writeFileSync(path.join(dir, name), "// fixture\n");
  }
  return root;
}

function cleanup(root: string): void {
  fs.rmSync(root, { recursive: true, force: true });
}

const OK_SITE: DocsSite = { format: "markdown", contentDir: null, build: null, map: null };
const OK_FORMAT: ResolveFormatOk = resolveFormat(OK_SITE) as ResolveFormatOk;

function unitModel(over: Partial<UnitModel> = {}): UnitModel {
  return {
    id: "07-foo",
    slug: "foo",
    nn: "7",
    annex: false,
    kind: "feature",
    title: "Foo",
    oneLine: "the foo unit",
    roadmapSummary: "",
    hasTasks: false,
    settled: false,
    goalFirst: "goal line",
    dependsOn: "",
    status: "—",
    ...over,
  };
}

// ── discovery ────────────────────────────────────────────────────────────

test("discovery: parseDocsSiteBlock reads slots, drops comments and menus, and treats an absent or empty format as none", () => {
  assert.equal(parseDocsSiteBlock(null), null);
  assert.equal(parseDocsSiteBlock("# nothing here\n"), null);
  assert.equal(parseDocsSiteBlock("## Docs site\n\nno fence\n"), null);

  const parsed = parseDocsSiteBlock(DOCS_SITE(["format: md", "content-dir: site/docs/", "build: bun run build # a comment", "map: /map.json"]));
  assert.deepEqual(parsed, { format: "md", contentDir: "site/docs/", build: "bun run build", map: "/map.json" });

  // Non-slot lines inside the fence are ignored; a blank format is no declaration.
  const ignored = parseDocsSiteBlock(DOCS_SITE(["format: md", "unrelated: value", "build:   "]));
  assert.deepEqual(ignored, { format: "md", contentDir: null, build: null, map: null });

  assert.equal(parseDocsSiteBlock(DOCS_SITE(["format: none"])), null);
  assert.equal(parseDocsSiteBlock(DOCS_SITE(["build: x"])), null);
});

test("discovery: resolveFormat selects every alias, degrades an absent or menu block and refuses an unknown value", () => {
  assert.equal(FORMAT_ALIASES.markdown, "md");
  assert.equal(FORMAT_ALIASES.tex, "latex");
  assert.equal(EMITTER_EXTENSIONS.latex, "tex");
  assert.deepEqual([...PAGES], ["index", "units", "code"]);

  const degradedAbsent = resolveFormat(null);
  assert.equal(degradedAbsent.ok, true);
  if (degradedAbsent.ok) {
    assert.equal(degradedAbsent.emitter, "md");
    assert.match(String(degradedAbsent.degraded), /no `Docs site` block/);
  }

  const menu = resolveFormat({ format: "md | mdx | html", contentDir: null, build: null, map: null });
  assert.equal(menu.ok, true);
  if (menu.ok) assert.match(String(menu.degraded), /scaffold's format menu/);

  const html = resolveFormat({ format: "html", contentDir: null, build: null, map: null });
  assert.equal(html.ok, true);
  if (html.ok) {
    assert.equal(html.emitter, "html");
    assert.equal(html.ext, "html");
    assert.equal(html.declared, "html");
    assert.equal(html.degraded, null);
  }

  const latex = resolveFormat({ format: "tex", contentDir: null, build: null, map: null });
  assert.equal(latex.ok, true);
  if (latex.ok) assert.equal(latex.emitter, "latex");

  const refused = resolveFormat({ format: "rst", contentDir: null, build: null, map: null });
  assert.equal(refused.ok, false);
  if (!refused.ok) assert.match(refused.reason, /unrecognised format 'rst'/);
});

test("discovery: projectionDir nests under the declared content dir and normalizes a leading ./ and trailing slashes", () => {
  assert.equal(projectionDir(null), "docs/generated");
  assert.equal(projectionDir({ format: "md", contentDir: null, build: null, map: null }), "docs/generated");
  assert.equal(projectionDir({ format: "md", contentDir: "site/docs/", build: null, map: null }), "site/docs/generated");
  assert.equal(projectionDir({ format: "md", contentDir: "./docs", build: null, map: null }), "docs/generated");
});

// ── sources ──────────────────────────────────────────────────────────────

test("collectSources reads units, roadmap rows, packages, skills and scripts, and sorts its model", () => {
  const root = fixture({
    guide: DOCS_SITE(["format: md"]),
    units: [
      {
        dir: "features/07-foo",
        spec: `---
roadmap_summary: the pinned summary
---

${FEATURE_SPEC("Foo unit", "One line for foo")}

## Goal

The goal's first line.

## Depends on

- depends on x
`,
      },
      { dir: "fix/3-bar", spec: "# Bar fix\n\n> One-line: fixes bar\n" },
    ],
    roadmap: ["| 7 | `foo` | done | — | hand summary |", "| 1 | `kept` | idea | — | a hand row |"],
    packages: [
      { dir: "b-pkg", manifest: JSON.stringify({ name: "@x/b", version: "2.0.0", bin: { bee: "b.js" } }) },
      { dir: "a-pkg", manifest: JSON.stringify({ name: "@x/a", bin: { zed: "z.js", alpha: "a.js" } }) },
      { dir: "broken", manifest: "{ not json" },
    ],
    skills: [
      { name: "b-skill", text: "---\nname: b-skill\ndescription: the b skill\n---\n" },
      { name: "a-skill", text: "---\nname: a-skill\ndescription: >\nthe folded a skill\nmore\n---\n" },
      { name: "no-front", text: "no frontmatter here\n" },
    ],
    scripts: ["one.mjs", "two.ts", "one.test.mjs", "two.test.ts", "readme.md"],
  });
  try {
    const model = collectSources(root);
    assert.equal(model.title, path.basename(root));
    assert.equal(model.site?.format, "md");
    assert.deepEqual(
      model.units.map((unit) => unit.id),
      ["07-foo", "3-bar"],
    );
    const foo = model.units.find((unit) => unit.id === "07-foo") as UnitModel;
    assert.equal(foo.slug, "foo");
    assert.equal(foo.nn, "7");
    assert.equal(foo.kind, "feature");
    assert.equal(foo.title, "Foo unit");
    assert.equal(foo.oneLine, "One line for foo");
    assert.equal(foo.roadmapSummary, "the pinned summary");
    assert.equal(foo.hasTasks, true);
    assert.equal(foo.settled, false);
    assert.equal(foo.goalFirst, "The goal's first line.");
    assert.equal(foo.dependsOn, "- depends on x");
    assert.equal(foo.status, "done");
    const bar = model.units.find((unit) => unit.id === "3-bar") as UnitModel;
    assert.equal(bar.kind, "fix");
    assert.equal(bar.status, "—");
    assert.equal(model.roadmapRows, 2);
    assert.match(String(model.roadmapText), /## Features/);
    assert.deepEqual(model.packages.map((pkg) => pkg.name), ["@x/a", "@x/b"]);
    assert.deepEqual(model.packages[0].commands, ["alpha", "zed"]);
    assert.deepEqual(model.packages[1].commands, ["bee"]);
    assert.equal(model.packages[0].version, "—");
    assert.deepEqual(model.skills.map((skill) => skill.name), ["a-skill", "b-skill", "no-front"]);
    assert.equal(model.skills.find((skill) => skill.name === "b-skill")?.description, "the b skill");
    assert.equal(model.skills.find((skill) => skill.name === "a-skill")?.description, "the folded a skill");
    assert.equal(model.skills.find((skill) => skill.name === "no-front")?.description, "");
    assert.deepEqual(model.scripts.map((script) => script.name), ["one.mjs", "two.ts"]);
  } finally {
    cleanup(root);
  }
});

test("collectSources degrades an absent guide and borrows the manifest name when the root declares one", () => {
  const root = fixture({ packages: [{ dir: "pkg", manifest: JSON.stringify({ name: "named-project", version: "1.0.0" }) }] });
  try {
    fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: "root-project" }));
    const named = collectSources(root);
    assert.equal(named.title, "root-project");
    assert.equal(named.site, null);
  } finally {
    cleanup(root);
  }
  const bare = fs.mkdtempSync(path.join(os.tmpdir(), "docs-generate-bare-"));
  try {
    fs.writeFileSync(path.join(bare, "package.json"), "{ bad json");
    assert.equal(collectSources(bare).title, path.basename(bare));
  } finally {
    cleanup(bare);
  }
});

// ── roadmap sync ─────────────────────────────────────────────────────────

test("syncRoadmapDocument appends a derived feature row and leaves the fixed point unchanged on a rerun", () => {
  const units = [unitModel({ id: "9-new", slug: "new", nn: "9", title: "New unit", oneLine: "", goalFirst: "goal line", hasTasks: true })];
  const text = ["# Roadmap", "", "## Features", "", "| NN | slug | status | depends | notes |", "|---|---|---|---|---|", "", "## Fixes", "", "| IX | link | topic | status | notes |", "|---|---|---|---|---|", ""].join("\n");

  const first = syncRoadmapDocument(text, units);
  assert.equal(first.changed, true);
  assert.match(first.text, /\| 9 \| `new` \| planned \| — \| goal line \|/);

  const again = syncRoadmapDocument(first.text, units);
  assert.equal(again.changed, false);
  assert.equal(again.text, first.text);
});

test("syncRoadmapDocument keeps hand rows verbatim when a unit's NN is ambiguous and falls back the summary chain", () => {
  const units = [
    unitModel({ id: "10-a", slug: "a", nn: "10", oneLine: "" }),
    unitModel({ id: "10-b", slug: "b", nn: "10", oneLine: "" }),
  ];
  const text = [
    "# Roadmap",
    "",
    "## Features",
    "",
    "| NN | slug | status | depends | notes |",
    "|---|---|---|---|---|",
    "| 10 | `a` | planned | — | hand summary |",
    "",
  ].join("\n");

  const originalErr = process.stderr.write;
  let stderr = "";
  (process.stderr as unknown as { write: (chunk: unknown) => boolean }).write = (chunk: unknown): boolean => {
    stderr += String(chunk);
    return true;
  };
  let result;
  try {
    result = syncRoadmapDocument(text, units);
  } finally {
    (process.stderr as unknown as { write: typeof originalErr }).write = originalErr;
  }
  assert.equal(result.changed, false);
  assert.match(stderr, /NN 10 is ambiguous/);
});

test("syncRoadmapDocument rewrites a feature row's summary cell from the unit's roadmapSummary, quoting a value carrying a pipe", () => {
  const units = [unitModel({ id: "11-c", slug: "c", nn: "11", roadmapSummary: "a | b" })];
  const text = ["# Roadmap", "", "## Features", "", "| NN | slug | status | depends | notes |", "|---|---|---|---|---|", "| 11 | `c` | done | — | old summary |", ""].join("\n");
  const result = syncRoadmapDocument(text, units);
  assert.equal(result.changed, true);
  assert.match(result.text, /a \\\| b/);
});

test("syncRoadmapDocument skips a document section it cannot find and leaves a tableless section untouched", () => {
  const units = [unitModel()];
  const text = ["# Roadmap", "", "## Features", "", "| NN | slug | status | depends | notes |", "|---|---|---|---|---|", "| 7 | `foo` | done | — | n |", ""].join("\n");
  const result = syncRoadmapDocument(text, units);
  assert.equal(result.changed, false);
  assert.equal(result.text, text);
});

// ── page model and emitters ──────────────────────────────────────────────

test("buildPages renders the three pages and falls back oneLine → title in the units table", () => {
  const model: SourcesModel = {
    title: "project",
    site: OK_SITE,
    units: [unitModel({ oneLine: "" })],
    roadmapRows: 0,
    roadmapText: null,
    packages: [{ name: "@x/a", version: "1.0.0", commands: ["a"] }],
    skills: [{ name: "skill", description: "" }],
    scripts: [{ name: "s.mjs" }],
  };
  const pages = buildPages(model, "md");
  assert.deepEqual([...pages.keys()], ["index", "units", "code"]);
  const unitsPage = pages.get("units") as MarkdownBlock[];
  const table = unitsPage.find((block) => block.type === "table") as Extract<MarkdownBlock, { type: "table" }>;
  assert.equal(table.rows[0][3], "Foo");
  const codePage = pages.get("code") as MarkdownBlock[];
  const codeTables = codePage.filter((block) => block.type === "table") as Array<Extract<MarkdownBlock, { type: "table" }>>;
  assert.equal(codeTables[1].rows[0][1], "—");
});

test("renderPage renders md, mdx, html and latex, throws on an unknown emitter, and each renderer throws on an unknown block", () => {
  const blocks: MarkdownBlock[] = [
    { type: "p", text: "a <p> & text" },
    { type: "h2", text: "heading" },
    { type: "ul", items: ["one", "two"] },
    { type: "table", head: ["A", "B"], rows: [["x | y", "z"]] },
    { type: "table", head: ["A"], rows: [] },
  ];
  const md = renderPage("md", "Title", blocks);
  assert.match(md, /^# Title/);
  assert.match(md, /- one/);
  assert.match(md, /none/);
  assert.match(renderPage("mdx", "Title", blocks), /^---\ntitle: Title\n---\n/);

  const html = renderPage("html", "Title", blocks);
  assert.match(html, /<!doctype html>/);
  assert.match(html, /a &lt;p&gt; &amp; text/);
  assert.match(html, /<p>none<\/p>/);

  const latex = renderPage("latex", "Title", blocks);
  assert.match(latex, /\\section\*\{Title\}/);
  assert.match(latex, /\\begin\{itemize\}/);
  assert.match(latex, /x | y/);
  assert.match(latex, /none/);

  assert.throws(() => renderPage("rst", "Title", blocks), /unknown emitter rst/);
  const bad = [{ type: "bogus" } as unknown as MarkdownBlock];
  assert.throws(() => renderPage("md", "T", bad), /unknown block type/);
  assert.throws(() => renderPage("html", "T", bad), /unknown block type/);
  assert.throws(() => renderPage("latex", "T", bad), /unknown block type/);
});

test("renderPage escapes html-special and latex-special characters", () => {
  const html = renderPage("html", 'Ti"tle', [{ type: "p", text: 'a "quoted" & <b>bold</b>' }]);
  assert.match(html, /<title>Ti&quot;tle<\/title>/);
  assert.match(html, /a &quot;quoted&quot; &amp; &lt;b&gt;bold&lt;\/b&gt;/);
  const latex = renderPage("latex", "Ti_tle", [{ type: "p", text: "50% of $x^2 ~ #1 & a\\b" }]);
  assert.match(latex, /Ti\\_tle/);
  assert.ok(latex.includes("50\\% of \\$x\\textasciicircum{}2 \\textasciitilde{} \\#1 \\& a\\textbackslash\\{\\}b"));
});

test("planProjection emits one file per page with the declared format's extension and title suffix", () => {
  const model: SourcesModel = {
    title: "project",
    site: OK_SITE,
    units: [],
    roadmapRows: 0,
    roadmapText: null,
    packages: [],
    skills: [],
    scripts: [],
  };
  const files = planProjection(model, OK_FORMAT);
  assert.deepEqual([...files.keys()], ["index.md", "units.md", "code.md"]);
  assert.match(String(files.get("index.md")), /^# project/);
  assert.match(String(files.get("units.md")), /^# project — units/);
  assert.match(String(files.get("code.md")), /^# project — code/);
});

// ── write and check ──────────────────────────────────────────────────────

test("syncProjection writes missing and stale pages, deletes orphans, and a second write is unchanged", () => {
  const root = fixture({ guide: DOCS_SITE(["format: md"]) });
  try {
    const model = collectSources(root);
    const format = resolveFormat(model.site) as ResolveFormatOk;
    const files = { dir: projectionDir(model.site), pages: planProjection(model, format) };

    const first = syncProjection(root, files, { write: true });
    assert.deepEqual(first.written.sort(), ["code.md", "index.md", "units.md"]);
    assert.deepEqual(first.missing.sort(), ["code.md", "index.md", "units.md"]);

    const second = syncProjection(root, files, { write: true });
    assert.deepEqual(second.unchanged.sort(), ["code.md", "index.md", "units.md"]);

    // An orphaned page appears in missing until written, and is deleted by the write.
    fs.writeFileSync(path.join(root, files.dir, "stale-page.md"), "an old page\n");
    const third = syncProjection(root, files, { write: true });
    assert.deepEqual(third.deleted, ["stale-page.md"]);
    assert.equal(fs.existsSync(path.join(root, files.dir, "stale-page.md")), false);

    // A dry check (write false) reports the orphan rather than deleting it.
    fs.writeFileSync(path.join(root, files.dir, "another.md"), "still an old page\n");
    const check = syncProjection(root, files, { write: false });
    assert.deepEqual(check.orphaned, ["another.md"]);
    assert.equal(fs.existsSync(path.join(root, files.dir, "another.md")), true);

    // A stale page is named as stale, never rewritten by a check.
    fs.writeFileSync(path.join(root, files.dir, "units.md"), "edited\n");
    const stale = syncProjection(root, files, { write: false });
    assert.deepEqual(stale.stale, ["units.md"]);
    assert.equal(fs.readFileSync(path.join(root, files.dir, "units.md"), "utf8"), "edited\n");
  } finally {
    cleanup(root);
  }
});

// ── run and main ─────────────────────────────────────────────────────────

test("run reports a dry-run plan, a check drift verdict, and a generate success block", () => {
  const root = fixture({ guide: DOCS_SITE(["format: md"]), units: [{ dir: "features/07-foo", spec: FEATURE_SPEC("Foo", "the foo unit") }] });
  try {
    const dry = run({ root, mode: "dry-run" });
    assert.equal(dry.status, 0);
    assert.match(String(dry.lines?.join("\n")), /DOCS DRY-RUN — docs\/generated/);

    const drifted = run({ root, mode: "check" });
    assert.equal(drifted.status, 1);
    assert.match(String(drifted.lines?.join("\n")), /verdict: DRIFT/);

    const generated = run({ root, mode: "generate" });
    assert.equal(generated.status, 0);
    assert.match(String(generated.lines?.join("\n")), /DOCS GENERATE — docs\/generated/);

    const clean = run({ root, mode: "check" });
    assert.equal(clean.status, 0);
    assert.match(String(clean.lines?.join("\n")), /verdict: PASS/);
  } finally {
    cleanup(root);
  }
});

test("run refuses an unrecognised declared format before writing anything", () => {
  const root = fixture({ guide: DOCS_SITE(["format: rst"]) });
  try {
    const result = run({ root, mode: "generate" });
    assert.equal(result.status, undefined);
    assert.match(String(result.refusal), /unrecognised format 'rst'/);
    assert.equal(fs.existsSync(path.join(root, "docs", "generated")), false);
  } finally {
    cleanup(root);
  }
});

test("run in generate mode rewrites a stale roadmap table and the pages carry the synced status", () => {
  const root = fixture({
    guide: DOCS_SITE(["format: md"]),
    units: [{ dir: "features/07-foo", spec: FEATURE_SPEC("Foo", "the foo unit") }],
    roadmap: ["| 1 | `kept` | idea | — | a hand row |"],
  });
  try {
    const drift = run({ root, mode: "check" });
    assert.equal(drift.status, 1);
    assert.match(String(drift.lines?.join("\n")), /docs\/ROADMAP\.md: stale/);

    const generated = run({ root, mode: "generate" });
    assert.equal(generated.status, 0);
    const roadmap = fs.readFileSync(path.join(root, "docs", "ROADMAP.md"), "utf8");
    assert.match(roadmap, /\| 07 \| `foo` \|/);
    const unitsPage = fs.readFileSync(path.join(root, "docs", "generated", "units.md"), "utf8");
    assert.match(unitsPage, /\| 07-foo \| feature \| planned \|/);
  } finally {
    cleanup(root);
  }
});

test("main prints the report to stdout and exits with its status", () => {
  const root = fixture({ guide: DOCS_SITE(["format: md"]) });
  try {
    const generated = inProcess(() => main(["--root", root], { root }));
    assert.equal(generated.code, 0);
    assert.match(generated.stdout, /DOCS GENERATE —/);

    const check = inProcess(() => main(["--root", root, "--check"], { root }));
    assert.equal(check.code, 0);
    assert.match(check.stdout, /DOCS CHECK —/);
  } finally {
    cleanup(root);
  }
});

test("main prints the refusal to stderr and exits 2 on an unrecognised declared format", () => {
  const root = fixture({ guide: DOCS_SITE(["format: rst"]) });
  try {
    const refusal = inProcess(() => main(["--root", root], { root }));
    assert.equal(refusal.code, 2);
    assert.match(refusal.stderr, /DOCS GENERATE REFUSAL — unrecognised format 'rst'/);
    assert.equal(refusal.stdout, "");
  } finally {
    cleanup(root);
  }
});

test("main rejects a malformed argv with the usage line and exit 2", () => {
  const root = fixture({ guide: DOCS_SITE(["format: md"]) });
  try {
    const missingRoot = inProcess(() => main(["--root"]));
    assert.equal(missingRoot.code, 2);
    assert.match(missingRoot.stderr, /usage: agentic-workflow docs-generate/);

    const twoModes = inProcess(() => main(["--check", "--dry-run"], { root }));
    assert.equal(twoModes.code, 2);
    assert.match(twoModes.stderr, /usage: agentic-workflow docs-generate/);

    const unknown = inProcess(() => main(["--bogus"], { root }));
    assert.equal(unknown.code, 2);
    assert.match(unknown.stderr, /usage: agentic-workflow docs-generate/);
  } finally {
    cleanup(root);
  }
});

test("main resolves the default root from options.root when the working directory is the project", () => {
  const root = fixture({ guide: DOCS_SITE(["format: md"]) });
  const cwd = process.cwd();
  try {
    process.chdir(root);
    const result = inProcess(() => main([], { root }));
    assert.equal(result.code, 0);
    assert.match(result.stdout, /DOCS GENERATE — docs\/generated/);
  } finally {
    process.chdir(cwd);
    cleanup(root);
  }
});

test("syncProjection writes a stale page when write is true and leaves the orphan list empty", () => {
  const root = fixture({ guide: DOCS_SITE(["format: md"]) });
  try {
    const model = collectSources(root);
    const format = resolveFormat(model.site) as ResolveFormatOk;
    const files = { dir: projectionDir(model.site), pages: planProjection(model, format) };
    syncProjection(root, files, { write: true });
    fs.writeFileSync(path.join(root, files.dir, "index.md"), "stale contents\n");
    const rewritten = syncProjection(root, files, { write: true });
    assert.deepEqual(rewritten.stale, ["index.md"]);
    assert.deepEqual(rewritten.written, ["index.md"]);
    assert.deepEqual(rewritten.orphaned, []);
  } finally {
    cleanup(root);
  }
});

test("run reports the declared format, a would-update dry run and an updated roadmap generate", () => {
  const root = fixture({
    guide: DOCS_SITE(["format: html"]),
    units: [{ dir: "features/07-foo", spec: FEATURE_SPEC("Foo", "the foo unit") }],
    roadmap: ["| 1 | `kept` | idea | — | a hand row |"],
  });
  try {
    const dry = run({ root, mode: "dry-run" });
    assert.equal(dry.status, 0);
    assert.match(String(dry.lines?.join("\n")), /Format: html \(declared\)/);
    assert.match(String(dry.lines?.join("\n")), /docs\/ROADMAP\.md — would update/);

    const generated = run({ root, mode: "generate" });
    assert.equal(generated.status, 0);
    assert.match(String(generated.lines?.join("\n")), /docs\/ROADMAP\.md — updated/);
  } finally {
    cleanup(root);
  }
});

test("syncRoadmapDocument derives an Independent depends cell as — and renders a non-empty depends value", () => {
  const units = [unitModel({ id: "8-ind", slug: "ind", nn: "8", dependsOn: "Independent." })];
  const text = ["# Roadmap", "", "## Features", "", "| NN | slug | status | depends | notes |", "|---|---|---|---|---|", ""].join("\n");
  const first = syncRoadmapDocument(text, units);
  assert.equal(first.changed, true);
  assert.match(first.text, /\| 8 \| `ind` \| defined \| — \| the foo unit \|/);

  const dependent = unitModel({ id: "9-dep", slug: "dep", nn: "9", dependsOn: "- depends on #12" });
  const second = syncRoadmapDocument(text, [dependent]);
  assert.match(second.text, /\| 9 \| `dep` \| defined \| - depends on #12 \| the foo unit \|/);
});

test("run reports an aliased declared format as the declared alias when the emitter differs", () => {
  const root = fixture({ guide: DOCS_SITE(["format: starlight"]) });
  try {
    const dry = run({ root, mode: "dry-run" });
    assert.equal(dry.status, 0);
    assert.match(String(dry.lines?.join("\n")), /Format: mdx \(declared: starlight\)/);
  } finally {
    cleanup(root);
  }
});
