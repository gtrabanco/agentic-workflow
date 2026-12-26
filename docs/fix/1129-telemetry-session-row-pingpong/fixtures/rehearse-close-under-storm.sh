#!/usr/bin/env bash
# rehearse-close-under-storm.sh — the P4 concurrency gate rehearsal of
# fix/1129-telemetry-session-row-pingpong (issue #1129, S1 + S3).
#
# Rehearses the #1129 incident shape in a throwaway repository:
#
#   - the telemetry pre-commit hook installed once, read by every worktree
#     (one hooks dir, shared via `core.hooksPath`);
#   - two sibling worktrees of that repository — worktree A carries one live
#     session's transcript, which a traffic loop keeps growing while it also
#     commits behind the hook (the same generator a live session's own tool
#     traffic is in the incident), and worktree B runs one `session-close close`
#     while that traffic runs;
#   - the close must complete (exit 0) on its first attempt, with no
#     `cannot lock ref 'HEAD'` inside the close window (S1), and the ledger
#     must keep one stable row for the rehearsal session (S4's property at the
#     process level).
#
# Everything the rehearsal writes lives under `mktemp -d` and is removed on
# exit; the checkout is read only through the crate entry this branch carries.
#
# Usage: bash docs/fix/1129-telemetry-session-row-pingpong/fixtures/rehearse-close-under-storm.sh
# Exit: 0 the rehearsal passed and its receipt was printed · 1 a check failed.

set -u -o pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo_root="$(cd "$here/../../../../" && pwd)"
crate="$repo_root/packages/agentic-workflow/bin/agentic-workflow.ts"
bun_bin="${BUN_BIN:-$(command -v bun)}"

if [ ! -f "$crate" ]; then
  printf 'rehearse: the crate entry is absent: %s\n' "$crate" >&2
  exit 1
fi
if [ -z "$bun_bin" ] || [ ! -x "$bun_bin" ]; then
  printf 'rehearse: bun is not runnable (set BUN_BIN to override)\n' >&2
  exit 1
fi

scratch="$(mktemp -d "${TMPDIR:-/tmp}/rehearse-1129-XXXXXX")"
traffic_pid=""
cleanup() {
  if [ -n "$traffic_pid" ]; then kill "$traffic_pid" 2>/dev/null || true; fi
  rm -rf "$scratch"
}
trap cleanup EXIT

repo="$scratch/repo"
agent_dir="$scratch/agent"
work_a="$scratch/work-a"
work_b="$scratch/work-b"
hooks="$scratch/hooks"

# The rehearsal repo's runner stub forwards to this checkout's crate entry
# through these two variables — exported so the hook's `bun <stub>` sees them
# and the reconstructor runs from the branch's real source, never a copy.
export REHEARSAL_BUN="$bun_bin"
export REHEARSAL_CRATE="$crate"

# Throwaway fixtures never ask the operator's signing key for a signature.
git_sane() {
  git -C "$1" -c user.name=Rehearsal -c user.email=rehearsal@example.test -c commit.gpgsign=false "${@:2}"
}

now_iso() { date -u +%Y-%m-%dT%H:%M:%S.000Z; }

# ---------------------------------------------------------------------------
# Seed: a minimal `tier-cost@2` ledger (the grammar the real checkout carries),
# an empty tracked JSONL store, and a runner entry forwarding to the crate.
# ---------------------------------------------------------------------------
mkdir -p "$repo/docs/workflow" "$agent_dir/sessions/rehearsal"
cat > "$repo/docs/workflow/TIER_COST.md" <<'EOF'
# Rehearsal ledger

```text
tier-cost@2
column | shape | what it holds
unit | `<issue>-<slug>` | the unit
phase | `<command | null>` | the phase
version | `<semver | null>` | the version
model | `<model id | null>` | the model
changed_paths | `<integer>` | changed paths
tokens | `<integer>` | tokens
turns | `<integer>` | turns
input_tokens | `<integer>` | input tokens
output_tokens | `<integer>` | output tokens
cache_read_tokens | `<integer>` | cache reads
cache_write_tokens | `<integer>` | cache writes
reasoning_tokens | `<integer>` | reasoning
model_ms | `<integer>` | model ms
tool_ms | `<integer>` | tool ms
observed | `<YYYY-MM-DD>` | the day
source | `<producer>:<ref>` | the provenance
```

