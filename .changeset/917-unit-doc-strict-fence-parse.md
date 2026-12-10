---
"@gtrabanco/agentic-workflow": patch
---

fix(unit-doc): a record's fences pair strictly, so a corrupt ledger is refused

A fenced block whose first line is a contract id (`residual-promise@1`,
`doc-provenance@1`, `path-protection-records@1`, `retention-declaration@1`, …) is
a **record** a command consumes, never prose — and every reader that consumed one
paired its fences by toggling on any line that starts with a fence run. An opener
carrying an info string (`` ```text ``) inside an open record therefore *closed*
it, so a record with a nested opener read as a sequence of blocks by accident: a
`residual-promise@1` block with assumptions prose and a second opener nested
inside it survived two relay legs while `runner unit-doc <slug> validate`
answered `violations: []`, and the corruption cascaded into whatever block
followed, silently rebinding grammars.

One reader now owns the pairing (`src/edit/Fences.mjs`) and implements the rule
markdown itself declares: a block closes on a bare fence of the same character at
equal-or-greater length with no info string, and an unclosed fence runs to the end
of the document. A block whose first content line is a contract id is a record;
anything else — a highlight, a code sample, a quoted command — is prose.

Two codes are appended to the verifier's closed vocabulary, never renamed:
`unbalanced-fence` (a record's opener never closes) and `nested-opener` (a second
opener before the record closes, or a record opener swallowed by a tolerated
fence). Each names the file and the offending opener's line, so the fold is
mechanical.

Wired: `runner verify` gains the `consumed-fences` check over the document and the
unit folder's sibling records; `runner unit-doc <slug> validate` sweeps every
`*.md` in the resolved unit folder, so the issue's reproduction step refuses
instead of passing; `residual-classify`'s `parsePromises` reads through the same
pairing and reports a fence defect on a promise block through its existing
`quarantined` channel instead of dropping the rows it swallowed. Prose fences stay
tolerated — the carve-out S2 declares.

Closes #917
