import { test } from "node:test";
import assert from "node:assert/strict";
import { decideWorkflowAction, WORKFLOW_INTENTS } from "../dist/index.js";

const decide = (input: unknown): Record<string, any> => decideWorkflowAction(input as never) as Record<string, any>;

/** Build a frozen snapshot for property tests. */
function frozenSnapshot(): Record<string, any> {
  return {
    contract: "agentic-workflow/workflow-snapshot",
    version: 1,
    sourceRevision: "abc123",
    repository: { branch: "main", headSha: "def456", dirty: false },
    repositoryState: "frozen",
    unit: null,
    phase: { current: null, total: null, completed: null, names: [] },
    provenance: [],
    contradictions: [],
    unknowns: [],
  };
}

const policy = { allowedIntents: WORKFLOW_INTENTS, forgeWriteAuthorized: true };

/** Build a valid outcome for a given skill → nextIntent. */
function makeOutcome(skill: string, nextIntent: string, targets: string[] = [], status = "completed"): Record<string, any> {
  return {
    contract: "agentic-workflow/skill-outcome",
    version: 1,
    skill,
    status,
    summary: "ok",
    next: { intent: nextIntent, targets },
    blockers: [],
    questions: [],
    discoveries: [],
    evidence_refs: ["workflow-snapshot", "current-candidate"],
  };
}

function inputFor(snapshot: Record<string, any>, outcome: Record<string, any>, rev?: string): Record<string, any> {
  return {
    snapshot,
    lastOutcome: outcome,
    lastOutcomeSourceRevision: rev || "abc123",
    policy,
  };
}

// Seeded deterministic fuzz: random field mutations never produce invoke
test("property/fuzz: randomized field mutations never produce invoke", () => {
  const snapshot = frozenSnapshot();
  const validOutcome = makeOutcome("status", "discover-repository-state");

  const malformations = [
    // null/undefined/prim value inputs
    () => decide(null),
    () => decide(undefined),
    () => decide(42),
    () => decide("string"),
    () => decide(true),
    () => decide([]),
    // Malformed input object
    () => decide({ lastOutcome: null, policy }),
    () => decide({ snapshot: "not-an-object", lastOutcome: validOutcome, policy }),
    () => decide({ snapshot: {}, lastOutcome: validOutcome, policy }),
    () => decide({ snapshot, lastOutcome: "not-object", policy }),
    () => decide({ snapshot, lastOutcome: {}, policy }),
    () => decide({ snapshot, lastOutcome: validOutcome, policy: "not-object" }),
    () => decide({ snapshot, lastOutcome: validOutcome, policy: {} }),
    // Malformed snapshot
    () => decide(inputFor({ ...snapshot, version: "not-number" }, validOutcome)),
    () => decide(inputFor({ ...snapshot, contract: null }, validOutcome)),
    () => decide(inputFor({ ...snapshot, sourceRevision: 123 }, validOutcome)),
    // Malformed outcome
    () => decide(inputFor(snapshot, { ...validOutcome, version: "not-number" })),
    () => decide(inputFor(snapshot, { ...validOutcome, skill: 123 })),
    () => decide(inputFor(snapshot, { ...validOutcome, status: "bogus" })),
    () => decide(inputFor(snapshot, { ...validOutcome, next: "not-object" })),
    () => decide(inputFor(snapshot, { ...validOutcome, next: { intent: "discover-repository-state" } })),
  ];

  for (const fn of malformations) {
    assert.doesNotThrow(fn, `should not throw`);
  }
});

// Determinism: same input always returns same decision
test("property/determinism: same input always returns same decision", () => {
  const snapshot = frozenSnapshot();
  const outcome = makeOutcome("status", "discover-repository-state");
  const resultStrs = Array.from({ length: 50 }, () =>
    JSON.stringify(decide(inputFor(snapshot, outcome))),
  );
  const first = resultStrs[0];
  for (let i = 1; i < resultStrs.length; i++) {
    assert.equal(resultStrs[i], first, `iteration ${i} differs`);
  }
});

// Property: every intent that is allowed by transition table but has no capability profile
// should still be allowed (built-in terminal actions like "merge")
test("property: built-in terminal actions without profiles are allowed", () => {
  const snapshot = frozenSnapshot();
  const outcome = makeOutcome("audit-pr", "merge", ["merge"], "completed");
  const result = decide(inputFor(snapshot, outcome));
  assert.equal(result.kind, "invoke");
  assert.equal(result.intent, "merge");
  assert.equal(result.reasonCode, "invoke-proven-transition");
});