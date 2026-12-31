#!/usr/bin/env bash
# 変更にシークレット情報が含まれていないかを検査する。
#   bash scripts/check-secrets.sh            ステージされた変更を検査する（lefthook pre-commit）
#   bash scripts/check-secrets.sh <範囲>     コミット範囲（例: origin/main...HEAD）を検査する（CI）
# 追加行（+で始まる行）のみを対象とし、削除行は無視する。
# パターンは scripts/secret-patterns.txt にあり、.claude/hooks/guard-edit.sh と共有している。
# 終了コード: 0 = 検出なし、1 = 検出あり、2 = 範囲が不正

set -uo pipefail
cd "$(git rev-parse --show-toplevel)" || exit 1

PATTERN_FILE="scripts/secret-patterns.txt"
RANGE="${1:-}"

# 追加行を取得する（.env* は gitignore 済みなので除外不要）。パターン定義ファイル自体は検査対象から外す
if [ -n "$RANGE" ]; then
  if ! RAW=$(git diff -U0 "$RANGE" -- . ":(exclude)$PATTERN_FILE" 2>&1); then
    echo "コミット範囲 '$RANGE' の差分を取得できません: $RAW"
    exit 2
  fi
else
  RAW=$(git diff --cached -U0 -- . ":(exclude)$PATTERN_FILE")
fi
DIFF=$(printf '%s\n' "$RAW" | grep "^+" | grep -v "^+++")

if [ -z "$DIFF" ]; then
  exit 0
fi

FOUND=0
# macOS の bash 3.2 には mapfile がないので while read で読む
while IFS= read -r pattern; do
  [[ -z "$pattern" || "$pattern" == \#* ]] && continue
  if echo "$DIFF" | grep -iE -e "$pattern" > /dev/null 2>&1; then
    echo "シークレット検出: パターン '$pattern' に一致する追加行があります。"
    echo "機密情報は .env ファイルに移動して環境変数で参照してください。"
    FOUND=1
  fi
done < "$PATTERN_FILE"

if [ "$FOUND" -ne 0 ]; then
  echo ""
  echo "シークレット検査に失敗しました。上記のシークレット情報をコードから取り除いてください。"
  exit 1
fi

exit 0
