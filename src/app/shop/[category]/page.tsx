import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { apiGetOrNull } from "@/lib/api";
import type { CategoryLandingData, CustomCategoryPageData, MukhiInfoDto } from "@/types/api";
import CustomCategoryListing from "@/components/shop/CustomCategoryListing";
import CategoryLanding from "@/components/shop/CategoryLanding";
import type { ProductCardData } from "@/components/ProductCard";
import ProductGrid from "@/components/shop/ProductGrid";
import ListingToolbar from "@/components/shop/ListingToolbar";
import EmptyListing from "@/components/shop/EmptyListing";
import SeekFilter from "@/components/shop/SeekFilter";
import MukhiFilterPanel, { MukhiFilterGroups } from "@/components/shop/MukhiFilterPanel";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const MAX_MUKHI = 18;

// This route handles /shop/<mukhi number>, e.g. /shop/5 — a single specific
// mukhi. The unfiltered "all Rudraksha" view lives at the static sibling
// route /shop/rudraksha/page.tsx, which Next.js matches in preference to
// this dynamic segment. Named `[category]` (not `[mukhi]`) purely because
// Next.js requires sibling dynamic segments at the same path depth to share
// one param name — /shop/[category]/[variety] lives right below it. The
// URL and behavior here are otherwise unchanged; only the internal param
// name differs.
interface ShopMukhiPageProps {
  params: { category: string };
  searchParams?: { seek?: string };
}

export async function generateMetadata({ params }: ShopMukhiPageProps): Promise<Metadata> {
  const mukhiNumber = parseInt(params.category, 10);
  if (Number.isNaN(mukhiNumber) || mukhiNumber < 1 || mukhiNumber > MAX_MUKHI) {
    // Not a mukhi number: a built-in category's landing page, or maybe an admin-created category.
    const landing = await apiGetOrNull<CategoryLandingData>(`/catalog/categories/${encodeURIComponent(params.category)}`);
    if (landing) {
      const title = `${landing.category.label} | Ratan Mandir`;
      const description = `Shop all ${landing.category.label} at Ratan Mandir, each piece with its own individual certificate.`;
      return { title, description, alternates: { canonical: `${SITE_URL}/shop/${landing.category.slug}` }, openGraph: { title, description, url: `${SITE_URL}/shop/${landing.category.slug}` } };
    }
    const custom = await apiGetOrNull<CustomCategoryPageData>(`/catalog/custom/${encodeURIComponent(params.category)}`);
    if (!custom) return { title: "Rudraksha — Ratan Mandir" };
    const { category } = custom;
    const title = `${category.name} | Ratan Mandir`;
    const description = (category.description || `Shop ${category.name} at Ratan Mandir.`).slice(0, 155);
    return {
      title,
      description,
      alternates: { canonical: `${SITE_URL}/shop/${category.slug}` },
      openGraph: { title, description, url: `${SITE_URL}/shop/${category.slug}` },
    };
  }

  const data = await apiGetOrNull<MukhiPageData>(`/catalog/mukhi/${mukhiNumber}`);
  const mukhiInfo = data?.mukhiInfo ?? null;
  const title = `${mukhiNumber} Mukhi Rudraksha — Authentic & Lab-Certified | Ratan Mandir`;
  const description = mukhiInfo
    ? `Shop authentic, lab-certified ${mukhiNumber} Mukhi Rudraksha, associated with ${mukhiInfo.deity}. ${mukhiInfo.significance}`.slice(
        0,
        155
      )
    : `Shop authentic, lab-certified ${mukhiNumber} Mukhi Rudraksha beads, malas and bracelets.`;

  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/shop/${mukhiNumber}` },
    openGraph: { title, description, url: `${SITE_URL}/shop/${mukhiNumber}` },
  };
}

interface MukhiPageData {
  mukhiInfo: MukhiInfoDto | null;
  products: ProductCardData[];
  stockedMukhis: number[];
  availableSeeks: string[];
}

export default async function ShopMukhiPage({ params, searchParams }: ShopMukhiPageProps) {
  const mukhiNumber = parseInt(params.category, 10);

  if (Number.isNaN(mukhiNumber) || mukhiNumber < 1 || mukhiNumber > MAX_MUKHI) {
    // Not a mukhi number: a built-in category's "all products" page, else an admin-created category, else 404.
    const seekQs = searchParams?.seek ? `?seek=${encodeURIComponent(searchParams.seek)}` : "";
    const landing = await apiGetOrNull<CategoryLandingData>(`/catalog/categories/${encodeURIComponent(params.category)}${seekQs}`);
    if (landing) return <CategoryLanding data={landing} />;
    const custom = await apiGetOrNull<CustomCategoryPageData>(
      `/catalog/custom/${encodeURIComponent(params.category)}${searchParams?.seek ? `?seek=${encodeURIComponent(searchParams.seek)}` : ""}`
    );
    if (!custom) notFound();
    return <CustomCategoryListing data={custom} />;
  }

  const data = await apiGetOrNull<MukhiPageData>(`/catalog/mukhi/${mukhiNumber}${searchParams?.seek ? `?seek=${encodeURIComponent(searchParams.seek)}` : ""}`);
  if (!data) notFound();
  const { mukhiInfo, products, stockedMukhis } = data;

  return (
    <div className="container-page pt-4 pb-12">
      <div className="mb-5">
        <h1 className="font-marcellus text-3xl text-maroonDeep">
          {mukhiNumber} Mukhi Rudraksha
        </h1>
        {mukhiInfo && (
          <p className="mt-2 font-mulish text-sm text-inkSoft">
            Associated with <span className="font-semibold text-ink">{mukhiInfo.deity}</span> —{" "}
            {mukhiInfo.significance}.
          </p>
        )}
      </div>

      <SeekFilter />

      <div className="grid gap-10 md:grid-cols-[220px_1fr]">
        <div>
          <MukhiFilterPanel mukhiNumber={mukhiNumber} stockedMukhis={stockedMukhis} />
        </div>

        {/* Product grid */}
        <div>
          {products.length > 0 ? (
            <>
              <ListingToolbar filter={<MukhiFilterGroups mukhiNumber={mukhiNumber} stockedMukhis={stockedMukhis} />} />
              <ProductGrid products={products} className="grid grid-cols-2 gap-5 sm:grid-cols-3" />
            </>
          ) : (
            <EmptyListing label={`${mukhiNumber} Mukhi Rudraksha`} />
          )}
        </div>
      </div>
    </div>
  );
}
