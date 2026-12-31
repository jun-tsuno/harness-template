#!/usr/bin/env bash
# コミット前にステージされた変更にシークレット情報が含まれていないかを検査する。
# 追加行（+で始まる行）のみを対象とし、削除行は無視する。
# パターンは scripts/secret-patterns.txt にあり、.claude/hooks/guard-edit.sh と共有している。

set -uo pipefail
cd "$(git rev-parse --show-toplevel)" || exit 1

PATTERN_FILE="scripts/secret-patterns.txt"

# ステージされた変更の追加行を取得（.env* は gitignore 済みなので除外不要）
# パターン定義ファイル自体は検査対象から外す
DIFF=$(git diff --cached -U0 -- . ":(exclude)$PATTERN_FILE" | grep "^+" | grep -v "^+++")

if [ -z "$DIFF" ]; then
  exit 0
fi

FOUND=0
# macOS の bash 3.2 には mapfile がないので while read で読む
while IFS= read -r pattern; do
  [[ -z "$pattern" || "$pattern" == \#* ]] && continue
  if echo "$DIFF" | grep -iE -e "$pattern" > /dev/null 2>&1; then
    echo "シークレット検出: パターン '$pattern' に一致する行がステージされています。"
    echo "機密情報は .env ファイルに移動して環境変数で参照してください。"
    FOUND=1
  fi
done < "$PATTERN_FILE"

if [ "$FOUND" -ne 0 ]; then
  echo ""
  echo "コミットをブロックしました。上記のシークレット情報をコードから取り除いてください。"
  exit 1
fi

exit 0
