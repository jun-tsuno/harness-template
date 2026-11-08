---
paths:
  - "src/**"
  - "tests/**"
  - "e2e/**"
  - "scripts/**"
---

# コーディングスタイル

- 言語は TypeScript（strict）。`any` を使わない。
- **型は `type` で定義する**。`interface` は `type` で表現できない場合（宣言のマージが必要な場合など）だけ使い、直前の行に `// interface: <理由>` を書く。
- **関数には JSDoc を付ける**。トップレベルの関数宣言と、関数を代入するトップレベルの `const` が対象。**何をするか**を日本語で1文書く。`@param`・`@returns`・`@throws` タグはユーザーから明示的に指示された場合のみ付ける。型や props の各プロパティにも短い JSDoc を付ける。
- **ファイル名は lowerCamelCase**（例: `boardRepository.ts`）。コンポーネントのディレクトリ名とファイル名は PascalCase のまま（`CardItem/CardItem.tsx`）。
- コメントと JSDoc は日本語で書く。識別子は英語。
- フォーマットとリントは Biome（`bash harness/run.sh exec pnpm format` / `bash harness/run.sh exec pnpm lint`。常に Docker で実行する。教訓 L015）。Markdown は対象外（教訓 L007）。
