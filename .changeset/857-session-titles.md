---
"@gtrabanco/pi-agentic-workflow": minor
---

feat(857): the session display name follows the skill and the lane step

A workflow command's first user message is the whole skill document wrapped in
`<skill name="…" location="…">`, so a session named by that message shows the
skill's XML in the session list. The extension now names the session
programmatically, through Pi's own display-name API (`pi.setSessionName` /
`pi.getSessionName`): a skill invocation becomes `Skill: <name>`, and a
unit-lane run becomes `unit-lane <unit>: <step>` — `starting` on the first lane
entry, `plan` on a re-entry, `implementing phase <k>` for
`/execute-phase <unit> P<k>`, `implementing`, and `review` for the review and
fold skills. No model is called, no token is spent, and no config key is added.

The unit is sticky for the session and survives `/resume` (the stored title is
read back). A name the operator set with `/name`, or one another namer set, is
never overwritten; the one exception is the raw `<skill …>` XML, which is
repaired whoever wrote it — back to the title this wiring already owns,
otherwise to `Skill: <name>`. Skill names are clipped to 60 characters; a
lane title keeps its `unit-lane <unit>: <step>` grammar whole so a resume always
reads the unit back. The wiring feature-detects the naming API, so an older host keeps
today's behaviour, and the two new listeners are declared in the
`pi-event-reliability@1` matrix.

Unit doc: `docs/features/857-session-titles/SPEC.md`.
