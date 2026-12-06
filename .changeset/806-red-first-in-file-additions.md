---
"@gtrabanco/pi-agentic-workflow": patch
---

fix(806): the red-first gate sees the case lines a commit adds beside its implementation

`scripts/red-first.mjs` modelled a pair at file level: it compared the commits
that *added* `scripts/<x>.mjs` and `scripts/<x>.test.mjs` and never read a case
added to an already-introduced suite, so an implementation commit that grew its
sibling suite reported `verdict: PASS` while those cases never ran red before
their code existed — IR4's evidence obligation unprovable for exactly the
additions shipped beside the fix they test.

The gate gains a commit-level case rule. A commit that touches a script's
implementation and adds case lines (`test(`, `it(`, `describe(`, `assert.`) to
that script's sibling suite is one finding naming the suite and the commit. Its
cutoff is derived by pickaxe over the gate's own marker literal, so the rule's
introducing commit is never a finding and published history stays grandfathered
— 99 such commits exist in this repository's history and no one may rewrite
those hashes. A brand-new pair keeps its single pair finding, and a tree whose
history cannot answer the pickaxe reports the rule inactive instead of failing a
gate it cannot evaluate.

The rule is stated once in `AGENTS.md` (`IR4`'s statement and the working-rules
bullet that owns the mechanism) and its carrier re-pointed in
`docs/workflow/GATE_INVENTORY.md`; `skills/unit-lane/references/TESTS.md`'s
tests-step checklist cites it without a second wording, and `execute-phase`'s
existing citation of the guide covers the widened rule with no new route budget
— that route sits at its ceiling and a restatement would cost a re-basis the
citation does not need. `scripts/red-first.test.mjs` carries the corpus: nine
cases pinning the failure states, the sanctioned orders, the grandfathering, the
single-finding de-duplication, the scope boundary and the byte-stable report.
