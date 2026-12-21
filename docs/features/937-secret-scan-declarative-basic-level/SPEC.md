---
type: feature
scope: standard
ac-hash: 420f2e87f0eba1502e17f50da69418666d0f447b5eaee084a65b661615934b85
roadmap_summary: Issue [#937](https://github.com/gtrabanco/agentic-workflow/issues/937) (M, triaged promote): the push-range secret scan is declared as a basic per-shape level — the hooks README states what the scan is and what it is not (per-shape, floors, added-lines-only, binaries skipped, no history), a `# START/END: Secrets` `.gitignore` scaffold section makes a declared-secret path found **tracked** a typed fail-closed finding (`secret-declared-path-tracked`), `init-workspace`'s BOOTSTRAP_WRITE step 13 asks where the project stores its secrets and seeds the section on consent, and the unified config gains the real-consumer `secretsScan.extraRules` extension key — the config-policy #427 round answers its four questions first, and the key is the extension point the closed `RULES` table owns, never a second credentials vocabulary (IR11).
---

# 937 — secret-scan-declarative-basic-level

> One-line: the push-range secret scan is declared as a basic per-shape level, and
> a target project gains a declarative Secrets path for its own secrets — a
> `.gitignore` scaffold section whose tracked appearance is a typed fail-closed
> finding, an `init-workspace` consent question that seeds it, and a
> `secretsScan.extraRules` config key as the closed `RULES` table's extension point.

<!-- The fenced block below is the document provenance stamp. Its optional line
     after `grammars:` is the thinking-provenance placeholder: the lane replaces
     it with the host's own stamp when the unit doc is drafted (omit any key the
     host did not report — an absent key degrades like an unset frontmatter
     key). The field set and its shape are owned by
     `packages/agentic-workflow-schema/src/doc-provenance.ts` (`doc-provenance@1`);
     cite that owner, never restate the shape here. -->

```text
doc-provenance@1
written_by: agentic-workflow@5.0.2
schema: @gtrabanco/agentic-workflow-schema@5.0.2
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"GLM","version":"5.3 Flash"},"reasoning_effort":"medium"}
```

```text
retention-declaration@1
path | disposition
TASKS.md | trimmable · legacy carrier
PLAN.md | trimmable
progress.md | trimmable · legacy carrier
ACCEPTANCE.md | trimmable · legacy carrier
testing.md | trimmable
CHECKLIST.md | trimmable
BRIEF.md | trimmable
pr-body.md | trimmable
external-verify.md | trimmable
review-findings.md | trimmable
planning-findings.md | trimmable
SPEC.md | kept
decisions.md | kept
known-issues.md | kept
planning-obligations.md | kept
planning-evidence.md | kept
architecture-notes.md | kept
sources.md | kept
research.md | kept
```

## Specs

Requirements, each numbered `S#` and quoting the requester's own words verbatim
between the quote markers. Cut one requirement per distinct ask, in the order the
request states them. **A later correction is appended under its own id**
(`S1a`, `S2a`, …) and never rewrites the id it corrects — that is what makes the
change diffable: a correction moves one line, everything else stays put.

**S1 — Declare the scan's basic level in the hooks README.**
> "In `template/.agentic-workflow/hooks/README.md` §Push-range secret scan: subsection "what this scan is — and what it is not" with the limits (per-shape, not semantic; floors; binary containers; added lines of the push range only; no history). The `_TEMPLATE` `AGENTS.md` §Secrets and the hooks README cite the same sentence." (owner, translated from Spanish)

**S2 — A declarative `# START: Secrets`…`# END: Secrets` section in the scaffold `.gitignore`.**
> "Declarative section in `.gitignore` with markers … Chosen semantics (declarative + finding): the paths inside are gitignored, so the normal scan does not see them; the real machine value is the inverse — if a declared-secret path appears **tracked** (`git add -f` or a revoked ignore), the scan reports it as a **fail-closed typed finding** (`secret-declared-path-tracked`), because a path the project declared as a secret carrier cannot be in the tree. No `--all --local` and no reading of untracked content (discarded)." (owner, translated from Spanish)

**S3 — init-workspace asks where the project stores its secrets and seeds the section on a yes.**
> "Question in init-workspace (the scan-installation step, BOOTSTRAP_WRITE step 13): "where are the project's secrets stored?" (ignored dotenv / manager / vault). A yes seeds (a) the `.gitignore` section born in the scaffold and (b) an **extensible config key**." (owner, translated from Spanish)

**S4 — The `secretsScan.extraRules` config key is the extension point, never a second vocabulary.**
> "**An extension config key, not a second vocabulary.** `secretsScan.extraRules` (or equivalent) in the unified config, with its own grammar and the 4 config-policy questions (#427) answered before it enters; the key's consumer is the scanner (a real consumer, not an orphan key). The shapes of the closed `RULES` table keep their ownership; the key is the declared mechanism for a project to add its own shapes without forking the scanner." (owner, translated from Spanish)

## Impact

What the change touches beyond its own files: what consumes this unit's
deliverables, what this unit consumes from others, what stops being true when
the change lands (comments, docs, declared validators, narrations naming the
old shape), and what must be asked before touching something live on the other
side. Cut at plan time — the executor sweeps this surface, it is not
rediscovered at review.

