# decisions.md — 1052 init-workspace fresh-default

Append-only `open-questions@1` + decisions. Dated rows.

## Decisions

- **D1 — The suite lock map (2026-12-18).** The reading suites pin exact body
  literals in `skills/init-workspace/SKILL.md`; those blocks stay byte-in-place
  and are never moved. Map (suite → pinned surface):
  - `packages/agentic-workflow/test/journal.surfaces.test.mjs` →
    `skills/init-workspace/SKILL.md`: "opt-in, off by default (issue #405)",
    "a no writes nothing — no directory, no workflow,\s+no config", "never the
    carrier directory itself", plus the owner-grammar naming rule
    (`journal-fragment-grammar@1` + `@gtrabanco/agentic-workflow` + no restated
    name shape).
  - `packages/agentic-workflow/test/promise-coherence.test.mjs` →
    `skills/init-workspace/SKILL.md` must keep zero `prerequisite` claims
    (the §Consent prose must not gain an invocation claim from a reword);
    F18's fixture uses the path elsewhere (no body pin).
  - `packages/agentic-workflow/test/doc-discipline.test.mjs` →
    `skills/init-workspace/SKILL.md` on the retrieval-index allowlist (mentions
    of it stay only in allowlisted discovery skills — a context note, not a
    content pin).
  - `packages/agentic-workflow/test/charter.test.mjs`,
    `needs-input.test.mjs`, `substrate.test.mjs` → the §Charter and §Consent
    shapes (bank path, dispatcher pointer, substrate classes) must keep their
    one-hop pointers.
  - Consequence (owner-visible): the ~60% reduction is capped by these pins;
    the achievable ratio is measured and reported (E9/E4), never forced past
    them (IR3).
- **D2 — Restatement-removal ledger (2026-12-18).** Each deletion names its
  owner surface; move-only elsewhere:
  1. init-workspace `## Progressive loading` upgrade-route presentation (the
     co-equal upgrade/merge/adapt/abort prose that only fits a scaffold-present
     session) → owner `skills/init-workspace/references/UPGRADE.md`, which
     carries the upgrade procedure; the merge/adapt/abort fields move with it
     (P1) and the body keeps the detection trigger + one-hop pointer (P2).
  2. The body's `## Hard rule for an existing Claude Code, Cursor, Copilot, or
     OpenCode scaffold:` sentence keeps its operative force as the detection
     trigger's then-branch — the pointer paragraph carries it; the duplicated
     route sentence drops only where UPGRADE.md's header already states the
     same rule (additive-only, never replay bootstrap — owner: UPGRADE.md).
  3. No deletion applies to the corpus half: seeding is additive by contract
     (S3.2).
- **D3 — Thecorpus row set (2026-12-18).** Guard-rail rows appended to
  `restatement-corpus@1` (phrase de-fanged: the fenced block is swept as data,
  but the row's phrase must match the tree *outside* the owner and the corpus).
  1. `urgency-label-vocabulary` — owner `skills/triage-issue/references/LABELS.md`;
     phrase `fix-next`; scope `skills/**,docs/workflow/**`; allow `skills/triage-issue/SKILL.md,skills/triage-issue/references/ISSUE_PROCESS.md,skills/init-workspace/references/UPGRADE.md,skills/init-workspace/SKILL.md,skills/workflow-status/**`;
     claim `-`. Pre-seed state (E6): UPGRADE.md's recolor rule rewords the
     vocabulary without naming the owner — the row catches the next edit, and
     UPGRADE.md's allow entry is the declared, dated exception (a future unit
     repairs it to a pointer).
  2. `risl-repair-rule` (red-gate/gate-guard restatement) — owner
     `AGENTS.md` (IR3's working-rules row); phrase `a test is never edited to pass`;
     scope `skills/**,docs/workflow/**`; allow `skills/unit-lane/SKILL.md,skills/unit-lane/references/IMPLEMENT.md,skills/unit-lane/references/PLAN.md,skills/execute-phase/SKILL.md`
     (the executor's Guardrails pointer names the owner — verified at seed
     time: each allowed file carries `AGENTS.md` or cites IR3's owner line);
     claim `-`.
  3. `diff-anti-gaming` — owner `AGENTS.md`; phrase `shrink a diff`;
     scope `skills/**,docs/workflow/**`; allow `-` with the existing hits
     verified owner-naming at seed time (`unit-lane` trio cites the guard);
     claim `-`.
     Deferred candidates recorded, not seeded (weak phrase, wrong class):
     label-seeding `gh label create` recolors (already_BOOTSTRAP_WRITE-scoped),
     single-repo `runner` invocation restatements (owned by runner-mapping@1, a
     normative surface, not prose).
- **D4 — The red/green plant route (AC3, P6).** The plant is a tmp-tree copy
  (`mktemp -d`), never the working tree: the sweep takes `--repo <dir>`, so the
  plant lands in a fixture tree whose corpus is the seeded one — the red run
  proves the new rows fire (`unowned-restatement` on a guard-rail restatement
  that names no owner), the green run proves removal restores PASS. The planted
  file is deleted with the tmp dir (root AGENTS.md rule: temp files in /tmp,
  removed after).
- **D5 — Roadmap status (2026-12-18).** The row registered at `idea`
  (199c1e338) moves to `in-progress` when the triage lands (already run) and
  stays there through the phases; set `done` at the release step with the PR
  link.
- **D6 — Relay seam (2026-12-18, resolved).** The triage printed `relay: bootstrap-needed` with `relay-seam: ask`; per [RELAY.md](../../../skills/unit-lane/references/RELAY.md) §Bootstrap the owner decides relay legs vs inline before P1. The owner answered **relay legs** (ask_user c1bd39fe-bd2a-49c1-9e2b-9d16c751b376, 2026-12-18): the packet is bootstrapped, the baton is Active, and leg 1 dispatches as the turn's final operational action.
- **D7 — Measurement protocol (2026-12-18).** `runner skill-context` is the
  one estimator for every number this unit prints (est/lines/refs), re-run at
  each phase boundary that moves bytes; the guard-rail corpus's own budget
  registers via `audit-docs`' reference ceilings (P7), never a new budget key.
- **D8 — Scope discipline (2026-12-18).** Findings discovered during
  implementation never widen the unit (Guardrails); a guard-rail candidate
  outside D3's rows is recorded in decisions.md as a deferred candidate, never
  seeded opportunistically.
