import type { Metadata } from "next";
import { apiGet, apiGetOrNull } from "@/lib/api";
import type { ProductCardData } from "@/components/ProductCard";
import ProductCard from "@/components/ProductCard";
import CategoryBanner from "@/components/CategoryBanner";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  title: "Navratna Gemstones — Authentic & Lab-Certified | Ratan Mandir",
  description:
    "Shop authentic, lab-certified Navratna gemstones — the nine sacred stones of Vedic astrology, each aligned with a ruling planet.",
  alternates: { canonical: `${SITE_URL}/shop/gemstones` },
};

export default async function GemstonesPage() {
  const { products } = await apiGet<{ products: ProductCardData[] }>("/catalog/gemstones");

  return (
    <>
      <CategoryBanner slug={"gemstones"} />
      <div className="container-page py-12">
      <div className="mb-10">
        <h1 className="font-marcellus text-3xl text-maroonDeep">Navratna Gemstones</h1>
        <p className="mt-2 max-w-2xl font-mulish text-sm text-inkSoft">
          The nine sacred gemstones of Vedic astrology, each aligned with a ruling planet and a
          distinct life significance.
        </p>
      </div>

      {products.length > 0 ? (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.productId} product={product} />
          ))}
        </div>
      ) : (
        <p className="font-mulish text-sm text-inkSoft">No gemstones are listed yet. Check back soon.</p>
      )}
      </div>
    </>
  );
}
