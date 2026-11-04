#!/usr/bin/env bash
# Brings the project to a runnable state and smoke-tests it.
# Safe to run repeatedly: it installs deps only when needed and reuses a running dev server.
#
#   bash harness/init.sh          # install + start dev server (port 3000) + smoke test
#   bash harness/init.sh --stop   # stop the dev server started by this script
set -euo pipefail

cd "$(dirname "$0")/.."
PORT="${PORT:-3000}"
URL="http://localhost:${PORT}"
LOG_DIR="harness/.logs"
PID_FILE="${LOG_DIR}/dev.pid"
mkdir -p "$LOG_DIR"

if [[ "${1:-}" == "--stop" ]]; then
  if [[ -f "$PID_FILE" ]] && kill -0 "$(cat "$PID_FILE")" 2>/dev/null; then
    kill "$(cat "$PID_FILE")" && echo "dev server stopped"
  else
    echo "no dev server started by init.sh is running"
  fi
  rm -f "$PID_FILE"
  exit 0
fi

echo "== node $(node -v), pnpm $(pnpm -v)"

if [[ ! -d node_modules ]] || [[ pnpm-lock.yaml -nt node_modules/.modules.yaml ]]; then
  echo "== installing dependencies"
  pnpm install --frozen-lockfile
fi

if curl -fs -o /dev/null "$URL"; then
  echo "== dev server already running at $URL"
else
  echo "== starting dev server at $URL (log: $LOG_DIR/dev.log)"
  nohup pnpm exec next dev --port "$PORT" >"$LOG_DIR/dev.log" 2>&1 &
  echo $! >"$PID_FILE"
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
