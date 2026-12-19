import Link from "next/link";
import { Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = { title: "Catering Services | FeastWeave" };

export default function PackagesPage() {
  return (
    <section className="public-container flex flex-1 flex-col justify-center py-12 text-center">
      <h1 className="editorial text-4xl sm:text-5xl">Catering Services</h1>
      <EmptyState
        icon={Utensils}
        title="Menus coming soon"
        description="We’re preparing our catalogue. Contact us to discuss your date, guest count, and menu preferences."
      >
        <Button asChild className="rounded-full">
          <Link href="/contact">Contact us</Link>
        </Button>
      </EmptyState>
    </section>
  );
}
