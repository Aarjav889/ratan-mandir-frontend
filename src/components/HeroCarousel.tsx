"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import MandalaMotif from "@/components/MandalaMotif";
import type { HeroSlideDto } from "@/types/api";

const AUTOPLAY_INTERVAL_MS = 6000;

// Shown only if the admin has no active slides, so the homepage is never empty.
const FALLBACK_SLIDES: HeroSlideDto[] = [
  {
    id: "fallback",
    position: 0,
    isActive: true,
    desktopImageUrl: null,
    mobileImageUrl: null,
    altText: "",
    theme: "LIGHT",
    textAlign: "LEFT",
    eyebrow: "रतन मंदिर",
    heading: "Ancient Wisdom. Modern Energy.",
    subtext:
      "Discover thoughtfully sourced, lab-certified Rudraksha and energy stones designed to become part of your everyday journey.",
    primaryLabel: "Explore Collection",
    primaryHref: "/shop/rudraksha",
    secondaryLabel: "Find Your Energy",
    secondaryHref: "/shop/energy-stones",
  },
];

const ALIGN = {
  LEFT: "items-start text-left",
  CENTER: "items-center text-center",
  RIGHT: "items-end text-right",
} as const;

/**
 * One hero slide.
 *  - With an image: the picture IS the banner (heading, text and button are part
 *    of the artwork), so we show only the image and make the whole banner a link.
 *  - Without images (older text-only slides): a coloured panel with the text.
 */
export function HeroSlideView({ slide, priority = false }: { slide: HeroSlideDto; priority?: boolean }) {
  const hasImage = !!(slide.desktopImageUrl || slide.mobileImageUrl);

  if (hasImage) {
    // <picture> keeps desktop and mobile artwork separate. Fixed aspect ratios
    // (12:5 / 4:5) reserve the space so nothing jumps while loading.
    const picture = (
      <picture>
        {slide.desktopImageUrl && <source media="(min-width: 768px)" srcSet={slide.desktopImageUrl} />}
        {/* eslint-disable-next-line @next/next/no-img-element -- admin-uploaded external image, art-directed via <picture> */}
        <img
          src={slide.mobileImageUrl ?? slide.desktopImageUrl ?? ""}
          alt={slide.altText || slide.heading || "Ratan Mandir offer"}
          width={1080}
          height={1350}
          loading={priority ? "eager" : "lazy"}
          className="aspect-[4/5] w-full object-cover md:aspect-[12/5]"
        />
      </picture>
    );
    return slide.primaryHref ? (
      <Link href={slide.primaryHref} className="block w-full">
        {picture}
      </Link>
    ) : (
      <div className="w-full">{picture}</div>
    );
  }

  const dark = slide.theme === "DARK";
  const heading = dark ? "text-ivory" : "text-maroonDeep";
  const body = dark ? "text-ivory/80" : "text-inkSoft";
  const eyebrow = dark ? "text-gold" : "text-saffronDeep";
  const justify =
    slide.textAlign === "CENTER" ? "justify-center" : slide.textAlign === "RIGHT" ? "justify-end" : "justify-start";

  return (
    <div className={`relative w-full overflow-hidden ${dark ? "bg-maroonDeep" : "diya-glow"}`}>
      <MandalaMotif className="pointer-events-none absolute -right-32 -top-32 h-[500px] w-[500px] opacity-40" />
      <div className={`container-page relative flex ${justify} py-16 md:py-24`}>
        <div className={`flex max-w-xl flex-col gap-4 ${ALIGN[slide.textAlign]}`}>
          {slide.eyebrow && <span className={`font-yatra text-lg ${eyebrow}`}>{slide.eyebrow}</span>}
          <h2 className={`font-marcellus text-3xl leading-tight md:text-5xl ${heading}`}>{slide.heading}</h2>
          {slide.subtext && (
            <p className={`font-mulish text-sm leading-relaxed md:text-base ${body}`}>{slide.subtext}</p>
          )}
          {(slide.primaryLabel || slide.secondaryLabel) && (
            <div className="flex flex-wrap gap-3">
              {slide.primaryLabel && slide.primaryHref && (
                <Link
                  href={slide.primaryHref}
                  className={`rounded-card px-6 py-3 font-mulish text-sm font-bold shadow-soft transition-colors ${
                    dark ? "bg-gold text-maroonDeep hover:bg-saffron" : "bg-maroon text-ivory hover:bg-maroonDeep"
                  }`}
                >
                  {slide.primaryLabel}
                </Link>
              )}
              {slide.secondaryLabel && slide.secondaryHref && (
                <Link
                  href={slide.secondaryHref}
                  className={`rounded-card border px-6 py-3 font-mulish text-sm font-bold transition-colors ${
                    dark ? "border-gold text-ivory hover:bg-ivory/10" : "border-gold text-maroon hover:bg-card"
                  }`}
                >
                  {slide.secondaryLabel}
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function HeroCarousel({ slides }: { slides: HeroSlideDto[] }) {
  const items = slides.length > 0 ? slides : FALLBACK_SLIDES;
  const count = items.length;

  const trackRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoplayPaused, setAutoplayPaused] = useState(false);

  // Track which slide is currently in view (from swipe, dot click, or autoplay).
  useEffect(() => {
    const observers = slideRefs.current.slice(0, count).map((el, index) => {
      if (!el) return null;
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) setActiveIndex(index);
        },
        { root: trackRef.current, threshold: 0.6 }
      );
      observer.observe(el);
      return observer;
    });
    return () => observers.forEach((o) => o?.disconnect());
  }, [count]);

  // Scrolls only the carousel track itself (its own scrollLeft), never the
  // page — scrollIntoView() would drag the whole window back up if the hero
  // had scrolled out of view.
  const scrollToSlide = (index: number) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollTo({ left: index * track.clientWidth, behavior: "smooth" });
  };

  // Autoplay, paused once the visitor interacts and respecting reduced motion.
  useEffect(() => {
    if (autoplayPaused || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const interval = setInterval(() => {
      scrollToSlide((activeIndex + 1) % count);
    }, AUTOPLAY_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [activeIndex, autoplayPaused, count]);

  const goTo = (index: number) => {
    setAutoplayPaused(true);
    scrollToSlide(index);
  };

  return (
    <section className="relative overflow-hidden border-b border-line">
      <div
        ref={trackRef}
        onPointerDown={() => setAutoplayPaused(true)}
        className="scrollbar-hide flex snap-x snap-mandatory overflow-x-auto"
      >
        {items.map((slide, index) => (
          <div
            key={slide.id}
            ref={(el) => {
              slideRefs.current[index] = el;
            }}
            className="w-full shrink-0 snap-start"
          >
            <HeroSlideView slide={slide} priority={index === 0} />
          </div>
        ))}
      </div>

      {count > 1 && (
        <div className="absolute inset-x-0 bottom-4 flex justify-center">
          <div className="flex gap-2 rounded-full bg-ivory/80 px-3 py-2 shadow-soft backdrop-blur">
            {items.map((slide, i) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Go to slide ${i + 1}`}
                className={`h-2 rounded-full transition-all ${
                  activeIndex === i ? "w-6 bg-maroon" : "w-2 bg-maroon/30"
                }`}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
