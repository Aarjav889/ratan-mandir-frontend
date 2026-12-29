"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/admin/PageHeader";
import { btnGhost, btnPrimary, cardCls, inputCls, pillBase, pillTone, tdCls, thCls } from "@/components/admin/ui";
import { formatJournalDate } from "@/lib/journal";
import {
  readError,
  STATUS_LABEL,
  type AdminCategory,
  type AdminPostRow,
  type DisplayStatus,
} from "@/lib/adminJournal";

type Filter = "all" | DisplayStatus;
interface Counts {
  all: number;
  published: number;
  scheduled: number;
  draft: number;
}

const TILES: { key: Filter; label: string }[] = [
  { key: "all", label: "All posts" },
  { key: "published", label: "Published" },
  { key: "scheduled", label: "Scheduled" },
  { key: "draft", label: "Draft" },
];
const PILL: Record<DisplayStatus, string> = {
  published: pillTone.green,
  scheduled: pillTone.blue,
  draft: pillTone.grey,
};

export default function AdminBlogPage() {
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [posts, setPosts] = useState<AdminPostRow[] | null>(null);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const qs = new URLSearchParams({ status: filter });
    if (debouncedQ) qs.set("q", debouncedQ);
    fetch(`/api/admin/journal/posts?${qs}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(await readError(res, "Could not load posts."));
        return res.json();
      })
      .then((data: { counts: Counts; posts: AdminPostRow[] }) => {
        setPosts(data.posts);
        setCounts(data.counts);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Something went wrong."));
  }, [filter, debouncedQ]);

  const loadCategories = useCallback(() => {
    fetch("/api/admin/journal/categories")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { categories: AdminCategory[] } | null) => data && setCategories(data.categories))
      .catch(() => undefined);
  }, []);
  useEffect(loadCategories, [loadCategories]);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Blog"
        subtitle="Journal articles shown at /journal."
        actions={
          <Link href="/admin/blog/new" className={btnPrimary}>
            + New post
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {TILES.map((t) => {
          const on = filter === t.key;
          return (
            <button
              key={t.key}
              type="button"
              aria-pressed={on}
              onClick={() => setFilter(t.key)}
              className={`flex min-h-[44px] flex-col items-start gap-1 rounded-[14px] border-2 p-4 text-left ${
                on ? "border-maroon bg-ivoryDeep" : "border-line bg-card hover:border-gold"
              }`}
            >
              <span className="text-[13px] font-bold">{t.label}</span>
              <span className="text-[28px] font-bold leading-none text-maroonDeep">{counts ? counts[t.key] : "-"}</span>
            </button>
          );
        })}
      </div>

      {error && <p className="text-sm text-maroon">{error}</p>}

      <div className="flex flex-wrap items-start gap-5">
        <section className={`${cardCls} flex flex-col gap-3.5`} style={{ flex: "999 1 560px" }}>
          <input
            type="search"
            aria-label="Search posts"
            placeholder="Search by title"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className={`${inputCls} w-full max-w-[360px]`}
          />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] border-collapse text-sm">
              <thead>
                <tr>
                  <th className={thCls}>Title</th>
                  <th className={thCls}>Category</th>
                  <th className={thCls}>Date</th>
                  <th className={thCls}>Status</th>
                  <th className={thCls}>Action</th>
                </tr>
              </thead>
              <tbody>
                {(posts ?? []).map((p) => (
                  <tr key={p.id}>
                    <td className={`${tdCls} font-bold`}>{p.title}</td>
                    <td className={tdCls}>
                      {p.category.name}
                      {p.category.hidden ? " (hidden)" : ""}
                    </td>
                    <td className={`${tdCls} whitespace-nowrap`}>{formatJournalDate(p.publishedAt)}</td>
                    <td className={tdCls}>
                      <span className={`${pillBase} ${PILL[p.displayStatus]}`}>{STATUS_LABEL[p.displayStatus]}</span>
                    </td>
                    <td className={`${tdCls} whitespace-nowrap`}>
                      <Link href={`/admin/blog/${p.id}`} className="font-bold text-maroon hover:underline">
                        Edit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {posts && posts.length === 0 && (
            <p className="p-5 text-center text-sm text-inkSoft">No posts match. Clear the search or pick &quot;All posts&quot;.</p>
          )}
        </section>

        <CategoriesPanel categories={categories} onChanged={loadCategories} />
      </div>
    </div>
  );
}

function CategoriesPanel({ categories, onChanged }: { categories: AdminCategory[]; onChanged: () => void }) {
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async (url: string, method: "POST" | "PATCH", body: object): Promise<boolean> => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error(await readError(res, "Could not save the category."));
      onChanged();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  return (
    <aside className={`${cardCls} flex flex-col gap-2.5`} style={{ flex: "1 1 280px" }}>
      <h2 className="font-marcellus text-[22px] text-maroonDeep">Categories</h2>
      {categories.map((c) => (
        <div key={c.id} className="flex min-h-[44px] flex-wrap items-center justify-between gap-2 border-b border-line text-sm">
          {editingId === c.id ? (
            <>
              <input
                aria-label="Category name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className={`${inputCls} min-w-0 flex-1`}
              />
              <span className="flex gap-1">
                <button
                  type="button"
                  disabled={busy || !editName.trim()}
                  onClick={async () => {
                    if (await send(`/api/admin/journal/categories/${c.id}`, "PATCH", { name: editName.trim() })) setEditingId(null);
                  }}
                  className="min-h-[44px] px-2 font-bold text-maroon disabled:opacity-60"
                >
                  Save
                </button>
                <button type="button" onClick={() => setEditingId(null)} className="min-h-[44px] px-2 font-bold text-inkSoft">
                  Cancel
                </button>
              </span>
            </>
          ) : (
            <>
              <span className={c.hidden ? "text-inkSoft line-through" : ""}>
                {c.name} <span className="text-xs text-inkSoft">({c.posts}){c.hidden ? " hidden" : ""}</span>
              </span>
              <span className="flex gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(c.id);
                    setEditName(c.name);
                  }}
                  className="min-h-[44px] px-2 font-bold text-maroon"
                >
                  Rename
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => send(`/api/admin/journal/categories/${c.id}`, "PATCH", { hidden: !c.hidden })}
                  className="min-h-[44px] px-2 font-bold text-maroon disabled:opacity-60"
                >
                  {c.hidden ? "Show" : "Hide"}
                </button>
              </span>
            </>
          )}
        </div>
      ))}
      <input
        aria-label="New category name"
        placeholder="New category name"
        value={newName}
        onChange={(e) => setNewName(e.target.value)}
        className={`${inputCls} mt-1.5 w-full`}
      />
      <button
        type="button"
        disabled={busy || !newName.trim()}
        onClick={async () => {
          if (await send("/api/admin/journal/categories", "POST", { name: newName.trim() })) setNewName("");
        }}
        className={btnGhost}
      >
        Add category
      </button>
      {error && <p className="text-xs text-maroon">{error}</p>}
    </aside>
  );
}
