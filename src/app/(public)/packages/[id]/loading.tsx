import { PackageSkeleton } from "@/components/catalogue/package-skeleton";

export default function PackageDetailLoading() {
  return (
    <div className="public-container flex-1 py-10 sm:py-16">
      <PackageSkeleton />
    </div>
  );
}
