#!/usr/bin/env bash
# SessionStart: セッションの方向付け。stdout は Claude のコンテキストに追加される。
# 教訓そのものは CLAUDE.md の @harness/lessons.md で読み込まれる。
# このフックはリポジトリの状態を示し、教訓と規約が適用されることを念押しする。
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-$(pwd)}" || exit 0

# Node が engines を満たさないと、検証やフックの検査が node:sqlite などで失敗するので最初に知らせる
if ! node_msg="$(bash harness/init.sh --check 2>&1)"; then
  echo "(session-start) 警告: ${node_msg#FAIL: }"
fi

if [[ ! -d node_modules ]]; then
  pnpm install --frozen-lockfile >/dev/null 2>&1 \
    && echo "(session-start) pnpm で依存をインストールしました" \
    || echo "(session-start) 警告: pnpm install に失敗しました。手動で実行してください"
fi

echo "# セッションコンテキスト（.claude/hooks/session-start.sh が自動注入）"
echo
echo "ブランチ: $(git branch --show-current 2>/dev/null)"
git log --oneline -n 5 2>/dev/null | sed 's/^/  /'
dirty="$(git status --porcelain 2>/dev/null | head -n 10)"
[[ -n "$dirty" ]] && { echo "未コミットの変更:"; sed 's/^/  /' <<<"$dirty"; }
echo

if [[ -f harness/lessons.md ]]; then
  active="$(grep -c '^- status: active' harness/lessons.md || true)"
  echo "プロジェクトの記憶: harness/lessons.md に有効な教訓が ${active} 件あります（CLAUDE.md 経由で読み込み済み）。"
  echo "このセッションではハードルールとして扱ってください。新しい教訓は /learn で記録します。"
fi
echo "応答は日本語で行います。src/ を変更するときは .claude/rules/components.md と structure.md の規約に従います。"
