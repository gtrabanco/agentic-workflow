# planning-correction-913-verify-advisories.md — external-verify correction batch (2026-12-14)

One correction batch on the EXTERNAL VERIFY (2026-12-14, base `a58c62542` · head
`772d14647`, verdict VERIFIED, 0 blockers / 3 advisories). The owner directed:
triage and fix those that deserve fixing, check nothing else broke, and loop
until the related surface is fully covered. Advisories are not blockers, so
nothing here reopens a settled behaviour; the batch repairs the finding a
deterministic change can own — advisory 1's silent-PASS scope — together with
the two sibling gaps the same emit() seam carries (the loop S3 names), and
records dated dispositions for the rest.

## Verbatim request (frozen)

- **S1** — "Apply to this repository: triage and fix those that deserve to fix but understand the context before fix"
- **S2** — "and check you haven't broke another different thing"
- **S3** — "if you have done, start the loop again until you fixed full symbol/related stuff"

## Triage of the receipt's three advisories

| id | finding | verdict | why |
|---|---|---|---|
| advisory 1 | a `--scope` token matching no worktree silently audits nothing: every signature degrades to a foreign `REPORT` and the verdict is `PASS` | **fixed in this batch** | the guard's own receipt is its operator's only answer sheet; a scope that names nothing is exactly the state an operator must see, and the shape is additive (a report code beside `LIVE`, the precedent advisory 1 itself cites). The gate's `stepArgv` composes scopes from the push's own refs, so the silent case is not reachable there — the fix protects every future caller, which is what the advisory's "future reader" sentence names. |
| advisory 2 | SPEC frontmatter `created_by` records `model.name: deepseek-v4-flash` while the session ran on a different model line | **n/a — provenance law, dated 2026-12-14** | `created_by` is written at the doc's **first** provenance write and a re-cut preserves a carried value (`skills/unit-lane/references/STEPS.md` § The provenance stamp's `created_by`) — a correction batch must not rewrite it, and nothing in the tree parses the value (the schema validates only a non-empty string). The receipt's pointer to the owner's session record is the disposition; the doc bytes stay. |
| advisory 3 | a scope that owns nothing makes `--prune` a no-op on foreign findings while the policy gate still runs for `PRUNABLE` entries | **n/a — pre-existing shape, dated 2026-12-14** | verified identical at base in the receipt's differential: `first.findings.some(PRUNABLE)` has gated the policy gate since #693, and a foreign `PRUNABLE` is report-only by D2's own contract (`--prune` touches only what the scope owns), so the gate has nothing to refuse. The one cosmetic wrinkle the loop surfaced — a *foreign* live worktree prints `SKIP … — live session` under `--prune` though nothing would ever prune it — is fixed here with advisory 1 (the skip half now names only what the run's own scope owns or the sweep would touch). |

## The sibling gaps the loop surfaced (S3 — the same symbol family)

The advisory-1 fix lives in `scopeMatchers`/`emit()`. Reading that seam end to
end found two more gaps in the same emission family, both introduced by #913's
own change and both invisible to its suites:

- **G-A** — the `OUTSIDE` report is pushed directly in the audit loop, bypassing `emit()`: a foreign `OUTSIDE` worktree prints `REPORT …` **without** the `· foreign to the audited scope` suffix every other foreign signature carries, and an `OUTSIDE` worktree carrying a live stamp is never `LIVE`-reported.
- **G-B** — under `--prune`, the live-skip loop copies every `LIVE` report into `skipped`, including foreign ones the scoped run would never touch — a `SKIP` line naming a worktree nothing was at risk of removing.

## Obligations (correction rows)

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| C1 | external-verify.md 2026-12-14, advisory 1 | a `--scope` token that matches no worktree prints `REPORT <token> — SCOPE: matched no worktree` (and the same entry in `--json`'s `reports[]`) instead of silently auditing nothing; a scope that matches keeps its exact previous behaviour | P1 | P2 | direct application | `bun test scripts/worktree-guard.test.mjs` exits 0 with the empty-scope case passing | the RED run's observed failure and the GREEN run's tally in `## Log` `E` lines | verified |
| C2 | S3 (the loop) — G-A | an `OUTSIDE` report rides the same scope/liveness seam as every signature: a foreign `OUTSIDE` carries the `· foreign to the audited scope` suffix and an `OUTSIDE` worktree with a live stamp prints `LIVE` — `OUTSIDE` never blocks, in or out of scope | P1 | P2 | direct application | `bun test scripts/worktree-guard.test.mjs` exits 0 with the two OUTSIDE-seam cases passing | the RED/GREEN readouts in `## Log` `E` lines | verified |
| C3 | S3 (the loop) — G-B | `--prune`'s `SKIP … — live session` names only worktrees the run could actually touch: the run's own scope's live findings, or every live finding on an unscoped sweep; a foreign live worktree is never skipped because it was never at risk | P1 | P2 | direct application | `bun test scripts/worktree-guard.test.mjs` exits 0 with the scoped-prune live case passing | the RED/GREEN readouts in `## Log` `E` lines | verified |
| C4 | S2 | nothing outside the batch's declared files changed: `scripts/worktree-guard.mjs` (one report code, the OUTSIDE seam, the skip filter), `scripts/worktree-guard.test.mjs` (the new cases), this correction doc, the SPEC's appended `E` lines, the journal fragment | P1 | P3 | direct application | `git diff --stat <batch-base>..HEAD` names exactly those files | the stat in an `E` line | verified |
| C5 | S2, S3 | the no-scope, no-stamp audit is byte-identical to base (the receipt's AC8 differential holds through the correction): base vs head copies over the same fixture matrix answer the same lines and exit | P1 | P3 | direct application | the `mktemp -d` differential: base copy vs corrected head over the eight-fixture matrix, comparing stdout and exit | the differential readout in an `E` line | verified |
| C6 | advisory 2 | the SPEC's `created_by` block is untouched by this batch (the re-cut preserves a carried value) | P1 | P3 | direct application | `git diff <batch-base>..HEAD -- docs/fix/913-worktree-guard-scoping/SPEC.md` shows only `## Log` appends | the diff readout in an `E` line | verified |
| C7 | advisory 3 | the pre-existing `PRUNABLE`-gates-the-policy-gate shape is unchanged: foreign `PRUNABLE` stays report-only and the gate still runs exactly when an own `PRUNABLE` finding exists | P1 | P3 | direct application | `bun test scripts/worktree-guard.test.mjs` exits 0 with its pre-existing `#693` cases unchanged | the suite tally in an `E` line | verified |

## Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|----|----------------|-------|--------|-----------|---------------------------------|
| CE-001 | repository | `scopeMatchers()` maps each token to a path or ref matcher and `inScope()` answers per entry; nothing counts whether a matcher matched, so an unmatched scope is indistinguishable from a clean scope | `scripts/worktree-guard.mjs:405-423` (head `772d14647`) | current | C1 |
| CE-002 | repository | the `OUTSIDE` branch pushes its report directly and `continue`s before `emit()` — the only signature that never rides the scope/liveness seam | `scripts/worktree-guard.mjs:473-477`; the other five signatures all call `emit()` | current | C2 |
| CE-003 | repository | the live-skip loop under `--prune` copies every `report.live === true` entry into `skipped` without consulting the scope, so a foreign live worktree is skipped too | `scripts/worktree-guard.mjs:550-553` | current | C3 |
| CE-004 | repository | `LIVE` is the additive report-code precedent: #913 added it beside the six signatures and the suite pins its text; a new `SCOPE` code follows the same additive shape without touching the six | `scripts/worktree-guard.mjs:76-104`, `scripts/worktree-guard.test.mjs:393-413` | current | C1 |
| CE-005 | repository | the `created_by` stamp is written once at creation and preserved on re-cut; the schema validates only non-empty strings, so no reader can disagree with the recorded value | `skills/unit-lane/references/STEPS.md` § The provenance stamp's `created_by`; `packages/agentic-workflow-schema/src/doc-provenance.ts:252-270` | current | C6 |
| CE-006 | measurement (this session) | the receipt's probe stands: `--scope fix/nonexistent-scope` over a seven-finding fixture answers exit 0 with eight `REPORT … · foreign` lines and `verdict: PASS` — the silent-PASS shape | the EXTERNAL VERIFY 2026-12-14, probe 4 | current | C1 |
| CE-007 | repository | the `#913` scoped-prune case asserts `SKIP` only for the scoped live worktree today (its fixture has one live worktree, in scope), so C3's filter changes no pinned line — the foreign-live skip is unpinned behaviour | `scripts/worktree-guard.test.mjs:375-413` (the `#913` prune cases) | current | C3 |
| CE-008 | repository | no normative surface owns the guard's report codes (`normative-surfaces@1` has no `worktree-guard` row; `GATE_INVENTORY.md`'s `worktree-audit` row describes them in prose), so an added code needs no vocabulary publish — only the row's prose currency | `AGENTS.md` § Normative surfaces; `docs/workflow/GATE_INVENTORY.md` (`worktree-audit` row) | current | C1, C4 |

## Acceptance criteria (correction batch)

- **C-AC1 (S1, advisory 1)** — a fixture with findings plus `--scope <token-that-matches-nothing>` prints `REPORT <token> — SCOPE: matched no worktree` and exits 1 on the real findings (never a silent PASS); `--json` carries the same entry in `reports[]`. A token that matches keeps the previous lines byte-for-byte (C1).
- **C-AC2 (S3, G-A)** — a foreign `OUTSIDE` report prints `· foreign to the audited scope`, and an `OUTSIDE` worktree with a live stamp prints `LIVE`; neither ever becomes a `FINDING` (C2).
- **C-AC3 (S3, G-B)** — under `--scope X --prune`, a live worktree outside X produces no `SKIP` line; the in-scope live worktree still does (C3).
- **C-AC4 (S2)** — the touched suites and gate steps are green and the no-scope/no-stamp differential against the base copy shows no unintended output change (C4, C5, C7).
