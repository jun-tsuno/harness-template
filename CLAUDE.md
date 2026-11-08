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
| `bash harness/init.sh` | 依存インストール＋:3000 で dev サーバ起動＋スモークテスト |
| `pnpm verify` | typecheck + lint + 規約チェック + Vitest + ハーネスチェック |
| `pnpm test:e2e` | Playwright E2E（:3100、毎回まっさらな `data/e2e.db`） |
| `pnpm format` | biome の format と安全な修正（Markdown は対象外） |
| `pnpm harness:test-hooks` | フックのセルフテスト |

### Docker（ホストの Node が 22.13 未満のとき）

ホストの Node が `engines`（>=22.13）を満たさないと `node:sqlite` が無く、ホストでの `pnpm dev`・`pnpm test`・`pnpm test:e2e` が失敗する。その場合は上の `init.sh`・`pnpm verify`・`pnpm test:e2e` の代わりにコンテナ経由で実行する（手順の詳細は README の「Docker で動かす」）。

| コマンド | 内容 |
|---|---|
| `docker compose up -d --build` | :3000 で dev サーバをコンテナ起動（`init.sh` の代わり） |
| `docker compose exec app pnpm verify` | 起動中のコンテナで検証 |
| `docker compose run --rm e2e` | Playwright コンテナで E2E（app と同時に実行できる） |
| `docker compose down` | 停止 |

スキル・evaluator・フックはまだホスト前提で、Docker には対応していない。

## ディレクトリ構成

```
src/app/              ルーティング（page.tsx・actions.ts・layout.tsx・globals.css）
src/components/<Name>/  View・フック・__test__/（詳細は rules/components.md）
src/lib/              サーバー側・純粋ロジック（詳細は rules/structure.md）
tests/unit/           Vitest（lib の単体テスト）
e2e/                  Playwright と helpers.ts
harness/              lessons.md（記憶）・init.sh
.claude/              settings・hooks・rules・skills・agents
scripts/              ハーネス用の検査スクリプト
```

## コーディング規約

詳細は `.claude/rules/` の各ファイルを参照（該当パスを編集するとき自動読み込みされる）。

| ファイル | 対象 |
|---|---|
| `rules/structure.md` | ディレクトリ構成・ファイル配置 |
| `rules/components.md` | コンポーネント・フック・データ取得 |
| `rules/coding-style.md` | TypeScript・JSDoc・ファイル命名 |
| `rules/testing.md` | E2E・単体テストの書き方 |
| `rules/harness-files.md` | lessons.md・フック・スクリプトの編集ルール |

## スキル

| スキル | 用途 |
|---|---|
| `/autopilot <Issue URL>` | Issue URL からブランチ作成・実装・検証・コミット・PR 作成まで一気通貫で行う |
| `/implement <#issue\|依頼>` | Issue を受け取り、テスト先行で実装・検証・コミットまで行う |
| `/commit <メッセージ>` | 形式検証（`<prefix>/<説明>`）とシークレット確認付きでコミット |
| `/verify` | typecheck・lint・規約・Vitest・E2E・フックのセルフテストを一括実行 |
| `/learn <ルール>` | 恒久的な教訓を `harness/lessons.md` に記録する |
| `/create-issue <依頼>` | feature/bug を判断して GitHub Issue を作成する |
| `/create-pr` | コミット履歴からテンプレートを埋めて GitHub PR を作成する |

## 絶対のルール

- テストを skip・only・削除して green にしない。`--no-verify`、force push、`reset --hard` は使わない。
- 「完了」とは、ユーザーがブラウザでその操作をできること。単体テストが通ることではない。
- `alert`・`confirm`・`prompt` は使わず、画面内の UI で確認する。
- `harness/lessons.md` は `/learn` 経由でのみ編集し、ユーザーの承認なしに教訓を消さない。
- **環境変数・シークレット・個人情報をコードに直書きしない**。必ず `.env` ファイルに移し、`process.env.XXX` で参照する。`.env*` は `.gitignore` 済み。lefthook の pre-commit フックがシークレットパターンを検出してブロックする。
- **デプロイ・リリース・インフラ変更操作を実行しない**。`deploy` サブコマンド・`sudo`・`kubectl apply/delete`・`terraform apply/destroy`・`pulumi up/destroy`・`ansible-playbook`・`docker push`・`npm/pnpm/yarn publish`・`gh release create` はすべて禁止。`settings.json` の deny と `guard-bash.sh` でハードブロックされている。
