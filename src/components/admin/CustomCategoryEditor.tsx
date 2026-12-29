"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { btnGhost, btnPrimary, cardCls, inputCls, tdCls, thCls } from "@/components/admin/ui";
import type { CategoryStatus, CustomCategoryDetail, SubCategoryDto } from "@/types/api";

const STATUS_OPTIONS: { value: CategoryStatus; title: string; help: string }[] = [
  { value: "LIVE", title: "Live", help: "Customers see it and can buy." },
  { value: "COMING_SOON", title: "Coming soon", help: 'Customers see it with a "Coming Soon" tag. Nothing can be bought yet.' },
  { value: "INACTIVE", title: "Inactive", help: "Hidden from the website. Products and old orders are kept." },
];
const STATUS_LABEL: Record<CategoryStatus, string> = { LIVE: "Live", COMING_SOON: "Coming soon", INACTIVE: "Inactive" };

interface LocalSub {
  key: number;
  name: string;
  status: CategoryStatus;
}

const JSON_HEADERS = { "Content-Type": "application/json" };

async function errorOf(res: Response, fallback: string): Promise<string> {
  const b = await res.json().catch(() => ({}));
  return typeof b?.error === "string" ? b.error : fallback;
}

/**
 * Add / edit form for a database-driven custom category. With no `categoryId`
 * it collects sub-categories locally and creates everything on save; with one
 * it loads the category and applies sub-category changes immediately.
 */
