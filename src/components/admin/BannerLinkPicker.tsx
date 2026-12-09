"use client";

import { useEffect, useMemo, useState } from "react";
import { CATEGORY_TAXONOMY } from "@/lib/categoryTaxonomy";

type Mode = "none" | "product" | "category" | "custom";

interface ProductOption {
  slug: string;
  name: string;
  isActive: boolean;
}

const selectClass =
  "w-full rounded-card border border-line bg-card px-3 py-2 font-mulish text-sm text-ink outline-none focus:border-gold";

/** Every category / sub-category page a banner can point at. */
function categoryOptions(): { label: string; href: string }[] {
  const seen = new Set<string>();
  const out: { label: string; href: string }[] = [{ label: "Gemstones (Navratna)", href: "/shop/gemstones" }];
  seen.add("/shop/gemstones");
  for (const cat of CATEGORY_TAXONOMY) {
    if (!seen.has(cat.href)) {
      out.push({ label: `${cat.label} (all)`, href: cat.href });
      seen.add(cat.href);
    }
    for (const sub of cat.subItems) {
      if (seen.has(sub.href)) continue;
      out.push({ label: `${cat.label} › ${sub.label}`, href: sub.href });
      seen.add(sub.href);
    }
  }
  return out;
}

/**
 * Chooses where a banner leads when clicked: a specific product, a category
 * page, or any custom link. The value is just the link (e.g. "/products/ruby-ring").
 */
export default function BannerLinkPicker({
  label = "When the banner is clicked, go to",
  value,
  onChange,
}: {
  label?: string;
  value: string;
  onChange: (href: string) => void;
}) {
  const categories = useMemo(categoryOptions, []);
  const [products, setProducts] = useState<ProductOption[] | null>(null);
  const [loadError, setLoadError] = useState(false);

  const initialMode = (): Mode => {
    if (!value) return "none";
    if (value.startsWith("/products/")) return "product";
    if (categories.some((c) => c.href === value)) return "category";
    return "custom";
  };
  const [mode, setMode] = useState<Mode>(initialMode);

  // Products are only needed when picking one.
  useEffect(() => {
    if (mode !== "product" || products) return;
    fetch("/api/admin/products")
      .then(async (res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((d: { products: ProductOption[] }) => setProducts(d.products))
      .catch(() => setLoadError(true));
  }, [mode, products]);

  const changeMode = (next: Mode) => {
    setMode(next);
    onChange(""); // a different kind of target: start empty
  };

  const selectedProductMissing =
    mode === "product" && value && products && !products.some((p) => `/products/${p.slug}` === value);

  return (
    <div className="flex flex-col gap-2 rounded-card border border-line bg-ivory p-3">
      <span className="font-mulish text-xs font-semibold text-ink">{label}</span>

      <select className={selectClass} value={mode} onChange={(e) => changeMode(e.target.value as Mode)}>
        <option value="none">Nowhere (banner is not clickable)</option>
        <option value="product">A specific product</option>
        <option value="category">A category page</option>
        <option value="custom">A custom link</option>
      </select>

      {mode === "product" && (
        <>
          {loadError && <p className="font-mulish text-xs text-maroon">Could not load products. Try again later.</p>}
          {!loadError && !products && <p className="font-mulish text-xs text-inkSoft">Loading products...</p>}
          {products && (
            <select className={selectClass} value={value} onChange={(e) => onChange(e.target.value)}>
              <option value="">Choose a product…</option>
              {[...products]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((p) => (
                  <option key={p.slug} value={`/products/${p.slug}`}>
                    {p.name}
                    {p.isActive ? "" : " (hidden product)"}
                  </option>
                ))}
              {selectedProductMissing && <option value={value}>{value} (not found)</option>}
            </select>
          )}
        </>
      )}

      {mode === "category" && (
        <select className={selectClass} value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">Choose a category page…</option>
          {categories.map((c) => (
            <option key={c.href} value={c.href}>
              {c.label}
            </option>
          ))}
        </select>
      )}

      {mode === "custom" && (
        <input
          className={selectClass}
          placeholder="/shop/gemstones  or  https://example.com/offer"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {value && <p className="font-mulish text-[11px] text-inkSoft">Link: {value}</p>}
    </div>
  );
}