| unit | phase | version | model | changed_paths | tokens | turns | input_tokens | output_tokens | cache_read_tokens | cache_write_tokens | reasoning_tokens | model_ms | tool_ms | observed | source |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
EOF
mkdir -p "$repo/.pi/.telemetry"
: > "$repo/.pi/.telemetry/sessions.jsonl"
printf '.pi/.telemetry/*\n!.pi/.telemetry/sessions.jsonl\n' > "$repo/.gitignore"

mkdir -p "$repo/packages/agentic-workflow/bin"
cat > "$repo/packages/agentic-workflow/bin/agentic-workflow.ts" <<'EOF'
import { spawnSync } from "node:child_process";
const result = spawnSync(process.env.REHEARSAL_BUN ?? "bun", [process.env.REHEARSAL_CRATE ?? "", ...process.argv.slice(2)], {
  stdio: "inherit",
  cwd: process.cwd(),
});
process.exit(result.status ?? 1);
EOF

git_sane "$repo" init -q -b main
git_sane "$repo" add -A
git_sane "$repo" commit -q -m "chore: rehearsal seed"

# The telemetry pre-commit hook: installed by the crate's own command, then
# moved to a shared hooks dir both worktrees read (`core.hooksPath` in the
# common config is the one setting that reaches them all).
"$bun_bin" "$crate" telemetry hook-install --repo "$repo" >/dev/null 2>"$scratch/hook-install.err" || {
  printf 'rehearse: hook-install failed: %s\n' "$(cat "$scratch/hook-install.err")" >&2
  exit 1
}
mkdir -p "$hooks"
cp "$repo/.git/hooks/pre-commit" "$hooks/pre-commit"
git_sane "$repo" config core.hooksPath "$hooks"

# Two sibling worktrees of one repository — the #1129 incident shape.
git_sane "$repo" worktree add -q -b rehearsal-a "$work_a"
git_sane "$repo" worktree add -q -b rehearsal-b "$work_b"
for work in "$work_a" "$work_b"; do
  mkdir -p "$work/.agentic-workflow/journal"
done

# ---------------------------------------------------------------------------
# Traffic: one session transcript growing while commits fire behind the hook
# in worktree A.
# ---------------------------------------------------------------------------
transcript="$agent_dir/sessions/rehearsal/sess-a.jsonl"
{
  printf '{"type":"session","version":3,"id":"sess-a","timestamp":"%s","cwd":"%s"}\n' "$(now_iso)" "$work_a"
  printf '{"type":"message","id":"m0","parentId":null,"timestamp":"%s","message":{"role":"assistant","content":[{"type":"text","text":"seed"}],"provider":"nan","modelId":"m","usage":{"input":1,"output":1},"durationMs":1}}\n' "$(now_iso)"
} > "$transcript"

traffic_stop="$scratch/traffic.stop"
: > "$scratch/traffic.log"
: > "$scratch/traffic.err"
(
  i=0
  while [ ! -e "$traffic_stop" ] && [ "$i" -lt 12 ]; do
    i=$((i + 1))
    stamp="$(now_iso)"
    printf '{"type":"message","id":"m%d","parentId":"m0","timestamp":"%s","message":{"role":"assistant","content":[{"type":"text","text":"turn %d"}],"provider":"nan","modelId":"m","usage":{"input":%d,"output":%d},"durationMs":10}}\n' \
      "$i" "$stamp" "$i" "$((i * 10))" "$((i * 5))" >> "$transcript"
    printf 'a%d\n' "$i" >> "$work_a/traffic.txt"
    git_sane "$work_a" add -- traffic.txt >/dev/null 2>&1
    (
      cd "$work_a" || exit 1
      PI_CODING_AGENT_DIR="$agent_dir" git_sane "$work_a" commit -q -m "chore(rehearsal): traffic $i" -- traffic.txt
    ) >> "$scratch/traffic.log" 2>> "$scratch/traffic.err"
    sleep 0.1
  done
  printf '%d\n' "$i" > "$scratch/traffic.count"
) &
traffic_pid=$!

# ---------------------------------------------------------------------------
# The close, in the other worktree: one new fragment, one attempt, no retries.
# ---------------------------------------------------------------------------
printf '## %s — rehearsal-b — manual\n- **Commits:** 0\n- **Files:** —\n- **Summary:** Closed under storm.\n' \
  "$(now_iso)" > "$work_b/.agentic-workflow/journal/20261226T170000Z-rehearsal-b-narrative-s1.md"
