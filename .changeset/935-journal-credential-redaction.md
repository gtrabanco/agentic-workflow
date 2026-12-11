---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

fix(935): the journal write path redacts credential shapes before a byte lands

`/log-session` wrote whatever prose it was handed, so an entry that quoted the
command a session ran carried the live value with it — measured on a target
project, where a fragment held `ADMIN_PASSWORD=<value>` and only the pre-push
secret-scan caught it. The repair was a hand edit of the fragment, which is the
defect: the write path had no filter and the carrier documented no policy.

Two seams now cover every narrative route. The composer the crate renders every
block through redacts the Summary, Decisions, Next and label cells, and the
fragment byte owner redacts a supplied block — the long-prose `--content` route
and the headless `--block` route included — before the shape and identity
predicates run, so a redaction that broke a block is still refused instead of
written. The shape table is a transposition of the shipped push-time scanner and
is pinned to it by a parity case and by the kind set; its payload floor is the
writer's own three characters, because the scanner's twelve tolerates a short
real password. A placeholder, an interpolation, a reference and the benign
`key=value` pair stay byte-identical.

The write receipt carries a `redactions` row, and `session-close render` names
the count on stderr, so an edited entry is never silent. The `/log-session`
skill, this package's two journal grammars and both carrier documents state the
policy: redaction is a backstop, and a session describes the command it ran, not
the value.

The pi package carries the same `/log-session` skill and the scaffolded carrier
document as its content source, so its patch is declared here too — a
skills-only merge without the declaration publishes nothing to npm.
