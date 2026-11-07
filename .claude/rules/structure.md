---
paths:
  - "src/**"
  - "tests/**"
  - "e2e/**"
---

# ディレクトリ構成

`pnpm lint:conventions`（`scripts/check-conventions.mjs`）が機械的に検査する。新しい種類のファイルを置く場所に迷ったら、勝手にディレクトリを増やさずユーザーに確認する。

```
src/
  app/                    ルーティング（Next.js App Router）
    layout.tsx            全体レイアウト。globals.css を読み込む唯一の場所
    page.tsx              サーバーコンポーネント。データ取得はここ（各ルートの page/layout）で行う
    actions.ts            Server Actions（更新系）。入力検証してから lib を呼ぶ
    globals.css           `@import "tailwindcss";` のみ。唯一の CSS ファイル
  components/
    <Name>/
      <Name>.tsx          View。props を受け取って描画するだけ
      use<Name>.ts        ロジック（state・副作用・アクション状態）。必要な場合のみ
      __test__/           コンポーネントの単体テスト（Vitest）。任意
  lib/                    サーバー側・純粋ロジック（Next.js に依存しない）
    types.ts              ドメイン型
    board-repository.ts   SQL を純粋関数で実装（DatabaseSync を引数に取る）
    db.ts                 DB 接続（サーバー専用）
    validation.ts         入力検証
tests/unit/               Vitest（src/lib の単体テスト）
e2e/                      Playwright（ユーザー操作のテスト）と helpers.ts
```

- `src/` 直下に置けるのは `app/`・`components/`・`lib/` だけ。`utils/` や `hooks/` などを新設しない。
- `node:sqlite` と `src/lib/db.ts` はサーバー専用。`src/app/` のサーバーコンポーネントと Server Actions からのみ使う。
- `src/lib/` には Next.js の import を入れない（Vitest で `:memory:` の DB を使ってテストできるようにする）。
- スキーマ変更は `migrate()` に冪等な文（`CREATE TABLE IF NOT EXISTS`、条件付き `ALTER TABLE`）で追加する。既存のローカル DB が壊れないようにする。
- Next.js 16 は旧バージョンと API が異なる。自信のない API は `node_modules/next/dist/docs/` を確認してから使う。
