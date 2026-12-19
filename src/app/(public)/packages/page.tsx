import { Suspense } from "react";
import { Catalogue, CatalogueSkeleton } from "@/components/catalogue/catalogue";

export const metadata = {
  title: "Catering Packages | FeastWeave",
  description: "Compare catering packages by category, price per guest and minimum guest count.",
};

export default function PackagesPage() {
  return (
    <Suspense fallback={<CatalogueSkeleton />}>
      <Catalogue />
    </Suspense>
  );
}
