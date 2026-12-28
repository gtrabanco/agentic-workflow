#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/residual-classify/index.ts obligations=contract,failure-path,boundary

/**
 * residual-classify-inprocess.test.ts — the in-process seam over the
 * residual-classify family (issue #1040 coverage campaign, D20).
 *
 * `test/residual-classify.test.ts` spawns `bin/agentic-workflow.ts` for every
 * case: a child's bytes are not instrumented, so the module's exported surface
 * — the token matcher, the live-tree consult with its rg-first/grep fallback,
 * the unit-folder scan, the promise-block reader, the classifier, the added
 * surface inventory and the retire receipt — stays unmeasured while the
 * boundary looks pinned. This suite drives the same exported functions
 * in-process against throwaway trees and asserts the observable contract each
 * one owns.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { tempRoot } from "../../../scripts/temp-root.ts";

interface ResidualModule {
  CONTRACT_ID: string;
  INVENTORY_CONTRACT_ID: string;
  PROMISE_CONTRACT_ID: string;
  STATES: readonly string[];
  REASONS: readonly string[];
  mentions: (text: string, target: string) => boolean;
  liveTreeConsumers: (target: string, options?: { root?: string; rgBin?: string; grepBin?: string }) => { surface: string; path: string; result: string; evidence: string[]; detail?: string };
  unitFolders: (root?: string) => Array<{ kind: string; dir: string; slug: string; spec: string; decisions: string; hasSpec: boolean }>;
  parsePromises: (text: string) => { rows: Array<{ line: number; surface: string; consumer: string; date: string; owner: string }>; quarantined: Array<{ line: number; reason: string }> };
  classify: (target: string, options?: { root?: string; rgBin?: string; grepBin?: string }) => { contract: string; target: string; state: string; reason: string; consulted: Array<{ surface: string; path: string; result: string; evidence: string[]; detail?: string }> };
  inventory: (root: string, base: string, options?: { rgBin?: string; grepBin?: string }) => { contract: string; base: string; rows: Array<{ surface: string; kind: string; state?: string; reason?: string; evidence?: string[] }> };
  receipt: (document: unknown, date: string) => string | null;
}
const api = (await import("../src/residual-classify/index.ts")) as unknown as ResidualModule;

function tree(files: Record<string, string>): string {
  const root = tempRoot("residual-inprocess-");
  for (const [rel, body] of Object.entries(files)) {
    const full = path.join(root, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, body);
  }
  return root;
}

const ROADMAP = [
  "# Roadmap",
  "",
  "## Features",
  "",
  "| NN | Slug | Status | Depends on | Summary |",
  "|----|------|--------|------------|---------|",
  "| 41 | `planned-unit` | planned | — | names `claimSurface` |",
  "| 42 | `done-unit` | done · [#1](https://example.invalid/1) | — | names `doneSurface` |",
  "",
  "## Fixes",
  "",
  "| Issue | Topic | Status | Notes |",
  "|---|---|---|---|",
  "| [#7](https://example.invalid/7) | fixy-unit | in-progress | names `fixRowSurface` |",
  "",
].join("\n");

const GUIDE = (plannedWork = "") => `# Project\n\nA guide.\n${plannedWork}`;

const CHARTER = "\n## Project charter\n\n**Identity layer.** kind: library.\n\n### Planned work\n\n| Surface | Consumer | Date |\n|---|---|---|\n| `charterSurface` | unit:docs/features/11-planned-unit | 2026-11-11 |\n";

const UNIT = ({ slug, tasks }: { slug: string; tasks: string }): string => `# fix/${slug}\n\n## Tasks\n\n${tasks}\n`;

const SRC = {
  "src/lib.mjs": "export function orphanSurface() { return 1; }\nexport function claimSurface() { return 2; }\n",
  "src/used.mjs": "export function usedSurface() { return 1; }\n",
  "src/user.mjs": 'import { usedSurface } from "./used.mjs";\n\nexport const use = () => usedSurface();\n',
};

const base = (files: Record<string, string> = {}): string =>
  tree({
    "AGENTS.md": GUIDE(),
    "docs/ROADMAP.md": ROADMAP,
    ...SRC,
    ...files,
  });

const git = (cwd: string, ...args: string[]): string => {
  const result = spawnSync("git", ["-c", "user.email=t@example.com", "-c", "user.name=test", "-c", "commit.gpgsign=false", "-C", cwd, ...args], { encoding: "utf8" });
  if (result.status !== 0) throw new Error(`git ${args.join(" ")}: ${result.stderr}`);
  return result.stdout.trimEnd();
};

/* ----------------------------------------------------------- the matcher */

