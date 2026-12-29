"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/admin/PageHeader";
import Panel from "@/components/admin/Panel";
import { btnGhost, btnPrimary, cardCls, inputCls, pillBase, pillTone, tdCls, thCls } from "@/components/admin/ui";
import { formatInr } from "@/lib/format";
import type { AdminCategoryRow } from "@/types/api";

type CategoryType =
  | "RUDRAKSHA"
  | "GEMSTONE"
  | "ENERGY_STONE"
  | "SPIRITUAL_JEWELLERY"
  | "KARUNGALI"
  | "VASTU"
  | "ZODIAC"
  | "GIFT_HAMPER"
  | "CUSTOM";

const CATEGORY_LABELS: Record<CategoryType, string> = {
  RUDRAKSHA: "Rudraksha",
  GEMSTONE: "Gemstones",
  ENERGY_STONE: "Energy stones",
  SPIRITUAL_JEWELLERY: "Jewellery",
  KARUNGALI: "Karungali",
  VASTU: "Vastu",
  ZODIAC: "Zodiac",
  GIFT_HAMPER: "Gift hampers",
  CUSTOM: "Custom",
};

const PAGE_SIZE = 8;
const LOW = 3;

interface Variant {
  id: string;
  label: string;
  stock: number;
  priceOverride: string | null;
}
interface ProductView {
  id: string;
  name: string;
  categoryType: CategoryType;
  customCategoryId?: string | null;
  basePrice: string;
  isActive: boolean;
  variants: Variant[];
}
interface Row {
  key: string;
  product: ProductView;
  variant: Variant;
}

const catKey = (c: AdminCategoryRow) => (c.kind === "custom" ? `c:${c.id}` : c.type);
const productCatKey = (p: ProductView) => (p.categoryType === "CUSTOM" && p.customCategoryId ? `c:${p.customCategoryId}` : p.categoryType);

