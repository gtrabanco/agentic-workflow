# decisions.md — fix/1023-product-proj-purge

Append-only open-questions ledger (`open-questions@1`). One row per question;
resolution recorded as an owner answer, `Decide for me` + reason, or `none — no questions`.

```text
open-questions@1
id | question | asked | resolution
```

- OQ1 | 2026-12-25 | The issue's N1 — `skills/init-workspace/references/PERMISSIONS.md:105` cites `../../../docs/workflow/CONFIG.md`, a path that resolves only in this repo — the template scaffold ships no `CONFIG.md` (verified: `ls template/docs/workflow/` has none). Fix shape? | ANSWERED (owner, 2026-12-25): "No se puede distribuir contenido propio de proyecto en el producto. Es inadmisible. Si el fichero ya no sirve a ningún propósito y su contenido no tiene valor la eliminación es el camino adecuado; si su contenido tiene valor hay que materializarlo en la capa que proceda, pero ninguna particularidad de este proyecto debe ir en la generalización de todos que es agentic workflow. Toda la prosa convertible en código debe hacerse." — applied: remove project particulars from the product; a rule with product value is rehomed on the layer the target app owns; one with none is deleted; prose convertible into code is converted into code.
- OQ2 | 2026-12-25 | The issue's N2: `skills/unit-lane/references/DESIGN.md:444` instructs `bun -e '…import("./packages/agentic-workflow/src/runner/unit-doc-phases.mjs")…'` to compute the `ac-hash` section digest. No runner command reproduces that section digest today (`ceremony acceptance hash` digests the whole doc / legacy ACCEPTANCE.md, a different value). Fix shape — self-contained one-liner vs a new runner op? | ANSWERED (owner, 2026-12-25): **new-op** — a runner op (e.g. `unit-doc <slug> section-hash`) owns the sectionText digest; the skill cites the command, never an import of monorepo src.
- OQ3 | 2026-12-25 | The issue's N3 (~40 distributable-skill lines citing `packages/<pkg>/(src|test|bin|README)` tree paths): blanket policy — purge all monorepo tree paths from distributable prose, replacing each with its owning published surface (the `runner <subcommand>` command or the npm package name), keeping a declared allowlist only where the pointer is the machine contract? | ANSWERED (owner, 2026-12-25): **purge-allowlist** — systematic pass replacing dev-tree paths with the published owning surface (runner subcommand or npm package name); declared allowlist only where the pointer is the machine contract (e.g. scaffold-contract naming target-tree paths).
- OQ4 | 2026-12-25 | The issue's N4 (386 `#N` / `issue #N` citations in 30 distributable skills): normalize every bare forge-number citation to a full GitHub URL (globally resolvable, mechanically checkable: a bare `#N` outside a fenced block is the leak) vs the issue's stricter rule — the citation moves to its owner doc and the number stays only in project docs? | ANSWERED (owner, 2026-12-25): **owner-docs** — the citable decision lives in its owner doc; the citation names the doc (+ section where needed); bare forge numbers of this repo stay in project docs only. Distributable prose keeps product-surface citations (`runner <subcommand>`, npm name, external source) — never a bare `#N`.
- OQ5 | 2026-12-25 | The issue's standing criterion (plan step 4): where does the forward machine check live — a repo-side sweep script + root-suite step (authoring-CI only, no crate change) vs extending the product's `single-repo-leaks` (a crate change)? | ANSWERED (owner, 2026-12-25): **skill-lint-ext** — the new leak-pattern check lives in the repo-authoring lint (`scripts/skill-lint.ts`), which already walks `skills/**`; internal:true skills and declared scaffold contracts are the documented exceptions. The crate's `single-repo-leaks` keeps probing CLI stdout; prose probing is a project-authoring concern.
- OQ6 | 2026-12-25 | The changeset narrative convention (owner decided 2026-12-16: internal improvements carry the body "no user-facing surface changed") — confirm materialization shape: `docs/workflow/PACKAGES.md` rule + `scripts/lint-changeset.ts` enforcement + historical companion-row scan (detection only), and is an explicit `[internal]` marker on the companion-row "What changed" cell also wanted? | ANSWERED (owner, 2026-12-25): internal improvements DO carry a changeset (the version-parity gate stays fed), but its body makes explicit that the user's outcome is nil — a process-internal change with no user-facing consequence, good or bad. Materialized as: the convention in `docs/workflow/PACKAGES.md`; a machine-validatable marker in `lint-changeset.ts` (the body carries the literal marker; shape validated, never heuristically classified); historical companion rows scanned detection-only (CHANGELOG append-only, nothing rewritten).

## residual-promise@1

The P5 close's `runner residual-classify --inventory --base ee1e4bd7b`
computed the added-surface table and classified one row `orphan`
(`no-plan-claim`): the added suite `packages/agentic-workflow/test/unit-doc-section-hash.test.ts`.
It is not a surface awaiting a consumer — it is the red-first corpus P1 landed
alone before the `section-hash` op (`49f4cb5d8`), and its cases exercise the op
through `UnitDoc.sectionHash`; the live tree cannot read a test as its own
consumer, so the orphan is the test's own nature, not a gap. Recorded here so
the close's inventory row is read with its reason (owner:
`skills/unit-lane/references/DESIGN.md` § `residual-promise@1`).

```text
residual-promise@1
surface | consumer | date | owner
packages/agentic-workflow/test/unit-doc-section-hash.test.ts | unit:docs/fix/1023-product-proj-purge | 2026-12-25 | issue #1023
```
