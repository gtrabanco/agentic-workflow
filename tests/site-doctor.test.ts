#!/usr/bin/env node
// test-obligation: protects=scripts/site-doctor.mjs obligations=contract,failure-path,convention

/**
 * site-doctor.test.ts — the sibling suite of `scripts/site-doctor.mjs` (unit
 * 802, S7/S14, AC7/AC9/AC12/AC13).
 *
 * The gate checks the documentation website (`apps/site`) carries its own
 * contract instead of trusting the rendered HTML to look right:
 *
 *   site-links      every internal link a built page emits resolves inside the
 *                   assembled `dist/` (a broken href is a 404, and a version
 *                   tree's link that escapes its prefix is the regression the
 *                   rehype pass exists to prevent);
 *   site-coverage   the site's doc map and build inputs are complete: every
 *                   shipped page has a sidebar owner entry, every guide page
 *                   ships its declared diagram, every derived reference page
 *                   is emitted (never committed), and a hand-edited catalog
 *                   restatement fails the check by name;
 *   site-freshness  the gitignored derived pages are absent from the tracked
 *                   tree and present as build inputs, and each version tree
 *                   carries its own llms.txt — a committed copy would be the
 *                   stale restatement AC9 refuses.
 *
 * Plus the permanent narrative-prose containment (S14, AC13): new narrative
 * install/walkthrough prose outside `apps/site/` is refused, with the
 * sanctioned citation pointers (`[Install](…)`, `npx skills add …` from the
 * README identity/install section) as the declared exception.
 *
 * Every case here runs `site-doctor` over a throwaway fixture tree (removed in
 * a `finally`) or calls the pure scanners directly — the shipped tree is
 * checked by the local-gate step, never by this suite.
 *
 * Usage
 *   bun test tests/site-doctor.test.ts
 *   node --test tests/site-doctor.test.ts
 */

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const SCRIPT = path.join(ROOT, "scripts", "site-doctor.mjs");

/** The gate's CLI over a fixture tree: the exit code and the fixed block. */
function runGate(args: string[]): { status: number | null; stdout: string; stderr: string } {
  return spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" }) as unknown as { status: number | null; stdout: string; stderr: string };
}

