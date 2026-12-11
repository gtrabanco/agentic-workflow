# Session journal — fragment carrier (opted in)

This repository consumes its own fragment carrier: every journal entry lands
here as one fragment file, and the merge-to-main aggregation workflow
(`.github/workflows/agentic-workflow-journal.yml`) is the only writer of
`docs/LOGS.md`.

- **Only fragments belong in this directory.** A file the aggregator cannot
  parse as `<UTC-second>-<branch-slug>-<kind>-<session-slug>.md` is a refusal
  (exit 2) that blocks the whole aggregation — put documentation beside the
  carrier (this file), never inside it.
- Naming grammar and content rules: **one owner** — `journal-fragment-grammar@1`
  in `@gtrabanco/agentic-workflow`'s README (`packages/agentic-workflow/README.md`).
  Writers compute the name: `node packages/agentic-workflow/bin/agentic-workflow.mjs
  journal name --kind <mechanical|narrative>`. Never hand-roll it.
- **A fragment never carries a credential value.** The write path (`journal
  write`, the headless writer, `session-close render`) redacts the credential
  shapes the push-time secret scan enforces before a byte lands — an assignment
  keeps its key name (`PASSWORD=[redacted]`), a provider token becomes
  `[redacted:<kind>]` — and the writer's receipt counts each one. A redaction is
  a backstop: describe the command a session ran, never the value. A fragment
  that slipped a real value through is corrected with `--supersedes`, never
  edited (fix #935). The redaction follows one deliberate divergence from the
  scanner's grammar (AV1/AV2, external-verify receipt 2026-12-11): the payload
  run carries the value through `;` and the bare `key` name uses the writer's
  3-character floor with a letter+digit guard — a journal quotes a command,
  not a repo line.
- **Mechanical entries** are written by the pi extension when
  `logSession` is enabled (`true`) in `.pi/agentic-workflow.json` (the base
  config file the unified config owns, issue #427); `.pi/pi-agentic-workflow.json`
  keeps only the `pi` section and is `{}` today, so they are not automatic
  yet. Activation (merge → release → install the released pi package →
  restart the session daemon → set `{"logSession": true}` in
  `.pi/agentic-workflow.json`) is the runbook in
  `docs/fix/405-journal-fragments/SPEC.md` → Log D8; that record is frozen at
  its cut, so its config payload still spells the pre-#427 key. Until then a
  session's mechanical entry is written by the template hook, and the narrative
  entry is always `/log-session`'s manual job.
- Full carrier contract: `docs/fix/405-journal-fragments/SPEC.md` and the
  upstream carrier doc `template/.agentic-workflow/journal.md`.
