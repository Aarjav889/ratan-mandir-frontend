"use client";

import { useRef, useState, type MouseEvent, type TouchEvent } from "react";
import Image from "next/image";

export interface GalleryImage {
  url: string;
  altText: string;
}

export default function ProductGallery({ images }: { images: GalleryImage[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isZooming, setIsZooming] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const containerRef = useRef<HTMLDivElement>(null);
  const active = images[activeIndex] ?? images[0];

  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const handleThumbnailClick = (index: number) => setActiveIndex(index);
  const goToPrev = () => setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
  const goToNext = () => setActiveIndex((prev) => (prev + 1) % images.length);

  // Mobile: a mostly-horizontal swipe changes the image; vertical drags still scroll the page.
  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  };
  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || images.length <= 1) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    if (dx < 0) goToNext();
    else goToPrev();
  };

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin({ x: Math.min(100, Math.max(0, x)), y: Math.min(100, Math.max(0, y)) });
  };

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-md flex-col gap-3 md:max-w-none">
      <div
        ref={containerRef}
        className="relative aspect-square w-full md:cursor-zoom-in overflow-hidden rounded-card border border-line bg-ivoryDeep"
        onMouseEnter={() => setIsZooming(true)}
        onMouseLeave={() => setIsZooming(false)}
        onMouseMove={handleMouseMove}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        style={{ touchAction: "pan-y" }}
      >
        {active ? (
          <Image
            src={active.url}
            alt={active.altText}
            fill
            sizes="(min-width: 1024px) 40vw, 90vw"
            className="object-cover transition-transform duration-200 ease-out md:hover:scale-[2]"
            style={isZooming ? { transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%` } : undefined}
            priority
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center font-mulish text-sm text-inkSoft">
            Product photography coming soon
          </div>
        )}

        {images.length > 1 && (
          <>
            {/* Desktop arrows; on mobile the shopper swipes instead. */}
            <button
              type="button"
              onClick={goToPrev}
              aria-label="Previous image"
              className="absolute left-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-card/90 text-xl text-maroon shadow-soft hover:border-gold md:flex"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={goToNext}
              aria-label="Next image"
              className="absolute right-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-card/90 text-xl text-maroon shadow-soft hover:border-gold md:flex"
            >
              ›
            </button>
            <div className="absolute inset-x-0 bottom-2 z-10 flex justify-center gap-1.5 md:hidden">
              {images.map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 w-1.5 rounded-full ${i === activeIndex ? "bg-maroon" : "bg-card/80"}`}
                />
              ))}
            </div>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="scrollbar-hide flex gap-3 overflow-x-auto">
          {images.map((image, index) => (
            <button
              key={image.url + index}
              type="button"
              onClick={() => handleThumbnailClick(index)}
              className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-card border transition-colors ${
                index === activeIndex ? "border-maroon" : "border-line"
              }`}
            >
              <Image src={image.url} alt={image.altText} fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
