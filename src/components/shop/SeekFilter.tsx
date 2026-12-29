"use client";

import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PURPOSE_TAXONOMY } from "@/lib/purposeTaxonomy";

// "What you seek": pick any number of purposes (matches ANY). Only purposes that at least one
// product on the page is mapped to are offered. The selection lives in the URL as ?seek=a,b so
// the server re-renders the product grid instantly.
//
// Phones always get ONE swipeable row of tall chips (no wrapping, no scrollbar, the last chip
// peeks in from the edge). From md up: layout "stack" = checkbox column (sidebar), "row" =
// checkbox row, "chips" = the same chips, centred.
export default function SeekFilter({
  available = [],
  layout = "stack",
}: {
  available?: string[];
  layout?: "stack" | "row" | "chips";
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  // "chips" (Energy Stones) always offers the full purpose list; other layouts only offer purposes
  // that at least one product on the page is mapped to.
  const options = layout === "chips" ? PURPOSE_TAXONOMY : PURPOSE_TAXONOMY.filter((p) => available.includes(p.slug));
  if (options.length === 0) return null;

  const selected = (params.get("seek") ?? "").split(",").filter((s) => options.some((o) => o.slug === s));

  const update = (next: string[]) => {
    const q = new URLSearchParams(params.toString());
    if (next.length) q.set("seek", next.join(","));
    else q.delete("seek");
    const qs = q.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };

  const toggle = (slug: string) =>
    update(selected.includes(slug) ? selected.filter((s) => s !== slug) : [...selected, slug]);

  const chips = (
    <ul
      className={`scrollbar-hide -mx-5 flex snap-x gap-2 overflow-x-auto px-5 pb-1 ${
        layout === "chips" ? "md:mx-0 md:flex-wrap md:justify-center md:overflow-visible md:px-0" : "md:hidden"
      }`}
    >
      {options.map((p) => {
        const on = selected.includes(p.slug);
        return (
          <li key={p.slug} className="shrink-0 snap-start">
            <button
              type="button"
              onClick={() => toggle(p.slug)}
              aria-pressed={on}
              className={`flex min-h-[44px] items-center whitespace-nowrap rounded-full border px-4 font-mulish text-sm font-semibold transition-colors ${
                on ? "border-maroon bg-maroon text-ivory" : "border-line bg-card text-ink hover:border-gold"
              }`}
            >
              {p.label}
            </button>
          </li>
        );
      })}
    </ul>
  );

  return (
    <fieldset className={`mb-6 ${pending ? "opacity-70" : ""}`}>
      <legend
        className={`mb-2 flex w-full items-center justify-between font-mulish text-xs font-bold uppercase tracking-wide text-inkSoft ${
          layout === "chips" ? "md:justify-center md:gap-4" : ""
        }`}
      >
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
      </legend>

      {chips}

      {layout !== "chips" && (
        <ul className={layout === "row" ? "hidden flex-wrap gap-x-5 gap-y-2 md:flex" : "hidden flex-col gap-2 md:flex"}>
          {options.map((p) => (
            <li key={p.slug}>
              <label className="flex cursor-pointer items-center gap-2 font-mulish text-sm text-ink">
                <input
                  type="checkbox"
                  checked={selected.includes(p.slug)}
                  onChange={() => toggle(p.slug)}
                  className="h-4 w-4 cursor-pointer rounded border-line accent-maroon"
                />
                {p.label}
              </label>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}
