## Upgrade mode

Entered when Step 0 finds an existing **agentic-workflow scaffold** (not a
bare or foreign repo). Bootstrap mode (the Process section above) never
engages here — upgrade mode reuses the same discovery + interview machinery,
scoped to **only the blocks the current template has that this project
lacks**. Ten ordered steps:

### The route split — the upgrade entry fields

The markers and the routes they open, carried here from the body:

- An existing **agent guide** (`AGENTS.md`, or a legacy `CLAUDE.md`), `docs/`,
  `.github/`? If so, **do not clobber** — check first whether it's an
  **agentic-workflow scaffold** (marker: an agent guide present *and* either
  `docs/ROADMAP.md` — or the pre-319 `docs/features/ROADMAP.md` — or a
  `docs/workflow/` dir). If both markers are
  present, offer **upgrade** as the default action, alongside merge /
  adapt-in-place / abort — see **Upgrade mode** below. If an agent guide or
  `docs/` exists but the markers are absent (a foreign scaffold), stay in
  bootstrap and ask merge / adapt in place / abort as before.

1. **Locate the current template.** Fetch the current `template/` the same
   way bootstrap does — `npx degit gtrabanco/agentic-workflow/template <temp-dir>`
   (always into a temp dir here, never into the target); the SSH/local-path
   variant applies verbatim for a private source.
2. **Diff the substrate.** Compare the project's agent guide (`AGENTS.md`,
   or a legacy `CLAUDE.md`) (and the `docs/`
   blocks its documentation map references) against the fetched template.
   Run `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") substrate check --workspace <dir>` first: its `absent` rows are
   the substrate classes this project has no document for, and each is offered
   additively in step 6 — never written unasked.
   Then run `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") scaffold-contract check --workspace <dir>`: its `MISMATCH`
   rows are the exported unit-doc templates this project keeps at a shape the
   installed release's contract no longer accepts, and each is a block to
   repair in step 6 — a drifted template makes every unit the lane cuts reject
   for shape at audit. Its `ABSENT` surfaces are templates this project never
   had, offered like any other missing block; a project that tailored its
template is a residual, never clobbered. An install that predates this
   release's three definition seeds is offered each one additively from the
   same diff — the ROADMAP template's optional
   objectives/phases block and the SPEC templates' `## Integration surfaces`
   and `## Non-functional requirements` sections, every row `n/a`-able with
   each section naming its enforcement — a template that already carries one
   is kept byte-stable.
   Produce the list of blocks/conventions the template carries that this
   project's substrate lacks, or still holds as a raw, unfilled placeholder —
   e.g. a `Docs site` block, a `Performance commands` block, a `Git workflow`
   line, the five-state roadmap `Status legend`, the capability inventory
   (`docs/CAPABILITIES.md` + its documentation-map row), the optional
   architectural-invariants document
   (`docs/architecture/ARCHITECTURAL_INVARIANTS.md` + its documentation-map
   row), the portable command-guard pack and detected platform adapter, the
   shipped path-protection `path-policy.json` seed and its `path-protection.md`
   doc page, or the Normalized
   Repository State ledger (`docs/workflow/REPOSITORY_STATE.md`). Measure the
   target guide's bytes beside the diff: `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") guide-bytes --root <dir> --json`
   answers `ok` or `over` against the declared host byte ceiling
   (`host-byte-ceilings@1` in `docs/workflow/LOADING.md`). An `over` row is a
   warning in the upgrade report — the whole `AGENTS.md` chain is cut silently
   at 32,768 B on a truncating host — and its offered repair is additive: move
   sections to referenced docs linked with when-to-read lines, or declare a
   `host-byte-split` marker after the transfer-relevant core, with the owner's
   consent and never a rewrite of content the project wrote (a no records the
   warning as a residual). The scaffold's
   `.gitignore` **Secrets section** is offered the same way: a
   project with no `# START: Secrets` block is asked where it stores its secrets
   and, on a yes, gets the block **appended** to its existing `.gitignore` —
   additive and idempotent, never a rewrite of an owner-written line, and a no
   leaves the file untouched. A project that declares canary use in its
   charter/config round is also offered the `secretsScan.canaries` key —
   constant prefixes only, written through `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") config set`; a no
   leaves the shipped default `[]` in force. The project
   charter is offered the same way: a missing `## Project charter`
   section in the guide, its two documentation-map rows, and a missing
   `docs/workflow/VERIFICATION_CRITERIA.md` are proposed **additively** — the
   identity slots are filled from repository evidence where it proves them and
   asked where it does not (the identity layer stays blocking, never guessed),
   domain items land as dated assumptions, and a project whose guide already
   records its identity is never re-asked what it already answered. A charter
   written before a bank row existed is offered that slot alone, additively:
   `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") charter state --guide AGENTS.md --slots "<key>"` answers `slot absent`
   for a key the guide never carried (and exits 1 — a reported degradation, not
   a silent skip), the offered slot is written as a placeholder — the write
   never supplies a value — and a slot the project already filled is `kept`
   byte for byte. The two project-level
   slots the bank now carries are the **Active objective** and the **Standing
   requirements**; their default is `none — asking`, so a project
   that never answered them keeps them unanswered instead of inheriting an
   objective it never chose. This is the
   diff-against-current-template contract; it is the only source of *what's
   new*. (A missing `docs/CAPABILITIES.md` is proposed by the same contract
   bootstrap runs — the six moves of `capability-inventory@1` in
   `BOOTSTRAP_DISCOVERY.md`, and the write gate in `BOOTSTRAP_WRITE.md` step 6 —
   applied **additively** to the one missing file: never the raw template, and
   never a re-litigation of a file the project already tailored. A missing
   repository-state ledger is proposed from the template without overwriting any
   existing ledger.)
