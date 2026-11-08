#!/usr/bin/env bash
# Self-test for the harness hooks: feeds sample hook payloads and checks exit codes / output.
#   bash harness/run.sh test-hooks   # app コンテナを起動してから実行する（直接実行するより確実）
set -uo pipefail
cd "$(dirname "$0")/.."
export CLAUDE_PROJECT_DIR="$PWD"
fail=0

# フックは検査を app コンテナに委譲し、停止中はスキップする。停止中に走らせると
# 「ブロックされるべき」ケースが誤って FAIL になるので、ここで止める。
source harness/runtime.sh
if ! harness_app_running; then
  echo "app コンテナが停止中です。bash harness/run.sh test-hooks で実行してください（コンテナを起動してからテストします）。" >&2
  exit 1
fi

# 途中で中断しても一時ファイルを残さない
tmp_paths=()
cleanup() { [[ ${#tmp_paths[@]} -gt 0 ]] && rm -rf "${tmp_paths[@]}"; }
trap cleanup EXIT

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

# Docker 実行: ホストの Node によらず、フックの検査は常に app コンテナで行う
# 偽の node・pnpm・docker を PATH 先頭に置いて、ホストの環境やコンテナの状態に依存せず確認する。
stub_dir="$(mktemp -d)"
tmp_paths+=("$stub_dir")
make_stub() { # make_stub <name> <body>
  printf '#!/usr/bin/env bash\n%s\n' "$2" >"$stub_dir/$1"
  chmod +x "$stub_dir/$1"
}

# app コンテナが停止中: フックは警告だけ出して通す（ホストの Node で代わりに実行したり、誤って失敗したりしない）
make_stub node 'echo "host node must not be used" >&2; exit 1'
make_stub pnpm 'echo "host pnpm must not be used" >&2; exit 1'
make_stub docker 'exit 0' # compose ps が空 = app は停止中
docker_env() { PATH="$stub_dir:$PATH" "$@"; }
lessons_payload='{"tool_name":"Edit","tool_input":{"file_path":"'"$PWD"'/harness/lessons.md"}}'
ts_payload="$(jq -nc --arg f "$PWD/src/lib/db.ts" '{tool_name:"Edit",tool_input:{file_path:$f}}')"
docker_expect() { # docker_expect <exit-code> <hook> <json> <label>
  local want="$1" hook="$2" json="$3" label="$4" got
  printf '%s' "$json" | docker_env bash ".claude/hooks/$hook" >/dev/null 2>&1
  got=$?
  if [[ "$got" == "$want" ]]; then
    echo "ok   [$hook] $label"
  else
    echo "FAIL [$hook] $label (exit $got, want $want)"
    fail=1
  fi
}
touch_src="src/lib/.zz-hook-test"
tmp_paths+=("$touch_src")
: >"$touch_src" # stop-verify が「src に変更あり」と判定するための一時ファイル
docker_expect 0 stop-verify.sh '{}' "docker: skips (not blocks) when the app container is stopped"
docker_expect 0 post-edit.sh "$lessons_payload" "docker: skips lessons check when the app container is stopped"
docker_expect 0 post-edit.sh "$ts_payload" "docker: skips biome when the app container is stopped"
# exit 0 の stderr は Claude に届かないので、スキップしたことを JSON で知らせる
expect_json() { # expect_json <hook> <json> <jq の条件> <label>
  local hook="$1" json="$2" filter="$3" label="$4" out
  out="$(printf '%s' "$json" | docker_env bash ".claude/hooks/$hook" 2>/dev/null)"
  if jq -e "$filter" <<<"$out" >/dev/null 2>&1; then
    echo "ok   [$hook] $label"
  else
    echo "FAIL [$hook] $label (output: $out)"
    fail=1
  fi
}
expect_json post-edit.sh "$ts_payload" '.hookSpecificOutput.additionalContext | test("停止中")' "docker: tells Claude it skipped (additionalContext)"
expect_json stop-verify.sh '{}' '.systemMessage | test("停止中")' "docker: tells the user it skipped (systemMessage)"
session_out="$(docker_env bash .claude/hooks/session-start.sh </dev/null 2>/dev/null)"
if grep -q "実行環境: Docker" <<<"$session_out"; then
  echo "ok   [session-start.sh] docker: reports the docker runtime without host pnpm"
else
  echo "FAIL [session-start.sh] docker: reports the docker runtime without host pnpm"
  fail=1
fi

# app コンテナが起動中: ホストの Node が新しくても検査はコンテナ内で実行され、失敗すればブロックする
make_stub node 'echo v24.1.0'
make_stub docker 'if [[ "$2" == ps ]]; then echo abc123; exit 0; fi
echo "$*" >>"'"$stub_dir"'/docker.log"; exit 1'
docker_expect 2 stop-verify.sh '{}' "docker: blocks when checks fail inside the app container"
if grep -q "compose exec -T app pnpm -s typecheck" "$stub_dir/docker.log" 2>/dev/null; then
  echo "ok   [stop-verify.sh] docker: runs typecheck via docker compose exec"
else
  echo "FAIL [stop-verify.sh] docker: runs typecheck via docker compose exec"
  fail=1
fi
docker_expect 2 post-edit.sh "$lessons_payload" "docker: reports lessons check failure from the app container"
rm -f "$touch_src"
rm -rf "$stub_dir"

# session-start.sh: mentions the project memory
session_out="$(CLAUDE_PROJECT_DIR="$PWD" bash .claude/hooks/session-start.sh </dev/null)"
if grep -q "有効な教訓" <<<"$session_out"; then
  echo "ok   [session-start.sh] reports the lessons count"
else
  echo "FAIL [session-start.sh] reports the lessons count"
  fail=1
fi

exit "$fail"
