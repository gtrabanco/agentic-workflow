// test-obligation: protects=packages/agentic-workflow/src/doc obligations=convention,contract

/**
 * Transversal discipline suites for the doc retrieval toolchain (unit 65,
 * P9 — AC4, AC24, AC25, AC26). These ride the root gate
 * (`node --test scripts/*.test.mjs`) and fail closed:
 *
 *  - AC25  single entry point: store paths are referenced only from the
 *          entry point + its config + .gitignore + docs — never from a
 *          skill, hook, or doc tool.
 *  - AC26  never authority: the entry point appears only inside the
 *          allowlisted discovery steps (triage-issue, review-change) and
 *          its own surfaces; no gate/receipt producer invokes it.
 *  - AC4   no build step: the toolchain's code never generates or rewrites
 *          skills/**\/SKILL.md.
 *  - AC24  ships to target projects: in a throwaway git repo shaped like a
 *          target project (hook installed, config present), the entry point
 *          syncs, answers, and keeps `git status` clean (AC7's full form).
 */

import { describe, it, before, after } from "node:test";
import { strictEqual, ok } from "node:assert";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, existsSync, cpSync, chmodSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const BIN = join(REPO_ROOT, "packages", "agentic-workflow", "bin", "agentic-workflow.ts");

function repoFiles(): string[] {
  const out = execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "ls-files", "-co", "--exclude-standard"], {
    cwd: REPO_ROOT,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  return out.split("\n").map((s) => s.trim()).filter((s) => s !== "");
}

/** Grep a single path for an ERE pattern; "" on no match (grep exits 1). */
function grepOut(args: string[]): string {
  try {
    return execFileSync("grep", args, { encoding: "utf8" });
  } catch (e) {
    if ((e as { status?: number }).status === 1) return ""; // no match
    throw e;
  }
}

/** Grep a file set for the pattern in one process; returns matching paths.
 *  One spawn for the whole set (cwd REPO_ROOT, repo-relative paths): a
 *  per-file spawn put these cases on the edge of bun's per-test timeout
 *  whenever an untracked file joined the set, without changing what is
 *  asserted. */
function filesMatching(files: string[], pattern: string): string[] {
  if (files.length === 0) return [];
  let out;
  try {
    out = execFileSync("grep", ["-lE", pattern, "--", ...files], {
      cwd: REPO_ROOT,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    });
  } catch (e) {
    if ((e as { status?: number }).status === 1) return []; // no match
    throw e;
  }
  return out.split("\n").map((s) => s.trim()).filter((s) => s !== "");
}

// ── AC25 — single entry point, mechanically enforced ────────────────────

