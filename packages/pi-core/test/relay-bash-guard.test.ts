#!/usr/bin/env node
// test-obligation: protects=packages/pi-core/src/guards/relay-bash-guard.ts obligations=contract,failure-path,boundary,determinism

/**
 * relay-bash-guard.test.ts — the L2 bash pre-filter for relay packet writes
 * (issue #1037 S1/S2/S6/S8, obligations O1–O3, O10).
 *
 * The defect this closes: `relayCompleteGuard` (issue #1016, PR #1034) refuses a
 * `write`/`edit` that would leave a packet's `status.md` at `State: Complete`
 * while `relay check` reports a fault, and the write/edit channel is the only
 * one it reads. A shell call — `sed -i`, a redirect, `tee`, `truncate`, `cp` —
 * reaches the same file with no guard in front of it. This module is the
 * closed-pattern pre-filter: it fires only on the published direct-write
 * patterns aimed at a guarded packet path, refuses with the consent-gated
 * wording naming the repair (`runner relay check <slug>`), and never parses a
 * shell grammar beyond that pattern set.
 *
 * Written red-first (IR4): the module does not exist when this suite lands.
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  RELAY_BASH_WRITE_PATTERNS,
  RELAY_PACKET_GUARD_TEMPLATE,
  relayBashGuard,
  relayGuardFailure,
  relayGuardQuestion,
} from "@gtrabanco/pi-core/guards/relay-bash-guard";

const SLUG = "1037-toy-packet";
const PACKET = `.agentic-workflow/relays/${SLUG}`;
const STATUS = `${PACKET}/status.md`;
const CHARTER = `${PACKET}/charter.md`;
const LOG = `${PACKET}/log.md`;
const DECISIONS = `${PACKET}/decisions.md`;
const OTHER = `docs/fix/${SLUG}/SPEC.md`;

const call = (command: string, overrides: Record<string, unknown> = {}) => ({
  toolName: "bash",
  command,
  cwd: "/repo",
  ...overrides,
});

/* ------------------------------------------------------------ S1 — trigger */

test("S1 — `sed -i` aimed at a packet status.md triggers, naming the repair and the fault", () => {
  const decision = relayBashGuard(call(`sed -i 's/State: Active/State: Complete/' ${STATUS}`));
  assert.equal(decision.trigger, true, JSON.stringify(decision));
  assert.equal(decision.slug, SLUG);
  assert.deepEqual(decision.paths, [STATUS]);
  assert.equal(decision.pattern, "sed-i");
  assert.match(decision.refusal ?? "", new RegExp(`runner relay check ${SLUG}`), "the refusal names the repair command");
  assert.match(decision.refusal ?? "", /status\.md/, "the refusal names the guarded surface");
});

test("S1 — every direct-write pattern class in the closed set triggers on a packet path", () => {
  const cases: Array<[string, string]> = [
    ["redirect", `echo x > ${STATUS}`],
    ["append", `printf 'x' >> ${STATUS}`],
    ["tee", `printf 'x' | tee ${LOG}`],
    ["truncate", `truncate -s 0 ${CHARTER}`],
    ["cp", `cp /tmp/x ${DECISIONS}`],
  ];
  for (const [pattern, command] of cases) {
    const decision = relayBashGuard(call(command));
    assert.equal(decision.trigger, true, `${command}: ${JSON.stringify(decision)}`);
    assert.equal(decision.pattern, pattern, `${command} resolves to the ${pattern} pattern`);
    assert.match(decision.refusal ?? "", new RegExp(`runner relay check ${SLUG}`), command);
  }
  assert.deepEqual(
    RELAY_BASH_WRITE_PATTERNS.map((entry) => entry.id).sort(),
    ["append", "cp", "redirect", "sed-i", "tee", "truncate"],
    "the published closed pattern set",
  );
});

test("S1 — a directory path is never a direct target, so a directory copy passes", () => {
  const decision = relayBashGuard(call(`cp -r /tmp/packets ${PACKET}`));
  assert.equal(decision.trigger, false, JSON.stringify(decision));
});

test("S1/S6 — unrecognized commands never trigger — no shell parsing beyond the closed pattern set", () => {
  for (const command of [
    `cat ${STATUS}`,
    `grep -n Complete ${STATUS}`,
    `rg Complete ${STATUS}`,
    `ls ${STATUS}`,
    `git status -- ${STATUS}`,
    `printf 'a b' | tr a b`,
  ]) {
    assert.equal(relayBashGuard(call(command)).trigger, false, command);
  }
});

test("S1/S6 — commands outside the closed set never trigger: a redirect inside a pattern and a bare word before it do not reach the filter", () => {
  // `> ${STATUS}` is preceded by an unclosed quote or inside a comment, so it is
  // not a direct-write pattern; a word before the command name changes neither.
  assert.equal(relayBashGuard(call(`sort -o ${STATUS}`)).trigger, false, "sort -o is not in the closed set");
  assert.equal(relayBashGuard(call(`dd if=/tmp/a of=${STATUS}`)).trigger, false, "dd is out of the closed set");
});

/* ---------------------------------------------------- S1 — consent refusal */

