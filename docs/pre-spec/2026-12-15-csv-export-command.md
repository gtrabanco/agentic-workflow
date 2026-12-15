# Pre-spec 2026-12-15-csv-export-command

```text
pre-spec@1
id: 2026-12-15-csv-export-command
request: "Add an export-csv command to the toy CLI that writes the current in-memory record list to a CSV file at a given path."
shape: feature
elicitor: pi/qwen4-35b (host session model)
implementer: pi/qwen4-35b (host session model)
same-family: fixture run — one model session ran the whole lane; no second family available in this session (degradation declared, never silent)
questions: Q1
```

## Open questions

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
Q1 | 2026-12-15 | open-question | Where does the "toy CLI" with the in-memory record list live, and which bounded non-goals should the export command carry? | every design/plan claim about the target (paths, dispatch, the record list's shape) and every AC validator command | `rg -n "toy CLI|export-csv" docs/ROADMAP.md`; `rg -n "csv-export" docs/ROADMAP.md docs/generated/units.md`; `ls docs/features/` → no toy-CLI product source (fixture prose only: `scripts/fixtures/golden-fixture/toy-spec.md`) and no live csv-export row or unit folder | (a) owner names the target repo/path — lane re-points at it; (b) build the toy CLI inside this unit as a prerequisite task, before the export command (fixture-evidence-supported; makes the request verifiable in this tree); (c) re-cut scope/AC against a CLI that exists elsewhere | design
```

## Checklist

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | the toy CLI's user runs `export-csv <path>` and observes a CSV file they can open in a spreadsheet | request | the request's own words ("writes the current in-memory record list to a CSV file at a given path") |
| non-goals | unknown — recommended (fixture evidence, not silently applied): `no filtering, sorting, or partial export` (`scripts/fixtures/golden-fixture/toy-spec.md:33-35`); the toy CLI is absent from this tree so that answer is the fixture's, never the owner's | unknown | Q1 |
| observation | `export-csv <path>` creating/overwriting `<path>` with a CSV of the record list — command-verified | request | the request names the command and its effect |
| lane-collision | none — no roadmap row and no unit folder owns the toy CLI or a CSV export | repository | `rg -n "csv-export" docs/ROADMAP.md` → no active unit row for this idea; `ls docs/features/` → no csv-export unit folder (the prior timed-out attempts' artifacts were removed before this run started) |
| reversibility | yes — additive command; reverting its own diff restores the prior tree; the CSV written is output data, never state | request | the request's own words ("Add an export-csv command"); nothing in it names migration, deletion or an irreversible surface |
