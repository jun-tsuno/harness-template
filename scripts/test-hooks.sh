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

bash_payload() { jq -nc --arg c "$1" '{tool_name:"Bash",tool_input:{command:$c}}'; }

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
# guard-bash.sh: .env の読み書きと gitignore の迂回
expect 2 guard-bash.sh "$(bash_payload 'cat .env')" "blocks reading .env"
expect 2 guard-bash.sh "$(bash_payload 'cat ./.env.local')" "blocks reading .env.local"
expect 2 guard-bash.sh "$(bash_payload 'echo FOO=1 >> .env')" "blocks writing .env"
expect 2 guard-bash.sh "$(bash_payload 'cp .env.local /tmp/x')" "blocks copying .env.local"
expect 2 guard-bash.sh "$(bash_payload 'git add -f .env')" "blocks git add -f"
expect 0 guard-bash.sh "$(bash_payload 'cat .env.example')" "allows reading .env.example"
expect 0 guard-bash.sh "$(bash_payload 'grep -rn process.env src')" "allows grepping process.env"
expect 0 guard-bash.sh "$(bash_payload 'git add src/app/page.tsx')" "allows normal git add"

# guard-edit.sh: 編集不可ファイル
edit_to() { jq -nc --arg f "$PWD/$1" --arg s "${2:-x}" '{tool_name:"Edit",tool_input:{file_path:$f,old_string:"a",new_string:$s}}'; }
write_to() { jq -nc --arg f "$PWD/$1" --arg c "$2" '{tool_name:"Write",tool_input:{file_path:$f,content:$c}}'; }
expect 2 guard-edit.sh "$(write_to .env 'FOO=1')" "blocks writing .env"
expect 2 guard-edit.sh "$(edit_to .env.local)" "blocks editing .env.local"
expect 2 guard-edit.sh "$(write_to certs/server.pem 'x')" "blocks writing a key file"
expect 2 guard-edit.sh "$(edit_to pnpm-lock.yaml)" "blocks editing pnpm-lock.yaml"
expect 2 guard-edit.sh "$(write_to data/kanban.db 'x')" "blocks writing a DB file"
expect 0 guard-edit.sh "$(write_to .env.example 'API_KEY=')" "allows writing .env.example"
expect 0 guard-edit.sh "$(edit_to src/app/page.tsx 'const x = 1;')" "allows a normal edit"
# guard-edit.sh: 機密情報のハードコード（このファイル自体が検出されないよう、値は実行時に組み立てる）
fake_sk="sk-$(printf 'a%.0s' {1..24})"
fake_aws="AKIA$(printf 'A%.0s' {1..16})"
quote='"'
expect 2 guard-edit.sh "$(write_to src/lib/x.ts "const token = ${quote}${fake_sk}${quote};")" "blocks a hard-coded sk- key on Write"
expect 2 guard-edit.sh "$(edit_to src/lib/x.ts "const id = ${quote}${fake_aws}${quote};")" "blocks a hard-coded AWS key on Edit"
expect 2 guard-edit.sh "$(edit_to src/lib/x.ts "const apiKey = ${quote}abcdefgh1234${quote};")" "blocks a hard-coded apiKey literal"
expect 0 guard-edit.sh "$(edit_to src/lib/x.ts 'const apiKey = process.env.API_KEY;')" "allows reading from process.env"

# post-edit.sh: lessons format (work on a temp copy, then restore)
backup="$(mktemp)"
cp harness/lessons.md "$backup"
edit_payload='{"tool_name":"Edit","tool_input":{"file_path":"'"$PWD"'/harness/lessons.md"}}'
expect 0 post-edit.sh "$edit_payload" "accepts valid lessons"
# lessons.md は空のこともあるので、検査用のエントリを一時的に足して確かめる
add_lesson() { # add_lesson <type>
  printf '\n## L999: テスト用の教訓\n- type: %s\n- why: テスト\n- source: discovered (2026-01-01)\n- status: active\n' "$1" >>harness/lessons.md
}
add_lesson gotcha
expect 0 post-edit.sh "$edit_payload" "accepts a well-formed lesson"
cp "$backup" harness/lessons.md
printf '\n## L999: entry without fields\n' >>harness/lessons.md
expect 2 post-edit.sh "$edit_payload" "rejects a lesson without type/why/source/status"
cp "$backup" harness/lessons.md
add_lesson maybe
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
# stop-verify.sh: src に型エラーがあれば、ホストで typecheck して終了をブロックする
type_err="src/lib/zzStopVerifyTest.ts"
trap 'rm -f "$type_err"' EXIT # 途中で中断しても残さない（後の trap で上書きされる前に削除済み）
printf '%s\n' '/** テスト用（型エラー） */' 'export const zzBroken: number = "not a number";' >"$type_err"
expect 2 stop-verify.sh '{}' "blocks stopping when typecheck fails on the host"
rm -f "$type_err"
expect 0 stop-verify.sh '{}' "lets Claude stop when the checks pass"

