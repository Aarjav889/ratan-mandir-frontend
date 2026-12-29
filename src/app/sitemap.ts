import type { MetadataRoute } from "next";
import { apiGet } from "@/lib/api";
import type { SitemapData } from "@/types/api";
import type { JournalListResponse } from "@/lib/journal";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products, mukhiNumbers, rudrakshaVarietySlugs, categoryVarieties } =
    await apiGet<SitemapData>("/catalog/sitemap");

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/shop/rudraksha`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/cart`, changeFrequency: "monthly", priority: 0.2 },
    { url: `${SITE_URL}/search`, changeFrequency: "monthly", priority: 0.2 },
  ];

  const mukhiRoutes: MetadataRoute.Sitemap = mukhiNumbers.map((n) => ({
    url: `${SITE_URL}/shop/${n}`,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  const rudrakshaVarietyRoutes: MetadataRoute.Sitemap = rudrakshaVarietySlugs.map((slug) => ({
    url: `${SITE_URL}/shop/rudraksha/${slug}`,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  const categoryVarietyRoutes: MetadataRoute.Sitemap = categoryVarieties.map((v) => ({
    url: `${SITE_URL}/shop/${v.category}/${v.slug}`,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${SITE_URL}/products/${p.slug}`,
    lastModified: new Date(p.updatedAt),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  // Journal: list page plus every published article (paged, 12 at a time).
  const journalRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/journal`, changeFrequency: "weekly", priority: 0.6 },
  ];
  try {
    for (let page = 1; page <= 50; page++) {
      const list = await apiGet<JournalListResponse>(`/journal/posts?page=${page}`);
      for (const p of [...(list.latest ? [list.latest] : []), ...list.items]) {
        journalRoutes.push({
          url: `${SITE_URL}/journal/${p.slug}`,
          lastModified: new Date(p.publishedAt),
          changeFrequency: "monthly",
          priority: 0.6,
        });
      }
      if (!list.hasMore) break;
    }
  } catch {
    // Journal API unavailable: still serve the rest of the sitemap.
  }

  return [
    ...staticRoutes,
    ...journalRoutes,
    ...mukhiRoutes,
    ...rudrakshaVarietyRoutes,
    ...categoryVarietyRoutes,
    ...productRoutes,
  ];
}
