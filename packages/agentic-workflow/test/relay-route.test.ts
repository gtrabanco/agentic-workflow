#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/relay,packages/agentic-workflow/src/runner/catalog.json,skills/unit-lane/references/RELAY.md,docs/workflow/CONFIG.md,docs/workflow/SKILLS.md,skills/unit-lane/SKILL.md,README.md obligations=contract,failure-path

/**
 * relay-route.test.ts — the lane's relay seam: the router's hint, its
 * degradation, the owner's recorded default and the contract wording (unit 82,
 * issue #722).
 *
 * The contract under test:
 *   - with pi-web detectable (`PI_WEB_SESSION=1`), a code unit's triage and its
 *     execute route name the Relay bootstrap: the packet path, the unit doc the
 *     charter points at, the leg identity and the leg count (phases + one
 *     coherence review);
 *   - a `bootstrap-needed` or `draft` packet orders the owner's answer before
 *     any dispatch, and the turn stops for it — the 719-class "just dispatch"
 *     reading is no longer the only instruction (issue #722 S1/S4);
 *   - `relay.seam` carries the owner's answer: `ask` (the question stays open, no
 *     preselection), `inline` (the question is printed with the inline answer
 *     preselected — the #722 behavior, byte-identical for a #722-era config
 *     file), or a decided value (`relays` — the shipped default, and what an
 *     absent key reads — or `never`) the lane executes by code, never printing
 *     the question (issue #963 S6/D5);
 *   - without pi-web the router prints the per-phase `/execute-phase <unit> P<k>`
 *     fallback and says why relay is unavailable — the tool's own failure
 *     wording, never a claim that a dispatch happened, and the only degradation
 *     the contract defines (S2);
 *   - the machine block (route, `next:`, rows, read-set, fingerprint) is
 *     byte-identical in both environments: the hint is an addendum;
 *   - the two hand-off summaries (`docs/workflow/SKILLS.md`, `README.md`) name
 *     the seam's ask before they name Relay legs, each citing
 *     `references/RELAY.md` §Bootstrap as the owner (external-verify 2026-11-27,
 *     advisory 2).
 *
 * The fixture tree is `scripts/fixtures/relay-route/` (three feature units with
 * a packet in each state plus one docs unit); every mutating case copies it. The
 * global config is an empty scratch directory, so a case's project config is the
 * only one the router resolves.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
/** The runner's bin: the router answers as its `unit-route` subcommand. */
const SCRIPT = path.join(ROOT, "packages", "agentic-workflow", "bin", "agentic-workflow.ts");
const FIXTURE = path.join(ROOT, "scripts", "fixtures", "relay-route");
const BRIDGE = "dispatch_relay requires PI WEB's session dispatch bridge";

let scratch: string = "";

before(() => {
  scratch = fs.mkdtempSync(path.join(os.tmpdir(), "relay-route-"));
});

after(() => {
  fs.rmSync(scratch, { recursive: true, force: true });
});

let copies = 0;
const tree = () => {
  const dir = path.join(scratch, `tree-${++copies}`);
  fs.cpSync(FIXTURE, dir, { recursive: true });
  return dir;
};

/** Run the router with pi-web detection explicitly on or off. */
const run = (args: string[], { root = FIXTURE, piWeb = true }: { root?: string; piWeb?: boolean } = {}) => {
  const env: NodeJS.ProcessEnv = { ...process.env, UNIT_ROUTE_REPO: root, PI_CODING_AGENT_DIR: path.join(scratch, "global") };
  if (piWeb) env.PI_WEB_SESSION = "1";
  else delete env.PI_WEB_SESSION;
  return spawnSync(process.execPath, [SCRIPT, "unit-route", ...args], { encoding: "utf8", env });
};

/** A copied fixture tree carrying the project config the case resolves. */
const withProjectConfig = (root: string, config: unknown): string => {
  fs.mkdirSync(path.join(root, ".pi"), { recursive: true });
  fs.writeFileSync(path.join(root, ".pi", "agentic-workflow.json"), JSON.stringify(config));
  return root;
};

