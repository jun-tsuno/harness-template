# harness-template

Claude Code のハーネス（指示・フック・権限・サブエージェント・記憶）を検証するためのデモリポジトリです。題材は **Next.js 16 + TypeScript のカンバンアプリ**です。

- タスクは GitHub Issue かプロンプトで指示します。リポジトリでは管理しません。
- セッションで学んだ禁止事項などは `harness/lessons.md` に記録され、毎セッション自動で読み込まれます。
- 応答は日本語です（`settings.json` の `language`）。ルール・エージェント・スキルも日本語で書いています。
- コンポーネントの書き方とディレクトリ構成は、ルール（指示）と検査スクリプト（強制）の両方でハーネスに組み込んでいます。

設計の詳細は [`docs/harness.md`](docs/harness.md) にあります。

## セットアップ

Node.js 22.13 以上と pnpm 10 が必要です。Node の版は `.node-version`（22 系）に書いてあるので、n なら `n auto`、mise・fnm などでも自動で切り替えられます。満たさない Node では `pnpm install` と `init.sh` が失敗します（`.npmrc` の `engine-strict`）。

```bash
n auto         # .node-version の版に切り替える（n の場合）
pnpm install
```

```bash
bash harness/init.sh   # 依存確認 → dev サーバ起動 (http://localhost:3000) → スモークテスト
```

### Docker で動かす（任意）

ホストに Node.js や pnpm を入れたくない場合は、Docker（Compose v2）だけでアプリを動かせます。ハーネス（スキル・evaluator・フック）はホストで実行する前提なので、Claude Code で開発するときは上のホストでのセットアップを使います。コンテナの Node は 22 系、pnpm は `packageManager` の版です。

```bash
docker compose up --build          # dev サーバを起動 → http://localhost:3000
docker compose exec app pnpm verify  # 起動中のコンテナで検証を実行
docker compose run --rm e2e        # Playwright コンテナで E2E を実行（app と同時に動かせる）
docker compose down                # 停止
```

- ソースはバインドマウントしているので、ホストで編集するとホットリロードで反映されます。
- DB（`data/kanban.db`）はホスト側の `data/` に保存されるので、コンテナを作り直しても消えません。
- `node_modules`・`.next`・pnpm のストアはコンテナ側のボリュームに置き、ホストと共有しません。依存がおかしくなったら `docker compose --profile e2e down -v` でボリュームごと消して作り直します（`--profile e2e` を付けないと E2E 用のボリュームは消えません）。
- 環境変数は `.env` があれば読み込みます（無くても起動します）。
- ブラウザでは `http://localhost:3000` を開きます（`127.0.0.1` だとハイドレーションされません。教訓 L001）。

## 使い方（Claude Code）

| コマンド | 内容 |
|---|---|
| `/implement #12` | Issue #12 を実装する（受け入れ条件 → テストを先に書く → 実装 → evaluator → commit） |
| `/implement カードに期限を付けたい` | プロンプトで指示した内容を同じ流れで実装する |
| `/learn <ルール>` | 禁止事項・必須事項・注意点を記憶に追加する |
| `/verify` | すべてのチェックを実行して報告する |

## 開発コマンド

| コマンド | 内容 |
|---|---|
| `pnpm dev` | 開発サーバ |
| `pnpm verify` | typecheck + lint (Biome) + 規約チェック + unit (Vitest) + ハーネスチェック |
| `pnpm lint:conventions` | コンポーネントの配置・View/ロジック分離・JSDoc・type・Tailwind・ディレクトリ構成 |
| `pnpm test:e2e` | Playwright E2E（`data/e2e.db` を毎回作り直す） |
| `pnpm harness:check` | lessons.md の形式と、skills/agents/rules の frontmatter を検証 |
| `pnpm harness:test-hooks` | フックスクリプトのセルフテスト |

## アプリ

- 列は To Do / In Progress / Done の3つ
- カードの追加（空タイトルはエラー）、編集、削除
- ←/→ ボタンで隣の列へ移動
- 列ごとのカード件数を表示
- SQLite（`node:sqlite`）に保存するので、リロードしても残る

スタイルは Tailwind CSS v4 です。コンポーネントは次の形で配置しています。

```
src/components/
  Board/Board.tsx                ボード全体（View）
  BoardColumn/BoardColumn.tsx    列（View）
  CardItem/CardItem.tsx          カード（View）
  CardItem/useCardItem.ts        表示/編集モードと保存（ロジック）
  CardEditForm/CardEditForm.tsx  編集フォーム（View）
  AddCardForm/AddCardForm.tsx    追加フォーム（View）
  AddCardForm/useAddCardForm.ts  送信状態（ロジック）
  Button/Button.tsx              共通ボタン
  HydrationMarker/...            E2E 用のハイドレーション完了マーカー
```

## ハーネスの構成

```
CLAUDE.md                      # 作業手順。@AGENTS.md と @harness/lessons.md を取り込む
AGENTS.md                      # next dev が生成する Next.js 16 向けの注意書き
.mcp.json                      # Playwright MCP（evaluator が使う）
.claude/
  settings.json                # permissions / hooks / env
  hooks/
    session-start.sh           # git の状態と教訓の件数を注入
    lesson-capture.sh          # 指摘を検出して /learn を促す
    guard-bash.sh              # 危険なコマンドと記憶の破壊をブロック
    post-edit.sh               # lessons.md の検証と biome
    stop-verify.sh             # 壊れたままターンを終えさせない
  rules/                       # paths 限定ルール（structure / components / coding-style / testing / harness-files）
  skills/
    implement/                 # Issue・プロンプト駆動の実装フロー
    learn/                     # 記憶の追加・更新
    verify/                    # 全チェック
  agents/
    planner.md                 # 受け入れ条件とテスト計画（読み取り専用）
    evaluator.md               # 懐疑的な QA（読み取り専用 + Playwright）
harness/
  lessons.md                   # プロジェクトの記憶（禁止事項・必須事項・注意点）
  init.sh                      # 冪等な起動とスモークテスト
scripts/
  check-lessons.mjs            # lessons.md の形式チェック
  check-frontmatter.mjs        # skills/agents/rules の frontmatter チェック
  check-conventions.mjs        # コーディング規約・ディレクトリ構成のチェック
  test-hooks.sh                # フックのセルフテスト
```
