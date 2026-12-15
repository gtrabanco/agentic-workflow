#!/usr/bin/env bash
# AC validators for unit 1001-csv-export-command — AC1, AC2, AC3 end-to-end.
set -euo pipefail
cd "$(dirname "$0")/../../.." || exit 1
F=/tmp/fixture-1001.csv; rm -f "$F"
CLI="bun scripts/fixtures/golden-fixture/toy-cli.mjs"
$CLI add n1 add n2 export-csv "$F" >/dev/null
[ "$(wc -l < "$F")" -eq 3 ] || { echo "AC1 FAIL: expected header + 2 rows"; exit 1; }
rm -f "$F"; $CLI export-csv "$F" >/dev/null
[ "$(wc -l < "$F")" -eq 1 ] || { echo "AC2 FAIL: expected header only"; exit 1; }
rm -f "$F"
if $CLI export-csv 2>/dev/null; then echo "AC3 FAIL: missing-path export exited 0"; exit 1; fi
[ ! -e "$F" ] || { echo "AC3 FAIL: wrote $F"; exit 1; }
echo "AC1 AC2 AC3 PASS"
