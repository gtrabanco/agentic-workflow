// plan-ledger-guard.test.ts — issue #842 S4/S8: the ceremony guard over
// unit-doc writes that carry plan outputs with no ledger home.
//
// The obligations rule is enforced at plan close (`unit-doc validate`) and at
// push (`local-gate`), but a session can still write a plan-done document and
// never run either. This guard is the write-time answer: it fires on the write
// that leaves plan outputs with no ledger home and states the reason and the
// repair command. It is `ask`-first like its siblings, and — because a
// `tool_call` has no question path — `ask` answers as `deny`; what keeps a
// design-stage write silent is the due-condition, not the disposition.
//
// Pi-free on purpose (the receipt guard's shape): the caller hands in the bytes,
// so the whole decision is testable with no session.

import { test } from "node:test";
import assert from "node:assert/strict";
import { GUARD_NAMES, normalizeGuard } from "@gtrabanco/agentic-workflow-schema";

import { planLedgerGuard } from "@gtrabanco/pi-core/guards/plan-ledger";

const SLUG = "2999-plan-ledger";
const DOC = `docs/features/${SLUG}/SPEC.md`;
const FIX_DOC = `docs/fix/${SLUG}/SPEC.md`;

const LEDGER_HEADER =
  "| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |";
const LEDGER = `${LEDGER_HEADER}\n|---|---|---|---|---|---|---|---|---|\n| O1 | S1 | the plan declares its obligations | P1 | P1 | unit-lane:plan | \`bun test\` | the suite line | planned |\n`;

const TRIAGE_BLOCK =
  "```text\nTRIAGE — 2999-plan-ledger (fix)\nSteps: plan, implement\nSkipped: release: not a feature\nBudget: strong\n```\n";

/** A design-stage document: both headings present, no plan to speak of. */
const designStage = () => "# 2999 — fixture\n\n## Tasks\n\nFill this in.\n\n## Triaged steps\n\n> Paste the block.\n";

/** A plan-done document; `ledger` decides whether it resolves a ledger home. */
const planDone = ({ ledger = false }: { ledger?: boolean } = {}) =>
  `# 2999 — fixture\n\n## Tasks\n\n- P1 — cut the ledger (validator: \`bun test\` exits 0)\n\n${ledger ? `## Evidence\n\n### Obligations\n\n${LEDGER}\n` : ""}## Triaged steps\n\n${TRIAGE_BLOCK}`;

const write = (overrides: Record<string, unknown> = {}) => ({
  toolName: "write",
  path: DOC,
  current: null,
  content: planDone(),
  separateLedgerText: null,
  ...overrides,
});

test("#842 S8: planLedger is a published guard name and resolves through the config", () => {
  assert.ok(GUARD_NAMES.includes("planLedger"), `planLedger is in the published vocabulary: ${GUARD_NAMES.join(", ")}`);
  assert.equal(normalizeGuard({ default: "deny" }).planLedger, "deny", "the guard falls back to the global default");
  assert.equal(normalizeGuard({ planLedger: { mode: "allow" } }).planLedger, "allow", "its own entry overrides the default");
});

test("#842 S4: a plan-done write with no ledger home is refused, with the reason and the repair command", () => {
  const decision = planLedgerGuard(write() as never);
  assert.equal(decision.block, true, "the write leaves a plan with no obligations behind it");
  assert.match(decision.reason ?? "", /obligation ledger/i, "the reason names what is missing");
  assert.match(decision.reason ?? "", new RegExp(`unit-doc ${SLUG} validate`), "the reason carries the exact repair command");
  assert.match(decision.reason ?? "", /planning-obligations\.md/, "the reason names the other home it may use");
});

test("#842 S4: the same write passes once the document carries the embedded ledger", () => {
  assert.deepEqual(planLedgerGuard(write({ content: planDone({ ledger: true }) }) as never), { block: false });
});

test("#842 S4: the same write passes when the unit's separate ledger file resolves", () => {
  assert.deepEqual(planLedgerGuard(write({ separateLedgerText: LEDGER }) as never), { block: false });
});

test("#842 S8: a design-stage write never fires — the due-condition is the plan, not the headings", () => {
  assert.deepEqual(planLedgerGuard(write({ content: designStage() }) as never), { block: false }, "no plan output, no ceremony owed");
});

test("#842 S4: the fix tree is guarded too", () => {
  const decision = planLedgerGuard(write({ path: FIX_DOC }) as never);
  assert.equal(decision.block, true, "a fix unit owes the same ledger");
});

test("#842 S4: an edit whose result is plan-done with no ledger is refused", () => {
  const current = planDone()
    .replace("## Tasks\n", "## Tasks\n\n- P2 — second phase (validator: `bun test` exits 0)\n");
  // The edit turns a ledger-bearing document into one with no ledger home.
  const decision = planLedgerGuard({
    toolName: "edit",
    path: DOC,
    current: planDone({ ledger: true }),
    edits: [{ oldText: `## Evidence\n\n### Obligations\n\n${LEDGER}\n`, newText: "" }],
    separateLedgerText: null,
  });
  assert.equal(decision.block, true, `an edit that removes the ledger is the same defect: ${JSON.stringify(decision)}`);
  assert.match(decision.reason ?? "", /unit-doc .* validate/);
  void current;
});

test("#842 S4: an edit that cannot be applied is left to the tool, never refused by the guard", () => {
  const decision = planLedgerGuard({
    toolName: "edit",
    path: DOC,
    current: designStage(),
    edits: [{ oldText: "text that is not there", newText: "anything" }],
    separateLedgerText: null,
  });
  assert.equal(decision.block, false, "a failing match is the edit tool's refusal, not this guard's");
  assert.equal(decision.reason, undefined, "a pass carries no reason");
});

test("#842 S4: a write outside a unit doc is never inspected", () => {
  assert.deepEqual(planLedgerGuard(write({ path: "packages/app/src/index.ts", content: "export {};\n" }) as never), { block: false });
  assert.deepEqual(planLedgerGuard(write({ path: `docs/features/${SLUG}/notes.md`, content: planDone() }) as never), { block: false });
});

test("#842 S8: the disposition decides — allow stands the guard down, deny and ask both refuse", () => {
  assert.deepEqual(planLedgerGuard(write() as never, "allow"), { block: false }, "allow is the operator's opt-out");
  assert.equal(planLedgerGuard(write() as never, "deny").block, true, "deny refuses without asking");
  assert.equal(planLedgerGuard(write() as never, "ask").block, true, "a tool call has no question path, so ask answers as deny");
});
