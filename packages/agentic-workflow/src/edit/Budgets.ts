/**
 * Budgets — ceiling rebase for budget tables.
 *
 * Refuses to shrink without a declared growth source.
 * Operations validate post-state and emit receipts.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

// ── Helpers ──────────────────────────────────────────────────────────────

function sha256(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function shaPrefix(hex: string): string {
  return hex.slice(0, 8);
}

function makeReceipt(
  service: string,
  op: string,
  path: string,
  schema: string,
  before: string,
  after: string,
  ok: boolean,
): { service: string; op: string; path: string; schema: string; before: string; after: string; ok: boolean } {
  return { service, op, path, schema, before, after, ok };
}

// ── Public API ───────────────────────────────────────────────────────────

/**
 * ceilingRebase(budgetFile, route, estimateMax, linesMax, growthSource)
 *
 * Rebases the ceiling values for a budget route.  If either value would
 * shrink (i.e., the new value is less than the existing value in the file),
 * a non-empty growthSource string is required and must be written into the
 * route's `sources` object.
 *
 * budgetFile is the absolute path to the budget JSON file.
 * route is the route name (e.g. "execute-phase").
 * estimateMax is the new estimate-max value (number).
 * linesMax is the new lines-max value (number).
 * growthSource is the declared reason for shrinkage (required if shrinking).
 *
 * The budget file is a JSON file with a structure like:
 * { "routes": { "<route>": { "estimateMax": N, "linesMax": N, "sources": {} } } }
 *
 * Returns a receipt with ok: false if shrinking without a growth source
 * (refusal — nothing is written).  ok: true on success.
 *
 * For SDK callers that want throw semantics on shrink: check receipt.ok === false.
 */
interface BudgetRoute {
  estimateMax?: number;
  linesMax?: number;
  routeEstimateMax?: number;
  routeLinesMax?: number;
  sources?: Record<string, unknown>;
  [key: string]: unknown;
}

export function ceilingRebase(
  budgetFile: string,
  route: string,
  estimateMax: number | undefined,
  linesMax: number | undefined,
  growthSource: string | undefined,
  { routeEstimateMax, routeLinesMax }: { routeEstimateMax?: number; routeLinesMax?: number } = {},
) {
  const content = readFileSync(budgetFile, "utf8");
  const beforeHash = sha256(content);

  const data = JSON.parse(content) as { routes?: Record<string, BudgetRoute> };
  const routeData = data.routes?.[route];

  if (!routeData) {
    throw new Error(`Budget route "${route}" not found`);
  }

  // The route's own shape decides which keys are live: a route carrying the
  // checker-consumed `routeEstimateMax`/`routeLinesMax` pair refuses the
  // scalar pair — writing `estimateMax` there was the triage's silent no-op
  // (issue #498 finding 2: `ok: true` with nothing the reader consumes).
  const routeKeyShape = routeData.routeEstimateMax !== undefined || routeData.routeLinesMax !== undefined;
  if (routeKeyShape && (estimateMax !== undefined || linesMax !== undefined)) {
    throw new Error(
      `Budget route "${route}" carries routeEstimateMax/routeLinesMax — rebase with routeEstimateMax/routeLinesMax (the route checker reads them); estimateMax/linesMax are dead keys here`,
    );
  }

  const estimateRef = routeData.estimateMax ?? Infinity;
  const linesRef = routeData.linesMax ?? Infinity;
  const routeEstimateRef = routeData.routeEstimateMax ?? Infinity;
  const routeLinesRef = routeData.routeLinesMax ?? Infinity;

  // Check for shrinkage — both shapes, same rule
  const estimateShrinks = estimateMax !== undefined && estimateMax < estimateRef;
  const linesShrinks = linesMax !== undefined && linesMax < linesRef;
  const routeEstimateShrinks = routeEstimateMax !== undefined && routeEstimateMax < routeEstimateRef;
  const routeLinesShrinks = routeLinesMax !== undefined && routeLinesMax < routeLinesRef;

  if ((estimateShrinks || linesShrinks || routeEstimateShrinks || routeLinesShrinks) && (!growthSource || growthSource.trim() === "")) {
    // Refuse shrinkage without a growth source — return fail receipt
    return makeReceipt(
      "budgets",
      "ceilingRebase",
      budgetFile,
      "budgets-table@1",
      shaPrefix(beforeHash),
      shaPrefix(beforeHash),
      false,
    );
  }

  // Apply the rebase
  if (estimateMax !== undefined) routeData.estimateMax = estimateMax;
  if (linesMax !== undefined) routeData.linesMax = linesMax;
  if (routeEstimateMax !== undefined) routeData.routeEstimateMax = routeEstimateMax;
  if (routeLinesMax !== undefined) routeData.routeLinesMax = routeLinesMax;

  // Record the growth source if provided
  if (growthSource) {
    routeData.sources = routeData.sources || {};
    routeData.sources.ceilingRebase = growthSource;
  }

  const newContent = JSON.stringify(data, null, 2);
  writeFileSync(budgetFile, newContent, "utf8");
  const afterHash = sha256(newContent);

  return makeReceipt(
    "budgets",
    "ceilingRebase",
    budgetFile,
    "budgets-table@1",
    shaPrefix(beforeHash),
    shaPrefix(afterHash),
    true,
  );
}