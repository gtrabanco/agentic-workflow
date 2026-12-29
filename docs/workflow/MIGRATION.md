# Migration notes

## 2026-12-27 — every companion preset profile name carries its provider namespace (issue #1124, **breaking for the bare spellings**)

**What changed.** The companion preset packages namespace every profile name by
provider — `nan:max`, `nan:quality`, `nan:balanced`, `nan:economy`,
`nan:no-credits-continue-working` in `@gtrabanco/pi-nan-agentic-workflow`, and
`qdiv0:balanced`, `qdiv0:unlimited` in the new `@gtrabanco/pi-qdiv0-agentic-workflow`
— so both companions can install together without a name collision. The bare
nan profile names (`max`, `quality`, `balanced`, `economy`,
`no-credits-continue-working`) are **deleted** in this change (IR6, no
compatibility shims), and `@gtrabanco/pi-nan-agentic-workflow`'s `PROFILES` /
`PROFILE_LADDERS` keys, README and docs-parity surface carry only the new
spelling.

**What you have to do.** In your agentic-workflow config:

- **A `presetProfile` selection**: rewrite every bare nan profile name to its
  namespaced id — `{ "presetProfile": "balanced" }` becomes
  `{ "presetProfile": "nan:balanced" }`, and an ordered list
  `["quality", "economy"]` becomes `["nan:quality", "nan:economy"]`. The
  namespaced entry may be given as-is (the seam strips the prefix so the chain
  entry stays the one-dot `nan.balanced`, never `nan.nan:balanced`).
- **A user shadow profile under `profiles`** that keyed a relay override by an
  old chain name (`"nan.balanced"`) now silently stops matching: the merge layer
  reads keys verbatim, so rename the key to the new namespaced spelling
  (`"nan:balanced"`) to keep shadowing the preset's profile. The four EU-only
  override blocks in the companion README show the new keys.

**What degradation you will see.** A config still spelling a bare nan profile
name resolves the preset's default profile instead of the posture you meant —
the seam's documented unknown-selection fallback — rather than failing. In the
chain view a namespaced selection prints the one-dot spelling (`nan.balanced`,
`qdiv0.balanced`) for the chain entry while the profile selector shows the
`nan:` / `qdiv0:` namespaced ids.

**What is new, not breaking.** The QDivZero companion
`@gtrabanco/pi-qdiv0-agentic-workflow` joins the train as a sixth source
package: install it beside `@gtrabanco/pi-agentic-workflow` and select its
postures with `{ "presetProfile": "qdiv0:balanced" }` (the default) or the
zero-credit chain `{ "presetProfile": "qdiv0:unlimited" }`. It donates the
Clef 2 decision provider through #444's `registerDecisionProfile` seam with its
consumer switches defaulting to `shadow` — nothing activates without your
`QDIV0_API_KEY`.

**How to verify.** `bun test packages/pi-core/test/provider-presets.test.ts
packages/pi-core/test/config-schema-preset-profile.test.ts` and
`bun run --cwd packages/pi-nan-agentic-workflow test` pass, and the census

```sh
rg -n '"balanced"|"economy"|"quality"|"max"|"no-credits-continue-working"' \
  packages/pi-nan-agentic-workflow/src packages/pi-nan-agentic-workflow/test \
  packages/pi-nan-agentic-workflow/README.md
```

reports no bare profile-name match.

## 2026-12-18 — `ceremony-profile@1` gains the `compressed-lane` slot (slice 2, #827 S6)

**What changed.** The `ceremony-profile@1` block's closed piece vocabulary gains
one scalar piece, `compressed-lane` (`paid · discarded`), in
`packages/agentic-workflow-schema/src/ceremony-profile.ts`. It is the slot the
`size_tier:small` compressed-lane pieces map to (the `compressed-lane@1` grammar
in the unit-doc template): `compressed-lane: paid` opts a charter into the
compressed one-doc modulation, `compressed-lane: discarded` or an undeclared slot
keeps the full `standard` ceremony.

**What you have to do.** Nothing for an existing install: a guide with no
`compressed-lane` line reads exactly as before (no silent behaviour change), and
a block that never named the slot still parses. A project that wants the
compressed lane adds one line to its `## Project charter` block:

```text
ceremony-profile@1
compressed-lane: paid
```

**What degradation you will see.** A project on an older pin keeps the old
vocabulary: `compressed-lane` in the block is refused there as `unknown-piece`
(the parser reads closed vocabularies optimistically for nothing), so an upgraded
guide needs the upgraded pin. A partial profile that never declares the slot
narrows nothing.

**How to verify.** `bun test
packages/agentic-workflow-schema/test/compressed-lane-profile.test.ts` and
`bun test packages/agentic-workflow-schema/test/ceremony-profile.test.ts`.

## 2026-12-05 — the obligations ledger is enforced when the piece is due (issue #842)

**What changed.** The obligations rule was coded and audit-only: `unit-lineage`
refused an absent, empty or open ledger, and nothing ran it until `audit-pr`. From
this release the same verdict runs at three moments, through one reader
(`packages/agentic-workflow/src/unit-lineage/index.mjs`, now with a `--stage`
flag):

- **plan close** — `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") unit-doc <slug> validate` fails a plan-done document
  (a pasted `## Triaged steps` block plus at least one `## Tasks` phase bullet)
  that resolves no ledger home, printing the reason and the repair route. It also
  resolves `docs/fix/<slug>` beside `docs/features/<slug>`, and it exits non-zero
  on any violation instead of printing `ok: false` and exiting 0.
- **push** — `local-gate` gains an offline `unit-lineage` step that verifies the
  branch's unit at the `plan` stage.
- **the write** — the pi package's `planLedger` guard (`guard.planLedger.mode`)
  refuses a unit-doc write that leaves plan outputs with no ledger home.

**What you have to do.** A unit doc that carries plan outputs must resolve a
ledger: the embedded `### Obligations` section or `planning-obligations.md`, never
both, with at least one row. "No obligations" is the explicit row
`n/a: <reason>`, never an absent section. Rows keep the nine columns
`skills/pre-execution-review/references/LEDGERS.md` §2 publishes.

**One behaviour tightened, deliberately.** A row whose cell count differs from
the table's own header is now refused by name, in both directions — that was the
relay reader's fail-closed rule and it survives the unification instead of being
deleted with its parser. The measured cost is disclosed: seven unit ledgers in
this repository already carry such a row (a doubled pipe, an unescaped pipe inside
a value, or a dropped column claiming closure), so re-running `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") unit-lineage`
on those units now answers `BLOCKED` with the cell count. Repairing them is each
unit's own work; the rule is not relaxed for them.

**What degradation you will see.** A project on an older pin keeps the old
behaviour: `unit-doc validate` always exits 0, `local-gate` has no lineage step,
and the relay's `obligations` mode reads only `planning-obligations.md`. Nothing
breaks; the late finding the release removes simply remains late.

**How to verify.** `bun test tests/obligations-invocation.test.mjs` (the
producer-time op), `bun test tests/lane-era-lineage.test.mjs` (the two stages,
the row shape and the branch resolver), `bun test
packages/agentic-workflow/test/relay-packet.test.mjs` (one reader, both homes),
`bun run test` in `packages/pi-agentic-workflow` (the write guard), and `runner
prose-gate-inventory` (the inventory row that keeps the gate findable).

## 2026-11-20 — a shipped skill cites the runner, never a script path (issue #553)

