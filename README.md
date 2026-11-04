# harness-template

Claude Code のハーネス（指示・フック・権限・サブエージェント・状態ファイル）を検証するためのデモリポジトリです。題材は **Next.js 16 + TypeScript のカンバンアプリ**です。

設計の詳細と、研究記事との対応は [`docs/harness.md`](docs/harness.md) にまとめています。

## セットアップ

Node.js 22.13 以上と pnpm 10 が必要です。

```bash
pnpm install
```

```bash
bash harness/init.sh   # 依存確認 → dev サーバ起動 (http://localhost:3000) → スモークテスト
```

## コマンド

| コマンド                           | 内容                                                             |
| ---------------------------------- | ---------------------------------------------------------------- |
| `pnpm dev`                         | 開発サーバ                                                       |
| `pnpm verify`                      | typecheck + lint (Biome) + unit (Vitest) + feature_list チェック |
| `pnpm test:e2e`                    | Playwright E2E（`data/e2e.db` を毎回作り直す）                   |
| `pnpm harness:test-hooks`          | フックスクリプトのセルフテスト                                   |
| `bash scripts/harness-loop.sh [N]` | ヘッドレスで `/next-feature` を最大 N セッション回す             |

## アプリ

- 列は To Do / In Progress / Done の3つ
- カードの追加（空タイトルはエラー）、編集（タイトル・説明）、削除
- ←/→ ボタンで隣の列へ移動
- 列ごとのカード件数を表示
- SQLite（`node:sqlite`）に保存するので、リロードしても残る

構成は、Server Components と Server Actions、SQL を純粋関数にまとめた `src/lib/board-repository.ts` です。

## ハーネスの構成

```
CLAUDE.md                      # 毎セッションの指示（@AGENTS.md を取り込む）
AGENTS.md                      # next dev が生成する Next.js 16 向けの注意書き
.mcp.json                      # Playwright MCP（evaluator が使う）
.claude/
  settings.json                # permissions / hooks / env
  hooks/
    session-start.sh           # 状態の注入（git・進捗・次の機能）
    guard-bash.sh              # 危険なコマンドとハーネス回避をブロック
    post-edit.sh               # feature_list の整合性チェックと biome
    stop-verify.sh             # 壊れたままターンを終えさせない
  rules/                       # paths 限定ルール（app / testing / harness）
  skills/
    next-feature/              # 1セッション1機能のループ
    plan-features/             # planner で機能を追加
    verify/                    # 全チェックを実行して報告
  agents/
    planner.md                 # 仕様を展開する（読み取り専用）
    evaluator.md               # 懐疑的な QA（読み取り専用 + Playwright）
harness/
  feature_list.json            # 20機能（F001〜F008 が実装済み）
  claude-progress.txt          # セッション間のハンドオフログ
  init.sh                      # 冪等な起動とスモークテスト
scripts/
  check-feature-list.mjs       # passes 以外の変更禁止と E2E 証跡チェック
  test-hooks.sh                # フックのセルフテスト
  harness-loop.sh              # 長時間ループ
```

## 使い方

Claude Code でこのリポジトリを開き、次のどれかを実行します。

- `/next-feature`: 次の未実装機能（F009〜）を1つ実装する
- `/plan-features <アイデア>`: 機能リストに追加する
- `/verify`: プロジェクトの健全性を確認する
