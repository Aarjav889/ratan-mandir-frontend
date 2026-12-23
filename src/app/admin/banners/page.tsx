"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import BannerImageField from "@/components/admin/BannerImageField";
import BannerLinkPicker from "@/components/admin/BannerLinkPicker";
import { BANNER_SIZES } from "@/lib/bannerSizes";
import type { AnnouncementDto, CategoryBannerDto, HeroSlideDto } from "@/types/api";

const inputClass =
  "w-full min-h-[44px] rounded-[10px] border border-line bg-card px-3.5 py-2 font-mulish text-sm text-ink outline-none focus:border-gold";
const primaryBtn =
  "inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-maroon px-[18px] text-sm font-extrabold text-ivory transition-colors hover:bg-maroonDeep disabled:opacity-60";
const ghostBtn =
  "inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-gold bg-card px-4 text-sm font-extrabold text-maroon transition-colors hover:border-gold disabled:opacity-40";

const CATEGORY_LABELS: Record<string, string> = {
  rudraksha: "Rudraksha",
  "energy-stones": "Energy Stones",
  karungali: "Karungali",
  vastu: "Vastu",
  zodiac: "Zodiac",
  "spiritual-jewellery": "Spiritual Jewellery",
  gifting: "Gifting",
};

async function readError(res: Response, fallback: string): Promise<string> {
  const body = await res.json().catch(() => ({}));
  const first = body.details?.fieldErrors && Object.values<string[]>(body.details.fieldErrors)[0]?.[0];
  return first ?? body.error ?? fallback;
}

/* ------------------------------------------------------------- Hero ---- */

