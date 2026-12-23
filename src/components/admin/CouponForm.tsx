"use client";

import { useEffect, useMemo, useState } from "react";
import { FormSection, Field } from "@/components/admin/ProductFormFields";
import FormActionBar from "@/components/admin/FormActionBar";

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

const inputClass =
  "min-h-[44px] rounded-[10px] border border-line bg-card px-3.5 py-2 font-mulish text-sm text-ink outline-none focus:border-gold";

export default function CouponForm({
  initial,
  isEdit,
  idleLabel,
  onSubmit,
}: {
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

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <FormSection title="Basics" description="The code shoppers type, and when it can be used.">
        {isEdit ? (
          <label className="flex flex-col gap-1.5">
            <span className="font-mulish text-xs font-semibold text-inkSoft">Code</span>
            <input value={code} disabled className="rounded-card border border-line bg-ivoryDeep px-3 py-2 font-mulish text-sm text-inkSoft outline-none" />
            <span className="font-mulish text-[11px] text-inkSoft">
              The code can&apos;t be changed once created. Deactivate this coupon and create a new one instead.
            </span>
          </label>
        ) : (
          <Field label="Code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} required placeholder="e.g. WELCOME10" />
        )}
        <Field label="Description (optional, for your own reference)" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Diwali sale" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Minimum order (₹, optional)" type="number" value={minOrderValue} onChange={(e) => setMinOrderValue(e.target.value)} />
          <label className="flex flex-col gap-1.5">
            <span className="font-mulish text-xs font-semibold text-inkSoft">Expires on (optional)</span>
            <input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className={inputClass} />
          </label>
        </div>
        <label className="flex items-center gap-2 font-mulish text-sm text-ink">
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
          Active: shoppers can use this code
        </label>
      </FormSection>

      <FormSection title="What does it give?" description="Pick the kind of offer.">
        <div className="grid gap-3 sm:grid-cols-2">
          {TYPES.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setType(t.value)}
              className={`rounded-card border p-3 text-left transition-colors ${
                type === t.value ? "border-maroon bg-maroon/5" : "border-line bg-ivory hover:border-gold"
              }`}
            >
              <span className="block font-mulish text-sm font-bold text-ink">{t.title}</span>
              <span className="mt-0.5 block font-mulish text-xs text-inkSoft">{t.help}</span>
            </button>
          ))}
        </div>

        {type === "PERCENT" && (
          <div className="sm:max-w-xs">
            <Field label="Discount %" type="number" value={percent} onChange={(e) => setPercent(e.target.value)} required />
          </div>
        )}
        {type === "FLAT" && (
          <div className="sm:max-w-xs">
            <Field label="Discount amount (₹)" type="number" value={flat} onChange={(e) => setFlat(e.target.value)} required />
          </div>
        )}
        {type === "BUY_X_GET_Y" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Customer buys (items)" type="number" value={buyQty} onChange={(e) => setBuyQty(e.target.value)} required />
            <Field label="…and gets free (items)" type="number" value={getQty} onChange={(e) => setGetQty(e.target.value)} required />
          </div>
        )}
        {type === "FREE_GIFT" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Customer must add (eligible items)" type="number" value={minItems} onChange={(e) => setMinItems(e.target.value)} required />
            <label className="flex flex-col gap-1.5">
              <span className="font-mulish text-xs font-semibold text-inkSoft">
                Free product<span className="text-maroon"> *</span>
              </span>
              <select value={giftVariantId} onChange={(e) => setGiftVariantId(e.target.value)} className={inputClass}>
                <option value="">Choose a product…</option>
                {products
                  .filter((p) => p.isActive)
                  .flatMap((p) =>
                    p.variants.map((v) => (
                      <option key={v.id} value={v.id}>
                        {p.name} — {v.label} ({v.stock} in stock)
                      </option>
                    ))
                  )}
              </select>
            </label>
          </div>
        )}
      </FormSection>

      <FormSection
        title="Which items count?"
        description={type === "FREE_GIFT" || type === "BUY_X_GET_Y" ? "The items that count towards the offer." : "The items the discount applies to."}
      >
        <div className="flex gap-6 font-mulish text-sm text-ink">
          <label className="flex items-center gap-2">
            <input type="radio" checked={!scoped} onChange={() => setScoped(false)} /> Whole cart
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" checked={scoped} onChange={() => setScoped(true)} /> Selected products &amp; categories
          </label>
        </div>

        {scoped && (
          <>
            <div>
              <p className="mb-2 font-mulish text-xs font-semibold text-inkSoft">Categories</p>
              <div className="flex flex-wrap gap-2">
                {CATEGORY_OPTIONS.map((c) => (
                  <label
                    key={c.value}
                    className={`cursor-pointer rounded-card border px-3 py-1.5 font-mulish text-xs font-semibold ${
                      categories.includes(c.value) ? "border-maroon bg-maroon text-ivory" : "border-line bg-ivory text-ink"
                    }`}
                  >
                    <input type="checkbox" className="sr-only" checked={categories.includes(c.value)} onChange={() => toggle(categories, setCategories, c.value)} />
                    {c.label}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 font-mulish text-xs font-semibold text-inkSoft">
                Products {productIds.length > 0 && `(${productIds.length} selected)`}
              </p>
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products…" className={`${inputClass} mb-2 w-full`} />
              <div className="max-h-56 overflow-y-auto rounded-card border border-line bg-ivory">
                {shownProducts.length === 0 && <p className="p-3 font-mulish text-xs text-inkSoft">No products found.</p>}
                {shownProducts.map((p) => (
                  <label key={p.id} className="flex cursor-pointer items-center gap-2 border-b border-line px-3 py-2 font-mulish text-sm text-ink last:border-0">
                    <input type="checkbox" checked={productIds.includes(p.id)} onChange={() => toggle(productIds, setProductIds, p.id)} />
                    {p.name}
                    {!p.isActive && <span className="text-xs text-inkSoft">(inactive)</span>}
                  </label>
                ))}
              </div>
            </div>
            <p className="font-mulish text-xs text-inkSoft">An item counts if it is one of the selected products OR is in a selected category.</p>
          </>
        )}
      </FormSection>

      <div className="rounded-card border border-gold/60 bg-gold/10 px-4 py-3 font-mulish text-sm text-ink">
        <span className="font-bold text-maroonDeep">Summary: </span>
        {summary}
      </div>

      <FormActionBar
        onSave={handleSubmit}
        isSubmitting={isSubmitting}
        savedLabel={saved ? "Saved ✓" : undefined}
        idleLabel={idleLabel}
        error={error}
      />
    </div>
  );
}
