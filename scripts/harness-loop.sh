#!/usr/bin/env bash
# Runs the long-running-agent loop headlessly: one fresh Claude Code session per feature.
# Each session starts with a clean context window and gets its bearings from git, the
# progress log and the feature list (SessionStart hook), exactly like the article's
# "coding agent" sessions.
#
#   bash scripts/harness-loop.sh           # up to 3 sessions
#   bash scripts/harness-loop.sh 10        # up to 10 sessions
#
# Stops early when every feature passes or when a session leaves no new commit.
set -euo pipefail
cd "$(dirname "$0")/.."
MAX_SESSIONS="${1:-3}"

remaining() { jq '[.features[] | select(.passes | not)] | length' harness/feature_list.json; }

for i in $(seq 1 "$MAX_SESSIONS"); do
  left="$(remaining)"
  if [[ "$left" == "0" ]]; then
    echo "All features pass. Done."
    exit 0
  fi
  before="$(git rev-parse HEAD)"
  echo "=== session $i/$MAX_SESSIONS ($left features left) ==="
  claude -p "/next-feature" --permission-mode acceptEdits --output-format text \
    | tee "harness/.logs/session-$(date +%Y%m%d-%H%M%S).log"
  if [[ "$(git rev-parse HEAD)" == "$before" ]]; then
    echo "Session $i made no commit; stopping so a human can look at harness/claude-progress.txt."
    exit 1
  fi
done
echo "Reached $MAX_SESSIONS sessions; $(remaining) features left."
