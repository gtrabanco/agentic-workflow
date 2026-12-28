#!/usr/bin/env node
// test-obligation: protects=skills/typescript-patterns,scripts/fixtures/typescript-patterns obligations=contract,failure-path,boundary,convention

/**
 * typescript-patterns.test.ts — the contract behind `skills/typescript-patterns`
 * (issue #871 S1-S17).
 *
 * The skill documents TypeScript patterns, and a documentation surface nobody
 * checks drifts from the compiler it describes. Two things make this suite the
 * owner instead of prose:
 *
 *   corpus      every documented pattern id (`P<n>`) carries a compiled block in
 *               `scripts/fixtures/typescript-patterns/patterns.ts`, and the two
 *               id sets are compared in both directions — a pattern with no
 *               fixture is a claim, a fixture with no pattern is dead weight
 *   refusal     the anti-pattern rules are proven by a *failing* compile with the
 *               exact diagnostic code, so a compiler that stops refusing the
 *               pattern reds here instead of going quiet
 *
 * The measurement case runs `bun check --timing` over a cheap/costly fixture
 * pair and asserts the deterministic `queries` counter, never a wall-clock time
 * (PE-009): the counter repeats byte for byte, the times do not. The tree ships
 * no `typescript` package (fix 1042, D9), so the checker is Bun's own.
 *
 * The compiler is `bun` resolved from the toolchain: `bun check` reads no
 * tsconfig when the fixture is passed as a file argument, so each invocation
 * spells the flags the fixtures need (`COMMON_FLAGS`), the same flag set the
 * pinned compiler used before the D9 swap.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SUITE = fileURLToPath(import.meta.url);
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SKILL = path.join(ROOT, "skills/typescript-patterns/SKILL.md");
const REFERENCES = path.join(ROOT, "skills/typescript-patterns/references");
const FIXTURES = path.join(ROOT, "scripts/fixtures/typescript-patterns");
/** The TS packages whose sources the erasability rules cover. */
const PACKAGES = ["agentic-workflow-schema", "pi-core", "pi-agentic-workflow", "pi-nan-agentic-workflow", "pi-qdiv0-agentic-workflow"];
/** The flags the mechanical half of S3 rests on (PE-002, PE-003). */
const ERASABILITY_FLAGS = ["erasableSyntaxOnly", "verbatimModuleSyntax"];
/** One free set for every invocation: ESM syntax, the disposable lib `using` needs. */
const COMMON_FLAGS = [
  "--strict",
  "--target", "es2022",
  "--module", "esnext",
  "--moduleResolution", "bundler",
  "--lib", "es2022,esnext.disposable",
];
/** The closed set of `state` tokens an anti-pattern row may carry. */
const STATE_TOKENS = ["bun-check:erasableSyntaxOnly", "bun-check:verbatimModuleSyntax", "suite:recursion", "suite:as-any-budget"];

function read(...parts: string[]): string {
  return fs.readFileSync(path.join(...parts), "utf8");
}

/** The tree's shipped checker: `bun check`, resolved from PATH (the D9 emit/diagnostics swap left no tsc). */
function bunBinary(): string {
  return process.env.BUN_BIN ?? "bun";
}

/** One compiler run over a fixture, as `{ status, output }`. */
function compile(fixture: string, extraFlags: string[] = []): { status: number | null; output: string } {
  const result = spawnSync(bunBinary(), ["check", ...COMMON_FLAGS, ...extraFlags, path.join(FIXTURES, fixture)], {
    encoding: "utf8",
    cwd: ROOT,
  });
  return { status: result.status, output: `${result.stdout ?? ""}${result.stderr ?? ""}` };
}

/** The `--timing` counters of one fixture, as numbers. */
function diagnostics(fixture: string): { files: number; queries: number } {
  const { output } = compile(fixture, ["--timing"]);
  const counter = (name: string): number => {
    const match = new RegExp(`(\\d+) ${name} loaded in`).exec(output);
    assert.ok(match !== null, `the compiler printed no \`${name}\` counter:\n${output}`);
    return Number(match[1]);
  };
  const queries = /(\d+) queries/.exec(output);
  assert.ok(queries !== null, `the compiler printed no \`queries\` counter:\n${output}`);
  return { files: counter("files"), queries: Number(queries[1]) };
}

