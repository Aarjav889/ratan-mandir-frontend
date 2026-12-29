"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";

/**
 * Product photo with a built-in fallback. Fills its parent (the parent must be
 * `relative` and have the size/aspect ratio of the photo), so swapping a photo
 * for the placeholder never moves the layout.
 *
 * Shows the cream "Photo coming soon" tile when `src` is empty/blank, and when
 * the image fails to load. Resets whenever `src` changes. Containers narrower
 * than 64px (or `logoOnly`) show only the logo.
 */
export default function ProductImage({
  src,
  alt,
  sizes,
  priority = false,
  logoOnly = false,
  className = "object-cover",
  style,
  unoptimized = false,
}: {
  src?: string | null;
  alt: string;
  sizes?: string;
  priority?: boolean;
  logoOnly?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Skip the Next image optimiser (admin previews of arbitrary URLs). */
  unoptimized?: boolean;
}) {
  const url = src?.trim() ?? "";
  const [failed, setFailed] = useState(false);
  const [tiny, setTiny] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  // An image can fail before React hydrates, so onError never fires: re-check.
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, [url]);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => setTiny(el.clientWidth > 0 && el.clientWidth < 64);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const showPlaceholder = !url || failed;

  return (
    <div ref={boxRef} className="absolute inset-0">
      {showPlaceholder ? (
        <div
          role="img"
          aria-label={alt || "Photo coming soon"}
          className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#f3e9d3]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo.png"
            alt=""
            aria-hidden="true"
            className="h-auto object-contain mix-blend-multiply"
            style={{ width: logoOnly || tiny ? "70%" : "38%", maxWidth: 56 }}
          />
          {!(logoOnly || tiny) && <span className="px-1 text-center text-xs text-inkSoft">Photo coming soon</span>}
        </div>
      ) : (
        <Image
          ref={imgRef}
          src={url}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          className={className}
          style={style}
          unoptimized={unoptimized}
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}
