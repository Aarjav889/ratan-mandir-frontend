"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/admin/PageHeader";
import StatusPill from "@/components/admin/StatusPill";
import OrderStatusSelect from "@/components/admin/OrderStatusSelect";
import { btnGhost, cardCls, inputCls, tdCls, thCls } from "@/components/admin/ui";
import { formatInr } from "@/lib/format";

type Status = "PENDING" | "PAID" | "SHIPPED" | "DELIVERED" | "CANCELLED";

interface OrderView {
  id: string;
  orderNumber: number;
  status: Status;
  totalAmount: string;
  createdAt: string;
  razorpayPaymentId: string | null;
  customer: { name: string; email: string | null; phone: string | null } | null;
  shippingAddress: { city: string; state: string } | null;
  items: { id: string; quantity: number; product: { name: string } }[];
}

const TILES: { key: Status | "ALL"; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "PENDING", label: "Payment pending" },
  { key: "PAID", label: "To ship" },
  { key: "SHIPPED", label: "Shipped" },
  { key: "DELIVERED", label: "Delivered" },
  { key: "CANCELLED", label: "Cancelled" },
];

const RANGES = [
  { label: "Last 30 days", days: 30 },
  { label: "Last 7 days", days: 7 },
  { label: "Last 90 days", days: 90 },
  { label: "All time", days: 0 },
];

