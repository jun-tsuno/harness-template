#!/usr/bin/env bash
# PreToolUse(Edit|Write): 書き込み前に次の2つを止める。
#  1. 編集不可ファイル（.env、鍵ファイル、ロックファイル、DB ファイル）への書き込み
#  2. 機密情報のハードコード（パターンは scripts/secret-patterns.txt。lefthook の pre-commit と共有）
# exit 2 = ブロック。stderr が理由として Claude に表示される。
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-$(pwd)}" || exit 0
input="$(cat)"
file="$(jq -r '.tool_input.file_path // ""' <<<"$input")"
[[ -z "$file" ]] && exit 0
rel="${file#"$PWD"/}"
base="$(basename "$file")"

block() {
  echo "guard-edit.sh によりブロック: $1" >&2
  exit 2
}

# 1. 編集不可ファイル
case "$base" in
  .env.example) ;;
  .env | .env.*)
    block "${rel} は編集できません。環境変数の値はユーザーが手動で設定します。必要な変数名は .env.example に追記してください。" ;;
  *.pem | *.key | id_rsa*)
    block "${rel} は鍵ファイルです。編集できません。" ;;
  pnpm-lock.yaml)
    block "pnpm-lock.yaml は直接編集できません。pnpm add / pnpm install で更新してください。" ;;
esac
case "$rel" in
  data/*.db | data/*.db-*)
    block "${rel} は SQLite の DB ファイルです。直接編集せず、アプリかスクリプト経由で操作してください。" ;;
esac

# 2. 機密情報のハードコード（パターン定義ファイル自体は対象外）
[[ "$rel" == "scripts/secret-patterns.txt" ]] && exit 0
text="$(jq -r '.tool_input.content // .tool_input.new_string // ""' <<<"$input")"
[[ -z "$text" ]] && exit 0
patterns="scripts/secret-patterns.txt"
[[ -f "$patterns" ]] || exit 0
while IFS= read -r pattern; do
  [[ -z "$pattern" || "$pattern" == \#* ]] && continue
  if grep -iEq -e "$pattern" <<<"$text"; then
    block "機密情報らしき値（パターン: ${pattern}）を ${rel} に書き込もうとしています。値は .env に置き、process.env.XXX で参照してください。"
  fi
done <"$patterns"
exit 0
