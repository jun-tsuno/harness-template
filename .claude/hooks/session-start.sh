#!/usr/bin/env bash
# SessionStart: orient the session. Stdout is added to Claude's context.
# The lessons themselves are loaded through the @harness/lessons.md import in CLAUDE.md;
# this hook only reports the repo state and reminds Claude that the lessons apply.
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-$(pwd)}" || exit 0

if [[ ! -d node_modules ]]; then
  pnpm install --frozen-lockfile >/dev/null 2>&1 \
    && echo "(session-start) installed dependencies with pnpm" \
    || echo "(session-start) WARNING: pnpm install failed; run it manually"
fi

echo "# Session context (auto-injected by .claude/hooks/session-start.sh)"
echo
echo "branch: $(git branch --show-current 2>/dev/null)"
git log --oneline -n 5 2>/dev/null | sed 's/^/  /'
dirty="$(git status --porcelain 2>/dev/null | head -n 10)"
[[ -n "$dirty" ]] && { echo "uncommitted changes:"; sed 's/^/  /' <<<"$dirty"; }
echo

if [[ -f harness/lessons.md ]]; then
  active="$(grep -c '^- status: active' harness/lessons.md || true)"
  echo "Project memory: ${active} active lessons in harness/lessons.md (loaded via CLAUDE.md)."
  echo "Treat them as hard rules for this session. Record new ones with /learn."
fi