const fmtDay = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const fmtTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function exportCsv(rows: OrderView[]) {
  const head = ["Order", "Customer", "City", "Date", "Amount", "Status"];
  const lines = rows.map((o) =>
    [o.orderNumber, o.customer?.name ?? "Guest", o.shippingAddress?.city ?? "", new Date(o.createdAt).toISOString().slice(0, 10), o.totalAmount, o.status]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(",")
  );
  const blob = new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "orders.csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<OrderView[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Status | "ALL">("ALL");
  const [query, setQuery] = useState("");
  const [days, setDays] = useState(30);
  const [payment, setPayment] = useState<"ALL" | "PAID" | "UNPAID">("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/orders")
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load orders.");
        return res.json();
      })
      .then((data: { orders: OrderView[] }) => {
        setOrders(data.orders);
        setSelectedId(data.orders[0]?.id ?? null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Something went wrong."));
  }, []);

  const inRange = useMemo(() => {
    if (!orders) return [];
    const since = days ? Date.now() - days * 86400000 : 0;
    const q = query.trim().toLowerCase().replace("#", "");
    return orders.filter((o) => {
      if (new Date(o.createdAt).getTime() < since) return false;
      const paid = o.status !== "PENDING" && o.status !== "CANCELLED";
      if (payment === "PAID" && !paid) return false;
      if (payment === "UNPAID" && paid) return false;
      if (!q) return true;
      return (
        String(o.orderNumber).includes(q) ||
        (o.customer?.name ?? "").toLowerCase().includes(q) ||
        (o.customer?.phone ?? "").includes(q)
      );
    });
  }, [orders, query, days, payment]);

  const rows = filter === "ALL" ? inRange : inRange.filter((o) => o.status === filter);
  const count = (k: Status | "ALL") => (k === "ALL" ? inRange.length : inRange.filter((o) => o.status === k).length);
  const selected = orders?.find((o) => o.id === selectedId) ?? null;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Orders"
        subtitle="Every order from payment to delivery"
        actions={<button type="button" onClick={() => exportCsv(rows)} className={btnGhost}>Export CSV</button>}
      />

      <section className="grid gap-3.5 [grid-template-columns:repeat(auto-fit,minmax(130px,1fr))]">
        {TILES.map((t) => (
          <button
            key={t.key}
            type="button"
            aria-pressed={filter === t.key}
            onClick={() => setFilter(t.key)}
            className={`rounded-xl border-2 bg-card px-3.5 py-3 text-left text-ink ${filter === t.key ? "border-maroon" : "border-line"}`}
          >
            <div className="text-2xl font-extrabold">{count(t.key)}</div>
            <div className="text-[13px] text-inkSoft">{t.label}</div>
          </button>
        ))}
      </section>

      <div className="flex flex-wrap gap-2.5">
        <input aria-label="Search orders" placeholder="Search order no, name or phone" value={query} onChange={(e) => setQuery(e.target.value)} className={`${inputCls} flex-[1_1_260px]`} />
        <select aria-label="Date range" value={days} onChange={(e) => setDays(Number(e.target.value))} className={inputCls}>
          {RANGES.map((r) => <option key={r.label} value={r.days}>{r.label}</option>)}
        </select>
        <select aria-label="Payment" value={payment} onChange={(e) => setPayment(e.target.value as typeof payment)} className={inputCls}>
          <option value="ALL">All payments</option>
          <option value="PAID">Paid</option>
          <option value="UNPAID">Not paid</option>
        </select>
      </div>

      {error && <p className="text-sm text-maroon">{error}</p>}
      {!error && orders === null && <p className="text-sm text-inkSoft">Loading...</p>}

      {orders && (
        <div className="flex flex-wrap items-start gap-4">
          <section className={`${cardCls} flex-[999_1_560px] overflow-x-auto`}>
            <table className="w-full min-w-[560px] border-separate border-spacing-0 text-sm">
              <thead>
                <tr>
                  {["Order", "Customer", "Date", "Amount", "Status"].map((h) => <th key={h} scope="col" className={thCls}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map((o) => (
                  <tr key={o.id} className={selectedId === o.id ? "bg-ivoryDeep/50" : ""}>
                    <td className={tdCls}>
                      <button type="button" onClick={() => setSelectedId(o.id)} className="min-h-[44px] font-extrabold text-maroon hover:underline">#{o.orderNumber}</button>
                    </td>
                    <td className={tdCls}>
                      <strong>{o.customer?.name ?? "Guest"}</strong>
                      <div className="text-xs text-inkSoft">{o.shippingAddress?.city ?? ""}</div>
                    </td>
                    <td className={tdCls}>{fmtDay(o.createdAt)}</td>
                    <td className={tdCls}>{formatInr(o.totalAmount)}</td>
                    <td className={tdCls}><StatusPill status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && <p className="pt-3 text-sm text-inkSoft">No orders match.</p>}
          </section>

          {selected && (
            <aside className={`${cardCls} flex flex-[1_1_300px] flex-col gap-3.5 text-sm`}>
              <div className="flex items-center justify-between">
                <h2 className="font-marcellus text-[22px] font-normal">Order #{selected.orderNumber}</h2>
                <StatusPill status={selected.status} />
              </div>
              {[
                { label: "Order placed", at: fmtTime(selected.createdAt), done: true },
                { label: "Payment received", at: selected.razorpayPaymentId ? "Paid online" : selected.status === "PENDING" || selected.status === "CANCELLED" ? "Waiting" : "Paid", done: selected.status !== "PENDING" && selected.status !== "CANCELLED" },
                { label: "Packed and shipped", at: selected.status === "SHIPPED" || selected.status === "DELIVERED" ? "Shipped" : "Waiting", done: selected.status === "SHIPPED" || selected.status === "DELIVERED" },
                { label: "Delivered", at: selected.status === "DELIVERED" ? "Delivered" : "Waiting", done: selected.status === "DELIVERED" },
              ].map((s) => (
                <div key={s.label} className="flex gap-2.5">
                  <div className={`mt-[3px] h-3.5 w-3.5 shrink-0 rounded-full border-2 border-maroon ${s.done ? "bg-maroon" : "bg-card"}`} />
                  <div>
                    <div className="font-bold">{s.label}</div>
                    <div className="text-xs text-inkSoft">{s.at}</div>
                  </div>
                </div>
              ))}
              <div className="border-t border-line pt-3">
                <div className="font-bold">{selected.customer?.name ?? "Guest"}</div>
                {selected.customer?.phone && <div className="text-xs text-inkSoft">{selected.customer.phone}</div>}
                <ul className="mt-2 text-inkSoft">
                  {selected.items.map((i) => <li key={i.id}>{i.product.name} × {i.quantity}</li>)}
                </ul>
                <div className="mt-2 font-extrabold">{formatInr(selected.totalAmount)}</div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <OrderStatusSelect orderId={selected.id} status={selected.status} />
                <Link href={`/admin/orders/${selected.id}`} className={btnGhost}>Full details</Link>
              </div>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
