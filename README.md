# harness-template

Claude Code のハーネス（指示・フック・権限・サブエージェント・記憶）を検証するためのデモリポジトリです。題材は **Next.js 16 + TypeScript のカンバンアプリ**です。

- タスクは GitHub Issue かプロンプトで指示します。リポジトリでは管理しません。
- 禁止事項などの教訓は `harness/lessons.md` に置き、毎セッション自動で読み込みます。コンテキストを圧迫しないよう厳選し、ユーザーの承認を得てから追加します。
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
bash harness/init.sh          # 依存確認 → dev サーバ起動 (http://localhost:3000) → スモークテスト
bash harness/init.sh --stop   # 使い終わったら止める
```

ブラウザでは `http://localhost:3000` を開きます（`127.0.0.1` だと Next.js 16 が開発用リソースをブロックし、ハイドレーションされません）。

## 使い方（Claude Code）

| コマンド | 内容 |
|---|---|
| `/autopilot <Issue URL>` | Issue からブランチ作成・実装・検証・コミット・PR 作成までを一気通貫で行う |
| `/implement #12` | Issue #12 を実装する（受け入れ条件 → テストを先に書く → 実装 → evaluator → commit） |
| `/implement カードに期限を付けたい` | プロンプトで指示した内容を同じ流れで実装する |
| `/commit <メッセージ>` | 形式（`<prefix>/<説明>`）とシークレットを確認してコミットする |
| `/create-issue <依頼>` | feature / bug を判断して GitHub Issue を作成する |
| `/create-pr` | コミット履歴からテンプレートを埋めて GitHub PR を作成する |
| `/review-pr <PR番号 \| URL> [--post]` | 差分・受け入れ条件・規約・教訓に照らして PR をレビューする |
| `/learn <ルール>` | 禁止事項・必須事項・注意点を、ユーザーの承認を得て記憶に追加する |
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

- 列は To Do / In Progress / Done の3つから始まる
- 列の追加（右端に追加。空タイトルはエラー）、タイトルの変更、削除（画面内で確認し、中のカードも削除）
- カードの追加（空タイトルはエラー）、編集、削除
- ←/→ ボタンで隣の列へ移動
- ボード上部の検索欄で、タイトルか説明にマッチするカードだけを表示する
- 列ごとのカード件数を表示（検索中は表示中の件数）
- SQLite（`node:sqlite`）に保存するので、リロードしても残る

スタイルは Tailwind CSS v4 です。コンポーネントは次の形で配置しています。

```
src/components/
  Board/Board.tsx                              ボード全体と検索欄（View）
  Board/useBoard.ts                            検索語と、検索結果に絞った列・件数（ロジック）
  BoardColumn/BoardColumn.tsx                  列（View）
  BoardColumn/useBoardColumn.ts                列の表示・名前変更・削除確認のモード（ロジック）
  ColumnRenameForm/ColumnRenameForm.tsx        列名の変更フォーム（View）
  ColumnRenameForm/useColumnRenameForm.ts      列名の保存状態（ロジック）
  ColumnDeleteConfirm/ColumnDeleteConfirm.tsx  列削除の確認 UI（View）
  AddColumnForm/AddColumnForm.tsx              「列を追加」ボタンとフォームの開閉（View）
  AddColumnForm/useAddColumnForm.ts            フォームの開閉（ロジック）
  NewColumnForm/NewColumnForm.tsx              新しい列のタイトル入力フォーム（View）
  NewColumnForm/useNewColumnForm.ts            列追加の送信状態（ロジック）
  CardItem/CardItem.tsx                        カード（View）
  CardItem/useCardItem.ts                      表示/編集モードと保存（ロジック）
  CardEditForm/CardEditForm.tsx                編集フォーム（View）
  AddCardForm/AddCardForm.tsx                  追加フォーム（View）
  AddCardForm/useAddCardForm.ts                送信状態（ロジック）
  Button/Button.tsx                            共通ボタン
  HydrationMarker/...                          E2E 用のハイドレーション完了マーカー
```

## ハーネスの構成

```
CLAUDE.md                      # 作業手順。@harness/lessons.md を取り込む
.mcp.json                      # Playwright MCP（evaluator が使う）
.claude/
  settings.json                # permissions / hooks / env
  hooks/
    guard-bash.sh              # 危険なコマンド・記憶の破壊・.env の読み書きをブロック
    guard-edit.sh              # 編集不可ファイルと機密情報のハードコードをブロック
    post-edit.sh               # biome・規約・lessons.md・frontmatter のチェック
    stop-verify.sh             # 型エラー・規約違反のままターンを終えさせない
    session-end.sh             # セッション終了時に dev サーバを停止
  rules/                       # paths 限定ルール（structure / components / coding-style / testing / harness-files）
  skills/
    implement/                 # Issue・プロンプト駆動の実装フロー
    learn/                     # 記憶の追加・更新
    verify/                    # 全チェック
    review-pr/                 # PR のレビュー（読み取り専用、--post で投稿）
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
  secret-patterns.txt          # シークレット検出パターン（guard-edit と pre-commit で共有）
  check-gitignore.sh           # .gitignore の設定漏れと除外ファイルの混入チェック（pre-commit）
  required-ignores.txt         # .gitignore で必ず除外するパスの一覧
  test-hooks.sh                # フックのセルフテスト
```
