import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { apiGetOrNull } from "@/lib/api";
import type { VarietyPageData } from "@/types/api";
import VarietyChipRail from "@/components/shop/VarietyChipRail";
import ProductGrid from "@/components/shop/ProductGrid";
import ListingToolbar from "@/components/shop/ListingToolbar";
import EmptyListing from "@/components/shop/EmptyListing";
import SeekFilter from "@/components/shop/SeekFilter";
import CategoryBanner from "@/components/CategoryBanner";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

interface VarietyPageProps {
  params: { variety: string };
  searchParams?: { seek?: string };
}

export async function generateMetadata({ params }: VarietyPageProps): Promise<Metadata> {
  const data = await apiGetOrNull<VarietyPageData>(`/catalog/rudraksha/varieties/${encodeURIComponent(params.variety)}`);
  const variety = data?.variety;
  if (!variety) return { title: "Rudraksha — Ratan Mandir" };

  const title = `${variety.label} — Authentic & Lab-Certified | Ratan Mandir`;
  const description = variety.description.slice(0, 155);

  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/shop/rudraksha/${variety.slug}` },
    openGraph: { title, description, url: `${SITE_URL}/shop/rudraksha/${variety.slug}` },
  };
}

export default async function RudrakshaVarietyPage({ params, searchParams }: VarietyPageProps) {
  const seek = searchParams?.seek ? `?seek=${encodeURIComponent(searchParams.seek)}` : "";
  const data = await apiGetOrNull<VarietyPageData>(`/catalog/rudraksha/varieties/${encodeURIComponent(params.variety)}${seek}`);
  if (!data) notFound();
  const { variety, siblings, products } = data;

  return (
    <>
      <CategoryBanner slug={"rudraksha"} />
      <div className="container-page py-12">
      <div className="mb-10">
        <h1 className="font-marcellus text-3xl text-maroonDeep">{variety.label}</h1>
        <p className="mt-2 max-w-2xl font-mulish text-sm text-inkSoft">{variety.description}</p>
      </div>

      <VarietyChipRail
        varieties={siblings}
        activeSlug={variety.slug}
        basePath="/shop/rudraksha"
      />

      <SeekFilter available={data.availableSeeks} layout="row" />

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
