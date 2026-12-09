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
   exists with its ledgers, and the roadmap row for issue #861 names this unit —
   `in-progress` at the cut, `done · [#889]` once the PR exists (the
   `runner roadmap check` settle rule in `docs/workflow/LANE_FLOW.md` mandates
   the latter for a unit doc that carries a PR URL). Proved by: `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap check docs/fix/861-runner-contract-two-step-resolution/SPEC.md`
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
- **The release intent.** `skills/` is the pi package's shipped content source,
  so `scripts/version-parity-gate.mjs --content` refuses a skills-only change
  without a declared release intent; `.changeset/861-runner-contract-two-step-resolution.md`
  declares `@gtrabanco/pi-agentic-workflow: patch` (the release train owns the
  stamp — no `package.json` bump, no companion row, feature 40).
- **The pi projection.** The pi bundle never carries a launcher: the new section
  spells one, so `packages/pi-agentic-workflow/projection-manifest.json` gains a
  second `pointerize` rule (`two-step-resolution-not-shipped`) whose
  `contentHash` binds the bytes it removes, computed in apply order. In a pi
  session `runner` *is* the tool, so the pointer — not the route — is the
  correct bundle text.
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

No suite is written for this unit (triage answers `tests: n/a`): every
requirement is a documentation obligation, judged by the gates that already read
the contract. The impact probe still answers `targeted`, because the budgets
manifest is machine-read configuration, so its own set runs:

- `bun test scripts/check-skill-context.test.mjs` — the budget checker reads the
  re-based reference ceiling.
- `bun test scripts/guide-split.test.mjs` — the guide/reference split still holds.
- `bun test scripts/promise-coherence.test.mjs` — the manifest's declared cells
  stay coherent with what the tree measures.
- `bun test scripts/shared-doc-merge.test.mjs` — the shared-document driver
  covers the touched classes.
- `bun test packages/pi-agentic-workflow/test/skill-parity.test.mjs` — the staged
  skill bundle is the declared projection of `skills/` (rebuilt by
  `bun run bundle:skills`, which the package's own `test` script runs first).
- `bun test scripts/runner-launcher-drift.test.mjs`, `bun test scripts/normative-drift.test.mjs`,
  `bun test scripts/invocation-drift.test.mjs` — the three drift gates over the
  prose that changed.
- `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --skill runner-contract`
  — the reference sits inside its declared ceiling.
- `runner test-impact --base a14c799e7` — the verdict for this change: `targeted`,
  not `empty`, because the manifest is configuration the checker executes over.
  The set counted at `3fa33338c` was 1 executable path / 6 suites (E5); at this
  head it answers 2 executable paths / 7 suites — `scripts/release.test.mjs`
  joins when `packages/pi-agentic-workflow/projection-manifest.json` lands, the
  path it names — and all seven run green here (E9).

## Known pre-existing issues

- The forge issue #861 is `closed / completed` (2026-12-07) while its roadmap row
  read `pending` at the cut — `does-not-affect`: the roadmap row is the worklist
  this fix follows, and the discrepancy was resolved toward the tree and
  recorded in `## Log` D3 rather than repaired by re-opening the issue (a forge
  write this flow does not make). Neither half reproduces at this head: the row
  reads `done · [#889]` and this change closes the documented gap (amended by
  the correction batch, L2).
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
  `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check`
  exits 0)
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
| O1 | S2, S4 | A reader outside pi can turn the symbolic form into a concrete command: one section states the route from `runner <subcommand>` to the command to execute | P2 | P2 | execute-phase | `rg -c '^## The two-step resolution' skills/runner-contract/references/RUNNER.md` matches 1 | the section read back in full at the head; `## Log` E3 | verified |
| O2 | S3, S6.4 | Both steps appear as steps with their own example, and the second example is the answer's own `argv:` line — the resolve call carries the subcommand and its arguments | P2 | P2 | execute-phase | `rg -c '^argv: ' skills/runner-contract/references/RUNNER.md` matches 1 and `rg -c '^## The two-step resolution' skills/runner-contract/references/RUNNER.md` matches 1 | `## Log` E3 (the section) and E4 (the real answer it quotes) | verified |
| O3 | S6.2, S6.3 | The skill documentation references the resolution step and names `runner resolve` without restating the launcher or the pin | P2 | P2 | execute-phase | `rg -c 'two-step resolution' skills/runner-contract/SKILL.md` matches 1 and `rg -c 'bunx' skills/runner-contract/SKILL.md` matches 0 | the two counts recorded in `## Log` E3 | verified |
| O4 | S5, S6 | Invariant: no launcher drift enters the shipped prose — the new fenced examples are the scoped, pinned forms, and the contract still declares the symbolic head the pin reads | P2 | P2 | execute-phase | `bun test scripts/runner-launcher-drift.test.mjs` exits 0 | the suite's pass count at the head; `## Log` G1 | verified |
| O5 | S5, S6 | Invariant: the pin stays exact and single-sourced — the route teaches `<pin>`, never `@canary` or `@latest`, and the drift gate still recomputes the literal | P2 | P2 | execute-phase | `bun test scripts/normative-drift.test.mjs` exits 0 and `rg -c 'agentic-workflow@canary' skills/runner-contract/references/RUNNER.md` matches 0 | the suite verdict plus the zero-count readback; `## Log` G2, E3 | verified |
| O6 | S3, S4 | Required failure state: the section states the resolver's typed refusal — `RUNNER REFUSAL —` at exit 2 naming every candidate it tried — so a reader whose tree resolves nothing has the repair, not a silent skip | P2 | P2 | execute-phase | `rg -c 'RUNNER REFUSAL —' skills/runner-contract/references/RUNNER.md` matches 2 (the section and the `## Subcommands` row) | `## Log` E3 readback of the section | verified |
| O7 | S5, S6 | The reference stays inside a declared budget: the ceiling is re-based by the manifest's arithmetic with its cause recorded, never silently exceeded | P3 | P3 | execute-phase | `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --skill runner-contract` exits 0 | the command's per-file measurement line; `## Log` G4 | verified |
| O8 | S1, S6 | The unit's state is settled through the writers: the roadmap row names this unit and the generated projection matches the tree | P4 | P4 | execute-phase | `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 | the check's verdict; `## Log` G5 and the correction batch's E8 | verified |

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
  write this flow does not make). Amended 2026-12-08 by the correction batch: at
  this head the row reads `done · [#889]` and the gap is closed by this change;
  the decision stands.
