---
paths:
  - "src/components/**"
  - "src/app/**"
---

# コンポーネントの書き方

`pnpm lint:conventions` と編集後フックが、ここに書いた規約の多くを自動で検査する。

## 配置と命名

- コンポーネントは `src/components/<Name>/<Name>.tsx` に、ディレクトリを切って1つずつ置く。`<Name>` は PascalCase（例: `CardItem/CardItem.tsx`）。
- フックが必要な場合は同じディレクトリに `use<Name>.ts` として置く（例: `CardItem/useCardItem.ts`）。
- ディレクトリに置けるのは `<Name>.tsx` と `use*.ts` だけ。`index.ts` のようなバレルファイルは作らず、`@/components/<Name>/<Name>` から直接 import する。
- export は名前付き（`export function CardItem`）。default export は Next.js の `page.tsx` / `layout.tsx` だけ。
- props の型は `<Name>Props` という名前の `type` で定義し、各プロパティに JSDoc を付ける。

## View とロジックの分離

- `<Name>.tsx` は View に徹する。props と `use<Name>()` の戻り値を描画するだけにする。
- `useState`・`useEffect`・`useActionState`・`useReducer`・`useRef`・`useTransition` など React のフックは View で直接呼ばず、`use<Name>.ts` に切り出す。
- フックは、View が必要とする値と関数を名前付きのオブジェクトで返し、戻り値の型（`Use<Name>Result`）を明示する。
- イベントハンドラの中身が分岐や計算を含むなら、フックの中で関数にして渡す。
- 状態を持たない部品（例: `Button`、`CardEditForm`）は props だけで動く View にし、状態は親のフックが持つ。

## データの取得と更新

- データ取得は `src/app/` のサーバーコンポーネント（`page.tsx` など）で行い、props でコンポーネントに渡す。
- コンポーネントやフックから `@/lib/db`・`@/lib/board-repository` を import したり、`fetch` したりしない。
- 更新は `src/app/actions.ts` の Server Actions で行う。Server Action は `FormData` を検証し（`src/lib/validation.ts`）、例外を投げずに `FormState` で日本語のエラーメッセージを返す。
- `"use client"` は、イベントや状態が必要なコンポーネントのファイルにだけ付ける。それ以外はサーバーコンポーネントのままにする。

## スタイル

- スタイルは Tailwind CSS のユーティリティクラスで `className` に書く。
- インラインの CSS（`style` 属性、`<style>`）と、CSS ファイルの追加（CSS Modules を含む）は禁止。グローバルな設定が必要なら `src/app/globals.css` に Tailwind の仕組み（`@theme` など）で追加する。
- 共通の見た目は Tailwind のクラスを持つ部品コンポーネント（例: `Button`）にまとめる。

## アクセシビリティ（E2E が依存する）

- E2E は role と名前で要素を探す（`region "To Do"`、`article "<カード名>"`、ボタン `"編集"` など）。アクセシブルネームを変える場合は、同じコミットでテストも直す。
- `alert()`・`confirm()`・`prompt()` は使わない。ブラウザ自動化では確実に扱えないため、画面内の確認 UI を作る。
