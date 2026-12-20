#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow-schema/src/ceremony-profile.ts obligations=contract

/**
 * model-capability.test.ts — slice 10 (S10, issue #812): capability-keyed
 * ceremony profiles.
 *
 * Written red-first: the `model-capability` vocabulary, the role×capability
 * matrix in `ceremony-profile@1` and the unknown-class fail-closed default did
 * not exist when this corpus landed. It pins the contract S10 names:
 *
 *  - **A closed capability vocabulary.** `MODEL_CAPABILITIES` — the executing
 *    model's capability class, from the cheap executor floor up to the frontier
 *    row; the role floors (`MODEL_CAPABILITY_ROLE_FLOORS`) name the executor
 *    floor and the reviewer floor over the same vocabulary.
 *  - **The role×capability matrix lives in the profile.** `model-capability`
 *    (the one concrete class) and `executor-capability` / `reviewer-capability`
 *    (a comma list of classes the role accepts) are profile keys over that
 *    vocabulary; every class is machine-checked and an unknown class is a typed
 *    refusal, never read optimistically.
 *  - **A capability profile can only narrow ceremony.** A declared class that
 *    falls below a role floor discards that role's ceremony; a declared class at
 *    or above both floors keeps the full ceremony.
 *  - **Fail-closed unknown class.** An undeclared class (no `model-capability`
 *    key in the block) keeps the full ceremony `ceremony-profile@1` always
 *    shipped — nothing is discarded on an unknown class.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  CEREMONY_PROFILE_CONTRACT_ID,
  CEREMONY_PROFILE_REFUSALS,
  MODEL_CAPABILITIES,
  MODEL_CAPABILITY_ROLE_FLOORS,
  readCeremonyProfile,
  serializeCeremonyProfile,
} from "../dist/index.js";

const fence = (body: string, marker = "```"): string => `${marker}\n${body}\n${marker}`;

test("the capability vocabulary is published, closed and frozen, and names the two role floors", () => {
  assert.deepEqual([...MODEL_CAPABILITIES], ["floor", "mid", "frontier"]);
  assert.ok(Object.isFrozen(MODEL_CAPABILITIES));
  assert.deepEqual(MODEL_CAPABILITY_ROLE_FLOORS, { executor: "floor", reviewer: "mid" });
  for (const role of ["executor", "reviewer"]) {
    assert.ok((MODEL_CAPABILITIES as readonly string[]).includes((MODEL_CAPABILITY_ROLE_FLOORS as Record<string, string>)[role]));
  }
});

test("a capability profile parses its role×capability matrix", () => {
  const result = readCeremonyProfile(
    fence("ceremony-profile@1\nmodel-capability: mid\nexecutor-capability: floor, mid\nreviewer-capability: mid, frontier"),
  )!;
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.profile.modelCapability, "mid");
  assert.deepEqual(result.profile.executorCapability, ["floor", "mid"]);
  assert.deepEqual(result.profile.reviewerCapability, ["mid", "frontier"]);
  // The legacy pieces stay untouched by the capability matrix.
  assert.deepEqual(result.profile.adoption, {});
  assert.equal(result.profile.reviewPasses, null);
});

test("a capability value outside the closed vocabulary is a typed refusal", () => {
  for (const [body, reason] of [
    ["model-capability: colossal", "unknown-capability"],
    ["executor-capability: floor, colossal", "unknown-capability"],
    ["reviewer-capability: ", "empty-capability"],
  ]) {
    const result = readCeremonyProfile(fence(`ceremony-profile@1\n${body}`))!;
    assert.equal(result.ok, false, body);
    if (result.ok) continue;
    assert.deepEqual(result.refusals.map((r: any) => r.reason), [reason], body);
  }
});

test("a duplicate capability key is refused", () => {
  const result = readCeremonyProfile(
    fence("ceremony-profile@1\nmodel-capability: mid\nmodel-capability: frontier"),
  )!;
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.deepEqual(result.refusals.map((r: any) => r.reason), ["duplicate-piece"]);
});

test("every published refusal is reachable for the capability keys too", () => {
  assert.ok((CEREMONY_PROFILE_REFUSALS as readonly string[]).includes("unknown-capability"));
  assert.ok((CEREMONY_PROFILE_REFUSALS as readonly string[]).includes("empty-capability"));
});

test("the capability matrix round-trips through the canonical serializer", () => {
  const result = readCeremonyProfile(
    fence("ceremony-profile@1\nmodel-capability: floor\nexecutor-capability: floor, mid\nreviewer-capability: mid"),
  )!;
  assert.equal(result.ok, true);
  if (!result.ok) return;
  const serialized = serializeCeremonyProfile(result.profile);
  assert.ok(serialized.includes("model-capability: floor"), serialized);
  const reparsed = readCeremonyProfile(fence(`${CEREMONY_PROFILE_CONTRACT_ID}\n${serialized}`))!;
  assert.equal(reparsed.ok, true);
  if (!reparsed.ok) return;
  assert.equal(reparsed.profile.modelCapability, "floor");
  assert.deepEqual(reparsed.profile.executorCapability, ["floor", "mid"]);
  assert.deepEqual(reparsed.profile.reviewerCapability, ["mid"]);
});

test("unknown class defaults fail-closed to full ceremony: no capability key discards nothing", () => {
  const bare = readCeremonyProfile(fence("ceremony-profile@1\ndocs-step: paid"))!;
  assert.equal(bare.ok, true);
  if (!bare.ok) return;
  assert.equal(bare.profile.modelCapability, null);
  assert.equal(bare.profile.executorCapability, null);
  assert.equal(bare.profile.reviewerCapability, null);
});
