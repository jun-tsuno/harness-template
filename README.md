# harness-template

Claude Code のハーネス（指示・フック・権限・サブエージェント・記憶）を検証するためのデモリポジトリです。題材は **Next.js 16 + TypeScript のカンバンアプリ**です。

- タスクは GitHub Issue かプロンプトで指示します。リポジトリでは管理しません。
- セッションで学んだ禁止事項などは `harness/lessons.md` に記録され、毎セッション自動で読み込まれます。
- 応答は日本語です（`settings.json` の `language`）。ルール・エージェント・スキルも日本語で書いています。
- コンポーネントの書き方とディレクトリ構成は、ルール（指示）と検査スクリプト（強制）の両方でハーネスに組み込んでいます。

設計の詳細は [`docs/harness.md`](docs/harness.md) にあります。

## セットアップ

開発環境は常に Docker（Compose v2）で動かします。ホストの Node.js のバージョンは問いません（依存はコンテナ内にインストールされます）。

```bash
bash harness/init.sh   # app コンテナ起動 → dev サーバ (http://localhost:3000) → スモークテスト
```

### Docker で動かす

ホストに Node.js や pnpm がなくても、Docker（Compose v2）だけで開発環境を立ち上げられます。コンテナの Node は 22 系、pnpm は `packageManager` の版です。通常は下の「開発コマンド」の `harness/init.sh`・`harness/run.sh` を使います。中で実行しているのは次の compose コマンドです。

```bash
docker compose up -d app           # dev サーバを起動 → http://localhost:3000（bash harness/init.sh）
docker compose exec -T app pnpm verify  # 起動中のコンテナで検証（bash harness/run.sh verify）
docker compose run --rm e2e        # Playwright コンテナで E2E（bash harness/run.sh e2e。app と同時に動かせる）
docker compose down                # 停止
```

- ソースはバインドマウントしているので、ホストで編集するとホットリロードで反映されます。
- DB（`data/kanban.db`）はホスト側の `data/` に保存されるので、コンテナを作り直しても消えません。
- `node_modules`・`.next`・pnpm のストアはコンテナ側のボリュームに置き、ホストと共有しません。依存がおかしくなったら `docker compose --profile e2e down -v` でボリュームごと消して作り直します（`--profile e2e` を付けないと E2E 用のボリュームは消えません）。
- 環境変数は `.env` があれば読み込みます（無くても起動します）。
- ブラウザでは `http://localhost:3000` を開きます（`127.0.0.1` だとハイドレーションされません。教訓 L001）。

#### ハーネス（スキル・evaluator・フック）も常に Docker で動かす

このプロジェクトはホストの OS や Node のバージョンによらず、常にコンテナで実行します。スキル・evaluator は次の入口を使い、ホストで `pnpm` を直接呼びません。

```bash
bash harness/init.sh              # app コンテナを起動してスモークテスト（--stop で停止）
bash harness/run.sh verify        # app コンテナで pnpm verify
bash harness/run.sh e2e           # e2e コンテナで pnpm test:e2e（引数も渡せる）
bash harness/run.sh test-hooks    # フックのセルフテスト
bash harness/run.sh exec <cmd>    # 任意のコマンドを app コンテナで実行
```

- フックは Claude Code が常にホストで実行します。Node を使う検査（Biome・規約・単体テスト・lessons の形式）は `docker compose exec` で app コンテナに委譲します。
- app コンテナが停止中なら、フックは検査を警告付きでスキップし、編集や終了をブロックしません。`bash harness/init.sh` で起動してください。
- app コンテナ（Node 22）と e2e コンテナ（Playwright イメージの Node）のバージョンはそろえていません。E2E は e2e コンテナの中で dev サーバ起動からテストまで完結するためです。
- ホストには `bash`・`jq`・`curl`・Docker が必要です。Playwright MCP（evaluator の探索的テスト）は `pnpm dlx` で動くので、ホストに Node（バージョンは問わない）が必要です。

## 使い方（Claude Code）

| コマンド | 内容 |
|---|---|
| `/implement #12` | Issue #12 を実装する（受け入れ条件 → テストを先に書く → 実装 → evaluator → commit） |
| `/implement カードに期限を付けたい` | プロンプトで指示した内容を同じ流れで実装する |
| `/learn <ルール>` | 禁止事項・必須事項・注意点を記憶に追加する |
| `/verify` | すべてのチェックを実行して報告する |

## 開発コマンド

すべて Docker のコンテナで実行します（ホストの OS・Node のバージョンによらない）。ホストで `pnpm` を直接呼びません。

| コマンド | 内容 |
|---|---|
| `bash harness/init.sh` | app コンテナで開発サーバを起動（`--stop` で停止） |
| `bash harness/run.sh verify` | `pnpm verify`: typecheck + lint (Biome) + 規約チェック + unit (Vitest) + ハーネスチェック |
| `bash harness/run.sh exec pnpm lint:conventions` | コンポーネントの配置・View/ロジック分離・JSDoc・type・Tailwind・ディレクトリ構成 |
| `bash harness/run.sh e2e` | `pnpm test:e2e`: Playwright E2E（`data/e2e.db` を毎回作り直す） |
| `bash harness/run.sh exec pnpm harness:check` | lessons.md の形式と、skills/agents/rules の frontmatter を検証 |
| `bash harness/run.sh test-hooks` | フックスクリプトのセルフテスト |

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
