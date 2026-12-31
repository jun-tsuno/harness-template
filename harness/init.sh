#!/usr/bin/env bash
# Brings the project to a runnable state and smoke-tests it.
# Safe to run repeatedly: it installs deps only when needed and reuses a running dev server.
#
#   bash harness/init.sh          # install + start dev server (port 3000) + smoke test
#   bash harness/init.sh --stop   # stop the dev server started by this script
#   bash harness/init.sh --check  # Node が engines を満たすかだけ確認する
#   bash harness/init.sh --deps   # Node の確認と依存のインストールだけ行う（サーバは起動しない）
#
# :3000 は使うときだけ起動し、使い終わったら --stop で止める（evaluator の探索的テストや手動確認のときだけ必要）。
# E2E（pnpm test:e2e）は Playwright が :3100 を実行のたびに起動・停止するので、:3000 は要らない。
# ハーネスはホストで実行する。Node のバージョンは .node-version（n なら `n auto`）でそろえる。
set -euo pipefail

cd "$(dirname "$0")/.."
PORT="${PORT:-3000}"
URL="http://localhost:${PORT}"
LOG_DIR="harness/.logs"
PID_FILE="${LOG_DIR}/dev.pid"
mkdir -p "$LOG_DIR"

# :PORT で何かが HTTP に応答しているか（500 などのエラー応答も「応答あり」とみなす）
port_responding() {
  [[ "$(curl -s -o /dev/null -w '%{http_code}' "$URL" 2>/dev/null || true)" != "000" ]]
}

# PID ファイルに記録した、init.sh が起動したプロセスグループが生きているか
own_server_alive() {
  local pgid
  pgid="$(cat "$PID_FILE" 2>/dev/null || true)"
  [[ "$pgid" =~ ^[0-9]+$ ]] && ((pgid > 1)) && kill -0 -- "-$pgid" 2>/dev/null
}

if [[ "${1:-}" == "--stop" ]]; then
  # PID ファイルにはプロセスグループ ID が入っている。pnpm → next → next-server と子が続くので、
  # 先頭だけ kill しても next-server が残る。グループごと止め、:PORT が応答しなくなるまで確かめる。
  # SessionEnd フックから自動で呼ばれるので、中身が壊れた PID ファイルで無関係なグループを止めないよう検証する
  pgid="$(cat "$PID_FILE" 2>/dev/null || true)"
  [[ "$pgid" =~ ^[0-9]+$ ]] && ((pgid > 1)) || pgid=""
  if [[ -n "$pgid" ]] && kill -0 -- "-$pgid" 2>/dev/null; then
    kill -TERM -- "-$pgid" 2>/dev/null || true
    for _ in $(seq 1 10); do
      kill -0 -- "-$pgid" 2>/dev/null || break
      sleep 1
    done
    kill -0 -- "-$pgid" 2>/dev/null && kill -KILL -- "-$pgid" 2>/dev/null
    rm -f "$PID_FILE"
    if curl -fs -o /dev/null "$URL"; then
      echo "FAIL: dev server at $URL is still running (not started by init.sh?)" >&2
      exit 1
    fi
    echo "dev server stopped"
  elif [[ -f "$PID_FILE" ]]; then
    echo "no dev server started by init.sh is running (removed stale $PID_FILE: process group '$(cat "$PID_FILE")' is gone or invalid)"
    rm -f "$PID_FILE"
  else
    echo "no dev server started by init.sh is running"
  fi
  exit 0
fi

# Node が package.json の engines（例: ">=22.13"）を満たすか確かめる。満たさなければ理由を出して失敗する。
check_node() {
  local required version major minor req_major req_minor
  required="$(sed -nE 's/.*"node": *">=([0-9]+)\.([0-9]+).*/\1.\2/p' package.json)"
  version="$(node -v 2>/dev/null || true)"
  IFS=. read -r req_major req_minor <<<"$required"
  if [[ "$version" =~ ^v([0-9]+)\.([0-9]+) ]]; then
    major="${BASH_REMATCH[1]}"
    minor="${BASH_REMATCH[2]}"
    if ((major > req_major || (major == req_major && minor >= req_minor))); then
      return 0
    fi
  fi
  echo "FAIL: Node ${required} 以上が必要です（現在: ${version:-なし}）。.node-version の版に切り替えてください（n なら \`n auto\`）。" >&2
  return 1
}

check_node
[[ "${1:-}" == "--check" ]] && { echo "OK: node $(node -v)"; exit 0; }

echo "== node $(node -v), pnpm $(pnpm -v)"

if [[ ! -d node_modules ]] || [[ pnpm-lock.yaml -nt node_modules/.modules.yaml ]]; then
  echo "== installing dependencies"
  pnpm install --frozen-lockfile
fi

[[ "${1:-}" == "--deps" ]] && { echo "OK: dependencies are installed (dev server not started)"; exit 0; }

if port_responding; then
  # 応答の中身（500 など）では判断しない。500 を「起動していない」と誤判定して二重に起動すると、
  # PID ファイルが新しい（すぐ終了する）グループで上書きされ、元のサーバを --stop で止められなくなる。
  if ! own_server_alive; then
    echo "FAIL: $URL で init.sh が起動していないサーバが動いています（--stop では止まりません）。" >&2
    echo "      \`lsof -nP -iTCP:${PORT} -sTCP:LISTEN\` でプロセスを確かめ、このリポジトリのものなら止めてから再実行してください。" >&2
    exit 1
  fi
  echo "== dev server already running at $URL"
else
  echo "== starting dev server at $URL (log: $LOG_DIR/dev.log)"
  # set -m で dev サーバを独立したプロセスグループにし、--stop でグループごと止められるようにする
  set -m
  nohup pnpm exec next dev --port "$PORT" >"$LOG_DIR/dev.log" 2>&1 &
  echo $! >"$PID_FILE" # ジョブ制御下ではグループの先頭の PID = プロセスグループ ID
  set +m
  for _ in $(seq 1 60); do
    curl -fs -o /dev/null "$URL" && break
    own_server_alive || break # 起動に失敗して終了したら待たない
    sleep 1
  done
fi

echo "== smoke test"
html="$(curl -fsS "$URL")" || { echo "FAIL: $URL is not responding"; tail -n 30 "$LOG_DIR/dev.log"; exit 1; }
for column in "To Do" "In Progress" "Done"; do
  grep -q "$column" <<<"$html" || { echo "FAIL: column '$column' not rendered"; exit 1; }
done
echo "OK: $URL renders the board"
