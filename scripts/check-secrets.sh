#!/usr/bin/env bash
# コミット前にステージされた変更にシークレット情報が含まれていないかを検査する。
# 追加行（+で始まる行）のみを対象とし、削除行は無視する。

set -uo pipefail

PATTERNS=(
  "password[[:space:]]*[:=][[:space:]]*['\"][^'\"]{3,}"
  "secret[[:space:]]*[:=][[:space:]]*['\"][^'\"]{3,}"
  "api[_-]?key[[:space:]]*[:=][[:space:]]*['\"][^'\"]{8,}"
  "access[_-]?token[[:space:]]*[:=][[:space:]]*['\"][^'\"]{8,}"
  "private[_-]?key[[:space:]]*[:=][[:space:]]*['\"][^'\"]{8,}"
  "BEGIN (RSA |EC |DSA |OPENSSH )?PRIVATE KEY"
  "sk-[a-zA-Z0-9]{20,}"
  "ghp_[a-zA-Z0-9]{36}"
  "AKIA[0-9A-Z]{16}"
)

# ステージされた変更の追加行を取得（.env* は gitignore 済みなので除外不要）
DIFF=$(git diff --cached -U0 | grep "^+" | grep -v "^+++")

if [ -z "$DIFF" ]; then
  exit 0
fi

FOUND=0
for pattern in "${PATTERNS[@]}"; do
  if echo "$DIFF" | grep -iE -e "$pattern" > /dev/null 2>&1; then
    echo "シークレット検出: パターン '$pattern' に一致する行がステージされています。"
    echo "機密情報は .env ファイルに移動して環境変数で参照してください。"
    FOUND=1
  fi
done

if [ "$FOUND" -ne 0 ]; then
  echo ""
  echo "コミットをブロックしました。上記のシークレット情報をコードから取り除いてください。"
  exit 1
fi

exit 0
