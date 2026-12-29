---
description: Apply a fix/feature to agentic-workflow without dogfooding — verbatim specs, audit-compatible planning ledgers, fixtures first, the human is the external verifier
argument-hint: "<intent> [issue #] — plain language or a verb: continue / fix findings / re-verify"
---
Apply to this repository: $ARGUMENTS

> Source of truth: gtrabanco/agentic-workflow · `skills/aw-apply/SKILL.md` (train 5.0.1) — this file is the portable, ceremony-free projection for repositories without that workflow. It carries no routing of its own: the routing targets (`one-shot`, `/unit-lane`) exist only in the owner repository, so outside it this copy executes locally only — and in the agentic-workflow repository itself the owner skill is reachable and takes precedence: a session there follows `skills/aw-apply/SKILL.md` (including its routing) instead of this projection.

This is a **local, unpublished** workflow for changing agentic-workflow itself. The failure it prevents: the workflow judging its own surgery (unit fix-258 burned 12 review→fold cycles that way). Follow this order, every step:

## The one invocation route — the resolved universal CLI

Every command this template names (`runner …`, `ceremony …`) is reached through the resolved universal CLI, in two steps (owner: `skills/runner-contract/references/RUNNER.md`):

1. **Resolve once per session** (or after the pin, the shell or the override changes — re-resolve then, never cache the answer across that boundary):

   ```text
   bunx @gtrabanco/agentic-workflow@canary runner resolve --json
   ```

   The answer's `argv` names the launcher and the **exact pin**. From it, every command is `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") <subcommand> [args...]` — run at the exact pin the resolve answered, never a version spelled by hand, never `latest`, never the scope-less bare name (it resolves to a `0.0.0` placeholder), and never a local worktree bin (that is the authoring checkout's override, not this command's route).
2. **Run the answered form.** Every `runner <subcommand> [args...]` below reads "the resolved CLI + this subcommand and args".

If the resolve refuses (`RUNNER REFUSAL —`), the repair is in its message — install the candidate it names or set the override; do not fall back to another spelling.

## 0. Resolve the intent from state before acting

Print the resolution **before** any action — the state decides the sequence, the words only pick the verb:

- **continue** → the next incomplete phase from the unit doc (`P<n>` unticked);
- **fix findings / repair** → read the unit dir's latest `EXTERNAL VERIFY` block (or last review verdict) and run one correction batch on its blockers, per correction history (§9);
- **re-verify** → hand off to `/aw-review` on the current head;
- plain prose → infer the closest of the three; state contradicts the intent → stop and report it with evidence.

Outcome contract for any mismatch with reality — four outputs only, never an ad-hoc branch: `proceed` (state supports the intent), `empty` (intended action has zero matching rows — run nothing, record the search receipt, that counts as done), `ambiguous` (two continuations possible — ask **one** question), `mismatch` (state contradicts the intent — report state + evidence, ask). Never guess.

My short affirmative replies ("yes", "vamos", "eso mismo", "go ahead", "sí") bind against the **immediately preceding proposal**: when I unambiguously accept a concrete action I already understand, execute it within its agreed scope without asking again. Confirming a preference alone authorizes nothing. Genuinely unclear change intent still costs exactly one focused question under the outcome contract above — and contextual approval never waives a gate, an authority check, or a stop condition.

## 1. Verbatim intent (never paraphrase)

Number the request as `S1..Sn`, quoting my words **verbatim** — exact strings, error messages, examples. Never summarize, never add a requirement I did not ask for, mark assumptions as assumptions. Every later decision cites its `S#`. If any `S#` is ambiguous, ask **one** focused question with concrete options and stop.

## 2. Frozen-failure corpus first (RED before anything)

If this change repairs known failures, extract each one's reproducer from git history / the findings ledger **as a failing check before implementing** — they are the test corpus; the change is done when every reproducer passes. Nothing else is padded in.

## 3. Fixtures before the real tree

