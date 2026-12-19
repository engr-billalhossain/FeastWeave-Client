import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: "Design system | FeastWeave",
  description: "FeastWeave components, design foundations and motion.",
  robots: { index: false, follow: false },
};

export default async function DesignSystemPage() {
  // Keep the import inside the development branch so production can omit the examples and art.
  if (process.env.NODE_ENV === "development") {
    const { Showcase } = await import("./_components/showcase");
    return <Showcase />;
  }
  notFound();
}
