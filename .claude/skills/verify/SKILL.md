---
name: verify
description: すべての検証（typecheck・lint・規約チェック・単体テスト・ハーネスチェック・フックのセルフテスト・E2E）を実行し、結果を一覧で報告する。コミット前や、プロジェクトが健全か聞かれたときに使う。
allowed-tools: Bash(bash harness/run.sh *) Bash(bash harness/init.sh) Bash(git status)
---

次の順で実行し、最初に失敗したところで止める。ホストの OS や Node によらず、すべて Docker のコンテナで実行する（ホストで `pnpm` を直接呼ばない。教訓 L015）。

1. `bash harness/run.sh verify`（`pnpm verify`: typecheck、lint、規約チェック、単体テスト、`harness/lessons.md` と frontmatter の検証）
2. `bash harness/run.sh test-hooks`（フックのセルフテスト）
3. `bash harness/run.sh e2e`（`pnpm test:e2e`）

結果は「チェック | 結果 | 主な失敗行」の表にして日本語で報告する。失敗したら、最初の関連エラーを引用し、見るべき file:line を示す。ユーザーに頼まれない限り修正はしない。
