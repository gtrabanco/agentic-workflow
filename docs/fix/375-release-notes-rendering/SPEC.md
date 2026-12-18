# fix/375-release-notes-rendering

## Issue

`#375` — tracked issue. The PR closes it via `Closes #375`.

## Specs

**S1 — a release body must be readable.**
> The body of the releases with the new publish.yml is a mess and nothing can be read properly (owner, translated from Spanish)

**S2 — a canary must show what it adds, and the stable body must carry each change once.**
> I understand that when the stable version is published the body adds everything I was adding across all the canary versions? (owner, translated from Spanish)
>
> And one doubt: if I release another canary version, will it show all the changesets again or only the changes between canary versions? (owner, translated from Spanish)

**S3 — the body states how to install, how to switch channels, and whether an uninstall is involved.**
> And in the template, add how to install and update. That is, for a canary version the @canary tag, in case someone wants to try it, explaining the steps to follow. Briefly explain how to uninstall the canary version and switch to the stable channel when a stable version is published. I don't know whether a real uninstall is actually necessary (stable or canary) or whether changing the channel at the @ is enough — that is, if I am on @canary, perhaps running `pi install npm:@gtrabanco/pi-agentic-workflow@latest` suffices, and if I am on latest and want to try a canary, the same but ending in @canary. (owner, translated from Spanish)

**S4 — keep the generated change list, as other projects do.**
> Whatever other projects usually do. (owner, translated from Spanish)

## Impact

`scripts/release.mjs release-notes` was called by both cut jobs of
`.github/workflows/publish.yml` and its output was the GitHub Release body — the
surface a consumer reads before upgrading. It resolved the version through
`resolveReleasePlan`, the same function `plan`/`apply` use, so a canary body
named the exact tag its cut published instead of staying version-agnostic. The
canary delta read git tags (`git tag -l --merged HEAD`, `git ls-tree <tag> --
.changeset`), which the job supports (`fetch-depth: 0`). The changeset linter
gained a warning (never a failure) about the body's first line, because that
line was the release-note heading. `README.md` states the channel switching and
`docs/workflow/PACKAGES.md` states the release-body rule.

