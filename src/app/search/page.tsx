import type { Metadata } from "next";
import { apiGet, apiGetOrNull } from "@/lib/api";
import type { ProductCardData } from "@/components/ProductCard";
import ProductCard from "@/components/ProductCard";
import SearchBar from "@/components/header/SearchBar";

export const revalidate = 0;

export const metadata: Metadata = {
  title: "Search — Ratan Mandir",
  robots: { index: false, follow: true },
};

// A basic case-insensitive text match on name/description. Full predictive
// search with facets (price/category/purpose/material/rating) is a later
// phase — this exists so the header search bar has a real destination.
export default async function SearchPage({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  const query = searchParams.q?.trim() ?? "";

  const { products } = query
    ? await apiGet<{ products: ProductCardData[] }>(`/catalog/search?q=${encodeURIComponent(query)}`)
    : { products: [] as ProductCardData[] };

  return (
    <div className="container-page py-12">
      <h1 className="font-marcellus text-3xl text-maroonDeep">
        {query ? `Search results for "${query}"` : "Search"}
      </h1>

      {/* The header's own search bar is desktop-only (md:flex) and the mobile
          bottom-nav search icon links straight here — without an input on
          this page itself, a mobile visitor landing here has no way to
          actually type a query. Reuses the same live-suggestions SearchBar
          as the header, for consistent behavior everywhere. */}
      <div className="mt-5 max-w-lg">
        <SearchBar />
      </div>

      <p className="mt-4 font-mulish text-sm text-inkSoft">
        {query
          ? `${products.length} result${products.length === 1 ? "" : "s"} found`
          : "Enter a search term to find products."}
      </p>

      {query && products.length === 0 && (
        <p className="mt-10 font-mulish text-sm text-inkSoft">
          No products matched your search. Try a different term, or browse{" "}
          <a href="/shop/rudraksha" className="font-bold text-maroon underline underline-offset-4">
            Rudraksha
          </a>{" "}
          and{" "}
          <a href="/shop/gemstones" className="font-bold text-maroon underline underline-offset-4">
            Navratna Gemstones
          </a>
          .
        </p>
      )}

      {products.length > 0 && (
        <div className="mt-10 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.productId} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
