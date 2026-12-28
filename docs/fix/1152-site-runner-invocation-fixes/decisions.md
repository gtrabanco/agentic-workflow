# Decisions — 1152-site-runner-invocation-fixes

## D1 — the per-version tag the pages teach

**Decision.** Every site page teaches the launcher at the dist-tag its version
tree serves: tree **stable** (`/docs/`) → `bunx -y @gtrabanco/agentic-workflow@latest …`,
tree **canary** (`/docs/next/`) → `…@canary …`. The landing's wizard island
cannot know which tree it rendered into at build time (the landing is built
once at the site root, `SITE_LANDING=1`), so it asks the reader with a
two-option channel step (Pi inside pi / launcher outside) instead of naming a
tag at all — one command either way, zero tag to get wrong.

**Why.** The site's `versions.json` names `stable: v5.0.0` and `canary: main`;
the stable tree's pages are the v5.0.0 snapshot's rendering. Teaching `@canary`
on the stable tree would point a v5.0.0 reader at services his install refuses,
and `runner setup-env --check` — today's text — runs nowhere: `runner` is the
in-pi tool mapping (`RUNNER.md` §runner-mapping@1), never a shell command.
S1's own text is the rule: `@canary` where the service is canary-only,
`@latest` on the stable tree.

**Evidence.** `npm view @gtrabanco/agentic-workflow dist-tags` → `latest 5.0.0`,
`canary 5.1.0-canary.20261227.2`. Live probes pinpoint the split service:
`version-parity-gate` is refused at `@latest` (Unknown service — post-5.0.0)
and answers `--help` at `@canary`; every other service the pages cite
(`setup-env`, `elicitation`, `unit-doc`, `unit-route`, `review-receipt`,
`gate-receipt`, `flow`, `workflow-status`) answers at **both** tags, so pages
teach `@latest` on stable and `@canary` on the canary tree uniformly, with the
one exception quoted with its real refusal text on the stable release page.

## D2 — `bunx -y` is the site's copyable launcher form

**Decision.** The site's code fences teach `bunx -y @gtrabanco/agentic-workflow@<tag> <service> …`.

**Why.** S1's verbatim text names this form; bun is the runtime pin
(`.bun-version`), and `bunx` is the first candidate in the crate's own closed
launcher set (`RUNNER.md` §The two-step resolution). `-y` makes the first run
non-interactive for a reader following along. `npx --yes` and `pnpm dlx` stay
documented at their owner (RUNNER.md) — the site links, never duplicates.

## D3 — the per-surface rewrite table

| Page | Symbolic form today | Rewritten to |
|---|---|---|
| `InstallWizard.astro` (landing) | `runner setup-env --check` | wizard channel: Pi → `pi install npm:@gtrabanco/pi-agentic-workflow` + `/unit-lane`; launcher → `bunx -y @gtrabanco/agentic-workflow@latest setup-env --check` (tag-free via the channel step) |
| `guides/install.md` | `runner setup-env --check` | `bunx -y @gtrabanco/agentic-workflow@latest setup-env --check` + the in-pi mapping as the one named mention |
| `start/who-is-this-for.md` | `runner setup-env --check` (prose mention) | same launcher, prose |
| `guides/first-feature.md` | 5 machine-surface rows (`elicitation check`, `unit-doc … validate`, `unit-route --triage`, `unit-doc … evidence`, `review-receipt verify --pr`) | same services at the launcher form (`@latest`) |
| `guides/receipts-and-gates.md` | `` `runner` gate run `` row, `runner review-receipt verify` row | `gate-receipt run` / `review-receipt verify` at the launcher form |
| `reference/gate-lifecycle.md` | same two rows | same rewrite |
| `guides/release.md` | `runner version-parity-gate --content` | stable tree: canary route + the real refusal quoted; canary tree: `…@canary version-parity-gate --content` |
| `reference/release-train.md` | `runner version-parity-gate --content` | same treatment as release.md |
| `reference/lane-flow.md` | `runner unit-route` prose | `bunx -y @gtrabanco/agentic-workflow@latest unit-route` prose |

