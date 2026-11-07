---
name: commit
description: 変更をコミットする。メッセージ形式の検証（feat/chore/fix/refactor プレフィックス + スラッシュ区切り）、シークレットの混入確認、lefthook によるフック実行を含む。実装の仕上げフェーズで使う。
argument-hint: "<コミットメッセージ（省略時は内容を見て提案する）>"
allowed-tools: Bash(git status) Bash(git diff *) Bash(git add *) Bash(git commit *)
---

# コミット: $ARGUMENTS

## 手順

1. `git status` と `git diff --staged` で変更内容を確認する。未ステージのファイルがあれば、コミットに含めるべきか判断してステージする。
2. コミットメッセージを決める。`$ARGUMENTS` が与えられていれば使い、なければ変更内容から1文で要約する。
   - 形式: `<prefix>/<説明>`
   - 許可されるプレフィックス: `feat`（新機能）・`fix`（バグ修正）・`chore`（雑務・設定）・`refactor`（リファクタリング）
   - 例: `feat/カード削除機能を追加 (#12)`、`fix/列が空のときクラッシュするバグを修正`
   - Issue に紐づく場合は末尾に `(#N)` を付ける。Issue を完全に解決するなら本文に `Closes #N` を書く。
3. `git commit` を実行する。lefthook が自動で次の2つを検証する:
   - **pre-commit**: ステージ済みファイルにシークレットが混入していないか（`scripts/check-secrets.sh`）
   - **commit-msg**: メッセージ形式が `<prefix>/<説明>` になっているか（`scripts/check-commit-msg.sh`）
   - どちらかが失敗したら、問題を直してから再実行する。
4. コミット後に `git status` がクリーンであることを確認する。
