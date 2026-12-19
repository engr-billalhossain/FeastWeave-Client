import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PackageView } from "@/components/catalogue/package-view";

export const metadata = { title: "Catering menu | FeastWeave" };

export default async function PackagePage({ params }: PageProps<"/packages/[id]">) {
  const { id } = await params;
  return (
    <div className="public-container flex-1 py-10 sm:py-16">
      <Link
        href="/packages"
        className="mb-7 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> All packages
      </Link>
      <PackageView packageId={id} />
    </div>
  );
}
