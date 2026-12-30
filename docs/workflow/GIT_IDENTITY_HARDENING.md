# Git identity & signing hardening

A signed commit proves *a key signed bytes*. It proves nothing about **who** the
commit is attributed to: a leaked fixture identity or an agent's deliberate
`user.name` produces exactly the same valid signature as the owner's own commit.
The repository this scaffold ships from measured the cost — three leaks in nine
days, 139 of 4,437 commits on `origin/main` carrying the wrong author, every one
of them shown as "verified" in the forge UI.

This page is the annex for **your** project: what the guard does, how to install
the opt-in half, the environment layout that makes identity drift hard to
produce, and what is deliberately **not** recommended. `init-workspace` applies
none of it without an explicit yes.

## The two layers, and why both exist

| Layer | Carrier | Sees | Does not see |
|---|---|---|---|
| 1 — agent config-write guard | the `pi-agentic-workflow` extension | every `bash` call a model asks the host to run | a script the model launches, a `!` command the human types, another agent host, variable indirection |
| 2 — fail-fast verification | the pre-commit hook, and a push-range check in the project's pre-push step | every commit made in this checkout (hook) and every never-published commit of the push range (the check) | a commit made elsewhere and pushed from a machine without either |

Layer 1 stops the *intent*; Layer 2 stops the *result*. Two of the three recorded
leaks came from processes Layer 1 cannot see, which is why Layer 2 is not
optional in a repository that cares about attribution.

## One profile, three readers

The approved identity lives in the unified config, base file, section
`gitIdentity` — never in a second file:

```jsonc
// .pi/agentic-workflow.json5 — or the .json/.jsonc beside it (#740); project wins over global
{
  "gitIdentity": {
    // off | commit | push | push-upstream | commit-and-push | commit-and-push-upstream
    // `off` is inert and the default; `push` judges a push to any remote,
    // `push-upstream` only the branch's tracked upstream remote
    "enforce": "commit-and-push-upstream",
    "approved": {
      "name": "Contributor Name",                     // git user.name
      "email": "contributor@example.com",             // git user.email
      "fullName": "Contributor Legal Name",           // legal name, checked against the key's UID (openpgp)
      "format": "openpgp",                           // openpgp (default) or ssh
      "signingKey": "0123456789ABCDEF",               // key id, fingerprint, or ssh key path
      "signingKeys": ["0123456789ABCDEF"],            // the same fact, one entry per machine
      "signing": "allowed",                           // required | allowed (default) | off (sign-off)
    },
    "agentGuard": {
      "allow": [],                                    // config keys the agent may write locally, e.g. ["user.name"]
    },
  },
  // The guard's disposition lives in the `guard` section (issue #626): allow,
  // deny or ask. `deny` is the retired `block` — it refuses without prompting;
  // `allow` stands the guard down (headless included); `ask` asks when the host
  // has a UI and refuses when it cannot.
  "guard": {
    "gitIdentity": { "mode": "ask" },
  },
}
```

Only the declared facts are verified: a profile with `name` and `email` and no
key checks exactly those two. `enforce: "off"`, or no profile at all, leaves every
carrier inert — an install that never configures identity is never blocked.

