"use client";

import { useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
] as const;

// Phones: two equal buttons side by side — Filter (only when the page has filters, e.g. Mukhi/Format)
// and Sort. Desktop: a plain "Sort by" select at the right. The choice lives in the URL (?sort=).
export default function ListingToolbar({ filter }: { filter?: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [panel, setPanel] = useState<"filter" | "sort" | null>(null);
  const sort = params.get("sort") ?? "newest";

  const setSort = (value: string) => {
    const q = new URLSearchParams(params.toString());
    if (value === "newest") q.delete("sort");
    else q.set("sort", value);
    const qs = q.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    setPanel(null);
  };

  const btn = (on: boolean) =>
    `flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-card border px-4 font-mulish text-sm font-bold transition-colors ${
      on ? "border-maroon bg-maroon text-ivory" : "border-line bg-card text-ink"
    }`;

  return (
    <div className="mb-5">
      <div className="flex gap-3 md:hidden">
        {filter && (
          <button type="button" onClick={() => setPanel(panel === "filter" ? null : "filter")} aria-expanded={panel === "filter"} className={btn(panel === "filter")}>
            Filter
          </button>
        )}
        <button type="button" onClick={() => setPanel(panel === "sort" ? null : "sort")} aria-expanded={panel === "sort"} className={btn(panel === "sort")}>
          Sort
        </button>
      </div>

      {panel === "filter" && filter && <div className="mt-3 rounded-card border border-line bg-card p-4 shadow-soft md:hidden">{filter}</div>}
      {panel === "sort" && (
        <ul className="mt-3 divide-y divide-line rounded-card border border-line bg-card shadow-soft md:hidden">
          {SORT_OPTIONS.map((o) => (
            <li key={o.value}>
              <button
                type="button"
                onClick={() => setSort(o.value)}
                className={`flex min-h-[44px] w-full items-center justify-between px-4 font-mulish text-sm ${sort === o.value ? "font-bold text-maroon" : "text-ink"}`}
              >
                {o.label}
                {sort === o.value && <span aria-hidden="true">✓</span>}
              </button>
            </li>
          ))}
        </ul>
      )}

      <label className="hidden items-center justify-end gap-2 font-mulish text-sm text-inkSoft md:flex">
        Sort by
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="rounded-card border border-line bg-card px-3 py-1.5 font-mulish text-sm text-ink outline-none focus:border-gold"
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
