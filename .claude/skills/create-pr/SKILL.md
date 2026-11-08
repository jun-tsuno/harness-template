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
     - [ ] `bash harness/run.sh verify` が通っている
     - [ ] `bash harness/run.sh e2e` が通っている
     - [ ] `evaluator` サブエージェントの PASS を確認した
     - [ ] テストを skip / only / 削除していない
     - [ ] シークレット・個人情報をコードに直書きしていない
     ```

3. タイトルと本文をユーザーに提示して確認を取る。

4. 承認されたら `gh pr create` で登録する。
   ```
   gh pr create --title "<タイトル>" --body "<本文>" --base main
   ```

5. 作成された PR の URL をユーザーに伝える。
