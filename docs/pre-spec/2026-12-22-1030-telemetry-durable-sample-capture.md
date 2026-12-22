# pre-spec — 1030 telemetry-durable-sample-capture

```text
pre-spec@1
field | shape | what it holds
id | 2026-12-22-1030-telemetry-durable-sample-capture
request | "--from-issue #1030 — Telemetry: durable sample capture for long-lived hosts (pi-web) — settled-run ledger write + pre-commit reconstructor hook"
shape | feature
elicitor | glm
implementer | glm
same-family | one host session runs the whole lane; no second model family is available in this environment
questions | none — the issue body is its own design brief: verified problem sections A/B/C (with corpus receipts), scope, out-of-scope and 12 acceptance criteria; the wiring-detail decisions route to the design step's batched ask
```

## Checklist (elicitation-checklist@1 — applicable rows, shape feature + any)

| id | field | value | provenance | receipt |
|---|---|---|---|---|
| FEA-01 | user-scenario | Owner-first: the operator of a long-lived host (pi-web, headless runners, cron drivers) reads the JSONL + ledger and can answer what a session spent its time on — turn by turn, tool by tool — and any commit that hook installs carries its own telemetry row. | request | issue §Goal + §C fidelity target ("a reader of the JSONL can answer … the stuck-point use case is the acceptance bar") |
| FEA-02 | non-goals | Named in the issue: no host-specific shutdown handling, no `tier-cost@2` grammar/columns change, no re-attribution of existing `unit: null` rows, no pre-push/gate widening, no timing mechanism beyond listeners the unit wires. | request | issue §Out of scope (five bullets) |
| FEA-03 | observation | Commands named: `runner telemetry reconstruct write` (hook body), `git show --stat` (AC2), `runner telemetry query` (attribution), sibling suites red-first; ACs verified by the S/D lines below. | request | issue §Acceptance criteria (12 rows) |
| ANY-01 | lane-collision | No competing lane on the telemetry surfaces: every unit that ever touched them (383/504/855/947/976/624/690/623/727) reads `done` in the roadmap index; #1029 (runner in-process seam, adjacent file surface) closed 2026-12-21. batch-scheduler refuses this repo (>100 open lanes, env state) — collision checked by name instead. | repository | `rg status docs/ROADMAP.md` 2026-12-22; `runner batch-scheduler --no-state` → `BATCH-PLAN REJECTED — batches[0].lanes exceeds 100` |
| ANY-02 | reversibility | Reversible by reverting its own diff: all changes are additive code + docs on a branch/worktree; the hook installs per-clone opt-in (gitignored state), never tree mutation. | repository | branch `feat/1030-telemetry-durable-sample-capture`; hook pattern precedents: `scripts/local-gate.ts` `--install-hook` (per-clone, `HOOK_MARKER`) |

## Feature-shape notes the lane must keep

- **Dependency satisfied:** #1045 (hard, TS conversion) reads `closed` on the forge — `runner forge-read issue 1045` → `state=closed`.
- **Grammar stays `tier-cost@3`** in the ledger file: `docs/workflow/TIER_COST.md` declares `tier-cost@2` for its own ten historic rows, and the AC pins "no grammar change unless the richer tool-timing reading demands one — the owner decides a column first". The plan keeps every richer reading inside the JSONL tail, so the ledger grammar is untouched. (Pre-spec note sharper than the issue: the ledger in *this* repo is already on a three-grammar file; the projection shows #1039's 2026-12-17 reading as evidence, not as the required end state.)
- **The ledger's own projection** this unit does not dispute: the issue's "verify on main" observations (`16 unnamed samples` etc.) are a *sample* of missing attribution on that private store, never a repo-wide cost claim — the AC row pins it ("not a project-wide cost estimate").
