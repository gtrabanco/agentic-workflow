// test-obligation: protects=src/emitter.ts obligations=contract

/**
 * emit.test.ts — the synthetic contract-only suite of the `happy-path-only`
 * scratch fixture (AC4): it exercises the happy path of `emitter.ts`, whose
 * refusal codes are the live failure surface the standard fires on.
 *
 * The suite sits at `<fixture>/tests/emit.test.ts` and protects the one
 * module the fixture ships beside it: `src/emitter.ts`. The estate reader
 * resolves `protects=` against the measured root, so the fixture root is
 * `packages/agentic-workflow/test/fixtures/estate-happy-path` and the
 * protected path is relative to it.
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import { emit } from "../src/emitter.ts";

test("emit: a value is emitted with its prefix", () => {
  assert.equal(emit("ok"), "emitted:ok");
});
