"use client";

import { useHydrationMarker } from "./useHydrationMarker";

/**
 * ハイドレーション完了を DOM に記録するだけの不可視コンポーネント。
 * 実処理は `useHydrationMarker` にある。
 */
export function HydrationMarker() {
  useHydrationMarker();
  return null;
}
