#!/usr/bin/env bash
# Self-test for the harness hooks: feeds sample hook payloads and checks exit codes / output.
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

expect_output() { # expect_output <yes|no> <hook> <json> <label>: does the hook print anything?
  local want="$1" hook="$2" json="$3" label="$4" out got
  out="$(printf '%s' "$json" | bash ".claude/hooks/$hook" 2>/dev/null)"
  [[ -n "$out" ]] && got=yes || got=no
  if [[ "$got" == "$want" ]]; then
    echo "ok   [$hook] $label"
  else
    echo "FAIL [$hook] $label (output: $got, want $want)"
    fail=1
  fi
}

bash_payload() { jq -nc --arg c "$1" '{tool_name:"Bash",tool_input:{command:$c}}'; }
prompt_payload() { jq -nc --arg p "$1" '{prompt:$p}'; }

# guard-bash.sh: allowed
expect 0 guard-bash.sh "$(bash_payload 'pnpm test')" "allows pnpm test"
expect 0 guard-bash.sh "$(bash_payload 'git commit -m "feat: x"')" "allows normal commit"
expect 0 guard-bash.sh "$(bash_payload 'rm -rf .next')" "allows rm -rf inside project"
expect 0 guard-bash.sh "$(bash_payload 'cat harness/lessons.md')" "allows reading lessons"
expect 0 guard-bash.sh "$(bash_payload $'cat > docs/x.md <<EOF\nsee harness/lessons.md\nEOF')" "allows writing docs that mention lessons"
# guard-bash.sh: blocked
expect 2 guard-bash.sh "$(bash_payload 'rm -rf /')" "blocks rm -rf /"
expect 2 guard-bash.sh "$(bash_payload 'rm -rf ~')" "blocks rm -rf ~"
expect 2 guard-bash.sh "$(bash_payload 'git push --force origin main')" "blocks force push"
expect 2 guard-bash.sh "$(bash_payload 'git push -f')" "blocks push -f"
expect 2 guard-bash.sh "$(bash_payload 'git reset --hard HEAD~1')" "blocks reset --hard"
expect 2 guard-bash.sh "$(bash_payload 'git commit --no-verify -m x')" "blocks --no-verify"
expect 2 guard-bash.sh "$(bash_payload 'echo "" > harness/lessons.md')" "blocks overwriting lessons"
expect 2 guard-bash.sh "$(bash_payload "sed -i '/L001/d' harness/lessons.md")" "blocks sed on lessons"
expect 2 guard-bash.sh "$(bash_payload 'git rm harness/lessons.md')" "blocks deleting lessons"
expect 2 guard-bash.sh "$(bash_payload 'pnpm test -- --passWithNoTests')" "blocks --passWithNoTests"

# lesson-capture.sh: reminds on corrections / standing rules only
expect_output yes lesson-capture.sh "$(prompt_payload '今後は main に直接コミットしないで')" "reminds on a Japanese standing rule"
expect_output yes lesson-capture.sh "$(prompt_payload "Don't use npm here")" "reminds on an English prohibition"
expect_output no lesson-capture.sh "$(prompt_payload 'カードに期限を設定できるようにして')" "stays quiet on a normal request"

# post-edit.sh: lessons format (work on a temp copy, then restore)
backup="$(mktemp)"
cp harness/lessons.md "$backup"
edit_payload='{"tool_name":"Edit","tool_input":{"file_path":"'"$PWD"'/harness/lessons.md"}}'
expect 0 post-edit.sh "$edit_payload" "accepts valid lessons"
printf '\n## L999: entry without fields\n' >>harness/lessons.md
expect 2 post-edit.sh "$edit_payload" "rejects a lesson without type/why/source/status"
cp "$backup" harness/lessons.md
sed 's/^- type: gotcha$/- type: maybe/' "$backup" >harness/lessons.md
expect 2 post-edit.sh "$edit_payload" "rejects an unknown lesson type"
cp "$backup" harness/lessons.md
rm -f "$backup"

# post-edit.sh: コーディング規約（一時コンポーネントで違反を作って確認し、最後に削除）
tmp_dir="src/components/ZzHookTest"
mkdir -p "$tmp_dir"
src_payload() { jq -nc --arg f "$PWD/$1" '{tool_name:"Write",tool_input:{file_path:$f}}'; }
write_component() { printf '%s\n' "$@" >"$tmp_dir/ZzHookTest.tsx"; }

write_component '/** テスト用 */' 'export function ZzHookTest() {' '  return <div className="p-1" />;' '}'
expect 0 post-edit.sh "$(src_payload "$tmp_dir/ZzHookTest.tsx")" "accepts a conforming component"
write_component '/** テスト用 */' 'export function ZzHookTest() {' '  return <div style={{ padding: 4 }} />;' '}'
expect 2 post-edit.sh "$(src_payload "$tmp_dir/ZzHookTest.tsx")" "rejects inline style"
write_component 'export function ZzHookTest() {' '  return <div />;' '}'
expect 2 post-edit.sh "$(src_payload "$tmp_dir/ZzHookTest.tsx")" "rejects a function without JSDoc"
write_component 'import { useState } from "react";' '/** テスト用 */' 'export function ZzHookTest() {' '  const [v] = useState(0);' '  return <div>{v}</div>;' '}'
expect 2 post-edit.sh "$(src_payload "$tmp_dir/ZzHookTest.tsx")" "rejects a React hook inside a view"
write_component 'interface Props { a: string }' '/** テスト用 */' 'export function ZzHookTest(_: Props) {' '  return <div />;' '}'
expect 2 post-edit.sh "$(src_payload "$tmp_dir/ZzHookTest.tsx")" "rejects interface without justification"
write_component 'import { getDb } from "@/lib/db";' '/** テスト用 */' 'export function ZzHookTest() {' '  return <div>{String(getDb())}</div>;' '}'
expect 2 post-edit.sh "$(src_payload "$tmp_dir/ZzHookTest.tsx")" "rejects DB access from a component"
write_component '/** テスト用 */' 'export function ZzHookTest() {' '  return <div />;' '}'
printf '%s\n' '/** 不正な名前 */' 'export function helper() {}' >"$tmp_dir/helper.ts"
expect 2 post-edit.sh "$(src_payload "$tmp_dir/helper.ts")" "rejects a non-hook file in a component dir"
rm -rf "$tmp_dir"
printf '%s\n' '/** 置き場所違反 */' 'export function Loose() { return null; }' >src/components/Loose.tsx
expect 2 post-edit.sh "$(src_payload src/components/Loose.tsx)" "rejects a component outside its own directory"
rm -f src/components/Loose.tsx
mkdir -p src/utils && printf '%s\n' '/** 構成違反 */' 'export const x = 1;' >src/utils/x.ts
expect 2 post-edit.sh "$(src_payload src/utils/x.ts)" "rejects an unknown top-level directory in src/"
rm -rf src/utils

# post-edit.sh: frontmatter
fm_payload='{"tool_name":"Edit","tool_input":{"file_path":"'"$PWD"'/.claude/rules/testing.md"}}'
expect 0 post-edit.sh "$fm_payload" "accepts valid rule frontmatter"

# stop-verify.sh: loop guard
expect 0 stop-verify.sh '{"stop_hook_active":true}' "lets Claude stop when already re-prompted"

# session-start.sh: mentions the project memory
if CLAUDE_PROJECT_DIR="$PWD" bash .claude/hooks/session-start.sh </dev/null | grep -q "有効な教訓"; then
  echo "ok   [session-start.sh] reports the lessons count"
else
  echo "FAIL [session-start.sh] reports the lessons count"
  fail=1
fi

exit "$fail"
