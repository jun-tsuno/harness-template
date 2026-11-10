---
paths:
  - "harness/**"
  - ".claude/**"
  - "scripts/**"
---

# ハーネス関連ファイルのルール

- `harness/lessons.md` はプロジェクトの記憶で、`CLAUDE.md` 経由で毎セッション読み込まれる。変更は `/learn` で Edit ツールを使って行う（Bash での書き込みはフックがブロックする）。コンテキストを圧迫しないよう教訓は厳選し、追加・削除・弱める変更はどれもユーザーの承認を得てから行う。不要になった教訓は `status: retired (<理由>)` にする。形式は `pnpm harness:check` で検証される。
- `harness/init.sh` は冪等に保つ。アプリの起動方法を変えたら、同じコミットで更新する。
- `.claude/hooks/*.sh` を変更したら、`scripts/test-hooks.sh` にケースを追加して `pnpm harness:test-hooks` を実行する。
- 規約を追加・変更したら、`.claude/rules/` の説明と `scripts/check-conventions.mjs` の検査を揃える。
- skills・agents・rules の Markdown は、1行目の `---` の直後に YAML のキーを書く。Biome は `*.md` を対象外にしてあるので、他のフォーマッタもかけない（frontmatter が壊れると skills・agents・rules が黙って無効になる。`pnpm harness:check` で検証している）。
- ルール・エージェント・スキル・教訓・フックのメッセージは日本語で書く（識別子、コマンド、ファイル名はそのまま）。
