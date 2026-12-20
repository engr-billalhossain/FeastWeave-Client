import type { ReactNode } from "react";
import { PublicFooter } from "@/components/public/footer";
import { SessionNavbar } from "@/components/auth/session-navbar";
import { CateringAssistant } from "@/components/assistant/catering-assistant";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div id="top" className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-[60] rounded-lg bg-ivory font-semibold text-primary focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:px-5 focus:py-3"
      >
        Skip to content
      </a>
      <SessionNavbar />
      <main
        id="main"
        tabIndex={-1}
        className="flex flex-1 flex-col focus-visible:ring-0 focus-visible:outline-none"
      >
        {children}
      </main>
      <PublicFooter />
      <CateringAssistant />
    </div>
  );
}
