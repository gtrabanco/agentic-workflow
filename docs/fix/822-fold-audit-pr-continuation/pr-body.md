# PR body (draft) — fix/822-fold-audit-pr-continuation

**Target:** `main` · **Closes #822**

## What

Fills the hand-off coverage gap recorded in
[docs/fix/822-fold-audit-pr-continuation/SPEC.md](https://github.com/gtrabanco/agentic-workflow/blob/fix/822-fold-audit-pr-continuation/docs/fix/822-fold-audit-pr-continuation/SPEC.md):
after a fold whose repair receipt grants merge currency, the hand-off surfaces
now cite the `/audit-pr` continuation explicitly.

- **S1 — `skills/fold-findings/SKILL.md`.** The `→ Next:` all-FOLDED bullet and
  all four currency-granting closing-block rows (`RE-REVIEW-SKIPPED` ×2,
  `RE-REVIEW-OPTIONAL` ×2) now name both continuations in the recorded owner
  order — `/review-change` first (owner decision D2), `/audit-pr` the cited
  alternative. The `RE-REVIEW-REQUIRED` / `REPLAN-ROUTE` / `PRODUCT-ROUTE`
  branches are byte-unchanged (AC 3).
- **S2 — `packages/agentic-workflow/src/runner/sensors/workflow-status.mjs`.**
  A new repair-receipt continuation signal, wired after `resolveNext`: when a
  currency-granting `fold-findings:repair` marker sits at the merge-gate PR
  head, `/review-change` and `/audit-pr` join `next.alternatives`, deduped —
  `recommended`/`tier`/`reason`/`candidate_count` untouched. The observation is
  **content-free** (one `pr view <N> --json headRefOid` head read plus one
  `in:comments` forge search per currency route; no `body`/`comment` payload —
  feature 38's A:7 invariant holds), and it degrades by name, never crashes.
  `judgeRepair` remains the currency authority; the surface publishes an
  advisory alternative, never a verdict (SPEC `## Log` D4, unit-only).

## Docs shipped in the same PR (AC 5)

`skills/workflow-status/references/SENSOR_SIGNALS.md` §19 ·
`skills/workflow-status/references/ENVELOPE_FIELDS.md` (next.alternatives
merge-gate currency block) · `skills/fold-findings/references/FOLD_POLICY.md`
§"The receipt's continuation surface (#822)".

## Receipts

- Red-first: `7ba755d7f` (suite observed red) → `a8f44f353` (surface, green);
  the P1 prose has its sibling pin at `4aad1e4a7` → `be39f3104` (SPEC
  `## Log` E7–E13).
- Suite: `scripts/workflow-status-sensor.test.mjs` 86 pass / 0 fail, including
  the §822 S2 section and the A:7 field-list invariant scanners;
  `scripts/review-loop-discipline.test.mjs` §16 unchanged-green.
- Release intent: `.changeset/822-fold-audit-pr-continuation.md` (patch ×2
  packages) — `version-parity-gate --content` PASS; `docs-generate --check`
  PASS; roadmap Fixes row synced via `runner roadmap fixrow`; settle gate PASS
  on the branch.
- P4 verification (SPEC `## Log` E20–E22): the issue's detection greps re-run —
  `rg -n "audit-pr" skills/fold-findings/SKILL.md` names both surfaces;
  `rg -in "repair" skills/workflow-status/` names the signal docs;
  `CURRENCY_ROUTES` untouched.

## Folded in by owner authorization (2026-12-04, route `fold_repair`)

`docs/ROADMAP.md` — the three 2026-12-04 triage Fixes rows (806/817/819)
repaired to the index writer's `[#N](url)` first-cell shape, every other cell
byte-preserved (`f9974573c`). This is the repair `scripts/index-document.test.mjs`
(live-index pin `887ec170f`) required of `main` — it registered those rows bare
after the pin landed, so the suite stayed red at the merge base (SPEC
`## Log` E17/E22). Folding it in was re-scoped from the charter's "no extra
work" by explicit owner authorization, and lets the pre-push gate run green
on this branch.

## Non-goals honored

No machine currency change (`CURRENCY_ROUTES`/`judgeRepair` untouched), no
envelope schema field added, no change to the `RE-REVIEW-REQUIRED` /
`REPLAN-ROUTE` / `PRODUCT-ROUTE` branches, `audit-pr`'s receipt gate untouched.

## Known notes

- `bun scripts/local-gate.mjs` on this branch now runs green; the only reds
  observed across three runs were load-bound per-test timeouts under 4-wide
  bursts (`single-repo-leaks`, `ceremony-workspace`), each green standalone —
  the posture `scripts/test-timeout-allowlist.json` records (SPEC
  `## Log` E21/E25).
- The fix-819 sibling lane's detached probe worktree occasionally flips
  `worktree-guard` while that lane runs mid-leg; it is that lane's transient,
  outside every surface here.