/** A throwaway checkout-shaped tree with the given relative files. */
function withTree(files: Record<string, string>, run: (root: string) => unknown): unknown {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "site-doctor-"));
  try {
    for (const [rel, content] of Object.entries(files)) {
      const target = path.join(root, rel);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, content);
    }
    return run(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

/** A built dist fixture: a landing plus the stable and canary trees. */
function distFixture(extra: Record<string, string> = {}): Record<string, string> {
  return {
    "apps/site/dist/index.html": '<html><body><a href="/docs/">docs</a></body></html>',
    "apps/site/dist/docs/index.html": '<html><body><a href="/docs/guides/install/">install</a></body></html>',
    "apps/site/dist/docs/guides/install/index.html": '<html><body><a href="/docs/">home</a></body></html>',
    "apps/site/dist/docs/next/index.html": '<html><body><a href="/docs/next/guides/install/">install</a></body></html>',
    "apps/site/dist/docs/next/guides/install/index.html": '<html><body><a href="/docs/next/">home</a></body></html>',
    ...extra,
  };
}

/** The site source fixture: the doc map, the pages it names, fixtures for the rest. */
function siteFixture(): Record<string, string> {
  return {
    "apps/site/astro.config.mjs": [
      'locales: {',
      '  root: { label: "English", lang: "en" },',
      '  es: { label: "Español" },',
      '},',
      'sidebar: [',
      '  { label: "Guides", items: [',
      '    { label: "Install", slug: "guides/install" },',
      '    { label: "Start", slug: "start/introduction" },',
      '  ] },',
      '],',
    ].join("\n"),
    "apps/site/src/content/docs/guides/install.md": [
      "---",
      "title: Install and first run",
      "---",
      "",
      "```mermaid",
      "flowchart LR",
      "  A --> B",
      "```",
      "",
    ].join("\n"),
    "apps/site/src/content/docs/start/introduction.md": "---\ntitle: Introduction\n---\n\nWelcome.\n",
    "apps/site/src/components/WhatsNewBell.astro": "const key = 'aw:whats-new:last-visit';",
    "apps/site/versions.json": '{ "stable": "v1.0.0", "canary": "main", "archive": [] }',
  };
}

/* ------------------------------------------------------------------ cli shape */

test("the gate is a script that answers --help with its three check names and exits 0", () => {
  assert.ok(fs.existsSync(SCRIPT), "scripts/site-doctor.mjs exists");
  const result = runGate(["--help"]);
  assert.equal(result.status, 0, result.stderr);
  for (const check of ["site-links", "site-coverage", "site-freshness"]) {
    assert.ok(result.stdout.includes(check), `--help names ${check}`);
  }
});

test("an unknown flag is a usage error (exit 2), never a silent pass", () => {
  const result = runGate(["--not-a-flag"]);
  assert.equal(result.status, 2, "a usage error is refused by exit code");
});

/* ------------------------------------------------------------------ site-links */

test("site-links: a broken internal link in a built page fails by name and line, and the gate exits 1", () => {
  withTree(
    distFixture({
      "apps/site/dist/docs/guides/install/index.html": '<html><body><a href="/docs/guides/nope/">gone</a></body></html>',
    }),
    (root) => {
      const result = runGate(["--root", root, "--check", "site-links"]);
      assert.equal(result.status, 1, "a broken link is a red verdict");
      assert.match(result.stdout, /site-links/, "the report names the check");
      assert.match(result.stdout, /guides\/nope/, "the report names the broken target");
      assert.match(result.stdout, /index\.html:\d+/, "the finding names file:line");
    },
  );
});

test("site-links: a link that escapes a version tree prefix is refused (the rehype-base-links contract)", () => {
  withTree(
    distFixture({
      "apps/site/dist/docs/next/guides/install/index.html": '<html><body><a href="/guides/install/">escaped</a></body></html>',
    }),
    (root) => {
      const result = runGate(["--root", root, "--check", "site-links"]);
      assert.equal(result.status, 1, "an unprefixed link in a version tree is a defect");
      assert.match(result.stdout, /\/guides\/install\/|guides\/install/, "the escaping target is named");
    },
  );
});

test("site-links: a clean fixture tree passes all checks and exits 0 with a fixed block", () => {
  withTree({ ...distFixture(), ...siteFixture(), "apps/site/dist/docs/llms.txt": "# llms", "apps/site/dist/docs/next/llms.txt": "# llms" }, (root) => {
    const result = runGate(["--root", root]);
    assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
    assert.match(result.stdout, /^site-doctor — /m, "a header names the gate");
    assert.match(result.stdout, /^verdict: PASS$/m, "the block ends with its verdict");
    for (const check of ["site-links", "site-coverage", "site-freshness"]) {
      assert.match(result.stdout, new RegExp(`^${check} — `, "m"), `${check} reports a line`);
    }
    // The same tree prints the same block twice — no timestamps, no order drift.
    assert.equal(runGate(["--root", root]).stdout, result.stdout);
  });
});

/* ------------------------------------------------------------------ site-coverage */

test("site-coverage: a page shipped in the docs tree with no sidebar owner entry is refused (AC3)", () => {
  const files = {
    ...distFixture(),
    ...siteFixture(),
    "apps/site/dist/docs/llms.txt": "# llms",
    "apps/site/dist/docs/next/llms.txt": "# llms",
    "apps/site/src/content/docs/guides/stray.md": "---\ntitle: Stray page\n---\n\nNo sidebar row names me.\n",
  };
  withTree(files, (root) => {
    const result = runGate(["--root", root, "--check", "site-coverage"]);
    assert.equal(result.status, 1, "an orphan page is a coverage gap");
    assert.match(result.stdout, /guides\/stray/, "the orphan page path is named");
  });
});

test("site-coverage: a guide page that declares a diagram it does not ship is refused (AC7)", () => {
  const files = {
    ...distFixture(),
    ...siteFixture(),
    "apps/site/dist/docs/llms.txt": "# llms",
    "apps/site/dist/docs/next/llms.txt": "# llms",
    "apps/site/src/content/docs/guides/no-diagram.md": [
      "---",
      "title: No diagram",
      "diagram: mermaid",
      "---",
      "",
      "This guide promises a diagram and ships none.",
      "",
    ].join("\n"),
    "apps/site/astro.config.mjs": 'sidebar: [\n  { items: [\n    { slug: "guides/install" },\n    { slug: "guides/no-diagram" },\n    { slug: "start/introduction" },\n  ] },\n],\n',
  };
  withTree(files, (root) => {
    const result = runGate(["--root", root, "--check", "site-coverage"]);
    assert.equal(result.status, 1, "a declared-and-missing diagram is a coverage gap");
    assert.match(result.stdout, /no-diagram/, "the page is named");
    assert.match(result.stdout, /diagram/i, "the finding says the diagram is missing");
  });
});

test("site-coverage: a hand-edited catalog restatement on a reference page is refused by name (AC9)", () => {
  // The skills/packages/tier-cost pages are derived build inputs (gitignored).
  // A committed page there that restates a catalog value is the defect AC9
  // names: the gate reads the catalog and refuses the copy.
  const files = {
    ...distFixture(),
    ...siteFixture(),
    "apps/site/dist/docs/llms.txt": "# llms",
    "apps/site/dist/docs/next/llms.txt": "# llms",
    ".claude-plugin/plugin.json": JSON.stringify({ skills: ["./skills/unit-lane", "./skills/execute-phase"] }),
    "skills/unit-lane/SKILL.md": "---\nname: unit-lane\ndescription: The lane\ntitle: x\n---\n",
    "skills/execute-phase/SKILL.md": "---\nname: execute-phase\ndescription: The executor\n---\n",
    "apps/site/src/content/docs/reference/skills.md": [
      "---",
      "title: Skills reference",
      "---",
      "",
      "| Skill | What it does |",
      "|---|---|",
      "| `unit-lane` | The lane |",
      "| `execute-phase` | The executor |",
      "",
    ].join("\n"),
  };
  withTree(files, (root) => {
    const result = runGate(["--root", root, "--check", "site-coverage"]);
    assert.equal(result.status, 1, "a committed hand-edited reference page is refused");
    assert.match(result.stdout, /reference\/skills/, "the page is named");
    assert.match(result.stdout, /derived|hand-edit|catalog/i, "the finding names the catalog-restatement class");
  });
});

test("site-coverage: a committed derived page is never needed in the tree (build inputs are gitignored and emitted per build)", () => {
  const files = { ...distFixture(), ...siteFixture(), "apps/site/dist/docs/llms.txt": "# llms", "apps/site/dist/docs/next/llms.txt": "# llms" };
  withTree(files, (root) => {
    const result = runGate(["--root", root, "--check", "site-coverage"]);
    assert.equal(result.status, 0, `a tree with no committed derived page is clean: ${result.stdout}`);
  });
});

/* ------------------------------------------------------------------ site-freshness */

test("site-freshness: each consultable tree carries its own llms.txt and a missing one fails the check (AC6)", () => {
  withTree({ ...distFixture(), ...siteFixture(), "apps/site/dist/docs/llms.txt": "# llms" }, (root) => {
    const result = runGate(["--root", root, "--check", "site-freshness"]);
    assert.equal(result.status, 1, "missing /docs/next/llms.txt is a freshness failure");
    assert.match(result.stdout, /llms\.txt/i, "the finding names the missing file");
    assert.match(result.stdout, /docs\/next/, "the finding names the canary tree");
  });
});

test("site-freshness: a tracked derived page is refused (a committed build input is a stale restatement)", () => {
  const files = {
    ...distFixture(),
    ...siteFixture(),
    "apps/site/dist/docs/llms.txt": "# llms",
    "apps/site/dist/docs/next/llms.txt": "# llms",
    "apps/site/src/content/docs/whats-new.md": "---\ntitle: What's new\n---\nA hand-maintained entry.\n",
  };
  withTree(files, (root) => {
    const result = runGate(["--root", root, "--check", "site-freshness"]);
    assert.equal(result.status, 1, "a committed derived page is refused");
    assert.match(result.stdout, /whats-new/, "the derived page is named");
    assert.match(result.stdout, /derived|gitignored|build input/i, "the finding names the derived-page class");
  });
});

test("site-freshness: a manifest whose stable tag predates the highest v-tag is a silent staleness refusal", () => {
  // obligation: after the release train started rotating versions.json, a
  // manifest left behind by a forgotten rotation announces the previous
  // version as stable — the check makes that drift audible instead of silent.
  const files = {
    ...distFixture(),
    ...siteFixture(),
    "apps/site/dist/docs/llms.txt": "# llms",
    "apps/site/dist/docs/next/llms.txt": "# llms",
    "apps/site/versions.json": '{ "stable": "v1.0.0", "canary": "main", "archive": [] }',
  };
  withTree(files, (root) => {
    execFileSync("git", ["init", "-q"], { cwd: root });
    execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "add", "-A"], { cwd: root });
    execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "commit", "-qm", "fixture"], { cwd: root });
    execFileSync("git", ["tag", "v1.2.0"], { cwd: root });
    const result = runGate(["--root", root, "--check", "site-freshness"]);
    assert.equal(result.status, 1, "stable v1.0.0 with v1.2.0 tagged is a freshness finding");
    assert.match(result.stdout, /versions\.json/, "the finding names the manifest");
    assert.match(result.stdout, /v1\.2\.0/, "the finding names the tag the manifest lags behind");
  });
});

