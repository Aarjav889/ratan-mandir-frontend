"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/admin/PageHeader";
import Panel from "@/components/admin/Panel";

type Status = "NOT_SHIPPED" | "PICKUP_PENDING" | "IN_TRANSIT" | "OUT_FOR_DELIVERY" | "DELIVERY_FAILED" | "RETURNING" | "DELIVERED";

interface Row {
  id: string;
  orderNumber: number;
  customer: string;
  courier: string | null;
  awb: string | null;
  status: Status;
  note: string | null;
  updatedAt: string;
}

const LABEL: Record<Status, string> = {
  NOT_SHIPPED: "Not shipped yet",
  PICKUP_PENDING: "Waiting for pickup",
  IN_TRANSIT: "In transit",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERY_FAILED: "Delivery failed",
  RETURNING: "Returning",
  DELIVERED: "Delivered",
};

const PILL: Record<Status, string> = {
  NOT_SHIPPED: "bg-[#FDEBD3] text-[#8A4308]",
  PICKUP_PENDING: "bg-[#F6EDCB] text-[#6E5405]",
  IN_TRANSIT: "bg-[#DCE8F7] text-[#1F4A80]",
  OUT_FOR_DELIVERY: "bg-[#DCE8F7] text-[#1F4A80]",
  DELIVERY_FAILED: "bg-[#F6DADA] text-[#8A1C1C]",
  RETURNING: "bg-[#F6DADA] text-[#8A1C1C]",
  DELIVERED: "bg-[#DCF0E2] text-[#1C5E34]",
};

const TILES: { label: string; note: string; keys: Status[] }[] = [
  { label: "Not shipped yet", note: "Paid orders", keys: ["NOT_SHIPPED"] },
  { label: "Waiting for pickup", note: "Booked with courier", keys: ["PICKUP_PENDING"] },
  { label: "In transit", note: "Includes out for delivery", keys: ["IN_TRANSIT", "OUT_FOR_DELIVERY"] },
  { label: "Delivery failed", note: "Check with courier", keys: ["DELIVERY_FAILED"] },
  { label: "Returning (RTO)", note: "Coming back to you", keys: ["RETURNING"] },
  { label: "Delivered", note: "Last 30 days", keys: ["DELIVERED"] },
];

export default function AdminShippingPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("ALL");
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Row | null>(null);

  const load = useCallback(() => {
    const params = new URLSearchParams({ status });
    if (q.trim()) params.set("q", q.trim());
    fetch(`/api/admin/shipping?${params}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load shipping.");
        return res.json();
      })
      .then((d: { rows: Row[]; counts: Record<string, number> }) => {
        setRows(d.rows);
        setCounts(d.counts);
        setError(null);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Something went wrong."));
  }, [q, status]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const save = async (form: FormData) => {
    if (!editing) return;
    const body = {
      courier: String(form.get("courier") ?? "") || null,
      awb: String(form.get("awb") ?? "") || null,
      shippingStatus: String(form.get("shippingStatus") ?? "") || null,
      shippingNote: String(form.get("shippingNote") ?? "") || null,
    };
    const res = await fetch(`/api/admin/shipping/${editing.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      setError("Could not save the shipping update.");
      return;
    }
    setEditing(null);
    load();
  };

  const input = "min-h-[44px] rounded-card border border-line bg-card px-3 text-sm";

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Shipping status"
        subtitle="Courier updates arrive through the tracking webhook; you can also correct a parcel by hand."
        actions={<button type="button" onClick={load} className="min-h-[44px] rounded-card border border-gold/60 bg-card px-4 text-sm font-bold text-maroon">Refresh status</button>}
      />

      <section className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(170px,1fr))]">
        {TILES.map((t) => (
          <div key={t.label} className="rounded-card border border-line bg-card p-4">
            <div className="text-[13px] font-bold text-inkSoft">{t.label}</div>
            <div className="text-3xl font-extrabold">{t.keys.reduce((s, k) => s + (counts[k] ?? 0), 0)}</div>
            <div className="text-xs text-inkSoft">{t.note}</div>
          </div>
        ))}
      </section>

      <div className="flex flex-wrap gap-3">
        <label className="flex flex-col gap-1 text-xs font-bold text-inkSoft">
          Search
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order no, name or AWB" className={input} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-bold text-inkSoft">
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={input}>
            <option value="ALL">All</option>
            {(Object.keys(LABEL) as Status[]).map((s) => (
              <option key={s} value={s}>{LABEL[s]}</option>
            ))}
          </select>
        </label>
      </div>

      {error && <p className="text-sm text-maroon">{error}</p>}
      <Panel className="overflow-x-auto !p-0">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs font-bold text-inkSoft">
              {["Order", "Customer", "Courier", "AWB", "Last update", "Status", ""].map((h) => (
                <th key={h} scope="col" className="px-3 py-3">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows?.map((r) => (
              <tr key={r.id} className="border-b border-ivoryDeep last:border-0">
                <td className="px-3 py-3"><Link href={`/admin/orders/${r.id}`} className="font-semibold text-maroon hover:underline">#{r.orderNumber}</Link></td>
                <td className="px-3 py-3">{r.customer}</td>
                <td className="px-3 py-3">{r.courier ?? "—"}</td>
                <td className="px-3 py-3">{r.awb ?? "—"}</td>
                <td className="px-3 py-3 text-inkSoft">{r.note ? `${r.note}, ` : ""}{new Date(r.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</td>
                <td className="px-3 py-3"><span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${PILL[r.status]}`}>{LABEL[r.status]}</span></td>
                <td className="px-3 py-3"><button type="button" onClick={() => setEditing(r)} className="min-h-[44px] px-2 text-sm font-bold text-maroon hover:underline">Edit</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows && rows.length === 0 && <p className="p-4 text-sm text-inkSoft">No orders match.</p>}
        {!rows && !error && <p className="p-4 text-sm text-inkSoft">Loading...</p>}
      </Panel>

      {editing && (
        <form
          action={save}
          className="flex flex-col gap-3 rounded-card border border-line bg-card p-5"
          aria-label={`Edit shipping for order ${editing.orderNumber}`}
        >
          <h2 className="font-marcellus text-xl">Order #{editing.orderNumber}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs font-bold text-inkSoft">Courier<input name="courier" defaultValue={editing.courier ?? ""} className={input} /></label>
            <label className="flex flex-col gap-1 text-xs font-bold text-inkSoft">AWB<input name="awb" defaultValue={editing.awb ?? ""} className={input} /></label>
            <label className="flex flex-col gap-1 text-xs font-bold text-inkSoft">Status
              <select name="shippingStatus" defaultValue={editing.status === "NOT_SHIPPED" ? "" : editing.status} className={input}>
                <option value="">Not shipped yet</option>
                {(Object.keys(LABEL) as Status[]).filter((s) => s !== "NOT_SHIPPED").map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-bold text-inkSoft">Note<input name="shippingNote" defaultValue={editing.note ?? ""} className={input} /></label>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="min-h-[44px] rounded-card bg-maroon px-5 text-sm font-bold text-ivory hover:bg-maroonDeep">Save</button>
            <button type="button" onClick={() => setEditing(null)} className="min-h-[44px] rounded-card border border-line px-5 text-sm font-bold">Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}
