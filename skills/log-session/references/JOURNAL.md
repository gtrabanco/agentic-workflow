# The journal writer — command detail

The writer-command detail `log-session`'s Process steps 4–5 point at, one hop
deep. The body keeps the invocation one-liners; the detail the commands carry
lives here.

## Render the entry

The mechanical facts — timestamp, branch, commit count and range, files touched
— are computed for you:

```
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") session-close render --summary "<what this session did>" \
  --decisions "<key choices + why>" --next "<the concrete next step>"
```

It writes nothing. Apply its output where the project opted in.

## Where the entry lands — two carriers

- **No fragment carrier** (the default): append to the **end** of
  `docs/LOGS.md` (append-only, chronological) with your editing tool.
- **Fragment carrier** (`.agentic-workflow/journal/` exists): hand
  the entry to its writer, never to `docs/LOGS.md` (the aggregator owns that
  file):

  ```
  bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") journal write --kind narrative --summary "<summary>" \
    --decisions "<choices + why>" --next "<next step>" [--session <id>]
  ```

  It computes the timestamp, branch and name, renders the block, refuses bytes
  the aggregator could not read, never overwrites, and refuses a second entry
  of the same kind from a session that already registered one (`already
  registered` — one entry per conversation per kind; re-running this skill in
  the same conversation is the case it stops, while the auto-log's mechanical
  entry is the same conversation's other kind and does not block it) — the
  filename is never composed here. Grammar: `journal-fragment-grammar@1` +
  `journal-write-grammar@1` in `@gtrabanco/agentic-workflow`'s README; long
  prose: `… render … | … journal write --kind narrative --content -`.

Omit `--decisions` / `--next` when there is nothing real to record — the script
drops the line rather than emitting an empty one. A user-supplied note is
prepended to the Summary.

## The stale-entry correction

**The entry went stale mid-session** (push state, gate verdict or merge state
moved since it was written): correct it, never edit it — `log-immutability`
refuses a fragment edit or delete and the journal is append-only. Re-run the
same writer with `--supersedes <the fragment it corrects>`: it lands the
correction as a NEW fragment whose block names the one it corrects, the lint
reads the pair as one entry plus its correction, and the aggregator lands the
correction once; a shared-slug (`local`) entry can be named only while the slot
is empty, only as the newest `local` fragment of the conversation's own branch
and kind, and only when the correction is newer than it — so once you hold one
you correct that one. An entry already in `docs/LOGS.md` has no fragment left
to name: append a new one.

## Close the session

Commit the entry and prove the tree is clean:

```
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") session-close close
```

It refuses unless the entry was written the way the project opted in —
`docs/LOGS.md` appended to (a rewritten or truncated log is not a session
entry), or, in fragment mode, new fragments added under
`.agentic-workflow/journal/` with `docs/LOGS.md` untouched — commits that
surface alone as `docs(log): <the appended summary>`, and reports every path
still uncommitted: exit `0` clean, `2` the named leftovers are still dirty, `1`
refused. Do not open a PR just for a log entry, and never `git add -A` here — a
concurrent conversation's work must not be swept into a log commit.
