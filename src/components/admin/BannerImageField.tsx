"use client";

import { useEffect, useRef, useState } from "react";
import type { BannerSize } from "@/lib/bannerSizes";
import { checkImageFile, describeRule, type ImageKind } from "@/lib/imageRules";

/**
 * One banner image (desktop OR mobile): upload a file, or paste a URL.
 * Shows the exact recommended size and warns when the picture's shape is
 * more than 5% off, since a wrongly-shaped image gets cropped on the site.
 */
export default function BannerImageField({
  label,
  hint,
  size,
  value,
  onChange,
  folder = "banners",
  kind,
  required = false,
}: {
  label: string;
  hint?: string;
  size: BannerSize;
  value: string;
  onChange: (url: string) => void;
  folder?: string;
  kind: ImageKind;
  required?: boolean;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actual, setActual] = useState<{ w: number; h: number } | null>(null);

  // Measure the image so we can warn about a wrong aspect ratio.
  useEffect(() => {
    setActual(null);
    if (!value) return;
    const img = new window.Image();
    img.onload = () => setActual({ w: img.naturalWidth, h: img.naturalHeight });
    img.src = value;
  }, [value]);

  const targetRatio = size.width / size.height;
  const ratioOff = actual ? Math.abs(actual.w / actual.h - targetRatio) / targetRatio : 0;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    // Instant, in-browser check (type, size, dimensions) before anything is sent.
    const check = await checkImageFile(file, kind);
    if (check.error) {
      setError(check.error);
      return;
    }
    setIsUploading(true);
    try {
      const formData = new FormData();
      // Fields before the file so the server can read them with the upload.
      formData.append("kind", kind);
      formData.append("folder", folder);
      formData.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Upload failed.");
      onChange(body.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-2 rounded-card border border-line bg-ivory p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-mulish text-xs font-semibold text-ink">
          {label}
          {required && <span className="text-maroon"> *</span>}
        </span>
        <span className="font-mulish text-[11px] text-inkSoft">
          Recommended: <strong>{size.width} × {size.height} px</strong> ({hint ?? describeRule(kind)})
        </span>
      </div>

      <div
        className="relative w-full max-w-md overflow-hidden rounded-card border border-line bg-card"
        style={{ aspectRatio: `${size.width} / ${size.height}`, maxHeight: 220 }}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element -- admin preview of an arbitrary external URL
          <img src={value} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center font-mulish text-xs text-inkSoft">
            No image
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <input
          placeholder="Image URL (https://… or /images/…) — or upload"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="min-w-0 flex-1 min-h-[44px] rounded-[10px] border border-line bg-card px-3.5 py-2 font-mulish text-sm text-ink outline-none focus:border-gold"
        />
        <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={isUploading}
          className="shrink-0 inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-gold bg-card px-4 text-sm font-extrabold text-maroon transition-colors hover:border-gold disabled:opacity-60"
        >
          {isUploading ? "Uploading..." : "Upload"}
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="shrink-0 rounded-card border border-line px-3 text-xs text-inkSoft hover:text-maroon"
          >
            Remove
          </button>
        )}
      </div>

      {actual && (
        <p className={`font-mulish text-[11px] ${ratioOff > 0.05 ? "text-maroon" : "text-inkSoft"}`}>
          This image is {actual.w} × {actual.h} px
          {ratioOff > 0.05
            ? ` — the shape is different from ${size.width} × ${size.height}, so parts will be cropped on the site.`
            : " — good shape."}
        </p>
      )}
      {error && <p className="font-mulish text-[11px] text-maroon">{error}</p>}
    </div>
  );
}
