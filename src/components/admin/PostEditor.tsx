"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/admin/PageHeader";
import RichTextEditor from "@/components/admin/RichTextEditor";
import { btnGhost, btnPrimary, cardCls, inputCls } from "@/components/admin/ui";
import { formatJournalDate } from "@/lib/journal";
import { readError, type AdminCategory, type AdminPostFull } from "@/lib/adminJournal";
import { slugify } from "@/lib/format";

const labelCls = "flex flex-col gap-1.5 text-sm font-bold";
const textareaCls =
  "box-border w-full rounded-[10px] border border-line bg-card px-3.5 py-3 text-sm font-normal leading-[1.7] text-ink outline-none focus:border-gold";

const todayStr = () => new Date().toISOString().slice(0, 10);

export default function PostEditor({ postId }: { postId: string | null }) {
  const router = useRouter();
  const isNew = postId === null;
  const [ready, setReady] = useState(isNew);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [body, setBody] = useState("");
  const [initialBody, setInitialBody] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [date, setDate] = useState(todayStr());
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [metaDescription, setMetaDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [statusLabel, setStatusLabel] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/journal/categories")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { categories: AdminCategory[] } | null) => {
        if (!data) return;
        setCategories(data.categories);
        setCategoryId((cur) => cur || data.categories.find((c) => !c.hidden)?.id || "");
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!postId) return;
    fetch(`/api/admin/journal/posts/${postId}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(await readError(res, "Could not load this post."));
        return res.json();
      })
      .then(({ post }: { post: AdminPostFull }) => {
        setTitle(post.title);
        setSummary(post.summary);
        setBody(post.body);
        setInitialBody(post.body);
        setCategoryId(post.categoryId);
        setDate(post.publishedAt.slice(0, 10));
        setSlug(post.slug);
        setSlugTouched(true);
        setMetaDescription(post.metaDescription);
        setStatusLabel(post.displayStatus);
        setReady(true);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Something went wrong."));
  }, [postId]);

  const save = async (status: "DRAFT" | "PUBLISHED") => {
    setError(null);
    setMessage(null);
    if (!title.trim()) return setError("Please enter a title.");
    if (!categoryId) return setError("Please choose a category.");
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        title: title.trim(),
        summary: summary.trim(),
        body,
        categoryId,
        status,
        publishedAt: `${date || todayStr()}T00:00:00.000Z`,
        metaDescription: metaDescription.trim(),
      };
      const cleanSlug = slug.trim().replace(/^\/?(journal\/)?/, "");
      if (cleanSlug) payload.slug = slugify(cleanSlug);
      const res = await fetch(isNew ? "/api/admin/journal/posts" : `/api/admin/journal/posts/${postId}`, {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(await readError(res, "Could not save the post."));
      const { post } = (await res.json()) as { post: AdminPostFull };
      setStatusLabel(post.displayStatus);
      setSlug(post.slug);
      setMessage(
        status === "DRAFT"
          ? "Draft saved."
          : post.displayStatus === "scheduled"
            ? `Scheduled for ${formatJournalDate(post.publishedAt)}.`
            : "Published."
      );
      if (isNew) router.replace(`/admin/blog/${post.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/journal/posts/${postId}`, { method: "DELETE" });
      if (!res.ok) throw new Error(await readError(res, "Could not delete the post."));
      router.push("/admin/blog");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setSaving(false);
    }
  };

  const isFuture = date > todayStr();
  const visibleCategories = categories.filter((c) => !c.hidden || c.id === categoryId);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Link href="/admin/blog" className="text-sm font-bold text-maroon hover:underline">
          ← All posts
        </Link>
      </div>
      <PageHeader
        title={isNew ? "New post" : "Edit post"}
        subtitle={statusLabel ? `Status: ${statusLabel}` : undefined}
        actions={
          <>
            <button type="button" className={btnGhost} onClick={() => setPreview((p) => !p)}>
              {preview ? "Hide preview" : "Preview"}
            </button>
            <button type="button" className={btnGhost} disabled={saving || !ready} onClick={() => save("DRAFT")}>
              Save draft
            </button>
            <button type="button" className={btnPrimary} disabled={saving || !ready} onClick={() => save("PUBLISHED")}>
              {isFuture ? "Schedule" : "Publish"}
            </button>
          </>
        }
      />
      {error && <p className="rounded-card bg-[#F7DDDD] px-3 py-2 text-sm text-[#8C161C]">{error}</p>}
      {message && <p className="rounded-card bg-[#DCF0E2] px-3 py-2 text-sm text-[#1C5E34]">{message}</p>}

      {!ready ? (
        !error && <p className="text-sm text-inkSoft">Loading...</p>
      ) : (
        <div className="flex flex-wrap items-start gap-5">
          <section className={`${cardCls} flex flex-col gap-4`} style={{ flex: "999 1 560px" }}>
            <label className={labelCls}>
              Title
              <input
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (!slugTouched) setSlug(slugify(e.target.value));
                }}
                className={`${inputCls} w-full font-normal`}
              />
            </label>
            <label className={labelCls}>
              Short summary (shown on the card)
              <textarea rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} className={textareaCls} />
            </label>
            <div className={labelCls}>
              Article
              <RichTextEditor initialHtml={initialBody} onChange={setBody} />
            </div>
            {preview && (
              <div className="rounded-[10px] border border-dashed border-gold p-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-inkSoft">Preview</p>
                <h2 className="font-marcellus text-3xl text-maroonDeep">{title || "Untitled"}</h2>
                <p className="mt-2 border-b-2 border-[#B8893A] pb-3 text-inkSoft">{summary}</p>
                <div className="journal-body mt-3 max-w-[780px]" dangerouslySetInnerHTML={{ __html: body }} />
              </div>
            )}
          </section>

          <aside className="flex flex-col gap-4" style={{ flex: "1 1 280px" }}>
            <div className={`${cardCls} flex flex-col gap-3.5`}>
              <label className={labelCls}>
                Category
                <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={`${inputCls} w-full font-normal`}>
                  {visibleCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.hidden ? " (hidden)" : ""}
                    </option>
                  ))}
                </select>
              </label>
              <label className={labelCls}>
                Publish date
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`${inputCls} w-full font-normal`} />
              </label>
              <span className="text-[13px] leading-normal text-inkSoft">
                A future date schedules the post. The newest published post shows as &quot;Latest&quot;.
              </span>
            </div>
            <div className={`${cardCls} flex flex-col gap-3.5`}>
              <h2 className="font-marcellus text-xl text-maroonDeep">Google search</h2>
              <label className={labelCls}>
                Page address
                <div className="flex items-center gap-1 text-xs font-normal text-inkSoft">
                  <span>/journal/</span>
                  <input
                    value={slug}
                    onChange={(e) => {
                      setSlug(e.target.value);
                      setSlugTouched(true);
                    }}
                    className={`${inputCls} min-w-0 flex-1 text-ink`}
                  />
                </div>
              </label>
              <label className={labelCls}>
                Description
                <textarea rows={3} value={metaDescription} onChange={(e) => setMetaDescription(e.target.value)} className={textareaCls} />
              </label>
            </div>
            {!isNew &&
              (confirmDelete ? (
                <div className="flex flex-col gap-2 rounded-card border border-maroon bg-card p-3">
                  <p className="text-sm text-ink">Delete this post permanently? This cannot be undone.</p>
                  <div className="flex gap-2">
                    <button type="button" disabled={saving} onClick={remove} className={btnPrimary}>
                      Yes, delete
                    </button>
                    <button type="button" onClick={() => setConfirmDelete(false)} className={btnGhost}>
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirmDelete(true)} className={`${btnGhost} border-dashed`}>
                  Delete post
                </button>
              ))}
          </aside>
        </div>
      )}
    </div>
  );
}
