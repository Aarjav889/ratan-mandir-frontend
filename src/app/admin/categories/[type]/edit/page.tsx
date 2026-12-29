"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { btnGhost, btnPrimary, cardCls, inputCls } from "@/components/admin/ui";

type CatStatus = "LIVE" | "COMING_SOON" | "INACTIVE";
interface Category {
  type: string;
  name: string;
  description: string;
  status: CatStatus;
  sortOrder: number;
  subCategories: number;
  products: number;
}

const STATUS_OPTIONS: { value: CatStatus; title: string; help: string }[] = [
  { value: "LIVE", title: "Live", help: "Customers see it and can buy." },
  { value: "COMING_SOON", title: "Coming soon", help: 'Customers see it with a "Coming Soon" tag. Nothing can be bought yet.' },
  { value: "INACTIVE", title: "Inactive", help: "Hidden from the website. Products and old orders are kept." },
];

export default function EditCategoryPage() {
  const params = useParams<{ type: string }>();
  const router = useRouter();
  const [cat, setCat] = useState<Category | null>(null);
  const [status, setStatus] = useState<CatStatus>("LIVE");
  const [name, setName] = useState("");
  const [position, setPosition] = useState("1");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/admin/categories")
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load this category.");
        return res.json();
      })
      .then((d: { categories: Category[] }) => {
        const found = d.categories.find((c) => c.type === params.type);
        if (!found) throw new Error("Category not found.");
        setCat(found);
        setStatus(found.status);
        setName(found.name);
        setPosition(String(found.sortOrder));
        setDescription(found.description);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Something went wrong."));
  }, [params.type]);

  const save = async () => {
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/admin/categories/${params.type}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, displayName: name.trim() || null, description: description.trim() || null, sortOrder: Math.max(0, Math.round(Number(position) || 0)) }),
    });
    setSaving(false);
    if (!res.ok) return setError("Could not save the category.");
    router.push("/admin/categories");
  };

  if (!cat) return error ? <p className="text-sm text-maroon">{error}</p> : <p className="text-sm text-inkSoft">Loading...</p>;

  const label = "flex min-w-0 flex-col gap-1.5 text-[13px] font-bold";
  return (
    <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-marcellus text-3xl font-normal text-maroonDeep">Edit category: {cat.name}</h1>
          <div className="mt-1 text-sm text-inkSoft">{cat.products} products · {cat.subCategories} sub-categories</div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/admin/categories" className={btnGhost}>Cancel</Link>
          <button type="submit" disabled={saving} className={btnPrimary}>{saving ? "Saving..." : "Save category"}</button>
        </div>
      </header>
      {error && <p role="alert" className="text-sm font-semibold text-maroon">{error}</p>}

      <div className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 flex-[2_1_600px] flex-col gap-4">
          <section className={`${cardCls} flex flex-col gap-2`}>
            <h2 className="mb-1 font-marcellus text-xl font-normal">Status</h2>
            {STATUS_OPTIONS.map((o) => (
              <label key={o.value} className={`flex min-h-[44px] cursor-pointer items-start gap-3 rounded-[10px] border p-3 ${status === o.value ? "border-maroon bg-maroon/5" : "border-line"}`}>
                <input type="radio" name="status" className="mt-1 h-[18px] w-[18px] accent-maroon" checked={status === o.value} onChange={() => setStatus(o.value)} />
                <span className="flex flex-col text-sm"><strong>{o.title}</strong><span className="text-inkSoft">{o.help}</span></span>
              </label>
            ))}
          </section>

          <section className={`${cardCls} flex flex-col gap-3.5`}>
            <h2 className="font-marcellus text-xl font-normal">Details</h2>
            <div className="flex flex-wrap gap-3.5">
              <label className={`${label} flex-[2_1_240px]`}>Name<input value={name} onChange={(e) => setName(e.target.value)} className={`${inputCls} w-full font-normal`} /></label>
              <label className={`${label} flex-[1_1_160px]`}>Position on website<input type="number" min={1} value={position} onChange={(e) => setPosition(e.target.value)} className={`${inputCls} w-full font-normal`} /></label>
            </div>
            <label className={label}>Short description<input value={description} onChange={(e) => setDescription(e.target.value)} className={`${inputCls} w-full font-normal`} /></label>
          </section>

          <section className={`${cardCls} flex flex-col gap-2`}>
            <h2 className="font-marcellus text-xl font-normal">Banner pictures</h2>
            <p className="text-sm text-inkSoft">Desktop and phone banners for each category are managed on the Banners page.</p>
            <Link href="/admin/banners" className={`${btnGhost} self-start`}>Open Banners</Link>
          </section>
        </div>

        <section className={`${cardCls} flex-[1_1_280px] self-start`}>
          <h2 className="mb-3 font-marcellus text-xl font-normal">Customer will see</h2>
          <div className="rounded-[10px] border border-line bg-ivory p-4">
            <div className="flex items-center gap-2">
              <div className="font-marcellus text-lg text-maroonDeep">{name || cat.name}</div>
              {status === "COMING_SOON" && <span className="rounded-full bg-saffron px-2 py-0.5 text-[11px] font-extrabold text-[#2A1608]">COMING SOON</span>}
              {status === "INACTIVE" && <span className="rounded-full bg-[#EDE6D8] px-2 py-0.5 text-[11px] font-extrabold text-[#5A4A38]">HIDDEN</span>}
            </div>
            <p className="mt-1 text-sm text-inkSoft">{description || "No description yet."}</p>
          </div>
        </section>
      </div>
    </form>
  );
}
