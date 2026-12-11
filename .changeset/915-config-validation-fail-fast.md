---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

fix(915): a broken config file names itself before a session is spent on it

A malformed `pi-agentic-workflow.json` aborted three montra-hr sessions in a row
and none of them named the file: `ConfigProblem` carried a scope and a JSON path,
and nothing read the problems until a routed command refused. The loader now
carries the resolved file beside the offset, one renderer prints it for the
dispatch refusal and the settings console, and the `session_start` listener
reports every problem once — file and `line:column` — before a command can run.

`runner doctor --check config-files` stops reading an unreadable file as an
absent one (it is a mismatch naming the file), and a project file that does not
parse is reported with its parse offset. Every config write in the crate goes
through one writer that re-parses its own rendered bytes and refuses text that
does not parse, leaving the previous bytes untouched; the `/settings` console's
writer makes the same promise. `init-workspace`'s config step writes through
`runner config set` instead of handing the operator JSON to paste, so the
scaffold can no longer emit the missing bracket the field report hit.

`docs/workflow/CONFIG.md` and the package README state the new guarantees; the
`config-files` inventory row names the unreadable case.