const lines = (stdout: string): string[] => stdout.split("\n");
const relayLines = (stdout: string): string[] => lines(stdout).filter((line) => line.startsWith("relay"));
const field = (stdout: string, name: string): string | null => new RegExp(`^${name}: (.+)$`, "m").exec(stdout)?.[1] ?? null;

/** One repository file, read for a contract case (the prose the conductor follows). */
const repoFile = (rel: string): string => fs.readFileSync(path.join(ROOT, rel), "utf8");
/** The body of a `## ` section, heading excluded (the parser's own semantics). */
const sectionBody = (text: string, heading: string): string => {
  const start = text.indexOf(`## ${heading}`);
  assert.ok(start > -1, `the document declares ## ${heading}`);
  const rest = text.slice(start + 3 + heading.length);
  const end = rest.indexOf("\n## ");
  return end === -1 ? rest : rest.slice(0, end);
};
/** `relay.seam` is four values since issue #963 (D5); the absent key reads `relays`. */
const SEAM = /^relay-seam: (ask|inline|relays|never) \(relay\.seam; absent = relays\)/m;

/* ----------------------------------------------------------------- detection */

test("pi-web present: triage names the bootstrap, the unit doc, leg 1 and the leg count", () => {
  const result = run(["--triage", "20-relay-unit"]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^relay: bootstrap-needed — no packet at \.agentic-workflow\/relays\/20-relay-unit$/m);
  const next = field(result.stdout, "relay-next");
  assert.ok(next, result.stdout);
  assert.match(next, /create \.agentic-workflow\/relays\/20-relay-unit\/ \(charter → docs\/features\/20-relay-unit\/SPEC\.md\)/);
  assert.match(next, /agentic_workflow_dispatch_relay\(packet: "\.agentic-workflow\/relays\/20-relay-unit", leg: "1"\)/, "the router names the workflow tool, never pi-relay's, for our packet (issue #963 D1)");
  assert.match(next, /3 = 2 phases \+ 1 coherence review/, "S13: leg count = phase count + review legs");
});

