#!/usr/bin/env bash
# UserPromptSubmit: ユーザーの発言が指摘や恒久的なルールに見えたら、
# harness/lessons.md に残すよう Claude に促す。stdout は Claude のコンテキストに追加される。
set -uo pipefail
prompt="$(jq -r '.prompt // ""')"

pattern='しないで|しないこと|禁止|ダメ|だめ|やめて|二度と|今後は|次から|以後|覚えて|忘れないで|毎回|必ず|間違|違う|never|don.t|do not|stop doing|from now on|always|remember|wrong'
if grep -Eiq "$pattern" <<<"$prompt"; then
  cat <<'MSG'
[lesson-capture] この発言には指摘や恒久的なルールが含まれている可能性があります。
harness/lessons.md は毎セッションのコンテキストに入るので、記録は厳選します。今回だけの指示や、
コード・rules から分かることは記録しません。今後も守らないと実害が繰り返し起きるものだけ、
内容をユーザーに提案し、承認されたら /learn で記録してください（承認なしに追記しない）。
MSG
fi
exit 0
