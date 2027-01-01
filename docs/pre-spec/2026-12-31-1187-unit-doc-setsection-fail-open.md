# Pre-spec — 2026-12-31-1187-unit-doc-setsection-fail-open

The pre-spec `unit-lane`'s Layer 0 produces for fix #1187, written before the
triage block was pasted into the unit doc: the checklist answers what the issue
and the repository already say, and nothing survives to become a question.
Owner, bank and grammar: `skills/unit-lane/references/ELICITATION.md`.

```text
pre-spec@1
id: 2026-12-31-1187-unit-doc-setsection-fail-open
request: "BUG: unit-doc setSection is a fail-open writer — write lands before the validation verdict and the CLI exits 0 on a fail receipt; the byte-offset splice corrupts sibling sections"
shape: fix
elicitor: glm
implementer: glm
same-family: the unit runs in this pi session on one model family (glm/z-ai); no second family was available, so the elicitor and the implementer are the same — the degradation is reported, never silently accepted
questions: none — the issue carries the reproducer (FIX-01), the expected behaviour and the regression boundary (FIX-02), and names the surfaces (FIX-03); the design gaps the checklist leaves answered-by-narrow-scope are resolved by the owner's response to the SPEC, whose narrowing instruction is quoted verbatim in the unit doc's ## Log
```

The fix-family checklist bank rows (`elicitation-checklist@1`):

```text
pre-spec-row@1
cell | shape | what it holds
field | value | provenance | receipt
reproducer | two faces, both on a stock skeleton: (1) `unit-doc <slug> setSection "Acceptance criteria" <malformed body file>` writes the body, prints `Schema: unit-doc-section@1 · Receipt: fail` and exits 0 — in `--json` too (`"ok": false`, exit 0); (2) `setSection "Next" <body>` when the preview section's last line carries no trailing newline splices from a mid-line byte offset — the log row and the next opener collapse (`…probe line.## Next`), and after three calls the doc carries duplicate `## Acceptance criteria` and `## Log` with validate refusing | request | the issue's Reproduction section
expected-behaviour | validate-before-write (refuse downloading a body the validator rejects, receipt `ok:false`, file byte-unchanged); the verdict wired to the exit code; the splice windows line-anchored and fence-safe | request | the issue's Expected section
blast-radius | the same two faces live in a sibling writer family: `create` and `createSpecByReference` share the write-then-validate order; `evidence_addRow` shares the same raw `indexOf` splice habits (op inserts on the header row's terminator, `--json`-only today); `progress_logEntry` shares the same order; the CLI exit wiring is shared by every unit-doc op arm | repository | `packages/agentic-workflow/src/edit/UnitDoc.ts:181-236, 313-377`; `packages/agentic-workflow/bin/agentic-workflow.ts:1986-2075` (read this session)
lane-collision | none on `packages/agentic-workflow` this turn: the in-flight worktree on `origin/main` at the cut is only `feat-1180-docs-site-content-gaps` (apps/site), no second lane on the editors | repository | `git worktree list` at afef23b07 (read this session)
reversibility | reversible — the fix stays inside the same two files and the new suite beside it, and reverting its own diff restores the old fail-open writer | request | the surface list below
```

**Why `questions: none`** — a gap the checklist leaves open is not a licence to
write a design decision from scratch: the answer this SPEC records for the
face-set and the wire form comes from the crate's published contract fragments
(cited in the unit doc's `## Specs` S6 receipt), and the owner confirmed the
narrow scope in reply to the SPEC this turn — the unit doc's `## Log` carries
the owner's own words verbatim as `D1`.