test("mentions: a target token matches as a word and never as a longer identifier", () => {
  assert.equal(api.mentions("export function usedSurface() {}", "usedSurface"), true);
  assert.equal(api.mentions("the usedSurfaceHelper call", "usedSurface"), false);
  assert.equal(api.mentions("`usedSurface`", "usedSurface"), true);
  assert.equal(api.mentions("nothing here", "usedSurface"), false);
  // A regex-shaped target is escaped, never treated as a pattern.
  assert.equal(api.mentions("a.b here", "a.b"), true);
  assert.equal(api.mentions("axb here", "a.b"), false);
});

/* --------------------------------------------------------- live-tree consult */

test("liveTreeConsumers: a live consumer names its first sorted sites and a declaration is never a consumer", () => {
  const root = base();
  const used = api.liveTreeConsumers("usedSurface", { root });
  assert.equal(used.surface, "live-tree");
  assert.equal(used.result, "consumer");
  assert.deepEqual(used.evidence, ["src/user.mjs:1", "src/user.mjs:3"], "the declaration line in src/used.mjs is excluded, the consumer's two sites stand");

  const declarationOnly = api.liveTreeConsumers("orphanSurface", { root });
  assert.equal(declarationOnly.result, "none", "the declaration line is not a consumer");
  assert.deepEqual(declarationOnly.evidence, []);
});

test("liveTreeConsumers: a path target skips its own defining file", () => {
  const root = base({ "src/self.mjs": "export const x = 1;\n// src/self.mjs mentions itself\n", "src/other.mjs": 'import "src/self.mjs";\n' });
  const row = api.liveTreeConsumers("src/self.mjs", { root });
  assert.equal(row.result, "consumer");
  assert.deepEqual(row.evidence, ["src/other.mjs:1"], "the target's own file is skipped");
});

test("liveTreeConsumers: a missing rg falls back to grep and both missing answers unreadable", () => {
  const root = base();
  const viaGrep = api.liveTreeConsumers("usedSurface", { root, rgBin: "/nonexistent/rg-for-residual", grepBin: "grep" });
  assert.equal(viaGrep.result, "consumer", "grep is the documented fallback");
  assert.ok(viaGrep.evidence.includes("src/user.mjs:3"));

  const unreadable = api.liveTreeConsumers("usedSurface", { root, rgBin: "/nonexistent/rg-for-residual", grepBin: "/nonexistent/grep-for-residual" });
  assert.equal(unreadable.result, "unreadable");
  assert.equal(unreadable.detail, "unreadable-live-tree");
  assert.deepEqual(unreadable.evidence, []);
});

/* ------------------------------------------------------------- unitFolders */

test("unitFolders: a folder is a unit only with a SPEC.md or a decisions.md, sorted and slug-stripped", () => {
  const root = base({
    "docs/features/11-planned-unit/SPEC.md": UNIT({ slug: "11-planned-unit", tasks: "" }),
    "docs/features/12-promising-unit/decisions.md": "plain prose\n",
    "docs/fix/7-fixy-unit/SPEC.md": UNIT({ slug: "7-fixy-unit", tasks: "" }),
    "docs/fix/3-empty-unit/README.md": "not a unit\n",
    "docs/features/a-file.md": "a file, not a folder\n",
  });
  const units = api.unitFolders(root);
  assert.deepEqual(
    units.map((unit) => [unit.kind, unit.dir, unit.slug, unit.hasSpec]),
    [
      ["features", "docs/features/11-planned-unit", "planned-unit", true],
      ["features", "docs/features/12-promising-unit", "promising-unit", false],
      ["fix", "docs/fix/7-fixy-unit", "fixy-unit", true],
    ],
  );
  assert.deepEqual(api.unitFolders(tempRoot("residual-inprocess-empty-")), []);
});

/* ------------------------------------------------------------ parsePromises */

const PROMISE_BLOCK = (rows: string[], header = "surface | consumer | date | owner"): string =>
  ["```text", "residual-promise@1", header, ...rows, "```", ""].join("\n");

test("parsePromises: a well-formed block reads every row with absolute line numbers and strips ticks", () => {
  const text = ["# decisions", "", PROMISE_BLOCK(["`promisedSurface` | unit:docs/features/11-planned-unit | 2026-11-11 | owner"]), ""].join("\n");
  const parsed = api.parsePromises(text);
  assert.deepEqual(parsed.quarantined, []);
  assert.equal(parsed.rows.length, 1);
  assert.equal(parsed.rows[0].surface, "promisedSurface");
  assert.equal(parsed.rows[0].consumer, "unit:docs/features/11-planned-unit");
  assert.equal(parsed.rows[0].date, "2026-11-11");
  assert.equal(parsed.rows[0].owner, "owner");
  assert.equal(parsed.rows[0].line, 6, "the row's own line in the document");
});

