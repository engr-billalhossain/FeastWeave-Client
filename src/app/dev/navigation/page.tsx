import { notFound } from "next/navigation";

export const metadata = {
  title: "Navigation preview | FeastWeave",
  robots: { index: false, follow: false },
};

export default async function NavigationPreviewPage() {
  if (process.env.NODE_ENV === "development") {
    const { NavigationPreview } = await import("./preview");
    return <NavigationPreview />;
  }
  notFound();
}
