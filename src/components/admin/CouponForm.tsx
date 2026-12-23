"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { btnGhost, btnPrimary, cardCls, inputCls as inputCls44 } from "@/components/admin/ui";

export type CouponType = "PERCENT" | "FLAT" | "BUY_X_GET_Y" | "FREE_GIFT";

export interface CouponInitial {
  code: string;
  description: string | null;
  type: CouponType;
  discountPercent: number;
  discountFlat: string | null;
  productIds: string[];
  categories: string[];
  buyQty: number | null;
  getQty: number | null;
  minItems: number | null;
  giftVariantId: string | null;
  minOrderValue: string | null;
  isActive: boolean;
  expiresAt: string | null;
}

interface AdminProduct {
  id: string;
  name: string;
  categoryType: string;
  isActive: boolean;
  variants: { id: string; label: string; stock: number }[];
}

const CATEGORY_OPTIONS = [
  { value: "RUDRAKSHA", label: "Rudraksha" },
  { value: "ENERGY_STONE", label: "Energy Stones" },
  { value: "SPIRITUAL_JEWELLERY", label: "Spiritual Jewellery" },
  { value: "KARUNGALI", label: "Karungali" },
  { value: "VASTU", label: "Vastu" },
  { value: "ZODIAC", label: "Zodiac" },
  { value: "GIFT_HAMPER", label: "Gift Hampers" },
];

const TYPES: { value: CouponType; title: string; help: string }[] = [
  { value: "PERCENT", title: "% off", help: "Take a percentage off the eligible items." },
  { value: "FLAT", title: "Flat ₹ off", help: "Take a fixed rupee amount off the eligible items." },
  { value: "BUY_X_GET_Y", title: "Buy X, get Y free", help: "e.g. buy 2, get 1 free. The cheapest eligible item is the free one." },
  { value: "FREE_GIFT", title: "Free gift", help: "When enough eligible items are in the cart, a product you choose is added free." },
];

const numOrNull = (v: string) => (v.trim() ? Number(v) : null);

const inputClass = inputCls44;