test("S1/S5 — the refusal is consent-gated, names the question, its options and where the answer lands", () => {
  const decision = relayBashGuard(call(`sed -i 's/a/b/' ${STATUS}`));
  const refusal = decision.refusal ?? "";
  assert.match(refusal, /relay packet write refused/i, "named refusal");
  assert.match(refusal, new RegExp(`runner relay check ${SLUG}`), "the repair command");
  assert.match(refusal, /allow/i, "names the option that proceeds");
  assert.match(refusal, /decline|refuse/i, "names the option that stops");
  assert.match(refusal, /relays?\//i, "names where the answer lands");
});

test("S5 — the finding carries the written question, options and answer route", () => {
  const question = relayGuardQuestion(call(`echo x >> ${LOG}`));
  assert.ok(question !== null, "a trigger carries a written question");
  assert.match(question!.question, /relay packet write/i);
  assert.deepEqual(question!.options, ["allow", "decline"]);
  assert.match(question!.answerRoute, new RegExp(PACKET));
});

/* ------------------------------------------- S8 / S6 — the excluded classes */

test("S8 — a destructive command on a non-packet path never reaches the filter", () => {
  assert.equal(relayBashGuard(call("rm -rf /")).trigger, false);
  assert.equal(relayBashGuard(call(`rm -rf ${SLUG}`)).trigger, false);
  assert.equal(relayBashGuard(call(`echo x > ${OTHER}`)).trigger, false);
  assert.equal(relayBashGuard(call(`sed -i 's/a/b/' packages/app/src/index.ts`)).trigger, false);
});

test("S6/S8 — a device sink, an embedded and an out-of-project write never reach the filter", () => {
  assert.equal(relayBashGuard(call(`echo x 2>/dev/null`)).trigger, false, "device sink");
  assert.equal(relayBashGuard(call(`echo x > /dev/null`)).trigger, false, "device sink as target");
  assert.equal(relayBashGuard(call(`echo '${STATUS}' > /tmp/note`)).trigger, false, "embedded in a string, target elsewhere");
  assert.equal(relayBashGuard(call(`echo x > /home/other/${STATUS}`)).trigger, false, "out-of-project");
  assert.equal(relayBashGuard(call(`echo x > ../${STATUS}`)).trigger, false, "outside the project root");
  assert.equal(relayBashGuard(call(`echo x > .agentic-workflow/relays/${SLUG}/status.md.bak`)).trigger, false, "not a packet document");
  // The stream redirect forms join the device class (F2): they name a stream,
  // not a plain file write, and stay outside the closed set (#606).
  assert.equal(relayBashGuard(call(`echo x 1>/dev/null`)).trigger, false, "stdout form into a device sink");
  assert.equal(relayBashGuard(call(`echo x &>/dev/null`)).trigger, false, "both-streams form into a device sink");
});

/* --------------------------------------------------- S1 — path resolution */

test("S1 — a quoted target and an absolute in-project target resolve to the same packet document", () => {
  assert.equal(relayBashGuard(call(`echo x > "${STATUS}"`)).trigger, true, "double-quoted");
  assert.equal(relayBashGuard(call(`echo x > '/repo/${STATUS}'`)).trigger, true, "absolute under cwd");
  assert.equal(relayBashGuard(call(`echo x > ${STATUS}`, { cwd: "/repo" })).trigger, true, "relative to cwd");
});

test("F2 — a redirect with no space before its target still fires, and the sed in-place spellings hold", () => {
  // V1's reproducer: `>/path` (no inner space) left the matcher's `\s+`
  // unsatisfied, so the direct write sailed past L2. The target token starts at
  // the first non-spacing character after the operator.
  assert.equal(relayBashGuard(call(`echo x >${STATUS}`)).trigger, true, "space-less redirect");
  assert.equal(relayBashGuard(call(`echo x >>${LOG}`)).trigger, true, "space-less append");
  assert.equal(relayBashGuard(call(`echo x >      ${STATUS}`)).trigger, true, "wide spacing also fires");
  // F2's second spelling: `sed --in-place` is the same in-place edit as `sed -i`.
  assert.equal(relayBashGuard(call(`sed --in-place 's/a/b/' ${STATUS}`)).trigger, true, "--in-place spelling");
  assert.equal(relayBashGuard(call(`sed --in-place=.bak 's/a/b/' ${STATUS}`)).trigger, true, "--in-place=backup spelling");
});

test("S1 — several targets in one command report every guarded packet path", () => {
  const decision = relayBashGuard(call(`echo x > ${STATUS}; echo y >> ${CHARTER}`));
  assert.equal(decision.trigger, true);
  assert.deepEqual([...decision.paths].sort(), [CHARTER, STATUS].sort());
});

/* ------------------------------------------------ S2 — SystemOne judgment */

test("S2 — no provider configured proceeds with the recorded `unconfigured` reason (fail-open, never silent)", () => {
  const verdict = relayGuardFailure(null) ?? relayGuardFailure(undefined);
  assert.ok(verdict !== null);
  assert.equal(verdict.decision, "execute", "fail-open");
  assert.equal(verdict.reason, "unconfigured", "the reason is recorded");
});

test("S2 — a provider's verdict is a recorded signal, never authority: the execution proceeds", () => {
  const recorded = relayGuardFailure({ available: true } as never);
  assert.ok(recorded !== null);
  assert.equal(recorded.decision, "execute", "a verdict never blocks");
  assert.equal(recorded.signal, "permitted", "the verdict rides along as a signal");
});

test("S2 — every unavailability cause answers execute with its own reason", () => {
  for (const cause of ["unconfigured", "timeout", "error", "out-of-credits"]) {
    const recorded = relayGuardFailure({ available: false, reason: cause });
    assert.ok(recorded !== null, cause);
    assert.equal(recorded.decision, "execute", `${cause} is fail-open`);
    assert.equal(recorded.reason, cause, `${cause} is recorded`);
  }
});

test("S2 — the judgment template constants name the #444 consumer and the template id", () => {
  assert.equal(RELAY_PACKET_GUARD_TEMPLATE.consumer, "command-risk");
  assert.equal(RELAY_PACKET_GUARD_TEMPLATE.templateId, "relay-packet-guard");
});
