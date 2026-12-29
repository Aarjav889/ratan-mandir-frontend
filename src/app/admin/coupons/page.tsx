"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import CouponActiveToggle from "@/components/admin/CouponActiveToggle";
import PageHeader from "@/components/admin/PageHeader";
import { btnPrimary, cardCls, pillBase, pillTone, tdCls, thCls } from "@/components/admin/ui";
import { formatInr } from "@/lib/format";

function offerText(c: CouponView): string {
  switch (c.type) {
    case "PERCENT": return `${c.discountPercent}% off`;
    case "FLAT": return `${formatInr(c.discountFlat ?? 0)} off`;
    case "BUY_X_GET_Y": return `Buy ${c.buyQty}, get ${c.getQty} free`;
    case "FREE_GIFT": return `Free gift at ${c.minItems}+ items`;
  }
}

interface CouponView {
  id: string;
  code: string;
  description: string | null;
  type: "PERCENT" | "FLAT" | "BUY_X_GET_Y" | "FREE_GIFT";
  discountPercent: number;
  discountFlat: string | null;
  buyQty: number | null;
  getQty: number | null;
  minItems: number | null;
  productIds: string[];
  categories: string[];
  minOrderValue: string | null;
  isActive: boolean;
  expiresAt: string | null;
  createdAt: string;
  usedCount: number;
  discountGiven: number;
  salesWithCoupon: number;
}

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<CouponView[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/coupons")
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load coupons.");
        return res.json();
      })
      .then((data: { coupons: CouponView[] }) => setCoupons(data.coupons))
      .catch((err) => setError(err instanceof Error ? err.message : "Something went wrong."));
  }, []);

  const now = Date.now();
  const list = coupons ?? [];
  const ended = (c: CouponView) => !!c.expiresAt && new Date(c.expiresAt).getTime() < now;
  const live = list.filter((c) => c.isActive && !ended(c));
  const endsThisWeek = live.filter((c) => c.expiresAt && new Date(c.expiresAt).getTime() < now + 7 * 86400000).length;
  const tiles = [
    { label: "Active coupons", value: String(live.length), note: `${endsThisWeek} ends this week` },
    { label: "Times used", value: String(list.reduce((s, c) => s + c.usedCount, 0)), note: "Paid orders" },
    { label: "Discount given", value: formatInr(list.reduce((s, c) => s + c.discountGiven, 0)), note: "All time" },
    { label: "Sales with coupons", value: formatInr(list.reduce((s, c) => s + c.salesWithCoupon, 0)), note: "All time" },
  ];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Coupons" subtitle="Offers and how well they work" actions={<Link href="/admin/coupons/new" className={btnPrimary}>+ Add coupon</Link>} />

      <section className="grid gap-3.5 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
        {tiles.map((t) => (
          <div key={t.label} className={`${cardCls} !p-4`}>
            <div className="text-[13px] font-bold text-inkSoft">{t.label}</div>
            <div className="text-[26px] font-extrabold">{t.value}</div>
            <div className="text-xs font-bold text-inkSoft">{t.note}</div>
          </div>
        ))}
      </section>

      {error && <p className="text-sm text-maroon">{error}</p>}
      {!error && coupons === null && <p className="text-sm text-inkSoft">Loading...</p>}

      {coupons && (
        <section className={`${cardCls} overflow-x-auto`}>
          <table className="w-full min-w-[720px] border-separate border-spacing-0 text-sm">
            <thead><tr>{["Code", "Offer", "Minimum order", "Ends", "Used", "Status", "Action"].map((h) => <th key={h} scope="col" className={thCls}>{h}</th>)}</tr></thead>
            <tbody>
              {coupons.map((c) => {
                const isEnded = ended(c);
                return (
                  <tr key={c.id}>
                    <td className={tdCls}><strong>{c.code}</strong></td>
                    <td className={tdCls}>{offerText(c)}</td>
                    <td className={tdCls}>{c.minOrderValue ? formatInr(c.minOrderValue) : "—"}</td>
                    <td className={tdCls}>{c.expiresAt ? new Date(c.expiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "Never"}</td>
                    <td className={tdCls}>{c.usedCount}</td>
                    <td className={tdCls}>
                      {isEnded ? <span className={`${pillBase} ${pillTone.grey}`}>Ended</span> : (
                        <span className="inline-flex items-center gap-2"><span className={`${pillBase} ${c.isActive ? pillTone.green : pillTone.grey}`}>{c.isActive ? "Active" : "Paused"}</span><CouponActiveToggle couponId={c.id} isActive={c.isActive} /></span>
                      )}
                    </td>
                    <td className={tdCls}><Link href={`/admin/coupons/${c.id}/edit`} className="font-bold text-maroon hover:underline">Edit</Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {coupons.length === 0 && <p className="pt-3 text-sm text-inkSoft">No coupons yet.</p>}
        </section>
      )}
    </div>
  );
}