export default function CouponForm({
  initial,
  isEdit,
  idleLabel,
  title,
  onSubmit,
}: {
  title: string;
  initial?: CouponInitial;
  isEdit: boolean;
  idleLabel: string;
  /** Receives the API payload; resolves to an error message, or null on success. */
  onSubmit: (payload: Record<string, unknown>) => Promise<string | null>;
}) {
  const [code, setCode] = useState(initial?.code ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [type, setType] = useState<CouponType>(initial?.type ?? "PERCENT");
  const [percent, setPercent] = useState(initial && initial.type === "PERCENT" ? String(initial.discountPercent) : "");
  const [flat, setFlat] = useState(initial?.discountFlat ?? "");
  const [buyQty, setBuyQty] = useState(initial?.buyQty ? String(initial.buyQty) : "2");
  const [getQty, setGetQty] = useState(initial?.getQty ? String(initial.getQty) : "1");
  const [minItems, setMinItems] = useState(initial?.minItems ? String(initial.minItems) : "2");
  const [giftVariantId, setGiftVariantId] = useState(initial?.giftVariantId ?? "");
  const [scoped, setScoped] = useState((initial?.productIds.length ?? 0) + (initial?.categories.length ?? 0) > 0);
  const [productIds, setProductIds] = useState<string[]>(initial?.productIds ?? []);
  const [categories, setCategories] = useState<string[]>(initial?.categories ?? []);
  const [minOrderValue, setMinOrderValue] = useState(initial?.minOrderValue ?? "");
  const [expiresAt, setExpiresAt] = useState(initial?.expiresAt ? initial.expiresAt.slice(0, 10) : "");
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);

  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [search, setSearch] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const worksOn = !scoped ? "CART" : categories.length && productIds.length ? "BOTH" : productIds.length && !categories.length ? "PRODUCTS" : "CATEGORIES";

  useEffect(() => {
    fetch("/api/admin/products")
      .then((r) => r.json())
      .then((d: { products: AdminProduct[] }) =>
        setProducts(d.products.filter((p) => p.categoryType !== "GEMSTONE"))
      )
      .catch(() => setProducts([]));
  }, []);

  const toggle = (list: string[], set: (v: string[]) => void, value: string) =>
    set(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);

  const shownProducts = useMemo(
    () => products.filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase())),
    [products, search]
  );

  // Plain-language summary so the admin can see exactly what shoppers will get.
  const summary = useMemo(() => {
    const names = products.filter((p) => productIds.includes(p.id)).map((p) => p.name);
    const cats = categories.map((c) => CATEGORY_OPTIONS.find((o) => o.value === c)?.label ?? c);
    const what = !scoped || (names.length + cats.length === 0) ? "any item" : [...names, ...cats].join(", ");
    const gift = products.flatMap((p) => p.variants.map((v) => ({ ...v, name: p.name }))).find((v) => v.id === giftVariantId);
    switch (type) {
      case "PERCENT":
        return `${percent || "?"}% off ${what}.`;
      case "FLAT":
        return `₹${flat || "?"} off ${what}.`;
      case "BUY_X_GET_Y":
        return `Customers who buy ${buyQty || "?"} of ${what} get the ${getQty || "?"} cheapest free.`;
      case "FREE_GIFT":
        return `Customers who add ${minItems || "?"} or more of ${what} get ${gift ? `${gift.name} (${gift.label})` : "a free product"} free.`;
    }
  }, [type, percent, flat, buyQty, getQty, minItems, giftVariantId, scoped, productIds, categories, products]);

  const handleSubmit = async () => {
    setError(null);
    setSaved(false);
    if (!isEdit && !code.trim()) return setError("Please enter a coupon code.");
    if (scoped && productIds.length + categories.length === 0) {
      return setError("Choose at least one product or category, or switch to “Whole cart”.");
    }

    const payload: Record<string, unknown> = {
      description: description.trim() || null,
      type,
      discountPercent: type === "PERCENT" ? Number(percent) : 0,
      discountFlat: type === "FLAT" ? numOrNull(flat) : null,
      buyQty: type === "BUY_X_GET_Y" ? numOrNull(buyQty) : null,
      getQty: type === "BUY_X_GET_Y" ? numOrNull(getQty) : null,
      minItems: type === "FREE_GIFT" ? numOrNull(minItems) : null,
      giftVariantId: type === "FREE_GIFT" ? giftVariantId || null : null,
      productIds: scoped ? productIds : [],
      categories: scoped ? categories : [],
      minOrderValue: numOrNull(minOrderValue),
      isActive,
      expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
    };
    if (!isEdit) payload.code = code.trim();

    setIsSubmitting(true);
    const err = await onSubmit(payload);
    setIsSubmitting(false);
    if (err) setError(err);
    else if (isEdit) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }
  };

  const offerLabel = (() => {
    switch (type) {
      case "PERCENT": return `${percent || "?"}% off`;
      case "FLAT": return `₹${flat || "?"} off`;
      case "BUY_X_GET_Y": return `Buy ${buyQty || "?"}, get ${getQty || "?"} free`;
      case "FREE_GIFT": return `Free gift at ${minItems || "?"}+ items`;
    }
  })();
  const label = "flex min-w-0 flex-col gap-1.5 text-[13px] font-bold";
  const field = `${inputClass} w-full font-normal`;
  const typeChips: { value: CouponType; title: string }[] = [
    { value: "PERCENT", title: "Percent off" },
    { value: "FLAT", title: "Flat ₹ off" },
    { value: "BUY_X_GET_Y", title: "Buy X get Y" },
    { value: "FREE_GIFT", title: "Free gift" },
  ];

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        handleSubmit();
      }}
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-marcellus text-3xl font-normal text-maroonDeep">{title}</h1>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/admin/coupons" className={btnGhost}>Cancel</Link>
          <button type="submit" disabled={isSubmitting} className={btnPrimary}>
            {isSubmitting ? "Saving..." : saved ? "Saved ✓" : idleLabel}
          </button>
        </div>
      </header>
      {error && <p role="alert" className="text-sm font-semibold text-maroon">{error}</p>}

      <div className="flex flex-col gap-4">
        <section className={`${cardCls} flex max-w-[900px] flex-col gap-3.5`}>
          <h2 className="font-marcellus text-xl font-normal">Offer</h2>
          <div className="flex flex-wrap gap-2">
            {typeChips.map((t) => (
              <button
                key={t.value}
                type="button"
                aria-pressed={type === t.value}
                onClick={() => setType(t.value)}
                className={type === t.value ? btnPrimary : btnGhost}
              >
                {t.title}
              </button>
            ))}
          </div>
          <p className="text-xs text-inkSoft">{TYPES.find((t) => t.value === type)?.help}</p>

          <div className="flex flex-wrap gap-3.5">
            <label className={`${label} flex-[1_1_200px]`}>
              Code
              {isEdit ? (
                <input value={code} disabled className={`${field} bg-ivoryDeep text-inkSoft`} />
              ) : (
                <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="e.g. WELCOME10" className={field} />
              )}
            </label>
            {type === "PERCENT" && (
              <label className={`${label} flex-[1_1_200px]`}>Discount %<input type="number" value={percent} onChange={(e) => setPercent(e.target.value)} className={field} /></label>
            )}
            {type === "FLAT" && (
              <label className={`${label} flex-[1_1_200px]`}>Discount amount (₹)<input type="number" value={flat} onChange={(e) => setFlat(e.target.value)} className={field} /></label>
            )}
            {type === "BUY_X_GET_Y" && (
              <>
                <label className={`${label} flex-[1_1_140px]`}>Customer buys<input type="number" value={buyQty} onChange={(e) => setBuyQty(e.target.value)} className={field} /></label>
                <label className={`${label} flex-[1_1_140px]`}>…and gets free<input type="number" value={getQty} onChange={(e) => setGetQty(e.target.value)} className={field} /></label>
              </>
            )}
            {type === "FREE_GIFT" && (
              <>
                <label className={`${label} flex-[1_1_140px]`}>Items needed<input type="number" value={minItems} onChange={(e) => setMinItems(e.target.value)} className={field} /></label>
                <label className={`${label} flex-[2_1_260px]`}>
                  Free product
                  <select value={giftVariantId} onChange={(e) => setGiftVariantId(e.target.value)} className={field}>
                    <option value="">Choose a product…</option>
                    {products.filter((p) => p.isActive).flatMap((p) => p.variants.map((v) => <option key={v.id} value={v.id}>{p.name} — {v.label} ({v.stock} in stock)</option>))}
                  </select>
                </label>
              </>
            )}
            <label className={`${label} flex-[2_1_260px]`}>
              Description (for you)
              <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. New customer offer" className={field} />
            </label>
          </div>

          <div className="flex flex-wrap gap-3.5">
            <label className={`${label} flex-[1_1_200px]`}>Minimum order (₹)<input type="number" value={minOrderValue} onChange={(e) => setMinOrderValue(e.target.value)} className={field} /></label>
            <label className={`${label} flex-[1_1_200px]`}>Ends on<input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className={field} /></label>
            <label className={`${label} flex-[1_1_200px]`}>
              Works on
              <select
                value={worksOn}
                onChange={(e) => {
                  const v = e.target.value;
                  setScoped(v !== "CART");
                  if (v === "CATEGORIES") setProductIds([]);
                  if (v === "PRODUCTS") setCategories([]);
                }}
                className={field}
              >
                <option value="CART">Whole cart</option>
                <option value="CATEGORIES">Chosen categories</option>
                <option value="PRODUCTS">Chosen products</option>
                {worksOn === "BOTH" && <option value="BOTH">Categories and products</option>}
              </select>
            </label>
          </div>

          {scoped && (worksOn === "CATEGORIES" || worksOn === "BOTH") && (
            <div>
              <p className="mb-2 text-[13px] font-bold">Categories</p>
              <div className="flex flex-wrap gap-2">
                {CATEGORY_OPTIONS.map((c) => (
                  <label key={c.value} className={`flex min-h-[44px] cursor-pointer items-center rounded-[10px] border px-3.5 text-sm font-bold ${categories.includes(c.value) ? "border-maroon bg-maroon text-ivory" : "border-line bg-card text-ink"}`}>
                    <input type="checkbox" className="sr-only" checked={categories.includes(c.value)} onChange={() => toggle(categories, setCategories, c.value)} />
                    {c.label}
                  </label>
                ))}
              </div>
            </div>
          )}

          {scoped && (worksOn === "PRODUCTS" || worksOn === "BOTH") && (
            <div>
              <p className="mb-2 text-[13px] font-bold">Products {productIds.length > 0 && `(${productIds.length} selected)`}</p>
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products…" className={`${field} mb-2`} />
              <div className="max-h-56 overflow-y-auto rounded-[10px] border border-line bg-card">
                {shownProducts.length === 0 && <p className="p-3 text-xs text-inkSoft">No products found.</p>}
                {shownProducts.map((p) => (
                  <label key={p.id} className="flex min-h-[44px] cursor-pointer items-center gap-2 border-b border-line px-3 text-sm last:border-0">
                    <input type="checkbox" className="h-[18px] w-[18px] accent-maroon" checked={productIds.includes(p.id)} onChange={() => toggle(productIds, setProductIds, p.id)} />
                    {p.name}
                    {!p.isActive && <span className="text-xs text-inkSoft">(inactive)</span>}
                  </label>
                ))}
              </div>
            </div>
          )}

          <label className="flex min-h-[44px] items-center gap-2 text-sm">
            <input type="checkbox" className="h-[18px] w-[18px] accent-maroon" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            Active
          </label>
        </section>

        <section className={`${cardCls} max-w-[900px]`}>
          <h2 className="mb-3 font-marcellus text-xl font-normal">Customer will see</h2>
          <div className="rounded-[10px] border border-dashed border-gold bg-[#FFF1DC] p-4">
            <div className="text-lg font-extrabold tracking-wide text-maroonDeep">{code || "YOURCODE"}</div>
            <div className="text-sm">{offerLabel}{minOrderValue ? ` on orders above ₹${minOrderValue}` : ""}</div>
            <div className="mt-1 text-xs text-inkSoft">{summary}</div>
          </div>
        </section>
      </div>
    </form>
  );
}
