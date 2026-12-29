"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/admin/PageHeader";
import Panel from "@/components/admin/Panel";
import { btnPrimary } from "@/components/admin/ui";
import type { AdminCategoryRow, CategoryStatus } from "@/types/api";

type CatStatus = CategoryStatus;
type Category = AdminCategoryRow;

const rowKey = (c: Category) => (c.kind === "custom" ? `c:${c.id}` : `b:${c.type}`);
const editHref = (c: Category) => (c.kind === "custom" ? `/admin/categories/c/${c.id}/edit` : `/admin/categories/${c.type}/edit`);

const STATUS_LABEL: Record<CatStatus, string> = { LIVE: "Live", COMING_SOON: "Coming soon", INACTIVE: "Inactive" };
const PILL: Record<CatStatus, string> = {
  LIVE: "bg-[#DCF0E2] text-[#1C5E34]",
  COMING_SOON: "bg-[#F6EDCB] text-[#6E5405]",
  INACTIVE: "bg-[#EEE6D6] text-[#5A4A38]",
};

export default function AdminCategoriesPage() {
  const [rows, setRows] = useState<Category[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () =>
    fetch("/api/admin/categories")
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load categories.");
        return res.json();
      })
      .then((d: { categories: Category[] }) => setRows(d.categories))
      .catch((e) => setError(e instanceof Error ? e.message : "Something went wrong."));

  useEffect(() => {
    load();
  }, []);

  // Built-ins and custom categories live behind different endpoints.
  const send = async (c: Category, body: object) => {
    const url = c.kind === "custom" ? `/api/admin/custom-categories/${c.id}` : `/api/admin/categories/${c.type}`;
    const res = await fetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const b = await res.json().catch(() => ({}));
      setError(b.error ?? "Could not save the change.");
      return false;
    }
    return true;
  };

  const patch = async (c: Category, body: object) => {
    setError(null);
    if (await send(c, body)) load();
  };

  // Move = swap sort positions with the neighbour, then renumber everything.
  const move = async (index: number, dir: -1 | 1) => {
    if (!rows) return;
    const next = [...rows];
    const j = index + dir;
    if (j < 0 || j >= next.length) return;
    [next[index], next[j]] = [next[j], next[index]];
    setError(null);
    await Promise.all(next.map((c, i) => (c.sortOrder === i + 1 ? null : send(c, { sortOrder: i + 1 }))));
    load();
  };

  const count = (s: CatStatus) => rows?.filter((c) => c.status === s).length ?? 0;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Categories"
        subtitle="Choose which categories customers can shop, and their order."
        actions={<Link href="/admin/categories/new" className={btnPrimary}>+ Add category</Link>}
      />
      <section className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
        {[
          { s: "LIVE" as const, note: "Customers can shop" },
          { s: "COMING_SOON" as const, note: "Shown, not open for sale" },
          { s: "INACTIVE" as const, note: "Hidden from website" },
        ].map((t) => (
          <div key={t.s} className="rounded-card border border-line bg-card p-4">
            <div className="text-[13px] font-bold text-inkSoft">{STATUS_LABEL[t.s]}</div>
            <div className="text-3xl font-extrabold">{count(t.s)}</div>
            <div className="text-xs text-inkSoft">{t.note}</div>
          </div>
        ))}
      </section>
      {error && <p className="text-sm text-maroon">{error}</p>}
      <Panel className="overflow-x-auto !p-0">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs font-bold text-inkSoft">
              {["Order", "Category", "Sub-categories", "Products", "Status", "Action"].map((h) => <th key={h} scope="col" className="px-3 py-3">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows?.map((c, i) => (
              <tr key={rowKey(c)} className="border-b border-ivoryDeep last:border-0">
                <td className="px-3 py-2">
                  <div className="flex items-center gap-1">
                    <span className="w-5">{i + 1}</span>
                    <button type="button" aria-label={`Move ${c.name} up`} disabled={i === 0} onClick={() => move(i, -1)} className="min-h-[44px] min-w-[44px] disabled:opacity-30">↑</button>
                    <button type="button" aria-label={`Move ${c.name} down`} disabled={i === rows.length - 1} onClick={() => move(i, 1)} className="min-h-[44px] min-w-[44px] disabled:opacity-30">↓</button>
                  </div>
                </td>
                <td className="px-3 py-2 font-semibold"><Link href={editHref(c)} className="text-maroon hover:underline">{c.name}</Link></td>
                <td className="px-3 py-2">{c.subCategories}</td>
                <td className="px-3 py-2">{c.products}</td>
                <td className="px-3 py-2">
                  <label className="sr-only" htmlFor={`status-${rowKey(c)}`}>Status of {c.name}</label>
                  <select
                    id={`status-${rowKey(c)}`}
                    value={c.status}
                    onChange={(e) => patch(c, { status: e.target.value })}
                    className={`min-h-[44px] rounded-full px-3 text-xs font-bold ${PILL[c.status]}`}
                  >
                    {(Object.keys(STATUS_LABEL) as CatStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                  </select>
                </td>
                <td className="px-3 py-2"><Link href={editHref(c)} className="font-bold text-maroon hover:underline">Edit</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows && !error && <p className="p-4 text-sm text-inkSoft">Loading...</p>}
      </Panel>
    </div>
  );
}
