# External verify — 2026-11-29

Full verdict, once: no `EXTERNAL VERIFY` block existed in this unit dir and PR
[#765](https://github.com/gtrabanco/agentic-workflow/pull/765) carries no review
verdict (zero reviews, zero comments), so no correction landed since a prior
receipt. Target bound: this unit (`docs/fix/763-git-identity-guard-hardening/`),
base `origin/main`, head = the PR's branch tip; the PR body is the free-text
intent and selects the target only — no check below was waived.

Read-only run: no commit, no push, no branch, no forge mutation, no edit to any
file the change ships. Every mutation-path probe ran in `mktemp -d` scratch under
`/tmp` (removed at close). One verification-mechanics incident occurred and is
disclosed as **V1** below — disclosed, cleaned, named in the verdict.

EXTERNAL VERIFY — base: a1f076c64d90023e7b713970d0842b3544095048 · head: 2d1a3ed44b3ee4bb0cac797a377eee0472be1ac8
Blockers: 5 (change) + 1 verification-mechanics (V1, disclosed & cleaned) — **B1** `packages/pi-agentic-workflow/src/extension/index.ts:718` × `src/guards/git-identity.ts:604,618`: the shipped path can never consume a persisted consent (the extension is the only call site and always declares `origin: "agent"`, while the grant is consulted only for `origin === "operator"`), so the ask-once behavior became ask-every-time with a false permanence promise. *Reproducer:* extension-shaped wiring probe (ask mode, interactive, persistent store) — three identical `git config user.name` writes: head prompts 3×, re-mints 3×, prints "approved … for this project from now on" each time; base prompts once (calls 2–3 silent). Second-write variant shaped like the unit's own case: base → `host.approved` called 1×, answered by the grant, no prompt; head → `host.approved` called 0×, `second.remembered=["local:user.name"]`, prompt shown again. Survivors of the old truth: `packages/pi-agentic-workflow/README.md:718` ("so the same question is never asked twice", untouched bytes, false in production) and `src/guards/git-identity.ts:580` ("an interactive one asks once and remembers the answer for this project" — inside the very docstring this change rewrote, unqualified for the default `agent` origin). Masking: `test/git-identity-guard.test.mjs:404` builds `second = { ...host(), approved, asks: [] }`, so `confirm` pushes into the inner `host()` closure array while the assertion reads the shadowed `second.asks` — the case titled "an interactive approval is remembered and never asked twice" passes at head without observing the second prompt (base passed for the right reason). *Base-vs-head:* same probe against `git archive origin/main` sources in scratch (above). *Smallest action:* either declare operator provenance on the human-present dialog path (per D2's own "answering the dialog *is* the operator request") while headless stays `agent`, or re-scope README:718, `git-identity.ts:580` and the notify text to the new truth and repair the shadowed assertion so the case observes the re-ask → `/aw-local-apply`. **B2** `docs/ROADMAP.md:251` — the intake row `#763 | git-identity-guard-harden | pending | … must be closed` survives beside the new `done · #765` row at `docs/ROADMAP.md:282`; 84 rows / 83 distinct issues, so #763 is the table's only duplicate. *Reproducer:* `sed -n '249,336p' docs/ROADMAP.md | grep -oE '^\| \[#[0-9]+\]' | sort | uniq -c` → `2 | [#763]`, every other issue 1. *Base-vs-head:* base carried exactly one #763 row (the pending one, true then); head's second row made it a lie. *Smallest action:* settle/remove the pending intake row so the table carries one #763 row → `/aw-local-apply`. **B3** `docs/fix/763-git-identity-guard-hardening/SPEC.md:225` (obligation **O9**) — required-evidence "the cut-head corpus passes with additions only (`git diff` additions-only receipt)" and the claim "No existing write row changes classification" do not reproduce: `git diff --numstat origin/main..HEAD -- packages/pi-agentic-workflow/test/git-identity-guard.test.mjs` = **126 insertions / 11 deletions** (two store cases gain the `operator` argument; M7's allow-listed `user.name` row moved to M7a with the verdict inverted — the inversion the unit itself records under *Known deviations* and `decisions.md` D1). *Base-vs-head:* at `a1f076c64` that diff is empty and M7 asserted the escape (`allow: ["user.name"]` passing under `deny`). The row's validator (guard suite exits 0) re-ran green here; its stated outcome does not reproduce. *Smallest action:* re-scope O9 to name the one inverted row and the two argument additions, citing the `path-protection-records@1` justification rows — or record a dated disposition → `/aw-local-apply`. **B4** `SPEC.md:149-151` (AC1) claims `HATCH-1`…`HATCH-3` "emit the hook body, **run it against a fixture range, and assert the hatch exits 1** on a misattributed commit and 0 on a clean one". Observed: HATCH-1/HATCH-2 (`scripts/push-identity-check.test.mjs:363-380`) assert body text and index order only; HATCH-3 (`:382-397`) spawns `push-identity-check.mjs` directly with `--head` — no hook, no `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE`; the only hook-executing cases (`scripts/local-gate.test.mjs:1005-1058`) run it against a pass-through stub (`local-gate.test.mjs:68`, `process.exit(0)`), so **no suite case drives the emitted hook with a failing identity check to `exit 1`**. *Base-vs-head:* SPEC.md/AC1 did not exist at base; the hook's runtime behavior itself was verified end-to-end by this run's own probe (see Evidence). *Smallest action:* correct AC1's check sentence to what the cases do, or add a hook-execution case whose identity stub fails → `/aw-local-apply`. **B5** `SPEC.md:160-162` (AC4) says the mismatch case "asserts a non-zero exit and a refusal **on stderr**"; `scripts/identity-resolved.mjs:192` prints the refusal on **stdout** (stderr carries only usage/config-error lines, `:102-140`), and RESOLVED-2 (`scripts/identity-resolved.test.mjs:68-77`) matches `${stdout}${stderr}` and never requires stderr. *Reproducer:* mismatch fixture → exit 1 with `IDENTITY RESOLVED — failed…` entirely on stdout, stderr empty (stdout is the FEEDBACK contract's machine receipt, so the implementation is right and the SPEC sentence is wrong; AC4 also names RESOLVED-1…4 while the suite carries RESOLVED-5). *Base-vs-head:* AC4 did not exist at base. *Smallest action:* fix the AC4 check sentence (stdout/combined) → `/aw-local-apply`. **V1** (verification mechanics, disclosed & cleaned) — my first probe's emitter wrote the hook body to an untracked file `x` (3946 B, 12:16) in the live worktree root (argv-index bug in my own emitter, not a command the change ships). Disclosed, removed immediately; `git status --short` and `git diff` empty after, HEAD unchanged `2d1a3ed44`, no hook, config or ref touched, no emitted hook ever installed on a live checkout; all later mutation probes ran in `/tmp` scratch.
Advisories: 6 — **A1** `docs/workflow/CONFIG.md:193`: the guard-reference cell still narrates only "the consent store remembers the answer", with no `origin` qualifier; prose in another doc's normative table, the cell's literal claims remain true, no gate reads it — add the qualifier when that row is next touched → `/aw-local-apply`. **A2** `scripts/local-gate.mjs:951-966,969-972`: with neither `bun` nor `node` on PATH a ranged push now refuses even under the hatch, where base exited 0 at the hatch — fail-closed reading of S2, out-of-domain for a repo that requires a runtime; HATCH-3's "clean range still publishes" holds only on a runtime-present host. **A3** the machine-local installed hook (`…/.git/hooks/pre-push`, 4830 B, Nov 28 13:38) predates head (emitted body 5542 B): until `bun scripts/local-gate.mjs --install-hook` is re-run on this checkout, S2 is not in force for its own pushes — uncommitted state, reinstall path already documented in AGENTS.md. **A4** pre-existing reds, identical both sides: root suite `scripts/findings-corpus.test.mjs` 16 pass / 1 fail at head **and** at a clean `origin/main` copy in scratch (same case); pi package 6 provider/embedding failures (`embed-profile-default-on` + `embed-profile-e2e`: 24 pass / 6 fail at head and at base scratch after `bundle:skills`). **A5** `scripts/push-identity-check.mjs` prints `repair (never automatic):` twice (`renderResult` + `REPAIR_LINES[0]`) — reproduced in this run's hook probe, present at base (script untouched), already recorded as D5 in `decisions.md`. **A6** `SPEC.md` **S5/S6/S7** carry no `(Implements: S#)` task tag and no dated disposition; their content is mapped (S5 → the Specs preamble's R-mapping, S6 → the unit's repair, S7 → `## Depends on`) and no named need is dropped — tag them or record a disposition so completeness is met by artifact, not inference.
Sibling sweep: list — old-truth survivors `packages/pi-agentic-workflow/README.md:718` and `packages/pi-agentic-workflow/src/guards/git-identity.ts:580,618` (B1), `docs/ROADMAP.md:251` (B2), `docs/workflow/CONFIG.md:193` (A1); clean elsewhere: `docs/workflow/GIT_IDENTITY_HARDENING.md:160-165` carries the new "check runs before the hatch" truth, no doc or skill still claims the hatch skips everything (AGENTS.md has no `SKIP_LOCAL_GATE` narration), the hook's closing advice at `local-gate.mjs:991` stays true in the only path that reaches it (no proven base), and every other `SKIP_LOCAL_GATE` mention outside this unit is a dated receipt of a past push.
Completeness: **S1–S4 resolved** — P1–P7 each carry `(Implements: S1|S2|S3|S4)` and every validator re-ran green here (guard 62/0, push-identity 23/0, identity-resolved 5/0, local-gate 66/0, release-workflows 28/0, identity-hook-parity 15/0, git-config-writes 10/0, `docs-generate --check` PASS, `version-parity-content` PASS, root suite 149 PASS / 1 pre-existing FAIL, pi package 1194 pass / 6 pre-existing fails, `tsc` clean); S5–S7 mapped but untagged → A6. Obligations: O1–O8 and O10 `verified` with their validators re-running green (O3 additionally code-checked: the drop predicate skips only `step.tests`, and `push-identity`/`identity-resolved` are `tests: false`, `network`-absent); **O9's stated outcome does not reproduce → B3**; no `planned`/`in-progress`/blank/`deferred` row.
Spot check: `bun test scripts/push-identity-check.test.mjs` → match (observed 23 pass · 0 fail, equals reported E1).
Verdict: NEEDS-DECISION (B1, B2, B3, B4, B5; V1 disclosed and cleaned)