test("pi-web present: the bootstrap relay-next names the close-out final duty before State: Complete (issue #1016)", () => {
  const result = run(["--triage", "20-relay-unit"]);
  assert.equal(result.status, 0, result.stderr);
  const next = field(result.stdout, "relay-next");
  assert.ok(next, result.stdout);
  assert.match(next, /Closes #/, "the PR closes the issue");
  assert.match(next, /unit doc as verification record/, "the unit doc is the verification record");
  assert.match(next, /\/review-change/, "the receipt is posted through /review-change");
  assert.match(next, /Review: receipt current at <40-hex>\[ · pr <url>\]/, "the baton records the current receipt");
  assert.match(next, /bunx -y @gtrabanco\/agentic-workflow@.*? relay check 20-relay-unit/, "the leg runs the packet check");
  assert.match(next, /before writing `State: Complete`/, "the finish line precedes State: Complete");
});

test("pi-web present: the draft relay-next also names the close-out final duty (issue #1016)", () => {
  const root = withProjectConfig(tree(), { relay: { seam: "ask" } });
  const result = run(["--triage", "22-packet-draft-unit"], { root });
  assert.equal(result.status, 0, result.stderr);
  const next = field(result.stdout, "relay-next");
  assert.ok(next, result.stdout);
  assert.match(next, /Closes #/);
  assert.match(next, /unit doc as verification record/);
  assert.match(next, /\/review-change/);
  assert.match(next, /Review: receipt current at <40-hex>\[ · pr <url>\]/);
  assert.match(next, /bunx -y @gtrabanco\/agentic-workflow@.*? relay check 22-packet-draft-unit/);
  assert.match(next, /before writing `State: Complete`/);
});

test("pi-web present: bootstrap-needed mandates the ask and the stop (issue #722 S1)", () => {
  const root = withProjectConfig(tree(), { relay: { seam: "ask" } });
  const result = run(["--triage", "20-relay-unit"], { root });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, SEAM, "the ask config resolves to ask");
  assert.match(result.stdout, /^relay-seam: ask \(relay\.seam; absent = relays\)/m);
  const next = field(result.stdout, "relay-next");
  assert.ok(next, result.stdout);
  assert.match(next, /ASK the owner/i, "the addendum orders the question, never dispatch alone");
  assert.match(next, /STOP for the answer/i, "the ask is a stop, not an optional courtesy");
  assert.match(next, /relay legs/i, "the rela answer is named");
  assert.match(next, /inline/i, "the inline answer is named");
  const asked = next.indexOf("ASK the owner");
  const dispatched = next.indexOf("dispatch_relay");
  assert.ok(asked > -1 && dispatched > asked, "the ask precedes the dispatch it authorizes");
  const activated = next.indexOf("State: Active");
  assert.ok(activated > -1 && activated < dispatched, "the baton is activated before the dispatch §Bootstrap step 4 orders");
  assert.match(next, /as the final action/, "the dispatch is the turn's final operational action");
});

test("pi-web present: draft mandates the ask and the stop, and seeds no leg (issue #722 S1)", () => {
  const root = withProjectConfig(tree(), { relay: { seam: "ask" } });
  const result = run(["--triage", "22-packet-draft-unit"], { root });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^relay: draft — awaiting approval$/m);
  assert.match(result.stdout, /^relay-seam: ask \(relay\.seam; absent = relays\)/m);
  const next = field(result.stdout, "relay-next");
  assert.ok(next, result.stdout);
  assert.match(next, /ASK the owner/i);
  assert.match(next, /STOP for the answer/i);
  assert.match(next, /set `State: Active` in \.agentic-workflow\/relays\/22-packet-draft-unit\/status\.md/);
  assert.match(next, /leg "1"/);
  assert.match(next, /as the final action/, "the dispatch is the turn's final operational action");
});

test("relay-seam: a draft packet executes the decided seam by code (issue #963 S6/D5, fold F1)", () => {
  const never = run(["--triage", "22-packet-draft-unit"], { root: withProjectConfig(tree(), { relay: { seam: "never" } }) });
  assert.equal(never.status, 0, never.stderr);
  assert.match(never.stdout, /^relay-seam: never \(relay\.seam; absent = relays\) — runs inline per-phase, no question$/m);
  const neverNext = field(never.stdout, "relay-next");
  assert.ok(neverNext, never.stdout);
  assert.doesNotMatch(neverNext, /ASK the owner/i, "a decided value never prints the lane's question");
  assert.doesNotMatch(neverNext, /dispatch leg "1"/, "the never seam must not order a relay dispatch");
  assert.match(neverNext, /\/execute-phase 22-packet-draft-unit P1/, "the recorded inline answer runs by code");

  const relays = run(["--triage", "22-packet-draft-unit"], { root: withProjectConfig(tree(), { relay: { seam: "relays" } }) });
  assert.equal(relays.status, 0, relays.stderr);
  assert.match(relays.stdout, /^relay-seam: relays \(relay\.seam; absent = relays\) — dispatches every leg without a question$/m);
  const relaysNext = field(relays.stdout, "relay-next");
  assert.ok(relaysNext, relays.stdout);
  assert.doesNotMatch(relaysNext, /ASK the owner/i);
  assert.match(relaysNext, /set `State: Active` in \.agentic-workflow\/relays\/22-packet-draft-unit\/status\.md then dispatch leg "1" as the final action/);
});

