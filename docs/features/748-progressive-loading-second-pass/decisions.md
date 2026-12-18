# decisions.md — 748 progressive loading second pass

Append-only `open-questions@1` + decisions. Dated rows.

## Decisions

- **D1 — The suite lock map (2026-12-18).** The reading suites pin exact body
  literals in the four targets; those blocks stay byte-in-place and are never
  moved. Map (suite → pinned surface):
  - `packages/agentic-workflow/test/review-loop-discipline.test.mjs` →
    `skills/fold-findings/SKILL.md`: the `## REPAIR-RECEIPT` block (all 8 field
    literals), "immutable once printed" + "ABSOLUTE-last output", "green or red"
    + "failed gate never silences the receipt", `all-repair-in-place`,
    `frozen (replan present)`, "reclassif", `replan-in-unit`, `decision-required`,
    "closure: complete | open(n)", `frozen (product owner present)`, the
    `- Path guard:` field line, `**Freeze-batch (path guard fail).**` +
    justification/approval sentence, `malformed-declaration` degraded verdict,
    the `## Closing-block decision branch` table's route cells (parsed and
    deep-equal to `REPAIR_ROUTES`), "exactly one of six outcomes",
    `RE-REVIEW-REQUIRED (delta)` / `RE-REVIEW-OPTIONAL` / `RE-REVIEW-SKIPPED` /
    "no-decision" / "re-review default" / "every fold-diff" /
    "Markdown/documentation file" / "frozen severity" / "`BLOCKER`" /
    "prior consumer decision" / "never…RE-REVIEW-SKIPPED", "version: 5.0.3"
    (train stamp), the `ledger-ownership@1…fold-findings:folded-flag…sole
    writer` sentence. Also pins `FOLD_PROCESS.md` literals (freeze classes,
    ROUTE names, "no `folded: yes` flips", "one `FOLDED <same-sha>` line per",
    "never edit classification or create an", retained, head-anchored,
    product-owner vocabulary span).
  - `packages/agentic-workflow/test/journal.surfaces.test.mjs` →
    `skills/init-workspace/SKILL.md`: "opt-in, off by default (issue #405)",
    "a no writes nothing — no directory, no workflow,\s+no config", "never the
    carrier directory itself", plus the owner-grammar naming rule
    (`journal-fragment-grammar@1` + `@gtrabanco/agentic-workflow` + no restated
    name shape). → `skills/log-session/SKILL.md`: same owner-grammar triple.
  - `packages/agentic-workflow/test/review-loop-discipline.test.mjs` →
    `skills/log-session/SKILL.md`: `/Status words .*are forge-verified/s`.
  - `packages/agentic-workflow/test/relevant-files.test.mjs` →
    `skills/execute-phase/SKILL.md`: `runner\s+relevant-files`, "read set",
    "forward-propagat" (i), `phase-contract`.
  - `tests/risk-tier-ceremony.test.mjs` → `skills/execute-phase/SKILL.md`:
    `references/risk-tiers.md` citation.
  - `scripts/invocation-drift.mjs` → `skills/execute-phase/SKILL.md` is a
    TURN_BOX_FILES member (the bun-first invocation contract box stays);
    `tests/invocation-drift.test.mjs` also pins fold-findings' invocation
    spellings in its fixtures only (not the body).
  - `packages/agentic-workflow/test/doc-discipline.test.mjs` →
    `skills/init-workspace/SKILL.md` on the retrieval-index allowlist (mentions
    of it stay only in allowlisted discovery skills — a context note, not a
    content pin; verified unaffected).
  - `packages/agentic-workflow/test/promise-coherence.test.mjs` →
    `skills/init-workspace/SKILL.md` must keep zero `prerequisite` claims (the
    §Consent prose must not gain an invocation claim from a reword).
  - Consequence recorded (owner-visible): the ~60% reduction is capped per skill
    by these pins; the achievable ratio is measured and reported (AC1), never
    forced past them (IR3: a suite is never edited to pass; the pins decide).