function stateOf(row: Row, catStatus?: string): { label: string; tone: keyof typeof pillTone; rank: number } {
  if (catStatus === "INACTIVE") return { label: "Category hidden", tone: "grey", rank: 4 };
  if (catStatus === "COMING_SOON") return { label: "Coming soon", tone: "yellow", rank: 4 };
  if (!row.product.isActive) return { label: "Hidden", tone: "grey", rank: 3 };
  if (row.variant.stock <= 0) return { label: "Sold out", tone: "red", rank: 0 };
  if (row.variant.stock <= LOW) return { label: "Low stock", tone: "amber", rank: 1 };
  return { label: "In stock", tone: "green", rank: 2 };
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<ProductView[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("ALL");
  const [page, setPage] = useState(0);
  // Keyed by built-in type, or "c:<id>" for custom categories.
  const [catStatus, setCatStatus] = useState<Record<string, string>>({});
  const [customNames, setCustomNames] = useState<Record<string, string>>({});
  const [stockDraft, setStockDraft] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch("/api/admin/products")
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load products.");
        return res.json();
      })
      .then((data: { products: ProductView[] }) => setProducts(data.products))
      .catch((err) => setError(err instanceof Error ? err.message : "Something went wrong."));
  }, []);

  useEffect(() => {
    fetch("/api/admin/categories")
      .then((res) => (res.ok ? res.json() : null))
      .then((d: { categories: AdminCategoryRow[] } | null) => {
        const list = d?.categories ?? [];
        setCatStatus(Object.fromEntries(list.map((c) => [catKey(c), c.status])));
        setCustomNames(Object.fromEntries(list.flatMap((c) => (c.kind === "custom" ? [[c.id, c.name]] : []))));
      })
      .catch(() => {
        setCatStatus({});
        setCustomNames({});
      });
  }, []);

  const allRows: Row[] = useMemo(
    () => (products ?? []).flatMap((p) => p.variants.map((v) => ({ key: v.id, product: p, variant: v }))),
    [products]
  );

  const stats = useMemo(() => {
    const live = (products ?? []).filter((p) => p.isActive).length;
    const soldOut = allRows.filter((r) => r.variant.stock <= 0).length;
    const low = allRows.filter((r) => r.variant.stock > 0 && r.variant.stock <= LOW).length;
    const value = allRows.reduce(
      (s, r) => s + r.variant.stock * Number(r.variant.priceOverride ?? r.product.basePrice),
      0
    );
    return { total: products?.length ?? 0, live, soldOut, low, inStock: allRows.length - soldOut - low, value };
  }, [products, allRows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allRows
      .filter((r) => (category === "ALL" || productCatKey(r.product) === category) && (!q || r.product.name.toLowerCase().includes(q)))
      .sort((a, b) => stateOf(a, catStatus[productCatKey(a.product)]).rank - stateOf(b, catStatus[productCatKey(b.product)]).rank || a.variant.stock - b.variant.stock);
  }, [allRows, query, category, catStatus]);

  const pageRows = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
  const hasNext = (page + 1) * PAGE_SIZE < filtered.length;

  const saveStock = async (row: Row) => {
    const draft = stockDraft[row.key];
    if (draft === undefined) return;
    const stock = Number(draft);
    if (!Number.isInteger(stock) || stock < 0) {
      setError("Stock must be a whole number, 0 or more.");
      return;
    }
    const res = await fetch(`/api/admin/variants/${row.variant.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stock, priceOverride: row.variant.priceOverride === null ? null : Number(row.variant.priceOverride) }),
    });
    if (!res.ok) {
      setError("Could not save stock.");
      return;
    }
    setError(null);
    setProducts((prev) =>
      prev?.map((p) => (p.id === row.product.id ? { ...p, variants: p.variants.map((v) => (v.id === row.variant.id ? { ...v, stock } : v)) } : p)) ?? null
    );
    setStockDraft((d) => {
      const { [row.key]: _gone, ...rest } = d;
      return rest;
    });
  };

  const toggleLive = async (product: ProductView) => {
    const res = await fetch(`/api/admin/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !product.isActive }),
    });
    if (!res.ok) return setError("Could not change visibility.");
    setProducts((prev) => prev?.map((p) => (p.id === product.id ? { ...p, isActive: !p.isActive } : p)) ?? null);
  };

  const tiles = [
    { label: "Products", value: String(stats.total), note: `${stats.live} live · ${stats.total - stats.live} hidden`, noteCls: "text-inkSoft" },
    { label: "Sold out variants", value: String(stats.soldOut), note: "Restock now", noteCls: "text-[#A11D22]" },
    { label: "Low stock (3 or less)", value: String(stats.low), note: "Order soon", noteCls: "text-[#9A4E0A]" },
    { label: "Stock value", value: formatInr(stats.value), note: "At selling price", noteCls: "text-inkSoft" },
  ];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Products & stock"
        subtitle="All products in one table"
        actions={<Link href="/admin/products/new" className={btnPrimary}>+ Add product</Link>}
      />

      <section className="grid gap-3.5 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
        {tiles.map((t) => (
          <div key={t.label} className={`${cardCls} !p-4`}>
            <div className="text-[13px] font-bold text-inkSoft">{t.label}</div>
            <div className="text-[26px] font-extrabold">{t.value}</div>
            <div className={`text-xs font-bold ${t.noteCls}`}>{t.note}</div>
          </div>
        ))}
      </section>

      <Panel title={`Stock health (${allRows.length} variants)`}>
        <div role="img" aria-label={`${stats.inStock} in stock, ${stats.low} low, ${stats.soldOut} sold out`} className="flex h-[18px] gap-0.5 overflow-hidden rounded-[9px]">
          <div style={{ flex: stats.inStock || 0.001 }} className="bg-[#2F7D4F]" />
          {stats.low > 0 && <div style={{ flex: stats.low }} className="min-w-[24px] bg-saffron" />}
          {stats.soldOut > 0 && <div style={{ flex: stats.soldOut }} className="min-w-[16px] bg-[#A11D22]" />}
        </div>
        <div className="mt-2.5 flex flex-wrap gap-5 text-sm">
          <span>In stock <strong>{stats.inStock}</strong></span>
          <span>Low <strong>{stats.low}</strong></span>
          <span>Sold out <strong>{stats.soldOut}</strong></span>
        </div>
      </Panel>

      <div className="flex flex-wrap gap-2">
        {["ALL", ...Object.keys(CATEGORY_LABELS).filter((k) => k !== "CUSTOM"), ...Object.keys(customNames).map((id) => `c:${id}`)].map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={category === c}
            onClick={() => { setCategory(c); setPage(0); }}
            className={category === c ? `${btnPrimary} !px-[18px]` : btnGhost}
          >
            {c === "ALL" ? "All" : c.startsWith("c:") ? customNames[c.slice(2)] : CATEGORY_LABELS[c as CategoryType]}
          </button>
        ))}
      </div>

      <input aria-label="Search products" placeholder="Search product by name" value={query} onChange={(e) => { setQuery(e.target.value); setPage(0); }} className={inputCls} />

      {error && <p className="text-sm text-maroon">{error}</p>}
      {!error && products === null && <p className="text-sm text-inkSoft">Loading...</p>}

      {products && (
        <section className={`${cardCls} overflow-x-auto`}>
          <table className="w-full min-w-[760px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {["Product", "Category", "Stock", "Price", "State", "On site", "Action"].map((h) => <th key={h} scope="col" className={thCls}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {pageRows.map((r) => {
                const st = stateOf(r, catStatus[productCatKey(r.product)]);
                return (
                  <tr key={r.key}>
                    <td className={tdCls}><strong>{r.product.name}</strong><div className="text-xs text-inkSoft">{r.variant.label}</div></td>
                    <td className={tdCls}>{r.product.categoryType === "CUSTOM" ? (r.product.customCategoryId && customNames[r.product.customCategoryId]) || CATEGORY_LABELS.CUSTOM : CATEGORY_LABELS[r.product.categoryType]}</td>
                    <td className={tdCls}>
                      <input
                        type="number"
                        min={0}
                        aria-label={`Stock of ${r.product.name} ${r.variant.label}`}
                        value={stockDraft[r.key] ?? String(r.variant.stock)}
                        onChange={(e) => setStockDraft((d) => ({ ...d, [r.key]: e.target.value }))}
                        onBlur={() => saveStock(r)}
                        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                        className={`${inputCls} w-[84px]`}
                      />
                    </td>
                    <td className={tdCls}>{formatInr(r.variant.priceOverride ?? r.product.basePrice)}</td>
                    <td className={tdCls}><span className={`${pillBase} ${pillTone[st.tone]}`}>{st.label}</span></td>
                    <td className={tdCls}>
                      <label className="inline-flex min-h-[44px] items-center gap-1.5">
                        <input type="checkbox" checked={r.product.isActive} onChange={() => toggleLive(r.product)} className="h-[18px] w-[18px] accent-maroon" />
                        Live
                      </label>
                    </td>
                    <td className={tdCls}><Link href={`/admin/products/${r.product.id}/edit`} className="font-bold text-maroon hover:underline">Edit</Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && <p className="pt-3 text-sm text-inkSoft">No products match your search.</p>}
          <div className="mt-3 flex items-center justify-between text-[13px] text-inkSoft">
            <span>Showing {pageRows.length} of {filtered.length} variants · sold out and low stock first</span>
            <span className="flex gap-2">
              {page > 0 && <button type="button" onClick={() => setPage((p) => p - 1)} className={btnGhost}>Previous page</button>}
              {hasNext && <button type="button" onClick={() => setPage((p) => p + 1)} className={btnGhost}>Next page</button>}
            </span>
          </div>
        </section>
      )}
    </div>
  );
}
