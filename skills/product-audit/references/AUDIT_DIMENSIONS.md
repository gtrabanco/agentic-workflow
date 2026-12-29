## Audit dimensions (platform-adaptive — run only what applies)

### Deterministic-producer pre-pass

Every dimension starts at its deterministic producer's output where one exists
(the **Deterministic producer (pre-pass)** column): consume that receipt — the
command, its working target and the supporting output line, bound per the
evidence-provenance gate in `AUDIT_PROCESS.md` — **receipt-quoted** and
**never re-run by the model**; the model never re-derives a measured fact by inspection
(linting by eye, recounting advisories, re-grepping what a script already
emits). A producer that has not run yet is run once — running a deterministic
producer to obtain its receipt is not re-running it by inspection — and only
the **non-mechanizable remainder** of the dimension is model-swept.

### Profile-aware scope (consumption-side)

When the project declares a **ceremony profile** (the machine-readable
`ceremony-profile@1` block in the guide's `## Project charter`), a dimension
(or a profile-declared producer, such as the per-language dead-code linters)
the profile does not declare is recorded `n/a — not declared by the project's
ceremony profile` instead of swept — one-shot/organic repos do not pay
full-audit ceremony. No profile is declared → every applicable dimension runs.
The `review-passes` surfaces the profile names are the same closed set this
skill's review-axes vocabulary publishes (`PASS_NAMES` minus `classify`); the
profile grammar itself is the ceremony-profile's; this skill only consumes it and never
invents profile slots or waives a verification contract.

| Dimension | What it sweeps product-wide | Producer (pre-pass) | Applies to |
|---|---|---|---|
| **Correctness & architecture** | Bugs, layer/boundary violations, dead code, overengineering, drift from the architecture doc | none — the repo-wide bug hunt is this skill's exclusive model surface | all |
| **Security & cybersecurity** | Secrets in repo, authz gaps, input validation, dependency / supply-chain risk | `dependency-advisories` (already a local-gate step) receipt-quoted; pin/posture checks when the profile declares them (scorecard-family slot) — the rest (repo-wide security research) is model | all |
| **Performance** | Hotspots, complexity, N+1s, bundle/asset weight (web), resource leaks | a profiler only when the project's profile declares one — receipt-quoted; otherwise none | all |
| **Tests** | Coverage of critical paths, missing/!flaky tests, untested failure modes — and the **surplus** direction: tests that should not exist (§ Test-surplus sweep) | the project's declared test/coverage gate receipt when one exists; otherwise none | all |
| **UX / UI** | Design-system adherence, broken states, inconsistency | none — model sweep (the `review-design` pass) | web / mobile / TUI |
| **Accessibility** | a11y conformance for user-facing surfaces | none — model sweep (the `review-a11y` pass) | web / mobile |
| **SEO** | Indexability, metadata, structured data | none — model sweep (the `review-seo` pass) | web |
| **Brand / voice** | User-facing copy vs. the brand guide | none — model sweep (the `review-brand` pass) | surfaces with copy |
| **Tech debt** | Accumulated shortcuts, TODO/FIXME, stale abstractions | per-language dead-code linters when the profile declares them — receipt-quoted; the accumulated-debt remainder is model | all |
| **Residue — duplication** | Duplicate content across code **and skill/docs prose** — a grammar block, checklist, table, contract or paragraph copied where a reference should carry it; the duplication check today diff-scoped in `review-code`, re-swept product-wide (see § Residue sweeps) | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") restatement-sweep` receipt-quoted for the seeded rules (`restatement-corpus@1`); the diff-scoped `review-code` check is consumed where a diff exists; the unseeded remainder is model | all |
| **Residue — unused code** | Code — and skill prose, same rule — that nothing consumes, classified two ways per the classifier's rule (§ Residue sweeps): delivered-feature-without-consumer → bug finding; orphaned-by-requested-replacement/removal → deletion candidate; the dead-code check today diff-scoped in `review-code`, re-swept product-wide | per-language dead-code linters when the profile declares them — receipt-quoted | all |
| **Residue — documentation** | Obsolete docs (they describe surfaces that no longer exist) and missing docs (a live **consumer-facing** surface with no consumer-facing doc — the document-or-don't-coin residue); composes `audit-docs` and never restates its axes (see § Residue sweeps) | `audit-docs` output — receipt-quoted, never restated (see § Residue sweeps) | all |
| **Process & docs** | Incomplete phases, aging open issues, **solvable known-issues**, doc completeness, missing/optimizable workflow docs, capability-inventory freshness (`docs/CAPABILITIES.md` ↔ code drift) | `audit-docs` mechanical checks — receipt-quoted | all |
| **Workflow discipline** | The workflow's own rules held: branch/PR discipline, `done · #<pr>` links, phase naming (`P1…`), per-phase docs, commit format, dependency closures, artifact language — **run `audit-docs` checks mechanically** (cite the count from `audit-docs`; never restated in the dimension table); never assume a rule held because it "should". **Scope-export recurrence:** across the most recent units (merged or in-flight), each with a non-empty `## Amendments` descope log or a descope-classified born issue (`audit-pr`'s scope-bleed gate) counts as one scope-exporting unit — **≥ 2 consecutive** such units is a planning-quality finding ("features cut too big for real capacity"), routed to the atomicity/split rules, not re-litigated as a per-unit defect | `audit-docs` mechanical checks — receipt-quoted (already the contract of this row) | all |
| **Roadmap coherence** | Stale/obsolete/superseded features, missing dependencies, gaps & opportunities | `audit-docs` script-first index checks — receipt-quoted where they cover the row set; the gap/opportunity judgment is model | all |
| **Installed tooling** | Installed skills + connected MCP servers vs. the project's applicable axes and roadmap features — unregistered-but-useful items, and tooling that would change a feature's scope; every row the project registered in its `review-extras@1` note is reported with its decay state (`unpinned`, `stale`, `incomplete`), so an extra that rotted is a finding rather than a memory | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") skills inventory --guide AGENTS.md` — receipt-quoted for the registered set; the MCP half is the agent's own inventory, stated plainly when it cannot be enumerated | all |
| **Coverage gaps** | Declared verification criteria with no detector, admitted recurring finding classes with no preventive gate, and declared detectors consuming no criterion — the forward-looking half the findings corpus does not cover | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") coverage-gap <repo>` receipt-quoted (`coverage-gap@1`, § Coverage-gap sweep) | all |
| **Journal signals** | The corrections a session had to make, the sessions each unit consumed (rework), and the findings its own reviewers refuted — cross-joined to the findings corpus, so a class the journal alone records still arrives with the corpus row it belongs to | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") journal-corpus <repo>` receipt-quoted (`journal-corpus@1`, § Journal-signal sweep) | all |
| **Materialization-gap** | Repeated hand-run procedures and written conventions no carrier checks, flagged as convertible candidates the lane materializes — routine→skill (shaped per `SKILL_AUTHORING.md`), convention→carrier, mined competing patterns (§ Materialization-gap sweep); exact-or-skip admission, each candidate rung-classified on the `MATERIALIZATION_RUNGS` ladder, the sensor never executes a conversion | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") journal-corpus <repo>` receipt-quoted (`journal-corpus@1`); `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") materialize-audit <repo>` on demand (`materialization-receipt@1`, reports candidates not materializes); the candidate judgment is the model remainder | all |
| **Retention debt** | Merged units still carrying the process artifacts a settle collapses (task lists, phase logs, review ledgers, the evidence table) — and the documents that can never be settled because they carry no provenance stamp — product-wide, so the tree's cost stops growing with every shipped unit | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") retention-debt <repo>` receipt-quoted (`retention-debt@1`, § Retention-debt sweep) | all |
| **Decision promotion** | A decision whose scope is cross-unit must land in exactly ONE permanent owner doc — the guide's laws, `ARCHITECTURE.md` or `ARCHITECTURAL_INVARIANTS.md` — with the unit ledger citing it and never restating it; the sweep reports every cross-unit decision that names no owner doc, every decision captured after the rule landed with no scope cell, and every ledger the dispatcher cannot read | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") decision-promotion <repo>` receipt-quoted (`decision-promotion@1`, § Decision-promotion sweep) | all |
| **Distributable-surface scope** | A shipped surface that resolves *this repository's* path as if the consumer's project owned it — code, never convention: the declaration each CLI subcommand carries (`project`, `product`, `host`) plus the foreign-tree run of the read-only ones | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") single-repo-leaks` receipt-quoted (`single-repo-leaks@1`, § Single-repo-leak sweep) | all |

