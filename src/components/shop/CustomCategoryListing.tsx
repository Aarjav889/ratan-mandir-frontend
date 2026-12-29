import ProductCard from "@/components/ProductCard";
import CategoryBanner from "@/components/CategoryBanner";
import VarietyChipRail from "@/components/shop/VarietyChipRail";
import SeekFilter from "@/components/shop/SeekFilter";
import type { CustomCategoryPageData } from "@/types/api";

/** Storefront listing for an admin-created category (and, with `activeSub`, one of its sub-categories). */
export default function CustomCategoryListing({ data }: { data: CustomCategoryPageData }) {
  const { category, subCategories, activeSub, products, availableSeeks } = data;
  const activeLabel = subCategories.find((s) => s.slug === activeSub)?.label;

  return (
    <>
      <CategoryBanner slug={category.slug} />
      <div className="container-page py-12">
        <div className="mb-10">
          <h1 className="font-marcellus text-3xl text-maroonDeep">{activeLabel ?? category.name}</h1>
          {(activeLabel ? false : !!category.description) && (
            <p className="mt-2 max-w-2xl font-mulish text-sm text-inkSoft">{category.description}</p>
          )}
        </div>

        {subCategories.length > 0 && (
          <VarietyChipRail varieties={subCategories} activeSlug={activeSub ?? ""} basePath={`/shop/${category.slug}`} />
        )}

        <SeekFilter available={availableSeeks} layout="row" />

        {products.length > 0 ? (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.productId} product={product} />
            ))}
          </div>
        ) : (
          <p className="font-mulish text-sm text-inkSoft">
            No products are listed under {activeLabel ?? category.name} yet. Check back soon.
          </p>
        )}
      </div>
    </>
  );
}
