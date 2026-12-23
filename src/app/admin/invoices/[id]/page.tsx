"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { formatInrPrecise as inr } from "@/lib/format";

interface Line {
  name: string;
  hsn: string | null;
  qty: number;
  gstRate: number;
  rate: number;
  discount: number;
  taxable: number;
  tax: number;
  total: number;
}

interface InvoiceData {
  invoiceNumber: string;
  issuedAt: string;
  orderId: string;
  orderNumber?: number;
  paymentStatus: string;
  seller: { tradeName: string; registeredName: string; addressLines: string[]; gstin: string; stateName: string; stateCode: string };
  buyer: { name: string; addressLines: string[]; gstin: string | null; phone: string | null; email: string | null };
  shipTo: { name: string; addressLines: string[] };
  placeOfSupply: { stateName: string; stateCode: string | null };
  isInterState: boolean;
  reverseCharge: string;
  lines: Line[];
  taxGroups: { rate: number; taxable: number; cgst: number; sgst: number; igst: number }[];
  totals: {
    subtotal: number;
    discount: number;
    shipping: number;
    taxableTotal: number;
    taxTotal: number;
    roundOff: number;
    grandTotal: number;
  };
  amountInWords: string;
  payment: { method: string; transactionId: string | null };
  couponCode: string | null;
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[14px] border border-line bg-card p-5">
      <h2 className="mb-2 font-mulish text-xs font-bold uppercase tracking-wide text-inkSoft">{title}</h2>
      <div className="font-mulish text-sm leading-relaxed text-ink">{children}</div>
    </div>
  );
}

