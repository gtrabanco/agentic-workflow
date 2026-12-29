#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/runner/sensors/substrate.ts obligations=contract,failure-path

/**
 * substrate-census.test.ts — the substrate sensor's library surface (issue #644,
 * 1040 coverage campaign).
 *
 * `substrate.test.ts` pins the CLI boundary the skills paste. The module's pure
 * exports answer the same census underneath that boundary, and the census is
 * what `needs-input` reads to verify a substrate route — a caller that embeds the
 * sensor reads these functions, not the CLI. This suite asserts them directly,
 * so a census regression is caught in the library even when the printed block
 * still looks right:
 *
 *   - `hasAnswer` decides an answer against the charter's one placeholder rule,
 *     fence-aware: fenced content never reads as an answer;
 *   - `readDeclines` reads the `substrate-declines@1` block and refuses the
 *     three malformed shapes the vocabulary names;
 *   - `census`/`render`/`stateOf` compose the census and answer one class;
 *   - `discoverWorkspace` walks up to the scaffold marker or answers null.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";

import {
  BLOCK_ID,
  DECLINES_BLOCK,
  DECLINE_COLUMNS,
  census,
  discoverWorkspace,
  hasAnswer,
  readDeclines,
  render,
  renderRefusal,
  run,
  stateOf,
} from "../src/runner/sensors/substrate.ts";
import { tempRoot } from "../../../scripts/temp-root.ts";

const GUIDE_WITH_MAP = `# Fixture project

## Documentation map

| Task | Required docs |
|---|---|
| Any change | \`docs/architecture/ARCHITECTURE.md\` |

## Project charter

- **Decision records:** one ADR per irreversible decision
- **API posture:** safer-API — reject the misuse at the boundary
`;

const ARCHITECTURE = `# Architecture

One module boundary: the runner reads, the skills decide.
`;

/** A decline block in the shape the template guide publishes. */
function declineBlock(...rows: string[]): string {
  return ["", "```text", DECLINES_BLOCK, DECLINE_COLUMNS.join(" | "), ...rows, "```", ""].join("\n");
}

function workspace(files: Record<string, string>): string {
  const dir = tempRoot("substrate-census-");
  for (const [rel, body] of Object.entries(files)) {
    const full = path.join(dir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, body);
  }
  return dir;
}

test("hasAnswer: null and undefined are not answers", () => {
  assert.equal(hasAnswer(null), false, "null carries no answer");
  assert.equal(hasAnswer(undefined), false, "undefined carries no answer");
});

test("hasAnswer: a heading, a lone placeholder and blank lines are not answers", () => {
  assert.equal(hasAnswer("# Architecture\n\n\n<fill me>\n"), false, "a shape is not an answer");
  assert.equal(hasAnswer("   \n\t\n"), false, "blank lines carry no answer");
});

test("hasAnswer: a real prose line outside a fence is an answer", () => {
  assert.equal(hasAnswer("One module boundary: the runner reads."), true, "prose is an answer");
});

test("hasAnswer: fenced content is never an answer, even when it looks like prose", () => {
  const fenced = "# Doc\n\n```text\nthis line sits inside a fence and is not an answer\n```\n";
  assert.equal(hasAnswer(fenced), false, "a fence is documentation shape, not an answer");
});

test("hasAnswer: a tilde fence closes only on its own fence, and content after it answers", () => {
  const text = "~~~\ninside\n~~~\n\nreal answer outside the fence\n";
  assert.equal(hasAnswer(text), true, "prose after a closed tilde fence answers");
});

test("readDeclines: a guide with no block answers an empty map", () => {
  const result = readDeclines("# Guide\n\nNo declines here.\n");
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.declines.size, 0, "no block is no decline, never a guess");
});

test("readDeclines: null guide text answers an empty map", () => {
  const result = readDeclines(null);
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.declines.size, 0, "an absent guide records no declines");
});

