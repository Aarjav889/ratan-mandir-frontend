"use client";

import Image from "next/image";
import Link from "next/link";
import { useCategories } from "@/lib/useCategories";

// Generic icon for admin-created categories (no per-slug icon exists).
function GenericIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="2.5" fill="currentColor" />
    </svg>
  );
}

// Category symbol pictures in /public/images/Caterogory_icon. Categories without one (gifting, admin-created) keep the generic icon.
const DIR = "/images/Caterogory_icon/";
const SYMBOLS: Record<string, string> = {
  rudraksha: "Detailed Rudraksha Seed Bead-1.png",
  "energy-stones": "Crystal Stone Collection Isolated-2.png",
  karungali: "Dark Wooden Bead Bracelet-3.png",
  vastu: "Antique Gold Shri Yantra Pyramid-4.png",
  zodiac: "Ornate Zodiac Sun Medallion-5.png",
  "spiritual-jewellery": "Glossy Golden Om Pendant on Chain-6.png",
};

export default function CategoryIconStrip() {
  const categories = useCategories();
  return (
    <div className="border-b border-line bg-ivory">
      <div className="container-page">
        <div className="scrollbar-hide flex gap-6 overflow-x-auto py-5">
          {categories.map((category) => {
            const symbol = SYMBOLS[category.slug];
            return (
              <Link
                key={category.slug}
                href={category.href}
                className="group flex shrink-0 flex-col items-center gap-2"
              >
                <span className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border border-gold/40 bg-ivoryDeep text-maroon transition-colors group-hover:border-gold group-hover:bg-card">
                  {symbol ? (
                    <Image src={DIR + encodeURIComponent(symbol)} alt="" width={64} height={64} className="h-full w-full rounded-full object-cover" />
                  ) : (
                    <GenericIcon />
                  )}
                </span>
                <span className="font-mulish text-xs font-semibold text-ink group-hover:text-maroon">
                  {category.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
