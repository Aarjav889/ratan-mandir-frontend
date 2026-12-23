"use client";

import { useEffect, useState } from "react";
import { CATEGORY_TAXONOMY, type CategoryTaxonomyItem } from "@/lib/categoryTaxonomy";

type Status = "LIVE" | "COMING_SOON" | "INACTIVE";

// One fetch per page load, shared by every component that lists categories.
let pending: Promise<Record<string, Status>> | null = null;
function loadStatuses(): Promise<Record<string, Status>> {
  pending ??= fetch("/api/catalog/category-status")
    .then((res) => (res.ok ? (res.json() as Promise<Record<string, Status>>) : {}))
    .catch(() => ({}));
  return pending;
}

/**
 * The storefront category list, driven by the admin Categories page:
 * Inactive categories are removed, Coming soon ones are kept but marked not live.
 * Until the status arrives (or if it can't be fetched) the static list is shown.
 */
export function useCategories(): CategoryTaxonomyItem[] {
  const [statuses, setStatuses] = useState<Record<string, Status>>({});

  useEffect(() => {
    let cancelled = false;
    loadStatuses().then((s) => !cancelled && setStatuses(s));
    return () => {
      cancelled = true;
    };
  }, []);

  return CATEGORY_TAXONOMY.filter((c) => statuses[c.slug] !== "INACTIVE").map((c) =>
    statuses[c.slug] === "COMING_SOON" ? { ...c, live: false } : c
  );
}
