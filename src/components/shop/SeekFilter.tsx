"use client";

import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PURPOSE_TAXONOMY } from "@/lib/purposeTaxonomy";

// "What you seek": tick any number of purposes (matches ANY). Only purposes that
// at least one product on the page is mapped to are offered. The selection lives
// in the URL as ?seek=a,b so the server re-renders the product grid instantly.
export default function SeekFilter({
  available = [],
  layout = "stack",
}: {
  available?: string[];
  layout?: "stack" | "row";
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const options = PURPOSE_TAXONOMY.filter((p) => available.includes(p.slug));
  if (options.length === 0) return null;

  const selected = (params.get("seek") ?? "").split(",").filter((s) => available.includes(s));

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
    <fieldset className={`mb-6 ${pending ? "opacity-70" : ""}`}>
      <legend className="mb-2 flex w-full items-center justify-between font-mulish text-xs font-bold uppercase tracking-wide text-inkSoft">
        What you seek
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
      <ul className={layout === "row" ? "flex flex-wrap gap-x-5 gap-y-2" : "flex flex-col gap-2"}>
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
    </fieldset>
  );
}