3. **Read `docs/workflow/MIGRATION.md`.** For each missing block, pull its
   dated migration note so the proposal explains *why* the block exists and
   *what* it migrates. If `MIGRATION.md` is absent, proceed on the template
   diff alone and say so in the report — never block on a missing note.
4. **Propose the consolidated location index.** A project whose
   roadmap still lives at `docs/features/ROADMAP.md`, or whose fix index is still
   a standalone `docs/fix/README.md`, is offered the move **additively**:
   `docs/ROADMAP.md` gained as a new file (the project's feature table plus a
   `## Fixes` section built from its own fix index), the old path removed **only
   after the new file is in place**, and the fix README reduced to the one-line
   pointer stub the template ships. Never rewrite an edited roadmap: if the
   project's table differs from the template's, carry the project's rows
   verbatim and list the differences as residuals. **The read window is closed**
   (`docs/workflow/MIGRATION.md`, 2026-10-30, decision D4): the old path is only
   *detected* so this step can offer the move — a repository that still runs the
   lane against it is refused with a `roadmap-moved` pointer, so propose the move
   as the first thing to fix, never as an optional cleanup. A half-migrated tree
   (canonical roadmap without a `## Fixes` table) still reads its standalone fix
   index, so the fix table can be folded in a second pass.

5. **Propose the adaptive lane conventions (feature 61 P11).** For pre-lane
   installs (before the fixed pipeline was retired), propose these missing
   blocks additively — **never clobber existing content**:
   - The **unit document conventions** section in AGENTS.md (the
     `spec-by-reference` unit doc the template ships — `Specs` with `S#`
     requirements, `Tasks`, `Findings`, `Log` — triage-driven step selection,
     diff-size guard, evidence rows, dated progress log, closed commit format
     `type(scope): description`).
   - The **unit doc templates** under `docs/features/_TEMPLATE/SPEC.md` and
     `docs/fix/_TEMPLATE/SPEC.md` if absent — the re-cut `spec-by-reference`
     templates the scaffold ships. A pre-existing unit keeps the legacy
     14-section shape and is never rewritten to migrate.
   - The **lane workflow doc** under `docs/workflow/` if absent: `FEATURE_WORKFLOW.md`
     (unit doc → triage → catalog steps → evidence → review → release),
     `ISSUE_WORKFLOW.md` (issues route through triage to the lane), and
     `TEST_ECONOMY.md` (the project's declared test-economy contract, seeded
     from the template with its declaration block).
   - A **documentation-map row** for `docs/features/_TEMPLATE/SPEC.md` and the
     lane workflow docs if missing from the existing map.
   Each item is accepted, edited, or skipped by the user. **Never re-ask what
   the project already answered** — a block that's already filled is skipped,
   not re-interviewed. The lane conventions are additive only: existing content
   is never rewritten, only new blocks are inserted where missing.