describe("AC25: store paths are referenced only from the entry point's surfaces", () => {
  // The STORE (index.db) is the guarded surface; the committed config path
  // (.agentic-workflow/index.json) is public documentation and may appear
  // anywhere (init-workspace's consent text names it by design).
  const PATTERN = "index\\.db";
  const ALLOWED = [
    /^packages\/agentic-workflow\/(bin|src|test)\//, // the entry point and its engine + tests
    /^docs\//, // documentation (this unit's SPEC included)
    /^\.gitignore$/, // the ignore rule
    /^\.agentic-workflow\/index\.json$/, // the committed config
    /^scripts\/doc-discipline\.test\.mjs$/, // this suite (self-reference)
    /^CHANGELOG\.md$/, // release notes
    /^packages\/(agentic-workflow-schema|pi-agentic-workflow)\/README\.md$/, // package docs
    // Issue #443: the native /aw-index command's suite renders a realistic sync
    // envelope, whose store path is the literal index.db. The command never
    // opens the store — it prints the path the runner reports — and no other
    // pi-package file is exempt, so the single-entry-point guard keeps biting.
    /^packages\/pi-agentic-workflow\/test\/aw-index-command\.test\.mjs$/, //
    /^template\/docs\//, // target-project scaffold docs
    // Owner decision 2026-11-14 (unit 546's external verify; this folder's
    // decisions.md D11): the journal is an immutable prose carrier — a fragment
    // *narrates* removing index.db literals (the fix-489 entry quotes that very
    // repair) and may never be edited (log-immutability, #468 — the aggregator
    // is its only writer), so the code this assertion judges cannot be repaired.
    // The rule governs executable surfaces — its own case name (skill, hook,
    // schema, script) — and `docs/` is already exempt on the same reasoning:
    // prose that mentions the store does not open it. Precedent: issue #443's
    // single-file exemption with a recorded rationale.
    /^\.agentic-workflow\/journal\//, // the journal fragment carrier
  ];

  it("no skill, hook, schema, or script outside the allowlist opens the store", () => {
    const offenders = filesMatching(repoFiles(), PATTERN).filter(
      (rel) => !ALLOWED.some((re) => re.test(rel)),
    );
    strictEqual(offenders.length, 0, `store-path references outside the entry point: ${offenders.join(", ")}`);
  });

  it("no tracked file matches the store/manifest path pattern (F4 fold)" , () => {
    const tracked = repoFiles();
    const offenders = tracked.filter((rel) =>
      /\.agentic-workflow\/index\/(index\.db|manifest\.json)$/.test(rel),
    );
    strictEqual(offenders.length, 0, `tracked store/manifest paths: ${offenders.join(", ")}`);
  });

  it("skills/** never reference the store at all (the strongest form)", () => {
    const hits = filesMatching(
      repoFiles().filter((f) => f.startsWith("skills/")),
      PATTERN,
    );
    strictEqual(hits.length, 0, `skills referencing the store: ${hits.join(", ")}`);
  });

  it("the shipped hook invokes the entry point, never the store path", () => {
    const hook = join(REPO_ROOT, "template", ".agentic-workflow", "hooks", "index-sync.sh");
    ok(grepOut(["-cE", "agentic-workflow", hook]).trim() !== "");
    strictEqual(grepOut(["-cE", "index\\.db", hook]).trim(), "");
  });

  it("no tracked file matches the store/manifest path pattern (F4 fold — never committed)", () => {
    const tracked = repoFiles();
    const offenders = tracked.filter((rel) =>
      /\.agentic-workflow\/(index\/(index\.db|manifest\.json)|custom\/[^/]+\.db)$/.test(rel),
    );
    strictEqual(offenders.length, 0, `tracked store/manifest paths: ${offenders.join(", ")}`);
  });

  it("no tracked file matches the CONFIGURED store path either (F48 — the guard follows config, not the literal default)", () => {
    let storePath = ".agentic-workflow/index/index.db";
    try {
      const cfg = JSON.parse(readFileSync(join(REPO_ROOT, ".agentic-workflow", "index.json"), "utf8"));
      if (typeof cfg.store?.path === "string" && cfg.store.path !== "") storePath = cfg.store.path;
    } catch {
      // default stands when the config is absent/unreadable
    }
    const escaped = storePath.split("").map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("");
    const offenders = repoFiles().filter((rel) => new RegExp(`${escaped}$`).test(rel));
    strictEqual(offenders.length, 0, `tracked files matching the configured store path ${storePath}: ${offenders.join(", ")}`);
  });

  it("the nested ignore rules whitelist the committed config and ignore every store path (F38)", () => {
    // Plain form (no -v): exit 0 = ignored, 1 = not ignored. The -v form exits 0
    // even when the last matching pattern is a negation, so it cannot answer.
    const probe = (path: string): number | null =>
      spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "check-ignore", "--no-index", path], { cwd: REPO_ROOT, encoding: "utf8" }).status;
    // The committed config is public by design (D4): never gitignored.
    strictEqual(probe(".agentic-workflow/index.json"), 1, "index.json is gitignored — the whitelist is broken");
    // The tracked rule file itself: never gitignored either.
    strictEqual(probe(".agentic-workflow/.gitignore"), 1, ".agentic-workflow/.gitignore is gitignored by the root rules");
    // Store + manifest paths under the ignored dir: always ignored (D12's constraint).
    for (const p of [".agentic-workflow/index/index.db", ".agentic-workflow/custom/custom.db", ".agentic-workflow/index/manifest.json"]) {
      strictEqual(probe(p), 0, `${p} is not gitignored`);
    }
  });
});

// ── AC26 — never authority, mechanically enforced ───────────────────────

