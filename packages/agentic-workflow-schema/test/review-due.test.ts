import { test } from "node:test";
import assert from "node:assert/strict";

import {
  REVIEW_DUE_KINDS,
  REVIEW_DUE_REASONS,
} from "../dist/index.js";

// Issue #753 (Q4/D2): the review_due verdict's closed vocabulary — one carrier,
// `{kind, reasons}`. `due` and `not_due` are the only kinds; a third state would
// reopen the boolean-vs-degraded split Q4 decided against. The degradation is a
// reason, never a kind: an unavailable or failed assessment is kind `not_due`
// with a named reason (AC2), never an inferred state.
test("REVIEW_DUE_KINDS publishes the two verdict kinds", () => {
  assert.deepEqual([...REVIEW_DUE_KINDS], ["due", "not_due"]);
});

// Issue #753 (Q4/D2) + unit 974 S2 (#828, D2): every reason the verdict may
// name. The two `assessment_*` codes are the unavailability receipts of #566
// B3 clause 2 — a boundary event alone must never produce kind `due`, so the
// reasons that can co-occur with `due` (escalation_line, user_ask) are
// unreachable from a boundary-only computation. `budget_threshold` is retired:
// the standard tier reviews the union diff once at close, never per slice.
test("REVIEW_DUE_REASONS publishes the closed reason set", () => {
  assert.deepEqual([...REVIEW_DUE_REASONS], [
    "assessment_missing",
    "assessment_failed",
    "escalation_line",
    "user_ask",
  ]);
});

test("the review-due vocabularies are frozen and carry no duplicate token", () => {
  for (const [name, values] of [
    ["REVIEW_DUE_KINDS", REVIEW_DUE_KINDS],
    ["REVIEW_DUE_REASONS", REVIEW_DUE_REASONS],
  ]) {
    assert.equal(Object.isFrozen(values), true, `${name} is frozen`);
    assert.equal(new Set(values).size, values.length, `${name} has no duplicate token`);
    for (const value of values) assert.match(value, /^[a-z][a-z0-9_]*$/u, `${name}:${value} is snake_case`);
  }
});
