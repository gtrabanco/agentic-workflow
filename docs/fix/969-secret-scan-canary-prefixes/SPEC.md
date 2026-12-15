---
type: fix
scope: small
ac-hash: ac05e6e79b39b41b27dbbf5d2addc2fcb7c24b2d2b017088ac918d689bd2aa22
roadmap_summary: Issue [#969](https://github.com/gtrabanco/agentic-workflow/issues/969) (S/M, triaged promote 2026-12-14): Custodian's canary plan's first alarm line — `secretsScan.canaries` declares canary *prefixes* (never values; the list carries no secret material), a declared-prefix line in tracked content is the typed `secret-canary-match` finding fail-closed in both runners, default off seeded by init-workspace only on charter/config-round consent, and the hooks README's "what this scan is not" gains the canary honesty line.
---

# fix/969-secret-scan-canary-prefixes

> One-line: the push-range secret scan learns the Custodian canary
> plan's first alarm line — `secretsScan.canaries` declares canary prefixes
> (never values), a line matching one is the typed fail-closed
> `secret-canary-match` finding in both runners, `init-workspace` offers the
> key only when the project declares canary use, and the hooks README states
> canary matching is exact-prefix on declared shapes, not semantic secret
> detection.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.2
schema: @gtrabanco/agentic-workflow-schema@5.0.2
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"deepseek-v4-flash"},"reasoning_effort":"xhigh"}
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

## Issue

