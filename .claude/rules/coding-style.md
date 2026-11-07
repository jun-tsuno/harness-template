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
- **関数には JSDoc を付ける**。トップレベルの関数宣言と、関数を代入するトップレベルの `const` が対象。何をするか、`@param`、`@returns`（値を返す場合）、`@throws`（投げる場合）を日本語で書く。型や props の各プロパティにも短い JSDoc を付ける。
- コメントと JSDoc は日本語で書く。識別子は英語。
- フォーマットとリントは Biome（`pnpm format` / `pnpm lint`）。Markdown は対象外（教訓 L007）。