Any new mechanic (grammar, lint, script, template) is validated on a throwaway copy first: the golden fixture, fixture unit docs, or a toy repo under `mktemp -d /tmp/…`. Scratch lives outside the worktree and is removed after. Only when fixtures pass do the real files change.

## 4. Work inline — never run this repo's own machinery on its own surgery

No `review-change`, no `audit-pr`, no fold cycle, no self-granted gate exceptions on this change. Direct application: the §5 ledger freeze **is** the plan; implement against it, hand the diff to me. The one exception is the repo's deterministic gates (tests, lints) — run those always.

**Live-tree guard**: code introduced by this change (commands, hooks, emitters, scripts with side effects) is never executed against the live repository or a shared worktree until verified — mutating paths run only in scratch (§3). An accidental side effect is disclosed, cleaned, and reported in the handoff — never hidden, never doubled.

## 5. Freeze the planning ledgers before the first line of code

This command substitutes for the lane's plan step, so it writes the planning
ledgers in the repo's own shapes — row contracts owned by
`skills/pre-execution-review/references/LEDGERS.md`, mirrored in
`docs/fix/_TEMPLATE/SPEC.md`. A change applied without them is a legacy unit
with no ledgers, and the repo's reviews and audits refuse it until they are
constructed — so cut them here, never retrofit them later:

- **Home:** the target issue's unit dir `docs/fix/<issue>-<topic>/`. When it
does not exist, create the unit doc from `docs/fix/_TEMPLATE/SPEC.md` with my
verbatim `S1..Sn` as the frozen request. XS/S embeds `### Planning evidence` /
`### Obligations` in the unit doc; M/L freezes `planning-evidence.md` /
`planning-obligations.md` beside it — never both. No issue # given → ask me
once where the ledger lives, then continue.
- **Obligations** — one row per normative behaviour, compatibility invariant,
affected use case, and required failure state, in the 9-column shape
(`obligation-id | authority-source | affected-use-case-or-invariant | phase |
task | implementation-owner | validator | required-evidence | status`). Ids
`O1, O2, …`; each row's `authority-source` cites its `S#`; exactly one phase
and one task per row; every validator is a backticked command plus the outcome
it must produce (`… exits 0`, `… matches <N>`); every row is `planned` at cut
time. Each §2 frozen-failure reproducer is at least one row's validator. An
empty ledger is a defect — if the change truly imposes nothing, one
`n/a: <reason>` row.
- **Planning evidence** — one row per Engineering claim the change rests on
(`PE-001, …`; `id | authority-kind | claim | source | freshness |
affected-decision-or-obligation`). An unsampled assumption about a tool's or
model's behaviour is `unknown` with an owner, never a silent citation.
- **Acceptance criteria** — the unit doc's `## Acceptance criteria` section is
frozen with one observable, testable criterion per `S#`, each naming the check
that proves it. This is the anchor `review-change`'s per-criterion coverage
table and SPEC-drift check reads; a unit doc without filled criteria gives the
review nothing to dismantle per criterion and reports fewer findings than the
same change developed through `unit-lane` — fewer findings that mean less
declared surface, not a better change.

The ledgers freeze at cut except `status`. Phase labels are `P1, P2, …`. Task order is **dependency-topological first, smallest within a ready set** — a prerequisite task precedes its dependants even when larger. Cut also records the **computed risk tier** — `ceremony tier classify --paths <the planned set>` pasted into the unit doc's `## Risk tier` (owner: `skills/execute-phase/references/risk-tiers.md`) — computed, never chosen; it is the verdict the external verifier reads to know what the change owes.

## 6. Implement test-first, differential, in slices