# playwright.config.ts: E2E の webServer は :3000 の dev サーバと別の distDir を使う
# （Next 16 は同じ distDir で next dev を2つ起動させないので、init.sh の起動中に test:e2e が失敗する）
if grep -q 'NEXT_DIST_DIR: ".next-e2e"' playwright.config.ts && grep -q 'process.env.NEXT_DIST_DIR' next.config.ts; then
  echo "ok   [e2e] webServer uses a separate distDir from the :3000 dev server"
else
  echo "FAIL [e2e] webServer uses a separate distDir from the :3000 dev server"
  fail=1
fi

# check-gitignore.sh: 一時リポジトリで、設定漏れと除外ファイルの混入をブロックするか確かめる
# PC 全体の除外設定に依存しないよう、HOME と XDG_CONFIG_HOME も一時ディレクトリに向ける。
gi_dir="$(mktemp -d)"
mkdir -p "$gi_dir/scripts"
cp scripts/check-gitignore.sh scripts/required-ignores.txt "$gi_dir/scripts/"
gi_run() { (cd "$gi_dir" && HOME="$gi_dir" XDG_CONFIG_HOME="$gi_dir" bash scripts/check-gitignore.sh >/dev/null 2>&1); }
expect_gi() { # expect_gi <exit-code> <label>
  gi_run
  local got=$?
  if [[ "$got" == "$1" ]]; then echo "ok   [check-gitignore.sh] $2"; else echo "FAIL [check-gitignore.sh] $2 (exit $got, want $1)"; fail=1; fi
}
git -C "$gi_dir" init -q
cp .gitignore "$gi_dir/.gitignore"
expect_gi 0 "accepts the current .gitignore"
grep -v '^\.env\*$' .gitignore >"$gi_dir/.gitignore"
expect_gi 1 "rejects a .gitignore without .env*"
grep -v '^\.DS_Store$' .gitignore >"$gi_dir/.gitignore"
expect_gi 1 "rejects a .gitignore without .DS_Store"
{ cat .gitignore; echo '!.env.local'; } >"$gi_dir/.gitignore"
expect_gi 1 "rejects a negation that re-includes .env.local"
cp .gitignore "$gi_dir/.gitignore"
echo 'FOO=1' >"$gi_dir/.env"
git -C "$gi_dir" add -f .env
expect_gi 1 "rejects a force-added .env"
rm -rf "$gi_dir"

# check-secrets.sh: 一時リポジトリで、ステージ済みの変更とコミット範囲（CI で使う）の両方を検査できるか確かめる
# このファイル自体が検出されないよう、シークレットらしき値は実行時に組み立てる。
sc_dir="$(mktemp -d)"
mkdir -p "$sc_dir/scripts"
cp scripts/check-secrets.sh scripts/secret-patterns.txt "$sc_dir/scripts/"
sc_git() { git -C "$sc_dir" -c user.name=t -c user.email=t@example.com "$@"; }
expect_sc() { # expect_sc <exit-code> <label> [範囲]
  local want="$1" label="$2" got
  shift 2
  (cd "$sc_dir" && bash scripts/check-secrets.sh "$@" >/dev/null 2>&1)
  got=$?
  if [[ "$got" == "$want" ]]; then echo "ok   [check-secrets.sh] $label"; else echo "FAIL [check-secrets.sh] $label (exit $got, want $want)"; fail=1; fi
}
fake_token="ghp_$(printf 'a%.0s' {1..36})"
sc_git init -q -b main
sc_git add scripts
sc_git commit -qm base
echo 'const x = 1;' >"$sc_dir/ok.ts"
sc_git add ok.ts
expect_sc 0 "accepts a staged change without secrets"
sc_git commit -qm ok
echo "const t = \"$fake_token\";" >"$sc_dir/leak.ts"
sc_git add leak.ts
expect_sc 1 "rejects a staged secret"
sc_git commit -qm leak
expect_sc 0 "ignores committed changes when nothing is staged"
expect_sc 1 "rejects a secret in the commit range" HEAD~2..HEAD
expect_sc 0 "accepts a commit range without secrets" HEAD~2..HEAD~1
expect_sc 2 "rejects an unknown commit range" no-such-ref..HEAD
rm -rf "$sc_dir"

