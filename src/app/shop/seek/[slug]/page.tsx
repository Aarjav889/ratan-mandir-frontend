import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { apiGetOrNull } from "@/lib/api";
import type { ProductCardData } from "@/components/ProductCard";
import ProductCard from "@/components/ProductCard";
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

      <div className="scrollbar-hide mb-8 flex gap-2 overflow-x-auto pb-1">
        {PURPOSE_TAXONOMY.map((p) => (
          <Link
            key={p.slug}
            href={`/shop/seek/${p.slug}`}
            className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 font-mulish text-xs font-semibold transition-colors ${
              p.slug === purpose.slug ? "border-maroon bg-maroon text-ivory" : "border-line bg-card text-ink hover:border-gold"
            }`}
          >
            {p.label}
          </Link>
        ))}
      </div>

      {products.length > 0 ? (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.productId} product={product} />
          ))}
        </div>
      ) : (
        <p className="font-mulish text-sm text-inkSoft">No products are listed under {purpose.label} yet. Check back soon.</p>
      )}
    </div>
  );
}
