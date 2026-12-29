import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { apiGetOrNull } from "@/lib/api";
import type { CustomCategoryPageData, VarietyPageData } from "@/types/api";
import CustomCategoryListing from "@/components/shop/CustomCategoryListing";
import { getCategoryBySlug } from "@/lib/categoryTaxonomy";
import VarietyChipRail from "@/components/shop/VarietyChipRail";
import ProductGrid from "@/components/shop/ProductGrid";
import ListingToolbar from "@/components/shop/ListingToolbar";
import EmptyListing from "@/components/shop/EmptyListing";
import SeekFilter from "@/components/shop/SeekFilter";
import CategoryBanner from "@/components/CategoryBanner";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

const customPath = (category: string, sub: string, seek?: string) =>
  `/catalog/custom/${encodeURIComponent(category)}?sub=${encodeURIComponent(sub)}${seek ? `&seek=${encodeURIComponent(seek)}` : ""}`;

interface CategoryVarietyPageProps {
  params: { category: string; variety: string };
  searchParams?: { seek?: string };
}

export async function generateMetadata({ params }: CategoryVarietyPageProps): Promise<Metadata> {
  // Rudraksha keeps its own dedicated route at /shop/rudraksha/[variety].
  if (params.category === "rudraksha") return {};

  const data = await apiGetOrNull<VarietyPageData>(
    `/catalog/categories/${encodeURIComponent(params.category)}/varieties/${encodeURIComponent(params.variety)}`
  );
  const variety = data?.variety;
  if (!variety) {
    const custom = await apiGetOrNull<CustomCategoryPageData>(customPath(params.category, params.variety));
    const label = custom?.subCategories.find((s) => s.slug === custom.activeSub)?.label;
    if (!custom || !label) return { title: "Ratan Mandir" };
    const title = `${label} — ${custom.category.name} | Ratan Mandir`;
    const description = (custom.category.description || `Shop ${label} at Ratan Mandir.`).slice(0, 155);
    const url = `${SITE_URL}/shop/${custom.category.slug}/${custom.activeSub}`;
    return { title, description, alternates: { canonical: url }, openGraph: { title, description, url } };
  }

  const title = `${variety.label} — Authentic & Lab-Certified | Ratan Mandir`;
  const description = variety.description.slice(0, 155);

  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/shop/${params.category}/${variety.slug}` },
    openGraph: { title, description, url: `${SITE_URL}/shop/${params.category}/${variety.slug}` },
  };
}

export default async function CategoryVarietyPage({ params, searchParams }: CategoryVarietyPageProps) {
  if (params.category === "rudraksha") notFound();

  const category = getCategoryBySlug(params.category);
  const data = await apiGetOrNull<VarietyPageData>(
    `/catalog/categories/${encodeURIComponent(params.category)}/varieties/${encodeURIComponent(params.variety)}${searchParams?.seek ? `?seek=${encodeURIComponent(searchParams.seek)}` : ""}`
  );
  if (!data) {
    // Not a built-in variety: try an admin-created category's sub-category.
    const custom = await apiGetOrNull<CustomCategoryPageData>(customPath(params.category, params.variety, searchParams?.seek));
    if (!custom || !custom.activeSub) notFound();
    return <CustomCategoryListing data={custom} />;
  }
  const { variety, siblings: siblingVarieties, products } = data;

  return (
    <>
      <CategoryBanner slug={params.category} />
      <div className="container-page py-12">
      <div className="mb-10">
        <h1 className="font-marcellus text-3xl text-maroonDeep">{variety.label}</h1>
        <p className="mt-2 max-w-2xl font-mulish text-sm text-inkSoft">{variety.description}</p>
      </div>

      <VarietyChipRail
        varieties={siblingVarieties}
        activeSlug={variety.slug}
        basePath={`/shop/${params.category}`}
      />

      <SeekFilter available={data.availableSeeks} layout={params.category === "energy-stones" ? "chips" : "row"} />

      {products.length > 0 ? (
            <>
              <ListingToolbar />
              <ProductGrid products={products} className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4" />
            </>
          ) : (
            <EmptyListing label={variety.label} />
          )}
      </div>
    </>
  );
}
