// test-obligation: protects=packages/toy/src/emitter.ts obligations=contract

/**
 * emit.test.ts — the synthetic contract-only suite of the `happy-path-only`
 * scratch fixture (AC4). The fixture root is the directory that contains it
 * (`tests/fixtures/happy-path/`): its `emit.test.ts` declares only the
 * `contract` obligation while the module it protects (`packages/toy/src/emitter.ts`) carries
 * a live refusal surface, so `test-obligation-tags --estate --root <that dir>`
 * fires `happy-path-only` on the suite's row.
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import { emit } from "../packages/toy/src/emitter.ts";

test("emit: a value is emitted with its prefix", () => {
  assert.equal(emit("ok"), "emitted:ok");
});
