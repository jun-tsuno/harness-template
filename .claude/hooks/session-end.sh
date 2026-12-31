#!/usr/bin/env bash
# SessionEnd: セッションの終わりに、init.sh が起動した dev サーバをプロセスグループごと止める。
# nohup で起動したサーバはセッションを終えても残り、次に手動で `pnpm dev` すると EADDRINUSE になるため。
# /clear と /resume でも SessionEnd は発火するが、作業は同じ場で続くので止めない。
# 終了をブロックしないよう、どの場合も exit 0 で終える。
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-$(pwd)}" || exit 0

reason="$(jq -r '.reason // empty' 2>/dev/null || true)"
if [[ "$reason" == "clear" || "$reason" == "resume" ]]; then
  exit 0
fi

bash harness/init.sh --stop >&2 || echo "(session-end) 警告: dev サーバを停止できませんでした" >&2
exit 0
