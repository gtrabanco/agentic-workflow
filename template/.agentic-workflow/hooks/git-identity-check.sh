#!/usr/bin/env bash
# The identity guard's pre-commit shim (issue #514; unit 554; issue #1116).
#
# Layer 2's decision lives in the agentic-workflow CLI —
# `src/guard/git-identity.ts`, one implementation behind the
# `git-identity-check` subcommand, sharing its profile rule with the pi guard and
# with `scripts/push-identity-check.ts`. This file resolves that entry point,
# execs it and forwards the exit code; it reads and prints, and it never repairs,
# rewrites or retries.
#
# Resolution order (issue #1116): AGENTIC_WORKFLOW_BIN (tokenized, so a spaced
# `bunx -y @gtrabanco/agentic-workflow@<pin>` works as the override), the
# checkout-local bin (`packages/agentic-workflow/bin/agentic-workflow.ts`, dev),
# `agentic-workflow` on PATH, then the pinned package runner (`bunx -y`,
# `npx -y`, `pnpm dlx`). The pin is read at runtime from the installed package
# manifest or the machine-local pin file, never a version literal in the
# template. Total absence stays fail-closed.
#
# The guard is fail-closed: a host where the CLI is not installed cannot verify
# the identity, so the commit is refused and the message names the missing entry
# point. A missing tool is never reported as an invalid profile.
#
# Install (by consent, never by default): install from the annex's gate body,
#   ../../docs/workflow/GIT_IDENTITY_HARDENING.md §"Install the pre-commit hook"
# It resolves this store from git's common directory, so a linked worktree
# reaches the main checkout's shim; a root-relative link to this file or a
# store-relative chain line dies there on a missing path (issue #894).
#
# Exit: 0 the commit may proceed (or the project enforces nothing on commit);
#       1 the identity, the signing key or the profile is not what the project
#         approved — the commit is refused; a host with no CLI is refused the
#         same way, because an unverified identity is never an approved one;
#         2 the argv is unusable (the CLI's own usage error).
#
# Requirements: bash, git, and the agentic-workflow CLI.

set -u

# The package-runner pin: the same installed package manifest the docs' pin
# formula names, then the machine-local pin or a checkout manifest. Printed as
# one version or empty; never a hardcoded version literal.
resolve_package_pin() {
  local candidate version token
  local script_dir
  script_dir=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)
  for candidate in \
    "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json" \
    "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/agentic-workflow/package.json" \
    "${top:-}/node_modules/@gtrabanco/agentic-workflow/package.json" \
    "${top:-}/packages/agentic-workflow/package.json" \
    "${script_dir}/../../../packages/agentic-workflow/package.json"
  do
    [ -n "$candidate" ] && [ -f "$candidate" ] || continue
    version=$(awk -F'"' '/"version"/{print $4; exit}' "$candidate" 2>/dev/null || true)
    case "$version" in
      [0-9]*) printf '%s\n' "$version"; return 0 ;;
    esac
  done

  if [ -n "${top:-}" ] && [ -f "${top}/.agentic-workflow/hooks/runner.local" ]; then
    while IFS= read -r token || [ -n "$token" ]; do
      case "$token" in
        @gtrabanco/agentic-workflow@*)
          printf '%s\n' "${token#@gtrabanco/agentic-workflow@}"
          return 0
          ;;
      esac
    done < "${top}/.agentic-workflow/hooks/runner.local"
  fi

  for candidate in \
    "${top:-}/skills/runner-contract/references/RUNNER.md" \
    "${top:-}/.claude/skills/runner-contract/references/RUNNER.md" \
    "${script_dir}/../../../skills/runner-contract/references/RUNNER.md" \
    "${top:-}/template/docs/fix/_TEMPLATE/SPEC.md" \
    "${script_dir}/../../../template/docs/fix/_TEMPLATE/SPEC.md"
  do
    [ -n "$candidate" ] && [ -f "$candidate" ] || continue
    version=$(awk '
      /@gtrabanco\/agentic-workflow@[0-9]/ {
        split($0, a, "@gtrabanco/agentic-workflow@");
        split(a[2], b, /[^0-9A-Za-z.-]/);
        print b[1];
        exit;
      }
      /written_by: agentic-workflow@[0-9]/ {
        split($0, c, "agentic-workflow@");
        print c[2];
        exit;
      }
    ' "$candidate" 2>/dev/null || true)
    case "$version" in
      [0-9]*) printf '%s\n' "$version"; return 0 ;;
    esac
  done
  return 1
}

# A spaced override is a command plus its arguments (the issue's reproduction
# sets AGENTIC_WORKFLOW_BIN="bunx -y @gtrabanco/agentic-workflow"). A single
# token keeps the historical `exec "$bin"` path below.
if [ -n "${AGENTIC_WORKFLOW_BIN:-}" ]; then
  read -r -a override_argv <<< "${AGENTIC_WORKFLOW_BIN}"
  if [ "${#override_argv[@]}" -gt 1 ]; then
    exec "${override_argv[@]}" git-identity-check "$@"
  fi
fi

top=$(git rev-parse --show-toplevel 2>/dev/null || true)

# A checkout-local bin can only run when its crate graph resolves: the schema
# package beside the bin's own tree (a workspace install) or the one node -
# modules level up. Without it every runtime (node and bun alike) prints a
# module traceback instead of an answer, so an unfetched graph counts as no
# checkout-local bin and the resolution falls through. The launcher also
# needs its shebang interpreter (`#! /usr/bin/env node`) on the host.
graph_resolves() {
  local bin=$1 dir base
  dir=$(dirname -- "$bin")
  for base in "$dir" "$dir/.." "$dir/../.." "$dir/../../.." "$dir/../../../.."; do
    [ -d "$base/node_modules/@gtrabanco/agentic-workflow-schema" ] && return 0
  done
  return 1
}

if [ -z "${AGENTIC_WORKFLOW_BIN:-}" ] && [ -n "$top" ]; then
  launcher="$top/packages/agentic-workflow/dist/bin/agentic-workflow.js"
  if [ -x "$launcher" ] && command -v node >/dev/null 2>&1 && graph_resolves "$launcher"; then
    exec "$launcher" git-identity-check "$@"
  fi
  ts_bin="$top/packages/agentic-workflow/bin/agentic-workflow.ts"
  if [ -x "$ts_bin" ] && command -v bun >/dev/null 2>&1 && graph_resolves "$ts_bin"; then
    exec bun "$ts_bin" git-identity-check "$@"
  fi
fi

bin="${AGENTIC_WORKFLOW_BIN:-$(command -v agentic-workflow 2>/dev/null || true)}"

if [ -n "${bin}" ]; then
  exec "$bin" git-identity-check "$@"
fi

pin=$(resolve_package_pin || true)
if [ -n "$pin" ]; then
  package="@gtrabanco/agentic-workflow@${pin}"
  if command -v bunx >/dev/null 2>&1; then
    exec bunx -y "$package" git-identity-check "$@"
  fi
  if command -v npx >/dev/null 2>&1; then
    exec npx -y "$package" git-identity-check "$@"
  fi
  if command -v pnpm >/dev/null 2>&1; then
    exec pnpm dlx "$package" git-identity-check "$@"
  fi
fi

printf 'agentic-workflow git identity: the agentic-workflow CLI is not installed, so the identity cannot be verified and the commit is refused; install @gtrabanco/agentic-workflow or set AGENTIC_WORKFLOW_BIN\n' >&2
exit 1