6. **Write additively.** Insert accepted blocks, including a missing
   `docs/workflow/REPOSITORY_STATE.md`; fill raw, still-placeholder
   blocks with the confirmed values. A template `scaffold-contract check`
   reported `MISMATCH` is repaired here from the fetched export's current bytes
   (a tailored one is a residual, never clobbered), and `check` re-runs after the
   writes to prove the install is idempotent about contract parity. A placeholder-only `docs/CAPABILITIES.md`
   is the one raw block the user is never asked to fill by hand: it is written by
   `capability-inventory@1`'s moves and refused by `BOOTSTRAP_WRITE.md` step 6
   until every row carries a state, so the result is never a trimmed template.
   **Never rewrite a block the project has
   already tailored, and never delete anything** — a tailored block the
   template also changed is left untouched and listed as a residual, not
   silently updated. For hooks, add the canonical pack when absent and activate
   a platform adapter only after an explicit yes; never replace an existing
   platform hook config. A missing `path-policy.json` seed and its
   `path-protection.md` page are proposed from the template; an existing
   owner-written `path-policy.json` is never clobbered and is listed as a
   residual instead. A missing subagent routing config
   is **offered the same way, additive and ask-first**: seed the `pi-agentic-workflow` config
   with the recommended `passes` entries for the review family and the optional
   `subagents` key (caps shaped `"<n> of <m> <unit>"`, or the key omitted —
   absent means the self-detected envelope) only on an explicit yes; an existing
   owner-written file is never rewritten, and a declined offer is a residual.
   The **generated-surfaces and shared-document merge drivers** ride the same additive contract: a `.gitattributes` missing
   registry lines is proposed from `template/.gitattributes` (append-only,
   unrelated entries untouched — `docs/generated/** merge=docs-generated` and
   the five `agentic-shared-*` classes — roadmap, budgets, repo-state, logs,
   telemetry — whose six registry lines claim `docs/ROADMAP.md`,
   `docs/workflow/SKILL_CONTEXT_BUDGETS.json`, `docs/workflow/REPOSITORY_STATE.md`,
   `docs/LOGS.md`, and the telemetry pair `docs/workflow/TIER_COST.md` +
   `.pi/.telemetry/sessions.jsonl` — each path claimed once), and both
   driver families are armed — `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") docs-generated-merge --install`
   and `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") shared-merge --install` — with
   `git config --get merge.docs-generated.driver` and
   `git config --get merge.agentic-shared-roadmap.driver` verifying non-empty (the
   other class keys arm in the same loop; the shared-driver suite pins them
   all) — an already-armed checkout reports `unchanged` and is never rewritten.
   Leave honest placeholders where the user skipped.
   A missing **gate-receipt handshake script** is offered the same
   additive way: a project whose `AGENTS.md` `gate receipt` line reads `none` or
   names no script that writes `local-gate-result@1` is asked — one yes/no
   question — whether to emit `scripts/local-gate.<ext>` speaking the
   `--json <path>` handshake and to amend that line in §Commands; a yes writes
   the script in the project's own stack flavour, a no writes nothing and keeps
   the recorded absence (`gate receipt | none`), and an existing owner-written
   script is never overwritten — it is named in the guide and reported as a
   residual. The shape and the bootstrap-side wording are owned by
   [BOOTSTRAP_WRITE](BOOTSTRAP_WRITE.md) step 17; upgrade mode never restates
   the six-field producer rule.
