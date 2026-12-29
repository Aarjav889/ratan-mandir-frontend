"use client";

import { useSearchParams } from "next/navigation";
import ProductCard, { type ProductCardData } from "@/components/ProductCard";

const price = (p: ProductCardData) => p.defaultVariant?.price ?? Number(p.basePrice);

/** Product grid that applies the ?sort= choice from ListingToolbar. The server sends newest first. */
export default function ProductGrid({ products, className = "grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4" }: { products: ProductCardData[]; className?: string }) {
  const sort = useSearchParams().get("sort");
  const list = sort === "price-asc" ? [...products].sort((a, b) => price(a) - price(b)) : sort === "price-desc" ? [...products].sort((a, b) => price(b) - price(a)) : products;
  return (
    <div className={className}>
      {list.map((product) => (
        <ProductCard key={product.productId ?? product.slug} product={product} />
      ))}
    </div>
  );
}
