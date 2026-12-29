# Companion npm packages

> Deep reference for the guide's `## Deep references` index. `AGENTS.md` keeps
> only the pointer, so these rules are read when `packages/` is touched, never on
> every session.

## Packages

Fourteen members: six source packages and eight optional platform binary packages.
Issue #1124 added the sixth source package — the **optional QDivZero companion
preset** `@gtrabanco/pi-qdiv0-agentic-workflow` (the `qdiv0` provider profile,
the model ladder, the capability record and the Clef 2 decision donation as
data, registering into the pi package's provider-preset seam at load time and
applied to the decision env channel so `signal run` resolves it).
Unit 1109 added the fifth — the **host-neutral core**
`@gtrabanco/pi-core` (routing, conductor, guards, config, stateflow, telemetry,
the `capabilities@1` manifest, the donation seams and their env-channel
materialization), which
`@gtrabanco/pi-agentic-workflow` now adapts over rather than carrying. Issue #388
added the fourth — the **optional NaN.builders companion preset**
`@gtrabanco/pi-nan-agentic-workflow` (the `nan` provider
profile, the model ladder and quota-tier routing as data, registering into the
pi package's provider-preset seam at load time). The other eight are the
`@gtrabanco/agentic-workflow-<os>-<arch>[-musl]` packages: each ships one
compiled runner binary for its target, selected by npm/bun through `os`, `cpu`
and `libc` so an install downloads only the host package. The crate's
`optionalDependencies` pin them exactly; its launcher executes the host binary
and falls back to the emitted JS CLI when the optional package is absent. The
pi layer's neutrality is a measurable gate, not prose:
`packages/pi-core/test/vendor-neutral.test.ts` fails the suite if
the main package's src or README names a provider the code does not resolve
from the seam — a vendor model ladder is only ever sanctioned in a companion
preset package; adding one is adding a `packages/<name>/` member the workspace,
parity gate and release train pick up automatically.

The packages under `packages/` are members of a **bun workspace**: a private
root `package.json` declares `workspaces: ["packages/*"]` and carries no
identity of its own. Members link each other **from the folder**, so a package
that pins a sibling installs that sibling's working copy — not a published
tarball — while the manifest keeps the exact version every consumer receives
(`npm publish` does not rewrite a `workspace:` spec, so the exact version is
what ships and the protocol is never used). The reason is not convenience: a
sibling pin used to name a version that only existed **after** the merge that
changed it, so a bump and its pin move could never share a commit — the pin
named an unpublished version (uninstallable) and the lockfile could not be
regenerated before the publish `--frozen-lockfile` requires. The workspace
removes that ordering trap; the pin rule below is still enforced, and install
itself enforces it (a pin that does not match the member's version resolves
from the registry and fails).

- **bun is the package manager, everywhere, with ONE lockfile.** `bun.lock` at
  the repository root (committed) is the sole lockfile for every member:
  install at the root with `bun install --frozen-lockfile`, or from a member
  directory (bun resolves the workspace root and installs the whole graph);
  run scripts with `bun run <script>`. A `bun.lock` or `package-lock.json`
  inside a package is drift — it would resolve that package's siblings from the
  registry instead of from the folder — and `tests/workspace-lock-policy.test.ts`
  fails the suite if one appears (both npm lockfiles resurrected once, on main,
  and had to be removed again). The npm CLI is still used for the publish step
  only (Trusted Publishing + `--provenance` are npm-CLI-specific tooling Bun
  doesn't replicate).
- **Dependency versions are pinned; floating specs are not.** Every `dependencies`/`devDependencies` entry names a version a fresh resolution may install: a full release (`6.0.3`) or a **deliberate partial pin** (`6`, `7`, `6.0`). A partial pin is a claim about the dependency, and it always carries its reason — the compiler is the standing example: TypeScript **honours semver** and is a well-maintained project, so a major-only pin still receives the fixes and the performance work of every 7.x release without a manifest edit, and this repository wants the speed of the native compiler. Refused, with no exception: `^`, `~`, `*`, `latest`, any other dist-tag, `x` ranges, and the local-only protocols `file:`, `link:`, `workspace:`, `git+` — each lets an install resolve to bytes nobody reviewed without the dependency having earned that trust. The committed `bun.lock` still records the exact resolution for every pin, partial or full, so byte-for-byte reproducibility does not depend on how precise the manifest specifier is. A partial pin is invisible to the `--pins` half of the parity gate (it verifies exact pins only), so it moves on the owner's deliberate `fix(deps)` cadence, not on a gate's nudge. `peerDependencies` stay ranges by nature (they resolve against the host's own version — e.g. the pi peer). Dependency **upgrades are deliberate `fix(deps)` PRs on a cadence** (not side effects of other work): bump the pinned versions, re-run the gate, ship as a patch.
- **Version bumps are manual and same-PR — and CI-enforced (feature 75, #292; trigger set extended to every package in feature 40).**
  Bump `version:` in the touched package's `package.json` and add a row to the
  "Companion npm packages" table in `CHANGELOG.md` in the same PR — or, since
  feature 40, ship a valid `.changeset/*.md` declaring the package (the
  release train applies it at cut time). The rule is CI-enforced:
  `scripts/local-gate.mjs` runs `scripts/version-parity-gate.ts` (local-first
  rule: [`AGENTS.md`](../../AGENTS.md) → Verification) with two halves — the
  **content** half (offline, deterministic) fails any change under the trigger
  set of **every package under `packages/` (derived from the tree at runtime —
  a new package inherits the gate by existing; nothing to extend)** plus
  **`skills/**`** as the Pi package's staged content, unless each triggered
  package is bumped + has its CHANGELOG companion row or is declared by a
  changeset (the skills-content-source mapping is the gate's only declared
  constant — extend it if a new package ever becomes a `skills/` content
  source, and audit the gate if packages ever ship outside `packages/`); the
  **registry** half (a separate job, clearly-degraded-when-unreachable) fails
  an exact pin whose target has published a newer version,
  and — for pins whose target is a local package under `packages/` — fails a
  **pin ahead of the local version** (the one the merge publishes; verified
  offline even when the registry is unreachable): such a pin names a version no
  package carries and the registry never published, so no install can satisfy
  it — fix: pin the local version in the same PR. That direction is the rule's
  whole scope (issue #489); the reverse one belongs to the registry half,
  because the unified train sets every package to one version and rewrites every
  exact local pin to it — a pin *behind* its sibling is a state the pipeline
  cannot produce, a hand edit that creates one is rejected by the registry half
  whenever the registry answers, and offline it is a notice, never a verdict.
  The workspace makes that executable: the member resolves its sibling from
  the folder, so the pin may name a version the merge has not published yet,
  and the root lock stays installable with `--frozen-lockfile` (before the
  workspace, that instruction was unsatisfiable — the pin could only chase a
  publish). CI publishes on merge to `main` when the version differs from the
  registry — one consolidated workflow since 2026-10-28
  (`.github/workflows/publish.yml`; its jobs chain schema → crate → the pi
  pair → the nan companion → the qdiv0 companion, issue #502 + #1124;
  D-40-12); Trusted Publisher records pin the workflow filename — the nan
  companion's fourth record and the qdiv0 companion's fifth record each need
  their one-time registration on npmjs.com before the first publish (then:
  E403). Releases
  are cut by dispatching `publish.yml` with `mode: cut` (`channel: stable` =
  train + publish, dist-tag `latest`; `channel: canary` = a FULL-train
  prerelease cut — every package carries the same canary version, pins
  rebind with it, `@canary` never names two trains (owner decision
  2026-12-02, superseding feature 40's AC-08 filter)); `mode: suggest`
  previews the versions read-only; everything
  runs `scripts/release.mjs` in CI. The stable cut also rotates the docs
  site's version manifest (`apps/site/versions.json`): `stable` moves to the
  tag being cut and the previous stable joins the archive, inside the same
  release commit — so the tag `site-deploy.yml` builds from already names
  itself as stable, with no hand edit (owner: `apps/site/README.md` § Versions).
- **Changesets file-format adopted, tool not** (decided 2026-08-30; reopened by feature 40 / issue #180, 2026-10-28). The curated changelog tables above remain the durable release record; the GitHub release body itself is generated (see below). The 2026-08-30 rejection targeted the full changesets tool (workspace root, version-PR loop, Trusted Publisher re-binding); both reopening triggers have since fired — a third package landed and per-package snapshot channels are needed — so the **file format** is now the per-PR release intent: a `.changeset/*.md` (YAML frontmatter mapping `"<package>"` or `"<skill-name>"`: patch|minor|major — the highest severity in the set always wins the train (D-40-15) — plus a release-note body), linted by `scripts/lint-changeset.ts` and consumed by `scripts/release.mjs` at release time. A valid intent file declaring a package satisfies the version-parity gate's content half for that package in place of a manual package.json bump (the gate covers every package under `packages/` + `skills/` as the Pi package's content source); the tool's workspace machinery, version-PR loop and Trusted Publisher re-binding stay rejected.

**The release body is GitHub's** (owner decision 2026-12-02; supersedes the
rendered body of issue #375). Both channels open their release with
`gh release create … --generate-notes`: the body is the set of pulls GitHub
resolves for the range, with its own author credit, so there is no second
renderer to drift from the commits it describes and no 125,000-character ceiling
to shed a canary backlog against. The changeset bodies are still the release
INTENT and still reach a reader: the stable cut copies `.changeset/*.md` into its
release pull request before `release.mjs apply` consumes them, and the applied
summaries stay in `CHANGELOG.md` and each package's changelog section. What the
script owns is the plan — versions, pins, changelog rows — never prose.

**Internal changesets declare the nil user outcome.** (owner decision
2026-12-25, OQ6; the 2026-12-16 decision). An internal improvement — a
repository-internal repair with no user-facing consequence, good or bad — still
ships a `.changeset/*.md`: the version-parity gate stays fed. Its **body**
states the nil outcome with the literal marker line `doc-provenance: internal —
no user-facing outcome …` (a `doc-provenance: internal — no user-facing
surface …` spelling is equally valid). `scripts/lint-changeset.ts` validates
the marker's **shape** when the line is present — a bare
`doc-provenance: internal` with no nil-outcome phrase, or a phrase claiming a
user outcome, fails closed — and never heuristically classifies an ordinary
release note: absence of the marker means an ordinary, user-facing change.
The historical `CHANGELOG.md` companion rows were scanned detection-only
(`CHANGELOG.md` is append-only and nothing was rewritten).