## Evidence — command: observed result

| command | observed |
|---|---|
| `bun test scripts/push-identity-check.test.mjs` | exit 0 · 23 pass, 0 fail (equals E1; rerun as the spot check) |
| `bun test packages/pi-agentic-workflow/test/git-identity-guard.test.mjs` | exit 0 · 62 pass, 0 fail (equals E2) |
| `bun test scripts/identity-resolved.test.mjs` | exit 0 · 5 pass, 0 fail (equals E3) |
| `bun test scripts/local-gate.test.mjs` | exit 0 · 66 pass, 0 fail (equals E4) |
| `bun test scripts/release-workflows.test.mjs` · `identity-hook-parity` · `git-config-writes` | 28/0 · 15/0 · 10/0 (equals the PR's regression rows) |
| `bun scripts/identity-resolved.mjs --root .` | exit 0 · `ok: Gabriel Trabanco Llano <1969593+gtrabanco@users.noreply.github.com> (file:/home/agent/.gitconfig)` (equals E5) |
| `bun scripts/docs-generate.mjs --check` | exit 0 · PASS, fixed point (equals G4) |
| `bun scripts/local-gate.mjs --only version-parity-content --skip-network` | exit 0 · PASS (equals G3) |
| `node scripts/run-root-suite.mjs` | exit 1 · **149 PASS / 1 FAIL** = `scripts/findings-corpus.test.mjs` (equals G1); base copy in scratch → same case 16 pass / 1 fail |
| `cd packages/pi-agentic-workflow && bun run test` | 1194 pass, 6 fail (equals G2); the 6 reproduced identically at base in scratch |
| `bun run --cwd packages/pi-agentic-workflow build` | exit 0 · `tsc` clean (the PR's type-check claim) |
| own probe — emitted hook end-to-end (scratch repo, local bare remote, `enforce: push`) | head: misattributed push **under the hatch** → exit 1, `PUSH IDENTITY — failed: 1 of 1`, remote kept at base; clean push under the hatch → exit 0, `SKIPPED … (the push-range identity check already ran)`, remote advanced. Base (same harness, `git show origin/main:scripts/local-gate.mjs` emitted): misattributed push under the hatch → **exit 0, remote advanced** (the defect S2 closes, absent at head) |
| own probe — guard verdict battery (deny × allow-list × origin, 26 checks) | 26 PASS / 0 FAIL (deny blocks before the store is read, non-identity keys still pass, agent origin cannot consume/mint, operator origin answers, legacy bare-array grant answers nothing) |
| own probe — consent store origin rules | agent cannot mint (no write), operator mints with `requestedBy`, agent read refused, corrupt store answers nothing |
| own probe — identity-resolved CLI | mismatch → exit 1 + printing refusal (stdout) + repair block; split resolution (`GIT_AUTHOR_NAME` env vs config) → exit 1 naming `git var …`; match → exit 0 `ok:`; no profile → exit 0 `skipped:`; `--bogus` → exit 2 usage; `--root` (valueless) → exit 2 usage; `--help` → exit 0 (no explicit option silently ignored) |
| own probe — consent lifecycle base-vs-head | see B1 |

## How the claims were judged

- S2/AC1 was **not** trusted on the suite's text assertions (B4): the hook was
  driven for real in scratch, both directions, against a copy of `origin/main`.
- S1/S3 were re-derived from the issue's own wording (deny beats the allow-list
  *and* the store; a persisted grant cannot answer an agent-origin write; a
  caller that forgets an origin defaults to `agent`) rather than re-running only
  the writer's cases.
- S4 was re-derived from R4's two spellings and the AC4 sentence, including the
  `--show-origin --get-all` vs `git var` split and the option-handling paths.
- Base-side proof used `git archive origin/main` into `/tmp` scratch (committed
  never); scratch removed at close.

## Addendum — 2026-11-29 — correction batch (owner order)

Owner instruction, verbatim: "Apply to this repository: triage and fix those that
deserve to fix but understand the context before fix and check you haven't broke
another different thing, if you have done, start the loop again until you fixed
full symbol/related stuff"

Resolved against the receipt above: one correction batch, every blocker folded or
grounded, triage of A1–A6. **Blockers after the batch: 0 open (B1–B5 folded,
V1 was already disclosed and cleaned).** The verdict above stands pending the
owner's delta recheck; the batch was written first as its frozen-failure corpus
(observed red, then fixed):

- **B1 folded (commit `1d5d6bd38`)** — the rule (S3/AC3 + decisions D2) stays: a
  persisted grant never answers an `agent`-origin write, and the extension keeps
  declaring `agent` (making it `operator` would re-open the escape). The three
  claims move instead: `README.md:718` now says the grant answers the next write
  the **operator** drives; the guard docstring scopes "asks once" to an
  operator-origin write; the notify reads "recorded with operator provenance;
  only a write you drive yourself is answered by it" (the `/approved/` assertion
  at `test:685` untouched and green). The masked case declared the origin its
  title implies and stopped shadowing the array `confirm` writes — **red 61/1 at
  the pre-batch tree (`2d1a3ed44`)**, green 62/0 with the fix; `ORIGIN-2` now pins
  the interactive agent re-ask (grant present, `asks.length === 1`). Decisions
  `D6` records the choice.
