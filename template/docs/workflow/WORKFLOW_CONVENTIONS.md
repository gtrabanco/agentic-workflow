# Workflow conventions (the skills read this)

The single source of truth for what every agentic-workflow skill does first and
always honors — **referenced** by the skills instead of restated in each one.

**Discovery (always first).** Before acting, read: this guide + the **documentation
map** above, the **roadmap** (`docs/ROADMAP.md` — its `## Features` and `## Fixes`
tables), and the template(s) or
recent artifacts for the task at hand. Never assume paths or formats; if a doc is
missing, say so and fall back to these conventions rather than guessing.

**Shell-tool discipline (re-decided every turn).**
Manual invocation runs `bun` before `node` and search runs `rg` before `grep`;
both stay legitimate as the documented fallback when the preferred tool is
absent — check availability once per session, never assume it. Retarget the two
pairs to this project's preferred tools when they differ.

**Documentation currency.** A unit that changes a shipped surface documents it
in the same change: every README (or equivalent entry page) that describes that
surface — project README, package or module README, the docs-site page declared
above — now describes what actually shipped, and the prose it supersedes is
deleted rather than left standing beside the new text. `rg -n '<the retired
claim>' <the file>` returning nothing is the retirement's evidence. This is a
required part of the docs step, not a follow-up: the step's checklist is owned
by the lane's `docs` step reference, and `audit-docs` re-checks it afterwards.

**Normalized Repository State.** When `docs/workflow/REPOSITORY_STATE.md` exists,
consume its frozen, evidence-backed facts and accepted decisions before
rediscovering them. Keep facts, planned work, documentation, and inference
separate. A missing fact may be inspected directly; conflicting evidence becomes
a contradiction for `/resolve-repository-state`, never a silent overwrite.

**Architectural invariants.** When the documentation map declares
`docs/architecture/ARCHITECTURAL_INVARIANTS.md` (or an equivalent path), classify
each applicable rule as preserved, violated, introduced, or changed before
designing, planning, implementing, reviewing, or auditing a change. A violation
or new/changed rule requires an explicit architectural decision; a feature SPEC,
implementation, or passing test cannot silently authorize it. If no invariant
document exists, record that no project invariants are declared and continue.

**Forge (issue/PR tracker):** `<GitHub (gh) | GitLab (glab) | other CLI>` — the
CLI the skills use for issues and PRs. Skill examples are written with `gh`; when
this project declares a different forge, run the equivalent command with its CLI.
The auto-close convention (`Closes #N` in the PR/MR body) must hold either way.

**Forge bodies are Markdown, not shell — never hand-escape them.** An issue, PR,
or comment body renders as Markdown: backticks, `*`, `_`, `#`, `|` are
formatting, **not** shell syntax, so **never put a `\` before them**. A stray
`\` renders literally (`` \`code\` `` instead of `` `code` ``) — the most common
forge-formatting bug. Always **write the body to a file** (plain Markdown, real
backticks, zero backslashes) and pass **`--body-file <path>`**
(`gh issue create --body-file`, `gh pr create --body-file`,
`gh issue comment --body-file`, or the forge's equivalent) — **never** an inline
`--body "…"` or a quoted `<<'EOF'` heredoc, both of which mangle backticks or
preserve the stray `\`. A bare non-Markdown one-liner (e.g. `Closes #12`) may
stay inline. Verify after: `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") forge-read issue <n>` shows backticks
rendering, no literal `` \` ``.

**Notation — forge numbers vs workflow numbers.** Two independent number spaces
run side by side in this workflow and must never be confused:

- **`#N` is a forge number** — a GitHub/GitLab issue or PR. In a forge, issues
  and PRs share one sequence, so `#N` is always exactly one object, never two.
  When the distinction matters, write **`issue #N`** or **`PR #N`**, or link it.
- **Feature numbers carry no `#`.** Write **`feature 12`** (or plain `12` inside
  a roadmap/feature context) — never `#12`. A roadmap row number is a workflow
  identifier; the forge has its own object at that number.
- **Fix units are forge-backed.** A fix is named by the issue that tracks it —
  **`fix #157`**, folder `docs/fix/157-<topic>/`. So `fix #52` and `feature 52`
  are two different things and the noun is what separates them.
