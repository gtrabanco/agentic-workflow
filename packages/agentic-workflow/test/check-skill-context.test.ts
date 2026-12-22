#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/skill-context/index.ts obligations=contract,boundary,convention

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const BIN = path.join(repoRoot, "packages", "agentic-workflow", "bin", "agentic-workflow.ts");

const tmpBase = process.env.TMPDIR || "/var/tmp";
const mktemp = (prefix: string): string => fs.mkdtempSync(path.join(tmpBase, prefix));

const createFixture = (): string => {
  const fixture = mktemp("agentic-context-check-");
  fs.cpSync(path.join(repoRoot, "skills"), path.join(fixture, "skills"), { recursive: true });
  fs.mkdirSync(path.join(fixture, "docs/workflow"), { recursive: true });
  fs.copyFileSync(
    path.join(repoRoot, "docs/workflow/SKILL_CONTEXT_BUDGETS.json"),
    path.join(fixture, "docs/workflow/SKILL_CONTEXT_BUDGETS.json"),
  );
  return fixture;
};

const runFixture = (label: string, setup: (fixture: string) => void, expected: RegExp): void => {
  const fixture = createFixture();
  try {
    setup(fixture);
    // The command runs over the fixture through its own `--root` (issue #553):
    // the sweep now lives in the crate, so a copied script would prove nothing
    // about a target project — the CLI over a fixture is the real route.
    const result = spawnSync(process.execPath, [BIN, "skill-context", "--root", fixture, "--skill", "review-change"], {
      encoding: "utf8",
    });
    assert.notEqual(result.status, 0, `${label} should fail closed`);
    assert.match(`${result.stdout}\n${result.stderr}`, expected, label);
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
};

const skillFile = (fixture: string): string => path.join(fixture, "skills/review-change/SKILL.md");
const referencesDir = (fixture: string): string => path.join(fixture, "skills/review-change/references");
const link = (fixture: string, name: string): void => fs.appendFileSync(skillFile(fixture), `\nSee [fixture](references/${name}).\n`);

runFixture(
  "nested reference",
  (fixture) => {
    link(fixture, "subdir/leaf.md");
    fs.mkdirSync(path.join(referencesDir(fixture), "subdir"), { recursive: true });
    fs.writeFileSync(path.join(referencesDir(fixture), "subdir/leaf.md"), "# Nested\n");
  },
  /nested reference link exceeds depth 1/,
);

runFixture(
  "missing reference",
  (fixture) => link(fixture, "missing.md"),
  /linked reference is missing/,
);

runFixture(
  "unreachable reference",
  (fixture) => fs.writeFileSync(path.join(referencesDir(fixture), "orphan.md"), "# Orphan\n"),
  /unreachable reference/,
);

runFixture(
  "invalid heading",
  (fixture) => {
    link(fixture, "invalid.md");
    fs.writeFileSync(path.join(referencesDir(fixture), "invalid.md"), "Not a heading\n");
  },
  /first content line must be a heading/,
);

runFixture(
  "over-budget reference",
  (fixture) => {
    link(fixture, "huge.md");
    // Size the body from the manifest at runtime so the reference is over-budget
    // by construction at ANY future ceiling: the checker merges
    // { ...defaults, ...skills[skill] } and estimates ceil(UTF-8 bytes / 4), so
    // ceiling * 8 chars lands at ~2x the reference-estimate ceiling (a constant
    // rotted when review-change's ceiling grew; see #200).
    const budgets = JSON.parse(fs.readFileSync(path.join(fixture, "docs/workflow/SKILL_CONTEXT_BUDGETS.json"), "utf8"));
    const ceiling = { ...budgets.defaults, ...(budgets.skills["review-change"] ?? {}) }.referenceEstimateMax;
    if (!Number.isFinite(ceiling) || ceiling <= 0) {
      throw new Error(`referenceEstimateMax must be a finite positive number in manifest (defaults + skills["review-change"]); got ${ceiling}`);
    }
    fs.writeFileSync(path.join(referencesDir(fixture), "huge.md"), `# Huge\n${"x".repeat(ceiling * 8)}\n`);
  },
  /estimate .* >|lines .* > /,
);

const badArgument = spawnSync(process.execPath, [BIN, "skill-context", "--unknown"], { encoding: "utf8", cwd: repoRoot });
assert.notEqual(badArgument.status, 0);
assert.match(`${badArgument.stdout}\n${badArgument.stderr}`, /Unknown argument/);

const missingSkill = spawnSync(process.execPath, [BIN, "skill-context", "--skill", "does-not-exist"], { encoding: "utf8", cwd: repoRoot });
assert.notEqual(missingSkill.status, 0);
assert.match(`${missingSkill.stdout}\n${missingSkill.stderr}`, /Skill entrypoint was not discovered/);

const manifestOnly = spawnSync(process.execPath, [BIN, "skill-context", "--manifest-only"], { encoding: "utf8", cwd: repoRoot });
assert.equal(manifestOnly.status, 0, manifestOnly.stderr);
assert.match(manifestOnly.stdout, /PASS context manifest/);

const bareSkill = spawnSync(process.execPath, [BIN, "skill-context", "--skill"], { encoding: "utf8", cwd: repoRoot });
assert.notEqual(bareSkill.status, 0);
assert.match(`${bareSkill.stdout}\n${bareSkill.stderr}`, /--skill requires a name/);

// Route tests

const manifestPath = path.join(repoRoot, "docs/workflow/SKILL_CONTEXT_BUDGETS.json");

const unknownRoute = spawnSync(process.execPath, [BIN, "skill-context", "--routes", "--route", "does-not-exist"], { encoding: "utf8", cwd: repoRoot });
assert.notEqual(unknownRoute.status, 0);
assert.match(`${unknownRoute.stdout}\n${unknownRoute.stderr}`, /Route not declared/);

const routeJson = spawnSync(process.execPath, [BIN, "skill-context", "--routes", "--json"], { encoding: "utf8", cwd: repoRoot });
assert.equal(routeJson.status, 0, routeJson.stderr);
const parsed = JSON.parse(routeJson.stdout);
assert(Array.isArray(parsed.routes), "JSON output should have routes array");
assert(parsed.routes.length > 0, "JSON output should have at least one route");

const routeTable = spawnSync(process.execPath, [BIN, "skill-context", "--routes"], { encoding: "utf8", cwd: repoRoot });
assert.equal(routeTable.status, 0, routeTable.stderr);
assert.match(routeTable.stdout, /PASS route budgets/);

const filteredRoute = spawnSync(process.execPath, [BIN, "skill-context", "--routes", "--route", "execute-phase:feature"], { encoding: "utf8", cwd: repoRoot });
assert.equal(filteredRoute.status, 0, filteredRoute.stderr);
assert.match(filteredRoute.stdout, /execute-phase:feature/);
assert(!filteredRoute.stdout.includes("execute-phase:fix"), "filtered route should not include other routes");

const bareRoute = spawnSync(process.execPath, [BIN, "skill-context", "--route"], { encoding: "utf8", cwd: repoRoot });
assert.notEqual(bareRoute.status, 0);
assert.match(`${bareRoute.stdout}\n${bareRoute.stderr}`, /--route requires a name/);

const routesBudgets = spawnSync(process.execPath, [BIN, "skill-context", "--routes", "--budgets"], { encoding: "utf8", cwd: repoRoot });
assert.equal(routesBudgets.status, 0, routesBudgets.stderr);
assert.match(routesBudgets.stdout, /PASS route budgets/);
assert.match(routesBudgets.stdout, /PASS context budgets/);

const bareBudgets = spawnSync(process.execPath, [BIN, "skill-context", "--budgets"], { encoding: "utf8", cwd: repoRoot });
assert.equal(bareBudgets.status, 0, bareBudgets.stderr);
assert.match(bareBudgets.stdout, /PASS context budgets/);

const runFixtureRouteBudgets = (label: string, setup: (fixture: string) => void, expected: RegExp): void => {
  const fixture = createFixture();
  try {
    setup(fixture);
    const result = spawnSync(process.execPath, [BIN, "skill-context", "--root", fixture, "--routes", "--budgets"], { encoding: "utf8", cwd: repoRoot });
    assert.notEqual(result.status, 0, `${label} should fail closed`);
    assert.match(`${result.stdout}\n${result.stderr}`, expected, label);
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
};

runFixtureRouteBudgets(
  "route plus context budget failure",
  (fixture) => {
    const skillPath = path.join(fixture, "skills/workflow-status/SKILL.md");
    const body = fs.readFileSync(skillPath, "utf8");
    fs.writeFileSync(skillPath, `${body}\n${"x".repeat(12_000)}\n`);
  },
  /workflow-status: main estimate/,
);

const runFixtureRoute = (label: string, setup: (manifest: Record<string, any>) => void, expected: RegExp): void => {
  const fixture = mktemp("agentic-route-check-");
  try {
    fs.cpSync(path.join(repoRoot, "skills"), path.join(fixture, "skills"), { recursive: true });
    fs.mkdirSync(path.join(fixture, "docs/workflow"), { recursive: true });
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    setup(manifest);
    fs.writeFileSync(path.join(fixture, "docs/workflow/SKILL_CONTEXT_BUDGETS.json"), JSON.stringify(manifest, null, 2));
    const result = spawnSync(process.execPath, [BIN, "skill-context", "--root", fixture, "--routes"], { encoding: "utf8", cwd: repoRoot });
    assert.notEqual(result.status, 0, `${label} should fail closed`);
    assert.match(`${result.stdout}\n${result.stderr}`, expected, label);
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
};

runFixtureRoute(
  "route with unknown skill",
  (manifest) => { manifest.routes["test:bad"] = { skills: ["does-not-exist"], routeEstimateMax: null, routeLinesMax: null }; },
  /route references unknown skill/,
);

runFixtureRoute(
  "route budget regression",
  (manifest) => { manifest.routes["execute-phase:feature"].routeEstimateMax = 10; },
  /route estimate .* >/,
);

runFixtureRoute(
  "route lines regression",
  (manifest) => { manifest.routes["execute-phase:feature"].routeLinesMax = 5; },
  /route lines .* >/,
);

// The declared `relative-headroom` policy must bind, not just be recorded
// (feature 28 finding RS12): a ceiling below ceil(measured x (1 + headroom)) is a
// route the guard cannot protect, so the check refuses it by name. The headroom
// is inflated instead of the ceiling lowered so the ceiling check stays green and
// only the floor can trip, at any future measured value.
runFixtureRoute(
  "route estimate ceiling below the declared headroom floor",
  (manifest) => { manifest.policy = { name: "relative-headroom", headroom: 10 }; },
  /route estimate ceiling \d+ < \d+ = ceil\(measured/,
);

runFixtureRoute(
  "route lines ceiling below the declared headroom floor",
  (manifest) => { manifest.policy = { name: "relative-headroom", headroom: 10 }; },
  /route lines ceiling \d+ < \d+ = ceil\(measured/,
);

runFixtureRoute(
  "headroom whose numerator rounds to zero",
  (manifest) => { manifest.policy = { name: "relative-headroom", headroom: 1e-7 }; },
  /rounds to a zero numerator/,
);

// C3 (P16 fold): the guard bound only on an exactly-matching policy name and only on
// a positive headroom, so `relative-headrooms` or `headroom: 0` disabled it silently
// and every ceiling passed un-checked. An unrecognised declaration is a manifest
// error, never an opt-out — and the same refusal covers the >6-decimal ratio that the
// float fallback used to swallow (C4: that branch is gone, so nothing pins it).
runFixtureRoute(
  "unknown headroom policy name",
  (manifest) => { manifest.policy = { name: "relative-headrooms", headroom: 0.1 }; },
  /Unknown context-budget policy/,
);

runFixtureRoute(
  "non-positive headroom",
  (manifest) => { manifest.policy = { name: "relative-headroom", headroom: 0 }; },
  /headroom must be a positive number/,
);

runFixtureRoute(
  "headroom wider than the exact-ratio reader",
  (manifest) => { manifest.policy = { name: "relative-headroom", headroom: 0.12345678 }; },
  /decimal places/,
);

{
  // The shipped manifest must satisfy its own declared policy: this is the exact
  // state RS12 reported (a 10 % policy with routes sitting at 0.08 % headroom).
  const shippedHeadroom = spawnSync(process.execPath, [BIN, "skill-context", "--routes"], { encoding: "utf8", cwd: repoRoot });
  assert.equal(shippedHeadroom.status, 0, `shipped routes must honour their own headroom policy:\n${shippedHeadroom.stdout}\n${shippedHeadroom.stderr}`);
  const policy = JSON.parse(fs.readFileSync(manifestPath, "utf8")).policy;
  assert.equal(policy.name, "relative-headroom", "the budgets manifest must keep declaring its headroom policy");
  assert.ok(Number.isFinite(Number(policy.headroom)) && Number(policy.headroom) > 0, "declared headroom must be a positive ratio");
}

{
  // RC2 regression pin (review-change cycle 2, 2026-09-01): the floor must be the
  // EXACT mathematical ceiling. In binary floats, `measured * (1 + headroom)` can
  // exceed the exact product enough that Math.ceil adds a whole unit —
  // 12420 * 1.1 = 13662.000000000002 → 13663, exact value 13662 — so a ceiling
  // set precisely at the declared formula's value was rejected by its own guard.
  // A ceiling at the exact floor must pass; the float artifact would demand one more.
  const fixture = mktemp("agentic-headroom-exact-");
  try {
    fs.cpSync(path.join(repoRoot, "skills"), path.join(fixture, "skills"), { recursive: true });
    fs.mkdirSync(path.join(fixture, "docs/workflow"), { recursive: true });
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    manifest.policy = { name: "relative-headroom", headroom: 0.1 };
    const route = manifest.routes["execute-phase:feature"];
    route.routeEstimateMax = Number.MAX_SAFE_INTEGER;
    route.routeLinesMax = Number.MAX_SAFE_INTEGER;
    const write = () => fs.writeFileSync(path.join(fixture, "docs/workflow/SKILL_CONTEXT_BUDGETS.json"), JSON.stringify(manifest, null, 2));
    write();
    const cli = (args: string[]) => spawnSync(process.execPath, [BIN, "skill-context", "--root", fixture, ...args], { encoding: "utf8", cwd: repoRoot });
    const probe = cli(["--routes", "--json"]);
    assert.equal(probe.status, 0, `unbounded fixture must pass: ${probe.stdout}\n${probe.stderr}`);
    const measured = JSON.parse(probe.stdout).routes.find((r: Record<string, any>) => r.route === "execute-phase:feature").totalEstimate;
    // The oracle is the declared formula computed exactly: ceil(measured × 1.1)
    // via integer arithmetic (measured × 11 / 10) — no float product anywhere.
    const exactFloor = Math.ceil((measured * 11) / 10);
    route.routeEstimateMax = exactFloor;
    write();
    const result = cli(["--routes"]);
    assert.equal(result.status, 0, `a ceiling at the exact declared floor must pass (float artifact would demand ${Math.ceil(measured * 1.1)}):\n${result.stdout}\n${result.stderr}`);
    assert.doesNotMatch(result.stdout, /ceiling \d+ < \d+/, "no floor failure may be reported for the exact ceiling");
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
}

// The audit route's reference allowlist (fix #1002 S3). `product-audit` names
// exactly two references in its own SKILL.md; the route declares them so
// `skill-context --routes` measures them and fails when a reference the skill
// links drifts outside the allowlist. A prose-only allowlist is dead bytes.
{
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const audit = manifest.routes["product-audit"];
  assert.ok(audit, "the budgets manifest declares a product-audit route");
  assert.deepEqual(audit.skills, ["product-audit"]);
  assert.deepEqual(audit.references["product-audit"], ["AUDIT_DIMENSIONS.md", "AUDIT_PROCESS.md"], "the allowlist is exactly the two paths product-audit/SKILL.md names");
}

runFixtureRoute(
  "an audit route reference outside the allowlist is refused",
  (manifest) => {
    manifest.routes["product-audit"].references["product-audit"] = ["AUDIT_DIMENSIONS.md"];
  },
  /route reference not in the audit allowlist|unlinked reference|Missing file in route/,
);

runFixtureRoute(
  "route references for undeclared skill",
  (manifest) => { manifest.routes["test:badref"] = { skills: ["execute-phase"], references: { "review-change": ["HANDOFF.md"] }, templates: [], routeEstimateMax: null, routeLinesMax: null }; },
  /route declares references for undeclared skill/,
);

runFixtureRoute(
  "route references missing file",
  (manifest) => { manifest.routes["test:missingref"] = { skills: ["execute-phase"], references: { "execute-phase": ["NOPE.md"] }, templates: [], routeEstimateMax: null, routeLinesMax: null }; },
  /Missing file in route/,
);

runFixtureRoute(
  "route reference escapes references directory",
  (manifest) => { manifest.routes["test:escape"] = { skills: ["execute-phase"], references: { "execute-phase": ["../x.md"] }, templates: [], routeEstimateMax: null, routeLinesMax: null }; },
  /route reference must be a flat file name/,
);

// Execute route selection: feature 61 P4 retired the per-mode WORKFLOWS_*
// resources (the triage catalog selects steps now), so no route may name one,
// and every referenced file must exist.

{
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const executeRefsDir = path.join(repoRoot, "skills/execute-phase/references");
  for (const [routeName, route] of Object.entries(manifest.routes as Record<string, any>)) {
    if (!routeName.startsWith("execute-phase:")) continue;
    const refs: string[] = route.references["execute-phase"] ?? [];
    assert.equal(refs.filter((n: string) => n.startsWith("WORKFLOWS_")).length, 0, `${routeName} must not select a retired mode workflow`);
    for (const name of refs) assert(fs.existsSync(path.join(executeRefsDir, name)), `missing referenced file: ${name}`);
  }
}

// Policy route selection: final-pr and descope each record only their
// required policy resource. Feature 61 P4 folded the opportunistic-finding
// policy into the SKILL.md body, so the finding route carries no policy file.

{
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const policyFiles = ["FORGE_BODY.md", "DESCOPE.md"];
  const policyFor = {
    "execute-phase:final-pr": "FORGE_BODY.md",
    "execute-phase:descope": "DESCOPE.md",
  };
  const executeRefsDir = path.join(repoRoot, "skills/execute-phase/references");
  for (const [route, expected] of Object.entries(policyFor)) {
    const refs = manifest.routes[route].references["execute-phase"];
    const selected = refs.filter((n: string) => policyFiles.includes(n));
    assert.equal(selected.length, 1, `${route} must record exactly one policy resource`);
    assert.equal(selected[0], expected, `${route} must record its required policy resource`);
    for (const name of refs) assert(fs.existsSync(path.join(executeRefsDir, name)), `missing referenced file: ${name}`);
  }
  assert.match(fs.readFileSync(path.join(repoRoot, "skills/execute-phase/references/EXECUTION_CONTRACT.md"), "utf8"), /Opportunistic finding policy/);
  assert.equal(manifest.routes["execute-phase:finding"].references["execute-phase"].filter((n: string) => n === "OPPORTUNISTIC_FINDING.md").length, 0, "the retired finding policy file is not referenced");
  assert.ok(!manifest.routes["execute-phase:final-pr"].references["execute-phase"].includes("DESCOPE.md"), "final-pr must not load descope");
  assert.ok(!manifest.routes["execute-phase:final-pr"].references["execute-phase"].includes("OPPORTUNISTIC_FINDING.md"), "final-pr must not load finding policy");
  assert.ok(!fs.existsSync(path.join(executeRefsDir, "ISSUE_POLICY.md")), "ISSUE_POLICY.md must be split");
}

// P3-4 (read-verified): every pre-consolidation universal safety box (11 boxes
// at the compact Turn contract, `5c71105^`) must be (a) preserved in the compact
// contract and (b) map to exactly one unique owner resource that carries its
// normative detail. The box line stays resident in SKILL.md; the owner carries
// the authority.

{
  const contract = fs.readFileSync(path.join(repoRoot, "skills/orchestration-envelope/references/TURN_CONTRACT.md"), "utf8");
  const boxLines = contract.split("\n").filter((l) => /^✓ \d+\./.test(l));
  assert.equal(boxLines.length, 11, "canonical Turn contract must preserve all 11 safety boxes");

  const executeRefsDir = path.join(repoRoot, "skills/execute-phase/references");
  const owners = [
    { box: "Branch verified FIRST", owner: "EXECUTION_CONTRACT.md", marker: "## Branch" },
    { box: "All pre-edit gates (phase-lint, architectural invariants, dependency) RUN", owner: "PREFLIGHT.md", marker: "phase-lint <unit-doc>" },
    { box: "`git add`, `git commit -m", owner: "EXECUTION_CONTRACT.md", marker: "Docs COMMITTED" },
    { box: "Unit finished (single-pass/--fix/final phase)", owner: "FOLDING.md", marker: "gh pr create" },
    { box: "Clean-tree check LAST (`git status --porcelain` RUN", owner: "FOLDING.md", marker: "git status --porcelain" },
    { box: "Artifact language: explicit user > project docs > English", owner: "FORGE_BODY.md", marker: "Language precedence" },
    { box: "Descope guard applied to every issue created this turn", owner: "DESCOPE.md", marker: "## Descope guard" },
    { box: "Out-of-scope findings classified per Opportunistic finding policy", owner: "EXECUTION_CONTRACT.md", marker: "Opportunistic finding policy" },
    { box: "Closing `→ Next:` block printed as ABSOLUTE last output", owner: "FOLDING.md", marker: "→ Next:" },
    { box: "Machine result emitted if driver requested", owner: "EXECUTION_CONTRACT.md", marker: "## Normalized Repository State" },
    { box: "No reconstruction from memory — missing reference → STOP", owner: "EXECUTION_CONTRACT.md", marker: "## Architectural invariants" },
  ];
  assert.equal(new Set(owners.map((o) => o.box)).size, 11, "owner map must designate exactly one owner per box");
  for (const { box, owner, marker } of owners) {
    assert(boxLines.some((l) => l.includes(box)), `box preserved in compact contract: ${box}`);
    const ownerText = fs.readFileSync(path.join(executeRefsDir, owner), "utf8");
    assert(ownerText.includes(marker), `${owner} must carry the normative detail for "${box}" (missing marker: "${marker}")`);
  }
}

// P3-4 (observable behavior): route-specific contracts stay out of unrelated
// routes and every execute route still PASSes on its own with unchanged
// observable outcomes.

{
  // Feature 61 P4: the mode workflows are retired — the triage catalog selects
  // steps now, so the mode routes carry no WORKFLOWS_* and no policy files.
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const executeRefsDir = path.join(repoRoot, "skills/execute-phase/references");
  const retiredModeWorkflows = ["WORKFLOWS_FEATURE.md", "WORKFLOWS_SMALL_PHASED.md", "WORKFLOWS_FIX.md", "WORKFLOWS_LEGACY.md"];
  const policyFiles = ["FORGE_BODY.md", "DESCOPE.md", "OPPORTUNISTIC_FINDING.md"];
  for (const mode of ["feature", "small", "fix", "legacy"]) {
    const refs = manifest.routes[`execute-phase:${mode}`].references["execute-phase"] ?? [];
    for (const name of refs) {
      assert.ok(!retiredModeWorkflows.includes(name), `execute-phase:${mode} must not load retired mode workflow ${name}`);
      assert.ok(!policyFiles.includes(name), `execute-phase:${mode} must not load policy files`);
      assert.ok(fs.existsSync(path.join(executeRefsDir, name)), `missing referenced file: ${name}`);
    }
  }
  for (const route of ["execute-phase:final-pr", "execute-phase:descope", "execute-phase:finding"]) {
    const refs = manifest.routes[route].references["execute-phase"];
    assert.equal(refs.filter((n: string) => n.startsWith("WORKFLOWS_")).length, 0, `${route} must not load a mode workflow`);
    for (const name of refs) assert(fs.existsSync(path.join(executeRefsDir, name)), `missing referenced file: ${name}`);
  }
  for (const mode of ["feature", "small", "fix", "legacy", "final-pr", "descope", "finding"]) {
    const res = spawnSync(process.execPath, [BIN, "skill-context", "--routes", "--route", `execute-phase:${mode}`], { encoding: "utf8", cwd: repoRoot });
    assert.equal(res.status, 0, `execute-phase:${mode} must still PASS: ${res.stderr}`);
    assert.ok(res.stdout.includes(`execute-phase:${mode}`), `execute-phase:${mode} must appear in its own route output`);
  }
}



// F18/F22 regression: the manifest must never declare a duplicate key in any
// sources or route object. JSON.parse silently keeps the last duplicate, so
// findDuplicateKey scans the raw text for every key occurrence — string,
// scalar, array or object values — and reports the first collision. Keys are
// recorded BEFORE descending (object, non-empty-array, or scalar value), so a
// duplicated route block, a duplicated sources object, and a duplicated
// non-empty values array all surface. The guard block below runs it on the
// real manifest; the F22 pins run the SAME function on synthetic manifests —
// a re-implemented copy would let the guard regress while the pins stay green
// (F29).
interface DuplicateKey {
  key: string;
  container: string;
  firstLine: number | undefined;
  dupLine: number;
}

interface StackFrame {
  indent: number;
  name: string;
  keys: Map<string, number>;
}

function findDuplicateKey(lines: string[]): DuplicateKey | null {
  const objStack: StackFrame[] = []; // { indent, name, keys: Map<key, firstLineNumber> }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const openBrace = line.match(/^\s*"([^"]+)"\s*:\s*\{/);
    if (openBrace && !line.match(/^\s*"[^"]+"\s*:\s*\{\s*\}/)) {
      // Record the key in the parent frame BEFORE descending (F22: a
      // `continue` before this point made object-valued keys invisible).
      if (objStack.length > 0) {
        const cur = objStack[objStack.length - 1];
        if (cur.keys.has(openBrace[1])) {
          return { key: openBrace[1], container: cur.name, firstLine: cur.keys.get(openBrace[1]), dupLine: i + 1 };
        }
        cur.keys.set(openBrace[1], i + 1);
      }
      objStack.push({ indent: line.match(/^\s*/)![0].length, name: openBrace[1], keys: new Map() });
      continue;
    }
    const openArray = line.match(/^\s*"([^"]+)"\s*:\s*\[/);
    if (openArray && !line.match(/^\s*"[^"]+"\s*:\s*\[\s*\]/)) {
      // Same: record before descending (array-valued key). The array
      // elements inside the new frame are separate keys of the array
      // value, not of the parent.
      if (objStack.length > 0) {
        const cur = objStack[objStack.length - 1];
        if (cur.keys.has(openArray[1])) {
          return { key: openArray[1], container: cur.name, firstLine: cur.keys.get(openArray[1]), dupLine: i + 1 };
        }
        cur.keys.set(openArray[1], i + 1);
      }
      objStack.push({ indent: line.match(/^\s*/)![0].length, name: openArray[1], keys: new Map() });
      continue;
    }
    if (objStack.length > 0) {
      const kv = line.match(/^\s*"([^"]+)"\s*:\s*(.+?)[,\s]*$/);
      if (kv && line.match(/^\s*/)![0].length > objStack[objStack.length - 1].indent) {
        const cur = objStack[objStack.length - 1];
        if (cur.keys.has(kv[1])) {
          return { key: kv[1], container: cur.name, firstLine: cur.keys.get(kv[1]), dupLine: i + 1 };
        }
        cur.keys.set(kv[1], i + 1);
      }
    }
    const closeBrace = line.match(/^\s*\}\s*,?\s*$/);
    const closeArray = line.match(/^\s*\]\s*,?\s*$/);
    if (closeBrace && objStack.length > 0 && line.match(/^\s*/)![0].length <= objStack[objStack.length - 1].indent) {
      objStack.pop();
    } else if (closeArray && objStack.length > 0 && line.match(/^\s*/)![0].length <= objStack[objStack.length - 1].indent) {
      objStack.pop();
    }
  }
  return null;
}

// Guard: the shipped manifest itself must scan clean.
{
  const dup = findDuplicateKey(fs.readFileSync(manifestPath, "utf8").split(String.fromCharCode(10)));
  assert.ok(
    !dup,
    `manifest declares duplicate key "${dup?.key}" in "${dup?.container}" at lines ${dup?.firstLine}, ${dup?.dupLine}`
  );
}

// --- F22/F29 pins: the guard must detect duplicates for every value type ---
// Each pin duplicates a region of the real manifest's raw text (JSON.stringify
// cannot produce duplicate keys) and runs the guard's own scanner over it,
// asserting the fired key name — not merely that something fired.

// Raw-text helper: a copy of lines[start..end] inserted right after the block.
function withDuplicatedRegion(source: string[], start: number, end: number): string[] {
  const out = [...source];
  out.splice(end + 1, 0, ...source.slice(start, end + 1));
  return out;
}

// Index of the first line containing `needle`.
function lineIndexOf(source: string[], needle: string): number {
  const idx = source.findIndex((l: string) => l.includes(needle));
  assert.ok(idx !== -1, `fixture line not found: ${needle}`);
  return idx;
}

// End index of the {…} or […] block that opens on startIdx (depth counting).
function blockEndIndex(source: string[], startIdx: number, openCh: string, closeCh: string): number {
  let depth = 0;
  for (let i = startIdx; i < source.length; i++) {
    depth += (source[i].match(new RegExp("\\" + openCh, "g")) || []).length;
    depth -= (source[i].match(new RegExp("\\" + closeCh, "g")) || []).length;
    if (depth === 0) return i;
  }
  return startIdx;
}

// Object-valued duplicate: a whole route block copied at the same level.
{
  const source = fs.readFileSync(manifestPath, "utf8").split(String.fromCharCode(10));
  const start = lineIndexOf(source, '"review-change:adversarial": {');
  const end = blockEndIndex(source, start, "{", "}");
  const dup = findDuplicateKey(withDuplicatedRegion(source, start, end));
  assert.ok(dup, "F22: guard detects a duplicated object-valued key (whole route block)");
  assert.equal(dup.key, "review-change:adversarial");
}

// Non-empty array-valued duplicate: a route's `skills` array copied.
{
  const source = fs.readFileSync(manifestPath, "utf8").split(String.fromCharCode(10));
  const start = lineIndexOf(source, '"skills": [');
  const end = blockEndIndex(source, start, "[", "]");
  const dup = findDuplicateKey(withDuplicatedRegion(source, start, end));
  assert.ok(dup, "F22: guard detects a duplicated non-empty array-valued key");
  assert.equal(dup.key, "skills");
}

// Scalar-valued duplicate: a route ceiling key duplicated.
{
  const source = fs.readFileSync(manifestPath, "utf8").split(String.fromCharCode(10));
  const idx = lineIndexOf(source, '"routeLinesMax":');
  const dup = findDuplicateKey(withDuplicatedRegion(source, idx, idx));
  assert.ok(dup, "F22: guard detects a duplicated scalar-valued key");
  assert.equal(dup.key, "routeLinesMax");
}

// Documents (the guide layer) — issue #332, S7's budget coverage. A named case,
// not a load-time guard: a budget break must name what broke and let the
// fixture guards below still run, instead of aborting the file (`0 pass`,
// one error, nothing after it executed) — issue #452's correction batch (F8).
test("the guide layer is inside every declared ceiling (issue #332)", () => {
  const documentsHead = spawnSync(process.execPath, [BIN, "skill-context", "--documents", "--json"], { encoding: "utf8", cwd: repoRoot });
  assert.equal(documentsHead.status, 0, documentsHead.stderr);
  const documentsReport = JSON.parse(documentsHead.stdout);
  assert.equal(documentsReport.ok, true, "the head is inside every declared guide-layer ceiling");
  assert.ok(documentsReport.documents.some((row: Record<string, any>) => row.file === "AGENTS.md"), "the guide is budgeted");
  const guideRow = documentsReport.documents.find((row: Record<string, any>) => row.file === "AGENTS.md");
  assert.ok(guideRow.machine > 0 && guideRow.prose > 0, "the guide's report splits its machine region from its prose");
});

const GUIDE_FIXTURE = [
  "# AGENTS.md",
  "",
  "## Deep references",
  "",
  "- a row",
  "",
  "```text",
  "normalizer-inventory@1",
  "step | kind | side",
  "```",
  "",
  "```text",
  "normative-surfaces@1",
  "surface | file | grammar | machine | must-name",
  "```",
  "",
  "```text",
  "rendered-facts@1",
  "surface | claim | machine | rule",
  "```",
  "",
].join(String.fromCharCode(10));

const documentsFixture = (setup: (fixture: string, files: Record<string, any>) => void): string => {
  const fixture = mktemp("agentic-context-documents-");
  fs.mkdirSync(path.join(fixture, "docs/workflow"), { recursive: true });
  fs.mkdirSync(path.join(fixture, "scripts"), { recursive: true });
  fs.mkdirSync(path.join(fixture, "skills"), { recursive: true });
  const files: Record<string, any> = {
    "AGENTS.md": { linesMax: 20, proseLinesMax: 8, estimateMax: 400, machineBlocks: ["normalizer-inventory@1", "normative-surfaces@1", "rendered-facts@1"], machineLines: 14 },
    "docs/workflow/REFERENCE.md": { linesMax: 10, estimateMax: 200 },
  };
  setup(fixture, files);
  const manifest = { schemaVersion: 1, referenceDepth: 1, defaults: {}, skills: {}, documents: { requiredFiles: ["AGENTS.md"], files } };
  fs.writeFileSync(path.join(fixture, "docs/workflow/SKILL_CONTEXT_BUDGETS.json"), JSON.stringify(manifest));
  return fixture;
};

const runDocuments = (fixture: string) => spawnSync(process.execPath, [BIN, "skill-context", "--root", fixture, "--documents"], { encoding: "utf8", cwd: repoRoot });

// the fixture itself is green, so every refusal below is the mutation and nothing else
{
  const fixture = documentsFixture((root, files) => {
    fs.writeFileSync(path.join(root, "AGENTS.md"), GUIDE_FIXTURE);
    fs.writeFileSync(path.join(root, "docs/workflow/REFERENCE.md"), "# Reference" + String.fromCharCode(10));
    files["docs/workflow/REFERENCE.md"].linesMax = 2;
  });
  try {
    const result = runDocuments(fixture);
    assert.equal(result.status, 0, result.stderr + result.stdout);
    assert.match(result.stdout, /PASS context documents/);
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
}

// an over-budget document is refused by name
{
  const fixture = documentsFixture((root, files) => {
    fs.writeFileSync(path.join(root, "AGENTS.md"), GUIDE_FIXTURE + "one more line" + String.fromCharCode(10));
    fs.writeFileSync(path.join(root, "docs/workflow/REFERENCE.md"), "# Reference" + String.fromCharCode(10));
    files["docs/workflow/REFERENCE.md"].linesMax = 1;
  });
  try {
    const result = runDocuments(fixture);
    assert.notEqual(result.status, 0, "an over-budget guide-layer document fails closed");
    assert.match(result.stderr, /AGENTS\.md: lines \d+ > 20/, "the refusal names the file and its ceiling");
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
}

// a declared document that is missing fails closed instead of being skipped
{
  const fixture = documentsFixture((root, files) => {
    fs.writeFileSync(path.join(root, "AGENTS.md"), GUIDE_FIXTURE);
    files["docs/workflow/REFERENCE.md"].linesMax = 2;
  });
  try {
    const result = runDocuments(fixture);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /declared document is missing/);
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
}

// a guide missing one of its machine blocks is a defect, and the prose split is refused
{
  const fixture = documentsFixture((root) => {
    fs.writeFileSync(path.join(root, "AGENTS.md"), GUIDE_FIXTURE.replace("rendered-facts@1", "not-the-marker"));
    fs.writeFileSync(path.join(root, "docs/workflow/REFERENCE.md"), "# Reference" + String.fromCharCode(10));
  });
  try {
    const result = runDocuments(fixture);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /machine blocks .* are not all present/);
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
}

// the machine region is pinned exactly: a prose line that moves inside it is a mismatch
{
  const fixture = documentsFixture((root, files) => {
    fs.writeFileSync(path.join(root, "AGENTS.md"), GUIDE_FIXTURE);
    fs.writeFileSync(path.join(root, "docs/workflow/REFERENCE.md"), "# Reference" + String.fromCharCode(10));
    files["AGENTS.md"].machineLines = 3;
  });
  try {
    const result = runDocuments(fixture);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /machine-table lines .* != the declared 3/);
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
}

// A versioned block pinned by its own line count (issue #645 S6). The guide's
// always-loaded laws table lives among prose sections, so its pin is its own
// reading: one added row is a manifest edit with a reason, never silent growth.
const PINNED_SECTION = [
  "## Inviolable rules",
  "",
  "The laws no session may violate.",
  "",
  "```text",
  "inviolable-rules@1",
  "rule | statement | owner | state",
  "IR1-example | a law the guide carries | AGENTS.md | soft-by-design: a reason recorded as prose",
  "```",
  "",
].join(String.fromCharCode(10));

const pinnedFixture = (section: string, pin: number): string =>
  documentsFixture((root, files) => {
    fs.writeFileSync(path.join(root, "AGENTS.md"), GUIDE_FIXTURE + section);
    fs.writeFileSync(path.join(root, "docs/workflow/REFERENCE.md"), "# Reference" + String.fromCharCode(10));
    files["docs/workflow/REFERENCE.md"].linesMax = 2;
    files["AGENTS.md"].linesMax = 60;
    files["AGENTS.md"].proseLinesMax = 40;
    files["AGENTS.md"].estimateMax = 2000;
    files["AGENTS.md"].blockLines = { "inviolable-rules@1": pin };
  });

// the pinned block at its declared size passes
{
  const fixture = pinnedFixture(PINNED_SECTION, 5);
  try {
    const result = runDocuments(fixture);
    assert.equal(result.status, 0, result.stderr + result.stdout);
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
}

// one line more than the pin is refused by name, with both counts
{
  const fixture = pinnedFixture(PINNED_SECTION, 4);
  try {
    const result = runDocuments(fixture);
    assert.notEqual(result.status, 0, "a block above its pin fails closed");
    assert.match(result.stderr, /block "inviolable-rules@1" has 5 lines != the declared 4/);
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
}

// a declared pin whose block the guide does not carry is refused, never skipped
{
  const fixture = pinnedFixture("", 5);
  try {
    const result = runDocuments(fixture);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /block "inviolable-rules@1" is missing/);
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
}

console.log("PASS context checker: nested, missing, unreachable, heading, budget, argument, route, route-reference, duplicate-key and guide-layer failures rejected");
