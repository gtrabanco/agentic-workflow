# Charter — fix/1189-unit-doc-fix-layout-ops

## Goal

Close issue [#1189](https://github.com/gtrabanco/agentic-workflow/issues/1189):
「unit-doc write ops can only address features-layout unit docs」 — the four
write arms (`create`, `setSection`, `evidence`, `progress`) must resolve their
target through the same dual-home candidate list the reader half already uses
(features first, `docs/fix` as fallback, one resolver both layouts — S1 in the
unit doc), and a write refusal of that resolution class must exit nonzero (the
#1187 exit contract — S2). Deliver the unit through the lane's receipt
boundary: pushed branch, open PR with `Closes #1189`, current SHA-bound
`review-change` receipt at the PR head, and the relay's own `relay check` PASS
before `State: Complete`.

## Finish line (recognizable, all of these)

1. The sibling suite pins the two-home + receipt-path faces and the refusal
   exits, green at the unit head (`bun test
   packages/agentic-workflow/test/unit-doc.setsection.test.ts` exits 0),
   red-first ordering intact (the red commit precedes the seam commit).
2. The seam in `packages/agentic-workflow/bin/agentic-workflow.ts`: every
   `unit-doc` write arm resolves its target through the reader's own
   `resolveUnitDoc` candidate list; a fix-tree-only doc is writable and its
   receipt's `path` names the addressed home.
3. Unit doc complete: every triaged step closed, obligations verified,
   Evidence/Log rows current, review verdict in-doc, changeset linted, the
   projections' docs-generate check green.
4. The branch pushed, the PR open against `main` with `Closes #1189` and the
   unit doc as the verification record, the review-change receipt posted and
   verified current at the PR head.
5. `relay check` PASS, `State: Complete` in the baton.

## Scope boundaries

- Worktree `.worktrees/fix-1189-unit-doc-fix-layout-ops`, branch
  `fix/1189-unit-doc-fix-layout-ops`; one PR against `main`; never push
  `main`; no force/rewrite of published history (IR2).
- Scope is exactly the unit doc's S1–S2 face-set plus its declared tasks
  (docs/fix/1189-unit-doc-fix-layout-ops/SPEC.md, tasks P0–P5).
- The reader half (`validate`/`section-hash`/`provenance`), the ceremony
  family's own `resolveUnit`, the SDK writers' signatures and the
  `manifest`/`changelog` fail-receipt arms stay OUT (unit doc §Non-goals,
  decisions.md D1); findings discovered en route are recorded, never
  implemented.
- Unit-doc execution phases run one leg per phase (P1 leg 1, P2 leg 2, …);
  the catalog's steps and the tasks' validators are authoritative. Tests
  never weaken to pass (IR3); a failing suite is repaired by the code it
  judges.
- The owner is the external verifier at the merge gate; the lane's own
  close-out ladder (the relay's final leg) owns the receipts.

## Explicit human requirements

- The seam (`relay.seam = ask`) requires the owner's recorded answer
  (relay legs or inline) before leg 1 dispatches; record it in the packet's
  log as L0.
- Conventional commits; English-only artifacts; no AI stamps in code or
  committer rows.
- The runner citation in any prose a leg writes stays the pinned invocation
  form (`runner-contract/references/RUNNER.md`); in pi, the pinned invocation
  is the `agentic_workflow_run` tool.
