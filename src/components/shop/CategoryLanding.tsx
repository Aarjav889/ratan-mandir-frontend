import CategoryBanner from "@/components/CategoryBanner";
import VarietyChipRail from "@/components/shop/VarietyChipRail";
import SeekFilter from "@/components/shop/SeekFilter";
import ListingToolbar from "@/components/shop/ListingToolbar";
import ProductGrid from "@/components/shop/ProductGrid";
import EmptyListing from "@/components/shop/EmptyListing";
import type { CategoryLandingData } from "@/types/api";

/** What a built-in category link opens: ALL its products, with sub-categories as narrowing chips. */
export default function CategoryLanding({ data }: { data: CategoryLandingData }) {
  const { category, siblings, products } = data;
  return (
    <>
      <CategoryBanner slug={category.slug} />
      <div className="container-page pt-4 pb-12">
        <h1 className="mb-4 font-marcellus text-3xl text-maroonDeep">{category.label}</h1>
        <VarietyChipRail showAll varieties={siblings} activeSlug="" basePath={`/shop/${category.slug}`} />
        <SeekFilter />
        {products.length > 0 ? (
          <>
            <ListingToolbar />
            <ProductGrid products={products} className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4" />
          </>
        ) : (
          <EmptyListing label={category.label} />
        )}
      </div>
    </>
  );
}
