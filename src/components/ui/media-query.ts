"use client";

import { useSyncExternalStore } from "react";

const wide = "(min-width: 64rem)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(wide);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

// Render one booking summary in the DOM, then move it between the sticky
// desktop sidebar and the mobile content instead of duplicating its controls.
export function useWideLayout() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(wide).matches,
    () => false,
  );
}