- **E1** — 2026-12-08, the frozen-failure corpus at the base head `a14c799e7`:
  `rg -c '^## The two-step resolution' skills/runner-contract/references/RUNNER.md`
  · exit 1 · 0 matches; `rg -c '^argv: ' skills/runner-contract/references/RUNNER.md`
  · exit 1 · 0 matches; `rg -c 'two-step resolution' skills/runner-contract/SKILL.md`
  · exit 1 · 0 matches (the three reproducers the unit must turn green).
- **E2** — 2026-12-08, the documentation gates at the base head:
  `bun test scripts/runner-launcher-drift.test.mjs` · exit 0 · 10 pass, 0 fail;
  `bun test scripts/normative-drift.test.mjs` · exit 0 · 24 pass, 0 fail.
- **P1** — 2026-12-08, the unit doc cut with its ledgers, the AC set and the
  triage block re-derived (`unit-route --triage` answers `tests: n/a`) · 46ed335ed.
- **P2** — 2026-12-08, the contract section, the skill-page pointer and the
  reference-ceiling re-base (5379 → 5899 with its recorded source) · 3fa33338c.
- **E3** — 2026-12-08, the section present and ordered: `rg -c` → heading 1,
  `^argv: ` 1, `runner resolve` 5, `RUNNER REFUSAL —` 2; SKILL.md →
  `two-step resolution` 1 and `bunx` 0; heading order `## The invocation` 9,
  `## What a skill cites` 45, `## The two-step resolution` 75,
  `## What the pin buys: one download, then a cache hit` 116 (the section reads
  between the symbolic form and the pin economics, as AC-S2 states).
- **E4** — 2026-12-08, the answer the section quotes, reproduced at this head:
  `bun packages/agentic-workflow/bin/agentic-workflow.mjs runner resolve unit-route 861`
  · exit 0 · `RUNNER RESOLVED — bunx` / `argv: bunx @gtrabanco/agentic-workflow@5.0.1 unit-route 861`;
  the `--json` form prints `{"source":"bunx","program":"bunx","argv":[…],"attempts":[…]} `.
  The section's example line is the same fact with `<pin>`/`<subcommand>` bound.
- **E5** — 2026-12-08 at `3fa33338c`, the impact set the change carried
  (`test-impact --base a14c799e7` → `targeted`, 1 executable path, 6 suites) run
  one by one:
  `check-skill-context` 1 pass 0 fail · `guide-split` 17/0 · `promise-coherence`
  44/0 · `shared-doc-merge` 18/0 · pi `skill-parity` 8/0 · and the
  `fixtures/tool-choice-corpus.json` row, a fixture the run reads. Disclosed: the
  first `skill-parity` run answered 7 pass 1 fail because the staged bundle under
  `packages/pi-agentic-workflow/skills/` was the pre-edit projection — build output,
  gitignored — and `bun run bundle:skills` rebuilt it; no source change was needed
  and the suite is green at the rebuilt tree.
