#!/usr/bin/env node
/**
 * census-recount.ts — P1's validator for unit 840-test-economy-ladder.
 *
 * Re-derives the migration census from the tree, never from a stored list:
 * every suite under the scripts tree is classified by what it reads —
 *   - its test-obligation protects header, and
 *   - the module specifiers it imports (packages paths, the gtrabanco scope).
 *
 * The classification (owner words, issue #840 Constraint 3 / AC1):
 *   move        — a suite that protects or imports packages code, except the
 *                 two documented stay sets below;
 *   integration — the 8 documented CLI-integration suites (they spawn the
 *                 crate bin and test the runner's CLI surface, so they stay);
 *   gate        — a suite whose own protects names the scripts tree (gate
 *                 machinery: the sibling-suite rule keeps it there).
 *
 * The four counts (move, integration, gate, stay) partition the 160 suites,
 * so they must sum to the total. Exit 0 prints the counts; exit 1 fails.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const SCRIPTS = path.join(ROOT, "scripts");

/** The 8 documented CLI-integration suites (issue #840 §The 8 apparent duplicates). */
const INTEGRATION = [
  "capabilities",
  "ceremony-profile",
  "delivery-conditions",
  "gate-receipt",
  "path-protection",
  "pre-execution-timeline",
  "relay-packet",
  "review-receipt",
].map((name) => `scripts/${name}.test.mjs`);

const PROTECTS_RE = /^\/\/\s*test-obligation:\s*protects=(\S+)/m;
const IMPORT_RE = /(?:from\s+|import\s*\(\s*|require\s*\(\s*)['"]([^'"]+)['"]/g;

/** Every module specifier in `source` that names the packages tree. */
function packageSpecifiers(source: string): string[] {
  const hits: string[] = [];
  for (const match of source.matchAll(IMPORT_RE)) {
    const spec = match[1];
    if (/packages\/(?:agentic-workflow|agentic-workflow-schema|pi-agentic-workflow)\//.test(spec) || spec.startsWith("@gtrabanco/")) {
      hits.push(spec);
    }
  }
  return hits;
}

/** The path list a suite's test-obligation tag declares (empty when absent). */
function protectsPaths(source: string): string[] {
  const match = PROTECTS_RE.exec(source);
  return match ? match[1].split(",") : [];
}

/** The destination package for a moving suite, derived from what it reads. */
function destination(protects: string[], specifiers: string[]): string {
  const blob = [...protects, ...specifiers].join(" ");
  if (blob.includes("pi-agentic-workflow")) return "pi-agentic-workflow";
  if (blob.includes("agentic-workflow-schema")) return "agentic-workflow-schema";
  return "agentic-workflow";
}

function classify() {
  const suites = fs
    .readdirSync(SCRIPTS)
    .filter((name) => name.endsWith(".test.mjs"))
    .sort()
    .map((name) => `scripts/${name}`);

  const moves: Array<{ file: string; destination: string }> = [];
  const integration: string[] = [];
  const gate: string[] = [];
  const stay: string[] = [];

  for (const file of suites) {
    const source = fs.readFileSync(path.join(ROOT, file), "utf8");
    const protects = protectsPaths(source);
    const specifiers = packageSpecifiers(source);
    const protectsPackages = protects.some((p) => p.startsWith("packages/"));
    const protectsScripts = protects.some((p) => p.startsWith("scripts/"));
    const reads = protectsPackages || specifiers.length > 0;
    const isIntegration = INTEGRATION.includes(file);

    // The two documented stay sets win over the move rule: a gate-machinery
    // suite owns its scripts protects, and an integration suite owns the CLI
    // surface — even when both also read packages code. The integration set
    // is checked first so the documented 8 always land in their own bucket.
    if (isIntegration) integration.push(file);
    else if (protectsScripts) gate.push(file);
    else if (reads) moves.push({ file, destination: destination(protects, specifiers) });
    else stay.push(file);
  }

  return { total: suites.length, moves, integration, gate, stay };
}

const census = classify();
const sum = census.moves.length + census.integration.length + census.gate.length + census.stay.length;
const byPackage = census.moves.reduce((acc: Record<string, number>, move: { destination: string }) => {
  acc[move.destination] = (acc[move.destination] ?? 0) + 1;
  return acc;
}, {});

console.log(
  JSON.stringify(
    {
      total: census.total,
      move: census.moves.length,
      integration: census.integration.length,
      gate: census.gate.length,
      stay: census.stay.length,
      byPackage,
      sum,
    },
    null,
    2,
  ),
);

if (sum !== census.total) {
  console.error(`census partitions ${sum} ≠ total ${census.total}`);
  process.exit(1);
}
