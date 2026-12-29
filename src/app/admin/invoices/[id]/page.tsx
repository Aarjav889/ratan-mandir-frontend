"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import PageHeader from "@/components/admin/PageHeader";
import { btnGhost, btnPrimary, cardCls, tdCls, thCls } from "@/components/admin/ui";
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
  const rates = Array.from(new Set(d.taxGroups.map((g) => g.rate)));
  const rateText = rates.length === 1 ? `${rates[0]}%` : "";
  const half = rates.length === 1 ? `${rates[0] / 2}%` : "";
  const taxOf = (l: Line, share: number) => l.tax * share;
  const colHead = d.isInterState ? [`IGST ${rateText}`.trim()] : [`CGST ${half}`.trim(), `SGST ${half}`.trim()];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={`Invoice ${d.invoiceNumber}`}
        subtitle={`Issued ${new Date(d.issuedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} for order ${d.orderNumber ? `#${d.orderNumber}` : d.orderId}`}
        actions={
          <>
            <Link href="/admin/invoices" className={btnGhost}>Back</Link>
            <a href={`/api/admin/invoices/${invoice.id}/pdf`} target="_blank" rel="noreferrer" className={btnGhost}>View PDF</a>
            <a href={`/api/admin/invoices/${invoice.id}/pdf?download=1`} className={btnPrimary}>Download PDF</a>
          </>
        }
      />

      {noHsn && (
        <p className="max-w-[900px] rounded-[10px] border border-gold/50 bg-ivoryDeep p-3 text-xs text-ink">
          Some items on this invoice have no HSN code, because it wasn&apos;t set on the product when this invoice was issued. Set HSN codes under Products → Edit so future invoices include them.
        </p>
      )}

      <section className={`${cardCls} flex max-w-[900px] flex-col gap-3.5 overflow-x-auto`}>
        <h2 className="font-marcellus text-xl font-normal">Tax invoice</h2>
        <div className="flex flex-wrap gap-3.5 text-sm">
          <div className="flex-[1_1_220px]">
            <strong>Sold by</strong>
            <div className="text-inkSoft">
              {d.seller.tradeName}
              {d.seller.addressLines.map((l) => <div key={l}>{l}</div>)}
              <div>GSTIN {d.seller.gstin}</div>
            </div>
          </div>
          <div className="flex-[1_1_220px]">
            <strong>Billed and shipped to</strong>
            <div className="text-inkSoft">
              {d.buyer.name}
              {d.buyer.addressLines.map((l) => <div key={l}>{l}</div>)}
              {d.buyer.gstin && <div>GSTIN {d.buyer.gstin}</div>}
            </div>
          </div>
          <div className="flex-[1_1_220px]">
            <strong>Supply</strong>
            <div className="text-inkSoft">
              <div>Place: {d.placeOfSupply.stateName}</div>
              <div>Type: {d.isInterState ? "IGST" : "CGST + SGST"}</div>
              <div className="break-all">Payment: {d.payment.transactionId ?? d.payment.method}</div>
              {d.couponCode && <div>Coupon: {d.couponCode}</div>}
            </div>
          </div>
        </div>

        <table className="w-full min-w-[560px] border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              {["Item", "HSN", "Qty", "Taxable", ...colHead].map((h) => <th key={h} scope="col" className={thCls}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {d.lines.map((l, i) => (
              <tr key={i}>
                <td className={tdCls}>{l.name}</td>
                <td className={tdCls}>{l.hsn ?? "-"}</td>
                <td className={tdCls}>{l.qty}</td>
                <td className={tdCls}>{inr(l.taxable)}</td>
                {d.isInterState ? (
                  <td className={tdCls}>{inr(l.tax)}</td>
                ) : (
                  <>
                    <td className={tdCls}>{inr(taxOf(l, 0.5))}</td>
                    <td className={tdCls}>{inr(taxOf(l, 0.5))}</td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="self-end text-xl font-extrabold">Total {inr(d.totals.grandTotal)}</div>
        <p className="text-xs text-inkSoft">{d.amountInWords}</p>
      </section>
    </div>
  );
}
