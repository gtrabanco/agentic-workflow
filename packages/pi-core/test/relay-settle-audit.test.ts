#!/usr/bin/env node
// test-obligation: protects=packages/pi-core/src/guards/relay-settle-audit.ts obligations=contract,failure-path,boundary,determinism

/**
 * relay-settle-audit.test.ts — the L3 close-out sha audit for relay packet
 * documents (issue #1037 S3/S4, obligations O4–O5).
 *
 * The L2 bash pre-filter is a closed pattern set; a shell form it does not
 * recognize reaches a packet document with no guard in front of it. This is the
 * net under the filter: once per settle, never per tool call, every guarded
 * packet document is hashed before and after and a sha that moved is judged:
 *
 *  - unchanged → no finding;
 *  - changed, attributed to the registered write/edit path (from the session's
 *    own record, never a bash re-parse) → permitted, left written;
 *  - changed with no legitimate writer → finding + derived undo/retry, never a
 *    block.
 *
 * Written red-first (IR4): the module does not exist when this suite lands.
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  RELAY_SETTLE_GUARDED_DOCUMENTS,
  auditRelaySettle,
  packetSlugOf,
  settleSnapshotOf,
  shaOf,
} from "@gtrabanco/pi-core/guards/relay-settle-audit";

const SLUG = "1037-toy-packet";
const STATUS = `.agentic-workflow/relays/${SLUG}/status.md`;
const CHARTER = `.agentic-workflow/relays/${SLUG}/charter.md`;

/* ------------------------------------------------------- S3 — the outcomes */

test("S3 — an unchanged document produces no finding", () => {
  const snapshot = settleSnapshotOf(SLUG, "status.md", "State: Active\n", "State: Active\n");
  const audit = auditRelaySettle([snapshot], []);
  assert.deepEqual(audit.findings, [], "unchanged is silent");
  assert.equal(audit.audited, 1, "the document was audited");
  assert.deepEqual(audit.changed, [], "nothing changed");
});

test("S3 — a changed document attributed to the registered write/edit path is permitted and left written", () => {
  const snapshot = settleSnapshotOf(SLUG, "status.md", "State: Active\n", "State: Active\nPhase: P2\n");
  const audit = auditRelaySettle([snapshot], [{ toolName: "edit", path: STATUS }]);
  assert.deepEqual(audit.findings, [], "the legitimate writer's change is permitted");
  assert.deepEqual(audit.changed, [SLUG], "the change is recorded");
  assert.equal(audit.findings.length, 0, "no undo, no retry — the write is left written");
});

test("S3 — a changed document with no legitimate writer is a finding with derived undo and retry, never a block", () => {
  const before = "State: Active\n";
  const after = "State: Complete\n";
  const snapshot = settleSnapshotOf(SLUG, "status.md", before, after);
  const audit = auditRelaySettle([snapshot], [{ toolName: "bash", path: STATUS }]);
  assert.equal(audit.findings.length, 1, "the unattributed change is a finding");
  const [finding] = audit.findings;
  assert.equal(finding.slug, SLUG);
  assert.equal(finding.path, STATUS);
  assert.equal(finding.before, shaOf(before));
  assert.equal(finding.after, shaOf(after));
  assert.match(finding.undo, /restore/i, "the undo is derived");
  assert.match(finding.undo, new RegExp(shaOf(before)!), "the undo names the sha before the settle");
  assert.match(finding.retry, /write\/edit path/i, "the retry names the owning writer");
  assert.match(finding.undo, new RegExp(`runner relay check ${SLUG}`), "the repair command");
});

test("S3 — the audit has no `block` field: a finding never blocks", () => {
  const snapshot = settleSnapshotOf(SLUG, "status.md", "a", "b");
  const audit = auditRelaySettle([snapshot], []) as unknown as Record<string, unknown>;
  assert.equal("block" in audit, false, "the audit's outcome is a finding, never a block");
});

/* ------------------------------------------ S3/S4 — attribution, never a re-parse */

