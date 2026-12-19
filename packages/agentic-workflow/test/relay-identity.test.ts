#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/relay/dispatch.mjs obligations=contract,failure-path

/**
 * relay-identity.test.ts — the crate composes a leg's identity (issue #963, S2/D8).
 *
 * The defect: every leg of the live 937 relay landed in a session named by
 * pi-relay's 3-field composer (`Leg ${leg} – Relay ${relayName}`), so an
 * execute leg and its coherence review were indistinguishable, neither name
 * said which tier ran, and the metadata carried no kind or tier at all.
 *
 * The contract under test (issue #963 D8, S3, S3a):
 *   - `legIdentityOf({ baton, catalog, relayName, packetPath, globalText, projectText })`
 *     composes `{ leg, kind, tier, name, metadata }` from the baton cursor and
 *     the catalog's `relay.legs` rows — the same inputs `pendingLegReference`
 *     reads, so the identity and the reference cannot drift apart;
 *   - `name` is `Leg <leg> (<kind> · <tier>) – Relay <name>` clipped to the
 *     60-char session-name budget (the width pi-web composes today), never
 *     split mid-codepoint and never left with trailing whitespace;
 *   - `metadata` is the `@jmfederico/pi-relay:workflow@1` sub-namespace shape —
 *     `{ namespace, schema, packetPath, relayName, leg, kind, tier, model,
 *     thinking }` — and never pi-relay's v1 schema (S3a: no `relayName ===
 *     basename(packetPath)` grammar, no v1 leg regex);
 *   - a packet with no pending leg resolves `null`; a pending leg whose route
 *     yields no reference is the `PassesError` refusal `pendingLegReference`
 *     already raises, never an inherit.
 *
 * Written red-first (IR4): the module exported no `legIdentityOf` when this
 * suite landed.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

const CATALOG: { catalog: { implement: { budget_tier: string } }; relay?: unknown } & Record<string, unknown> =
  JSON.parse(fs.readFileSync(new URL("../src/runner/catalog.json", import.meta.url), "utf8"));

const GLOBAL_ROUTES = JSON.stringify({
  commands: {
    "execute-phase": { model: "nan/deepseek-v4-flash", thinking: "off" },
    "review-change": { model: "anthropic/claude-opus-4-5", thinking: "high" },
  },
});

const baton = (overrides: Record<string, unknown> = {}) => ({ state: "Active", phase: "P2", nextLeg: "3", ...overrides });

const identityOf = (overrides: Record<string, unknown> = {}) =>
  legIdentityOf({
    baton: baton(),
    catalog: structuredClone(CATALOG),
    globalText: GLOBAL_ROUTES,
    relayName: "963-relay-crate-ownership",
    packetPath: ".agentic-workflow/relays/963-relay-crate-ownership",
    ...overrides,
  });

const { legIdentityOf, RELAY_IDENTITY_NAMESPACE, RELAY_SESSION_NAME_BUDGET } = await import(
  "../src/relay/dispatch.ts"
);

/** Narrow a non-null identity after the case has proven the leg pending. */
function legIdentity<T extends { leg: string | null } | null>(identity: T): asserts identity is T & NonNullable<T> {
  if (identity === null) throw new Error("expected a leg identity");
}

/* ------------------------------------------------------------ name shape */

test("identity: the name distinguishes execute from coherence-review and names the tier", () => {
  const execute = identityOf();
  legIdentity(execute);
  assert.equal(execute.leg, "3");
  assert.equal(execute.kind, "execute");
  assert.equal(execute.tier, "cheap");
  assert.equal(execute.name, "Leg 3 (execute · cheap) – Relay 963-relay-crate-ownership");

  const review = identityOf({ baton: baton({ phase: "done", nextLeg: "9" }) });
  legIdentity(review);
  assert.equal(review.kind, "coherence-review");
  assert.equal(review.tier, "strong");
  assert.equal(review.name, "Leg 9 (coherence-review · strong) – Relay 963-relay-crate-ow", "the longer kind+leg clips to the 60-char budget");
  assert.equal([...review.name].length, 60);
  assert.notEqual(execute.name, review.name, "the two leg kinds never share a session name");
});