test("parsePromises: a malformed header, a malformed row and a foreign contract quarantine or are ignored, never silently dropped", () => {
  const text = [
    "# decisions",
    "",
    PROMISE_BLOCK(["x | unit:docs/features/1-u | 2026-11-11 | owner"], "surface | consumer | date"),
    PROMISE_BLOCK(["only-two | cells"]),
    "```text",
    "some-other-contract@1",
    "ignored | row | here | now",
    "```",
    "",
    PROMISE_BLOCK(["fineSurface | row:41 | 2026-11-11 | owner"]),
  ].join("\n");
  const parsed = api.parsePromises(text);
  assert.deepEqual(parsed.rows.map((row) => row.surface), ["fineSurface"], "a foreign contract is not a promise row");
  assert.deepEqual(parsed.quarantined.map((row) => row.reason).sort(), ["malformed-header", "malformed-row"]);
});

test("parsePromises: a block that never closes is quarantined with its opener line", () => {
  const text = ["# decisions", "", "```text", "residual-promise@1", "aSurface | unit:docs/features/1-u | 2026-11-11 | owner"].join("\n");
  const parsed = api.parsePromises(text);
  assert.ok(parsed.quarantined.some((row) => row.reason === "unbalanced-fence"), JSON.stringify(parsed.quarantined));
  assert.equal(parsed.quarantined[0].line, 3, "the opener's line is named");
});

/* ---------------------------------------------------------------- classify */

test("classify: the four states come from the plan surface that answers", () => {
  const root = base({
    "docs/features/11-planned-unit/SPEC.md": UNIT({ slug: "11-planned-unit", tasks: "- P3 — wire the `halfBuiltSurface` (validator: `true` exits 0)\n" }),
    "docs/features/12-promising-unit/SPEC.md": UNIT({ slug: "12-promising-unit", tasks: "" }),
    "docs/features/12-promising-unit/decisions.md": PROMISE_BLOCK(["promisedSurface | unit:docs/features/11-planned-unit | 2026-11-11 | owner"]),
  });

  const used = api.classify("usedSurface", { root });
  assert.equal(used.contract, api.CONTRACT_ID);
  assert.equal(used.state, "used");
  assert.equal(used.reason, "live-consumer");

  const viaRoadmap = api.classify("claimSurface", { root });
  assert.equal(viaRoadmap.state, "andamio");
  assert.equal(viaRoadmap.reason, "recorded-planned-consumer");
  assert.deepEqual(viaRoadmap.consulted.map((row) => row.surface), ["live-tree", "roadmap-rows", "open-unit-tasks", "forward-promises", "charter-planned-work"]);

  const done = api.classify("doneSurface", { root });
  assert.equal(done.state, "orphan", "a terminal roadmap row is not a plan claim");

  const halfBuilt = api.classify("halfBuiltSurface", { root });
  assert.equal(halfBuilt.state, "half-built");
  assert.equal(halfBuilt.reason, "unmet-task");

  const promised = api.classify("promisedSurface", { root });
  assert.equal(promised.state, "andamio");
  assert.equal(promised.reason, "recorded-planned-consumer");

  const viaFixRow = api.classify("fixRowSurface", { root });
  assert.equal(viaFixRow.state, "andamio", "an open fix roadmap row is a claim too");

  const orphan = api.classify("orphanSurface", { root });
  assert.equal(orphan.state, "orphan");
  assert.equal(orphan.reason, "no-plan-claim");
});

test("classify: an open unit's met task is a claim, an unresolved promise consumer answers ambiguous", () => {
  const root = base({
    "docs/features/11-planned-unit/SPEC.md": UNIT({ slug: "11-planned-unit", tasks: "- [x] P2 — wire `metSurface` here (validator: `true` exits 0)\n" }),
    "docs/features/12-promising-unit/SPEC.md": UNIT({ slug: "12-promising-unit", tasks: "" }),
    "docs/features/12-promising-unit/decisions.md": PROMISE_BLOCK(["brokenPromise | unit:docs/features/99-missing | 2026-11-11 | owner"]),
  });
  const met = api.classify("metSurface", { root });
  assert.equal(met.state, "andamio");
  assert.equal(met.reason, "recorded-planned-consumer");

  const unresolved = api.classify("brokenPromise", { root });
  assert.equal(unresolved.state, "ambiguous", "an unresolved consumer refuses, never a guessed claim");
  assert.equal(unresolved.reason, "unresolved-consumer");
  const promiseRow = unresolved.consulted.find((row) => row.surface === "forward-promises");
  assert.equal(promiseRow?.result, "unreadable");
  assert.equal(promiseRow?.detail, "unresolved-consumer");
});

