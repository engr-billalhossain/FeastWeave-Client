import type { ReactNode } from "react";
import { SessionNavbar } from "@/components/auth/session-navbar";

export const metadata = {
  title: "Dashboard | FeastWeave",
  robots: { index: false, follow: false },
};

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SessionNavbar />
      <main className="public-container grid min-h-[60vh] place-items-center py-12">
        {children}
      </main>
    </>
  );
}
