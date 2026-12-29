"use client";

import { useEffect, useRef, useState } from "react";
import { checkImageFile, describeRule, ratioWarning } from "@/lib/imageRules";

export interface ImageRow {
  url: string;
  altText: string;
}

export default function ImageRowEditor({
  value,
  onChange,
  onRemove,
  removeDisabled,
  isMain = false,
}: {
  value: ImageRow;
  onChange: (next: ImageRow) => void;
  onRemove: () => void;
  removeDisabled: boolean;
  isMain?: boolean;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [actual, setActual] = useState<{ w: number; h: number } | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  // Measure whatever image is currently set (uploaded or pasted URL) to show
  // its size and warn when it isn't square.
  useEffect(() => {
    setActual(null);
    if (!value.url) return;
    const img = new window.Image();
    img.onload = () => setActual({ w: img.naturalWidth, h: img.naturalHeight });
    img.src = value.url;
  }, [value.url]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadError(null);
    setWarning(null);
    // Instant, in-browser check (type, size, dimensions) before anything is sent.
    const check = await checkImageFile(file, "product");
    if (check.error) {
      setUploadError(check.error);
      return;
    }
    setWarning(check.warning ?? null);

    setIsUploading(true);
    try {
      const formData = new FormData();
      // Text fields go before the file so the server reads them with the upload.
      formData.append("kind", "product");
      formData.append("folder", "products");
      formData.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Upload failed.");
      onChange({ ...value, url: body.url, altText: value.altText || file.name.replace(/\.[^.]+$/, "") });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-2 rounded-card border border-line bg-ivory p-3">
      {isMain && (
        <span className="self-start rounded-full bg-maroon px-2.5 py-0.5 font-mulish text-[10px] font-bold uppercase tracking-wide text-ivory">
          Main image
        </span>
      )}
      <div className="flex gap-3">
        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-card border border-line bg-card">
          {value.url ? (
            // eslint-disable-next-line @next/next/no-img-element -- admin preview of an arbitrary external/blob URL, not a storefront image
            <img src={value.url} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center font-mulish text-[9px] text-inkSoft">
              No image
            </div>
          )}
          {value.url && (
            <button
              type="button"
              onClick={onRemove}
              disabled={removeDisabled}
              title={removeDisabled ? "At least one image is required" : "Remove this image"}
              className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-ink/70 text-xs font-bold leading-none text-ivory hover:bg-maroon disabled:cursor-not-allowed disabled:opacity-40"
            >
              ×
            </button>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-2">
          <div className="flex gap-2">
            <input
              placeholder="Image URL (or upload a file below)"
              value={value.url}
              onChange={(e) => onChange({ ...value, url: e.target.value })}
              className="min-w-0 flex-1 min-h-[44px] rounded-[10px] border border-line bg-card px-3.5 py-2 font-mulish text-sm text-ink outline-none focus:border-gold"
            />
            <button
              type="button"
              onClick={onRemove}
              disabled={removeDisabled}
              title={removeDisabled ? "At least one image is required" : "Remove this image"}
              className="shrink-0 rounded-card border border-line px-3 text-xs text-inkSoft disabled:cursor-not-allowed disabled:opacity-40"
            >
              Remove
            </button>
          </div>
          <input
            placeholder="Alt text"
            value={value.altText}
            onChange={(e) => onChange({ ...value, altText: e.target.value })}
            className="min-h-[44px] rounded-[10px] border border-line bg-card px-3.5 py-2 font-mulish text-sm text-ink outline-none focus:border-gold"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-gold bg-card px-4 text-sm font-extrabold text-maroon transition-colors hover:border-gold disabled:opacity-60"
        >
          {isUploading ? "Uploading..." : "Upload Image"}
        </button>
        <span className="font-mulish text-[11px] text-inkSoft">{describeRule("product")}</span>
      </div>
      {uploadError && <p className="font-mulish text-[11px] text-maroon">{uploadError}</p>}
      {actual && (
        <p className="font-mulish text-[11px] text-inkSoft">
          Current picture: {actual.w} × {actual.h} px
          {ratioWarning(actual.w, actual.h, "product") ? (
            <span className="text-maroon"> — not square, it will be cropped on the site.</span>
          ) : (
            " — good shape."
          )}
        </p>
      )}
      {warning && !actual && <p className="font-mulish text-[11px] text-maroon">{warning}</p>}
    </div>
  );
}
