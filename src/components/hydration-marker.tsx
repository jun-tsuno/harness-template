"use client";

import { useEffect } from "react";

/**
 * Sets `data-hydrated="true"` on <html> once React has hydrated.
 * E2E tests wait for it so clicks don't land on not-yet-interactive markup.
 */
export function HydrationMarker() {
  useEffect(() => {
    document.documentElement.dataset.hydrated = "true";
  }, []);
  return null;
}
