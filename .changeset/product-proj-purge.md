---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

fix(1023): purge project particulars from the distributable product and give the ac-hash digest a runner owner

doc-provenance: internal — no user-facing outcome for a consumer of the workflow;
this unit repairs the repository's own product/project boundary and its release
bookkeeping, and consumers see no behavioural change.

The `ac-hash` section digest — until now a `bun -e` recipe that imported the
repository's own source, and therefore resolved on no consumer install — is
owned by a runner op: `runner unit-doc <slug> section-hash [<section>]`,
defaulting to `## Acceptance criteria` and printing the `sectionText` digest
the frozen `ac-hash:` frontmatter compares. `unit-lane/references/DESIGN.md`'s
digest step cites the op instead of the import.

The remaining work in this unit purges the distributable prose's project
particulars (a dead scaffold href, dev-tree path citations, bare forge-issue
citations), lands a forward prose-leak check in the repo-authoring lint, and
materializes the internal-changeset narrative convention this body follows.
