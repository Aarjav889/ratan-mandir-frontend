import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { apiGetOrNull } from "@/lib/api";
import type { ProductCardData } from "@/components/ProductCard";
import ProductGrid from "@/components/shop/ProductGrid";
import ListingToolbar from "@/components/shop/ListingToolbar";
import EmptyListing from "@/components/shop/EmptyListing";
import { PURPOSE_TAXONOMY } from "@/lib/purposeTaxonomy";

export const revalidate = 0;

interface SeekPageProps {
  params: { slug: string };
}

export function generateMetadata({ params }: SeekPageProps): Metadata {
  const purpose = PURPOSE_TAXONOMY.find((p) => p.slug === params.slug);
  return { title: purpose ? `${purpose.label} — Shop by Intention | Ratan Mandir` : "Ratan Mandir" };
}

export default async function SeekPage({ params }: SeekPageProps) {
  const purpose = PURPOSE_TAXONOMY.find((p) => p.slug === params.slug);
  if (!purpose) notFound();
  const data = await apiGetOrNull<{ products: ProductCardData[] }>(`/catalog/seek/${encodeURIComponent(params.slug)}`);
  const products = data?.products ?? [];

  return (
    <div className="container-page py-12">
      <div className="mb-8">
        <h1 className="font-marcellus text-3xl text-maroonDeep">{purpose.label}</h1>
        <p className="mt-2 max-w-2xl font-mulish text-sm text-inkSoft">{purpose.shortCopy}</p>
      </div>

      <div className="scrollbar-hide -mx-5 mb-6 flex snap-x gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:justify-center md:overflow-visible md:px-0">
        {PURPOSE_TAXONOMY.map((p) => (
          <Link
            key={p.slug}
            href={`/shop/seek/${p.slug}`}
            className={`flex min-h-[44px] shrink-0 snap-start items-center whitespace-nowrap rounded-full border px-4 font-mulish text-sm font-semibold transition-colors ${
              p.slug === purpose.slug ? "border-maroon bg-maroon text-ivory" : "border-line bg-card text-ink hover:border-gold"
            }`}
          >
            {p.label}
          </Link>
        ))}
      </div>

      {products.length > 0 ? (
        <>
          <ListingToolbar />
          <ProductGrid products={products} />
        </>
      ) : (
        <EmptyListing label={purpose.label} />
      )}
    </div>
  );
}
