import type { Metadata } from "next";
import type { ReactNode } from "react";
import { HydrationMarker } from "@/components/hydration-marker";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kanban Harness Demo",
  description: "Claude Code harness demo: a minimal kanban board",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja">
      <body>
        {children}
        <HydrationMarker />
      </body>
    </html>
  );
}