The **in-pi mapping mention survives exactly once** (guides/install.md): a
reader inside pi runs `runner <service>` through the `agentic_workflow_run`
tool — named as the in-pi mapping, citing `RUNNER.md` §runner-mapping@1, never
as a shell command.

## D4 — path-protection record (the escape hatch's home)

The two added suite cases (P1) are creates of new content inside an existing
`tests/**` protected file — the guard sees the file modify, so the record row:

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | tests/site-doctor.test.ts | P1 | 2026-12-28 | execute-phase | Red-first corpus for the new runner-commands check (S1's gate half): two added cases pin the refusal and the clean pass, landed observed RED before the script change (the repo's red-first rule, IR4); every pre-existing case keeps its exact assertions — the shipped-tree case's "gate exits 0" expectation is unchanged and satisfied again by the green build, so no assertion is weakened (IR3).
```

## D5 — Spanish pages: which seven, and what carries over

**Decision.** The `es/` tree gains the seven **committed** pages a Spanish
reader reaches before any derived page: `start/introduction`,
`start/who-is-this-for`, `guides/install`, `guides/first-feature`,
`guides/receipts-and-gates`, `guides/recover-stuck-lane`, `guides/release`.
Notes: frontmatter `title`/`description` translate; code fences stay
byte-identical to English (commands are not prose); links keep root-relative
targets (the version-prefix pipeline resolves them — verified by site-links).
The derived pages (`reference/skills.md`, `whats-new.md`, `reference/packages.md`,
`reference/tier-cost.md`, `reference/migration-notes.md`) remain English-only
emitted builds; the es reader gets the fallback notice on those routes
(unchanged behavior, honestly rendered).

**Model note.** S3 named "gemma4" for the text work. This environment's catalog
carries no gemma4 (Radius profile list checked 2026-12-28); the pages are
written by this session's model (GLM 5.3 Flash, max effort). Recorded as a
dated decision, correctable if the owner wants a specific cheap-model route.

## D6 — diagrams: orientation over scale hacks

**Decision.** The four wide `flowchart LR` fences flip to `TB` (first-feature,
gate-lifecycle, release, release-train). No CSS override on `.beoe` svg width
is added.

**Why.** Measured viewBox widths (fresh dist, 2026-12-28): first-feature
1819×70, release-train 1396×94, gate-lifecycle 1358×209, release 1067×70
against a ~760px content column — an LR chain of 8–9 boxed nodes is 2× the
column, so the browser scales the figure to fit and the 16px labels drop to
~7px. A TB fold puts the same nodes in 2–5 rows under 400px wide — labels
render at native size on every breakpoint. `architecture.md` (TB, 1023×680, a
subgraph diagram) and `lane-flow.md` (TB, 183×798, a tall pipeline) already
fit — untouched. A CSS max-width override only shrinks further; `useMaxWidth`
false would overflow and clip — both worse. OB-4's viewBox table is the gate.

## D6 addendum — arch-wide figures measured after the rebuild

Rebuilt dist (post-P2), viewBox per figure: first-feature 201×902 (was
1819×70), release 228×486 (was 1067×70), gate-lifecycle 540×614 (was
1358×209), release-train 276×614 (was 1396×94), lane-flow 183×798 (unchanged),
architecture 1023×680 (unchanged). Content column: Starlight's
`--sl-content-width` 45rem = 720px (desktop), 67.5rem = 1080px on the wide
breakpoint. Every changed figure now sits well inside 720px and renders at
native font size; `architecture` (unchanged) measures 1.42× at 720px → labels
at ~11.3px on the default width and native on the wide breakpoint — a defensible
edge case recorded here rather than silently widened: its subgraph layout is a
two-panel diagram where a TB fold would trade real readability on desktop for
rows, so it stays. OB-4's gate is the four changed pages; the architecture
figure is noted, not found.
