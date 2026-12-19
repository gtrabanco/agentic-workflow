// test-obligation: protects=packages/agentic-workflow/src/runner/sensors/workflow-status.ts,skills/workflow-status/references/SENSOR_CORE.md obligations=contract,failure-path,boundary

/**
 * workflow-status-one-shot-route.test.ts — unit 972 S9 (#826): the sensor
 * quotes the one-shot route in `next.alternatives` when in-scope work could
 * hold the six conditions.
 *
 * The `one-shot` route is published (`TRIAGE_VERDICTS`) and triage quotes it
 * first (S8). The gap this suite pins is the machine half: `workflow-status`
 * reaches the route's conditions only through the facts it already projects —
 * the size tier of the branch's own change (`detail.size_tier`, step 8b) and
 * the pre-spec cut the triage conditions are evidenced from
 * (`docs/pre-spec/<id>.md`, `questions: none` in its `pre-spec@1` block). The
 * route is a **next.alternatives** entry — the additive widening recorded as
 * D2b — and never a recommendation, a tier change or a new field.
 *
 * What the emission must be, and what it must never become:
 * - additive: `next.recommended`, `next.tier`, `next.reason` and
 *   `next.candidate_count` are byte-identical with and without the route, and
 *   the entry appears only in `next.alternatives`, deduped, when
 *   `recommended` is not already that same command;
 * - grounded: `size_tier: small` (never `prose`, never `large`) and a
 *   dedicated pre-spec saying `questions: none`; an unmet condition is named
 *   in `detail.workflow_observations` — never inferred and never silenced;
 * - fail closed: without a pre-spec, with a pre-spec that declares a question,
 *   or with a `prose`/`large` size tier, no route is quoted and the empty
 *   `quoted` status is stated in `detail.workflow_observations`;
 * - conservative: `next.alternatives` alone — a small tier never mints a new
 *   field, never reorders `next`, and never widens a schema (Envelope v2
 *   validates either way).
 *
 * Fixtures are real git repositories under `os.tmpdir()` with a `gh` shim on
 * PATH: no network, no repository mutation, no shared state.
 */

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { ROADMAP_DOCUMENT } from "../src/index-document.ts";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const SCRIPT = path.join(repoRoot, "packages", "agentic-workflow", "bin", "agentic-workflow.ts");

const { loadSchemaRuntime } = await import("../../../scripts/schema-runtime.mjs");
const { validateEnvelope } = await loadSchemaRuntime();

const ROADMAP_HEADER = [
  "# Roadmap",
  "",
  "## Features",
  "",
  "| NN | Slug | Status | Dependencies | Summary |",
  "|----|------|--------|--------------|---------|",
].join("\n");

const indexDocument = (featureRows: string[]) =>
  [ROADMAP_HEADER, ...featureRows, "", "## Fixes", "", "| Issue | Topic | Status |", "|---|---|---|", ""].join("\n");

const FROZEN_NRS = ["# Normalized repository state", "", "Status: frozen", "", "Snapshot: one-shot-1"].join("\n");

const FIXTURE_DIRS = new Set<string>();
after(() => {
  for (const dir of FIXTURE_DIRS) fs.rmSync(dir, { recursive: true, force: true });
});

const GIT_ID = ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.com", "-c", "commit.gpgsign=false"];

/** The emitted workflow-status envelope the sensor prints (the fields this suite reads). */
interface StatusEnvelope {
  next: {
    recommended: string | null;
    tier: string | null;
    reason: string | null;
    candidate_count: number;
    alternatives: string[];
  };
  detail: {
    size_tier: { size_tier: string };
    workflow_observations: string[];
  };
}

/** The fixture repo `makeFixture` builds. */
interface Fixture {
  dir: string;
  binDir: string;
  git: (...args: string[]) => string;
}

