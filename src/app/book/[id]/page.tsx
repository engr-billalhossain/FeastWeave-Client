import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { DashboardProblem } from "@/components/auth/dashboard-guard";
import { BookingFlow } from "@/components/booking/booking-flow";
import { authPath } from "@/lib/auth";
import { isValidPackageId } from "@/lib/catalogue";
import { serverViewer } from "@/lib/server-viewer";

export const metadata = { title: "Request service | FeastWeave" };

export default async function BookPage({ params }: PageProps<"/book/[id]">) {
  const { id } = await params;
  if (!isValidPackageId(id)) notFound();
  const viewer = await serverViewer();
  if (viewer.status === "guest") redirect(authPath("/login", "/book/" + id));
  if (viewer.status !== "authenticated")
    return (
      <div className="public-container flex-1 py-16">
        <DashboardProblem disabled={viewer.status === "disabled"} />
      </div>
    );
  if (viewer.role !== "Customer") redirect("/unauthorized");

  return (
    <div className="public-container flex-1 py-10 pb-24 sm:py-14 lg:pb-16">
      <Link
        href={"/packages/" + id}
        className="mb-8 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Back to package details
      </Link>
      <BookingFlow packageId={id} />
    </div>
  );
}
