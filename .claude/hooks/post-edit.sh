#!/usr/bin/env bash
# PostToolUse(Edit|Write): fast feedback right after a file changes.
#  - feature_list.json -> run the integrity check (only `passes` may change, evidence required)
#  - .ts/.tsx/.js/.mjs/.json/.css -> biome format + lint that one file
# Exit 2 feeds stderr back to Claude (the edit already happened; Claude must fix it).
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-$(pwd)}" || exit 0
file="$(jq -r '.tool_input.file_path // ""')"
[[ -z "$file" || ! -f "$file" ]] && exit 0
rel="${file#"$PWD"/}"

if [[ "$rel" == "harness/feature_list.json" ]]; then
  if ! out="$(node scripts/check-feature-list.mjs 2>&1)"; then
    printf '%s\n%s\n' "$out" "Revert the disallowed change: only flip \"passes\", and only after the feature's E2E test passes." >&2
    exit 2
  fi
  exit 0
fi

case "$rel" in
  node_modules/* | .next/* | data/*) exit 0 ;;
  *.ts | *.tsx | *.js | *.mjs | *.json | *.css)
    if ! out="$(pnpm exec biome check --write --no-errors-on-unmatched "$rel" 2>&1)"; then
      printf 'biome found problems in %s:\n%s\n' "$rel" "$(tail -n 40 <<<"$out")" >&2
      exit 2
    fi
    ;;
esac
exit 0
