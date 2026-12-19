// test-obligation: protects=packages/agentic-workflow/src/guide-bytes/index.ts,AGENTS.md,template/AGENTS.md,docs/workflow/LOADING.md obligations=contract,failure-path,boundary

/**
 * guide-bytes.test.mjs — the always-loaded guide byte-ceiling guard (issue #807).
 *
 * The defect the suite exists for: a truncating host cuts the whole `AGENTS.md`
 * chain at 32,768 bytes, silently, so a guide over that ceiling loses its tail
 * (including, by design, the volatile machine region at the end). The suite pins
 * the guard's own contract first — ceiling, split marker, exit codes — and then
 * the live tree: the template guide stays under the ceiling whole-file, the repo
 * guide's transfer-relevant prefix ahead of its declared split marker stays
 * under it, and the fact recorded in `docs/workflow/LOADING.md` names the same
 * ceiling the code enforces.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  DEFAULT_CEILING_BYTES,
  GUIDE_BYTES_CONTRACT,
  HOST_BYTE_CEILINGS,
  SPLIT_MARKER,
  measureGuide,
  render,
  renderRefusal,
} from "../src/guide-bytes/index.ts";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const BIN = path.join(REPO, "packages", "agentic-workflow", "bin", "agentic-workflow.ts");

function workspace() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "guide-bytes-"));
  return { dir, dispose: () => fs.rmSync(dir, { recursive: true, force: true }) };
}

const write = (root: string, rel: string, body: string) => {
  const target = path.join(root, rel);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, body);
};

const run = (root: string, ...args: string[]) => spawnSync(process.execPath, [BIN, "guide-bytes", "--root", root, ...args], { encoding: "utf8" });

test("the ceiling and its provenance are declared once, with the measured 32,768 B cut", () => {
  assert.equal(GUIDE_BYTES_CONTRACT, "guide-bytes@1");
  assert.equal(DEFAULT_CEILING_BYTES, 32768);
  assert.ok(HOST_BYTE_CEILINGS.some((row) => row.host === "codex" && row.ceilingBytes === 32768 && row.measured === "2026-11-08"),
    "the measured Codex 0.167.0 cut is the declared ceiling");
  assert.equal(SPLIT_MARKER, "host-byte-split");
});

test("a guide under the ceiling is ok, and a guide over it exits 1 with the measured byte count", () => {
  const space = workspace();
  try {
    write(space.dir, "AGENTS.md", "# Guide\n\nshort\n");
    const ok = run(space.dir);
    assert.equal(ok.status, 0, ok.stderr);
    assert.match(ok.stdout, /guide-bytes@1/);
    assert.match(ok.stdout, /ok/);
    write(space.dir, "AGENTS.md", `# Guide\n\n${"x".repeat(DEFAULT_CEILING_BYTES)}\n`);
    const over = run(space.dir);
    assert.equal(over.status, 1, over.stderr);
    assert.match(over.stdout, /over/);
    const overReport = measureGuide(space.dir, "AGENTS.md");
    assert.ok(overReport.rows[0].bytes > DEFAULT_CEILING_BYTES, "the over row names the measured bytes");
    const before = fs.readFileSync(path.join(space.dir, "AGENTS.md"), "utf8");
    run(space.dir);
    assert.equal(fs.readFileSync(path.join(space.dir, "AGENTS.md"), "utf8"), before, "the check writes nothing");
  } finally {
    space.dispose();
  }
});

test("a prose mention of the token is not a split marker, and an unterminated comment is prose too", () => {
  const space = workspace();
  try {
    // A guide whose prose mentions the token once: the whole file is the measured
    // guide (whole-file scope), never a phantom split prefix.
    const prose = `# Guide\n\nWe keep a \`host-byte-split\` marker in this guide.\n\n${"x".repeat(200)}\n`;
    write(space.dir, "AGENTS.md", prose.repeat(180));
    const proseResult = run(space.dir);
    assert.equal(proseResult.status, 1, proseResult.stdout);
    const proseReport = measureGuide(space.dir, "AGENTS.md");
    assert.equal(proseReport.rows[0].scope, "whole-file", "a prose mention is not a declared split point");
    assert.equal(proseReport.rows[0].status, "over");

    // The real comment form still measures: prefix ahead of the comment.
    const commentForm = `# Guide\n\n${"a".repeat(1000)}\n<!-- host-byte-split: tail -->\n${"b".repeat(3000)}\n`;
    write(space.dir, "AGENTS.md", commentForm);
    const commentResult = run(space.dir);
    assert.equal(commentResult.status, 0, commentResult.stdout);
    assert.match(commentResult.stdout, /split-prefix/);

    // An unterminated comment opener is prose (no close, no marker).
    write(space.dir, "AGENTS.md", `# Guide\n\nsplit marker: <!-- host-byte-split but never closed\n\n${"x".repeat(200)}\n`.repeat(180));
    const unterminated = run(space.dir);
    assert.equal(unterminated.status, 1, unterminated.stdout);
    assert.equal(measureGuide(space.dir, "AGENTS.md").rows[0].scope, "whole-file");
  } finally {
    space.dispose();
  }
});

test("a declared split marker measures the transfer prefix, never the whole tail", () => {
  const space = workspace();
  try {
    const prefix = `# Guide\n\n${"a".repeat(DEFAULT_CEILING_BYTES - 120)}\n`;
    const tail = `\n<!-- host-byte-split: read the rest on demand -->\n${"b".repeat(DEFAULT_CEILING_BYTES * 2)}\n`;
    write(space.dir, "AGENTS.md", `${prefix}${tail}`);
    const result = run(space.dir);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /split-prefix/);
    const report = measureGuide(space.dir, "AGENTS.md");
    assert.ok(report.rows[0].totalBytes > DEFAULT_CEILING_BYTES, "the total bytes are still reported");
  } finally {
    space.dispose();
  }
});

test("a split prefix over the ceiling is over even when measured alone", () => {
  const space = workspace();
  try {
    write(space.dir, "AGENTS.md", `# Guide\n\n${"a".repeat(DEFAULT_CEILING_BYTES)}\n<!-- host-byte-split: tail -->\ntail\n`);
    const result = run(space.dir);
    assert.equal(result.status, 1, result.stderr);
    const report = measureGuide(space.dir, "AGENTS.md");
    assert.equal(report.rows[0].scope, "split-prefix");
    assert.equal(report.rows[0].status, "over");
    assert.ok(report.rows[0].bytes > DEFAULT_CEILING_BYTES);
  } finally {
    space.dispose();
  }
});

test("a missing guide refuses with exit 2 and names the reason before reporting nothing else", () => {
  const space = workspace();
  try {
    const result = run(space.dir, "--guide", "AGENTS.md");
    assert.equal(result.status, 2, result.stderr);
    assert.match(result.stdout, /GUIDE-BYTES REFUSAL — GUIDE_MISSING/);
    assert.equal(run(space.dir, "--bogus").status, 2, "an unknown option is a usage error");
    const renderText = renderRefusal({ reason: "GUIDE_MISSING", where: "AGENTS.md" });
    assert.match(renderText, /GUIDE-BYTES REFUSAL — GUIDE_MISSING/);
  } finally {
    space.dispose();
  }
});

test("multiple --guide paths report one row each and --json is deterministic", () => {
  const space = workspace();
  try {
    write(space.dir, "template/AGENTS.md", "# Template\n\nshort\n");
    write(space.dir, "AGENTS.md", `# Guide\n\n${"x".repeat(DEFAULT_CEILING_BYTES - 30)}\n<!-- host-byte-split -->\ntail\n`);
    const args = ["--guide", "template/AGENTS.md", "--guide", "AGENTS.md", "--json"];
    const first = run(space.dir, ...args);
    const second = run(space.dir, ...args);
    assert.equal(first.status, 0, first.stderr);
    assert.equal(first.stdout, second.stdout, "the same bytes answer the same receipt");
    const report = JSON.parse(first.stdout);
    assert.equal(report.contract, GUIDE_BYTES_CONTRACT);
    assert.equal(report.rows.length, 2);
    assert.equal(report.rows[0].guide, "template/AGENTS.md");
    assert.equal(report.rows[0].scope, "whole-file");
    assert.equal(report.rows[1].scope, "split-prefix");
    assert.match(render(report), /verdict: ok|Verdict: ok/);
  } finally {
    space.dispose();
  }
});

test("the live tree passes: template whole-file and the repo guide split prefix stay under the ceiling", () => {
  const result = spawnSync(process.execPath, [
    BIN,
    "guide-bytes",
    "--root",
    REPO,
    "--guide",
    "template/AGENTS.md",
    "--guide",
    "AGENTS.md",
    "--json",
  ], { encoding: "utf8" });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  const report = JSON.parse(result.stdout);
  const template = report.rows.find((row: { guide: string }) => row.guide === "template/AGENTS.md");
  const repo = report.rows.find((row: { guide: string }) => row.guide === "AGENTS.md");
  assert.ok(template && template.status === "ok" && template.scope === "whole-file",
    "the template guide is measured whole-file and stays under the ceiling");
  assert.ok(template.bytes <= DEFAULT_CEILING_BYTES);
  assert.ok(repo && repo.status === "ok" && repo.scope === "split-prefix",
    "the repo guide declares a split point and its transfer prefix stays under the ceiling");
  assert.ok(repo.bytes <= DEFAULT_CEILING_BYTES && repo.totalBytes > DEFAULT_CEILING_BYTES,
    "the repo guide's tail still sits below the declared split marker");
});

test("docs/workflow/LOADING.md records the fact the code enforces, with provenance", () => {
  const loading = fs.readFileSync(path.join(REPO, "docs/workflow/LOADING.md"), "utf8");
  assert.match(loading, /host-byte-ceilings@1/);
  assert.match(loading, /32768|32,768/);
  assert.match(loading, /codex/i);
  assert.match(loading, /0\.167\.0/);
  assert.match(loading, /2026-11-08/);
  assert.match(loading, /devexpert\.io/i);
  const block = /```text\nhost-byte-ceilings@1\n([\s\S]*?)```/u.exec(loading);
  assert.ok(block, "the fact is a versioned block in the window-facts owner");
  assert.match(block[1], /codex \| 0\.167\.0 \| 2026-11-08 \| 32768/u);
});

test("the template guide is a map pointing at the referenced template docs with when-to-read lines", () => {
  const guide = fs.readFileSync(path.join(REPO, "template/AGENTS.md"), "utf8");
  assert.match(guide, /\[`?docs\/workflow\/WORKFLOW_CONVENTIONS\.md`?\]\(docs\/workflow\/WORKFLOW_CONVENTIONS\.md\)/);
  assert.match(guide, /\[`?docs\/workflow\/LOADING\.md`?\]\(docs\/workflow\/LOADING\.md\)/);
  for (const rel of ["template/docs/workflow/WORKFLOW_CONVENTIONS.md", "template/docs/workflow/LOADING.md"]) {
    assert.ok(fs.existsSync(path.join(REPO, rel)), `${rel} exists`);
  }
  const conventions = fs.readFileSync(path.join(REPO, "template/docs/workflow/WORKFLOW_CONVENTIONS.md"), "utf8");
  assert.match(conventions, /^# Workflow conventions/m);
  assert.match(conventions, /Discovery \(always first\)/);
  const loading = fs.readFileSync(path.join(REPO, "template/docs/workflow/LOADING.md"), "utf8");
  assert.match(loading, /host-byte-ceilings@1/);
  assert.match(loading, /32768/);
});
