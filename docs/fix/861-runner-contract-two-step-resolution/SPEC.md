---
type: fix
scope: small
roadmap_summary: Issue [#861](https://github.com/gtrabanco/agentic-workflow/issues/861) (fix-now 2026-12-11) — RUNNER.md documents the pin and pi-session mapping but not the two-step resolution flow for users outside pi (`runner resolve` → use the resolved command); route `/unit-lane --fix 861`
---

# fix/861-runner-contract-two-step-resolution

> Fix specification — the runner contract teaches the **symbolic** form
> (`runner <subcommand> [args...]`) and the pi-session mapping, and stops there:
> a reader outside pi holds a token that names no executable and has no stated
> way to turn it into a command. `runner resolve` exists (feature #555) and
> answers `RUNNER RESOLVED — <source>` plus the exact `argv` to spawn, but no
> page orders the two steps, so the page's own answer is unreachable from the
> page. This unit documents the resolution route in the file that owns the
> invocation contract, and nowhere else.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi-coding-agent","reasoning_effort":"high"}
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

## Issue

`#861` — tracked issue in the project's forge. The PR (or, for this local
unpublished change, the owner's hand-off) closes it via `Closes #861`.

## Specs

**S1 — Apply issue #861 to this repository.**
> Apply to this repository: issue #861

**S2 — The symbolic form is used without the resolution step.**
> The `runner-contract` skill and `RUNNER.md` reference use `runner <subcommand>` as a symbolic form, but don't clearly document that users must first resolve the correct invocation before using it.

**S3 — The current state the issue read: two steps, shown as one.**
> The documentation says:
> ```text
> runner <subcommand> [args...]
> ```
>
> But `runner` is not a direct executable. Users must:
>
> 1. **First resolve** which launcher and version to use:
>    ```bash
>    bunx @gtrabanco/agentic-workflow@canary runner resolve
>    ```
>
> 2. **Then use** the resolved command:
>    ```bash
>    bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261206.1 unit-route 855
>    ```

**S4 — The gap, as three missing facts.**
> Neither the skills nor the RUNNER.md reference explain:
> - That `runner` is not a direct command
> - That users must resolve first with `bunx @gtrabanco/agentic-workflow@<version> runner resolve`
> - That the resolved output gives the exact command to use

**S5 — The proposed fix: a `## The two-step invocation` section.**
> Update `skills/runner-contract/references/RUNNER.md` to document the two-step flow:
>
> ```markdown
> ## The two-step invocation
>
> Runner commands require resolution before use:
>
> 1. **Resolve the runner** (once per session or when the pin changes):
>    ```bash
>    bunx @gtrabanco/agentic-workflow@canary runner resolve
>    ```
>
> 2. **Use the resolved command** for all subsequent invocations:
>    ```bash
>    bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261206.1 <subcommand> [args]
>    ```
>
> The resolver checks `AGENTIC_WORKFLOW_RUNNER`, then tries `bunx`, `npx --yes`, and `pnpm dlx` in order, returning the first eligible candidate at the pinned version.
> ```

**S6 — The issue's acceptance criteria.**
> - [ ] RUNNER.md documents the two-step flow with examples
> - [ ] Skills that invoke runner commands reference the resolution step
> - [ ] The `runner resolve` command is mentioned in the skill documentation
> - [ ] Examples show both the resolve step and the actual invocation

**S7 — The context that dates the gap.**
> This was discovered when users encountered confusion about how to invoke runner commands. The `runner resolve` command exists (feature #555) but its usage isn't documented in the skills.

## Acceptance criteria

Frozen at the cut. One observable criterion per requirement; each names the check
that proves it.

1. **AC-S1** — The unit is applied: `docs/fix/861-runner-contract-two-step-resolution/SPEC.md`
   exists with its ledgers, and the roadmap row for issue #861 reads the unit in
   progress. Proved by: `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap check docs/fix/861-runner-contract-two-step-resolution/SPEC.md`
   exits 0.
2. **AC-S2, AC-S4** — The contract answers the three missing facts in one section:
   `rg -c '^## The two-step resolution' skills/runner-contract/references/RUNNER.md`
   matches exactly 1, and that section sits between `## What a skill cites` and
   `## What the pin buys: one download, then a cache hit`. Proved by:
   `bun test scripts/runner-launcher-drift.test.mjs` exits 0 (the contract's
   sanctioned form still parses) and the section's own readback in `## Log` E3.
3. **AC-S3** — The two steps are shown as two steps, each with an example: the
   section carries a resolve invocation naming `runner resolve` and a second
   fenced block carrying the answered `argv:` line the reader executes. Proved
   by: `rg -c '^argv: ' skills/runner-contract/references/RUNNER.md` matches 1
   and `rg -n '^## The (invocation|two-step resolution)'` orders the section after
   `## What a skill cites`.
4. **AC-S5** — The documentation landed in the file the request names, with the
   deviations from its sample markup recorded as decisions instead of silently
   applied: `rg -c 'agentic-workflow@canary' skills/runner-contract/references/RUNNER.md`
   matches 0 and `rg -c '@latest' skills/runner-contract/references/RUNNER.md`
   matches 0, while `bun test scripts/normative-drift.test.mjs` exits 0 (the
   exact-pin literal rule still holds).
5. **AC-S6.1, AC-S6.3** — RUNNER.md's `## The two-step resolution` section and
   the `runner resolve` row agree on the answer grammar: `rg -c 'RUNNER RESOLVED — ' packages/agentic-workflow/src/runner/runner.mjs`
   matches 1 and the section states that same head and its `argv:` line. Proved
   by: the `## Log` E4 readback of the real shipped answer.
6. **AC-S6.2** — The skill documentation references the resolution step without
   restating it: `rg -c 'two-step resolution' skills/runner-contract/SKILL.md`
   matches 1 and `rg -c 'bunx' skills/runner-contract/SKILL.md` matches 0 (the
   pointer names the owner, never a launcher). Proved by:
   `bun test scripts/runner-launcher-drift.test.mjs` exits 0.
7. **AC-S6.4** — Both examples exist and are the sanctioned forms: the resolve
   call and the executed `argv` both spell the scoped package at `<pin>`, and
   `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --skill runner-contract`
   exits 0 with the reference inside its declared ceiling.

## Impact

- **The contract file.** `skills/runner-contract/references/RUNNER.md` gains one
  section (`## The two-step resolution`) between `## The invocation` and
  `## What a skill cites`; the pin block, the closed set, the pi mapping, the
  override section and the `## Subcommands` table are untouched.
- **The skill page.** `skills/runner-contract/SKILL.md` gains one pointer
  sentence naming that section — the resolution route is not restated there
  (`IR11`: the launcher, the pin and the route have one owner).
- **The reference budget.** `docs/workflow/SKILL_CONTEXT_BUDGETS.json`'s
  `runner-contract.referenceEstimateMax` re-bases by the manifest's own
  arithmetic, with a `referenceSources` row recording the measurement and its
  cause; the `skills` section has no emitter, so that row is a declared hand
  edit, never a silent one.
- **What stops being true.** The claim "RUNNER.md documents the pin and the
  pi-session mapping but not the two-step flow" (roadmap line 295) stops being
  true at this change; the roadmap row is settled through the deterministic
  writer, not by hand.
- **Not touched.** Every skill that cites the symbolic form keeps citing it plus
  `RUNNER.md` (its pointer is the section this unit adds); no skill gains a
  launcher spelling, and no command named by a skill is added or removed.

## Surfaces

- `skills/runner-contract`
- `docs/workflow` (the budgets manifest)
- `docs/fix/861-runner-contract-two-step-resolution`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| A skill's citation of the symbolic form | the citation already points at `RUNNER.md`; that page now carries the route the citation resolves through | `skills/runner-contract/SKILL.md` § What a skill cites → `RUNNER.md` § The two-step resolution |
| A reader outside pi executing a skill's command | the two steps, the answered grammar and the refusal, in the file the citation names | `skills/runner-contract/references/RUNNER.md` |
| The context budget gate (`runner skill-context`) | the reference ceiling re-based with its recorded source | `docs/workflow/SKILL_CONTEXT_BUDGETS.json` |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| `n/a` — the charter declares no `Standing requirements` list; this unit touches documentation only | — | `n/a` — the charter's standing-requirements slot is absent (this repository's `## Project charter` carries no such section), so the section degrades to this recorded row per the template's own rule |
| Documentation currency (README/docs ship with the change) | `RUNNER.md`, `SKILL.md`, the budgets manifest, the roadmap row | covered — all four land in this same change |

## Retirements

Nothing is retired: this is a strictly additive prose change. The template's
alternative — the `runner residual-classify --inventory --base <rev>` table — is
`n/a` here with its reason: the change adds no executable surface, no manifest
key and no document, so an inventory over the diff would enumerate only edits to
existing prose files, which is not the state the classifier answers.

## Non-goals

- No change to the resolver's behaviour, its candidate set, its floors or its
  refusal text (`packages/agentic-workflow/src/runner/resolve.mjs` is untouched).
- No new subcommand, flag or grammar; no new gate.
- No launcher or pin restated in a skill (`IR11`, and
  `scripts/runner-launcher-drift.mjs` fails the tree when one appears).
- No `@canary` / hard-coded version taught as the invocation (`IR6` spirit and
  the file's own pin rule): the sample markup in S5 is quoted verbatim and
  deliberately not transcribed — see `## Log` D2.
- No edit to the pi-session mapping block, and no pi package change: the
  mapping's `outside-pi` row already points at this file.
- No change to `docs/workflow/SETUP.md`'s bootstrap route or to the tutorial's
  other pages; the issue scopes the fix to the contract and the skill.

## Risk tier

- **Tier** — `standard` · **Task Size** — understood: yes · contained risk: contained · resumable-from-diff: yes
- **Named high-risk item** — none — not a high-tier unit

Verdict measured at the cut over the change's own scope
(`ceremony tier classify --paths skills/runner-contract/references/RUNNER.md,skills/runner-contract/SKILL.md,docs/workflow/SKILL_CONTEXT_BUDGETS.json`):
`standard` / `executable-content`, because the budgets manifest is machine-read
configuration. Recorded verbatim in `## Log` D1 together with the reason the
unit doc exists at all.

## Future

- `open` — 2026-12-08: whether the pi-session mapping's `outside-pi` row should
  name the resolution section explicitly. Not required by S6 (the row already
  points at this file) and deferred rather than silently applied.

## Future cost

- A future release that moves the resolve answer's head (`RUNNER RESOLVED — `)
  or its `argv:` line must update the section and AC-S5's check together; the
  prose names the grammar rather than paraphrasing it. Binds: whoever changes
  `packages/agentic-workflow/src/runner/runner.mjs`.

## Applicable tests

- `bun test scripts/runner-launcher-drift.test.mjs` — the contract still declares
  the symbolic form the pin reads, and no launcher drifted into the new prose.
- `bun test scripts/normative-drift.test.mjs` — the exact-pin literal and the
  normative-surface tables still resolve.
- `bun test scripts/invocation-drift.test.mjs` — the tool-choice box and the
  fallback rule still hold.
- `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --skill runner-contract`
  — the reference sits inside its declared ceiling.
- `runner test-impact --base <rev>` — the verdict for a prose-only change.

## Known pre-existing issues

- The forge issue #861 is `closed / completed` (2026-12-07) while its roadmap row
  reads `pending` and the documented gap still reproduces at this head —
  `does-not-affect`: the roadmap row is the worklist this fix follows, and the
  discrepancy is recorded in `## Log` D3 rather than repaired by re-opening the
  issue (a forge write this local flow does not make).
- `docs/workflow/SKILL_CONTEXT_BUDGETS.json`'s `runner-contract.referenceSources`
  row for issue #717 quotes `product-audit` measurements inside the
  `runner-contract` entry — a copy-paste leftover from an earlier edit —
  `does-not-affect`: it is a provenance note, not a contract, and this unit does
  not rewrite an older row's record.

## Tasks

- P1 — Freeze this unit's specification and ledgers, with the three reproducers
  that fail at the base head recorded as the frozen-failure corpus.
  (validator: `rg -c '^## The two-step resolution' skills/runner-contract/references/RUNNER.md`
  matches 0 at the base head and `bun packages/agentic-workflow/bin/agentic-workflow.mjs scaffold-contract check docs/fix/861-runner-contract-two-step-resolution/SPEC.md`
  exits 0)
  (Implements: S1, S2, S4)
  - Relevant files: docs/fix/861-runner-contract-two-step-resolution/SPEC.md
- P2 — Document the two-step resolution in the contract, and point the skill page
  at it without restating it.
  (validator: `rg -c '^## The two-step resolution' skills/runner-contract/references/RUNNER.md`
  matches 1, `rg -c '^argv: ' skills/runner-contract/references/RUNNER.md`
  matches 1, `rg -c 'two-step resolution' skills/runner-contract/SKILL.md` matches 1,
  and `bun test scripts/runner-launcher-drift.test.mjs` exits 0)
  (Implements: S2, S3, S4, S5, S6, S7)
  - Relevant files: skills/runner-contract/references/RUNNER.md, skills/runner-contract/SKILL.md
- P3 — Re-base the reference ceiling with its recorded source.
  (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --skill runner-contract`
  exits 0 and the manifest's `runner-contract.referenceSources` carries this
  unit's row)
  (Implements: S5)
  - Relevant files: docs/workflow/SKILL_CONTEXT_BUDGETS.json
- P4 — Verify the unit and settle its state: the declared gates, the roadmap row
  through the deterministic writer, the generated projection, and the session
  journal fragment.
  (validator: `bun scripts/local-gate.mjs --skip-network` exits 0 and
  `bun scripts/docs-generate.mjs --check` exits 0)
  (Implements: S1, S6)
  - Relevant files: docs/ROADMAP.md, docs/generated/, .agentic-workflow/journal/

### Planning evidence

Every source below was read at this cut (head `a14c799e7`); a claim carried from
training is never `confirmed`, and an unsampled assumption is `unknown` with an
owner.

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | measured-run | `runner resolve` prints the two-line answer the section must teach, and accepts the subcommand and its arguments so the printed `argv` is spawnable as-is | `bun packages/agentic-workflow/bin/agentic-workflow.mjs runner resolve` → `RUNNER RESOLVED — bunx` / `argv: bunx @gtrabanco/agentic-workflow@5.0.1`; `packages/agentic-workflow/src/runner/runner.mjs:41-52` (usage `runner resolve [--json] [<subcommand> [args...]]`, the two output lines) | measured 2026-12-08 (this session) | O1, O2, AC-S3 |
| PE-002 | committed-source | The pin is read from the crate manifest at answer time, never restated by the resolver, and the drift gate recomputes the literal RUNNER.md states | `packages/agentic-workflow/src/runner/resolve.mjs:238` (`manifest.version` into `<pin>`), `scripts/normative-drift.test.mjs:723-738` (the `literal:` rule), `docs/workflow/SKILL_CONTEXT_BUDGETS.json`'s `rendered-facts` row for `skills/runner-contract/references/RUNNER.md` | read 2026-12-08 (this session) | O5, AC-S4 |
| PE-003 | committed-source | The launcher ban reads code contexts only and sanctions the scoped, exact-version spelling, so the new examples are legal in a fence while a scope-less one would fail | `scripts/runner-launcher-drift.mjs:11-40` (the rule and its two structural properties), `:170-230` (fence/span/line contexts, the qualified-token boundary) | read 2026-12-08 (this session) | O4, AC-S6 |
| PE-004 | measured-run | The reference budget is a per-skill estimate ceiling with a declared re-base arithmetic (`ceil(measured × 1.10)`) and no emitter, so a hand edit recorded in `referenceSources` is the sanctioned path | `docs/workflow/SKILL_CONTEXT_BUDGETS.json` `runner-contract` entry (ceiling 5379; the issue #858 row states the arithmetic and the no-emitter rule) | read 2026-12-08 (this session) | O5, AC-S7 |
| PE-005 | committed-source | The pi bundle injects the `runner-mapping@1` block into staged skill pages but never RUNNER.md, so this unit needs no pi package change | `packages/pi-agentic-workflow/scripts/bundle-skills.mjs:39-59`, `packages/pi-agentic-workflow/test/runner-mapping-injection.test.mjs:86-90` (byte-equal to the canon block) | read 2026-12-08 (this session) | D2; AC-S6 |
| PE-006 | measured-run | The three reproducers are red at the cut head: no resolution section, no `argv:` example, no skill-page pointer | `rg -c '^## The two-step resolution' skills/runner-contract/references/RUNNER.md` → 0; `rg -c '^argv: '` → 0; `rg -c 'two-step resolution' skills/runner-contract/SKILL.md` → 0 (recorded `E1`) | measured 2026-12-08 (this session) | O1, O2, O3, AC-S2, AC-S3 |
| PE-007 | measured-run | The documentation gates are green at the cut head, so the section's landing is measured against a known-good tree rather than another failure | `bun test scripts/runner-launcher-drift.test.mjs` and `bun test scripts/normative-drift.test.mjs` exit 0 (recorded `E2`) | measured 2026-12-08 (this session) | O4, O5 |

### Obligations

Shape owned by `skills/pre-execution-review/references/LEDGERS.md` §2. Every row
is `planned` at the cut; a row flips to `verified` only after its validator ran
in the foreground with the evidence recorded where `required-evidence` says.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S2, S4 | A reader outside pi can turn the symbolic form into a concrete command: one section states the route from `runner <subcommand>` to the command to execute | P2 | P2 | execute-phase | `rg -c '^## The two-step resolution' skills/runner-contract/references/RUNNER.md` matches 1 | the section read back in full at the head; `## Log` E3 | planned |
| O2 | S3, S6.4 | Both steps appear as steps with their own example, and the second example is the answer's own `argv:` line — the resolve call carries the subcommand and its arguments | P2 | P2 | execute-phase | `rg -c '^argv: ' skills/runner-contract/references/RUNNER.md` matches 1 and `rg -c '^## The two-step resolution' skills/runner-contract/references/RUNNER.md` matches 1 | `## Log` E3 (the section) and E4 (the real answer it quotes) | planned |
| O3 | S6.2, S6.3 | The skill documentation references the resolution step and names `runner resolve` without restating the launcher or the pin | P2 | P2 | execute-phase | `rg -c 'two-step resolution' skills/runner-contract/SKILL.md` matches 1 and `rg -c 'bunx' skills/runner-contract/SKILL.md` matches 0 | the two counts recorded in `## Log` E3 | planned |
| O4 | S5, S6 | Invariant: no launcher drift enters the shipped prose — the new fenced examples are the scoped, pinned forms, and the contract still declares the symbolic head the pin reads | P2 | P2 | execute-phase | `bun test scripts/runner-launcher-drift.test.mjs` exits 0 | the suite's pass count at the head; `## Log` G2 | planned |
| O5 | S5, S6 | Invariant: the pin stays exact and single-sourced — the route teaches `<pin>`, never `@canary` or `@latest`, and the drift gate still recomputes the literal | P2 | P2 | execute-phase | `bun test scripts/normative-drift.test.mjs` exits 0 and `rg -c 'agentic-workflow@canary' skills/runner-contract/references/RUNNER.md` matches 0 | the suite verdict plus the zero-count readback; `## Log` G3 | planned |
| O6 | S3, S4 | Required failure state: the section states the resolver's typed refusal — `RUNNER REFUSAL —` at exit 2 naming every candidate it tried — so a reader whose tree resolves nothing has the repair, not a silent skip | P2 | P2 | execute-phase | `rg -c 'RUNNER REFUSAL —' skills/runner-contract/references/RUNNER.md` matches 2 (the section and the `## Subcommands` row) | `## Log` E3 readback of the section | planned |
| O7 | S5, S6 | The reference stays inside a declared budget: the ceiling is re-based by the manifest's arithmetic with its cause recorded, never silently exceeded | P3 | P3 | execute-phase | `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --skill runner-contract` exits 0 | the command's per-file measurement line; `## Log` G4 | planned |
| O8 | S1, S6 | The unit's state is settled through the writers: the roadmap row names this unit and the generated projection matches the tree | P4 | P4 | execute-phase | `bun scripts/docs-generate.mjs --check` exits 0 | the check's verdict; `## Log` G5 | planned |

## Triaged steps

> Verbatim from `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-route
> --triage 861-runner-contract-two-step-resolution` after the doc was cut:

```text
TRIAGE — 861-runner-contract-two-step-resolution (fix)
Steps: plan, implement, evidence, review, docs
Tiers: plan: cheap, implement: cheap, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, tests: tests n/a, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/861-runner-contract-two-step-resolution
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/861-runner-contract-two-step-resolution/ (charter → docs/fix/861-runner-contract-two-step-resolution/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 861-runner-contract-two-step-resolution P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/861-runner-contract-two-step-resolution/status.md then dispatch_relay(packet: ".agentic-workflow/relays/861-runner-contract-two-step-resolution", leg: "1") as the final action · legs: 5 = 4 phases + 1 coherence review
```

The machine answers `tests: tests n/a` — the unit changes no executable path,
so it runs the existing documentation gates and `runner test-impact` instead of
inventing a suite (`AGENTS.md` §Tests first: a prose-only change answers
`empty`). The lane runs inline (owner's apply workflow, §4): no Relay packet is
cut and the `relay-next` addendum is not acted on; the review step is the
owner's external verification.

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-08, the request, verbatim:
  ```
  Apply to this repository: issue #861
  ```
- **L2** — 2026-12-08, the issue's own text (the six quoted requirements above
  are its sections in order; nothing is summarized into them).
- **D1** — 2026-12-08, the tier was measured, not chosen:
  `ceremony tier classify --paths skills/runner-contract/references/RUNNER.md,skills/runner-contract/SKILL.md,docs/workflow/SKILL_CONTEXT_BUDGETS.json,docs/fix/861-runner-contract-two-step-resolution/SPEC.md`
  → `standard` / `executable-content` (the budgets manifest is machine-read
  configuration). The unit doc exists because the owner's local instruction (§5)
  freezes the planning ledgers for this surgery — a nearer instruction than the
  template's `passive` shortcut, which the `passive` verdict would otherwise have
  allowed; the ceremony outside the ledgers stays passive: no review pack, no
  lane machinery, the deterministic gates only.
- **D2** — 2026-12-08, the sample markup in S5 is quoted and not transcribed:
  it teaches `@canary` and a hard-coded canary version, and this file's own pin
  rule (one exact pin, never `latest`, never a floating tag) plus
  `scripts/normative-drift.test.mjs`'s recomputation of the literal would both
  fail on it. The route teaches `@<pin>` and points at the existing
  `## The local and canary override` section for a canary run. The request's
  *facts* (resolve first, then use the answer; the resolver's order; the first
  eligible candidate) are all documented — only the two floating spellings are
  refused.
- **D3** — 2026-12-08, the forge issue reads `closed / completed` (2026-12-07)
  while the roadmap row reads `pending` and the gap reproduces at this head; the
  roadmap row is the worklist this local unit follows, so the state is resolved
  toward the tree and recorded here rather than by re-opening the issue (a forge
  write this flow does not make).
- **E1** — 2026-12-08, the frozen-failure corpus at the base head `a14c799e7`:
  `rg -c '^## The two-step resolution' skills/runner-contract/references/RUNNER.md`
  · exit 1 · 0 matches; `rg -c '^argv: ' skills/runner-contract/references/RUNNER.md`
  · exit 1 · 0 matches; `rg -c 'two-step resolution' skills/runner-contract/SKILL.md`
  · exit 1 · 0 matches (the three reproducers the unit must turn green).
- **E2** — 2026-12-08, the documentation gates at the base head:
  `bun test scripts/runner-launcher-drift.test.mjs` · exit 0 · 10 pass, 0 fail;
  `bun test scripts/normative-drift.test.mjs` · exit 0 · 24 pass, 0 fail.

## Next

P2: write `## The two-step resolution` in the contract and the one-line pointer
in the skill page; then P3 re-bases the budget and P4 runs the declared
verification and the writers.

## References

- Issue [#861](https://github.com/gtrabanco/agentic-workflow/issues/861)
- Feature #555 (programmatic runner resolver) — the command this unit documents
- Issue [#710](https://github.com/gtrabanco/agentic-workflow/issues/710) — the
  launcher-spelling gate that constrains the examples
- Issue [#696](https://github.com/gtrabanco/agentic-workflow/issues/696) — the
  pi-session mapping this unit leaves untouched
- `docs/ROADMAP.md` fix row 295

## Branch

`docs/861-runner-resolution-flow`

## Depends on

none

## Regression scope

- The contract still declares the symbolic form the launcher pin reads:
  `bun test scripts/runner-launcher-drift.test.mjs` exits 0.
- The pin literal and the normative-surface tables still resolve:
  `bun test scripts/normative-drift.test.mjs` exits 0.
- Every other skill page keeps its citation and gains no launcher:
  `bun test scripts/runner-launcher-drift.test.mjs` exits 0 (the scan covers
  `skills/`, `template/` and `docs/workflow/`).
- The reference budget still gates: `runner skill-context --skill runner-contract`
  exits 0.
