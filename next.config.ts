import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // next dev が AI エージェントを検出したときに AGENTS.md を自動生成・上書きするのを止める。
  // 同じ注意（node_modules/next/dist/docs/ を読む）は CLAUDE.md に日本語で書いている。
  agentRules: false,
  // E2E（Playwright の webServer）は NEXT_DIST_DIR=.next-e2e で起動する。
  // Next 16 は同じ distDir で next dev を2つ起動させないので、:3000 の dev サーバと同時に E2E を動かせるよう分ける。
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
};

export default nextConfig;
