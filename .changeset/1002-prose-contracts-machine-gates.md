---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

fix(1002): prose-only contract constraints materialized as machine gates

The 2026-12-15 model-capability fixture experiment measured that floor-class
models comply with prose-only contract constraints while frontier-class models
violate them, and that every violated constraint has a deterministic
enforcement point. This unit materializes them and repairs the four runner
defects the experiment surfaced.

- `needs-input` enforces its prerequisite sequence (provenance → researched
  options → ledger → halt) before the ask stage is reachable; a degenerate pass
  answers the typed `prerequisite-missing` receipt naming what is owed.
- `ceremony delta emit --audit <path>` computes the `prior-audit × findings`
  mapping skeleton — the model fills only the evidence pointers.
- `skill-context --routes` enforces a declared route allowlist; `product-audit`
  declares its two-reference allowlist.
- `unit-lineage plan` byte-compares the pasted `Triaged steps` and
  `open-questions@1` blocks against the machine re-derivation (`print-drift`),
  and the turn contract publishes the print obligation.
- `unit-doc <slug> create --help` prints help and exits 0, never executing
  create; a help flag anywhere on a declared subcommand answers help.
- `ceremony tier classify --unit <slug>` scopes the verdict to one unit's own
  paths.
- the vehicle write step verifies its target exists after writing.
- `docs/workflow/GOLDEN_FIXTURE.md` carries the eleven 2026-12-15 run-log rows
  and the floor+frontier protocol rewrite, with the litmus test as the
  prose→gate admission criterion.

Closes #1002
