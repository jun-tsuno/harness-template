---
paths:
  - "tests/**"
  - "e2e/**"
---

# テストのルール

- タスクの受け入れ条件ごとに、`e2e/` に E2E テストを書く。テスト名は振る舞いで付け、Issue があれば番号を末尾に付ける（例: `test("カードを削除できる (#7)", ...)`）。
- テスト名（`test`・`it`、説明として書く `describe`）は日本語で書く。関数名をそのまま使う `describe` は識別子なので英語のままでよい。
- E2E はユーザーと同じように UI を操作し（クリックと入力）、ユーザーに見える結果を検証する。Server Actions や DB を直接呼ばない。
- `e2e/helpers.ts` のヘルパーを使う。`gotoBoard()`（ハイドレーションを待つ）、`column()`、`card()`、`addCard()`、`uniqueTitle()`。
- 1回の実行で DB を共有するので、タイトルは必ず `uniqueTitle()` で一意にする。テスト自身が作った状態でない限り、列が空だと仮定しない。
- locator は role とラベル（`getByRole`、`getByLabel`）を優先し、CSS セレクタや test id は最後の手段にする。
- **ライブラリの単体テスト**（Vitest）は `tests/unit/` 配下に置き、インメモリ DB（`new DatabaseSync(":memory:")`）を使う。
- **コンポーネントの単体テスト**は `src/components/<Name>/__test__/<name>.test.ts` に置く（例: `CardItem/__test__/cardItem.test.ts`）。
- 既存のテストを skip、only、削除、弱体化して green にしない。テストが間違っているなら、理由をコミットメッセージに書いて直す。