- **B2 folded (commits `887ec170f` → `604199310`)** — the new live-index case
  landed **red first (9/1, `duplicate Fixes rows (issue keys): 763`)**; then
  `runner roadmap fixrow` (CAS, before `18a14d1e` → after `70366cfb`) rewrote the
  intake row to the unit's registration at its position, and the now-duplicate
  line was deleted with decisions `D7`'s ground (the Fixes writer ships no remove
  operation; docs-generate never appends or removes fix rows; removal is prose
  convention — `docs/LOGS.md` unit 319, unit 100's mechanical precedent). The
  hand deletion is disclosed here and in `D7`. Green 10/0; `docs-generate
  --check`, `roadmap-settle`, `roadmap check` all PASS; one `#763` row remains.
- **B3 folded (commit `7d9bacd6e`)** — O9's claim now names the one inverted row
  (M7 → M7a) and the two `operator`-argument lines; its evidence is the receipt
  `git diff --numstat origin/main..HEAD -- … → 126+/11−` with every named edit
  covered by a `path-protection-records@1` justification row. Validator re-ran
  foreground: guard suite 62/0.
- **B4 folded (commit `562ca7cca`)** — `HATCH-4` installs the emitted body in a
  fixture repo and runs it as git runs it: a failing stand-in checker refuses
  (exit 1, refusal line, no SKIPPED), a passing one lets the hatch stand the rest
  down (exit 0, the SKIPPED notice). **Red against `origin/main`'s body** (hatch
  exit 0, checker never ran — all three assertions fail); green at head,
  suite 24/0. AC1's check sentence now describes what `HATCH-1`…`HATCH-4` do.
