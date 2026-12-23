"use client";

import type { ChangeEvent } from "react";
import ImageRowEditor, { type ImageRow } from "@/components/admin/ImageRowEditor";
import { ALLOWED_LABEL, IMAGE_RULES } from "@/lib/imageRules";
import { PURPOSE_TAXONOMY } from "@/lib/purposeTaxonomy";

const CATEGORY_OPTIONS: { value: string; label: string }[] = [
  { value: "RUDRAKSHA", label: "Rudraksha" },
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
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[14px] border border-line bg-card p-5">
      <div className="mb-5">
        <h2 className="font-marcellus text-xl font-normal text-ink">{title}</h2>
        {description && <p className="mt-1 font-mulish text-xs text-inkSoft">{description}</p>}
      </div>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  );
}

export function Field({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="font-mulish text-xs font-semibold text-inkSoft">
        {label}
        {required && <span className="text-maroon"> *</span>}
      </span>
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="min-h-[44px] rounded-[10px] border border-line bg-card px-3.5 py-2 font-mulish text-sm text-ink outline-none focus:border-gold"
      />
    </label>
  );
}

/**
 * Fields shared verbatim between "Add Product" and "Edit Product" — split
 * out so the two pages can't drift out of sync with each other.
 */
export default function ProductFormFields({
  values,
  onChange,
}: {
  values: ProductFormValues;
  onChange: (patch: Partial<ProductFormValues>) => void;
}) {
  return (
    <>
      <FormSection title="Basic Details" description="What the product is called and how it's described on its page.">
        <Field label="Name" value={values.name} onChange={(e) => onChange({ name: e.target.value })} required />

        <label className="flex flex-col gap-1.5">
          <span className="font-mulish text-xs font-semibold text-inkSoft">
            Description<span className="text-maroon"> *</span>
          </span>
          <textarea
            value={values.description}
            onChange={(e) => onChange({ description: e.target.value })}
            rows={4}
            className="min-h-[44px] rounded-[10px] border border-line bg-card px-3.5 py-2 font-mulish text-sm text-ink outline-none focus:border-gold"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-mulish text-xs font-semibold text-inkSoft">How to Wear (optional)</span>
          <textarea
            value={values.howToWear}
            onChange={(e) => onChange({ howToWear: e.target.value })}
            rows={4}
            maxLength={2000}
            placeholder="Shown in the “How to Wear” tab on the product page"
            className="min-h-[44px] rounded-[10px] border border-line bg-card px-3.5 py-2 font-mulish text-sm text-ink outline-none focus:border-gold"
          />
          <span className="font-mulish text-xs text-inkSoft">Leave blank to use the default text for this category.</span>
        </label>

        <label className="flex flex-col gap-1.5 sm:max-w-xs">
          <span className="font-mulish text-xs font-semibold text-inkSoft">Category</span>
          <select
            value={values.categoryType}
            onChange={(e) => onChange({ categoryType: e.target.value })}
            className="min-h-[44px] rounded-[10px] border border-line bg-card px-3.5 py-2 font-mulish text-sm text-ink outline-none focus:border-gold"
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      </FormSection>

      <FormSection title="Pricing & Visibility" description="Price shown to shoppers, and whether the product appears on the live site.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Base Price (₹)" type="number" value={values.basePrice} onChange={(e) => onChange({ basePrice: e.target.value })} required />
          <Field label="MRP (₹, optional)" type="number" value={values.mrp} onChange={(e) => onChange({ mrp: e.target.value })} placeholder="For showing a strikethrough discount" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Origin (optional)" value={values.origin} onChange={(e) => onChange({ origin: e.target.value })} placeholder="e.g. Nepal" />
          <Field label="Badge (optional)" value={values.badge} onChange={(e) => onChange({ badge: e.target.value })} placeholder="e.g. New, Bestseller" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="HSN code (for GST invoice)"
            value={values.hsnCode}
            onChange={(e) => onChange({ hsnCode: e.target.value.replace(/\D/g, "").slice(0, 8) })}
            placeholder="4 to 8 digits, e.g. 7117"
          />
          <Field
            label="GST rate included in price (%)"
            type="number"
            value={values.gstRate}
            onChange={(e) => onChange({ gstRate: e.target.value })}
            placeholder="3"
          />
        </div>
        <p className="-mt-2 font-mulish text-[11px] text-inkSoft">
          Prices already include GST. The invoice splits it out using this rate and HSN. Leave HSN blank only if you
          don&apos;t know it yet — invoices will then show &ldquo;-&rdquo; for it.
        </p>

        <div className="flex flex-col gap-3 border-t border-line pt-4">
          <label className="flex items-center gap-2 font-mulish text-sm text-ink">
            <input type="checkbox" checked={values.isBestseller} onChange={(e) => onChange({ isBestseller: e.target.checked })} />
            Mark as bestseller (shows in homepage &quot;Most Loved&quot; carousel)
          </label>

          <label className="flex items-center gap-2 font-mulish text-sm text-ink">
            <input type="checkbox" checked={values.isActive} onChange={(e) => onChange({ isActive: e.target.checked })} />
            Active — visible on the storefront
          </label>
          {!values.isActive && (
            <p className="rounded-card bg-ivoryDeep px-3 py-2 font-mulish text-[11px] text-inkSoft">
              This product will be hidden from listings, search and its own page until you switch this back on.
            </p>
          )}
        </div>
      </FormSection>

      <FormSection title="Benefits & Certificate" description="Shown in the Benefits and Certificate tabs on the product page. Leave blank to use the default text for the category.">
        <label className="flex flex-col gap-1.5">
          <span className="font-mulish text-xs font-semibold text-inkSoft">Benefits (optional)</span>
          <textarea
            value={values.benefits}
            onChange={(e) => onChange({ benefits: e.target.value })}
            rows={5}
            maxLength={4000}
            placeholder="One benefit per line, or a short paragraph"
            className="min-h-[44px] rounded-[10px] border border-line bg-card px-3.5 py-2 font-mulish text-sm text-ink outline-none focus:border-gold"
          />
        </label>

        <label className="flex items-center gap-2 font-mulish text-sm text-ink">
          <input type="checkbox" checked={values.isCertified} onChange={(e) => onChange({ isCertified: e.target.checked })} />
          This product comes with a lab authenticity certificate
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-mulish text-xs font-semibold text-inkSoft">Certificate details (optional)</span>
          <textarea
            value={values.certificateInfo}
            onChange={(e) => onChange({ certificateInfo: e.target.value })}
            rows={3}
            maxLength={4000}
            placeholder="Lab name, certificate number, what it verifies..."
            className="min-h-[44px] rounded-[10px] border border-line bg-card px-3.5 py-2 font-mulish text-sm text-ink outline-none focus:border-gold"
          />
        </label>

        <div>
          <span className="mb-1.5 block font-mulish text-xs font-semibold text-inkSoft">Certificate image (optional)</span>
          <ImageRowEditor
            value={{ url: values.certificateImageUrl, altText: "Certificate" }}
            onChange={(next) => onChange({ certificateImageUrl: next.url })}
            onRemove={() => onChange({ certificateImageUrl: "" })}
            removeDisabled={!values.certificateImageUrl}
            isMain={false}
          />
        </div>
      </FormSection>

      <FormSection title="Choose What You Seek" description="Tick every purpose this product suits. Customers can then filter products by what they seek.">
        <div className="grid gap-2 sm:grid-cols-2">
          {PURPOSE_TAXONOMY.map((purpose) => (
            <label key={purpose.slug} className="flex items-center gap-2 font-mulish text-sm text-ink">
              <input
                type="checkbox"
                checked={values.seeks.includes(purpose.slug)}
                onChange={(e) =>
                  onChange({
                    seeks: e.target.checked
                      ? [...values.seeks, purpose.slug]
                      : values.seeks.filter((s) => s !== purpose.slug),
                  })
                }
              />
              {purpose.label}
            </label>
          ))}
        </div>
      </FormSection>

      <FormSection title="Images" description="The first image is used as the product's main thumbnail.">
        <div className="rounded-card border border-gold/40 bg-ivoryDeep p-3 font-mulish text-xs leading-relaxed text-ink">
          <p className="font-bold">Image guide</p>
          <ul className="mt-1 list-disc pl-5 text-inkSoft">
            <li>
              Best size: <strong>{IMAGE_RULES.product.recommended.width} × {IMAGE_RULES.product.recommended.height} px</strong>{" "}
              (square). The site shows products in a square frame, so other shapes get cropped.
            </li>
            <li>
              Allowed files: <strong>{ALLOWED_LABEL}</strong> only — max {IMAGE_RULES.product.maxBytes / (1024 * 1024)} MB,
              minimum {IMAGE_RULES.product.minWidth} × {IMAGE_RULES.product.minHeight} px. Other file types are rejected.
            </li>
            <li>Images are stored on Cloudinary. You can add new pictures or replace any existing one, then save the product.</li>
          </ul>
        </div>
        <div className="flex flex-col gap-3">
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
        <button
          type="button"
          onClick={() => onChange({ images: [...values.images, { url: "", altText: "" }] })}
          className="self-start font-mulish text-xs font-bold text-maroon underline underline-offset-4"
        >
          + Add Image
        </button>
      </FormSection>
    </>
  );
}
