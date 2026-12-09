import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { apiGetOrNull } from "@/lib/api";
import type { VarietyPageData } from "@/types/api";
import ProductCard from "@/components/ProductCard";
import { getCategoryBySlug } from "@/lib/categoryTaxonomy";
import VarietyChipRail from "@/components/shop/VarietyChipRail";
import CategoryBanner from "@/components/CategoryBanner";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

interface CategoryVarietyPageProps {
  params: { category: string; variety: string };
}

export async function generateMetadata({ params }: CategoryVarietyPageProps): Promise<Metadata> {
  // Rudraksha keeps its own dedicated route at /shop/rudraksha/[variety].
  if (params.category === "rudraksha") return {};

  const data = await apiGetOrNull<VarietyPageData>(
    `/catalog/categories/${encodeURIComponent(params.category)}/varieties/${encodeURIComponent(params.variety)}`
  );
  const variety = data?.variety;
  if (!variety) return { title: "Ratan Mandir" };

  const title = `${variety.label} — Authentic & Lab-Certified | Ratan Mandir`;
  const description = variety.description.slice(0, 155);

  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/shop/${params.category}/${variety.slug}` },
    openGraph: { title, description, url: `${SITE_URL}/shop/${params.category}/${variety.slug}` },
  };
}

export default async function CategoryVarietyPage({ params }: CategoryVarietyPageProps) {
  if (params.category === "rudraksha") notFound();

  const category = getCategoryBySlug(params.category);
  const data = await apiGetOrNull<VarietyPageData>(
    `/catalog/categories/${encodeURIComponent(params.category)}/varieties/${encodeURIComponent(params.variety)}`
  );
  if (!data) notFound();
  const { variety, siblings: siblingVarieties, products } = data;

  return (
    <>
      <CategoryBanner slug={params.category} />
      <div className="container-page py-12">
      <nav className="mb-6 font-mulish text-xs text-inkSoft" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-maroon">
          Home
        </Link>
        <span className="mx-2">/</span>
        <Link href={category?.href ?? "/"} className="hover:text-maroon">
          {category?.label ?? params.category}
        </Link>
        <span className="mx-2">/</span>
        <span className="text-ink">{variety.label}</span>
      </nav>

      <div className="mb-10">
        <h1 className="font-marcellus text-3xl text-maroonDeep">{variety.label}</h1>
        <p className="mt-2 max-w-2xl font-mulish text-sm text-inkSoft">{variety.description}</p>
      </div>

      <VarietyChipRail
        varieties={siblingVarieties}
        activeSlug={variety.slug}
        basePath={`/shop/${params.category}`}
      />

      {products.length > 0 ? (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.productId} product={product} />
          ))}
        </div>
      ) : (
        <p className="font-mulish text-sm text-inkSoft">
          No products are listed under {variety.label} yet. Check back soon.
        </p>
      )}
      </div>
    </>
  );
}