/** The `P<n>` ids declared as `### P<n> — <slug>` headings across the references. */
function declaredPatternIds(): Map<number, { file: string; slug: string }> {
  const ids = new Map<number, { file: string; slug: string }>();
  for (const name of fs.readdirSync(REFERENCES).sort()) {
    if (!name.endsWith(".md")) continue;
    for (const match of read(REFERENCES, name).matchAll(/^### P(\d+) — (.+)$/gm)) {
      const id = Number(match[1]);
      assert.ok(!ids.has(id), `pattern P${id} is declared twice (${ids.get(id)} and ${name})`);
      ids.set(id, { file: name, slug: match[2].trim() });
    }
  }
  return ids;
}

/** The `P<n>` ids the fixture corpus covers, from its `// P<n> …` block markers. */
function fixturePatternIds(): Set<number> {
  const ids = new Set<number>();
  for (const match of read(FIXTURES, "patterns.ts").matchAll(/^\/\/ P(\d+) /gm)) ids.add(Number(match[1]));
  return ids;
}

/** One row of a declared `|<id> | …` block, keyed by its column names. */
function parseBlock(text: string, marker: string): { columns: string[]; rows: Record<string, string>[] } {
  const at = text.indexOf(marker);
  assert.ok(at >= 0, `the \`${marker}\` block is absent`);
  const lines = text.slice(at).split("\n");
  const header = lines.find((line) => /^[a-z-]+ \| /u.test(line));
  assert.ok(header !== undefined, `the \`${marker}\` block has no column header`);
  const columns = header.split("|").map((cell) => cell.trim());
  const rows: Record<string, string>[] = [];
  for (const line of lines.slice(lines.indexOf(header) + 1)) {
    if (line.trim() === "") {
      if (rows.length > 0) break;
      continue;
    }
    if (line.startsWith("```")) break;
    if (line.startsWith(marker)) break;
    const cells = line.split("|").map((cell) => cell.trim());
    rows.push(Object.fromEntries(columns.map((column, index) => [column, cells[index] ?? ""])));
  }
  return { columns, rows };
}

test("catalogue carries at least 20 numbered patterns", () => {
  const ids = declaredPatternIds();
  assert.ok(ids.size >= 20, `only ${ids.size} pattern ids are declared; S2 requires at least 20`);
  const numbers = [...ids.keys()].sort((a, b) => a - b);
  assert.deepEqual(
    numbers,
    Array.from({ length: numbers.length }, (_, index) => index + 1),
    `pattern ids must run P1..P${numbers.length} without a gap`,
  );
  // The skill's index must name every pattern, so the catalogue is reachable from
  // the entry point a session reads first.
  const index = read(SKILL);
  for (const id of numbers) assert.match(index, new RegExp(`\\bP${id}\\b`, "u"), `SKILL.md's index omits P${id}`);
});

test("the catalogue and its fixture corpus name the same pattern ids", () => {
  const declared = [...declaredPatternIds().keys()].sort((a, b) => a - b);
  const covered = [...fixturePatternIds()].sort((a, b) => a - b);
  assert.deepEqual(covered, declared, "every documented pattern needs a compiled fixture block, and every fixture block needs a documented pattern");
});

test("the fixture corpus compiles clean on the shipped checker", () => {
  const { status, output } = compile("patterns.ts", ["--noUnusedLocals"]);
  assert.equal(status, 0, `every documented pattern must compile on the pinned compiler:\n${output}`);
});

test("the modern-TypeScript reference covers the four named features", () => {
  const text = read(REFERENCES, "MODERN_TS.md");
  const features: Array<[string, RegExp, string]> = [
    ["P14", /satisfies/u, "TS 4.9"],
    ["P15", /as const satisfies/u, "TS 4.9"],
    ["P16", /const.{0,2}type parameter/iu, "TS 5.0"],
    ["P17", /inferred type predicate/iu, "TS 5.5"],
    ["P18", /`using`|using declarations?/u, "TS 5.2"],
  ];
  for (const [id, name, floor] of features) {
    assert.match(text, new RegExp(`^### ${id} `, "mu"), `${id} is missing from MODERN_TS.md`);
    assert.match(text, name, `${id} does not name its feature`);
    const section = text.slice(text.search(new RegExp(`^### ${id} `, "mu")));
    const next = section.slice(1).search(/^### /mu);
    const body = next < 0 ? section : section.slice(0, next + 1);
    assert.match(body, /^Version floor: TS \d+\.\d+$/mu, `${id} carries no version floor line`);
    assert.ok(body.includes(floor), `${id}'s version floor must state ${floor}`);
  }
  // AC17: one skill with sections — no second skill directory carries the catalogue.
  const siblings = fs.readdirSync(path.join(ROOT, "skills")).filter((name) => /typescript/iu.test(name));
  assert.deepEqual(siblings, ["typescript-patterns"], "the catalogue ships as one skill, never split across siblings");
  // S17's baseline: the highest documented floor is 5.5, so the reference states it.
  assert.match(text, /Baseline: TS 5\.5\+/u, "MODERN_TS.md must state the TS 5.5+ baseline S17 asks for");
});

test("the skill's Step 0 names the checker the zero-typescript tree keeps", () => {
  // D9 (fix 1042): the pinned tsc is gone, so Step 0 must read the version source
  // the tree keeps (`bun --version`) and must not direct a reader at a binary that
  // no longer exists.
  const text = read(SKILL);
  assert.match(text, /bun --version/u, "Step 0 must name the checker version reader (`bun --version`)");
  assert.doesNotMatch(text, /node_modules\/\.bin\/tsc/u, "Step 0 must not route the reader at a tsc binary that D9 removed");
});

test("the tree ships no typescript devDependency and the suite shells no tsc", () => {
  // D9's terminal state: the suite resolves Bun's checker, never a pinned tsc.
  for (const pkg of PACKAGES) {
    const manifest = JSON.parse(read(path.join(ROOT, "packages", pkg, "package.json")));
    for (const field of ["dependencies", "devDependencies"]) {
      assert.ok(
        !(manifest[field] ?? {}).typescript,
        `packages/${pkg}/package.json must not declare typescript in ${field}`,
      );
    }
  }
  const suite = read(SUITE);
  assert.doesNotMatch(suite, /node_modules\/\.bin\/tsc/u, "the suite must not look for a pinned tsc binary");
});

test("the type-level versus runtime ladder states both branches", () => {
  const text = read(SKILL);
  const { columns, rows } = parseBlock(text, "typing-ladder@1");
  assert.deepEqual(columns, ["branch", "rule", "why"], "the ladder declares branch | rule | why");
  for (const branch of ["compile-time", "runtime", "hybrid"]) {
    const row = rows.find((candidate) => candidate.branch === branch);
    assert.ok(row !== undefined, `the ladder has no \`${branch}\` row`);
    assert.ok(row.rule.length > 0 && row.why.length > 0, `the \`${branch}\` row states a rule and a reason`);
  }
  assert.match(rows.find((row) => row.branch === "hybrid")!.rule, /external boundary/u, "the hybrid row must place validation at the external boundary");
});

test("the migration guide covers the three named migrations", () => {
  const text = read(REFERENCES, "ANTI_PATTERNS.md");
  for (const [id, name] of [["M1", /enum/iu], ["M2", /assertion/iu], ["M3", /recursion/iu]] as Array<[string, RegExp]>) {
    assert.match(text, new RegExp(`^### ${id} — `, "mu"), `the migration guide is missing ${id}`);
    const section = text.slice(text.search(new RegExp(`^### ${id} — `, "mu")));
    const next = section.slice(1).search(/^### /mu);
    const body = next < 0 ? section : section.slice(0, next + 1);
    assert.match(body, name, `${id} does not name its migration`);
    assert.match(body, /^Before:$/mu, `${id} carries no \`Before:\` block`);
    assert.match(body, /^After:$/mu, `${id} carries no \`After:\` block`);
  }
});

test("the integration plan names the three surfaces", () => {
  const { columns, rows } = parseBlock(read(SKILL), "integration-plan@1");
  assert.deepEqual(columns, ["surface", "wiring this unit delivers", "state"], "the plan declares surface | wiring this unit delivers | state");
  const wanted = ["skills/execute-phase/references/", "skills/review-code/SKILL.md", "skills/skill-lint/SKILL.md", "skills/unit-lane/", "tests/typescript-patterns.test.ts"];
  for (const surface of wanted) {
    assert.ok(rows.some((row) => row.surface.includes(surface)), `the integration plan omits \`${surface}\``);
  }
  for (const row of rows) {
    assert.match(row.state, /^(applied|documented)$/u, `${row.surface} carries the state \`${row.state}\`, which is neither applied nor documented`);
    if (row.state === "documented") assert.ok(row.surface.length > 0 && row["wiring this unit delivers"].length > 0, `${row.surface} is documented with no stated wiring`);
  }
  // D1/D2: a shipped (discoverable) skill never gains the language, so nothing is applied there.
  for (const row of rows.filter((candidate) => candidate.surface.startsWith("skills/"))) {
    assert.equal(row.state, "documented", `${row.surface} is a shipped surface: the extension stays documented, never applied (D2)`);
  }
});

test("every TypeScript package declares the erasability flags", () => {
  for (const pkg of PACKAGES) {
    const config = JSON.parse(read(path.join(ROOT, "packages", pkg, "tsconfig.json")));
    for (const flag of ERASABILITY_FLAGS) {
      assert.equal(
        config.compilerOptions[flag],
        true,
        `packages/${pkg}/tsconfig.json must declare \`${flag}: true\` — it is the mechanical half of S3`,
      );
    }
  }
});

test("every anti-pattern row resolves to a detector", () => {
  const { columns, rows } = parseBlock(read(REFERENCES, "ANTI_PATTERNS.md"), "anti-pattern-rules@1");
  assert.deepEqual(columns, ["id", "pattern", "detection-rule", "severity", "state"], "the rule table declares id | pattern | detection-rule | severity | state");
  assert.deepEqual(rows.map((row) => row.id), ["R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8"], "the eight rules of S14 ship, in order");
  const ladder = ["BLOCKER", "CRITICAL", "WARNING", "SUGGESTION", "Error", "Warning", "Info"];
  for (const row of rows) {
    assert.ok(ladder.includes(row.severity), `${row.id} carries the severity \`${row.severity}\`, which is not on the ladder`);
    const [kind, ...rest] = row.state.split(":");
    const detail = rest.join(":");
    if (kind === "manual") {
      assert.ok(detail.trim().length > 20, `${row.id} is manual with no stated reason`);
      continue;
    }
    assert.equal(kind, "materialized", `${row.id} carries \`${row.state}\`, which is neither materialized nor manual`);
    assert.ok(STATE_TOKENS.includes(detail), `${row.id} names \`${detail}\`, which is not a detector this suite can resolve`);
  }
  // suite:as-any-budget — the two declared sites are the budget, so growth reds here.
  const hits: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== "node_modules" && entry.name !== "dist") walk(full);
      } else if (entry.name.endsWith(".ts")) {
        read(full).split("\n").forEach((line, index) => {
          if (/\bas any\b/u.test(line)) hits.push(`${path.relative(ROOT, full)}:${index + 1}`);
        });
      }
    }
  };
  walk(path.join(ROOT, "packages"));
  assert.deepEqual(
    hits,
    ["packages/agentic-workflow-schema/src/index.ts:2664", "packages/agentic-workflow-schema/src/index.ts:2903"],
    "the `as any` budget moved: the reference declares exactly these two sites, so a new one reds here",
  );
});

