# Pre-spec — 905 pi host delta + the pi-host-delta skill

- date: 2026-12-12
- issue: #905
- questions: none

## Intent (owner message, translated from Spanish; translator's note — the verbatim original ran in Spanish per IR9's English-only rule)

"In issue #905, run the same review and investigation of pi 1.10.0
that has just been released https://pi.dev/changelog/releases/1.10.1

Review all the APIs we use and what changed, to see whether anything changes
or we can/should incorporate something.

I think we need an internal skill that carries all the instructions for
these package-update cases, especially for pi — it is all
our core, and every time there is an update we have to update
pi-agentic-workflow and pi-nan-agentic-workflow at minimum"

## Reading

- The owner linked `1.10.1`, which is a 404 on pi.dev; the installed host is
  `@earendil-works/pi-coding-agent@1.10.0` (2026-12-11). PI_DELTA stage 1 owns
  this: the installed package's own `CHANGELOG.md` is the authority, the
  pi.dev page lags. The delta since the verified 1.8.0 baseline is therefore
  **1.8.0 → 1.10.0** (1.9.0 + 1.9.1 + 1.10.0 read together).
- #905's body already carries the owner's structural ruling for host deltas:
  provider-side facts route to `pi-nan-provider` first, `pi-nan-agentic-workflow`
  bumps the provider dependency, `pi-agentic-workflow` re-scans. Both Pi
  packages update on every delta — that ordering is what the internal skill
  must encode so it stops being re-derived per release.
- The owner's second ask is explicit: a repo-internal skill carrying the
  method. The method's prose home stays `docs/workflow/PI_DELTA.md`; the skill
  is the invoked executor that points at it (the skill-lint precedent:
  prose owner + internal skill executor).

## Route evidence

- `runner ceremony tier classify --paths skills/pi-host-delta/SKILL.md` →
  `passive` / `no-executable-effect` (computed 2026-12-12, session
  01a2656b; the plan's other paths are docs/prose too).
- One-shot (six conditions, `ISSUE_PROCESS.md` §The triage verdicts):
  S1 single surface fails — the change lands a new skill file, and re-pins
  the README baseline, the CONFIG.md event citation, and the 646 reading
  ledge; S3 fails — `verified-baseline.test.mjs` and
  `scripts/skill-surface-counts.mjs` consume what changes. → verdict
  **local-minimal** under the aw-local-apply routing (tier passive, owner
  ordered inline delivery this session); deterministic gates run, the owner
  is the external verifier.

## Deliverables (S#)

- S1 — the 1.8.0 → 1.10.0 delta investigation as the adopt/dismiss/route
  table, every entry verdicted, in the unit doc beside this pre-spec.
- S2 — `skills/pi-host-delta/SKILL.md`: repo-internal
  (`metadata.internal: true`, invoked by reference), the package-update
  playbook: read the installed CHANGELOG (never pi.dev), build the
  adopt/dismiss/route table, run the two-leg tsc, replace the dated
  baseline, re-pin the event citation, re-derive the NaN catalog facts, and
  the per-package update order (pi-nan-provider first → pi-nan-agentic-workflow
  → pi-agentic-workflow).
- S3 — the method's repo-side re-pins this delta owes: README dated baseline
  replaced (1.8.0 → 1.10.0, exactly one entry), `pi-event-reliability@1`
  `source` cell re-pinned with the `pi_event_total` literal re-derived
  (41, unchanged — stages 3–6 evidence recorded in the unit doc).

## Decisions

- D1 — the investigation is not split into a separate issue from the skill:
  the owner asked both in one breath and the skill's first real exercise is
  this delta.
- D2 — the skill is repo-internal only (`metadata.internal: true`), like
  `aw-local-apply`/`aw-local-review`/`skill-lint`: it names a host the
  product treats as stack-agnostic (`IR7`/stack rule — a shipped skill may
  not name `pi`), and only this repository's agents execute host deltas.
- D3 — no new normative-surface rows: the skill cites
  `docs/workflow/PI_DELTA.md` as the method owner and carries no new closed
  vocabulary.
