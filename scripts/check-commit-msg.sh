#!/usr/bin/env bash
# コミットメッセージの形式を検査する。
# 形式: <prefix>/<説明>
# 許可されるプレフィックス: feat, chore, fix, refactor

set -euo pipefail

COMMIT_MSG_FILE="${1:-}"
if [ -z "$COMMIT_MSG_FILE" ]; then
  echo "使用法: check-commit-msg.sh <commit-msg-file>"
  exit 1
fi

MSG=$(cat "$COMMIT_MSG_FILE")

# コメント行（#）を除去して空行を無視
FIRST_LINE=$(echo "$MSG" | grep -v "^#" | head -n1 | xargs)

if [ -z "$FIRST_LINE" ]; then
  echo "コミットメッセージが空です。"
  exit 1
fi

PATTERN="^(feat|chore|fix|refactor)/.+"
if ! echo "$FIRST_LINE" | grep -Eq "$PATTERN"; then
  echo "コミットメッセージの形式が正しくありません。"
  echo ""
  echo "  形式: <prefix>/<説明>"
  echo "  許可されるプレフィックス: feat, chore, fix, refactor"
  echo ""
  echo "  例:"
  echo "    feat/カード削除機能を追加"
  echo "    fix/ドラッグ後の列がリセットされるバグを修正"
  echo "    chore/lefthookを追加"
  echo "    refactor/boardRepositoryのクエリを整理"
  echo ""
  echo "  受け取ったメッセージ: $FIRST_LINE"
  exit 1
fi

exit 0