/** A throwaway repository with one small change in scope (readme.md only). */
function makeFixture({ roadmapRows = [], issues = [], extraFiles = {}, smallChange = true, preSpec = true }: { roadmapRows?: string[]; issues?: unknown[]; extraFiles?: Record<string, string>; smallChange?: boolean; preSpec?: boolean } = {}): Fixture {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "workflow-status-one-shot-"));
  FIXTURE_DIRS.add(dir);
  const binDir = path.join(dir, "bin");
  fs.mkdirSync(binDir, { recursive: true });

  const write = (rel: string, content: string) => {
    const abs = path.join(dir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content);
  };

  write(ROADMAP_DOCUMENT, indexDocument(roadmapRows));
  write("docs/workflow/REPOSITORY_STATE.md", FROZEN_NRS);
  for (const [rel, content] of Object.entries(extraFiles)) write(rel, content);
  const extraPreSpec = Object.keys(extraFiles).some((rel) => rel.startsWith("docs/pre-spec/"));
  if (preSpec && !extraPreSpec) {
    write("docs/pre-spec/2026-12-17-one-shot-fixture.md", [
      "# Pre-spec — one-shot-fixture (id: 2026-12-17-one-shot-fixture)",
      "",
      "```text",
      "pre-spec@1",
      "id: 2026-12-17-one-shot-fixture",
      "request: a small evidenced fix",
      "shape: fix",
      "questions: none — the request fixes the shape itself",
      "```",
      "",
    ].join("\n"));
  }

  const git = (...args: string[]) => execFileSync("git", [...GIT_ID, ...args], { cwd: dir, encoding: "utf8" }).trim();
  write(ROADMAP_DOCUMENT, indexDocument(roadmapRows));
  git("init", "-q", "-b", "main");
  git("add", "-A");
  git("commit", "-qm", "fixture");
  // The change lives on a branch: the sensor measures the in-scope diff against
  // the merge base with the default branch, and a main-only fixture would have
  // the branch head as its own merge base (zero changed paths).
  git("checkout", "-q", "-b", "feat/90-alpha");
  if (smallChange) {
    write("src/change.mjs", "export const changed = true;\n");
  } else {
    for (let index = 1; index <= 10; index += 1) write(`src/change-${index}.mjs`, `export const changed${index} = true;\n`);
  }
  git("add", "-A");
  git("commit", "-qm", "the unit's change");
  return { dir, binDir, git };
}

/** The sensor's envelope for a fixture, with a gh shim answering the given issues. */
function sensorEnvelope(fixture: Fixture, issues: unknown[] = []): StatusEnvelope {
  fs.writeFileSync(path.join(fixture.binDir, "gh"), `#!/usr/bin/env node
const args = process.argv.slice(2).join(" ");
const out = (value) => { process.stdout.write(JSON.stringify(value)); process.exit(0); };
if (args.includes("pr list") && args.includes("--state open")) out([]);
if (args.includes("pr list") && args.includes("--state merged")) out([]);
if (args.includes("issue list")) out(${JSON.stringify(issues)});
if (args.includes("api --paginate")) { process.stdout.write(""); process.exit(0); }
process.stderr.write("unexpected gh call: " + args + "\\n");
process.exit(1);
`, { mode: 0o755 });

  const result = spawnSync(process.execPath, [SCRIPT, "workflow-status", "--json-only"], {
    cwd: fixture.dir,
    encoding: "utf8",
    env: { ...process.env, PATH: `${fixture.binDir}:${process.env.PATH}` },
    timeout: 60_000,
  });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout) as StatusEnvelope;
}

test("S9 a small change with a questions:none pre-spec quotes the one-shot route in next.alternatives", () => {
  const fixture = makeFixture({
    roadmapRows: ["| 90 | `alpha` | defined | — | a unit |"],
    smallChange: true,
    preSpec: true,
  });
  const envelope = sensorEnvelope(fixture);

  assert.equal(envelope.detail.size_tier.size_tier, "small", "the fixture's change classifies small");
  assert.ok(
    envelope.next.alternatives.some((entry) => /one-shot/u.test(entry)),
    `next.alternatives carries the one-shot route: ${JSON.stringify(envelope.next.alternatives)}`,
  );
  assert.equal(validateEnvelope(envelope).ok, true, "the envelope validates with the added alternative");
});