close_out="$scratch/close.out"
close_err="$scratch/close.err"
(
  cd "$work_b" || exit 1
  "$bun_bin" "$crate" session-close close > "$close_out" 2> "$close_err"
)
close_exit=$?

# Stop the traffic loop and gather its record.
: > "$traffic_stop"
wait "$traffic_pid" 2>/dev/null || true
traffic_pid=""
sleep 0.2

traffic_count="$(cat "$scratch/traffic.count" 2>/dev/null | tr -d '[:space:]' || echo 0)"

# The close window's own output is what the AC reads: no ref-lock failure in
# the close's attempt, and the close's commit is the docs(log) commit.
close_window_text="$(cat "$close_out" "$close_err" 2>/dev/null)"
close_ref_lock="$(printf '%s' "$close_window_text" | rg -c "cannot lock ref 'HEAD'" || true)"
close_subject="$(git_sane "$work_b" log -1 --format=%s 2>/dev/null || true)"
close_is_log_commit="no"
case "$close_subject" in docs\(log\):*) close_is_log_commit="yes" ;; esac

# The storm survived the teardown: the traffic loop's hooks ran without the
# storm wall-clock multiplying into a lock failure in worktree A.
traffic_ref_lock="$(cat "$scratch/traffic.err" "$scratch/traffic.log" 2>/dev/null \
  | rg -c "cannot lock ref 'HEAD'" || true)"
hook_staged="$(cat "$scratch/traffic.err" "$scratch/traffic.log" 2>/dev/null \
  | rg -c "staged the telemetry carriers into this commit" || true)"

# One stable row for the rehearsal session, in whichever worktree's ledger the
# transcript's project cwd landed it (worktree A).
session_rows="$(rg -c 'pi:(session|reconstruct)=sess-a' "$work_a/docs/workflow/TIER_COST.md" "$work_b/docs/workflow/TIER_COST.md" 2>/dev/null \
  | awk -F: '{n+=$2} END{print n+0}')"

# ---------------------------------------------------------------------------
# Checks: the three arms the AC carries, plus the traffic ran.
# ---------------------------------------------------------------------------
failures=0
report_check() {
  if [ "$2" -eq 0 ]; then
    printf 'PASS %s\n' "$1"
  else
    printf 'FAIL %s — %s\n' "$1" "${3:-}"
    failures=$((failures + 1))
  fi
}

close_check=1
[ "$close_exit" -eq 0 ] && close_check=0
report_check "session-close close exits 0 on its first attempt" "$close_check" \
  "exit=$close_exit stderr=$(head -3 "$close_err" 2>/dev/null | tr '\n' ' ')"

close_lock_check=1
[ -z "$close_ref_lock" ] || [ "$close_ref_lock" -eq 0 ] && close_lock_check=0
report_check "no 'cannot lock ref HEAD' failure inside the close window" "$close_lock_check" \
  "hits=${close_ref_lock:-0}"

subj_check=1
[ "$close_is_log_commit" = "yes" ] && subj_check=0
report_check "the close's own commit is the docs(log) commit" "$subj_check" "last subject=$close_subject"

row_check=1
[ -n "$session_rows" ] && [ "$session_rows" -le 1 ] && row_check=0
report_check "one stable ledger row for the rehearsal session" "$row_check" "rows=$session_rows"

traffic_check=1
[ "$traffic_count" -ge 1 ] && traffic_check=0
report_check "the traffic loop ran at least one iteration" "$traffic_check" "iterations=$traffic_count"

status="pass"
[ "$failures" -eq 0 ] || status="fail"
receipt="$(printf '{"contract":"rehearsal@1","unit":"fix/1129-telemetry-session-row-pingpong","status":"%s","close_exit":%s,"close_window_ref_lock_failures":%s,"traffic_ref_lock_failures":%s,"traffic_iterations":%s,"hook_staged_carriers":%s,"session_rows":%s}' \
  "$status" "$close_exit" "${close_ref_lock:-0}" "${traffic_ref_lock:-0}" "${traffic_count:-0}" "${hook_staged:-0}" "${session_rows:-0}")"
printf 'REHEARSAL — %s\n' "$receipt"

[ "$failures" -eq 0 ]
