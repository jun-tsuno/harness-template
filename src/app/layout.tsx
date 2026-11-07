import type { Metadata } from "next";
import type { ReactNode } from "react";
import { HydrationMarker } from "@/components/HydrationMarker/HydrationMarker";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kanban Harness Demo",
  description: "Claude Code harness demo: a minimal kanban board",
};

type RootLayoutProps = {
  /** ページの内容 */
  children: ReactNode;
};

/**
 * 全ページ共通のレイアウト。
 * @param props.children ページの内容
 */
export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="ja">
      <body className="min-h-screen bg-slate-100 text-slate-900 antialiased">
        {children}
        <HydrationMarker />
      </body>
    </html>
  );
}