7. **Retire the legacy `CLAUDE.md` — only with an explicit yes, never as a side
   effect.** Older releases of this workflow wrote the guide as `CLAUDE.md`;
   current ones write `AGENTS.md`, and current Claude Code reads `AGENTS.md`.
   When the project has a `CLAUDE.md`, three ordered moves — never skip (a):
   a. **Reconcile first.** Diff `CLAUDE.md` against `AGENTS.md` and fold every
      block, rule, or value that exists only in `CLAUDE.md` into `AGENTS.md`,
      keeping the project's own wording and values. Name each folded item in the
      report; when nothing is unique, say that plainly instead of implying a
      merge happened.
   b. **Then ask once, stating the risk.** A user may deliberately be on a Claude
      Code release that reads only `CLAUDE.md`, and deleting the file would stop
      their agent from seeing the guide at all. Present the choice as remove
      (one guide, nothing left to drift) or keep (older client), and take the
      answer. Never delete a tailored `CLAUDE.md` because "the template moved
      on".
   c. **On yes:** delete `CLAUDE.md`, keeping the reconciliation from (a) already
      written. **On keep:** leave the file byte-identical and list it as a
      residual naming the reason (the user's client still reads it) — a kept
      legacy guide is a decision, not drift.

   This step is the only writer of `CLAUDE.md` in upgrade mode, and it is never
   reached without the answer from (b).
8. **Seed missing urgency labels, additively (feature 15).** Independent of
   the agent-guide/`docs/` block diff above (this is forge-repo state, not a
   doc block): check whether the target repo already has the `urgent` and
   `fix-next` labels (`gh label list`); create whichever is missing with the
   same `gh label create` calls bootstrap mode uses (see Process step 9) —
   never touch a label that already exists (additive-only, same never-clobber
   rule as the doc blocks; a pre-existing `urgent`/`fix-next` label the
   project recolored or redescribed is left exactly as-is).

9. **Provision Serena, additively only.** Load
   [SERENA](SERENA.md) and ask its single consent question — the tool install,
   the detected platform's MCP registration and the global trust append all ride
   on that one yes, and a refusal writes nothing. Then append the `.gitignore`
   block only if the target lacks it, and write `.serena/project.yml` only if it
   is absent — never touch an existing one. Report what was skipped and why, run
   the health check, and render the fixed provisioning report. This step is
   additive-only; it never rewrites or deletes, consistent with upgrade mode's
   rule.
10. **Report + hand off.** Summarize blocks added, filled, and skipped
   (residuals), the legacy `CLAUDE.md` outcome (folded items and removed, or kept
   with the reason), the urgency labels seeded (or already present), then run
   `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") scaffold-contract check --workspace <dir>` one last time: a
   `MISMATCH` row here means this run wrote a template the contract rejects and
   the install is not finished — repair it before reporting, or list it as a
   residual with its reason. Report the parity result as `SCAFFOLD OK` (every
   present template matches) or name each remaining mismatch. Then print the
   recommendation to run `product-audit` next to see which newly-available
   *capabilities* apply to the code (upgrade mode migrates the substrate only,
   never the code).

**Failure edges — handle each explicitly, never silently:**

- **Over-ceiling guide.** `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") guide-bytes` answers `over` → warn with the
  measured bytes and the declared ceiling, offer the referenced-doc or split
  repair additively, and record a declined repair as a residual; never trim or
  rewrite the project's guide to fit.
- **No drift.** The diff (step 2) finds nothing missing or placeholder-only →
  skip the interview entirely and report **"substrate current, nothing to
  migrate"**. Never fabricate a block to propose just to have something to
  show.
- **`MIGRATION.md` absent.** An older install may predate this file → proceed
  on the template diff alone (step 3 already covers this) and say so plainly
  in the proposal and the final report: rationale was unavailable, the block
  list is still complete.
- **A block the project already tailored.** If the current template also
  changed a block the project customized, **do not merge, diff-patch, or
  overwrite it** — leave it exactly as the project has it and list it as a
  residual in the report (step 6's never-clobber invariant). The user decides
  separately, via an explicit bootstrap adapt-in-place run, whether to
  re-tailor it.
- **Bootstrap stays unchanged on a bare or foreign repo.** If Step 0's
  scaffold markers (an agent guide — `AGENTS.md` or a legacy `CLAUDE.md` — plus
  `docs/ROADMAP.md`, a pre-319 `docs/features/ROADMAP.md`, or
  `docs/workflow/`) are absent — no repo, an empty repo, or a guide
  that isn't this workflow's — upgrade mode never engages; the existing
  bootstrap Process (merge/adapt/abort) runs exactly as before this mode was
  added.