- **Ambiguity is a defect, not a style choice.** A sentence that mixes both
  spaces (`merging #12 unblocks 05 and 07`) gets rewritten with the nouns
  (`merging issue #12 unblocks features 05 and 07`). When a feature and an issue
  share a number, the noun is mandatory.

**Git workflow:** `<branches | worktrees>` — how parallel work is handled.
**`branches`** (default): plain feature/fix branches via `git switch -c`, **one
active unit at a time**, sequential — slower, but the working tree is always the
unit you're on. **`worktrees`**: parallel units in separate checkouts — only if
your agent/tooling manages worktrees. Every skill that creates a branch honors
this line; with `branches` declared, no skill may create a worktree.

**Agent safety hooks:** `<Claude Code | Cursor | Copilot | OpenCode | none>`.
When enabled, repository adapters call `.agentic-workflow/hooks/guard-command.sh`
before shell/read tools. Direct environment dumps, `.env` reads, and merge
commands are blocked. Automated merge is not available by default — the lane's
conductor (`unit-lane`) orchestrates the pipeline but does not auto-merge.
Never grant an agent-wide or session-persistent merge permission. Hooks are
defense-in-depth — forge branch protection/rulesets remain required.

**Workflow rules (always honored).**
- **Branch & PR:** never work on the default branch directly; one PR per unit
  against the default branch; never stack (owner: `AGENTS.md` § PR & branch workflow).
