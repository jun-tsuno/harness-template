#!/usr/bin/env bash
# SessionStart: inject the handoff state so every session starts oriented
# (the "get your bearings" step of the long-running-agent harness).
# Stdout of a SessionStart hook is added to Claude's context.
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-$(pwd)}" || exit 0

if [[ ! -d node_modules ]]; then
  pnpm install --frozen-lockfile >/dev/null 2>&1 \
    && echo "(session-start) installed dependencies with pnpm" \
    || echo "(session-start) WARNING: pnpm install failed; run it manually"
fi

echo "# Harness state (auto-injected by .claude/hooks/session-start.sh)"
echo
echo "## Git"
echo "branch: $(git branch --show-current 2>/dev/null)"
git log --oneline -n 5 2>/dev/null | sed 's/^/  /'
dirty="$(git status --porcelain 2>/dev/null | head -n 10)"
[[ -n "$dirty" ]] && { echo "uncommitted changes:"; sed 's/^/  /' <<<"$dirty"; }
echo

echo "## Features (harness/feature_list.json)"
if command -v jq >/dev/null 2>&1; then
  jq -r '
    (.features | map(select(.passes)) | length) as $done
    | "passing: \($done)/\(.features | length)",
      "next failing features (priority order):",
      (.features | map(select(.passes | not)) | sort_by(.priority) | .[:3][]
        | "  - \(.id) [p\(.priority)] \(.description)")
  ' harness/feature_list.json
else
  node scripts/check-feature-list.mjs
fi
echo

echo "## Last progress entry (harness/claude-progress.txt)"
awk '/^## /{buf=""} {buf=buf $0 "\n"} END{printf "%s", buf}' harness/claude-progress.txt
echo
echo "Follow the session routine in CLAUDE.md (or run /next-feature)."
