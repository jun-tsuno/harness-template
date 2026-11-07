#!/usr/bin/env bash
# UserPromptSubmit: when the user's message looks like a correction or a standing rule,
# remind Claude to persist it in harness/lessons.md. Stdout is added to Claude's context.
set -uo pipefail
prompt="$(jq -r '.prompt // ""')"

pattern='しないで|しないこと|禁止|ダメ|だめ|やめて|二度と|今後は|次から|以後|覚えて|忘れないで|毎回|必ず|間違|違う|never|don.t|do not|stop doing|from now on|always|remember|wrong'
if grep -Eiq "$pattern" <<<"$prompt"; then
  cat <<'MSG'
[lesson-capture] This message may contain a correction or a standing rule. After handling it,
if it should apply to future sessions too, record it with /learn (harness/lessons.md).
Don't record one-off instructions that only concern the current task.
MSG
fi
exit 0