Skip inapplicable axes (no a11y/SEO/brand for a CLI/library/infra product) and
**say which you skipped and why**. Every axis is covered by the workflow's own
internal review pack (`review-code`, `review-security`, `review-verify`,
`review-debt`, `review-design`, `review-a11y`, `review-brand`, `review-perf`,
`review-seo`) — installed with the workflow, so an applicable axis can never be
"missing". Platform skills the project installed run as optional extras on top.

## Residue sweeps (pass-only-if)

The three residue dimensions run product-wide across code **and skill/docs
prose** — "code" includes prose everywhere in this section. A sampled
sweep states what it sampled, like every dimension. Findings route through the
classifier (`review-implementation`, `CLASSIFY.md`) like every other finding.
The orphan/deletion side reuses the four residual states —
**used / scaffold / half-built / orphan** — the vocabulary is owned by
`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") residual-classify` and never restated or forked here.

**Duplicate content** — pass only if:

- ✓ every duplicated grammar block, checklist, table, contract or paragraph found is either a reference to a single owner or carries its declared reason for the copy
- ✓ a restatement of a **seeded** rule carries its owner pointer: the sweep the corpus declares runs first and its receipt is quoted (`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") restatement-sweep`, corpus `restatement-corpus@1` in `skills/audit-docs/references/RESTATEMENT.md`), so the seeded half is deterministic and the unseeded remainder is what the model reads
- ✓ a **shadow copy** — a file, script, schema, helper or prose block whose original lives in a pinned dependency or a published package — is a duplicate of that artifact, not a local convenience: one finding citing the copy, the artifact and its pin; vendoring is legitimate only with its provenance header and a recorded reason, never as a silent fork
- ✓ each confirmed duplicate is one finding citing both locations
- ✓ the same sweep run over the clean fixture twin (below) yields zero findings