test("relay-seam: ask stays open, inline states the preselection (issue #722 S3), the absent key reads relays", () => {
  const absent = run(["--triage", "20-relay-unit"]);
  assert.equal(absent.status, 0, absent.stderr);
  assert.match(absent.stdout, /^relay-seam: relays \(relay\.seam; absent = relays\) — dispatches every leg without a question$/m,
    "the absent key reads the new decided default (issue #963 D5)");
  const asked = run(["--triage", "20-relay-unit"], { root: withProjectConfig(tree(), { relay: { seam: "ask" } }) });
  assert.equal(asked.status, 0, asked.stderr);
  assert.match(asked.stdout, /^relay-seam: ask \(relay\.seam; absent = relays\) — the question stays open$/m,
    "an ask default preselects nothing, exactly as RELAY.md §The seam's default says");
  const inline = run(["--triage", "20-relay-unit"], { root: withProjectConfig(tree(), { relay: { seam: "inline" } }) });
  assert.equal(inline.status, 0, inline.stderr);
  assert.match(inline.stdout, /^relay-seam: inline \(relay\.seam; absent = relays\) — preselects the inline answer, never skips the question$/m);
  for (const stdout of [asked.stdout, inline.stdout]) assert.match(stdout, /ASK the owner/, "neither value skips the question");
});

test("relay-seam: never is the decided inline answer, running per-phase without a question (issue #963 S6)", () => {
  const root = withProjectConfig(tree(), { relay: { seam: "never" } });
  const result = run(["--triage", "20-relay-unit"], { root });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^relay-seam: never \(relay\.seam; absent = relays\) — runs inline per-phase, no question$/m);
  const next = field(result.stdout, "relay-next");
  assert.ok(next, result.stdout);
  assert.doesNotMatch(next, /ASK the owner/i, "a decided value never prints the lane's question");
  assert.match(next, /\/execute-phase 20-relay-unit P1/, "the recorded inline answer runs by code");
});

test("relay-seam: relays is the decided relay answer, bootstrapping without a question (issue #963 S6)", () => {
  const root = withProjectConfig(tree(), { relay: { seam: "relays" } });
  const result = run(["--triage", "20-relay-unit"], { root });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^relay-seam: relays \(relay\.seam; absent = relays\) — dispatches every leg without a question$/m);
  const next = field(result.stdout, "relay-next");
  assert.ok(next, result.stdout);
  assert.doesNotMatch(next, /ASK the owner/i, "the question is never printed for a decided value");
  assert.match(next, /agentic_workflow_dispatch_relay\(packet: "\.agentic-workflow\/relays\/20-relay-unit", leg: "1"\)/);
  assert.match(next, /as the final action/);
});

test("a #722-era config file changes nothing: explicit inline still preselects and asks", () => {
  const root = withProjectConfig(tree(), { relay: { seam: "inline" } });
  const result = run(["--triage", "20-relay-unit"], { root });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^relay-seam: inline \(relay\.seam; absent = relays\)/m);
  const next = field(result.stdout, "relay-next");
  assert.ok(next, result.stdout);
  assert.match(next, /ASK the owner/i);
  assert.match(next, /STOP for the answer/i);
});

test("relay.seam: inline preselects the question and never skips it (issue #722 S3)", () => {
  const root = withProjectConfig(tree(), { relay: { seam: "inline" } });
  const result = run(["--triage", "20-relay-unit"], { root });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^relay-seam: inline \(relay\.seam; absent = relays\)/m);
  const next = field(result.stdout, "relay-next");
  assert.ok(next, result.stdout);
  assert.match(next, /ASK the owner/i, "inline preselects the answer, it never skips the question");
  assert.match(next, /STOP for the answer/i);
});

test("relay.seam: inline never reaches the machine block or the route", () => {
  const root = withProjectConfig(tree(), { relay: { seam: "inline" } });
  const inline = run(["20-relay-unit"], { root });
  const asked = run(["20-relay-unit"], { root: tree() });
  assert.equal(inline.status, 0, inline.stderr);
  assert.equal(asked.status, 0, asked.stderr);
  const machine = (stdout: string): string[] => lines(stdout).filter((line) => !line.startsWith("relay"));
  assert.deepEqual(machine(inline.stdout), machine(asked.stdout));
  assert.equal(field(inline.stdout, "route"), "execute");
  assert.match(inline.stdout, /^next: \/execute-phase 20-relay-unit P1 \(tier: cheap\)$/m);
});