- **D2 — Restatement-removal ledger (2026-12-18).** Each deletion names its owner
  surface; move-only elsewhere:
  1. fold-findings `swept:` guardrail paragraph → owner
     `skills/execute-phase/references/FOLDING.md` (`sweep-declaration@1`; the
     normative-surfaces row `sweep-declaration-grammar` names FOLDING.md as the
     block's home). The body keeps the binding sentence (every token/claim-shaped
     change carries its sweep declaration, owner named) minus the duplicated
     grammar/invocation detail.
  2. fold-findings "Net narration diff ≤ 0", "Defect identity: mechanism",
     "Per-file review state" narration → moved to FOLD_PROCESS.md in full
     (move-only; no duplication risk — FOLD_PROCESS carries the procedure).
  3. fold-findings "Re-review skip default inversion (S9)" paragraph → moved to
     FOLD_PROCESS.md; the SKILL's closing-block table (suite-pinned) already
     states the operative rows.
  4. init-workspace `Unit document conventions` (the 9 conventions + lane
     history paragraph) → the body keeps the pointer to
     `docs/features/_TEMPLATE/SPEC.md` + `docs/fix/_TEMPLATE/SPEC.md`; the
     lane-history sentence ("A unit opened before this shape keeps the legacy
     shape…") moves to the pointer paragraph (owner: the template's compressed
     lane note states the current shape; the legacy-tolerance sentence keeps its
     only landing here).
  5. init-workspace §Charter restatement → owners BOOTSTRAP_DISCOVERY.md §Charter
     interview + BOOTSTRAP_WRITE.md step 4; the body keeps the two
     blocking/open-with-defaults one-liners and the layer-3 pointer.
  6. init-workspace consent/charter-permission guardrail bullets → each owner
     exists (TURN_CONTRACT.md §Open questions for the dispatch order,
     BOOTSTRAP_WRITE.md step 13 for secrets-storage wording, SERENA.md for the
     Serena single question, PERMISSIONS.md for the permission layer, UPGRADE.md
     for additive-only) — the body keeps the binding rule one line each, drops
     the duplicated detail sentences.
  7. log-session Process steps 2–5 writer-command detail → new
     `references/JOURNAL.md` (move-only; body keeps invocation one-liners).
  8. execute-phase claim-evidence loop detail → `references/EXECUTION_CONTRACT.md`
     (move-only; the body keeps the S5 claim-evidence box in the turn contract
     and the loop's step pointer).
  9. execute-phase descope/red-gate prose → DESCOPE.md and the step pointer
     (move-only sentences restating what the reference carries).
- **D3 — New reference files (2026-12-18).** Three new files, each named by its
  body one hop, each with a manifest ceiling on landing (P5):
  `skills/fold-findings/references/FOLD_DELETE.md` (the fix-now (delete) row),
  `skills/fold-findings/references/FOLD_CLAIMS.md` (the claim-evidence loop),
  `skills/log-session/references/JOURNAL.md` (the journal writer detail). FOLD_
  names extend the skill's existing FOLD_ family (FOLD_POLICY, FOLD_PROCESS,
  FOLDING precedent); JOURNAL mirrors the writer contract's own name. All stay
  under the manifest's reference defaults (`mainEstimateMax` n/a — reference
  defaults 2,200 est / 280 lines).
- **D4 — The ~60% target vs the suite pins (2026-12-18).** The issue's ~60% cut
  is a target, not a gate (its own words). D1's pins cap the achievable cut:
  fold-findings keeps the REPAIR-RECEIPT + closing-block + freeze blocks
  (~2,800 est), execute-phase keeps the turn contract + gates + closing
  (~3,200 est). The unit records the achieved ratio per skill in Evidence and
  reports the shortfall honestly rather than forcing it (owner can always
  re-openthe pins later through a suite-decision unit, which this unit is not).
  init-workspace and log-session (lightly pinned) should approach or beat 60%.
- **D5 — TIER_COST.md and audit-docs (2026-12-18).** #748 §Surfaces lists both.
  TIER_COST's rows are dated campaign measurements (its own attribution rule:
  a measurement row cites its command and its date) — none cites the four
  entrypoints' per-skill token totals, so there is nothing to re-count; the
  surface is verification-only here (AC8's gate run is the evidence). audit-docs
  is the drift protection the issue names; its checks run in P6, the skill is
  not edited.
- **D6 — Scope headroom decision (2026-12-18).** `runner unit-route` triages
  from the unit doc's own shape; scope `medium` (4 skills + a manifest + a
  changeset, no schema/package code) selects
  research/design/plan/implement/evidence/review/docs, skipping only `release`
  (`release` applies at `medium` only for feature type — it applies; it runs at
  close as PR/roadmap settle). The full ladder runs; no step is silently skipped.
- **D7 — Relay seam (2026-12-18).** The triage's relay line routes the execution
  hand-off through Relay (`relay: bootstrap-needed`, seam `ask`, legs: phases +
  1 coherence-review leg). The owner answered **relay legs** at the ask (2026-12-18):
  the packet `.agentic-workflow/relays/748-progressive-loading-second-pass/` is
  the chain's carrier — one leg per phase under `execute-phase`'s contract, the
  coherence review a fresh leg, and the last leg runs the receipt boundary
  (`runner relay closeout`). Per §4 and §RELAY's bootstrap the
  owner is asked relay-vs-inline and the lane stops for the answer; on "relay"
  the packet is created and leg 1 dispatched; on "inline" the hand-off prints
  `/execute-phase 748-progressive-loading-second-pass P1 (tier: cheap)`.

## Open questions

- **Q1** — (2026-12-18, unit-lane) relay legs vs inline execution for P1–P14?
  Routed to the owner at the relay seam (`relay: bootstrap-needed`, seam `ask`).
  **RESOLVED 2026-12-18: the owner answered `relay`** (ask form
  f95a1811-c344-4887-989f-4d3f59331bbc). Packet
  `.agentic-workflow/relays/748-progressive-loading-second-pass/` booted
  (`State: Active`, `Legs: none → 1`, `Phase: P1`; commit `7bac60be9`; `relay
  check` PASS fingerprint `4d4766e32135b04e`; `relay budget` 608/1200 est PASS),
  and leg 1 dispatches as the turn's final action. No open question remains; the
  relay chain owns execution from here (D7).
