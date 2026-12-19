"use client";

import { useSyncExternalStore, type ReactNode } from "react";

const subscribe = () => () => {};

// Share only the public home URL, never a visitor's current path or query.
export function ShareOnX({ children, className }: { children: ReactNode; className: string }) {
  const origin = useSyncExternalStore(
    subscribe,
    () => window.location.origin,
    () => "",
  );
  const query = new URLSearchParams({ text: "FeastWeave — Great Food. Seamless Events." });
  if (origin) query.set("url", origin + "/");
  return (
    <a
      href={`https://x.com/intent/tweet?${query}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Share FeastWeave on X"
      className={className}
    >
      {children}
    </a>
  );
}
