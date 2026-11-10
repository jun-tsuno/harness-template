---
name: verify
description: すべての検証（typecheck・lint・規約チェック・単体テスト・ハーネスチェック・フックのセルフテスト・E2E）を実行し、結果を一覧で報告する。コミット前や、プロジェクトが健全か聞かれたときに使う。
allowed-tools: Bash(pnpm verify) Bash(pnpm test:e2e) Bash(pnpm harness:test-hooks) Bash(git status)
---

次の順で実行し、最初に失敗したところで止める。

1. `pnpm verify`（typecheck、lint、規約チェック、単体テスト、`harness/lessons.md` と frontmatter の検証）
2. `pnpm harness:test-hooks`
3. `pnpm test:e2e`

結果は「チェック | 結果 | 主な失敗行」の表にして日本語で報告する。失敗したら、最初の関連エラーを引用し、見るべき file:line を示す。ユーザーに頼まれない限り修正はしない。
