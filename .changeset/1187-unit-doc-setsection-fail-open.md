---
"@gtrabanco/agentic-workflow": patch
---

fix(unit-doc): close the editing writers' fail-open seam — validate before the write, exit by the verdict

`unit-doc`'s four editing ops wrote first and validated after: a body that broke
the unit-doc shape landed on disk, the receipt answered `ok: false`, and the CLI
still exited 0 — so a caller chaining writes by exit code took a red-backed
write as green. `setSection` spliced the document by raw byte offsets, so a
previous line without its trailing newline fused the replaced body to the next
heading, and a fenced `## ` example inside the body split the window into a
duplicated section (issue #1187).

The seam now validates the resulting document **before** the atomic write and
answers the refused receipt (`ok: false`, both digests the pre-write digest) with
the file byte-unchanged; `setSection`'s window comes from the #407 section
locator (`locate`) — line-anchored and fence-safe — and a section the document
misses, carries twice, or would carry twice through the body refuses typed
(`NO_MATCH` / `AMBIGUOUS_MATCH`, `EDIT REFUSAL —` exit 2); the CLI's
`create` / `setSection` / `evidence` / `progress` arms set the exit code from the
receipt's verdict, so no editing op prints `Receipt: fail` and exits 0. Every
receipt shape and every green caller's stdout stays byte-stable.

The `manifest` and `changelog` arms of the same defect family keep their current
shape (out of this unit's narrow scope).
