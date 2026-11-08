#!/usr/bin/env bash
# ハーネスのコマンドを Docker（compose.yaml の app サービス）で実行するための共通関数。
# init.sh・run.sh・各フックから `source` して使う。単体では実行しない。
# このプロジェクトはホストの OS や Node のバージョンによらず、常にコンテナで実行する。

# app コンテナが起動中かを返す。
harness_app_running() {
  [[ -n "$(docker compose ps --status running -q app 2>/dev/null)" ]]
}

# コマンドを起動中の app コンテナで実行する。
harness_exec() {
  docker compose exec -T app "$@"
}

# フックが検査を実行できるかを返す（引数: フック名、フックのイベント名）。
# app コンテナが停止中なら偽を返し、スキップしたことを JSON で stdout に出す。
# exit 0 の stderr は Claude に届かないので、PostToolUse は additionalContext（Claude 向け）、
# それ以外は systemMessage（ユーザー向け）で知らせる。
harness_hook_can_run() {
  harness_app_running && return 0
  local msg="（$1）app コンテナが停止中のため検査をスキップしました。\`bash harness/init.sh\` で起動してから検証してください。"
  if [[ "${2:-}" == PostToolUse ]]; then
    jq -nc --arg m "$msg" '{hookSpecificOutput:{hookEventName:"PostToolUse",additionalContext:$m}}'
  else
    jq -nc --arg m "$msg" '{systemMessage:$m}'
  fi
  return 1
}