**Unused code, two ways, never conflated** — pass only if:

- ✓ every unconsumed exported/defined symbol (or unreferenced prose block) is classified exactly one way: written as part of a delivered feature that **no functionality invokes** → **bug finding** (the feature was not implemented completely — the unit shipped half of what was asked); orphaned because a requested change **replaced or removed** that feature or part → **deletion candidate** (`fix-now (delete)`, not a bug)
- ✓ the classification cites what requested the original feature and what replaced it — classifier evidence, never the auditor's impression
- ✓ after any proposed deletion, **features-preserved-without-it** is verified: every requested feature still works without the removed code or prose — a deletion that breaks a requested feature is a finding, not a cleanup
- ✓ a **prose citation** (`AGENTS.md`, a skill file, a comment, a docs page) is not evidence of a consumer: the consumer test is executable or explicitly declared, and the citation is itself part of what the deletion removes — a surface the project's declared compatibility policy does not require keeping is `fix-now (delete)`, never "documented, therefore alive"

**Obsolete & missing documentation** — pass only if:

- ✓ every doc describing a surface that no longer exists is a finding (obsolete), citing the live-tree search that proves the surface gone
- ✓ every live **consumer-facing** surface with no consumer-facing doc is a finding (missing — the document-or-don't-coin residue); internal-only helpers are not findings
- ✓ `audit-docs`' own axes were run or their result cited — this sweep adds the residue cases, never restates the coherence checks

The seeded fixture (`product-audit-residue-fixture.ts <dir>`, written
on demand outside the repository) carries one seed per residue class — a
duplicated grammar copy, an exported-but-unconsumed function, a doc naming a
removed surface, a live surface with no doc — plus a clean twin: the sweeps
must yield exactly one finding per seed on `seeded/` and zero on `clean/`.


## Single-repo-leak sweep (pass-only-if)

The single-repo-leak defect class: a path, directory noun or layout assumption
**built into shipped code** that the consumer cannot declare, configure or
satisfy, because the code was written against this repository's tree. The
distinction the sweep applies is the issue's own test — *is the consumer able to
satisfy or declare this path, and was it documented as a product requirement?* A
declared product convention (`docs/ROADMAP.md`, `docs/features/<NN>`,
`.agentic-workflow/`, `AGENTS.md`, the unit-doc grammar) is not a finding: a
consumer adopts it. The inverse is.

The sweep consumes ONE deterministic receipt — `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") single-repo-leaks` — and
quotes it; it is never re-derived by inspection, and no prose copy of the
declaration exists:

- ✓ every subcommand the CLI publishes declares exactly one `resolution` cell in
  its help registry (`project` reads the target project's tree, `product` reads
  the installed product's own tree, `host` resolves the host agent's directory),
  and a missing or unknown cell is a finding;
- ✓ every read-only `project` row that declares a `probe` was executed once
  against a consumer-shaped tree, and no path it printed resolves in the product
  tree while missing from the measured one — the finding names the command and
  the token;
- ✓ a `product`-class refusal names what is absent *in the product's terms* and
  never asks the project for a file it cannot carry; a refusal that names a
  product path is the finding;
- ✓ an empty result is a refusal, not a pass: an estate, a carrier or a
  comparison that found nothing to judge says so by name (`estate-empty`,
  `carrier-missing`), because a silent zero is a false PASS by this workflow's
  own fail-closed standard;
- ✓ the sweep run over the clean fixture yields zero findings, and a new
  subcommand cannot ship without answering the question.

The lexical half — a sweep of every repo-looking literal in `packages/*/src` — is
deliberately *not* the instrument: it cannot separate a resolved path from a
prose citation (measured at 458 raw hits, 138 with comments stripped, dominated
by citations), so it measures wording instead of resolution. The census that applied the sweep
to the six candidates it was opened with is `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") single-repo-leaks`'s own
documented result.

### The receipt grammar (`single-repo-leaks@1`)

```text
single-repo-leaks@1
kind | shape | what it orders
receipt | single-repo-leaks@1 … | one fixed block: the root line, the declared tally, the probed tally, one line per finding, the verdict
root | consumer fixture · <path> | the tree the probes ran against: the fixture the producer builds, or the caller's `--root`
declared | <n> subcommand(s) · project <n> · product <n> · host <n> | one cell per resolution class, with no cell left unclassified
probe | <n> read-only project command(s) executed · <n> declared | what ran, and how many rows are declared but not executed
finding | finding — <code> · <command> · <detail> | the closed set: `undeclared-command`, `unknown-resolution`, `product-path-named`, `probe-failed`, `empty-registry`, `missing-root`, `product-root-missing`
verdict | PASS · FAIL · REFUSED | `PASS` only with zero findings; `REFUSED` when the measured root or the product tree does not resolve
```

## Coverage-gap sweep (pass-only-if)

The forward-looking half the findings corpus does not cover: the corpus attributes what
already went wrong, this join asks what the project declared against what could
catch it. It consumes ONE deterministic receipt — `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") coverage-gap
<repo>` — quoted like every other producer and never re-derived by inspection.
The receipt crosses three committed carriers: the project's verification-criteria
catalogue (`docs/workflow/VERIFICATION_CRITERIA.md`; its shape and closed
provenance set are owned by `template/docs/workflow/VERIFICATION_CRITERIA.md` and
`audit-docs` check 16), the installed detectors (`docs/workflow/GATE_INVENTORY.md`
through its one reader, plus the review surfaces the guide's
`ceremony-profile@1` leaves paid — the consumption-side rule), and the corpus
(`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") findings-corpus`'s own `buildCorpus`, never a second parser). A
carrier the project does not carry is named in the receipt and its edge reads
`n/a` — never guessed.

### The receipt grammar (`coverage-gap@1`)

```text
coverage-gap@1
kind | shape | what it orders
receipt | coverage-gap@1 … | one fixed block: the three input lines, one line per edge, one line per gap, the verdict
input | catalogue · detectors · corpus | each line says present or absent: a file-backed carrier (catalogue, detectors) carries its path either way, the corpus carries what it read or why it read nothing — an absent carrier is named, never guessed
edge | criterion→detector | a criterion is covered when a backticked token in its `Source / authority` or `Notes` cell resolves to a gate id, a review pass, an existing path or a declared command
gap | criterion-uncovered | a criterion whose declared check resolves to nothing, or whose provenance sits outside the catalogue's closed set
gap | class-uncovered | an admitted recurring corpus class whose axis no detector names
gap | detector-idle | a declared gate-inventory row no criterion names (the reverse edge; the shipped review pack is the baseline and is never reported idle)
```

The script decides no severity and no route — it emits the gap, this dimension
judges it.

**Pass only if:**

- ✓ every `gap — <kind>` line the receipt carries became exactly one finding, and
  every finding cites that receipt line as its evidence
- ✓ a gap is a finding only when its surface is evidenced — a declared criterion or
  an admitted corpus class; a speculative "this might be uncovered" is not a
  finding and never enters the report
- ✓ the run over the seeded twin trees — this repository's own harness writes
  `seeded/` and `clean/`, and the join yields exactly one gap per class on the
  first and zero on the second
- ✓ the dimension is reported `n/a — no catalogue and no corpus` when the project
  carries neither, instead of a clean sweep of nothing

**Routes** — every gap finding's `route:` cell is the `finding-route@1` hand-off owned
by `SKILL.md` (`<verb> — <target>`, never a command invocation); the three
destinations below are what each gap class resolves to, and no bespoke route is
introduced here:

- a recommended external skill covers the gap → `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") skills discover`
  (trusted registries → the nine `skill-lint` checks → per-candidate
  owner consent), with the install and its registration as separate decisions
- an own skill or gate is warranted → a proposal: `/unit-lane` builds it under its
  gates, never this audit
- the criterion is obsolete or unverifiable → the init-workspace upgrade route
  (`references/UPGRADE.md`) re-triages the catalogue

### Evolution regression (anti-erosion)

A unit that adds or changes a review dimension, a review skill or an audit producer
re-verifies that the previously present dimensions still pass — the workflow-side
analogue of the residue sweeps' features-preserved-without-it check. The gate is
`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") dimension-regression`: over a push range it refuses a dropped
dimension with no recorded owner decision (`dimension-dropped`) and a review-surface
change with no recorded run (`missing-reverification-evidence`), and its sibling
suite re-asserts the frozen dimension set on every push. Unconstrained
self-evolution degrades previously acquired capabilities (arXiv 2605.09315), so a
dimension change is gated, never proposed.

### Emission-only

The sweep emits evidence; it never repairs what it finds. Improvement lands through
the owner's decision and `/unit-lane` with its gates, and an agent never self-edits
this reference or any workflow prose in response to its own findings (arXiv
2310.01798; 2605.09315).

## Journal-signal sweep (pass-only-if)

The retrospective corpus reads the findings ledgers and the coverage join reads the declared criteria; neither reads the **session journal** — `docs/LOGS.md` plus the pending `.agentic-workflow/journal/` fragments — which records the corrections a session had to make, the sessions a unit consumed and the findings its own reviewers refuted. The journal corpus is this sweep's source, and its research bounds it: whole-trace judging is neither affordable nor accurate enough (TRAIL, Who&When, When Agents go Astray), so the receipt carries **derived aggregates** and the model judges only the remainder — *why* a unit needed that many sessions, and which named agent-error class the evidence describes (a stale verdict, a sensor false positive, a premature phase tick, receipt-binding paralysis). The source ids above are the issue's, cited by reference; no measurement of theirs is restated here.

### The receipt grammar (`journal-corpus@1`)

```text
journal-corpus@1
kind | shape | what it orders
receipt | journal-corpus@1 … verdict | one fixed block: the two carrier lines, the totals, one line per signal, one line per attributed class, the join cardinality, the verdict
carrier | log <path> · entries <n> | absent · <path>, fragments <dir> · files <n> | absent · <dir> | each carrier says what it read or that it is absent; neither present is `insufficient-input`, never a clean sweep of nothing
row | correction | refuted | the two evidence kinds; every row carries its `file:line` and a 12-hex digest of its own bytes
correction | - **Correction…** | a correcting line, the journal's own append-only shape
refuted | <false positive, self-refuted, refuted, discarded> + F<n> | a line admitting a finding wrong that names a finding id
class | <axis>×<klass> | unjoined · reason <why> | a correction's class is the corpus row its own bytes resolve — a class is a join, never a lexical guess — and a correction that resolves to nothing is `unjoined`, counted and listed with its reason
dedup | one corpus row, N journal rows → one finding | a journal row that resolves onto a corpus row clusters with it into one finding citing both carriers — the audit's existing dedup rule, never a second row for the same defect
join | rows <n> · corpus-rows <j> · clusters <c> · unjoined <u> | the join cardinality the dedup rule below rests on
signal | corrections · class <class> · n <k> [· reason <why>] | the corrections count per class
signal | sessions · unit <u> · sessions <n> | entries recorded against one unit; two or more is rework by definition and the thrashing threshold is this dimension's call, never the parser's
signal | false-positive · <unit> <F<n>> · joined <provenance> | unjoined — <why> | one line per admitted false positive, cross-joined to its corpus row
attribute | <axis> × <klass> · n <k> · phase <p> · propose <destination> | a recurring joined class through the corpus's own `axis → phase` map; an axis the map does not know reads `phase unmapped · propose none`
verdict | clean | signals <n> | the receipt's own verdict: no row at all is clean
```

**Pass only if:**

- ✓ every `signal —` line became exactly one finding, citing that receipt line as its evidence — and a `sessions` cluster is one finding per unit, never one per session
- ✓ a journal row that resolves onto a corpus row is **one** finding citing both
  carriers (the corpus `provenance` and the journal `file:line`): the receipt's
  `join` line is the cardinality that clustering rests on, and a journal finding
  never duplicates a corpus finding as a second row
- ✓ an `unjoined` class or row is reported with the reason the receipt gives, and
  never folded into a named class the journal did not declare
- ✓ the model's remainder is exactly the non-mechanizable part: the named
  agent-error class and the `why` behind a rework cluster. The counts, the join
  and the phase are the receipt's, never re-derived by inspection
- ✓ the run over the seeded twin trees — this repository's own harness writes
  `seeded/` and `clean/`, and the join yields exactly one signal per class on the
  first and zero on the second
- ✓ the dimension is reported `n/a — no journal carrier` when the project carries
  neither `docs/LOGS.md` nor the fragment directory, instead of a clean sweep of
  nothing

**Routes** — every journal finding's `route:` cell is the `finding-route@1` hand-off owned by `SKILL.md`, and the destination is one of three: a recurring class with a named preventive gate routes to that gate's repair (`fix — <unit>`), a rework cluster with no cause named routes to the unit's own review (`review — <unit>`), and a class the journal records with no possible detector routes to a proposal (`audit — <audit id>`) — never a bespoke route, never an automatic fix. Journal signals are **emission only**: this audit proposes, and the owner decides.

## Materialization-gap sweep (pass-only-if)

The product installs no skills on targets (verified 2026-11-27 across four
target repositories): the skills that work in targets are the ones the target
writes for itself, so the product's job is to make that authoring happen at the
right moment. Nothing in the dimension registry today names a skill candidate
or an unmaterialized convention, and repeat procedures stay hand-run. This
sweep is the detector for the two conversions: the routine the project executes
by hand again, and the written convention a deterministic carrier could check
but no carrier does. It consumes the same producer receipt the Journal-signal
sweep consumes — `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") journal-corpus <repo>` (`journal-corpus@1`)
receipt-quoted, never re-run by the model — and the candidate judgment (which
procedure repeats, which statement is unmaterialized) is the model remainder.
The sensor is the detector and the lane the materializer: a candidate ships as
a finding, and `/unit-lane` materializes it — the audit never authors a skill,
computes a baseline, edits a convention in response to its own findings, or
runs the guide's own `inviolable-rules` promotion path (the guide materializes
its laws through the normal lane, `materializable: #<issue>`). The authored
shape the candidates aim at is owned by `docs/workflow/SKILL_AUTHORING.md` and
cited, never restated here.

**Camera 1 — routine→skill.** A procedure executed by hand more than once —
documented in the project docs or observed in ≥2 log/journal occurrences — is
a `repeated-procedure` candidate: the target's next authored skill, never a
product skill and never an alias skill (the per-mode-skill scholarship that
killed the upstream precedent's fleet in 3 days is the negative half of this
camera).

**Camera 2 — convention→carrier.** A written convention (`AGENTS.md`, docs)
whose statement could check deterministically but no carrier resolves it is an
`unmaterialized-convention` candidate — prose is advisory; deterministic
carriers are not. A competing pattern — one job done two ways, both observed —
is a `competing-pattern` candidate proposed with the confirmed current way
remaining the way until the owner decides otherwise.

The three candidate rows are typed by the closed vocabulary
`MATERIALIZATION_CANDIDATE_KINDS` (owner: `@gtrabanco/agentic-workflow-schema`'s
published vocabularies); this sweep creates no
class the export does not publish, and the finding machinery's existing
severity/impact/route vocabulary applies unchanged.

**On-demand sweep — `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") materialize-audit <repo>`.** The same detector runs
outside the audit as a read-only, receipt-quoted sensor
(`materialization-receipt@1`; command row in the crate README). It reads the
target's **own declarations** — its guide's documentation map (the prose
sources) and the charter's `Architectural boundaries` slot plus `Working
rules` (where carriers land) — never a hardcoded path; a target declaring
nothing answers the honest `n/a` receipt. This path **composes, never
duplicates**: the in-audit judgment and the on-demand sweep classify on the
same ladder and exact-or-skip admission, never executing a conversion.

**The rung ladder.** Each admitted candidate is classified on the closed
`MATERIALIZATION_RUNGS` rung vocabulary (`packages/agentic-workflow-schema`, the
single owner), cheapest sufficient mechanism first — the invariable shape:
`existing-gate` (an existing gate or `runner` subcommand already verifies it,
prose-citation only) → `published-vocabulary` (a published vocabulary or gate
covers it) → `new-suite-gate` (a new suite or gate in the target's own
test/gate tree) → `soft-by-design-prose` (prose-only, `soft-by-design: <reason>`,
not convertible). A `skipped` row carries no rung (admission precedes
classification); the ladder is a contract the target adapts — the product never
names the target's carriers.
**`Enforced by:` back-pointer.** A statement bound to a named carrier carries
an `Enforced by: <carrier>` back-pointer (the prose→carrier half of IR11 — IR11
itself is untouched and owns the one-owner rule: an owner exists → cite it,
never copy). The shrinking-only baseline (opt-out for pre-existing violations,
read from a target-declared baseline file) reports a stale entry — one that no
longer violates — as the sweep's own failing state, never a second gate.

**Exact-or-skip admission (Sadowski et al., CACM 2018).** The evidence standard
is admission, not a preference: a candidate carries two independent evidence
pointers — two distinct occurrences for a repeated procedure, the convention's
statement line plus the carrier-absence pointer for a convention, one pointer
per observed way for a competing pattern — or the row is `skipped`, from the
same closed vocabulary, with its reason. A candidate without both pointers is a
skip, never a guess; the counting of skips is reported, never dropped silently.

**Pass only if:**

- ✓ every candidate names one closed kind from `MATERIALIZATION_CANDIDATE_KINDS`,
  and every non-skipped candidate carries two independent evidence pointers —
  a `skipped` row states the pointer it could not bound
- ✓ every non-skipped candidate is classified on the closed `MATERIALIZATION_RUNGS`
  ladder (cheapest sufficient first), and a statement bound to a carrier carries
  its `Enforced by: <carrier>` back-pointer (IR11's prose→carrier half); a
  `skipped` row carries no rung
- ✓ the corpus read receipt cites what was read, and a project carrying
  neither `docs/LOGS.md` nor the fragment directory reports the dimension
  `n/a — no journal carrier`, never a clean sweep of nothing
- ✓ the materialization half stays the lane's: the finding states the
  candidate, its pointers and its authored shape, and the route names the
  lane — the sensor never executes the conversion, never writes a rule, never
  runs a dependency install
- ✓ a candidate the owner already declined is re-flagged only with new
  evidence (the declined-candidate rule): the declined outcome is read and
  cited, never silently rediscovered

**Routes** — every candidate finding's `route:` cell is the `finding-route@1`
hand-off owned by `SKILL.md` (`<verb> — <target>`, never a bespoke route,
never a command invocation), and the destination is one of two, decided by the
target's forge posture; the materializing unit is the target either way, so
the route names the lane's resolver, never the sensor:

- on a **forge-backed** target the candidate lands as an issue written
  against the `delivery-condition@1` issue grammar (owner:
  `skills/triage-issue/references/ISSUE_PROCESS.md` — cited, never restated),
  with a `## Dependencies` section plus the native `blocked-by` relationship
  where other work gates the candidate (the relationship, not the prose, is
  the authoritative one)
- on a **non-forge** target it lands in `docs/features/` or `docs/fix/` with
  its `docs/ROADMAP.md` row — the carrier every triaged finding already takes

No routing grammar beyond these two destinations is created here, and the
hand-off grammar is restated nowhere (IR11).

This sweep adds a dimension, so the evolution-regression rule governs it:
`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") dimension-regression` re-verifies that the dimensions already present
still pass (see § Evolution regression (anti-erosion)).

## Retention-debt sweep (pass-only-if)

The question is the one the feature exists for: **which merged units still pay for
process noise, and which can never stop?** The producer answers it with the same
predicate the write path uses — `classifyUnitRetention()` in the schema package,
consumed through the crate's `planRetention` — so the audit cannot recommend a
settle `doc archive` would refuse, and it cannot miss a unit the sensor offers.

```text
retention-debt@1
row | what it carries
root · mode | the tree read and the configured posture (`keep-all` still reports debt)
units · pending · out-of-scope | the counts
unit | one row per unit folder: its state and the files a settle would trim
finding | `<code> | <unit> | <detail>` — the closed code set below
verdict | `PASS` (no debt) or `DEBT` (at least one finding)
```

| Code | What it means | Route |
|---|---|---|
| `pending-trim` | a proved-merged unit with a full carrier and a stamp still carries trimmable files | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") doc archive --unit <id>` (dry-run first), when the project's `docRetention.mode` allows |
| `unstamped-doc` | the unit carries no `doc-provenance@1` stamp (or an older generation) and is out of scope forever | provenance re-stamp, then the trim; the procedure is `docs/workflow/RETENTION.md` |
| `unclassified-file` | the unit folder carries a file the published matrix classifies neither trimmable nor kept | declare it in `UNIT_DOC_TRIM_FILES` / `UNIT_DOC_KEEP_FILES` — a matrix edit, never a guess |

Pass only if the receipt reports `verdict | PASS`. A finding is a report, not a
refusal: the producer exits 0 with findings, and applying the trim stays an
operator action (the audit never writes). Evolution regression applies — a
producer that stops naming a class it used to name is the finding.

## Decision-promotion sweep (pass-only-if)

Decisions die with the unit that took them. A convention, a boundary, a ceremony
or a tooling rule recorded only in a unit's `decisions.md` stops being an active
reference the day that unit closes, and the next session re-derives it or
contradicts it. The rule (owner: `docs/architecture/ARCHITECTURE.md` § Promoting a
decision, recorded at capture time by `decision-scope@1` in
`skills/unit-lane/references/DESIGN.md`) is that a decision whose scope is
`cross-unit` lands in exactly ONE permanent owner doc, with the unit ledger
linking it.

This sweep consumes ONE deterministic receipt — `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") decision-promotion
<repo>` — quoted like every other producer and never re-derived by inspection.

### The receipt grammar (`decision-promotion@1`)

```text
decision-promotion@1
kind | shape | what it orders
receipt | decision-promotion@1 … verdict | one fixed block: the root and `since` lines, the ledger totals, one row per decision read, one skipped ledger, one finding per defect, the verdict
ledgers | ledger totals | `read <n> · no-block <n> · unreadable <n> · decisions <n> · scoped <n> · cross-unit <n> · promoted <n>`; `no-block` is a records-only ledger (no `open-questions@1` marker) and `unreadable` is one the dispatcher's own parser refuses — both are named, never guessed at
row | row — <unit> · <id> · <scope> · <owner-doc> · <status> | one per decision row read; `status` is `promoted \| unit-only \| legacy`, and `legacy` is a decision captured before the rule landed
skipped | skipped — <unit> · <reason> | one per ledger the parser could not read, with the parser's own reason — the sweep never drops a ledger silently
finding | unpromoted-decision · scope-unrecorded · owner-doc-missing | the three closed codes: a cross-unit decision citing no owner doc, a decision captured on or after `since` with no scope cell, and a promotion citing a doc that is neither an owner doc nor present in the tree
verdict | clean \| findings <n> | `clean` only when the sweep found nothing
```

**Pass only if:**

- ✓ every `finding —` line became exactly one finding, citing that receipt line
  as its evidence
- ✓ every `skipped —` line became exactly one finding: a ledger the dispatcher
  cannot read is a ledger whose decisions nothing can check, and the repair is
  the ledger's own shape (the `open-questions@1` block where the parser reads
  it), never a rewording of the sweep
