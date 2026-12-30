#!/usr/bin/env bash
# Consent-installed git fast path for the doc retrieval index (unit 65).
# init-workspace installs this ONE script as the three freshness hooks —
# .git/hooks/post-merge, post-checkout, post-rewrite — and only after an
# explicit yes. Best-effort by contract: it never fails a git operation,
# never writes to stdout, and is a silent no-op when no entry point resolves
# (the grep fallback holds — AC21).
#
# Resolution (issue #718), in order:
#   1. AGENTIC_WORKFLOW_BIN — the caller's explicit override;
#   2. the machine-local pin in .agentic-workflow/hooks/runner.local, which
#      init-workspace writes from the crate's own answer
#      (`runner resolve --json doc --sync --quiet`), one argv token per line.
#      This is what makes the hook run where the crate is not on PATH (a
#      `bunx` host), without the template carrying a second runner version
#      literal. A pin whose launcher no longer resolves counts as no pin.
#   3. `command -v agentic-workflow`;
#   4. no entry point — silent exit 0.
#
# usage (as any of the three hooks): index-sync.sh <hook-name...>
# always exits 0.
#
# The sync is bounded (issue #908): the sync child has been observed hanging
# forever when git spawns the hook (node event loop never drains), which
# blocked the git operation indefinitely. A clean sync takes 3-4.5s, so a
# clean run is never clipped; a hung one is killed and the hook still exits 0
# — stale index + the grep fallback is the declared degradation (AC21).

set -u

AGENTIC_WORKFLOW_HOOK_SYNC_TIMEOUT_S=15

# Run a command under the sync bound. `timeout` owns the wait object; shell
# return codes stay the sole success signal, so a timed-out (exit 124) sync is
# swallowed exactly like a failing one — never a git failure.
run_sync_bounded() {
  timeout "${AGENTIC_WORKFLOW_HOOK_SYNC_TIMEOUT_S}" "$@" >/dev/null 2>&1 || true
}

# Run the pinned argv verbatim (it already carries `doc --sync --quiet`).
# Returns 1 when there is no pin, when the pin names no launcher this host can
# execute (a stale pin after an uninstall or a moved checkout), so the caller
# falls through to `command -v` rather than ending in a no-op that skips it.
run_pinned_argv() {
  root=$(git rev-parse --show-toplevel 2>/dev/null || pwd -P)
  pin="${root}/.agentic-workflow/hooks/runner.local"
  [ -f "${pin}" ] || return 1
  argv=()
  while IFS= read -r token || [ -n "${token}" ]; do
    [ -n "${token}" ] && argv[("${#argv[@]}")]="${token}"
  done < "${pin}"
  [ "${#argv[@]}" -gt 0 ] || return 1
  case "${argv[0]}" in
    */*) [ -x "${argv[0]}" ] || return 1 ;;
    *) command -v "${argv[0]}" >/dev/null 2>&1 || return 1 ;;
  esac
  run_sync_bounded "${argv[@]}"
  return 0
}

if [ -z "${AGENTIC_WORKFLOW_BIN:-}" ] && run_pinned_argv; then
  exit 0
fi

# The override can be unusable on this host without lying: a `.ts` bin under
# node without bun crashes (ERR_MODULE_NOT_FOUND / bun: ESM scheme — the
# #1042 V4 class, fixed as this repair), the crate's own bins (the launcher
# `agentic-workflow.js`, the dev `agentic-workflow.ts`) crash with a node
# traceback when the schema graph beside them is unfetched, and the launcher's
# shebang interpreter must exist. In those shapes the override counts as no
# override — the caller falls through to PATH exactly like a stale pin — and
# the best-effort no-op keeps its contract.
override_runs() {
  local bin=$1 dir base style
  [ -n "$bin" ] && [ -x "$bin" ] || return 1
  style=direct
  case "$bin" in
    *agentic-workflow.js)
      command -v node >/dev/null 2>&1 || return 1
      style=launcher
      ;;
    *.ts)
      command -v bun >/dev/null 2>&1 || return 1
      style=bun
      ;;
  esac
  [ "$style" = direct ] && { override_style=direct; return 0; }
  dir=$(dirname -- "$bin")
  [ -n "$dir" ] || return 1
  for base in "$dir" "$dir/.." "$dir/../.." "$dir/../../.." "$dir/../../../.."; do
    [ -d "$base/node_modules/@gtrabanco/agentic-workflow-schema" ] && { override_style=$style; return 0; }
  done
  return 1
}

bin="${AGENTIC_WORKFLOW_BIN:-$(command -v agentic-workflow 2>/dev/null || true)}"

if [ -n "$bin" ] && ! override_runs "$bin"; then
  # the override cannot run on this host: fall through its one remaining leg,
  # a PATH entry (the stale-pin rule verbatim).
  bin="$(command -v agentic-workflow 2>/dev/null || true)"
fi

if [ -z "$bin" ] || ! override_runs "$bin"; then
  # No usable entry point on this host — nothing to refresh; grep remains the
  # universal fallback, so this hook is a no-op, not an error.
  exit 0
fi

if [ "${override_style:-direct}" = "bun" ]; then
  run_sync_bounded bun "$bin" doc --sync --quiet
else
  run_sync_bounded "$bin" doc --sync --quiet
fi
exit 0
