"use client";

import { useEffect, useState } from "react";
import { CATEGORY_TAXONOMY, type CategoryTaxonomyItem } from "@/lib/categoryTaxonomy";
import type { CategoryStatusResponse } from "@/types/api";

const EMPTY: CategoryStatusResponse = { statuses: {}, custom: [] };

// One fetch per page load, shared by every component that lists categories.
let pending: Promise<CategoryStatusResponse> | null = null;
function loadStatuses(): Promise<CategoryStatusResponse> {
  pending ??= fetch("/api/catalog/category-status")
    .then(async (res) => {
      if (!res.ok) return EMPTY;
      const d = (await res.json()) as Partial<CategoryStatusResponse>;
      return { statuses: d.statuses ?? {}, custom: Array.isArray(d.custom) ? d.custom : [] };
    })
    .catch(() => EMPTY);
  return pending;
}

/**
 * The storefront category list, driven by the admin Categories page:
 * Inactive categories are removed, Coming soon ones are kept but marked not live.
 * Custom (admin-created) categories follow the built-in ones.
 * Until the status arrives (or if it can't be fetched) the static list is shown.
 */
export function useCategories(): CategoryTaxonomyItem[] {
  const [data, setData] = useState<CategoryStatusResponse>(EMPTY);

  useEffect(() => {
    let cancelled = false;
    loadStatuses().then((s) => !cancelled && setData(s));
    return () => {
      cancelled = true;
    };
  }, []);

  const builtIn = CATEGORY_TAXONOMY.filter((c) => data.statuses[c.slug] !== "INACTIVE").map((c) =>
    data.statuses[c.slug] === "COMING_SOON" ? { ...c, live: false } : c
  );
  const custom: CategoryTaxonomyItem[] = data.custom
    .filter((c) => c.status !== "INACTIVE")
    .map((c) => ({
      slug: c.slug,
      label: c.name,
      shortCopy: c.description,
      live: c.status === "LIVE",
      href: c.href,
      subItems: c.subItems,
    }));
  return [...builtIn, ...custom];
}
