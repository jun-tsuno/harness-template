#!/usr/bin/env bash
# 検証コマンドを Docker で実行する。スキル・evaluator はホストで pnpm を直接呼ばず、これを入口にする。
#
#   bash harness/run.sh verify          # app コンテナで pnpm verify
#   bash harness/run.sh e2e [args...]   # e2e サービス（Playwright コンテナ）で pnpm test:e2e
#   bash harness/run.sh test-hooks      # フックのセルフテスト（フックはホストで動き、検査を app コンテナに委譲する）
#   bash harness/run.sh exec <cmd...>   # 任意のコマンドを app コンテナで実行
set -euo pipefail

cd "$(dirname "$0")/.."
source harness/runtime.sh
task="${1:-}"
[[ $# -gt 0 ]] && shift

# app コンテナを使うタスクの前に、コンテナを起動して依存のインストール完了まで待つ。
ensure_app() {
  harness_app_running || bash harness/init.sh
}

case "$task" in
  verify)
    ensure_app
    harness_exec pnpm verify
    ;;
  e2e)
    # compose.yaml の e2e と同じ手順に、追加の引数を渡せるようにする
    docker compose run --rm e2e sh -c \
      'corepack enable && pnpm install --frozen-lockfile --ignore-scripts && pnpm test:e2e "$@"' sh "$@"
    ;;
  test-hooks)
    ensure_app
    bash scripts/test-hooks.sh
    ;;
  exec)
    [[ $# -gt 0 ]] || { echo "使い方: bash harness/run.sh exec <cmd...>" >&2; exit 64; }
    ensure_app
    harness_exec "$@"
    ;;
  *)
    echo "使い方: bash harness/run.sh verify | e2e [args...] | test-hooks | exec <cmd...>" >&2
    exit 64
    ;;
esac
