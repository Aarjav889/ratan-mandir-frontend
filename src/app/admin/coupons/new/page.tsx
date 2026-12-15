"use client";

import { useRouter } from "next/navigation";
import CouponForm from "@/components/admin/CouponForm";

export default function NewCouponPage() {
  const router = useRouter();

  const create = async (payload: Record<string, unknown>) => {
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        return body.error ?? "Could not create coupon.";
      }
      router.push("/admin/coupons");
      return null;
    } catch {
      return "Something went wrong.";
    }
  };

  return (
    <div>
      <h1 className="mb-6 font-marcellus text-2xl text-maroonDeep">Add Coupon</h1>
      <CouponForm isEdit={false} idleLabel="Create Coupon" onSubmit={create} />
    </div>
  );
}
