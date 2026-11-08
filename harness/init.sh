#!/usr/bin/env bash
# Brings the project to a runnable state and smoke-tests it.
# Safe to run repeatedly: it reuses a running app container.
#
#   bash harness/init.sh          # start the app container (dev server on :3000) + smoke test
#   bash harness/init.sh --stop   # stop the app container
#
# ホストの OS や Node のバージョンによらず、常に compose.yaml の app サービス（Docker）で起動する。
# 依存のインストールはコンテナの起動時にコンテナ内で行われる。
set -euo pipefail

cd "$(dirname "$0")/.."
source harness/runtime.sh
URL="http://localhost:3000"

if [[ "${1:-}" == "--stop" ]]; then
  docker compose stop app && echo "app container stopped"
  exit 0
fi

if harness_app_running; then
  echo "== app container already running"
else
  echo "== starting app container (docker compose up -d app)"
  docker compose up -d app
fi

# 初回はコンテナ内で pnpm install が走るので長めに待つ
for _ in $(seq 1 180); do
  curl -fs -o /dev/null "$URL" && break
  sleep 1
done

echo "== smoke test"
html="$(curl -fsS "$URL")" || { echo "FAIL: $URL is not responding"; docker compose logs --tail 30 app; exit 1; }
for column in "To Do" "In Progress" "Done"; do
  grep -q "$column" <<<"$html" || { echo "FAIL: column '$column' not rendered"; exit 1; }
done
echo "OK: $URL renders the board"
