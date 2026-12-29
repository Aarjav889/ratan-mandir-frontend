"use client";

import { useEffect, useMemo, useState } from "react";
import PageHeader from "@/components/admin/PageHeader";
import { btnGhost, btnPrimary, cardCls, inputCls, pillBase, pillTone, tdCls, thCls } from "@/components/admin/ui";
import { formatInr } from "@/lib/format";
import { normalizeMobile } from "@/lib/mobile";

interface CustomerView {
  id: string;
  name: string;
  email: string | null;
  loginPhone: string | null;
  phone: string | null;
  createdAt: string;
  orderCount: number;
  totalSpent: number;
  lastOrderAt: string | null;
  city: string | null;
  topCategories: { category: string; total: number }[];
  recentOrders: { id: string; orderNumber: number; status: string }[];
}

type Segment = "ALL" | "REPEAT" | "NEW" | "INACTIVE";
type Kind = "Repeat" | "New" | "Inactive" | "Customer";

const DAY = 86400000;
const CATEGORY_LABEL: Record<string, string> = {
  RUDRAKSHA: "Rudraksha", GEMSTONE: "Gemstones", ENERGY_STONE: "Energy stones", SPIRITUAL_JEWELLERY: "Spiritual jewellery",
  KARUNGALI: "Karungali", VASTU: "Vastu", ZODIAC: "Zodiac", GIFT_HAMPER: "Gift hampers",
};
const KIND_TONE: Record<Kind, keyof typeof pillTone> = { Repeat: "green", New: "blue", Inactive: "grey", Customer: "yellow" };

const fmtShort = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "—");
const fmtMonth = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { month: "short", year: "numeric" });

