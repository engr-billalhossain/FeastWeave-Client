import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SessionNavbar } from "@/components/auth/session-navbar";
import { DashboardWelcome } from "@/components/auth/dashboard-welcome";
import { Button } from "@/components/ui/button";
import { authPath } from "@/lib/auth";
import { dashboardPaths } from "@/lib/navigation-session";
import { serverViewer } from "@/lib/server-viewer";

export const metadata = {
  title: "Dashboard | FeastWeave",
  robots: { index: false, follow: false },
};

export default async function DashboardEntry({ params }: { params: Promise<{ role: string }> }) {
  const { role } = await params;
  const destination = Object.values(dashboardPaths).find((path) => path === `/dashboard/${role}`);
  if (!destination) notFound();
  const viewer = await serverViewer();
  if (viewer.status === "guest") redirect(authPath("/login", destination));
  if (viewer.status === "authenticated" && dashboardPaths[viewer.role] !== destination)
    redirect(dashboardPaths[viewer.role]);
  return (
    <>
      <SessionNavbar />
      <main className="public-container grid min-h-[60vh] place-items-center py-12">
        {viewer.status === "authenticated" ? (
          <DashboardWelcome role={viewer.role} />
        ) : (
          <section className="space-y-5 text-center">
            <h1 className="editorial text-4xl">We couldn’t check your session</h1>
            <p role="alert">Please check your connection and try again.</p>
            <Button asChild>
              <Link href={destination}>Try again</Link>
            </Button>
          </section>
        )}
      </main>
    </>
  );
}