describe("AC26: the entry point appears only in the allowlisted discovery steps", () => {
  const PATTERN = "agentic-workflow doc|doc --query|doc --sync";
  const ALLOWED_SKILLS = [
    "skills/triage-issue/SKILL.md", // allowlisted discovery step
    "skills/review-change/SKILL.md", // allowlisted discovery step
    "skills/init-workspace/SKILL.md", // consent/install surface (AC22)
  ];

  it("no gate, receipt, or Decision producer invokes the entry point", () => {
    const forbidden = [
      "skills/execute-phase/SKILL.md",
      "skills/pre-execution-review/SKILL.md",
      "skills/phase-contract/SKILL.md",
      "skills/verification-contract/SKILL.md",
      "skills/orchestration-envelope/SKILL.md",
      "skills/audit-pr/SKILL.md",
      "skills/workflow-status/SKILL.md",
    ];
    const hits = filesMatching(forbidden, PATTERN);
    strictEqual(hits.length, 0, `gate/receipt producers invoking the entry point: ${hits.join(", ")}`);
  });

  it("inside skills/, only the allowlisted discovery steps mention it", () => {
    const skillFiles = repoFiles().filter((f) => /^skills\/.*SKILL\.md$/.test(f));
    const hits = filesMatching(skillFiles, PATTERN).filter((rel) => !ALLOWED_SKILLS.includes(rel));
    strictEqual(hits.length, 0, `non-allowlisted skills invoking the entry point: ${hits.join(", ")}`);
  });

  it("the crate's own modules never make a decision from the index (retrieval only)", () => {
    // No module under src/doc may import a gate/receipt/decision surface.
    const srcDir = join(REPO_ROOT, "packages", "agentic-workflow", "src", "doc");
    const hits = grepOut(["-rlE", "receipt|EDIT REFUSAL|verdict", srcDir]);
    strictEqual(hits.trim(), "");
  });
});

// ── AC4 — no build step ─────────────────────────────────────────────────

describe("AC4: the toolchain never generates or rewrites skills/**/SKILL.md", () => {
  it("no doc-toolchain source or bin references SKILL.md at all", () => {
    const dirs = [
      join(REPO_ROOT, "packages", "agentic-workflow", "src", "doc"),
      join(REPO_ROOT, "packages", "agentic-workflow", "bin"),
    ];
    for (const dir of dirs) {
      const hits = grepOut(["-rlE", "SKILL\\.md", dir]);
      strictEqual(hits.trim(), "", `toolchain code referencing SKILL.md under ${dir}`);
    }
  });

  it("the doc entry point writes only under the gitignored index dir", () => {
    const srcDir = join(REPO_ROOT, "packages", "agentic-workflow", "src", "doc");
    // every write target in the toolchain is the store or the manifest
    // export; assert no .md path is written anywhere
    const hits = grepOut(["-rnE", "writeFileSync", srcDir]);
    ok(!/\.md/.test(hits), `a .md write target found in the toolchain:\n${hits}`);
  });
});

// ── AC22 — the consent gate, mechanically pinned (F41, closes F32) ──────

describe("AC22: the consent gate is declared and mechanically pinned", () => {
  it("the hook-test-style consent test passes (ask-first contract + no self-installing hook)", () => {
    const r = spawnSync(
      "bash",
      [join(REPO_ROOT, "template", ".agentic-workflow", "hooks", "tests", "test-index-consent.sh")],
      { encoding: "utf8" },
    );
    strictEqual(r.status, 0, `stdout: ${r.stdout}\nstderr: ${r.stderr}`);
  });
});

// ── AC24 — ships to target projects (temp-dir run) ──────────────────────