export default function CustomCategoryEditor({ categoryId }: { categoryId?: string }) {
  const router = useRouter();
  const isEdit = !!categoryId;

  const [cat, setCat] = useState<CustomCategoryDetail | null>(null);
  const [status, setStatus] = useState<CategoryStatus>("LIVE");
  const [name, setName] = useState("");
  const [position, setPosition] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Sub-categories: local rows (new page) or server rows (edit page).
  const [localSubs, setLocalSubs] = useState<LocalSub[]>([]);
  const [subs, setSubs] = useState<SubCategoryDto[]>([]);
  const [newSubName, setNewSubName] = useState("");
  const [subError, setSubError] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);

  useEffect(() => {
    if (!categoryId) return;
    fetch(`/api/admin/custom-categories/${categoryId}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(await errorOf(res, "Could not load this category."));
        return res.json();
      })
      .then((d: { category: CustomCategoryDetail }) => {
        const c = d.category;
        setCat(c);
        setStatus(c.status);
        setName(c.name);
        setPosition(String(c.sortOrder));
        setDescription(c.description ?? "");
        setSubs(c.subCategories);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Something went wrong."));
  }, [categoryId]);

  const sortOrderBody = () => {
    const n = Math.round(Number(position));
    return position.trim() && Number.isFinite(n) ? { sortOrder: Math.max(0, n) } : {};
  };

  const save = async () => {
    setError(null);
    if (!name.trim()) return setError("Please enter a category name.");
    setSaving(true);
    try {
      if (isEdit) {
        const res = await fetch(`/api/admin/custom-categories/${categoryId}`, {
          method: "PATCH",
          headers: JSON_HEADERS,
          body: JSON.stringify({ name: name.trim(), description: description.trim(), status, ...sortOrderBody() }),
        });
        if (!res.ok) return setError(await errorOf(res, "Could not save the category."));
        router.push("/admin/categories");
        return;
      }
      const res = await fetch("/api/admin/custom-categories", {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({ name: name.trim(), description: description.trim(), status, ...sortOrderBody() }),
      });
      if (!res.ok) return setError(await errorOf(res, "Could not create the category."));
      const { category } = (await res.json()) as { category: CustomCategoryDetail };
      const failed: string[] = [];
      for (const s of localSubs) {
        const r = await fetch(`/api/admin/custom-categories/${category.id}/sub-categories`, {
          method: "POST",
          headers: JSON_HEADERS,
          body: JSON.stringify({ name: s.name, status: s.status }),
        });
        if (!r.ok) failed.push(`${s.name}: ${await errorOf(r, "could not be added")}`);
      }
      if (failed.length > 0) {
        setCreatedId(category.id);
        return setError(`The category was created, but some sub-categories were not added. ${failed.join("; ")}`);
      }
      router.push("/admin/categories");
    } catch {
      setError("Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const addSub = async () => {
    const n = newSubName.trim();
    if (!n) return;
    setSubError(null);
    if (!isEdit) {
      setLocalSubs((prev) => [...prev, { key: Date.now(), name: n, status: "LIVE" }]);
      setNewSubName("");
      return;
    }
    const res = await fetch(`/api/admin/custom-categories/${categoryId}/sub-categories`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ name: n, status: "LIVE" }),
    });
    if (!res.ok) return setSubError(await errorOf(res, "Could not add the sub-category."));
    const { subCategory } = (await res.json()) as { subCategory: SubCategoryDto };
    setSubs((prev) => [...prev, subCategory]);
    setNewSubName("");
  };

  const changeSubStatus = async (sub: SubCategoryDto, next: CategoryStatus) => {
    setSubError(null);
    const res = await fetch(`/api/admin/sub-categories/${sub.id}`, { method: "PATCH", headers: JSON_HEADERS, body: JSON.stringify({ status: next }) });
    if (!res.ok) return setSubError(await errorOf(res, "Could not change the sub-category."));
    const { subCategory } = (await res.json()) as { subCategory: SubCategoryDto };
    setSubs((prev) => prev.map((s) => (s.id === sub.id ? { ...s, ...subCategory } : s)));
  };

  const removeSub = async (sub: SubCategoryDto) => {
    setSubError(null);
    const res = await fetch(`/api/admin/sub-categories/${sub.id}`, { method: "DELETE" });
    if (!res.ok) return setSubError(await errorOf(res, "Could not remove the sub-category."));
    setSubs((prev) => prev.filter((s) => s.id !== sub.id));
  };

  const deleteCategory = async () => {
    if (!window.confirm(`Delete the category "${cat?.name ?? name}"? This cannot be undone.`)) return;
    setError(null);
    const res = await fetch(`/api/admin/custom-categories/${categoryId}`, { method: "DELETE" });
    if (!res.ok) return setError(await errorOf(res, "Could not delete the category."));
    router.push("/admin/categories");
  };

  if (isEdit && !cat) return error ? <p className="text-sm text-maroon">{error}</p> : <p className="text-sm text-inkSoft">Loading...</p>;

  const label = "flex min-w-0 flex-col gap-1.5 text-[13px] font-bold";
  const subCount = isEdit ? subs.length : localSubs.length;
  const productCount = cat?.products ?? 0;

  return (
    <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); if (!createdId) save(); }}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-marcellus text-3xl font-normal text-maroonDeep">{isEdit ? `Edit category: ${cat?.name}` : "Add category"}</h1>
          {isEdit && <div className="mt-1 text-sm text-inkSoft">{productCount} products · {subs.length} sub-categories</div>}
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/admin/categories" className={btnGhost}>Cancel</Link>
          {createdId ? (
            <Link href={`/admin/categories/c/${createdId}/edit`} className={btnPrimary}>Open category</Link>
          ) : (
            <button type="submit" disabled={saving} className={btnPrimary}>{saving ? "Saving..." : isEdit ? "Save category" : "Create category"}</button>
          )}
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
              <label className={`${label} flex-[2_1_240px]`}>Name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Jaap / Mala" className={`${inputCls} w-full font-normal`} /></label>
              <label className={`${label} flex-[1_1_160px]`}>Position on website<input type="number" min={1} value={position} onChange={(e) => setPosition(e.target.value)} placeholder="Last" className={`${inputCls} w-full font-normal`} /></label>
            </div>
            <label className={label}>Short description<input value={description} onChange={(e) => setDescription(e.target.value)} className={`${inputCls} w-full font-normal`} /></label>
          </section>

          <section className={`${cardCls} flex flex-col gap-2`}>
            <h2 className="font-marcellus text-xl font-normal">Banner pictures</h2>
            <p className="text-sm text-inkSoft">Desktop and phone banners for each category are managed on the Banners page.</p>
            <Link href="/admin/banners" className={`${btnGhost} self-start`}>Open Banners</Link>
          </section>

          <section className={`${cardCls} flex flex-col gap-3`}>
            <div>
              <h2 className="font-marcellus text-xl font-normal">Sub-categories</h2>
              <p className="mt-1 text-[13px] text-inkSoft">
                {isEdit ? "Changes here are saved straight away." : "They are added when you create the category."}
              </p>
            </div>
            {subError && <p role="alert" className="text-sm font-semibold text-maroon">{subError}</p>}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] border-separate border-spacing-0 text-sm">
                <thead>
                  <tr>{["Name", "Status", "Products", "Remove"].map((h) => <th key={h} scope="col" className={thCls}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {isEdit
                    ? subs.map((s) => (
                        <tr key={s.id}>
                          <td className={tdCls}>{s.name}</td>
                          <td className={tdCls}>
                            <select aria-label={`Status of ${s.name}`} value={s.status} onChange={(e) => changeSubStatus(s, e.target.value as CategoryStatus)} className={`${inputCls} w-full`}>
                              {(Object.keys(STATUS_LABEL) as CategoryStatus[]).map((v) => <option key={v} value={v}>{STATUS_LABEL[v]}</option>)}
                            </select>
                          </td>
                          <td className={tdCls}>{s.products}</td>
                          <td className={tdCls}>
                            <button type="button" disabled={s.products > 0} onClick={() => removeSub(s)} aria-label={`Remove ${s.name}`} className={`${btnGhost} !h-11`}>Remove</button>
                            {s.products > 0 && <div className="mt-1 text-xs text-inkSoft">Move its {s.products} products first</div>}
                          </td>
                        </tr>
                      ))
                    : localSubs.map((s) => (
                        <tr key={s.key}>
                          <td className={tdCls}>{s.name}</td>
                          <td className={tdCls}>
                            <select aria-label={`Status of ${s.name}`} value={s.status} onChange={(e) => setLocalSubs((prev) => prev.map((x) => (x.key === s.key ? { ...x, status: e.target.value as CategoryStatus } : x)))} className={`${inputCls} w-full`}>
                              {(Object.keys(STATUS_LABEL) as CategoryStatus[]).map((v) => <option key={v} value={v}>{STATUS_LABEL[v]}</option>)}
                            </select>
                          </td>
                          <td className={tdCls}>0</td>
                          <td className={tdCls}>
                            <button type="button" onClick={() => setLocalSubs((prev) => prev.filter((x) => x.key !== s.key))} aria-label={`Remove ${s.name}`} className={`${btnGhost} !h-11`}>Remove</button>
                          </td>
                        </tr>
                      ))}
                  <tr>
                    <td className={tdCls} colSpan={3}>
                      <input
                        aria-label="New sub-category name"
                        value={newSubName}
                        onChange={(e) => setNewSubName(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSub(); } }}
                        placeholder="New sub-category name"
                        className={`${inputCls} w-full`}
                      />
                    </td>
                    <td className={tdCls}><button type="button" onClick={addSub} className={btnGhost}>+ Add sub-category</button></td>
                  </tr>
                </tbody>
              </table>
              {subCount === 0 && <p className="pt-2 text-xs text-inkSoft">No sub-categories yet.</p>}
            </div>
          </section>

          {isEdit && (
            <section className={`${cardCls} flex flex-col gap-2`}>
              <h2 className="font-marcellus text-xl font-normal">Delete category</h2>
              <p className="text-sm text-inkSoft">A category with products can&apos;t be deleted. Move its products first, or set it to Inactive instead.</p>
              <button type="button" onClick={deleteCategory} className={`${btnGhost} self-start !border-maroon`}>Delete category</button>
            </section>
          )}
        </div>

        <section className={`${cardCls} flex-[1_1_280px] self-start`}>
          <h2 className="mb-3 font-marcellus text-xl font-normal">Customer will see</h2>
          <div className="rounded-[10px] border border-line bg-ivory p-4">
            <div className="flex items-center gap-2">
              <div className="font-marcellus text-lg text-maroonDeep">{name || "New category"}</div>
              {status === "COMING_SOON" && <span className="rounded-full bg-saffron px-2 py-0.5 text-[11px] font-extrabold text-[#2A1608]">COMING SOON</span>}
              {status === "INACTIVE" && <span className="rounded-full bg-[#EDE6D8] px-2 py-0.5 text-[11px] font-extrabold text-[#5A4A38]">HIDDEN</span>}
            </div>
            <p className="mt-1 text-sm text-inkSoft">{description || "No description yet."}</p>
            {subCount > 0 && (
              <ul className="mt-3 flex flex-col gap-1 border-l border-line pl-3 text-sm">
                {(isEdit ? subs.filter((s) => s.status === "LIVE").map((s) => s.name) : localSubs.filter((s) => s.status === "LIVE").map((s) => s.name)).map((n, i) => <li key={i}>{n}</li>)}
              </ul>
            )}
          </div>
        </section>
      </div>
    </form>
  );
}
