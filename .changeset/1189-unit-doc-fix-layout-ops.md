---
"@gtrabanco/agentic-workflow": patch
---

fix(unit-doc): resolve the write arms through one two-home candidate list

`unit-doc`'s write arms computed their target from the features tree
(`docs/features/<slug>/SPEC.md`) unconditionally, while the reader half
(`validate`, `section-hash`, `provenance`) already resolved both homes through
`resolveUnitDoc`. A delivered fix-layout unit (`docs/fix/<slug>/SPEC.md`) was
validated fine but refused every write with ENOENT at the features path, and
`create` refused a fix-tree-only slug with `Directory does not exist` before
any candidate check (issue #1189).

The four write arms (`create`, `setSection`, `evidence`, `progress`) now resolve
their target through the same `resolveUnitDoc` candidate list the readers carry
— features first, `docs/fix` as fallback — so a fix-layout unit is writable and
its receipt's `path` names the addressed home. `create` resolves a fix-tree-only
slug into its own home instead of refusing from the features-home computation.
A write refusal of the resolution class exits nonzero (the #1187 exit contract):
a slug that resolves to no unit doc anywhere refuses with exit 2 naming the
homes checked, in text and `--json` modes. The reader half, the ceremony
family's own `resolveUnit`, the SDK writers' signatures and the
`manifest`/`changelog` fail-receipt arms stay untouched.