function HeroSection() {
  const [slides, setSlides] = useState<HeroSlideDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    fetch("/api/admin/hero-slides")
      .then(async (res) => {
        if (!res.ok) throw new Error(await readError(res, "Could not load slides."));
        return res.json();
      })
      .then((data: { slides: HeroSlideDto[] }) => setSlides(data.slides))
      .catch((err) => setError(err instanceof Error ? err.message : "Something went wrong."));
  }, []);
  useEffect(load, [load]);

  const act = async (fn: () => Promise<Response>, fallback: string) => {
    setError(null);
    const res = await fn();
    if (!res.ok) setError(await readError(res, fallback));
    load();
  };

  const move = (index: number, dir: -1 | 1) => {
    if (!slides) return;
    const next = [...slides];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setSlides(next);
    act(
      () =>
        fetch("/api/admin/hero-slides/reorder", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: next.map((s) => s.id) }),
        }),
      "Could not reorder."
    );
  };

  const toggle = (slide: HeroSlideDto) =>
    act(
      () =>
        fetch(`/api/admin/hero-slides/${slide.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: !slide.isActive }),
        }),
      "Could not update the slide."
    );

  const remove = (slide: HeroSlideDto) => {
    if (!window.confirm(`Delete this banner (${slide.altText || slide.heading || "untitled"})? This cannot be undone.`)) return;
    act(() => fetch(`/api/admin/hero-slides/${slide.id}`, { method: "DELETE" }), "Could not delete the slide.");
  };

  return (
    <section className="mb-12">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="font-marcellus text-xl text-maroonDeep">Homepage hero banners</h2>
          <p className="font-mulish text-xs text-inkSoft">
            Desktop image {BANNER_SIZES.heroDesktop.width}×{BANNER_SIZES.heroDesktop.height} px · Mobile image{" "}
            {BANNER_SIZES.heroMobile.width}×{BANNER_SIZES.heroMobile.height} px. The heading, text and button are part of
            your picture. Order here = order on the site.
          </p>
        </div>
        <Link href="/admin/banners/hero/new" className={primaryBtn}>
          + Add banner
        </Link>
      </div>

      {error && <p className="mb-2 font-mulish text-sm text-maroon">{error}</p>}
      {!error && slides === null && <p className="text-sm text-inkSoft">Loading...</p>}
      {slides && slides.length === 0 && (
        <p className="font-mulish text-sm text-inkSoft">
          No banners yet — the site shows a default one. Add your first banner above.
        </p>
      )}

      <div className="flex flex-col gap-3">
        {slides?.map((slide, i) => (
          <div key={slide.id} className="flex flex-wrap items-center gap-4 rounded-card border border-line bg-card p-3">
            <div className="flex flex-col gap-1">
              <button type="button" className={ghostBtn} disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">
                ↑
              </button>
              <button type="button" className={ghostBtn} disabled={i === slides.length - 1} onClick={() => move(i, 1)} aria-label="Move down">
                ↓
              </button>
            </div>
            <div className="h-16 w-40 shrink-0 overflow-hidden rounded-card border border-line bg-ivoryDeep">
              {slide.desktopImageUrl || slide.mobileImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail of an arbitrary URL
                <img src={slide.desktopImageUrl ?? slide.mobileImageUrl ?? ""} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center font-mulish text-[10px] text-inkSoft">
                  Plain {slide.theme === "DARK" ? "dark" : "light"} slide
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-mulish text-sm font-bold text-ink">
                {slide.altText || slide.heading || `Banner ${i + 1}`}
              </p>
              <p className="truncate font-mulish text-xs text-inkSoft">
                {slide.primaryHref ? `Opens: ${slide.primaryHref}` : "Not clickable"}
              </p>
            </div>
            <span
              className={`rounded-full px-2.5 py-1 font-mulish text-[11px] font-bold ${
                slide.isActive ? "bg-green-100 text-green-800" : "bg-ivoryDeep text-inkSoft"
              }`}
            >
              {slide.isActive ? "Shown" : "Hidden"}
            </span>
            <div className="flex gap-2">
              <button type="button" className={ghostBtn} onClick={() => toggle(slide)}>
                {slide.isActive ? "Hide" : "Show"}
              </button>
              <Link href={`/admin/banners/hero/${slide.id}/edit`} className={ghostBtn}>
                Edit
              </Link>
              <button type="button" className={ghostBtn} onClick={() => remove(slide)}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* --------------------------------------------------------- Category ---- */

function CategoryRow({
  slug,
  banner,
  onChanged,
}: {
  slug: string;
  banner: CategoryBannerDto | undefined;
  onChanged: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    isActive: banner?.isActive ?? true,
    desktopImageUrl: banner?.desktopImageUrl ?? "",
    mobileImageUrl: banner?.mobileImageUrl ?? "",
    altText: banner?.altText ?? "",
    linkHref: banner?.linkHref ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const save = async () => {
    setError(null);
    if (!form.desktopImageUrl || !form.mobileImageUrl) {
      setError("Both a desktop and a mobile image are required.");
      return;
    }
    setSaving(true);
    const res = await fetch(`/api/admin/category-banners/${slug}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (!res.ok) return setError(await readError(res, "Could not save the banner."));
    setOpen(false);
    onChanged();
  };

  const remove = async () => {
    if (!window.confirm(`Remove the ${CATEGORY_LABELS[slug]} banner?`)) return;
    await fetch(`/api/admin/category-banners/${slug}`, { method: "DELETE" });
    onChanged();
  };

  return (
    <div className="rounded-[14px] border border-line bg-card">
      <div className="flex flex-wrap items-center gap-4 p-3">
        <div className="h-12 w-32 shrink-0 overflow-hidden rounded-card border border-line bg-ivoryDeep">
          {banner && (
            // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail of an arbitrary URL
            <img src={banner.desktopImageUrl} alt="" className="h-full w-full object-cover" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-mulish text-sm font-bold text-ink">{CATEGORY_LABELS[slug] ?? slug}</p>
          <p className="font-mulish text-xs text-inkSoft">
            {banner ? (banner.isActive ? "Banner shown" : "Banner hidden") : "No banner"}
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" className={ghostBtn} onClick={() => setOpen((v) => !v)}>
            {open ? "Close" : banner ? "Edit" : "Add banner"}
          </button>
          {banner && (
            <button type="button" className={ghostBtn} onClick={remove}>
              Remove
            </button>
          )}
        </div>
      </div>

      {open && (
        <div className="flex flex-col gap-3 border-t border-line p-4">
          <BannerImageField
            label="Desktop image (768px and wider)"
            size={BANNER_SIZES.categoryDesktop}
            kind="category-desktop"
            value={form.desktopImageUrl}
            onChange={(v) => set("desktopImageUrl", v)}
            folder="categories"
            required
          />
          <BannerImageField
            label="Mobile image (phones)"
            size={BANNER_SIZES.categoryMobile}
            kind="category-mobile"
            value={form.mobileImageUrl}
            onChange={(v) => set("mobileImageUrl", v)}
            folder="categories"
            required
          />
          <input
            className={inputClass}
            placeholder="Short description of the picture (for screen readers), e.g. Pyrite bracelets"
            maxLength={200}
            value={form.altText}
            onChange={(e) => set("altText", e.target.value)}
          />
          <BannerLinkPicker value={form.linkHref} onChange={(v) => set("linkHref", v)} />
          <label className="flex items-center gap-2 font-mulish text-sm text-ink">
            <input type="checkbox" checked={form.isActive} onChange={(e) => set("isActive", e.target.checked)} />
            Show this banner on the site
          </label>
          {error && <p className="font-mulish text-sm text-maroon">{error}</p>}
          <div>
            <button type="button" className={primaryBtn} onClick={save} disabled={saving}>
              {saving ? "Saving..." : "Save banner"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CategorySection() {
  const [slugs, setSlugs] = useState<string[]>([]);
  const [banners, setBanners] = useState<CategoryBannerDto[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    fetch("/api/admin/category-banners")
      .then(async (res) => {
        if (!res.ok) throw new Error(await readError(res, "Could not load category banners."));
        return res.json();
      })
      .then((data: { slugs: string[]; banners: CategoryBannerDto[] }) => {
        setSlugs(data.slugs);
        setBanners(data.banners);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Something went wrong."));
  }, []);
  useEffect(load, [load]);

  return (
    <section className="mb-12">
      <h2 className="font-marcellus text-xl text-maroonDeep">Category page banners</h2>
      <p className="mb-3 font-mulish text-xs text-inkSoft">
        A strip at the top of each category&apos;s shop pages. Desktop image {BANNER_SIZES.categoryDesktop.width}×
        {BANNER_SIZES.categoryDesktop.height} px · Mobile image {BANNER_SIZES.categoryMobile.width}×
        {BANNER_SIZES.categoryMobile.height} px.
      </p>
      {error && <p className="mb-2 font-mulish text-sm text-maroon">{error}</p>}
      <div className="flex flex-col gap-3">
        {slugs.map((slug) => (
          <CategoryRow
            key={`${slug}-${banners.find((b) => b.categorySlug === slug)?.id ?? "none"}`}
            slug={slug}
            banner={banners.find((b) => b.categorySlug === slug)}
            onChanged={load}
          />
        ))}
      </div>
    </section>
  );
}

/* ----------------------------------------------------- Announcement ---- */

function AnnouncementSection() {
  const [data, setData] = useState<AnnouncementDto | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/admin/announcement")
      .then((res) => res.json())
      .then(setData)
      .catch(() => setMessage({ ok: false, text: "Could not load the announcement bar." }));
  }, []);

  if (!data) return <p className="text-sm text-inkSoft">{message?.text ?? "Loading..."}</p>;

  const setMessageAt = (i: number, value: string) =>
    setData({ ...data, messages: data.messages.map((m, idx) => (idx === i ? value : m)) });

  const save = async () => {
    setSaving(true);
    setMessage(null);
    const res = await fetch("/api/admin/announcement", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled: data.enabled, messages: data.messages.map((m) => m.trim()).filter(Boolean) }),
    });
    setSaving(false);
    setMessage(
      res.ok
        ? { ok: true, text: "Saved — the site now shows these messages." }
        : { ok: false, text: await readError(res, "Could not save.") }
    );
  };

  return (
    <section>
      <h2 className="font-marcellus text-xl text-maroonDeep">Announcement bar</h2>
      <p className="mb-3 font-mulish text-xs text-inkSoft">
        The dark strip at the very top of the site. Up to 5 short messages (120 characters each).
      </p>
      <div className="flex max-w-2xl flex-col gap-3 rounded-card border border-line bg-card p-4">
        <label className="flex items-center gap-2 font-mulish text-sm text-ink">
          <input type="checkbox" checked={data.enabled} onChange={(e) => setData({ ...data, enabled: e.target.checked })} />
          Show the announcement bar
        </label>
        {data.messages.map((m, i) => (
          <div key={i} className="flex gap-2">
            <input className={inputClass} value={m} maxLength={120} onChange={(e) => setMessageAt(i, e.target.value)} />
            <button
              type="button"
              className={ghostBtn}
              onClick={() => setData({ ...data, messages: data.messages.filter((_, idx) => idx !== i) })}
            >
              Remove
            </button>
          </div>
        ))}
        {data.messages.length < 5 && (
          <div>
            <button type="button" className={ghostBtn} onClick={() => setData({ ...data, messages: [...data.messages, ""] })}>
              + Add message
            </button>
          </div>
        )}
        {message && <p className={`font-mulish text-sm ${message.ok ? "text-green-800" : "text-maroon"}`}>{message.text}</p>}
        <div>
          <button type="button" className={primaryBtn} onClick={save} disabled={saving}>
            {saving ? "Saving..." : "Save announcement bar"}
          </button>
        </div>
      </div>
    </section>
  );
}

export default function AdminBannersPage() {
  return (
    <div>
      <h1 className="mb-6 font-marcellus text-3xl text-maroonDeep">Banners</h1>
      <HeroSection />
      <CategorySection />
      <AnnouncementSection />
    </div>
  );
}