**The scope the project declares is a fact about its situation, not a preference
for laxity.** `push` means "every commit I publish must carry my identity, to any
remote"; `push-upstream` means "only what lands upstream is mine to vouch for", so
a contributor whose `origin` is a personal fork pushes to the fork freely and the
check applies when the same commits are pushed to the tracked upstream. An
unenforced project and an enforced one differ by one word, and nothing between
them is a hole: a caller that names no remote keeps the check (see
[the push scope](#the-push-scope)).

The corporate case is the same shape: `name`, a legal `fullName`, the
organisation `email`, and the certificate or SSH key that must sign. `fullName`
is verified against an OpenPGP key's UID lines; with an SSH key there is no UID,
so declaring `fullName` with `format: "ssh"` is refused rather than silently
ignored — declare the key path in `signingKey` instead.

## Install the pre-commit hook (opt-in, by consent)

The gate is a hook **body**, never a relative path. A git hook runs in the
checkout that made the commit, while the store it execs
(`.agentic-workflow/hooks/`) belongs to the checkout that installed it — and a
linked worktree has no store of its own. The body therefore asks git for the
repository's **common directory** and reaches the main checkout's shim, keeping
the worktree root as the second candidate (a project that tracks its store has it
in every worktree). Rooting the store at `git rev-parse --show-toplevel` was the
defect: it answered the *worktree*, so every worktree commit died on a missing
file before the guard could run (issue #894).

```sh
# the guard ships in the scaffold store
ls .agentic-workflow/hooks/git-identity-check.sh
# it is a shim: the decision and the profile rule live in the universal CLI.
# Resolution order: AGENTIC_WORKFLOW_BIN (tokenized, so a spaced package runner
# works), the checkout-local bin — the built launcher
# (packages/agentic-workflow/dist/bin/agentic-workflow.js) first, then the dev
# bin/agentic-workflow.ts through bun — where the runtime's own graph resolves
# (both bins are skipped, falling through, on a host missing node/bun or the
# schema package unfetched), agentic-workflow on PATH, then the
# pinned package runner: bunx -y, npx -y or pnpm dlx. Total absence still
# refuses the commit.
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") git-identity-check --help

# write the gate beside this checkout's hooks — asked of git, which answers with
# the MAIN checkout's directory from a linked worktree
hooks="$(git rev-parse --git-path hooks)"
cat > "$hooks/git-identity-gate" <<'SH'
#!/usr/bin/env bash
# Git identity gate (pre-commit) — installed by consent, never by default.
#
# The guard is the project store's shim (`.agentic-workflow/hooks/`), and a store
# belongs to the checkout that installed it: a linked worktree has none of its
# own, so the main checkout is resolved from git's common directory. Rooting the
# store at `git rev-parse --show-toplevel` answered the *worktree* and killed
# every worktree commit on a missing file before the guard could run (issue #894).
set -u

top="$(git rev-parse --show-toplevel)" || exit 1
common="$(git -C "$top" rev-parse --git-common-dir)" || exit 1
case "$common" in
  /*) main="$(dirname "$common")" ;;
  *) main="$(dirname "$top/$common")" ;;
esac

guard="$main/.agentic-workflow/hooks/git-identity-check.sh"
[ -f "$guard" ] || guard="$top/.agentic-workflow/hooks/git-identity-check.sh"
if [ ! -f "$guard" ]; then
  printf 'git identity: no guard at %s; the identity cannot be verified, so the commit is refused (install the identity hook, or commit with --no-verify and record why)\n' \
    "$main/.agentic-workflow/hooks/git-identity-check.sh" >&2
  exit 1
fi

# A source checkout resolves its own CLI; a project install leaves the variable
# alone and the shim resolves the CLI from PATH.
bin="$main/packages/agentic-workflow/bin/agentic-workflow.ts"
if [ -z "${AGENTIC_WORKFLOW_BIN:-}" ] && [ -f "$bin" ]; then
  AGENTIC_WORKFLOW_BIN="$bin"
  export AGENTIC_WORKFLOW_BIN
fi

exec bash "$guard" "$@"
SH
chmod +x "$hooks/git-identity-gate"

# no existing hook: the gate is the pre-commit hook
ln -s git-identity-gate "$hooks/pre-commit"

# an existing pre-commit hook: chain one line at its top instead
#   "$(git rev-parse --git-path hooks)/git-identity-gate" || exit 1
```

The shim resolves its CLI in order: `AGENTIC_WORKFLOW_BIN` (tokenized, so a
spaced `bunx -y @gtrabanco/agentic-workflow@<pin>` works), the checkout-local
bin — the built launcher
(`packages/agentic-workflow/dist/bin/agentic-workflow.js`) first, then the dev
bin (`packages/agentic-workflow/bin/agentic-workflow.ts`) through `bun`, each
candidate skipped when its host is missing (`node`/`bun`) or the crate's schema
graph is unfetched, never a node traceback instead of the refusal —
`agentic-workflow` on PATH, then the pinned package runner — `bunx -y`,
`npx -y`, `pnpm dlx`. With no transport at all it still refuses the commit with
exit 1.

A checkout with no guard anywhere refuses the commit by name: an install that
lost its shim is never read as an identity the project approved.

The hook reads the *resolved* identity (`git var GIT_AUTHOR_IDENT` /
`GIT_COMMITTER_IDENT`), so every layer that git already supports keeps working:
the global default, an `includeIf` per-project block, a consented repo-local
value, and `-c` per invocation (git exports `-c` to hooks through
`GIT_CONFIG_PARAMETERS`).

It refuses — it never repairs, never rewrites, never retries — and prints the
correct repair forms:

```sh
git config --show-origin --get-all user.name   # which file wins, and why
git config --show-origin --get-all user.email
git config --unset user.name                   # verb FIRST
git var GIT_AUTHOR_IDENT
git var GIT_COMMITTER_IDENT
```

**The inverted form is the incident.** `git config user.name --unset` does not
unset anything: it *sets* the literal value `--unset`, which then fails the
identity check forever after. The hook's text names the correct form for exactly
this reason.

When `commit.gpgsign` is true the hook also checks that the resolved signing key
exists (secret keyring for OpenPGP, file for SSH), that its format is the approved
one, and — when the profile declares `signingKey`/`signingKeys` — that it is one
of *those* keys.

## The signing policy

A second machine, a sign-off workflow and a corporate keyring are three
legitimate shapes a single "which key is approved" rule cannot express, so the
profile declares what a signature means (`approved.signing`):

| `signing` | A signed commit | An unsigned commit |
|---|---|---|
| `required` | the resolved key must exist and match the approved key(s) | refused — the project wants signatures |
| `allowed` (default) | the same checks, **except** that a machine whose `user.signingKey` does not resolve passes (gpg selects the key from the keyring by UID) | passes |
| `off` | refused — a sign-off workflow approves unsigned commits | passes |

`approved.signingKeys` is the per-machine form of `signingKey`: declare one entry
per machine and each machine's key is approved, so revoking one does not break
the others. The two declarations are a union — declare `signingKey` for the
canonical key and `signingKeys` for the rest, or only one of them.

The hook checks the *resolved* key, so a per-machine key needs no per-machine
configuration: `user.signingKey` (or the keyring default) is what the check reads.

## The push-range check

The same check exists in the workflow repository as a standalone gate over the
range a push is about to publish; a project that wires its own pre-push step
calls that gate with the range and fails the push on a non-zero exit. It
verifies every author **and** committer of the never-published commits of
`<base>..HEAD`:

```sh
git push --no-verify   # the escape hatch; record why
```

A run without a range is a usage error by design: a step with nothing to verify
must not be dispatched, and an absent base must never be read as a pass.

The workflow repository's own `pre-push` hook carries a second hatch —
`AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1`, which stands down the environment-bound
checks so a broken toolchain cannot trap a push. Attribution is not one of them:
the hook runs this check **before** that hatch and forwards its verdict, so the
hatch never makes a misattributed push publishable (issue #763 S2). `--no-verify`
remains the operator's explicit bypass, and it is recorded in the PR.

## The push scope

The check has two scopes, and the pushed remote decides which one applies:

- `push` — judge every push. The approved identity must be behind everything the
  project publishes, wherever it is published.
- `push-upstream` — judge only a push to the branch's tracked upstream remote. A
  contributor whose `origin` is a fork can push reviewed work to the fork under
  their own identity and let the upstream maintainer take it from there.

The tracked upstream is resolved in one order, and the resolution is printed when
it decides a skip:

1. the branch's own upstream ref (`@{upstream}` → `<remote>/<branch>`);
2. `branch.<name>.remote` — a branch that has not been pushed yet still names the
   remote git will track once it is;
3. the remote that owns the mainline (`refs/remotes/<remote>/HEAD`);
4. `origin`.

`pre-push` passes the remote being pushed to (`--remote`); a name that is not a
configured remote — a URL, an ad-hoc path — stays unnamed, and **an unnamed remote
keeps the check**. The scope can only ever skip a push whose remote is explicitly
named and differs from the upstream one, so a caller that forgets the flag loses
convenience, never the guard.

The workflow repository's gate takes the same range plus a `--remote` naming the
remote whose publishes define reachability.

What the range is respects reachability (issue #539): a commit already reachable
from a published ref — the remote mainline, and your pushed branch's own remote
tip passed as the base — cannot be changed by the push, so it is skipped and
only the never-published commits are judged. Without that rule, merging the
remote mainline into a branch puts that branch's already-published history in
the range and every merge-push fails over commits no local push could affect.

## Portability of the whole guard surface

The identity guard is one carrier of a set that must not assume one machine, one
remote and one forge. The rest — the turn-contract verifier, the merge wrapper and
the command guard — resolve their forge from the remote (`gh`, `glab`, `gt`; a
Bitbucket remote is refused with the message naming its absent CLI) and their
temporary directory through one shared helper. The matrix, the allowlist and the
degradation contract are documented where those hooks live:
[`.agentic-workflow/hooks/README.md`](../../.agentic-workflow/hooks/README.md). A
`rigidity-review` gate step audits that surface, so a hardcoded forge binary, a
`/tmp` fallback or an `origin/HEAD` coming back fails the gate instead of the next
external contributor.

## Test suites: `-c`, never `git config`

A fixture that writes configuration writes it into *whichever* file git resolves,
and that is not always the throwaway one — a `GIT_DIR` inherited from `git push`,
or a failed `mkdtemp`, sends the write into the shared checkout. The convention is
one invocation, one value:

```js
const ID = ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false"];
execFileSync("git", [...ID, "commit", "-qm", "fixture"], { cwd: root });
```

Pin the same rule in your project with a lint over your test carriers; this
repository's `scripts/git-config-writes.ts` is the reference implementation.
Strip the repository locators (`GIT_DIR`, `GIT_WORK_TREE`, `GIT_INDEX_FILE`, …)
from the environment before a suite runs — a `bunfig.toml` `[test] preload`
reaches a single-file run as well as a full suite.

## Recommended environment layout

None of this is applied by the workflow; each line is the operator's.

1. **`user.useConfigOnly = true`** — git refuses to invent an identity from the
   hostname. The failure is loud and early instead of a commit attributed to
   `root@buildbox`.
   ```sh
   git config --global user.useConfigOnly true
   ```
2. **One identity per project through `includeIf`** — the multi-identity layout,
   kept out of the repository and out of every agent's reach:
   ```gitconfig
   [user]
       useConfigOnly = true
       name = Personal Name
       email = personal@example.com
   [includeIf "gitdir:~/work/"]
       path = ~/.gitconfig-work
   ```
3. **`git config --show-origin --show-scope --list user\.`** as the first
   diagnostic for any attribution question: it names the file and the scope that
   won, which is the fact a repair needs.
4. **A dedicated signing key per machine**, with its public key uploaded once —
   a key shared across machines cannot be revoked without breaking the others.
5. **A guard for the other dangerous commands** (not identity-specific, and never
   a substitute for Layer 2): a permission layer that persists approvals and does
   not fail closed in a loop. Re-prompt fatigue is what makes an operator click
   through a real question.
6. **`pre-commit` + the push gate armed in CI for the branches you protect**, so a
   machine without the local hook still cannot publish a misattributed commit.

## Not recommended

- **Pinning identity with `GIT_CONFIG_COUNT` environment variables.** Rejected
  by owner decision (2026-11-11): it fights git's own layering and destroys
  legitimate per-project identities. At most an emergency-containment procedure
  for a machine that is actively leaking, never the design.
- **Rewriting published history to fix attribution.** It invalidates every
  signature and every SHA-bound receipt; only the owner may decide it.
- **Blocking `git config` wholesale.** Hermetic fixtures, the docs-generated
  merge driver and legitimate setup flows need it; the guard questions identity,
  signing, scope escalation and removal — not every write.
- **Automatic repair.** A tool that "fixes" identity overwrites the value the
  operator chose. Diagnose, refuse, print the command; the human decides.
- **A blanket permission gate with no persistence.** Asking the same question on
  every call trains the operator to approve without reading.

## What `init-workspace` does

Nothing from this page by default. It may *offer*, once, with an explicit yes:

- install the pre-commit hook (or chain it from an existing one);
- scaffold the `agentic-workflow` config (created as `.pi/agentic-workflow.json5`) with a `gitIdentity` block whose
  `enforce` is `off` and whose `approved` is empty, for the operator to fill in.

A "no" is remembered for the session and installs nothing.
