#!/usr/bin/env bash
# UserPromptSubmit: ユーザーの発言が指摘や恒久的なルールに見えたら、
# harness/lessons.md に残すよう Claude に促す。stdout は Claude のコンテキストに追加される。
set -uo pipefail
prompt="$(jq -r '.prompt // ""')"

pattern='しないで|しないこと|禁止|ダメ|だめ|やめて|二度と|今後は|次から|以後|覚えて|忘れないで|毎回|必ず|間違|違う|never|don.t|do not|stop doing|from now on|always|remember|wrong'
if grep -Eiq "$pattern" <<<"$prompt"; then
  cat <<'MSG'
[lesson-capture] この発言には指摘や恒久的なルールが含まれている可能性があります。対応したあと、
今後のセッションにも適用すべき内容なら /learn で harness/lessons.md に記録してください。
今回のタスクだけに関する一時的な指示は記録しません。
MSG
fi
exit 0