test("S3/S4 — a write/edit attribution is read as a tool name, never by parsing the bash command text", () => {
  const snapshot = settleSnapshotOf(SLUG, "status.md", "a", "b");
  const audit = auditRelaySettle([snapshot], [
    { toolName: "write", path: STATUS },
  ]);
  assert.deepEqual(audit.findings, [], "the `write` record permits the change");
  // A bash record naming the path is NOT a legitimate writer — the record's
  // tool name decides, not the command it carried.
  const fromBash = auditRelaySettle([snapshot], [{ toolName: "bash", path: STATUS }]);
  assert.equal(fromBash.findings.length, 1, "a bash record never permits the change");
});

test("S3/S4 — an attribution resolves an absolute path against the session's cwd", () => {
  const snapshot = settleSnapshotOf(SLUG, "status.md", "a", "b");
  const audit = auditRelaySettle([snapshot], [
    { toolName: "write", path: `/repo/${STATUS}`, cwd: "/repo" },
  ]);
  assert.deepEqual(audit.findings, [], "the absolute attribution resolves to the packet document");
});

test("F1 — an embedded copy of the packet path never permits the change", () => {
  // V1's reproducer: a `write` to `backup/.agentic-workflow/relays/<slug>/status.md`
  // carried the guarded path as a trailing segment, so `samePath` answered for a
  // document the record never touched. Attribution is path equality — an
  // embedded copy or an unrelated trailing segment is a different file and the
  // audit reports the finding it would have swallowed.
  const snapshot = settleSnapshotOf(SLUG, "status.md", "a", "b");
  const embedded = auditRelaySettle([snapshot], [
    { toolName: "write", path: `backup/${STATUS}`, cwd: "/repo" },
  ]);
  assert.equal(embedded.findings.length, 1, "a backup copy's write record never answers");
  const trailing = auditRelaySettle([snapshot], [
    { toolName: "write", path: `dist/status.md`, cwd: "/repo" },
  ]);
  assert.equal(trailing.findings.length, 1, "a same-basename file elsewhere never answers");
});

/* ------------------------------------------------------ S3 — cost shape */

test("S3 — the audit hashes only the packet documents: O(guarded files) per settle, never per tool call", () => {
  assert.deepEqual(
    [...RELAY_SETTLE_GUARDED_DOCUMENTS].sort(),
    ["charter.md", "decisions.md", "log.md", "status.md"],
    "the guarded document set is the closed packet document set",
  );
  const snapshots = [
    settleSnapshotOf(SLUG, "charter.md", "a", "a"),
    settleSnapshotOf(SLUG, "status.md", "b", "b"),
    settleSnapshotOf(SLUG, "log.md", "c", "c"),
    settleSnapshotOf(SLUG, "decisions.md", "d", "d"),
  ];
  const audit = auditRelaySettle(snapshots, []);
  assert.equal(audit.audited, 4, "one audit over the guarded files");
  assert.deepEqual(audit.findings, []);
});

/* ------------------------------------------------------- helpers */

test("S3 — shaOf hashes a document's bytes and keeps absence null", () => {
  assert.equal(shaOf(null), null);
  assert.equal(shaOf(undefined), null);
  assert.equal(shaOf("a").length, 64);
  assert.notEqual(shaOf("a"), shaOf("b"));
});

test("S3 — a non-packet path is not a guarded document", () => {
  assert.equal(packetSlugOf(`docs/fix/${SLUG}/SPEC.md`), null);
  assert.equal(packetSlugOf(`.agentic-workflow/relays/${SLUG}/notes.md`), null);
  assert.equal(packetSlugOf(STATUS), SLUG);
  assert.equal(packetSlugOf(CHARTER), SLUG);
  assert.equal(packetSlugOf(`/repo/${STATUS}`, "/repo"), SLUG, "an absolute path inside its cwd maps");
  assert.equal(packetSlugOf(`/repo/${STATUS}`), null, "an absolute path without its cwd never maps");
  assert.equal(packetSlugOf(`/other/${STATUS}`, "/repo"), null, "an absolute path outside the cwd never maps");
});
