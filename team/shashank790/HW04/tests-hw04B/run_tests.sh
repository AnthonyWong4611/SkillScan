#!/bin/zsh

set -euo pipefail
setopt null_glob

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

rm -rf .compiled
"$SCRIPT_DIR"/../../../../resume/node_modules/.bin/tsc -p "$SCRIPT_DIR"/tsconfig.tests.json

test_files=(
  "$SCRIPT_DIR"/unit/*.test.mjs
  "$SCRIPT_DIR"/integration/*.test.mjs
  "$SCRIPT_DIR"/e2e/*.test.mjs
)

if (( ${#test_files[@]} == 0 )); then
  echo "No test files found."
  exit 1
fi

node --test "${test_files[@]}"