**What changed.** The scaffold ships no `scripts/` tree — it never did, and the
owner rejected adding one ("template no tiene carpeta scripts porque no lo
necesita, para eso es el universal cli"). The skills, however, kept telling a
target agent to run `bun scripts/<name>.mjs`. Every one of those scripts is now
a subcommand of `@gtrabanco/agentic-workflow`, and every shipped skill that
cited one names the command instead, in the symbolic form
`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") <subcommand> [args...]` (the launcher, the pin and the closed candidate
set are `skills/runner-contract/references/RUNNER.md`'s). The procedure is
[`CLI.md`](CLI.md).

**What you have to do.** Nothing for a project that installed the release: the
pin moves with the skills, so `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") <subcommand>` resolves to the same train
that carries the command. A project that copied a skill's command into its own
scripts must call the CLI form now — the script names below are gone from the
shipped prose, and in this repository each `scripts/<name>.mjs` survives only as
a zero-logic shim for the repository's own gate and suites.

**What degradation you will see.** A project that pinned an older release keeps
that release's skills, which name scripts its tree does not have; the fix is the
pin, never a `scripts/` folder.

**How to verify.** `bun test tests/cli-coverage.test.ts` — it refuses a
shipped citation that names a script path, a launcher or a restated version, and
it is the gate that keeps this table honest.

| Retired citation | Command now |
|---|---|
| `bun scripts/relevant-files.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relevant-files` |

## 2026-11-17 — the template hooks are shims over the universal CLI (issue #554)

**What changed.** Every hook the scaffold ships under
`.agentic-workflow/hooks/` used to carry its own decision in shell. Each is now a
**shim**: it resolves `AGENTIC_WORKFLOW_BIN`, else `command -v agentic-workflow`,
execs the CLI's subcommand, and forwards the exit code. The rules moved into
`@gtrabanco/agentic-workflow` (`src/temp.mjs`, `src/forge.ts`,
`src/guard/command.mjs`, `src/guard/payload.mjs`, `src/guard/git-identity.mjs`,
`src/turn-contract.mjs`, `src/fullauto-merge.mjs`), and the two sourced libraries
(`lib/forge.sh`, `lib/temp.sh`) are gone.

**What you have to do.** A project that installed the previous hooks keeps them
working only after the CLI is reachable on the host that runs them — a global
install, `npx`/`bunx`, or `AGENTIC_WORKFLOW_BIN` in the hook's environment. Copy
the new hook files (`init-workspace` offers exactly that on its next visit; it
never overwrites a customized hook without consent). `jq` is no longer required
by the command guard, the payload adapters or the merge wrapper: the payload rule
and every forge document are parsed in JavaScript.

**What degradation you will see.** The guards, the turn contract and the merge
wrapper **refuse** and name the missing CLI (a safety decision with no engine is
not a pass); `index-sync.sh` keeps its documented silent no-op, because a
best-effort index refresh must never fail a git operation. The hooks README's
`## Degradation` table is the authoritative list.

**How to verify.** `bash .agentic-workflow/hooks/tests/test-hook-shims.sh` pins
the shim shape and each capability's answer without the CLI; the per-capability
suites (`test-command-guard.sh`, `test-turn-contract.sh`,
`test-git-identity-check.sh`, `test-fullauto-merge.sh`) still run the same cases,
now through the CLI.
| `bun scripts/roadmap-settle.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") roadmap-settle` |
| `bun scripts/docs-generate.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") docs-generate` |
| `bun scripts/docs-generated-merge.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") docs-generated-merge` |
| `bun scripts/shared-doc-merge.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") shared-merge` |
| `bun scripts/test-impact.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") test-impact` |
| `bun scripts/session-close.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") session-close` |
| `bun scripts/findings-corpus.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") findings-corpus` |
| `bun scripts/correction-budget.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") correction-budget` |
| `bun scripts/differential-baseline.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") differential-baseline` |
| `bun scripts/review-state.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") review-state` |
| `bun scripts/scope-manifest.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") scope-manifest` |
| `bun scripts/review-receipt.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") review-receipt` |
| `bun scripts/gate-receipt.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") gate-receipt` |
| `bun scripts/adversarial-verdict.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") adversarial-verdict` |
| `bun scripts/audit-pr-gate.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") audit-pr-gate` |
| `bun scripts/unit-lineage.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") unit-lineage` |
| `bun scripts/dependency-advisory-pass.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") dependency-advisory-pass` |
| `bun scripts/skill-context.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") skill-context` |
| `bun scripts/promise-coherence.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") promise-coherence` |
| `bun scripts/batch-scheduler.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") batch-scheduler` |
| `bun scripts/restatement-sweep.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") restatement-sweep` |
| `bun scripts/residual-classify.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") residual-classify` |
| `bun scripts/repository-state.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") repository-state` |
| `bun scripts/coverage-gap.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") coverage-gap` |
| `bun scripts/journal-corpus.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") journal-corpus` |
| `bun scripts/dimension-regression.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") dimension-regression` |
| `bun scripts/decision-promotion.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") decision-promotion` |
| `bun scripts/test-obligation-tags.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") test-obligation-tags` |
| `bun scripts/retention-debt.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") retention-debt` |
| `bun scripts/prose-gate-inventory.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") prose-gate-inventory` |
| `bun scripts/test-route.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") test-route` |
| `bun scripts/setup-env.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") setup-env` |
| `bun scripts/relay-packet.mjs` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relay` |

## 2026-11-09 — a unit doc declares its provenance, so a major bump is dispatched per document (issue #462)

**What changed.** A machine-read unit doc can carry a `doc-provenance@1` block —
one fenced block in the preamble, written at creation and at a re-cut, never per
edit. It declares three axes that are never merged (owner:
`packages/agentic-workflow-schema/README.md`, block `doc-provenance@1`):

- `format` — the **carrier layout** generation (`unit-doc@1` is the legacy
  14-section carrier, `unit-doc@2` the re-cut `spec-by-reference` one,
  `unit-doc@3` the settled one added by #651);
- `grammars` — the **content** vocabularies the document speaks;
- `written_by` / `schema` — the **forensic** pair: which tool and schema version
  wrote it, so a breakage is reproduced and bisected across the train instead of
  guessed.

**Reader rule keyed on the stamp.** A train major (vN → vN+1) no longer needs a
repo-wide sweep of unit docs: the reader dispatches per document, mechanically,
and the choice is recorded here once per major:

| The stamp's `format` | What the reader does |
| --- | --- |
| newer than the reader's own generation | typed refusal (`format-newer-than-reader`) — never a silent misparse |
| a generation inside the declared compatibility window | degrade (`format-older-compatible`) and read it with the generation's parser |
| at or below the reader's declared window floor | typed refusal (`format-too-old`) carrying the note `written under <format> — see MIGRATION.md` |
| an unknown carrier family | typed refusal (`format-unknown-to-reader`) |
| absent | degrade (`absent-stamp`): the generation is derived from the carrier the document carries — **never an error** |

A generation the schema package does not publish is red at `verify`
(`provenance-unpublished` / `provenance-newer-than-reader`), and the declared
`format`/`grammars` must agree with the carrier the document actually carries
(`provenance-format-mismatch`, `provenance-grammar-mismatch`).

**What you have to do:**

- **A unit doc opened before this release** keeps its bytes. It carries no
  stamp, which is a declared degradation — the reader derives the generation
  from its sections. **Closed units are never backstamped**: a stamp added to
  frozen evidence would falsify the record it describes.
- **A re-cut of the carrier** (a section-set change) adds a `format` generation
  and its row above, and re-stamps the in-flight units with
  `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") unit-doc <slug> provenance`. One generation per layout: two
  layouts sharing a generation is exactly the silent misparse this contract
  removes.
- **Consuming the stamp from another language?** Read the four fields as the
  grammar block describes them; the JSON projection is
  `doc-provenance.schema.json`, and the runner crate re-exports the same
  sets (a parity test pins the two).

## 2026-11-04 — the findings carrier gains a severity ladder and an impact column (issue #361)

**What changed.** The `findings-table@1` carrier — the `## Findings` table a
migrated unit doc carries — moved from six columns to seven:

```text
| id | S# / file:line | axis | severity | class | route |
| id | S# / file:line | axis | severity | impact | class | route |
```

`severity` now holds the published ladder (`BLOCKER | CRITICAL | WARNING |
SUGGESTION`) instead of the retired `high | med | low` ledger scale, and the new
`impact` cell (`blocking | docs-only | report-only`) says whether the finding
affects behaviour, only documents, or nothing that blocks. Both sets are
published in `packages/agentic-workflow-schema/src/vocabularies.ts`
(`FINDINGS_TABLE_SEVERITIES`, `FINDINGS_TABLE_IMPACTS`), their meanings and the
baseline-advisory rule are owned by `skills/review-implementation/references/CLASSIFY.md`
§Severity ladder, and every `review-*` output contract publishes the two cells.

**What you have to do:**

- **A unit doc opened before this release** keeps a six-column table. Add the
  `impact` cell to its header and to each row, and convert each row's severity
  through `CLASSIFY.md`'s canonical table (`high` → `CRITICAL`, `med` →
  `WARNING`, `low` → `SUGGESTION`); `BLOCKER` is assigned by evidence, never by
  conversion. `scripts/vocabulary-probe.ts` refuses a row that keeps the
  retired scale or omits the cell, naming `file:line`.
- **A closed unit's ledger is history.** `docs/features/<NN>-<slug>/review-findings.md`
  and the closed unit docs stay byte-identical; the sensor still reads their
  `high | med | low` cells through the published read aliases, so nothing has to
  be rewritten retroactively.
- **Writing a findings row from a script?** `ceremony findings append` requires
  `--severity` from the ladder and `--impact` from the impact set, and refuses a
  `BLOCKER` whose impact is `report-only` — a blocker that blocks nothing is the
  one contradiction the static gate can see.
- **Consuming the envelope?** Nothing changed there: `findings.fix_now[].severity`
  stays `high | med | low`, and the sensor projects the ladder onto it
  (`BLOCKER`/`CRITICAL` → `high`, `WARNING` → `med`, `SUGGESTION` → `low`).

## 2026-10-30 — one location index: `docs/ROADMAP.md` (issue #319)

**What changed.** The workflow's location indexes are one document.
`docs/features/ROADMAP.md` moves to **`docs/ROADMAP.md`**, which now carries:

- `## Features` — the feature table, columns unchanged;
- `## Fixes` — the active-fixes index that used to live in `docs/fix/README.md`,
  with its status legend and its "a row is removed only after the PR merges"
  life cycle, verbatim;
- the five-state status machine and the conventions both tables follow.

`docs/fix/README.md` is now a one-line pointer stub; the
`docs/fix/<issue-number>-<topic>/` SPEC folders did not move. Historical unit
docs are record, not code: no closed unit folder was rewritten.

**Read alias, one write path.** The path is published, not hardcoded:
`@gtrabanco/agentic-workflow-schema` owns `ROADMAP_DOCUMENT` /
`FIX_INDEX_DOCUMENT` and the two table headings (`src/paths.ts`), and
`@gtrabanco/agentic-workflow` re-exports them from `src/index-document.mjs` —
one value, one owner (issue #643). **The migration window is closed** (decision
D4, 2026-10-30 — it supersedes D2's "one release train"): every reader resolves
`docs/ROADMAP.md` only, and a repository that still carries only the pre-move
path is refused with a `roadmap-moved` pointer at its new home — never a silent
empty parse, never an empty index. The refusal is a clean diagnostic on every
deterministic consumer (router, sensor, unit cycle, vocabulary probe, settle
validator, ceremony CLI, crate `roadmap check`, schema snapshot), pinned by
`tests/roadmap-moved.test.ts` and the schema package's own `machine-contract`
suite. `ROADMAP_LEGACY_READ` stays as the documented
rollback lever: setting it (or `AGENTIC_WORKFLOW_ROADMAP_LEGACY_READ=1` on an
installed package) to `true` re-opens the alias for an emergency,
it is not a normal operating mode.

**What you have to do:**

- **Target project bootstrapped from `template/`?** Move `docs/features/ROADMAP.md`
  to `docs/ROADMAP.md` and fold your fix index into a `## Fixes` table there
  **before** running the lane again; `init-workspace`'s upgrade mode offers
  exactly that move as an additive block (it never clobbers an edited roadmap).
  A half-migrated tree — canonical roadmap without a `## Fixes` table plus a
  standalone `docs/fix/README.md` — still reads its fix rows, so the fix table
  can be folded in a second pass.
- **Scripts or automation reading the old path?** Import the published constant
  instead of the path: the next move will not touch your code.


## 2026-09-22 — the fixed pipeline is retired, absorbed into the lane (feature 61 P8)

**What changed.** `design-feature`, `plan-feature` (+ `plan-feature-scaffold`,
`plan-feature-from-issue`), `plan-fix`, `review-spec`, `review-plan`,
`planning-preflight`, `replan-findings`, `implementation-discovery`, and
`evidence-grounding` cease to be standalone user-invocable commands. Their
functionality is absorbed into the lane's catalog steps (`design`, `plan`,
`review`) and triage-driven step selection. Every NEW unit produces one
`SPEC.md` — never separate SPEC/PLAN/TASKS/ACCEPTANCE files — in one of **two
accepted shapes** (issue #308): the 14-section shape (Objective, Why, User outcome,
Acceptance criteria, Impact, Non-goals, Future cost, Applicable tests, Known
pre-existing issues, Tasks, Evidence, Progress log, Next, References), and the
re-cut **spec-by-reference** shape, whose `## Specs` numbers the owner's
requirements `S#` verbatim (replacing Objective / Why / User outcome / Acceptance
criteria), whose `## Tasks` links each phase to its `S#`, and whose `## Findings` +
append-only `## Log` replace Evidence + Progress log. `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") unit-route`
resolves which shape a document carries; both route, lint and execute. Closed units
keep the shape they were written in and are never rewritten.

The lane: `skills/unit-lane` (conductor) + `skills/execute-phase` (executor) +
the review pack (`review-change`, `review-implementation`).

**Schema changes.** `@gtrabanco/agentic-workflow-schema` 4.4.0 replaces
`SPEC_PRODUCT_REQUIRED_HEADINGS` (two-half SPEC headings) with
`UNIT_DOC_REQUIRED_SECTIONS` (the required section list: 13 headings in 4.4.0,
**14 since 4.7.0**, where `## Impact` stopped being a tolerated extra). The
`pre-execution-verdict`
vocabulary (`PRE_EXECUTION_VERDICTS`, `VERDICTS_BY_STAGE`) stays exported —
still used by the lane's review step for the sensor's blockers. The transition
table drops `review-spec` and `review-plan` rows.

**What you have to do:**

- **Existing skills installed?** They still work. The skills CLI doesn't prune
  automatically — run `npx skills remove --yes design-feature plan-feature
  plan-feature-from-issue plan-feature-scaffold plan-fix review-spec review-plan
  planning-preflight replan-findings implementation-discovery evidence-grounding`
  to clean up old skill folders.
- **Docs to update?** Run `init-workspace` in upgrade mode — it will propose
  the updated AGENTS.md conventions (unit document, catalog, guards, evidence)
  and the new workflow docs.
- **New units?** Use the single-file format under `docs/features/<NN>-<slug>/` or
  `docs/fix/<N>-<topic>/` — `SPEC.md` in the shape the installed template ships (the
  re-cut `## Specs` / `## Findings` / `## Log` set, or the 14-section set; both are
  accepted by the machine).
- **Old skills referenced in docs?** Replace:
  - `/design-feature` → lane catalog step (no direct command; triage decides)
  - `/plan-feature` → lane catalog step (no direct command; triage decides)
  - `/plan-fix` → lane fix mode
  - `/review-spec` → lane review step
  - `/review-plan` → lane review step
  - `plan-feature --next` → unit-lane decides next unit
  - `unit-route.mjs route: replan` → now prints `unit-lane --triage <unit>`

**Nothing breaks existing units.** Legacy multi-file units (separate
PLAN/TASKS/ACCEPTANCE) remain valid. The lane's triage step adapts to the
format it finds. Only NEW units use the single-file format.

---

## 2026-09-21 — the `#claude` branch and per-skill model routing are retired

**What changed.** The `#claude` branch is gone, and with it the per-skill
`model:`/`effort:` distribution it carried. `docs/workflow/model-routing.yml`
(the tier source of truth) and `.github/scripts/inject_claude_frontmatter.py`
(the injector) were deleted; `sync-derived-branches.yml` no longer builds
the branch and now only mirrors `#inheritance`. The generated guide
`docs/site/guides/workflow/model-routing.md` was removed with its source, and
the root pre-execution suite dropped its routing assertions. Skill descriptions
and Portability sections no longer point at a pinned-tier install.

**Why.** Since v3 the default branch has been model-agnostic — every skill
inherits the host session's model and effort — so the derived branch had become
a second, drifting distribution maintained for a use case the default already
covers. The README's tier table and the NaN/open-weight guidance remain as
advice, not as an injected configuration.

**What you have to do:**

- **Pinned `#claude`?** Switch to the default install
  (`npx skills add gtrabanco/agentic-workflow`) or to the `#inheritance` alias.
  Per-skill tiers are gone by design: pick the model for each turn yourself,
  following the [capability classes](../../README.md#capability-classes) in the
  README (strongest model for planning/review/audit, cheaper for execution).
- **Pinned `#inheritance`?** Nothing to do — it keeps working as an exact
  mirror of the default branch.
- **Maintaining a fork with its own injected-tier branch?** The CI pattern was
  removed with the job; if you still want one, keep the injector in your fork.
  This repository no longer has a tier source of truth to inject from.

**Nothing about skill behavior changed.** The skills resolve their own model
per the host session, exactly as they already did on the default branch.

## 2026-09-21 — the agent guide is `AGENTS.md`, and `CLAUDE.md` is retired (`init-workspace` 3.0.0, **breaking for the scaffold's file name**)

**What changed.** The scaffold wrote the guide as `CLAUDE.md` and shipped an
`AGENTS.md` stub beside it. The guide is now written only as `AGENTS.md` — one
file, one name — and this repository's own guide moved with it.

**Why.** Two names for one document is a duplicated source of truth. The copy
nobody reads is the copy that gets edited, and edits made there are silently
overwritten by the next scaffold refresh.

**What you have to do.** Nothing, unless you want the single name:

- **Bootstrap** now fills `AGENTS.md` and produces no `CLAUDE.md`.
- **Upgrade mode** (`/init-workspace`) gains a step that reconciles and retires
the old file: any block, rule, or value that exists only in `CLAUDE.md` is
folded into `AGENTS.md` **first**, and `CLAUDE.md` is deleted **only if you say
yes**. It is never deleted as a side effect of an upgrade.
- **Keep it if your client needs it.** A Claude Code release that predates
`AGENTS.md` support reads only `CLAUDE.md`. If yours is one of them, decline the
removal: the file is left byte-identical and reported as a residual — a kept
legacy guide is a decision, not drift. Point the agent at `AGENTS.md` yourself
once your client reads it.
- **Existing scaffold markers.** Step 0 accepts either file name when deciding
whether a repository is an agentic-workflow install, so an install from an older
release still enrols in upgrade mode instead of being treated as foreign.

**Tooling on this change.** The root suite resolves the guide by name, as do the
golden-fixture and pre-execution suites — their temporary projects declare it as
the `project-guide` context row — so `packages/agentic-workflow/src/runner/sensors/pre-execution-contract.mjs` and the
four fixture-building suites moved with it in the same change.

## 2026-09-11 — the workflow-status envelope has a deterministic script producer (`workflow-status` 3.3.0, additive)

**Additive minor bump, no migration required.** `workflow-status` 3.2.1 → 3.3.0
ships `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") workflow-status`, the deterministic producer of the Envelope
v2 the skill used to assemble from prose. The script executes the published
`SENSOR_CORE` sequence (steps 1–9 incl. 6a), self-validates with the schema
package's `validateEnvelope` (diagnostic only — a mismatch is printed to stderr as
`envelope self-check failed: …` and is never a gate), and prints one JSON document
on stdout while diagnostics go to stderr; environmental failures degrade to
`unavailable-<source>-<cause>` in `detail.degradations` with exit 0. An invalid
invocation is the *deliberate* fatal exit (status 1, usage diagnostic on stderr);
an unexpected runtime failure also exits 1, naming itself as
`workflow-status failed: …` on stderr, so `detail` alone is not the whole
diagnostic surface.

The skill slims to "run the script, read the JSON, interpret `next.recommended`".
The **external argv and the envelope contract are unchanged** — same flags
(`--json-only`, `--last-envelope <json|path>`), same Envelope v2 shape, same
state mapping — so existing drivers and skills keep working. One operational
note: the sensor ships in the crate the runner contract names (`runner
workflow-status`), not in the bundled skill (the `scripts/` distribution gap,
known-issues `B-01` → feature 44 / #198).

## 2026-09-07 — the review→fold loop is decision-driven and delta-scoped (additive)

**Additive minor bumps, no migration required.** `fold-findings` 1.4.0,
`review-change` 3.4.0, and `pre-execution-review` 2.2.0 add the
**REPAIR-RECEIPT** and **delta-mode** contract (issue #170, feature 30): a fold
turn now emits a fixed receipt whose branch a consumer can act on
(`RE-REVIEW-REQUIRED (delta)` / `RE-REVIEW-OPTIONAL` / `RE-REVIEW-SKIPPED` /
`REPLAN-ROUTE`), the post-fold re-review defaults to delta scope (re-verify
folded rows at cited locations, review the fold diff only, gate green + exact
`ACCEPTANCE.md` blob, genuinely-new-only dedupe), and the `recheck` cell's
reproducer is materialized, never re-derived. No existing contract is broken
and no persisted state changes — the previous single-owner and two-cycle-cap
rules survive verbatim. Existing receipts and loops are unaffected.

## 2026-09-05 — receipts no longer bind the shared roadmap (`pre-execution-review` 2.0.0)

**Changed snapshot contract; `pre-execution-review` 2.0.0, `review-spec` 1.6.0, pi package 0.5.0.**

The pre-execution snapshot builder no longer binds `docs/features/ROADMAP.md` as a
`roadmap-row` context. The roadmap is every unit's shared lifecycle ledger: rows for
other units land while a plan is in flight, and the status machine's own sanctioned
writes (`planned` → `in-progress` at P1, `done` at PR open) used to invalidate every
in-flight spec/plan receipt repo-wide and force a re-review that answered nothing.

What still invalidates a receipt (unchanged): any bound unit artifact byte
(`SPEC.md`, `ACCEPTANCE.md`, `TASKS.md`, …), the governing authorities
(`AGENTS.md`, `docs/workflow/REPOSITORY_STATE.md`,
`docs/architecture/ARCHITECTURAL_INVARIANTS.md`), the parent lineage, the policy
version, and a rotated `artifactRevisionId`. The roadmap row's safety-relevant
content stays guarded live by the own-status gate (read every invocation) and the
dependency gate (its Dependency receipt v1 fingerprints the SPEC `Depends on:` line
plus the closure roadmap rows).

**One-time effect of upgrading:** every receipt recorded before this change
re-verifies stale once (the snapshot shape no longer carries the roadmap-row
context), so re-run the stage's review — `/review-spec` then `/review-plan` — on
each in-flight unit. Units recorded fresh after the upgrade are unaffected.

## 2026-09-04 — `loop-review-fold` is retired to a manual path

**`loop-review-fold` is removed** (fix #161, P3a). The simple review/fold router
no longer ships. The correction loop is now the manual path
`review-change → fold-findings → re-run review-change`, with the two-cycle cap
living in `skills/review-change/references/REVIEW_PROCESS.md` (`LOOP CAP
REACHED`). A programmatic outer driver may run the same review→fold sequence in
place of the retired router. Hand-offs that used `/loop-review-fold <unit>` are
now `/fold-findings`, then re-run `/review-change`; `/audit-pr` stays the merge
gate.

## 2026-09-03 — the review→fold loop is bounded (two cycles, materiality floor)

**Breaking contract; `review-change` 3.0.0, `loop-review-fold` 4.0.0.**

The infinite review/fold loop observed on the `envelope-orchestrator-only`
unit (feature 10, PR #28) and on `fix #157` is closed
structurally — four independent bounds, none of them a relaxation of a real
gate:

- **`low` findings no longer block or persist.** Only `high`/`med` fix-now rows
  reach the fold ledger and can produce `REVIEW-FAIL`. A `low` finding is a
  report-only note (the finders' "minor findings never block" rule, now intact
  through classification). If you scripted against "any fix-now row open =
  fail", read the severities now.
- **Workspace state is a precondition.** A dirty tree or a branch ahead of its
  remote stops the review as `REVIEW BLOCKED — workspace state` **before any
  pass runs** — it is no longer a persisted `workflow` finding, and
  `review-change` commits its own findings ledger append (pushed with an open
  PR) so a review never leaves the dirt it would next be judged against. On
  `REVIEW-PASS` with an open PR no ledger write happens: the SHA-bound receipt
  is the durable record.
- **Folded rows are re-verified, not re-reported.** A re-review reads the fold
  ledger first, states its cycle number, and re-checks every `folded: yes` row
  at its cited location; a re-report is legitimate only as `regression of <id>`
  or `DISPUTED`.
- **Two review→fold cycles per unit, hard cap.** `loop-review-fold` counts
  cycles unit-level (family-agnostic) from `REVIEW-RAN` marks and receipts. A
  third cycle never starts — the residue routes to `triage-issue
  --prioritize-now` or the user with the `CONVERGENCE-ANOMALY` diagnosis.

No flags changed. Skills that consumed `review-change`'s decision need no
change; only consumers that assumed every persisted row can block must now
filter on severity. Planning-review findings keep their resolution map (which
`review-spec`/`review-plan` 1.4.0 now print verbatim): `product` →
`design-feature`, `plan` → `plan-feature`/`plan-fix`, `source` → the executor's
fold — `fold-findings` never repairs a planning artifact.

## 2026-08-30 — every route now refuses to start work on an unreviewed plan

**Breaking routing; `workflow-status` 3.0.0, `execute-phase` 4.0.0,
`ship-roadmap` 5.0.0, `loop-review-fold` 3.0.0, `audit-pr` 5.0.0,
`review-change` 2.12.0, `review-implementation` 1.5.0, internal
`pre-execution-review` 1.1.0.**

The gate is no longer only at the authoring hop — it is at the *starting* hop:

- **Recommendations are evidence-staged.** `workflow-status` reads each unit's
  receipt block, recomputes its digest, and labels the stage
  `current | missing | stale | wrong-stage | substitute | self-approved |
  author-readiness | legacy`. A unit without a current PASS for the stage it is about
  to enter leaves `startable_now` and becomes a `gate` blocker naming the review it
  still needs (`detail.pre_execution[]` carries the rows). If you consumed
  `next.recommended` as "status → command", consume it as "status + receipt →
  command".
- **`execute-phase` fails closed.** Between the own-status gate and the acceptance
  manifest sits the pre-execution review gate: no edit on a missing, stale, or
  wrong-stage `PLAN-REVIEW-PASS` (fix units: their own receipt). `--force` does not
  reach this gate — it overrides ordering stops, not a reviewer's verdict. Drivers
  that passed `--force` to get past a planning stop must now run `/review-plan <NN>`.
- **The autopilot has two more stages:** DESIGN → REVIEW-SPEC → PLAN → REVIEW-PLAN →
  EXECUTE → PR → REVIEW → AUDIT, with both reviews in a clean context. `NEEDS-DESIGN`
  parks the unit for the human rather than guessing a product answer; merge policy is
  unchanged.
- **Findings carry an owning stage.** `review-change` reports `plan`- and
  `product`-owned findings with their owner, and `loop-review-fold` refuses to fold
  them: they return to the authoring skill plus a re-review. A second local cycle
  emits `CONVERGENCE-ANOMALY` before editing again.
- **`audit-pr` checks the lineage survived the build**: current plan receipt (+ parent
  spec receipt), all obligation rows `verified`/`n/a`, no open planning finding. A
  `deferred` row without a user-amended governing SPEC blocks. It remains the only
  emitter of `MERGE-READY`.
- **Legacy units adopt, they are not exempt.** `planned`/`in-progress` units from
  before feature 28 get the two ledgers built from their current artifacts and then a
  real `/review-plan`; nothing old is rewritten, no frozen acceptance is touched, and
  execution resumes only on the new PASS. `legacy` ("predates the gate") and `missing`
  ("never reviewed") are reported differently on purpose.
- **Nothing files an issue to close a planning gap** on any of these routes, and an
  obligation cannot be deferred to a follow-up issue unless the user amends the
  governing SPEC first.

## 2026-08-30 — designed is no longer the same as reviewed

**Breaking hand-offs and routing; `design-feature` 3.1.0, `plan-feature` 5.0.0,
`plan-feature-scaffold` 2.0.0, `plan-fix` 3.0.0, `plan-feature-from-issue` 2.0.0,
`review-spec` 1.1.0, and the new `review-plan` 1.0.0 with the internal
`evidence-grounding` 1.1.0 and `pre-execution-review` 1.0.0.** Product authoring and product verdicts now have
different owners. `design-feature` closes its Product half at a deterministic
`READY-FOR-REVIEW` preflight and hands off to `/review-spec <slug>`; it no
longer sends work straight to `plan-feature`. `plan-feature` adds a
Product-review gate after the redirect gate and fails closed with
`PRODUCT-REVIEW GATE … BLOCKED` when the receipt is `missing`, `stale`,
`wrong-stage`, a `substitute` (candidate or verification receipt), `self-approved`,
or present only as `author-readiness`. `plan-feature-from-issue` — name kept for
compatibility — now stops after the Product half instead of exporting an issue
straight into scaffolding.

**Migration.** Nothing on disk is invalidated: an existing `designed` SPEC simply
has no review yet, which is the honest state. Run `/review-spec <slug>` on any
unit you intend to plan; a SPEC written before this change will usually fail
`C2`/`C9` (claims without evidence rows, decisions without a named owner) and
come back as `SPEC-REVIEW-FAIL` for one batched repair in `design-feature`.
Evidence rows are the new expectation: one per material Product claim, with
`authority-kind`, source and location, the revision observed, and a freshness
verdict — an unsampled model capability is `ASSUMPTION-UNVERIFIED`, never a
repository citation. If you drive `plan-feature-from-issue` programmatically,
expect it to stop before the Engineering half; call `plan-feature <slug>` after
the review passes. Direct consumers that asserted the old terminal hand-off must
now assert `/review-spec`.

**Planning gains the same hop on the Engineering side.** Scaffolding and `plan-fix`
now freeze two ledgers with the plan — `planning-evidence.md` +
`planning-obligations.md` for M/L units, `### Planning evidence` + `### Obligations`
embedded in the SPEC for XS/S and fix units — and hand off to `/review-plan <NN>`
(fix: `/review-plan fix-<N>`) instead of `/execute-phase`. `review-plan` sweeps those
ledgers (L1–L6) and the fixed Engineering checks (P1–P12, plus F1–F4 for fixes) in a
context that did not cut the phases, and only its current `PLAN-REVIEW-PASS` lets
`execute-phase` edit anything. A planned unit with no review is a normal, honest
state: run `/review-plan <NN>`. A unit whose obligation rows are blank, `deferred`,
or exported to a follow-up issue fails the review rather than the release; deferring
one requires amending the governing SPEC first. Consumers that asserted
`plan-feature`'s old `/execute-phase` hand-off now assert `/review-plan`, and the
shared review-cycle rules (independence, unioned findings, counter-evidence-only
dismissal, no-progress, the `CONVERGENCE-ANOMALY` report) moved to the internal
`pre-execution-review` owner, so read them there instead of per-skill.

## 2026-08-21 — hybrid machine results and deterministic snapshots

**Breaking driver contract; `@gtrabanco/agentic-workflow-schema` 3.0.0,
`orchestration-envelope` 2.0.1, and `workflow-status` 2.0.0.** The full Envelope v2 is no longer the
requested result for every headless working skill. `workflow-status` retains
it as its stable sensor output; other driven skills use the smaller
SkillOutcome v1. The driver owns deterministic state compilation through
WorkflowSnapshot v1, rather than asking a model to restate repository facts.

**Migration.** Update direct sensor consumers from root `design_candidates`
to `detail.design_candidates`. Replace copied driver prompt text with
`renderOutputInstruction(skill)` and replace ad hoc extraction with
`parseTurn({skill, text, context})`. Keep exactly one same-session repair
using `Emit only the machine result for the turn above.`; the second failure
is driver-level FAILED. `ship-roadmap` remains a native-banner conductor; the
package profiles apply to the worker and sensor skills it invokes. Compile
snapshots from the documents and repository facts already read by the driver,
and route explicit contradictions to
`resolve-repository-state`. Existing sensor-only consumers can keep
`parseEnvelope()` initially, but should move to `parseEnvelopeV2Strict()`
before depending on v2 extensions. The three named compatibility repairs are
diagnostic migration support, not a generic prose parser.

## 2026-08-14 — `loop-review-fold` is a simple review/fold router

**Breaking contract; `loop-review-fold` 2.0.0.** The old bounded conductor
contract and its `--max-cycles` / `--adversarial` loop flags are removed. The
skill now reads persisted evidence and selects exactly one first action:
current `REVIEW-PASS` → stop; a previous review with an open ledger queue →
`fold-findings`; otherwise → `review-change`. A successful fold is followed by
review on the changed HEAD.

Unresolved findings no longer become opaque terminal loop states. Route them to
`triage-issue --prioritize-now <unit> F<k> [F<j> …]`, which must attempt every
named correction immediately. If the smallest correct correction is too large,
the triage route re-runs `plan-feature` or `plan-fix`, appends explicit `P<n>`
phases, and asks the user to execute those phases manually before resuming the
loop. `triage-issue` 2.6.0 adds this review-finding mode.

**Migration.** Replace calls that pass `--max-cycles` or `--adversarial`; the
loop no longer accepts them. Update drivers to persist and expose the current
review receipt and `review-findings.md`. After a fold that cannot close every
row, invoke `triage-issue --prioritize-now` for every remaining finding, follow
the returned plan route, run the new phases manually, and then re-run
`loop-review-fold` on the new HEAD. Do not treat a loop stop with unresolved
findings as merge-ready.

## 2026-08-09 — target-only execution becomes a bounded whole-unit loop

**Breaking default; feature 22, not an extension of feature 21.**
`execute-phase <NN>` and `execute-phase --fix <n>` now execute every remaining
phase, using a fresh worker context and bounded repair attempts per phase. To
retain the previous one-phase behavior, pass the phase explicitly:
`execute-phase <NN> P1` or `execute-phase --fix <n> P1`.

Planning now emits a frozen `ACCEPTANCE.md`. `plan-fix` may group compatible
capability bundles or homogeneous mechanical batches without requiring a shared
root cause/file/severity. Final review should use `loop-review-fold`, which
defaults to two correction cycles and stops on repeated state or required human
input. Discovered independent work is a proposal; no execution, review, or fold
path creates an issue unless the user explicitly requests it.

**Migration.** Update `execute-phase`, the planner/review/fold skills, and the
workspace scaffold together; run `init-workspace` upgrade mode to add the
acceptance templates. Existing units without an acceptance manifest use the
committed SPEC blob as a legacy frozen finish line. Drivers should replace
per-phase default calls with one target-only call, or keep explicit `P<n>` calls
when they intentionally own the phase loop.

## 2026-08-05 — `review-change` posts a SHA-bound receipt; `audit-pr` consumes it

**Feature 21 (workflow-contract-consolidation).** `review-change` 2.10.0 now
ends a clean mandatory final review by posting one idempotent SHA-bound PR
comment carrying `<!-- review-change:pass sha=<40-hex> contract=v1 -->` and
the fixed receipt body (via `--body-file`, never committed to the branch).
`audit-pr` 4.3.0 consumes that receipt as the review evidence instead of
re-reviewing the diff: a current marker is acknowledged, an absent or stale one
is a blocker routed to `/review-change`, and audit never composes a review.
The merge gates narrow to the SPEC's audit-only set (the `Tests` gate and the
acceptance-criteria diff-remapping are replaced by the receipt's fields).

**Migration.** Update the skills **together** — `review-change` and
`audit-pr` must move as one pair. An old `review-change` (no receipt) leaves
`audit-pr` 4.3.0 blocked with no marker at the head: re-run the final review so
the current head carries a receipt before auditing. Do not mix versions: a
receipt posted by 2.10.0 is voided by any later commit, and a pre-receipt
`review-change` has no marker to consume. No merge-authority change — audit-pr
still never merges.

## 2026-07-31 — automated merge moves exclusively to `ship-roadmap --fullauto`


**Breaking.** `audit-pr` 4.0.0 no longer merges under a documented project
policy or a standalone instruction. It always returns a SHA-bound verdict and
posts the existing MERGE-READY comment. `ship-roadmap` 3.0.0 is now the sole
automated merge authority: only an active `--continue --fullauto` invocation
with `merge: fullauto` in `SHIP_DECISIONS.md` may call the repository's
transient wrapper. Direct merge commands remain blocked, and the wrapper logs a
successful automerge with an idempotent PR comment.

**Migration.** Update the skills, then run `init-workspace` in upgrade mode and
accept the safety adapter for the agent that actually runs in the repository.
Do not carry forward agent/session-level `gh pr merge` permissions or a generic
`.automerge` file. Standalone `audit-pr` calls now hand the URL to the human;
existing fullauto drivers must preserve the flag on every iteration and let the
skill invoke `.agentic-workflow/hooks/fullauto-merge.sh`.

## 2026-07-31 — `product-audit` becomes explicit-invocation-only

**Breaking invocation change.** `product-audit` 3.0.0 declares manual-only
activation on Claude Code and disables OpenCode autoinvocation. Its
`/product-audit [path-or-area]` contract is unchanged. Drivers and skills already hand it to the
human because its maximum-effort product sweep must never be composed; they need
no routing change. Natural-language users must now invoke the named skill
explicitly.

## Upgrade path from a pre-2026-07-09 install

The 2026-07-09/07-10 backlog (11 units) landed two **majors** plus several
additive changes. If your install predates this backlog, follow this ordered
path once — the dated notes below remain the detailed record of each step,
this section is just the map.

1. **`plan-feature` 2.0.0 — product definition splits into `design-feature`.**
   The raw-idea interview and the capability-closure checklist moved out of
   `plan-feature` into a new skill, `design-feature`. `plan-feature` is now
   engineering-planning only and **refuses to plan an undesigned feature** (no
   bypass flag) — it redirects to `/design-feature <slug>` instead. Any feature
   whose `SPEC.md` predates this split reads as "undesigned" the next time
   `plan-feature`/`execute-phase` touches it; run `design-feature <slug>` once
   to backfill the product half. See [the dated note](#2026-07-09--plan-feature-200-product-definition-splits-into-design-feature)
   below for the full command muscle-memory table.
2. **The machine envelope moves to the orchestration layer.** 14 user-facing
   skills (every one except `workflow-status`) stopped emitting the trailing
   `## Machine envelope` JSON block unprompted. Interactive use is unaffected;
   a driver/orchestrator now injects the canonical system-prompt snippet from
   `orchestration-envelope` and implements the repair loop itself. See
   [the dated note](#2026-07-10--the-machine-envelope-moves-to-the-orchestration-layer)
   below for what a driver needs to change.
3. **Update the skills, then the substrate.** `npx skills update` (or a fresh
   `npx skills add …`) only ever refreshes skill *behavior*. Run
   **`init-workspace`** afterward — it now detects an existing scaffold and
   enters **upgrade mode**, proposing only the `template/` blocks your project
   is missing (roadmap five-state machine, `--adversarial` review, etc.) —
   never rewriting a block you've already tailored.
4. **Optionally run `product-audit`** to see which newly-available
   *capabilities* — not just docs blocks — now apply to your code.

Everything below this point is the dated, detailed record — read a specific
entry when the summary above isn't enough context to act.

## 2026-07-19 — capability inventory, integration closure & expectation sweep

**What changed.** `design-feature` 2.3.0 attacks the implicit-requirements gap
("add a blog" must imply the ACL permission, the dashboard link, the auth
requirement) with three additions:

- **`docs/CAPABILITIES.md` — the capability inventory** (new template file +
  documentation-map row): the maintained list of the project's roles and
  cross-cutting subsystems (auth, ACL, navigation, notifications, search,
  audit, settings, …). Seeded by `init-workspace` (bootstrap interview or
  upgrade mode), extended additively by `execute-phase` when a phase
  introduces a subsystem/role/permission, freshness-checked by
  `product-audit`.
- **Integration closure** — the SPEC template's `### Capability closure` now
  carries three fixed checklists: the existing entity closure, a new
  integration closure (one resolved row per inventory subsystem — none
  skipped), and a role matrix (every inventory role explicitly
  `allowed`/`denied` per capability). Three new Spec-lint product boxes
  enforce them.
- **`### Expectation sweep`** — a new SPEC section: ≥ 10 (M/L) / ≥ 5 (XS/S)
  domain expectations a human would assume implicitly, each forced to
  in-scope / out-of-scope / deferred.

**Migration.** Additive — nothing breaks. Legacy SPECs without the new
sections stay valid until the next `design-feature <slug>` upsert, which
backfills them (same retrofit path as the original closure rule; `audit-pr`'s
closure-integrity gate keeps treating legacy SPECs as a dated warning, never a
blocker). To adopt: `npx skills update`, then run `init-workspace` (upgrade
mode proposes `docs/CAPABILITIES.md` seeded from discovery) — or copy
`template/docs/CAPABILITIES.md` and fill it by hand.

## 2026-07-10 — `init-workspace` gains an upgrade mode for existing scaffolds

**Additive, non-breaking.** `init-workspace` gains a second mode: on a repo
Step 0 recognizes as an existing agentic-workflow scaffold (marker:
`AGENTS.md` + `docs/features/ROADMAP.md` or `docs/workflow/`), it now offers
**upgrade** alongside the existing merge/adapt/abort choices. Upgrade mode
fetches the current `template/`, diffs the project's `AGENTS.md`/`docs/`
substrate against it, reads this file (`MIGRATION.md`) for the rationale
behind each missing block, and proposes **only the blocks the project
lacks** through one short, discovery-defaulted interview — never rewriting a
block the project has already tailored, and never deleting anything.
Bootstrap mode (a bare or foreign repo) is byte-for-byte unchanged.

**Why.** Updating the skills (`npx skills add …` / `npx skills update`) only
ever refreshed *behavior*. Nothing migrated a project's *substrate* — the
`Docs site` block (feature 01), `Performance commands` (02), the five-state
roadmap status machine (07), and every other block a later feature added to
`template/` stayed absent from projects that adopted the workflow earlier.
`product-audit` could detect that drift but never fix it (proposes-only).
Upgrade mode closes that gap.

**Action needed for existing installs.** After updating the skills, run
`init-workspace` once — it now detects your existing scaffold and proposes
the blocks you're missing instead of re-bootstrapping. See the "Updating an
existing install" section in `README.md` for the full
ordered path (update skills → read this file → `init-workspace` upgrade →
optional `product-audit`). Nothing is applied without confirmation; skipping
the run leaves your substrate exactly as it is today — no regression, just
missing the newer blocks until you opt in.

## 2026-07-10 — `review-change` gains opt-in `--adversarial N`

**Additive, non-breaking.** `review-change` adds an opt-in `--adversarial N`
flag: N independent, context-clean, diff-only, adversarial reviewers run in
parallel (Claude Code subagents / headless invocations / sequential
fresh-conversation fallback), and their findings are merged and deduped by
`file:line`+axis into the same one decision table the skill already produced,
with a `Reviewers n/N` confidence column and an inclusion threshold of ≥1
reviewer (no quorum). **No flag → nothing changes** — the default single-reviewer
path is byte-for-byte the same as before this capability existed. The mode is
also **auto-recommended (never forced)** in `review-change`'s own output when
a change is `L` or sensitive-flagged, and `ship-roadmap`'s unattended REVIEW
stage now **enables `--adversarial 2` as a hard floor** for `L`/sensitive
features — a policy deliberately distinct from (and not aligned with) that
interactive recommendation, since an unattended run has no human to exercise
skip judgment. Nothing to migrate: no flag removed, no output shape changed,
no action required to keep existing usage working. See
`docs/workflow/REVIEW_AND_CLASSIFY.md` for the practical how/when.

## 2026-07-10 — the machine envelope moves to the orchestration layer

**Breaking change to 14 skills' output contract.** Every user-facing skill
except `workflow-status` — `audit-docs, audit-pr, bump-skill, design-feature,
execute-phase, init-workspace, log-session, plan-feature,
plan-fix, product-audit, review-change, ship-roadmap, triage-issue` — no
longer ends its turn with the `## Machine envelope` fenced JSON block. The
turn-contract box requiring that emission is also removed, and every closing
`→ Next:` block is now the genuine last output of the turn.

**Why.** The envelope's only consumer is an external driver/orchestrator; in
interactive chat the trailing JSON was noise, and weak models — which drop
end-of-document duties by the workflow's own stated reasoning for
front-loading turn contracts — were penalized for omitting a duty a static
`SKILL.md` instruction could never actually enforce or recover from.
Enforcement now sits at the layer that reads the envelope: a driver can
detect a missing envelope and re-ask, something a skill body cannot do for
itself.

**What changed:**

- The `## Machine envelope` section and its turn-contract line are deleted
  from the 14 skills listed above (MAJOR bump each — see `CHANGELOG.md`).
- **`workflow-status` is unchanged** — emitting the envelope inline *is* its
  function (`--json-only` is meaningless without it); it keeps the section.
- **`orchestration-envelope`** (internal, `user-invocable: false`) is now the
  contract's sole home: it gains the canonical **driver-injected
  system-prompt snippet** (verbatim, fenced) and documents the **repair
  loop** (`parseEnvelope()` fails → re-invoke the same session with `Emit
  only the machine envelope for the turn above.`; one retry, then a
  driver-level `FAILED`). Minor bump.
- `docs/workflow/ORCHESTRATION.md` and `docs/workflow/PORTABLE_PROMPT.md`
  mirror the snippet + repair-loop protocol for driver authors.
- The envelope **JSON schema and the `@gtrabanco/agentic-workflow-schema`
  npm package are unchanged** — `parseEnvelope()` and existing drivers keep
  working; only *who* injects the requirement changed, not the schema
  consumers parse.

**Action needed for existing drivers.** A driver that relied on every skill
emitting the envelope unprompted must now inject the canonical system-prompt
snippet (from `orchestration-envelope`) into its invocations, and implement
the repair loop for a turn that comes back without a valid envelope.
`workflow-status` needs neither change — it still emits inline. Drivers that
already inject their own system prompt lose nothing by adding this snippet;
drivers with no prompt-injection mechanism should add one before upgrading
past this point.

## 2026-07-09 — roadmap status becomes the pipeline's state machine

**Non-breaking, backward-compatible.** The roadmap `Status` column is now the
pipeline's single ground-truth state machine — `idea → defined → planned →
in-progress → done` — and the primary gate signal every sensor/executor reads
(`workflow-status`, `execute-phase`'s dependency gate, `plan-feature`'s
redirect gate). Previously only `planned / in-progress / done` existed, which
conflated a thin wishlist row with a fully-planned, execution-ready unit. The
SPEC-local `## Design status` marker (introduced by the `design-feature`
split above) is **retained** as the SPEC-local record and as the legacy-compat
fallback described below — it is not removed.

**Legacy-compat rule.** A roadmap row from before this change — a plain
`planned` status with no `idea`/`defined` history — whose `SPEC.md` product
half is complete (`## Design status: designed`, capability closure filled) is
treated as **`defined`+`planned`**: it is fully executable, no redirect fires,
and no relabelling is required. A legacy `planned` row whose SPEC has no
completed product half (or no SPEC at all) is treated as `idea` and redirected
to `/design-feature <slug>` on its next `execute-phase`/`plan-feature`
invocation.

**Action needed:** none. Existing rows keep working under the equivalence rule
above. Projects that want the explicit five-state history on old rows may
relabel them by hand, but nothing requires it.

> **Superseded by fix [#51](https://github.com/gtrabanco/agentic-workflow/issues/51)
> (2026-07-12).** "No redirect fires" above describes `plan-feature`'s gate as
> it existed on this date, which let a `defined`+`planned`-equivalent row fall
> through to `plan-feature-scaffold` and re-scaffold it. Fix #51 closed that
> re-plan loop: the gate now treats *any* `planned`-equivalent row — legacy or
> five-state-native — as already-planned and **STOPS**, handing off to
> `/execute-phase` instead. A legacy `planned`+designed row is therefore still
> "fully executable" (no redirect to `/design-feature`), but is no longer
> silently re-scaffolded. See `skills/plan-feature/SKILL.md`'s redirect gate
> for the current behavior.

## 2026-07-09 — `plan-feature` 2.0.0: product definition splits into `design-feature`

**Breaking change to `plan-feature`'s contract.** Product definition (the
raw-idea interview, and the new **capability-closure** checklist that forces
every entity/capability/role a feature introduces to its full surface — CRUD +
state transitions + UI + API + test, or an explicit design-time `n/a`) moved
out of `plan-feature` into a new user-facing skill, **`design-feature`**.
`plan-feature` is now **engineering-planning only**.

**What changed:**

- **New skill `design-feature`** (v1.0.0, `user-invocable: true`). Folds in the
  raw-idea interview, walks capability closure, writes the SPEC's **product
  half**, and stamps `## Design status: designed`. Trigger phrases "add
  feature" / "add a feature" / "new feature" now land here, not on
  `plan-feature`.
- **`plan-feature` gains a redirect gate, no bypass flag.** Given a feature
  whose SPEC is missing, or whose `## Design status` isn't `designed`, or whose
  Capability closure section is empty, `plan-feature` **STOPS** and prints
  `run /design-feature <slug>` instead of planning it. There is no flag to
  skip this — an undesigned feature is never engineering-planned.
- **The internal raw-idea-interview step that used to live inside
  `plan-feature`'s routing is retired** and deleted from the skill set; its
  logic now lives in `design-feature` (see above). `plan-feature`'s
  `--interview` flag no longer exists — pass a raw idea straight to
  `design-feature` instead.
- **`docs/features/_TEMPLATE/SPEC.md`** is now **one SPEC in two halves**: a
  **Product half** (`design-feature` writes: Context, Business goals, Scope,
  Capability closure → Acceptance criteria, Tooling, Product decisions,
  `## Design status`) and an **Engineering half** (`plan-feature-scaffold`
  writes: Technical goals, Architecture impact, Design, Decisions to confirm,
  Testing requirements, Dev scenarios, Phases, Deploy & rollback,
  Deliverables). No separate `DESIGN.md` — this was a deliberate rejection to
  avoid two documents drifting apart.
- **`plan-feature-from-issue`** now writes the SPEC's product half and must
  satisfy capability closure — a thin issue is hand-off to `design-feature`,
  not a shortcut around the gate.

**Command muscle-memory:**

| Old | New |
|---|---|
| `plan-feature "<idea>"` / `--interview` | `design-feature "<idea>"`, then `plan-feature <slug>` once `## Design status: designed` |
| `plan-feature <slug>` (undesigned) | `plan-feature <slug>` now **stops and redirects** to `design-feature <slug>` — run that first |
| `plan-feature <slug>` (already designed) | unchanged — routes straight to engineering-half scaffolding |
| `plan-feature <N>` / `--from-issue N` | unchanged entry point; internally it now writes the product half and satisfies capability closure before scaffolding |

**Action needed:**

- If you had muscle memory for `plan-feature "<idea>" --interview`, switch to
  `design-feature "<idea>"` — `plan-feature` will refuse the old flag pattern
  (it no longer routes an interview).
- If a project has features whose `SPEC.md` predates this change (single-half
  layout, no `## Design status`), they read as "undesigned" under the new gate
  the next time `plan-feature` is invoked on them. Run `design-feature <slug>`
  once to backfill the Product half sections (Capability closure can be
  written retroactively from the existing Acceptance criteria) before
  continuing to plan or execute — see `docs/features/_TEMPLATE/SPEC.md` for
  the exact section layout to backfill against.
- Re-run `bump-skill` bookkeeping is already reflected in `CHANGELOG.md`
  and the README skills + model tables for this change.

## 2026-07-04 — v3: the default branch becomes model-agnostic

**Breaking change to how you install this workflow** (not to any skill's
behavior). Before v3, `npx skills add gtrabanco/agentic-workflow` (no `#ref`)
installed the opinionated distribution: every skill pinned its own
`model:`/`effort:` frontmatter (Opus/high for judgment skills, Sonnet/medium
for mechanical ones, etc. — see the README's "Recommended model & effort"
table, now titled ["Choosing a model"](../../README.md#choosing-a-model)). A separate `#inheritance` branch, auto-synced by CI, stripped those
two lines from every skill so it could be installed model-agnostic instead.

**v3 flips which branch is the default:**

| Ref | Before v3 | From v3 |
|---|---|---|
| *(none)* — `npx skills add gtrabanco/agentic-workflow` | opinionated, per-skill Claude tiers pinned | **model-agnostic** — no skill pins a tier; each inherits the host session's model/effort |
| `#claude` | did not exist | **new** — the opinionated, per-skill-tuned distribution that used to be the default; a frozen snapshot of pre-v3 `main`, kept current by CI from `docs/workflow/model-routing.yml`. **Retired 2026-09-21** — see the retirement note above. |
| `#inheritance` | model-agnostic (stripped from `main` by CI) | **unchanged in content**, now force-pushed as an exact mirror of the (already model-agnostic) default branch — kept only as a stable alias for anyone who pinned it before v3 |

**Why:** using this workflow shouldn't lock a project into one AI vendor's
model lineup. The discipline (docs, SPECs, phases, review, the merge gate) is
the product; which model executes it shouldn't be a hidden default. Moving
the responsibility of picking the right model to the user, with `#claude`
still available for anyone who wants Claude's tiers hand-tuned per skill
*(retired 2026-09-21 — see the note above)*,
reduces that lock-in cost without removing the option.

**Action needed:**

- **On Claude Code and relying on the default install's per-skill tiers?**
  *(Historical: `#claude` was retired 2026-09-21.)* Re-install with `#claude`:
  `npx skills add gtrabanco/agentic-workflow#claude`.
  Nothing else changes — same skills, same behavior, just the tiers you had
  before v3.
- **Already pinned `#inheritance`?** Nothing to do. It still resolves, with
  identical content to what it always had (now it's simply also what `main`
  serves by default).
- **On any other agent, or happy choosing the model yourself?** Nothing to
  do — the plain install command already gives you this branch.
- **Maintaining a fork or a similar split for your own project?** See
  `.github/workflows/sync-derived-branches.yml` for the CI pattern (mirror +
  frontmatter-injection-from-config). *(Superseded 2026-09-21: the injector and
  tier file were removed with the `#claude` branch; the workflow now only mirrors
  `#inheritance`.)*

No skill's instructions, checklists, or output contracts changed in this
release (see the per-skill patch-bump rows dated 2026-07-04 in
[`CHANGELOG.md`](../../CHANGELOG.md) — mechanical frontmatter/description
changes only). This is a distribution-model change, not a behavior change.

## 2026-07-04 — `audit-pr` 2.0.0: opt-in auto-merge

> Historical note, superseded by `audit-pr` 4.0.0 and `ship-roadmap` 3.0.0
> (2026-07-31): standalone `audit-pr` never merges now; fullauto uses only the
> transient repository wrapper.

`audit-pr`'s contract changed from an unconditional **"never merges"** to
**"never merges by default"**. Nothing changes for existing setups — without the
opt-in it behaves exactly as before (read-only verdict, the human merges). What's
new:

- The verdict header now always prints the **PR's full URL** (not just `#N`).
- If the project's docs declare an auto-merge policy (e.g. `merge: auto` /
  `merge: fullauto` in the Workflow conventions or `SHIP_DECISIONS.md`), **or**
  the user explicitly instructs it in the conversation, a MERGE-READY verdict
  proceeds to merge — but only after a fail-closed pre-merge checklist: clean
  tree, nothing unpushed/unpulled, remote head == audited SHA, fresh green CI on
  that SHA, no sensitive/destructive diff. Anything pending → it does **not**
  merge; it routes commit+push, waits for CI, and requires a fresh re-audit.

**Action needed:** none, unless you *want* auto-merge — then write the policy
into your project's Workflow conventions. If your project's docs quote the old
"never merges, never edits" phrasing, update it to "never edits; merges only
under a documented auto-merge policy".

---

# Migration — upgrading to the v2 skill set

If you installed these skills **before the v2 redesign** (the 9-skill set), this
page is the upgrade path. Three skills were **renamed**, so a plain re-install
updates the kept skills and adds the new ones — but it leaves the three old folders
behind. The `skills` CLI never deletes skills that vanished from the source, so you
remove those three yourself.

> New install? Ignore this page — just follow [REPLICATE.md](REPLICATE.md).

## TL;DR

```sh
# 1. Re-add: updates the 6 kept skills in place and installs the 8 new ones.
npx skills add gtrabanco/agentic-workflow
#   Private repo? Use the SSH URL (the shorthand can fail under bunx):
#   npx skills add git@github.com:gtrabanco/agentic-workflow.git

# 2. Remove the three renamed skills (the CLI won't prune them for you):
npx skills remove design-feature draft-fix-spec feature-from-issue -y

# 3. Verify:
npx skills list
```

That's it. The commands above also work with `--global` (if you installed globally)
and `--agent <name>` (to target a specific agent).

## What changed

The 9 user-facing skills became **13** at that upgrade (9 user-facing + 4
internal) — **14 today**, with the later addition of the `ship-roadmap`
autopilot (10 user-facing + 4 internal). Nothing was lost — three planning
entry points **collapsed into one router**, one skill was **renamed for
symmetry**, and four **new** quality/automation skills were added.

| Status | Skill | Action on upgrade |
|---|---|---|
| 🔴 **Removed** (renamed away) | `design-feature` | **Delete.** Its job moved into the `plan-feature` router (idea path); the engine is the internal `plan-feature-interview`. |
| 🔴 **Removed** (renamed away) | `feature-from-issue` | **Delete.** Its job moved into the `plan-feature` router (issue path); the engine is the internal `plan-feature-from-issue`. |
| 🔴 **Removed** (renamed) | `draft-fix-spec` | **Delete.** Renamed to `plan-fix`. |
| 🟡 **Kept** (same name) | `plan-feature` | Updates in place — **but its meaning changed**: it used to scaffold only; it is now the **router** (it detects idea / issue / scoped slug and dispatches). The old scaffolding step is now the internal `plan-feature-scaffold`. |
| 🟡 **Kept** (same name) | `execute-phase` | Updates in place. Now hands off to `review-change` at trigger-based review checkpoints (see `#77`). |
| 🟡 **Kept** (same name) | `init-workspace` | Updates in place. Now also suggests the platform's companion review skills. |
| 🟡 **Kept** (same name) | `review-implementation` | Updates in place. Now also the engine that `review-change` composes. |
| 🟡 **Kept** (same name) | `audit-docs` | Updates in place. |
| 🟡 **Kept** (same name) | `triage-issue` | Updates in place. Now routes fix-now → `plan-fix`, promote → `plan-feature`. |
| 🟢 **New** | `plan-fix` | Installed by the re-add. The fix-flow counterpart of `plan-feature`. |
| 🟢 **New** | `review-change` | Installed. Platform-adaptive review orchestrator. |
| 🟢 **New** | `audit-pr` | Installed. PR-level merge gate. |
| 🟢 **New** | `product-audit` | Installed. Periodic product-wide health check. |
| 🟢 **New** (internal) | `plan-feature-interview`, `plan-feature-from-issue`, `plan-feature-scaffold` | Installed but hidden from the menu — only the `plan-feature` router invokes them. |

## Command muscle-memory

Your old commands map cleanly onto the router:

| Old | New |
|---|---|
| `/design-feature "<idea>"` | `/plan-feature "<idea>"` (router detects the idea → interview) |
| `/feature-from-issue <N>` | `/plan-feature <N>` (router detects the issue → scoped SPEC) |
| `/draft-fix-spec <N>` | `/plan-fix <N>` |
| `/plan-feature <slug>` (old scaffold) | `/plan-feature <slug>` — **unchanged**; the router detects the scoped slug and scaffolds |

So in practice: anywhere you used to reach for `design-feature` or
`feature-from-issue`, just call `plan-feature` and let it route; `draft-fix-spec`
becomes `plan-fix`.

## If `skills remove` isn't available

`npx skills remove` is the supported way to delete an installed skill. As a
fallback, delete the folders directly from your agent's skills directory — for
Claude Code that's the project's `.claude/skills/` (or `~/.claude/skills/` if you
installed `--global`):

```sh
rm -rf .claude/skills/design-feature \
       .claude/skills/draft-fix-spec \
       .claude/skills/feature-from-issue
```

## Verify the result

After upgrading you should see **14 skills** (10 in the `/` menu + 4 internal), and
**none** of the three removed names:

```sh
npx skills list
# expect: init-workspace, plan-feature, plan-fix, execute-phase,
#         review-change, audit-pr, audit-docs,
#         product-audit, triage-issue, ship-roadmap
#         (+ the 4 internal steps: 3 plan-feature-* + review-implementation)
# expect: NO design-feature, draft-fix-spec, feature-from-issue
```

If the docs in a project you set up earlier still reference the old names, re-run
`init-workspace` (or `audit-docs`) to bring that project's `docs/workflow/` copy in
line with the v2 set.

## 2026-10-28 — `bump-skill` renamed to `skill-lint`; per-skill versioning retired (D-40-14)

- The repo-maintenance skill `bump-skill` is now `skill-lint`: it only lints
  the authoring rules and reports. Its bundled writer (`skills/bump-skill/
  scripts/bump-skill.mjs`) is deleted.
- Skills no longer carry independent per-skill semver: `version:` in every
  SKILL.md frontmatter is the unified train version, stamped by
  `scripts/release.mjs apply` at cut time from the accumulated changesets.
- The per-skill tables in `CHANGELOG.md` are a frozen archive; nothing is
  appended. A skill change ships via a `.changeset/*.md` intent file.

## 4.11 — the runtime commands move into the published crate (issue #352)

Every runtime command a skill cites now ships **inside** the npm package
`@gtrabanco/agentic-workflow`, so a project that installs the skills runs them
without a clone of this repository. The invocation is the same for all of them:

```sh
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") <subcommand> [args...]
```

`<pin>` is read from `skills/runner-contract/references/RUNNER.md` — the one file
`scripts/release.mjs` stamps at cut time. Never pass `latest`: the skills were
written against one train, and the pin is what keeps an old install coherent.

| Was (this repository only) | Now (any project) |
|---|---|
| `bun scripts/phase-lint.mjs <plan>` | `… <pin> phase-lint <plan>` |
| `bun scripts/diff-guard.mjs --base <ref>` | `… <pin> diff-guard --base <ref>` |
| `bun scripts/workflow-status.mjs` | `… <pin> workflow-status` |
| `bun scripts/pre-execution-snapshot.mjs <op>` | `… <pin> pre-execution-snapshot <op>` |
| `bun scripts/needs-input.mjs <unit-dir>` | `… <pin> needs-input <unit-dir>` |
| `bun scripts/ledger-provenance.mjs <ledger>` | `… <pin> ledger-provenance <ledger>` |
| `bun scripts/unit-route.mjs <unit\|issue>` | `… <pin> unit-route <unit\|issue>` |
| `bun scripts/ceremony.mjs <object> <op>` | `… <pin> ceremony <object> <op>` |

The repository's own gates (`check-skill-context`, `local-gate`, `release`,
`test-impact`, …) stay in `scripts/` — they gate this repository and never ship.
The one exception is the push-range secret scan (issue #552): its implementation
ships at `template/.agentic-workflow/hooks/secret-scan.ts` because a target
project has no `scripts/local-gate.mjs`, and this repository's `local-gate` step
calls that same file with its own allowlist instead of keeping a copy — the gate
that *orchestrates* the steps still never ships, only the scanner a project can
run itself.

Testing a local build never touches the pin: set
`AGENTIC_WORKFLOW_RUNNER="bun /path/to/packages/agentic-workflow/bin/agentic-workflow.ts"`
and every skill and suite runs that instead.

The ceremony registry answers `workspace`, `docs`, `findings`, `ledger`, `unit`,
`plan`, `tier`, `passive`, `progress`, `evidence`, `acceptance`, `delta`,
`refutation` and `fusion`; `review`, `commit`, `roadmap` and `pr` still answer
`deferred-module`, naming the decision each one needs.
