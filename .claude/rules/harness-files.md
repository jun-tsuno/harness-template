---
paths:
  - "harness/**"
  - ".claude/**"
  - "scripts/**"
---

# ハーネス関連ファイルのルール

- `harness/lessons.md` はプロジェクトの記憶で、`CLAUDE.md` 経由で毎セッション読み込まれる。変更は `/learn` で Edit ツールを使って行う（Bash での書き込みはフックがブロックする）。ユーザーの承認なしに教訓を削除したり弱めたりしない。不要になった教訓は `status: retired (<理由>)` にする。形式は `bash harness/run.sh exec pnpm harness:check`（`bash harness/run.sh verify` にも含まれる）で検証される。
- `harness/init.sh` は冪等に保つ。アプリの起動方法を変えたら、同じコミットで更新する。
- `.claude/hooks/*.sh` を変更したら、`scripts/test-hooks.sh` にケースを追加して `bash harness/run.sh test-hooks` を実行する（app コンテナを起動してから実行される。教訓 L015）。
- フックは Claude Code がホストで実行する。Node を使う検査は `harness/runtime.sh` の `harness_exec` で app コンテナに委譲し、ホストの `node`・`pnpm` を直接呼ばない。コンテナ停止中のスキップは `harness_hook_can_run` で JSON 出力して知らせる（exit 0 の stderr は Claude に届かない）。
- 規約を追加・変更したら、`.claude/rules/` の説明と `scripts/check-conventions.mjs` の検査を揃える。
- skills・agents・rules の Markdown は、1行目の `---` の直後に YAML のキーを書く。Biome は `*.md` を対象外にしてあるので、他のフォーマッタもかけない（教訓 L007）。
- ルール・エージェント・スキル・教訓・フックのメッセージは日本語で書く（識別子、コマンド、ファイル名はそのまま）。
