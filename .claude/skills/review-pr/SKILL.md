---
name: review-pr
description: GitHub PR をレビューする。差分・関連 Issue の受け入れ条件・プロジェクトの規約と教訓に照らして問題を探し、重大度順の指摘と判定を日本語で報告する。読み取り専用で、PR へのコメント投稿は --post を指定したときだけ行う。PR のレビューを頼まれたときに使う。
argument-hint: "<PR 番号 | PR URL（省略時は現在のブランチの PR）> [--post]"
allowed-tools: Bash(gh pr view) Bash(gh pr view *) Bash(gh pr diff) Bash(gh pr diff *) Bash(gh pr checks) Bash(gh pr checks *) Bash(gh issue view *) Bash(git log *) Bash(git diff *) Bash(git show *) Bash(git status) Read Grep Glob
---

# PR をレビューする: $ARGUMENTS

リポジトリ内のファイルの編集・コミット・push はしない（`--post` 時に scratchpad へ書く一時ファイルは除く）。報告はすべて日本語で行う。

## 1. 対象を把握する

1. `$ARGUMENTS` から PR 番号または URL を取り出す（省略時は現在のブランチの PR）。`--post` が含まれるかを控える。
2. PR の情報を取得する。
   ```
   gh pr view <PR> --json number,title,body,headRefName,baseRefName,files,commits,url
   gh pr diff <PR>
   gh pr checks <PR>                 # CI の状態（失敗があれば指摘に含める。「no checks reported」なら CI なしとして扱う）
   ```
3. 本文の `Closes #<n>` などから関連 Issue を特定し、`gh issue view <n>` で受け入れ条件を読む。Issue がなければ PR 本文の説明を基準にする。
4. 変更ファイルのパスに対応する `.claude/rules/*.md` と、`harness/lessons.md` の有効な教訓を読み直す。差分だけで判断できないときは、変更箇所の周辺を Read で確認する。

## 2. 観点ごとに確認する

| 観点 | 見ること |
|---|---|
| 正しさ | ロジックの誤り、境界値（空・長い文字列・端の列）、エラー処理の漏れ、競合・リロード時の挙動 |
| 受け入れ条件 | Issue の各条件が実装とテストで満たされているか。満たしていない条件、範囲外の変更がないか |
| テスト | 各受け入れ条件に UI を通す E2E テストがあり、名前の末尾に `(#<n>)` が付いているか。skip・only・削除・アサーションを弱める変更がないか |
| 規約 | `rules/structure.md`・`components.md`・`coding-style.md`・`testing.md`・`harness-files.md` に沿っているか（View にロジックが残っていないか、JSDoc が実態と合うか、型は `type` か、スタイルは Tailwind か） |
| 絶対のルール・教訓 | `CLAUDE.md` の絶対のルール（`alert`・`confirm`・`prompt` の不使用、シークレットの直書き禁止など）と `harness/lessons.md` に違反していないか |
| セキュリティ | シークレット・個人情報の混入、入力値の未検証、Server Actions の不適切な公開 |
| ハーネス | skills・agents・rules の frontmatter が壊れていないか。フックを変えたら `scripts/test-hooks.sh` にケースが追加されているか |

指摘にするのは、具体的な失敗シナリオ（どの入力・状態で何が起きるか）を説明できるものだけにする。好みの問題は「提案」に分け、推測で問題を作らない。

## 3. 報告する

次の形式で報告する。

```
## レビュー結果: <PR タイトル> (#<PR 番号>)

**判定**: Approve | Request changes | Comment

### 指摘（重大度順）
1. [must] `<file>:<line>` — <問題の1文>
   - 起きること: <具体的な入力・状態 → 誤った結果>
   - 修正案: <どう直すか>
2. [should] ...

### 受け入れ条件
- [x] <条件>（根拠: <テスト名や file:line>）
- [ ] <条件>（不足: <何が足りないか>）

### 提案（任意）
- <必須ではない改善>
```

- 重大度: `must`（マージ前に直す: バグ・受け入れ条件の未達・ルール違反）、`should`（直したほうがよい）、`nit`（細かい点）。
- `must` が1つでもあれば Request changes、なければ Approve、判断材料が足りなければ Comment にする。
- 指摘がなければ「指摘なし」と明記する。

## 4. PR に投稿する（`--post` のときだけ）

`--post` がなければ、手順 3 の報告で終わる。投稿は外部に公開される操作なので、指定がないのに投稿しない。

`--post` があれば、手順 3 と同じ内容をレビューコメントとして投稿し、URL をユーザーに伝える。自分の PR は Approve できないので、判定にかかわらず `--comment` で投稿する。

1. 手順 3 の報告を、Write ツールで scratchpad のファイル（例: `<scratchpad>/review-pr-<PR 番号>.md`）に書く。
2. そのファイルを `--body-file` で渡す。
   ```
   gh pr review <PR> --comment --body-file <scratchpad>/review-pr-<PR 番号>.md
   ```

本文を `--body "..."` で直接渡さない。報告には `` `file:line` `` のようなバッククォートや `$` が入るので、ダブルクォートの中ではシェルがコマンド置換として実行し、内容が欠けたり任意のコマンドが実行されたりする。

`gh pr review` は外部に公開される操作なので、意図的に `allowed-tools` に入れていない。実行時に毎回ユーザーの許可を求める。
