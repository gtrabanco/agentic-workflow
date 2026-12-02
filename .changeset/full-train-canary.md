---
"@gtrabanco/pi-agentic-workflow": patch
---

fix(release): the canary cut is a full train — every package carries the same canary version

A canary cut published only the packages its changesets declared, so the four `@canary` dist-tags could name two different ecosystem versions at once (an undeclared sibling kept its stable pin), and a forced `version` over an empty `.changeset/` cut nothing at all — a green run publishing zero packages (run 46951199910 dispatched the canary base 5.1.0 and nothing was published). Supersedes feature 40's AC-08 package filter (owner decision 2026-12-02): with the unified train (D-40-14) a partial canary is an inconsistency, not a saving — the changesets rule the bump and the release notes; the cut covers the whole ecosystem and rebinds every local pin with it. A cut with no intent at all (no changesets and no forced version) stays a legitimate no-op.
