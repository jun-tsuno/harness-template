#!/usr/bin/env bash
# Stop: don't let Claude finish a turn with broken code.
# If source/test files changed since HEAD, run typecheck + unit tests + feature list check.
# Exit 2 sends Claude back to work with the failure output.
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-$(pwd)}" || exit 0
input="$(cat)"

# Avoid an infinite loop: if we already blocked once in this stop cycle, let it stop.
[[ "$(jq -r '.stop_hook_active // false' <<<"$input")" == "true" ]] && exit 0

changed="$(git status --porcelain -- src tests e2e harness/feature_list.json 2>/dev/null)"
[[ -z "$changed" ]] && exit 0

run() {
  local label="$1"
  shift
  if ! out="$("$@" 2>&1)"; then
    printf 'Stop blocked: %s failed. Fix it before finishing.\n%s\n' "$label" "$(tail -n 40 <<<"$out")" >&2
    exit 2
  fi
}
run "pnpm typecheck" pnpm -s typecheck
run "pnpm test (unit)" pnpm -s test
run "feature list check" node scripts/check-feature-list.mjs
exit 0
