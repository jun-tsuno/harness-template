import { useEffect } from "react";

/**
 * ハイドレーション完了時に `<html data-hydrated="true">` を設定する。
 * E2E テストはこの属性を待ってから操作する。
 */
export function useHydrationMarker(): void {
  useEffect(() => {
    document.documentElement.dataset.hydrated = "true";
  }, []);
}