- **Consumers:** `template/.agentic-workflow/hooks/secret-scan.mjs` is executed by
  `secret-scan.sh` (pre-push hook) and imported by `scripts/secret-scan.test.mjs`
  (this repo's suite) and `template/.agentic-workflow/hooks/tests/test-secret-scan.sh`
  (the template entry); the crate's journal redaction
  (`packages/agentic-workflow/src/credential-shapes/index.mjs`) pins its kind set
  to the scanner's `RULES`, so a vocabulary change is a two-sided suite failure by
  design.
- **Consumed:** the unified config reader (`packages/agentic-workflow/src/config/`)
  and the schema package's `config.ts` vocabularies — S4's key enters both, so the
  config schema and the scanner's consumption land in one change.
- **Stops being true:** the hooks README's §Push-range secret scan section no
  longer describes the scan only as a scanner; it names its declared level and the
  new finding, and `init-workspace`'s BOOTSTRAP_WRITE step 13 gains the
  secrets-storage consent question (the UPGRADE reference carries the additive
  counterpart).
- **Live on the other side:** a target project that already installed the scaffold
  has a `.gitignore` without the Secrets section — the UPGRADE path, never a
  silent rewrite of an owner-written file (the same residual rule the hook
  installer already runs under).
## Surfaces

The batch scheduler's lane keys this unit occupies, one per line, so a plan can
tell which units collide before one is launched. The vocabulary is the
project's own: the shipped roots plus `batchScheduler.surfaces`, else the
project's directories (owner:
[`skills/batch-scheduler/references/PLAN.md`](../../../skills/batch-scheduler/references/PLAN.md)
§ The surface vocabulary). Write `surface-unknown` when the unit cannot name them —
an honest unknown is a legal answer, and the plan reports it. Advisory only: no
reader requires this section, and an absent one falls back to the issue body and
then to this document's `Relevant files:` lines.

- packages/agentic-workflow-schema
- packages/agentic-workflow
- template
- skills
## Integration surfaces

One row per surface, endpoint or data consumer this unit must deliver — what
the change has to make real, distinct from what `## Impact` names (the callers
and consumers it mixes with). The wiring verb varies per domain — linked,
routed, enabled, imported, registered — and the project names the verbs its
own surfaces use; no vocabulary is imposed here. Cut at plan time; every row
is resolved at review to a delivery or an explicit `n/a`, which is a
first-class answer: the unit owes nothing on that row. **Enforcement — human
review:** the unit's review pass reads each row's resolution — the same
census discipline the `## Surfaces` section applies to lane collision,
applied to wiring — so a row resolved to neither a delivery nor an `n/a` is
the review's finding; no sensor parses this section, and none is required.

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| Unified config schema (`packages/agentic-workflow-schema` `config.ts`) | registers the `secretsScan` section and the `extraRules` vocabulary | S4 |
| Unified config reader/composer (`packages/agentic-workflow`) | reads `secretsScan.extraRules` and hands it to consumers | S4 |
| Scanner (`template/.agentic-workflow/hooks/secret-scan.mjs`) | consumes the config key's extra shapes alongside the closed `RULES` table | S4 |
| `.gitignore` scaffold (`template/.gitignore` or the file init-workspace seeds) | the `# START: Secrets`…`# END: Secrets` section the scanner parses | S2 |
| init-workspace BOOTSTRAP_WRITE step 13 | asks where secrets are stored; seeds the section on consent | S3 |
## Non-functional requirements

