# Verifying a Pi host-version delta

**Owner of the method.** This document is the one home of *how* this repository
absorbs a new Pi host release. A release is executed as a unit that cites this
file; the file owns the method, the unit is the executor. It is
**project-domain**: it names a host because the repository integrates that host,
and it never becomes a product surface — nothing here belongs in `skills/`
(`IR7`).

Precedents, cited and never restated: [fix 694](../fix/694-pi-delta-migration/SPEC.md)
(Pi 1.2 → 1.6), [feature 752](../features/752-pi-delta-verification/SPEC.md)
(Pi 1.6.1 → 1.7.0). This document was written on the third application
(issue [#800](https://github.com/gtrabanco/agentic-workflow/issues/800),
Pi 1.7.0 → 1.8.0) precisely so a fourth is routine. Their `external-verify.md`
files are the evidence-carrier precedent, not a second method.

## Why a method at all

The host is a **peer**, not a dependency: `bun` auto-installs peers, so a new
release reaches the tree through the lockfile without touching a manifest. That
is what makes an unnoticed host bump possible at all, and it is why the delta
has to be *found* rather than *reported*: the peer pins are watched by
`scripts/pin-watch.mjs` (since issue #800), which is the early warning in front
of the PR-time `version-parity-gate.mjs --pins`.

## The six stages

Run them in order. Each stage names its input and the surface it writes.

### 1. Read the changelog

Read the **installed** package's own `CHANGELOG.md` — the pi.dev changelog lags
the release — and record the version, its date and the range you are covering.
One read, then stop reading: the goal is the delta's inventory, not its history.

### 2. Build the adopt / dismiss / route table

One row per changelog entry that can matter to either Pi package, each with a
verdict and a reason:

| verdict | meaning |
|---|---|
| **adopt** | a surface a package should use now; the row names the file that will use it |
| **dismiss** | no footprint in either package; the row says *why* (no such API in use, a provider this repository does not route, an export nobody imports) |
| **route** | real, but the fact belongs to another owner — another issue, another doc, an upstream dependency; the row names that owner |

A breaking change is never dismissed without naming the call site that would
have been hit. The table is the plan's input and the review's evidence: an entry
with no verdict is an unfinished stage.

### 3. Run the two-leg `tsc --noEmit`

`bun scripts/local-gate.mjs --only pi-compat-guard --jobs 1` (or the whole gate)
runs two legs against `packages/pi-agentic-workflow/src`:

- **floor leg** — the version the manifest's `peerDependencies` entry declares
  as its lower bound (`>=1.1.0` today);
- **latest leg** — whatever the registry's latest release is.

Both must print `tsc --noEmit clean`. Raising the peer floor is **not** part of
a delta unit: the floor moves only when a breaking change inside the range
touches a surface a package actually uses, and that is its own decision.

### 4. Replace the verified baseline

`packages/pi-agentic-workflow/README.md` §Notes carries **exactly one** dated
`Also verified against Pi <x.y.z> (<YYYY-MM-DD>)` entry, and
`packages/pi-agentic-workflow/test/verified-baseline.test.mjs` refuses a second
one, a date that is not a real day, a version below the floor, and a floor
sentence that disagrees with the manifest.

**Replace, never append.** The superseded entry is deleted in the same edit
(`IR6`); a delta that leaves both is the stale-baseline defect the suite exists
to catch.

### 5. Re-pin the event-matrix citation

`docs/workflow/CONFIG.md` `pi-event-reliability@1`'s `source` cell names the host
version whose typings the 41-event catalogue was re-read against. Re-count it
against the installed typings rather than trusting the previous number:

```bash
# The installed host is the authority; the pi.dev page lags the release.
TREE="$(dirname "$(readlink -f "$(command -v pi)")")/../.."
rg -o 'on\(event: "([a-z_]+)"' -r '$1' "$TREE/dist/core/extensions/types.d.ts" | sort -u | wc -l
```

The **listener rows do not move** unless a listener's own contract changed: a
release that publishes no new event leaves the table alone and only the
citation moves. The cell is machine-read (`AGENTS.md` `normative-surfaces@1`), so
a re-pin that moved a row fails `scripts/normative-drift.test.mjs`.

### 6. Re-derive the NaN catalog facts

The catalog is what the NaN preset routes on, and its `cached`-versus-`input`
rate pair is what `cache_posture` derives from. Re-derive it and check:

```bash
bun run --cwd packages/pi-nan-agentic-workflow check:model-facts
```

`immaterial` is a valid, green answer — it means the range changed no catalog
rate. A host fix that changes *how* a prompt is sent is not a catalog change:
measure its effect at the gateway and route the measurement, never edit a rate
to match a narrative.

### Then: the full gate

`bun scripts/local-gate.mjs` green at the head. A delta that skips this has
verified the host and not the repository.

## The evidence carrier

The unit's `external-verify.md` — `trimmable` in the unit-doc retention
declaration, which is exactly right: the receipts are durable in the unit doc's
`## Log` `E` lines and the carrier holds the working.

It must hold, per stage:

| Stage | What the carrier holds |
|---|---|
| 1 | the version, date and range read, and the file that stated them |
| 2 | the full adopt/dismiss/route table |
| 3 | both leg lines verbatim (`pi leg <x>: tsc --noEmit clean`) and the gate exit |
| 4 | the one/zero counts of the dated baseline entries |
| 5 | the re-counted event total, the live doc's date, and the listener row count |
| 6 | the `check:model-facts` verdict, and the gateway measurement when one ran |

## The four checks, and what each one refuses

| Check | Carrier | Refuses |
|---|---|---|
| `verified-baseline` (`packages/pi-agentic-workflow/test/verified-baseline.test.mjs`) | the README | a second dated entry, an unreal date, a baseline below the floor, a floor sentence that disagrees with the manifest |
| `pi-event-reliability` (the `pi-event-reliability@1` block + `scripts/normative-drift.test.mjs`) | `docs/workflow/CONFIG.md` | a citation row with no grammar, a listener row that drifted, a `source` cell that stops being machine-readable |
| `pi-compat-guard` (`scripts/local-gate.mjs` step) | the gate | `src/` compiling against neither the floor nor `latest`, a declared dependency with no workspace sibling |
| `derive-model-facts --check` (`packages/pi-nan-agentic-workflow`) | the capability record | a committed record that disagrees with the installed provider package |

## Traps this method exists to prevent

- **A peer is not a pin.** A new host release never edits a manifest, so nothing
  in a diff looks like a dependency change. `pin-watch` reports it now; before
  issue #800 the whole 1.7.0 → 1.8.0 window passed with no filed issue.
- **A host fix can be inert for this provider.** Pi gates several compatibility
  behaviours on `provider` / `baseUrl` (`detectCompat`), and the NaN provider is
  neither `deepseek` nor a `deepseek.com` host — a DeepSeek-shaped fix therefore
  does not engage, and no adoption may be claimed for it. Measure, then say so.
- **A prompt update is not a rate.** Caching behaviour belongs to the gateway and
  the model, so it routes to the cache owners; the capability record only moves
  when the catalog does.
- **`release.mjs apply` writes the changelogs, not a unit.** A package
  `CHANGELOG.md` row lands at cut time; hand-editing one is a defect.
