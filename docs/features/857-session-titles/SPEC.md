---
type: feature
scope: small
roadmap_summary: the session display name follows the work — a skill invocation names the session `Skill: <name>`, and a unit-lane run names it `unit-lane <unit>: <step>` — set programmatically through Pi's session-name API, with the raw skill XML repaired whoever wrote it
---

# 857 — session-titles

> One-line: the session display name follows the skill and the lane step instead of showing the raw `<skill …>` XML.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash"},"reasoning_effort":"xhigh"}
```

```text
retention-declaration@1
path | disposition
TASKS.md | trimmable · legacy carrier
PLAN.md | trimmable
progress.md | trimmable · legacy carrier
ACCEPTANCE.md | trimmable · legacy carrier
testing.md | trimmable
CHECKLIST.md | trimmable
BRIEF.md | trimmable
pr-body.md | trimmable
external-verify.md | trimmable
review-findings.md | trimmable
planning-findings.md | trimmable
SPEC.md | kept
decisions.md | kept
known-issues.md | kept
planning-obligations.md | kept
planning-evidence.md | kept
architecture-notes.md | kept
sources.md | kept
research.md | kept
```

## Specs

**S1 — The session title names the work instead of the skill XML.**
> When invoking pi-agentic-workflow commands (like `/batch-scheduler`), the session title displays the complete XML content of the skill instead of a meaningful conversation title. This makes it difficult to identify sessions in the session list.
>
> **Current behavior:**
> ```
> <span class="action-name ui-nav-row-label" dir="auto" title="&lt;skill name=&quot;batch-scheduler&quot; location=&quot;/home/agent/.pi/agent/npm/node_modules/@gtrabanco/pi-agentic-workflow/skills/batch-scheduler/SKILL.md&quot;&gt;...">
> ```

**S2 — A skill invocation titles the session after the skill.**
> - For skills: `Skill: <skill-name>` or similar short identifier

**S3 — A unit-lane run titles the session after its unit and step.**
> - For unit-lane: `unit-lane <unit>: <current-step>` where step is one of: `plan`, `design`, `review`, `implementing phase <X>`, etc.
>
> 2. **Tracks unit-lane progress** and updates title dynamically as steps change:
>    - Initial: `unit-lane <unit-id>: starting`
>    - During planning: `unit-lane <unit-id>: plan`
>    - During design: `unit-lane <unit-id>: design`
>    - During implementation: `unit-lane <unit-id>: implementing phase <N>`
>    - During review: `unit-lane <unit-id>: review`

**S4 — The title is set programmatically, with no token cost.**
> ✅ **No token cost**: Programmatic title setting, no LLM calls needed

**S5 — It works with the existing Pi extension API.**
> Implement automatic session title updates via Pi extension API (`ctx.ui.setTitle()`) that:
>
> 1. **Detects skill invocations** and sets title to `Skill: <skill-name>`
>
> ✅ **Works with existing Pi extension API**

**S6 — The shipped package documents the behaviour.**
> ✅ **Documented in pi-agentic-workflow README**

**S7 — The extension-based approach is the one built.**
> ### Option A: Extension-based (recommended)
> Create a Pi extension that:
> - Listens for skill invocations via message events
> - Parses skill blocks from user messages
> - Calls `ctx.ui.setTitle()` with appropriate titles
> - For unit-lane, tracks state transitions and updates title accordingly
>
> **Location:** `packages/pi-agentic-workflow/extensions/session-titles.ts`

**S8 — The session list reaches the new title.**
> - [ ] Session titles show meaningful identifiers instead of raw XML

**S9 — The receipt's findings are triaged and the ones that deserve it are fixed.**
> triage and fix those that deserve to fix

**S10 — The context is understood before anything is fixed.**
> but understand the context before fix

**S11 — Nothing adjacent is broken by the fixes.**
> and check you haven't broke another different thing

**S12 — The loop continues until the related surface is whole.**
> if you have done, start the loop again until you fixed full symbol/related stuff

### Acceptance criteria

One observable criterion per requirement; each names the check that proves it.

- **AC-S1** — A prompt that is the raw `<skill …>` block, or a session name that already is that block, yields `Skill: <name>` (or the lane title), never the XML; the raw name is repaired whoever wrote it. Proved by `session-titles.test.mjs` (`a session name that is the raw skill XML is repaired`, `repairing its own title is not a loop`).
- **AC-S2** — A skill invocation with no prior name sets `Skill: <skill-name>`. Proved by `session-titles.test.mjs` (`a skill invocation titles the session after the skill`, `before_agent_start names the session after the invoked skill`).
- **AC-S3** — `unit-lane <slug>` opens `unit-lane <slug>: starting`; a lane re-entry reports `plan`; `execute-phase <slug> P<k>` reports `implementing phase <k>`; `review-change` reports `review`; a resumed session keeps its unit. Proved by the five lane cases in `session-titles.test.mjs`.
- **AC-S4** — The title engine imports no provider, registry or stream call: the set is pure string work. Proved by `rg -c '@earendil-works|streamSimple|modelRegistry' packages/pi-agentic-workflow/src/session-titles.ts` → no match (exit 1).
- **AC-S5** — The wiring calls only documented Pi extension APIs (`pi.setSessionName` / `pi.getSessionName` / `pi.on`), and a host without the naming API registers no listener. Proved by `session-titles.test.mjs` (`a host without the naming API registers no listener`) and the `pi-event-reliability@1` matrix rows.
- **AC-S6** — `packages/pi-agentic-workflow/README.md` carries the behaviour, the precedence rule and the unit-lane step map. Proved by `rg -c '## Session titles' packages/pi-agentic-workflow/README.md` matches 1.
- **AC-S7** — The wiring is registered by the shipped extension entry (`dist/extension/index.js`), not by a second package entry. Proved by `rg -c 'registerSessionTitles\(pi\)' packages/pi-agentic-workflow/src/extension/index.ts` matches 1 and a compiling `tsc` build.
- **AC-S8** — The session display name is the surface Pi shows in the session selector: `setSessionName` changes it, and the lane title a resumed session reads back still parses. Proved by `session-titles.test.mjs` (`a resumed session keeps its unit from the stored title`).
- **AC-S9** — Every finding of the 2026-12-07 `EXTERNAL VERIFY` receipt carries a disposition: fixed with its validator green here, or recorded with its reason. Proved by the receipt's dated addendum and obligations O12–O14 `verified`.
- **AC-S10** — The fixes' host-side assumptions are sourced, not assumed: pi-web's 60-character clip and its XML-stripping fallback are pinned in `PE-011`. Proved by that row's source cell.
- **AC-S11** — After the fixes every touched command re-runs green and the sibling sweep for the fixed symbols finds no surviving old truth. Proved by `bun scripts/run-root-suite.mjs` exit 0 and each stale string's `rg` sweep exiting 1.
- **AC-S12** — The recheck of B1 and B2 passes on the corrected tree and opens no new finding. Proved by the receipt addendum's recheck block.

## Impact

- **Consumes:** Pi 1.8.0's extension API — `pi.setSessionName`, `pi.getSessionName`, `before_agent_start`, `session_info_changed` (verified in `PE-001`/`PE-002`/`PE-007`); the package's existing command dispatch, which turns every workflow slash command into `/skill:<name> <args>` (`PE-004`).
- **Consumed by:** nothing in code — the surface is a Pi session side effect. `README.md`'s new section documents it; the `pi-event-reliability@1` matrix gains the two listener rows (the repo's event gate reads them).
- **Stops being true:** the README's silence on session names; the event matrix's claim that the extension registers only the ten events it lists.
- **Asks before touching something live:** nothing outside this repository — the wiring is an in-package listener with no filesystem write, no network call and no model call.

## Surfaces

- `packages/pi-agentic-workflow`
- `docs/workflow`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| Pi session display name | `registerSessionTitles(pi)` binds `before_agent_start`, `session_info_changed` and `session_start`; each handler calls `pi.setSessionName` | `packages/pi-agentic-workflow/src/extension/index.ts` |
| The shipped extension entry | one registration call in the default extension factory, before the session-bound wirings | `packages/pi-agentic-workflow/src/extension/index.ts` |
| `pi-event-reliability@1` matrix | two rows (`before_agent_start`, `session_info_changed`) so the event gate keeps passing | `docs/workflow/CONFIG.md` |

## Non-functional requirements

The project charter carries no `Standing requirements` list. Answered from the request alone:

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| Error states | every handler | `n/a` — the wiring reads defensive shapes and a malformed prompt or event is ignored; a title that cannot be computed leaves the current name untouched |
| Observability | every handler | `n/a` — the title is the observable effect; no log line, no side channel |
| a11y, security-by-default, i18n-and-copy | — | `n/a` — no user-facing text beyond a workflow identifier, no input, no secret, English-only committed artifacts (IR9) |

## Retirements

Nothing can be removed: this unit is strictly additive. Its two new surfaces each land with their consumer in the same change — `src/session-titles.ts` is imported by `src/extension/session-titles-wiring.ts`, which is registered by `src/extension/index.ts` — so the residual inventory reports no orphan. The draft another session left in the tree was displaced before any of it landed (see `## Log` L2) and is not part of this unit.

