"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/admin/PageHeader";
import { btnGhost, btnPrimary, cardCls, inputCls, tdCls, thCls } from "@/components/admin/ui";
import { formatInr } from "@/lib/format";

interface InvoiceRow {
  id: string;
  invoiceNumber: string;
  issuedAt: string;
  orderId: string;
  buyerName: string;
  placeOfSupply: string;
  isInterState: boolean;
  taxableValue: string;
  taxAmount: string;
  grandTotal: string;
  order: { status: string; orderNumber: number };
}

interface ListResponse {
  invoices: InvoiceRow[];
  totals: { count: number; taxable: number; tax: number; total: number };
}

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export default function AdminInvoicesPage() {
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [data, setData] = useState<ListResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [missing, setMissing] = useState(0);

  const load = useCallback(() => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    setError(null);
    fetch(`/api/admin/invoices?${params}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load invoices.");
        return res.json();
      })
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "Something went wrong."));
  }, [q, from, to]);

  useEffect(() => {
    fetch("/api/admin/dashboard?period=30d")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { needsAction?: { missingInvoices: number } } | null) => setMissing(d?.needsAction?.missingInvoices ?? 0))
      .catch(() => setMissing(0));
  }, [data]);

  useEffect(() => {
    load();
    // Reload when the date filters change; text search runs on the button/Enter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to]);

  const backfill = async () => {
    if (!window.confirm("Create invoices for every paid order that doesn't have one yet? Numbers are given oldest order first.")) return;
    setBusy(true);
    setNote(null);
    const res = await fetch("/api/admin/invoices/backfill", { method: "POST" });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    setNote(
      res.ok
        ? `${body.issued} invoice(s) created.` +
            (body.skipped?.length
              ? ` ${body.skipped.length} order(s) skipped: ${body.skipped.map((s: { orderId: string; reason: string }) => `${s.orderId.slice(-8)} (${s.reason})`).join("; ")}`
              : "")
        : body.error ?? "Could not create invoices."
    );
    load();
  };

  const exportCsv = () => {
    if (!data) return;
    const header = ["Invoice no", "Date", "Order no", "Customer", "Place of supply", "Type", "Taxable value", "GST", "Total"];
    const rows = data.invoices.map((i) => [
      i.invoiceNumber,
      new Date(i.issuedAt).toISOString().slice(0, 10),
      i.order.orderNumber,
      i.buyerName,
      i.placeOfSupply,
      i.isInterState ? "IGST" : "CGST+SGST",
      i.taxableValue,
      i.taxAmount,
      i.grandTotal,
    ]);
    const csv = [header, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "tax-invoices.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const tiles = [
    { label: "Invoices", value: String(data?.totals.count ?? 0), note: missing ? `${missing} orders still missing` : "All paid orders have one" },
    { label: "Taxable value", value: formatInr(data?.totals.taxable ?? 0), note: "Before GST" },
    { label: "GST collected", value: formatInr(data?.totals.tax ?? 0), note: "Included in price" },
    { label: "Invoice total", value: formatInr(data?.totals.total ?? 0), note: "Matches paid orders" },
  ];
  const label = "flex flex-col gap-1 text-xs font-bold text-inkSoft";

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Invoices & GST"
        subtitle="Tax invoices for paid orders"
        actions={
          <>
            <button type="button" onClick={exportCsv} disabled={!data} className={btnGhost}>Export CSV</button>
            <button type="button" onClick={backfill} disabled={busy} className={btnPrimary}>
              {busy ? "Creating..." : missing ? `Create ${missing} missing invoices` : "Create missing invoices"}
            </button>
          </>
        }
      />

      <section className="grid gap-3.5 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
        {tiles.map((t) => (
          <div key={t.label} className={`${cardCls} !p-4`}>
            <div className="text-[13px] font-bold text-inkSoft">{t.label}</div>
            <div className="text-[26px] font-extrabold">{t.value}</div>
            <div className="text-xs font-bold text-inkSoft">{t.note}</div>
          </div>
        ))}
      </section>

      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
      >
        <label className={`${label} flex-[1_1_260px]`}>Search
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Invoice no, order no or customer" className={`${inputCls} font-normal`} />
        </label>
        <label className={label}>From<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={`${inputCls} font-normal`} /></label>
        <label className={label}>To<input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={`${inputCls} font-normal`} /></label>
        <button type="submit" className={btnGhost}>Search</button>
      </form>

      {note && <p role="status" className="text-sm text-inkSoft">{note}</p>}
      {error && <p className="text-sm text-maroon">{error}</p>}
      {!error && !data && <p className="text-sm text-inkSoft">Loading...</p>}

      {data && (
        <section className={`${cardCls} overflow-x-auto`}>
          <table className="w-full min-w-[720px] border-separate border-spacing-0 text-sm">
            <thead><tr>{["Invoice no", "Date", "Order", "Customer", "State and tax type", "Total", "File"].map((h) => <th key={h} scope="col" className={thCls}>{h}</th>)}</tr></thead>
            <tbody>
              {data.invoices.map((i) => (
                <tr key={i.id}>
                  <td className={tdCls}><Link href={`/admin/invoices/${i.id}`} className="font-bold text-maroon hover:underline">{i.invoiceNumber}</Link></td>
                  <td className={tdCls}>{fmtDate(i.issuedAt)}</td>
                  <td className={tdCls}>#{i.order.orderNumber}</td>
                  <td className={tdCls}>{i.buyerName}</td>
                  <td className={tdCls}>{i.placeOfSupply} · {i.isInterState ? "IGST" : "CGST+SGST"}</td>
                  <td className={tdCls}>{formatInr(i.grandTotal)}</td>
                  <td className={tdCls}><Link href={`/admin/invoices/${i.id}`} className="font-bold text-maroon hover:underline">View</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.invoices.length === 0 && <p className="pt-3 text-sm text-inkSoft">No invoices found.</p>}
        </section>
      )}
    </div>
  );
}
