import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // E2E（Playwright の webServer）は NEXT_DIST_DIR=.next-e2e で起動する。
  // Next 16 は同じ distDir で next dev を2つ起動させないので、:3000 の dev サーバと同時に E2E を動かせるよう分ける。
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
};

export default nextConfig;
