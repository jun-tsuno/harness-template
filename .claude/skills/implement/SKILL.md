---
name: implement
description: GitHub Issue の番号か依頼文をもとに変更を実装する。内容を理解し、受け入れ条件を決め、E2E テストを先に書いてから実装し、検証と evaluator のチェックを経てコミットし、得た教訓を記録する。Issue・機能・バグ修正の実装を頼まれたときに使う。
argument-hint: "<#12 のような Issue 番号 | 作りたいもの>"
---

# 実装: $ARGUMENTS

ユーザーへの報告はすべて日本語で行う。

## 1. タスクを理解する
1. `$ARGUMENTS` が Issue 番号（`#12` や `12`）なら、使える GitHub ツール（GitHub MCP の `issue_read`、または `gh issue view <n> --comments`）で Issue とコメントを読む。それ以外なら依頼文そのものがタスク。
2. `harness/lessons.md` のうち、これから触る領域に関係する教訓を読み直す。
3. **受け入れ条件**を2〜6個書き出す。ユーザーが観察できる具体的な確認項目（「X をクリックすると Y が見える」）にする。大きいタスクや曖昧なタスクは `planner` サブエージェントに下書きさせる。肝心な点が曖昧なら、推測で実装せずユーザーに確認する。

## 2. 準備
1. `git status` がクリーンであること（クリーンでない場合は理由を把握している）。
2. `bash harness/init.sh` のあと `bash harness/run.sh e2e` を実行する。変更前の状態が green であることを確認し、以後の失敗が自分の変更によるものだと分かるようにする。

## 3. テストを先に書いてから実装する
- 各受け入れ条件を UI 操作で確認する E2E テストを `e2e/` に追加する。テスト名は振る舞いで付け、Issue なら番号を付ける（例: `test("空の列に案内文を表示する (#12)")`）。実行して失敗することを確認する。
- 規約（`.claude/rules/structure.md`・`components.md`・`coding-style.md`）に従って実装する。
  - コンポーネントは `src/components/<Name>/<Name>.tsx`、ロジックは `use<Name>.ts`
  - データ取得は `src/app/` のサーバーコンポーネント、更新は Server Actions
  - スタイルは Tailwind、関数には JSDoc、型は `type`
- `src/lib/` に新しいロジックを入れたら、Vitest の単体テストを追加する。

## 4. 検証する
- `bash harness/run.sh verify`（typecheck・lint・規約・unit・ハーネス）と `bash harness/run.sh e2e` が通ること。
- `evaluator` サブエージェントに、タスクと受け入れ条件を渡して確認させる。FAIL なら指摘を直して再度確認させる。evaluator を通すためにテストを弱めることは禁止。

## 5. 仕上げ
1. `/commit` でコミットする。Issue を完全に解決するなら本文に `Closes #<n>` を書く。
2. **教訓**: ユーザーに指摘されたか、フックにブロックされて覚えておくべき理由があったか、分かりにくい落とし穴で時間を失ったか。該当するものは `/learn` で記録する。新しい教訓がなければ、そう報告する。
3. `git status` をクリーンにし、変更内容、検証方法、記録した教訓を日本語でまとめて報告する。
