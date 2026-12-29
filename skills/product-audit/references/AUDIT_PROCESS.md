## Process

1. **Map & decide axes** — Step 0; mark each dimension applicable / n-a (a
   dimension the project's ceremony profile does not declare is
   `n-a — not declared by the project's ceremony profile`, per
   `AUDIT_DIMENSIONS.md` § Profile-aware scope).
2. **Deterministic-producer pre-pass** — for every applicable dimension with a
   producer in the **Producer (pre-pass)** column, obtain and consume its
   receipt (`dependency-advisories`, profile-declared linters, `audit-docs`
   checks, the coverage-gap join `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") coverage-gap <repo>` →
   `coverage-gap@1`, `AUDIT_DIMENSIONS.md` § Coverage-gap sweep, and the journal
   carrier `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") journal-corpus <repo>` → `journal-corpus@1`,
   `AUDIT_DIMENSIONS.md` § Journal-signal sweep): receipt-quoted, never re-run by
   the model, never re-derived by inspection — the model sweeps only the
   non-mechanizable remainder of each dimension. Record each receipt with the
   evidence-provenance gate below.
3. **Sweep code & axes** — run the applicable axes across the codebase: compose
   `review-implementation` plus the internal review pack's applicable passes
   (each returns its fixed-format table + PASS|FAIL), and any optional installed
   extras. Run the **residue sweeps** (`AUDIT_DIMENSIONS.md` § Residue sweeps):
   duplicate content, unused code classified two ways, obsolete + missing
   documentation — product-wide, across code and skill/docs prose, with the
   features-preserved-without-it check after every proposed deletion. Classify
   findings (the published severity ladder plus the impact cell and the closed class set, all owned by `review-implementation/CLASSIFY.md`).
   Then run the **test-surplus sweep** (`AUDIT_DIMENSIONS.md` § Test-surplus
   sweep): the depleted direction asks which tests are missing, the surplus
   direction asks which should not exist, and every pass that reaches the Tests
   dimension records its **receipt** — `verified: no surplus tests` on the
   dimension's **health line** when the sweep found nothing, the finding ids when
   it did. The row is a verification, so an audit that skipped the sweep cannot
   write it and a clean sweep is never rewarded with a deletion.

**Evidence-provenance gate (fixed):** applies during every evidence-collecting sweep
step (2–6). Each item ends with exactly one fallback; never pick another one mid-audit.

- Forge state — read live status from the project-declared forge CLI/API: it is
  authoritative for live issue and pull-request status. Fix-index, worklist and roadmap rows
  are audited for documentation drift, never treated as the live ledger.
  Fallback: `mark unverified`.
- Command-derived metrics — bind the exact command plus its working directory or target and the
  supporting output line or structured field; an aggregate terminal summary may never be attributed
  to a narrower scope without a scope-bound rerun. Fallback: `rerun in scope`.
