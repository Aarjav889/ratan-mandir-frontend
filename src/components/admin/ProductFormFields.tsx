"use client";

import Link from "next/link";
import { useEffect, useState, type ChangeEvent, type ReactNode } from "react";
import { btnGhost, btnPrimary, cardCls, inputCls } from "@/components/admin/ui";
import ImageRowEditor, { type ImageRow } from "@/components/admin/ImageRowEditor";
import { ALLOWED_LABEL, IMAGE_RULES } from "@/lib/imageRules";
import { PURPOSE_TAXONOMY } from "@/lib/purposeTaxonomy";
import type { AdminCategoryRow, CustomCategoryDetail } from "@/types/api";

const CATEGORY_OPTIONS: { value: string; label: string }[] = [
  { value: "RUDRAKSHA", label: "Rudraksha" },
  { value: "GEMSTONE", label: "Gemstone" },
  { value: "ENERGY_STONE", label: "Energy Stone" },
  { value: "SPIRITUAL_JEWELLERY", label: "Spiritual Jewellery" },
  { value: "KARUNGALI", label: "Karungali" },
  { value: "VASTU", label: "Vastu" },
  { value: "ZODIAC", label: "Zodiac" },
  { value: "GIFT_HAMPER", label: "Gift Hamper" },
];

export interface ProductFormValues {
  name: string;
  description: string;
  categoryType: string;
  /** Only meaningful when categoryType is "CUSTOM"; "" otherwise. */
  customCategoryId: string;
  subCategoryId: string;
  basePrice: string;
  mrp: string;
  origin: string;
  badge: string;
  hsnCode: string;
  howToWear: string;
  gstRate: string;
  benefits: string;
  certificateInfo: string;
  certificateImageUrl: string;
  isCertified: boolean;
  seeks: string[];
  isBestseller: boolean;
  isActive: boolean;
  images: ImageRow[];
}

export function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className={`${cardCls} flex flex-col gap-3.5 overflow-x-auto`}>
      <div>
        <h2 className="font-marcellus text-xl font-normal text-ink">{title}</h2>
        {description && <p className="mt-1 text-[13px] text-inkSoft">{description}</p>}
      </div>
      {children}
    </section>
  );
}

const labelCls = "flex min-w-0 flex-col gap-1.5 text-[13px] font-bold";
const textareaCls = "rounded-[10px] border border-line bg-card p-3 text-sm font-normal text-ink outline-none focus:border-gold";

export function Field({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  placeholder,
  className = "flex-[1_1_200px]",
}: {
  label: string;
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
  className?: string;
}) {
  return (
    <label className={`${labelCls} ${className}`}>
      <span>
        {label}
        {required && <span className="text-maroon"> *</span>}
      </span>
      <input type={type} value={value} onChange={onChange} placeholder={placeholder} className={`${inputCls} w-full font-normal`} />
    </label>
  );
}

function Disclosure({ title, defaultOpen = true, children }: { title: string; defaultOpen?: boolean; children: ReactNode }) {
  return (
    <details open={defaultOpen} className="rounded-[10px] border border-line bg-card">
      <summary className="flex min-h-[44px] cursor-pointer items-center px-3.5 text-sm font-extrabold">{title}</summary>
      <div className="flex flex-col gap-3 border-t border-line p-3.5">{children}</div>
    </details>
  );
}

/**
 * The whole product form in the admin design's layout. Shared by "Add product"
 * and "Edit product" so the two can't drift apart. `variants` is the page's own
 * variants editor (new rows when adding, existing + new rows when editing).
 */
