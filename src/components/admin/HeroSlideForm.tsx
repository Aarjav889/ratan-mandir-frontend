"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import BannerImageField from "@/components/admin/BannerImageField";
import BannerLinkPicker from "@/components/admin/BannerLinkPicker";
import { HeroSlideView } from "@/components/HeroCarousel";
import { BANNER_SIZES } from "@/lib/bannerSizes";
import type { HeroSlideDto } from "@/types/api";

interface FormState {
  isActive: boolean;
  desktopImageUrl: string;
  mobileImageUrl: string;
  altText: string;
  linkHref: string;
}

const EMPTY: FormState = { isActive: true, desktopImageUrl: "", mobileImageUrl: "", altText: "", linkHref: "" };

const inputClass =
  "w-full min-h-[44px] rounded-[10px] border border-line bg-card px-3.5 py-2 font-mulish text-sm text-ink outline-none focus:border-gold";

export default function HeroSlideForm({ slideId }: { slideId?: string }) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [loading, setLoading] = useState(!!slideId);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slideId) return;
    fetch(`/api/admin/hero-slides/${slideId}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load this banner.");
        return res.json();
      })
      .then(({ slide }: { slide: HeroSlideDto }) =>
        setForm({
          isActive: slide.isActive,
          desktopImageUrl: slide.desktopImageUrl ?? "",
          mobileImageUrl: slide.mobileImageUrl ?? "",
          altText: slide.altText,
          linkHref: slide.primaryHref ?? "",
        })
      )
      .catch((err) => setError(err instanceof Error ? err.message : "Something went wrong."))
      .finally(() => setLoading(false));
  }, [slideId]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const save = async () => {
    setError(null);
    if (!form.desktopImageUrl && !form.mobileImageUrl) {
      setError("Please add at least a desktop or a mobile image.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(slideId ? `/api/admin/hero-slides/${slideId}` : "/api/admin/hero-slides", {
        method: slideId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isActive: form.isActive,
          desktopImageUrl: form.desktopImageUrl,
          mobileImageUrl: form.mobileImageUrl,
          altText: form.altText,
          // The picture carries its own heading, text and button, so the site only
          // needs to know where a click should lead.
          primaryHref: form.linkHref,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const first = body.details?.fieldErrors && Object.values<string[]>(body.details.fieldErrors)[0]?.[0];
        throw new Error(first ?? body.error ?? "Could not save the banner.");
      }
      router.push("/admin/banners");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setSaving(false);
    }
  };

  if (loading) return <p className="text-sm text-inkSoft">Loading...</p>;

  const previewSlide: HeroSlideDto = {
    id: "preview",
    position: 0,
    isActive: form.isActive,
    desktopImageUrl: form.desktopImageUrl || null,
    mobileImageUrl: form.mobileImageUrl || null,
    altText: form.altText,
    theme: "LIGHT",
    textAlign: "LEFT",
    eyebrow: null,
    heading: "",
    subtext: null,
    primaryLabel: null,
    primaryHref: null, // never navigate away from the admin while previewing
    secondaryLabel: null,
    secondaryHref: null,
  };
  const hasImage = !!(form.desktopImageUrl || form.mobileImageUrl);

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <section className="flex flex-col gap-4 rounded-[14px] border border-line bg-card p-5">
        <h2 className="font-marcellus text-lg text-ink">Banner pictures</h2>
        <p className="font-mulish text-xs text-inkSoft">
          Design the heading, text and button <strong>inside the picture</strong> — the site shows the picture exactly as
          you upload it. Upload one picture for computers/tablets and a separate one for phones.
        </p>
        <BannerImageField
          label="Desktop image (screens 768px and wider)"
          size={BANNER_SIZES.heroDesktop}
          kind="hero-desktop"
          value={form.desktopImageUrl}
          onChange={(v) => set("desktopImageUrl", v)}
          folder="hero"
        />
        <BannerImageField
          label="Mobile image (phones, under 768px)"
          size={BANNER_SIZES.heroMobile}
          kind="hero-mobile"
          value={form.mobileImageUrl}
          onChange={(v) => set("mobileImageUrl", v)}
          folder="hero"
        />
        <label className="flex flex-col gap-1.5">
          <span className="font-mulish text-xs font-semibold text-inkSoft">Short description of the picture</span>
          <input
            className={inputClass}
            placeholder="e.g. Rare natural rubies — shop rubies"
            maxLength={200}
            value={form.altText}
            onChange={(e) => set("altText", e.target.value)}
          />
          <span className="font-mulish text-[11px] text-inkSoft">
            Not shown on the banner. Read aloud by screen readers and used by search engines.
          </span>
        </label>
      </section>

      <section className="flex flex-col gap-4 rounded-[14px] border border-line bg-card p-5">
        <h2 className="font-marcellus text-lg text-ink">Button link</h2>
        <p className="font-mulish text-xs text-inkSoft">
          Clicking anywhere on the banner (including the button in your picture) opens this page.
        </p>
        <BannerLinkPicker value={form.linkHref} onChange={(v) => set("linkHref", v)} />
        <label className="flex items-center gap-2 font-mulish text-sm text-ink">
          <input type="checkbox" checked={form.isActive} onChange={(e) => set("isActive", e.target.checked)} />
          Show this banner on the site
        </label>
      </section>

      {hasImage && (
        <section className="flex flex-col gap-2">
          <h2 className="font-marcellus text-lg text-ink">Preview</h2>
          <p className="font-mulish text-xs text-inkSoft">
            Matches your current window size — make the window narrow to see the mobile picture.
          </p>
          <div className="overflow-hidden rounded-card border border-line">
            <HeroSlideView slide={previewSlide} priority />
          </div>
        </section>
      )}

      {error && <p className="font-mulish text-sm text-maroon">{error}</p>}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-maroon px-[18px] text-sm font-extrabold text-ivory transition-colors hover:bg-maroonDeep disabled:opacity-60"
        >
          {saving ? "Saving..." : slideId ? "Save changes" : "Add banner"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/admin/banners")}
          className="rounded-card border border-gold/60 bg-card px-6 py-2.5 font-mulish text-sm font-bold text-maroon"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