- **G1** — 2026-12-08, HEAD `3fa33338c`, `bun test scripts/runner-launcher-drift.test.mjs`
  · exit 0 · 10 pass, 0 fail.
- **G2** — 2026-12-08, HEAD `3fa33338c`, `bun test scripts/normative-drift.test.mjs`
  · exit 0 · 24 pass, 0 fail.
- **G3** — 2026-12-08, HEAD `3fa33338c`, `bun test scripts/invocation-drift.test.mjs`
  · exit 0 · 13 pass, 0 fail.
- **G4** — 2026-12-08, HEAD `3fa33338c`,
  `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --skill runner-contract`
  · exit 0 · PASS, runner-contract 736 est / 67 lines / 1 reference, inside the
  re-based 5899 ceiling; the same command over the tree answers PASS 35 skills and
  `--documents` PASS 8 budgeted documents.
- **G5** — 2026-12-08, HEAD `3fa33338c`, the readers over this unit:
  `docs-generate --check` · exit 0 · PASS (3 files, 0 stale);
  `roadmap check docs/fix/861-runner-contract-two-step-resolution/SPEC.md` · exit 0
  · 0 violations; `phase-lint` on the doc · exit 0 · PASS (6/6 per phase);
  `scaffold-contract check` · exit 0 · SCAFFOLD OK; `unit-lineage --unit
  861-runner-contract-two-step-resolution --stage plan` · exit 0 · obligations
  declared (8); `--stage close` · exit 0 · obligations closed (8).
