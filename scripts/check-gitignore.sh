#!/usr/bin/env bash
# コミット前に、除外すべきファイルがリポジトリに入らないことを検査する。
#   1. scripts/required-ignores.txt の各パスが、リポジトリの .gitignore で除外されているか
#   2. .gitignore で除外対象のファイルが、追跡・ステージされていないか（git add -f などで入ったもの）
# PC 全体の除外設定（~/.config/git/ignore など）には頼らず、リポジトリの .gitignore だけで判定する。

set -uo pipefail
cd "$(git rev-parse --show-toplevel)" || exit 1

LIST_FILE="scripts/required-ignores.txt"
# PC 全体の除外設定と .git/info/exclude を無効にして git を呼ぶ
repo_git() { git -c core.excludesFile=/dev/null "$@"; }

FOUND=0

# 1. 必須の除外設定が .gitignore から漏れていないか
# --no-index: 追跡済みかどうかに関係なく、.gitignore のルールだけで判定する
# macOS の bash 3.2 には mapfile がないので while read で読む
while IFS= read -r path; do
  [[ -z "$path" || "$path" == \#* ]] && continue
  if ! repo_git check-ignore --no-index -q -- "$path"; then
    echo ".gitignore の設定漏れ: '$path' が除外されていません。"
    FOUND=1
  fi
done < "$LIST_FILE"

# 2. 除外対象なのに追跡・ステージされているファイルがないか（インデックスを検査するのでステージ済みも含む）
TRACKED=$(repo_git ls-files -ci --exclude-standard)
if [ -n "$TRACKED" ]; then
  echo "除外対象のファイルがコミット対象に含まれています:"
  echo "$TRACKED" | sed 's/^/  /'
  echo "git rm --cached <path> でインデックスから外してください。"
  FOUND=1
fi

if [ "$FOUND" -ne 0 ]; then
  echo ""
  echo "コミットをブロックしました。.gitignore を修正するか、上記のファイルを取り除いてください。"
  exit 1
fi

exit 0
