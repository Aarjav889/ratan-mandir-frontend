"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/components/admin/PageHeader";
import Panel from "@/components/admin/Panel";
import { BarRows } from "@/components/admin/Charts";
import { btnGhost, cardCls, inputCls, tdCls, thCls } from "@/components/admin/ui";
import { formatInr } from "@/lib/format";

interface Report {
  days: number;
  invoiceTotal: number;
  taxableValue: number;
  gstTotal: number;
  igst: number;
  cgstSgst: number;
  repeatPercent: number;
  monthlySales: { label: string; total: number }[];
  salesByState: { state: string; total: number }[];
  topCustomers: { name: string; orders: number; spent: number; lastOrderAt: string }[];
  couponResults: { code: string; used: number; discountGiven: number; sales: number }[];
}

const RANGES = [
  { d: 7, l: "Last 7 days" },
  { d: 30, l: "Last 30 days" },
  { d: 90, l: "Last 90 days" },
  { d: 365, l: "Last year" },
];

const lakh = (v: number) => (v >= 100000 ? `₹${(v / 100000).toFixed(2)}L` : formatInr(v));

function MonthlyChart({ data }: { data: { label: string; total: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.total));
  const W = 620;
  const H = 250;
  const bw = 56;
  const gap = (W - data.length * bw) / (data.length + 1);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Monthly sales: ${data.map((d) => `${d.label} ${lakh(d.total)}`).join(", ")}`} className="h-auto w-full text-xs">
      {data.map((d, i) => {
        const h = (d.total / max) * 170;
        const x = gap + i * (bw + gap);
        return (
          <g key={d.label}>
            <rect x={x} y={200 - h} width={bw} height={h} rx="6" fill={i === data.length - 1 ? "#7A1620" : "#C9A24B"} />
            <text x={x + bw / 2} y={192 - h} textAnchor="middle" fill="#3B2A20" style={{ font: "700 12px Mulish, sans-serif" }}>{lakh(d.total)}</text>
            <text x={x + bw / 2} y={226} textAnchor="middle" fill="#6B5744">{d.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default function AdminReportsPage() {
  const [days, setDays] = useState(30);
  const [r, setR] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setR(null);
    setError(null);
    fetch(`/api/admin/reports?days=${days}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load reports.");
        return res.json();
      })
      .then(setR)
      .catch((e) => setError(e instanceof Error ? e.message : "Something went wrong."));
  }, [days]);

  const download = () => {
    if (!r) return;
    const rows: (string | number)[][] = [
      ["Report", `Last ${r.days} days`],
      ["Invoice total", r.invoiceTotal],
      ["Taxable value", r.taxableValue],
      ["GST collected", r.gstTotal],
      ["IGST", r.igst],
      ["CGST+SGST", r.cgstSgst],
      [],
      ["State", "Sales"],
      ...r.salesByState.map((s) => [s.state, s.total]),
    ];
    const csv = rows.map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "report-for-ca.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const tiles = r && [
    { label: "Invoice total", value: formatInr(r.invoiceTotal), note: "GST included", cls: "text-inkSoft" },
    { label: "Taxable value", value: formatInr(r.taxableValue), note: "Before GST", cls: "text-inkSoft" },
    { label: "GST collected", value: formatInr(r.gstTotal), note: `IGST ${formatInr(r.igst)} · CGST+SGST ${formatInr(r.cgstSgst)}`, cls: "text-inkSoft" },
    { label: "Repeat customers", value: `${r.repeatPercent}%`, note: "Of all buyers", cls: "text-inkSoft" },
  ];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Reports & customers"
        subtitle={`Last ${days} days unless marked`}
        actions={
          <>
            <select aria-label="Period" value={days} onChange={(e) => setDays(Number(e.target.value))} className={inputCls}>
              {RANGES.map((x) => <option key={x.d} value={x.d}>{x.l}</option>)}
            </select>
            <button type="button" onClick={download} disabled={!r} className={btnGhost}>Download for CA (CSV)</button>
          </>
        }
      />
      {error && <p className="text-sm text-maroon">{error}</p>}
      {!r && !error && <p className="text-sm text-inkSoft">Loading...</p>}
      {r && tiles && (
        <>
          <section className="grid gap-3.5 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
            {tiles.map((t) => (
              <div key={t.label} className={`${cardCls} !p-4`}>
                <div className="text-[13px] font-bold text-inkSoft">{t.label}</div>
                <div className="text-[26px] font-extrabold">{t.value}</div>
                <div className={`text-xs font-bold ${t.cls}`}>{t.note}</div>
              </div>
            ))}
          </section>

          <div className="flex flex-wrap gap-4">
            <Panel title="Monthly sales" subtitle="Current month is shown so far" className="flex-[1_1_420px]">
              <MonthlyChart data={r.monthlySales} />
            </Panel>
            <Panel title="Sales by state" className="flex-[1_1_320px]">
              {r.salesByState.length ? <BarRows rows={r.salesByState.map((s) => ({ label: s.state, value: s.total }))} /> : <p className="text-sm text-inkSoft">No paid sales in this period.</p>}
            </Panel>
          </div>

          <div className="flex flex-wrap gap-4">
            <Panel title="Top customers" className="flex-[1_1_420px] overflow-x-auto">
              <table className="w-full border-separate border-spacing-0 text-sm">
                <thead><tr>{["Customer", "Orders", "Spent", "Last order"].map((h) => <th key={h} scope="col" className={thCls}>{h}</th>)}</tr></thead>
                <tbody>
                  {r.topCustomers.map((c) => (
                    <tr key={c.name + c.lastOrderAt}>
                      <td className={tdCls}>{c.name}</td>
                      <td className={tdCls}>{c.orders}</td>
                      <td className={tdCls}>{formatInr(c.spent)}</td>
                      <td className={tdCls}>{new Date(c.lastOrderAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {r.topCustomers.length === 0 && <p className="pt-3 text-sm text-inkSoft">No customer orders in this period.</p>}
            </Panel>
            <Panel title="Coupon results" className="flex-[1_1_420px] overflow-x-auto">
              <table className="w-full border-separate border-spacing-0 text-sm">
                <thead><tr>{["Coupon", "Used", "Discount given", "Sales"].map((h) => <th key={h} scope="col" className={thCls}>{h}</th>)}</tr></thead>
                <tbody>
                  {r.couponResults.map((c) => (
                    <tr key={c.code}>
                      <td className={tdCls}>{c.code}</td>
                      <td className={tdCls}>{c.used}</td>
                      <td className={tdCls}>{formatInr(c.discountGiven)}</td>
                      <td className={tdCls}>{formatInr(c.sales)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {r.couponResults.length === 0 && <p className="pt-3 text-sm text-inkSoft">No coupons used in this period.</p>}
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