test("site-freshness: a manifest aligned with the highest v-tag passes, and a tree without tags or git is not a finding", () => {
  const files = {
    ...distFixture(),
    ...siteFixture(),
    "apps/site/dist/docs/llms.txt": "# llms",
    "apps/site/dist/docs/next/llms.txt": "# llms",
    "apps/site/versions.json": '{ "stable": "v1.2.0", "canary": "main", "archive": [] }',
  };
  withTree(files, (root) => {
    execFileSync("git", ["init", "-q"], { cwd: root });
    execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "add", "-A"], { cwd: root });
    execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "commit", "-qm", "fixture"], { cwd: root });
    execFileSync("git", ["tag", "v1.0.0"], { cwd: root });
    execFileSync("git", ["tag", "v1.2.0"], { cwd: root });
    const aligned = runGate(["--root", root, "--check", "site-freshness"]);
    assert.equal(aligned.status, 0, aligned.stdout);
    // No git at all: the check cannot read tags, so it stays silent (the
    // fixtures above already used the file-presence fallback).
    fs.rmSync(path.join(root, ".git"), { recursive: true, force: true });
    const noGit = runGate(["--root", root, "--check", "site-freshness"]);
    assert.equal(noGit.status, 0, noGit.stdout);
  });
});

test("site-freshness: the landing serves its Spanish locale at /es/ — an assembled tree without it is a freshness refusal", () => {
  // obligation: the versioner builds the landing's `es/` locale tree but the
  // assembly copied only four filenames, so the deployed site's language
  // select 404'd at /es/ while `/docs/es/` worked — the reading the owner
  // reported (S5). The check makes the gap audible: an assembled dist whose
  // landing build carried an `es/` page but ships no /es/index.html is a
  // freshness finding; shipping the page passes.
  withTree(
    {
      ...distFixture(),
      ...siteFixture(),
      "apps/site/dist/docs/llms.txt": "# llms",
      "apps/site/dist/docs/next/llms.txt": "# llms",
      // The build-side page exists (this is what the versioner emits into
      // .build/landing/) while the assembled root lacks it.
      "apps/site/.build/landing/es/index.html": '<html lang="es"><body>hola</body></html>',
    },
    (root) => {
      const result = runGate(["--root", root, "--check", "site-freshness"]);
      assert.equal(result.status, 1, "a built landing-locale page missing from dist is a freshness finding");
      assert.match(result.stdout, /\/es\//, "the finding names the missing landing locale path");
      assert.match(result.stdout, /freshness|landing/i, "the finding names the freshness class");
    },
  );
  // Shipping the page makes the same tree clean.
  withTree(
    {
      ...distFixture(),
      ...siteFixture(),
      "apps/site/dist/docs/llms.txt": "# llms",
      "apps/site/dist/docs/next/llms.txt": "# llms",
      "apps/site/.build/landing/es/index.html": '<html lang="es"><body>hola</body></html>',
      "apps/site/dist/es/index.html": '<html lang="es"><body>hola</body></html>',
    },
    (root) => {
      const result = runGate(["--root", root, "--check", "site-freshness"]);
      assert.equal(result.status, 0, result.stdout);
    },
  );
});

/* ------------------------------------------------------------------ runner-commands */

test("runner-commands: a page citing the symbolic `runner` as a literal command is refused", () => {
  const files = {
    ...distFixture(),
    ...siteFixture(),
    "apps/site/dist/docs/llms.txt": "# llms",
    "apps/site/dist/docs/next/llms.txt": "# llms",
    // A literal `runner <service>` command the reader would copy and a shell
    // cannot run — the defect the check exists for.
    "apps/site/src/content/docs/guides/install.md": [
      "---",
      "title: Install and first run",
      "---",
      "",
      "```bash",
      "runner setup-env --check",
      "```",
      "",
    ].join("\n"),
  };
  withTree(files, (root) => {
    const result = runGate(["--root", root, "--check", "runner-commands"]);
    assert.equal(result.status, 1, "a symbolic runner command a shell cannot run is a defect");
    assert.match(result.stdout, /guides\/install/, "the page is named");
    assert.match(result.stdout, /:\d+/, "the finding names the line");
    assert.match(result.stdout, /runner/, "the finding names the symbolic command");
  });
});

test("runner-commands: the real invocation form passes and the in-pi mention stays allowed", () => {
  const files = {
    ...distFixture(),
    ...siteFixture(),
    "apps/site/dist/docs/llms.txt": "# llms",
    "apps/site/dist/docs/next/llms.txt": "# llms",
    "apps/site/src/content/docs/guides/install.md": [
      "---",
      "title: Install and first run",
      "---",
      "",
      "```bash",
      "bunx -y @gtrabanco/agentic-workflow@latest setup-env --check",
      "```",
      "",
      "Inside pi, `runner setup-env --check` maps to the agentic_workflow_run tool.",
      "",
    ].join("\n"),
  };
  withTree(files, (root) => {
    const result = runGate(["--root", root, "--check", "runner-commands"]);
    assert.equal(result.status, 0, `the launcher form plus an in-pi mention is clean: ${result.stdout}`);
  });
});

/* ------------------------------------------------------------------ install-pin */

/** The wizard island fixture the install-pin check judges:
 *  `data-aw-pin` names the docs tree's own pin and the Pi install spec must
 *  carry it too. The live defect this group pins (unit
 *  local-site-header-install-fixes S3): the verify step is pinned (9cd58bbe4)
 *  but the Pi install line floats free on every tree, so a canary reader is
 *  told to install the stable package. */
function wizardFixture(piInstallLine: string): Record<string, string> {
  return {
    "apps/site/src/components/InstallWizard.astro": [
      "---",
      "// The wizard island: one install line per host, per docs tree.",
      "---",
      "",
      `<div class="aw-wizard" data-aw-wizard data-aw-pin="canary">`,
      `  <ol class="aw-wizard-steps">`,
      `    <li><p class="aw-wizard-label">Install the package</p>`,
      `    <pre><code data-aw-install>${piInstallLine}</code></pre></li>`,
      "  </ol>",
      "</div>",
      "",
    ].join("\n"),
    ...siteFixture(),
  };
}

test("install-pin: a wizard island whose Pi install spec carries no version pin is refused", () => {
  const files = {
    ...distFixture(),
    ...siteFixture(),
    "apps/site/dist/docs/llms.txt": "# llms",
    "apps/site/dist/docs/next/llms.txt": "# llms",
    ...wizardFixture("pi install npm:@gtrabanco/pi-agentic-workflow"),
  };
  withTree(files, (root) => {
    const result = runGate(["--root", root, "--check", "install-pin"]);
    assert.equal(result.status, 1, "an unpinned Pi install spec is a defect — the tree documents a pin");
    assert.match(result.stdout, /InstallWizard\.astro/, "the offending surface is named");
    assert.match(result.stdout, /:\d+/, "the finding names the line");
    assert.match(result.stdout, /pin/i, "the finding names the pin class");
  });
});

test("install-pin: the pinned Pi install spec passes and the launcher verify token stays untouched", () => {
  const files = {
    ...distFixture(),
    ...siteFixture(),
    "apps/site/dist/docs/llms.txt": "# llms",
    "apps/site/dist/docs/next/llms.txt": "# llms",
    ...wizardFixture("pi install npm:@gtrabanco/pi-agentic-workflow@canary"),
  };
  withTree(files, (root) => {
    const result = runGate(["--root", root, "--check", "install-pin"]);
    assert.equal(result.status, 0, `a pinned install spec is clean: ${result.stdout}`);
  });
  // The launcher rewrite pass keeps its closed token — this fixture must also
  // pass runner-commands with the launcher token spelled @latest.
  const withLauncher = { ...files, "apps/site/src/content/docs/guides/install.md": siteFixture()["apps/site/src/content/docs/guides/install.md"] };
  withTree({ ...withLauncher, "apps/site/dist/docs/llms.txt": "# llms", "apps/site/dist/docs/next/llms.txt": "# llms" }, (root) => {
    const result = runGate(["--root", root, "--check", "runner-commands"]);
    assert.equal(result.status, 0, `the launcher surface stays checked and clean: ${result.stdout}`);
  });
});

test("install-pin: a docs page teaching the Pi installer without a pin is refused by name and line", () => {
  const files = {
    ...distFixture(),
    ...siteFixture(),
    "apps/site/dist/docs/llms.txt": "# llms",
    "apps/site/dist/docs/next/llms.txt": "# llms",
    "apps/site/src/content/docs/es/guides/install.md": [
      "---",
      "title: Instalar y primera ejecución",
      "description: Instala el flujo de trabajo.",
      "---",
      "",
      "```bash",
      "# Pi",
      "pi install npm:@gtrabanco/pi-agentic-workflow",
      "```",
      "",
    ].join("\n"),
  };
  withTree(files, (root) => {
    const result = runGate(["--root", root, "--check", "install-pin"]);
    assert.equal(result.status, 1, "an unpinned installer fence in a docs page is a defect");
    assert.match(result.stdout, /es\/guides\/install/, "the page is named");
    assert.match(result.stdout, /:\d+/, "the finding names the line");
  });
});

test("install-pin: the shipped tree passes every check (the gate is red on a defect, not on the repository)", () => {
  const result = runGate(["--root", ROOT, "--check", "install-pin"]);
  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
  assert.match(result.stdout, /^verdict: PASS$/m);
});

/* ------------------------------------------------------------------ containment (S14) */

test("containment: new narrative install/walkthrough prose outside apps/site/ is refused by name and line (AC13)", () => {
  const files = {
    ...distFixture(),
    ...siteFixture(),
    "apps/site/dist/docs/llms.txt": "# llms",
    "apps/site/dist/docs/next/llms.txt": "# llms",
    "docs/workflow/GETTING-STARTED.md": [
      "# Getting started",
      "",
      "Install the workflow and run your first unit:",
      "",
      "```bash",
      "npx skills add gtrabanco/agentic-workflow",
      "```",
      "",
      "Then open your host agent and type `/unit-lane` to begin the walkthrough.",
      "",
    ].join("\n"),
  };
  withTree(files, (root) => {
    const result = runGate(["--root", root]);
    assert.equal(result.status, 1, "narrative install prose outside apps/site is refused");
    assert.match(result.stdout, /GETTING-STARTED\.md/, "the offending file is named");
    assert.match(result.stdout, /:\d+/, "the finding names the line");
    assert.match(result.stdout, /narrative|install|walkthrough/i, "the finding names the containment class");
  });
});

test("containment: apps/site/ is the one sanctioned home for install and walkthrough prose", () => {
  const files = {
    ...distFixture(),
    ...siteFixture(),
    "apps/site/dist/docs/llms.txt": "# llms",
    "apps/site/dist/docs/next/llms.txt": "# llms",
    "apps/site/src/content/docs/guides/install.md": [
      "---",
      "title: Install and first run",
      "---",
      "",
      "Install the workflow and run your first unit:",
      "",
      "```bash",
      "npx skills add gtrabanco/agentic-workflow",
      "```",
      "",
      "```mermaid",
      "flowchart LR",
      "  A --> B",
      "```",
      "",
    ].join("\n"),
  };
  withTree(files, (root) => {
    const result = runGate(["--root", root]);
    assert.equal(result.status, 0, `apps/site/ prose is sanctioned: ${result.stdout}`);
  });
});

test("containment: a pointer to the site is not narrative prose — the README install pointer stays allowed", () => {
  const files = {
    ...distFixture(),
    ...siteFixture(),
    "apps/site/dist/docs/llms.txt": "# llms",
    "apps/site/dist/docs/next/llms.txt": "# llms",
    "README.md": [
      "# agentic-workflow",
      "",
      "Install, guides and reference live on the docs site: [agwo.party](https://agwo.party).",
      "",
      "## Install",
      "",
      "```sh",
      "npx skills add gtrabanco/agentic-workflow",
      "```",
      "",
      "### One-command install on Pi",
      "",
      "```sh",
      "pi install npm:@gtrabanco/pi-agentic-workflow",
      "```",
      "",
    ].join("\n"),
  };
  withTree(files, (root) => {
    const result = runGate(["--root", root]);
    assert.equal(result.status, 0, `the README's own identity/install pointer is sanctioned: ${result.stdout}`);
  });
});

/* ------------------------------------------------------------------ the shipped tree */

test("the shipped tree passes every check (the gate is red on a defect, not on the repository)", () => {
  const result = runGate(["--root", ROOT]);
  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
  assert.match(result.stdout, /^verdict: PASS$/m);
});
