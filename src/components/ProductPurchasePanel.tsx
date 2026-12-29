"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { formatInr } from "@/lib/format";
import DeliveryEstimate from "@/components/DeliveryEstimate";
import ProductHighlights from "@/components/ProductHighlights";
import { SIDDH_FEE } from "@/lib/contact";

export interface PurchaseVariant {
  id: string;
  label: string;
  price: number;
  stock: number;
}

interface ProductPurchasePanelProps {
  productId: string;
  productSlug: string;
  productName: string;
  basePrice: number;
  mrp: number | null;
  image: string;
  variants: PurchaseVariant[];
}

export default function ProductPurchasePanel({
  productId,
  productSlug,
  productName,
  basePrice,
  mrp,
  image,
  variants,
}: ProductPurchasePanelProps) {
  const router = useRouter();
  const { addItem } = useCart();

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    variants.length > 0 ? variants[0].id : null
  );
  const [qty, setQty] = useState(1);
  // "Get Siddh product" (Pran Pratishtha) — off by default; the customer opts in (+SIDDH_FEE).
  const [siddh, setSiddh] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const ctaRef = useRef<HTMLDivElement>(null);

  // Mobile only: once the main Add to Cart / Buy Now row scrolls out of
  // view, show a compact sticky bar so buying never requires scrolling
  // back up (e.g. after reading description/reviews further down the page).
  useEffect(() => {
    const el = ctaRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setShowStickyBar(!entry.isIntersecting), {
      threshold: 0,
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const selectedVariant = useMemo(
    () => variants.find((v) => v.id === selectedVariantId) ?? null,
    [variants, selectedVariantId]
  );

  const activePrice = (selectedVariant?.price ?? basePrice) + (siddh ? SIDDH_FEE : 0);
  const outOfStock = selectedVariant !== null && selectedVariant.stock === 0;
  const maxQty = selectedVariant ? Math.max(selectedVariant.stock, 1) : 99;

  // Keep the chosen quantity within what's in stock when the option changes.
  useEffect(() => {
    setQty((q) => Math.min(q, maxQty));
  }, [maxQty]);

  const handleAddToCart = () => {
    addItem(
      {
        productId,
        variantId: selectedVariant?.id ?? null,
        name: productName,
        variantLabel: selectedVariant?.label ?? null,
        price: activePrice,
        siddh,
        mrp,
        image,
        slug: productSlug,
      },
      qty
    );
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 2000);
  };

  const handleBuyNow = () => {
    handleAddToCart();
    router.push("/cart");
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-baseline gap-3">
        <span className="font-mulish text-3xl font-extrabold text-maroon">
          {formatInr(activePrice)}
        </span>
        {mrp && mrp > activePrice && (
          <span className="font-mulish text-lg text-inkSoft line-through">{formatInr(mrp)}</span>
        )}
      </div>

      <ProductHighlights />

      {variants.length > 0 && (
        <div>
          <p className="mb-2 font-mulish text-xs font-bold uppercase tracking-wide text-inkSoft">
            Choose an option
          </p>
          <div className="flex flex-wrap gap-2">
            {variants.map((variant) => (
              <button
                key={variant.id}
                type="button"
                onClick={() => setSelectedVariantId(variant.id)}
                className={`rounded-card border px-4 py-2 font-mulish text-sm font-semibold transition-colors ${
                  selectedVariantId === variant.id
                    ? "border-maroon bg-maroon text-ivory"
                    : "border-line bg-card text-ink hover:border-gold"
                }`}
              >
                {variant.label}
              </button>
            ))}
          </div>
          {selectedVariant && selectedVariant.stock <= 5 && selectedVariant.stock > 0 && (
            <p className="mt-2 font-mulish text-xs text-saffronDeep">
              Only {selectedVariant.stock} left in stock
            </p>
          )}
          {selectedVariant && selectedVariant.stock === 0 && (
            <p className="mt-2 font-mulish text-xs text-maroon">Currently out of stock</p>
          )}
        </div>
      )}

      <div>
        <p className="mb-2 font-mulish text-xs font-bold uppercase tracking-wide text-inkSoft">
          Quantity
        </p>
        <div className="flex w-fit items-center rounded-card border border-line">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className="px-4 py-2 font-mulish text-lg text-ink hover:text-maroon"
            aria-label="Decrease quantity"
          >
            −
          </button>
          <span className="min-w-10 text-center font-mulish text-sm font-semibold text-ink">
            {qty}
          </span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
            disabled={qty >= maxQty}
            className="px-4 py-2 font-mulish text-lg text-ink hover:text-maroon disabled:opacity-40"
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>
      </div>

      <label className="flex cursor-pointer items-start gap-3 rounded-card border border-gold/50 bg-ivoryDeep p-3">
        <input
          type="checkbox"
          checked={siddh}
          onChange={(e) => setSiddh(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-maroon"
        />
        <span className="font-mulish text-sm text-ink">
          <span className="font-bold">Get Siddh product</span> — Pran Pratishtha (energisation) &nbsp;
          <span className="font-bold text-maroon">+{formatInr(SIDDH_FEE)}</span>
          <span className="block text-xs text-inkSoft">Charged per piece. Untick if you don&apos;t want it.</span>
        </span>
      </label>

      <DeliveryEstimate />

      <div ref={ctaRef} className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={outOfStock}
          className="flex-1 disabled:cursor-not-allowed disabled:opacity-50 rounded-card border border-maroon px-6 py-3 font-mulish text-sm font-bold text-maroon transition-colors hover:bg-maroon hover:text-ivory"
        >
          {justAdded ? "Added to Cart" : "Add to Cart"}
        </button>
        <button
          type="button"
          onClick={handleBuyNow}
          disabled={outOfStock}
          className="flex-1 disabled:cursor-not-allowed disabled:opacity-50 rounded-card bg-maroon px-6 py-3 font-mulish text-sm font-bold text-ivory shadow-soft transition-colors hover:bg-maroonDeep"
        >
          Buy Now
        </button>
      </div>

      {showStickyBar && (
        <div className="fixed inset-x-0 bottom-14 z-30 flex items-center gap-3 border-t border-line bg-card px-4 py-3 shadow-soft md:hidden">
          <div className="flex-1 overflow-hidden">
            <p className="truncate font-mulish text-xs font-semibold text-ink">{productName}</p>
            <p className="font-mulish text-sm font-extrabold text-maroon">{formatInr(activePrice)}</p>
          </div>
          <button
            type="button"
            onClick={handleAddToCart}
          disabled={outOfStock}
            className="shrink-0 disabled:opacity-50 rounded-card border border-maroon px-4 py-2.5 font-mulish text-xs font-bold text-maroon"
          >
            {justAdded ? "Added ✓" : "Add to Cart"}
          </button>
          <button
            type="button"
            onClick={handleBuyNow}
          disabled={outOfStock}
            className="shrink-0 disabled:opacity-50 rounded-card bg-maroon px-4 py-2.5 font-mulish text-xs font-bold text-ivory shadow-soft"
          >
            Buy Now
          </button>
        </div>
      )}
    </div>
  );
}
