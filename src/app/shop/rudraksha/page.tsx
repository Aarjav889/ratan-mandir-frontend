import type { Metadata } from "next";
import { apiGet, apiGetOrNull } from "@/lib/api";
import type { ProductCardData } from "@/components/ProductCard";
import MukhiFilterPanel, { MukhiFilterGroups } from "@/components/shop/MukhiFilterPanel";
import ProductGrid from "@/components/shop/ProductGrid";
import ListingToolbar from "@/components/shop/ListingToolbar";
import EmptyListing from "@/components/shop/EmptyListing";
import SeekFilter from "@/components/shop/SeekFilter";
import CategoryBanner from "@/components/CategoryBanner";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  title: "Rudraksha — Authentic & Lab-Certified | Ratan Mandir",
  description: "Shop our full range of authentic, lab-certified Rudraksha beads, malas and bracelets across every mukhi.",
  alternates: { canonical: `${SITE_URL}/shop/rudraksha` },
};

// The unfiltered Rudraksha hub — every Rudraksha product, not scoped to a
// single mukhi. Previously the "Rudraksha" nav/footer/hero links all went
// straight to /shop/5, forcing a specific-mukhi view by default; this page
// is the real "all Rudraksha" landing, with the mukhi picker available in
// the filter for narrowing down, not applied automatically.
export default async function AllRudrakshaPage({ searchParams }: { searchParams: { seek?: string } }) {
  const { products, stockedMukhis, availableSeeks } = await apiGet<{ products: ProductCardData[]; stockedMukhis: number[]; availableSeeks: string[] }>(
    `/catalog/rudraksha${searchParams.seek ? `?seek=${encodeURIComponent(searchParams.seek)}` : ""}`
  );

  return (
    <>
      <CategoryBanner slug={"rudraksha"} />
      <div className="container-page py-12">
      <div className="mb-10">
        <h1 className="font-marcellus text-3xl text-maroonDeep">Rudraksha</h1>
        <p className="mt-2 max-w-2xl font-mulish text-sm text-inkSoft">
          Lab-certified beads, malas and bracelets across every mukhi. Pick a mukhi from the
          filter to narrow down, or browse everything below.
        </p>
      </div>

      <div className="grid gap-10 md:grid-cols-[220px_1fr]">
        <div>
          <MukhiFilterPanel mukhiNumber={null} stockedMukhis={stockedMukhis} />
          <div className="mt-6">
            <SeekFilter available={availableSeeks} />
          </div>
        </div>

        <div>
          {products.length > 0 ? (
            <>
              <ListingToolbar filter={<MukhiFilterGroups mukhiNumber={null} stockedMukhis={stockedMukhis} />} />
              <ProductGrid products={products} className="grid grid-cols-2 gap-5 sm:grid-cols-3" />
            </>
          ) : (
            <EmptyListing label={"Rudraksha"} />
          )}
        </div>
      </div>
      </div>
    </>
  );
}
