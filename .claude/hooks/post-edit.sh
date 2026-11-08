#!/usr/bin/env bash
# PostToolUse(Edit|Write): ファイル変更直後のフィードバック。
#  - harness/lessons.md -> 記憶ファイルの形式チェック
#  - .claude/**/*.md     -> frontmatter チェック（壊れると黙って無視されるため）
#  - .ts/.tsx/.js/.mjs/.json/.css -> そのファイルに biome（format + lint）
#  - src/**              -> コーディング規約・ディレクトリ構成チェック
# exit 2 で stderr を Claude に返す（編集は反映済みなので、Claude が直す）。
# 検査はホストの Node によらず常に app コンテナ（docker compose exec）で行う。コンテナが停止中ならスキップする。
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-$(pwd)}" || exit 0
source harness/runtime.sh
file="$(jq -r '.tool_input.file_path // ""')"
[[ -z "$file" ]] && exit 0
rel="${file#"$PWD"/}"
case "$rel" in
  node_modules/* | .next/* | data/*) exit 0 ;;
esac
harness_hook_can_run "post-edit.sh" PostToolUse || exit 0

fail() {
  printf '%s\n' "$@" >&2
  exit 2
}

if [[ "$rel" == "harness/lessons.md" ]]; then
  out="$(harness_exec node scripts/check-lessons.mjs 2>&1)" \
    || fail "$out" "エントリの形式を直してください（harness/lessons.md の冒頭に形式があります）。"
  exit 0
fi

if [[ "$rel" == .claude/*.md || "$rel" == .claude/*/*.md || "$rel" == .claude/*/*/*.md ]]; then
  out="$(harness_exec node scripts/check-frontmatter.mjs 2>&1)" \
    || fail "$out" "frontmatter は 1 行目の --- の直後に key: value を書いてください。"
  exit 0
fi

# 削除やリネームでファイルが無い場合も、src/ の構成チェックは行う
if [[ -f "$file" ]]; then
  case "$rel" in
    *.ts | *.tsx | *.js | *.mjs | *.json | *.css)
      out="$(harness_exec pnpm exec biome check --write --no-errors-on-unmatched "$rel" 2>&1)" \
        || fail "biome が ${rel} で問題を検出しました:" "$(tail -n 40 <<<"$out")"
      ;;
  esac
fi

if [[ "$rel" == src/* ]]; then
  out="$(harness_exec node scripts/check-conventions.mjs 2>&1)" \
    || fail "$out" "規約は .claude/rules/components.md と structure.md を参照してください。"
fi
exit 0