- **B5 folded (commit `7d9bacd6e`)** — AC4 now names the refusal where the gate
  prints it (stdout, the machine receipt, matched over `${stdout}${stderr}`) and
  the full `RESOLVED-1`…`RESOLVED-5` set; suite re-ran 5/0 with the mismatch
  probe's refusal entirely on stdout.
- **Advisories** — **A1 fixed** (the `guard-reference@1` cell carries the origin
  qualifier; `config-guards-doc` 5/0, `normative-drift` 24/0, document budgets
  PASS). **A2 no-fix** (ground: fail-closed reading of S2 — a host with neither
  runtime cannot verify attribution; out-of-domain for a repo that requires a
  runtime, and HATCH-3's guarantee is scoped runtime-present). **A3 fixed and
  disclosed**: `bun scripts/local-gate.mjs --install-hook` reinstalled the
  machine-local `pre-push` (4830 → 5542 bytes, byte-identical to `hookBody()` at
  this head, `identity_check` present) — an uncommitted, machine-local state
  change. **A4 no-fix** (base-proven reds, recorded in the unit doc). **A5
  no-fix** (decisions `D5` already owns it). **A6 fixed** (S5–S7 carry a dated
  `wontfix`-as-task-target disposition in `## Specs`).
- **New observation for the owner (not fixed — new findings never earn a cycle):**
  `bin/path-guard --unit docs/fix/763-git-identity-guard-hardening --phase P<n>
  --base origin/main` exits 1 `malformed-declaration` ("the plan declaration
  block is missing") — the unit carries `path-protection-records@1` but no
  `path-protection-plan@1` declaration; 160 of 180 fix units share the state
  (recorded precedent: unit 441's decisions). Identical before and after this
  batch (checked at P2/P4/P5/P7); the records themselves parse clean, including
  the four rows this batch added.
- **Recheck (blocker-limited, foreground):** B1 → guard 62/0 + the three claim
  sites carry the new text; B2 → `index-document` 10/0 + `rg -c '^\| \[#763\]'`
  → 1 + docs-generate/roadmap-settle/`roadmap check` PASS; B3 → diff receipt
  matches the row's stated 126+/11− + guard 62/0; B4 → `push-identity-check`
  24/0 incl. `HATCH-4`; B5 → `identity-resolved` 5/0 (refusal on stdout).
- **Differential (S2 — nothing else broke):** `findings-corpus` 1188/1180 before
  and after; pi package 1194 pass/6 fail before and after (bun), 1193/6 (node,
  same six); crate `doc.query` 19/3, `doc.hybrid` 25/6, `journal.surfaces` 13/1
  identical at `origin/main`; the offline gate's failure set is exactly the two
  base-proven reds (`journal-carrier-check` naming `eb9ba3f6f`'s fragment,
  `root-suite`'s `findings-corpus`), with 4 network steps skipped by flag and 4
  dependents skipped behind them; `machine-ledger-commit: clean (nothing pending)`
  — no gate-created commit. Suites that only gained asked-for cases:
  `index-document` 9→10, `push-identity-check` 23→24.
- **Verification-mechanics disclosure (V1, closed)** — the batch itself produced
  no live-tree side effect beyond the disclosed hook reinstall: no commit, no
  push, no branch, no forge mutation; `git status` shows only the batch's own
  files, and the machine-ledger prelude committed nothing.

Obligations after the batch: O1–O10 all `verified`, every validator re-run in the
foreground (O2's evidence now names `HATCH-1`…`HATCH-4`; O9's evidence re-scoped);
no `planned`/`in-progress`/blank/`deferred` row. Session fragment written through
`journal write` (`20261129T131250Z-fix-763-…-narrative-local.md`).
