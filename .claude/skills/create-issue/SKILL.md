---
name: create-issue
description: GitHub Issue を作成する。機能追加（feature）かバグ報告（bug）かを判断し、プロジェクトのテンプレートに沿った本文を生成して gh コマンドで登録する。
argument-hint: "<作りたい機能の説明 | 発生しているバグの説明>"
allowed-tools: Bash(gh issue create *) Bash(gh issue view *) Bash(gh issue list *)
---

# Issue を作成する: $ARGUMENTS

## 手順

1. `$ARGUMENTS` を読み、Issue の種別を判断する。
   - **feature**: 新機能・改善・リファクタリングの提案
   - **bug**: 既存機能の不具合・クラッシュ・表示崩れ

2. 種別に応じて本文を組み立てる。

   **feature** の場合:
   ```
   ## 概要
   <何を実装したいか 1〜2文>

   ## 受け入れ条件
   - <ユーザーが観察できる完了の定義。「〇〇すると〇〇が見える」形式で列挙>

   ## 背景・理由
   <なぜ必要か（省略可）>
   ```

   **bug** の場合:
   ```
   ## バグの概要
   <何が起きているか 1〜2文>

   ## 再現手順
   1. <手順>

   ## 期待する動作
   <本来どう動くべきか>

   ## 実際の動作
   <実際に何が起きているか>
   ```

3. タイトルと本文を確定したら、ユーザーに内容を提示して確認を取る。

4. 承認されたら `gh issue create` で登録する。
   ```
   gh issue create --title "<タイトル>" --body "<本文>" --label "<enhancement|bug>"
   ```

5. 作成された Issue の URL をユーザーに伝える。
