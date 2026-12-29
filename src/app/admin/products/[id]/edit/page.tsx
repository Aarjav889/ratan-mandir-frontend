"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import ProductFormFields, { type ProductFormValues } from "@/components/admin/ProductFormFields";
import VariantRowsEditor, { type VariantFormRow } from "@/components/admin/VariantRowsEditor";
import VariantEditor from "@/components/admin/VariantEditor";

interface ProductDetail {
  id: string;
  name: string;
  description: string;
  categoryType: string;
  customCategoryId?: string | null;
  subCategoryId?: string | null;
  basePrice: string;
  mrp: string | null;
  origin: string | null;
  badge: string | null;
  hsnCode: string | null;
  howToWear: string | null;
  gstRate: string;
  benefits: string | null;
  certificateInfo: string | null;
  certificateImageUrl: string | null;
  isCertified: boolean;
  seeks: string[];
  isBestseller: boolean;
  isActive: boolean;
  images: { url: string; altText: string }[];
  variants: { id: string; label: string; stock: number; priceOverride: string | null }[];
}

export default function EditProductPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();

  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [values, setValues] = useState<ProductFormValues | null>(null);
  const [existingVariants, setExistingVariants] = useState<ProductDetail["variants"]>([]);
  const [newVariants, setNewVariants] = useState<VariantFormRow[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch(`/api/admin/products/${params.id}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load this product.");
        return res.json();
      })
      .then((data: { product: ProductDetail }) => {
        const p = data.product;
        setValues({
          name: p.name,
          description: p.description,
          categoryType: p.categoryType,
          customCategoryId: p.customCategoryId ?? "",
          subCategoryId: p.subCategoryId ?? "",
          basePrice: p.basePrice,
          mrp: p.mrp ?? "",
          origin: p.origin ?? "",
          badge: p.badge ?? "",
          hsnCode: p.hsnCode ?? "",
          howToWear: p.howToWear ?? "",
          gstRate: String(Number(p.gstRate)),
          benefits: p.benefits ?? "",
          certificateInfo: p.certificateInfo ?? "",
          certificateImageUrl: p.certificateImageUrl ?? "",
          isCertified: p.isCertified,
          seeks: p.seeks ?? [],
          isBestseller: p.isBestseller,
          isActive: p.isActive,
          images: p.images,
        });
        setExistingVariants(p.variants);
        setLoaded(true);
      })
      .catch((err) => setLoadError(err instanceof Error ? err.message : "Something went wrong."));
  }, [params.id]);

  const patch = (next: Partial<ProductFormValues>) =>
    setValues((prev) => (prev ? { ...prev, ...next } : prev));

  const handleSubmit = async () => {
    if (!values) return;
    setError(null);
    setSaved(false);

    if (!values.name.trim() || !values.description.trim() || !values.basePrice.trim()) {
      setError("Please fill in name, description and base price.");
      return;
    }
    if (values.images.some((img) => !img.url.trim() || !img.altText.trim())) {
      setError("Every image needs a URL and alt text (or remove the row).");
      return;
    }
    if (newVariants.some((v) => !v.label.trim())) {
      setError("Every new variant needs a label (or remove the row).");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/admin/products/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name.trim(),
          description: values.description.trim(),
          categoryType: values.categoryType,
          customCategoryId: values.categoryType === "CUSTOM" ? values.customCategoryId || null : null,
          subCategoryId: values.categoryType === "CUSTOM" ? values.subCategoryId || null : null,
          basePrice: Number(values.basePrice),
          mrp: values.mrp.trim() ? Number(values.mrp) : null,
          origin: values.origin.trim() || null,
          badge: values.badge.trim() || null,
          hsnCode: values.hsnCode.trim() || null,
          howToWear: values.howToWear.trim() || null,
          gstRate: values.gstRate.trim() ? Number(values.gstRate) : 3,
          benefits: values.benefits.trim() || null,
          certificateInfo: values.certificateInfo.trim() || null,
          certificateImageUrl: values.certificateImageUrl.trim() || null,
          isCertified: values.isCertified,
          seeks: values.seeks,
          isBestseller: values.isBestseller,
          isActive: values.isActive,
          images: values.images.map((img) => ({ url: img.url.trim(), altText: img.altText.trim() })),
          ...(newVariants.length > 0 && {
            newVariants: newVariants.map((v) => ({
              label: v.label.trim(),
              priceOverride: v.priceOverride.trim() ? Number(v.priceOverride) : null,
              stock: v.stock.trim() ? Number(v.stock) : 0,
            })),
          }),
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Could not save changes.");
      }

      const body = await res.json();
      if (newVariants.length > 0) {
        setExistingVariants(body.product.variants);
      }
      setNewVariants([]);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loadError) return <p className="text-sm text-maroon">{loadError}</p>;
  if (!loaded || !values) return <p className="text-sm text-inkSoft">Loading...</p>;

  return (
    <ProductFormFields
      title="Edit product"
      subtitle={values.name}
      values={values}
      onChange={patch}
      onSave={handleSubmit}
      isSubmitting={isSubmitting}
      saveLabel={saved ? "Saved ✓" : "Save product"}
      error={error}
      variants={
        <>
          <p className="text-[13px] text-inkSoft">A variant already used in a past order can&apos;t be removed. Set its stock to 0 instead.</p>
          {existingVariants.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs font-bold text-inkSoft">
                    <th className="px-3 py-2.5">Variant</th>
                    <th className="px-3 py-2.5">Stock</th>
                    <th className="px-3 py-2.5">Price change</th>
                    <th className="px-3 py-2.5">Save</th>
                  </tr>
                </thead>
                <tbody>
                  {existingVariants.map((v) => (
                    <VariantEditor
                      key={v.id}
                      variant={v}
                      onDeleted={existingVariants.length > 1 ? () => setExistingVariants((prev) => prev.filter((row) => row.id !== v.id)) : undefined}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-inkSoft">No variants yet.</p>
          )}
          <div className="border-t border-line pt-3.5">
            <span className="mb-2 block text-[13px] font-bold">Add variant</span>
            <VariantRowsEditor rows={newVariants} onChange={setNewVariants} minRows={0} />
          </div>
        </>
      }
    />
  );
}