- Repository inventories — ordered or inventory claims ("decisions through N", "the newest row is
  X") are recomputed from the current tree with project-compatible tools, citing the terminal
  path/item found. No hardcoded product names, package managers, runtimes, forge hosts, or
  non-portable shell recipes inside this portable contract. Fallback: `rerun in scope`.
- Freshness/timestamps — record when each source was captured and by what method; a stale capture
  older than the current tree is recomputed before use. Fallback: `mark unverified`.
- Conflicting sources — resolve by declared authority order (live forge > scope-bound command
  output > repository inventory > worklist index) and record the winner next to the claim.
  Fallback: `mark unverified`.

4. **Audit process, docs & coverage gaps** — every `gap — <kind>` row the
   coverage-gap receipt carries becomes exactly one finding here, its `route:` cell
   a `finding-route@1` hand-off (`<verb> — <target>`) and its destination one of the
   three this dimension's section declares (discovery, proposal, catalogue
   re-triage); a project carrying neither catalogue nor corpus
   reports the dimension `n/a`, never a clean sweep of nothing. Then: incomplete
   phases on the unit's own carrier
   (`audit-docs` check 11 discriminates it: lane-era `## Tasks`/`## Log`, legacy
   `TASKS.md`/`progress.md`), aging open issues, **solvable known-issues** (trigger now met), doc-map completeness
   (compose `audit-docs`), missing/optimizable workflow docs, and **capability
   inventory freshness**: cross-check `docs/CAPABILITIES.md` against the code —
   roles, permissions, or cross-cutting subsystems present in the code but
   missing from the inventory (or vice versa) are a Process & docs finding
   (`unit-lane`'s design step Integration closure is only as good as this file). If
   the project has no inventory file, propose seeding it from the template —
   a finding, never an auto-fix.
5. **Mine accumulated suggestions** — read every feature folder's `decisions.md`,
   `known-issues.md`, and `architecture-notes.md`; extract deferred items, open
   questions, and recorded debt. Cluster duplicates across features.
6. **Sweep installed tooling** — (a) inventory the installed skills and
   connected MCP servers available to the agent; (b) cross-reference each
   against the applicable review axes and the roadmap features; (c) classify
   each as **register** (useful, not yet named in the project's `AGENTS.md`),
   **re-design** (would change a feature's definition/scope), or
   **not-relevant**; (d) dedupe against what `AGENTS.md` already registers —
   only unregistered/relevant items survive into proposals. If the agent
   cannot enumerate its installed skills / connected MCPs, say so plainly
   (no silent caps) rather than inventing an inventory.
7. **Synthesize proposals** — turn findings + mined items into four concrete,
   deduped, severity-ranked streams:
   - **Issues to open** — bugs, debt, security/perf items worth tracking.
   - **Roadmap: add** — features/capabilities the evidence now justifies.
   - **Roadmap: remove or revise** — features that are obsolete, superseded, or no
     longer make sense.
   - **Tooling: register or re-design** — unregistered-but-useful tooling to add
     to `AGENTS.md`, or a discovered skill/MCP that would rescope a feature.
8. **Number the findings.** Assign every finding in the severity-ranked list a
   sequential id `F1, F2, …` — **one single `F` sequence for the whole audit**,
   in ranked order, regardless of dimension. Never use a different letter per
   dimension or per severity; `F` is the only prefix. Proposals reference the
   finding ids they derive from (`from: F3, F7`). Each finding also carries its
   `route:` — the resolver hand-off for it (the `finding-route@1` grammar in
   `SKILL.md`: one single-input verb plus its concrete target), plus the one
   reference that hand-off needs
   when that reference is not already loaded here. Deciding the route now is
   what makes the next run progressive; executing it is never this run's job.
   A **surplus** finding (a test that should not exist) is typed `fix-now
   (delete)` — the residue sweep's notation — and **only** with its check's
   evidence standard; its `route:` is a `finding-route@1` hand-off whose executor
   is `/fold-findings`. This audit never deletes, never edits code, and never
   opens a second class vocabulary for the direction.
9. **Delta vs prior audit of equivalent scope** — only after the findings are
   synthesized and numbered on your own (step 7), load the newest previous audit
   in `docs/audits/` with an equivalent scope (whole product, or the same
   declared area) and fill the `## Delta vs audit <prior-id>` section: **New** =
   an `F<k>` here with no counterpart there; **Unchanged** =
   `F<k> <- audit <prior-id> F<j>`; **Resolved** = a prior finding no longer
   present. Two audits have equivalent scope when they cover the same product or
   the same area. No equivalent-scope prior exists → the section body is
   `none — <why no equivalent-scope prior exists>`. Re-auditing the same scope on
   the same date is allowed when it states a reason plus this delta — a rerun is
   not forbidden by date alone.
10. **Persist the report** (the only mutation this skill makes):
   - Compute the audit id: `mkdir -p docs/audits`, then next id =
     highest `<n>` among existing `docs/audits/<n>-*.md` files + 1 (first audit
     → `1`). Plain incremental integer, no zero-padding.
   - Write the full report (the exact fixed format below, delta section included)
     to `docs/audits/<id>-<YYYY-MM-DD>.md` (today's date).
   - Commit it on the current branch with
     `docs(audits): product audit <id> <YYYY-MM-DD>` (and push if the project's
     conventions push on commit). If the working tree carries unrelated
     uncommitted changes, stage **only** the report file.
11. **Report** — print the same report in chat. Recommend; do not act: filing
   the proposed issues is `triage-issue`'s job (suggest it, never run it).
