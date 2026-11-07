# カンバン ハーネスデモ

Next.js 16 + TypeScript のカンバンアプリを題材に、Claude Code の**ハーネス**を検証するリポジトリ。ハーネスとは、指示・フック・権限・サブエージェント・プロジェクトの記憶を組み合わせ、エージェントに Issue を安全に実装させ、セッションを重ねるほど同じ失敗をしなくさせる仕組みのこと。設計は `docs/harness.md` を参照。

**応答・コードコメント・JSDoc は日本語で書く**（識別子、コマンド、ファイル名はそのまま）。

@AGENTS.md

## プロジェクトの記憶（最初に読み、常に従う）

過去のセッションで学んだ禁止事項・必須事項・注意点。ハードルールとして扱う。ユーザーに指摘されたときや、今後のセッションに必要なことを学んだときは `/learn` で記録する。

@harness/lessons.md

## コマンド（pnpm のみ）

| コマンド | 内容 |
|---|---|
| `bash harness/init.sh` | 必要なら依存をインストールし、:3000 で dev サーバを起動してスモークテスト |
| `pnpm verify` | typecheck + biome lint + 規約チェック + Vitest + ハーネスチェック（速いので頻繁に実行） |
| `pnpm lint:conventions` | コンポーネントの配置・View/ロジック分離・JSDoc・type・Tailwind・ディレクトリ構成の検査 |
| `pnpm test:e2e` | Playwright E2E（:3100、毎回まっさらな `data/e2e.db`） |
| `pnpm harness:test-hooks` | フックのセルフテスト |
| `pnpm format` | biome の format と安全な修正（Markdown は対象外） |

## ディレクトリ構成

```
src/app/              ルーティング。page.tsx（サーバーコンポーネントでデータ取得）、actions.ts（Server Actions）、layout.tsx、globals.css
src/components/<Name>/<Name>.tsx          View（PascalCase、1ディレクトリ1コンポーネント）
src/components/<Name>/use<Name>.ts       ロジック（state・副作用・アクション状態）
src/components/<Name>/__test__/<n>.test.ts  コンポーネント単体テスト（任意）
src/lib/              サーバー側・純粋ロジック（types、boardRepository、db、validation）
tests/unit/           Vitest（lib の単体テスト）
e2e/                  Playwright と helpers.ts
harness/              lessons.md（記憶）、init.sh
.claude/              settings、hooks、rules、skills、agents
scripts/              ハーネス用の検査スクリプト
```

詳細なルールは `.claude/rules/` にあり、該当ファイルを扱うときに読み込まれる（structure / components / coding-style / testing / harness-files）。

## コーディング規約（要点）

- コンポーネントは `<Name>/<Name>.tsx`、フックは `<Name>/use<Name>.ts`。View とロジックを分け、React のフックは View で直接呼ばない。
- データ取得は `src/app/` のサーバーコンポーネントで行い、props で渡す。更新は Server Actions。
- 関数には JSDoc を付ける（何をするかを1文、タグは不要）。型は `type`。`interface` は `type` で表現できない場合だけ使い、`// interface: <理由>` を付ける。
- ファイル名は lowerCamelCase（例: `boardRepository.ts`）。コンポーネントのみ PascalCase。
- CSS は Tailwind。インラインの CSS と、CSS ファイルの追加は禁止。

## ワークフロー

タスクは GitHub Issue かユーザーのプロンプトで渡される（リポジトリ内のファイルでは管理しない）。`/implement <#issue | 依頼>` で次の流れを実行する。

1. **理解**: Issue や依頼を読み、ユーザーが観察できる受け入れ条件を書く。大きいタスクや曖昧なタスクは `planner` サブエージェントを使う。肝心な点が不明なら確認する。
2. **ベースライン**: 変更前に `bash harness/init.sh` と `pnpm test:e2e` が green であることを確認する。
3. **テストを先に書く**: 受け入れ条件ごとに E2E テストを書き、それから実装する。
4. **検証**: `pnpm verify` と `pnpm test:e2e` が green になったら、`evaluator` サブエージェントの PASS を得る。
5. **仕上げ**: コミット（`feat/<説明> (#N)` 形式、プレフィックスは `feat/chore/fix/refactor` のみ）し、新しい教訓を `/learn` で記録し、`git status` をクリーンにする。

`/verify` はすべてのチェックを実行して報告する。

## 絶対のルール

- テストを skip・only・削除して green にしない。`--no-verify`、force push、`reset --hard` は使わない。
- 「完了」とは、ユーザーがブラウザでその操作をできること。単体テストが通ることではない。
- `alert`・`confirm`・`prompt` は使わず、画面内の UI で確認する。
- `harness/lessons.md` は `/learn` 経由でのみ編集し、ユーザーの承認なしに教訓を消さない。
- **環境変数・シークレット・個人情報をコードに直書きしない**。必ず `.env` ファイルに移し、`process.env.XXX` で参照する。`.env*` は `.gitignore` 済み。lefthook の pre-commit フックがシークレットパターンを検出してブロックする。
- **デプロイ・リリース・インフラ変更操作を実行しない**。`deploy` サブコマンド・`sudo`・`kubectl apply/delete`・`terraform apply/destroy`・`pulumi up/destroy`・`ansible-playbook`・`docker push`・`npm/pnpm/yarn publish`・`gh release create` はすべて禁止。これらはユーザーが手動で行う。`settings.json` の deny と `guard-bash.sh` でハードブロックされている。