The quality ladder this unit's surfaces must satisfy as they ship, inherited
from the project's standing requirements: the charter's `Standing
requirements` slot (the project guide's `## Project charter` section), cited
here by reference and never copied into the unit. The charter owns the list —
what applies to every unit without exception — and this section states how
the unit answers it per surface: a11y, security-by-default, error states,
observability and i18n-and-copy are the common shapes, a firmware- or
device-class project names its platform-native equivalents instead (watchdogs,
timing budgets, power states), and the project owns its list; no vocabulary is
imposed here. Every row is `n/a`-able — a requirement neither the charter nor
the project declared applies to nothing here, and `n/a` is a first-class
answer. **Enforcement — human review:** the unit's review pass reads each
row's answer — the same resolution discipline `## Integration surfaces`
applies to wiring, applied to quality — so a row resolved to neither a
delivery nor an `n/a` is the review's finding; no sensor parses this section,
and none is required.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| security-by-default | the scanner and its new finding | covered: the finding is fail-closed — a declared-secret path that is tracked fails the scan (exit 1), never a warning |
| error states | the scanner and the config reader | covered: a malformed extraRules value refuses with the config reader's own refusal receipt; the scanner skips nothing silently |
| i18n-and-copy | the hooks README prose and the consent question | covered: committed artifacts are English-only (IR9); the ask is recorded in English in BOOTSTRAP_WRITE |
## Retirements

Strictly additive: this unit adds a declared level, a scaffold section, a consent
question and a config key; it removes no surface. The additive inventory is the
plan's anti-divergence receipt:

- the hooks README subsection (docs surface, S1)
- the `.gitignore` Secrets section (scaffold surface, S2)
- the `secret-declared-path-tracked` rule row (scanner vocabulary, S2)
- the BOOTSTRAP_WRITE step 13 consent question (skill prose, S3)
- the `secretsScan.extraRules` config section + vocabulary (schema + crate, S4)
## Non-goals

What this unit is NOT. Findings discovered during implementation never expand scope.

- No semantic/ML scanning, no entropy-only detection beyond the existing floors,
  no new provider shapes in the closed `RULES` table beyond what S4's key covers.
- No `--all --local` mode and no scanning of untracked file content (explicitly
  discarded by the owner's decision 2026-12-11).
- No second credentials vocabulary anywhere in the tree (IR11): the config key is
  the extension point, the `RULES` table stays the closed set's one owner.
- No history rewriting, no gitleaks/trufflehog bundling — the extension contract
  (chaining an external scanner in pre-push) is documented as today, not built.
- No behavior change for a project that declines the consent question: a no
  installs the section nowhere and writes no config.
## Acceptance criteria

- **S1 — the declared level is stated once and cited.**
  `template/.agentic-workflow/hooks/README.md` §Push-range secret scan carries a
  subsection whose text contains `what this scan is`, and it names every real
  limit: per-shape, floors, added-lines-only, binaries skipped, no history, and
  the never-echo rule. `template/AGENTS.md`'s §Secrets row contains the same
  phrase and points at that subsection as the owner.
- **S2 — a declared-secret path found tracked is a typed fail-closed finding.**
  `template/.gitignore` ships the `# START: Secrets` … `# END: Secrets` section;
  the scanner parses it, and a path inside it that is tracked (`git add -f`)
  produces `FINDING <file> — secret-declared-path-tracked` and exit 1 in both
  the whole-tree and the range modes. A declared path that stays ignored is
  never a finding, and an allowlist entry naming this rule is refused at the
  boundary instead of silencing it.
- **S3 — the consent question seeds the section and a no writes nothing.**
  `skills/init-workspace/references/BOOTSTRAP_WRITE.md` step 13 asks where the
  project stores its secrets, records the answer in `AGENTS.md` §Secrets, and
  appends the section additively on a yes; a no installs the section nowhere and
  writes no config. `UPGRADE.md` carries the additive counterpart for an
  existing install.
- **S4 — the config key has a real consumer.**
  `secretsScan.extraRules` is a base config section (schema + shipped default
  `[]` + `config.schema.json` regenerated), the scanner reads it from the
  project config and matches the declared shapes beside the closed `RULES`
  table, printing the project's own rule name; a name that shadows a shipped
  rule and a pattern that does not compile are refused by name. The closed
  `RULES` table and the journal redactor's kind set keep their parity — no
  second credentials vocabulary (IR11).
- **P7 — no regression.** `bun scripts/local-gate.mjs` exits 0 at the unit's
  head.

## Risk tier

The unit's ceremony is proportional to risk, and the tier is **computed, never
chosen**: `runner ceremony tier classify` reads the change's paths and contents
and emits `passive | standard | high` (owner:
`skills/execute-phase/references/risk-tiers.md`, block `risk-tier-verdict@1`).
Copy the verdict below verbatim; a tier written from memory is not a tier.

- **Tier** — `standard` · **Task Size** — `{understood: true, contained_risk:
  "contained", resumable_from_diff: true, ceremony: "unit-doc", verification:
  "gates"}`
- **Named high-risk item** — none — not a high-tier unit
## Future

Ideas the user deferred ("down the road I'd like…"), captured verbatim with a
date and a status: `open`, `planned`, or `discarded <YYYY-MM-DD>`. This unit
never implements, specs, or tasks a row here. Write `none` when nothing was
deferred. Reviewed at unit close, on session resume, and whenever later work
returns to the same area — each open row is then offered as
plan-now / keep-deferred / discard.

- none
## Future cost

Standing obligations this unit imposes on future work. Each row: the rule + who it binds.

- **The `RULES` table and the `extraRules` key must move together** — binds every
  future unit that adds a provider shape: the closed table keeps its ownership and
  the key never grows a second vocabulary (IR11, owner:
  `packages/agentic-workflow/src/credential-shapes/index.mjs`'s suite pins the
  parity).
- **A `.gitignore` seed is additive-only** — binds init-workspace: an existing
  owner-written `.gitignore` gets the section appended behind consent, never
  rewritten (the hook installer's residual rule).
## Applicable tests

The tests this unit will run (triage-decided). Write exactly
`n/a — no tests step for this unit` when there is none.

- `scripts/secret-scan.test.mjs` — the scanner's corpus: each new case (the
  declared-secret tracked finding, the config-key consumption) lands red-first.
- `template/.agentic-workflow/hooks/tests/test-secret-scan.sh` — the template
  entry-point suite: the same tracked-declared case fails here too.
- `packages/agentic-workflow-schema/test/` — the new vocabulary's schema cases.
- `packages/agentic-workflow/test/` — the config reader/composer cases for the
  new section.
- `packages/pi-agentic-workflow/test/` — unaffected; runs green.
## Known pre-existing issues

Each: `<issue/observation>` + explicit `affects` or `does-not-affect` this unit.
A red gate is never excused by an unrecorded issue.

- The scaffold `check` comparator and the crate's journal redaction suite are
  green at head before this unit opens (does-not-affect: their bytes are
  untouched by the unit's plan; the secret-scan suite parity pin re-derives).
- `docs/LOGS.md` carries session-fragments with inline credential-shaped values
  that predate the scan (affects: the scan's own corpus already covers them; no
  new exposure is introduced by this unit).
## Tasks

- P1 — Declare the scan's basic level in the hooks README: write its "what this scan is — and what it is not" subsection (validator: `rg -c "what this scan is" template/.agentic-workflow/hooks/README.md` → 1)
  (Implements: S1)
  Relevant files: template/.agentic-workflow/hooks/README.md
- P2 — Point the template AGENTS.md §Secrets row at the scan's declared level (validator: `rg -c "what this scan is" template/AGENTS.md` → 1)
  (Implements: S1)
  Relevant files: template/AGENTS.md
- P3 — Seed the scaffold `.gitignore` `# START: Secrets`…`# END: Secrets` section (validator: `rg -c "START: Secrets" template/.gitignore` → 1)
  (Implements: S2)
  Relevant files: template/.gitignore
- P4 — Add the typed fail-closed `secret-declared-path-tracked` finding to the scanner (validator: `bun test scripts/secret-scan.test.mjs` exits 0)
  (Implements: S2)
  Relevant files: template/.agentic-workflow/hooks/secret-scan.mjs
- P5 — init-workspace's secrets-storage consent question in BOOTSTRAP_WRITE step 13: the ask and the `.gitignore` section seed on a yes, nothing on a no (validator: `bun test packages/pi-agentic-workflow/test/` exits 0)
  (Implements: S3)
  Relevant files: skills/init-workspace/references/BOOTSTRAP_WRITE.md, skills/init-workspace/references/CONFIG.md
- P6 — The `secretsScan.extraRules` config key: schema vocabularies plus the crate's config reader/composer plus the scanner's real consumption, red-first per test case (validator: `bun run --cwd packages/agentic-workflow-schema test` exits 0)
  (Implements: S4)
  Relevant files: packages/agentic-workflow-schema/src/config.ts, packages/agentic-workflow/src/config/index.mjs
- P7 — Verification: the scan suite and the template entry carry each new case, a declared-secret path found tracked fails in both, and the root gate runs (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S2, S3, S4)
  Relevant files: scripts/secret-scan.test.mjs, template/.agentic-workflow/hooks/tests/test-secret-scan.sh

### Planning evidence

One row per Engineering claim (the closed column order and vocabularies are owned
by `skills/pre-execution-review/references/LEDGERS.md`). Embedded here for XS/S
units; for M/L the ledger lives in the unit folder's `planning-evidence.md` and
this section names it instead — never both.

### Obligations

One row per normative behaviour, compatibility invariant, affected use case, and
required failure state (`obligation-id | authority-source | affected-use-case-or-invariant | phase | task |
implementation-owner | validator | required-evidence | status` — shape owned by
`skills/pre-execution-review/references/LEDGERS.md`). Embedded here for XS/S
units; for M/L the ledger lives in the unit folder's `planning-obligations.md`
and this section names it — never both. Before the unit ships, every row is
`verified` (or an evidenced `n/a`).

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 — the README declares the basic level with the module's real limits | the hooks README's §Push-range secret scan carries the "what this scan is — and what it is not" subsection naming per-shape, floors, added-lines-only, binaries skipped, no history | P1 | P1 | execute-phase | `rg -c "what this scan is" template/.agentic-workflow/hooks/README.md` matches 1 | E-row with the rg count | verified |
| O2 | S2 — a declared-secret path found tracked is a typed fail-closed finding | the scanner exits 1 with `FINDING <file>:<line> — secret-declared-path-tracked` when a path inside the Secrets section is tracked | P4 | P4 | execute-phase | `bun test scripts/secret-scan.test.mjs` exits 0 | the suite's tracked-declared case recorded red-first | verified |
| O3 | S3 — a no to the consent question writes nothing | BOOTSTRAP_WRITE step 13 records: a no installs neither the `.gitignore` section nor any config | P5 | P5 | execute-phase | `bun test packages/pi-agentic-workflow/test/` exits 0 | the consent-path cases in the package suite | verified |
| O4 | S4 — the config key has a real consumer and its own grammar | `secretsScan.extraRules` shapes flow from schema vocabularies through the crate's config reader into the scanner's match set | P6 | P6 | execute-phase | `bun run --cwd packages/agentic-workflow-schema test` exits 0 | the schema + crate + scanner parity cases | verified |
| O5 | S2/S3/S4 — no regression | the whole gate is green at the unit's head | P7 | P7 | execute-phase | `bun scripts/local-gate.mjs` exits 0 | the gate receipt line in this doc's Log | verified |

## Triaged steps

> Paste the `## Triaged steps` block from `runner unit-route --triage <slug>`
> here verbatim. This block is the machine's authoritative step list; the lane
> never re-derives or reorders it (owner: `skills/unit-lane/SKILL.md` §Turn contract).

```text
TRIAGE — 937-secret-scan-declarative-basic-level (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: release: small scope
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
```

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed
yet. A folded row leaves this table and becomes a `## Log` line. Rows are appended
by `review-change` and `triage-issue` — the writers the `review-findings` truth
class of the ownership map (`skills/pre-execution-review/references/LEDGERS.md`)
declares; this section is that ledger's collapsed carrier, never a second ledger,
and no other writer touches it.

The carrier grammar (`findings-table@1`): the OPEN rows only, appended by
`review-change` and `triage-issue`. A folded row leaves the table and becomes a
`## Log` line, so this table never grows a history column.

```text
findings-table@1
column | shape | what it holds
id | F<n> | the stable finding id a fold and a log line cite
target | S<n> · <file>:<line> | the requirement or the location the finding names
axis | <axis> | the review axis that found it
severity | BLOCKER \| CRITICAL \| WARNING \| SUGGESTION | the published ladder (meanings owned by `skills/review-implementation/references/CLASSIFY.md` §Severity ladder): `BLOCKER` requires a reproducer and is never a conversion target
impact | blocking \| docs-only \| report-only | whether the finding affects behaviour, only documents, or nothing that blocks: `blocking`/`docs-only` for a `BLOCKER`, and `report-only` for a pre-existing advisory, which never earns a correction round
class | product \| plan \| source \| environment \| runtime \| workflow | the owner that repairs it; `workflow` names the workflow's own scaffold, gate or carrier and is `report-only`, routed upstream (issue #698)
route | fold \| replan-in-unit \| decision-required \| product owner — … \| <free prose> | where the row goes; the router reads this column's head first (`agentic-workflow unit-route`), and `class` names the owner that repairs it
```

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only. `L1` is the request verbatim; every later line carries one kind
token from the closed set in `log-kind@1` below — a request or correction
(a verbatim quote), an evidence run, a gate run, a folded finding, an owner
decision, a phase's progress, a review run, a finding's verification. The
review mark and the finding signatures that used to be rows in
`review-findings.md` are `R` and `V` lines here (#308 §Scope 3), so a migrated
unit's whole receipt history is one section. A correction never edits an earlier line: it
appends. Evidence and gate lines carry the command and its exit code, so a
reviewer re-runs a line instead of trusting a table.

```text
log-kind@1
kind | token | what the line records
L | L<n> | the request or a correction, quoting the requester verbatim
E | E<n> | an evidence run — the command, its exit code and its output
G | G<n> | a gate run — the command and its exit code
F | F<n> | a folded finding — the fold commit and what was verified
D | D<n> | an owner decision — the authority and what was decided
P | P<n> | a phase's progress — what was done and the commit
R | R<n> | a review run — `HEAD <sha>`, the verdict, the cycle and the gate exit
V | V<n> | a finding's verification — the row it signs, the recheck and its result
```

- **L1** — 2026-12-13, the request, verbatim:
  ```
  --from-issue #937
  ```
- **E1** — 2026-12-13, `runner memory probe` · exit 0 · MEMORY PROBE — degraded:
  session-ambiguity failed (2 ambiguous active runtime sessions), all other
  checks ok; recorded per §7, working continues.
- **E2** — 2026-12-13, `runner ceremony tier classify --paths packages/agentic-workflow-schema,packages/agentic-workflow,template,skills/init-workspace` · exit 0 · tier standard, no signals, ceremony unit-doc.
- **E3** — 2026-12-13, `runner unit-route --triage 937-secret-scan-declarative-basic-level` · exit 0 · 8 steps, release skipped (small scope), design+plan fused (activity-fusion@1) — pasted verbatim in Triaged steps.
- **E4** — 2026-12-13, `runner verify docs/features/937-secret-scan-declarative-basic-level/SPEC.md` · exit 0 · VERIFY PASS, shape spec-by-reference, 0 violations.
- **E5** — 2026-12-13, `runner phase-lint docs/features/937-secret-scan-declarative-basic-level/SPEC.md` · exit 0 · 7/7 phases PASS, verdict PASS.
- **E6** — 2026-12-13, `runner scaffold-contract authoring <SPEC.md>` · exit 0 · SCAFFOLD OK, acceptance absent (template placeholder kept — the design step owns the first hash write).
- **E7** — 2026-12-13, `rg -c "what this scan is" template/.agentic-workflow/hooks/README.md template/AGENTS.md` · exit 0 · 1 in each surface (P1/P2 validator, O1).
- **E8** — 2026-12-13, `bun test scripts/secret-scan.test.mjs` at `1b7047ae3` · exit 1 · 4 new cases red on the missing `declaredSecretPaths` export — the red commit of P4's suite.
- **E9** — 2026-12-13, `bun test scripts/secret-scan.test.mjs` at `197c9aca5` · exit 0 · 41 pass, 0 fail; `bash template/.agentic-workflow/hooks/tests/test-secret-scan.sh` · exit 0 · 21 case(s), 0 failure(s) (O2).
- **E10** — 2026-12-13, `bun run test` in `packages/pi-agentic-workflow` · exit 0 · 1333 pass, 0 fail, `RUNNER-SUBCOMMANDS — pass: 80 names` (P5 validator, O3).
- **E11** — 2026-12-13, `bun run test` in `packages/agentic-workflow-schema` · exit 0 · 995 pass, 0 fail, after `bun run generate:config-schema` wrote the new section into `config.schema.json` (P6 validator).
- **E12** — 2026-12-13, `bun test test/config-cli.test.mjs -t O4` in `packages/agentic-workflow` · exit 0 · the end-to-end case: `config set secretsScan.extraRules` → the shipped scanner emits `FINDING app.txt:1 — acme-token` (O4, the real consumer).
- **E13** — 2026-12-13, `bun test test/journal.redact.test.mjs` in `packages/agentic-workflow` · exit 0 · 37 pass — `CREDENTIAL_SHAPE_KINDS` still equals the scanner's `RULES` one for one; the new rule is declared beside it, never inside it (IR11).
- **P1** — 2026-12-13, phases P1–P6 executed: `ac1d8b2d4` (P1/P2 declared level), `197c9aca5` (P3/P4 the section and the finding), `6d46337c2` (P5 the consent question), `dc8361193` (P6 the config key).
- **G1** — 2026-12-13, `bun scripts/local-gate.mjs` · exit 0 · `local-gate: PASS — 22 step(s) in 1009s` (P7 validator, O5).
- **E14** — 2026-12-13, `runner unit-lineage --unit 937-secret-scan-declarative-basic-level --stage close` · exit 0 · LINEAGE OK, obligations closed (5), stage close.
- **R1** — 2026-12-14, HEAD `d9149adde` — REVIEW PASS — relay final review of the whole unit against S1–S4 + P7: every AC re-derived against the tree (S1 subsection + the `template/AGENTS.md` owner pointer; S2's section, tree- and range-mode fail-closed findings, a safely-ignored path no finding, the allowlist refusal; S3's BOOTSTRAP_WRITE ask + additive seed + `UPGRADE.md` counterpart; S4's schema section + regenerated `config.schema.json` + the scanner's real consumption + the end-to-end CLI→scan case; journal-redaction parity green, IR11), suites re-run green (secret-scan 45, schema 995, pi package 1333, template entry 21), `runner scaffold-contract authoring` SCAFFOLD OK / ACCEPTANCE MATCH; gate G1 exit 0 at these bytes; no in-scope blocker remains — relay complete.
- **R2** — 2026-12-14, review at HEAD `c0e84f89f` · verdict REVIEW-FAIL · cycle 2 · gate exit recorded on G2 — the post-relay review-change run on the opened PR (#962): topology `fused-inline` (review-code + review-security + review-perf fused, review-verify isolated), scope the branch diff vs `main`; three fix-now findings persisted (F1–F3 below), each confirmed; review-security clean and the SUGGESTION candidates stay report-only notes (never persisted).
- **V1** — `template/.agentic-workflow/hooks/secret-scan.mjs:470` · reviewer review-change · HEAD `c0e84f89f` · recheck reproducer (red, run against unchanged code): a nested declared path `certs/server.key` under a `# START: Secrets` section carrying `*.key`, tracked via `git add -f` — `bun <scanner> --all` exits 0 with `verdict: PASS` instead of `secret-declared-path-tracked`; module probe `declaredSecretFindings(["*.key"], ["certs/server.key"])` → `[]` while `server.key` at the root → the full finding · confirmed
- **V2** — `template/.agentic-workflow/hooks/secret-scan.mjs:454` · reviewer review-change · HEAD `c0e84f89f` · recheck reproducer (red, run against unchanged code): `loadExtraRules` over a plain `.pi/agentic-workflow.json` with pattern `aq_[A-Za-z0-9]{24,}` loads `source: aq_[A-Za-z0-9]{24}` — the trailing-comma strip rewrites the declared quantifier inside the string literal, silently narrowing the declared shape from `{24,}` to `{24}` · confirmed
- **V3** — `template/.agentic-workflow/hooks/secret-scan.mjs:470` · reviewer review-change · HEAD `c0e84f89f` · recheck method: read of the cited call path — `declarationMatches` → `pathMatches` → `globToRegExp` compiles a fresh `^…$` RegExp per (declaration × tracked file) pair, run over all tracked files in both scan modes (e.g. a 20k-file repo with the scaffold's 7 declarations ≈ 140k compilations per push); no reproducer required for an allocation-path citation; the fix route is precompiling the invariant per-invocation matchers · confirmed
- **G2** — 2026-12-14, `runner gate-receipt run` · exit 1 at `20ad05251` · manifest `2f9fc8872f51b6dd95f37f0c134c12da183cf074e8345d857689524ae76debfd` — 18 checks passed, 1 failed; the red is `crate-suite-node`'s two 120s SUITE TIMEOUTs (`journal.write`, `runner.ceremony-p1p2` — suites outside this branch's diff) on a box at load ~22; both re-run green in isolation (38/38 and 20/20 with raised per-test budgets), matching the contention note already recorded on R1. The gates this branch's bytes touch ran green inside the same run: `corpus-delta-check` PASS (the declared persist delta reproduces), schema round-trip, secret-scan suites 45/45, `findings-corpus` expectation green at the new head.
- **F1** — 2026-12-14 · fold `bca2be73d` — the gitignore-faithful declaration matcher replaced the whole-path anchor: a slash-less declaration matches at any depth (the shipped *.key/*.pem/*.p12/*.pfx now find certs/server.key), a fixed first segment stays root-anchored, a trailing slash judges by the files a directory contains, and **/ crosses zero or more directories — a/**/b matches a/b too; regression coverage red at b75de0398 (four module cases + the contract suite's nested-path case), green at the fold commit (49/49 bun, node fallback green)
- **F2** — 2026-12-14 · fold `bca2be73d` — the trailing-comma strip no longer runs on a plain .json read (the extension decides) and the strip itself is string- and comment-aware: a comma inside a string literal or a quantifier ({24,}) is content, never jsonc's separator; the jsonc path still strips comments and trailing commas — regression coverage red at b75de0398 (the plain-json case and the jsonc case), green at the fold commit
- **F3** — 2026-12-14 · fold `bca2be73d` — the declaration matcher compiles once per declaration and is memoized for the whole scan (a module-level Map), so a 20k-file tree against a ten-entry section compiles a few dozen RegExp objects, never the ~140k per-pair compilations; the compiled form reads the same spellings the walk did (optional **/ crossing, root anchoring, the (^|/) floating tail)
- **E15** — 2026-12-14, `bun test scripts/secret-scan.test.mjs` · exit 1 at `b75de0398` — the fold's four regression cases red before the repair: the nested-glob matcher finds nothing under `certs/` while a root-level key matches (F1), both jsonc/plain-`.json` cases load `{24}` where the declaration wrote `{24,}` (F2); 45 pre-existing cases stayed green in the same run
- **E16** — 2026-12-14, `bun test scripts/secret-scan.test.mjs` · exit 0 at `bca2be73d` · 49 pass / 0 fail — the four regression cases green after the repair, every pre-existing case unchanged; `node --test scripts/secret-scan.test.mjs` · exit 0 · 49/0 the same day; `bash template/.agentic-workflow/hooks/tests/test-secret-scan.sh` · exit 0 · 23 cases / 0 failures (the contract suite's new nested-path case included)
- **E17** — 2026-12-14, `bun scripts/corpus-delta-check.mjs --check --base d99a9394e` · exit 0 · PASS — the fold delta reproduces between its own two commits (findings −3, reviewMarks 0) and the head sum matches (findings 1213 · reviewMarks 232, swept 10 commits); three standalone runs PASS at the same head
- **G3** — 2026-12-14, `bun scripts/local-gate.mjs --push-base d99a9394e` · targeted steps green: corpus-delta-check + secret-scan + worktree-guard + unit-lineage PASS in 9s; crate-suite-bun PASS in 460s; schema-build + journal-carrier-check + version-parity PASS; pi-node-compat + pi-compat-guard + dependency-pin-gate + machine-ledger-commit PASS in 214s
- **G4** — 2026-12-14, `bun scripts/local-gate.mjs --push-base d99a9394e` · exit 1 at `9b86ee81e` · 19 checks passed, 1 failed, 5 skipped (gate-receipt `8fdd6f6fd27153bc…`) — the one red is `root-suite`'s first suite: `corpus-delta-check.test.mjs`'s real-tree case timed out at its own declared 30000 ms wall (measured 33.6–49.2 s under box load 18–23, zero assertion failures inside, killed before the assertions ran). Not this branch's bytes: the sweep the case pays grew to 494 commits since the frozen base (main landed ~580 commits since 1dfd8728) and the case's cost tracks the range's distinct docs trees. Isolation evidence: the shipped check itself PASSes standalone (3×, 39–41 s) and as the gate's own step with the push base (9 s, 10 commits); the suite's node leg is 43/43 green (130 s); every other suite in the failed run's slice passed before the bail. The carrier README's compaction trigger ("the gate step's own run time exceeds its seconds budget") is now crossed by the suite's sweep — recorded as the compaction task the README prescribes (one unit, one PR), never folded silently into this fold
- **G5** — 2026-12-14, the full gate at the integrated head `de4f0c790` (after merging origin/main — unit 947's telemetry attribution and the units projection re-render): `runner gate-receipt run` · exit 0 · **verdict pass, 22/22 checks** in 1166 s at box load 7–15 — the G4 contention red is gone at these bytes (root-suite green inside the same run, including `corpus-delta-check.test.mjs`'s real-tree case), the receipt is current at this head (`gate-receipt verify` → current, manifest `be6412986df3f4c2…`); after the G5 line landed the receipt was re-bound current at `b1dc7555e` with the same verdict (pass, 22/22, 22m13s)
- **R3** — 2026-12-14, review at HEAD `b1dc7555e` · verdict REVIEW-PASS · cycle 3 · gate exit recorded on G5 — the delta re-review of the fold diff (the repair receipt's route `RE-REVIEW-REQUIRED`, cycle 2's fold; the last automatic review→fold cycle): every folded row re-verified at its cited location — F1's matcher now finds `certs/server.key` under a `*.key` section (module probe + the fail-closed CLI case + the bash contract suite's nested-path case), F2's plain-`.json` read loads `{24,}` byte-for-byte while the jsonc strip keeps its own conveniences, F3's matcher compiles once per declaration (53 ms per round over 3192 files × 8 declarations; 176 ms over 20k synthetic paths, zero false positives); the fold diff reviewed commit-by-commit; twelve `git check-ignore` ground-truth probes over declaration spellings surfaced three divergences from real gitignore semantics — a bare directory name holds everything under it, a glued two-star (`a**b`) stays inside its segment, a backslash escapes the next mark — each fixed in-leg at `67f35f56d` with its shape pinned in the suite, both runtimes 49/49, the bash contract suite 23/0; no new fix-now finding; the gate green at the reviewed head (G5, verdict pass 22/22, receipt current at this head)
- **P2.1** — 2026-12-14, phases P7 re-opened and re-executed for the fold cycle: `b75de0398` (the red regression commit), `bca2be73d` (the F1+F2+F3 root-cause repair), `06299062f` (the fold rows flipped + F-lines appended), `21ba858b5`/`5c142088f`/`08a0d6073`/`fa837f45f`/`9b86ee81e` (the fold delta declared, corrected to the row-removal span and the 941 empty-digest shape)
- **G6** — 2026-12-15, `runner gate-receipt run` · three attempts to a green receipt at the audited head: attempt 1 (canonical, jobs 4, box load 15–25 under sibling relay gates) exit 1 — the one red `crate-suite-node`: `runner.ceremony-p1p2` SUITE TIMEOUT at the shared 120 s wall (the bun leg of the same run green at 51.6 s, zero assertion failures inside); attempt 2 (jobs 2 through the `--` passthrough, load 25–39, two sibling gates) exit 1 — `next-step-ranking` SUITE TIMEOUT at 120.3 s, and the receipt itself came back `degraded` (`partial-gate-selection`: any forwarded gate arg marks the run partial — `gate-receipt/index.mjs` line 431, `passthrough.length > 0` — so jobs tuning cannot ride the passthrough door); attempt 3 after a wait-for-quiet-window loop (load 2.13, no sibling suites): **exit 0 — verdict pass, 22/22 checks in 809 s at `ad53765c4`**, `gate-receipt verify` → current + pass, consumed, at the pushed head. The box lesson: the canonical jobs-4 pool needs a quiet window for the spawn-per-case crate suites; a jobs-2 pool passes under load but its receipt is degraded by design
- **R4** — 2026-12-15, audit-pr at HEAD `ad53765c4` · **verdict MERGE-READY** · gate exit recorded on G6 — the merge gate consumed the current REVIEW-PASS receipt (`review-receipt verify` exit 0, marker sha = headRefOid) and evaluated every delivery gate with evidence: acceptance coverage S1–S4 + P7 named by the receipt; phases complete (`unit-lineage`: LINEAGE OK — lane-era, triage block re-derives, obligations closed 5/5 verified); scope integrity — the PR's 29 files all map to SPEC surfaces, no creep; docs updated (hooks README declared level, template AGENTS.md owner pointer, BOOTSTRAP_WRITE step 13, UPGRADE additive counterpart, SKILL/CONFIG refs, `docs/workflow/CONFIG.md`'s #427 round, regenerated schema + projection); traceability — `Closes #937` in the body, roadmap row 937 flipped to `done · [#962]` (`215c0b1a0` + the regenerated projection `4d8a6b5bf`) after the audit found it still `in flight` (sibling convention: the flip rides the unit's PR, as unit 942's #951 did); CI carrier SUCCESS; mergeability CLEAN; descope — issue #969 is the owner-registered separate canary feature ("neither issue blocks the other"), maps to no unmet criterion, no `## Amendments` rows exist; architectural invariants pass (receipt-recorded, IR11 parity); hygiene clean (tree/branch/PR). Closure integrity: the feature SPEC carries no `Capability closure` block → the dated warning `design-debt: closure absent, SPEC predates the rule (dated 2026-12-15)` — non-blocking, the retrofit trigger for the next unit on this feature. The SHA-bound merge-ready marker is posted on PR #962 at `ad53765c4`; the merge is the owner's action

## Next

MERGE-READY — the merge gate passed (R4; the SHA-bound merge-ready marker is
posted on PR #962 at `ad53765c4`, both receipts verify current there). The
merge is the owner's action; once it lands the relay flips Complete
(close-out bookkeeping only).

## References

- Issue [#937](https://github.com/gtrabanco/agentic-workflow/issues/937) — the
  owner-authored scope and the four design decisions (2026-12-11).
- Roadmap row: `docs/ROADMAP.md` § Features, `937-secret-scan-declarative-basic-level`.
- Prior units: `docs/features/552-template-secret-scan/` (the scan's
  distribution), issue #487 (the original push-range scan).
- Config policy: `docs/workflow/CONFIG.md` §"Adding a config key to a feature"
  (#427) — the four questions S4's key must answer.
- IR11 one-owner rule: `AGENTS.md` §Inviolable rules — why no second vocabulary.
