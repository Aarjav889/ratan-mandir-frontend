"use client";

import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PURPOSE_TAXONOMY } from "@/lib/purposeTaxonomy";

// "What do you seek": the same one-row, sliding chip rail (same chip size) as the sub-category
// chips (VarietyChipRail), on every category page. Pick any number (matches ANY); the choice
// lives in the URL as ?seek=a,b so the server re-renders the product grid instantly.
// `available` is accepted for compatibility but the full purpose list is always offered.
export default function SeekFilter({ available: _available }: { available?: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const selected = (params.get("seek") ?? "").split(",").filter((s) => PURPOSE_TAXONOMY.some((p) => p.slug === s));

  const update = (next: string[]) => {
    const q = new URLSearchParams(params.toString());
    if (next.length) q.set("seek", next.join(","));
    else q.delete("seek");
    const qs = q.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };

  const toggle = (slug: string) =>
    update(selected.includes(slug) ? selected.filter((s) => s !== slug) : [...selected, slug]);

  return (
    <div className={`mb-5 ${pending ? "opacity-70" : ""}`}>
      <div className="mb-2 flex items-center justify-between font-mulish text-xs font-bold uppercase tracking-wide text-inkSoft">
        What do you seek?
        {selected.length > 0 && (
          <button
            type="button"
            onClick={() => update([])}
            className="text-[11px] font-semibold normal-case text-maroon underline underline-offset-4 hover:text-maroonDeep"
          >
            Clear
          </button>
        )}
      </div>
      <div className="relative">
        <div className="scrollbar-hide flex gap-2 overflow-x-auto pb-1">
          {PURPOSE_TAXONOMY.map((p) => {
            const on = selected.includes(p.slug);
            return (
              <button
                key={p.slug}
                type="button"
                onClick={() => toggle(p.slug)}
                aria-pressed={on}
                className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 font-mulish text-xs font-semibold transition-colors ${
                  on ? "border-maroon bg-maroon text-ivory" : "border-line bg-card text-ink hover:border-gold"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
        <div className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-ivory to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-ivory to-transparent" />
      </div>
    </div>
  );
}