describe("AC24: the entry point runs in a target-project-shaped temp dir", () => {
  let proj: string = "";

  before(() => {
    proj = mkdtempSync(join(tmpdir(), "doc-target-"));
    const git = (args: string[]): string => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", ...args], { cwd: proj, encoding: "utf8" });
    git(["init", "-q"]);
    // the target-project scaffold, as init-workspace's consented install lays it out
    mkdirSync(join(proj, "template"), { recursive: true });
    writeFileSync(
      join(proj, "guide.md"),
      "# Project guide\n\n## Findings policy\n\nthe wombatverdict policy for duplicate findings\n",
    );
    mkdirSync(join(proj, ".agentic-workflow"), { recursive: true });
    writeFileSync(
      join(proj, ".agentic-workflow", "index.json"),
      JSON.stringify({ version: 1, store: { path: ".agentic-workflow/index/index.db" }, provider: null }) + "\n",
    );
    // the ignore rule P1 books as AC7's precondition; init-workspace's
    // consented install lays it down with the scaffold
    writeFileSync(join(proj, ".gitignore"), ".agentic-workflow/index/\n");
    mkdirSync(join(proj, ".git", "hooks"), { recursive: true });
    cpSync(
      join(REPO_ROOT, "template", ".agentic-workflow", "hooks", "index-sync.sh"),
      join(proj, ".git", "hooks", "post-merge"),
    );
    // the entry point resolves on PATH, exactly as the pi-package install exposes it
    mkdirSync(join(proj, "bin"), { recursive: true });
    writeFileSync(
      join(proj, "bin", "agentic-workflow"),
      `#!/usr/bin/env bash\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(BIN)} "$@"\n`,
    );
    chmodSync(join(proj, "bin", "agentic-workflow"), 0o755);
    git(["add", "-A"]);
    git(["commit", "-qm", "fixture"]);
  });

  after(() => {
    if (proj && existsSync(proj)) rmSync(proj, { recursive: true, force: true });
  });

  it("the installed hook syncs the store; git status stays clean (AC7 + AC23)", () => {
    const r = spawnSync("bash", [join(proj, ".git", "hooks", "post-merge"), "post-merge"], {
      cwd: proj,
      encoding: "utf8",
      env: { ...process.env, PATH: `${join(proj, "bin")}:${process.env.PATH}` },
    });
    strictEqual(r.status, 0, `stderr: ${r.stderr}`);
    ok(existsSync(join(proj, ".agentic-workflow", "index", "index.db")), "hook did not create the store");
    const status = execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "status", "--porcelain"], { cwd: proj, encoding: "utf8" });
    strictEqual(status.trim(), "", "sync dirtied the working tree (the store must stay gitignored)");
  });

  it("a query answers from the synced store in the target project (AC8)", () => {
    const r = spawnSync(process.execPath, [BIN, "doc", "--query", "wombatverdict", "--json-only"], {
      cwd: proj,
      encoding: "utf8",
    });
    strictEqual(r.status, 0, `stderr: ${r.stderr}`);
    const env = JSON.parse(r.stdout);
    ok(env.results.some((row: { path: string }) => row.path === "guide.md"), JSON.stringify(env.results));
  });

  it("a configured nested store.path syncs and keeps git status clean (F37 — AC7's configured form)", async () => {
    // D12: a configured store.path is constrained to .agentic-workflow/; this
    // target-project-shaped run proves the AC7 porcelain half — a configured
    // nested store syncs and dirties nothing.
    const cfgDir = mkdtempSync(join(tmpdir(), "doc-target-cfg-"));
    const git = (args: string[]): string => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", ...args], { cwd: cfgDir, encoding: "utf8" });
    try {
      git(["init", "-q"]);
      writeFileSync(join(cfgDir, "note.md"), "# Note\n\nconfigured store path content wombatcfg\n");
      mkdirSync(join(cfgDir, ".agentic-workflow"), { recursive: true });
      writeFileSync(
        join(cfgDir, ".agentic-workflow", "index.json"),
        JSON.stringify({ version: 1, store: { path: ".agentic-workflow/custom/custom.db" }, provider: null }) + "\n",
      );
      writeFileSync(join(cfgDir, ".gitignore"), ".agentic-workflow/\n");
      git(["add", "-A"]);
      git(["commit", "-qm", "fixture"]);
      const r = spawnSync(process.execPath, [BIN, "doc", "--sync", "--json-only"], {
        cwd: cfgDir,
        encoding: "utf8",
      });
      strictEqual(r.status, 0, `stderr: ${r.stderr}`);
      ok(existsSync(join(cfgDir, ".agentic-workflow", "custom", "custom.db")), "configured store created");
      const status = execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "status", "--porcelain"], { cwd: cfgDir, encoding: "utf8" });
      strictEqual(status.trim(), "", "a configured store dirtied the working tree");
    } finally {
      rmSync(cfgDir, { recursive: true, force: true });
    }
  });
});

