#!/usr/bin/env bash
# Brings the project to a runnable state and smoke-tests it.
# Safe to run repeatedly: it installs deps only when needed and reuses a running dev server.
#
#   bash harness/init.sh          # install + start dev server (port 3000) + smoke test
#   bash harness/init.sh --stop   # stop the dev server started by this script
#   bash harness/init.sh --check  # Node が engines を満たすかだけ確認する
#
# ハーネスはホストで実行する。Node のバージョンは .node-version（n なら `n auto`）でそろえる。
set -euo pipefail

cd "$(dirname "$0")/.."
PORT="${PORT:-3000}"
URL="http://localhost:${PORT}"
LOG_DIR="harness/.logs"
PID_FILE="${LOG_DIR}/dev.pid"
mkdir -p "$LOG_DIR"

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

if curl -fs -o /dev/null "$URL"; then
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
    sleep 1
  done
fi

echo "== smoke test"
html="$(curl -fsS "$URL")" || { echo "FAIL: $URL is not responding"; tail -n 30 "$LOG_DIR/dev.log"; exit 1; }
for column in "To Do" "In Progress" "Done"; do
  grep -q "$column" <<<"$html" || { echo "FAIL: column '$column' not rendered"; exit 1; }
done
echo "OK: $URL renders the board"