test("identity: an over-long name is clipped to the 60-char budget, never mid-codepoint, no trailing space", () => {
  assert.equal(RELAY_SESSION_NAME_BUDGET, 60);
  const long = identityOf({ relayName: "a-very-long-relay-name-that-cannot-fit-the-budget-with-its-kind-and-tier" });
  legIdentity(long);
  const name = long.name;
  assert.equal([...name].length, 60);
  // A 60-char prefix that lands on a space drops it rather than leaving a ragged edge.
  assert.equal(name, name.trimEnd());
  assert.ok(name.startsWith("Leg 3 (execute · cheap) – Relay "), name);

  const fitting = identityOf({ relayName: "x".repeat(20) });
  legIdentity(fitting);
  const fits = fitting.name;
  assert.ok([...fits].length <= 60, `${fits} fits the budget`);
  assert.equal(fits, fits.trimEnd(), "a name at the budget is untouched");

  // A relay name carrying astral characters clips by codepoint, never by UTF-16 unit.
  const astrals = identityOf({ relayName: "🚀".repeat(40) });
  legIdentity(astrals);
  const astral = astrals.name;
  assert.equal([...astral].length, 60, "clipped by codepoint, never split mid-surrogate");
  assert.equal(astral, [...astral].join(""), "no lone surrogate survives");
});

/* --------------------------------------------------------------- metadata */

test("identity: metadata is our @jmfederico/pi-relay:workflow@1 sub-namespace, never pi-relay's v1 schema", () => {
  assert.equal(RELAY_IDENTITY_NAMESPACE, "@jmfederico/pi-relay:workflow@1");
  assert.notEqual(RELAY_IDENTITY_NAMESPACE, "@jmfederico/pi-relay@1");
  const identity = identityOf();
  legIdentity(identity);
  const { metadata } = identity;
  assert.equal(metadata.namespace, "@jmfederico/pi-relay:workflow@1");
  assert.equal(metadata.schema, 1);
  assert.equal(metadata.packetPath, ".agentic-workflow/relays/963-relay-crate-ownership");
  assert.equal(metadata.relayName, "963-relay-crate-ownership");
  assert.equal(metadata.leg, "3");
  assert.equal(metadata.kind, "execute");
  assert.equal(metadata.tier, "cheap");
  assert.equal(metadata.model, "nan/deepseek-v4-flash");
  assert.equal(metadata.thinking, "off");
  // S3a: never their v1 grammar. Their schema keys a session on the packet
  // basename and a 3-field identity — ours carries kind and tier instead.
  assert.equal(Object.hasOwn(metadata, "version"), false, "no pi-relay v1 version key");
  assert.equal(Object.hasOwn(metadata, "sessionName"), false, "no pi-relay v1 identity key");
});

test("identity: an inherit thinking level still names a concrete model and records the route's tier", () => {
  const routes = JSON.stringify({
    commands: {
      "execute-phase": { model: "nan/deepseek-v4-flash" },
      "review-change": { model: "anthropic/claude-opus-4-5" },
    },
  });
  const identity = identityOf({ globalText: routes });
  legIdentity(identity);
  const { metadata } = identity;
  assert.equal(metadata.thinking, "inherit", "the metadata carries the route's thinking verbatim (inherit is a value)");
  assert.equal(metadata.model, "nan/deepseek-v4-flash");
});

/* ------------------------------------------------------- fail-closed paths */

test("identity: a baton with no pending leg resolves null (complete, blocked, unreadable)", () => {
  assert.equal(identityOf({ baton: { state: "Complete", phase: "done", nextLeg: null } }), null);
  assert.equal(identityOf({ baton: { state: "Needs help", phase: "P2", nextLeg: "3" } }), null);
  assert.equal(identityOf({ baton: { state: "Active", phase: null, nextLeg: "3" } }), null);
});

test("identity: a pending leg with no resolvable route refuses naming the JSON path, never inherits", () => {
  assert.throws(
    () => identityOf({ globalText: null, projectText: null }),
    /\$\.commands\.execute-phase/u,
  );
});

/* ---------------------------------------------- one resolution, two readers */

test("identity: the tier resolves from the one owner, never re-derived", () => {
  const cloned = structuredClone(CATALOG);
  const first = identityOf({ catalog: cloned });
  legIdentity(first);
  assert.equal(first.tier, "cheap");
  cloned.catalog.implement.budget_tier = "strong";
  const second = identityOf({ catalog: cloned });
  legIdentity(second);
  assert.equal(second.tier, "strong", "the tier is read, never hardcoded");
  cloned.relay = undefined;
  assert.throws(() => identityOf({ catalog: cloned }), /no relay leg mapping/u, "a catalog with no relay mapping refuses");
});