`#969` — tracked issue in the project's forge, labels `bug` + `promoted`,
triaged `promote` (small/M) 2026-12-14. Blocked-by `#937` (PR #962), merged at
`03c8cf09d`. The PR closes it via `Closes #969`.

## Specs

Requirements, numbered `S#`, quoting the issue's own words verbatim.

**S1 — `secretsScan.canaries` declares canary prefixes.**
> 1. **`secretsScan.canaries`** (new optional key under #937's `secretsScan` section, or its final config-policy name): a project-declared list of canary *prefixes* (never full values — the scan matches the shape `^FAKE_GITHUB_TOKEN_` etc., so the list contains no secret material at all), entropy/length floors inherited from the scan's existing payload floors.

**S2 — the typed fail-closed finding.**
> 2. **Finding rule**: a line matching a declared canary prefix is a typed finding (`secret-canary-match`) — fail-closed, same exit semantics as the other rules; the finding names the rule and the file:line, never the value.

**S3 — default off, init-workspace offers the key only on declared canary use.**
> 3. **Default off, seeded by init-workspace on consent**: the scaffold's `.env.example`-style seeding is Custodian's to do; `init-workspace` only offers the key when the project declares canary use in its charter/config round. No key, no consumer, no ship — the #427 rule.

**S4 — doc honesty.**
> 4. **Doc honesty**: the hooks README's "what this scan is not" (from #937) gains one line — canary matching is exact-prefix on declared shapes, not semantic secret detection.

## Impact

- **Consumers:** `template/.agentic-workflow/hooks/secret-scan.mjs` is executed by
  `secret-scan.sh` (pre-push hook) and imported by `scripts/secret-scan.test.mjs`
  (this repository's suite) and
  `template/.agentic-workflow/hooks/tests/test-secret-scan.sh` (the template
  entry); the scanner reads `secretsScan.canaries` from the project's unified
  config beside `secret-scan.sh`'s argv forwarding, so a declaration reaches both
  runners.
- **Consumed:** the unified config schema/validator
  (`packages/agentic-workflow-schema/src/config.ts` and its generated
  `config.schema.json`) gains the `canaries` key under the existing
  `secretsScan` section; the config CLI validates and writes it through
  `config set`; the scanner consumes the same key directly (a scaffolded project
  installs the hooks alone and has no crate to import).
- **Stops being true:** the hooks README's declared-level subsection no longer
  describes only per-shape detection without the canary honesty line; the
  `secretsScan` config row in `docs/workflow/CONFIG.md` and init-workspace's
  step-13 secret offer gain the canary arm.
- **Not touched:** the closed `RULES` vocabulary and its journal-redactor parity
  (`packages/agentic-workflow/src/credential-shapes/`) — the canary rule is a
  project-declared-shape finding declared beside `RULES` like #937's
  `DECLARED_PATH_RULE`, never a second credentials vocabulary (IR11).

## Surfaces

- packages/agentic-workflow-schema
- packages/agentic-workflow
- template
- skills/init-workspace
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| Unified config schema (`packages/agentic-workflow-schema/src/config.ts`) | adds `secretsScan.canaries` (default `[]`) to `SECRETS_SCAN_SCHEMA` and its prefix-only refinement, then regenerates `config.schema.json` | delivered |
| Unified config CLI (`packages/agentic-workflow config`) | validates and writes `secretsScan.canaries` through the existing section path; end-to-end scan case in `config-cli.test.mjs` | delivered |
| Scanner module (`template/.agentic-workflow/hooks/secret-scan.mjs`) | reads `secretsScan.canaries` beside `extraRules`, matches exact prefixes, emits `secret-canary-match` | delivered |
| Hook runner (`template/.agentic-workflow/hooks/secret-scan.sh`) | unchanged shim; the template entry-point suite proves the same finding through it | delivered |
| init-workspace (`BOOTSTRAP_WRITE` step 13, `SKILL.md`, `UPGRADE.md`) | offers `secretsScan.canaries` only when the project declares canary use in its charter/config round | delivered |
| Documentation (`template/.agentic-workflow/hooks/README.md`, `docs/workflow/CONFIG.md`) | declares the canary honesty line and the new key's contract | delivered |

## Non-functional requirements

The charter's standing requirements slot names no standing list in this
committed guide; each row is answered from the request and the repo's invariable
rules (IR3, IR9, IR11, IR13).

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| security-by-default | the scanner and config validation | covered: a matching canary line fails closed (exit 1) like any other rule, the finding names rule and file:line and never echoes the value, and a full-token-shaped declaration is refused at both boundaries |
| error states | config validation and scanner load | covered: a broken `canaries` shape or token-shaped entry is a declared refusal (config issue path / scanner usage exit 2), never silently skipped |
| i18n-and-copy | committed docs and skill prose | covered: English-only (IR9) |
| one-owner (IR11) | `RULES`, config vocabulary, docs | covered: `RULES` stays byte-identical; the canary rule is declared beside it and the config key extends the existing `secretsScan` section |

## Retirements

none — the change is strictly additive: a new optional config key, a new typed
finding declared beside the closed `RULES` table, one README honesty line and
the init-workspace offer; no surface is removed or superseded.

## Non-goals

- Nothing here seeds canary values — Custodian's F4 job; this unit only teaches
  the scan to recognize declared prefixes.
- No semantic or entropy-only secret detection beyond the scan's existing
  payload floors, and no history scanning / rewriting.
- No second credentials vocabulary: `RULES` and the journal redactor's kind set
  keep their one-for-one parity (IR11).
- No automatic seeding of `.env.example` or any file in a target project, and no
  config key written without the project declaring canary use.
- No new hook runner: `secret-scan.sh` stays a pure shim over the one module.

## Risk tier

The unit's ceremony is proportional to risk, and the tier is **computed, never
chosen**: `runner ceremony tier classify` reads the change's paths and contents
and emits `passive | standard | high` (owner:
`skills/execute-phase/references/risk-tiers.md`, block `risk-tier-verdict@1`).

- **Tier** — `standard` · **Task Size** — `{understood: true, contained_risk: "contained", resumable_from_diff: true, ceremony: "unit-doc", verification: "gates"}`
- **Named high-risk item** — none — not a high-tier unit

Computed at cut with
`ceremony tier classify --paths packages/agentic-workflow-schema,packages/agentic-workflow,template/.agentic-workflow/hooks,skills/init-workspace,docs/workflow/CONFIG.md`:
`tier standard`, `reason_kind executable-content`, `signals []`.

## Future

none

## Future cost

- **The `RULES` table and the config extension keys move together** — binds every
  future unit adding a provider shape: the closed table keeps its ownership and
  `secretsScan.extraRules`/`secretsScan.canaries` never grow a second
  credentials vocabulary (IR11, owner:
  `packages/agentic-workflow/src/credential-shapes/index.mjs` parity suite).
- **A canary prefix stays a prefix** — binds config authors and init-workspace:
  only the constant prefix belongs in `secretsScan.canaries`, never a seeded
  canary value; the payload-floor refinement refuses a token-shaped declaration.

## Applicable tests

- `scripts/secret-scan.test.mjs` — the scanner corpus: canary match (range and
  whole-tree), absent key no-op, malformed shape refusal, prefix-only refusal,
  never-echo, both module and CLI doors.
- `template/.agentic-workflow/hooks/tests/test-secret-scan.sh` — the template
  entry-point suite: the same canary finding and broken-shape refusal through
  the shipped runner.
- `packages/agentic-workflow-schema/test/config-contract.test.mjs` — the
  `secretsScan.canaries` schema/default/refinement cases and regenerated
  `config.schema.json`.
- `packages/agentic-workflow/test/config-cli.test.mjs` — the end-to-end
  `config set secretsScan.canaries` → scanner finding chain.
- `packages/agentic-workflow/test/journal.redact.test.mjs` — IR11 parity:
  `CREDENTIAL_SHAPE_KINDS` still equals the scanner's closed `RULES` one for one.
- `bun scripts/local-gate.mjs` — the repository gate at the unit's head.

## Known pre-existing issues

- `docs/audits/3-2026-12-15.md` (product audit 3, landed on main at
  `8be0423cd`) carried no row in the
  `docs/fix/646-docs-skills-reconciliation/second-read.md` `reading-coverage@1`
  ledger, so `scripts/reading-coverage.test.mjs`'s live-tree case was red at
  base `a5971f46c` — **affects** this unit: the repo gate's root suite bails on
  it before any of this unit's cases; repaired mechanically by adding the
  ledger row the same file prescribes (never by changing the test), the
  precedent unit 926 D2 recorded (E10).

## Tasks

- P1 — Cut this unit doc with its planning evidence, obligations, acceptance
  criteria and computed risk tier; register the fix row through the roadmap
  writer (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/969-secret-scan-canary-prefixes/SPEC.md` prints `verdict PASS`)
  (Implements: S1, S2, S3, S4)
  - Relevant files: docs/fix/969-secret-scan-canary-prefixes/SPEC.md, docs/ROADMAP.md
- P2 — Land the RED canary corpus alone and observe it fail against the current
  tree: scanner module/CLI cases, template bash runner case, schema cases and
  the config CLI end-to-end case (validator: `bun test scripts/secret-scan.test.mjs` exits 1 with the new canary cases and `bash template/.agentic-workflow/hooks/tests/test-secret-scan.sh` exits 1)
  (Implements: S1, S2)
  - Relevant files: scripts/secret-scan.test.mjs, template/.agentic-workflow/hooks/tests/test-secret-scan.sh, packages/agentic-workflow-schema/test/config-contract.test.mjs, packages/agentic-workflow/test/config-cli.test.mjs
- P3 — Implement the canary key and finding rule: `secretsScan.canaries` in the
  schema section + prefix-only refinement + regenerated `config.schema.json`;
  scanner loads/validates/matches exact prefixes with the fail-closed
  `secret-canary-match` rule and never echoes the value; both runners green
  (validator: `bun test scripts/secret-scan.test.mjs` exits 0 and `bash template/.agentic-workflow/hooks/tests/test-secret-scan.sh` exits 0)
  (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow-schema/src/config.ts, packages/agentic-workflow-schema/config.schema.json, template/.agentic-workflow/hooks/secret-scan.mjs
- P4 — Documentation currency: the hooks README canary honesty line, the
  `secretsScan` config row, init-workspace's canary offer on declared use, and
  the changeset (validator: `bun scripts/lint-changeset.mjs .changeset/969-secret-scan-canary-prefixes.md` exits 0 and `rg -c 'canary matching is exact-prefix on declared shapes, not semantic secret detection' template/.agentic-workflow/hooks/README.md` matches 1)
  (Implements: S3, S4)
  - Relevant files: template/.agentic-workflow/hooks/README.md, docs/workflow/CONFIG.md, skills/init-workspace/references/BOOTSTRAP_WRITE.md, skills/init-workspace/SKILL.md, skills/init-workspace/references/UPGRADE.md, .changeset/969-secret-scan-canary-prefixes.md
- P5 — Verification: run every obligation validator in the foreground, the
  differential against the base commit in `mktemp -d` scratch, the projection
  regeneration, unit-doc validation, and the repo gate; close the obligations
  and hand off to the owner (validator: `bun scripts/local-gate.mjs --skip-network --jobs 2` prints `PASS`)
  (Implements: S1, S2, S3, S4)
  - Relevant files: docs/fix/969-secret-scan-canary-prefixes/SPEC.md, docs/generated/units.md

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | repository | the scanner owns a closed `RULES` table, a separate `DECLARED_PATH_RULE` declared beside it, and `loadExtraRules` reads `.pi/agentic-workflow.{json,jsonc,json5}` directly; `scanLine`/`scanText`/`scanDiff`/`scanTree` already thread `extraRules` through one pass and `inspect` composes findings | `template/.agentic-workflow/hooks/secret-scan.mjs` (`RULES`, `DECLARED_PATH_RULE`, `loadExtraRules`, `scanLine`, `scanDiff`, `scanTree`, `inspect`) | current at `a5971f46c` | O1, O2, O4 |
| PE-002 | repository | the `secretsScan` section lives in `SECRETS_SCAN_SCHEMA` with defaults `{ extraRules: [] }`, refinement `secretsScanIssues`, and a generated `config.schema.json`; the config contract test asserts the exact defaults object and the composed schema | `packages/agentic-workflow-schema/src/config.ts:603-660,859-868`, `packages/agentic-workflow-schema/test/config-contract.test.mjs:477-505`, `packages/agentic-workflow-schema/scripts/generate-config-schema.mjs` | current at `a5971f46c` | O2, O3, O5 |
| PE-003 | repository | the scanner's payload floors are `PAYLOAD_MIN_LENGTH=12`, `PAYLOAD_MIN_ENTROPY=3.0`, `UNMIXED_MIN_ENTROPY=4.2` with an `entropy()` helper; a declared prefix can reuse them to refuse a token-shaped entry while accepting `FAKE_GITHUB_TOKEN_` (length 18, unmixed entropy 3.57) and refusing `FAKE_GITHUB_TOKEN_run-42` (mixed, length 24, entropy 4.14) | `template/.agentic-workflow/hooks/secret-scan.mjs` (`PAYLOAD_MIN_LENGTH`, `PAYLOAD_MIN_ENTROPY`, `UNMIXED_MIN_ENTROPY`, `entropy`) and computed probe E1 | current at `a5971f46c` | O3, O5 |
| PE-004 | repository | the journal redactor's `CREDENTIAL_SHAPE_KINDS` parity with the scanner's closed `RULES` is pinned by its suite, so the canary rule must stay outside `RULES` like `DECLARED_PATH_RULE` (IR11) | `packages/agentic-workflow/src/credential-shapes/index.mjs`, `packages/agentic-workflow/test/journal.redact.test.mjs` | current at `a5971f46c` | O4 |
| PE-005 | repository | the hooks README owns the "The declared level: what this scan is, and what it is not" subsection; init-workspace's `BOOTSTRAP_WRITE.md` step 13 owns the secret-storage consent and the `secretsScan` mention; `docs/workflow/CONFIG.md` owns the `secretsScan` row | `template/.agentic-workflow/hooks/README.md:181-190`, `skills/init-workspace/references/BOOTSTRAP_WRITE.md:226-246`, `docs/workflow/CONFIG.md:88` | current at `a5971f46c` | O6 |
| PE-006 | repository | the end-to-end consumer case pattern already exists for #937: `config set secretsScan.extraRules` through the real CLI then the shipped scanner over a real fixture emits the configured finding | `packages/agentic-workflow/test/config-cli.test.mjs:526-565` | current at `a5971f46c` | O2, O5 |
| PE-007 | tool-behaviour | the resolved universal CLI is the canary `5.1.0-canary.20261214.1` (the `5.0.2` pin in `RUNNER.md` is not published; `bunx @gtrabanco/agentic-workflow@canary runner resolve --json` answered `{"source":"bunx","argv":["bunx","@gtrabanco/agentic-workflow@5.1.0-canary.20261214.1"],...}`), and its `ceremony roadmap` exposes `read/list/row-upsert/settle/check` — no `fixrow` op — while `roadmap fixrow` exists in the legacy service and `row-upsert` dispatches to the fix arm when the unit folder is a fix | `bunx @gtrabanco/agentic-workflow@canary runner resolve --json` and `help ceremony` at that pin (read this session) | current at `a5971f46c` | O7 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, S2 | with `secretsScan.canaries: ["FAKE_GITHUB_TOKEN_"]`, a tracked line carrying `FAKE_GITHUB_TOKEN_run-42` is a `secret-canary-match` finding naming the file:line and rule, never the value, exit 1 in both range and whole-tree modes through both the module/CLI suite and the template runner suite | P3 | P3 | execute-phase | `bun test scripts/secret-scan.test.mjs` exits 0 AND `bash template/.agentic-workflow/hooks/tests/test-secret-scan.sh` exits 0 | E lines with both suite readouts and the red run at the P2 commit | verified |
| O2 | S1, AC2 | an absent `canaries` key is zero behavior change (undeclared canary-shaped lines pass) and a broken list shape (non-array, non-string, empty, overlong, whitespace) is a declared refusal — config validation issue naming `canaries[i]` and scanner usage exit 2, never silent | P3 | P3 | execute-phase | `bun test packages/agentic-workflow-schema/test/config-contract.test.mjs` exits 0 AND `bun test scripts/secret-scan.test.mjs` exits 0 | E lines with both suite readouts | verified |
| O3 | S1, AC3 | no canary value enters config or tree: a declared entry that clears the scan's payload floors (looks like a full high-entropy token) is refused at the schema boundary (`canaries[i]`) and by the scanner loader (usage exit 2), while the prefix `FAKE_GITHUB_TOKEN_` is accepted | P3 | P3 | execute-phase | `bun test packages/agentic-workflow-schema/test/config-contract.test.mjs` exits 0 AND `bun test packages/agentic-workflow/test/config-cli.test.mjs` exits 0 | E lines with both suite readouts and the refused-`config set` receipt | verified |
| O4 | S1, AC4, IR11 | `RULES` stays byte-identical and the canary rule is declared beside it (`secret-canary-match` not in `RULES`); the journal redactor's `CREDENTIAL_SHAPE_KINDS` parity suite stays green — no second credentials vocabulary | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/journal.redact.test.mjs` exits 0 | E line with the parity suite readout | verified |
| O5 | S1, AC4 | the unified config schema publishes `secretsScan.canaries` (default `[]` beside `extraRules`), `config.schema.json` is regenerated from the same descriptors, and the CLI→scanner chain proves the key has a real consumer | P3 | P3 | execute-phase | `bun run --cwd packages/agentic-workflow-schema check:config-schema` exits 0 AND `bun test packages/agentic-workflow/test/config-cli.test.mjs` exits 0 | E lines with the schema check and CLI suite readouts | verified |
| O6 | S3, S4 | the hooks README's declared-level section carries the canary honesty line verbatim; init-workspace offers `secretsScan.canaries` only when the project declares canary use in its charter/config round (default off, no key on no); `docs/workflow/CONFIG.md` documents the key; the changeset lints clean | P4 | P4 | execute-phase | `rg -c 'canary matching is exact-prefix on declared shapes, not semantic secret detection' template/.agentic-workflow/hooks/README.md` matches 1 AND `bun scripts/lint-changeset.mjs .changeset/969-secret-scan-canary-prefixes.md` exits 0 | E line with the rg count, lint output and the init-workspace diff citations | verified |
| O7 | S1, S2, S3, S4, PE-007 | no regression: the existing scanner suite cases, config contract suite, crate config suite and both runtimes stay green; the index row is written through a roadmap writer and the generated projection is current; the repo gate passes | P5 | P5 | execute-phase | `bun scripts/local-gate.mjs --skip-network --jobs 2` prints `PASS` | G line with the gate result and E line with the differential table | verified |

## Acceptance criteria

- **AC1 (S1, S2)** — with `secretsScan.canaries: ["FAKE_GITHUB_TOKEN_"]`, a
  tracked line carrying `FAKE_GITHUB_TOKEN_run-42` is a
  `secret-canary-match` finding naming the rule and the file:line, never the
  value, exit 1 in both runners (`scripts/secret-scan.test.mjs` and
  `template/.agentic-workflow/hooks/tests/test-secret-scan.sh`), in range and
  whole-tree modes (O1).
- **AC2 (S1)** — an absent `canaries` key is zero behavior change, and a broken
  list shape is a declared refusal — config validation reports
  `secretsScan.canaries` / `canaries[i]` and the scanner exits 2 naming the
  file — never a silent skip (O2, O5).
- **AC3 (S1)** — no canary *value* ever enters config or tree: a declared entry
  that looks like a full high-entropy token (clears the scan's payload floors)
  is refused by a test at both the schema/config boundary and the scanner
  loader, while a bare prefix like `FAKE_GITHUB_TOKEN_` is accepted (O3).
- **AC4 (S1, S3, S4)** — the `secretsScan` config vocabulary extends without a
  second credentials vocabulary (`RULES` and the journal redactor's kind set
  stay in parity, IR11); `init-workspace` offers the key only when the project
  declares canary use and writes nothing on no; the hooks README's "what this
  scan is not" carries the canary honesty line; `docs/workflow/CONFIG.md` and
  the changeset are current (O4, O5, O6).
- **AC5 (regression)** — every pre-existing secret-scan case, config contract
  case, config CLI case and the repository gate stay green at the unit head
  (O7).

## Triaged steps

> Verbatim from `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261214.1 unit-route --triage 969-secret-scan-canary-prefixes` after the doc was cut:

```text
TRIAGE — 969-secret-scan-canary-prefixes (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/969-secret-scan-canary-prefixes
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/969-secret-scan-canary-prefixes/ (charter → docs/fix/969-secret-scan-canary-prefixes/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 969-secret-scan-canary-prefixes P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/969-secret-scan-canary-prefixes/status.md then dispatch_relay(packet: ".agentic-workflow/relays/969-secret-scan-canary-prefixes", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review
```

## Findings

No OPEN row: this unit runs the owner's local inline apply workflow (no
`review-change`, no `audit-pr`); the owner is the external verifier.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-15, the request, verbatim:
  ```
  Apply to this repository: issue #969
  ```
- **L2** — 2026-12-15, the issue body as filed, verbatim (source:
  `gh issue view 969 --json body`):
  ```
  ## Author

  Gabriel Trabanco (repo owner) — owner-approved registration 2026-12-14; ties Custodian's canary-token plan (gtrabanco/custodian#10) to this repo's pre-push scan. #937 already owns the declarative `extraRules` extension key for custom secret shapes — this issue is the canary-shaped consumer of that key, registered separately so neither issue blocks the other.

  ## Summary

  Custodian will seed unique fake secrets (`FAKE_GITHUB_TOKEN_<run-id>`-shaped, run-unique, valid nowhere) into every agent run's environment; a canary value appearing in any output is deterministic exfiltration evidence. Sessions this workflow drives do pushes; the push-range scan is the natural first alarm line for a canary that reached tracked content. Nothing here seeds canaries (Custodian's F4 job) — this issue only makes the scan able to *recognize* them.

  ## Scope (configurable)

  1. **`secretsScan.canaries`** (new optional key under #937's `secretsScan` section, or its final config-policy name): a project-declared list of canary *prefixes* (never full values — the scan matches the shape `^FAKE_GITHUB_TOKEN_` etc., so the list contains no secret material at all), entropy/length floors inherited from the scan's existing payload floors.
  2. **Finding rule**: a line matching a declared canary prefix is a typed finding (`secret-canary-match`) — fail-closed, same exit semantics as the other rules; the finding names the rule and the file:line, never the value.
  3. **Default off, seeded by init-workspace on consent**: the scaffold's `.env.example`-style seeding is Custodian's to do; `init-workspace` only offers the key when the project declares canary use in its charter/config round. No key, no consumer, no ship — the #427 rule.
  4. **Doc honesty**: the hooks README's "what this scan is not" (from #937) gains one line — canary matching is exact-prefix on declared shapes, not semantic secret detection.

  ## Acceptance draft

  - AC1: with `secretsScan.canaries: ["FAKE_GITHUB_TOKEN_"]`, a tracked line carrying `FAKE_GITHUB_TOKEN_run-42` is a `secret-canary-match` finding in both runners (`scripts/secret-scan.test.mjs` and `tests/test-secret-scan.sh`).
  - AC2: absent key → zero behavior change; broken list shape → declared degradation, never silent.
  - AC3: no canary *value* ever enters config or tree — the prefix-only rule is pinned by a test that fails if a declared entry looks like a full high-entropy token.
  - AC4: #937's config round vocabulary extends without a second credentials vocabulary (IR11).

  Automatically written using an AI.
  ```
- **D1** — 2026-12-15, routing decision recorded before any target-surface
  byte: `local-minimal` — `ceremony tier classify --paths
  packages/agentic-workflow-schema,packages/agentic-workflow,template/.agentic-workflow/hooks,skills/init-workspace,docs/workflow/CONFIG.md`
  answered `tier: standard` (a `standard`/`high` tier disqualifies one-shot),
  the change is an additive config/scanner surface the owner ordered inline, and
  the owner is the external verifier; no design decision is pending.
- **D2** — 2026-12-15, unit-only decisions: the canary rule id
  `secret-canary-match` is declared beside `RULES` (never inside it, preserving
  the journal redactor parity, IR11); the prefix-only floor reuses the
  scanner's payload constants (`PAYLOAD_MIN_LENGTH=12`,
  `PAYLOAD_MIN_ENTROPY=3.0`, `UNMIXED_MIN_ENTROPY=4.2`) without the placeholder
  exemption so `FAKE_GITHUB_TOKEN_` is accepted and `FAKE_GITHUB_TOKEN_run-42`
  is refused; config and scanner carry the same refinement rule (the scanner
  cannot import the crate, #552); exact-prefix matching is literal at a token
  boundary and the finding never echoes the matched value.
- **P1** — 2026-12-15, unit doc cut with embedded planning ledgers, acceptance
  criteria and computed risk tier; triage block pasted after running
  `unit-route --triage`; Fixes row written through `ceremony roadmap
  row-upsert` (local-override writer, CAS `--expect`) · `98ba96dc6`.
- **E1** — 2026-12-15, prefix floor probe: `bun -e` entropy probe ·
  exit 0 · `FAKE_GITHUB_TOKEN_` length 18 entropy 3.57 (allowed, unmixed below
  4.2) vs `FAKE_GITHUB_TOKEN_run-42` length 24 entropy 4.14 (mixed ≥ 3.0,
  refused) and `ghp_...` length 44 entropy 5.19 (refused) — the shared payload
  floors classify the prefix without a new threshold.
- **E2** — 2026-12-15, P2 red run at `8c314e85b` (observed before
  implementation): `bun test scripts/secret-scan.test.mjs` · exit 1 ·
  `SyntaxError: Export named 'CANARY_RULE' not found`;
  `bash template/.agentic-workflow/hooks/tests/test-secret-scan.sh` · exit 1 ·
  28 cases, 4 failures (canary finding and broken-shape refusal);
  `bun test packages/agentic-workflow-schema/test/config-contract.test.mjs` ·
  exit 1 · 2 fail (#937 defaults, #969 prefix-only); `bun test
  packages/agentic-workflow/test/config-cli.test.mjs -t '969'` · exit 1 —
  justifies: every requested rule has a failing check before the code exists.
- **E3** — 2026-12-15, P3 green: `bun test scripts/secret-scan.test.mjs` ·
  exit 0 · 54 pass, 0 fail; `bash
  template/.agentic-workflow/hooks/tests/test-secret-scan.sh` · exit 0 ·
  28 case(s), 0 failure(s) — O1.
- **E4** — 2026-12-15, schema suites: `bun test
  packages/agentic-workflow-schema/test/config-contract.test.mjs` · exit 0 ·
  33 pass, 0 fail; `bun run --cwd packages/agentic-workflow-schema test` ·
  exit 0 · 1226 pass, 0 fail across 66 files — O2, O3.
- **E5** — 2026-12-15, consumer and parity suites: `bun test
  packages/agentic-workflow/test/config-cli.test.mjs` · exit 0 · 26 pass,
  0 fail (the #969 case writes the key through the CLI, gets the scanner's
  `secret-canary-match` and refuses a token-shaped declaration byte-unchanged);
  `bun test packages/agentic-workflow/test/journal.redact.test.mjs` · exit 0 ·
  37 pass, 0 fail — O3, O4, O5.
- **E6** — 2026-12-15, documentation and release checks: `bun run --cwd
  packages/agentic-workflow-schema check:config-schema` · exit 0 ·
  `config.schema.json: current`; `bun scripts/lint-changeset.mjs
  .changeset/969-secret-scan-canary-prefixes.md` · exit 0 · `ok
  969-secret-scan-canary-prefixes.md`; `rg -c 'canary matching is
  exact-prefix on declared shapes, not semantic secret detection'
  template/.agentic-workflow/hooks/README.md` → 1 — O5, O6.
- **E7** — 2026-12-15, differential against base `a5971f46c` in `mktemp -d`
  scratch (removed after): the shipped scanner run over seven fixtures (clean
  range, credential leak, extraRules house shape, declared-secrets tracked,
  absent-canaries no-op, malformed extraRules, whole-tree stale allowlist) is
  **7/7 byte-identical** in stdout/stderr/exit; the schema contract's validation
  over unaffected sections + `secretsScan.extraRules` is **20/20 identical** with
  the declared difference only `secretsScan.defaults` gaining `canaries: []` —
  O7 (differential).
- **E8** — 2026-12-15, state writers: `ceremony roadmap row-upsert` (local
  working-tree override; the resolved canary lacks `--expect`/`fixrow`) wrote
  the Fixes row `upserted: true · status planned`; `docs-generate` · exit 0 ·
  `Files: 1 written · Roadmap: docs/ROADMAP.md — updated`; `docs-generate
  --check` · exit 0 · `verdict: PASS`; `roadmap-settle` · exit 0 · 370 unit
  docs checked, 0 violations — O7 (state).
- **E9** — 2026-12-15, plan validators: `unit-doc 969-secret-scan-canary-prefixes
  validate docs/fix/969-secret-scan-canary-prefixes/SPEC.md` · exit 0 ·
  `{"ok": true, "violations": []}`; `phase-lint .../SPEC.md` · exit 0 · 5/5
  phases PASS; `scaffold-contract authoring .../SPEC.md` · exit 0 ·
  `ACCEPTANCE MATCH / SCAFFOLD OK`; `unit-lineage --unit
  969-secret-scan-canary-prefixes --stage plan` · exit 0 · `LINEAGE OK —
  lane-era (triage block re-derives) · obligations declared (7) · stage plan`.
- **P2** — 2026-12-15, RED canary corpus landed alone and observed failing ·
  `8c314e85b`; test path assertion aligned in its own commit · `6e682137e`.
- **P3** — 2026-12-15, `secretsScan.canaries` + `secret-canary-match` in the
  schema (refinement + regenerated `config.schema.json`) and the scanner
  loader/matcher · `f81d1474b`.
- **P4** — 2026-12-15, documentation currency: hooks README honesty line and
  canary paragraph, `docs/workflow/CONFIG.md` row, init-workspace offer
  (BOOTSTRAP_WRITE step 13, SKILL bullet, UPGRADE), changeset · `26e52c011`;
  generated projection + fix row summary · `c00987e7c`.
- **D3** — 2026-12-15, base-red repair: the first gate run failed on
  `scripts/reading-coverage.test.mjs` because `docs/audits/3-2026-12-15.md`
  landed on main unrowed; the ledger row was added at the full depth read this
  session (unit 926 D2's precedent), never by editing the assertion,
  and the init-workspace SKILL summary was trimmed to stay inside its 7895
  context ceiling while keeping the canary offer named there.
- **E10** — 2026-12-15, base-red repair checks: `bun test
  scripts/reading-coverage.test.mjs` · exit 0 · 6 pass, 0 fail;
  `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` ·
  exit 0 · `PASS context budgets: 39 skills`.
- **P5** — 2026-12-15, branch pushed and PR #999 opened against `main` with
  `Closes #969` (pre-push gate PASS — 21 step(s) in 859 s); the Fixes row was
  flipped to `done · [#999](https://github.com/gtrabanco/agentic-workflow/pull/999)`
  through the roadmap writer with CAS and the projection regenerated.
- **G1** — 2026-12-15, `bun scripts/local-gate.mjs --skip-network --jobs 2` ·
  exit 1 · attempt 1 stopped at root-suite on the base red
  `scripts/reading-coverage.test.mjs` (`docs/audits/3-2026-12-15.md` unrowed);
  repaired at D3, no assertion changed.
- **G2** — 2026-12-15, `bun scripts/local-gate.mjs --skip-network --jobs 2` ·
  exit 1 · attempt 2 reached `crate-suite-node` (1021 s) and exited 1 under a
  box load of ~12; the same leg re-run alone with
  `bun run test:node -- --bail --jobs 4` in `packages/agentic-workflow` ·
  exit 0 · every suite PASS (including `config-cli.test.mjs` and
  `journal.redact.test.mjs` under node); no assertion failed.
- **G3** — 2026-12-15, `bun scripts/local-gate.mjs --skip-network --jobs 2` ·
  exit 0 · `local-gate: PASS — 18 step(s) in 857s` at the unit head (offline
  subset; the 7 network steps are disclosed, never counted as run) — O7.

## Next

PR [#999](https://github.com/gtrabanco/agentic-workflow/pull/999) is open
against `main` with `Closes #969`; handed off to the owner as the external
verifier — the implementation, the closed obligations ledger (O1–O7 verified)
and the verification block are ready for the verdict; no self-approval.

## References

- Issue [#969](https://github.com/gtrabanco/agentic-workflow/issues/969) — the
  owner-authored scope and the four acceptance drafts.
- PR [#962](https://github.com/gtrabanco/agentic-workflow/pull/962) / issue
  [#937](https://github.com/gtrabanco/agentic-workflow/issues/937) — the
  `secretsScan` section, `extraRules`, the declared scan level and the Secrets
  `.gitignore` section this unit extends.
- `docs/features/937-secret-scan-declarative-basic-level/SPEC.md` — the prior
  unit's decisions (the rule beside `RULES`, scanner reads config directly).
- `template/.agentic-workflow/hooks/README.md` §Push-range secret scan — owner
  of the scan's declared level.

## Branch

`fix/969-secrets-scan-canaries`

## Depends on

`937-secret-scan-declarative-basic-level` (merged at `03c8cf09d`, PR #962) —
satisfied.

## Regression scope

| Scenario / previously-working behaviour | Test/command that verifies it |
|---|---|
| An absent `secretsScan.canaries` key changes nothing: canary-shaped tracked lines pass as before, existing extraRules/base behavior stays identical | `bun test scripts/secret-scan.test.mjs` (absent-key and pre-existing cases) |
| The shipped closed `RULES` table and journal-redactor kind parity stay one-for-one (IR11) | `bun test packages/agentic-workflow/test/journal.redact.test.mjs` |
| Existing `secretsScan.extraRules`, config defaults, `config set`/validate and the generated schema stay compatible except for the declared `canaries: []` default | `bun test packages/agentic-workflow-schema/test/config-contract.test.mjs` and `bun test packages/agentic-workflow/test/config-cli.test.mjs` |
| The template hook runner still forwards argv/exit and the existing scan suite stays green | `bash template/.agentic-workflow/hooks/tests/test-secret-scan.sh` |
| The repository gate, docs projection and roadmap stay green at the head | `bun scripts/local-gate.mjs --skip-network --jobs 2` and `docs-generate --check` |