test("pi-web absent: triage prints the degradation and no dispatch hint", () => {
  const result = run(["--triage", "20-relay-unit"], { piWeb: false });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, new RegExp(`^relay: unavailable — ${BRIDGE}$`, "m"));
  assert.equal(field(result.stdout, "relay-next"), null, "no leg is seeded while dispatch is unavailable");
  assert.equal(field(result.stdout, "relay-seam"), null, "the seam question does not exist while relay does not (S2)");
});

test("pi-web present: a drafted packet waits for approval and seeds no leg", () => {
  const result = run(["--triage", "22-packet-draft-unit"]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^relay: draft — awaiting approval$/m);
  const next = field(result.stdout, "relay-next");
  assert.ok(next, result.stdout);
  assert.match(next, /set `State: Active` in \.agentic-workflow\/relays\/22-packet-draft-unit\/status\.md/);
  assert.match(next, /leg "1"/);
});

test("pi-web present: an active packet names the next leg", () => {
  const result = run(["--triage", "21-packet-active-unit"]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^relay: active \(leg 2\)$/m);
});

test("pi-web present: a completed packet seeds nothing", () => {
  const root = tree();
  fs.writeFileSync(path.join(root, ".agentic-workflow/relays/21-packet-active-unit/status.md"), "# Baton\n\nState: Complete\nLegs: 2 → 2\nPhase: done\n");
  const result = run(["--triage", "21-packet-active-unit"], { root });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^relay: complete$/m);
  assert.equal(field(result.stdout, "relay-next"), null);
});

test("an unreadable packet state is reported, never guessed", () => {
  const root = tree();
  fs.writeFileSync(path.join(root, ".agentic-workflow/relays/21-packet-active-unit/status.md"), "# Baton\n\nState: Whatever\nLegs: 1 → 2\n");
  const result = run(["--triage", "21-packet-active-unit"], { root });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^relay: unreadable — state `Whatever` is outside the closed set$/m);
  assert.equal(field(result.stdout, "relay-next"), null);
});

test("a docs unit never gets a relay hint: it has no execution leg", () => {
  const result = run(["--triage", "23-docs-unit"]);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(relayLines(result.stdout), []);
});

/* ------------------------------------------------------------------- routing */

