"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { formatInrPrecise as formatInr } from "@/lib/format";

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

const inputClass =
  "rounded-card border border-line bg-card px-3 py-2 font-mulish text-sm text-ink outline-none focus:border-gold";
const btn =
  "rounded-card border border-gold/60 bg-card px-3 py-2 font-mulish text-xs font-semibold text-maroon transition-colors hover:border-gold disabled:opacity-50";

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

export default function AdminInvoicesPage() {
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [data, setData] = useState<ListResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-marcellus text-2xl text-maroonDeep">Tax invoices</h1>
        <div className="flex gap-2">
          <button type="button" className={btn} onClick={exportCsv} disabled={!data || data.invoices.length === 0}>
            Export CSV
          </button>
          <button type="button" className={btn} onClick={backfill} disabled={busy}>
            {busy ? "Working..." : "Create missing invoices"}
          </button>
        </div>
      </div>

      <form
        className="mb-5 flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
      >
        <label className="flex flex-col gap-1 font-mulish text-xs font-semibold text-inkSoft">
          Search
          <input className={inputClass} placeholder="Invoice no, order ID or customer" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1 font-mulish text-xs font-semibold text-inkSoft">
          From
          <input type="date" className={inputClass} value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1 font-mulish text-xs font-semibold text-inkSoft">
          To
          <input type="date" className={inputClass} value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <button type="submit" className="rounded-card bg-maroon px-4 py-2 font-mulish text-sm font-bold text-ivory shadow-soft hover:bg-maroonDeep">
          Search
        </button>
      </form>

      {note && <p className="mb-3 font-mulish text-sm text-inkSoft">{note}</p>}
      {error && <p className="text-sm text-maroon">{error}</p>}
      {!error && !data && <p className="text-sm text-inkSoft">Loading...</p>}

      {data && data.totals.count > 0 && (
        <div className="mb-4 grid gap-3 sm:grid-cols-4">
          {[
            ["Invoices", String(data.totals.count)],
            ["Taxable value", formatInr(data.totals.taxable)],
            ["GST collected", formatInr(data.totals.tax)],
            ["Invoice total", formatInr(data.totals.total)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-card border border-line bg-card p-4 shadow-soft">
              <p className="font-mulish text-[11px] font-semibold uppercase tracking-wide text-inkSoft">{label}</p>
              <p className="mt-1 font-marcellus text-xl text-maroonDeep">{value}</p>
            </div>
          ))}
        </div>
      )}

      {data && data.invoices.length === 0 && (
        <p className="font-mulish text-sm text-inkSoft">
          No invoices found. An invoice is created automatically when an order is paid. For orders paid before this
          feature existed, use <strong>Create missing invoices</strong>.
        </p>
      )}

      {data && data.invoices.length > 0 && (
        <div className="overflow-x-auto rounded-card border border-line bg-card shadow-soft">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-line text-xs font-semibold uppercase tracking-wide text-inkSoft">
                <th className="px-4 py-3">Invoice no</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Place of supply</th>
                <th className="px-4 py-3 text-right">Taxable</th>
                <th className="px-4 py-3 text-right">GST</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {data.invoices.map((i) => (
                <tr key={i.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3 font-mulish text-sm font-bold text-ink">
                    <Link href={`/admin/invoices/${i.id}`} className="hover:text-maroon hover:underline">
                      {i.invoiceNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-mulish text-sm text-inkSoft">{fmtDate(i.issuedAt)}</td>
                  <td className="px-4 py-3 font-mulish text-xs text-inkSoft">
                    <Link href={`/admin/orders/${i.orderId}`} className="hover:text-maroon hover:underline">
                      #{i.order.orderNumber}
                    </Link>
                    <span className="ml-2 rounded-full bg-ivoryDeep px-2 py-0.5 text-[10px] font-bold">{i.order.status}</span>
                  </td>
                  <td className="px-4 py-3 font-mulish text-sm text-ink">{i.buyerName}</td>
                  <td className="px-4 py-3 font-mulish text-sm text-inkSoft">
                    {i.placeOfSupply || "-"}
                    <span className="ml-1 text-[10px]">({i.isInterState ? "IGST" : "CGST+SGST"})</span>
                  </td>
                  <td className="px-4 py-3 text-right font-mulish text-sm text-ink">{formatInr(i.taxableValue)}</td>
                  <td className="px-4 py-3 text-right font-mulish text-sm text-ink">{formatInr(i.taxAmount)}</td>
                  <td className="px-4 py-3 text-right font-mulish text-sm font-bold text-ink">{formatInr(i.grandTotal)}</td>
                  <td className="px-4 py-3">
                    <a
                      href={`/api/admin/invoices/${i.id}/pdf?download=1`}
                      className="font-mulish text-xs font-bold text-maroon underline underline-offset-4"
                    >
                      PDF
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