**Retired 2026-12-02 (issue #784):** the renderer, its mode and its helpers are
gone — GitHub generates the release body on both channels (`docs/workflow/PACKAGES.md`,
owner decision 2026-12-02), and the linter's warning now names the changeset's
changelog summary line. Nothing below this paragraph describes a surface the
tree still ships; this section is this unit's record of what it delivered.

Determinism boundary: the body is a pure function of the tree, the args and the
`--date` the workflow already pins; it reads tags and the filesystem, writes
nothing.

## Retirements

None — nothing is superseded. What the change removes is the concatenation
itself (the `bodies.join("\n\n")` block and the manual
`Canary cut — the changes below are the backlog…` echo the renderer now
replaces), not a surface with a consumer.

## Non-goals

- No change to how versions are computed, how changesets are consumed, or which
  packages a cut publishes.
- No removal of `--generate-notes`: PR-author credit stays (feature 40 AC-15 /
  PE-004), and it is what GitHub and most CI-driven projects publish.
- No hard lint failure on a non-conventional body title (a warning only, so an
  older intent file stays valid and no existing fixture is invalidated).
- No rewrite of the release body of any already-published release.

## Future

None.

## Future cost

- **Retired 2026-12-02 (issue #784).** The bullet that bound every new
  release-note section or bump level to the renderer's closed sets in
  `scripts/release.mjs` — and to the suite that pinned them — is gone with the
  renderer itself: GitHub now generates the release body on both channels
  (`docs/workflow/PACKAGES.md`, owner decision 2026-12-02). Nothing here binds
  a future author to a surface that no longer ships.
- A changeset body's first line must read as one: `scripts/lint-changeset.mjs`
  still warns (never fails) when it does not, and `scripts/release.mjs apply`
  copies it into the changelog row as the change's summary. Binds
  every author of a `.changeset/*.md`.

## Applicable tests

`node --test scripts/release.test.mjs scripts/release-workflows.test.mjs
scripts/lint-changeset.test.mjs` — the renderer, the workflow wiring and the
linter warning. Six assertions are added to the first, one to the second, one to
the third; two workflow pins are re-aimed at the command that now names its
channel (same intent: the notes file is written outside the worktree, before
`apply` consumes the changesets).

## Known pre-existing issues

- `#352` / row 91 — `scripts/` is repo-only and is planned to move into the
  published crate. `does-not-affect` this unit: the renderer moves with it, and
  nothing here hardcodes a repository path.
- `#329` — sessions invoke `node` where the convention orders bun for manual
  runs. `does-not-affect`: the workflow calls `node` by the CI convention and the
  suite still runs under `node --test`.

## Tasks

- [x] P1 — pin the rendered body: per-change headings, kind grouping with breaking first, the bumps table, the install block per channel, the canary delta, the stable "no release intent" refusal (validator: `node --test scripts/release.test.mjs` exits non-zero, every new assertion failing on the concatenated output) (Implements: S1, S2, S3)
  Relevant files: scripts/release.test.mjs
- P2 — render the body: `resolveReleasePlan` shared by plan/apply/release-notes, `splitChange`, `bumpRows`, `installBlock`, `previousCanaryTag` + `changesetsAtTag` for the canary delta (validator: `node --test scripts/release.test.mjs` exits 0) (Implements: S1, S2, S3)
  Relevant files: scripts/release.mjs
- P3 — pass the channel and the pinned cut date from both cut jobs, and drop the hand-written canary preamble the renderer now emits (validator: `node --test scripts/release-workflows.test.mjs` exits 0) (Implements: S1, S2, S3)
  Relevant files: .github/workflows/publish.yml
- P4 — warn (never fail) when a changeset body does not open with a conventional commit title, and give the one in-tree offender that title (validator: `node --test scripts/lint-changeset.test.mjs` exits 0 and `node scripts/lint-changeset.mjs` prints no `warn` line) (Implements: S1)
  Relevant files: scripts/lint-changeset.mjs, .changeset/370-pi-150-compat-reverification.md
- P5 — state the rendered body and the channel switching in the docs that own them (validator: `node --test scripts/workflow-docs-index.test.mjs scripts/scaffold-parity.test.mjs` exits 0) (Implements: S1, S3, S4)
  Relevant files: README.md, docs/workflow/PACKAGES.md
- P6 — full gate sweep and the PR (validator: `node scripts/run-root-suite.mjs` exits 0) (Implements: S1, S2, S3, S4)

### Planning evidence

| id | claim | source | certainty |
|---|---|---|---|
| PE-001 | the body was a raw `join("\n\n")` of the changeset bodies — 6.4 KB, zero headings | `git show cebfa5aa:scripts/release.mjs` (`release-notes` block); `node scripts/release.mjs release-notes \| rg -c '^#'` → 0 | confirmed |
| PE-002 | canaries never consume changesets; only `apply` deletes them | `scripts/release.mjs:557` (`unlinkSync` inside the apply path) | confirmed |
| PE-003 | `pi install` replaces the recorded source of the same package; the match key ignores the tag | `dist/core/package-manager.js` (`getSourceMatchKeyForInput` → `npm:${name}`, `addSourceToMatches` rewrites the entry) | confirmed |
| PE-004 | a non-exact npm spec (`@canary`) is not pinned, so `pi update --extensions` follows the dist-tag | `dist/core/package-manager.js` (`pinned: isExactNpmVersion(version)`, `updateConfiguredSources`) | confirmed |
| PE-005 | the `@canary` dist-tag is repointed at every stable cut | `.github/workflows/publish.yml` (`npm dist-tag add "$NAME@$VERSION" canary` in all three publish jobs) | confirmed |
| PE-006 | the `stable` branch exists on the remote and is pushed by the stable cut | `git ls-remote --heads origin` → `refs/heads/stable`; `publish.yml` (`HEAD:refs/heads/stable`) | confirmed |
| PE-007 | `gh release create --notes-file` + `--generate-notes` renders the body first and appends the generated block | the shipped body of `v5.0.0-canary.20261102.1` (`gh release view`) | confirmed |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| OB-1 | S1 | a reader scans a release body by kind and per-change heading instead of reading a wall of prose | P2 | P1, P2 | scripts/release.mjs | `node --test scripts/release.test.mjs` | exit 0 | verified |
| OB-2 | S2 | a canary body shows its own new changes first and never loses the carried ones; a stable body carries every pending change exactly once | P2 | P1, P2 | scripts/release.mjs | same | exit 0 | verified |
| OB-3 | S3 | a reader can install the released channel and move between channels without guessing whether an uninstall is involved | P2 | P1, P3 | scripts/release.mjs, publish.yml | same + `release-workflows.test.mjs` | exit 0 | verified |
| OB-4 | S4 | PR-author credit survives the rewrite | P2 | P3 | publish.yml | `release-workflows.test.mjs` | `--generate-notes` still in both cut jobs, exit 0 | verified |
| OB-5 | determinism | the body is a pure function of tree + args + pinned date, and writes nothing | P2 | P2 | scripts/release.mjs | `node --test scripts/release.test.mjs` | `a prerelease cut never stamps the repo's skills` / `plan writes nothing` still green | verified |

## Findings

| id | S# / file:line | axis | severity | class | route |
|---|---|---|---|---|---|

## Log

- **L1** — 2026-11-04, owner request, verbatim: the four `S#` quotes above.
- **D1** — 2026-11-04, owner decision on the generated block: keep what other projects publish — curated sections first, `## What's Changed` after (`--generate-notes` stays).
- **D2** — 2026-11-04, drafting decision: the changeset title is a warning, not a failure. Making it a hard lint error would invalidate every existing fixture in `scripts/lint-changeset.test.mjs` and force a test rewrite that proves nothing; the renderer already degrades a prose first line into a heading.
- **D3** — 2026-11-04, drafting decision: no `.changeset` intent file. `node scripts/version-parity-gate.mjs --content` reports `no-triggered-change` for all three packages — nothing under `packages/` or `skills/` changes, so an intent file would claim a release the tree does not contain.
- **E1** — 2026-11-04, `node --test scripts/release.test.mjs` · exit 1 · six new assertions red against the concatenated body (`the new change is rendered`, `AssertionError`).
- **E2** — 2026-11-04, `node --test scripts/release.test.mjs` · exit 0 · 62 tests pass after P2.
- **E3** — 2026-11-04, `node scripts/release.mjs release-notes --channel canary --date 2026-11-04` on the real tree · exit 0 · 15 `###` headings, the carried backlog collapsed under `## Also in this prerelease` (9 earlier changes), the `v5.0.0-canary.20261104.1` tag named in the install block.
- **E4** — 2026-11-04, `node --test scripts/release-workflows.test.mjs` · exit 0 · 17 tests; `node --test scripts/lint-changeset.test.mjs` · exit 0.
- **G1** — 2026-11-04, `node scripts/run-root-suite.mjs` · exit 0 · 1381 tests, 33 suites.
- **G2** — 2026-11-04, `node scripts/diff-guard.mjs --base origin/main` · exit 1 · BREACH 802 lines > 400, 12 files > 8.
  **Recorded exception, not a forced number.** An honest split was attempted and rejected: the only
  seam is code vs docs, and a docs-only PR would document a renderer that does not exist yet while
  stacking is forbidden (`AGENTS.md`). 374 of the lines are `scripts/release.mjs` — roughly a third
  is the `resolveReleasePlan` extraction the renderer needs to name the version it was cut at, which
  is a move, not new logic; deleting it back would re-introduce the duplication the extraction ends.
- **P1** — 2026-11-04, renderer + workflow + linter warning + docs, committed on `fix/375-release-notes-rendering`.

## Triaged steps

```text
TRIAGE — 375-release-notes-rendering (fix)
Steps: implement, evidence
Tiers: implement: cheap, evidence: strong
Skipped: research: scope fixed by the issue, design: shape decided in the issue, plan: trivial scope, tests: covered by the implement step's red-first suite, review: owner merges, docs: covered by P5, release: not a feature
Budget: strong
```

## Next

Run `/review-change` at the PR's HEAD.

## References

- `#375` — this fix's tracked issue.
- Feature 40 (`docs/features/40-versioned-skills-releases/`) — owns the release
  pipeline; AC-15/PE-004 is the PR-author credit this unit keeps.
- `docs/workflow/PACKAGES.md` — the release-body contract this unit writes down.
