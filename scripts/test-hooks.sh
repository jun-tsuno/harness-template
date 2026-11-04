#!/usr/bin/env bash
# Self-test for the harness hooks: feeds sample hook payloads and checks exit codes.
#   bash scripts/test-hooks.sh
set -uo pipefail
cd "$(dirname "$0")/.."
export CLAUDE_PROJECT_DIR="$PWD"
fail=0

expect() { # expect <exit-code> <hook> <json> <label>
  local want="$1" hook="$2" json="$3" label="$4" got
  printf '%s' "$json" | bash ".claude/hooks/$hook" >/dev/null 2>&1
  got=$?
  if [[ "$got" == "$want" ]]; then
    echo "ok   [$hook] $label"
  else
    echo "FAIL [$hook] $label (exit $got, want $want)"
    fail=1
  fi
}

bash_payload() { jq -nc --arg c "$1" '{tool_name:"Bash",tool_input:{command:$c}}'; }

# guard-bash.sh: allowed
expect 0 guard-bash.sh "$(bash_payload 'pnpm test')" "allows pnpm test"
expect 0 guard-bash.sh "$(bash_payload 'git commit -m "feat: x"')" "allows normal commit"
expect 0 guard-bash.sh "$(bash_payload 'rm -rf .next')" "allows rm -rf inside project"
expect 0 guard-bash.sh "$(bash_payload 'jq .features harness/feature_list.json')" "allows reading feature list"
expect 0 guard-bash.sh "$(bash_payload $'cat > docs/x.md <<EOF\nsee harness/feature_list.json\nEOF')" "allows writing docs that mention the feature list"
# guard-bash.sh: blocked
expect 2 guard-bash.sh "$(bash_payload 'rm -rf /')" "blocks rm -rf /"
expect 2 guard-bash.sh "$(bash_payload 'rm -rf ~')" "blocks rm -rf ~"
expect 2 guard-bash.sh "$(bash_payload 'git push --force origin main')" "blocks force push"
expect 2 guard-bash.sh "$(bash_payload 'git push -f')" "blocks push -f"
expect 2 guard-bash.sh "$(bash_payload 'git reset --hard HEAD~1')" "blocks reset --hard"
expect 2 guard-bash.sh "$(bash_payload 'git commit --no-verify -m x')" "blocks --no-verify"
expect 2 guard-bash.sh "$(bash_payload "sed -i 's/false/true/' harness/feature_list.json")" "blocks sed on feature list"
expect 2 guard-bash.sh "$(bash_payload 'echo {} > harness/feature_list.json')" "blocks redirect to feature list"
expect 2 guard-bash.sh "$(bash_payload 'pnpm test -- --passWithNoTests')" "blocks --passWithNoTests"

# post-edit.sh: feature list integrity (work on a temp copy, then restore)
backup="$(mktemp)"
cp harness/feature_list.json "$backup"
edit_payload='{"tool_name":"Edit","tool_input":{"file_path":"'"$PWD"'/harness/feature_list.json"}}'
expect 0 post-edit.sh "$edit_payload" "accepts unchanged feature list"
jq '.features[8].description = "tampered"' "$backup" >harness/feature_list.json
expect 2 post-edit.sh "$edit_payload" "rejects changed description"
jq '.features[8].passes = true' "$backup" >harness/feature_list.json
expect 2 post-edit.sh "$edit_payload" "rejects passes=true without an E2E test"
jq 'del(.features[0])' "$backup" >harness/feature_list.json
expect 2 post-edit.sh "$edit_payload" "rejects removed feature"
cp "$backup" harness/feature_list.json
rm -f "$backup"

# stop-verify.sh: loop guard
expect 0 stop-verify.sh '{"stop_hook_active":true}' "lets Claude stop when already re-prompted"

exit "$fail"