test("the recursion reproducer raises TS5114", () => {
  const { status, output } = compile("recursion.ts");
  assert.notEqual(status, 0, "the unbounded-recursion fixture must be refused");
  assert.match(output, /TS5114/u, `the refusal must be TS5114 (the pinned compiler's infinite-instantiations code):\n${output}`);
});

test("the erasability fixture is refused with TS1294", () => {
  const { status, output } = compile("anti-patterns.ts", ["--erasableSyntaxOnly", "--verbatimModuleSyntax"]);
  assert.notEqual(status, 0, "the non-erasable fixture must be refused");
  const count = (code: string): number => (output.match(new RegExp(code, "gu")) ?? []).length;
  assert.equal(count("TS1294"), 3, `the enum, the value namespace and the parameter property are three refusals:\n${output}`);
  assert.equal(count("TS1484"), 1, `the type imported without \`type\` is one refusal:\n${output}`);
});

test("compile-time impact is measured on the fixture pair", () => {
  const cheap = diagnostics("bench-cheap.ts");
  const costly = diagnostics("bench-costly.ts");
  assert.ok(cheap.queries > 0, "the cheap fixture must issue queries, or the comparison is vacuous");
  assert.ok(
    costly.queries > cheap.queries,
    `the two-hundred-member union must cost more queries than the four-member one (cheap ${cheap.queries}, costly ${costly.queries})`,
  );
  // O19 (AC8): the exact counters the reference prints must hold — PE-009's
  // determinism pinned, not merely ordered (PE-015: three foreground runs agree).
  assert.deepEqual(
    [cheap.queries, costly.queries],
    [40, 309],
    "the reference prints queries 40/309 — the shipped checker must reproduce them exactly",
  );
  assert.deepEqual(
    [cheap.files, costly.files],
    [59, 59],
    "the fixtures load the same module graph, so only the queries differ",
  );
  process.stderr.write(`typescript-patterns: measured queries ${cheap.queries} (4-member record) → ${costly.queries} (200-member union), files ${cheap.files} → ${costly.files}\n`);
});