function kindOf(c: CustomerView): Kind {
  if (c.orderCount > 1) return "Repeat";
  if (new Date(c.createdAt).getTime() > Date.now() - 30 * DAY) return "New";
  if (!c.lastOrderAt || new Date(c.lastOrderAt).getTime() < Date.now() - 90 * DAY) return "Inactive";
  return "Customer";
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerView[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [segment, setSegment] = useState<Segment>("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobile, setMobile] = useState("");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/admin/customers")
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load customers.");
        return res.json();
      })
      .then((data: { customers: CustomerView[] }) => {
        setCustomers(data.customers);
        setSelectedId(data.customers[0]?.id ?? null);
        setMobile(data.customers[0]?.loginPhone ?? "");
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Something went wrong."));
  }, []);

  const select = (c: CustomerView) => {
    setSelectedId(c.id);
    setMobile(c.loginPhone ?? "");
    setSaveError(null);
  };

  const stats = useMemo(() => {
    const list = customers ?? [];
    const repeat = list.filter((c) => c.orderCount > 1).length;
    const buyers = list.filter((c) => c.orderCount > 0);
    return {
      total: list.length,
      newCount: list.filter((c) => new Date(c.createdAt).getTime() > Date.now() - 30 * DAY).length,
      repeatPct: list.length ? Math.round((repeat / list.length) * 100) : 0,
      avg: buyers.length ? Math.round(buyers.reduce((s, c) => s + c.totalSpent, 0) / buyers.length) : 0,
      inactive: list.filter((c) => kindOf(c) === "Inactive").length,
    };
  }, [customers]);

  const filtered = useMemo(() => {
    if (!customers) return null;
    const q = query.trim().toLowerCase();
    return customers.filter((c) => {
      const kind = kindOf(c);
      if (segment === "REPEAT" && kind !== "Repeat") return false;
      if (segment === "NEW" && new Date(c.createdAt).getTime() < Date.now() - 30 * DAY) return false;
      if (segment === "INACTIVE" && kind !== "Inactive") return false;
      return !q || c.name.toLowerCase().includes(q) || (c.email ?? "").toLowerCase().includes(q) || (c.phone ?? "").includes(q) || (c.loginPhone ?? "").includes(q);
    });
  }, [customers, query, segment]);

  const selected = customers?.find((c) => c.id === selectedId) ?? null;

  const saveLogin = async () => {
    if (!selected) return;
    if (!normalizeMobile(mobile)) {
      setSaveError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch(`/api/admin/customers/${selected.id}/login`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Could not save.");
      setCustomers((prev) => prev?.map((c) => (c.id === selected.id ? { ...c, loginPhone: body.customer.loginPhone } : c)) ?? null);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const exportCsv = () => {
    const rows = (filtered ?? []).map((c) => [c.name, c.email ?? "", c.phone ?? "", c.orderCount, c.totalSpent, c.lastOrderAt ?? "", c.createdAt]);
    const csv = [["Name", "Email", "Phone", "Orders", "Total spent", "Last order", "Joined"], ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "customers.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const tiles = [
    { label: "All customers", value: String(stats.total), note: `${stats.newCount} new in 30 days`, cls: "text-inkSoft" },
    { label: "Bought more than once", value: `${stats.repeatPct}%`, note: "Of all customers", cls: "text-inkSoft" },
    { label: "Average spent", value: formatInr(stats.avg), note: "Per buyer, all time", cls: "text-inkSoft" },
    { label: "No order in 90 days", value: String(stats.inactive), note: "Send them an offer", cls: "text-[#9A4E0A]" },
  ];
  const label = "flex flex-col gap-1 text-xs font-bold text-inkSoft";

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Customers" subtitle="Who buys, how often, how much" actions={<button type="button" onClick={exportCsv} className={btnGhost}>Export CSV</button>} />

      <section className="grid gap-3.5 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
        {tiles.map((t) => (
          <div key={t.label} className={`${cardCls} !p-4`}>
            <div className="text-[13px] font-bold text-inkSoft">{t.label}</div>
            <div className="text-[26px] font-extrabold">{t.value}</div>
            <div className={`text-xs font-bold ${t.cls}`}>{t.note}</div>
          </div>
        ))}
      </section>

      <div className="flex flex-wrap gap-3">
        <label className={`${label} flex-[1_1_260px]`}>Search
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, email or phone" className={`${inputCls} font-normal`} />
        </label>
        <label className={label}>Show
          <select value={segment} onChange={(e) => setSegment(e.target.value as Segment)} className={`${inputCls} font-normal`}>
            <option value="ALL">All customers</option>
            <option value="REPEAT">Repeat buyers</option>
            <option value="NEW">New this month</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </label>
      </div>

      {error && <p className="text-sm text-maroon">{error}</p>}
      {!error && customers === null && <p className="text-sm text-inkSoft">Loading...</p>}

      {filtered && (
        <div className="flex flex-wrap items-start gap-4">
          <section className={`${cardCls} flex-[999_1_620px] overflow-x-auto`}>
            <table className="w-full min-w-[720px] border-separate border-spacing-0 text-sm">
              <thead><tr>{["Customer", "Orders", "Total spent", "Last order", "Joined", "Type", "Login mobile"].map((h) => <th key={h} scope="col" className={thCls}>{h}</th>)}</tr></thead>
              <tbody>
                {filtered.map((c) => {
                  const kind = kindOf(c);
                  return (
                    <tr key={c.id} className={c.id === selectedId ? "bg-ivoryDeep/50" : ""}>
                      <td className={tdCls}>
                        <button type="button" onClick={() => select(c)} className="min-h-[44px] text-left"><strong className="text-maroon hover:underline">{c.name}</strong></button>
                        <div className="text-xs text-inkSoft">{c.email ?? "—"} · {c.phone ?? "—"}</div>
                      </td>
                      <td className={tdCls}>{c.orderCount}</td>
                      <td className={tdCls}>{formatInr(c.totalSpent)}</td>
                      <td className={tdCls}>{fmtShort(c.lastOrderAt)}</td>
                      <td className={tdCls}>{fmtMonth(c.createdAt)}</td>
                      <td className={tdCls}><span className={`${pillBase} ${pillTone[KIND_TONE[kind]]}`}>{kind}</span></td>
                      <td className={tdCls}>
                        <span>{c.loginPhone ?? "not set"}</span><br />
                        <button type="button" onClick={() => select(c)} className="min-h-[44px] text-xs font-bold text-maroon hover:underline">Set login</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filtered.length === 0 && <p className="pt-3 text-sm text-inkSoft">No customers found.</p>}
          </section>

          {selected && (
            <section id="detail-login" className={`${cardCls} flex flex-[1_1_300px] flex-col gap-3.5 text-sm`}>
              <h2 className="font-marcellus text-xl font-normal">Selected customer</h2>
              <div>
                <strong>{selected.name}</strong>
                <div className="text-xs text-inkSoft">{selected.city ? `${selected.city} · ` : ""}customer since {fmtMonth(selected.createdAt)}</div>
              </div>
              {selected.topCategories.map((t) => {
                const max = selected.topCategories[0].total || 1;
                return (
                  <div key={t.category}>
                    <div className="flex justify-between"><span>{CATEGORY_LABEL[t.category] ?? t.category}</span><strong>{formatInr(t.total)}</strong></div>
                    <div className="mt-1 h-2 rounded bg-maroon" style={{ width: `${Math.max(4, (t.total / max) * 100)}%` }} />
                  </div>
                );
              })}
              {selected.recentOrders.length > 0 && (
                <div className="text-xs text-inkSoft">Last orders: {selected.recentOrders.map((o) => `#${o.orderNumber}`).join(", ")}</div>
              )}
              <div className="flex flex-col gap-2 border-t border-line pt-3">
                <label className={label}>Login mobile number
                  <input type="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="10-digit mobile" className={`${inputCls} font-normal`} />
                </label>
                <div className="text-xs text-inkSoft">The customer gets a one-time code on WhatsApp to log in.</div>
                {saveError && <p className="text-xs text-maroon">{saveError}</p>}
                <button type="button" onClick={saveLogin} disabled={saving} className={btnPrimary}>{saving ? "Saving..." : "Save login number"}</button>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
