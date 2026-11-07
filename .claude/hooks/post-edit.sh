#!/usr/bin/env bash
# PostToolUse(Edit|Write): fast feedback right after a file changes.
#  - harness/lessons.md -> validate the memory file format
#  - .ts/.tsx/.js/.mjs/.json/.css -> biome format + lint that one file
# Exit 2 feeds stderr back to Claude (the edit already happened; Claude must fix it).
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-$(pwd)}" || exit 0
file="$(jq -r '.tool_input.file_path // ""')"
[[ -z "$file" || ! -f "$file" ]] && exit 0
rel="${file#"$PWD"/}"

if [[ "$rel" == "harness/lessons.md" ]]; then
  if ! out="$(node scripts/check-lessons.mjs 2>&1)"; then
    printf '%s\n%s\n' "$out" "Fix the entry format (see the header of harness/lessons.md)." >&2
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
