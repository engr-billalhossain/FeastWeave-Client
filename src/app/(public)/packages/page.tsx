import { Catalogue } from "@/components/catalogue/catalogue";

export const metadata = { title: "Catering Services | FeastWeave" };

export default async function PackagesPage({ searchParams }: PageProps<"/packages">) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 160) : "";
  const categoryId = typeof params.categoryId === "string" ? params.categoryId : "";
  const page = typeof params.page === "string" ? Number(params.page) : 1;

  return (
    <section aria-labelledby="catalogue-title" className="public-container flex-1 py-14 sm:py-20">
      <h1 id="catalogue-title" className="editorial text-4xl sm:text-5xl">
        Catering Services
      </h1>
      <Catalogue
        q={q}
        categoryId={categoryId}
        page={Number.isInteger(page) && page > 0 && page <= 1_000_000 ? page : 1}
      />
    </section>
  );
}