test("classify: an unreadable live tree refuses as ambiguous, never a zero-match orphan", () => {
  const root = base();
  const document = api.classify("usedSurface", { root, rgBin: "/nonexistent/rg-for-residual", grepBin: "/nonexistent/grep-for-residual" });
  assert.equal(document.state, "ambiguous");
  assert.equal(document.reason, "unreadable-live-tree");
});

test("classify: the charter planned-work claim is read from the guide's charter section", () => {
  const root = tree({
    "AGENTS.md": GUIDE(CHARTER),
    "docs/ROADMAP.md": ROADMAP,
    "docs/features/11-planned-unit/SPEC.md": UNIT({ slug: "11-planned-unit", tasks: "" }),
    "src/lib.mjs": "export function charterSurface() { return 1; }\n",
  });
  const claim = api.classify("charterSurface", { root });
  assert.equal(claim.state, "andamio");
  const charterRow = claim.consulted.find((row) => row.surface === "charter-planned-work");
  assert.equal(charterRow?.result, "claim");
  assert.match(charterRow?.evidence[0] ?? "", /^AGENTS\.md:\d+$/);

  // A guide with no charter section answers absent for that surface, never a claim.
  const without = tree({ "AGENTS.md": GUIDE(), "src/lib.mjs": "export function charterSurface() { return 1; }\n" });
  const absent = api.classify("charterSurface", { root: without });
  const absentRow = absent.consulted.find((row) => row.surface === "charter-planned-work");
  assert.equal(absentRow?.result, "absent");
});

/* --------------------------------------------------------------- inventory */

test("inventory: the added code files and exported symbols of a change are rows with their state and evidence", () => {
  const root = base();
  git(root, "init", "-q", "-b", "main");
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "base");
  const baseSha = git(root, "rev-parse", "HEAD");
  fs.mkdirSync(path.join(root, "src/add"), { recursive: true });
  fs.writeFileSync(path.join(root, "src/add/feature.mjs"), "export function addedOrphan() { return 1; }\n");
  fs.writeFileSync(path.join(root, "src/add/readme.md"), "export function notACodeFile() { return 1; }\n");
  fs.writeFileSync(path.join(root, "docs/notes.txt"), "export function notACodeFile2() { return 1; }\n");
  fs.writeFileSync(path.join(root, "src/user.mjs"), 'import { usedSurface } from "./used.mjs";\nimport { addedOrphan } from "./add/feature.mjs";\n\nexport const use = () => addedOrphan() && usedSurface();\n');
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "change");

  const document = api.inventory(root, baseSha);
  assert.equal(document.contract, api.INVENTORY_CONTRACT_ID);
  assert.equal(document.base, baseSha);
  const rows = new Map(document.rows.map((row) => [row.surface, row]));
  assert.ok(rows.has("src/add/feature.mjs"), "an added code file is a row");
  assert.ok(rows.has("addedOrphan"), "an added export symbol is a row");
  assert.equal(rows.has("src/add/readme.md"), false, "a markdown added file is no code row");
  assert.equal(rows.has("docs/notes.txt"), false, "an added docs path is no code row");
  assert.equal(rows.get("addedOrphan")?.state, "used");
  assert.equal(rows.get("addedOrphan")?.reason, "live-consumer");
  assert.ok((rows.get("addedOrphan")?.evidence ?? []).includes("src/user.mjs:4"), "the live-tree evidence site is carried on the row");

  assert.throws(() => api.inventory(root, "0".repeat(40)), /inventory: git diff against/u);
});

/* ----------------------------------------------------------------- receipt */

test("receipt: an orphan target earns the dated retire receipt and any other state refuses null", () => {
  const root = base();
  const orphan = api.classify("orphanSurface", { root });
  const text = api.receipt(orphan, "2026-12-28");
  assert.ok(text !== null);
  assert.match(String(text), /residual-classify@1 — retire receipt/u);
  assert.match(String(text), /target: orphanSurface/u);
  assert.match(String(text), /state: orphan/u);
  assert.match(String(text), /decision: 2026-12-28 — retire `orphanSurface`/u);
  assert.match(String(text), /live-tree \(\.\) — none/u);

  const used = api.classify("usedSurface", { root });
  assert.equal(api.receipt(used, "2026-12-28"), null, "only orphan is retire-legitimate");
});
