# Runbook — the filed TLA-ts / Promptfoo eval-harness issue batch

**Status: FILED 2026-12-20** (owner go: "ejecuta los payloads" + "pon el
comentario en #1053 también"). Live mapping:

| payload | issue | labels | native blocked-by |
|---|---|---|---|
| 1 — eval harness | [#1066](https://github.com/gtrabanco/agentic-workflow/issues/1066) | feature, needs-triage | #1042 |
| 2 — pilot triage+unit-lane | [#1067](https://github.com/gtrabanco/agentic-workflow/issues/1067) | feature, needs-triage | #1066 |
| 3 — pilot execute-phase | [#1068](https://github.com/gtrabanco/agentic-workflow/issues/1068) | feature, needs-triage | #1066 |
| 4 — pilot review+batch | [#1069](https://github.com/gtrabanco/agentic-workflow/issues/1069) | feature, needs-triage | #1066 |
| 5 — TLA-ts CI + first pilot | [#1070](https://github.com/gtrabanco/agentic-workflow/issues/1070) | feature, needs-triage | #1053, #1045, #1042 |
| 6 — wording repair (optional) | [#1071](https://github.com/gtrabanco/agentic-workflow/issues/1071) | bug, needs-triage | — (independent by design) |

Plus the Bun runtime-finding comment posted on
[#1053 (comment 7890400392)](https://github.com/gtrabanco/agentic-workflow/issues/1053#issuecomment-7890400392).

## Incident record — the parallel-filing collision

A parallel author-issues session filed the same confirmed payloads (#1061–#1065)
seconds before this one (#1066–#1071). Both sessions then each closed the other
set as duplicate; the concurrency produced a moment where every copy was closed.
Resolution (both sides' locator comments read): **the surviving carrier is
#1066–#1071**, because the parallel session's own closing comment designated
#1066 as the continuation and #1070 (the TLA pilot, which the parallel session
had HELD) is unique to this batch. #1061–#1065 are closed NOT_PLANNED with
locator comments to the survivors. Lesson for the workflow: a confirmed-batch
filing should `gh issue list`-recheck immediately before each `create` — a
second agent reacting to the same owner message doubles the batch.

## Payload files

The `*.md` / `*.title.txt` files here are the live issues' bodies (payloads
2–4 were `gh issue edit`-ed once after filing, replacing the projected harness
number with the real #1066). `gh 2.107` note: no `--title-file` flag exists —
titles are passed as `--title "$(cat <f>.title.txt)"`; the native
`--blocked-by` flag on `gh issue create` replaced the manual GraphQL sweep (one
`addBlockedBy` repair was still needed for #1066, whose `--blocked-by 1042`
did not register).