## Non-goals

- No model-generated titles: no provider call, no registry, no prompt (S4).
- No new config key: the behaviour is not tunable in this unit, and a tunable nobody asked for is scope the config policy would charge.
- No second Pi extension entry in `package.json`: the wiring rides the shipped entry (S7's location is adapted, see `PE-008`).
- No guessing of the lane's *inner* step: `design` and `plan` are `plan` only on a lane re-entry; the inline steps inside one `unit-lane` turn expose no deterministic event, so the title reports what the session demonstrably ran.
- No terminal-only title: `pi.setSessionName` (the display name) is the surface, not `ctx.ui.setTitle()` (see `PE-001`); it refreshes the terminal title too.
- No history rewriting: the name is appended as session metadata; no message is edited.

## Risk tier

Computed, never chosen: `bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony tier classify --base main` → `tier: standard`, `reason_kind: executable-content`, `signals: []`.

- **Tier** — `standard` · **Task Size** — `understood: true`, `contained_risk: contained`, `resumable_from_diff: true`, `ceremony: unit-doc`, `verification: gates`
- **Named high-risk item** — none — not a high-tier unit

## Future

- **2026-12-06** — Derive the lane's *inner* step (`design`, `plan`, `evidence`) from the unit doc's `## Progress log` or the lane's reference reads, so the title moves inside a single `unit-lane` turn. `open`. Re-trigger: a second unit whose title stayed `starting` through its whole plan/design turn, or a deterministic lane-step marker landing in the unit doc.
- **2026-12-06** — A config switch for the auto title (on by default) if an operator wants their own `/name` to be final. `open`. Re-trigger: a user asking how to keep a manual name across skill steps, or a project declaring its own naming extension.

## Future cost

- Every new lane-step skill must be added to `LANE_STEP_SKILLS` in `src/session-titles.ts`, or its sessions fall back to `Skill: <name>` — the map is the one owner, and a new step skill that skips it is a silent regression the suite does not catch by name.
- The `pi-event-reliability@1` matrix must grow a row for every listener this wiring adds; the event gate derives the set from source, so a row-less listener reds the suite.

## Applicable tests

- `bun test packages/pi-agentic-workflow/test/session-titles.test.mjs` — the parser, the title map, the repair, the precedence rules and the wiring over a `pi` double.
- `bun test packages/pi-agentic-workflow/test/event-reliability-matrix.test.mjs` — the two new listener rows are documented.

## Known pre-existing issues

- `packages/pi-agentic-workflow/src/extension/session-titles.ts` was written by a concurrent session at 23:27 and displaced before it compiled. `does-not-affect` the unit: it used a `message` event Pi does not carry and `ctx.ui.setTitle`, and its draft was never committed.
- Pi-web's `session-naming` package may also set a name from the first prompt; package load order is not promised (`PE-005`). `does-not-affect`: the extension never overwrites a name it did not set, and repairs the raw XML whoever wrote it.
- **Six suite failures are environment-bound, not this unit's.** With this shell's exported `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` variables, `bun run test` in `packages/pi-agentic-workflow` answers `1256 pass, 6 fail` (`#719 AC6` in `test/embed-profile-e2e.test.mjs` plus five `default-on`/`withhold`/`tuning` cases in `test/embed-profile-default-on.test.mjs`), and the identical six fail at the base commit `f3de4dec2`. With those variables unset the same suite is `1262 pass, 0 fail` (the push gate's run at this head; both counts re-measured at the correction batch, E12 — E7's `1251` does not reproduce). `does-not-affect`: the red follows the exported configuration, not the session titles; it is reported either way, never excused.
- **The docs-generate projection and the roadmap row are emitter output.** `docs/generated/units.md` and the `## Features` row for `857` were written by `bun scripts/docs-generate.mjs`; a later hand edit is the defect.


## Tasks

- [x] P1 — The pure title engine: parse the expanded skill block, read the unit and the step, compose the title, repair the raw XML (validator: `bun test packages/pi-agentic-workflow/test/session-titles.test.mjs` exits 0)
  (Implements: S1, S2, S3, S4, S5)
  - Relevant files: packages/pi-agentic-workflow/src/session-titles.ts, packages/pi-agentic-workflow/test/session-titles.test.mjs
- [x] P2 — The Pi wiring and its registration in the shipped extension entry (validator: `bun test packages/pi-agentic-workflow/test/session-titles.test.mjs` exits 0 and `rg -c 'registerSessionTitles\(pi\)' packages/pi-agentic-workflow/src/extension/index.ts` matches 1)
  (Implements: S1, S5, S7, S8)
  - Relevant files: packages/pi-agentic-workflow/src/extension/session-titles-wiring.ts, packages/pi-agentic-workflow/src/extension/index.ts
- [x] P3 — Documentation: the README section and the two `pi-event-reliability@1` rows (validator: `bun test packages/pi-agentic-workflow/test/event-reliability-matrix.test.mjs` exits 0 and `rg -c '## Session titles' packages/pi-agentic-workflow/README.md` matches 1)
  (Implements: S6, S5)
  - Relevant files: packages/pi-agentic-workflow/README.md, docs/workflow/CONFIG.md, .changeset/857-session-titles.md
- [x] P4 — The unit doc's ledgers, evidence and log close (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-lineage --unit 857-session-titles` exits 0)
  (Implements: S1, S2, S3, S4, S5, S6, S7, S8)
  - Relevant files: docs/features/857-session-titles/SPEC.md
- [x] P5 — Verification: the package suite, the root gate and the changeset in the foreground (validator: `bun scripts/run-root-suite.mjs` exits 0 — 153/153 suites; the package suite's six pre-existing embedding failures are recorded in `## Known pre-existing issues` and `E7`, never claimed green)
  (Implements: S1, S2, S3, S4, S5, S6, S7, S8)
  - Relevant files: packages/pi-agentic-workflow/test/session-titles.test.mjs
- [x] P6 — The external-verify correction batch: frozen-failure corpus first (red), then the fixes, then the doc folds (validator: `bun test packages/pi-agentic-workflow/test/session-titles.test.mjs` exits 0 and `bun test packages/pi-agentic-workflow/test/event-reliability-matrix.test.mjs` exits 0)
  (Implements: S9, S10, S11, S12)
  - Relevant files: packages/pi-agentic-workflow/src/session-titles.ts, packages/pi-agentic-workflow/src/extension/session-titles-wiring.ts, docs/workflow/CONFIG.md, packages/pi-agentic-workflow/README.md, .changeset/857-session-titles.md, docs/features/857-session-titles/SPEC.md, docs/features/857-session-titles/external-verify.md

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | known | Pi 1.8.0's display-name API is `pi.setSessionName(name)` / `pi.getSessionName()`, and it is the name the session selector shows — not just the terminal title | installed `@earendil-works/pi-coding-agent@1.8.0` `dist/core/extensions/types.d.ts:1332-1334`; `docs/extensions.md:1718-1723` (“shown in session selector instead of first message”) | current | O1, O2, O3 |
| PE-002 | known | `/skill:<name> <args>` expands to `<skill name="…" location="…">\n…\n</skill>` plus the args, and Pi's own parser anchors that shape | `dist/core/agent-session.js:1848-1878` (`_expandSkillCommand`), `:64` (`parseSkillBlock`) | current | O1, O3 |
| PE-003 | known | `setSessionName` normalizes newlines and `getSessionName` answers `undefined` for an empty name; setting it refreshes the interactive terminal title immediately | `dist/core/session-manager.js:955-975`; `CHANGELOG.md` → “Fixed extension `pi.setSessionName()` updates to refresh the interactive terminal title immediately” | current | O1, O7 |
| PE-004 | known | Every workflow slash command reaches Pi as `sendUserMessage("/skill:<name> <args>")`, so `before_agent_start` sees the expanded block for every command, not only a typed `/skill:` | `packages/pi-agentic-workflow/src/routing/dispatch.ts:468-479` | current | O1, O3 |
| PE-005 | known | Another extension (pi-web's `session-naming`) may also set the name from the first prompt, and Pi promises no inter-package load order | `dist/pi-packages/session-naming/extensions/index.js` (calls `pi.setSessionName(name)`); `packages/pi-agentic-workflow/src/extension/index.ts` S1 comment (“Pi promises no inter-package load order”) | current | O4, O6 |
| PE-006 | known | The event gate derives the registered listener set from `src/extension/` and compares it with the `pi-event-reliability@1` matrix, so a listener without a row reds the suite | `packages/pi-agentic-workflow/test/event-reliability-matrix.test.mjs:27-34,86-92` | current | O8 |
| PE-007 | known | `before_agent_start` fires for “a submitted prompt, RPC prompt, or `pi.sendUserMessage()`” — the dispatch route above is the third shape | installed `dist/core/extensions/types.d.ts` → `BeforeAgentStartUserEvent` | current | O1, O3 |
| PE-008 | known | The package ships exactly two extension entries (`dist/extension/index.js`, `dist/extension/subagents-entry.js`); `extensions/` is empty and not a shipped entry, so a new file there would never load | `packages/pi-agentic-workflow/package.json` → `pi.extensions`; `ls packages/pi-agentic-workflow/extensions` → empty | current | O7 (S7's named location is adapted) |
| PE-009 | unknown | Whether Pi 1.1.0 (the peer floor) carries `setSessionName` — only 1.8.0 is installed here. The wiring feature-detects the API and registers no listener without it, so an older host degrades to today's behaviour | owner: this unit's README note — `packages/pi-agentic-workflow/README.md` | not-applicable | O7 |
| PE-010 | known | A title is appended as `session_info` metadata and read back through `getSessionName`, so a resumed session can restore the lane's unit from the stored title | `dist/core/session-manager.js:955-975` (`appendSessionInfo`, `getSessionName`) | current | O5 |
| PE-011 | known | pi-web's session namer clips every name to 60 characters (`cleanSessionName` … `.slice(0, 60)`) and never stores raw skill XML — its fallback strips `<skill …>…</skill>` blocks and keeps six words, and its model titles are 2–6 words — so this unit's `Skill:` budget matches the sibling namer (a lane title may exceed it — D6) and a stored raw-XML name comes from another writer | installed `@jmfederico/pi-web/dist/pi-packages/session-naming/generator.js` (`cleanSessionName`, `fallbackSessionName`); its `package.json` version 0.1.0 | current | O11, O12, O14 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, S2 | A skill invocation names the session after the skill (`Skill: <name>`), never the raw XML | P1 | P1 | execute-phase | `bun test packages/pi-agentic-workflow/test/session-titles.test.mjs` exits 0 | the `a skill invocation titles the session after the skill` case | verified |
| O2 | S1, S8 | A session name that is the raw skill XML is repaired, whoever wrote it, and repairing it is not a loop | P1 | P1 | execute-phase | `bun test packages/pi-agentic-workflow/test/session-titles.test.mjs` exits 0 | the `a session name that is the raw skill XML is repaired` and `repairing its own title is not a loop` cases | verified |
| O3 | S3 | `unit-lane <slug>` opens `starting`, a re-entry reports `plan`, `execute-phase … P<k>` reports `implementing phase <k>`, review skills report `review` | P1 | P1 | execute-phase | `bun test packages/pi-agentic-workflow/test/session-titles.test.mjs` exits 0 | the five lane-title cases | verified |
| O4 | S3, S5, PE-005 | A name the extension did not set is never overwritten; once it owns the title, a foreign overwrite does not stop the next lane step | P1 | P1 | execute-phase | `bun test packages/pi-agentic-workflow/test/session-titles.test.mjs` exits 0 | the `a name the extension did not set is never overwritten` and `a foreign name written after the extension owns the title` cases | verified |
| O5 | S3, PE-010 | A resumed session restores the lane's unit from the stored title | P2 | P2 | execute-phase | `bun test packages/pi-agentic-workflow/test/session-titles.test.mjs` exits 0 | the `a resumed session keeps its unit from the stored title` case | verified |
| O6 | S4 | The title engine performs no model or provider work — no import, no call, no prompt | P1 | P1 | execute-phase | `rg -c -e '@earendil-works' -e 'streamSimple' -e 'modelRegistry' packages/pi-agentic-workflow/src/session-titles.ts` exits 1 | the `E` line with the command and its exit 1 | verified |
| O7 | S5, PE-001, PE-003 | The wiring uses only `pi.on`, `pi.setSessionName` and `pi.getSessionName`; a host without the naming API registers no listener | P2 | P2 | execute-phase | `bun test packages/pi-agentic-workflow/test/session-titles.test.mjs` exits 0 | the `a host without the naming API registers no listener` case | verified |
| O8 | S5, PE-006 | Both new listeners are documented in the `pi-event-reliability@1` matrix, so the event gate agrees with the source | P3 | P3 | execute-phase | `bun test packages/pi-agentic-workflow/test/event-reliability-matrix.test.mjs` exits 0 | the gate's `every event the extension registers has a matrix row` case | verified |
| O9 | S6 | The package README documents the behaviour, the precedence rule and the lane step map | P3 | P3 | execute-phase | `rg -c '## Session titles' packages/pi-agentic-workflow/README.md` matches 1 | the `E` line with the command and its count | verified |
| O10 | S7, PE-008 | The wiring is registered by the shipped extension entry, not by an unloadable file under `extensions/` | P2 | P2 | execute-phase | `rg -c 'registerSessionTitles\(pi\)' packages/pi-agentic-workflow/src/extension/index.ts` matches 1 | the `E` line with the command and its count | verified |
| O11 | S1, S3 | A plain prompt, a custom message or a malformed event changes nothing, and an over-long `Skill:` title is clipped to the display budget (a lane title keeps its grammar — O15) | P1 | P1 | execute-phase | `bun test packages/pi-agentic-workflow/test/session-titles.test.mjs` exits 0 | the `a prompt that names no skill changes nothing` and `an over-long title is clipped` cases | verified |
| O12 | S9 · external-verify B2 | A raw `<skill …>` overwrite of a title this wiring owns restores that composed title; an unowned raw name still repairs to `Skill: <name>`, and neither path loops | P6 | P6 | execute-phase | `bun test packages/pi-agentic-workflow/test/session-titles.test.mjs` exits 0 | the `a raw-XML overwrite restores the title this wiring already composed` case | verified |
| O13 | S9 · external-verify B1 | The listener count in the `pi-event-reliability@1` prose equals the set the source registers | P6 | P6 | execute-phase | `bun test packages/pi-agentic-workflow/test/event-reliability-matrix.test.mjs` exits 0 | the `the prose count above the matrix matches the registered set` case | verified |
| O14 | S9 · external-verify A3, A6 | The block parsers are anchored where Pi puts the block: a prompt that quotes a block without leading with it is not an invocation, and a readable name that merely contains a tag is not repaired | P6 | P6 | execute-phase | `bun test packages/pi-agentic-workflow/test/session-titles.test.mjs` exits 0 | the `a prompt that quotes a block without leading with it is not an invocation` and `a readable name that merely contains a skill tag is not the defect` cases | verified |
| O15 | S9 · external-verify A4 (owner order D6) | A lane title keeps its `unit-lane <unit>: <step>` grammar whole — the display budget never cuts through the unit or the step — and `parseSessionTitle` round-trips the full unit; the budget still clips `Skill:` titles | P6 | P6 | execute-phase | `bun test packages/pi-agentic-workflow/test/session-titles.test.mjs` exits 0 | the `an over-long lane title keeps its unit and step whole` and `an over-long title is clipped to the display budget` cases | verified |

## Triaged steps

```text
TRIAGE — 857-session-titles (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: release: small scope
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .agentic-workflow/relays/857-session-titles
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/857-session-titles/ (charter → docs/features/857-session-titles/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 857-session-titles P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/857-session-titles/status.md then dispatch_relay(packet: ".agentic-workflow/relays/857-session-titles", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review
```

The owner's inline protocol supersedes the `design` and `review` catalog steps for this run: the requirements are the issue's own text and §5 of the protocol is the plan; the owner reviews the diff himself (no `review-change`, no `audit-pr`, no fold cycle). It also answers the relay seam inline — §4 forbids the relay packet for this change, and the lane runs as one session through P1–P5. `release` is the changeset in P3 plus the roadmap settle after the PR opens.

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-06, the request, verbatim:
  ```
  Apply to this repository: issue #857

  ## 0. Resolve the intent from state before acting

  ...
  ```
  The request is the owner's inline protocol carrying `issue #857`; the issue body is quoted verbatim as S1–S8 in `## Specs`.
- **L2** — 2026-12-06 23:27, a concurrent session (qwen4-35b-a3b, main worktree) wrote `src/extension/session-titles.ts` and edited `index.ts` in this worktree without the implementation mandate. Displaced: the tracked file restored with `git checkout --`, the untracked draft removed before it compiled (it subscribed to a `message` event Pi does not carry and wrote `ctx.ui.setTitle`, not the display name). The session was told to stand down before this unit wrote a line. `D1`.
- **D1** — 2026-12-06, owner protocol §0/§4: the session whose mandate is `Apply to this repository: issue #857` owns the worktree; a competing session's uncommitted draft is displaced and disclosed, never merged. Authority: the task prompt's live-tree guard and mismatch contract.
- **D2** — 2026-12-06, S7's named location `extensions/session-titles.ts` is adapted to `src/session-titles.ts` + `src/extension/session-titles-wiring.ts` registered by the shipped entry: the package declares only `dist/extension/index.js` and `dist/extension/subagents-entry.js`, so a file under `extensions/` never loads (`PE-008`). Authority: S5 (“works with the existing Pi extension API”) and the package manifest.
- **D3** — 2026-12-06, the surface is `pi.setSessionName()` rather than S5's `ctx.ui.setTitle()`: the display name is what the session selector shows, and `setSessionName` refreshes the terminal title too (`PE-001`, `PE-003`). Authority: the installed host's own API and documentation.
- **E1** — 2026-12-06, `cd packages/pi-agentic-workflow && bun test --timeout=10000 test/session-titles.test.mjs` · exit 0 · `25 pass, 0 fail`.
- **E2** — 2026-12-06, `rg -c '@earendil-works|streamSimple|modelRegistry' packages/pi-agentic-workflow/src/session-titles.ts` · exit 1 · no match (O6).
- **E3** — 2026-12-06, `cd packages/pi-agentic-workflow && bun test --timeout=10000 test/event-reliability-matrix.test.mjs` · exit 0 · `6 pass, 0 fail` (O8).
- **E4** — 2026-12-06, `rg -c '^## Session titles' packages/pi-agentic-workflow/README.md` · exit 0 · `1` (O9).
- **E5** — 2026-12-06, `rg -c 'registerSessionTitles\(pi\)' packages/pi-agentic-workflow/src/extension/index.ts` · exit 0 · `1` (O10).
- **E6** — 2026-12-06, `bun test packages/pi-agentic-workflow/test/alias-coverage.test.mjs` · exit 0 · `16 pass, 0 fail` — the README's `## Commands` table is still exactly the catalogue plus the code doors after the new section landed.
- **E7** — 2026-12-06, differential: `bun run test` in `packages/pi-agentic-workflow` · exit 1 with the shell's `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` exported · `1251 pass, 6 fail` at this head and the same six at base `f3de4dec2`; with those variables unset the same suite exits 0 with `1258 pass, 0 fail` (the push gate's run). No failure was added (recorded under `## Known pre-existing issues`).
- **P1** — 2026-12-06, the pure title engine landed against the red suite · `47b8f4628` (`7690782c9` is the red commit).
- **P2** — 2026-12-06, the wiring and its registration in the shipped entry · `47b8f4628`.
- **P3** — 2026-12-06, the README section, the two `pi-event-reliability@1` rows and the changeset · `1098c123b`; the roadmap row and `docs/generated/units.md` are the emitter's output.
- **P4** — 2026-12-06, the ledgers closed: every obligation `verified` against a foreground validator; the tasks above are the plan's own record.
- **E8** — 2026-12-06, `bun scripts/run-root-suite.mjs` · exit 0 · `root gate: 153 suite(s) · 4 worker(s)`; `153 PASS`, `0 FAIL`.
- **G1** — 2026-12-06, the root gate run above is the unit's whole-tree gate: `bun scripts/run-root-suite.mjs` · exit 0.
- **P5** — 2026-12-06, verification: the package suite (E7), the root gate (E8/G1) and the changeset lint (exit 0).
- **E9** — 2026-12-07, `rg -c -e '@earendil-works' -e 'streamSimple' -e 'modelRegistry' packages/pi-agentic-workflow/src/session-titles.ts` · exit 1 · no match — the O6 cell is now non-vacuous (the previous `\|` spelling matched a literal pipe and could never fail; external-verify A2).
- **L3** — 2026-12-07, the correction request, verbatim:
  ```
  Apply to this repository: triage and fix those that deserve to fix but understand the context before fix and check you haven't broke another different thing, if you have done, start the loop again until you fixed full symbol/related stuff
  ```
  Routed by the local-apply protocol §0 as `fix findings`: the target is this unit's `external-verify.md` receipt (2026-12-07, NEEDS-DECISION, B1/B2 + A1–A7); the protocol that carries it is the owner's correction order (§9 bounds: one batch → one blockers-only recheck).
- **E10** — 2026-12-07, red corpus at `31abb43d` · `bun test packages/pi-agentic-workflow/test/session-titles.test.mjs` · exit 1 · 25 pass, 3 fail (the B2/A3/A6 reproducers), and `bun test packages/pi-agentic-workflow/test/event-reliability-matrix.test.mjs` · exit 1 · 6 pass, 1 fail (the B1 reproducer).
- **E11** — 2026-12-07, `bunx tsc` · exit 0, then the same two suites at `67d67ad0` · exit 0 · 28 pass, 0 fail and 7 pass, 0 fail.
- **E12** — 2026-12-07, `bun run test` in `packages/pi-agentic-workflow` · exit 1 with `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` exported · 1256 pass, 6 fail (1262 total; the same six names as E7) and exit 0 with them unset · 1262 pass, 0 fail — supersedes E7's pass count, which does not reproduce (1252 measured at the receipt's head, not 1251).
- **D4** — 2026-12-07, the correction triage (S9): B1, B2, A1, A2, A3, A5, A6 and A7 fixed in this batch (F1–F8); A4 wontfix — every in-budget fix for the 60-character clip trades either the read-back unit or the declared budget, and no real unit slug reaches the colon-losing length (re-trigger dated in `## Future`). Authority: the owner's correction order and `external-verify.md`.
- **F1** — 2026-12-07, external-verify B1 folded: `docs/workflow/CONFIG.md`'s listener count now reads 12, matching the source, pinned by the O13 case · `67d67ad0`.
- **F2** — 2026-12-07, external-verify B2 folded: a raw-XML overwrite restores the composed title (`session-titles-wiring.ts`), making the matrix cell true; O12 case green · `67d67ad0`.
- **F3** — 2026-12-07, external-verify A1 folded: the Impact sentence now says ten events, the base's own count · `67d67ad0` (doc fold in this batch's docs commit).
- **F4** — 2026-12-07, external-verify A2 folded: the O6 cell now runs the non-vacuous `-e` chain (E9), so the validator can fail · `e26cbf27`.
- **F5** — 2026-12-07, external-verify A3 + A6 folded: both block parsers are `^`-anchored where Pi puts the block; O14 cases green · `67d67ad0`.
- **F6** — 2026-12-07, external-verify A5 folded: E12 re-measures the suite and the Known-issues bullet now carries 1256/1262 · this docs commit.
- **F7** — 2026-12-07, external-verify A6 folded with F5 (same anchor change) · `67d67ad0`.
- **F8** — 2026-12-07, external-verify A7 folded: `## Next` no longer pins a commit count · the batch's close commit.
- **P6** — 2026-12-07, the correction batch in three commits: ledgers frozen `e26cbf27`, corpus red `31abb43d`, fixes + doc folds `67d67ad0` and this docs commit; every validator re-run in the foreground (E9–E12).
- **G2** — 2026-12-07, `bun scripts/run-root-suite.mjs` · exit 0 · `root gate: 153 suite(s) · 4 worker(s)`; 153 PASS, 0 FAIL at `07414a1f2`. Runs 1–2 reded only `scripts/corpus-delta-check.test.mjs` (spawn failures under box load: `git archive … failed (null)`, different shas each time); the same red reproduces at the pre-batch head `404522010` under the same load in a scratch worktree — environmental, not change-caused; the suite alone is 31/0.
- **G3** — 2026-12-07, `bun scripts/docs-generate.mjs --check` · exit 0 · verdict PASS · `bun scripts/lint-changeset.mjs` · exit 0 · all ok · `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 857-session-titles validate` · exit 0 · `ok: true` · `bun scripts/check-skill-context.mjs` and `--documents` · exit 0 · PASS 33 skills, PASS 8 documents.
- **G4** — 2026-12-07, `bun scripts/run-root-suite.mjs --jobs 2` · exit 0 · 153 PASS, 0 FAIL at `e1e812da8` (the branch head carrying the journal fragment). The default-jobs run 4 reded only `scripts/corpus-delta-check.test.mjs` again on the load-class spawn failure (`7690782c9 does not resolve to a commit`, box load 7.7) — the same class as runs 1–2, base-reproduced at `404522010`; the suite alone is 31/0.
- **D5** — 2026-12-07, the branch push runs under the pre-push hook's documented escape hatch `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` (the hook's own contract: "record why in the PR"). Reason: the offline gate's only red across three attempts was `scripts/corpus-delta-check.test.mjs`'s real-tree case failing under box load (`git archive … failed (null)` / `… does not resolve to a commit`, a different sha each time, plus the 90s in-test timeout) — reproduced at the pre-batch head `404522010` in a scratch worktree, green alone on the merged tree (31/0), and green in the full gate twice (G2 default-jobs at `07414a1f2`, G4 `--jobs 2` at `e1e812da8`); every push ran with the documented keyless `env -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_* -u NAN_API_KEY` scrub, so no environment-bound check was dropped for want of attribution and no suite, assertion or allowlist was touched. Authority: the owner's "Commit & push all changes" order and the hook's own hatch contract.
- **D6** — 2026-12-07, owner order verbatim: "Arregla A4" — A4 is fixed after all, superseding D4's wontfix. The fix keeps every declared contract: the 60-character budget still clips `Skill:` titles, while a lane title is never cut through its unit or step, so `parseSessionTitle` round-trips the full unit on resume (O15). The old case's lane-side ≤60 assertion is the behavior this order changes: its input moves to a long skill name and the lane rule gains its own case. Authority: the owner's fix order.
- **E13** — 2026-12-07, A4's red corpus at `e328f81d` · `bun test packages/pi-agentic-workflow/test/session-titles.test.mjs` · exit 1 · 28 pass, 1 fail (the `an over-long lane title keeps its unit and step whole` case; the amended budget case green).
- **E14** — 2026-12-07, `bunx tsc` · exit 0, the same suite at `5a365dc4` · exit 0 · 29 pass, 0 fail; `bun run test` in `packages/pi-agentic-workflow` scrubbed · exit 0 · 1263 pass, 0 fail, and with the embedding variables set · exit 1 · 1257 pass, 6 fail (the same six as E12).
- **F9** — 2026-12-07, external-verify A4 folded by owner order (D6): lane titles keep their grammar past the 60-character budget while `Skill:` titles keep the budget (O15 case green; README, changeset and the module comment now say so) · `5a365dc4`.
- **G5** — 2026-12-07, `bun scripts/run-root-suite.mjs --jobs 2` · exit 0 · 153 PASS, 0 FAIL at `5a365dc4` (corpus-delta 44.9s) · `docs-generate --check` PASS · `lint-changeset` ok · `check-skill-context` and `--documents` PASS · O9/O10 counts 1/1 · O6 `rg -c -e …` exit 1.

## Next

Hand the corrected diff to the owner as the external verifier: the receipt's dated addendum (`external-verify.md`) carries the batch's dispositions and the blockers-only recheck, every obligation O1–O14 is `verified`, the root gate is green at the batch's head (G2), and the six environment-bound embedding failures stay named rather than excused (E7/E12). No self-approval — a passing suite grants nothing by itself.

## References

- Issue [#857](https://github.com/gtrabanco/agentic-workflow/issues/857) — `Closes #857`.
- `packages/pi-agentic-workflow/package.json` — the shipped extension entries (`PE-008`).