test("the compile-time bottleneck guidance is present", () => {
  const { columns, rows } = parseBlock(read(REFERENCES, "ANTI_PATTERNS.md"), "compile-time-rules@1");
  assert.deepEqual(columns, ["id", "rule", "guidance"], "the bottleneck block declares id | rule | guidance");
  assert.equal(rows.length, 6, "S12 names six rules: three refused and three adopted");
  for (const row of rows) {
    assert.match(row.id, /^C[1-6]$/u, `unexpected rule id \`${row.id}\``);
    assert.ok(row.rule.length > 0 && row.guidance.length > 0, `${row.id} states a rule and its guidance`);
  }
});

test("the docs link the two complementary issues", () => {
  const text = read(SKILL);
  for (const issue of ["#867", "#870"]) {
    assert.ok(text.includes(issue), `the skill must link ${issue} as the complementary coverage`);
  }
});

test("fixture comments carry the final catalogue ids", () => {
  // O17 — the external-verify B1 reproducer: the draft catalogue's ids survived
  // in four sibling fixtures after the renumber that decisions.md's
  // path-protection record discloses for patterns.ts only.
  const anti = read(FIXTURES, "anti-patterns.ts");
  const recursion = read(FIXTURES, "recursion.ts");
  const cheap = read(FIXTURES, "bench-cheap.ts");
  const costly = read(FIXTURES, "bench-costly.ts");
  assert.match(anti, /^\/\/ The refused forms — P19's and P20's "before" halves/mu, "anti-patterns.ts's header names the final ids and the R5 row");
  assert.match(anti, /^\/\/ P19 before — an `enum`/mu, "the enum before-half is P19");
  assert.match(anti, /^\/\/ R8 before — a value `namespace`/mu, "the namespace refusal is rule R8, never a pattern id");
  assert.match(anti, /^\/\/ P20 before — a constructor parameter property/mu, "the parameter-property before-half is P20");
  assert.match(recursion, /^\/\/ P21 before — the recursion shape/mu, "the recursion before-half is P21");
  assert.match(cheap, /^\/\/ The measurement pair's cheap half — P23's/mu, "the keyed record is P23");
  assert.match(costly, /^\/\/ The measurement pair's costly half — P23's/mu, "the hundred-member union is P23's problem");
  assert.doesNotMatch(
    anti + recursion + cheap + costly,
    /P22 before|P24's "(?:before|after)"|P19, P20 and P21/u,
    "no draft-era id may survive the renumber",
  );
});