# harness/init.sh: Node が engines（>=22.13）を満たさなければ、dev サーバを起動せずに失敗する
# 偽の node を PATH 先頭に置き、ホストの Node に依存せず確認する。
stub_dir="$(mktemp -d)"
trap 'rm -rf "$stub_dir"' EXIT
expect_init_node() { # expect_init_node <exit-code> <node のバージョン> <label>
  local want="$1" ver="$2" label="$3" out got
  printf '#!/usr/bin/env bash\necho %s\n' "$ver" >"$stub_dir/node"
  chmod +x "$stub_dir/node"
  # --check は Node のバージョン確認だけを行う（サーバは起動しない）
  out="$(PATH="$stub_dir:$PATH" bash harness/init.sh --check 2>&1)"
  got=$?
  if [[ "$got" == "$want" ]] && { [[ "$want" == 0 ]] || grep -q "22.13" <<<"$out"; }; then
    echo "ok   [init.sh] $label"
  else
    echo "FAIL [init.sh] $label (exit $got, want $want: $out)"
    fail=1
  fi
}
expect_init_node 1 v20.20.2 "rejects node v20 with the required version"
expect_init_node 1 v22.12.0 "rejects node v22.12"
expect_init_node 0 v22.13.0 "accepts node v22.13"
expect_init_node 0 v24.12.0 "accepts node v24"

# session-end.sh: init.sh --stop で、dev サーバのプロセスグループ（子プロセスを含む）を止める
# 本物の :3000 のサーバを止めないよう、dev.pid を退避し、使っていないポートとダミーのグループで確かめる。
pid_file="harness/.logs/dev.pid"
pid_backup="$(mktemp)"
had_pid=no
[[ -f "$pid_file" ]] && { cp "$pid_file" "$pid_backup"; had_pid=yes; }
mkdir -p harness/.logs
group_alive() { kill -0 -- "-$1" 2>/dev/null; }
check() { # check <条件の終了コード> <label>
  if [[ "$1" == 0 ]]; then echo "ok   [session-end.sh] $2"; else echo "FAIL [session-end.sh] $2"; fail=1; fi
}
start_fake_server() { # 子を持つダミーのプロセスグループを作り、そのグループ ID を dev.pid に書く
  # macOS には setsid がないので、macOS と Linux の両方にある perl の setpgid で新しいグループを作る。
  # perl は自分の PID をグループ ID にしてから bash に exec し、bash が子の sleep を同じグループに作る。
  rm -f "$pid_file"
  perl -MPOSIX -e 'POSIX::setpgid(0, 0) or die "setpgid: $!"; open(my $f, ">", $ARGV[0]) or die "open: $!"; print $f "$$\n"; close $f; exec "bash", "-c", "sleep 300 & exec sleep 300"' "$pid_file" >/dev/null 2>&1 &
  disown # テストで止めたときに bash が出す「Terminated」などのジョブ終了メッセージを抑える
  for _ in $(seq 1 30); do [[ -s "$pid_file" ]] && break; sleep 0.1; done
  pgid="$(cat "$pid_file" 2>/dev/null || true)"
  # 起動に失敗したまま後続のテストが「止まった」と誤って通らないよう、グループと子が生きていることを先に確かめる
  [[ -n "$pgid" ]] && group_alive "$pgid" && (($(pgrep -g "$pgid" | wc -l) >= 2))
  check $? "starts a fake dev server group with a child ($1)"
}