test("router, pi-web absent: the per-phase fallback is printed and unchanged", () => {
  const result = run(["20-relay-unit"], { piWeb: false });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(field(result.stdout, "route"), "execute");
  assert.equal(field(result.stdout, "next"), "/execute-phase 20-relay-unit P1 (tier: cheap)");
  assert.match(result.stdout, new RegExp(`^relay: unavailable — ${BRIDGE}$`, "m"), "the reason is named once");
  assert.equal((result.stdout.match(new RegExp(BRIDGE.replace(/[']/g, "."), "g")) ?? []).length, 1);
});

test("router, pi-web present: the hint is an addendum, the machine block is identical", () => {
  const withPi = run(["20-relay-unit"], { piWeb: true });
  const withoutPi = run(["20-relay-unit"], { piWeb: false });
  assert.equal(withPi.status, 0, withPi.stderr);
  assert.equal(withoutPi.status, 0, withoutPi.stderr);
  const machine = (stdout: string): string[] => lines(stdout).filter((line) => !line.startsWith("relay"));
  assert.deepEqual(machine(withPi.stdout), machine(withoutPi.stdout));
  assert.match(withPi.stdout, /^relay: bootstrap-needed — no packet at \.agentic-workflow\/relays\/20-relay-unit$/m);
  assert.match(withPi.stdout, /^relay-next: create /m);
});

test("router, pi-web present: an active packet routes to its next leg", () => {
  const result = run(["21-packet-active-unit"]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(field(result.stdout, "next"), "/execute-phase 21-packet-active-unit P1 (tier: cheap)");
  assert.match(result.stdout, /^relay: active \(leg 2\)$/m);
});

test("the hint never changes the route or the read-set", () => {
  const withPi = run(["21-packet-active-unit"], { piWeb: true });
  const withoutPi = run(["21-packet-active-unit"], { piWeb: false });
  for (const name of ["unit", "status", "route", "next", "rows"]) {
    assert.equal(field(withPi.stdout, name), field(withoutPi.stdout, name), `${name} must not depend on the environment`);
  }
  assert.equal(
    /read-set \((\d+)\):/.exec(withPi.stdout)?.[1],
    /read-set \((\d+)\):/.exec(withoutPi.stdout)?.[1],
  );
});

/* ---------------------------------------------------------------------- JSON */

test("triage JSON carries the relay answer as data", () => {
  const result = run(["--triage", "20-relay-unit", "--json"]);
  assert.equal(result.status, 0, result.stderr);
  const json = JSON.parse(result.stdout);
  assert.equal(json.relay.kind, "bootstrap-needed");
  assert.equal(json.relay.packet, ".agentic-workflow/relays/20-relay-unit");
  assert.equal(json.relay.unitDoc, "docs/features/20-relay-unit/SPEC.md");
  assert.equal(json.relay.legs, 3);
  assert.equal(json.relay.seam, "relays", "the triage answer carries the resolved seam");
  assert.deepEqual(json.relay.tiers, { execute: "cheap", "coherence-review": "strong" });
  const withoutMarker = JSON.parse(run(["--triage", "20-relay-unit", "--json"], { piWeb: false }).stdout);
  assert.deepEqual(json.steps, withoutMarker.steps, "the step list is untouched");
  assert.deepEqual(json.tiers, withoutMarker.tiers, "the per-step tiers are untouched");
});

test("triage JSON reports the degradation without a packet path", () => {
  const result = run(["--triage", "20-relay-unit", "--json"], { piWeb: false });
  assert.equal(result.status, 0, result.stderr);
  const json = JSON.parse(result.stdout);
  assert.equal(json.relay.kind, "unavailable");
  assert.equal(json.relay.packet, null);
  assert.equal(json.relay.legs, null);
  assert.equal(json.relay.seam, null, "no seam is resolved while relay is unavailable");
  assert.match(json.relay.reason, new RegExp(BRIDGE));
});

/* ------------------------------------------------------------ the contract */

/*
 * The wording the conductor follows is a contract surface too (issue #722 S1):
 * the red run pinned the router's addendum, and these cases pin the two prose
 * owners to the same mandate. RELAY.md owns the ask; SKILL.md cites it.
 */

test("RELAY.md §Bootstrap mandates the ask-and-stop and names both answers", () => {
  const bootstrap = sectionBody(repoFile("skills/unit-lane/references/RELAY.md"), "Bootstrap");
  assert.match(bootstrap, /ASK the owner/i, "the ask is a step, not a condition");
  assert.match(bootstrap, /STOP for the answer/i, "the answer is awaited, never assumed");
  assert.match(bootstrap, /relay\.seam/, "the recorded default is named");
  assert.match(bootstrap, /inline/i, "the inline answer is named");
  assert.match(bootstrap, /\.\/execute-phase|\/execute-phase/, "the inline answer names the per-phase hand-off");
});

test("SKILL.md step 4 hands the unapproved seam to the ask-and-stop", () => {
  const skill = repoFile("skills/unit-lane/SKILL.md");
  assert.match(skill, /ask the owner \(relay legs or inline\) and stop for the answer/i);
  assert.match(skill, /§Bootstrap/);
});

test("RELAY.md §Degradation keeps its unavailable-only meaning (issue #722 S2)", () => {
  const degradation = sectionBody(repoFile("skills/unit-lane/references/RELAY.md"), "Degradation");
  assert.match(degradation, /relay: unavailable/);
  assert.match(degradation, /not a degradation/i, "a present-but-unapproved packet is excluded by name");
  assert.match(degradation, /bootstrap-needed/);
  assert.match(degradation, /draft/);
  const inline = degradation.match(/→ Next: \/execute-phase[^\n]*/)?.[0] ?? "";
  assert.ok(inline, "the per-phase fallback stays printed");
});

test("the 719-class path is unreachable: no skill surface permits a silent inline hand-off", () => {
  const relief = repoFile("skills/unit-lane/references/RELAY.md") + repoFile("skills/unit-lane/SKILL.md");
  assert.doesNotMatch(relief, /The lane runs inline/);
  assert.doesNotMatch(relief, /conductor route/i);
  assert.doesNotMatch(relief, /silently degrade/i);
});

test("the obligation tag names every prose surface this suite pins (issue #722 F3)", () => {
  const header = repoFile("packages/agentic-workflow/test/relay-route.test.ts").split("\n")[1];
  assert.match(header, /^\/\/ test-obligation: protects=/u, "the suite declares its obligation tag");
  for (const rel of ["skills/unit-lane/references/RELAY.md", "skills/unit-lane/SKILL.md", "docs/workflow/CONFIG.md", "docs/workflow/SKILLS.md", "README.md"]) {
    assert.ok(header.includes(rel), `${rel} is a pinned surface, so protects= names it`);
  }
});

test("CONFIG.md documents relay.seam: four values, absent means relays, decided answers executed by code, and never a bypass", () => {
  const config = repoFile("docs/workflow/CONFIG.md");
  assert.match(config, /^\| `relay` \| base \| `\{ "seam": "relays", "transport": "auto", "leaseTtl": 900 \}` \|/m, "the row carries the shipped default with all three keys (leaseTtl added by issue #1161 S5)");
  assert.match(config, /`relay\.seam`/);
  assert.match(config, /absent (?:key )?(?:means|=) `relays`/i, "the default moved to `relays` (issue #963 D5)");
  for (const value of ["ask", "inline", "relays", "never"]) {
    assert.match(config, new RegExp(`^- \`${value}\` `, "m"), `the seam table documents the \`${value}\` value`);
  }
  assert.match(config, /execut(?:e|es|ed) by code/i, "a decided seam value runs by code, not by question");
  assert.match(config, /never bypass/i);
  assert.match(config, /### Transport — `relay\.transport`/, "the transport section lives in the same page");
  assert.match(config, /`relay\.transport`/, "the transport key is documented");
  assert.match(config, /absent (?:key )?(?:means|=) `auto`/i, "the transport default is `auto`");
});

test("the hand-off summaries name the seam's ask before Relay legs", () => {
  for (const file of ["docs/workflow/SKILLS.md", "README.md"]) {
    const text = repoFile(file);
    assert.match(text, /first asks the owner/, `${file} orders the question before the hand-off`);
    assert.match(text, /`references\/RELAY\.md` §Bootstrap/, `${file} cites the seam's owner`);
  }
});

test("RELAY.md §Receipt boundary publishes the final duty and the Complete-transition gate (issue #1016)", () => {
  const relayDoc = repoFile("skills/unit-lane/references/RELAY.md");
  assert.match(relayDoc, /Closes #N/, "the close-out final duty names the PR close line");
  assert.match(relayDoc, /unit doc as verification record/, "the unit doc is the verification record");
  assert.match(relayDoc, /Review: receipt current at <40-hex>\[ · pr <url>\]/, "the baton records the current receipt");
  assert.match(relayDoc, /bunx -y @gtrabanco\/agentic-workflow@.*? relay check <unit>/, "the leg runs the packet check to PASS");
  assert.match(relayDoc, /State: Complete/, "the finish line precedes State: Complete");
  assert.match(relayDoc, /Complete transition/i, "the contract names the transition gate");
  const bootstrap = sectionBody(relayDoc, "Bootstrap");
  assert.match(bootstrap, /final duty|close-out/i, "the §Bootstrap relay-next wording names the final duty");
});
