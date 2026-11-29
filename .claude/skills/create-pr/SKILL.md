---
name: create-pr
description: 現在のブランチから GitHub PR を作成する。コミット履歴を要約し、プロジェクトのテンプレートに沿った本文を生成して gh コマンドで登録する。コミット後、レビュー依頼前に使う。
argument-hint: "<PR タイトル（省略時はコミット履歴から生成）>"
allowed-tools: Bash(git log *) Bash(git diff *) Bash(git status) Bash(git branch *) Bash(gh pr create *) Bash(gh pr view *)
---

# PR を作成する: $ARGUMENTS

## 手順

1. 現在の状態を把握する。
   ```
   git status                        # 未コミットの変更がないこと
   git log main..HEAD --oneline      # このブランチのコミット一覧
   git diff main..HEAD --stat        # 変更ファイルの一覧
   ```
   未コミットの変更があれば `/commit` で先にコミットする。

2. コミット履歴と差分から PR の内容を組み立てる。

   - **タイトル**: `$ARGUMENTS` があれば使う。なければコミット一覧から1文で要約する。
   - **本文**: `.github/pull_request_template.md` の構造に従って埋める。
     ```
     ## 概要
     <何を・なぜ変更したか。1〜3行>

     Closes #<関連 Issue 番号（あれば）>

     ## 変更内容
     - <コミットや差分から主な変更点を箇条書き>

     ## 受け入れ条件の確認
     - [ ] <Issue の受け入れ条件を転記してチェックリスト化>

     ## チェックリスト
     - [ ] `pnpm verify` が通っている
     - [ ] `pnpm test:e2e` が通っている
     - [ ] `evaluator` サブエージェントの PASS を確認した
     - [ ] テストを skip / only / 削除していない
     - [ ] シークレット・個人情報をコードに直書きしていない
     ```

3. ユーザーに確認を取らず、組み立てた内容でそのまま `gh pr create` を実行する（PR は作成後も GitHub 上で編集・クローズできるため。`/autopilot` の流れを止めない）。
   ```
   gh pr create --title "<タイトル>" --body "<本文>" --base main
   ```

4. 作成後、次をユーザーに報告する。内容に問題があれば、ユーザーは GitHub 上か `gh pr edit` で修正できる。
   - PR の URL
   - タイトル
   - 本文の要約（概要と主な変更内容を数行で）