test("readDeclines: a well-formed recorded decline is read with its id and line", () => {
  const guide = `# Guide\n${declineBlock("architecture | 2026-12-27 | human")}`;
  const result = readDeclines(guide);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  const row = result.declines.get("architecture");
  assert.ok(row, "the declined class is recorded");
  assert.equal(row.id, "D1", "the first decline gets the ordinal id");
  assert.equal(typeof row.line, "number", "the row carries the line it sits on");
});

test("readDeclines: a header that is not the declared columns refuses malformed-declines", () => {
  const guide = `# Guide\n\n\`\`\`text\n${DECLINES_BLOCK}\nwrong | header\narchitecture | 2026-12-27 | human\n\`\`\`\n`;
  const result = readDeclines(guide);
  assert.equal(result.ok, false, "a malformed header refuses");
  if (!result.ok) assert.equal(result.reason, "malformed-declines");
});

test("readDeclines: a row that is not dated and owned refuses malformed-declines naming its line", () => {
  const guide = `# Guide\n${declineBlock("architecture | not-a-date | human")}`;
  const result = readDeclines(guide);
  assert.equal(result.ok, false, "a bad date refuses");
  if (!result.ok) {
    assert.equal(result.reason, "malformed-declines");
    assert.match(result.where, /AGENTS\.md:\d+$/u, "the refusal names the offending line");
  }
});

test("readDeclines: a row naming a class outside the closed set refuses unknown-class", () => {
  const guide = `# Guide\n${declineBlock("not-a-class | 2026-12-27 | human")}`;
  const result = readDeclines(guide);
  assert.equal(result.ok, false, "an unknown class refuses");
  if (!result.ok) assert.equal(result.reason, "unknown-class");
});

test("readDeclines: a class declined twice refuses duplicate-class instead of one winning", () => {
  const guide = `# Guide\n${declineBlock("architecture | 2026-12-27 | a", "architecture | 2026-12-28 | b")}`;
  const result = readDeclines(guide);
  assert.equal(result.ok, false, "two declines for one class refuse");
  if (!result.ok) assert.equal(result.reason, "duplicate-class");
});

test("census: a complete workspace answers complete with every class present", () => {
  const dir = workspace({
    "AGENTS.md": GUIDE_WITH_MAP,
    "docs/architecture/ARCHITECTURE.md": ARCHITECTURE,
  });
  const result = census(dir);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.verdict, "complete", "all four classes are present");
  assert.equal(result.block, BLOCK_ID, "the block id is the contract");
  assert.equal(result.summary.absent, 0, "no class is absent");
  assert.equal(stateOf(result, "architecture"), "present");
  assert.equal(stateOf(result, "documentation-map"), "present");
  assert.equal(stateOf(result, "not-a-class"), null, "an unknown class is null, never invented");
});

test("census: a missing architecture document answers a gap naming that class absent", () => {
  const dir = workspace({ "AGENTS.md": GUIDE_WITH_MAP });
  const result = census(dir);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.verdict, "gap");
  assert.equal(stateOf(result, "architecture"), "absent");
});

test("census: a recorded decline overrides the natural reading and makes the class non-blocking", () => {
  const dir = workspace({
    "AGENTS.md": `${GUIDE_WITH_MAP}${declineBlock("architecture | 2026-12-27 | human")}`,
  });
  const result = census(dir);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(stateOf(result, "architecture"), "declined");
  assert.equal(result.verdict, "complete", "a declined class never blocks the gate");
  assert.equal(result.summary.declined, 1);
});

test("census: a malformed decline block refuses before any class is read", () => {
  const dir = workspace({
    "AGENTS.md": `# Fixture\n\n## Project charter\n\n- **Decision records:** x\n- **API posture:** y\n\n\`\`\`text\n${DECLINES_BLOCK}\nwrong | header\n\`\`\`\n`,
  });
  const result = census(dir);
  assert.equal(result.ok, false, "a malformed decline block refuses the whole census");
  if (!result.ok) assert.equal(result.reason, "malformed-declines");
});

