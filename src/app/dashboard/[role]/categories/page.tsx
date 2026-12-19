import { notFound } from "next/navigation";
import { CategoryManager } from "@/components/catalogue/category-manager";

export default async function CategoriesPage({ params }: { params: Promise<{ role: string }> }) {
  if ((await params).role !== "admin") notFound();
  return <CategoryManager />;
}