- ✓ a `row —` line is evidence, not a finding: a `legacy` row is a decision
  captured before the rule landed and is reported honestly, never back-filled by
  this audit
- ✓ a `cross-unit` row's finding names the owner doc the decision should have
  reached, so the promotion is executable without re-deriving the scope
- ✓ the run over the seeded twin trees — this repository's own harness writes
  `seeded/` and `clean/`, and the join yields exactly one finding per class on the
  first and zero on the second
- ✓ the dimension is reported `n/a — no unit ledger` when no ledger carries a
  decision, instead of a clean sweep of nothing
- ✓ every promotion the audit proposes is emission only: the audit names the doc
  and the row, and the owner lands the prose (`S9`'s no-auto-promotion rule)

**Routes** — every finding's `route:` cell is the `finding-route@1` hand-off
owned by `SKILL.md`, and the destination is one of two: a promotable decision
routes to `/unit-lane` (a docs change inside a unit, with its own gate), and a
ledger the parser cannot read routes to the same lane as a ledger repair — never
a bespoke route, never an automatic edit of `AGENTS.md`.

This sweep adds a dimension, so the evolution-regression rule governs it:
`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") dimension-regression` re-verifies that the dimensions already
present still pass.


## Test-surplus sweep (pass-only-if)

The Tests dimension asked one direction only — which tests are missing — so an
audit could complete without ever asking the other one: **which tests should not
exist**. A suite grows by accretion and nothing in the workflow asked for a test's
justification. The measured reason is not cosmetic: line coverage stops tracking
effectiveness once suite size is controlled (Inozemtseva & Holmes, ICSE 2014), a
test's value unit is the obligation it asserts rather than the lines it touches
(Zhang & Mesbah, ESEC/FSE 2015), and coverage-safe minimization still severely
compromises fault detection (Rothermel et al., 1998/2004). "It passes" and "it
covers lines" both fail to justify a test's existence. The citations are the
test-surplus sweep's own; this reference restates none of their measurements.

A check with no evidence is not a finding. Three checks, three evidence standards:

```text
test-surplus@1
kind | shape | what it orders
check | dead-surface | a test (or suite) whose tagged or claimed protecting surface no longer exists: the evidence is the live-tree search that proves the surface gone, and the rule that decides a claimed consumer is the dead-code rule owned by § Residue sweeps — a prose citation is not evidence of a consumer — composed here by reference, never restated. The suite's own declaration of the surface it protects is its `test-obligation-tag@1` tag (owner: `skills/unit-lane/references/TESTS.md`), which the obligation-tag gate refuses when stale, so this check reads the declarations instead of re-deriving them
check | obligation-duplicate | two or more tests asserting the same behavioural obligation on the same surface: the evidence is the asserted behaviour read from the tests, never line coverage, because identical lines can carry different obligations and different lines can carry the same one
check | cost-over-value | a test whose execution and maintenance cost exceeds the behavioural risk it covers: the evidence is the risk the test covers plus the cost measured (wall-clock, fixture weight, maintenance churn), so intensity follows complexity and risk, never surface visibility
receipt | verified: no surplus tests | the Tests health line's content when the sweep found nothing; a sweep that found something carries its findings instead, so the row is a verification and never a reward for deletion
class | fix-now (delete) | the only class a surplus finding takes, and only with its check's evidence standard — the residue sweep's notation, not a second class vocabulary
route | finding-route@1 | the audit's published hand-off grammar; the executor is /fold-findings, the audit never deletes and never edits code
boundary | delete is not weaken | deleting a test with the evidence above is legal and is a separate, evidence-gated action; weakening a test so it passes never enters this sweep (owner: AGENTS.md § Working rules)
```

**Selective mutation kill-rate is a confirmation, never a sweep.** When an
obligation-level duplicate cluster is contested, a kill-rate measurement over that
cluster decides it. An exhaustive mutation sweep is never run for this check — its
cost is measured elsewhere and the receipt it produces is not this dimension's
authority.

**Pass only if:**

- ✓ every surplus finding cites its check and that check's evidence — a dead
  surface proven gone, an obligation shown to repeat, or a cost and a risk stated
- ✓ an obligation-level duplicate is decided on asserted behaviour alone; line
  coverage is never the argument, in either direction
- ✓ a `fix-now (delete)` row exists only where the evidence standard was met, and
  its executor is named, so the audit's own emission boundary holds
- ✓ the Tests health line carries its receipt — `verified: no surplus tests` on a
  clean sweep, the finding ids otherwise — because an audit that skipped the sweep
  cannot write the row
- ✓ the boundary is stated where the check is defined, so a deletion is never read
  as an exception to the red-first rule; a weakening proposal is not a finding of
  this sweep at all

This sweep changes a dimension, so the evolution-regression rule governs it:
`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") dimension-regression` re-verifies that the dimensions already
present still pass (see § Evolution regression (anti-erosion)).

**Fuga-detector posture — propose the revision at audit time.** The sweep asks
which tests should not exist; the same audit pass also detects a **rule-violation
pattern** the project's own test-diet law names, and on that detection it
**proposes the revision at audit time** — directly in the report, rather than
waiting for a post-hoc review or a later `/unit-lane` pass to find it. The four
patterns it detects, and only these:

- **ungrounded exemption** — a coverage exemption whose citation no longer
  resolves against the tree (a swept-away exemption): the same fail-closed
  standard the exemption carrier publishes, refused `exemption-ungrounded` at
  receipt time;
- **ratio creep** — the added-lines ratio ladder climbing past its declared
  ceiling on the surfaces the project's test-budget receipt measures;
- **coverage drop** — a surface whose measured line coverage falls below the
  declared floor (or drops from the value the project's baseline records);
- **trivial-constructor class** — a test that asserts no behavioural obligation
  (it exercises a constructor or accessor only to move a number), which the
  obligation tags cannot call protecting anything.

The posture's revision is a **proposal** with the audit's own `finding-route@1`
hand-off (the same route every other finding takes), never an edit: the audit
is emission only, never repairs, never deletes and never edits code or exemption
carriers. It carries the **same evidence standards** as the checks above — a
pattern named without its measured evidence (the unresolved citation, the ratio
receipt, the coverage row, the asserted behaviour) is not a finding — and the
`test-surplus@1` block above is the frozen text this posture extends, unchanged.
