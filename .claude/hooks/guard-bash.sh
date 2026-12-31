#!/usr/bin/env bash
# PreToolUse(Bash): 破壊的なコマンドや、ハーネスを迂回するコマンドをブロックする。
# exit 2 = ブロック。stderr が理由として Claude に表示される。
set -uo pipefail
cmd="$(jq -r '.tool_input.command // ""')"

block() {
  echo "guard-bash.sh によりブロック: $1" >&2
  exit 2
}

# プロジェクト外への再帰削除
if grep -Eq '(^|[;&|[:space:]])rm[[:space:]]+(-[a-zA-Z]*[rf][a-zA-Z]*[[:space:]]+)+(/|~|\$HOME|\.\.)([[:space:]/]|$)' <<<"$cmd"; then
  block "/、~、\$HOME、.. に対する再帰的な rm は禁止です。"
fi

# 履歴の書き換え・検証の迂回
grep -Eq 'git[[:space:]]+push[^;&|]*(--force|-f([[:space:]]|$))' <<<"$cmd" \
  && block "force push は禁止です。新しいコミットで対応してください。"
grep -Eq 'git[[:space:]]+reset[[:space:]]+--hard' <<<"$cmd" \
  && block "git reset --hard は作業を失います。git revert か git stash を使ってください。"
grep -Eq 'git[[:space:]]+commit[^;&|]*--no-verify' <<<"$cmd" \
  && block "--no-verify はチェックを飛ばします。失敗しているチェックを直してください。"

# 記憶ファイルは Edit ツール（/learn）でのみ編集し、post-edit フックで検証させる。
# 書き込み先になっている場合だけ検出する（リダイレクト、sed -i、tee、同じコマンド区切り内の mv/cp/rm）。
# ファイル名に言及するだけのコマンド（ドキュメントの作成など）は通す。
writes_lessons='(>>?[[:space:]]*[^[:space:]]*lessons\.md)|((^|[[:space:];&|(])(sed[[:space:]]+-i|tee|mv|cp|rm)[[:space:]][^;&|]*lessons\.md)'
if grep -Eq "$writes_lessons" <<<"$cmd"; then
  block "harness/lessons.md は Edit ツール（/learn）でのみ編集してください。教訓をまとめて消すことは禁止です。"
fi

# .env 系ファイルの読み書き（Read ツールの deny だけでは Bash から読めてしまう）
# パスの区切り（行頭・空白・引用符・/・= など）の直後にある .env / .env.* を検出し、.env.example は許可する。
env_refs="$(grep -oE "(^|[[:space:]\"'/=<>])\.env(\.[A-Za-z0-9_-]+)*([[:space:]\"';|&<>)]|$)" <<<"$cmd" \
  | grep -vE '\.env\.example([^A-Za-z0-9_.-]|$)' || true)"
[[ -n "$env_refs" ]] \
  && block ".env 系ファイルは Bash から読み書きできません。値が必要ならユーザーに確認してください（.env.example は可）。"

# gitignore を迂回したステージ（.env などを誤ってコミットする）
grep -Eq 'git[[:space:]]+add[^;&|]*[[:space:]](-f|--force)([[:space:]]|$)' <<<"$cmd" \
  && block "git add -f / --force は .gitignore を迂回します。対象を見直してください。"

# デプロイ操作（プラットフォーム非依存）
# settings.json の deny で捕捉できない「任意ツール + deploy サブコマンド」をブロックする。
grep -Eq '(^|[;&|[:space:]])[^[:space:]]+[[:space:]]+deploy([[:space:]]|$)' <<<"$cmd" \
  && block "デプロイ操作は手動で行ってください（deploy サブコマンドを検出しました）。"

# テストを飛ばして green にする
grep -Eq '(test|it|describe)\.(skip|only)|--passWithNoTests' <<<"$cmd" \
  && block "テストの skip / only は禁止です。コードかテストを直してください。"

exit 0