test("type-level reference carries the four family headings", () => {
  // O18 — the external-verify B2 reproducer: AC11 names "the reference's family
  // headings" as its proof, and the reference shipped none.
  const text = read(REFERENCES, "TYPE_LEVEL.md");
  const families = ["Conditional types", "Mapped types", "Recursive types", "Utility type composition"];
  let previous = -1;
  for (const family of families) {
    const at = text.indexOf(`## ${family}\n`);
    assert.ok(
      at > previous,
      `TYPE_LEVEL.md is missing the \`## ${family}\` family heading (or it precedes the previous family)`,
    );
    previous = at;
  }
  for (let index = 0; index < families.length; index += 1) {
    const start = text.indexOf(`## ${families[index]}\n`);
    const nextHeading = text.indexOf("\n## ", start + 1);
    const section = text.slice(start, nextHeading < 0 ? text.length : nextHeading);
    assert.match(section, /✅/u, `the ${families[index]} family carries no invasive (✅) form`);
    assert.match(section, /❌/u, `the ${families[index]} family carries no refused (❌) form`);
  }
});

test("every documented before/after pair is compiled", () => {
  // O20 — the external-verify A3 reproducer: three before-halves (M2, P14, P15)
  // existed only as prose, so AC9's "each pair compiled" was not executable;
  // the PE-004/PE-005 widening pins ride the same corpus.
  const corpus = read(FIXTURES, "patterns.ts");
  const refused = read(FIXTURES, "anti-patterns.ts") + read(FIXTURES, "recursion.ts");
  const pairs: Array<[string, RegExp, RegExp]> = [
    ["M1", /enum Level/u, /^\/\/ P19 —/mu],
    ["M2", /^\/\/ M2 before —/mu, /^\/\/ P24 —/mu],
    ["M3", /^type Recurse</mu, /^\/\/ P21 —/mu],
    ["P14", /^\/\/ P14 before —/mu, /^\/\/ P14 —/mu],
    ["P15", /^\/\/ P15 before —/mu, /^\/\/ P15 —/mu],
  ];
  for (const [id, before, after] of pairs) {
    assert.match(corpus + refused, before, `${id}'s before half must be compiled by a fixture`);
    assert.match(corpus, after, `${id}'s after half must be compiled by the corpus`);
  }
  const { status, output } = compile("patterns.ts", ["--noUnusedLocals"]);
  assert.equal(status, 0, `every pair half must compile clean on the pinned compiler:\n${output}`);
});
