import { test } from "node:test";
import assert from "node:assert/strict";

import { FIX_DEBT_FINDING_CLASSES } from "../dist/index.js";

// Issue #1162 S6: the standing-red debt counter's finding class. A gate red
// whose failed test id repeats past N consecutive runs answers the typed
// `fix-debt` finding; the vocabulary's one home is this package
// (`vocabulary-residency@1`), and the crate's `gate-receipt/debt` imports it.
test("FIX_DEBT_FINDING_CLASSES publishes the fix-debt finding class, and nothing else", () => {
  assert.deepEqual([...FIX_DEBT_FINDING_CLASSES], ["fix-debt"]);
});

test("FIX_DEBT_FINDING_CLASSES is a frozen, unique, slug-shaped closed set", () => {
  assert.equal(Object.isFrozen(FIX_DEBT_FINDING_CLASSES), true, "the published vocabulary is frozen");
  assert.equal(new Set(FIX_DEBT_FINDING_CLASSES).size, FIX_DEBT_FINDING_CLASSES.length, "no duplicate member");
  for (const token of FIX_DEBT_FINDING_CLASSES) {
    assert.match(token, /^[a-z][a-z0-9-]*$/u, `member ${token} is a lowercase slug`);
  }
});