export default function ProductFormFields({
  values,
  onChange,
  variants,
  title,
  subtitle,
  onSave,
  isSubmitting,
  saveLabel,
  error,
}: {
  values: ProductFormValues;
  onChange: (patch: Partial<ProductFormValues>) => void;
  variants: ReactNode;
  title: string;
  subtitle?: string;
  onSave: () => void;
  isSubmitting: boolean;
  saveLabel: string;
  error: string | null;
}) {
  const selectedSeeks = values.seeks.length;
  const isCustom = values.categoryType === "CUSTOM";

  // Custom categories join the built-in ones in the dropdown.
  const [customCats, setCustomCats] = useState<{ id: string; name: string }[]>([]);
  useEffect(() => {
    fetch("/api/admin/categories")
      .then((res) => (res.ok ? res.json() : null))
      .then((d: { categories: AdminCategoryRow[] } | null) =>
        setCustomCats((d?.categories ?? []).flatMap((c) => (c.kind === "custom" ? [{ id: c.id, name: c.name }] : [])))
      )
      .catch(() => setCustomCats([]));
  }, []);

  // Sub-categories of the chosen custom category.
  const [subOptions, setSubOptions] = useState<{ id: string; name: string }[]>([]);
  useEffect(() => {
    if (!isCustom || !values.customCategoryId) {
      setSubOptions([]);
      return;
    }
    let cancelled = false;
    fetch(`/api/admin/custom-categories/${values.customCategoryId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((d: { category: CustomCategoryDetail } | null) => {
        if (!cancelled) setSubOptions((d?.category.subCategories ?? []).map((s) => ({ id: s.id, name: s.name })));
      })
      .catch(() => !cancelled && setSubOptions([]));
    return () => {
      cancelled = true;
    };
  }, [isCustom, values.customCategoryId]);

  const categoryValue = isCustom ? `custom:${values.customCategoryId}` : values.categoryType;
  const onCategoryChange = (v: string) =>
    v.startsWith("custom:")
      ? onChange({ categoryType: "CUSTOM", customCategoryId: v.slice(7), subCategoryId: "" })
      : onChange({ categoryType: v, customCategoryId: "", subCategoryId: "" });
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        onSave();
      }}
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-marcellus text-3xl font-normal text-maroonDeep">{title}</h1>
          {subtitle && <div className="mt-1 text-sm text-inkSoft">{subtitle}</div>}
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/admin/products" className={btnGhost}>Cancel</Link>
          <button type="submit" disabled={isSubmitting} className={btnPrimary}>{isSubmitting ? "Saving..." : saveLabel}</button>
        </div>
      </header>
      {error && <p role="alert" className="text-sm font-semibold text-maroon">{error}</p>}

      <div className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 flex-[2_1_600px] flex-col gap-4">
          <FormSection title="Basic details">
            <div className="flex flex-wrap gap-3.5">
              <Field label="Name" value={values.name} onChange={(e) => onChange({ name: e.target.value })} required className="flex-[2_1_300px]" />
              <label className={`${labelCls} flex-[1_1_200px]`}>
                Category
                <select value={categoryValue} onChange={(e) => onCategoryChange(e.target.value)} className={`${inputCls} w-full font-normal`}>
                  {categoryValue === "" && <option value="" disabled>Choose a category…</option>}
                  {CATEGORY_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                  {customCats.map((c) => <option key={c.id} value={`custom:${c.id}`}>{c.name}</option>)}
                  {isCustom && !customCats.some((c) => c.id === values.customCategoryId) && (
                    <option value={`custom:${values.customCategoryId}`}>Custom category</option>
                  )}
                </select>
              </label>
              {isCustom && (
                <label className={`${labelCls} flex-[1_1_200px]`}>
                  Sub-category
                  <select value={values.subCategoryId} onChange={(e) => onChange({ subCategoryId: e.target.value })} className={`${inputCls} w-full font-normal`}>
                    <option value="">None</option>
                    {subOptions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </label>
              )}
            </div>
            <label className={labelCls}>
              <span>Description<span className="text-maroon"> *</span></span>
              <textarea value={values.description} onChange={(e) => onChange({ description: e.target.value })} rows={3} placeholder="Write about the product" className={textareaCls} />
            </label>
            <div className="flex flex-wrap gap-3.5">
              <Field label="Origin" value={values.origin} onChange={(e) => onChange({ origin: e.target.value })} placeholder="e.g. Nepal" />
              <Field label="Badge" value={values.badge} onChange={(e) => onChange({ badge: e.target.value })} placeholder="e.g. New, Bestseller" />
            </div>
          </FormSection>

          <FormSection title="Choose What You Seek" description="Tick every purpose this product suits. Customers filter products by these.">
            <Disclosure title={`What you seek · ${selectedSeeks} selected`}>
              <div className="grid gap-x-4 [grid-template-columns:repeat(auto-fill,minmax(200px,1fr))]">
                {PURPOSE_TAXONOMY.map((purpose) => (
                  <label key={purpose.slug} className="flex min-h-[44px] items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="h-[18px] w-[18px] accent-maroon"
                      checked={values.seeks.includes(purpose.slug)}
                      onChange={(e) => onChange({ seeks: e.target.checked ? [...values.seeks, purpose.slug] : values.seeks.filter((x) => x !== purpose.slug) })}
                    />
                    {purpose.label}
                  </label>
                ))}
              </div>
            </Disclosure>
          </FormSection>

          <FormSection title="Product page dropdowns" description="Click a heading to open or close it.">
            <div className="flex flex-col gap-2.5">
              <Disclosure title="Benefits">
                <label className={labelCls}>
                  Benefits text
                  <textarea value={values.benefits} onChange={(e) => onChange({ benefits: e.target.value })} rows={3} maxLength={4000} placeholder="Leave empty to use the standard text for this category" className={textareaCls} />
                </label>
              </Disclosure>
              <Disclosure title="How to Wear">
                <label className={labelCls}>
                  How to wear text
                  <textarea value={values.howToWear} onChange={(e) => onChange({ howToWear: e.target.value })} rows={3} maxLength={2000} placeholder="Leave empty to use the standard text for this category" className={textareaCls} />
                </label>
                <div className="text-xs text-inkSoft">The heading becomes &ldquo;How to Place&rdquo; for Vaastu and &ldquo;What&apos;s Inside&rdquo; for gift hampers.</div>
              </Disclosure>
              <Disclosure title="Certificate">
                <label className="flex min-h-[44px] items-center gap-2 text-sm">
                  <input type="checkbox" className="h-[18px] w-[18px] accent-maroon" checked={values.isCertified} onChange={(e) => onChange({ isCertified: e.target.checked })} />
                  This product comes with a lab authenticity certificate
                </label>
                <label className={labelCls}>
                  Certificate details
                  <textarea value={values.certificateInfo} onChange={(e) => onChange({ certificateInfo: e.target.value })} rows={3} maxLength={4000} placeholder="Lab name, certificate number, what it verifies" className={textareaCls} />
                </label>
                <div>
                  <span className="mb-1.5 block text-[13px] font-bold">Certificate image (link or upload)</span>
                  <ImageRowEditor
                    value={{ url: values.certificateImageUrl, altText: "Certificate" }}
                    onChange={(next) => onChange({ certificateImageUrl: next.url })}
                    onRemove={() => onChange({ certificateImageUrl: "" })}
                    removeDisabled={!values.certificateImageUrl}
                    isMain={false}
                  />
                </div>
              </Disclosure>
            </div>
          </FormSection>

          <FormSection
            title="Product images"
            description={`Square ${IMAGE_RULES.product.recommended.width} × ${IMAGE_RULES.product.recommended.height} (minimum ${IMAGE_RULES.product.minWidth}), ${ALLOWED_LABEL}, max ${IMAGE_RULES.product.maxBytes / (1024 * 1024)} MB. The same pictures show on desktop and phone. The first one is the main image.`}
          >
            <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fill,minmax(240px,1fr))]">
              {values.images.map((img, i) => (
                <ImageRowEditor
                  key={i}
                  value={img}
                  onChange={(next) => onChange({ images: values.images.map((row, idx) => (idx === i ? next : row)) })}
                  onRemove={() => onChange({ images: values.images.filter((_, idx) => idx !== i) })}
                  removeDisabled={values.images.length === 1}
                  isMain={i === 0}
                />
              ))}
            </div>
            <button type="button" onClick={() => onChange({ images: [...values.images, { url: "", altText: "" }] })} className={`${btnGhost} self-start`}>+ Add image</button>
          </FormSection>

          <FormSection title="Price and GST" description="Prices already include GST. The invoice splits it out using this rate and HSN.">
            <div className="flex flex-wrap gap-3.5">
              <Field label="Selling price (₹)" type="number" value={values.basePrice} onChange={(e) => onChange({ basePrice: e.target.value })} required />
              <Field label="MRP (₹)" type="number" value={values.mrp} onChange={(e) => onChange({ mrp: e.target.value })} placeholder="Shows a strikethrough price" />
              <Field label="HSN code" value={values.hsnCode} onChange={(e) => onChange({ hsnCode: e.target.value.replace(/\D/g, "").slice(0, 8) })} placeholder="4 to 8 digits" />
              <Field label="GST % in price" type="number" value={values.gstRate} onChange={(e) => onChange({ gstRate: e.target.value })} placeholder="3" />
            </div>
          </FormSection>

          <FormSection title="Variants and stock">{variants}</FormSection>
        </div>

        <section className={`${cardCls} flex-[1_1_280px] self-start`}>
          <h2 className="mb-3 font-marcellus text-xl font-normal">Visibility</h2>
          <label className="flex min-h-[44px] items-center gap-2.5 text-sm">
            <input type="checkbox" className="h-[18px] w-[18px] accent-maroon" checked={values.isActive} onChange={(e) => onChange({ isActive: e.target.checked })} />
            Show on website
          </label>
          <label className="flex min-h-[44px] items-center gap-2.5 text-sm">
            <input type="checkbox" className="h-[18px] w-[18px] accent-maroon" checked={values.isBestseller} onChange={(e) => onChange({ isBestseller: e.target.checked })} />
            Mark as bestseller
          </label>
          {!values.isActive && <p className="mt-2 rounded-[10px] bg-ivoryDeep px-3 py-2 text-xs text-inkSoft">Hidden from listings, search and its own page until you switch this back on.</p>}
        </section>
      </div>
    </form>
  );
}