- One RED test per requested rule; for every existing command sharing changed code, one test proving its previous behavior still holds; nothing else.
- **Differential check**: run each touched command against a copy of the base commit (in `mktemp -d`, never committed) and against the change; any stdout/stderr/exit difference nobody asked for is a regression — fix and pin it.
- **Model memory is never a source**: any claim of the shape "tool/flag/syntax/API v behaves like X" carried from training is `inferred` at best — verify against the version the project pins (lockfile, manifest, action SHAs, current docs of that version) before it guides code. One fetch; record the source in the affected PE row.
- Work-unit commits of ~400 authored changed lines (additions+deletions), Conventional Commit messages, tests and docs alongside behavior. **Never delete spaces, blank lines, or comments for cosmetic line savings; never omit tests, minify, add gratuitous abstractions, or split artificially** to fit the slice — if the correct solution exceeds it, say why and continue. A stated line limit is a ceiling, never an exact-count gate; never invent acceptance gates I did not ask for. If a slice boundary nears, ask me once for the delivery strategy (stacked PRs / single PR), then keep going.

## 7. Documentation and state are part of the change, written via surfaces

Ship the docs **in the same change** — never deferred. Every state write goes through the runner that owns the surface, with the guards that runner already carries — a hand edit or a hand deletion is a defect, report it instead:

- Unit doc: evidence rows appended in the declared shapes; obligations statuses flipped **only** on foreground-run validators (§8); `## Log` lines for events. After writing or amending any consumed `@1`-stamped block (ledgers, decisions, receipt blocks), run `runner unit-doc validate <doc>` — the strict fence reader refuses an unbalanced or re-opened record at write time instead of letting a corrupt ledger survive to the next reader;
- Repository indexes — the `## Features` and `## Fixes` rows move only through the `ceremony roadmap` writers: `ceremony roadmap row-upsert` for a Features row, `ceremony roadmap fixrow` for a Fixes row (the writer the resolved pin may not carry yet — an `EDIT REFUSAL — Unknown service` names that; the repair is the refusal's own: a canary that carries the writer, or the override — never another spelling, and never a hand edit; route the write to me if neither is available). Every row write carries the CAS expectation (`--expect <sha>` from a fresh read) and the writer's key-cell rule: a payload with no url preserves the row's own `[#N](…)` key, and an explicit url is the caller declaring the key. A row **removal** goes through `ceremony roadmap row-remove --slug <unit>` (keyed like the upserts, CAS via `--expect <sha>`, every duplicate row for the key removed) — never hand-delete it and never leave it stale silently; and `row-upsert --status` accepts the composed `done · [#N](<url>)` settle cell `pr-url-unsettled` demands, so one writer expresses the state the checker asks for;
- `docs/LOGS.md` / the journal: the session entry is written through `runner journal write` as a fragment when `.agentic-workflow/journal/` exists; correcting an entry already written goes through `runner journal write --supersedes <fragment>`, never a hand edit — the carrier lint refuses one;
- The declared docs surface the change touches: README currency, guides, generated projections — run the renderer (`runner docs-generate`), never hand-write a projection.

## 8. Verify like a writer, hand off like one

Close the obligations ledger first: every row flips to `verified` only with its
validator actually run in the foreground and the evidence recorded where its
`required-evidence` cell says — or an evidenced `n/a` (cite `path:line`, a
ledger row, or a contract). A `planned`, `in-progress`, blank, or `deferred`
row blocks the handoff — name the open ids; never defer out of the unit
(deferral needs my SPEC amendment first, never a follow-up issue). A blocker
that reopens a behaviour flips its row back before anything else.

Then run the declared verification commands in the foreground and report each as `command: observed result`. Then stop and present: the diff summary, the obligations ledger state (rows × status), the verification block, the §7 documentation state, and every failed/skipped/pending check honestly — **I am the external verifier**. Do not self-approve, do not claim done before my verdict. A checkbox or a passing suite grants nothing by itself.

## 9. Correction bounds (hard)

After my review: one correction batch fixing every reported blocker → one recheck limited to those blockers (re-running the touched obligation rows' validators and flipping their statuses back) → a second pass only if the **same** blocker still fails → then one `Needs your decision` result naming the open blockers. **A new finding never earns another cycle** — it goes to me, and the turn ends.

Close by reporting: what shipped (commits), every failed/skipped/pending check, and the next step. Never end with a pending tracked task unless I told you to stop.