- **E6** — 2026-12-08, the first whole-gate run refused the change, and the
  refusal is the gate working: `bun scripts/local-gate.mjs --skip-network` ·
  exit 1 · `FAILED at version-parity-content (root-suite job — Pi package
  version-parity gate)`, and the step's own detail
  (`bun scripts/version-parity-gate.mjs --content`) reads
  `GATE REJECTION — shipped-content-version`: 2 changed files under `skills/`
  (the pi package's shipped content source) with its version unchanged at
  5.0.1. The repair is the route the refusal names: a changeset declaring the
  package, applied below; no `package.json` edit and no companion row belong to
  this PR (feature 40).
- **P3** — 2026-12-08, the release intent and the settled indexes:
  `.changeset/861-runner-contract-two-step-resolution.md` declares
  `@gtrabanco/pi-agentic-workflow: patch`; the roadmap row moved `pending →
  in-progress` through `roadmap fixrow` (one-cell splice) and
  `docs/generated/units.md` through `docs-generate`; the session entry landed as
  a journal fragment through `journal write`.
- **G6** — 2026-12-08, HEAD 6e096b79007ec94fdf0f18fc1b2d4c4121a61e44 (the
  correction batch's re-run of this line; the run was first recorded that day
  without a pinned revision), `bun scripts/version-parity-gate.mjs --content` · exit 0 ·
  VERDICT: PASS, the pi package answered `changeset-intent` naming the file
  (.changeset/861-runner-contract-two-step-resolution.md), every other package
  `no-triggered-change`. Re-run in the correction batch 2026-12-08 at HEAD
  6e096b79007ec94fdf0f18fc1b2d4c4121a61e44: same command · exit 0 ·
  VERDICT: PASS.
- **E7** — 2026-12-08, the second whole-gate run refused the change — again the
  gate working, this time on the projection contract:
  `bun scripts/local-gate.mjs --skip-network` · exit 1 ·
  `FAILED at pi-node-compat`, and the step's detail
  (`bun --test test/runner-prose.test.mjs` in the pi package) reads
  `the packaged skills carry no runner invocation` with the offending file
  listed as `skills/runner-contract/references/RUNNER.md` — the projection
  pointerizes only `## The invocation`, so the new section's fenced examples
  reached the staged bundle, which may never carry a launcher.
- **P4** — 2026-12-08, the pi projection half: `projection-manifest.json` gains
  the `two-step-resolution-not-shipped` rule, its `contentHash` computed in
  apply order with `reboundContentHashes` (the module the bundle's own
  hash-mismatch refusal uses — no hand-computed digest), and the bundle rebuilt
  with `bun run bundle:skills`. In the staged tree the section reads the one
  pointer line, as a pi session needs: there `runner` is the tool.
- **G7** — 2026-12-08, HEAD 6e096b79007ec94fdf0f18fc1b2d4c4121a61e44 (the
  correction batch's re-run of this line; the run was first recorded that day
  without a pinned revision), `bun run test` in `packages/pi-agentic-workflow` · exit 0 ·
  1,280 pass, 0 fail across 104 files, plus `RUNNER_SUBCOMMANDS — pass: 80
  names`; the two suites that read the projection
  (`runner-prose.test.mjs`, `projection.test.mjs`) are 27 pass, 0 fail over the
  rebuilt bundle. Re-run in the correction batch 2026-12-08 at HEAD
  6e096b79007ec94fdf0f18fc1b2d4c4121a61e44: same command · exit 0 ·
  1,280 pass, 0 fail across 104 files, `RUNNER_SUBCOMMANDS — pass: 80 names`.
- **G8** — 2026-12-08, HEAD 6e096b79007ec94fdf0f18fc1b2d4c4121a61e44 (the
  correction batch's re-run of this line; the run was first recorded that day
  without a pinned revision), `bun scripts/local-gate.mjs --skip-network` (default
  pool) and again with `--jobs 2` · exit 1 both times · ONE suite red:
  `packages/agentic-workflow/test/doc.structure.test.mjs (360.2s) — SUITE
  TIMEOUT`, at its own declared `suiteTimeoutMs: 360000`, with the
  `owner parity (S11)` case measuring 286.3s inside the package's six-worker
  pool. Everything else in both runs is green, the root suite included
  (`root-suite: exit 0 in 623s`). The failure is the documented box-load flake,
  not this change's: the same suite standalone is 19 pass / 0 fail in 183.9s
  (`bun test packages/agentic-workflow/test/doc.structure.test.mjs --timeout 30000`),
  the identical crate-suite invocation at two workers is exit 0, and the walk's
  input grew by 3 tracked documents (1,820 → 1,823; 2,996 → 2,999 files) while
  its cost tripled — the allowlist's own row records this exact pattern
  ("the bound rides the box") and the box ran at load ~10-13 on 6 CPUs.
  Re-run in the correction batch 2026-12-08 at the HEAD above, ambient embedding
  vars unset: root-suite exit 0 (390s) and every offline step green on the batch
  tree, then exit 1 at `worktree-guard` — one STALE finding on
  `.worktrees/feat-823-fused-inline-review`, a worktree another session created
  at 20:55:59 mid-run (minutes earlier the same command passed with 5
  worktrees / 0 findings); the step this line's ambient red owned, `test:node`,
  exits 0 with the knob. The clean pre-batch tree at the same HEAD: PASS — 18
  step(s) in 903s.
- **G9** — 2026-12-08, HEAD 6e096b79007ec94fdf0f18fc1b2d4c4121a61e44 (the
  correction batch's re-run of this line; the run was first recorded that day
  without a pinned revision), `bun scripts/run-root-suite.mjs --dir
  packages/agentic-workflow/test --cwd packages/agentic-workflow --test-timeout
  30 --jobs 2` · exit 0 · every crate suite green, `doc.structure` included —
  the same per-file invocation the gate's `crate-suite-bun` step runs, bounded
  to two workers so a loaded box cannot starve one suite past its declared
  wall. Re-run in the correction batch 2026-12-08 at HEAD
  6e096b79007ec94fdf0f18fc1b2d4c4121a61e44: same command · exit 0 ·
  every crate suite green.
- **G10** — 2026-12-08, HEAD 6e096b79007ec94fdf0f18fc1b2d4c4121a61e44 (the
  correction batch's re-run of this line; the run was first recorded that day
  without a pinned revision), the push gate (the installed pre-push hook running
  `local-gate --skip-network` over `a14c799e7..HEAD`) · exit 0 ·
  `local-gate: PASS — 21 step(s) in 978s`, run with
  `AGENTIC_WORKFLOW_GATE_JOBS=1` and the ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*`
  / `NAN_API_KEY` variables unset — the documented hook knob, and the ambient
  contamination roadmap row #885 names (`test:node` is exit 0 with them unset,
  six embed-profile cases red with them set, independent of this change).
  Re-run in the correction batch 2026-12-08 at the HEAD above:
  `bun scripts/local-gate.mjs --skip-network --push-base a14c799e7` — the hook's
  own 21-step shape, no push made — · exit 1 at the same `worktree-guard`
  finding; root-suite exit 0 (362s) and every prior step green.
- **P5** — 2026-12-08, PR
  [#889](https://github.com/gtrabanco/agentic-workflow/pull/889) opened against
  `main` through `ceremony pr create` on head `438162d2b`; the roadmap row
  settles to `done · #889` and the generated projection re-renders.
- **L2** — 2026-12-08, the correction request, verbatim:
  ```
  Apply to this repository: triage and fix those that deserve to fix but understand the context before fix and check you haven't broke another different thing, if you have done, start the loop again until you fixed full symbol/related stuff
  ```
- **D4** — 2026-12-08, the repair shape for the five receipt lines `verify`
  refused (G6–G10): each line is **extended** with a re-run at a named
  `HEAD <40-hex>` and its recorded run is left byte-identical — the Log's
  append-only rule bars rewriting a line's record, while the gate-ran@1 grammar
  (`packages/agentic-workflow/src/verify/Verify.mjs:211-222`) needs a HEAD on
  every `- **G<n>** —` line; issue #684's review prescribed this same repair.
- **D5** — 2026-12-08, triage of the verify's two unfixed advisories —
  `does-not-fix`, with reasons: (a) the roadmap narrative cell
  (`docs/ROADMAP.md:295`, rendered from this doc's `roadmap_summary:`) keeps the
  filed-issue text all 183 `done` rows keep — status carries currency, and a fix
  row has no emitter, so rewriting the cell by hand is the defect §7 names;
  (b) the ambient-embedding red is roadmap #885's own unit (its row exists at
  base, no test here is touched by this change) and the documented knob
  reproduces G10's PASS. Also reported to the owner rather than edited
  cross-unit: the retired docs-generate forwarder's citation (the `scripts/`
  path issue #858 deleted) still sits in other units' frozen ledgers and
  receipts.
- **E8** — 2026-12-08, the blocker's repair — the reworded O8/P4 validator:
  `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check`
  · exit 0 · `Files: 3 checked · 0 missing · 0 stale`, `verdict: PASS`. The RED
  the batch started from (the forwarder retired by issue #858 in 419d58925, an
  ancestor of the base):
  ```text
  $ bun scripts/docs-generate.mjs --check
  error: Module not found "scripts/docs-generate.mjs"
  exit 1
  ```
- **E9** — 2026-12-08, the impact set re-measured after the batch:
  `bun packages/agentic-workflow/bin/agentic-workflow.mjs test-impact --base
  a14c799e7` · exit 0 · `targeted`, 2 executable paths, 7 suites, and all seven
  green — `check-skill-context` 1/0 · `guide-split` 17/0 · `promise-coherence`
  44/0 · `shared-doc-merge` 18/0 · `release.test` 68/0 · pi `skill-parity` 8/0 ·
  `tool-choice.policy` 24/0 (the reader of the `tool-choice-corpus.json` row).
- **E10** — 2026-12-08, the batch's own verifier over the repaired doc:
  `bun packages/agentic-workflow/bin/agentic-workflow.mjs verify
  docs/fix/861-runner-contract-two-step-resolution/SPEC.md` · exit 0 ·
  `VERIFY PASS` with 0 violations — the five `receipt-malformed-head` refusals
  and the one `cited-path-missing` this batch repaired.
- **P6** — 2026-12-08 21:32, the correction batch on the external verify: the
  O8/P4 validator path, AC-S1's observable, the impact counts, the G6–G10
  receipt heads and the stale known-issue claim repaired, the triage decisions
  recorded (D4, D5) and the session fragment written through the carrier ·
  072e02103.

## Next

The owner's review and merge of PR
[#889](https://github.com/gtrabanco/agentic-workflow/pull/889). The push gate is
green (G10) and the obligations ledger is closed; the owner decides on the merge,
and the row leaves the index only after it lands. The one red check inside two
earlier gate runs is `doc.structure` at its own declared wall under a loaded box
(G8) — green standalone and at two workers (G9) — reported, never widened.

Open after the correction batch (2026-12-08): `bun scripts/local-gate.mjs
--skip-network` exits 1 at `worktree-guard` — one STALE finding on
`.worktrees/feat-823-fused-inline-review`, a worktree another session created at
20:55:59 on a branch with no commits ahead of `origin/main`, with live processes
inside it. Not this change's: the same command passed with 5 worktrees / 0
findings minutes earlier and it fails for every session in this repository —
only that session or the owner can advance or prune it. Everything this unit
touches is green on the batch tree, and the batch's own blocker plus its fixed
advisories are re-verified in the delta receipt beside this doc.

## References

- Issue [#861](https://github.com/gtrabanco/agentic-workflow/issues/861)
- PR [#889](https://github.com/gtrabanco/agentic-workflow/pull/889) — the
  delivery this unit's branch carries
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