test("render: the block prints the block id, workspace, each class row and the summary", () => {
  const dir = workspace({
    "AGENTS.md": GUIDE_WITH_MAP,
    "docs/architecture/ARCHITECTURE.md": ARCHITECTURE,
  });
  const result = census(dir);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  const block = render(result);
  assert.match(block, new RegExp(`^${BLOCK_ID}$`, "mu"), "the block opens with its contract id");
  assert.match(block, /^Workspace: /mu, "the workspace line is printed");
  assert.match(block, /^- architecture · present · /mu, "each class row is printed");
  assert.match(block, /^Verdict: complete$/mu, "the verdict line closes the block");
});

test("renderRefusal: the refusal block prints the id, workspace, reason and where", () => {
  const block = renderRefusal({
    ok: false,
    workspace: "/tmp/ws",
    reason: "malformed-declines",
    where: "AGENTS.md:7",
  });
  assert.match(block, /^SUBSTRATE REFUSAL — substrate-coverage@1$/mu, "the refusal header names the contract");
  assert.match(block, /^Reason: malformed-declines$/mu);
  assert.match(block, /^Where: AGENTS\.md:7$/mu);
});

test("discoverWorkspace: walks up to the nearest guide and answers that directory", () => {
  const dir = workspace({
    "AGENTS.md": "# Guide\n",
    "docs/features/1-unit/SPEC.md": "# Spec\n",
  });
  const deep = path.join(dir, "docs", "features", "1-unit");
  assert.equal(discoverWorkspace(deep), dir, "the ancestor carrying the guide is the workspace");
});

test("discoverWorkspace: answers null when no ancestor carries a guide or .git", () => {
  const root = tempRoot("substrate-census-nowhere-");
  const deep = path.join(root, "a", "b", "c");
  fs.mkdirSync(deep, { recursive: true });
  // `/` and the temp tree above carry no guide; the walk must terminate null.
  assert.equal(discoverWorkspace(deep), null, "a tree with no scaffold marker is not a workspace");
});

test("run: a complete workspace returns exit 0 without touching the spawned CLI", () => {
  const dir = workspace({
    "AGENTS.md": GUIDE_WITH_MAP,
    "docs/architecture/ARCHITECTURE.md": ARCHITECTURE,
  });
  assert.equal(run(["check", "--workspace", dir]), 0, "a complete census exits 0 in-process");
});

test("run: a workspace with an absent class returns exit 1", () => {
  const dir = workspace({ "AGENTS.md": GUIDE_WITH_MAP });
  assert.equal(run(["check", "--workspace", dir]), 1, "a gap exits 1 in-process");
});

test("run: a malformed decline block returns the refusal exit code 2", () => {
  const dir = workspace({
    "AGENTS.md": `# Fixture\n\n\`\`\`text\n${DECLINES_BLOCK}\nwrong | header\n\`\`\`\n`,
  });
  assert.equal(run(["check", "--workspace", dir]), 2, "a refusal exits 2, never a silent pass");
});

test("run: usage errors exit 2 before reading any workspace", () => {
  assert.equal(run(["check"]), 2, "--workspace is required");
  assert.equal(run(["check", "--workspace", "/no/such/dir-1040"]), 2, "a missing workspace is a usage error");
  assert.equal(run(["check", "--workspace", "/tmp", "--bogus"]), 2, "an unknown option refuses");
  assert.equal(run(["nonsense"]), 2, "an unknown subcommand refuses");
  assert.equal(run([]), 2, "a missing subcommand refuses");
});

test("run: --guide names a different guide document for the census", () => {
  const dir = workspace({
    "CUSTOM.md": GUIDE_WITH_MAP,
    "docs/architecture/ARCHITECTURE.md": ARCHITECTURE,
  });
  assert.equal(run(["check", "--workspace", dir, "--guide", "CUSTOM.md"]), 0, "the named guide is read");
  assert.equal(run(["check", "--workspace", dir]), 1, "the default guide is absent, so the charter slots read absent — a gap");
});
