#!/usr/bin/env bash
# Stop: 壊れた状態のままターンを終えさせない。
# src / tests / e2e / harness/lessons.md に未コミットの変更があれば、
# 型チェック・規約チェック・単体テスト・記憶ファイルチェックを実行する。
# exit 2 で失敗内容を Claude に返し、作業を続けさせる。
# 検査はホストの Node によらず常に app コンテナ（docker compose exec）で行う。コンテナが停止中ならスキップする。
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-$(pwd)}" || exit 0
source harness/runtime.sh
input="$(cat)"

# 無限ループ防止: このフックで一度差し戻した直後なら終了を許可する
[[ "$(jq -r '.stop_hook_active // false' <<<"$input")" == "true" ]] && exit 0

changed="$(git status --porcelain -- src tests e2e harness/lessons.md 2>/dev/null)"
[[ -z "$changed" ]] && exit 0
harness_hook_can_run "stop-verify.sh" Stop || exit 0

run() {
  local label="$1"
  shift
  if ! out="$(harness_exec "$@" 2>&1)"; then
    printf '終了をブロックしました: %s が失敗しています。直してから終えてください。\n%s\n' "$label" "$(tail -n 40 <<<"$out")" >&2
    exit 2
  fi
}
run "pnpm typecheck" pnpm -s typecheck
run "規約チェック (pnpm lint:conventions)" node scripts/check-conventions.mjs
run "単体テスト (pnpm test)" pnpm -s test
run "記憶ファイルチェック" node scripts/check-lessons.mjs
exit 0