test("S9 the route is additive: recommended, tier, reason and candidate_count are untouched", () => {
  const withRoute = sensorEnvelope(makeFixture({ roadmapRows: ["| 90 | `alpha` | defined | — | a unit |"], smallChange: true, preSpec: true }));
  const withoutRoute = sensorEnvelope(makeFixture({ roadmapRows: ["| 90 | `alpha` | defined | — | a unit |"], smallChange: true, preSpec: false }));

  assert.equal(withRoute.next.recommended, withoutRoute.next.recommended, "recommended is unchanged by the quote");
  assert.equal(withRoute.next.tier, withoutRoute.next.tier, "tier is unchanged by the quote");
  assert.equal(withRoute.next.reason, withoutRoute.next.reason, "reason is unchanged by the quote");
  assert.equal(withRoute.next.candidate_count, withoutRoute.next.candidate_count, "candidate_count is unchanged by the quote");
  assert.ok(!withoutRoute.next.alternatives.some((entry) => /one-shot/u.test(entry)), "the route is absent without the evidence");
});

test("S9 fail closed: no pre-spec quotes no one-shot route and names the unmet condition", () => {
  const envelope = sensorEnvelope(makeFixture({ roadmapRows: ["| 90 | `alpha` | defined | — | a unit |"], smallChange: true, preSpec: false }));
  assert.equal(envelope.detail.size_tier.size_tier, "small", "the size condition still holds");
  assert.ok(!envelope.next.alternatives.some((entry) => /one-shot/u.test(entry)), "no pre-spec, no quote");
  assert.match(envelope.detail.workflow_observations.join("\n"), /one-shot/u, "the observation names the route it declined to quote");
  assert.match(envelope.detail.workflow_observations.join("\n"), /pre-spec/u, "the observation names the unmet condition's evidence");
});

test("S9 fail closed: a pre-spec declaring a question quotes no one-shot route", () => {
  const envelope = sensorEnvelope(makeFixture({
    roadmapRows: ["| 90 | `alpha` | defined | — | a unit |"],
    smallChange: true,
    preSpec: true,
    extraFiles: {
      "docs/pre-spec/2026-12-17-one-shot-fixture.md": [
        "# Pre-spec — one-shot-fixture (id: 2026-12-17-one-shot-fixture)",
        "",
        "```text",
        "pre-spec@1",
        "id: 2026-12-17-one-shot-fixture",
        "request: a small evidenced fix",
        "shape: fix",
        "questions: Q1",
        "```",
        "",
      ].join("\n"),
    },
  }));
  assert.ok(!envelope.next.alternatives.some((entry) => /one-shot/u.test(entry)), "an open question disqualifies the route");
});

test("S9 fail closed: a large change (size_tier: large) quotes no one-shot route", () => {
  const envelope = sensorEnvelope(makeFixture({ roadmapRows: ["| 90 | `alpha` | in-progress | — | a unit |"], smallChange: false, preSpec: true }));
  assert.notEqual(envelope.detail.size_tier.size_tier, "small", "the fixture's change is not small");
  assert.ok(!envelope.next.alternatives.some((entry) => /one-shot/u.test(entry)), "a large change is never quoted as one-shot");
});

test("S9 the SENSOR_CORE signal documents the one-shot route emission", () => {
  const core = fs.readFileSync(path.join(repoRoot, "skills/workflow-status/references/SENSOR_CORE.md"), "utf8");
  assert.match(core, /one-shot/u, "the published sensor sequence names the one-shot route signal");
  assert.match(core, /next\.alternatives/u, "the emission point is published as next.alternatives");
});
