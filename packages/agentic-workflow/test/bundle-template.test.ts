// test-obligation: protects=packages/agentic-workflow/scripts/bundle-template.mjs,packages/agentic-workflow/package.json,packages/agentic-workflow/src/single-repo-leaks/index.ts obligations=contract,distribution-contract,failure-path

// The crate's packed `template/` scaffold (issue #996, option A): the shipped
// single-repo-leaks census refuses when the product root carries no `template/`,
// and a package `files[]` entry can only name files inside the package
// directory. The scaffold therefore stages from the canonical repository
// `template/` tree at pack time — the pi package's `bundle-skills.mjs` pattern —
// gitignored and removed again by `postpack`, one tree in git.

import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { bundleTemplate, cleanTemplate, listTemplateFiles } from "../scripts/bundle-template.mjs";
import { census } from "../src/single-repo-leaks/index.ts";

const PKG_DIR = resolve(fileURLToPath(new URL(".", import.meta.url)), "..");
const REPO_TEMPLATE = join(PKG_DIR, "..", "..", "template");

/** A throwaway directory removed at the end of the case. */
function scratch(t: TestContext, prefix = "aw-template-"): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("bundleTemplate stages the scaffold with its hidden files, wipes stale copies and cleans safely", (t) => {
  const root = scratch(t);
  const sourceDir = join(root, "source");
  const targetDir = join(root, "target");
  mkdirSync(join(sourceDir, "docs"), { recursive: true });
  mkdirSync(join(sourceDir, ".agentic-workflow", "journal"), { recursive: true });
  mkdirSync(join(sourceDir, ".git"), { recursive: true });
  mkdirSync(join(sourceDir, "node_modules"), { recursive: true });
  writeFileSync(join(sourceDir, "AGENTS.md"), "# Guide\n");
  writeFileSync(join(sourceDir, "docs", "ROADMAP.md"), "# Roadmap\n");
  writeFileSync(join(sourceDir, ".agentic-workflow", "journal.md"), "rules\n");
  writeFileSync(join(sourceDir, ".agentic-workflow", "journal", ".gitkeep"), "");
  writeFileSync(join(sourceDir, ".git", "HEAD"), "ref: refs/heads/main\n");
  writeFileSync(join(sourceDir, "node_modules", "noise.js"), "noise\n");

  const staged = bundleTemplate({ sourceDir, targetDir });
  assert.ok(staged.files >= 4, "the scaffold files are staged");
  assert.equal(existsSync(join(targetDir, "AGENTS.md")), true);
  assert.equal(existsSync(join(targetDir, ".agentic-workflow", "journal.md")), true, "hidden scaffold files ship");
  assert.equal(existsSync(join(targetDir, ".agentic-workflow", "journal", ".gitkeep")), true, "nested hidden files ship");
  assert.equal(existsSync(join(targetDir, ".git")), false, "VCS state is excluded");
  assert.equal(existsSync(join(targetDir, "node_modules")), false, "node_modules is excluded");

  // A hand edit in the copy is wiped by the next rebuild, never merged into.
  writeFileSync(join(targetDir, "AGENTS.md"), "hand-edited\n");
  writeFileSync(join(targetDir, "ORPHAN.md"), "never in the source\n");
  bundleTemplate({ sourceDir, targetDir });
  assert.equal(readFileSync(join(targetDir, "AGENTS.md"), "utf8"), "# Guide\n");
  assert.equal(existsSync(join(targetDir, "ORPHAN.md")), false);

  cleanTemplate({ targetDir });
  assert.equal(existsSync(targetDir), false);
  cleanTemplate({ targetDir });
  assert.equal(existsSync(targetDir), false, "cleaning an absent copy is safe — postpack runs on every pack");
  assert.equal(existsSync(join(sourceDir, "AGENTS.md")), true, "the canonical tree is untouched");
});

test("the crate manifest ships the staged template and keeps it out of git", () => {
  const manifest = JSON.parse(readFileSync(join(PKG_DIR, "package.json"), "utf8"));
  assert.ok(manifest.files.includes("template"), "files[] names the staged template");
  assert.match(manifest.scripts["bundle:template"] ?? "", /bundle-template\.mjs/, "the staging script is a package script");
  assert.match(manifest.scripts.prepack ?? "", /bundle:template/, "prepack stages the scaffold");
  assert.match(manifest.scripts.postpack ?? "", /clean:template/, "postpack removes the staged copy");
  assert.match(readFileSync(join(PKG_DIR, ".gitignore"), "utf8"), /^template\/$/mu, "the staged template is gitignored");
  const npmignore = readFileSync(join(PKG_DIR, ".npmignore"), "utf8");
  assert.doesNotMatch(npmignore, /^template\/$/mu, ".npmignore does not re-exclude the shipped template");
  const workflow = readFileSync(join(PKG_DIR, "..", "..", ".github", "workflows", "publish.yml"), "utf8");
  assert.match(workflow, /bun run --cwd packages\/agentic-workflow bundle:template/, "the canary cut re-stages the crate template before publishing");
});

test("the shipped census answers on a consumer-shaped product root that carries the staged template", (t) => {
  const productRoot = scratch(t, "aw-consumer-product-");
  bundleTemplate({ sourceDir: REPO_TEMPLATE, targetDir: join(productRoot, "template") });
  const result = census({
    registry: { help: { family: "tooling", resolution: "project", probe: "" } },
    productRoot,
    bin: join(PKG_DIR, "bin", "agentic-workflow.ts"),
    run: () => ({ status: 0, stdout: "", stderr: "" }),
  });
  assert.notEqual(result.verdict, "REFUSED", "a consumer root carrying the packed template is never refused");
  assert.deepEqual(result.findings.map((finding) => finding.code), [], "the census answers cleanly");
  assert.equal(result.verdict, "PASS");
  assert.ok(listTemplateFiles(REPO_TEMPLATE).length >= 50, "the canonical scaffold is the staged source");
});
