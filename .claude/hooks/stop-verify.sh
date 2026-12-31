#!/usr/bin/env bash
# Stop: 型エラーや規約違反を残したままターンを終えさせない。
# src / tests / e2e に未コミットの変更があれば、型チェックと規約チェックだけを実行する。
# tsc はプロジェクト全体を見るので、編集のたびではなくターンの終わりに 1 回だけ実行する。
# テスト（Vitest・E2E）は重いのでフックでは実行せず、/verify に任せる。
# exit 2 で失敗内容を Claude に返し、作業を続けさせる。
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-$(pwd)}" || exit 0
input="$(cat)"

# 無限ループ防止: このフックで一度差し戻した直後なら終了を許可する
[[ "$(jq -r '.stop_hook_active // false' <<<"$input")" == "true" ]] && exit 0

changed="$(git status --porcelain -- src tests e2e 2>/dev/null)"
[[ -z "$changed" ]] && exit 0

run() {
  local label="$1"
  shift
  if ! out="$("$@" 2>&1)"; then
    printf '終了をブロックしました: %s が失敗しています。直してから終えてください。\n%s\n' "$label" "$(tail -n 40 <<<"$out")" >&2
    exit 2
  fi
}
run "pnpm typecheck" pnpm -s typecheck
run "規約チェック (pnpm lint:conventions)" node scripts/check-conventions.mjs
exit 0
