# pre-spec — fix 1173: dedupe the duplicate #1156 Fixes row that blocked the publish cut gate

```text
pre-spec@1
request | "Utiliza aw-apply para elaborar un plan y aplicar el fix, hazlo en un worktree desde esta sesión y creas una PR cuando acabes" + "Revisa si el fallo son los test o el código que está probando el test" + the filed issue's symptom block (the CI publish failure run 52681720203: `AssertionError: duplicate Fixes rows (issue keys): 1156`)
shape | fix
elicitor | glm (z.ai — GLM 5.3 Flash)
implementer | glm (z.ai — GLM 5.3 Flash)
same-family | single-model session: this operator session runs one model family; the degradation is declared rather than hidden
questions | none — the owner's session instruction names the whole ask (diagnose, plan through aw-apply, apply in a worktree, open one PR), and every checklist row is answered by the session evidence, the tree, or the forge failure run; the triage verdict (fix-now, medium) was published on #1173 in-session with the routing recorded there
```

Provenance note: the request quotes are the owner's own session messages (in
English, the repository's working language); the forge issue #1173 body was
written by this same session to track the defect, so its symptom block is the
owner-confirmed statement of the failure, not a third-party claim.

## Checklist

```text
pre-spec-row@1
field | value | provenance | receipt
reproducer | `bun test packages/agentic-workflow/test/index-document.test.ts` exits 1 on any checkout at/after `e1997d4b7`: `(fail) the Fixes table names each issue exactly once (live index)` — `AssertionError: duplicate Fixes rows (issue keys): 1156`; the CI twin is publish run 52681720203's crate gate step (`Gate the cut's packages (never publish red)`) which failed with exactly that assertion | repository | CI run 52681720203 log (`cut-prerelease` step, 2026-12-30T04:49:59Z); local reproduction in this session before any byte moved (bgd0053)
expected-behaviour | the `## Fixes` table of `docs/ROADMAP.md` carries exactly one row per issue key; the one-row-per-issue pin test names the document its owner surface (it judges the document, never the writers — test comment: "This judges the document, not the writer"); the row's own facts (status `pending`, topic `docs-site-credits-prior-art-citations`) are unchanged after the dedupe | repository + test comment | `packages/agentic-workflow/test/index-document.test.ts:173-208` (the pin's justification comment); main's `docs/ROADMAP.md` rows 406/475
blast-radius | one table row of one document (`docs/ROADMAP.md`); no code path, no schema, no test file; the writers that read the row (fixrow upsert, `docs-generate --check`, the pin test) all answer the corrected state | repository | `rg -ln "ROADMAP" packages/agentic-workflow/src` (readers only); the classifier's passive verdict over the unit's full path set in the cut (verify command below)
lane-collision | checked — no open unit occupies the Fixes row registry of #1156: issue #1156 is itself a pending idea (different ask: docs-site credits citations), the 1173 fix is mine-only; the row registry surface has no other lane writing it in this window (no other open fix unit's SPEC cites these row numbers) | repository | ROADMAP `### Active` rows with `pending` status (1003/1023/1028/1156) — none is the 1173 unit; `docs/fix/` carries no folder for 1173 (creates at the cut)
reversibility | yes — reverting the unit's own diff restores the pre-fix tree exactly; no external state (registry, forge) moved by the edit | assumption | assumption 2026-12-30 — the two row copies are byte-identical content (one near-duplicate cell form), so no information is lost by keeping one
```