export default function AdminInvoiceDetailPage() {
  const params = useParams<{ id: string }>();
  const [invoice, setInvoice] = useState<{ id: string; data: InvoiceData } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/admin/invoices/${params.id}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load this invoice.");
        return res.json();
      })
      .then((d: { invoice: { id: string; data: InvoiceData } }) => setInvoice(d.invoice))
      .catch((err) => setError(err instanceof Error ? err.message : "Something went wrong."));
  }, [params.id]);

  if (error) return <p className="text-sm text-maroon">{error}</p>;
  if (!invoice) return <p className="text-sm text-inkSoft">Loading...</p>;
  const d = invoice.data;
  const noHsn = d.lines.some((l) => !l.hsn);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/invoices" className="font-mulish text-xs text-inkSoft hover:text-maroon">
            ← All invoices
          </Link>
          <h1 className="font-marcellus text-3xl text-maroonDeep">{d.invoiceNumber}</h1>
          <p className="font-mulish text-xs text-inkSoft">
            Issued {new Date(d.issuedAt).toLocaleString("en-IN")} ·{" "}
            <Link href={`/admin/orders/${d.orderId}`} className="underline hover:text-maroon">
              Order {d.orderNumber ? `#${d.orderNumber}` : d.orderId}
            </Link>
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href={`/api/admin/invoices/${invoice.id}/pdf`}
            target="_blank"
            rel="noreferrer"
            className="rounded-card border border-gold/60 bg-card px-4 py-2 font-mulish text-sm font-bold text-maroon hover:border-gold"
          >
            View PDF
          </a>
          <a
            href={`/api/admin/invoices/${invoice.id}/pdf?download=1`}
            className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-maroon px-[18px] text-sm font-extrabold text-ivory hover:bg-maroonDeep"
          >
            Download PDF
          </a>
        </div>
      </div>

      {noHsn && (
        <p className="mb-4 rounded-card border border-gold/50 bg-ivoryDeep p-3 font-mulish text-xs text-ink">
          Some items on this invoice have no HSN code, because it wasn&apos;t set on the product when this invoice was
          issued. Set HSN codes under Products → Edit so future invoices include them.
        </p>
      )}

      <div className="mb-5 grid gap-4 md:grid-cols-3">
        <Block title="Seller">
          <p className="font-bold">{d.seller.tradeName}</p>
          {d.seller.addressLines.map((l) => (
            <p key={l}>{l}</p>
          ))}
          <p>GSTIN: {d.seller.gstin}</p>
          <p>State: {d.seller.stateName} ({d.seller.stateCode})</p>
        </Block>
        <Block title="Bill to">
          <p className="font-bold">{d.buyer.name}</p>
          {d.buyer.addressLines.map((l) => (
            <p key={l}>{l}</p>
          ))}
          {d.buyer.gstin && <p>GSTIN: {d.buyer.gstin}</p>}
          <p>{[d.buyer.phone, d.buyer.email].filter(Boolean).join(" / ")}</p>
        </Block>
        <Block title="Supply & payment">
          <p>
            Place of supply: {d.placeOfSupply.stateName}
            {d.placeOfSupply.stateCode ? ` (${d.placeOfSupply.stateCode})` : ""}
          </p>
          <p>Tax type: {d.isInterState ? "IGST (inter-state)" : "CGST + SGST (intra-state)"}</p>
          <p>Reverse charge: {d.reverseCharge}</p>
          <p>Payment: {d.paymentStatus} · {d.payment.method}</p>
          <p className="break-all">Transaction ID: {d.payment.transactionId ?? "-"}</p>
          {d.couponCode && <p>Coupon: {d.couponCode}</p>}
        </Block>
      </div>

      <div className="mb-5 overflow-x-auto rounded-[14px] border border-line bg-card">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-line text-xs font-semibold uppercase tracking-wide text-inkSoft">
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">HSN</th>
              <th className="px-4 py-3 text-right">Qty</th>
              <th className="px-4 py-3 text-right">Rate</th>
              <th className="px-4 py-3 text-right">Discount</th>
              <th className="px-4 py-3 text-right">Taxable</th>
              <th className="px-4 py-3 text-right">GST %</th>
              <th className="px-4 py-3 text-right">GST</th>
              <th className="px-4 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {d.lines.map((l, i) => (
              <tr key={i} className="border-b border-line last:border-0 font-mulish text-sm text-ink">
                <td className="px-4 py-3">{l.name}</td>
                <td className="px-4 py-3">{l.hsn ?? "-"}</td>
                <td className="px-4 py-3 text-right">{l.qty}</td>
                <td className="px-4 py-3 text-right">{inr(l.rate)}</td>
                <td className="px-4 py-3 text-right">{inr(l.discount)}</td>
                <td className="px-4 py-3 text-right">{inr(l.taxable)}</td>
                <td className="px-4 py-3 text-right">{l.gstRate}%</td>
                <td className="px-4 py-3 text-right">{inr(l.tax)}</td>
                <td className="px-4 py-3 text-right font-bold">{inr(l.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="ml-auto max-w-sm rounded-[14px] border border-line bg-card p-5 font-mulish text-sm text-ink">
        {[
          ["Subtotal", d.totals.subtotal],
          ["Discount", d.totals.discount],
          ["Shipping / other charges", d.totals.shipping],
          ["Total taxable value", d.totals.taxableTotal],
        ].map(([label, value]) => (
          <div key={label as string} className="flex justify-between py-1">
            <span>{label}</span>
            <span>{inr(value as number)}</span>
          </div>
        ))}
        {d.taxGroups.map((g) =>
          d.isInterState ? (
            <div key={g.rate} className="flex justify-between py-1">
              <span>IGST {g.rate}%</span>
              <span>{inr(g.igst)}</span>
            </div>
          ) : (
            <div key={g.rate}>
              <div className="flex justify-between py-1">
                <span>CGST {g.rate / 2}%</span>
                <span>{inr(g.cgst)}</span>
              </div>
              <div className="flex justify-between py-1">
                <span>SGST {g.rate / 2}%</span>
                <span>{inr(g.sgst)}</span>
              </div>
            </div>
          )
        )}
        <div className="flex justify-between py-1">
          <span>Round off</span>
          <span>{inr(d.totals.roundOff)}</span>
        </div>
        <div className="mt-2 flex justify-between border-t border-gold pt-2 font-bold">
          <span>Grand total</span>
          <span>{inr(d.totals.grandTotal)}</span>
        </div>
        <p className="mt-3 text-xs text-inkSoft">{d.amountInWords}</p>
      </div>
    </div>
  );
}