/**
 * Issue #359 S2/S5 — two top-tier prose gates from
 * `docs/workflow/GATE_INVENTORY.md` move into this suite.
 *
 * Both rules were stated only in prose and enforced only by accident (a
 * `.gitignore` entry, a guide sentence): a compaction or a `git add -f` left
 * nothing behind to fail. Each case asserts the rule over the real tree, and a
 * second case proves the assertion bites on a fixture, so neither is vacuous.
 */

/** The ceremony module owns the rule; this suite runs it, never copies it. */
const { checkDocsLanguage } = await import("../src/runner/ceremony/docs.ts");

/**
 * Paths the working-copy activation surface may never occupy in the index.
 * `.claude-plugin/` is a different surface (the published plugin manifest) and is
 * deliberately out of scope: the rule protects the *local opt-in mount*.
 */
function committedActivationMounts(files: string[]): string[] {
  return files.filter((file) => file === ".claude/skills" || file.startsWith(".claude/skills/")
    || file === ".claude/pre-execution-gates" || file.startsWith(".claude/pre-execution-gates/"));
}

/** The scan the live assertion runs, over any git work tree's index. */
function committedActivationMountsIn(cwd: string): string[] {
  const tracked = execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "ls-files"], { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
    .split("\n").map((entry) => entry.trim()).filter(Boolean);
  return committedActivationMounts(tracked);
}

describe("#359 the documentation-language gate runs over the head", () => {
  it("no committed .es.md sibling survives the head", () => {
    const body = checkDocsLanguage(REPO_ROOT);
    strictEqual(body.valid, true, `committed .es.md files: ${JSON.stringify(body["es-files"])}`);
  });

  it("the same check blocks a tree that carries one", () => {
    const dir = mkdtempSync(join(tmpdir(), "docs-language-"));
    try {
      mkdirSync(join(dir, "docs"), { recursive: true });
      writeFileSync(join(dir, "docs", "translated.es.md"), "x\n");
      const body = checkDocsLanguage(dir);
      strictEqual(body.valid, false, "the check passed over a translated sibling");
      ok((body["es-files"] as string[]).includes("docs/translated.es.md"), JSON.stringify(body["es-files"]));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("#359 the activation mount is a local mount, never a committed surface", () => {
  it("the working-copy activation mount is never committed", () => {
    const mounts = committedActivationMountsIn(REPO_ROOT);
    strictEqual(mounts.length, 0, `committed activation surface: ${mounts.join(", ")}`);
  });

  it("a force-added mount is refused by the same scan", () => {
    const seeded = [".claude/skills/execute-phase/SKILL.md", ".claude-plugin/plugin.json", "skills/unit-lane/SKILL.md"];
    strictEqual(committedActivationMounts(seeded).length, 1, "the plugin manifest or a real skill was miscounted");
    strictEqual(committedActivationMounts(seeded)[0], ".claude/skills/execute-phase/SKILL.md");
  });

  it("the scan bites on a real index that carries one", () => {
    const dir = mkdtempSync(join(tmpdir(), "activation-mount-"));
    const run = (args: string[]) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", ...args], { cwd: dir, encoding: "utf8" });
    try {
      mkdirSync(join(dir, ".claude", "skills", "execute-phase"), { recursive: true });
      writeFileSync(join(dir, ".claude", "skills", "execute-phase", "SKILL.md"), "x\n");
      strictEqual(run(["init", "-q"]).status, 0, `git init: ${run(["init"]).stderr}`);
      // The accident this gate exists for: the mount is gitignored, so only a
      // force-add can land it in the index — and the scan must see exactly that.
      writeFileSync(join(dir, ".gitignore"), ".claude/\n");
      ok(run(["add", ".claude/skills"]).status !== 0, "the ignored mount must need a force-add");
      strictEqual(committedActivationMountsIn(dir).length, 0, "the ignored mount is not in the index yet");
      strictEqual(run(["add", "-f", ".claude/skills"]).status, 0);
      const mounts = committedActivationMountsIn(dir);
      strictEqual(mounts.length, 1, `index entries: ${mounts.join(", ")}`);
      strictEqual(mounts[0], ".claude/skills/execute-phase/SKILL.md");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
