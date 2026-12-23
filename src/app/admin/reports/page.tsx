"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/components/admin/PageHeader";
import Panel from "@/components/admin/Panel";
import StatCard from "@/components/admin/StatCard";
import { BarRows } from "@/components/admin/Charts";
import { formatInr } from "@/lib/format";

interface Report {
  days: number;
  revenue: number;
  orders: number;
  paidOrders: number;
  cancelledOrders: number;
  avgOrder: number;
  discounts: number;
  newCustomers: number;
  repeatCustomers: number;
  totalBuyers: number;
  gst: { invoices: number; taxableValue: number; taxAmount: number };
  topProducts: { name: string; sold: number; revenue: number }[];
  byCategory: { category: string; total: number }[];
}

const RANGES = [{ d: 7, l: "7 days" }, { d: 30, l: "30 days" }, { d: 90, l: "90 days" }, { d: 365, l: "1 year" }];

export default function AdminReportsPage() {
  const [days, setDays] = useState(30);
  const [r, setR] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setR(null);
    fetch(`/api/admin/reports?days=${days}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load reports.");
        return res.json();
      })
      .then(setR)
      .catch((e) => setError(e instanceof Error ? e.message : "Something went wrong."));
  }, [days]);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Reports & customers"
        subtitle={`Last ${days} days`}
        actions={
          <div className="flex gap-0.5 rounded-[10px] border border-line bg-card p-1" role="group" aria-label="Period">
            {RANGES.map((x) => (
              <button
                key={x.d}
                type="button"
                aria-pressed={x.d === days}
                onClick={() => setDays(x.d)}
                className={`min-h-[44px] rounded-lg px-3.5 text-[13px] ${x.d === days ? "bg-maroon font-extrabold text-ivory" : "font-semibold text-inkSoft"}`}
              >
                {x.l}
              </button>
            ))}
          </div>
        }
      />
      {error && <p className="text-sm text-maroon">{error}</p>}
      {!r && !error && <p className="text-sm text-inkSoft">Loading...</p>}
      {r && (
        <>
          <section className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
            <StatCard label="Revenue" value={formatInr(r.revenue)} />
            <StatCard label="Paid orders" value={`${r.paidOrders} of ${r.orders}`} />
            <StatCard label="Average paid order" value={formatInr(r.avgOrder)} />
            <StatCard label="Discounts given" value={formatInr(r.discounts)} />
          </section>
          <div className="flex flex-wrap gap-4">
            <Panel title="Sales by category" className="flex-[1_1_420px]">
              {r.byCategory.length ? <BarRows rows={r.byCategory.map((c) => ({ label: c.category.replace(/_/g, " ").toLowerCase().replace(/^\w/, (m) => m.toUpperCase()), value: c.total }))} /> : <p className="text-sm text-inkSoft">No paid sales.</p>}
            </Panel>
            <Panel title="Customers" className="flex-[1_1_320px]">
              <dl className="flex flex-col gap-3 text-sm">
                <div className="flex justify-between"><dt>New customers</dt><dd className="font-bold">{r.newCustomers}</dd></div>
                <div className="flex justify-between"><dt>Buyers (all time)</dt><dd className="font-bold">{r.totalBuyers}</dd></div>
                <div className="flex justify-between"><dt>Repeat buyers</dt><dd className="font-bold">{r.repeatCustomers}</dd></div>
                <div className="flex justify-between"><dt>Cancelled orders</dt><dd className="font-bold">{r.cancelledOrders}</dd></div>
              </dl>
            </Panel>
          </div>
          <div className="flex flex-wrap gap-4">
            <Panel title="Top products" className="flex-[1_1_420px] overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead><tr className="border-b border-line text-xs font-bold text-inkSoft"><th scope="col" className="py-2.5 pr-3">Product</th><th scope="col" className="px-3 py-2.5">Sold</th><th scope="col" className="py-2.5 pl-3">Revenue</th></tr></thead>
                <tbody>
                  {r.topProducts.map((p) => (
                    <tr key={p.name} className="border-b border-ivoryDeep last:border-0"><th scope="row" className="py-2.5 pr-3 font-normal">{p.name}</th><td className="px-3 py-2.5">{p.sold}</td><td className="py-2.5 pl-3">{formatInr(p.revenue)}</td></tr>
                  ))}
                </tbody>
              </table>
              {r.topProducts.length === 0 && <p className="text-sm text-inkSoft">No paid sales.</p>}
            </Panel>
            <Panel title="GST invoices" className="flex-[1_1_320px]">
              <dl className="flex flex-col gap-3 text-sm">
                <div className="flex justify-between"><dt>Invoices issued</dt><dd className="font-bold">{r.gst.invoices}</dd></div>
                <div className="flex justify-between"><dt>Taxable value</dt><dd className="font-bold">{formatInr(r.gst.taxableValue)}</dd></div>
                <div className="flex justify-between"><dt>GST collected</dt><dd className="font-bold">{formatInr(r.gst.taxAmount)}</dd></div>
              </dl>
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
