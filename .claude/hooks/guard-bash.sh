#!/usr/bin/env bash
# PreToolUse(Bash): block commands that are destructive or that bypass the harness.
# Exit 2 = block; stderr is shown to Claude as the reason.
set -uo pipefail
cmd="$(jq -r '.tool_input.command // ""')"

block() {
  echo "Blocked by .claude/hooks/guard-bash.sh: $1" >&2
  exit 2
}

# Destructive file operations outside the project tree.
if grep -Eq '(^|[;&|[:space:]])rm[[:space:]]+(-[a-zA-Z]*[rf][a-zA-Z]*[[:space:]]+)+(/|~|\$HOME|\.\.)([[:space:]/]|$)' <<<"$cmd"; then
  block "recursive rm on /, ~, \$HOME or .. is not allowed."
fi

# History rewriting / bypassing verification.
grep -Eq 'git[[:space:]]+push[^;&|]*(--force|-f([[:space:]]|$))' <<<"$cmd" \
  && block "force push is not allowed. Create a new commit instead."
grep -Eq 'git[[:space:]]+reset[[:space:]]+--hard' <<<"$cmd" \
  && block "git reset --hard discards work. Use git revert or git stash."
grep -Eq 'git[[:space:]]+commit[^;&|]*--no-verify' <<<"$cmd" \
  && block "--no-verify skips checks. Fix the failing check instead."

# The feature list must only be edited with Edit/Write so the integrity hook can check it.
# Only match when the file is the write target (redirect, sed -i, tee, mv/cp/rm on the same
# command segment), so commands that merely mention the file (e.g. writing docs) still run.
writes_list='(>>?[[:space:]]*[^[:space:]]*feature_list\.json)|((^|[[:space:];&|(])(sed[[:space:]]+-i|tee|mv|cp|rm)[[:space:]][^;&|]*feature_list\.json)'
if grep -Eq "$writes_list" <<<"$cmd"; then
  block "modify harness/feature_list.json only with the Edit tool, and only its \"passes\" fields."
fi

# Skipping or disabling tests to get green.
grep -Eq '(test|it|describe)\.(skip|only)|--passWithNoTests' <<<"$cmd" \
  && block "skipping/focusing tests is not allowed. Fix the code or the test."

exit 0
