"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import CouponForm, { type CouponInitial } from "@/components/admin/CouponForm";

export default function EditCouponPage() {
  const params = useParams<{ id: string }>();
  const [coupon, setCoupon] = useState<CouponInitial | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/admin/coupons/${params.id}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load this coupon.");
        return res.json();
      })
      .then((data: { coupon: CouponInitial }) => setCoupon(data.coupon))
      .catch((err) => setLoadError(err instanceof Error ? err.message : "Something went wrong."));
  }, [params.id]);

  const save = async (payload: Record<string, unknown>) => {
    try {
      const res = await fetch(`/api/admin/coupons/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        return body.error ?? "Could not save changes.";
      }
      return null;
    } catch {
      return "Something went wrong.";
    }
  };

  if (loadError) return <p className="text-sm text-maroon">{loadError}</p>;
  if (!coupon) return <p className="text-sm text-inkSoft">Loading...</p>;

  return <CouponForm title="Edit coupon" isEdit initial={coupon} idleLabel="Save coupon" onSubmit={save} />;
}
