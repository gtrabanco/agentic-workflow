import { test } from "node:test";
import assert from "node:assert/strict";

import { REVIEW_TOPOLOGY_MARKERS } from "../dist/index.js";

// Issue #1162 S1·F: the review receipt's degraded-inline topology marker. A
// review run whose finder sessions degraded past the half threshold carries
// this marker on its receipt; its absence means the run was full-strength. The
// vocabulary's one home is this package (`vocabulary-residency@1`); the crate's
// `review-receipt` imports it and renders the exact bytes the consumer reads.
test("REVIEW_TOPOLOGY_MARKERS publishes the degraded-inline marker, and nothing else", () => {
  assert.deepEqual([...REVIEW_TOPOLOGY_MARKERS], ["degraded-inline"]);
});

test("REVIEW_TOPOLOGY_MARKERS is a frozen, unique, slug-shaped closed set", () => {
  assert.equal(Object.isFrozen(REVIEW_TOPOLOGY_MARKERS), true, "the published vocabulary is frozen");
  assert.equal(new Set(REVIEW_TOPOLOGY_MARKERS).size, REVIEW_TOPOLOGY_MARKERS.length, "no duplicate member");
  for (const token of REVIEW_TOPOLOGY_MARKERS) {
    assert.match(token, /^[a-z][a-z0-9-]*$/u, `member ${token} is a lowercase slug`);
  }
});
