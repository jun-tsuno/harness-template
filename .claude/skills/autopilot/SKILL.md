---
name: autopilot
description: GitHub Issue のリンクを受け取り、ブランチ作成・テスト先行実装・検証・コミット・PR 作成までを一気通貫で行う。Issue URL を渡すだけでよい。
argument-hint: "<GitHub Issue の URL（例: https://github.com/owner/repo/issues/42）>"
allowed-tools: Bash(gh issue view *) Bash(gh issue list *) Bash(git status) Bash(git checkout *) Bash(git branch *) Bash(git log *) Bash(git diff *) Bash(git add *) Bash(git commit *) Bash(bash harness/init.sh) Bash(bash harness/init.sh *) Bash(pnpm verify) Bash(pnpm test:e2e) Bash(pnpm test:e2e *) Bash(pnpm harness:test-hooks)
---

# Autopilot: $ARGUMENTS

ユーザーへの報告はすべて日本語で行う。

## 1. Issue を読む

1. `gh issue view <URL> --comments` で Issue の本文・ラベル・コメントを取得する。
2. Issue 番号（URL 末尾の数字）を控える。
3. `harness/lessons.md` のうち、これから触る領域に関係する教訓を読み直す。
4. **受け入れ条件**を2〜6個書き出す。ユーザーが観察できる具体的な確認項目（「X をクリックすると Y が見える」）にする。大きいタスクや曖昧なタスクは `planner` サブエージェントに下書きさせる。肝心な点が曖昧なら推測せずユーザーに確認する。

## 2. ブランチを作る

1. `git status` がクリーンであること。クリーンでなければ中断してユーザーに伝える。
2. ブランチ名を決める。
   - Issue タイトルを**英語**に意訳し、小文字のケバブケースに変換する（3〜5単語程度）。
   - ラベルが `bug` なら `fix-` プレフィックス、それ以外は `feat-` プレフィックスを付ける。
   - 末尾に `#<Issue番号>` を付ける。
   - 例: `feat-add-column-management#1`、`fix-card-crash-on-empty#8`
3. `git checkout -b "<ブランチ名>"` でブランチを作成する（ブランチ名は必ずクォートする）。

## 3. ベースラインを確認する

1. `bash harness/init.sh --deps` で依存をそろえる。:3000 の dev サーバはここでは起動しない（E2E は Playwright が :3100 を実行のたびに起動・停止する。:3000 は evaluator が必要なときだけ起動し、終わったら止める）。
2. `pnpm test:e2e` が green であることを確認する。失敗していればユーザーに報告して中断する。

## 4. テストを先に書いてから実装する

- 各受け入れ条件を UI 操作で確認する E2E テストを `e2e/` に追加する。テスト名は振る舞いで付け、末尾に `(#<Issue番号>)` を付ける（例: `test("列を追加できる (#1)")`）。実行して失敗することを確認する。
- 規約（`.claude/rules/structure.md`・`components.md`・`coding-style.md`）に従って実装する。
  - コンポーネントは `src/components/<Name>/<Name>.tsx`、ロジックは `use<Name>.ts`
  - データ取得は `src/app/` のサーバーコンポーネント、更新は Server Actions
  - スタイルは Tailwind、関数には JSDoc（説明1文のみ、タグ不要）、型は `type`
- `src/lib/` に新しいロジックを入れたら `src/components/<Name>/__test__/` または `tests/unit/` に単体テストを追加する。

## 5. 検証する

- `pnpm verify`（typecheck・lint・規約・unit・ハーネス）と `pnpm test:e2e` が green になること。フックを変更したら `pnpm harness:test-hooks` も実行する。
- `evaluator` サブエージェントに、Issue と受け入れ条件を渡して確認させる。:3000 の起動と停止は evaluator が行う。FAIL なら指摘を直して再度確認させる。evaluator を通すためにテストを弱めることは禁止。

## 6. コミットする

`/commit` を使う。コミットメッセージ末尾に Issue 番号を付け、Issue が完全に解決されるなら本文に `Closes #<n>` を書く。

例: `feat/列の追加・削除・リネームを実装 (#1)`

## 7. PR を作成する

`/create-pr` を使う。ユーザーへの確認で止まらず、そのまま PR を作成する。PR 本文には以下を含める。
- Issue への参照（`Closes #<n>`）
- 受け入れ条件のチェックリスト
- スクリーンショットや動作確認の補足（任意）

## 8. 報告する

- PR の URL・タイトル・本文の要約をユーザーに伝える。
- 記録すべき教訓の候補があれば、内容をユーザーに提案する（`/learn` の基準で厳選し、承認なしに記録しない）。