start_fake_server "stop"
printf '%s' '{"reason":"other"}' | PORT=39123 bash .claude/hooks/session-end.sh >/dev/null 2>&1
end_exit=$?
! group_alive "$pgid"
check $? "stops the dev server process group with its children"
[[ ! -f "$pid_file" && "$end_exit" == 0 ]]
check $? "removes dev.pid and exits 0"

out="$(printf '%s' '{"reason":"other"}' | PORT=39123 bash .claude/hooks/session-end.sh 2>&1)"
[[ $? == 0 ]] && grep -q "no dev server" <<<"$out"
check $? "exits 0 when no dev server is running"

echo 999999 >"$pid_file"
out="$(printf '%s' '{"reason":"other"}' | PORT=39123 bash .claude/hooks/session-end.sh 2>&1)"
[[ $? == 0 && ! -f "$pid_file" ]] && grep -q "stale" <<<"$out"
check $? "exits 0 and removes a stale dev.pid"

# 中身が 1 や数字以外なら kill しない（-1 は呼び出し元が止められる全プロセスへの kill になる）
for bad in 1 garbage; do
  echo "$bad" >"$pid_file"
  out="$(printf '%s' '{"reason":"other"}' | PORT=39123 bash .claude/hooks/session-end.sh 2>&1)"
  [[ $? == 0 && ! -f "$pid_file" ]] && grep -q "invalid" <<<"$out"
  check $? "ignores and removes an invalid dev.pid ($bad)"
done

start_fake_server "keep"
printf '%s' '{"reason":"clear"}' | PORT=39123 bash .claude/hooks/session-end.sh >/dev/null 2>&1
group_alive "$pgid"
check $? "keeps the dev server on /clear"
printf '%s' '{"reason":"resume"}' | PORT=39123 bash .claude/hooks/session-end.sh >/dev/null 2>&1
group_alive "$pgid"
check $? "keeps the dev server on /resume"

# init.sh: 500 を返すサーバも「起動中」とみなし、二重に起動して dev.pid を上書きしない
# 使っていないポートに、常に 500 を返すダミーの HTTP サーバを立てて確かめる。
check_init() { if [[ "$1" == 0 ]]; then echo "ok   [init.sh] $2"; else echo "FAIL [init.sh] $2"; fail=1; fi; }
python3 -c 'import http.server, sys
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(self): self.send_response(500); self.end_headers()
    def log_message(self, *a): pass
http.server.HTTPServer(("localhost", int(sys.argv[1])), H).serve_forever()' 39124 >/dev/null 2>&1 &
http_pid=$!
for _ in $(seq 1 30); do [[ "$(curl -s -o /dev/null -w '%{http_code}' http://localhost:39124)" == 500 ]] && break; sleep 0.1; done

out="$(PORT=39124 bash harness/init.sh 2>&1)"
[[ "$(cat "$pid_file")" == "$pgid" ]] && grep -q "already running" <<<"$out"
check_init $? "reuses its own dev server even when it returns 500 (keeps dev.pid)"

echo 999999 >"$pid_file"
out="$(PORT=39124 bash harness/init.sh 2>&1)"
[[ $? != 0 && "$(cat "$pid_file")" == 999999 ]] && grep -q "init.sh が起動していないサーバ" <<<"$out"
check_init $? "fails without overwriting dev.pid when another server holds the port"
kill "$http_pid" 2>/dev/null

echo "$pgid" >"$pid_file"
out="$(PORT=39125 bash harness/init.sh --deps 2>&1)"
[[ $? == 0 && "$(cat "$pid_file")" == "$pgid" && "$(curl -s -o /dev/null -w '%{http_code}' http://localhost:39125)" == 000 ]] && grep -q "dev server not started" <<<"$out"
check_init $? "--deps installs only and does not start a dev server"

kill -KILL -- "-$pgid" 2>/dev/null
rm -f "$pid_file"
[[ "$had_pid" == yes ]] && cp "$pid_backup" "$pid_file"
rm -f "$pid_backup"

exit "$fail"