- **Gate before commit:** the verification gate (type-check + tests + build) is
  green — see [Commands](#commands).
- **Docs language:** every committed artifact (issues, PRs, commits, SPECs,
  docs) in `<your docs language>`, whatever language the work was requested
  in. Precedence: an explicit instruction in the prompt > this line > English.
  **The conversation language never decides** — a request made in Spanish
  still produces artifacts in the declared language.
- **Evidence over reflex:** verify claims against the code (counts, repro,
  thresholds) and cite paths; don't assert from assumption.
- **Track, don't inline:** deferred work becomes a tracked issue / known-issue,
  never silently implemented.
- Plus this project's [Inviolable rules](#inviolable-rules) and
  [Architecture](#architecture) invariants.

**Question protocol (when a skill must ask the user to decide).** Only ask when the
answer materially changes the artifact — make routine choices silently and record
them. Each question states: **what** is being decided; its **scope** (files,
behavior, consumers affected); its **criticality** (critical / high / medium /
low); and each **option** with pros and cons separately, recommendation flagged.
Batch independent questions into a single turn; ask one question first only
when its answer changes the others. Choices the user delegates ("decide for
me") and cheap-to-change defaults are recorded with their reason (the unit
folder's `decisions.md`), never left silent. Ideas the user defers ("down the
road I'd like…") go to the unit doc's `## Future` — never implemented without a
new explicit request. Installing a missing tool always requires explicit
consent.

**Open-question ledger (the unit folder's `decisions.md`).** The unit's
`decisions.md` is the single append-only ledger of that conversation — the one
file that owns it, never a parallel copy in a chat, a PR comment, or another
ledger. It carries exactly two typed entries, newest last, never edited in
place:

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
example Q1 | 2026-10-19 | open-question | <the decision being asked> | <why nothing proceeds without it> | <where the repository was searched: file:line, grep, unit folder, prior units> | <2–3 options, each with its trade-off; `none` when the answer is free-form> | <design | unit-lane | init-workspace:<class>>
example D1 | 2026-10-19 | decision | Q1 | human-owner | <where the human's answer is recorded: chat paste, issue comment> | <what was chosen> | <what was discarded and why> | <unit-only | cross-unit>
```

The `open-question` row records the question **and the evidence behind it**:
the tier-0 provenance search receipt (`<path:line>` hits, the greps run, the
prior units of the same area — a "not found" without it is a defect), the
options researched when the gap was external, and the `route` back to the stage
that owns the fact (`design` for scope/architecture, `unit-lane` for plan-owned
facts, `init-workspace:<class>` when the search found no owning doc because the
workspace has none scaffolded to own it — the route names the class it claims
and the dispatcher verifies that claim against the workspace before granting
it). The `decision` row reads the same columns per type: `question` carries
the id it closes, `blocks` the authority (`human-owner`), `search-receipt`
where the human's answer is recorded — a chat paste, an issue comment;
validated non-`none`, so a decision without a receipt fails closed — `options`
what was chosen, `route` what was discarded, and the trailing cell is the
decision's **scope** (`unit-only` or `cross-unit`, the closed set published by
the schema package). A dismissed option stays dismissed. The scope is recorded
once, when the decision is taken, because it decides where the decision lives: a
`unit-only` row binds this unit alone, while a `cross-unit` row is **promoted**
to the one permanent doc that owns its subject — this guide's laws, the project's
architecture doc, or its architectural invariants — and the row cites that doc's
path instead of restating it. The procedure is
`docs/architecture/ARCHITECTURE.md` § Promoting a decision; the row never
carries a second copy of the promoted rule.

Rules the ledger enforces:

- **Only a user decision closes an open question.** More research, a new
  option, or a discussion before deciding is a legitimate answer: it appends a
  new `open-question` row and the loop continues. It is never a licence to
  infer.
- **A resumed session re-reads, never re-asks.** The pending `open-question`
  rows are the questions; do not ask them again — read them and continue from
  the first one still open.
- **Append-only.** A superseded entry gets a new row that names it; nothing is
  rewritten or deleted, so the chain stays auditable.
- **Composes with the existing uses, never forks them.** The same file also
  carries the `Decide for me` records, the path-protection
  `path-protection-records@1` block, and the planning ledgers — one file, one
  owner, several typed blocks side by side.
- **The block is readable only where the reader looks.** The `open-questions@1`
  marker row opens the file's first block — before any prose paragraph and
  outside any fenced example. A marker under prose, or inside a ```` ```text ````
  example, makes the whole ledger unreadable (`malformed-ledger-header`) and its
  questions silently none; documentation and examples belong below the entries.
- **Halt, do not ask.** The consumed block is printed by the deterministic
  dispatcher (`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") needs-input`), so a malformed ledger fails closed
  instead of silently dropping a question.

**Substrate declines (the coverage gate's one record).** An install may leave a
substrate section absent only with a recorded decline, never by silence: the
architecture document, the charter's decision-records and API-posture slots, and
the documentation map are the four classes `/init-workspace` asks about, and
`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") substrate check --workspace .` refuses an install that leaves
one absent without a row here. One row per declined class, written only after
the owner says yes to the decline (never auto-written), and the block ships
empty — a populated example would read as a real decline:

```text
substrate-declines@1
class | date | owner
```

A decline is reversible: the next question that reveals the class was needed
routes back to `/init-workspace` (`open-questions@1`'s third route,
`init-workspace:<class>`) and the owner decides again.

**Adaptive lane (unit-driven workflow).** Every NEW unit (feature
or fix) produces exactly one `SPEC.md` under `docs/features/<NN>-<slug>/`, in one
of the accepted shapes — `legacy`, `spec-by-reference`, or `settled` (a merged
unit's collapsed permanent record; a new unit is written `spec-by-reference`).
The **`spec-by-reference` shape** (the template's shape)
has 11 sections: `Specs` (numbered `S#`, each quoting the
requester's own words verbatim; a correction appends under its own id like
`S1a`), Impact, Non-goals, Future cost, Applicable tests, Known pre-existing
issues, `Tasks` (each bullet linked to the `S#` it delivers), `Findings` (OPEN
rows only), `Log` (append-only: `L1` is the request verbatim, and later lines
carry one of the `L`/`E`/`G`/`F`/`D`/`P` kinds), Next, References. The
**legacy shape** has 14 sections (Objective, Why, User outcome, Acceptance
criteria, Impact, Non-goals, Future cost, Applicable tests, Known pre-existing
issues, Tasks, Evidence, Progress log, Next, References) and a unit written in it
is never rewritten to migrate. `## Specs` replaces the four prose sections
because a requirement that quotes the requester is its objective, why, outcome
and acceptance criterion at once. The unit's path is decided by a triage
pass against a closed catalog (research, design, plan, implement, tests,
evidence, review, docs, release). The lane conductor (`/unit-lane`) orchestrates;
`execute-phase` runs each step as an atomic gate/commit. A diff-size guard
(`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") diff-guard`) expels units that exceed their budget back to triage.
Evidence rows document what was run, exit status, and verified-by. The progress
log uses dated entries (`YYYY-MM-DD HH:MM`). Commit format: `type(scope):
description` (conventional commits). Roadmap rows follow `idea → defined →
planned → in-progress → done`.
